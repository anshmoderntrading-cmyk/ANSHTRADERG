// Country picker with flags and search. Used on sign-up and in identity verification.
(function () {
  'use strict';
  let dn = null; try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) {}
  const nm = c => { try { return dn ? dn.of(c) : c; } catch (e) { return c; } };
  const LIST = (() => { const out = [], A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; for (const a of A) for (const b of A) { const c = a + b, n = nm(c); if (n && n !== c && !/^(EU|EZ|UN|ZZ|XA|XB|XK|AA|Q[M-Z]|X[C-Z])$/.test(c)) out.push([c, n]); } return out.sort((x, y) => x[1].localeCompare(y[1])); })();
  const NAME = Object.fromEntries(LIST);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const flag = (c, cls) => c ? '<img class="' + (cls || 'ccp-fl') + '" src="assets/flags/' + c.toLowerCase() + '.svg" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '<span class="' + (cls || 'ccp-fl') + ' ccp-globe">🌐</span>';
  const CHEV = '<svg class="ccp-ch" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

  const css = document.createElement('style');
  css.textContent = `
.ccp{position:relative;display:block;margin:0 0 16px}
.ccp-btn{width:100%;display:flex;align-items:center;gap:12px;text-align:left;cursor:pointer;border-radius:12px;padding:22px 16px 9px;font:16px Inter,system-ui,sans-serif;color:inherit;background:rgba(5,10,36,.6);border:1px solid rgba(120,160,255,.16);transition:border-color .15s,box-shadow .15s;min-height:58px}
.ccp-btn:hover{border-color:rgba(25,195,255,.5)}.ccp-btn:focus-visible{outline:none;border-color:#19C3FF;box-shadow:0 0 0 4px rgba(25,195,255,.15)}
.ccp-lb{position:absolute;left:17px;top:8px;font-size:12px;color:#19C3FF;pointer-events:none}
.ccp-fl{width:22px;height:22px;border-radius:50%;object-fit:cover;flex:0 0 auto;box-shadow:0 0 0 1px rgba(255,255,255,.18)}
.ccp-globe{display:inline-grid;place-items:center;font-size:17px;box-shadow:none}
.ccp-nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ccp-tag{font-size:11px;font-weight:700;letter-spacing:.04em;padding:3px 7px;border-radius:6px;background:rgba(25,195,255,.14);color:#19C3FF}
.ccp-ch{opacity:.6;flex:0 0 auto}
.ccp-hint{font-size:12px;color:#94A3CF;margin:6px 2px 0}
.ccp.light .ccp-btn{background:#fff;border-color:#D5DBEA}.ccp.light .ccp-hint{color:#6B7594}.ccp.light .ccp-fl{box-shadow:0 0 0 1px rgba(0,0,0,.1)}
.ccp-bg{position:fixed;inset:0;z-index:9999;background:rgba(2,6,20,.62);backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center;animation:ccpf .15s}
@media(min-width:700px){.ccp-bg{align-items:center}}
.ccp-pan{width:100%;max-width:440px;max-height:min(640px,86vh);display:flex;flex-direction:column;background:#0C1538;color:#EAF0FF;border:1px solid rgba(120,160,255,.18);border-radius:20px 20px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.4);animation:ccpu .2s ease-out;font-family:Inter,system-ui,sans-serif}
@media(min-width:700px){.ccp-pan{border-radius:18px}}
.ccp-pan.light{background:#fff;color:#14182B;border-color:#E3E7F1}
.ccp-hd{display:flex;align-items:center;justify-content:space-between;padding:16px 18px 8px}.ccp-hd b{font-size:17px}
.ccp-x{background:none;border:0;color:inherit;opacity:.6;font-size:20px;cursor:pointer;padding:4px 8px}
.ccp-sr{margin:4px 16px 10px;display:flex;align-items:center;gap:10px;padding:0 14px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(120,160,255,.16)}
.ccp-pan.light .ccp-sr{background:#F3F5FA;border-color:#E3E7F1}
.ccp-sr input{flex:1;background:none;border:0;outline:none;color:inherit;font:16px Inter,system-ui,sans-serif;padding:12px 0}
.ccp-ls{overflow:auto;padding:0 8px 12px;overscroll-behavior:contain}
.ccp-it{width:100%;display:flex;align-items:center;gap:12px;padding:11px 12px;border:0;background:none;color:inherit;font:15px Inter,system-ui,sans-serif;text-align:left;cursor:pointer;border-radius:10px}
.ccp-it:hover,.ccp-it.kb{background:rgba(25,195,255,.10)}.ccp-it.on{background:rgba(25,195,255,.16);font-weight:600}
.ccp-it small{margin-left:auto;opacity:.5;font-size:12px}.ccp-it.on small::after{content:" ✓";color:#19C3FF;opacity:1}
.ccp-sec{font-size:11px;font-weight:700;letter-spacing:.08em;opacity:.5;padding:10px 12px 4px;text-transform:uppercase}
.ccp-none{padding:24px;text-align:center;opacity:.6}
@keyframes ccpf{from{opacity:0}}@keyframes ccpu{from{transform:translateY(30px);opacity:0}}`;
  document.head.appendChild(css);

  function open(o) {
    const light = !!o.light, bg = document.createElement('div'); bg.className = 'ccp-bg';
    bg.innerHTML = '<div class="ccp-pan' + (light ? ' light' : '') + '" role="dialog" aria-label="' + esc(o.title || 'Country') + '"><div class="ccp-hd"><b>' + esc(o.title || 'Choose country') + '</b><button class="ccp-x" aria-label="Close">✕</button></div>' +
      '<label class="ccp-sr"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" opacity=".6"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input placeholder="Search country" autocomplete="off" spellcheck="false"></label><div class="ccp-ls"></div></div>';
    document.body.appendChild(bg);
    const inp = bg.querySelector('input'), ls = bg.querySelector('.ccp-ls');
    const close = () => { bg.remove(); document.removeEventListener('keydown', key); };
    const row = (c, n, extra) => '<button type="button" class="ccp-it' + (c === o.value ? ' on' : '') + '" data-c="' + c + '">' + flag(c === 'AUTO' ? '' : c) + '<span>' + esc(n) + '</span><small>' + (extra || c) + '</small></button>';
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      const hit = LIST.filter(([c, n]) => !q || n.toLowerCase().includes(q) || c.toLowerCase() === q);
      let h = '';
      if (!q && o.auto) h += row('AUTO', 'Auto detect' + (o.detected ? ' · ' + (NAME[o.detected] || o.detected) : ''), '');
      if (!q && o.detected && NAME[o.detected]) h += '<div class="ccp-sec">You connected from</div>' + row(o.detected, NAME[o.detected]);
      if (!q) h += '<div class="ccp-sec">All countries</div>';
      h += hit.map(([c, n]) => row(c, n)).join('');
      ls.innerHTML = h || '<div class="ccp-none">No country found</div>';
    };
    const key = e => { if (e.key === 'Escape') close(); if (e.key === 'Enter') { const b = ls.querySelector('.ccp-it'); if (b) b.click(); } };
    ls.onclick = e => { const b = e.target.closest('.ccp-it'); if (!b) return; close(); o.onPick(b.dataset.c); };
    bg.onclick = e => { if (e.target === bg) close(); };
    bg.querySelector('.ccp-x').onclick = close; inp.oninput = draw; document.addEventListener('keydown', key);
    draw(); const on = ls.querySelector('.ccp-it.on'); if (on) on.scrollIntoView({ block: 'center' });
    if (matchMedia('(min-width:700px)').matches) inp.focus();
  }

  // el: an empty element. Returns { get(), set(cc), detect(cc) }
  function mount(el, o) {
    o = Object.assign({ label: 'Country', title: 'Choose country', auto: false, value: '' }, o || {});
    let val = o.value || (o.auto ? 'AUTO' : ''), det = '';
    el.classList.add('ccp'); if (o.light) el.classList.add('light');
    const draw = () => {
      const real = val === 'AUTO' ? det : val;
      el.innerHTML = '<button type="button" class="ccp-btn">' + flag(real) + '<span class="ccp-nm">' + esc(real ? NAME[real] || real : (val === 'AUTO' ? 'Detecting…' : (o.placeholder || 'Choose…'))) + '</span>' + (val === 'AUTO' ? '<span class="ccp-tag">AUTO</span>' : '') + CHEV + '</button><span class="ccp-lb">' + esc(o.label) + '</span>' + (o.hint ? '<p class="ccp-hint">' + o.hint + '</p>' : '');
      el.querySelector('.ccp-btn').onclick = () => open({ title: o.title, auto: o.auto, detected: det, value: val, light: o.light, onPick: c => { val = c; draw(); if (o.onChange) o.onChange(api.get()); } });
    };
    const api = { get: () => val === 'AUTO' ? det : val, isAuto: () => val === 'AUTO', set: c => { val = c; draw(); }, detect: c => { det = (c && NAME[c]) ? c : ''; draw(); } };
    draw(); return api;
  }
  window.BXCC = { list: LIST, name: c => NAME[c] || c, flag, mount, open };
})();
