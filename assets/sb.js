/* Bintex server calls (Supabase). The key below is the public "publishable" key; all writes go through password/session-checked functions. */
window.BXS = (function () {
  const URL = 'https://zwnqdyvwyqixmyhejxdo.supabase.co', KEY = 'sb_publishable_kf_JPta6uNR_UGg-5CkGAA_v2Sq-Yjn';
  async function rpc(fn, args, opts) {
    try {
      const r = await fetch(URL + '/rest/v1/rpc/' + fn, Object.assign({ method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) }, opts || {}));
      if (!r.ok) return { ok: false, net: true, error: 'Server error (' + r.status + '). Try again.' };
      return await r.json();
    } catch (e) { return { ok: false, net: true, error: 'No internet connection. Try again.' }; }
  }
  async function get(path) { const r = await fetch(URL + '/rest/v1/' + path, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
  function device() { try { let d = localStorage.getItem('bintex_dev'); if (!d) { d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem('bintex_dev', d); } return d; } catch (e) { return ''; } }
  // email confirmation through Supabase Auth: sends a one-time link; clicking it marks the address confirmed
  async function otp(email, back) {
    try {
      const r = await fetch(URL + '/auth/v1/otp?redirect_to=' + encodeURIComponent(back), { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, create_user: true, data: { app: 'bintex' } }) });
      if (r.ok) return { ok: true };
      let j = {}; try { j = await r.json(); } catch (e) {}
      const m = j.msg || j.error_description || j.message || '';
      if (r.status === 429 || /rate limit/i.test(m)) return { ok: false, error: 'Too many emails. Wait a few minutes and try again.' };
      return { ok: false, error: m || ('Could not send email (' + r.status + ')') };
    } catch (e) { return { ok: false, error: 'No internet connection. Try again.' }; }
  }
  // call a function as the person who just opened the emailed link (their fresh Supabase Auth sign-in)
  async function rpcAs(fn, jwt, args) {
    try {
      const r = await fetch(URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + jwt, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
      if (!r.ok) return { ok: false, error: r.status === 401 ? 'This link has expired. Request a new one.' : 'Server error (' + r.status + '). Try again.' };
      return await r.json();
    } catch (e) { return { ok: false, error: 'No internet connection. Try again.' }; }
  }
  // the code printed in the email (same email as the link) → a fresh sign-in token
  async function verifyCode(email, code) {
    try {
      const r = await fetch(URL + '/auth/v1/verify', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'email', email, token: code }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.access_token) return { ok: true, jwt: j.access_token };
      return { ok: false, error: r.status === 429 ? 'Too many tries. Wait a minute.' : 'Wrong or expired code' };
    } catch (e) { return { ok: false, error: 'No internet connection. Try again.' }; }
  }
  const back = () => location.origin + location.pathname.replace(/[^/]*$/, '') + 'app.html?verified=1';
  async function fn(name, body) {
    try {
      const r = await fetch(URL + '/functions/v1/' + name, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
      let j = null; try { j = await r.json(); } catch (e) {}
      if (j && typeof j === 'object') return j;
      return { ok: false, net: true, error: 'Server error (' + r.status + '). Try again.' };
    } catch (e) { return { ok: false, net: true, error: 'No internet connection. Try again.' }; }
  }
  return { rpc, get, device, otp, rpcAs, back, verifyCode, fn };
})();
