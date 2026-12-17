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
  return { rpc, get, device };
})();
