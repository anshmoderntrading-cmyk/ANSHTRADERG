/* Partner link capture: ?aff=1234567 on any Bintex page. Counts one click per visit and remembers the link for 30 days. */
(function () {
  try {
    const q = new URLSearchParams(location.search), v = q.get('aff');
    if (v && /^\d{7}$/.test(v)) {
      localStorage.setItem('bx_aff', JSON.stringify({ id: v, t: Date.now() }));
      if (sessionStorage.getItem('bx_aff_c') !== v && window.BXS) { sessionStorage.setItem('bx_aff_c', v); window.BXS.rpc('bx_aff_click', { link: +v }); }
    }
  } catch (e) {}
  window.BXAFF = function () {
    try { const a = JSON.parse(localStorage.getItem('bx_aff') || 'null'); if (a && Date.now() - a.t < 30 * 864e5) return a.id; } catch (e) {}
    return null;
  };
})();
