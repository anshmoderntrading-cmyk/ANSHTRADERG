/* Bintex email confirmation window: 2-step login, withdrawals, settings changes and account deletion.
   The server makes a pending request; we email a one-time link (Supabase Auth); opening the link on any device
   confirms it (confirm.html); this window waits and continues by itself. */
window.BXTFA = (function () {
  const css = `
.tfa{position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:18px;background:rgba(3,7,24,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:tfaF .18s ease}
.tfa-c{--bg:#111a3a;--tx:#EEF2FF;--mu:#94A3CF;--ln:rgba(148,163,207,.16);--f2:#1a2550;position:relative;width:100%;max-width:380px;background:var(--bg);color:var(--tx);border:1px solid var(--ln);border-radius:22px;padding:26px 22px 20px;text-align:center;box-shadow:0 30px 80px -20px rgba(0,0,0,.6);animation:tfaU .24s cubic-bezier(.2,.9,.3,1.2);font-family:Inter,system-ui,sans-serif}
[data-theme=light] .tfa-c{--bg:#fff;--tx:#0F172A;--mu:#64748B;--ln:#E5E7EB;--f2:#F3F5F9}
.tfa-x{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;border:0;background:var(--f2);color:var(--mu);font-size:16px;cursor:pointer}
.tfa-ic{width:74px;height:74px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;position:relative;background:radial-gradient(circle at 30% 25%,rgba(61,90,254,.35),rgba(30,123,255,.08) 70%)}
.tfa-ic::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid rgba(30,123,255,.35);border-top-color:#1E7BFF;animation:tfaS 1.4s linear infinite}
.tfa.done .tfa-ic::after{display:none}
.tfa-ic.red{background:radial-gradient(circle at 30% 25%,rgba(239,68,68,.35),rgba(239,68,68,.08) 70%)}.tfa-ic.red::after{border-color:rgba(239,68,68,.3);border-top-color:#EF4444}
.tfa small.k{display:block;color:var(--mu);font-size:13px;font-weight:600;letter-spacing:.4px;text-transform:uppercase}
.tfa h3{margin:4px 0 10px;font-size:22px;font-weight:800;letter-spacing:-.3px}
.tfa p{margin:0 0 14px;color:var(--mu);font-size:14.5px;line-height:1.5}.tfa p b{color:var(--tx);word-break:break-all}
.tfa-st{display:flex;align-items:center;justify-content:center;gap:9px;padding:12px;border-radius:14px;background:var(--f2);font-size:13.5px;font-weight:600;margin-bottom:12px}
.tfa-st i{width:8px;height:8px;border-radius:50%;background:#F5A524;box-shadow:0 0 0 0 rgba(245,165,36,.6);animation:tfaP 1.4s infinite}
.tfa-st em{font-style:normal;color:var(--mu);font-variant-numeric:tabular-nums;margin-left:auto}
.tfa.ok .tfa-st i{background:#22C55E;animation:none}
.tfa-cd{display:block;position:relative;border:1.5px solid var(--ln);border-radius:14px;padding:16px 14px 10px;margin:4px 0 12px;text-align:left}
.tfa-cd:focus-within{border-color:#3B82F6}
.tfa-cd span{position:absolute;top:-9px;left:12px;padding:0 6px;background:var(--bg);color:var(--mu);font-size:12px;font-weight:600}
.tfa-cd input{width:100%;border:0;outline:0;background:none;color:var(--tx);font-size:22px;font-weight:700;letter-spacing:6px;font-family:inherit}
.tfa-cd input::placeholder{letter-spacing:0;font-size:16px;font-weight:500;color:var(--mu)}
.tfa-rs{border:0;background:none;color:#3B82F6;font-weight:700;font-size:13.5px;cursor:pointer;padding:4px 8px;margin-bottom:14px}.tfa-rs:disabled{color:var(--mu);cursor:default}
.tfa-b{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tfa-b button{height:48px;border-radius:13px;border:0;font-weight:700;font-size:15px;cursor:pointer;font-family:inherit}
.tfa-b .g{background:var(--f2);color:var(--tx)}.tfa-b .p{background:linear-gradient(135deg,#1E7BFF,#3D5AFE);color:#fff}
.tfa-b .r{background:linear-gradient(135deg,#EF4444,#DC2626);color:#fff;box-shadow:0 8px 20px -8px rgba(239,68,68,.7)}
.tfa-b.one{grid-template-columns:1fr}
.tfa-note{font-size:12.5px!important;text-align:left;background:var(--f2);border-radius:12px;padding:10px 12px;margin-top:-2px!important}
@keyframes tfaF{from{opacity:0}}@keyframes tfaU{from{opacity:0;transform:translateY(14px) scale(.97)}}@keyframes tfaS{to{transform:rotate(360deg)}}
@keyframes tfaP{70%{box-shadow:0 0 0 8px rgba(245,165,36,0)}100%{box-shadow:0 0 0 0 rgba(245,165,36,0)}}`;
  const SH = '<svg width="38" height="38" viewBox="0 0 24 24"><defs><linearGradient id="tfg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B82F6"/><stop offset="1" stop-color="#6D28D9"/></linearGradient></defs><path d="M12 2 4 5v6.2c0 5 3.4 9.3 8 10.8 4.6-1.5 8-5.8 8-10.8V5z" fill="url(#tfg)"/><path d="m8.5 12 2.4 2.4 4.6-4.8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const MAIL = '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>';
  const BIN = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';
  const T = { login: ['Log in', 'Approve this login'], wd: ['Withdrawal', 'Confirm withdrawal'], set: ['Security', 'Confirm the change'], delete: ['Delete account', 'Confirm deletion'] };
  let styled = false;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function box(html, cls) {
    if (!styled) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); styled = true; }
    const d = document.createElement('div'); d.className = 'tfa ' + (cls || ''); d.innerHTML = '<div class="tfa-c">' + html + '</div>'; document.body.appendChild(d); return d;
  }
  // ask before deleting: returns a promise of true/false
  function askDelete() {
    return new Promise(res => {
      const d = box('<button class="tfa-x" aria-label="Close">✕</button><div class="tfa-ic red">' + BIN + '</div><small class="k">Account</small><h3>Delete my account and data</h3>' +
        '<p>Your Bintex account, balances, trade history and personal data will be erased for good. It cannot be restored later.</p>' +
        '<p class="tfa-note">We will email you a link. The account is deleted only when you open that link, and this email can never be used to sign up on Bintex again.</p>' +
        '<div class="tfa-b"><button class="g">Cancel</button><button class="r">Request deletion</button></div>', 'done');
      const close = v => { d.remove(); res(v); };
      d.querySelector('.tfa-x').onclick = d.querySelector('.g').onclick = () => close(false);
      d.querySelector('.r').onclick = () => close(true);
      d.onclick = e => { if (e.target === d) close(false); };
    });
  }
  /* run({ email, kind, poll: async () => ({done, expired, gone, error}) , send: async () => ({ok,error}) }) → resolves true when confirmed, false when cancelled */
  function run(o) {
    return new Promise(res => {
      const t = T[o.kind] || T.set, red = o.kind === 'delete';
      const d = box('<button class="tfa-x" aria-label="Close">✕</button><div class="tfa-ic' + (red ? ' red' : '') + '">' + (red ? MAIL.replace('#3B82F6', '#EF4444') : SH) + '</div>' +
        '<small class="k">' + t[0] + ' · 2-step verification</small><h3>' + t[1] + '</h3>' +
        (red ? '<p>We sent a deletion link to <b>' + esc(o.email) + '</b>. Open the link in that email — your account is deleted permanently as soon as you open it.</p>'
          : '<p>We emailed <b>' + esc(o.email) + '</b>. Enter the code from the email, or just open the link in it.</p>' +
        '<label class="tfa-cd"><span>Code</span><input inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="Enter code"></label>') +
        '<div class="tfa-st"><i></i><span class="m">Waiting for confirmation…</span><em class="tm">15:00</em></div>' +
        '<button class="tfa-rs" disabled>Resend link</button>' +
        '<div class="tfa-b' + (red ? ' one' : '') + '"><button class="g">Cancel</button>' + (red ? '' : '<button class="p">Confirm</button>') + '</div>');
      const $ = s => d.querySelector(s), t0 = Date.now(); let last = 0, stop = false, busy = false;
      const end = v => { stop = true; clearInterval(iv); clearInterval(pv); setTimeout(() => d.remove(), v ? 650 : 0); res(v); };
      const msg = (m, ok) => { $('.m').textContent = m; d.classList.toggle('ok', !!ok); };
      async function send() {
        $('.tfa-rs').disabled = true; msg('Sending email…');
        const r = await o.send(); last = Date.now();
        if (!r.ok) { msg(/too many/i.test(r.error || '') ? 'Email limit reached — try again in about an hour' : (r.error || 'Email not sent')); last = Date.now() - 30000; } else msg('Waiting for confirmation…');
      }
      async function check(manual) {
        if (busy || stop) return; busy = true;
        try {
          const r = await o.poll();
          if (r.done) { d.classList.add('done'); msg(o.kind === 'delete' ? 'Confirmed — account deleted' : 'Confirmed', true); return end(true); }
          if (r.gone || r.expired) { msg('This request expired. Close and try again.'); return; }
          if (manual) msg('Not confirmed yet — open the link in your email.');
        } finally { busy = false; }
      }
      const iv = setInterval(() => {
        const left = Math.max(0, 900 - Math.floor((Date.now() - t0) / 1000));
        $('.tm').textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
        const w = Math.ceil((60000 - (Date.now() - last)) / 1000);
        $('.tfa-rs').disabled = w > 0; $('.tfa-rs').textContent = w > 0 ? 'Resend link in ' + w + 's' : 'Resend link';
        if (!left) { msg('Link expired. Close and try again.'); clearInterval(pv); }
      }, 1000);
      const pv = setInterval(() => check(false), 3000);
      $('.tfa-x').onclick = $('.g').onclick = () => end(false);
      if (!red) $('.p').onclick = async () => {
        const v = $('.tfa-cd input').value.replace(/\D/g, '');
        if (!v) return check(true);
        if (v.length < 6) return msg('Enter the full code from the email');
        $('.p').disabled = true; msg('Checking code…');
        const a = await window.BXS.verifyCode(o.email, v);
        if (a.ok) { const c = await window.BXS.rpcAs('bx_tfa_confirm', a.jwt); if (!c.ok) msg(c.error || 'Could not confirm'); else await check(false); }
        else msg(a.error);
        $('.p').disabled = false;
      };
      if (!red) $('.tfa-cd input').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); };
      $('.tfa-rs').onclick = send;
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check(false); });
      send();
    });
  }
  return { run, askDelete };
})();
