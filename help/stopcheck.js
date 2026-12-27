(function(){
  function parseNotice(text){
    try {
      var t = text.trim();
      if (t.indexOf('window.__NOTICE__=') === 0) t = t.slice('window.__NOTICE__='.length);
      if (t.endsWith(';')) t = t.slice(0, -1);
      return JSON.parse(t);
    } catch(e) { return null; }
  }

  function createStopOverlay(message){
    var ov = document.createElement('div');
    ov.id = 'stopOverlay';
    ov.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:#0f1722;color:#fff;' +
      'display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'gap:18px;text-align:center;padding:20px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;';
    ov.innerHTML =
      '<div style="font-size:clamp(30px,8vw,68px);font-weight:800;letter-spacing:6px;line-height:1.25;">正在停服更新</div>' +
      '<div style="font-size:clamp(30px,8vw,68px);font-weight:800;letter-spacing:6px;line-height:1.25;">目前暂停服务</div>' +
      (message ? '<div style="font-size:15px;opacity:.9;margin-top:6px;">' + message + '</div>' : '');
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    return ov;
  }

  function createRunningPopup(){
    var box = document.createElement('div');
    box.id = 'stopRunningPopup';
    box.style.cssText =
      'position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:99998;' +
      'background:#fff7e6;color:#7a5a1a;border:1px solid #f0d9a6;border-radius:16px;' +
      'padding:12px 16px;font-size:14px;line-height:1.5;text-align:center;' +
      'box-shadow:0 10px 30px rgba(0,0,0,.25);pointer-events:none;max-width:90vw;' +
      'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;';
    document.body.appendChild(box);
    return box;
  }

  function startCountdown(mode){
    if (window.__stopCheckDone) return;
    window.__stopCheckDone = true;

    if (mode === 'initial') {
      createStopOverlay('5 秒后返回主页');
      setTimeout(function(){ location.href = '/'; }, 5000);
      return;
    }

    // running: 使用中检测到停服，给 90 秒
    var total = 90;
    var remain = total;
    var box = createRunningPopup();
    function render(){
      box.textContent = '系统将在 ' + remain + ' 秒后进入停服更新，目前暂停服务，请及时保存操作';
    }
    render();
    var timer = setInterval(function(){
      remain--;
      if (remain <= 0) {
        clearInterval(timer);
        location.href = '/';
        return;
      }
      render();
    }, 1000);
  }

  function check(first){
    fetch('../notice.js?t=' + Date.now(), { cache: 'no-store' })
      .then(function(r){ if (!r.ok) throw new Error('bad'); return r.text(); })
      .then(function(txt){
        var n = parseNotice(txt);
        if (n && n.stop) {
          if (window.__stopCheckDone) return;
          if (first) {
            startCountdown('initial');
          } else {
            startCountdown('running');
          }
        }
      })
      .catch(function(){});
  }

  check(true);
  var poll = setInterval(function(){
    if (window.__stopCheckDone) { clearInterval(poll); return; }
    check(false);
  }, 10000);
})();