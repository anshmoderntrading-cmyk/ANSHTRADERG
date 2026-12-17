// Bintex languages: picks a language, translates visible UI text and shows a side panel to switch.
(function () {
  var L = [['en','English','gb'],['de','Deutsch','de'],['es','Español','es'],['fr','Français','fr'],['hi','हिन्दी','in'],['id','Indonesia','id'],['it','Italiano','it'],['pl','Polski','pl'],['pt','Português','pt'],['ru','Русский','ru'],['th','ไทย','th'],['tr','Türkçe','tr'],['uk','Українська','ua'],['zh','中文','cn']];
  var codes = L.map(function (x) { return x[0]; });
  var cur = 'en';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    cur = q || localStorage.getItem('bintex_lang') || (navigator.language || 'en').slice(0, 2).toLowerCase();
    if (cur === 'ua') cur = 'uk';
    if (codes.indexOf(cur) < 0) cur = 'en';
    if (q) localStorage.setItem('bintex_lang', cur);
  } catch (e) {}
  var base = (document.currentScript && document.currentScript.src || '').replace(/i18n\.js.*$/, '');
  var D = null, orig = new WeakMap();
  var norm = function (s) { return s.replace(/\s+/g, ' ').trim(); };
  function trText(n) {
    var v = n.nodeValue; if (!v || !/[A-Za-z]/.test(v)) return;
    var k = norm(v), t = D[k]; if (!t) return;
    if (!orig.has(n)) orig.set(n, v);
    n.nodeValue = v.match(/^\s*/)[0] + t + v.match(/\s*$/)[0];
  }
  function trEl(el) {
    ['placeholder', 'aria-label', 'title'].forEach(function (a) { var v = el.getAttribute && el.getAttribute(a); if (v && D[norm(v)]) el.setAttribute(a, D[norm(v)]); });
  }
  function walk(root) {
    if (!D || !root) return;
    if (root.nodeType === 3) return trText(root);
    if (root.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|CANVAS|SVG)$/i.test(root.nodeName) || root.closest && root.closest('[translate=no],.notranslate')) return;
    trEl(root);
    var w = document.createTreeWalker(root, 5, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) { var p = n.parentNode; if (p && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) trText(n); } else trEl(n); }
  }
  function start() {
    walk(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') trText(m.target);
        else if (m.type === 'attributes') trEl(m.target);
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
    document.documentElement.classList.remove('bxl-wait');
  }
  document.documentElement.lang = cur;
  if (cur !== 'en') {
    document.documentElement.classList.add('bxl-wait');
    setTimeout(function () { document.documentElement.classList.remove('bxl-wait'); }, 1500);
    var s = document.createElement('script'); s.src = base + 'i18n/' + cur + '.js?v=1';
    s.onload = function () { D = window.BX_I18N_D || {}; if (document.body) start(); else document.addEventListener('DOMContentLoaded', start); };
    s.onerror = function () { document.documentElement.classList.remove('bxl-wait'); };
    document.head.appendChild(s);
  }

  // ---- styles ----
  var css = '.bxl-wait body{visibility:hidden}' +
    '.bxl-btn{display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 12px 0 8px;border-radius:12px;border:1px solid rgba(148,163,207,.28);background:rgba(255,255,255,.04);color:inherit;font:600 14px/1 inherit;font-family:inherit;cursor:pointer;white-space:nowrap}' +
    '.bxl-btn img{width:22px;height:22px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 1.5px rgba(255,255,255,.7)}.bxl-btn svg{width:14px;height:14px;opacity:.7}' +
    '.bxl-btn.lt{border-color:#E3E8F2;background:#fff;color:#0B1640}.bxl-btn.ic span{display:none}' +
    '.bxl-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(3,8,28,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);opacity:0;transition:opacity .25s}' +
    '.bxl-ov.on{opacity:1}' +
    '.bxl-pn{position:absolute;top:0;right:0;bottom:0;width:min(330px,88vw);background:linear-gradient(180deg,#0C1433,#070C22);border-left:1px solid #1E2B5C;box-shadow:-30px 0 60px -20px rgba(0,0,0,.6);transform:translateX(102%);transition:transform .32s cubic-bezier(.2,.8,.2,1);display:flex;flex-direction:column;color:#E8ECF8;font-family:Inter,Outfit,system-ui,sans-serif}' +
    '.bxl-ov.on .bxl-pn{transform:none}' +
    '.bxl-hd{display:flex;align-items:center;gap:10px;padding:20px 18px 14px}.bxl-hd b{flex:1;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#8EA0D6;font-weight:600}' +
    '.bxl-hd b:after{content:"";display:inline-block;vertical-align:middle;width:40px;height:1px;margin-left:10px;background:linear-gradient(90deg,#2F6BFF,transparent)}' +
    '.bxl-x{width:34px;height:34px;border-radius:10px;border:1px solid #23305F;background:#101a40;color:#C9D3F2;font-size:16px;cursor:pointer}' +
    '.bxl-ls{flex:1;overflow:auto;padding:4px 12px 20px;scrollbar-width:none}.bxl-ls::-webkit-scrollbar{display:none}' +
    '.bxl-it{display:flex;align-items:center;gap:14px;width:100%;padding:11px 12px;margin:2px 0;border:1px solid transparent;border-radius:14px;background:none;color:inherit;font:500 15.5px/1.2 inherit;font-family:inherit;text-align:left;cursor:pointer;transition:background .15s}' +
    '.bxl-it:hover{background:rgba(47,107,255,.1)}.bxl-it img{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none;box-shadow:0 0 0 2px rgba(255,255,255,.85),0 4px 10px rgba(0,0,0,.35)}' +
    '.bxl-it span{flex:1}.bxl-it i{width:20px;height:20px;border-radius:50%;border:2px solid #34437a;flex:none}' +
    '.bxl-it.on{background:linear-gradient(90deg,rgba(47,107,255,.28),rgba(47,107,255,.08));border-color:#2F6BFF;font-weight:700}' +
    '.bxl-it.on i{border-color:#4D86FF;background:radial-gradient(circle,#4D86FF 42%,transparent 46%)}' +
    '@media(max-width:520px){.bxl-btn.lt span{display:none}.bxl-btn.lt{padding:0 8px}}' +
    '.bxl-ft{padding:12px 20px 20px;font-size:12px;color:#6F7FB3;border-top:1px solid #18224A}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function flag(c) { var x = L.filter(function (l) { return l[0] === c; })[0] || L[0]; return base + 'flags/' + x[2] + '.svg'; }
  function name(c) { var x = L.filter(function (l) { return l[0] === c; })[0] || L[0]; return x[1]; }
  function open() {
    if (document.querySelector('.bxl-ov')) return;
    var ov = document.createElement('div'); ov.className = 'bxl-ov notranslate'; ov.setAttribute('translate', 'no');
    var title = (D && D['Select language']) || 'Select language';
    ov.innerHTML = '<div class="bxl-pn" role="dialog" aria-modal="true" aria-label="' + title + '"><div class="bxl-hd"><b>' + title + '</b><button class="bxl-x" aria-label="Close">✕</button></div><div class="bxl-ls">' +
      L.map(function (l) { return '<button class="bxl-it' + (l[0] === cur ? ' on' : '') + '" data-l="' + l[0] + '" lang="' + l[0] + '"><img src="' + flag(l[0]) + '" alt=""><span>' + l[1] + '</span><i></i></button>'; }).join('') +
      '</div><div class="bxl-ft">14 languages</div></div>';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('on'); });
    var close = function () { ov.classList.remove('on'); setTimeout(function () { ov.remove(); }, 300); document.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.bxl-x')) return close();
      var b = e.target.closest('[data-l]'); if (!b) return;
      set(b.dataset.l);
    });
  }
  function set(c) {
    if (codes.indexOf(c) < 0) return;
    try { localStorage.setItem('bintex_lang', c); } catch (e) {}
    var u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString());
  }
  function button(cls) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'bxl-btn notranslate ' + (cls || ''); b.setAttribute('translate', 'no'); b.setAttribute('aria-label', 'Language');
    b.innerHTML = '<img src="' + flag(cur) + '" alt=""><span>' + name(cur) + '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>';
    b.onclick = open; return b;
  }
  function mount() { document.querySelectorAll('[data-langbtn]').forEach(function (h) { if (!h.firstChild) h.appendChild(button(h.dataset.langbtn)); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.BXI = { langs: L, cur: cur, name: name, flag: flag, open: open, set: set, button: button, t: function (s) { return (D && D[norm(s)]) || s; } };
})();
