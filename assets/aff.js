/* Bintex Partners: public landing + partner panel. All data goes through bx_aff_* functions (session token in localStorage). */
(function () {
  'use strict';
  const S = window.BXS, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ORIGIN = location.origin && location.origin !== 'null' ? location.origin : 'https://bintex.onrender.com';
  const usd = (n, sign) => { n = +n || 0; const s = (n < 0 ? '−' : sign && n > 0 ? '+' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return s; };
  const num = n => (+n || 0).toLocaleString('en-US');
  const day = d => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const dt = d => d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
  const iso = d => d.toISOString().slice(0, 10);
  const cc = c => c ? (window.BXCC ? window.BXCC.flag(c, 'flg') + ' ' + esc(window.BXCC.name(c)) : esc(c)) : '<span class="muted">Unknown</span>';
  let TOK = null, ME = null;
  try { TOK = localStorage.getItem('bxp_tok'); } catch (e) {}

  // ---------- small helpers ----------
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }
  async function copy(txt) { try { await navigator.clipboard.writeText(txt); } catch (e) { const a = document.createElement('textarea'); a.value = txt; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); } toast('Copied'); }
  async function call(fn, args) {
    const r = await S.rpc(fn, Object.assign({ tok: TOK }, args || {}));
    if (r && r.code === 'gone') { logoutLocal(); toast('Session ended. Please log in again.'); }
    return r || { ok: false, error: 'Server error' };
  }
  function logoutLocal() { TOK = null; ME = null; try { localStorage.removeItem('bxp_tok'); } catch (e) {} showLand(); }
  function modal(html, onReady) {
    const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="card">' + html + '</div>';
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) m.remove(); });
    document.body.appendChild(m); if (onReady) onReady(m); return m;
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copy(b.dataset.copy); });

  // theme
  $$('.themebtn').forEach(b => b.addEventListener('click', () => {
    const h = document.documentElement, t = h.dataset.theme === 'light' ? 'dark' : 'light'; h.dataset.theme = t;
    try { localStorage.setItem('bxp_theme', t); } catch (e) {}
    $('meta[name=theme-color]').content = t === 'light' ? '#F3F5FB' : '#070B1A';
  }));

  // ---------- programme config (same numbers as bx_aff_cfg on the server) ----------
  const CFG = { levels: [[1, 0, 14, 50], [2, 15, 49, 55], [3, 50, 99, 60], [4, 100, 199, 65], [5, 200, 399, 70], [6, 400, 699, 75], [7, 700, null, 80]].map(([l, f, t, r]) => ({ l, from: f, to: t, rate: r })), cpa: 25, sub_pct: 5, min_payout: 50 };
  const lvlCards = cur => CFG.levels.map(v => '<div class="lv' + (cur === v.l ? ' cur' : '') + '"><em>Level ' + v.l + '</em><b>' + v.rate + '%</b><small>' + (v.to == null ? v.from + '+' : v.from + '–' + v.to) + ' deposits</small></div>').join('');

  // ================= LANDING =================
  const sub = new URLSearchParams(location.search).get('sub');
  if (sub && /^\d{5,9}$/.test(sub)) { try { localStorage.setItem('bxp_sub', sub); } catch (e) {} }
  const subId = (() => { try { return localStorage.getItem('bxp_sub'); } catch (e) { return null; } })();
  if (subId) { const n = $('#fSign .refnote'); n.hidden = false; n.textContent = 'Invited by partner #' + subId; }
  $('#lvlLand').innerHTML = lvlCards(0);

  function tab(k) {
    $$('.tabs2 button').forEach(b => b.classList.toggle('on', b.dataset.tab === k));
    $('#fSign').hidden = k !== 'signup'; $('#fLogin').hidden = k !== 'login';
  }
  $$('.tabs2 button').forEach(b => b.addEventListener('click', () => tab(b.dataset.tab)));
  $$('[data-open]').forEach(b => b.addEventListener('click', () => { tab(b.dataset.open); $('#authCard').scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => { const i = $((b.dataset.open === 'login' ? '#fLogin' : '#fSign') + ' input[name=' + (b.dataset.open === 'login' ? 'email' : 'name') + ']'); i && i.focus({ preventScroll: true }); }, 350); }));

  function formErr(f, m) { const e = $('.err', f); e.hidden = !m; e.textContent = m || ''; }
  $('#fSign').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    if ((d.name || '').trim().length < 2) return formErr(f, 'Enter your name');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(d.email || '')) return formErr(f, 'Enter a valid email');
    if ((d.pass || '').length < 8) return formErr(f, 'Password must be at least 8 characters');
    if (!d.agree) return formErr(f, 'Please accept the partner terms');
    formErr(f); const b = $('button[type=submit]', f); b.disabled = true; b.textContent = 'Creating…';
    const r = await S.rpc('bx_aff_signup', { email: d.email, pass: d.pass, name: d.name, telegram: d.telegram || '', program: d.program, ref: subId || '' });
    b.disabled = false; b.textContent = 'Create partner account';
    if (!r.ok) { if (r.code === 'exists') tab('login'); return formErr(r.code === 'exists' ? $('#fLogin') : f, r.error || 'Could not sign up'); }
    loginOk(r.token);
  });
  $('#fLogin').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    if (!d.email || !d.pass) return formErr(f, 'Enter email and password');
    formErr(f); const b = $('button[type=submit]', f); b.disabled = true; b.textContent = 'Logging in…';
    const r = await S.rpc('bx_aff_login', { email: d.email, pass: d.pass });
    b.disabled = false; b.textContent = 'Log in';
    if (!r.ok) return formErr(f, r.error || 'Could not log in');
    loginOk(r.token);
  });
  function loginOk(t) { TOK = t; try { localStorage.setItem('bxp_tok', t); localStorage.removeItem('bxp_sub'); } catch (e) {} if (!location.hash) location.hash = '#dash'; boot(); }

  function showLand() { $('#panel').hidden = true; $('#land').hidden = false; document.title = 'Bintex Partners — affiliate programme'; }

  // ================= PANEL =================
  const I = {
    dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    links: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    promo: '<path d="M20 12V8H4v4a2 2 0 0 1 0 4v4h16v-4a2 2 0 0 1 0-4z"/><path d="M12 8v12"/>',
    materials: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    subs: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a5 5 0 0 0-4-5"/>',
    payouts: '<rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 10h20M6 15h4"/>',
    program: '<path d="M12 2 15 9l7 .6-5.3 4.6L18.2 21 12 17.3 5.8 21l1.5-6.8L2 9.6 9 9z"/>',
    support: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    faq: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };
  const svg = (k, s) => '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + I[k] + '</svg>';
  const PAGES = [['dash', 'Dashboard'], ['stats', 'Statistics'], ['links', 'Links'], ['promo', 'Promo codes'], ['materials', 'Promo materials'], ['subs', 'Sub-affiliates'], ['payouts', 'Withdrawals'], '-', ['program', 'Affiliate programme'], ['support', 'Support'], ['faq', 'FAQ'], ['settings', 'Settings']];
  const TITLE = Object.fromEntries(PAGES.filter(Array.isArray));
  $('#snav').innerHTML = PAGES.map(p => p === '-' ? '<div class="sep"></div>' : '<a href="#' + p[0] + '" data-p="' + p[0] + '">' + svg(p[0]) + '<span>' + p[1] + '</span></a>').join('');
  $('#bnav').innerHTML = '<button type="button" data-menu>' + svg('menu', 22) + 'Menu</button>' + [['dash', 'Dashboard'], ['links', 'Links'], ['stats', 'Statistics'], ['payouts', 'Withdrawals']].map(p => '<a href="#' + p[0] + '" data-p="' + p[0] + '">' + svg(p[0], 22) + p[1] + '</a>').join('');
  const menu = on => $('#panel').classList.toggle('menu', on);
  $('#menuBtn').onclick = () => menu(true); $('#scrim').onclick = () => menu(false); $('[data-menu]').onclick = () => menu(true);
  $('#logout').onclick = async () => { await S.rpc('bx_aff_logout', { tok: TOK }); logoutLocal(); };

  async function boot() {
    if (!TOK) return showLand();
    const r = await call('bx_aff_me');
    if (!r.ok) { if (r.net) { toast(r.error); } return; }
    ME = r; $('#land').hidden = true; $('#panel').hidden = false; head(); route();
  }
  function head() {
    $('#pBal').textContent = usd(ME.balance);
    $('#pRate').textContent = ME.program === 'cpa' ? 'CPA ' + usd(ME.cpa) : 'RevShare ' + ME.level.rate + '%';
  }
  async function refreshMe() { const r = await call('bx_aff_me'); if (r.ok) { ME = r; head(); } }

  let SEQ = 0;
  function route() {
    if (!ME) return;
    const k = (location.hash.slice(1) || 'dash').split('?')[0], p = VIEWS[k] ? k : 'dash';
    $$('[data-p]').forEach(a => a.classList.toggle('on', a.dataset.p === p));
    $('#pTitle').textContent = TITLE[p]; document.title = TITLE[p] + ' — Bintex Partners';
    menu(false); window.scrollTo(0, 0);
    const v = $('#view'); v.innerHTML = '<div class="sk"></div><div class="sk"></div>';
    const s = ++SEQ; VIEWS[p](v, () => s === SEQ);
  }
  window.addEventListener('hashchange', route);
  const linkUrl = l => ORIGIN + (l.kind === 'register' ? '/register.html' : '/') + '?aff=' + l.id;

  // ---------- views ----------
  const VIEWS = {
    async dash(v, live) {
      const m = ME.month, lv = ME.level, nx = CFG.levels.find(x => x.l === lv.l + 1);
      const end = new Date(), st = new Date(Date.now() - 29 * 864e5);
      const [s, lk] = await Promise.all([call('bx_aff_stats', { kind: 'dates', d0: iso(st), d1: iso(end) }), call('bx_aff_links_list')]);
      if (!live()) return;
      const rows = s.ok ? s.rows.slice().reverse() : [];
      const main = lk.ok && lk.links.length ? lk.links[lk.links.length - 1] : null;
      v.innerHTML =
        '<div class="kpis">' +
          '<div class="kpi main"><small>Balance</small><b>' + usd(ME.balance) + '</b></div>' +
          '<div class="kpi"><small>Earned this month</small><b class="' + (m.earned < 0 ? 'neg' : '') + '">' + usd(m.earned) + '</b></div>' +
          '<div class="kpi"><small>Clicks this month</small><b>' + num(m.clicks) + '</b></div>' +
          '<div class="kpi"><small>Sign-ups this month</small><b>' + num(m.regs) + '</b></div>' +
          '<div class="kpi"><small>First deposits</small><b>' + num(m.ftd) + '</b></div>' +
          '<div class="kpi"><small>Deposits · sum</small><b>' + num(m.deps) + ' · ' + usd(m.dep_sum) + '</b></div>' +
        '</div>' +
        (main ? '<div class="card"><div class="h2"><h2>Your main link</h2><a class="sub" href="#links">All links →</a></div><div class="link-url"><code>' + esc(linkUrl(main)) + '</code><button class="copy" data-copy="' + esc(linkUrl(main)) + '">Copy</button></div></div>' : '') +
        '<div class="grid2">' +
          '<div class="card"><div class="h2"><h2>' + (ME.program === 'cpa' ? 'CPA programme' : 'Level ' + lv.l + ' · ' + lv.rate + '%') + '</h2><span class="sub">' + (lv.custom ? 'Personal rate' : 'This month') + '</span></div>' +
            (ME.program === 'cpa' ? '<p class="muted">You get <b>' + usd(ME.cpa) + '</b> for every new trader whose first live deposit is $' + ME.cfg.cpa_min_dep + ' or more.</p>'
              : '<p class="muted">' + num(lv.deps) + ' deposits by your traders this month.' + (nx ? ' <b>' + (nx.from - lv.deps) + '</b> more to reach level ' + nx.l + ' (' + nx.rate + '%).' : ' You are on the top level.') + '</p><div class="prog"><i style="width:' + (nx ? Math.min(100, Math.round((lv.deps - lv.from) / (nx.from - lv.from) * 100)) : 100) + '%"></i></div><a class="sub" href="#program">See all levels →</a>') +
          '</div>' +
          '<div class="card"><div class="h2"><h2>All time</h2></div><div class="kpis" style="grid-template-columns:1fr 1fr">' +
            '<div><small class="muted">Earned</small><b style="display:block;font:700 20px Sora,sans-serif">' + usd(ME.total.earned) + '</b></div>' +
            '<div><small class="muted">Paid out</small><b style="display:block;font:700 20px Sora,sans-serif">' + usd(ME.total.paid) + '</b></div>' +
            '<div><small class="muted">Sign-ups</small><b style="display:block;font:700 20px Sora,sans-serif">' + num(ME.total.regs) + '</b></div>' +
            '<div><small class="muted">First deposits</small><b style="display:block;font:700 20px Sora,sans-serif">' + num(ME.total.ftd) + '</b></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="card"><div class="h2"><h2>Earnings, last 30 days</h2><a class="sub" href="#stats">Statistics →</a></div>' + barChart(rows) + '</div>';
      bindTips(v);
    },

    async stats(v, live) {
      const st = VIEWS.stats.st || (VIEWS.stats.st = { kind: 'dates', d0: iso(new Date(Date.now() - 29 * 864e5)), d1: iso(new Date()) });
      v.innerHTML = '<div class="card"><div class="filt" style="justify-content:space-between">' +
        '<div class="seg" id="stK">' + [['dates', 'Dates'], ['traders', 'Traders'], ['links', 'Links'], ['countries', 'Countries']].map(([k, n]) => '<button type="button" data-k="' + k + '"' + (st.kind === k ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>' +
        '<div class="filt"><div class="seg" id="stQ"><button type="button" data-q="7">7d</button><button type="button" data-q="30">30d</button><button type="button" data-q="m">Month</button><button type="button" data-q="90">90d</button></div>' +
        '<input type="date" id="stA" value="' + st.d0 + '"><span class="muted">—</span><input type="date" id="stB" value="' + st.d1 + '"></div></div></div>' +
        '<div class="card"><div class="tw" id="stT"><div class="sk"></div></div></div>';
      const load = async () => {
        const s = ++SEQ, t = $('#stT'); t.innerHTML = '<div class="sk"></div>';
        const r = await call('bx_aff_stats', { kind: st.kind, d0: st.d0, d1: st.d1 });
        if (s !== SEQ) return;
        if (!r.ok) { t.innerHTML = '<p class="empty">' + esc(r.error) + '</p>'; return; }
        t.innerHTML = statTable(st.kind, r.rows);
      };
      $$('#stK button').forEach(b => b.onclick = () => { st.kind = b.dataset.k; $$('#stK button').forEach(x => x.classList.toggle('on', x === b)); load(); });
      $$('#stQ button').forEach(b => b.onclick = () => { const q = b.dataset.q, n = new Date(); st.d1 = iso(n); st.d0 = q === 'm' ? iso(new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 1))) : iso(new Date(Date.now() - (q - 1) * 864e5)); $('#stA').value = st.d0; $('#stB').value = st.d1; load(); });
      $('#stA').onchange = e => { st.d0 = e.target.value; load(); }; $('#stB').onchange = e => { st.d1 = e.target.value; load(); };
      if (live()) load();
    },

    async links(v, live) {
      const r = await call('bx_aff_links_list'); if (!live()) return;
      if (!r.ok) { v.innerHTML = '<p class="empty">' + esc(r.error) + '</p>'; return; }
      v.innerHTML = '<div class="card"><div class="h2"><div><h2>Your links</h2><span class="sub">A trader is yours if they sign up within 30 days of clicking.</span></div><button class="btn" type="button" id="lkNew">+ Create link</button></div>' +
        (r.links.length ? '<div class="tw"><table class="t"><thead><tr><th>ID</th><th>Comment</th><th>Goes to</th><th>Link</th><th class="r">Clicks</th><th class="r">Sign-ups</th><th></th></tr></thead><tbody>' +
          r.links.map(l => '<tr><td>' + l.id + '</td><td>' + esc(l.comment || '—') + '</td><td>' + (l.kind === 'register' ? 'Sign-up page' : 'Home page') + '</td><td><div class="link-url" style="min-width:260px"><code>' + esc(linkUrl(l)) + '</code><button class="copy" data-copy="' + esc(linkUrl(l)) + '">Copy</button></div></td><td class="r">' + num(l.clicks) + '</td><td class="r">' + num(l.regs) + '</td><td><button class="btn ghost sm" data-ed="' + l.id + '">Edit</button></td></tr>').join('') +
          '</tbody></table></div>' : '<p class="empty">No links yet.</p>') + '</div>';
      const edit = l => modal('<h3>' + (l ? 'Edit link ' + l.id : 'New link') + '</h3><form><label class="fl"><span>Goes to</span><select name="kind"><option value="main">Home page</option><option value="register">Sign-up page</option></select></label><label class="fl"><span>Comment <i>(only you see it)</i></span><input name="comment" maxlength="60" placeholder="e.g. YouTube channel"></label><p class="err" hidden></p><div class="acts"><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn">Save</button></div></form>', m => {
        const f = $('form', m); if (l) { f.kind.value = l.kind; f.comment.value = l.comment || ''; } f.comment.focus();
        f.onsubmit = async e => { e.preventDefault(); const x = await call('bx_aff_link_save', { lid: l ? l.id : null, kind: f.kind.value, comment: f.comment.value }); if (!x.ok) { const er = $('.err', f); er.hidden = false; er.textContent = x.error; return; } m.remove(); toast('Saved'); route(); };
      });
      $('#lkNew').onclick = () => edit(null);
      $$('[data-ed]', v).forEach(b => b.onclick = () => edit(r.links.find(l => l.id == b.dataset.ed)));
    },

    async promo(v, live) {
      const r = await call('bx_aff_links_list'); if (!live()) return;
      const p = r.ok ? r.promos : [];
      v.innerHTML = '<div class="card"><div class="h2"><div><h2>Your promo codes</h2><span class="sub">Traders who enter your code at sign-up are counted as yours, even without your link.</span></div></div>' +
        (p.length ? '<div class="tw"><table class="t"><thead><tr><th>Code</th><th>Bonus</th><th>Min. deposit</th><th>Status</th><th>Expires</th><th class="r">Used</th><th></th></tr></thead><tbody>' +
          p.map(c => '<tr><td><b>' + esc(c.code) + '</b></td><td>' + (c.pct ? c.pct + '%' : c.amount ? usd(c.amount) : '—') + '</td><td>' + (c.min_dep ? usd(c.min_dep) : '—') + '</td><td>' + (c.active ? '<span class="tag ok">Active</span>' : '<span class="tag">Off</span>') + '</td><td>' + day(c.expires) + '</td><td class="r">' + num(c.uses) + '</td><td><button class="copy" data-copy="' + esc(c.code) + '">Copy</button></td></tr>').join('') +
          '</tbody></table></div>' : '<p class="empty">You have no personal promo code yet.<br>Open a <a href="#support">support ticket</a> to ask for one — tell us the code you would like (for example your channel name).</p>') + '</div>';
    },

    async materials(v, live) {
      const r = await call('bx_aff_links_list'); if (!live()) return;
      const links = r.ok ? r.links.slice().reverse() : [];
      const M = [['assets/aff/b300x250.svg', 'Banner', '300 × 250', 300, 250], ['assets/aff/b728x90.svg', 'Banner', '728 × 90', 728, 90], ['assets/aff/b1080.svg', 'Social post', '1080 × 1080', 1080, 1080], ['assets/shot-desk.jpg', 'Screenshot', 'Desktop', 0, 0], ['assets/shot-phone.jpg', 'Screenshot', 'Phone', 0, 0], ['assets/hero.svg', 'Illustration', 'Hero', 0, 0]];
      v.innerHTML = '<div class="card"><div class="h2"><div><h2>Promo materials</h2><span class="sub">Every code below already contains your link. Pick the link to use:</span></div><select class="inp" id="mtL" style="width:auto">' + links.map(l => '<option value="' + l.id + '">' + l.id + (l.comment ? ' · ' + esc(l.comment) : '') + '</option>').join('') + '</select></div>' +
        '<p class="muted" style="font-size:13px">Rules: always keep the risk warning visible, never promise profit, and do not show materials in countries where Bintex is not available.</p></div>' +
        '<div class="mats">' + M.map((m, i) => '<div class="mat"><div class="pv"><img src="' + m[0] + '" alt="' + esc(m[1]) + '" loading="lazy"></div><div class="mi"><div><b>' + m[1] + '</b><small>' + m[2] + '</small></div><div style="display:flex;gap:6px"><a class="btn ghost sm" href="' + m[0] + '" download>Download</a><button class="btn sm" data-code="' + i + '">Get code</button></div></div></div>').join('') + '</div>';
      $$('[data-code]', v).forEach(b => b.onclick = () => {
        const m = M[b.dataset.code], l = links.find(x => x.id == $('#mtL').value) || links[0]; if (!l) return toast('Create a link first');
        const code = '<a href="' + linkUrl(l) + '" target="_blank" rel="noopener"><img src="' + ORIGIN + '/' + m[0] + '"' + (m[3] ? ' width="' + Math.min(m[3], 600) + '"' : '') + ' alt="Bintex"></a>';
        modal('<h3>' + m[1] + ' · ' + m[2] + '</h3><textarea class="code" readonly>' + esc(code) + '</textarea><div class="acts"><button type="button" class="btn ghost" data-x>Close</button><button type="button" class="btn" data-copy="' + esc(code) + '">Copy code</button></div>');
      });
    },

    async subs(v, live) {
      const r = await call('bx_aff_subs'); if (!live()) return;
      const u = ORIGIN + '/partners.html?sub=' + ME.id;
      v.innerHTML = '<div class="card"><div class="h2"><div><h2>Invite partners</h2><span class="sub">You get ' + (r.pct || CFG.sub_pct) + '% of everything the partners you invite earn — paid by Bintex, not taken from them.</span></div></div><div class="link-url"><code>' + esc(u) + '</code><button class="copy" data-copy="' + esc(u) + '">Copy</button></div></div>' +
        '<div class="card"><div class="h2"><h2>Your sub-affiliates</h2><span class="sub">' + (r.ok ? r.list.length : 0) + ' partners</span></div>' +
        (r.ok && r.list.length ? '<div class="tw"><table class="t"><thead><tr><th>Partner</th><th>Email</th><th>Joined</th><th class="r">You earned</th></tr></thead><tbody>' + r.list.map(s => '<tr><td>#' + s.id + '</td><td>' + esc(s.email) + '</td><td>' + day(s.created) + '</td><td class="r">' + usd(s.earned) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="empty">Nobody has joined with your invite link yet.</p>') + '</div>';
    },

    async payouts(v, live) {
      const r = await call('bx_aff_payouts'); if (!live()) return;
      if (!r.ok) { v.innerHTML = '<p class="empty">' + esc(r.error) + '</p>'; return; }
      const pend = r.list.some(x => x.status === 'pending');
      const st = { pending: '<span class="tag wait">Pending</span>', paid: '<span class="tag ok">Paid</span>', rejected: '<span class="tag bad">Rejected</span>' };
      v.innerHTML = '<div class="grid2"><div class="card"><div class="h2"><h2>Request a payout</h2><span class="sub">Available ' + usd(r.balance) + '</span></div>' +
        (pend ? '<p class="muted">You have a payout waiting. You can request the next one after it is paid.</p>' :
        '<form id="poF"><label class="fl"><span>Amount, USD (min $' + r.min + ')</span><input name="amount" type="number" min="' + r.min + '" step="0.01" max="' + Math.max(0, r.balance) + '" required></label>' +
        '<label class="fl"><span>Network</span><select name="net"><option value="usdt_trc20">USDT · TRON (TRC-20)</option><option value="usdt_bep20">USDT · BNB Chain (BEP-20)</option></select></label>' +
        '<label class="fl"><span>Your wallet address</span><input name="address" autocomplete="off" spellcheck="false" required></label><p class="err" hidden></p>' +
        '<button class="btn wide"' + (r.balance < r.min ? ' disabled' : '') + '>Request payout</button>' + (r.balance < r.min ? '<p class="tiny">You can request a payout once your balance reaches $' + r.min + '.</p>' : '<p class="tiny">Check the address and network carefully — crypto transfers cannot be reversed.</p>') + '</form>') +
        '</div><div class="card"><div class="h2"><h2>How payouts work</h2></div><ul class="muted" style="padding-left:18px;display:grid;gap:6px"><li>Minimum $' + r.min + ', one request at a time.</li><li>The partner team checks the request and sends USDT, usually within 1–3 business days.</li><li>The transaction ID appears in the history below.</li><li>If a request is rejected, the amount returns to your balance and the reason is shown.</li></ul></div></div>' +
        '<div class="card"><div class="h2"><h2>Payout history</h2></div>' + (r.list.length ? '<div class="tw"><table class="t"><thead><tr><th>Date</th><th class="r">Amount</th><th>Network</th><th>Address</th><th>Status</th><th>Details</th></tr></thead><tbody>' +
          r.list.map(p => '<tr><td>' + dt(p.created) + '</td><td class="r">' + usd(p.amount) + '</td><td>' + (p.net === 'usdt_trc20' ? 'TRC-20' : 'BEP-20') + '</td><td><code>' + esc(p.address.slice(0, 6) + '…' + p.address.slice(-4)) + '</code></td><td>' + st[p.status] + '</td><td>' + (p.txid ? '<button class="copy" data-copy="' + esc(p.txid) + '">Copy txid</button>' : esc(p.reason || '')) + '</td></tr>').join('') +
          '</tbody></table></div>' : '<p class="empty">No payouts yet.</p>') + '</div>';
      const f = $('#poF'); if (f) f.onsubmit = async e => {
        e.preventDefault(); const b = $('button', f); b.disabled = true;
        const x = await call('bx_aff_payout_new', { amount: +f.amount.value, net: f.net.value, address: f.address.value.trim() }); b.disabled = false;
        if (!x.ok) { const er = $('.err', f); er.hidden = false; er.textContent = x.error; return; }
        toast('Payout requested'); refreshMe(); route();
      };
    },

    async program(v) {
      const lv = ME.level;
      v.innerHTML = '<div class="card"><div class="h2"><div><h2>Your programme: ' + (ME.program === 'cpa' ? 'CPA' : 'RevShare') + '</h2><span class="sub">' + (ME.program === 'cpa' ? usd(ME.cpa) + ' per new trader with a first live deposit of $' + ME.cfg.cpa_min_dep + '+' : 'Current rate ' + lv.rate + '%' + (lv.custom ? ' (personal)' : '')) + '</span></div><a class="btn ghost sm" href="#support">Change programme</a></div></div>' +
        '<div class="card"><div class="h2"><div><h2>RevShare levels</h2><span class="sub">Counted from live deposits made by your traders in the current calendar month (UTC). Level resets on the 1st.</span></div></div><div class="lvl-row">' + lvlCards(ME.program === 'rev' && !lv.custom ? lv.l : 0) + '</div></div>' +
        '<div class="grid2"><div class="card"><h2 style="font-size:17px;margin-bottom:10px">How RevShare is counted</h2><p class="muted">For every settled live trade of your trader: Bintex result × your rate. Bintex result is the amount the trader lost, or minus the amount they won. Practice trades, bonuses and refunds never count. Earnings can be negative on some days.</p></div>' +
        '<div class="card"><h2 style="font-size:17px;margin-bottom:10px">Sub-affiliate</h2><p class="muted">Invite other partners with your <a href="#subs">invite link</a> and get ' + ME.cfg.sub_pct + '% of everything they earn, on top of their own commission.</p></div></div>';
    },

    async support(v, live) {
      const r = await call('bx_aff_tickets'); if (!live()) return;
      const st = { open: '<span class="tag wait">Waiting</span>', answered: '<span class="tag ok">Answered</span>', closed: '<span class="tag">Closed</span>' };
      v.innerHTML = '<div class="grid2"><div class="card"><div class="h2"><h2>New ticket</h2></div><form id="tkF"><label class="fl"><span>Subject</span><input name="subject" maxlength="80" required></label><label class="fl"><span>Message</span><textarea name="msg" maxlength="2000" required></textarea></label><p class="err" hidden></p><button class="btn wide">Send</button></form></div>' +
        '<div class="card"><div class="h2"><h2>Your tickets</h2></div>' + (r.ok && r.list.length ? '<div style="display:grid;gap:10px">' + r.list.map(t => '<div class="ticket"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(t.subject) + '</b>' + st[t.status] + '</div><small class="muted">' + dt(t.created) + '</small><p>' + esc(t.msg).replace(/\n/g, '<br>') + '</p>' + (t.reply ? '<div class="rep"><small class="muted">Bintex partner team · ' + dt(t.replied) + '</small><p>' + esc(t.reply).replace(/\n/g, '<br>') + '</p></div>' : '') + '</div>').join('') + '</div>' : '<p class="empty">No tickets yet.</p>') + '</div></div>';
      const f = $('#tkF'); f.onsubmit = async e => {
        e.preventDefault(); const b = $('button', f); b.disabled = true;
        const x = await call('bx_aff_ticket_new', { subject: f.subject.value, msg: f.msg.value }); b.disabled = false;
        if (!x.ok) { const er = $('.err', f); er.hidden = false; er.textContent = x.error; return; }
        toast('Ticket sent'); route();
      };
    },

    async faq(v) {
      v.innerHTML = '<div class="card"><div class="faq" style="max-width:none">' + $('#faq .faq').innerHTML + '</div></div><div class="card"><h2 style="font-size:17px;margin-bottom:10px">Partner terms</h2><ol class="muted" style="padding-left:20px;display:grid;gap:6px">' + $('#terms ol').innerHTML + '</ol></div>';
    },

    async settings(v) {
      v.innerHTML = '<div class="grid2"><div class="card"><div class="h2"><h2>Account</h2></div><div style="display:grid;gap:10px">' +
        '<div><small class="muted">Partner ID</small><div><b>#' + ME.id + '</b></div></div><div><small class="muted">Name</small><div>' + esc(ME.name) + '</div></div><div><small class="muted">Email</small><div>' + esc(ME.email) + '</div></div><div><small class="muted">Telegram</small><div>' + esc(ME.telegram || '—') + '</div></div><div><small class="muted">Partner since</small><div>' + day(ME.created) + '</div></div>' +
        '<div><small class="muted">Theme</small><div><button class="btn ghost sm themeto" type="button">Switch light / dark</button></div></div></div></div>' +
        '<div class="card"><div class="h2"><h2>Change password</h2></div><form id="pwF"><label class="fl"><span>Current password</span><input name="o" type="password" autocomplete="current-password" required></label><label class="fl"><span>New password (8+ characters)</span><input name="n" type="password" autocomplete="new-password" minlength="8" required></label><p class="err" hidden></p><button class="btn wide">Save password</button><p class="tiny">Other devices will be logged out.</p></form></div></div>';
      $('.themeto', v).onclick = () => $('.themebtn').click();
      const f = $('#pwF'); f.onsubmit = async e => {
        e.preventDefault(); const x = await call('bx_aff_passwd', { oldp: f.o.value, newp: f.n.value });
        if (!x.ok) { const er = $('.err', f); er.hidden = false; er.textContent = x.error; return; }
        f.reset(); $('.err', f).hidden = true; toast('Password changed');
      };
    }
  };

  // ---------- statistics tables ----------
  function statTable(kind, rows) {
    if (!rows.length) return '<p class="empty">No data for these dates.</p>';
    const sum = k => rows.reduce((a, r) => a + (+r[k] || 0), 0);
    const e = v => '<td class="r ' + (v < 0 ? 'neg' : v > 0 ? 'pos' : '') + '">' + usd(v) + '</td>';
    if (kind === 'dates') return '<table class="t"><thead><tr><th>Date</th><th class="r">Clicks</th><th class="r">Sign-ups</th><th class="r">First deposits</th><th class="r">Deposits</th><th class="r">Deposit sum</th><th class="r">Earned</th></tr></thead><tbody>' +
      rows.map(r => '<tr><td>' + day(r.k) + '</td><td class="r">' + num(r.clicks) + '</td><td class="r">' + num(r.regs) + '</td><td class="r">' + num(r.ftd) + '</td><td class="r">' + num(r.deps) + '</td><td class="r">' + usd(r.dep_sum) + '</td>' + e(r.earned) + '</tr>').join('') +
      '</tbody><tfoot><tr><td>Total</td><td class="r">' + num(sum('clicks')) + '</td><td class="r">' + num(sum('regs')) + '</td><td class="r">' + num(sum('ftd')) + '</td><td class="r">' + num(sum('deps')) + '</td><td class="r">' + usd(sum('dep_sum')) + '</td>' + e(sum('earned')) + '</tr></tfoot></table>';
    if (kind === 'traders') return '<table class="t"><thead><tr><th>Trader</th><th>Signed up</th><th>Country</th><th>Link</th><th>First deposit</th><th class="r">Deposits</th><th class="r">Bintex result</th><th class="r">You earned</th></tr></thead><tbody>' +
      rows.map(r => '<tr><td>#' + r.id + '</td><td>' + day(r.reg) + '</td><td>' + cc(r.cc) + '</td><td>' + (r.link || 'promo') + '</td><td>' + (r.ftd_at ? day(r.ftd_at) : '<span class="muted">—</span>') + '</td><td class="r">' + usd(r.dep_sum) + '</td>' + e(r.pl) + e(r.earned) + '</tr>').join('') +
      '</tbody><tfoot><tr><td colspan="5">Total · ' + rows.length + ' traders</td><td class="r">' + usd(sum('dep_sum')) + '</td>' + e(sum('pl')) + e(sum('earned')) + '</tr></tfoot></table>';
    if (kind === 'links') return '<table class="t"><thead><tr><th>Link</th><th>Comment</th><th class="r">Clicks</th><th class="r">Sign-ups</th><th class="r">First deposits</th><th class="r">Conversion</th><th class="r">Earned</th></tr></thead><tbody>' +
      rows.map(r => '<tr><td>' + r.id + '</td><td>' + esc(r.comment || '—') + '</td><td class="r">' + num(r.clicks) + '</td><td class="r">' + num(r.regs) + '</td><td class="r">' + num(r.ftd) + '</td><td class="r">' + (r.clicks ? (r.regs / r.clicks * 100).toFixed(1) + '%' : '—') + '</td>' + e(r.earned) + '</tr>').join('') +
      '</tbody></table>';
    return '<table class="t"><thead><tr><th>Country</th><th class="r">Clicks</th><th class="r">Sign-ups</th><th class="r">First deposits</th><th class="r">Earned</th></tr></thead><tbody>' +
      rows.map(r => '<tr><td>' + cc(r.cc) + '</td><td class="r">' + num(r.clicks) + '</td><td class="r">' + num(r.regs) + '</td><td class="r">' + num(r.ftd) + '</td>' + e(r.earned) + '</tr>').join('') + '</tbody></table>';
  }

  // ---------- 30-day earnings bars (single series; negative days drop below the zero line) ----------
  function barChart(rows) {
    if (!rows.length) return '<p class="empty">No data yet.</p>';
    const vals = rows.map(r => +r.earned || 0), mx = Math.max(0, ...vals), mn = Math.min(0, ...vals), span = (mx - mn) || 1, z = mx / span * 100;
    if (!vals.some(Boolean)) return '<div class="chart"><div class="zero" style="bottom:0"></div></div><div class="chart-x"><span>' + day(rows[0].k) + '</span><span class="muted">No earnings in the last 30 days yet</span><span>' + day(rows[rows.length - 1].k) + '</span></div>';
    return '<div class="chart" style="align-items:stretch">' + rows.map(r => { const e = +r.earned || 0, h = Math.abs(e) / span * 100; return '<div style="flex:1;position:relative" data-tip="' + esc(day(r.k) + ' · ' + usd(e, true) + ' · ' + r.regs + ' sign-ups') + '"><div class="bar' + (e < 0 ? ' neg' : '') + '" style="position:absolute;left:0;right:0;height:' + Math.max(e ? 1.5 : 0, h) + '%;' + (e < 0 ? 'top:' + z + '%' : 'bottom:' + (100 - z) + '%') + '"></div></div>'; }).join('') + '<div class="zero" style="top:' + z + '%"></div></div><div class="chart-x"><span>' + day(rows[0].k) + '</span><span>' + day(rows[rows.length - 1].k) + '</span></div>';
  }
  function bindTips(root) {
    let tip = null;
    root.addEventListener('pointermove', e => { const t = e.target.closest('[data-tip]'); if (!t) { tip && tip.remove(); tip = null; return; } if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip); } tip.textContent = t.dataset.tip; const w = tip.offsetWidth; tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, e.clientX - w / 2)) + 'px'; tip.style.top = (e.clientY - 46) + 'px'; });
    root.addEventListener('pointerleave', () => { tip && tip.remove(); tip = null; });
  }

  boot();
  if (/^(file:|http:\/\/127\.0\.0\.1)/.test(location.href)) window.__bxp = { route, VIEWS };
})();
