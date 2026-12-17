// Bintex login/register — language, validation, password eye/strength.
// Demo accounts are stored only in this browser (localStorage); after sign-in we open app.html.
(function(){
  const T = {
    en: {
      back:"Home", loginTitle:"Welcome back", loginSub:"New to Bintex? <a href='register.html'>Create account</a>",
      regTitle:"Create your account", regSub:"Already have an account? <a href='login.html'>Log in</a>",
      email:"Email", password:"Password", promo:"Promo code", promoBtn:"+ Have a promo code?",
      remember:"Remember me", forgot:"Forgot password?", signin:"Log in", signup:"Create account",
      agree:"I am 18+ and accept the <a href='rules.html' target='_blank'>Rules</a> and <a href='rules.html#privacy' target='_blank'>Privacy Policy</a>",
      or:"or continue with", secure:"256-bit SSL secured",
      eEmail:"Enter a valid email", ePass:"Password must be at least 8 characters", ePassL:"Enter your password", eAgree:"Please accept to continue",
      notConnected:"Google and Facebook sign-in are not available in demo mode. Please use email.",
      eExists:"An account with this email already exists. Log in instead.", eNoUser:"No account with this email on this device. Create one first.", eWrong:"Wrong password",
      risk:"Trading is risky. You can lose your money."
    },
    hi: {
      back:"होम", loginTitle:"फिर से स्वागत है", loginSub:"Bintex पर नए हैं? <a href='register.html'>अकाउंट बनाएँ</a>",
      regTitle:"अपना अकाउंट बनाएँ", regSub:"पहले से अकाउंट है? <a href='login.html'>लॉग इन करें</a>",
      email:"ईमेल", password:"पासवर्ड", promo:"प्रोमो कोड", promoBtn:"+ प्रोमो कोड है?",
      remember:"मुझे याद रखें", forgot:"पासवर्ड भूल गए?", signin:"लॉग इन", signup:"अकाउंट बनाएँ",
      agree:"मैं 18+ हूँ और <a href='rules.html' target='_blank'>नियम</a> व <a href='rules.html#privacy' target='_blank'>प्राइवेसी पॉलिसी</a> स्वीकार करता/करती हूँ",
      or:"या इससे जारी रखें", secure:"256-bit SSL से सुरक्षित",
      eEmail:"सही ईमेल डालें", ePass:"पासवर्ड कम से कम 8 अक्षर का हो", ePassL:"पासवर्ड डालें", eAgree:"आगे बढ़ने के लिए स्वीकार करें",
      notConnected:"डेमो में Google और Facebook लॉगिन उपलब्ध नहीं है। कृपया ईमेल इस्तेमाल करें।",
      eExists:"इस ईमेल से अकाउंट पहले से है। लॉग इन करें।", eNoUser:"इस डिवाइस पर इस ईमेल का अकाउंट नहीं है। पहले अकाउंट बनाएँ।", eWrong:"गलत पासवर्ड",
      risk:"ट्रेडिंग में जोखिम है। आप अपना पैसा खो सकते हैं।"
    }
  };
  let lang = 'en';
  try { lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('bintex_lang') || ((navigator.language||'').startsWith('hi') ? 'hi' : 'en'); } catch(e){}
  if (!T[lang]) lang = 'en';
  const sel = document.getElementById('lang');
  function apply(){
    const d = T[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(el => { if (d[el.dataset.t] != null) el.innerHTML = d[el.dataset.t]; });
    sel.value = lang;
    try { localStorage.setItem('bintex_lang', lang); } catch(e){}
  }
  sel.addEventListener('change', () => { lang = sel.value; apply(); });
  apply();

  // password eye
  document.querySelectorAll('.eye').forEach(b => b.addEventListener('click', () => {
    const i = b.parentElement.querySelector('input');
    const show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    b.innerHTML = show ? EYE_OFF : EYE;
  }));

  // strength meter
  const meter = document.querySelector('.meter i');
  const pw = document.getElementById('password');
  if (meter) pw.addEventListener('input', () => {
    const v = pw.value; let s = 0;
    if (v.length >= 8) s++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/\d/.test(v)) s++; if (/[^A-Za-z0-9]/.test(v)) s++;
    meter.style.width = (v ? Math.max(1, s) * 25 : 0) + '%';
    meter.style.background = ['#FF6B7A','#FF6B7A','#FFB547','#19C3FF','#2BD37E'][s];
  });

  // promo toggle
  const pb = document.querySelector('.promo-btn');
  if (pb) pb.addEventListener('click', () => {
    const f = document.getElementById('promoField'); f.hidden = false; pb.hidden = true; f.querySelector('input').focus();
  });
  // prefill promo from ?promo= or ?lid=
  const pin = document.getElementById('promo');
  if (pin) { const q = new URLSearchParams(location.search); const v = q.get('promo') || q.get('lid'); if (v) { pin.value = v; document.getElementById('promoField').hidden = false; if (pb) pb.hidden = true; } }

  const note = document.getElementById('note');
  const showNote = () => { note.innerHTML = T[lang].notConnected; note.classList.add('on'); };
  document.querySelectorAll('.social button').forEach(b => b.addEventListener('click', e => { e.preventDefault(); showNote(); }));

  const fg = document.getElementById('forgot');
  if (fg) fg.addEventListener('click', e => { e.preventDefault(); note.innerHTML = lang==='hi' ? 'पासवर्ड भूल गए? अपना ईमेल लिखकर सपोर्ट से संपर्क करें।' : 'Forgot your password? Contact Bintex support with your account email.'; note.classList.add('on'); });
  try { const ss = JSON.parse(localStorage.getItem('bintex_session') || 'null'); if (ss && ss.token) location.replace('app.html'); else if (ss) localStorage.removeItem('bintex_session'); } catch(e){}
  try { const m = new URLSearchParams(location.search).get('m'); const mm = sessionStorage.getItem('bintex_msg'); if (mm) { sessionStorage.removeItem('bintex_msg'); setTimeout(() => { note.innerHTML = mm.replace(/[<>&]/g, ''); note.classList.add('on'); }, 0); } else if (m === 'relogin') setTimeout(() => { note.innerHTML = lang === 'hi' ? 'अकाउंट अब सर्वर पर हैं। कृपया एक बार फिर लॉग इन करें।' : 'Accounts now live on the Bintex server. Please log in once more.'; note.classList.add('on'); }, 0); } catch(e){}
  const form = document.getElementById('form');
  const isReg = form.dataset.mode === 'register';
  const setErr = (id, msg) => { const f = document.getElementById(id).closest('.f, .agree'); f.classList.toggle('err', !!msg); const m = f.querySelector('.msg'); if (m) m.textContent = msg || ''; return !msg; };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = T[lang];
    const em = document.getElementById('email').value.trim();
    const p = pw.value;
    let ok = setErr('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) ? '' : d.eEmail);
    ok = setErr('password', isReg ? (p.length >= 8 ? '' : d.ePass) : (p ? '' : d.ePassL)) && ok;
    if (isReg) ok = setErr('agree', document.getElementById('agree').checked ? '' : d.eAgree) && ok;
    if (!ok) return;
    finish(em.toLowerCase(), p, isReg);
  });
  async function sha(t){ try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join(''); } catch(e){ let h=0; for (const c of t) h=(h*31+c.charCodeAt(0))|0; return 'x'+h; } }
  const btn = form.querySelector('button[type=submit], .submit');
  async function finish(email, pass, reg){
    const d = T[lang], S = window.BXS, dev = S.device();
    if (btn) btn.disabled = true;
    try {
      let r;
      if (reg) r = await S.rpc('bx_signup', { email, pass, device: dev, promo: (document.getElementById('promo') || {}).value || '' });
      else {
        r = await S.rpc('bx_login', { email, pass, device: dev });
        // account made before accounts moved to the server: move it up once, with the same password
        if (!r.ok && r.code === 'nouser') {
          let users = {}; try { users = JSON.parse(localStorage.getItem('bintex_users') || '{}'); } catch (e) {}
          if (users[email] && users[email].h === await sha(email + ':' + pass)) r = await S.rpc('bx_signup', { email, pass, device: dev, promo: users[email].promo || '' });
        }
      }
      if (!r.ok) {
        if (r.code === 'exists') return setErr('email', d.eExists);
        if (r.code === 'nouser') return setErr('email', lang === 'hi' ? 'इस ईमेल से कोई अकाउंट नहीं है। पहले अकाउंट बनाएँ।' : r.error);
        if (r.code === 'wrong') return setErr('password', d.eWrong);
        note.innerHTML = r.error || 'Error'; note.classList.add('on'); return;
      }
      if (r.tfa) {
        const tok = r.token;
        const ok = await BXTFA.run({ email, kind: 'login', send: () => S.otp(email, S.back()), poll: async () => { const q = await S.rpc('bx_tfa_status', { tok }); if (q.ok && q.done) r.state = q.state; return q; } });
        if (!ok) { S.rpc('bx_logout', { tok }); return; }
      }
      try {
        if (r.state) localStorage.setItem('bintex_demo_' + email, JSON.stringify(r.state));
        localStorage.setItem('bintex_session', JSON.stringify({ email, id: r.user.id, token: r.token, t: Date.now() }));
        if (r.user.nick) { let users = {}; try { users = JSON.parse(localStorage.getItem('bintex_users') || '{}'); } catch (e) {} users[email] = Object.assign(users[email] || {}, { id: r.user.id, nick: r.user.nick }); localStorage.setItem('bintex_users', JSON.stringify(users)); }
      } catch (e) { return showNote(); }
      location.href = 'app.html';
    } finally { if (btn) btn.disabled = false; }
  }
  form.querySelectorAll('input').forEach(i => i.addEventListener('input', () => { const f = i.closest('.f, .agree'); if (f) f.classList.remove('err'); }));
})();
var EYE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
var EYE_OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
