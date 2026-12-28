(function(){
  var SEEN_KEY = 'notice_seen_ver';
  var POLL_MS = 10000;
  var CLOSE_SECONDS = 10;
  var origTitle = document.title || '';

  var currentVer = '';
  var shownForThisPage = false;
  var noticeOverlay = null;
  var closeTimer = null;
  var stopTriggered = false;
  var pollTimer = null;

  function hashStr(str){
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16);
  }

  function parseNotice(text){
    try {
      if (!text) return null;
      var idx = text.indexOf('window.__NOTICE__');
      if (idx === -1) return null;
      var start = text.indexOf('{', idx);
      if (start === -1) return null;
      var depth = 0, inStr = false, esc = false, end = -1;
      for (var i = start; i < text.length; i++) {
        var ch = text[i];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === '\\') esc = true;
          else if (ch === '"') inStr = false;
        } else {
          if (ch === '"') inStr = true;
          else if (ch === '{') depth++;
          else if (ch === '}') {
            depth--;
            if (depth === 0) { end = i; break; }
          }
        }
      }
      if (end === -1) return null;
      return JSON.parse(text.slice(start, end + 1));
    } catch(e) {
      return null;
    }
  }

  function injectStyle(){
    if (document.getElementById('globalNoticeStyle')) return;
    var style = document.createElement('style');
    style.id = 'globalNoticeStyle';
    style.textContent = `
      .gn-overlay{position:fixed;inset:0;z-index:9999;background:rgba(15,23,34,.58);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
      .gn-overlay[hidden]{display:none!important}
      .gn-dialog{width:100%;max-width:560px;max-height:82vh;overflow:auto;background:#fff;border-radius:24px;box-shadow:0 30px 80px -20px rgba(0,0,0,.5);padding:22px 22px 20px;color:#0b1e33;position:relative}
      .gn-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}
      .gn-title-wrap{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
      .gn-icon{font-size:1.15rem}
      .gn-title{font-size:1.15rem;font-weight:700;color:#5c410c}
      .gn-time{font-size:.78rem;color:#a08040;white-space:nowrap}
      .gn-text{white-space:pre-wrap;word-break:break-word;font-size:.96rem;line-height:1.65;color:#3d2f12}
      .gn-close{border:none;background:#f1f4f9;color:#1f3a5c;font-size:1.1rem;font-weight:700;line-height:1;min-width:46px;height:38px;padding:0 10px;border-radius:12px;cursor:pointer;flex:0 0 auto;transition:.15s}
      .gn-close:hover{background:#e2ebf5}
      .gn-close:disabled{cursor:not-allowed;opacity:.65;font-size:.82rem}
      html.dark .gn-overlay{background:rgba(0,0,0,.72)}
      html.dark .gn-dialog{background:#182231;color:#e6edf6}
      html.dark .gn-title{color:#ffe6a8}
      html.dark .gn-time{color:#b89a60}
      html.dark .gn-text{color:#e6d8b0}
      html.dark .gn-close{background:#223044;color:#c7d5e8}
      html.dark .gn-close:hover{background:#2c3d55}
    `;
    document.head.appendChild(style);
  }

  function ensureNoticeOverlay(){
    if (noticeOverlay) return noticeOverlay;
    injectStyle();
    var ov = document.createElement('div');
    ov.className = 'gn-overlay';
    ov.hidden = true;
    ov.innerHTML =
      '<div class="gn-dialog" role="dialog" aria-modal="true">' +
        '<div class="gn-head">' +
          '<div class="gn-title-wrap">' +
            '<span class="gn-icon">📢</span>' +
            '<span class="gn-title"></span>' +
            '<span class="gn-time"></span>' +
          '</div>' +
          '<button class="gn-close" type="button" title="关闭公告" disabled>10s</button>' +
        '</div>' +
        '<div class="gn-text"></div>' +
      '</div>';
    document.body.appendChild(ov);

    var closeBtn = ov.querySelector('.gn-close');
    closeBtn.addEventListener('click', function(){
      if (closeBtn.disabled) return;
      closeNoticeAndMarkSeen();
    });
    noticeOverlay = ov;
    return ov;
  }

  function stopNoticeTimer(){
    if (closeTimer) {
      clearInterval(closeTimer);
      closeTimer = null;
    }
  }

  function startNoticeCountdown(){
    var ov = ensureNoticeOverlay();
    var closeBtn = ov.querySelector('.gn-close');
    stopNoticeTimer();
    var remain = CLOSE_SECONDS;
    closeBtn.disabled = true;
    closeBtn.textContent = remain + 's';
    closeBtn.title = '关闭公告';
    closeTimer = setInterval(function(){
      remain--;
      if (remain <= 0) {
        stopNoticeTimer();
        closeBtn.disabled = false;
        closeBtn.textContent = '×';
        closeBtn.title = '关闭公告';
      } else {
        closeBtn.textContent = remain + 's';
      }
    }, 1000);
  }

  function showNotice(title, time, text){
    var ov = ensureNoticeOverlay();
    ov.querySelector('.gn-title').textContent = title || '';
    ov.querySelector('.gn-time').textContent = time || '';
    ov.querySelector('.gn-text').textContent = text || '';
    ov.hidden = false;
    document.body.style.overflow = 'hidden';
    startNoticeCountdown();
  }

  function hideNoticeOnly(){
    stopNoticeTimer();
    if (noticeOverlay) noticeOverlay.hidden = true;
    document.body.style.overflow = '';
  }

  function closeNoticeAndMarkSeen(){
    stopNoticeTimer();
    if (noticeOverlay) noticeOverlay.hidden = true;
    document.body.style.overflow = '';
    try { localStorage.setItem(SEEN_KEY, currentVer); } catch(e){}
    shownForThisPage = true;
  }

  function createStopOverlay(message){
    var ov = document.createElement('div');
    ov.id = 'stopOverlay';
    ov.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:#0f1722;color:#fff;' +
      'display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'gap:16px;text-align:center;padding:24px;overflow:auto;' +
      'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;';

    var msgLine = message
      ? '<div style="font-size:15px;opacity:.9;margin-top:2px;">' + message + '</div>'
      : '';

    ov.innerHTML =
      '<div style="font-size:clamp(26px,6vw,58px);font-weight:800;letter-spacing:5px;line-height:1.25;">正在停服更新</div>' +
      '<div style="font-size:clamp(26px,6vw,58px);font-weight:800;letter-spacing:5px;line-height:1.25;">目前暂停服务</div>' +
      '<div style="margin-top:6px;display:flex;flex-direction:column;align-items:center;gap:10px;">' +
        '<img src="../wx.jpg" alt="联系我们" style="width:min(360px,76vw);max-height:46vh;object-fit:contain;background:#fff;padding:10px;border-radius:20px;box-shadow:0 20px 50px rgba(0,0,0,.45);">' +
        '<div style="font-size:.85rem;color:#c7d5e8;opacity:.85;letter-spacing:1px;">扫码联系我们</div>' +
      '</div>' +
      msgLine;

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

  function startStopCountdown(mode){
    if (stopTriggered) return;
    stopTriggered = true;

    document.title = '停服维护中';
    hideNoticeOnly();

    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }

    if (mode === 'initial') {
      createStopOverlay('5 秒后返回主页');
      setTimeout(function(){ location.href = '/'; }, 5000);
      return;
    }

    var remain = 90;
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

  function handleNoticeData(n, isFirst){
    if (!n) return;

    if (n.stop) {
      startStopCountdown(isFirst ? 'initial' : 'running');
      return;
    }

    if (document.title === '停服维护中' && origTitle) {
      document.title = origTitle;
    }

    if (!n.enabled) return;

    var title = typeof n.title === 'string' ? n.title.trim() : '';
    var time = typeof n.time === 'string' ? n.time.trim() : '';
    var text = typeof n.text === 'string' ? n.text : '';
    if (!title && !text.trim()) return;

    var ver = hashStr(title + '\n' + time + '\n' + text);
    if (ver !== currentVer) {
      currentVer = ver;
      shownForThisPage = false;
    }

    var loop = !!n.loop;
    var seen = null;
    try { seen = localStorage.getItem(SEEN_KEY); } catch(e){}

    if (loop) {
      if (!shownForThisPage) {
        showNotice(title, time, text);
        shownForThisPage = true;
      }
    } else {
      if (seen !== ver) {
        if (!noticeOverlay || noticeOverlay.hidden) {
          showNotice(title, time, text);
        }
      }
    }
  }

  function fetchNotice(isFirst){
    if (stopTriggered) return;
    fetch('../notice.js?t=' + Date.now(), { cache: 'no-store' })
      .then(function(r){
        if (!r.ok) throw new Error('bad');
        return r.text();
      })
      .then(function(txt){
        var n = parseNotice(txt);
        if (n && n.stop) {
          document.title = '停服维护中';
        }
        handleNoticeData(n, isFirst);
      })
      .catch(function(){});
  }

  fetchNotice(true);
  pollTimer = setInterval(function(){
    if (stopTriggered) {
      clearInterval(pollTimer);
      pollTimer = null;
      return;
    }
    fetchNotice(false);
  }, POLL_MS);
})();