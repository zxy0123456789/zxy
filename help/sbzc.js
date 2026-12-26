(function(){
  var KEY = 'intro_seen_sbzc';
  var TITLE = '📡 设备直传 · 使用说明';
  var ITEMS = [
    ['建立连接', '两台设备打开本页面：一台点击「📱 展示二维码」，另一台点击「📷 扫码连接」对准二维码扫描，即可建立点对点直连；也可手动输入下方显示的 ID。'],
    ['发送文件', '连接成功后点击「📎 选择文件发送」（支持多选），或直接把文件拖拽到发送区域。'],
    ['断点重试', '单文件上限 1GB，采用 32KB 流式分块传输；网络短时卡顿会自动重试最多 5 次，无需手动重传。'],
    ['接收下载', '对方接收完成后，文件卡片会显示「已完成，点击下载」，点击即可保存到本地。'],
    ['无痕与权限', '文件仅在两台设备间直连传输，不经过服务器，关闭页面即清除。扫码需要允许浏览器使用摄像头，建议在 HTTPS 下使用。']
  ];

  if (window.__HELP_MOUNTED__) return;
  window.__HELP_MOUNTED__ = true;

  var css = `
  .hlp-overlay{position:fixed;inset:0;z-index:10000;background:rgba(10,16,25,.6);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
  .hlp-overlay[hidden]{display:none!important}
  .hlp-dialog{width:100%;max-width:540px;max-height:82vh;overflow:auto;background:#fff;color:#0b1e33;border-radius:22px;box-shadow:0 24px 60px -12px rgba(0,0,0,.45);padding:20px 22px}
  .hlp-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px}
  .hlp-title{font-size:1.1rem;font-weight:700;line-height:1.4}
  .hlp-close{border:none;background:#f1f4f9;color:#1f3a5c;font-size:1.1rem;font-weight:700;width:36px;height:36px;border-radius:12px;cursor:pointer;flex:0 0 auto}
  .hlp-close:hover{background:#e2ebf5}
  .hlp-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
  .hlp-item-title{font-size:.9rem;font-weight:700;color:#1e3a5f;margin-bottom:3px}
  .hlp-item-text{font-size:.86rem;line-height:1.6;color:#4d5d73;white-space:pre-wrap}
  .hlp-foot{display:flex;justify-content:flex-end;margin-top:18px}
  .hlp-ok{border:none;background:#1e3a5f;color:#fff;font-size:.9rem;font-weight:600;padding:10px 20px;border-radius:20px;cursor:pointer;font-family:inherit}
  .hlp-ok:hover{background:#16314e}
  .hlp-btn{padding:6px 12px;font-size:.8rem;font-weight:600;border-radius:16px;border:1px solid #d0dceb;background:#eef3f9;color:#1f3a5c;cursor:pointer;white-space:nowrap;font-family:inherit;margin-left:auto}
  .hlp-btn:hover{background:#e2ebf5}
  html.dark .hlp-dialog{background:#182231;color:#e6edf6}
  html.dark .hlp-title{color:#fff}
  html.dark .hlp-item-title{color:#c7d5e8}
  html.dark .hlp-item-text{color:#9fb2c9}
  html.dark .hlp-close{background:#223044;color:#c7d5e8}
  html.dark .hlp-close:hover{background:#2c3d55}
  html.dark .hlp-btn{background:#223044;border-color:#2f3f56;color:#c7d5e8}
  html.dark .hlp-btn:hover{background:#2c3d55}
  `;
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var overlay = document.createElement('div');
  overlay.className = 'hlp-overlay';
  overlay.hidden = true;
  overlay.innerHTML =
    '<div class="hlp-dialog" role="dialog" aria-modal="true">' +
      '<div class="hlp-head">' +
        '<div class="hlp-title"></div>' +
        '<button class="hlp-close" type="button" title="关闭">×</button>' +
      '</div>' +
      '<ul class="hlp-list"></ul>' +
      '<div class="hlp-foot"><button class="hlp-ok" type="button">知道了</button></div>' +
    '</div>';
  document.body.appendChild(overlay);

  overlay.querySelector('.hlp-title').textContent = TITLE;
  var listEl = overlay.querySelector('.hlp-list');
  ITEMS.forEach(function(it){
    var li = document.createElement('li');
    var t = document.createElement('div');
    t.className = 'hlp-item-title';
    t.textContent = it[0];
    var p = document.createElement('div');
    p.className = 'hlp-item-text';
    p.textContent = it[1];
    li.appendChild(t);
    li.appendChild(p);
    listEl.appendChild(li);
  });

  function closeModal(){ overlay.hidden = true; }
  function openModal(){ overlay.hidden = false; }

  overlay.querySelector('.hlp-close').addEventListener('click', closeModal);
  overlay.querySelector('.hlp-ok').addEventListener('click', closeModal);
  overlay.addEventListener('click', function(e){
    if (e.target === overlay) closeModal();
  });

  var topBar = document.querySelector('.top-bar') || document.querySelector('.top');
  if (topBar) {
    var home = topBar.querySelector('.home-link');
    if (home) home.style.marginLeft = '6px';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hlp-btn';
    btn.textContent = '❓ 说明';
    btn.addEventListener('click', openModal);
    if (home) topBar.insertBefore(btn, home);
    else topBar.appendChild(btn);
  }

  var seen = null;
  try { seen = localStorage.getItem(KEY); } catch(e){}
  if (!seen) {
    try { localStorage.setItem(KEY, '1'); } catch(e){}
    openModal();
  }
})();