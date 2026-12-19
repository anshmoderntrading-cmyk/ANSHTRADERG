/* Bintex trading terminal — DEMO account only.
   Live prices: Binance public market data (crypto, gold via PAXG) and Kraken public WebSocket (forex).
   No API keys in the browser. Balances and trades are kept on the server. */
(function () {
'use strict';
const { DEFS } = window.BXI, BXD = window.BXD;

// ---------- pairs ----------
const PAIRS = [
  { id:'EURUSD', name:'EUR/USD', cat:'forex', src:'kraken', sym:'EUR/USD', dp:5, pay:84, pay5:86, f:['eu','us'] },
  { id:'GBPUSD', name:'GBP/USD', cat:'forex', src:'kraken', sym:'GBP/USD', dp:5, pay:84, pay5:86, f:['gb','us'] },
  { id:'USDJPY', name:'USD/JPY', cat:'forex', src:'kraken', sym:'USD/JPY', dp:3, pay:83, pay5:85, f:['us','jp'] },
  { id:'AUDUSD', name:'AUD/USD', cat:'forex', src:'kraken', sym:'AUD/USD', dp:5, pay:83, pay5:85, f:['au','us'] },
  { id:'USDCAD', name:'USD/CAD', cat:'forex', src:'kraken', sym:'USD/CAD', dp:5, pay:83, pay5:84, f:['us','ca'] },
  { id:'USDCHF', name:'USD/CHF', cat:'forex', src:'kraken', sym:'USD/CHF', dp:5, pay:82, pay5:84, f:['us','ch'] },
  { id:'EURGBP', name:'EUR/GBP', cat:'forex', src:'kraken', sym:'EUR/GBP', dp:5, pay:82, pay5:83, f:['eu','gb'] },
  { id:'EURJPY', name:'EUR/JPY', cat:'forex', src:'kraken', sym:'EUR/JPY', dp:3, pay:82, pay5:83, f:['eu','jp'] },
  { id:'EURCHF', name:'EUR/CHF', cat:'forex', src:'kraken', sym:'EUR/CHF', dp:5, pay:81, pay5:83, f:['eu','ch'] },
  { id:'EURAUD', name:'EUR/AUD', cat:'forex', src:'kraken', sym:'EUR/AUD', dp:5, pay:81, pay5:82, f:['eu','au'] },
  { id:'EURCAD', name:'EUR/CAD', cat:'forex', src:'kraken', sym:'EUR/CAD', dp:5, pay:80, pay5:82, f:['eu','ca'] },
  { id:'AUDJPY', name:'AUD/JPY', cat:'forex', src:'kraken', sym:'AUD/JPY', dp:3, pay:80, pay5:82, f:['au','jp'] },
  { id:'BTCUSDT',  name:'Bitcoin',   cat:'crypto', src:'binance', dp:2, pay:85, pay5:86, ico:['#F7931A','₿'] },
  { id:'ETHUSDT',  name:'Ethereum',  cat:'crypto', src:'binance', dp:2, pay:85, pay5:86, ico:['#627EEA','Ξ'] },
  { id:'BNBUSDT',  name:'BNB',       cat:'crypto', src:'binance', dp:2, pay:84, pay5:85, ico:['#F3BA2F','B'] },
  { id:'SOLUSDT',  name:'Solana',    cat:'crypto', src:'binance', dp:2, pay:84, pay5:85, ico:['#9945FF','S'] },
  { id:'XRPUSDT',  name:'Ripple',    cat:'crypto', src:'binance', dp:4, pay:83, pay5:84, ico:['#23292F','X'] },
  { id:'DOGEUSDT', name:'Dogecoin',  cat:'crypto', src:'binance', dp:5, pay:83, pay5:84, ico:['#C2A633','Ð'] },
  { id:'ADAUSDT',  name:'Cardano',   cat:'crypto', src:'binance', dp:4, pay:82, pay5:84, ico:['#0033AD','A'] },
  { id:'TONUSDT',  name:'Toncoin',   cat:'crypto', src:'binance', dp:4, pay:82, pay5:83, ico:['#0098EA','T'] },
  { id:'LTCUSDT',  name:'Litecoin',  cat:'crypto', src:'binance', dp:2, pay:82, pay5:83, ico:['#345D9D','Ł'] },
  { id:'TRXUSDT',  name:'TRON',      cat:'crypto', src:'binance', dp:5, pay:82, pay5:83, ico:['#EF0027','T'] },
  { id:'AVAXUSDT', name:'Avalanche', cat:'crypto', src:'binance', dp:2, pay:82, pay5:83, ico:['#E84142','A'] },
  { id:'LINKUSDT', name:'Chainlink', cat:'crypto', src:'binance', dp:3, pay:82, pay5:83, ico:['#2A5ADA','L'] },
  { id:'DOTUSDT',  name:'Polkadot',  cat:'crypto', src:'binance', dp:3, pay:81, pay5:82, ico:['#E6007A','P'] },
  { id:'BCHUSDT',  name:'Bitcoin Cash', cat:'crypto', src:'binance', dp:2, pay:81, pay5:82, ico:['#8DC351','B'] },
  { id:'NEARUSDT', name:'NEAR',      cat:'crypto', src:'binance', dp:3, pay:80, pay5:82, ico:['#111','N'] },
  { id:'ATOMUSDT', name:'Cosmos',    cat:'crypto', src:'binance', dp:3, pay:80, pay5:81, ico:['#2E3148','⚛'] },
  { id:'UNIUSDT',  name:'Uniswap',   cat:'crypto', src:'binance', dp:3, pay:80, pay5:81, ico:['#FF007A','U'] },
  { id:'PAXGUSDT', name:'Gold (PAXG)', cat:'commodities', src:'binance', dp:2, pay:82, pay5:83, ico:['#D4AF37','Au'] },
];
const P = Object.fromEntries(PAIRS.map(p => [p.id, p]));
const CATS = [['forex','CURRENCIES'],['crypto','CRYPTO'],['commodities','COMMODITIES'],['stocks','STOCKS']];
const FLAG = { eu:'#003399', us:'#B22234', gb:'#012169', jp:'#fff', au:'#00247D', ca:'#fff', ch:'#D52B1E', in:'#FF9933', cn:'#DE2910', br:'#009C3B', mx:'#006847', ng:'#008751', ae:'#00732F', sa:'#006C35', tr:'#E30A17', za:'#007A4D', ru:'#0039A6', nz:'#00247D', sg:'#EF3340', hk:'#DE2910', kr:'#fff', pk:'#01411C', bd:'#006A4E', eg:'#CE1126', id:'#CE1126', th:'#2D2A4A', ar:'#74ACDF', kz:'#00AFCA', ua:'#0057B7', my:'#010066', ph:'#0038A8', vn:'#DA251D', cl:'#D52B1E', co:'#FCD116', qa:'#8A1538', kw:'#007A3D', jo:'#000', ma:'#C1272D', dz:'#006233', ke:'#000', no:'#BA0C2F', se:'#006AA7', pl:'#DC143C', hu:'#436F4D', cz:'#11457E' };
const FLAGTXT = { eu:'★', us:'US', gb:'UK', jp:'●', au:'AU', ca:'🍁', ch:'+', kr:'☯' };
const FLAGFG = { eu:'#FFCC00', us:'#fff', gb:'#fff', jp:'#BC002D', au:'#fff', ca:'#D80621', ch:'#fff', in:'#fff', co:'#003893', kr:'#CD2E3A', ar:'#fff' };
const CCY = { EUR:'eu', USD:'us', GBP:'gb', JPY:'jp', AUD:'au', CAD:'ca', CHF:'ch', INR:'in', CNY:'cn', CNH:'cn', BRL:'br', MXN:'mx', NGN:'ng', AED:'ae', SAR:'sa', TRY:'tr', ZAR:'za', RUB:'ru', NZD:'nz', SGD:'sg', HKD:'hk', KRW:'kr', PKR:'pk', BDT:'bd', EGP:'eg', IDR:'id', THB:'th', ARS:'ar', KZT:'kz', UAH:'ua', MYR:'my', PHP:'ph', VND:'vn', CLP:'cl', COP:'co', QAR:'qa', KWD:'kw', JOD:'jo', MAD:'ma', DZD:'dz', KES:'ke', NOK:'no', SEK:'se', PLN:'pl', HUF:'hu', CZK:'cz' };

const TFS = [[5,'5s'],[10,'10s'],[15,'15s'],[30,'30s'],[60,'1m'],[120,'2m'],[180,'3m'],[300,'5m'],[600,'10m'],[900,'15m'],[1800,'30m'],[3600,'1h'],[14400,'4h'],[86400,'1d']];
const TIMERS = [5,10,15,30,60,120,300,600,900,1800,3600,7200];
const PERIODS = [[30,'S30'],[60,'M1'],[120,'M2'],[180,'M3'],[300,'M5'],[600,'M10'],[900,'M15'],[1800,'M30'],[3600,'H1'],[7200,'H2']];
let TZ = -new Date().getTimezoneOffset() * 60;
const CUR = {
  USD: { sym: "$", start: 10000, min: 1, max: 20000, loc: 'en-US', def: 10, fx: 1, f: 'us', n: "US Dollar" },
  EUR: { sym: "€", start: 9000, min: 0.92, max: 20000, loc: 'en-US', def: 9, fx: 0.92, f: 'eu', n: "Euro" },
  GBP: { sym: "£", start: 8000, min: 0.79, max: 15000, loc: 'en-US', def: 8, fx: 0.79, f: 'gb', n: "British Pound" },
  INR: { sym: "₹", start: 1000000, min: 100, max: 2000000, loc: 'en-IN', def: 1000, fx: 85, f: 'in', n: "Indian Rupee" },
  BRL: { sym: "R$", start: 60000, min: 6, max: 100000, loc: 'en-US', def: 60, fx: 5.6, f: 'br', n: "Brazilian Real" },
  IDR: { sym: "Rp", start: 150000000, min: 15000, max: 300000000, loc: 'en-US', def: 150000, fx: 16200, f: 'id', n: "Indonesian Rupiah" },
  MYR: { sym: "RM", start: 40000, min: 4, max: 90000, loc: 'en-US', def: 40, fx: 4.45, f: 'my', n: "Malaysian Ringgit" },
  KZT: { sym: "₸", start: 5000000, min: 500, max: 10000000, loc: 'en-US', def: 5000, fx: 500, f: 'kz', n: "Kazakhstani Tenge" },
  UAH: { sym: "₴", start: 400000, min: 40, max: 800000, loc: 'en-US', def: 400, fx: 41.5, f: 'ua', n: "Ukrainian Hryvnia" },
  RUB: { sym: "₽", start: 1000000, min: 100, max: 2000000, loc: 'en-US', def: 1000, fx: 95, f: 'ru', n: "Russian Ruble" },
  TRY: { sym: "₺", start: 400000, min: 40, max: 700000, loc: 'en-US', def: 400, fx: 36, f: 'tr', n: "Turkish Lira" },
  PKR: { sym: "₨", start: 3000000, min: 300, max: 6000000, loc: 'en-US', def: 3000, fx: 280, f: 'pk', n: "Pakistani Rupee" },
  BDT: { sym: "৳", start: 1000000, min: 100, max: 2500000, loc: 'en-US', def: 1000, fx: 120, f: 'bd', n: "Bangladeshi Taka" },
  NGN: { sym: "₦", start: 15000000, min: 1500, max: 30000000, loc: 'en-US', def: 15000, fx: 1550, f: 'ng', n: "Nigerian Naira" },
  VND: { sym: "₫", start: 250000000, min: 25000, max: 500000000, loc: 'en-US', def: 250000, fx: 25400, f: 'vn', n: "Vietnamese Dong" },
  THB: { sym: "฿", start: 300000, min: 30, max: 700000, loc: 'en-US', def: 300, fx: 34, f: 'th', n: "Thai Baht" },
  PHP: { sym: "₱", start: 600000, min: 60, max: 1000000, loc: 'en-US', def: 600, fx: 58, f: 'ph', n: "Philippine Peso" },
  MXN: { sym: "MX$", start: 200000, min: 20, max: 400000, loc: 'en-US', def: 200, fx: 19.5, f: 'mx', n: "Mexican Peso" },
  ARS: { sym: "AR$", start: 10000000, min: 1000, max: 20000000, loc: 'en-US', def: 10000, fx: 1050, f: 'ar', n: "Argentine Peso" },
  COP: { sym: "COL$", start: 40000000, min: 4000, max: 80000000, loc: 'en-US', def: 40000, fx: 4200, f: 'co', n: "Colombian Peso" },
  PEN: { sym: "S/", start: 40000, min: 4, max: 80000, loc: 'en-US', def: 40, fx: 3.75, f: 'pe', n: "Peruvian Sol" },
  CLP: { sym: "CLP$", start: 10000000, min: 1000, max: 20000000, loc: 'en-US', def: 10000, fx: 950, f: 'cl', n: "Chilean Peso" },
  ZAR: { sym: "R", start: 200000, min: 20, max: 400000, loc: 'en-US', def: 200, fx: 18, f: 'za', n: "South African Rand" },
  EGP: { sym: "E£", start: 500000, min: 50, max: 1000000, loc: 'en-US', def: 500, fx: 50, f: 'eg', n: "Egyptian Pound" },
  KES: { sym: "KSh", start: 1500000, min: 150, max: 2500000, loc: 'en-US', def: 1500, fx: 129, f: 'ke', n: "Kenyan Shilling" },
  NPR: { sym: "NPR ", start: 1500000, min: 150, max: 2500000, loc: 'en-US', def: 1500, fx: 136, f: 'np', n: "Nepalese Rupee" },
  LKR: { sym: "LKR ", start: 3000000, min: 300, max: 6000000, loc: 'en-US', def: 3000, fx: 295, f: 'lk', n: "Sri Lankan Rupee" },
  AED: { sym: "AED ", start: 40000, min: 4, max: 70000, loc: 'en-US', def: 40, fx: 3.67, f: 'ae', n: "UAE Dirham" },
  SAR: { sym: "SAR ", start: 40000, min: 4, max: 80000, loc: 'en-US', def: 40, fx: 3.75, f: 'sa', n: "Saudi Riyal" },
  QAR: { sym: "QAR ", start: 40000, min: 4, max: 70000, loc: 'en-US', def: 40, fx: 3.64, f: 'qa', n: "Qatari Riyal" },
  KWD: { sym: "KD ", start: 3000, min: 0.31, max: 6000, loc: 'en-US', def: 3, fx: 0.31, f: 'kw', n: "Kuwaiti Dinar" },
  JOD: { sym: "JD ", start: 7000, min: 0.71, max: 15000, loc: 'en-US', def: 7, fx: 0.71, f: 'jo', n: "Jordanian Dinar" },
  JPY: { sym: "¥", start: 1500000, min: 150, max: 3000000, loc: 'en-US', def: 1500, fx: 150, f: 'jp', n: "Japanese Yen" },
  CNY: { sym: "CN¥", start: 70000, min: 7, max: 150000, loc: 'en-US', def: 70, fx: 7.25, f: 'cn', n: "Chinese Yuan" },
  KRW: { sym: "₩", start: 15000000, min: 1500, max: 30000000, loc: 'en-US', def: 15000, fx: 1400, f: 'kr', n: "South Korean Won" },
  AUD: { sym: "A$", start: 15000, min: 1.5, max: 30000, loc: 'en-US', def: 15, fx: 1.55, f: 'au', n: "Australian Dollar" },
  CAD: { sym: "C$", start: 15000, min: 1.5, max: 30000, loc: 'en-US', def: 15, fx: 1.4, f: 'ca', n: "Canadian Dollar" },
  NZD: { sym: "NZ$", start: 15000, min: 1.5, max: 30000, loc: 'en-US', def: 15, fx: 1.7, f: 'nz', n: "New Zealand Dollar" },
  CHF: { sym: "CHF ", start: 9000, min: 0.88, max: 20000, loc: 'en-US', def: 9, fx: 0.88, f: 'ch', n: "Swiss Franc" },
  SGD: { sym: "S$", start: 15000, min: 1.5, max: 25000, loc: 'en-US', def: 15, fx: 1.35, f: 'sg', n: "Singapore Dollar" },
  HKD: { sym: "HK$", start: 80000, min: 8, max: 150000, loc: 'en-US', def: 80, fx: 7.8, f: 'hk', n: "Hong Kong Dollar" },
  UZS: { sym: "UZS ", start: 150000000, min: 15000, max: 250000000, loc: 'en-US', def: 150000, fx: 12800, f: 'uz', n: "Uzbekistani Som" },
  AZN: { sym: "₼", start: 15000, min: 1.5, max: 30000, loc: 'en-US', def: 15, fx: 1.7, f: 'az', n: "Azerbaijani Manat" },
  GEL: { sym: "₾", start: 30000, min: 3, max: 60000, loc: 'en-US', def: 30, fx: 2.75, f: 'ge', n: "Georgian Lari" },
  PLN: { sym: "zł ", start: 40000, min: 4, max: 80000, loc: 'en-US', def: 40, fx: 4, f: 'pl', n: "Polish Zloty" },
  CZK: { sym: "Kč ", start: 250000, min: 25, max: 500000, loc: 'en-US', def: 250, fx: 23.5, f: 'cz', n: "Czech Koruna" },
  HUF: { sym: "Ft ", start: 4000000, min: 400, max: 8000000, loc: 'en-US', def: 4000, fx: 380, f: 'hu', n: "Hungarian Forint" },
  SEK: { sym: "SEK ", start: 100000, min: 10, max: 200000, loc: 'en-US', def: 100, fx: 10.8, f: 'se', n: "Swedish Krona" },
  NOK: { sym: "NOK ", start: 100000, min: 10, max: 200000, loc: 'en-US', def: 100, fx: 11, f: 'no', n: "Norwegian Krone" },
  DKK: { sym: "DKK ", start: 70000, min: 7, max: 150000, loc: 'en-US', def: 70, fx: 6.9, f: 'dk', n: "Danish Krone" },
  ILS: { sym: "₪", start: 40000, min: 4, max: 70000, loc: 'en-US', def: 40, fx: 3.7, f: 'il', n: "Israeli Shekel" },
  MAD: { sym: "MAD ", start: 100000, min: 10, max: 200000, loc: 'en-US', def: 100, fx: 10, f: 'ma', n: "Moroccan Dirham" },
  DZD: { sym: "DZD ", start: 1500000, min: 150, max: 2500000, loc: 'en-US', def: 1500, fx: 135, f: 'dz', n: "Algerian Dinar" },
  GHS: { sym: "GH₵", start: 150000, min: 15, max: 300000, loc: 'en-US', def: 150, fx: 15, f: 'gh', n: "Ghanaian Cedi" },
  TZS: { sym: "TSh ", start: 25000000, min: 2500, max: 50000000, loc: 'en-US', def: 25000, fx: 2600, f: 'tz', n: "Tanzanian Shilling" },
  UGX: { sym: "USh ", start: 40000000, min: 4000, max: 70000000, loc: 'en-US', def: 40000, fx: 3700, f: 'ug', n: "Ugandan Shilling" },
  XOF: { sym: "CFA ", start: 6000000, min: 600, max: 10000000, loc: 'en-US', def: 6000, fx: 600, f: 'sn', n: "West African CFA Franc" }
};

// ---------- storage ----------
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
};
const session = LS.get('bintex_session', null);
if (!session) { location.replace('login.html'); return; }
if (!session.token) { try { localStorage.removeItem('bintex_session'); } catch (e) {} location.replace('login.html?m=relogin'); return; }
const users = LS.get('bintex_users', {});
const me = users[session.email] || { id: session.id || 0, nick: '' };
const KEY = 'bintex_demo_' + session.email;
const st = Object.assign({
  cur: 'USD', balance: 10000, trades: [], favs: [], pair: 'EURUSD', tf: 60, type: 'candles', inds: [], draws: {},
  timerMode: 'timer', timer: 60, amt: 10, amtPct: false, notes: [], pending: [], hideBal: false, limit: 0,
  theme: 'light', sound: true, tnotes: true, refills: [], tickets: [], sortBy: 'name', tour: false, readAt: 0,
}, LS.get(KEY, {}));
if (!st.ui4) { st.theme = 'light'; st.ui4 = 1; }
if (!st.ui5) { st.theme = window.innerWidth >= 900 ? 'dark' : 'light'; st.ui5 = 1; }
Object.entries({ tone: st.theme === 'dark' ? 'twilight' : 'light', gridOp: 0, autoScroll: true, oneClick: true, perf: false, shortLbl: false, hideRes: false, sigSkip: false, upC: '#19B35A', dnC: '#E5483B', lang: 'en', tz: null }).forEach(([k, v]) => { if (st[k] === undefined) st[k] = v; });
if (!st.ui6) { if (window.innerWidth < 900) st.tone = 'twilight'; st.ui6 = 1; }
if (!st.ui8) { if (st.gridOp === 4) st.gridOp = 0; st.ui8 = 1; }
st.theme = st.tone === 'light' ? 'light' : 'dark';
if (st.tz != null) TZ = st.tz * 60;
if (!Array.isArray(st.tabs) || !st.tabs.length) st.tabs = ['EURUSD', 'GBPUSD', 'USDJPY', 'EURUSD_OTC', 'USDINR_OTC', 'BTCUSDT', 'ETHUSDT', 'PAXGUSDT'];
let wantPair = null;
if (!P[st.pair]) { if (/_OTC$/.test(st.pair)) wantPair = st.pair; st.pair = 'EURUSD'; }
if (Array.isArray(st.ind)) delete st.ind;
if (!Array.isArray(st.inds)) st.inds = [];
if (!st.draws || typeof st.draws !== 'object') st.draws = {};
if (!Array.isArray(st.pending)) st.pending = [];
if (st.acct !== 'live') st.acct = 'demo';
if (!st.other || typeof st.other !== 'object') st.other = { balance: 0, trades: [], pending: [], cur: st.cur };
const isLive = () => st.acct === 'live';
function switchAcct(to) {
  if (to === st.acct) return;
  if (st.trades.some(t => t.status === 'open') || st.pending.length) return toast('Close your open trades first', 'You can switch accounts when no trade or pending order is running.', 'loss');
  const o = st.other; st.other = { balance: st.balance, trades: st.trades, pending: st.pending, cur: st.cur };
  st.balance = +o.balance || 0; st.trades = Array.isArray(o.trades) ? o.trades : []; st.pending = Array.isArray(o.pending) ? o.pending : []; st.cur = CUR[o.cur] ? o.cur : st.cur; st.acct = to;
  if (st.amt > C().max) st.amt = C().def;
  save(); closeAll(); updAcct(); updBal(); renderTrades(); updPendingUi(); try { refreshMarkers(); } catch (e) {}
  srvSync();
}
function updAcct() { const l = isLive(); $('#acctBtn').classList.toggle('live', l); $('#acctBtn .acc-k').innerHTML = (l ? 'LIVE' : 'DEMO') + '<i class="acw"> ACCOUNT</i>'; updLvIco(); }
function updLvIco() { try { const el = $('#acctBtn .acc-ico'); if (!isLive()) { if (el.dataset.k === 'd') return; el.dataset.k = 'd'; el.classList.remove('lv'); el.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5 1.5 8.6 12 13.7l8.2-4v5.8h1.8V8.6z"/><path d="M5.5 12.6v3.6c0 1.8 3 3.3 6.5 3.3s6.5-1.5 6.5-3.3v-3.6L12 15.8z"/></svg>'; el.removeAttribute('title'); return; } const k = lvOf(); if (el.dataset.k == k) return; el.dataset.k = k; el.classList.add('lv'); el.innerHTML = lvIco(k, 24); el.title = 'Level ' + (k + 1) + ' · ' + LV[k].n; } catch (e) {} }
if (!TFS.find(t => t[0] === st.tf)) st.tf = 60;
if (!st.notes.length) st.notes.push({ t: Date.now(), title: 'Welcome to Bintex', body: 'Your practice account is ready with ' + CUR[st.cur].sym + CUR[st.cur].start.toLocaleString(CUR[st.cur].loc) + '. Switch to Live and make a deposit when you are ready to trade.' });
let dirty = true;
let saveT = 0;
const saveNow = () => { clearTimeout(saveT); saveT = 0; return LS.set(KEY, st); };
const save = now => { dirty = true; if (now) return saveNow(); if (!saveT) saveT = setTimeout(saveNow, 400); return true; };
addEventListener('pagehide', () => { if (saveT) saveNow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) saveNow(); });

// ---------- account on the Bintex server: sync + suspension check ----------
const BXS = window.BXS;
function syncStats() {
  const done = st.trades.filter(t => t.status !== 'open');
  return { trades: done.length, wins: done.filter(t => t.status === 'win').length, losses: done.filter(t => t.status === 'loss').length,
    profit: Math.round(done.reduce((x, t) => x + (t.profit || 0), 0) * 100) / 100, balance: st.balance, cur: st.cur, open: st.trades.length - done.length };
}
let syncing = false;
async function syncUp(keepalive) {
  if (!dirty || syncing) return; syncing = true; dirty = false;
  const r = await BXS.rpc('bx_save', { tok: session.token, state: st.trades.length > 300 ? Object.assign({}, st, { trades: st.trades.slice(0, 300) }) : st, stats: syncStats(), nick: me.nick || '' }, keepalive ? { keepalive: true } : null);
  syncing = false;
  if (!r.ok) { if (r.code === 'suspended' || r.code === 'gone') return checkMe(); dirty = true; }
}
// ---------- trades + balance live on the server (edge function bx-trade); the browser only shows them ----------
let srvOff = 0, srvReady = false, settling = false, lastSettle = 0;
const sNow = () => Date.now() + srvOff;
function srvTrade(x) { return { id: 's' + x.sid, sid: x.sid, pair: x.pair, dir: x.dir, amt: +x.amt, pay: +x.pay, open: +x.open, openT: x.openT - srvOff, closeT: x.closeT - srvOff, close: x.close == null ? undefined : +x.close, status: x.status === 'refund' ? 'tie' : x.status, refund: x.status === 'refund' || undefined, profit: x.profit == null ? undefined : +x.profit, cur: x.cur }; }
function applyWallets(w) {
  if (!w) return;
  const a = w[st.acct], o = w[st.acct === 'live' ? 'demo' : 'live'];
  const held = st.trades.filter(t => t.status === 'open' && !t.sid).reduce((x, t) => x + t.amt, 0); // still on their way to the server
  if (a) { if (a.cur !== st.cur && CUR[a.cur]) { st.cur = a.cur; if (!st.amtPct) st.amt = C().def; } st.balance = Math.round((+a.balance - held) * 100) / 100; }
  if (o) { st.other.balance = +o.balance; st.other.cur = CUR[o.cur] ? o.cur : st.other.cur; }
}
function mergeTrades(list, srv) {
  const keep = list.filter(t => !t.sid && (t.status !== 'open' || t.srvNew)); // old local history + trades being opened right now
  const all = srv.concat(keep.filter(t => t.status !== 'open' || !t.legacy)).sort((a, b) => b.openT - a.openT);
  if (all.length > 500) all.length = 500;
  return all;
}
async function srvSync() {
  const r = await BXS.rpc('bx_wallet_get', { tok: session.token });
  if (!r.ok) { if (r.code === 'gone' || r.code === 'suspended' || r.code === 'geo') checkMe(); return false; }
  srvOff = r.now - Date.now();
  // trades opened before the server took over cannot be settled there: give their stake back once
  if (!srvReady) st.trades.forEach(t => { if (t.status === 'open' && !t.sid && !t.srvNew) { t.status = 'tie'; t.profit = 0; t.close = t.open; t.legacy = 1; } });
  if (st.other && Array.isArray(st.other.trades)) st.other.trades.forEach(t => { if (t.status === 'open' && !t.sid) { t.status = 'tie'; t.profit = 0; t.close = t.open; t.legacy = 1; } });
  const mine = r.trades.filter(x => x.acct === st.acct).map(srvTrade), oth = r.trades.filter(x => x.acct !== st.acct).map(srvTrade);
  const was = {}; st.trades.forEach(t => { if (t.sid) was[t.sid] = t.status; });
  st.trades = mergeTrades(st.trades, mine);
  st.other.trades = mergeTrades(Array.isArray(st.other.trades) ? st.other.trades : [], oth);
  srvReady = true; applyWallets(r.wallets);
  st.trades.forEach(t => { if (t.sid && was[t.sid] === 'open' && t.status !== 'open') announce(t); });
  save(); updBal(); renderTrades(); try { refreshMarkers(); } catch (e) {}
  return true;
}
// trades that close within a moment of each other are shown as ONE result with the total P/L
let annQ = [], annT = 0;
function announce(t) { annQ.push(t); clearTimeout(annT); annT = setTimeout(flushAnn, 350); }
function flushAnn() {
  const q = annQ; annQ = []; if (!q.length) return;
  if (q.length === 1) return announce1(q[0]);
  const pl = x => x.status === 'win' ? +x.profit : x.status === 'loss' ? -x.amt : 0;
  const tot = Math.round(q.reduce((a, x) => a + pl(x), 0) * 100) / 100, cur = q[0].cur, w = q.filter(x => x.status === 'win').length, l = q.filter(x => x.status === 'loss').length;
  const title = q.length + ' trades closed · ' + (tot > 0 ? 'Profit +' + money(tot, cur) : tot < 0 ? 'Loss ' + money(tot, cur) : 'Break-even ' + money(0, cur));
  const sub = w + ' won · ' + l + ' lost' + (q.length - w - l ? ' · ' + (q.length - w - l) + ' refunded' : '');
  if (st.tnotes && !st.hideRes) toast(title, sub, tot > 0 ? 'win' : tot < 0 ? 'loss' : '', 1);
  note(title, sub);
  beep(tot > 0 ? 'win' : tot < 0 ? 'loss' : 'tie');
  showResultSum(q, tot);
}
function announce1(t) {
  const p = P[t.pair] || { name: t.pair.replace('_OTC', ' (OTC)'), dp: 5 };
  const title = t.refund ? 'Refund' : t.status === 'win' ? 'Profit +' + money(t.profit, t.cur) : t.status === 'loss' ? 'Loss ' + money(-t.amt, t.cur) : 'Refund — same price';
  if (st.tnotes && !st.hideRes) toast(p.name + ': ' + title, '', t.status === 'win' ? 'win' : t.status === 'loss' ? 'loss' : '', 1);
  note(p.name + ': ' + title, (t.dir === 'up' ? 'Buy ' : 'Sell ') + money(t.amt, t.cur) + (t.close != null ? ' · ' + fmtP(t.open, p.dp) + ' → ' + fmtP(t.close, p.dp) : ''));
  beep(t.status); if (P[t.pair]) showResult(t);
}
setInterval(() => { if (!document.hidden && !st.trades.some(t => t.status === 'open')) srvSync(); }, 45000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) srvSync(); });
function kickOut(msg) {
  try { localStorage.removeItem('bintex_session'); sessionStorage.setItem('bintex_msg', msg); } catch (e) {}
  const d = document.createElement('div'); d.className = 'modal'; d.style.zIndex = 200;
  d.innerHTML = '<div class="modal-box"><div class="mh"><b>Account</b></div><p style="margin:10px 0 18px">' + esc(msg) + '</p><button class="okb" style="width:100%">OK</button></div>';
  document.body.appendChild(d); d.querySelector('button').onclick = () => location.replace('login.html');
}
async function checkMe() {
  const r = await BXS.rpc('bx_me', { tok: session.token });
  if (r.ok && r.user) { if (r.user.id) me.id = r.user.id; const was = !!(st.verify || {}).email; st.verify = Object.assign(st.verify || {}, { email: !!r.user.email_verified, id: r.user.kyc === 'approved' }); st.kyc = r.user.kyc || 'none'; if (!r.user.email_verified && st.vSent) emailCheck(true); else if (was !== st.verify.email) refreshProf(); }
  if (r.ok || r.net) return;
  kickOut(r.code === 'suspended' || r.code === 'geo' ? r.error : 'Your session ended or the account was removed. Please log in again.');
}
async function emailCheck(silent) {
  const r = await BXS.rpc('bx_email_check', { tok: session.token });
  if (!r.ok) { if (!silent) toast(r.error || 'Could not check', '', 'loss'); return; }
  const was = !!(st.verify || {}).email; st.verify = Object.assign(st.verify || {}, { email: !!r.verified });
  if (r.verified) { st.vSent = 0; save(); if (!was) toast('Email confirmed', 'Your email address is verified.', 'win'); }
  else if (!silent) toast('Not confirmed yet', 'Open the link we emailed to ' + session.email + ', then tap Check.', '');
  refreshProf();
}
function refreshProf() { try { const a = document.getElementById('acPage'); if (a && !a.hidden && document.querySelector('#acBody .pfwrap')) openProfile(document.getElementById('acBody')); else if (document.querySelector('#sheet:not([hidden]) .pfwrap')) openProfile(); } catch (e) {} }
async function sendConfirm() {
  const r = await BXS.otp(session.email, location.origin + location.pathname.replace(/[^/]*$/, '') + 'app.html?verified=1');
  if (!r.ok) return toast('Email not sent', r.error, 'loss');
  st.vSent = Date.now(); save(); toast('Check your inbox', 'We sent a confirmation link to ' + session.email + '. Open it, then come back here.', 'win'); refreshProf();
}
if (/[?&]pay=G\d+/.test(location.search)) { history.replaceState(null, '', location.pathname); setTimeout(() => { toast('Payment sent', 'Your deposit shows in Payments. It is added as soon as the provider confirms it.', 'win'); if (typeof openPayments === 'function') (isDesk() ? openAccount('payments') : openPayments()); }, 2500); }
if (/[?&]verified=1|access_token=|error_description=/.test(location.search + location.hash)) { const bad = /error_description=([^&]+)/.exec(location.hash); history.replaceState(null, '', location.pathname); setTimeout(() => bad ? toast('Link expired', 'Send a new confirmation email from your profile.', 'loss') : emailCheck(), 1500); }
setInterval(() => syncUp(), 15000);
setInterval(() => document.hidden || checkMe(), 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') syncUp(true); else checkMe(); });
checkMe();

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const C = () => CUR[st.cur];
const money = (v, cur) => { const c = CUR[cur || st.cur]; return (v < 0 ? '−' : '') + c.sym + Math.abs(v).toLocaleString(c.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
const money0 = v => { const c = C(); return c.sym + Math.abs(v).toLocaleString(c.loc, { maximumFractionDigits: 2 }); };
const fmtP = (v, dp) => v == null || !isFinite(v) ? '—' : Number(v).toFixed(dp);
const pad = n => String(n).padStart(2, '0');
const hms = s => { s = Math.max(0, Math.round(s)); return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };
const ms_ = s => { s = Math.max(0, Math.round(s)); return s >= 3600 ? hms(s) : pad(Math.floor(s / 60)) + ':' + pad(s % 60); };
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const tfLabel = s => (TFS.find(t => t[0] === s) || [0, s + 's'])[1];
const perLabel = s => (PERIODS.find(t => t[0] === s) || [0, ms_(s)])[1];
const LV_IC = {
  star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>',
  user: '<circle cx="12" cy="8" r="4.2"/><path d="M4 21a8 7 0 0 1 16 0z"/>',
  medal: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-2 8 5.5-3 5.5 3-2-8z" opacity=".75"/><circle cx="12" cy="9" r="2.6" fill="#fff" opacity=".55"/>',
  cup: '<path d="M7 3h10v2h4v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 15v3h3v3H8v-3h3v-3a5 5 0 0 1-3.7-3H7a4 4 0 0 1-4-4V5h4zm0 4H5v1a2 2 0 0 0 2 2zm10 0v3a2 2 0 0 0 2-2V7z"/>',
  gem: '<path d="M6 3h12l4 6-10 12L2 9zm-1.2 6h14.4M9 3l-2 6 5 12 5-12-2-6"/>' };
const LV = [
  { n: 'Member', min: 0, b: 0, c: '#2F6BFF', i: 'star' },
  { n: 'Standard', min: 100, b: 1, c: '#14A88A', i: 'user' },
  { n: 'Pro', min: 1000, b: 2, c: '#1E7BFF', i: 'medal' },
  { n: 'Expert', min: 10000, b: 3, c: '#7B3FF2', i: 'cup' },
  { n: 'Diamond', min: 100000, b: 4, c: '#E39A12', i: 'gem' }];
const lvMin = k => LV[k].min * (CUR[st.cur].start / 10000);
const lvOf = () => { let k = 0; LV.forEach((l, i) => { if (st.balance >= lvMin(i)) k = i; }); return k; };
const lvIco = (k, sz) => '<span class="lvi" style="--c:' + LV[k].c + ';--s:' + (sz || 30) + 'px"><svg viewBox="0 0 24 24" fill="currentColor"' + (LV[k].i === 'gem' ? ' stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"' : '') + '>' + LV_IC[LV[k].i] + '</svg></span>';
const payFor = (p, dur) => Math.min(98, (dur >= 300 ? p.pay5 : p.pay) + (isLive() ? LV[lvOf()].b : 0));
function openLevels() {
  const k = lvOf(), nx = LV[k + 1], c = CUR[st.cur];
  const rng = i => money0(lvMin(i)) + (LV[i + 1] ? ' – ' + money0(lvMin(i + 1)) : '+');
  const prog = nx ? Math.max(0, Math.min(100, (st.balance - lvMin(k)) / (lvMin(k + 1) - lvMin(k)) * 100)) : 100;
  openSheet('Account levels', '<div class="lvnow">' + lvIco(k, 40) + '<div><small>YOUR LEVEL</small><b>Level ' + (k + 1) + ' · ' + LV[k].n + '</b><div class="lvbar"><i style="width:' + prog.toFixed(1) + '%;background:' + LV[k].c + '"></i></div><small>' + (nx ? money0(Math.max(0, lvMin(k + 1) - st.balance)) + ' more balance for ' + nx.n : 'Highest level reached') + '</small></div></div>' +
    '<div class="lvl">' + LV.map((l, i) => '<div class="lvr' + (i === k ? ' on' : '') + '" style="--c:' + l.c + '">' + lvIco(i, 34) + '<div class="lvt"><b>L' + (i + 1) + ' · ' + l.n + '</b><small>' + rng(i) + '</small></div><em>' + (l.b ? '+' + l.b + '%' : 'Base') + '</em>' + (i === k ? '<span class="lvact">ACTIVE</span>' : '') + '</div>').join('') + '</div>' +
    '<p class="risk-note">Your level depends on the balance of the account you are using. Higher levels add extra % to the payout on every pair.</p>', 'more');
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const COIN = { BTCUSDT: 'btc', ETHUSDT: 'eth', BNBUSDT: 'bnb', SOLUSDT: 'sol', XRPUSDT: 'xrp', DOGEUSDT: 'doge', ADAUSDT: 'ada', LTCUSDT: 'ltc', TRXUSDT: 'trx', AVAXUSDT: 'avax', LINKUSDT: 'link', DOTUSDT: 'dot', BCHUSDT: 'bch', ATOMUSDT: 'atom', UNIUSDT: 'uni', PAXGUSDT: 'paxg' };
// pair icon: base currency flag large, quote currency as a small badge at the corner; coins use their logo
function ico(p, sz) {
  sz = sz || 26;
  if (p.f) return '<span class="flags fx" style="--s:' + sz + 'px">' + p.f.map((c, i) => '<i class="' + (i ? 'q' : 'b') + '"><img src="assets/flags/' + c + '.svg" alt="" loading="lazy" draggable="false"></i>').join('') + '</span>';
  const c = COIN[p.id] || (p.base && COIN[p.base]);
  if (c) return '<span class="cico img" style="--s:' + sz + 'px">' + ((window.BXCOIN || {})[c] || '<img src="assets/coins/' + c + '.svg" alt="" loading="lazy" draggable="false">') + '</span>';
  return '<span class="cico" style="--s:' + sz + 'px;background:' + p.ico[0] + '">' + esc(p.ico[1]) + '</span>';
}
const ICON = {
  chev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 6 6 6-6 6"/></svg>',
  down: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg>',
  up: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  dn: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
  clock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  trash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
  edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  refresh: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></svg>',
  eye: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeoff: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18M10.6 5.1A11 11 0 0 1 12 5c7 0 11 7 11 7a19 19 0 0 1-3.2 4M6.6 6.6A19 19 0 0 0 1 12s4 7 11 7a10 10 0 0 0 5.4-1.6"/></svg>',
};

// ---------- market data ----------
const isOtc = p => p && p.src === 'otc';
const otcOpen = p => !isOtc(p) || BXO.isOpen(p.otc);
const M = {};
PAIRS.forEach(p => M[p.id] = { price: null, chg: null, ts: 0, ticks: [], dead: false });
const listeners = new Set();
function tick(id, price, chg) {
  const m = M[id]; if (!m || !isFinite(price)) return;
  const now = Date.now();
  m.price = price; m.ts = now; m.dead = false; if (chg != null && isFinite(chg)) m.chg = chg;
  m.ticks.push([now, price]);
  if (m.ticks.length > 9000) m.ticks.splice(0, m.ticks.length - 8000);
  listeners.forEach(f => f(id, price, now));
}
const feed = { binance: 'connecting', kraken: 'connecting', otc: 'connecting' };
function setFeed(src, s) { feed[src] = s; }

const BN_REST = 'https://data-api.binance.vision/api/v3/klines';
const BN_WS = 'wss://data-stream.binance.vision/stream?streams=';
function binanceConnect(delay = 1000) {
  const syms = PAIRS.filter(p => p.src === 'binance').map(p => p.id.toLowerCase() + '@miniTicker');
  let ws;
  try { ws = new WebSocket(BN_WS + syms.join('/')); } catch (e) { setFeed('binance', 'down'); return setTimeout(() => binanceConnect(Math.min(delay * 2, 30000)), delay); }
  ws.onopen = () => { delay = 1000; };
  ws.onmessage = e => {
    try { const d = JSON.parse(e.data).data; if (!d || !d.s) return; const c = +d.c, o = +d.o; tick(d.s, c, o ? (c - o) / o * 100 : null); if (feed.binance !== 'ok') setFeed('binance', 'ok'); } catch (err) {}
  };
  ws.onclose = () => { setFeed('binance', 'down'); setTimeout(() => binanceConnect(Math.min(delay * 2, 30000)), delay); };
  ws.onerror = () => { try { ws.close(); } catch (e) {} };
}
async function bnKlines(id, iv, limit, end) {
  const r = await fetch(BN_REST + '?symbol=' + id + '&interval=' + iv + '&limit=' + limit + (end ? '&endTime=' + end : ''));
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return (await r.json()).map(k => ({ time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4] }));
}
async function binanceHistory(p, tf) {
  if (tf < 60) {
    const pages = tf >= 15 ? 3 : 1; let all = [], end = 0;
    for (let i = 0; i < pages; i++) { const rows = await bnKlines(p.id, '1s', 1000, end || 0); if (!rows.length) break; all = rows.concat(all); end = rows[0].time * 1000 - 1; }
    return aggregate(all, tf);
  }
  const NAT = { 60:'1m', 180:'3m', 300:'5m', 900:'15m', 1800:'30m', 3600:'1h', 14400:'4h', 86400:'1d' };
  if (NAT[tf]) return bnKlines(p.id, NAT[tf], 500);
  const srcIv = tf === 120 ? '1m' : '5m';
  return aggregate(await bnKlines(p.id, srcIv, 1000), tf);
}
const KR_WS = 'wss://ws.kraken.com/v2';
let kws = null; const krWait = [];
function krakenConnect(delay = 1000) {
  try { kws = new WebSocket(KR_WS); } catch (e) { setFeed('kraken', 'down'); return setTimeout(() => krakenConnect(Math.min(delay * 2, 30000)), delay); }
  kws.onopen = () => {
    delay = 1000;
    // subscribe one by one, so one unknown symbol can't break the others
    PAIRS.filter(p => p.src === 'kraken').forEach(p => kws.send(JSON.stringify({ method: 'subscribe', params: { channel: 'ticker', symbol: [p.sym] } })));
  };
  kws.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch (err) { return; }
    if (m.method === 'subscribe' && m.success === false) { const sym = (m.result && m.result.symbol) || (String(m.error || '').match(/[A-Z]{3}\/[A-Z]{3}/) || [])[0]; const p = PAIRS.find(x => x.sym === sym); if (p) M[p.id].dead = true; }
    if (m.channel === 'ticker' && Array.isArray(m.data)) {
      m.data.forEach(d => { const p = PAIRS.find(x => x.sym === d.symbol); if (!p) return; const mid = (d.bid && d.ask) ? (+d.bid + +d.ask) / 2 : +d.last; tick(p.id, mid, d.change_pct != null ? +d.change_pct : null); });
      if (feed.kraken !== 'ok') setFeed('kraken', 'ok');
    } else if (m.channel === 'ohlc' && Array.isArray(m.data)) {
      for (let i = krWait.length - 1; i >= 0; i--) {
        const w = krWait[i]; const rows = m.data.filter(d => d.symbol === w.sym && +d.interval === w.iv);
        if (rows.length && m.type === 'snapshot') { krWait.splice(i, 1); w.done(rows); }
      }
    }
  };
  kws.onclose = () => { setFeed('kraken', 'down'); setTimeout(() => krakenConnect(Math.min(delay * 2, 30000)), delay); };
  kws.onerror = () => { try { kws.close(); } catch (e) {} };
}
function krakenOhlc(p, iv) {
  return new Promise((res, rej) => {
    if (!kws || kws.readyState !== 1) return rej(new Error('kraken not connected'));
    const w = { sym: p.sym, iv, done: rows => {
      clearTimeout(to);
      try { kws.send(JSON.stringify({ method: 'unsubscribe', params: { channel: 'ohlc', symbol: [p.sym], interval: iv } })); } catch (e) {}
      res(rows.map(d => ({ time: Math.floor(Date.parse(d.interval_begin || d.timestamp) / 1000), open: +d.open, high: +d.high, low: +d.low, close: +d.close })).filter(c => isFinite(c.time)).sort((a, b) => a.time - b.time));
    } };
    const to = setTimeout(() => { const i = krWait.indexOf(w); if (i >= 0) krWait.splice(i, 1); rej(new Error('timeout')); }, 9000);
    krWait.push(w);
    kws.send(JSON.stringify({ method: 'subscribe', params: { channel: 'ohlc', symbol: [p.sym], interval: iv, snapshot: true } }));
  });
}
async function krakenHistory(p, tf) {
  if (tf < 60) return fromTicks(p.id, tf);
  const NAT = { 60:1, 300:5, 900:15, 1800:30, 3600:60, 14400:240, 86400:1440 };
  if (NAT[tf]) return krakenOhlc(p, NAT[tf]);
  return aggregate(await krakenOhlc(p, tf === 600 ? 5 : 1), tf);
}
function aggregate(c, tf) {
  const out = [];
  c.forEach(k => { const t = Math.floor(k.time / tf) * tf; const l = out[out.length - 1];
    if (l && l.time === t) { l.high = Math.max(l.high, k.high); l.low = Math.min(l.low, k.low); l.close = k.close; }
    else out.push({ time: t, open: k.open, high: k.high, low: k.low, close: k.close }); });
  return out;
}
function fromTicks(id, tf) { return aggregate(M[id].ticks.map(([ms, v]) => ({ time: Math.floor(ms / 1000), open: v, high: v, low: v, close: v })), tf); }

// ---------- theme ----------
let chart = null;
let bgImg = '';
try { bgImg = localStorage.getItem('bintex_bg_' + session.email) || ''; } catch (e) {}
function themeColors() {
  const g = Math.max(0, Math.min(10, st.gridOp)) / 10;
  const t = st.tone === 'night' ? { bg: '#05070D', text: '#7F889E', grid: 'rgba(150,160,190,' + (g * .16).toFixed(3) + ')', border: 'rgba(150,160,190,.12)', sep: '#151A26' }
    : st.tone === 'twilight' ? { bg: '#060B22', text: '#8794C2', grid: 'rgba(120,160,255,' + (g * .15).toFixed(3) + ')', border: 'rgba(120,160,255,.12)', sep: '#16204A' }
    : { bg: '#F8F9FB', text: '#9AA1B4', grid: 'rgba(30,40,80,' + (g * .15).toFixed(3) + ')', border: 'rgba(30,40,80,.08)', sep: '#E3E6EE' };
  if (bgImg) t.bg = hexA(t.bg, st.tone === 'light' ? .72 : .66);
  return t;
}
function applyTheme() {
  st.theme = st.tone === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = st.theme; document.documentElement.dataset.tone = st.tone;
  const cw = document.querySelector('.chartwrap'); if (cw) { cw.style.backgroundImage = bgImg ? 'url("' + bgImg + '")' : ''; cw.classList.toggle('hasbg', !!bgImg); }
  const t = themeColors();
  if (chart) chart.applyOptions({ layout: { background: { type: 'solid', color: t.bg }, textColor: t.text, panes: { separatorColor: t.sep } }, grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } }, rightPriceScale: { borderColor: t.border }, timeScale: { borderColor: t.border } });
  const mc = document.querySelector('meta[name=theme-color]'); if (mc) mc.content = st.tone === 'night' ? '#05070D' : st.theme === 'dark' ? '#060B22' : '#F8F9FB';
}
applyTheme();

// ---------- chart ----------
const LC = window.LightweightCharts;
const chartEl = $('#chart');
const tc = themeColors();
chart = LC.createChart(chartEl, {
  autoSize: true,
  layout: { background: { type: 'solid', color: tc.bg }, textColor: tc.text, fontFamily: 'Inter, Roboto, sans-serif', fontSize: 13, attributionLogo: false, panes: { separatorColor: tc.sep, enableResize: true } },
  grid: { vertLines: { color: tc.grid }, horzLines: { color: tc.grid } },
  rightPriceScale: { borderVisible: false, borderColor: tc.border, scaleMargins: { top: .12, bottom: .06 } },
  timeScale: { borderVisible: false, borderColor: tc.border, timeVisible: true, secondsVisible: true, rightOffset: 22, barSpacing: 13, maxBarSpacing: innerWidth < 600 ? 110 : 80, minBarSpacing: .7, shiftVisibleRangeOnNewBar: st.autoScroll !== false },
  crosshair: { mode: 0 },
});
let series = null, markers = null, base = [], indObjs = [], loadSeq = 0, pz = 1;
// phones: price numbers sit on top of the chart (no separate price column), like other trading apps
let compact = null, xHair = null;
function setCompact() {
  const fs = innerWidth >= 900 ? 11 : 13; if (chart.options().layout.fontSize !== fs) chart.applyOptions({ layout: { fontSize: fs } });
  const c = (chartEl.clientWidth || innerWidth) < 600; if (c === compact) return; compact = c;
  chart.applyOptions({ rightPriceScale: { visible: !c }, leftPriceScale: { visible: false } });
  if (series) series.applyOptions({ lastValueVisible: !c });
}
setCompact(); addEventListener('resize', () => setTimeout(setCompact, 60));
chart.subscribeCrosshairMove(e => { xHair = e && e.point ? e.point : null; });
function heikin(c) { const out = []; c.forEach((k, i) => { const close = (k.open + k.high + k.low + k.close) / 4; const open = i ? (out[i - 1].open + out[i - 1].close) / 2 : (k.open + k.close) / 2; out.push({ time: k.time, open, high: Math.max(k.high, open, close), low: Math.min(k.low, open, close), close }); }); return out; }
const shiftT = c => ({ ...c, time: c.time + TZ });
function seriesData() {
  if (st.type === 'area') return base.map(k => ({ time: k.time + TZ, value: k.close }));
  return (st.type === 'heikin' ? heikin(base) : base).map(shiftT);
}
function makeSeries() {
  if (series) { try { chart.removeSeries(series); } catch (e) {} series = null; markers = null; }
  const p = P[st.pair];
  const pf = { type: 'price', precision: p.dp, minMove: Math.pow(10, -p.dp) };
  const up = st.upC || '#19B35A', dn = st.dnC || '#E5483B';
  let hold = null;
  const steady = orig => { const r = orig(); if (!r || !r.priceRange) { hold = null; return r; } const { minValue: lo, maxValue: hi } = r.priceRange; const sp = Math.max(hi - lo, Math.abs(hi) * 1e-6);
    if (!hold || lo < hold.lo || hi > hold.hi || sp < (hold.hi - hold.lo) * .55) hold = { lo: lo - sp * .06, hi: hi + sp * .06 };
    const c = (hold.lo + hold.hi) / 2, h = (hold.hi - hold.lo) / 2 * pz;
    return Object.assign({}, r, { priceRange: { minValue: c - h, maxValue: c + h } }); };
  const common = { priceFormat: pf, priceLineColor: '#1E88F5', priceLineStyle: 2, lastValueVisible: !compact, autoscaleInfoProvider: steady };
  if (st.type === 'area') series = chart.addSeries(LC.AreaSeries, Object.assign({ lineColor: '#1E88F5', topColor: 'rgba(30,136,245,.32)', bottomColor: 'rgba(30,136,245,0)', lineWidth: 2 }, common), 0);
  else if (st.type === 'bars') series = chart.addSeries(LC.BarSeries, Object.assign({ upColor: up, downColor: dn, thinBars: false }, common), 0);
  else series = chart.addSeries(LC.CandlestickSeries, Object.assign({ upColor: up, downColor: dn, borderVisible: false, wickUpColor: up, wickDownColor: dn }, common), 0);
  series.setData(seriesData());
  pz = 1; try { chart.priceScale('right').setAutoScale(true); } catch (e) {}
  try { series.attachPrimitive(drawPrim); } catch (e) {}
  markers = LC.createSeriesMarkers ? LC.createSeriesMarkers(series, []) : null;
  refreshMarkers();
}

// indicators: instances {id,k,p,c[]}
function hexA(hex, a) { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
const shiftData = data => data.map(x => Object.assign({}, x, { time: x.time + TZ }));
function buildInd() {
  indObjs.forEach(o => o.series.forEach(s => { try { chart.removeSeries(s); } catch (e) {} }));
  indObjs = [];
  while (chart.panes().length > 1) { const n = chart.panes().length; try { chart.removePane(n - 1); } catch (e) { break; } if (chart.panes().length === n) break; }
  let pane = 0;
  st.inds.forEach(inst => {
    const d = DEFS[inst.k]; if (!d || inst.hide) return;
    const pi = d.group === 'osc' ? ++pane : 0;
    let specs = []; try { specs = d.calc(base, inst.p, st.tf, inst.c); } catch (e) { specs = []; }
    const sers = specs.map(sp => {
      let s;
      const o = { priceLineVisible: false, lastValueVisible: d.group === 'osc', crosshairMarkerVisible: false, priceFormat: d.group === 'osc' ? { type: 'price', precision: 2, minMove: .01 } : { type: 'price', precision: P[st.pair].dp, minMove: Math.pow(10, -P[st.pair].dp) } };
      if (sp.kind === 'hist') s = chart.addSeries(LC.HistogramSeries, o, pi);
      else s = chart.addSeries(LC.LineSeries, Object.assign(o, { color: sp.alpha ? hexA(sp.color, sp.alpha) : sp.color, lineWidth: sp.w || 1.5 }, sp.kind === 'dots' ? { lineVisible: false, pointMarkersVisible: true, pointMarkersRadius: sp.r || 2 } : {}), pi);
      s.setData(shiftData(sp.data));
      return s;
    });
    if (d.levels && sers[0]) d.levels.forEach(l => sers[0].createPriceLine({ price: l, color: 'rgba(140,150,180,.6)', lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' }));
    indObjs.push({ inst, series: sers, pane: pi });
  });
  chart.panes().forEach((pp, i) => { try { pp.setStretchFactor(i ? .3 : 1); } catch (e) {} });
}
function fitRecent() { const n = base.length; if (!n) return; const w = chart.timeScale().width() || 300; const bars = Math.max(14, Math.round(w / (compact ? 23 : 20))); try { chart.timeScale().setVisibleLogicalRange({ from: n - bars, to: n - 1 + Math.round(bars * (compact ? .3 : .35)) }); } catch (e) {} }
let indT = 0;
function updInd(force) {
  if (!indObjs.length) return; const now = Date.now(); if (!force && now - indT < 1000) return; indT = now;
  indObjs.forEach(o => { const d = DEFS[o.inst.k]; let specs = []; try { specs = d.calc(base, o.inst.p, st.tf, o.inst.c); } catch (e) {} specs.forEach((sp, i) => { if (o.series[i]) o.series[i].setData(shiftData(sp.data)); }); });
}

// ---------- OTC markets (simulated, set from the admin panel) ----------
const BXO = window.BXO;
const OTC_COLORS = ['#7C4DFF', '#00A3A3', '#E8833A', '#3D7BFD', '#C2185B', '#2E7D32'];
function otcIcon(row) {
  const m = /^([A-Z]{3})\/([A-Z]{3})/.exec(row.name || '');
  if (m && CCY[m[1]] && CCY[m[2]]) return { f: [CCY[m[1]], CCY[m[2]]] };
  if (row.ico && /^#[0-9a-fA-F]{6}\|.{1,2}$/.test(row.ico)) { const [c, t] = row.ico.split('|'); return { ico: [c, t] }; }
  return { ico: [OTC_COLORS[Math.abs(BXO.seedOf(row.id)) % OTC_COLORS.length], (row.name || '?').trim()[0].toUpperCase()] };
}
function applyOtc(list) {
  const seen = new Set();
  list.forEach(({ pair: row, segs }) => {
    seen.add(row.id);
    let p = P[row.id];
    if (!p) { p = { id: row.id, src: 'otc' }; PAIRS.push(p); P[row.id] = p; M[row.id] = { price: null, chg: null, ts: 0, ticks: [], dead: false }; }
    const sig = JSON.stringify(segs) + row.base;
    Object.assign(p, { name: row.name, cat: row.cat, dp: row.dp, pay: row.pay, pay5: row.pay5, otc: row, sort: row.sort }, otcIcon(row));
    if (p.sig !== sig) {
      const first = !p.model; p.model = BXO.prep(row, segs); p.sig = sig;
      if (!first && st.pair === p.id) reloadOtcChart();
    }
  });
  for (let i = PAIRS.length - 1; i >= 0; i--) {
    const p = PAIRS[i]; if (!isOtc(p) || seen.has(p.id)) continue;
    PAIRS.splice(i, 1); delete P[p.id];
    if (st.pair === p.id) { st.pair = 'EURUSD'; save(); loadPair(); }
  }
  feed.otc = 'ok';
}
let otcReloadT = 0;
function reloadOtcChart() {
  // admin changed the market: recalc history so the chart matches every other screen
  clearTimeout(otcReloadT);
  otcReloadT = setTimeout(() => { const p = P[st.pair]; if (!isOtc(p)) return; base = otcHistory(p, st.tf); series.setData(seriesData()); buildInd(); refreshMarkers(); }, 50);
}
function otcHistory(p, tf) {
  const now = Date.now() / 1000;
  return BXO.candles(p.model, tf, now - tf * 300, Math.floor(now));
}
const otcPrice = (p, ms) => BXO.priceAt(p.model, ms / 1000);
let otcLoaded = false;
async function otcSync() {
  try { applyOtc(await BXO.load()); otcLoaded = true; renderTabs(); }
  catch (e) { if (feed.otc !== 'ok') feed.otc = 'down'; }
}
let otcChgT = 0, otcSlowT = 0;
setInterval(() => {
  const now = Date.now(), doChg = now - otcChgT > 10000; if (doChg) otcChgT = now;
  const doSlow = now - otcSlowT > 1000; if (doSlow) otcSlowT = now;
  PAIRS.forEach(p => {
    if (!isOtc(p) || !p.model) return;
    if (!BXO.isOpen(p.otc) && p.id !== st.pair) return;
    if (p.id !== st.pair && !doSlow) return;
    if (!BXO.isOpen(p.otc)) { if (M[p.id].price == null) tick(p.id, otcPrice(p, now)); return; }
    const v = otcPrice(p, now);
    tick(p.id, v, doChg ? (v / otcPrice(p, now - 86400000) - 1) * 100 : null);
  });
}, 250);

const smooth = { k: null, from: 0, to: 0, t0: 0, shown: null, raf: 0 };
const bootT0 = Date.now();
function bootDone() { const b = $('#boot'); if (!b || b.dataset.out) return; b.dataset.out = 1; setTimeout(() => { b.classList.add('out'); setTimeout(() => b.remove(), 350); }, Math.max(0, 900 - (Date.now() - bootT0))); }
setTimeout(bootDone, 8000);
async function loadPair() {
  const p = P[st.pair], seq = ++loadSeq;
  const ld = $('#cLoad'), ld0 = Date.now(); if (ld && !$('#boot')) ld.hidden = false;
  { const otc = / \(OTC\)$/.test(p.name); $('#pName').innerHTML = esc(p.name.replace(/ \(OTC\)$/, '')) + (otc ? '<i class="potc">OTC</i>' : ''); } $('#pIco').innerHTML = ico(p, innerWidth < 900 ? 18 : 22); $('#ptName').innerHTML = $('#pName').innerHTML; $('#ptIco').innerHTML = ico(p, 20); updPayout();
  $('#tpTf').textContent = tfLabel(st.tf); $('#tfChip').textContent = tfLabel(st.tf); $('#dtTf').textContent = tfLabel(st.tf); renderTabs();
  chart.applyOptions({ timeScale: { secondsVisible: st.tf < 3600 } });
  base = []; smooth.k = null; smooth.shown = null; smooth.pair = p.id;
  makeSeries(); buildInd();
  let c = [];
  for (let attempt = 0; attempt < 3 && seq === loadSeq; attempt++) {
    try { c = isOtc(p) ? otcHistory(p, st.tf) : p.src === 'binance' ? await binanceHistory(p, st.tf) : await krakenHistory(p, st.tf); break; }
    catch (e) { await new Promise(r => setTimeout(r, 1500)); }
  }
  if (seq !== loadSeq) return;
  base = c.length ? c : fromTicks(p.id, st.tf);
  series.setData(seriesData()); buildInd(); refreshMarkers();
  fitRecent();
  setTimeout(() => { if (seq === loadSeq && ld) ld.hidden = true; }, Math.max(0, 450 - (Date.now() - ld0)));
  bootDone();
}
let perfT = 0;
// live candle glides to each new price instead of jumping
function showBar(k, v, exact) {
  smooth.shown = v;
  if (st.type === 'area' || st.type === 'line') return series.update({ time: k.time + TZ, value: v });
  if (exact || smooth.hk !== k) { smooth.hk = k; smooth.hi = exact ? k.high : Math.max(k.open, v); smooth.lo = exact ? k.low : Math.min(k.open, v); }
  smooth.hi = Math.min(k.high, Math.max(smooth.hi, v)); smooth.lo = Math.max(k.low, Math.min(smooth.lo, v));
  series.update(Object.assign(shiftT(k), { close: v, high: Math.max(smooth.hi, v), low: Math.min(smooth.lo, v) }));
}
function smoothTo(k) {
  const same = smooth.pair === st.pair && smooth.shown != null && smooth.k && (smooth.k === k || smooth.k.time === k.time);
  if (!same) { smooth.pair = st.pair; smooth.k = k; smooth.v = 0; showBar(k, k.close, 1); return; }
  smooth.k = k; smooth.to = k.close;
  if (!smooth.raf) { smooth.t0 = performance.now(); smooth.raf = requestAnimationFrame(stepSmooth); }
}
// spring towards the latest price: no restart on each tick, so the body moves in one continuous motion
function stepSmooth(ts) {
  smooth.raf = 0; const k = smooth.k; if (!k || !series || k !== base[base.length - 1]) return;
  const dt = Math.min(64, Math.max(1, ts - smooth.t0)) / 1000; smooth.t0 = ts;
  const w = 14, x = smooth.shown - k.close; let v = smooth.v || 0;
  v += (-w * w * x - 2 * w * v) * dt; let nx = x + v * dt;
  if (Math.sign(nx) !== Math.sign(x) && x !== 0) { nx = 0; v = 0; } // never overshoot past the real price
  smooth.v = v;
  const eps = Math.abs(k.close) * 1e-7 + 1e-12;
  if (Math.abs(nx) < eps && Math.abs(v) < eps * 20) { smooth.v = 0; showBar(k, k.close); return; }
  showBar(k, k.close + nx);
  smooth.raf = requestAnimationFrame(stepSmooth);
}
listeners.add((id, price, ms) => {
  if (id !== st.pair || !series) return; let newBar = false;
  const t = Math.floor(ms / 1000 / st.tf) * st.tf;
  const l = base[base.length - 1];
  if (l && l.time === t) { l.high = Math.max(l.high, price); l.low = Math.min(l.low, price); l.close = price; }
  else if (!l || t > l.time) { base.push({ time: t, open: l ? l.close : price, high: Math.max(price, l ? l.close : price), low: Math.min(price, l ? l.close : price), close: price }); newBar = true; }
  else return;
  const nowU = Date.now(); if (st.perf && !newBar && nowU - perfT < 500) return; perfT = nowU;
  if (base.length > 3000) base.splice(0, base.length - 2500);
  if (st.type === 'heikin') series.setData(seriesData());
  else { const k = base[base.length - 1]; if (newBar || st.perf || st.type === 'area' || st.type === 'line') { if (newBar && base.length > 1 && st.type !== 'area' && st.type !== 'line') series.update(shiftT(base[base.length - 2])); smooth.k = k; smooth.v = 0; showBar(k, k.close, 1); } else smoothTo(k); }
  updInd();
  // following new candles is done by shiftVisibleRangeOnNewBar (only while the latest candle is on screen)
});
function refreshMarkers() {
  if (!markers) return;
  const t0 = base[0] ? base[0].time * 1000 : 0;
  const ms = st.trades.filter(t => t.pair === st.pair && t.status !== 'open' && t.openT > t0).slice(0, 60).map(t => ({
    time: Math.floor(t.openT / 1000 / st.tf) * st.tf + TZ, position: t.dir === 'up' ? 'belowBar' : 'aboveBar',
    color: t.status === 'win' ? '#19B35A' : t.status === 'loss' ? '#E5483B' : '#9AA1B4', shape: t.dir === 'up' ? 'arrowUp' : 'arrowDown', size: .8,
  })).sort((a, b) => a.time - b.time);
  // closed-trade arrows are no longer drawn on the chart (they stacked into long columns)
  try { markers.setMarkers([]); } catch (e) {}
}

// ---------- overlay: drawings, trade lines, expiry lines ----------
const ov = $('#ov'), octx = ov.getContext('2d');
function t2l(t) {
  const n = base.length; if (!n) return null; const tf = st.tf, first = base[0].time, last = base[n - 1].time;
  if (t >= last) return n - 1 + (t - last) / tf;
  if (t <= first) return (t - first) / tf;
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (base[m].time <= t) lo = m; else hi = m; }
  return lo + Math.min(1, (t - base[lo].time) / ((base[hi].time - base[lo].time) || tf));
}
function l2t(l) {
  const n = base.length; if (!n) return Date.now() / 1000; const tf = st.tf, first = base[0].time, last = base[n - 1].time;
  if (l >= n - 1) return last + (l - (n - 1)) * tf;
  if (l <= 0) return first + l * tf;
  const i = Math.floor(l); return base[i].time + (l - i) * (base[i + 1].time - base[i].time);
}
function lx(l) { const ts = chart.timeScale(), i = Math.floor(l), a = ts.logicalToCoordinate(i), b = ts.logicalToCoordinate(i + 1); return a == null || b == null ? null : a + (b - a) * (l - i); }
const xOf = t => { const l = t2l(t); return l == null ? null : lx(l); };
const yOf = p => series ? series.priceToCoordinate(p) : null;
let placing = null, selDraw = null; const drawPx = new Map();
const draws = () => (st.draws[st.pair] = st.draws[st.pair] || []);
let ovBox = null;
try { new ResizeObserver(() => { ovBox = null; }).observe(chartEl); } catch (e) {}
addEventListener('resize', () => { ovBox = null; });
function sizeOv() {
  if (!ovBox || !ovBox.width) { const b = chartEl.getBoundingClientRect(); ovBox = { width: b.width, height: b.height }; }
  const r = ovBox, dpr = window.devicePixelRatio || 1;
  ov.style.width = r.width + 'px'; ov.style.height = r.height + 'px';
  if (ov.width !== Math.round(r.width * dpr) || ov.height !== Math.round(r.height * dpr)) { ov.width = Math.round(r.width * dpr); ov.height = Math.round(r.height * dpr); }
  return dpr;
}
function chip(ctx, txt, x, y, bg, fg, align) {
  ctx.font = '600 11px Inter, sans-serif'; const w = ctx.measureText(txt).width + 12;
  const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  ctx.fillStyle = bg; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y - 10, w, 20, 5); else ctx.rect(x0, y - 10, w, 20); ctx.fill();
  ctx.fillStyle = fg; ctx.fillText(txt, x0 + 6, y + 4); return w;
}
function seriesLast() { const d = series && series.data(); const k = d && d[d.length - 1]; return k ? (k.close != null ? k.close : k.value) : null; }
function pill(ctx, txt, xr, y, bg, fg) {
  ctx.font = '600 12px Inter, sans-serif'; const w = ctx.measureText(txt).width + 16, x0 = xr - w;
  ctx.fillStyle = bg; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y - 11, w, 22, 11); else ctx.rect(x0, y - 11, w, 22); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.fillText(txt, x0 + 8, y + 4); return w;
}
function niceStep(r) { const e = Math.pow(10, Math.floor(Math.log10(r))), f = r / e; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10) * e; }
function priceLabels(ctx, W, H0, fP, dark, skipY) {
  const hi = series.coordinateToPrice(8), lo = series.coordinateToPrice(H0 - 8); if (hi == null || lo == null || hi <= lo) return;
  const step = niceStep((hi - lo) / Math.max(3, Math.floor(H0 / 75)));
  ctx.font = '12px Inter, sans-serif'; ctx.textAlign = 'right';
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    const y = yOf(v); if (y == null || y < 86 || y > H0 - 6 || (skipY != null && Math.abs(y - skipY) < 38)) continue;
    const t = fP(v), w = ctx.measureText(t).width;
    ctx.fillStyle = dark ? 'rgba(11,18,48,.55)' : 'rgba(248,249,251,.6)'; ctx.fillRect(W - w - 10, y - 8, w + 8, 16);
    ctx.fillStyle = dark ? 'rgba(170,182,225,.8)' : 'rgba(110,118,140,.85)'; ctx.fillText(t, W - 6, y + 4);
  }
  ctx.textAlign = 'left';
}
// "back to now" button when the chart has been scrolled into the past
const liveBtn = document.createElement('button'); liveBtn.className = 'golive'; liveBtn.hidden = true; liveBtn.setAttribute('aria-label', 'Back to current price');
liveBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
liveBtn.onclick = () => { resetPrice(); fitRecent(); liveBtn.hidden = true; };
chartEl.parentNode.appendChild(liveBtn);
function goLive(W) { const xl = lx(base.length - 1); const off = xl == null || xl > W - 4 || xl < W * .35 || !isAuto() || pz !== 1; if (liveBtn.hidden === off) liveBtn.hidden = !off; }
let drawSig = '';
function paintDrawings(ctx, W, H0) {
  const p = P[st.pair]; if (!p || !series) return; const fP = v => fmtP(v, p.dp);
  const env = { W, H: H0, tf: st.tf, fmtP: fP, fmtT: t => new Date(t * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }), placing: false };
  const toPx = pt => ({ x: xOf(pt.t), y: yOf(pt.p), t: pt.t, p: pt.p });
  drawPx.clear(); draws().forEach(d => { delete d._segs; if (d.hide) return; const pts = d.pts.map(toPx); if (pts.some(q => q.x == null || q.y == null)) return; ctx.save(); drawPx.set(d.id, { segs: BXD.render(ctx, Object.assign({}, d, { sel: d.id === selDraw }), pts, env), px: pts }); ctx.restore(); });
  if (placing && placing.pts.length) { const pts = placing.pts.concat(placing.hover ? [placing.hover] : []).map(toPx); if (!pts.some(q => q.x == null || q.y == null)) { ctx.save(); BXD.render(ctx, { k: placing.k, c: placing.c }, pts, Object.assign(env, { placing: true })); ctx.restore(); } }
}
const drawPrim = {
  req: null,
  attached(a) { drawPrim.req = a.requestUpdate; },
  detached() { drawPrim.req = null; },
  updateAllViews() {},
  paneViews() { return [drawPrim.view]; },
  view: { zOrder: () => 'top', renderer: () => ({ draw(target) { target.useMediaCoordinateSpace(({ context, mediaSize }) => { try { paintDrawings(context, mediaSize.width, mediaSize.height); } catch (e) {} try { context.save(); paintOv(context, mediaSize.width, mediaSize.height); } catch (e) {} finally { context.restore(); } try { } catch (e) {} }); } }) },
};
let tradeFx = null;
// the trade overlay is painted inside the chart (drawPrim) so entries, lines and labels move in the same frame as the candles
let ovClear = false;
function drawOv() {
  if (drawPrim.req) { if (!ovClear) { const dpr = sizeOv(); octx.setTransform(dpr, 0, 0, dpr, 0, 0); octx.clearRect(0, 0, ov.width, ov.height); ovClear = true; } drawPrim.req(); return; }
  const dpr = sizeOv(); octx.setTransform(dpr, 0, 0, dpr, 0, 0); octx.clearRect(0, 0, ov.width, ov.height); ovClear = false;
  let W, H0; try { W = chart.timeScale().width(); H0 = chart.paneSize(0).height; } catch (e) { return; }
  paintOv(octx, W, H0);
}
function paintOv(ctx, W, H0) {
  if (!series || !base.length) return;
  const dark = st.theme === 'dark', muted = dark ? 'rgba(160,175,220,.75)' : 'rgba(120,128,150,.8)';
  const p = P[st.pair], fP = v => fmtP(v, p.dp), now = Date.now();
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H0); ctx.clip();
  // beginning / end of trade
  const xNow = xOf(now / 1000), xEnd = xOf(expiryTs() / 1000);
  const nar = W < 520, ly = nar ? 62 : 34; ctx.font = (nar || innerWidth >= 900 ? '11px' : '13px') + ' Inter, sans-serif';
  if (xNow != null) { ctx.save(); ctx.strokeStyle = muted; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(xNow, 0); ctx.lineTo(xNow, H0); ctx.stroke(); ctx.restore(); ctx.fillStyle = muted; ctx.textAlign = 'right'; ctx.fillText(nar ? 'Start' : 'Beginning of trade', xNow - 6, ly); ctx.textAlign = 'left'; }
  if (xEnd != null) { ctx.save(); ctx.strokeStyle = muted; ctx.beginPath(); ctx.moveTo(xEnd, 0); ctx.lineTo(xEnd, H0); ctx.stroke(); ctx.restore(); ctx.fillStyle = muted; ctx.fillText(nar ? 'End' : 'End of trade', xEnd + 6, ly); ctx.fillText(ms_((expiryTs() - now) / 1000), xEnd + 6, ly + (nar ? 15 : 18)); }
  // drawings
  const env = { W, H: H0, tf: st.tf, fmtP: fP, fmtT: t => new Date(t * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }), placing: false };
  const toPx = pt => ({ x: xOf(pt.t), y: yOf(pt.p), t: pt.t, p: pt.p });
  // drawings are painted inside the chart itself (drawPrim) so they move in the same frame as the candles; only ask for a repaint when they change
  // (drawings and this overlay are repainted by the 33 ms loop through drawPrim.req)
  // open trades on this pair: light zone on the winning side of the latest entry, flash on entry, exact entry badge
  const opn = st.trades.filter(t => t.status === 'open' && t.pair === st.pair);
  const lt = opn[0], ly0 = lt ? yOf(lt.open) : null;
  const fxA = tradeFx && tradeFx.pair === st.pair && lt && lt.dir === tradeFx.dir ? Math.max(0, Math.min(1, (1000 - (now - tradeFx.t0)) / 300)) : 0;
  if (lt && ly0 != null && fxA > 0) {
    ctx.save(); ctx.globalAlpha = fxA; const up = lt.dir === 'up', rgb = up ? '25,179,90' : '229,72,59';
    const g = ctx.createLinearGradient(0, ly0, 0, up ? 0 : H0); g.addColorStop(0, 'rgba(' + rgb + ',' + (dark ? .2 : .14) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',.02)');
    ctx.fillStyle = g; if (up) ctx.fillRect(0, 0, W, ly0); else ctx.fillRect(0, ly0, W, H0 - ly0);
    ctx.save(); ctx.strokeStyle = 'rgba(' + rgb + ',.7)'; ctx.lineWidth = 1; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(0, ly0 + .5); ctx.lineTo(W, ly0 + .5); ctx.stroke(); ctx.restore(); ctx.restore();
  }
  if (tradeFx && tradeFx.pair === st.pair) { const k = 1 - (now - tradeFx.t0) / 450; if (k > 0) { ctx.fillStyle = 'rgba(' + (tradeFx.dir === 'up' ? '25,179,90' : '229,72,59') + ',' + (.1 * k).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H0); } else if (now - tradeFx.t0 > 1000) tradeFx = null; }
  const usedB = [], grp = new Map();
  opn.slice().reverse().forEach(t => {
    const x1 = xOf(t.openT / 1000), x2 = xOf(t.closeT / 1000), y = yOf(t.open); if (x1 == null || x2 == null || y == null) return;
    const key = t.dir + '|' + Math.round(t.closeT / 1000) + '|' + Math.round(y / 6);
    let g = grp.get(key); if (!g) { g = { t, x1, y, amt: 0, n: 0 }; grp.set(key, g); } g.amt += t.amt; g.n++; if (x1 > g.x1) { g.x1 = x1; g.t = t; }
    const m = M[t.pair]; const win = m.price != null && m.price !== t.open && ((m.price > t.open) === (t.dir === 'up'));
    const up = t.dir === 'up', col = up ? '#19B35A' : '#E5483B';
    // thin line from entry to expiry, solid dot with a small chevron at entry, hollow ring at expiry
    const bg = dark ? '#0A1230' : '#fff';
    ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = .45; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.restore();
    ctx.fillStyle = bg; ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x2, y, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x1, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const d = up ? 1 : -1, tip = y - d * 3.6;
    ctx.beginPath(); ctx.moveTo(x1, y + d * 3.6); ctx.lineTo(x1, tip); ctx.moveTo(x1 - 3, tip + d * 3); ctx.lineTo(x1, tip); ctx.lineTo(x1 + 3, tip + d * 3); ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  });
  // labels: one per group, at most 4 on screen (newest first), never stacked on top of each other
  [...grp.values()].sort((a, b) => b.t.openT - a.t.openT).slice(0, 4).forEach(g => {
    const t = g.t, up = t.dir === 'up', col = up ? '#19B35A' : '#E5483B', m = M[t.pair];
    const win = m.price != null && m.price !== t.open && ((m.price > t.open) === up);
    let by = g.y; for (let i = 0; i < 4 && usedB.some(u => Math.abs(u[0] - (g.x1 - 8)) < 110 && Math.abs(u[1] - by) < 22); i++) by += up ? -22 : 22;
    usedB.push([g.x1 - 8, by]);
    ctx.globalAlpha = win ? 1 : .78;
    chip(ctx, money0(g.amt) + (g.n > 1 ? ' ×' + g.n : '') + (st.shortLbl ? '' : '  ' + ms_((t.closeT - now) / 1000)), g.x1 - 8, by, col, '#fff', 'right');
    ctx.globalAlpha = 1;
  });
  // result of trades that just closed
  resFx = resFx.filter(r => r.until > now);
  resFx.forEach(r => {
    if (r.pair !== st.pair) return;
    const x = xOf(r.t / 1000), y = yOf(r.p); if (x == null || y == null) return;
    if (!st.hideRes) { ctx.fillStyle = r.profit > 0 ? '#19B35A' : r.profit < 0 ? '#E5483B' : '#6B7490'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); placeRes(x, y, W); return; }
    const left = r.until - now; ctx.globalAlpha = Math.min(1, left / 300);
    chip(ctx, (r.profit > 0 ? '+' : '') + money(r.profit) + (r.n > 1 ? '  (' + r.n + ' trades)' : ''), x - 8, Math.max(12, y - 16), r.profit > 0 ? '#19B35A' : r.profit < 0 ? '#E5483B' : '#6B7490', '#fff', 'right');
    ctx.globalAlpha = 1;
  });
  ctx.restore();
  placeBar();
  // countdown to candle close at last price
  const last = base[base.length - 1], yL = yOf(last.close);
  if (compact) priceLabels(ctx, W, H0, fP, dark, yL);
  if (yL != null && yL > 0 && yL < H0) {
    const left = st.tf - (Math.floor(now / 1000) % st.tf); let xr = W - 8;
    let yc = yL;
    if (compact) { pill(ctx, fP(seriesLast() || last.close), W - 4, yL, '#1E88F5', '#fff'); xr = W - 4; yc = yL > 40 ? yL - 25 : yL + 25; }
    chip(ctx, ms_(left), xr, yc, dark ? '#25305C' : '#E6E9F0', dark ? '#DCE3FF' : '#3A4157', 'right');
  }
  if (compact && xHair && xHair.y > 0 && xHair.y < H0) { const pr = series.coordinateToPrice(xHair.y); if (pr != null) pill(ctx, fP(pr), W - 4, xHair.y, dark ? '#3A4670' : '#4A5270', '#fff'); }
  goLive(W);
  // oscillator labels
  let top = H0 + 1; ctx.font = '600 11px Inter, sans-serif';
  indObjs.filter(o => o.pane).forEach(o => { let h = 0; try { h = chart.paneSize(o.pane).height; } catch (e) {} const d = DEFS[o.inst.k]; ctx.fillStyle = muted; ctx.fillText(d.name + (d.params.length ? ' (' + d.params.filter(x => !x.opts).map(x => o.inst.p[x.k]).join(', ') + ')' : ''), 8, top + 14); top += h + 1; });
}
let rafT = 0;
let ovHot = 0; // while the chart is being moved, redraw labels every frame so they move with the candles
// redraw drawings right after the chart has painted this frame, so they stay glued to their price/time
let ovQ = 0; const ovAfter = () => { ovHot = performance.now() + 250; if (ovQ) return; ovQ = requestAnimationFrame(() => requestAnimationFrame(() => { ovQ = 0; try { drawOv(); } catch (e) {} })); };
chart.timeScale().subscribeVisibleLogicalRangeChange(ovAfter);
(function loop(ts) { if (ts >= ovHot && ts - rafT > (st.perf ? 200 : 33)) { rafT = ts; try { drawOv(); } catch (e) {} } requestAnimationFrame(loop); })(0);

// price-axis stretch: drag the price numbers on the right up/down (phones have no price column to grab)
const pScale = () => chart.priceScale('right');
const isAuto = () => { try { return pScale().options().autoScale !== false; } catch (e) { return true; } };
function setPz(v) { pz = Math.max(.25, Math.min(12, v)); if (series) series.applyOptions({ priceLineVisible: series.options().priceLineVisible }); ovAfter(); }
function resetPrice() { setPz(1); try { pScale().setAutoScale(true); } catch (e) {} }
{
  let g = null, lastTap = 0;
  const inStrip = e => { if (!compact) return false; const r = chartEl.getBoundingClientRect(); return e.clientX > r.right - 64 && e.clientY < r.bottom - 28; };
  const stop = e => { e.stopPropagation(); if (e.cancelable && e.type !== 'pointerdown' && e.type !== 'mousedown') e.preventDefault(); };
  const pt = e => e.touches && e.touches[0] ? e.touches[0] : e.changedTouches && e.changedTouches[0] ? e.changedTouches[0] : e;
  const down = e => { const q = pt(e); if (g && e.touches && e.touches.length > 1) { g = null; return; } if (g) return stop(e); if ((e.touches && e.touches.length > 1) || !inStrip(q) || drag || placing) return;
    g = { y: q.clientY, y0: q.clientY, z: pz, moved: false }; stop(e); };
  const move = e => { if (!g) return; stop(e); const q = pt(e); if (Math.abs(q.clientY - g.y0) > 4) g.moved = true; setPz(g.z * Math.exp((q.clientY - g.y0) / 160)); liveBtn.hidden = pz === 1; };
  const up = e => { if (!g) return; stop(e);
    if (!g.moved) { const n = performance.now(); if (n - lastTap < 320) { resetPrice(); lastTap = 0; } else lastTap = n; }
    g = null; };
  ['touchstart', 'pointerdown', 'mousedown'].forEach(t => chartEl.addEventListener(t, down, { capture: true, passive: false }));
  ['touchmove', 'pointermove', 'mousemove'].forEach(t => chartEl.addEventListener(t, move, { capture: true, passive: false }));
  ['touchend', 'touchcancel', 'pointerup', 'pointercancel', 'mouseup'].forEach(t => chartEl.addEventListener(t, up, { capture: true, passive: false }));
}

// drawing interaction
function startPlace(k) {
  const tool = BXD.TOOLS.find(t => t.k === k); if (!tool) return;
  placing = { k, n: tool.n, pts: [], c: st.drawColor || '#1E88F5' };
  selDraw = null; ov.classList.add('placing'); const h = $('#drawHint'); h.hidden = true;
  h.innerHTML = '<span class="tic">' + dIco(k) + '</span><div><b>' + esc(tool.name) + '</b><small>' + esc(DDESC[k] || '') + '</small><em>' + (isDesk() ? 'Click ' : 'Tap ') + tool.n + (tool.n > 1 ? ' points' : ' point') + ' on the chart' + (isDesk() ? ' · Esc to cancel' : '') + '</em></div><button>Cancel</button>';
  h.querySelector('button').onclick = stopPlace;
}
function stopPlace() { placing = null; ov.classList.remove('placing'); $('#drawHint').hidden = true; }
$('#drawHint button').onclick = stopPlace;
function ptFromEvent(e) {
  const r = ov.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
  const l0 = chart.timeScale().coordinateToLogical(x); const p = series ? series.coordinateToPrice(y) : null;
  if (l0 == null || p == null) return null;
  const a = lx(l0), sp = lx(l0 + 1) - a; const l = a == null || !sp ? l0 : l0 + (x - a) / sp; return { t: l2t(l), p };
}
ov.addEventListener('pointerdown', e => {
  if (!placing) return; e.preventDefault();
  const pt = ptFromEvent(e); if (!pt) return;
  placing.pts.push(pt);
  if (placing.pts.length >= placing.n) { const id = uid(); draws().push({ id, k: placing.k, c: placing.c, w: st.drawW || 1.6, pts: placing.pts }); save(); stopPlace(); selDraw = id; }
});
ov.addEventListener('pointermove', e => { if (placing) placing.hover = ptFromEvent(e); });
// select a drawing, drag it to move, drag a white handle to reshape
const FILLED = ['rect', 'tri', 'gann', 'pr', 'dr', 'dpr', 'fibr', 'pch', 'djc', 'flat', 'arc', 'pfork'];
let drag = null;
const cw = chartEl.parentNode;
const selD = () => draws().find(d => d.id === selDraw);
function drawAt(x, y, tol) {
  let best = null, bd = tol || 9;
  draws().forEach(d => { const g = drawPx.get(d.id); if (!g) return; let dd = BXD.hit(g.segs, x, y);
    if (dd >= bd && FILLED.includes(d.k)) { const xs = g.px.map(p => p.x), ys = g.px.map(p => p.y); if (x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys)) dd = bd - .5; }
    if (dd < bd) { bd = dd; best = d; } });
  return best;
}
function handleAt(d, x, y, tol) { const g = d && drawPx.get(d.id); return g ? g.px.findIndex(p => Math.hypot(p.x - x, p.y - y) < (tol || 10)) : -1; }
const relXY = e => { const r = chartEl.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cw.addEventListener('pointerdown', e => {
  if (placing || e.button > 0 || e.target.closest('button,.dbar,.hint,.toolpanel,.rescard,.tpanel,.dpal')) return;
  const [x, y] = relXY(e); const sel = selD(), touch = e.pointerType !== 'mouse';
  const hi = handleAt(sel, x, y, touch ? 24 : 10), d = hi >= 0 ? sel : drawAt(x, y, touch ? 20 : 9);
  if (!d) { if (selDraw) { selDraw = null; } return; }
  e.stopPropagation(); e.preventDefault(); selDraw = d.id;
  const p0 = ptFromEvent(e); if (d.lock || !p0) return;
  drag = { d, hi, p0, orig: d.pts.map(p => Object.assign({}, p)), moved: false };
  try { cw.setPointerCapture(e.pointerId); } catch (er) {}
}, true);
['mousedown', 'touchstart', 'touchmove'].forEach(ev => cw.addEventListener(ev, e => { if (drag) { e.stopPropagation(); if (e.cancelable && ev !== 'mousedown') e.preventDefault(); } }, { capture: true, passive: false }));
cw.addEventListener('pointermove', e => {
  if (drag) {
    e.stopPropagation(); if (e.cancelable) e.preventDefault(); const pt = ptFromEvent(e); if (!pt) return;
    const dt = pt.t - drag.p0.t, dp = pt.p - drag.p0.p; drag.moved = true;
    drag.d.pts = drag.orig.map((q, i) => drag.hi < 0 || drag.hi === i ? { t: q.t + dt, p: q.p + dp } : q);
    return;
  }
  if (placing || e.pointerType !== 'mouse') return;
  const [x, y] = relXY(e); const sel = selD();
  cw.classList.toggle('dhand', handleAt(sel, x, y) >= 0);
  cw.classList.toggle('dhov', !cw.classList.contains('dhand') && !!drawAt(x, y));
}, true);
const endDrag = e => { if (!drag) return; e.stopPropagation(); if (drag.moved) save(); drag = null; try { cw.releasePointerCapture(e.pointerId); } catch (er) {} };
cw.addEventListener('pointerup', endDrag, true); cw.addEventListener('pointercancel', endDrag, true);
document.addEventListener('keydown', e => {
  if (!selDraw || e.target.closest('input,textarea,select')) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delDraw(selDraw); }
});
function delDraw(id) { st.draws[st.pair] = draws().filter(d => d.id !== id); if (selDraw === id) selDraw = null; save(); }
// floating toolbar above the selected drawing
const DCOLS = ['#1E88F5', '#19B35A', '#E5483B', '#F29A12', '#8B5CF6', '#EC4899', '#0EA5A4', '#9AA1B4', '#FFFFFF', '#111827'];
const dbar = document.createElement('div'); dbar.className = 'dbar'; dbar.hidden = true; cw.appendChild(dbar);
let dbarFor = '';
const SVG = (d, f) => '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + (f ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
function dbarHtml(d) {
  const w = d.w || 1.6, ls = d.ls || 'solid';
  return '<span class="dgrip" title="Drag to move this toolbar">' + SVG('<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>') + '</span>' +
    '<button data-db="col" title="Color"><i class="dsw" style="background:' + d.c + '"></i></button>' +
    '<button data-db="w" title="Line width">' + SVG('<path d="M4 12h16" stroke-width="' + (w > 2.5 ? 4 : w > 1.8 ? 2.8 : 1.6) + '"/>') + '<small>' + (w > 2.5 ? 3 : w > 1.8 ? 2 : 1) + 'px</small></button>' +
    '<button data-db="ls" title="Line style">' + SVG(ls === 'dash' ? '<path d="M3 12h5M11 12h4M18 12h3"/>' : ls === 'dot' ? '<path d="M4 12h.5M9 12h.5M14 12h.5M19 12h.5" stroke-width="3"/>' : '<path d="M3 12h18"/>') + '</button>' +
    '<button data-db="lock" title="' + (d.lock ? 'Unlock' : 'Lock in place') + '" class="' + (d.lock ? 'on' : '') + '">' + SVG(d.lock ? '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>' : '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>') + '</button>' +
    '<button data-db="clone" title="Clone">' + SVG('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>') + '</button>' +
    '<button data-db="del" title="Delete" class="red">' + SVG('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>') + '</button>';
}
function placeBar() {
  const d = !drag && selD(), g = d && drawPx.get(d.id);
  if (!g) { if (!dbar.hidden) { dbar.hidden = true; dbarFor = ''; closePal(); } dbarPos = null; return; }
  if (dbarPos && dbarPos.id !== d.id) dbarPos = null;
  const key = d.id + d.c + d.w + d.ls + d.lock; if (key !== dbarFor) { dbar.innerHTML = dbarHtml(d); dbarFor = key; }
  dbar.hidden = false;
  const xs = g.px.map(p => p.x), ys = g.px.map(p => p.y), W = chartEl.clientWidth, bw = dbar.offsetWidth || 220;
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, top = Math.min(...ys);
  dbar.style.left = (chartEl.offsetLeft + Math.max(4, Math.min(W - bw - 4, cx - bw / 2))) + 'px';
  dbar.style.top = Math.max(48, Math.min(chartEl.clientHeight - 90, top - 48)) + 'px';
  if (dbarPos) { dbar.style.left = dbarPos.x + 'px'; dbar.style.top = dbarPos.y + 'px'; }
}
let dbarPos = null;
// drag the toolbar by its six-dot grip; it stays where you drop it
dbar.addEventListener('pointerdown', e => {
  const gp = e.target.closest('.dgrip'); if (!gp) return; e.preventDefault(); closePal();
  const d = selD(); if (!d) return;
  const sx = e.clientX, sy = e.clientY, ox = parseFloat(dbar.style.left) || 0, oy = parseFloat(dbar.style.top) || 0;
  const mv = ev => { const W = cw.clientWidth, H = cw.clientHeight, bw = dbar.offsetWidth, bh = dbar.offsetHeight;
    dbarPos = { id: d.id, x: Math.max(0, Math.min(W - bw, ox + ev.clientX - sx)), y: Math.max(0, Math.min(H - bh, oy + ev.clientY - sy)) };
    dbar.style.left = dbarPos.x + 'px'; dbar.style.top = dbarPos.y + 'px'; };
  const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); dbar.classList.remove('dragging'); };
  dbar.classList.add('dragging'); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
});
// tapping anywhere outside the chart drawings closes the edit toolbar
document.addEventListener('pointerdown', e => {
  if (!selDraw || drag || e.target.closest('.dbar,.dpal')) return;
  if (cw.contains(e.target) && !e.target.closest('button,.toolpanel,.tpanel,.rescard')) return; // chart area handled by its own handler
  selDraw = null; closePal();
});
function closePal() { const p = cw.querySelector('.dpal'); if (p) p.remove(); }
dbar.addEventListener('pointerdown', e => e.stopPropagation());
dbar.onclick = e => {
  const b = e.target.closest('[data-db]'); const d = selD(); if (!b || !d) return; const k = b.dataset.db;
  if (k === 'col') {
    if (cw.querySelector('.dpal')) return closePal();
    const pal = document.createElement('div'); pal.className = 'dpal';
    pal.innerHTML = DCOLS.map(c => '<button data-pc="' + c + '" style="background:' + c + '" class="' + (c === d.c ? 'on' : '') + '" aria-label="' + c + '"></button>').join('') + '<label class="pcus" title="Custom color"><input type="color" value="' + (/^#[0-9a-f]{6}$/i.test(d.c) ? d.c : '#1E88F5') + '"></label>';
    pal.style.left = dbar.style.left; pal.style.top = (parseFloat(dbar.style.top) + 42) + 'px'; cw.appendChild(pal);
    pal.addEventListener('pointerdown', ev => ev.stopPropagation());
    pal.onclick = ev => { const c = ev.target.closest('[data-pc]'); if (c) { d.c = st.drawColor = c.dataset.pc; save(); closePal(); } };
    pal.querySelector('input').oninput = ev => { d.c = st.drawColor = ev.target.value; save(); };
    return;
  }
  closePal();
  if (k === 'w') { const w = d.w || 1.6; d.w = st.drawW = w > 2.5 ? 1.6 : w > 1.8 ? 3 : 2.2; }
  else if (k === 'ls') d.ls = { solid: 'dash', dash: 'dot', dot: 'solid' }[d.ls || 'solid'];
  else if (k === 'lock') d.lock = !d.lock;
  else if (k === 'clone') { const span = st.tf * 3; const n = Object.assign({}, d, { id: uid(), lock: false, pts: d.pts.map(p => ({ t: p.t + span, p: p.p })) }); draws().push(n); selDraw = n.id; }
  else if (k === 'del') { delDraw(d.id); dbar.hidden = true; }
  save();
};

// ---------- trade results on chart ----------
let resFx = [], resT = 0;
function showResult(t) {
  if (st.hideRes) return;
  const profit = t.status === 'win' ? t.profit : t.status === 'loss' ? -t.amt : 0;
  resFx.push({ pair: t.pair, t: t.closeT, p: t.close, profit, until: Date.now() + 4000 });
  const p = P[t.pair] || { name: t.pair, dp: 2, ico: ['#888', '?'] };
  popRes(profit);
}
function SKR(n) { return '<div class="skrows" aria-label="Loading">' + '<div><span></span></div>'.repeat(n) + '</div>'; }
let rpT = 0, rpRaf = 0, rpAt = null;
function popRes(profit) {
  const el = $('#resPop'); if (!el) return;
  const k = profit > 0 ? 'up' : profit < 0 ? 'dn' : 'eq';
  el.className = 'respop rp-' + k; rpAt = null;
  const sg = profit > 0 ? '+' : profit < 0 ? '−' : '';
  el.innerHTML = '<span class="rp-lb">Result (P/L)</span><b class="rp-am">' + sg + money(Math.abs(profit)) + '</b>';
  el.style.left = '64px'; el.style.top = '64px'; el.hidden = false;
  const close = () => { clearTimeout(rpT); el.classList.add('out'); rpT = setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 200); };
  el.onclick = close; clearTimeout(rpT); rpT = setTimeout(close, 4000);
}
function placeRes(x, y, W) {
  const el = $('#resPop'); if (!el || el.hidden) return;
  const w = el.offsetWidth, h = el.offsetHeight, flip = x - w - 10 < 6;
  el.classList.toggle('flip', flip);
  const l = flip ? Math.min(W - w - 6, x + 10) : x - w - 10, t = Math.max(4, y - h / 2);
  el.style.left = Math.round(l) + 'px'; el.style.top = Math.round(t) + 'px';
}

function showResultSum(q, tot) {
  if (st.hideRes) return;
  const until = Date.now() + 4000, byPair = {};
  q.forEach(x => { const pf = x.status === 'win' ? +x.profit : x.status === 'loss' ? -x.amt : 0; const b = byPair[x.pair] = byPair[x.pair] || { pair: x.pair, t: 0, p: x.close, profit: 0, n: 0 }; b.profit += pf; b.n++; if (x.closeT > b.t) { b.t = x.closeT; b.p = x.close; } });
  Object.values(byPair).forEach(b => resFx.push(Object.assign(b, { profit: Math.round(b.profit * 100) / 100, until })));
  const pairs = Object.keys(byPair), one = pairs.length === 1 ? (P[pairs[0]] || null) : null;
    popRes(tot);
}

// ---------- desktop: pair tabs, chart tools, zoom, time −/+, pressure bar ----------
function renderTabs() {
  const box = $('#pTabs'); if (!box) return;
  if (!st.tabs.includes(st.pair)) { st.tabs.push(st.pair); if (st.tabs.length > 10) st.tabs.splice(st.tabs.findIndex(x => x !== st.pair), 1); save(); }
  st.tabs = st.tabs.filter(id => P[id] || /_OTC$/.test(id));
  box.innerHTML = '<button class="tadd" id="tAdd" aria-label="Add pair">+</button>' + st.tabs.filter(id => P[id]).map(id => {
    const p = P[id], on = id === st.pair, open = otcOpen(p);
    return '<button class="tab' + (on ? ' on' : '') + (open ? '' : ' cl') + '" data-tab="' + id + '">' + ico(p, 20) + '<span class="tn"><b>' + esc(p.name.replace(/ \(OTC\)$/, '')) + '</b><em>' + (open ? p.pay + '%' : 'Closed') + (/ \(OTC\)$/.test(p.name) ? ' <i class="potc">OTC</i>' : '') + '</em></span>' + (on && st.tabs.length > 1 ? '<i data-tx="' + id + '">✕</i>' : '') + '</button>';
  }).join('');
}
$('#pTabs').onclick = e => {
  if (e.target.closest('#tAdd')) return openPairs();
  const x = e.target.closest('[data-tx]');
  if (x) { e.stopPropagation(); const i = st.tabs.indexOf(x.dataset.tx); st.tabs.splice(i, 1); st.pair = st.tabs[Math.max(0, i - 1)] || 'EURUSD'; save(); selDraw = null; loadPair(); return; }
  const t = e.target.closest('[data-tab]'); if (!t || t.dataset.tab === st.pair) return;
  st.pair = t.dataset.tab; save(); selDraw = null; loadPair();
};
document.querySelectorAll('[data-dt]').forEach(b => b.onclick = e => {
  e.stopPropagation(); const k = b.dataset.dt;
  if (k === 'draw') return openDrawings();
  if (k === 'ind') return openIndicators();
  const tp = $('#toolPanel'); closeAll('tool'); tp.hidden = false; tp.classList.add('low'); showTool(k);
});
const zoom = f => { const ts = chart.timeScale(); const bs = ts.options().barSpacing || 13; ts.applyOptions({ barSpacing: Math.max(2, Math.min(22, bs * f)) }); };
$('#zIn').onclick = () => zoom(1.25); $('#zOut').onclick = () => zoom(0.8);
function stepTime(dir) {
  if (st.timerMode === 'timer') { const i = TIMERS.indexOf(st.timer); const j = i < 0 ? TIMERS.findIndex(x => x > st.timer) - (dir < 0 ? 1 : 0) : i + dir; st.timer = TIMERS[Math.max(0, Math.min(TIMERS.length - 1, j))]; }
  else { const first = nextTimes()[0]; st.timeAt = Math.max(first, Math.min(Date.now() + 24 * 3600e3, (expiryTs() || first) + dir * 60000)); }
  save(); updPayout();
}
$('#tMinus').onclick = e => { e.stopPropagation(); stepTime(-1); };
$('#tPlus').onclick = e => { e.stopPropagation(); stepTime(1); };
$('#wdrBtn').onclick = async () => { if (TFA.wd && !await tfaRun('wd')) return; if (isDesk()) return openAccount('withdrawal'); closeAll(); if (!GW.loaded) await gwCheck(); if (GW.on) return openWdSheet(); openSheet('Withdrawal', '<div class="card"><h3>Not available</h3><p>Withdrawals are not available right now. Please try again later or contact support.</p></div>', 'more'); };
function updSenti() {
  const c = base.slice(-30); let up = 0, dn = 0;
  c.forEach(k => { const d = k.close - k.open; if (d > 0) up += d; else dn -= d; });
  const pu = up + dn ? Math.round(up / (up + dn) * 100) : 50;
  $('#sUp').textContent = pu + '%'; $('#sDn').textContent = (100 - pu) + '%'; $('#sBar').style.height = (100 - pu) + '%';
}

// ---------- trading ----------
function curAmt() { return st.amtPct ? Math.round(st.balance * st.amt) / 100 : Math.round(st.amt * 100) / 100; }
function expiryTs() {
  if (st.timerMode === 'timer') return Date.now() + st.timer * 1000;
  return st.timeAt && st.timeAt > Date.now() + 5000 ? st.timeAt : nextTimes()[0];
}
function nextTimes() {
  const now = Date.now(); const m0 = new Date(now); m0.setSeconds(0, 0);
  let first = m0.getTime() + 60000; if (first - now < 30000) first += 60000;
  return [0, 1, 2, 3, 4, 9, 14, 29, 44, 59, 119, 239].map(i => first + i * 60000);
}
function todayLoss() {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  return -st.trades.filter(t => t.status !== 'open' && t.closeT >= d0.getTime()).reduce((s, t) => s + (t.profit || 0), 0);
}
function canTrade(amt) {
  const c = C();
  if (!(amt >= c.min)) { toast('Minimum investment is ' + money0(c.min), '', ''); return false; }
  if (amt > c.max) { toast('Maximum investment is ' + money0(c.max), '', ''); return false; }
  if (amt > st.balance) { toast('Not enough balance', isLive() ? 'Add funds with Deposit.' : 'Refill your demo account from the balance menu.', 'loss'); return false; }
  if (st.limit > 0 && todayLoss() + amt > st.limit) { toast('Daily limit reached', 'Your daily loss limit is ' + money0(st.limit) + '.', 'loss'); return false; }
  return true;
}
function openTrade(pairId, dir, amt, closeT) {
  const p = P[pairId], m = M[pairId];
  const dur = (closeT - Date.now()) / 1000;
  const t = { id: uid(), pair: p.id, dir, amt, pay: payFor(p, dur), open: isOtc(p) ? +m.price.toFixed(p.dp) : m.price, openT: Date.now(), closeT, status: 'open', cur: st.cur, srvNew: 1 };
  st.balance = Math.round((st.balance - amt) * 100) / 100;
  st.trades.unshift(t); if (st.trades.length > 500) st.trades.length = 500;
  srvOpen(t);
  tradeFx = { dir, pair: p.id, t0: Date.now() };
  updBal(); beep('open');
  requestAnimationFrame(() => { renderTrades(); setTimeout(save, 0); });
  return t;
}
async function srvOpen(t) {
  const acct = st.acct;
  const r = await BXS.fn('bx-trade', { a: 'open', tok: session.token, acct, pair: t.pair, dir: t.dir, amount: t.amt, dur: Math.max(5, Math.round((t.closeT - t.openT) / 1000)), closeAt: t.closeT + srvOff });
  const list = acct === st.acct ? st.trades : st.other.trades;
  if (!r.ok) {
    const i = list.indexOf(t); if (i >= 0) list.splice(i, 1);
    if (acct === st.acct) st.balance = Math.round((st.balance + t.amt) * 100) / 100; else st.other.balance = Math.round(((+st.other.balance || 0) + t.amt) * 100) / 100;
    toast('Trade not opened', r.error || 'Try again.', 'loss'); save(); updBal(); renderTrades(); try { refreshMarkers(); } catch (e) {}
    if (r.code === 'gone' || r.code === 'suspended' || r.code === 'geo') checkMe(); else srvSync();
    return;
  }
  if (r.now) srvOff = r.now - Date.now();
  const x = srvTrade(r.trade); Object.assign(t, x); delete t.srvNew;
  if (acct === st.acct) { const held = st.trades.filter(q => q.status === 'open' && !q.sid).reduce((a, q) => a + q.amt, 0); st.balance = Math.round((+r.balance - held) * 100) / 100; }
  save(); updBal(); renderTrades(); try { refreshMarkers(); } catch (e) {}
}
function place(dir, fromSignal) {
  const need = fromSignal ? !st.sigSkip : !st.oneClick;
  if (need) {
    const p = P[st.pair], a = curAmt();
    openModal('<div class="mh"><b>Confirm trade</b><button class="x" data-mclose aria-label="Close">✕</button></div><div class="kv"><span>Pair</span><b>' + esc(p.name) + '</b><span>Direction</span><b class="' + (dir === 'up' ? 'up' : 'dn') + '">' + (dir === 'up' ? 'Buy ▲' : 'Sell ▼') + '</b><span>Investment</span><b>' + money(a) + '</b><span>Ends</span><b>' + new Date(expiryTs() + (TZ + new Date().getTimezoneOffset() * 60) * 1000).toLocaleTimeString('en-GB') + '</b><span>Payout</span><b>' + payFor(p, (expiryTs() - Date.now()) / 1000) + '%</b></div><div class="cfb"><button class="btng" data-mclose>Cancel</button><button class="btnp ' + (dir === 'up' ? 'cfu' : 'cfd') + '" id="cfOk">' + (dir === 'up' ? 'Buy' : 'Sell') + '</button></div>');
    $('#cfOk').onclick = () => { closeModal(); doPlace(dir); };
    return;
  }
  doPlace(dir);
}
function doPlace(dir) {
  const p = P[st.pair], m = M[p.id];
  if (!otcOpen(p)) return toast('Market closed', p.name + ' is closed right now. ' + otcHours(p), '');
  if (m.price == null || Date.now() - m.ts > 30000) return toast('No live price', 'Waiting for market data for ' + p.name + '.', '');
  const amt = curAmt(); if (!canTrade(amt)) return;
  if (isOtc(p) && p.model && BXO.isOpen(p.otc)) tick(p.id, otcPrice(p, Date.now())); // entry = price at this exact moment
  const t = openTrade(p.id, dir, amt, expiryTs());
  if (st.tnotes) toast((dir === 'up' ? 'Buy ' : 'Sell ') + p.name + ' · ' + money(amt), '', dir === 'up' ? 'win' : 'loss', 1);
}
function otcHours(p) {
  if (!isOtc(p)) return '';
  const o = p.otc, all = (o.days || []).length === 7, D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  if (!o.enabled) return 'Switched off by Bintex.';
  return 'Open ' + (all ? 'every day' : (o.days || []).map(d => D[d]).join(', ')) + ', ' + o.t_from + '–' + o.t_to + ' IST.';
}
function checkPending() {
  if (!st.pending.length) return;
  const now = Date.now(); let changed = false;
  st.pending = st.pending.filter(o => {
    if (!P[o.pair]) { if (otcLoaded) { changed = true; return false; } return true; }
    const m = M[o.pair]; let hit = false;
    if (o.exp && now > o.exp) { note('Pending order expired', P[o.pair].name + ' · ' + money(o.amt)); changed = true; return false; }
    if (o.kind === 'time') hit = now >= o.at;
    else if (m.price != null) { if (o.side == null) o.side = m.price < o.quote ? 'below' : 'above'; hit = o.side === 'below' ? m.price >= o.quote : m.price <= o.quote; }
    if (!hit || m.price == null || now - m.ts > 30000 || !otcOpen(P[o.pair])) return true;
    changed = true;
    if (!canTrade(o.amt)) { note('Pending order cancelled', P[o.pair].name + ': not enough balance or limit reached'); return false; }
    openTrade(o.pair, o.dir, o.amt, now + o.dur * 1000);
    toast('Pending order opened · ' + P[o.pair].name, '', 'win', 1);
    return false;
  });
  if (changed) { save(); renderTrades(); updPendingUi(); }
}
function settle() {
  const now = Date.now();
  const due = st.trades.some(t => t.status === 'open' && t.sid && now >= t.closeT + 300);
  if (!due || settling || now - lastSettle < 1500) return;
  settling = true; lastSettle = now;
  BXS.fn('bx-trade', { a: 'settle', tok: session.token }).then(r => {
    settling = false;
    if (!r.ok) { if (r.code === 'gone' || r.code === 'suspended' || r.code === 'geo') checkMe(); return; }
    if (r.now) srvOff = r.now - Date.now();
    let ch = false;
    (r.settled || []).forEach(x => {
      const n = srvTrade(x), list = x.acct === st.acct ? st.trades : st.other.trades, t = list.find(q => q.sid === x.sid);
      if (!t || t.status !== 'open') return;
      Object.assign(t, n); ch = true; if (x.acct === st.acct) announce(t);
    });
    // the 5-second server job may have settled some already: pick those up too
    const left = st.trades.some(t => t.status === 'open' && t.sid && Date.now() >= t.closeT + 4000);
    if (left) { srvSync(); return; }
    applyWallets(r.wallets);
    if (ch || r.wallets) { save(); updBal(); renderTrades(); try { refreshMarkers(); } catch (e) {} }
  });
}
function note(title, body) { st.notes.unshift({ t: Date.now(), title, body }); if (st.notes.length > 60) st.notes.length = 60; updBell(); }
let notices = LS.get('bintex_notices', []);
const ntT = n => new Date(n.created_at).getTime();
function updBell() {
  const n = notices.filter(x => ntT(x) > st.readAt).length, c = $('#bellCnt'), b = $('#bellBtn');
  $('#bellDot').hidden = true; if (!c) return;
  $('#avtDot').hidden = !n; c.hidden = !n; c.textContent = n > 9 ? '9+' : n; c.classList.toggle('big', n > 9); b.classList.toggle('bhas', n > 0); b.setAttribute('aria-label', n ? 'Notifications, ' + n + ' new' : 'Notifications');
}
async function loadNotices() {
  const r = await BXS.rpc('bx_notices_list', { since: 0 }); if (!Array.isArray(r)) return;
  const seen = st.ntSeen || 0, fresh = r.filter(n => n.id > seen);
  notices = r; try { localStorage.setItem('bintex_notices', JSON.stringify(r)); } catch (e) { try { localStorage.setItem('bintex_notices', JSON.stringify(r.map(n => Object.assign({}, n, { img: null })))); } catch (e2) {} }
  if (r.length && r[0].id > seen) { st.ntSeen = r[0].id; save(); }
  if (seen && fresh.length) { toast(fresh[0].title, fresh[0].body.slice(0, 90), ''); beep('open'); }
  updBell(); if (!$('#sheet').hidden && $('#sheet').dataset.k === 'bell') openBell();
}
setInterval(() => document.hidden || loadNotices(), 60000); setTimeout(loadNotices, 1500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) loadNotices(); });

let actx = null;
function beep(kind) {
  if (!st.sound) return;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination);
    const f = { open: [660, 880], win: [880, 1320], loss: [440, 300], tie: [600, 600] }[kind] || [600, 600];
    o.frequency.setValueAtTime(f[0], actx.currentTime); o.frequency.linearRampToValueAtTime(f[1], actx.currentTime + .15);
    g.gain.setValueAtTime(.06, actx.currentTime); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + .25); o.start(); o.stop(actx.currentTime + .26); } catch (e) {}
}

// ---------- UI basics ----------
function updBal() { $('#balance').textContent = st.hideBal ? '••••••' : money(st.balance); updLvIco(); updPayout(); if (!$('#acctDrop').hidden) renderDrop(); }
function updPayout() {
  const p = P[st.pair], a = curAmt(), dur = (expiryTs() - Date.now()) / 1000, pay = payFor(p, dur);
  $('#pPay').textContent = pay + '%'; $('#ptPay').textContent = pay + '%'; $('#payPct').textContent = '+' + pay + '%';
  $('#payout').textContent = '+' + money(a * pay / 100);
  $('#payInv').hidden = !st.amtPct; $('#invAbs').textContent = money(a);
  $('#amtUnit').textContent = st.amtPct ? '%' : C().sym;
  if (document.activeElement !== $('#amt')) $('#amt').value = st.amtPct ? st.amt : st.amt.toLocaleString(C().loc);
  $('#timeLbl').textContent = tr(st.timerMode === 'timer' ? 'Timer' : 'Time');
  $('#timeBtn').textContent = st.timerMode === 'timer' ? (st.timer < 3600 ? hms(st.timer).slice(3) : hms(st.timer)) : hm(new Date(expiryTs()));
}
function toast(title, body, kind, quick) {
  const d = document.createElement('div'); d.className = 'toast ' + (kind || '') + (quick ? ' mini' : '');
  d.innerHTML = '<b>' + esc(title) + '</b>' + (body ? '<span>' + esc(body) + '</span>' : '');
  const box = $('#toasts'); box.appendChild(d); while (box.children.length > 2) box.firstChild.remove();
  const life = quick ? 700 : 2200; setTimeout(() => d.classList.add('out'), life); setTimeout(() => d.remove(), life + 220);
}

// full-page sheet
let curView = 'trade';
function openSheet(title, html, view, dark) {
  closeAll('sheet'); $('#sheet').dataset.k = '';
  $('#sheetTitle').innerHTML = st.lang === 'hi' ? title.replace(/^[A-Za-z][A-Za-z ]*?(?= <|$)/, m => tr(m)) : title; $('#sheetBody').innerHTML = html; $('#sheet').hidden = false;
  $('#sheet').classList.toggle('dk', !!dark); $('#sheet').classList.remove('wide', 'tools', 'setp'); $('#sheetFoot').hidden = true; $('#sheetFoot').innerHTML = '';
  $('#sheetBody').onclick = null; $('#sheetBody').scrollTop = 0;
  setNav(view || curView);
}
function sheetFoot(html) { $('#sheetFoot').innerHTML = html; $('#sheetFoot').hidden = false; }
function closeSheet() { $('#sheet').hidden = true; setNav('trade'); }
$('#sheetX').onclick = closeSheet;
function setNav(v) { curView = v; document.querySelectorAll('.nav button[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v)); }
function openModal(html) { $('#modalBox').classList.remove('xfm', 'piwide'); $('#modalBox').innerHTML = html; $('#modal').hidden = false; }
function closeModal() { $('#modal').hidden = true; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-mclose]')) closeModal(); });
function closeAll(except) {
  if (except !== 'tool') closeTool();
  if (except !== 'time') $('#timePop').hidden = true;
  if (except !== 'drop') { $('#acctDrop').hidden = true; $('#acctBtn').classList.remove('open'); }
  if (except !== 'tpanel') { $('#tradesPanel').hidden = true; $('#tradesFab').classList.remove('on'); }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closeModal(); closeAll(); stopPlace(); } });
document.addEventListener('click', e => {
  if (!e.target.closest('#acctDrop,#acctBtn')) { $('#acctDrop').hidden = true; $('#acctBtn').classList.remove('open'); }
  if (!e.target.closest('#timePop,#timeBtn')) $('#timePop').hidden = true;
  if (!e.target.closest('#toolPanel,#toolBtn,.dtools')) closeTool();
});

// ---------- tool panel (timeframes, chart type, drawings, indicators) ----------
function closeTool() { $('#toolPanel').hidden = true; $('#toolPanel').classList.remove('low'); $('#toolBtn').classList.remove('on'); }
$('#toolBtn').onclick = e => { e.stopPropagation(); const tp = $('#toolPanel'); if (!tp.hidden) return closeTool(); closeAll('tool'); tp.hidden = false; $('#toolBtn').classList.add('on'); showTool(st.lastTool || 'tf'); };
$('#tpClose').onclick = e => { e.stopPropagation(); closeTool(); };
document.querySelectorAll('[data-tp]').forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.tp; if (k === 'draw') { closeTool(); return openDrawings(); } if (k === 'ind') { closeTool(); return openIndicators(); } showTool(k); });
const TYPES = [['area', 'Area', '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 20h18M3 17l5-6 4 3 4-6 5 4v8H3z"/></svg>'], ['candles', 'Candles', '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="8" width="4" height="8" rx="1"/><path d="M7 5v3M7 16v3" stroke="currentColor" stroke-width="2"/><rect x="15" y="5" width="4" height="9" rx="1"/><path d="M17 2v3M17 14v5" stroke="currentColor" stroke-width="2"/></svg>'], ['bars', 'Bars', '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 5v14M4 9h3M7 15h3M17 3v14M14 13h3M17 6h3"/></svg>'], ['heikin', 'Heiken Ashi', '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="9" width="5" height="10" rx="1"/><rect x="14" y="4" width="5" height="10" rx="1"/></svg>']];
function showTool(k) {
  st.lastTool = k;
  document.querySelectorAll('[data-tp]').forEach(b => b.classList.toggle('on', b.dataset.tp === k));
  const body = $('#tpBody');
  if (k === 'tf') body.innerHTML = '<div class="tfgrid">' + TFS.map(([s, l]) => '<button class="' + (s === st.tf ? 'on' : '') + '" data-tf="' + s + '">' + l + '</button>').join('') + '</div>';
  if (k === 'type') body.innerHTML = TYPES.map(([v, l, svg]) => '<button class="topt ' + (v === st.type ? 'on' : '') + '" data-type="' + v + '">' + svg + '<span>' + l + '</span></button>').join('');
  body.onclick = e => {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tf) { st.tf = +b.dataset.tf; save(); closeTool(); loadPair(); }
    if (b.dataset.type) { st.type = b.dataset.type; save(); closeTool(); makeSeries(); buildInd(); updTypeIco(); }
  };
}
function updTypeIco() { const t = TYPES.find(x => x[0] === st.type) || TYPES[1]; $('#tpType').innerHTML = t[2]; $('#dtType').innerHTML = t[2]; }

// ---------- drawing tools & indicators panels ----------
const DCAT = [['all', 'All tools'], ['lines', 'Lines'], ['channels', 'Channels'], ['shapes', 'Shapes'], ['ranges', 'Ranges'], ['fib', 'Fibonacci']];
const DGRP = { trend: 'lines', ray: 'lines', ext: 'lines', hline: 'lines', vline: 'lines', cross: 'lines', pch: 'channels', djc: 'channels', flat: 'channels', pfork: 'channels', pfan: 'channels', rect: 'shapes', tri: 'shapes', arc: 'shapes', curve: 'shapes', pr: 'ranges', dr: 'ranges', dpr: 'ranges', fibr: 'fib', fibf: 'fib', gann: 'fib', cyc: 'fib' };
const DDESC = {
  trend: 'Connect two points to mark a trend', ray: 'A line from one point that runs on to the right', ext: 'A line through two points, extended both ways',
  hline: 'Mark a support or resistance price', vline: 'Mark a moment in time', cross: 'Mark a price and a time together',
  pch: 'Two parallel lines around a trend', djc: 'Two lines with their own slopes', flat: 'A sloped line with a flat top or bottom', pfork: 'Median line with two parallel rails', pfan: 'Fan of lines from one pivot',
  rect: 'Highlight a zone between two corners', tri: 'Highlight a pattern with three points', arc: 'Draw an arc through three points', curve: 'Draw a smooth curve through three points',
  pr: 'Measure the price change between two levels', dr: 'Measure the time between two moments', dpr: 'Measure price and time together',
  fibr: 'Retracement levels between a high and a low', fibf: 'Fan of Fibonacci lines from a swing', gann: 'Box split into Gann time and price levels', cyc: 'Repeat an interval across the chart' };
const DICO = {
  lines: '<path d="M4 19 20 5"/><circle cx="4" cy="19" r="1.6" fill="currentColor"/><circle cx="20" cy="5" r="1.6" fill="currentColor"/>',
  hline: '<path d="M3 12h18"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>', vline: '<path d="M12 3v18"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>', cross: '<path d="M3 12h18M12 3v18"/>',
  ray: '<path d="M4 18 21 6"/><circle cx="4" cy="18" r="1.6" fill="currentColor"/>', ext: '<path d="M2 19 22 5"/><circle cx="8" cy="15" r="1.6" fill="currentColor"/><circle cx="16" cy="9" r="1.6" fill="currentColor"/>',
  channels: '<path d="M3 15 15 5M9 19 21 9"/>', pfork: '<path d="M3 12h7M10 12 21 5M10 12l11 7M10 12h11"/>', pfan: '<path d="M3 19 21 4M3 19l18-7M3 19h18"/>',
  rect: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>', tri: '<path d="M12 4 21 19H3z"/>', arc: '<path d="M3 18a9 9 0 0 1 18 0"/>', curve: '<path d="M3 17c4-12 8 4 12-6 2-4 4-4 6-4"/>',
  pr: '<path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/>', dr: '<path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/>', dpr: '<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M8 12h8M12 8v8"/>',
  fib: '<path d="M3 5h18M3 9h18M3 13h18M3 19h18" opacity=".8"/>', fibf: '<path d="M3 20 21 4M3 20 21 9M3 20l18-5"/>', gann: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 20 21 4M3 4l18 16"/>', cyc: '<path d="M4 4v16M10 4v16M16 4v16M22 4v16"/>' };
const dIco = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + (DICO[k] || DICO[DGRP[k] === 'fib' ? 'fib' : DGRP[k]] || DICO.lines) + '</svg>';
let dCat = 'all', dQ = '';
const tSearch = (id, ph, v) => '<label class="tsearch"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="' + id + '" placeholder="' + ph + '" value="' + esc(v) + '" autocomplete="off"></label>';
const EYE = on => '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' + (on ? '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' : '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/>') + '</svg>';
const GEAR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
const LOCK = on => '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="' + (on ? 'M8 11V7a4 4 0 0 1 8 0v4' : 'M8 11V7a4 4 0 0 1 7.5-2') + '"/></svg>';
function openDrawings() {
  const list = draws();
  openSheet('Drawing tools <small class="tcount">' + BXD.TOOLS.length + '</small>',
    '<p class="tsub">Analyze trends, levels and price ranges</p>' + tSearch('dq', 'Search tools…', dQ) +
    '<div class="tchips">' + DCAT.map(([k, l]) => '<button data-dcat="' + k + '" class="' + (k === dCat ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
    (list.length ? '<div class="tgrp">ON CHART (' + list.length + ')</div>' + list.map(d => '<div class="tadded"><span class="tic" style="color:' + d.c + '">' + dIco(d.k) + '</span><span class="tn">' + esc((BXD.TOOLS.find(t => t.k === d.k) || {}).name || d.k) + '</span>' +
      '<button class="ib' + (d.hide ? ' off' : '') + '" data-dhide="' + d.id + '" title="' + (d.hide ? 'Show' : 'Hide') + '">' + EYE(!d.hide) + '</button><button class="ib' + (d.lock ? ' on' : '') + '" data-dlock="' + d.id + '" title="' + (d.lock ? 'Unlock' : 'Lock') + '">' + LOCK(d.lock) + '</button><button class="ib" data-ddel="' + d.id + '" title="Delete">' + ICON.trash + '</button></div>').join('') : '') +
    '<div id="dlist"></div>', 'trade');
  $('#sheet').classList.add('tools');
  const draw = () => {
    const q = dQ.toLowerCase(), ts = BXD.TOOLS.filter(t => (dCat === 'all' || DGRP[t.k] === dCat) && (!q || (t.name + ' ' + (DDESC[t.k] || '')).toLowerCase().includes(q)));
    $('#dlist').innerHTML = '<div class="tgrp">' + ts.length + ' TOOLS</div>' + (ts.map(t => '<button class="ttool" data-tool="' + t.k + '"><span class="tic">' + dIco(t.k) + '</span><span class="tt"><b>' + esc(t.name) + '</b><small>' + esc(DDESC[t.k] || '') + '</small></span><em>' + t.n + (t.n > 1 ? ' points' : ' point') + '</em></button>').join('') || '<p class="empty sm">No tools found</p>');
  };
  draw();
  if (list.length) { sheetFoot('<button class="delall" id="drawDelAll">' + ICON.trash + ' Delete all drawings</button>'); $('#drawDelAll').onclick = () => { st.draws[st.pair] = []; selDraw = null; save(); openDrawings(); }; }
  $('#dq').oninput = e => { dQ = e.target.value; draw(); };
  $('#sheetBody').onclick = e => {
    const c = e.target.closest('[data-dcat]'); if (c) { dCat = c.dataset.dcat; $('#sheetBody').querySelectorAll('[data-dcat]').forEach(x => x.classList.toggle('on', x === c)); draw(); return; }
    const t = e.target.closest('[data-tool]'); if (t) { closeSheet(); startPlace(t.dataset.tool); return; }
    const find = id => list.find(x => x.id === id);
    const h = e.target.closest('[data-dhide]'); if (h) { const d = find(h.dataset.dhide); d.hide = !d.hide; if (d.hide && selDraw === d.id) selDraw = null; save(); return openDrawings(); }
    const l = e.target.closest('[data-dlock]'); if (l) { const d = find(l.dataset.dlock); d.lock = !d.lock; save(); return openDrawings(); }
    const d = e.target.closest('[data-ddel]'); if (d) { delDraw(d.dataset.ddel); openDrawings(); }
  };
}
const ICAT = [['all', 'All'], ['trend', 'Trend'], ['vol', 'Volatility'], ['mom', 'Momentum']];
const IGRP = { allig: 'trend', fractal: 'trend', ichi: 'trend', ma: 'trend', sar: 'trend', st: 'trend', zz: 'trend', bb: 'vol', env: 'vol', kelt: 'vol', don: 'vol', atr: 'vol' };
const igrp = k => IGRP[k] || 'mom';
const IPOP = ['ma', 'rsi', 'macd', 'bb', 'stoch', 'atr', 'st'];
// short description, then how to read it
const IDESC = {
  ma: ['Smooths price into one line by averaging the last N candles', ['Price above a rising MA: uptrend. Below a falling MA: downtrend.', 'A short MA crossing a long MA can signal a change in direction.', 'The line often acts as support or resistance.']],
  bb: ['A middle average with bands two deviations above and below', ['Bands widen when the market is volatile and narrow when it is calm.', 'Touches of the outer band show a stretched price, not a signal on their own.', 'A squeeze (very narrow bands) often comes before a big move.']],
  env: ['Two lines a fixed percent above and below an average', ['Price near the upper line is stretched up; near the lower line, stretched down.', 'Use a wider percent on volatile markets.']],
  kelt: ['An average with bands set by the Average True Range', ['A close outside the channel shows a strong push in that direction.', 'Inside the channel the market is ranging.']],
  don: ['The highest high and lowest low of the last N candles', ['A break above the upper line is a new N-candle high.', 'The middle line is a simple trend filter.']],
  atr: ['How much the price moves per candle, on average', ['Higher ATR means bigger candles and more risk.', 'It shows volatility, not direction.']],
  allig: ['Three shifted averages: jaw, teeth and lips', ['Lines tangled together: no trend (the alligator sleeps).', 'Lines fanning out in order: a trend is under way.']],
  fractal: ['Marks local highs and lows made of five candles', ['An up arrow marks a swing high, a down arrow a swing low.', 'Breaks of recent fractals can confirm a move.']],
  ichi: ['Trend, support and momentum in one view', ['Price above the cloud: bullish bias. Below: bearish.', 'A thick cloud is stronger support or resistance than a thin one.']],
  sar: ['Dots that trail the price and flip when the trend turns', ['Dots below price: uptrend. Dots above: downtrend.', 'A flip of the dots is a possible exit or reversal point.']],
  st: ['A trailing line based on ATR that changes color with the trend', ['Green line under price: uptrend. Red line above: downtrend.', 'Works best in trending markets.']],
  zz: ['Connects swings larger than a set percent', ['Filters out small moves to show the main swings.', 'The last leg can still change while the price moves.']],
  rsi: ['Momentum from 0 to 100 over the last N candles', ['Above 70 the market is overbought, below 30 oversold.', 'Divergence between RSI and price can warn of a turn.']],
  macd: ['Difference between a fast and a slow average, with a signal line', ['MACD crossing above the signal line: rising momentum.', 'The histogram shows how far apart the two lines are.']],
  stoch: ['Where the close sits within the recent high-low range', ['Above 80 overbought, below 20 oversold.', '%K crossing %D gives early signals.']],
  cci: ['How far the price is from its average, in units of deviation', ['Above +100: strong upward move. Below −100: strong downward move.']],
  mom: ['Current close compared with the close N candles ago', ['Above 100 the price is higher than N candles ago.', 'A falling line shows the move is losing speed.']],
  roc: ['Percent change versus N candles ago', ['Above zero: price is up over the period.', 'Extreme readings can mean the move is stretched.']],
  willr: ['Like Stochastic, on a scale from 0 to −100', ['Above −20 overbought, below −80 oversold.']],
  ao: ['Difference between a 5- and a 34-candle average of the midpoint', ['Bars above zero: bullish momentum. Below zero: bearish.', 'A change in bar color shows momentum turning.']],
  ac: ['Measures how fast momentum is changing', ['Green bars: momentum speeding up. Red bars: slowing down.']],
  osma: ['MACD minus its signal line, as a histogram', ['Bars growing: momentum strengthening. Shrinking: weakening.']],
  dem: ['Compares today’s high and low with yesterday’s', ['Above 0.7 overbought, below 0.3 oversold.']],
  stc: ['MACD smoothed by a stochastic cycle', ['Rising through 25: possible up move. Falling through 75: possible down move.']],
  aroon: ['How recently the highest high and lowest low happened', ['Aroon Up near 100: new highs are recent, an uptrend.', 'Both lines low: no clear trend.']],
  adx: ['Strength of a trend, with +DI and −DI for direction', ['ADX above 25: a strong trend. Below 20: weak or no trend.', '+DI above −DI: buyers lead.']],
  vortex: ['Two lines that compare upward and downward movement', ['VI+ above VI−: uptrend. VI− above VI+: downtrend.']],
  bears: ['Low of the candle minus an average', ['Below zero: sellers can push the price under the average.']],
  bulls: ['High of the candle minus an average', ['Above zero: buyers can push the price over the average.']] };
let iCat = 'all', iQ = '';
const iIco = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + ({ trend: '<path d="M3 17c4-1 5-8 9-8s5 4 9-3"/>', vol: '<path d="M3 8c4 2 6-3 9-1s5 2 9 0M3 16c4 2 6-3 9-1s5 2 9 0"/>', mom: '<path d="M3 12h3l3-7 4 14 3-7h5"/>' })[igrp(k)] + '</svg>';
const iParams = i => DEFS[i.k].params.filter(x => !x.opts).map(x => i.p[x.k]).join(', ');
function openIndicators() {
  const all = Object.keys(DEFS);
  openSheet('Indicators <small class="tcount">' + all.length + ' studies · ' + st.inds.length + ' added</small>',
    tSearch('iq', 'Search indicators…', iQ) +
    '<div class="tchips">' + ICAT.map(([k, l]) => '<button data-icat="' + k + '" class="' + (k === iCat ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
    (st.inds.length ? '<div class="tgrp">ADDED (' + st.inds.length + ')</div>' + st.inds.map(i => '<div class="tadded"><span class="tic" style="color:' + i.c[0] + '">' + iIco(i.k) + '</span><button class="tn lnk" data-iedit="' + i.id + '">' + esc(DEFS[i.k].name) + ' <small>' + iParams(i) + '</small></button>' +
      '<button class="ib' + (i.hide ? ' off' : '') + '" data-ihide="' + i.id + '" title="' + (i.hide ? 'Show' : 'Hide') + '">' + EYE(!i.hide) + '</button><button class="ib" data-iedit="' + i.id + '" title="Settings">' + GEAR + '</button><button class="ib" data-idel="' + i.id + '" title="Remove">' + ICON.trash + '</button></div>').join('') : '') +
    '<div id="ilist"></div><p class="tfoot">Select a study to see its guide and settings.</p>', 'trade');
  $('#sheet').classList.add('tools');
  const row = k => '<div class="ttool" data-ik="' + k + '" role="button" tabindex="0"><span class="tic">' + iIco(k) + '</span><span class="tt"><b>' + esc(DEFS[k].name) + '</b><small>' + esc((IDESC[k] || [''])[0]) + '</small></span><button class="tadd" data-iadd="' + k + '">Add</button></div>';
  const draw = () => {
    const q = iQ.toLowerCase(), ks = all.filter(k => (iCat === 'all' || igrp(k) === iCat) && (!q || (DEFS[k].name + ' ' + (IDESC[k] || [''])[0]).toLowerCase().includes(q))).sort((a, b) => DEFS[a].name.localeCompare(DEFS[b].name));
    $('#ilist').innerHTML = (iCat === 'all' && !q ? '<div class="tgrp">POPULAR</div>' + IPOP.map(row).join('') + '<div class="tgrp">ALL STUDIES</div>' : '<div class="tgrp">' + ks.length + ' STUDIES</div>') + (ks.map(row).join('') || '<p class="empty sm">Nothing found</p>');
  };
  draw();
  if (st.inds.length) { sheetFoot('<button class="delall" id="indDelAll">' + ICON.trash + ' Remove all indicators</button>'); $('#indDelAll').onclick = () => { st.inds = []; save(); buildInd(); openIndicators(); }; }
  $('#iq').oninput = e => { iQ = e.target.value; draw(); };
  $('#sheetBody').onclick = e => {
    const c = e.target.closest('[data-icat]'); if (c) { iCat = c.dataset.icat; $('#sheetBody').querySelectorAll('[data-icat]').forEach(x => x.classList.toggle('on', x === c)); draw(); return; }
    const ad = e.target.closest('[data-iadd]'); if (ad) return indSettings(ad.dataset.iadd, null, 'inputs');
    const a = e.target.closest('[data-ik]'); if (a) return indSettings(a.dataset.ik, null, 'how');
    const h = e.target.closest('[data-ihide]'); if (h) { const i = st.inds.find(x => x.id === h.dataset.ihide); i.hide = !i.hide; save(); buildInd(); return openIndicators(); }
    const ed = e.target.closest('[data-iedit]'); if (ed) { const inst = st.inds.find(i => i.id === ed.dataset.iedit); if (inst) indSettings(inst.k, inst, 'inputs'); return; }
    const d = e.target.closest('[data-idel]'); if (d) { st.inds = st.inds.filter(i => i.id !== d.dataset.idel); save(); buildInd(); openIndicators(); }
  };
}
function indSettings(k, inst, tab) {
  const d = DEFS[k], def = Object.fromEntries(d.params.map(x => [x.k, x.def]));
  let p = Object.assign({}, inst ? inst.p : def), cols = inst ? inst.c.slice() : d.colors.slice(); tab = tab || 'inputs';
  const ds = IDESC[k] || ['', []];
  const body = () => tab === 'how'
    ? '<p class="ihow">' + esc(ds[0]) + '.</p><div class="tgrp">HOW TO READ IT</div><ul class="ilist">' + ds[1].map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' + (d.group === 'osc' ? '<p class="mnote">Shown in its own panel below the chart.</p>' : '<p class="mnote">Drawn on the price chart.</p>') + '<p class="mnote">No indicator predicts the future. Use it as one input, not as a signal on its own.</p>'
    : tab === 'inputs' ? (d.params.length ? d.params.map(x => x.opts
      ? '<label class="ofld"><span>' + x.label + '</span><select data-pk="' + x.k + '">' + x.opts.map(([v, l]) => '<option value="' + v + '"' + (p[x.k] === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>'
      : '<div class="istep"><span>' + x.label + '</span><button data-st="-" data-sk="' + x.k + '">−</button><input data-pk="' + x.k + '" type="number" inputmode="decimal" min="' + x.min + '" max="' + x.max + '" step="' + x.step + '" value="' + p[x.k] + '"><button data-st="+" data-sk="' + x.k + '">+</button></div>').join('') : '<p class="mnote">This study has no inputs.</p>')
    : '<div class="istyle">' + cols.map((c, i) => '<label><span>Line ' + (i + 1) + '</span><input type="color" data-ci="' + i + '" value="' + c + '"></label>').join('') + '</div>';
  const grab = () => { document.querySelectorAll('[data-pk]').forEach(el => { const x = d.params.find(q => q.k === el.dataset.pk); p[x.k] = x.opts ? el.value : parseFloat(el.value); }); document.querySelectorAll('[data-ci]').forEach(el => { cols[+el.dataset.ci] = el.value; }); };
  const render = () => {
    openModal('<div class="idlg"><div class="mh"><b>' + (inst ? 'Edit ' : 'Add ') + esc(d.name) + (inst && iParams(inst) ? ' (' + iParams(inst) + ')' : '') + ' <em class="ibadge">' + { trend: 'Trend', vol: 'Volatility', mom: 'Momentum' }[igrp(k)] + '</em></b><button class="x" data-mclose aria-label="Close">✕</button></div>' +
      '<div class="itabs">' + [['how', 'How to use'], ['inputs', 'Inputs'], ['style', 'Style']].map(([t, l]) => '<button data-itab="' + t + '" class="' + (t === tab ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
      '<div class="ibody">' + body() + '</div>' +
      '<div class="ifoot"><button class="lnk2" id="indReset">Reset</button><span></span><button class="btng" data-mclose>Cancel</button><button class="btnp" id="indSave">' + (inst ? 'Apply' : 'Add') + '</button></div></div>');
    const box = $('#modalBox');
    box.querySelector('.itabs').onclick = e => { const b = e.target.closest('[data-itab]'); if (b) { grab(); tab = b.dataset.itab; render(); } };
    box.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const x = d.params.find(q => q.k === b.dataset.sk), el = box.querySelector('[data-pk="' + x.k + '"]'); const v = Math.min(x.max, Math.max(x.min, (parseFloat(el.value) || x.def) + (b.dataset.st === '+' ? 1 : -1) * x.step)); el.value = x.step >= 1 ? Math.round(v) : +v.toFixed(4); });
    $('#indReset').onclick = () => { p = Object.assign({}, def); cols = d.colors.slice(); render(); };
    $('#indSave').onclick = () => {
      grab(); const np = {}; let ok = true;
      d.params.forEach(x => { if (x.opts) np[x.k] = p[x.k]; else { const v = p[x.k]; if (!isFinite(v) || v < x.min || v > x.max) ok = false; np[x.k] = x.step >= 1 ? Math.round(v) : v; } });
      if (!ok) return toast('Check the values', '', 'loss');
      if (inst) { inst.p = np; inst.c = cols.slice(); } else { if (st.inds.length >= 10) return toast('Up to 10 indicators', '', ''); st.inds.push({ id: uid(), k, p: np, c: cols.slice() }); }
      save(); buildInd(); closeModal(); if (!$('#sheet').hidden && $('#sheet').classList.contains('tools')) openIndicators();
    };
  };
  render();
}

// ---------- pair picker ----------
let pairCat = P[st.pair].cat, pairQ = '', favOnly = false;
function pairList() {
  const q = pairQ.toLowerCase();
  if (pairCat === 'stocks' && !favOnly && !PAIRS.some(p => p.cat === 'stocks')) return '<p class="empty">Stock quotes are not connected yet.<br><small>Free real-time stock data needs a licensed feed. Coming later.</small></p>';
  const list = PAIRS.filter(p => (favOnly ? st.favs.includes(p.id) : p.cat === pairCat) && (!q || (p.name + p.id).toLowerCase().includes(q)));
  const sb = st.sortBy;
  list.sort((a, b) => sb === 'profit' ? b.pay - a.pay : sb === 'change' ? (M[b.id].chg || 0) - (M[a.id].chg || 0) : (otcOpen(b) - otcOpen(a)) || (isOtc(b) - isOtc(a)) || a.name.localeCompare(b.name));
  const so = k => st.sortBy === k ? ' class="on"' : '';
  const head = '<div class="pth"><span></span><span></span><button data-sort="name" style="text-align:left"' + so('name') + '>Name</button><button data-sort="change"' + so('change') + '>24h change</button><button data-sort="profit"' + so('profit') + '>Payout</button><span class="pp5" style="text-align:right">5+ min</span></div>';
  const nmH = p => esc(p.name.replace(/ \(OTC\)$/, '')) + (/ \(OTC\)$/.test(p.name) ? ' <i class="potc">OTC</i>' : '');
  return head + list.map(p => {
    const m = M[p.id], ch = m.chg, cur = p.id === st.pair ? ' on' : '';
    if (!otcOpen(p)) return '<div class="prow closed" data-pick="' + p.id + '" role="button" tabindex="0"><button class="star ' + (st.favs.includes(p.id) ? 'on' : '') + '" data-fav="' + p.id + '" aria-label="Favourite">' + (st.favs.includes(p.id) ? '★' : '☆') + '</button>' + ico(p, 30) +
      '<span class="nm"><b>' + nmH(p) + '</b><small>' + esc(otcHours(p)) + '</small></span><span class="ch"><small class="cl">Closed</small></span><span class="pp">—</span><span class="pp pp5">—</span></div>';
    return '<div class="prow' + cur + '" data-pick="' + p.id + '" role="button" tabindex="0"><button class="star ' + (st.favs.includes(p.id) ? 'on' : '') + '" data-fav="' + p.id + '" aria-label="Favourite">' + (st.favs.includes(p.id) ? '★' : '☆') + '</button>' + ico(p, 30) +
      '<span class="nm"><b>' + nmH(p) + '</b><small>Profit 1+ min <em>' + p.pay + '%</em> &nbsp; 5+ min <em>' + p.pay5 + '%</em></small></span>' +
      '<span class="ch ' + (ch == null ? '' : ch >= 0 ? 'up' : 'dn') + '">' + (m.dead ? '<small>n/a</small>' : ch == null ? '<small>' + (m.price == null ? '…' : fmtP(m.price, p.dp)) + '</small>' : '<i>' + (ch >= 0 ? ICON.up : ICON.dn) + '</i>' + (ch >= 0 ? '+' : '') + ch.toFixed(2) + '%') + '</span><span class="pp"><i>' + p.pay + '%</i></span><span class="pp pp5">' + p.pay5 + '%</span></div>';
  }).join('') || '<p class="empty">Nothing here yet</p>';
}
function openPairs() {
  openSheet('Select trade pair',
    '<div class="ptabs">' + CATS.map(([k, l]) => '<button data-cat="' + k + '" class="' + (k === pairCat && !favOnly ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
    '<div class="psearch"><button class="favb ' + (favOnly ? 'on' : '') + '" id="favOnly">★ ' + st.favs.length + '</button><label class="sbox"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="pq" placeholder="Search" value="' + esc(pairQ) + '" autocomplete="off"></label></div>' +
    '<div class="sort">Sort by: <button id="sortBtn">' + { name: 'Name', profit: 'Profit', change: 'Change' }[st.sortBy] + ' ▾</button></div><div id="plist">' + pairList() + '</div>', 'trade');
  $('#sheet').classList.add('wide');
  const body = $('#sheetBody');
  body.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { pairCat = b.dataset.cat; favOnly = false; openPairs(); });
  $('#favOnly').onclick = () => { favOnly = !favOnly; openPairs(); };
  $('#sortBtn').onclick = () => { st.sortBy = { name: 'profit', profit: 'change', change: 'name' }[st.sortBy] || 'name'; save(); openPairs(); };
  $('#pq').oninput = e => { pairQ = e.target.value; $('#plist').innerHTML = pairList(); };
  $('#plist').onclick = e => {
    const so = e.target.closest('[data-sort]'); if (so) { st.sortBy = so.dataset.sort; save(); $('#plist').innerHTML = pairList(); return; }
    const f = e.target.closest('[data-fav]');
    if (f) { const id = f.dataset.fav; st.favs = st.favs.includes(id) ? st.favs.filter(x => x !== id) : st.favs.concat(id); save(); $('#plist').innerHTML = pairList(); $('#favOnly').textContent = '★ ' + st.favs.length; return; }
    const r = e.target.closest('[data-pick]'); if (!r) return;
    st.pair = r.dataset.pick; save(); closeSheet(); selDraw = null; loadPair();
  };
  clearInterval(openPairs.t); openPairs.t = setInterval(() => { if ($('#sheet').hidden || !$('#plist')) return clearInterval(openPairs.t); $('#plist').innerHTML = pairList(); }, 2000);
}
$('#pairBtn').onclick = () => { if (isDesk() && matchMedia('(min-height:541px)').matches) return; openPairs(); };

// ---------- time picker (popover) ----------
let manual = false;
function renderTime() {
  const mode = st.timerMode, pop = $('#timePop');
  let grid;
  if (manual) grid = mode === 'timer'
    ? '<div class="man"><input id="mh" type="number" min="0" max="4" value="' + Math.floor(st.timer / 3600) + '" aria-label="Hours"><b>:</b><input id="mm" type="number" min="0" max="59" value="' + Math.floor(st.timer % 3600 / 60) + '" aria-label="Minutes"><b>:</b><input id="ms" type="number" min="0" max="59" value="' + st.timer % 60 + '" aria-label="Seconds"></div><button class="okb" id="manOk">OK</button>'
    : '<div class="man"><input id="mt" type="time" value="' + hm(new Date(expiryTs())) + '" aria-label="Time"></div><button class="okb" id="manOk">OK</button>';
  else grid = '<div class="tgrid">' + (mode === 'timer'
    ? TIMERS.map(s => '<button data-tm="' + s + '" class="' + (s === st.timer ? 'on' : '') + '">' + (s >= 3600 ? hms(s) : ms_(s)) + '</button>').join('')
    : nextTimes().map(ts => '<button data-at="' + ts + '" class="' + (ts === expiryTs() ? 'on' : '') + '">' + hm(new Date(ts)) + '</button>').join('')) + '</div><button class="manb" id="manBtn">Set manually</button>';
  pop.innerHTML = '<div class="seg"><button data-mode="timer" class="' + (mode === 'timer' ? 'on' : '') + '">TIMER</button><button data-mode="time" class="' + (mode === 'time' ? 'on' : '') + '">TIME</button></div>' + grid;
}
$('#timeBtn').onclick = e => { e.stopPropagation(); const pop = $('#timePop'); if (!pop.hidden) { pop.hidden = true; return; } closeAll('time'); manual = false; renderTime(); pop.hidden = false; };
$('#timePop').addEventListener('click', e => {
  e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mode) { st.timerMode = b.dataset.mode; manual = false; save(); renderTime(); updPayout(); }
  else if (b.dataset.tm) { st.timer = +b.dataset.tm; save(); updPayout(); $('#timePop').hidden = true; }
  else if (b.dataset.at) { st.timeAt = +b.dataset.at; save(); updPayout(); $('#timePop').hidden = true; }
  else if (b.id === 'manBtn') { manual = true; renderTime(); }
  else if (b.id === 'manOk') {
    if (st.timerMode === 'timer') { const s = (+$('#mh').value || 0) * 3600 + (+$('#mm').value || 0) * 60 + (+$('#ms').value || 0); if (s < 5 || s > 4 * 3600) return toast('Timer must be 5 sec to 4 hours', '', ''); st.timer = s; }
    else { const [h, mi] = ($('#mt').value || '').split(':').map(Number); if (!isFinite(h)) return; const d = new Date(); d.setHours(h, mi, 0, 0); if (d.getTime() < Date.now() + 30000) d.setDate(d.getDate() + 1); if (d.getTime() - Date.now() > 24 * 3600e3) return; st.timeAt = d.getTime(); }
    save(); updPayout(); $('#timePop').hidden = true;
  }
});

// ---------- amount ----------
const amtIn = $('#amt');
function setAmt(v) {
  const c = C(); v = Math.round(v * 100) / 100;
  if (st.amtPct) v = Math.min(100, Math.max(1, Math.round(v))); else v = Math.max(c.min, Math.min(v, c.max));
  st.amt = v; save(); updPayout();
}
const stepOf = () => { if (st.amtPct) return 1; const u = C().min; const a = st.amt / u; return u * (a < 10 ? 1 : a < 100 ? 5 : a < 1000 ? 50 : 500); };
$('#plus').onclick = () => setAmt(st.amt + stepOf());
$('#minus').onclick = () => setAmt(st.amt - stepOf());
const parseAmt = s => parseFloat(String(s).replace(/[^\d.]/g, ''));
amtIn.addEventListener('change', () => setAmt(parseAmt(amtIn.value) || C().min));
amtIn.addEventListener('focus', () => { amtIn.value = st.amt; amtIn.select(); });
amtIn.addEventListener('blur', updPayout);
amtIn.addEventListener('input', () => { const v = parseAmt(amtIn.value); if (v > 0) { st.amt = v; const a = curAmt(), pay = payFor(P[st.pair], (expiryTs() - Date.now()) / 1000); $('#payout').textContent = '+' + money(a * pay / 100); } });
$('#switchBtn').onclick = () => { st.amtPct = !st.amtPct; st.amt = st.amtPct ? 1 : C().def; save(); updPayout(); };
$('#buyBtn').onclick = () => place('up');
$('#sellBtn').onclick = () => place('down');

// ---------- pending order modal ----------
let pk = 'quote', pAmt = null, pPct = false;
function openPending() {
  const p = P[st.pair], m = M[p.id];
  if (pAmt == null) { pAmt = st.amtPct ? C().def : st.amt; pPct = false; }
  const q = m.price != null ? fmtP(m.price, p.dp) : '';
  const tv = hm(new Date(Date.now() + 120000));
  openModal('<div class="mh"><b>Pending order</b><button class="x" data-mclose aria-label="Close">✕</button></div>' +
    '<div class="mpair">' + ico(p, 24) + '<b>' + esc(p.name) + '</b></div>' +
    '<div class="seg"><button data-pk="quote" class="' + (pk === 'quote' ? 'on' : '') + '">QUOTE</button><button data-pk="time" class="' + (pk === 'time' ? 'on' : '') + '">TIME</button></div>' +
    (pk === 'quote' ? '<label class="ofld"><span>Quote:</span><input id="pq1" inputmode="decimal" value="' + q + '"></label><div class="mnote">Current quote: <span id="curQ">' + q + '</span></div>'
                    : '<label class="ofld"><span>Time:</span><input id="pt1" type="time" value="' + tv + '"></label>') +
    '<label class="ofld"><span>Period:</span><select id="pd1">' + PERIODS.map(([s, l]) => '<option value="' + s + '"' + (s === 60 ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
    '<div class="ofld amtf"><span>Investment</span><div class="amt"><button class="pm" id="pm1" aria-label="Decrease">−</button><input id="pa1" inputmode="decimal" value="' + pAmt + '" aria-label="Investment"><em>' + (pPct ? '%' : C().sym) + '</em><button class="pm" id="pp1" aria-label="Increase">+</button></div><button class="switch" id="psw">SWITCH</button></div>' +
    '<div class="bs"><button class="sell" data-pdir="down">' + ICON.clock + '<span>Sell</span><i>' + ICON.dn + '</i></button><button class="buy" data-pdir="up">' + ICON.clock + '<span>Buy</span><i>' + ICON.up + '</i></button></div>' +
    '<button class="how" id="howBtn">HOW IT WORKS?</button><p class="mnote" id="howTxt" hidden>A pending order waits and opens a normal trade automatically: <b>Quote</b> — when the price reaches your quote; <b>Time</b> — at the time you choose. The trade then runs for the chosen period. Money is only taken when the trade opens. Orders that don\'t open within 24 hours are removed.</p>' +
    (st.pending.length ? '<div class="grp">WAITING (' + st.pending.length + ')</div>' + st.pending.map(pendingRow).join('') : ''));
  const box = $('#modalBox');
  box.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { pk = b.dataset.pk; openPending(); });
  const rd = () => { pAmt = parseAmt($('#pa1').value) || 0; };
  const pstep = () => pPct ? 1 : C().min * (pAmt / C().min < 10 ? 1 : pAmt / C().min < 100 ? 5 : 50);
  $('#pm1').onclick = () => { rd(); pAmt = Math.max(pPct ? 1 : C().min, pAmt - pstep()); $('#pa1').value = pAmt; };
  $('#pp1').onclick = () => { rd(); pAmt = Math.min(pPct ? 100 : C().max, pAmt + pstep()); $('#pa1').value = pAmt; };
  $('#psw').onclick = () => { pPct = !pPct; pAmt = pPct ? 1 : C().def; openPending(); };
  $('#howBtn').onclick = () => { $('#howTxt').hidden = !$('#howTxt').hidden; };
  box.querySelectorAll('[data-pdir]').forEach(x => x.onclick = () => {
    rd(); const amt = pPct ? Math.round(st.balance * pAmt) / 100 : Math.round(pAmt * 100) / 100, dur = +$('#pd1').value;
    if (amt < C().min) return toast('Minimum investment is ' + money0(C().min), '', '');
    const o = { id: uid(), pair: p.id, dir: x.dataset.pdir, amt, dur, kind: pk, made: Date.now(), exp: Date.now() + 24 * 3600e3 };
    if (pk === 'quote') { o.quote = parseFloat($('#pq1').value); if (!isFinite(o.quote)) return toast('Enter a quote', '', ''); if (m.price != null) o.side = m.price < o.quote ? 'below' : 'above'; }
    else { const [h, mi] = ($('#pt1').value || '').split(':').map(Number); if (!isFinite(h)) return; const d = new Date(); d.setHours(h, mi, 0, 0); if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1); o.at = d.getTime(); }
    st.pending.push(o); save(); updPendingUi(); renderTrades(); closeModal();
    toast('Pending order placed', (o.dir === 'up' ? 'Buy ' : 'Sell ') + p.name + ' · ' + (pk === 'quote' ? 'at ' + fmtP(o.quote, p.dp) : 'at ' + hm(new Date(o.at))), '');
  });
}
function pendingRow(o) {
  const p = P[o.pair];
  return '<div class="trow"><div class="tl">' + ico(p, 22) + '<b>' + esc(p.name) + '</b></div><div class="tr"><small>' + perLabel(o.dur) + ' · ' + (o.kind === 'time' ? 'at ' + hm(new Date(o.at)) : 'quote ' + fmtP(o.quote, p.dp)) + '</small><button class="ib" data-cancel="' + o.id + '" aria-label="Cancel order">✕</button></div>' +
    '<div class="tl2"><span class="ar ' + (o.dir === 'up' ? 'u' : 'd') + '">' + (o.dir === 'up' ? ICON.up : ICON.dn) + '</span><b class="' + (o.dir === 'up' ? 'up' : 'dn') + '">' + money(o.amt) + '</b></div><div class="tr2"><small>Waiting</small></div></div>';
}
document.addEventListener('click', e => { const c = e.target.closest('[data-cancel]'); if (!c) return; st.pending = st.pending.filter(o => o.id !== c.dataset.cancel); save(); updPendingUi(); renderTrades(); if (!$('#modal').hidden && $('#pa1')) openPending(); if (curView === 'more-trades') openTradesPage(); });
function updPendingUi() { $('#pendTgl').classList.toggle('on', st.pending.length > 0); $('#pendN').textContent = st.pending.length || ''; }
$('#pendTgl').onclick = () => { pAmt = null; openPending(); };

// ---------- trades panel ----------
let tpTab = 'trades';
const openT = new Set();
function tradeRow(t) {
  const p = P[t.pair] || { name: t.pair, dp: 2, ico: ['#888', '?'] }; const now = Date.now(); const m = M[t.pair] || {};
  const c = t.cur || st.cur; let right, sub;
  if (t.status === 'open') {
    const winning = m.price != null && m.price !== t.open && ((m.price - t.open) > 0) === (t.dir === 'up');
    right = '<b class="' + (winning ? 'up' : 'dn') + '">' + (winning ? '+' + money(t.amt + t.amt * t.pay / 100, c) : money(0, c)) + '</b>'; sub = hms(Math.max(0, (t.closeT - now) / 1000));
  } else {
    right = '<b class="' + (t.status === 'win' ? 'up' : '') + '">' + (t.status === 'win' ? '+' + money(t.amt + t.profit, c) : t.status === 'tie' ? money(t.amt, c) : money(0, c)) + '</b>'; sub = hms((t.closeT - t.openT) / 1000);
  }
  const open = openT.has(t.id);
  return '<div class="trow' + (open ? ' open' : '') + '" data-tx="' + t.id + '"><div class="tl"><span class="chv">' + ICON.down + '</span>' + ico(p, 22) + '<b>' + esc(p.name) + '</b></div><div class="tr"><small>' + sub + '</small></div>' +
    '<div class="tl2"><span class="ar ' + (t.dir === 'up' ? 'u' : 'd') + '">' + (t.dir === 'up' ? ICON.up : ICON.dn) + '</span><b class="' + (t.dir === 'up' ? 'up' : 'dn') + '">' + money(t.amt, c) + '</b></div><div class="tr2">' + right + '</div>' +
    (open ? tradeDetail(t, p, c) : '') + '</div>';
}
// price path of a trade for the small chart: OTC prices are exact (same formula as the server), live pairs come from the ticks
// this device received; closed paths are kept (last 60 trades) so the chart still works after a reload
const TP_KEY = 'bintex_tpath_' + session.email;
let tpCache = null;
const tpGet = () => tpCache || (tpCache = LS.get(TP_KEY, {}) || {});
function tradePath(t, p) {
  const span = Math.max(5000, t.closeT - t.openT), a = t.openT - span * 0.35, b = (t.status === 'open' ? Math.min(Date.now(), t.closeT) : t.closeT) + span * 0.15, n = 90, out = [];
  if (isOtc(p) && p.model) { for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; if (x > Date.now()) break; out.push([x, otcPrice(p, x)]); } return out; }
  const c = tpGet()[t.id]; if (c && t.status !== 'open') return c;
  const tk = ((M[t.pair] || {}).ticks || []).filter(q => q[0] >= a && q[0] <= b);
  if (tk.length > 3 && tk[0][0] <= t.openT + 2000) {
    const step = Math.max(1, Math.floor(tk.length / n)); tk.forEach((q, i) => { if (i % step === 0 || i === tk.length - 1) out.push([q[0], q[1]]); });
    if (t.status !== 'open') { const cc = tpGet(); cc[t.id] = out.map(q => [Math.round(q[0]), q[1]]); const ks = Object.keys(cc); if (ks.length > 60) ks.slice(0, ks.length - 60).forEach(k => delete cc[k]); LS.set(TP_KEY, cc); }
    return out;
  }
  return null;
}
function tradeChart(t, p) {
  const W = 320, H = 120, path = tradePath(t, p) || [[t.openT, t.open]].concat(t.close != null ? [[t.closeT, t.close]] : []);
  const x0 = Math.min(path[0][0], t.openT), x1 = Math.max(path[path.length - 1][0], t.status === 'open' ? t.closeT : t.closeT);
  let lo = Math.min(t.open, ...path.map(q => q[1])), hi = Math.max(t.open, ...path.map(q => q[1])); if (hi - lo < 1e-12) { hi += Math.abs(hi) * 1e-4 || 1; lo -= Math.abs(lo) * 1e-4 || 1; }
  const pdY = (hi - lo) * 0.18, X = v => ((v - x0) / (x1 - x0 || 1)) * (W - 8) + 4, Y = v => H - 10 - ((v - lo + pdY) / (hi - lo + 2 * pdY)) * (H - 20);
  const line = path.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join(' ');
  const win = t.status === 'win', col = t.status === 'open' ? 'var(--blue,#1F8BFF)' : win ? '#19B35A' : t.status === 'tie' ? '#8A94A6' : '#E5483B';
  const xo = X(t.openT), xc = X(t.closeT), yo = Y(t.open), yc = t.close != null ? Y(t.close) : null;
  return '<svg class="tch" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Price during the trade">' +
    '<path d="' + line + ' L' + X(path[path.length - 1][0]).toFixed(1) + ' ' + H + ' L' + X(path[0][0]).toFixed(1) + ' ' + H + 'Z" class="tch-a"/>' +
    '<line x1="' + xo + '" x2="' + xo + '" y1="0" y2="' + H + '" class="tch-v"/><line x1="' + xc + '" x2="' + xc + '" y1="0" y2="' + H + '" class="tch-v"/>' +
    '<path d="' + line + '" class="tch-l" vector-effect="non-scaling-stroke"/>' +
    '<line x1="' + xo + '" x2="' + xc + '" y1="' + yo + '" y2="' + yo + '" stroke="' + col + '" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
    '</svg><div class="tch-dots" style="--xo:' + (xo / W * 100) + '%;--yo:' + (yo / H * 100) + '%;--xc:' + (xc / W * 100) + '%;--yc:' + ((yc == null ? yo : yc) / H * 100) + '%;--c:' + col + '"><i class="o" title="Entry"></i>' + (yc != null ? '<i class="c" title="Close"></i>' : '') + '</div>';
}
function tradeDetail(t, p, c) {
  const pts = t.close != null ? Math.round((t.close - t.open) * Math.pow(10, p.dp)) : null, dt = v => { const d = new Date(v); return d.toLocaleDateString('en-GB') + ' ' + d.toLocaleTimeString('en-GB'); };
  const res = { open: 'In progress', win: 'Profit', loss: 'Loss', tie: t.refund ? 'Refund' : 'Draw' }[t.status];
  return '<div class="tdet"><div class="tchw">' + tradeChart(t, p) + '<div class="tch-k"><span><i class="o"></i>Entry ' + fmtP(t.open, p.dp) + '</span>' + (t.close != null ? '<span><i class="c" style="--c:' + (t.status === 'win' ? '#19B35A' : t.status === 'tie' ? '#8A94A6' : '#E5483B') + '"></i>Close ' + fmtP(t.close, p.dp) + '</span>' : '') + '</div></div>' +
    '<span>Trade ID</span><b class="tid">' + esc(String(t.sid || t.id)) + '</b>' +
    '<span>Pair</span><b>' + esc(p.name) + ' · ' + t.pay + '%</b>' +
    '<span>Direction</span><b class="' + (t.dir === 'up' ? 'up' : 'dn') + '">' + (t.dir === 'up' ? 'Buy ▲' : 'Sell ▼') + '</b>' +
    '<span>Investment</span><b>' + money(t.amt, c) + '</b>' +
    '<span>Open price</span><b>' + fmtP(t.open, p.dp) + '</b><span>Close price</span><b>' + (t.close != null ? fmtP(t.close, p.dp) : '—') + '</b>' +
    '<span>Difference</span><b class="' + (pts > 0 ? 'up' : pts < 0 ? 'dn' : '') + '">' + (pts == null ? '—' : (pts > 0 ? '+' : '') + pts + ' points') + '</b>' +
    '<span>Open time</span><b>' + dt(t.openT) + '</b><span>Close time</span><b>' + dt(t.closeT) + '</b><span>Duration</span><b>' + hms((t.closeT - t.openT) / 1000) + '</b>' +
    '<span>Result</span><b class="' + (t.status === 'win' ? 'up' : t.status === 'loss' ? 'dn' : '') + '">' + res + (t.status === 'win' ? ' · +' + money(t.profit, c) : t.status === 'loss' ? ' · −' + money(t.amt, c) : '') + '</b></div>';
}
function tradesHtml(tab) {
  tab = tab || tpTab;
  if (tab === 'pending') return st.pending.length ? st.pending.map(pendingRow).join('') : '<p class="empty">No pending orders.<br><small>Use “Pending trade” to open a trade at a price or time.</small></p>';
  const open = st.trades.filter(t => t.status === 'open'), done = st.trades.filter(t => t.status !== 'open');
  let h = open.map(tradeRow).join('');
  const groups = []; let day = '';
  done.slice(0, 150).forEach(t => { const d = new Date(t.openT).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }).toUpperCase(); if (d !== day) { groups.push({ d, rows: [] }); day = d; } groups[groups.length - 1].rows.push(t); });
  groups.forEach(g => { h += '<div class="dayh"><span>' + g.d + ' <i>' + g.rows.length + '</i></span></div>' + g.rows.map(tradeRow).join(''); });
  return h || '<p class="empty">No trades yet.<br><small>Choose a pair, set time and amount, then press Buy or Sell.</small></p>';
}
const isDesk = () => window.matchMedia('(min-width:900px)').matches;
// drag the left edge of the trade panel to make it wider / narrower (desktop)
(function () {
  const pn = document.querySelector('.panel'); if (!pn) return;
  const h = document.createElement('div'); h.className = 'pgrip'; h.title = 'Drag to resize'; pn.appendChild(h);
  const setW = w => { w = Math.max(200, Math.min(380, Math.round(w))); document.documentElement.style.setProperty('--pw', w + 'px'); return w; };
  if (st.panelW) setW(st.panelW);
  h.addEventListener('pointerdown', e => {
    if (!isDesk()) return; e.preventDefault(); h.setPointerCapture(e.pointerId); h.classList.add('on');
    const x0 = e.clientX, w0 = pn.getBoundingClientRect().width;
    const mv = ev => { st.panelW = setW(w0 + (x0 - ev.clientX)); };
    const up = () => { h.classList.remove('on'); h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); save(); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
  });
  h.ondblclick = () => { st.panelW = 0; document.documentElement.style.removeProperty('--pw'); save(); };
})();
let deskTab = 'trades';
function renderTrades() {
  const n = st.trades.filter(t => t.status === 'open').length;
  $('#fabBadge').textContent = n; $('#fabBadge').classList.toggle('z', !n); $('#navTrN').textContent = n; $('#navTrN').hidden = !n;
  if (!$('#tradesPanel').hidden) { $('#tpN1').textContent = n; $('#tpN2').textContent = st.pending.length; $('#tpTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tt === tpTab)); $('#tpList').innerHTML = tradesHtml(); }
  if (isDesk()) {
    const box = $('#deskTrades'); let lst = box.querySelector('.dtl');
    if (!lst) { box.innerHTML = '<div class="dtt"><button data-dt2="trades">Trades <i id="dtN1">0</i></button><button data-dt2="pending" title="Pending orders"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg> <i id="dtN2">0</i></button></div><div class="dtl"></div>'; lst = box.querySelector('.dtl');
      const tg = document.createElement('button'); tg.className = 'dtg'; tg.type = 'button'; box.querySelector('.dtt').after(tg);
      tg.onclick = () => { st.dtHide = !st.dtHide; save(); renderTrades(); };
      box.querySelector('.dtt').onclick = e => { const b = e.target.closest('[data-dt2]'); if (b) { deskTab = b.dataset.dt2; lst.scrollTop = 0; renderTrades(); } }; }
    box.querySelectorAll('[data-dt2]').forEach(b => b.classList.toggle('on', b.dataset.dt2 === deskTab));
    box.classList.toggle('dthide', !!st.dtHide); const tgb = box.querySelector('.dtg'); if (tgb) { tgb.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="' + (st.dtHide ? 'M6 9h12l-6 7z' : 'M6 15h12l-6-7z') + '"/></svg>'; tgb.title = st.dtHide ? 'Show trades' : 'Hide trades'; tgb.setAttribute('aria-label', tgb.title); }
    $('#dtN1').textContent = n; $('#dtN2').textContent = st.pending.length;
    const y = lst.scrollTop; lst.innerHTML = tradesHtml(deskTab); lst.scrollTop = y;
  }
}
$('#pairTop').onclick = e => { e.stopPropagation(); $('#pairBtn').click(); };
$('#depPlus').onclick = () => $('#depBtn').click();
$('#avtBtn').onclick = () => { closeAll(); closeModal(); openProfile(); setNav('profile'); };
$('#tfChip').onclick = e => { e.stopPropagation(); const tp = $('#toolPanel'); if (!tp.hidden) return closeTool(); closeAll('tool'); tp.hidden = false; $('#toolBtn').classList.add('on'); showTool('tf'); };
function updAvt() { const pr = st.profile || {}, nm = (pr.first || (session && session.email) || 'B').trim(); $('#avtIn').innerHTML = pr.avatar ? '<img src="' + pr.avatar + '" alt="">' : esc(nm[0].toUpperCase()); }
updAvt();
$('#tradesFab').onclick = e => { e.stopPropagation(); const tp = $('#tradesPanel'); if (!tp.hidden) { tp.hidden = true; $('#tradesFab').classList.remove('on'); return; } closeAll('tpanel'); tp.hidden = false; $('#tradesFab').classList.add('on'); renderTrades(); };
$('#tpTabs').onclick = e => { const b = e.target.closest('[data-tt]'); if (b) { tpTab = b.dataset.tt; renderTrades(); } };
document.addEventListener('click', e => { const r = e.target.closest('[data-tx]'); if (!r || e.target.closest('button')) return; const id = r.dataset.tx; if (openT.has(id)) openT.delete(id); else openT.add(id); renderTrades(); if (curView === 'more-trades') openTradesPage(); });

// ---------- account dropdown ----------
function renderDrop() {
  const d = $('#acctDrop');
  const lk = lvOf(), nx = LV[lk + 1], prog = nx ? Math.max(0, Math.min(100, (st.balance - lvMin(lk)) / (lvMin(lk + 1) - lvMin(lk)) * 100)) : 100;
  const SV = p => '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  const MI = (id, t, p) => '<button id="' + id + '">' + SV(p) + '<span>' + t + '</span></button>';
  const L = isLive(), lb = L ? st.balance : +st.other.balance || 0, lc = L ? st.cur : st.other.cur, db = L ? +st.other.balance || 0 : st.balance, dc = L ? st.other.cur : st.cur, hb = v => st.hideBal ? '••••••' : v;
  d.innerHTML = '<div class="dx" style="--c:' + LV[lk].c + '">' +
    '<div class="dx-top">' + (L ? '<button class="dx-lv" id="lvBtn" title="Levels">' + lvIco(lk, 26) + '</button>' : '<span class="dx-lv dx-demo">D</span>') + '<div class="dx-who"><b>' + esc(session.email) + '</b><small>ID ' + esc(me.id) + ' · ' + st.cur + ' <button class="dx-cur" id="curBtn">Change</button></small></div><button class="ib" id="eyeBtn" aria-label="Hide balance">' + (st.hideBal ? ICON.eyeoff : ICON.eye) + '</button><button class="ib dx-outi" id="ddOut" title="Log out" aria-label="Log out">' + SV('<path d="M10 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4M15 17l5-5-5-5M20 12H9"/>') + '</button></div>' +
    (L ? '<div class="dx-lvl" title="' + (nx ? money0(Math.max(0, lvMin(lk + 1) - st.balance)) + ' more to ' + nx.n + ' (+' + nx.b + '%)' : 'Top level reached') + '"><div><span>Level ' + (lk + 1) + ' · ' + LV[lk].n + '</span><em>' + (LV[lk].b ? '+' + LV[lk].b + '% profit' : 'Base profit') + '</em></div><div class="dd-lvp"><i style="width:' + prog.toFixed(1) + '%"></i></div></div>' : '') +
    '<div class="dx-accs">' +
      '<div class="dx-acc live' + (L ? ' on' : '') + '" id="liveAcc"><span>Live</span><b>' + hb(money(lb, lc)) + '</b><small>Real account</small></div>' +
      '<div class="dx-acc demo' + (L ? '' : ' on') + '" id="demoAcc"><span>Demo' + (L ? '' : '<i class="dx-tools"><button class="ib" id="editBal" aria-label="Edit demo balance">' + ICON.edit + '</button><button class="ib" id="refillBtn" aria-label="Refill demo balance">' + ICON.refresh + '</button></i>') + '</span><b>' + hb(money(db, dc)) + '</b><small>Practice</small></div>' +
    '</div>' +
    '<div class="dx-limit"><span>' + (st.limit ? 'Daily loss limit ' + money0(st.limit) + ' · used ' + money0(Math.max(0, todayLoss())) : 'Daily loss limit not set') + '</span><button class="lnk2" id="limitBtn">' + (st.limit ? 'Change' : 'Set limit') + '</button></div>' +
    '<nav class="dx-grid dx-two">' + MI('ddDep', 'Deposit', '<path d="M12 5v14M5 12h14"/>') + MI('ddWd', 'Withdraw', '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M3 13v5a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-5"/>') + '</nav></div>';
  const go = f => e => { e.stopPropagation(); closeAll(); f(); };
  $('#ddDep').onclick = go(openDeposit); $('#ddWd').onclick = go(() => $('#wdrBtn').onclick()); 
  $('#ddOut').onclick = go(logout);
  $('#eyeBtn').onclick = e => { e.stopPropagation(); st.hideBal = !st.hideBal; save(); updBal(); };
  { const em = d.querySelector('.dx-who b'); if (em) requestAnimationFrame(() => { let f = parseFloat(getComputedStyle(em).fontSize); while (em.scrollWidth > em.clientWidth + 1 && f > 10.5) { f -= .5; em.style.fontSize = f + 'px'; } }); }
  if ($('#lvBtn')) $('#lvBtn').onclick = e => { e.stopPropagation(); closeAll(); openLevels(); };
  $('#curBtn').onclick = e => { e.stopPropagation(); closeAll(); openCurrency(); };
  if ($('#refillBtn')) $('#refillBtn').onclick = e => { e.stopPropagation(); refill(); };
  if ($('#editBal')) $('#editBal').onclick = e => { e.stopPropagation(); closeAll(); editBalance(); };
  $('#limitBtn').onclick = e => { e.stopPropagation(); closeAll(); setLimit(); };
  $('#liveAcc').onclick = e => { e.stopPropagation(); switchAcct('live'); };
  $('#demoAcc').onclick = e => { if (e.target.closest('button')) return; e.stopPropagation(); switchAcct('demo'); };
}
$('#acctBtn').onclick = e => { e.stopPropagation(); const d = $('#acctDrop'); if (!d.hidden) { d.hidden = true; $('#acctBtn').classList.remove('open'); return; } closeAll('drop'); renderDrop(); d.hidden = false; $('#acctBtn').classList.add('open'); };
async function refill() {
  if (isLive()) return;
  const r = await BXS.rpc('bx_wallet_refill', { tok: session.token }); if (!r.ok) return toast('Could not refill', r.error || '', 'loss');
  st.balance = +r.balance; st.refills.unshift({ t: Date.now(), amt: +r.balance, cur: r.cur }); if (st.refills.length > 50) st.refills.length = 50; save(); updBal(); toast('Demo balance refilled', money(+r.balance), 'win'); note('Demo balance refilled', money(+r.balance));
}
const curFlag = (k, sz) => '<img class="cflag" src="assets/flags/' + CUR[k].f + '.svg" alt="" width="' + (sz || 26) + '" height="' + (sz || 26) + '">';
const fxConv = (v, a, b) => v / CUR[a].fx * CUR[b].fx;
function openCurrency(pick) {
  const from = st.cur, keys = Object.keys(CUR).filter(k => k !== from);
  let to = pick && CUR[pick] && pick !== from ? pick : (from === 'USD' ? 'EUR' : 'USD');
  const rate = () => CUR[to].fx / CUR[from].fx, rateTxt = () => { const r = rate(); return r >= 1 ? '1 ' + from + ' = ' + r.toLocaleString('en-US', { maximumFractionDigits: 4 }) + ' ' + to : '1 ' + to + ' = ' + (1 / r).toLocaleString('en-US', { maximumFractionDigits: 4 }) + ' ' + from; };
  const recv = () => Math.floor(fxConv(st.balance, from, to) * 100) / 100;
  const sel = k => curFlag(k) + '<b>' + k + '</b><small>' + esc(CUR[k].n) + '</small>';
  openModal('<div class="xf"><div class="xf-h"><span class="xf-i"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/><path d="M21 12h-5a2 2 0 0 0 0 4h5v-4z"/></svg></span><b>Exchange form</b><button class="x" data-mclose aria-label="Close">✕</button></div>' +
    '<div class="xf-row"><div class="xf-box"><label>From</label><div class="xf-sel fix">' + sel(from) + '</div></div>' +
    '<span class="xf-sw"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg></span>' +
    '<div class="xf-box"><label>To</label><button class="xf-sel" id="xfTo"></button></div></div>' +
    '<div class="xf-list" id="xfList" hidden><input id="xfQ" placeholder="Search currency" autocomplete="off"><div class="xf-items">' + keys.map(k => '<button data-k="' + k + '">' + curFlag(k, 22) + '<b>' + k + '</b><span>' + esc(CUR[k].n) + '</span></button>').join('') + '</div></div>' +
    '<div class="xf-sum"><div><small>You are exchanging</small><b>' + money(st.balance) + ' <i>' + from + '</i></b></div><span class="xf-ar">→</span><div><small>You will receive</small><b id="xfRecv"></b></div></div>' +
    '<p class="xf-fee" id="xfFee"></p><p class="xf-note">' + (isLive() ? 'Live account: your whole balance is converted at the rate shown. You can change the Live currency once every 24 hours.' : 'Practice account. Indicative rates.') + '</p>' +
    '<div class="xf-btns"><button class="xf-yes" id="xfYes"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>Yes, proceed</button><button class="xf-no" data-mclose>No, go back</button></div></div>');
  const box = $('#modalBox'); box.classList.add('xfm');
  const upd = () => { box.querySelector('#xfTo').innerHTML = sel(to) + '<svg class="cv2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>'; box.querySelector('#xfRecv').innerHTML = money(recv(), to) + ' <i>' + to + '</i>'; box.querySelector('#xfFee').textContent = 'Exchange fee: 0% · ' + rateTxt(); };
  upd();
  const list = box.querySelector('#xfList'), q = box.querySelector('#xfQ');
  box.querySelector('#xfTo').onclick = e => { e.stopPropagation(); list.hidden = !list.hidden; if (!list.hidden) { q.value = ''; q.oninput(); q.focus(); } };
  q.oninput = () => { const v = q.value.trim().toLowerCase(); list.querySelectorAll('[data-k]').forEach(b => b.hidden = !!v && !(b.dataset.k.toLowerCase().includes(v) || CUR[b.dataset.k].n.toLowerCase().includes(v))); };
  list.querySelectorAll('[data-k]').forEach(b => b.onclick = e => { e.stopPropagation(); to = b.dataset.k; list.hidden = true; upd(); });
  box.querySelector('#xfYes').onclick = async () => {
    if (st.trades.some(t => t.status === 'open') || st.pending.length) return toast('Close your open trades first', 'Pending orders too.', 'loss');
    const yb = box.querySelector('#xfYes'); if (yb.disabled) return; yb.disabled = true;
    const f = fxConv(1, from, to), r = await BXS.rpc('bx_wallet_fx', { tok: session.token, acct: st.acct, cur: to });
    yb.disabled = false;
    if (!r.ok) return toast('Could not change currency', r.error || '', 'loss');
    const nb = +r.balance;
    st.cur = to; st.balance = nb; st.amt = st.amtPct ? st.amt : CUR[to].def; st.limit = st.limit ? Math.round(st.limit * f) : 0;
    save(); updBal(); closeModal(); box.classList.remove('xfm'); toast('Currency changed to ' + to, money(nb), 'win', 1);
  };
}
function editBalance() {
  openModal('<div class="mh"><b>Demo balance</b><button class="x" data-mclose aria-label="Close">✕</button></div><label class="ofld"><span>Balance (' + C().sym + ')</span><input id="nb" inputmode="decimal" value="' + st.balance + '"></label><p class="mnote">Practise with any amount up to ' + money0(C().start * 10) + '. Practice funds only.</p><button class="btnp" id="nbOk">Save</button>');
  $('#nbOk').onclick = async () => { const v = parseAmt($('#nb').value); if (!(v >= 0) || v > C().start * 10) return toast('Enter 0 – ' + money0(C().start * 10), '', 'loss'); const r = await BXS.rpc('bx_wallet_set_demo', { tok: session.token, amount: Math.round(v * 100) / 100 }); if (!r.ok) return toast('Could not save', r.error || '', 'loss'); st.balance = +r.balance; save(); updBal(); closeModal(); };
}
function setLimit() {
  openModal('<div class="mh"><b>Daily loss limit</b><button class="x" data-mclose aria-label="Close">✕</button></div><p class="mnote">Trading stops for the day when your losses reach this amount. Set 0 to turn it off.</p><label class="ofld"><span>Limit (' + C().sym + ')</span><input id="lim" inputmode="decimal" value="' + (st.limit || '') + '"></label><button class="btnp" id="limOk">Save</button>');
  $('#limOk').onclick = () => { const v = parseAmt($('#lim').value) || 0; st.limit = Math.max(0, v); save(); closeModal(); toast(v ? 'Daily limit set: ' + money0(v) : 'Daily limit turned off', '', 'win'); };
}
$('#depBtn').onclick = () => openDeposit();
const DEP_M = [
  { k: 'upi', n: 'UPI', d: 'GPay, PhonePe, Paytm', ic: '₹' },
  { k: 'usdt', n: 'USDT (TRC20)', d: 'Crypto wallet', ic: '₮' },
  { k: 'card', n: 'Bank card', d: 'Visa, Mastercard, RuPay', ic: '▭' },
  { k: 'bank', n: 'Net banking', d: 'All major banks', ic: '⌂' }];
const PM_I = { pop: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/></svg>', epay: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 12.5h2M3 10h13"/></svg>', crypto: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 20.5 7.5v9L12 21.5 3.5 16.5v-9z"/></svg>', card: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/></svg>', info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>' };
const PM_T = { pop: 'Popular', epay: 'E-pay', crypto: 'Crypto' };
// method logos: brand marks on a white tile, chain badge for tokens
const PMF = 'font-family="Inter,Arial,sans-serif"';
const PMG = {
  usdt: '<circle cx="16" cy="16" r="15" fill="#26A17B"/><path fill="#fff" d="M8.5 8.5h15v3.4h-5.6v3c3.4.2 5.9.9 5.9 1.8s-2.5 1.6-5.9 1.8V24h-3.8v-5.5c-3.4-.2-5.9-.9-5.9-1.8s2.5-1.6 5.9-1.8v-3H8.5zm5.6 7.4c-2.3.1-4 .5-4 .8 0 .4 2.6.8 5.9.8s5.9-.4 5.9-.8c0-.3-1.7-.7-4-.8v1.5c-.6 0-1.2.1-1.9.1s-1.3 0-1.9-.1z"/>',
  usdc: '<circle cx="16" cy="16" r="15" fill="#2775CA"/><path d="M12.2 7.6a9 9 0 0 0 0 16.8M19.8 7.6a9 9 0 0 1 0 16.8" fill="none" stroke="#fff" stroke-width="1.8"/><text x="16" y="20.4" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" ' + PMF + '>$</text>',
  bnb: '<g fill="#F3BA2F"><rect x="13.2" y="13.2" width="5.6" height="5.6" transform="rotate(45 16 16)"/><path d="M16 4.5l5.4 5.4-2.1 2.1L16 8.7l-3.3 3.3-2.1-2.1zM16 27.5l-5.4-5.4 2.1-2.1 3.3 3.3 3.3-3.3 2.1 2.1zM4.5 16l2.6-2.6 2.6 2.6-2.6 2.6zM27.5 16l-2.6 2.6-2.6-2.6 2.6-2.6z"/></g>',
  upi: '<text x="1" y="20.5" font-size="12.5" font-weight="900" font-style="italic" fill="#6D6E71" letter-spacing="-.3" ' + PMF + '>UPI</text><path d="M24.2 10.5l4.3 5.5-6.4 5.5z" fill="#1B9E4B"/><path d="M22 10.5l4.3 5.5-6.4 5.5z" fill="#F37021"/>',
  pe: '<circle cx="16" cy="16" r="15" fill="#5F259F"/><text x="16" y="22" text-anchor="middle" font-size="17" font-weight="700" fill="#fff" font-family="Noto Sans Devanagari,Mangal,sans-serif">पे</text>',
  ptm: '<text x="16" y="20" text-anchor="middle" font-size="11" font-weight="900" letter-spacing="-.4" ' + PMF + '><tspan fill="#002E6E">pay</tspan><tspan fill="#00BAF2">tm</tspan></text>',
};
PMG.upi2 = PMG.upi;
PMG.card = '<rect x="4" y="8" width="24" height="16" rx="3" fill="#2D5BFF"/><rect x="4" y="12" width="24" height="3" fill="#1A2A6C"/><rect x="7" y="18" width="7" height="2.4" rx="1" fill="#fff"/>';
PMG.bank = '<path d="M16 5l11 5.5v2H5v-2z" fill="#1A2A6C"/><path d="M7 14h3v8H7zM14.5 14h3v8h-3zM22 14h3v8h-3z" fill="#2D5BFF"/><rect x="5" y="23.5" width="22" height="3" rx="1" fill="#1A2A6C"/>';
PMG.wallet = '<rect x="4" y="8" width="24" height="17" rx="4" fill="#1FA971"/><rect x="18" y="13.5" width="10" height="6" rx="2" fill="#0E6B47"/><circle cx="21.5" cy="16.5" r="1.4" fill="#fff"/>';
PMG.qr = '<g fill="#1A2A6C"><path d="M5 5h9v9H5zm2 2v5h5V7zM18 5h9v9h-9zm2 2v5h5V7zM5 18h9v9H5zm2 2v5h5v-5z"/><path d="M9 9h1v1H9zM22 9h1v1h-1zM9 22h1v1H9zM18 18h3v3h-3zM24 18h3v3h-3zM21 21h3v3h-3zM18 24h3v3h-3zM24 24h3v3h-3z"/></g>';
const PMN = { 'TRC-20': '#E5483B', 'BEP-20': '#E8A13A', 'ERC-20': '#7B8CFF' };
const PMB = { 'TRC-20': 'trx', 'BEP-20': 'bnb', 'ERC-20': 'eth' };
const pmIco = (k, net) => '<i class="pmx"><svg viewBox="0 0 32 32" aria-hidden="true">' + PMG[k] + '</svg>' + (net && (window.BXCOIN || {})[PMB[net]] ? '<span class="pbad">' + window.BXCOIN[PMB[net]] + '</span>' : '') + '</i>';
const PMS = [
  ['USDT (BEP-20)', pmIco('usdt', 'BEP-20'), 10, 'crypto', 'BEP-20'], ['USDT (TRC-20)', pmIco('usdt', 'TRC-20'), 10, 'crypto', 'TRC-20'],
  ['USDT (ERC-20)', pmIco('usdt', 'ERC-20'), 20, 'crypto', 'ERC-20'], ['USDC (BEP-20)', pmIco('usdc', 'BEP-20'), 10, 'crypto', 'BEP-20'], ['USDC (ERC-20)', pmIco('usdc', 'ERC-20'), 20, 'crypto', 'ERC-20'],
  ['Binance Pay', pmIco('bnb'), 10, 'crypto']];
// licensed gateways the owner set up in the admin panel (only those for the member's country are returned)
let PAYM = null;
async function payMethods() { if (!session) return []; const r = await BXS.rpc('bx_pay_methods', { tok: session.token }).catch(() => null); PAYM = r && r.ok ? r.list : []; return PAYM; }
function openPayAmount(code, keep) {
  const m = (PAYM || []).find(x => x.code === code); if (!m) return openDeposit();
  const chips = [m.min, m.min * 2, m.min * 5, m.min * 10].filter(v => v <= m.max).map(v => Math.round(v));
  const sym = (CUR[m.cur] || {}).sym || m.cur + ' ';
  openSheet('Deposit', '<div class="gwsel">' + pmIco(m.logo) + '<span><b>' + esc(m.name) + '</b><small>Secure payment page</small></span><button id="gwChg">Change</button>' +
    '<div class="gwmm"><span>Amount</span><b>' + (+m.min).toLocaleString('en-US') + ' – ' + (+m.max).toLocaleString('en-US') + ' ' + esc(m.cur) + '</b><span>Goes to</span><b>Live account</b></div></div>' +
    '<label class="ofld gwamt"><span>Deposit amount (' + esc(m.cur) + ')</span><input id="gwAm" inputmode="decimal" value="' + (keep || '') + '" placeholder="' + m.min + '"><i>' + esc(sym) + '</i></label>' +
    '<div class="gwchips">' + chips.map(v => '<button data-v="' + v + '">' + v.toLocaleString('en-US') + '</button>').join('') + '</div>' +
    '<button class="btnp" id="gwGo">Continue to payment</button><div class="kyc-err" id="gwE"></div>' +
    '<p class="mnote">You finish the payment on ' + esc(m.name) + '’s secure page. Your balance is updated automatically when they confirm it.</p>', 'more');
  $('#gwChg').onclick = () => openDepList('crypto');
  $('#sheetBody').querySelectorAll('.gwchips [data-v]').forEach(b => b.onclick = () => { $('#gwAm').value = b.dataset.v; });
  $('#gwGo').onclick = async () => {
    const v = parseAmt($('#gwAm').value) || 0, e = $('#gwE'); e.textContent = '';
    if (v < m.min || v > m.max) { e.textContent = 'Enter an amount between ' + m.min + ' and ' + m.max + ' ' + m.cur; return; }
    const b = $('#gwGo'); b.disabled = true; b.textContent = 'Opening secure payment…';
    const r = await BXS.fn('bx-pay', { a: 'create', tok: session.token, provider: code, amount: v }).catch(() => ({ ok: false, error: 'Network error, please try again' }));
    if (!r.ok) { b.disabled = false; b.textContent = 'Continue to payment'; e.textContent = r.error || 'Please try again'; return; }
    location.href = r.pay_url;
  };
}
function openDepList(tab) {
  tab = 'crypto'; // crypto-only deposits
  if (!GW.loaded) { gwCheck().then(() => { if (!$('#sheet').hidden && /^Deposit/.test($('#sheetTitle').textContent)) openDepList(tab); }); }
  const minB = C().start >= 100000 ? 1000 : 10, live = x => GW.on && GW_ROW[x[0]] && gwA(GW_ROW[x[0]]);
  if (PAYM === null) payMethods().then(() => { if (!$('#sheet').hidden && /^Deposit/.test($('#sheetTitle').textContent) && $('.pmhead')) openDepList(tab); });
  const pays = [];
  let rows = PMS.filter(x => x[3].split(' ').includes(tab)).sort((a, b) => !!live(b) - !!live(a));
  const last = st.lastPm && PMS.find(x => x[0] === st.lastPm && live(x)); if (last && tab === 'pop') rows = [last].concat(rows.filter(x => x !== last));
  const chip = n => n ? '<u class="pnet" style="--c:' + PMN[n] + '">' + n + '</u>' : '';
  const row = x => { const a = live(x), isLast = last === x && tab === 'pop';
    return a ? '<button data-gw="' + GW_ROW[x[0]] + '" class="pmr on' + (isLast ? ' last' : '') + '">' + x[1] + '<span><b>' + x[0].replace(/ \(.*/, '') + chip(x[4]) + '</b><small>' + (isLast ? '<i class="plast">Last used</i>' : 'Min. ' + a.min_dep + ' ' + tok(a) + ' · instant after confirmation') + '</small></span>' + (isLast ? '<em class="prep">Repeat</em>' : '<em class="pok">' + (isTest(GW.net) ? 'Testnet' : 'Available') + '</em><svg class="pchev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>') + '</button>'
      : '<button data-pm="' + x[0] + '" class="pmr">' + x[1] + '<span><b>' + x[0].replace(/ \((?!Intent).*/, '') + chip(x[4]) + '</b><small>Min. ' + money0(minB * x[2] / 10) + '</small></span><em class="psoon">Soon</em></button>'; };
  openSheet('Deposit',
    '<div class="pmhead">' + PM_I.crypto + '<b>Crypto methods</b></div>' +
    (GW.on ? '' : '<div class="pmsoon">' + PM_I.info + '<span>Deposits are paused for maintenance. Please try again later.</span></div>') +
    (GW.on && isTest(GW.net) ? '<div class="pmsoon gwon">' + PM_I.info + '<span>Crypto deposits run on <b>test networks</b> right now (test coins only).</span></div>' : '') +
    '<div class="grp">CRYPTO · ' + rows.length + '</div><div class="pml2">' + pays.map(m => '<button data-pay="' + esc(m.code) + '" class="pmr on">' + pmIco(m.logo) + '<span><b>' + esc(m.name) + '</b><small>Min. ' + (+m.min).toLocaleString('en-US') + ' ' + esc(m.cur) + ' · instant</small></span><em class="pok">Available</em><svg class="pchev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>').join('') + rows.map(row).join('') + '</div>' +
    '<p class="risk-note">Bintex never asks you to send money to a personal account or by private message.</p>', 'more');
  $('#sheetBody').querySelectorAll('[data-pt]').forEach(b => b.onclick = () => openDepList(b.dataset.pt));
  $('#sheetBody').querySelectorAll('[data-pm]').forEach(b => b.onclick = () => toast(b.dataset.pm + ' — coming soon', 'Use one of the available crypto methods for now', ''));
  $('#sheetBody').querySelectorAll('[data-pay]').forEach(b => b.onclick = () => openPayAmount(b.dataset.pay));
  $('#sheetBody').querySelectorAll('[data-gw]').forEach(b => b.onclick = () => { st.lastPm = PMS.find(x => GW_ROW[x[0]] === b.dataset.gw)[0]; save(); openGwAmount(b.dataset.gw); });
}
// promo / deposit-bonus codes (created by admin)
const promoTxt = x => x.kind === 'deposit' ? x.pct + '% deposit bonus' + (+x.min_dep ? ' · min. deposit ' + money0(+x.min_dep) : '') + (x.max_bonus ? ' · up to ' + money0(+x.max_bonus) : '') : money0(+x.amount) + ' bonus';
async function promoBox() {
  const go = $('#pcGo'), inp = $('#pcIn'), act = $('#pcAct'); if (!go) return;
  const show = list => { const a = (list || []).filter(x => x.status === 'active'); act.innerHTML = a.map(x => '<div class="pcok"><b>' + esc(x.code) + '</b><span>' + promoTxt(x) + ' · active, paid on your next approved deposit</span></div>').join(''); };
  const r0 = await BXS.rpc('bx_promo_mine', { tok: session.token }); if (r0.ok && $('#pcAct') === act) show(r0.list);
  const run = async () => {
    const c = inp.value.trim(); if (!c) { inp.focus(); return; }
    go.disabled = true; go.textContent = '…';
    const r = await BXS.rpc('bx_promo_apply', { tok: session.token, code: c });
    go.disabled = false; go.textContent = 'Apply';
    if (!r.ok) return toast('Promo code', r.net ? 'Check your internet and try again.' : r.error, 'loss');
    inp.value = '';
    if (r.kind === 'cash') { toast('Promo code ' + r.code + ' applied', money0(+r.amount) + ' bonus added to your Live account', 'win'); depCheck(); }
    else toast('Bonus ' + r.code + ' activated', promoTxt(r) + '. It is paid on your next approved deposit.', 'win');
    const r2 = await BXS.rpc('bx_promo_mine', { tok: session.token }); if (r2.ok) show(r2.list);
  };
  go.onclick = run; inp.onkeydown = e => { if (e.key === 'Enter') run(); };
}
function openDeposit(step, m, amt) {
  const pre = C().start >= 100000 ? [10000, 25000, 50000, 100000] : [100, 250, 500, 1000];
  const ban = '<div class="depdemo">This payment method is not available yet. Use a crypto method from the deposit list.</div>';
  if (!step) return openDepList('crypto');
  const M = DEP_M.find(x => x.k === m);
  if (step === 2) {
    openSheet('Deposit · ' + M.n, ban + '<div class="grp">AMOUNT</div><div class="depa">' + pre.map(v => '<button data-da="' + v + '"' + (v === amt ? ' class="on"' : '') + '>' + money0(v) + '</button>').join('') + '</div>' +
      '<label class="ofld"><span>Amount (' + C().sym + ')</span><input id="depAmt" inputmode="decimal" value="' + amt + '"></label>' +
      '<div class="li"><span>Method</span><b>' + M.n + '</b></div><div class="li"><span>Fee</span><b>' + money(0) + '</b></div>' +
      '<button class="btnp" id="depGo">Continue</button><button class="btng" id="depBack">Back</button>', 'more');
    $('#sheetBody').querySelectorAll('[data-da]').forEach(b => b.onclick = () => openDeposit(2, m, +b.dataset.da));
    $('#depBack').onclick = () => openDeposit();
    $('#depGo').onclick = () => { const v = parseAmt($('#depAmt').value); if (!(v >= pre[0] / 10) || v > C().start * 10) return toast('Enter ' + money0(pre[0] / 10) + ' – ' + money0(C().start * 10), '', 'loss'); openDeposit(3, m, Math.round(v * 100) / 100); };
    return;
  }
  const SAMPLE = { upi: ['UPI ID', 'SAMPLE-UPI-ID'], usdt: ['TRC20 address', 'T-SAMPLE-ADDRESS-NOT-REAL'], card: ['Card payment', 'A card payment page would open here'], bank: ['Bank account', 'SAMPLE BANK · A/C 0000 0000 0000 · IFSC SAMP0000000'] }[m];
  const refL = m === 'usdt' ? 'Transaction hash (TxID)' : m === 'upi' ? 'UTR / UPI reference no.' : 'Transaction / reference no.';
  openSheet('Deposit · ' + M.n, ban + '<div class="deppay"><div class="depbig">' + money(amt) + '</div>' +
    '<div class="depbox"><small>' + SAMPLE[0] + ' <em>SAMPLE</em></small><b>' + SAMPLE[1] + '</b></div>' +
    '<ol class="depsteps"><li>Pay ' + money(amt) + ' to the details above.</li><li>Copy the ' + refL + ' from your payment app.</li><li>Paste it below and submit. Admin checks it and adds the money.</li></ol></div>' +
    '<label class="ofld"><span>' + refL + '</span><input id="depRef" maxlength="80" autocomplete="off" placeholder="e.g. DEMO12345"></label>' +
    '<button class="btnp" id="depOk">Submit deposit request</button><button class="btng" id="depBack">Back</button>', 'more');
  $('#depBack').onclick = () => openDeposit(2, m, amt);
  $('#depOk').onclick = async () => {
    const ref = $('#depRef').value.trim(); if (ref.length < 4) return toast('Enter the ' + refL, 'At least 4 characters', 'loss');
    $('#depOk').disabled = true; $('#depOk').textContent = 'Sending…';
    const r = await BXS.rpc('bx_dep_create', { tok: session.token, method: m, amount: amt, cur: st.cur, ref, acct: st.acct });
    if (!r.ok) { $('#depOk').disabled = false; $('#depOk').textContent = 'Submit deposit request'; return toast('Request not sent', r.net ? 'Check your internet and try again.' : r.error, 'loss'); }
    note('Deposit request sent', money(amt) + ' via ' + M.n + ' · waiting for review');
    openSheet('Deposit', ban + '<div class="deppay"><div class="depok wait">⏳</div><div class="depbig">' + money(amt) + '</div><p>Request #' + r.id + ' sent. Admin will check it soon.<br>The money is added to your balance as soon as it is approved.</p></div><button class="btnp" id="depHist">See my deposits</button><button class="btng" id="depDone">Back to trading</button>', 'more');
    $('#depHist').onclick = openPayments; $('#depDone').onclick = () => closeAll();
  };
}
const DEP_N = { binance_pay: 'Binance Pay', phonepe: 'PhonePe', paytm: 'Paytm', other: 'Deposit', upi: 'UPI', usdt: 'Crypto (USDT/USDC)', card: 'Bank card', bank: 'Bank transfer', admin: 'Deposit', bonus: 'Promo bonus' };
let depList = [];
async function depCheck() {
  const r = await BXS.rpc('bx_dep_mine', { tok: session.token }); if (!r.ok) return;
  depList = r.list; st.depDone = st.depDone || []; let ch = false;
  r.list.forEach(d => {
    if (d.status === 'approved' && !st.depDone.includes(d.id)) {
      st.depDone.push(d.id); ch = true;
      const ac = d.acct || 'demo', tgt = ac === st.acct ? null : st.other, tc = tgt ? tgt.cur : st.cur, an = ac === 'live' ? 'Live' : 'Demo';
      if (d.cur === tc || d.method === 'admin' || d.method === 'bonus') {
        const t = d.method === 'admin' ? 'Deposit received' : d.method === 'bonus' ? 'Bonus added' : 'Deposit approved', b = money(+d.amount, tc) + ' added to your ' + an + ' account' + (d.note ? ' · ' + d.note : '');
        toast(t, b, 'win'); note(t, b); beep('win');
      }
    } else if (d.status === 'rejected' && !st.depDone.includes(-d.id)) { st.depDone.push(-d.id); ch = true; toast('Deposit rejected', d.note || 'Contact support for details.', 'loss'); note('Deposit rejected', money(+d.amount) + (d.note ? ' · ' + d.note : '')); }
  });
  if (st.depDone.length > 500) st.depDone = st.depDone.slice(-500);
  if (ch) { save(); updBal(); srvSync(); }
}
setInterval(() => document.hidden || depCheck(), 30000); setTimeout(depCheck, 3000); setTimeout(srvSync, 0);
// ---------- payments history: one clean list (deposits + withdrawals) ----------
let payList = [], payF = 'all', payPg = 0;
const PAY_ST = { processing: 'Processing', success: 'Successful', failed: 'Failed', expired: 'Expired' };
const payMeth = m => GW_ROW[gwLabel(m)] ? gwLabel(m) : (DEP_N[m] || m || '');
async function payLoad() { const r = await BXS.rpc('bx_pay_history', { tok: session.token }); if (r.ok) payList = r.list; return r.ok; }
function payHtml() {
  const L = payList.filter(p => payF === 'all' || p.type === payF), per = 10, pages = Math.max(1, Math.ceil(L.length / per)); payPg = Math.min(payPg, pages - 1);
  const rows = L.slice(payPg * per, payPg * per + per).map((p, i) => {
    const dep = p.type === 'deposit', amt = dep ? '+' + money(+p.amount, p.cur) : '−' + (+p.amount).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + gwTok(p.method);
    const det = [];
    if (p.coin != null) det.push('<span>' + (dep ? 'Received' : 'Amount') + '</span><b>' + (+p.coin).toLocaleString('en-US', { maximumFractionDigits: 6 }) + ' ' + gwTok(p.method) + '</b>');
    if (+p.bonus) det.push('<span>Bonus</span><b class="up">+' + money0(+p.bonus) + '</b>');
    if (p.txid) det.push('<span>Transaction</span><b>' + (GW_ROW[gwLabel(p.method)] ? txLink(p.network, p.txid, p.method) : esc(p.txid)) + '</b>');
    const info = p.status === 'processing' && p.network === 'gateway' ? 'Waiting for the payment provider to confirm. This usually takes a few minutes; unpaid requests expire after 3 hours.' : p.status === 'processing' ? (dep ? 'Waiting for your payment. Crypto is added automatically a few minutes after the network confirms it. A request with no payment expires after 48 hours.' : 'Our team sends it, usually within 24 hours.') : (p.note || '');
    return '<div class="ph ' + p.status + '" data-pi="' + i + '"><i class="phi ' + (dep ? 'in' : 'out') + '">' + (dep ? '↓' : '↑') + '</i><div class="phm"><b>' + esc(payMeth(p.method)) + '</b><small>' + (dep ? 'Deposit' : 'Withdrawal') + ' · ' + esc(p.id) + '</small><small>' + new Date(p.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + '</small></div>' +
      '<div class="pha"><b class="' + (dep && p.status === 'success' ? 'up' : '') + '">' + amt + '</b><em class="pst ' + p.status + '">' + PAY_ST[p.status] + '</em></div>' +
      (det.length || info ? '<div class="phd">' + (det.length ? '<div class="phg">' + det.join('') + '</div>' : '') + (info ? '<p>' + esc(info) + '</p>' : '') +
        (p.status === 'processing' && p.pay_url && /^(https|upi):/.test(p.pay_url) ? '<a class="btng sm" href="' + esc(p.pay_url) + '">Continue payment</a>' : '') + (p.status === 'processing' && dep && GW_ROW[gwLabel(p.method)] ? '<button class="btng sm" data-reopen="' + esc(p.method) + '" data-am="' + (+p.amount) + '">Open payment page</button>' : '') + '</div>' : '') + '</div>';
  }).join('');
  return '<div class="phf">' + [['all', 'All'], ['deposit', 'Deposits'], ['withdrawal', 'Withdrawals']].map(f => '<button data-pf="' + f[0] + '"' + (f[0] === payF ? ' class="on"' : '') + '>' + f[1] + '</button>').join('') + '</div>' +
    (rows ? '<div class="phl">' + rows + '</div>' : '<p class="empty">No payments yet.</p>') +
    (pages > 1 ? '<div class="phpg"><button data-pp="-1"' + (payPg ? '' : ' disabled') + '>‹</button><b>' + (payPg + 1) + ' / ' + pages + '</b><button data-pp="1"' + (payPg < pages - 1 ? '' : ' disabled') + '>›</button></div>' : '');
}
function payBind(root, redraw) {
  root.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { payF = b.dataset.pf; payPg = 0; redraw(); });
  root.querySelectorAll('[data-pp]').forEach(b => b.onclick = () => { payPg += +b.dataset.pp; redraw(); });
  root.querySelectorAll('.ph').forEach(r => r.onclick = e => { if (e.target.closest('a,button')) return; if (r.querySelector('.phd')) r.classList.toggle('open'); });
  root.querySelectorAll('[data-reopen]').forEach(b => b.onclick = () => { if (isDesk()) closeAccount(); if (!GW.loaded) return; openGwPay(b.dataset.reopen, +b.dataset.am, true); });
}
async function openPayments() {
  const draw = () => { openSheet('Payments', payHtml(), 'more'); payBind($('#sheetBody'), draw); };
  draw(); await Promise.all([payLoad(), gwCheck()]); if (!$('#sheet').hidden && $('#sheetTitle').textContent === 'Payments') draw();
}

// ---------- notifications ----------
$('#bellBtn').onclick = () => openBell();
function openBell() {
  const rows = notices.map(n => '<div class="nt2' + (ntT(n) > st.readAt ? ' new' : '') + '">' + (n.img ? '<img src="' + esc(n.img) + '" alt="" loading="lazy">' : '') + '<div class="nt2b"><b>' + esc(n.title) + '</b>' + (n.body ? '<p>' + esc(n.body).replace(/\n/g, '<br>') + '</p>' : '') +
    (n.link ? '<a href="' + esc(n.link) + '" target="_blank" rel="noopener">Open link ›</a>' : '') + '<small>' + new Date(n.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</small></div></div>').join('');
  openSheet('Notifications <button class="mark" id="markAll">MARK ALL AS READ</button>', '<div class="ntl2">' + (rows || '<p class="empty">No notifications yet</p>') + '</div>', curView, true);
  $('#sheet').dataset.k = 'bell';
  $('#markAll').onclick = () => { st.readAt = Date.now(); save(); updBell(); document.querySelectorAll('.nt2.new').forEach(x => x.classList.remove('new')); };
}

// ---------- bottom nav pages ----------
function stats() {
  const done = st.trades.filter(t => t.status !== 'open' && (t.cur || 'USD') === st.cur);
  const wins = done.filter(t => t.status === 'win').length, losses = done.filter(t => t.status === 'loss').length;
  const pl = done.reduce((s, t) => s + (t.profit || 0), 0);
  const byPair = {}; done.forEach(t => { byPair[t.pair] = byPair[t.pair] || { n: 0, pl: 0 }; byPair[t.pair].n++; byPair[t.pair].pl += t.profit || 0; });
  let streak = 0, best = 0; done.slice().reverse().forEach(t => { if (t.status === 'win') { streak++; best = Math.max(best, streak); } else if (t.status === 'loss') streak = 0; });
  return { done, wins, losses, pl, byPair, best, rate: done.length ? Math.round(wins / done.length * 100) : 0 };
}
const CHV = '<svg class="hchv" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
function openHelp() {
  const I = {
    faq: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2.5"/><rect x="13" y="3" width="8" height="8" rx="2.5"/><rect x="3" y="13" width="8" height="8" rx="2.5"/><rect x="13" y="13" width="8" height="8" rx="2.5" opacity=".45"/></svg>',
    tour: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 1 9l11 6 9-4.9V17h2V9z"/><path d="M5 13.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.8z" opacity=".55"/></svg>',
    sup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="4.5" height="7" rx="2" fill="currentColor"/><rect x="17" y="13" width="4.5" height="7" rx="2" fill="currentColor"/><path d="M19.5 20c0 1.2-1.4 2-3.5 2h-2"/></svg>',
    rules: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>' };
  const tile = (id, t, sub, ic) => '<button class="hx" id="' + id + '"><span class="hxi">' + I[ic] + '</span><span class="hxt"><b>' + t + '</b><small>' + sub + '</small></span></button>';
  openSheet('Help', '<div class="hx-wrap"><div class="hx-top"><b>How can we help?</b><small>Answers, short guides and a direct line to the team.</small></div>' +
    '<div class="hx-list">' + tile('hFaq', 'FAQ', 'Open the answers', 'faq') + tile('hTour', 'Tutorials', 'Take the guided tour', 'tour') + tile('hSup', 'Support', 'Submit a ticket', 'sup') + tile('hRules', 'Trading rules', 'How trades are settled', 'rules') + '</div>' +
    '<div class="hx-ask"><span class="hx-q">?</span><p>Didn\'t find an answer to your question?</p><button class="hx-link" id="hSup2">Contact support</button></div></div>', 'help');
  $('#hFaq').onclick = openFaq; $('#hTour').onclick = () => { closeSheet(); startTour(0); }; $('#hSup').onclick = $('#hSup2').onclick = openSupport;
  $('#hRules').onclick = () => window.open('rules.html', '_blank', 'noopener');
}
function openFaq() {
  const qa = [
    ['How does a trade work?', 'Pick a pair, a time and an amount. Press Buy if you think the price will be higher when the trade ends, Sell if lower. If you are right you get your amount back plus the payout %. If you are wrong you lose the amount. Same price = refund.'],
    ['Is the market data real?', 'Yes. Crypto and gold prices are live from Binance, currency prices live from Kraken. All trades are only on your demo account.'],
    ['Timer or Time?', 'Timer: the trade lasts a fixed time (for example 1 minute). Time: the trade ends at a clock time you pick.'],
    ['What is a pending trade?', 'An order that waits and opens a trade automatically when the price reaches your quote or at the time you choose.'],
    ['What does SWITCH do?', 'It changes the investment between a fixed amount and a percent of your balance.'],
    ['Can I deposit real money?', 'No. Bintex is in demo mode. Refill your demo balance any time from the balance menu.'],
    ['Why does a pair show “n/a”?', 'The live price feed for that market is not available right now. It reconnects automatically; trading on that pair waits until prices come back.'],
    ['How do I draw on the chart?', 'Tap ••• on the chart, then the pencil. Choose a tool and tap the points on the chart. Tap a drawing to select and delete it.'],
    ['Where is my data stored?', 'Only in this browser on this device. Clearing browser data removes your demo account.'],
  ];
  openSheet('FAQ', qa.map(([q, a]) => '<details class="faq"><summary>' + q + '</summary><p>' + a + '</p></details>').join('') + '<p class="risk-note">Charts by <a href="https://www.tradingview.com/" target="_blank" rel="noopener">TradingView</a> Lightweight Charts™.</p>', 'help');
}
function openSupport() {
  openSheet('Support', '<div class="card"><label class="ofld"><span>Subject</span><input id="tkS" maxlength="80"></label><label class="ofld"><span>Message</span><textarea id="tkM" rows="5" maxlength="1500"></textarea></label><button class="btnp" id="tkSend">Submit ticket</button><p class="mnote">In demo mode tickets are saved on this device only.</p></div>' +
    (st.tickets.length ? '<div class="grp">MY TICKETS</div>' + st.tickets.map(t => '<div class="card sm"><b>' + esc(t.s) + '</b><p>' + esc(t.m) + '</p><small>' + new Date(t.t).toLocaleString('en-GB') + ' · Saved</small></div>').join('') : ''), 'help');
  $('#tkSend').onclick = () => { const s = $('#tkS').value.trim(), m = $('#tkM').value.trim(); if (!s || !m) return toast('Fill subject and message', '', 'loss'); st.tickets.unshift({ s, m, t: Date.now() }); save(); toast('Ticket saved', '', 'win'); openSupport(); };
}
// ---------- identity verification (KYC): documents go to a private server folder, checked by Bintex staff ----------
const KYC_CC = (() => { let dn = null; try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) {} const nm = c => { try { return dn ? dn.of(c) : c; } catch (e) { return c; } }; const out = [], A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; for (const a of A) for (const b of A) { const c = a + b, n = nm(c); if (n && n !== c && !/^(EU|EZ|UN|ZZ|XA|XB|XK|AA|Q[M-Z]|X[C-Z])$/.test(c)) out.push([c, n]); } return out.sort((x, y) => x[1].localeCompare(y[1])); })();
function kycShrink(file) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) return rej(new Error('Choose a photo (JPG or PNG)'));
    const fr = new FileReader(); fr.onerror = () => rej(new Error('Could not read the photo'));
    fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('Could not read the photo')); im.onload = () => {
      if (Math.min(im.width, im.height) < 500) return rej(new Error('Photo is too small. Use the camera at full quality.'));
      const k = Math.min(1, 1800 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', 0.86)); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
// Reads the text on the document photos in the browser (nothing is sent anywhere else). Loaded only when needed.
let kycOcrP = null;
function kycOcrLoad() {
  if (!kycOcrP) kycOcrP = new Promise((ok, no) => { if (window.Tesseract) return ok(); const sc = document.createElement('script'); sc.src = 'assets/vendor/tesseract/tesseract.min.js'; sc.onload = ok; sc.onerror = () => { kycOcrP = null; no(new Error('load')); }; document.head.appendChild(sc); });
  return kycOcrP;
}
async function kycRead(imgs, prog) {
  const out = { front: '', back: '' }, list = imgs.map((d, i) => [i ? 'back' : 'front', d]).filter(x => x[1]);
  let w = null, done = 0;
  const run = (async () => {
    await kycOcrLoad();
    const abs = p => new URL(p, location.href).href;
    w = await window.Tesseract.createWorker('eng', 1, { workerPath: abs('assets/vendor/tesseract/worker.min.js'), corePath: abs('assets/vendor/tesseract/core'), langPath: abs('assets/vendor/tesseract/lang'), gzip: true,
      logger: m => { if (m.status === 'recognizing text') prog(Math.min(99, Math.round((done + m.progress) / list.length * 100))); } });
    for (const [k, d] of list) { const r = await w.recognize(d); out[k] = String(r.data.text || '').slice(0, 3000); done++; }
  })();
  try { await Promise.race([run, new Promise((_, no) => setTimeout(() => no(new Error('slow')), 90000))]); } catch (e) { /* staff will check by hand */ }
  try { if (w) w.terminate(); } catch (e) {}
  return out;
}
async function openKyc() {
  openSheet('Identity verification', SKR(4), 'more');
  const r = await BXS.rpc('bx_kyc_mine', { tok: session.token });
  if (!r.ok) { if (r.code === 'gone') checkMe(); return openSheet('Identity verification', '<p class="empty">' + esc(r.error || 'Could not load') + '</p>', 'more'); }
  st.kyc = r.status; st.verify = Object.assign(st.verify || {}, { id: r.status === 'approved' }); save();
  const docN = { passport: 'Passport', national_id: 'National ID card', driving_licence: 'Driving licence' };
  const docTxt = r.doc ? docN[r.doc.type] + ' · ' + esc(r.doc.country) + ' · ending ' + esc(r.doc.last4 || '') : '';
  if (r.status === 'approved') return openSheet('Identity verification', '<div class="kyc-st ok"><b>✓ Verified' + (r.auto ? ' automatically' : '') + '</b><p>' + esc(r.name || '') + (r.dob ? ' · born ' + esc(r.dob) : '') + '</p><small>' + docTxt + '</small></div>', 'more');
  if (r.status === 'pending') return openSheet('Identity verification', '<div class="kyc-st wait"><b>⏳ Under review</b><p>Your documents were sent ' + new Date(r.at).toLocaleString('en-GB') + '. Bintex staff usually check them within 24 hours.</p><small>' + docTxt + '</small></div>', 'more');
  const pr = Object.assign({ first: '', last: '', dob: '' }, st.profile || {});
  const nameV = r.name || (pr.first + ' ' + pr.last).trim(), dobV = r.dob || pr.dob || '';
  const maxDob = new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10), ad = r.address || st.kycAddr || {};
  const up = (k, t, d) => '<label class="kyc-up" data-k="' + k + '"><input type="file" accept="image/jpeg,image/png" capture="environment" hidden><span class="kyc-ph"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.5"/></svg></span><b>' + t + '</b><small>' + d + '</small></label>';
  openSheet('Identity verification',
    (r.status === 'rejected' ? '<div class="kyc-st bad"><b>Not accepted</b><p>' + esc(r.reason || 'Please send clearer documents.') + '</p><small>Fix the problem and send again.</small></div>' : '') +
    '<label class="ofld"><span>Full legal name (as on the document)</span><input id="kyN" maxlength="80" autocomplete="name" value="' + esc(nameV) + '"></label>' +
    '<label class="ofld"><span>Date of birth</span><input id="kyD" type="date" max="' + maxDob + '" value="' + esc(dobV) + '"></label>' +
    '<div id="kyCP"></div>' +
    '<label class="ofld"><span>Full home address</span><textarea id="kyAd" rows="3" maxlength="300" autocomplete="street-address" placeholder="House, street, city, postal code">' + esc(ad.full || [ad.line1, ad.line2, ad.city, ad.region, ad.postal].filter(Boolean).join(', ')) + '</textarea></label>' +
    '<div class="kyc-types">' + Object.entries(docN).map(([k, n], i) => '<button type="button" data-dt="' + k + '"' + (i === 0 ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>' +
    '<label class="ofld"><span>Document number</span><input id="kyNo" maxlength="24" autocomplete="off" autocapitalize="characters"></label>' +
    '<div class="kyc-ups">' + up('front', 'Front side', 'All 4 corners visible') + up('back', 'Back side', 'All 4 corners visible') + up('selfie', 'Selfie with document', 'Your face and the document') + '</div>' +
    '<p class="mnote">Clear colour photos, no glare or blur, nothing covered. Screenshots and edited photos are rejected.</p>' +
    '<button class="btnp" id="kyGo">Send for verification</button><p class="kyc-err" id="kyE"></p>', 'more');
  const root = $('#sheet'), pics = {}; let dt = 'passport';
  const lightUi = document.documentElement.dataset.theme === 'light' || document.body.dataset.theme === 'light';
  const CP = window.BXCC ? BXCC.mount(root.querySelector('#kyCP'), { label: 'Country that issued the document', title: 'Country that issued the document', placeholder: 'Choose country', value: (r.doc && r.doc.country) || '', light: lightUi }) : null;
  if (CP) CP.el = root.querySelector('#kyCP');
  const showBack = () => { root.querySelector('[data-k="back"]').hidden = dt === 'passport'; };
  root.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => { dt = b.dataset.dt; root.querySelectorAll('[data-dt]').forEach(x => x.classList.toggle('on', x === b)); showBack(); });
  showBack();
  root.querySelectorAll('.kyc-up').forEach(l => { const inp = l.querySelector('input'); inp.onchange = async () => {
    const e = root.querySelector('#kyE'); e.textContent = '';
    try { const d = await kycShrink(inp.files[0]); pics[l.dataset.k] = d; l.classList.add('has'); l.querySelector('.kyc-ph').innerHTML = '<img src="' + d + '" alt="">'; }
    catch (err) { e.textContent = err.message; } }; });
  root.querySelector('#kyGo').onclick = async () => {
    const e = root.querySelector('#kyE'), btn = root.querySelector('#kyGo'), v = id => root.querySelector(id).value.trim();
    if (!v('#kyN') || !/\s/.test(v('#kyN'))) return e.textContent = 'Enter your first and last name as on the document';
    if (!v('#kyD')) return e.textContent = 'Enter your date of birth';
    if (v('#kyD') > maxDob) return e.textContent = 'You must be at least 18 years old';
    const kyC = CP ? CP.get() : '';
    if (!kyC) return e.textContent = 'Choose the country that issued the document';
    if (v('#kyNo').replace(/[^A-Za-z0-9]/g, '').length < 5) return e.textContent = 'Enter the document number';
    if (!pics.front) return e.textContent = 'Add the front photo';
    if (dt !== 'passport' && !pics.back) return e.textContent = 'Add the back photo';
    if (!pics.selfie) return e.textContent = 'Add the selfie with the document';
    const address = { full: v('#kyAd').replace(/\s+/g, ' ') };
    if (address.full.length < 10) return e.textContent = 'Enter your full home address';
    st.kycAddr = address; save();
    btn.disabled = true; e.textContent = '';
    btn.textContent = 'Reading document…';
    const ocr = await kycRead([pics.front, dt === 'passport' ? null : pics.back], p => { btn.textContent = 'Reading document… ' + p + '%'; });
    btn.textContent = 'Sending…';
    const x = await BXS.fn('bx-kyc', { a: 'submit', tok: session.token, full_name: v('#kyN'), dob: v('#kyD'), country: kyC, doc_type: dt, doc_no: v('#kyNo'), address, ocr, front: pics.front, back: dt === 'passport' ? null : pics.back, selfie: pics.selfie });
    btn.disabled = false; btn.textContent = 'Send for verification';
    if (!x.ok) { if (x.code === 'gone') checkMe(); return e.textContent = x.error || 'Could not send. Try again.'; }
    const nm = v('#kyN').split(/\s+/); st.profile = Object.assign(st.profile || {}, { first: nm[0], last: nm.slice(1).join(' '), dob: v('#kyD') }); st.kyc = x.status === 'approved' ? 'approved' : 'pending'; st.verify = Object.assign(st.verify || {}, { id: st.kyc === 'approved' }); save();
    if (st.kyc === 'approved') { toast('Identity verified', 'Your documents matched. Your account is now verified.', 'win'); note('Identity verified', 'Your documents were checked automatically and matched.'); }
    else { toast('Documents sent', 'We will check them soon.', 'win'); note('Identity documents sent', 'Bintex staff will check them, usually within 24 hours.'); }
    openKyc();
  };
}
setInterval(async () => { if (st.kyc !== 'pending' || document.hidden) return; const r = await BXS.rpc('bx_kyc_mine', { tok: session.token }); if (!r.ok || r.status === 'pending') return; st.kyc = r.status; st.verify = Object.assign(st.verify || {}, { id: r.status === 'approved' }); save(); const t = r.status === 'approved' ? 'Identity verified' : 'Verification not accepted'; toast(t, r.status === 'approved' ? 'Your account is now verified.' : (r.reason || ''), r.status === 'approved' ? 'win' : 'loss'); note(t, r.status === 'approved' ? 'Your account is now verified.' : (r.reason || '')); }, 60000);
function todayPL() { // result of trades closed today (00:00 India time) on the current account
  const off = 5.5 * 3600e3, now = Date.now() + srvOff, d0 = Math.floor((now + off) / 864e5) * 864e5 - off - srvOff;
  const t = st.trades.filter(x => x.status && x.status !== 'open' && x.closeT >= d0);
  return { pl: Math.round(t.reduce((a, x) => a + (+x.profit || 0), 0) * 100) / 100, n: t.length };
}
function todayCard() {
  const d = todayPL();
  return '<div class="pfcard pf-today"><div><small class="pflab">Today\'s result · ' + (isLive() ? 'Live' : 'Demo') + '</small><small>' + d.n + ' closed trade' + (d.n === 1 ? '' : 's') + ' · resets 00:00 IST</small></div><b class="' + (d.pl > 0 ? 'up' : d.pl < 0 ? 'dn' : '') + '">' + (d.pl > 0 ? '+' : '') + money(d.pl) + '</b></div>';
}
function openProfile(into) {
  const pr = Object.assign({ first: '', last: '', dob: '', avatar: '' }, st.profile || {});
  const AV = pr.avatar ? '<img src="' + pr.avatar + '" alt="">' : '<svg viewBox="0 0 64 64"><circle cx="32" cy="23" r="12" fill="currentColor"/><path d="M7 64a25 21 0 0 1 50 0z" fill="currentColor"/></svg>';
  const SH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9.5a2 2 0 0 1 4 0V11"/></svg>';
  const KEYI = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8 20 3M16 7l2.5 2.5M18.5 4.5 21 7"/></svg>';
  const ver = st.verify || {}, left = (ver.email ? 0 : 1) + (ver.id ? 0 : 1);
  const step = (k, t, ok, okTxt, noTxt, btn) => '<div class="pfstep' + (ok ? ' ok' : '') + '"><i class="pfdot"></i><div class="pfst"><b>' + t + '</b><small>' + (ok ? okTxt : noTxt) + '</small></div><button class="pfbtn' + (k === 'id' ? ' ghost' : '') + '" data-ver="' + k + '"' + (ok ? ' disabled' : '') + '>' + (ok ? 'Done' : btn) + '</button></div>';
  const tid = String(me.id || session.id || '');
  const nick = me.nick || ('User' + String(me.id || session.id || '').replace(/\D/g, '').slice(-6));
  const html = '<div class="pfwrap"><div class="pfhead"><span class="pfx' + (ver.email ? ' ok' : '') + '">' + (ver.email ? '✓' : '✕') + '</span><h3>Profile</h3>' + (ver.email ? '<em class="pfvb">Email verified</em>' : '') + '<span class="pftid">Trader ID <b>' + esc(tid) + '</b><button id="pfCopy" title="Copy">⧉</button></span></div><div class="pfgrid">' +
    '<div class="pfcol pfl"><div class="pfcard"><small class="pflab">Profile photo</small><div class="pfav">' + AV + '</div><label class="pfup">Upload<input type="file" id="avIn" accept="image/*" hidden></label></div>' +
    '<div class="pfcard"><small class="pflab b">Display name <span class="pfi" title="Shown to other traders instead of your email">i</span></small><input id="pfNick" maxlength="24" value="' + esc(nick) + '"></div>' + todayCard() + '</div>' +
    '<div class="pfcol pfr"><div class="pfcard"><div class="pfvh"><b>Verification progress</b><small>' + (left ? 'Remaining ' + left + ' out of 2' : 'All done') + '</small></div><div class="pfsteps">' +
      step('email', 'Email confirmation', ver.email, 'Confirmed · ' + esc(session.email), st.vSent ? 'Link sent to ' + esc(session.email) + ' · <a href="#" id="pfResend">Resend</a>' : 'Not confirmed', st.vSent ? 'Check' : 'Confirm') + step('id', 'Identity verification', ver.id, 'Completed', st.kyc === 'pending' ? 'Documents under review' : st.kyc === 'rejected' ? 'Not accepted — send again' : 'Not completed', st.kyc === 'pending' ? 'Status' : 'Complete') + '</div></div>' +
    '<div class="pfcard pftfa"><div class="pfrt"><b>' + SH + ' 2-step verification</b><small>Confirmation links via email' + (TFA.login || TFA.wd ? ' · <em class="on">On</em>' : '') + '</small></div>' +
      '<label class="tsw"><input type="checkbox" id="tfaL"' + (TFA.login ? ' checked' : '') + '><i></i><span>To enter the platform</span></label>' +
      '<label class="tsw"><input type="checkbox" id="tfaW"' + (TFA.wd ? ' checked' : '') + '><i></i><span>To withdraw funds</span></label></div>' +
    '<div class="pfcard pfrow"><div class="pfrt"><b>' + KEYI + ' Password change</b><small>We recommend changing your password every 30 days</small></div><button class="pfbtn" id="pfPw">Change</button></div>' +
    '<button class="pfdel" id="delAcc">Delete account</button></div></div></div>';
  if (into) into.innerHTML = html; else openSheet('Profile', html, 'profile');
  const root = into || $('#sheet');
  root.querySelector('#avIn').onchange = e => { const f = e.target.files[0]; if (!f) return; const img = new Image(); const r = new FileReader(); r.onload = () => { img.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 160; const x = cv.getContext('2d'); const s0 = Math.min(img.width, img.height); x.drawImage(img, (img.width - s0) / 2, (img.height - s0) / 2, s0, s0, 0, 0, 160, 160); st.profile = Object.assign(pr, { avatar: cv.toDataURL('image/jpeg', .8) }); if (!save(1)) toast('Photo too large to save', '', 'loss'); else toast('Photo updated', '', 'win'); openProfile(into); }; img.src = r.result; }; r.readAsDataURL(f); };
  const nk = root.querySelector('#pfNick');
  const saveNick = () => { const v = nk.value.trim().slice(0, 24); if (!v || v === me.nick) return; me.nick = v; const u = LS.get('bintex_users', {}); if (u[session.email]) { u[session.email].nick = v; LS.set('bintex_users', u); } save(); toast('Display name saved', '', 'win'); };
  nk.onchange = saveNick; nk.onkeydown = e => { if (e.key === 'Enter') nk.blur(); };
  root.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => { if (b.dataset.ver === 'email') { b.disabled = true; (st.vSent ? emailCheck() : sendConfirm()).finally(() => { b.disabled = false; }); } else openKyc(); });
  const rs = root.querySelector('#pfResend'); if (rs) rs.onclick = e => { e.preventDefault(); if (Date.now() - st.vSent < 60000) return toast('Please wait', 'You can resend in ' + Math.ceil((60000 - (Date.now() - st.vSent)) / 1000) + 's.', ''); sendConfirm(); };
  root.querySelector('#pfCopy').onclick = () => { try { navigator.clipboard.writeText(tid); toast('Trader ID copied', tid, 'win'); } catch (e) {} };
  const tl = root.querySelector('#tfaL'), tw = root.querySelector('#tfaW');
  const tchg = async () => {
    const want = { login: tl.checked, wd: tw.checked }; tl.checked = TFA.login; tw.checked = TFA.wd; tl.disabled = tw.disabled = true;
    const ok = await tfaRun('set', want); tl.disabled = tw.disabled = false;
    if (ok) { TFA = want; st.tfa = want; save(); toast('2-step verification updated', want.login || want.wd ? 'Email confirmation is on.' : 'Email confirmation is off.', 'win'); openProfile(into); }
  };
  tl.onchange = tw.onchange = tchg;
  BXS.rpc('bx_tfa_get', { tok: session.token }).then(r => { if (r.ok && (r.login !== TFA.login || r.wd !== TFA.wd)) { TFA = { login: r.login, wd: r.wd }; st.tfa = TFA; save(); if (document.body.contains(tl)) openProfile(into); } });
  root.querySelector('#pfPw').onclick = () => {
    openModal('<div class="mh"><b>Change password</b><button class="x" data-mclose aria-label="Close">✕</button></div><label class="ofld"><span>Current password</span><input id="pwOld" type="password" autocomplete="current-password"></label><label class="ofld"><span>New password (8+ characters)</span><input id="pwNew" type="password" autocomplete="new-password"></label><div class="cfb"><button class="btng" data-mclose>Cancel</button><button class="btnp" id="pwSave">Change</button></div>');
    $('#pwSave').onclick = async () => {
      const o = $('#pwOld').value, n = $('#pwNew').value;
      if (n.length < 8) return toast('New password: 8+ characters', '', 'loss');
      const r = await BXS.rpc('bx_passwd', { tok: session.token, oldp: o, newp: n });
      if (!r.ok) return toast(r.error || 'Could not change password', '', 'loss');
      closeModal(); toast('Password changed', 'Other devices were logged out.', 'win');
    };
  };
  root.querySelector('#delAcc').onclick = async () => {
    if (!await BXTFA.askDelete()) return;
    if (!await tfaRun('delete')) return;
    const u = LS.get('bintex_users', {}); delete u[session.email]; LS.set('bintex_users', u); try { localStorage.removeItem(KEY); localStorage.removeItem('bintex_session'); sessionStorage.setItem('bintex_msg', 'Your account was deleted.'); } catch (e) {} location.href = 'index.html';
  };
}
let TFA = Object.assign({ login: false, wd: false }, st.tfa || {});
// email-confirmed action: make the request on the server, email the link, wait for it to be opened
async function tfaRun(kind, payload) {
  const s0 = await BXS.rpc('bx_tfa_start', { tok: session.token, kind, payload: payload || null });
  if (!s0.ok) { toast(s0.error || 'Could not start', '', 'loss'); return false; }
  return BXTFA.run({ email: s0.email, kind, send: () => BXS.otp(s0.email, BXS.back()), poll: () => BXS.rpc('bx_tfa_status', { tok: session.token, id: s0.id }) });
}
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function challenges() {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const today = st.trades.filter(t => t.status !== 'open' && t.closeT >= d0.getTime() && (t.cur || 'USD') === st.cur);
  const plToday = today.reduce((s, t) => s + (t.profit || 0), 0);
  let streak = 0, best = 0; today.slice().reverse().forEach(t => { if (t.status === 'win') { streak++; best = Math.max(best, streak); } else if (t.status === 'loss') streak = 0; });
  return [
    ['Warm-up', 'Close 10 trades today', today.length, 10],
    ['Hot streak', 'Win 5 trades in a row today', best, 5],
    ['Explorer', 'Trade 3 different pairs today', new Set(today.map(t => t.pair)).size, 3],
    ['Green day', 'Make ' + money0(C().start * .05) + ' profit today', Math.max(0, Math.round(plToday)), Math.round(C().start * .05)],
  ];
}
function openTourn() {
  openSheet('Tournaments', '<div class="card"><h3>No tournaments right now</h3><p>Tournaments with real prizes need a licensed live platform, so there are none in demo mode. Try today\'s practice challenges instead:</p></div>' +
    challenges().map(([n, d, v, goal]) => { const pc = Math.min(100, Math.round(v / goal * 100)); return '<div class="chal"><div><b>' + n + (pc >= 100 ? ' ✓' : '') + '</b><small>' + d + '</small></div><div class="bar"><i style="width:' + pc + '%"></i></div><small class="muted">' + Math.min(v, goal).toLocaleString() + ' / ' + goal.toLocaleString() + '</small></div>'; }).join('') +
    '<p class="risk-note">Challenges reset every day at midnight (your time).</p>', 'tourn');
}
function updTournBadge() { if (!$('#tournBadge')) return; const n = challenges().filter(c => c[2] < c[3]).length; $('#tournBadge').textContent = n; $('#tournBadge').hidden = !n; }
function openMore() {
  const I = {
    market: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="14" width="4.5" height="8" rx="1"/><rect x="8.5" y="10" width="4.5" height="12" rx="1"/><rect x="15" y="6" width="4.5" height="16" rx="1"/><path d="M3 11.5 9.5 6l3 2.5L19 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M15.5 2.5H20V7z"/></svg>',
    analytics: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 2.05V13h10.95A10 10 0 1 1 11 2.05z"/><path d="M13 2.05A10 10 0 0 1 21.95 11H13z"/></svg>',
    top: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 3h10v2h4v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 15v3h3v3H8v-3h3v-3a5 5 0 0 1-3.7-3H7a4 4 0 0 1-4-4V5h4zm0 4H5v1a2 2 0 0 0 2 2zm10 0v3a2 2 0 0 0 2-2V7z"/></svg>',
    signals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M8 16a5.6 5.6 0 0 1 0-8M16 8a5.6 5.6 0 0 1 0 8M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14"/></svg>',
    dep: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 6a3 3 0 0 1 3-3h10v3H7a.5.5 0 0 0 0 1h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a4 4 0 0 1-4-4V7.5z"/><circle cx="17.5" cy="14" r="1.7" fill="#fff"/></svg>',
    wd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M3 13v5a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-5"/></svg>',
    pay: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="4" width="20" height="16" rx="3"/><rect x="2" y="8" width="20" height="2.5" fill="#fff"/><rect x="5" y="14" width="6" height="2" rx="1" fill="#fff"/><rect x="14" y="14" width="4" height="2" rx="1" fill="#fff"/></svg>',
    trades: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4h4M12 8v4.5l3 2"/></svg>',
    acc: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4.5"/><path d="M3.5 21a8.5 8.5 0 0 1 17 0z"/></svg>' };
  const row = (id, label, sub, ic) => '<button class="mx" id="' + id + '"><span class="mxi">' + I[ic] + '</span><span class="mxt"><b>' + label + '</b><small>' + sub + '</small></span><svg class="mxc" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg></button>';
  const lrow = (id, label, ic, c) => '<button class="mxr" id="' + id + '"><i class="mxri ' + c + '">' + I[ic] + '</i><b>' + label + '</b><svg class="mxc" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg></button>';
  const nN = notices.filter(n => ntT(n) > st.readAt).length;
  openSheet('More <button class="mbell" id="mBell" aria-label="Notifications"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>' + (nN ? '<i>' + nN + '</i>' : '') + '</button>',
    '<div class="mxl">' + row('mAnalytics', 'Analytics', 'Win rate, profit and charts', 'analytics') + row('mTop', 'TOP', 'Best traders today', 'top') + row('mSignals', 'Signals', 'Ideas for the current pair', 'signals') + '</div>' +
    '<div class="mxg"><small>WALLET &amp; ACCOUNT</small>' + lrow('mDep', 'Deposit', 'dep', 'g') + lrow('mWd', 'Withdrawal', 'wd', 'o') + lrow('mPayH', 'Payments', 'pay', 'b') + lrow('mTrH', 'Trades', 'trades', 'v') + lrow('mAcc', 'Account', 'acc', 'c') + '</div>' +
    '<div class="mxf2"><button id="mSet"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>Settings</button><button id="mOut"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4M15 17l5-5-5-5M20 12H9"/></svg>Log out</button></div>' +
    '<button class="mxjoin" id="mJoin"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.3 9 9 0 0 1-3.6-.8L3 20.5l1.6-4.6A8 8 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/></svg>Join us</button>', 'more');
  $('#mBell').onclick = openBell;
  $('#mAnalytics').onclick = () => openAccount('analytics'); $('#mTop').onclick = openTop; $('#mSignals').onclick = openSignals;
  $('#mDep').onclick = () => openDeposit(); $('#mWd').onclick = () => $('#wdrBtn').onclick();
  $('#mPayH').onclick = () => openAccount('payments'); $('#mTrH').onclick = () => openAccount('trades'); $('#mAcc').onclick = () => openAccount('account');
  $('#mSet').onclick = openSettings; $('#mOut').onclick = logout; $('#mJoin').onclick = openJoin;
}
let socialLinks = null;
async function openJoin() {
  const IG = '<svg width="22" height="22" viewBox="0 0 24 24"><defs><linearGradient id="igg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FEDA75"/><stop offset=".35" stop-color="#FA7E1E"/><stop offset=".6" stop-color="#D62976"/><stop offset="1" stop-color="#4F5BD5"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="6" fill="url(#igg)"/><rect x="6.5" y="6.5" width="11" height="11" rx="3.5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.6" cy="7.4" r="1" fill="#fff"/></svg>';
  const TG = '<svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#229ED9"/><path d="M6.4 11.6l9.6-3.9c.5-.2.9.1.8.8l-1.6 7.6c-.1.5-.5.7-.9.4l-2.5-1.8-1.2 1.2c-.1.1-.3.2-.5.2l.2-2.6 4.6-4.2c.2-.2 0-.3-.3-.1l-5.7 3.6-2.4-.8c-.5-.1-.5-.5.1-.7z" fill="#fff"/></svg>';
  const card = (id, ic, t, sub) => '<a class="jn" id="' + id + '" target="_blank" rel="noopener">' + ic + '<span><b>' + t + '</b><small>' + sub + '</small></span><svg class="jc" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg></a>';
  openSheet('Join us', '<div class="jw"><div class="jhero"><div class="jart"><i></i><i></i><i></i><i></i><i></i><span>bx</span></div><h3>Stay connected with Bintex</h3><p>News, market ideas and updates — follow us so you never miss anything.</p></div>' +
    card('jTg', TG, 'Telegram channel', 'Daily updates and announcements') + card('jIg', IG, 'Instagram', 'Tips, reels and highlights') + '<p class="jsoon" id="jSoon" hidden>Links coming soon.</p></div>', 'more');
  const set = () => { const L = socialLinks || {}; let any = 0;
    [['jTg', L.tg], ['jIg', L.ig]].forEach(([id, u]) => { const a = $('#' + id); if (!a) return; if (u && /^https:\/\//.test(u)) { a.href = u; a.hidden = false; any = 1; } else a.hidden = true; });
    const so = $('#jSoon'); if (so) so.hidden = !!any; };
  set();
  try { const r = await BXS.get('bx_site?k=in.(tg,ig)&select=k,v'); socialLinks = {}; r.forEach(x => socialLinks[x.k] = x.v); set(); } catch (e) { set(); }
}
function openMarket() {
  const rows = () => PAIRS.slice().sort((a, b) => Math.abs(M[b.id].chg || 0) - Math.abs(M[a.id].chg || 0)).map(p => { const m = M[p.id]; return '<div class="prow" data-mk="' + p.id + '" role="button" tabindex="0">' + ico(p, 28) + '<span class="nm"><b>' + esc(p.name) + '</b><small>' + (isOtc(p) ? (otcOpen(p) ? 'OTC · simulated' : 'OTC · closed') : (p.src === 'binance' ? 'Binance' : 'Kraken') + ' · live') + '</small></span><span class="px"><b>' + fmtP(m.price, p.dp) + '</b><small class="' + ((m.chg || 0) >= 0 ? 'up' : 'dn') + '">' + (m.chg == null ? '' : (m.chg >= 0 ? '+' : '') + m.chg.toFixed(2) + '% 24h') + '</small></span></div>'; }).join('');
  openSheet('Market', '<p class="mnote">Live prices, biggest moves first. Tap to open the chart.</p><div id="mkl">' + rows() + '</div>', 'more');
  $('#mkl').onclick = e => { const r = e.target.closest('[data-mk]'); if (r) { st.pair = r.dataset.mk; save(); closeSheet(); loadPair(); } };
  clearInterval(openMarket.t); openMarket.t = setInterval(() => { if ($('#sheet').hidden || !$('#mkl')) return clearInterval(openMarket.t); $('#mkl').innerHTML = rows(); }, 2000);
}
// ---------- analytics + trade history (mobile sheets) ----------
const AN = { acct: null, per: 'week', tper: 'all', f: 'all' };
const tradesOf = a => (a === st.acct ? st.trades : (st.other && st.other.trades) || []).filter(Boolean);
const curOf = a => a === st.acct ? st.cur : (st.other.cur || st.cur);
const plOf = t => t.status === 'win' ? +t.profit || 0 : t.status === 'loss' ? -(+t.amt || 0) : 0;
const PERS = [['today', 'Today'], ['yday', 'Yesterday'], ['week', '7 days'], ['month', '30 days'], ['all', 'All time']];
function perRange(k) {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime(), now = Date.now();
  if (k === 'today') return [t0, now, 'h']; if (k === 'yday') return [t0 - 864e5, t0, 'h'];
  if (k === 'week') return [t0 - 6 * 864e5, now, 'd']; if (k === 'month') return [t0 - 29 * 864e5, now, 'd'];
  return [0, now, 'd'];
}
const PERL = { today: 'Today', yday: 'Yesterday', week: 'Last 7 days', month: 'Last 30 days', all: 'All time' };
const DDV = '<svg class="anchev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
// account card + two dropdowns (account, period)
function anHead(id, a, per) {
  const pr = st.profile || {}, AV = pr.avatar ? '<img src="' + pr.avatar + '" alt="">' : '<svg viewBox="0 0 64 64"><circle cx="32" cy="23" r="12" fill="currentColor"/><path d="M7 64a25 21 0 0 1 50 0z" fill="currentColor"/></svg>';
  const bal = x => { const v = x === st.acct ? st.balance : (st.other || {}).balance; return st.hideBal ? '••••' : money(+v || 0, curOf(x)); };
  const accLab = x => x === 'live' ? '<i class="dotl"></i>Live account' : '<i class="dotd"></i>Demo account';
  return '<div class="anacc"><span class="anav">' + AV + '</span><div class="anid"><small>Trader ID</small><b>' + esc(String(me.id || session.id || '')) + '</b></div><div class="anbal"><div class="' + (a === 'live' ? 'on' : '') + '"><small>Live</small><b>' + bal('live') + '</b></div><div class="' + (a === 'demo' ? 'on' : '') + '"><small>Demo</small><b>' + bal('demo') + '</b></div></div></div>' +
    '<div class="anfil" id="' + id + '">' +
      '<div class="andd"><button class="andb" data-dd="acc"><span><small>Account</small><b>' + accLab(a) + '</b></span>' + DDV + '</button><div class="andl" hidden>' + ['live', 'demo'].map(x => '<button data-a="' + x + '" class="' + (x === a ? 'on' : '') + '">' + accLab(x) + '</button>').join('') + '</div></div>' +
      '<div class="andd"><button class="andb" data-dd="per"><span><small>Period</small><b>' + PERL[per] + '</b></span>' + DDV + '</button><div class="andl" hidden>' + PERS.map(([v]) => '<button data-p="' + v + '" class="' + (v === per ? 'on' : '') + '">' + PERL[v] + '</button>').join('') + '</div></div>' +
    '</div>';
}
function bindHead(root, id, onA, onP) {
  const f = root.querySelector('#' + id); if (!f) return;
  const closeAll = () => f.querySelectorAll('.andd').forEach(d => { d.classList.remove('open'); d.querySelector('.andl').hidden = true; });
  f.onclick = e => {
    const b = e.target.closest('.andb');
    if (b) { const d = b.parentNode, was = d.classList.contains('open'); closeAll(); if (!was) { d.classList.add('open'); d.querySelector('.andl').hidden = false; } return; }
    const x = e.target.closest('[data-a],[data-p]'); if (!x) return; closeAll();
    if (x.dataset.a) onA(x.dataset.a); else onP(x.dataset.p);
  };
  if (root._anOut) root.removeEventListener('click', root._anOut); root._anOut = e => { if (!e.target.closest('#' + id)) closeAll(); }; root.addEventListener('click', root._anOut);
}
// cumulative P/L line with a tap/hover readout
function plLine(pts, cur) {
  const W = 320, H = 150, pl = 8, pr = 8, pt = 14, pb = 22;
  if (!pts.length) return '';
  const ys = pts.map(p => p.v), mn = Math.min(0, ...ys), mx = Math.max(0, ...ys), rg = mx - mn || 1;
  const X = i => pl + (pts.length < 2 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (pts.length - 1)), Y = v => pt + (mx - v) / rg * (H - pt - pb);
  const last = ys[ys.length - 1], col = last >= 0 ? '#19B35A' : '#E5483B';
  const d = pts.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(' ');
  const area = d + ' L' + X(pts.length - 1).toFixed(1) + ' ' + Y(0).toFixed(1) + ' L' + X(0).toFixed(1) + ' ' + Y(0).toFixed(1) + ' Z';
  const lab = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].filter((v, i, a) => a.indexOf(v) === i);
  return '<div class="anchart" data-pts="' + esc(JSON.stringify(pts.map(p => [p.l, Math.round(p.v * 100) / 100]))) + '" data-cur="' + cur + '"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
    '<defs><linearGradient id="anG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".28"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>' +
    '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" class="an0"/>' +
    '<path d="' + area + '" fill="url(#anG)"/><path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' +
    '<line class="anx" x1="0" x2="0" y1="' + pt + '" y2="' + (H - pb) + '" style="display:none"/></svg>' +
    '<div class="anxl">' + lab.map(i => '<span style="left:' + (X(i) / W * 100).toFixed(1) + '%">' + esc(pts[i].l) + '</span>').join('') + '</div><div class="antip" hidden></div></div>';
}
function bindChart(root) {
  root.querySelectorAll('.anchart').forEach(c => {
    const pts = JSON.parse(c.dataset.pts), cur = c.dataset.cur, svg = c.querySelector('svg'), ln = c.querySelector('.anx'), tip = c.querySelector('.antip');
    const show = e => { const r = svg.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width; const i = Math.max(0, Math.min(pts.length - 1, Math.round((fx * 320 - 8) / (304 / Math.max(1, pts.length - 1)))));
      const x = pts.length < 2 ? 160 : 8 + i * 304 / (pts.length - 1); ln.setAttribute('x1', x); ln.setAttribute('x2', x); ln.style.display = '';
      tip.hidden = false; tip.innerHTML = '<small>' + esc(pts[i][0]) + '</small><b class="' + (pts[i][1] >= 0 ? 'up' : 'dn') + '">' + (pts[i][1] > 0 ? '+' : '') + money(pts[i][1], cur) + '</b>'; tip.style.left = Math.min(78, Math.max(4, x / 320 * 100 - 10)) + '%'; };
    const hide = () => { ln.style.display = 'none'; tip.hidden = true; };
    c.addEventListener('pointermove', show); c.addEventListener('pointerdown', show); c.addEventListener('pointerleave', hide);
  });
}
function donut(rows, cur) {
  const tot = rows.reduce((a, r) => a + r.n, 0) || 1, R = 15.9155; let off = 0;
  const seg = rows.map((r, i) => { const f = r.n / tot * 100, gap = rows.length > 1 ? .9 : 0; const s = '<circle r="' + R + '" cx="21" cy="21" fill="none" stroke="' + r.c + '" stroke-width="5.4" stroke-dasharray="' + Math.max(0, f - gap).toFixed(2) + ' ' + (100 - Math.max(0, f - gap)).toFixed(2) + '" stroke-dashoffset="' + (25 - off).toFixed(2) + '"/>'; off += f; return s; }).join('');
  return '<div class="andon"><svg viewBox="0 0 42 42">' + seg + '<text x="21" y="20.5" text-anchor="middle" class="dn1">' + tot + '</text><text x="21" y="26" text-anchor="middle" class="dn2">trades</text></svg><div class="anleg">' +
    rows.map(r => '<div><i style="background:' + r.c + '"></i><span>' + esc(r.name) + '</span><em>' + Math.round(r.n / tot * 100) + '%</em><b class="' + (r.pl >= 0 ? 'up' : 'dn') + '">' + (r.pl > 0 ? '+' : '') + money(r.pl, cur) + '</b></div>').join('') + '</div></div>';
}
function openAnalytics(tgt) {
  if (tgt && !(tgt instanceof Element)) tgt = null;
  const a = AN.acct = AN.acct || st.acct, cur = curOf(a), [from, to, unit] = perRange(AN.per);
  const done = tradesOf(a).filter(t => t.status && t.status !== 'open' && t.closeT >= from && t.closeT < to + 1).sort((x, y) => x.closeT - y.closeT);
  const n = done.length, wins = done.filter(t => t.status === 'win').length, losses = done.filter(t => t.status === 'loss').length;
  const net = done.reduce((s, t) => s + plOf(t), 0), turn = done.reduce((s, t) => s + (+t.amt || 0), 0);
  const amts = done.map(t => +t.amt || 0), best = done.reduce((m, t) => Math.max(m, plOf(t)), 0), worst = done.reduce((m, t) => Math.min(m, plOf(t)), 0);
  let sk = 0, bs = 0; done.forEach(t => { if (t.status === 'win') { sk++; bs = Math.max(bs, sk); } else if (t.status === 'loss') sk = 0; });
  const rate = n ? Math.round(wins / n * 100) : 0;
  // buckets for the line
  const pts = []; let acc = 0;
  if (n) {
    const start = AN.per === 'all' ? new Date(done[0].closeT).setHours(0, 0, 0, 0) : from, step = unit === 'h' ? 36e5 : 864e5;
    let cnt = Math.max(1, Math.ceil((to - start) / step)); const grp = Math.max(1, Math.ceil(cnt / 60)); cnt = Math.ceil(cnt / grp);
    let j = 0;
    for (let i = 0; i < cnt; i++) { const e = start + (i + 1) * step * grp; while (j < n && done[j].closeT < e) acc += plOf(done[j++]);
      const dt = new Date(start + i * step * grp); pts.push({ l: unit === 'h' ? String(dt.getHours()).padStart(2, '0') + ':00' : dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), v: acc }); }
  }
  const byP = {}; done.forEach(t => { const b = byP[t.pair] = byP[t.pair] || { n: 0, pl: 0 }; b.n++; b.pl += plOf(t); });
  const ranked = Object.entries(byP).sort((x, y) => y[1].n - x[1].n);
  const rows = ranked.slice(0, 5).map(([id, v], i) => ({ name: ((P[id] || {}).name || id.replace('_OTC', ' (OTC)')), n: v.n, pl: v.pl, c: SERIES[i] }));
  if (ranked.length > 5) { const rest = ranked.slice(5); rows.push({ name: 'Other', n: rest.reduce((s, r) => s + r[1].n, 0), pl: rest.reduce((s, r) => s + r[1].pl, 0), c: OTHER }); }
  const kv = (l, v, cls) => '<div class="ankv"><span>' + l + '</span><b class="' + (cls || '') + '">' + v + '</b></div>';
  const ring = '<svg viewBox="0 0 44 44" class="anring"><circle cx="22" cy="22" r="18" class="rb"/><circle cx="22" cy="22" r="18" class="rf" stroke-dasharray="' + (rate / 100 * 113.1).toFixed(1) + ' 113.1" transform="rotate(-90 22 22)"/></svg>';
  const H = (
    anHead('anF', a, AN.per) +
    '<div class="anhero ' + (net > 0 ? 'pos' : net < 0 ? 'neg' : '') + '"><div class="anh1"><small>Net result · ' + (a === 'live' ? 'Live' : 'Demo') + '</small><b>' + (net > 0 ? '+' : '') + money(net, cur) + '</b><span>' + n + ' trades · turnover ' + money(turn, cur) + '</span></div>' +
    '<div class="anh2">' + ring + '<div><b>' + rate + '%</b><small>win rate</small></div></div></div>' +
    '<div class="anwl"><div class="w"><i>▲</i><b>' + wins + '</b><span>Profitable</span></div><div class="l"><i>▼</i><b>' + losses + '</b><span>Lost</span></div><div class="r"><i>↺</i><b>' + (n - wins - losses) + '</b><span>Refund</span></div><div class="s"><i>★</i><b>' + bs + '</b><span>Best streak</span></div></div>' +
    '<div class="ancard"><h5>Result over time</h5>' + (n ? plLine(pts, cur) : '<p class="anempty">No closed trades in this period</p>') + '</div>' +
    '<div class="ancard"><h5>Trade details</h5>' + kv('Average result per trade', n ? (net / n > 0 ? '+' : '') + money(net / n, cur) : '—', net >= 0 ? 'up' : 'dn') + kv('Average investment', n ? money(turn / n, cur) : '—') + kv('Smallest trade', n ? money(Math.min(...amts), cur) : '—') + kv('Largest trade', n ? money(Math.max(...amts), cur) : '—') + kv('Best trade', n ? '+' + money(best, cur) : '—', 'up') + kv('Worst trade', n ? money(worst, cur) : '—', worst < 0 ? 'dn' : '') + '</div>' +
    '<div class="ancard"><h5>Instruments you traded</h5>' + (rows.length ? donut(rows, cur) : '<p class="anempty">No trades yet</p>') + '</div>');
  if (tgt) tgt.innerHTML = '<div class="anwrap">' + H + '</div>'; else openSheet('Analytics', H, 'more');
  const B = tgt || $('#sheetBody');
  bindHead(B, 'anF', v => { AN.acct = v; openAnalytics(tgt); }, v => { AN.per = v; openAnalytics(tgt); });
  bindChart(B);
}
function openTradesPage(tgt) {
  if (tgt && !(tgt instanceof Element)) tgt = null;
  const a = AN.acct = AN.acct || st.acct, cur = curOf(a), [from, to] = perRange(AN.tper);
  const all = tradesOf(a), open = all.filter(t => t.status === 'open');
  const closed = all.filter(t => t.status && t.status !== 'open' && t.closeT >= from && t.closeT < to + 1);
  const list = AN.f === 'open' ? open : AN.f === 'win' ? closed.filter(t => t.status === 'win') : AN.f === 'loss' ? closed.filter(t => t.status === 'loss') : open.concat(closed);
  const net = closed.reduce((s, t) => s + plOf(t), 0), wins = closed.filter(t => t.status === 'win').length;
  const F = [['all', 'All'], ['open', 'Open · ' + open.length], ['win', 'Profit'], ['loss', 'Loss']];
  const dfull = t => new Date(t).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  let day = '', html = '';
  list.slice(0, 200).forEach(t => {
    const p = P[t.pair] || { name: t.pair.replace('_OTC', ' (OTC)'), dp: 5, ico: ['#888', '?'] }, c = t.cur || cur, o = t.status === 'open';
    const d = new Date(o ? t.openT : t.closeT).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long' });
    const dk = o ? 'run' : d; if (dk !== day) { day = dk; html += '<div class="thday">' + (o ? 'Running now' : d) + '</div>'; }
    const v = plOf(t), res = o ? '<em class="thrun">' + ms_(Math.max(0, (t.closeT - Date.now()) / 1000)) + '</em>' : '<b class="' + (v > 0 ? 'up' : v < 0 ? 'dn' : '') + '">' + (v > 0 ? '+' : '') + money(v, c) + '</b>';
    html += '<details class="thc ' + (o ? 'run' : t.status) + '"><summary>' + ico(p, 26) + '<span class="thn"><b>' + esc(p.name.replace(/ \(OTC\)$/, '')) + (/_OTC$/.test(t.pair) ? '<i class="potc">OTC</i>' : '') + '</b><small><i class="thd ' + (t.dir === 'up' ? 'up' : 'dn') + '">' + (t.dir === 'up' ? '▲ Buy' : '▼ Sell') + '</i> ' + money(t.amt, c) + ' · ' + hms((t.closeT - t.openT) / 1000) + '</small></span><span class="thr">' + res + '<small>' + (t.pay ? t.pay + '%' : '') + '</small></span></summary>' +
      '<div class="thx"><div><span>Open price</span><b>' + fmtP(t.open, p.dp) + '</b><small>' + dfull(t.openT) + '</small></div><div><span>Close price</span><b>' + (t.close != null ? fmtP(t.close, p.dp) : '—') + '</b><small>' + dfull(t.closeT) + '</small></div>' +
      '<div><span>Investment</span><b>' + money(t.amt, c) + '</b></div><div><span>Payout</span><b>' + (t.pay ? t.pay + '%' : '—') + '</b></div>' + (t.sid ? '<div class="w"><span>Trade ID</span><b class="mono">#' + esc(t.sid) + '</b></div>' : '') + '</div></details>';
  });
  const H = (
    anHead('thH', a, AN.tper) +
    '<div class="thsum"><div><small>Closed</small><b>' + closed.length + '</b></div><div><small>Profitable</small><b>' + wins + '</b></div><div><small>Net result</small><b class="' + (net > 0 ? 'up' : net < 0 ? 'dn' : '') + '">' + (net > 0 ? '+' : '') + money(net, cur) + '</b></div></div>' +
    '<div class="thf" id="thF">' + F.map(([k, l]) => '<button data-f="' + k + '" class="' + (k === AN.f ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
    (a === st.acct && st.pending.length ? '<div class="thday">Pending orders · ' + st.pending.length + '</div>' + tradesHtml('pending') : '') +
    (html || '<div class="anempty big"><svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4h4M12 8v4.5l3 2"/></svg><b>No trades here</b><span>Try another period or account.</span></div>'));
  if (tgt) tgt.innerHTML = '<div class="anwrap">' + H + '</div>'; else { openSheet('Trades', H, 'more'); curView = 'more-trades'; }
  const B = tgt || $('#sheetBody');
  bindHead(B, 'thH', v => { AN.acct = v; openTradesPage(tgt); }, v => { AN.tper = v; openTradesPage(tgt); });
  B.querySelector('#thF').onclick = e => { const x = e.target.closest('[data-f]'); if (x) { AN.f = x.dataset.f; openTradesPage(tgt); } };
}

// ---------- own USDT (TRC-20) gateway: each member gets a personal deposit address; withdrawals are paid by staff ----------
const GW = { loaded: false, on: false, net: 'nile', min_dep: 10, min_wd: 10, fee: 1, kyc: 'none', address: null, evm: null, assets: [], promo: null, dep: [], wd: [] };
const liveCur = () => st.acct === 'live' ? st.cur : st.other.cur, liveBal = () => +(st.acct === 'live' ? st.balance : st.other.balance) || 0;
// on-chain deposit methods: deposit-list row name -> asset code
const GW_ROW = { 'USDT (TRC-20)': 'usdt_trc20', 'USDT (BEP-20)': 'usdt_bep20', 'USDC (BEP-20)': 'usdc_bep20', 'USDT (ERC-20)': 'usdt_erc20', 'USDC (ERC-20)': 'usdc_erc20' };
const GW_CH = { tron: ['TRON (TRC-20)', 'Nile testnet', 'T'], bsc: ['BNB Smart Chain (BEP-20)', 'BSC testnet', '0x'], eth: ['Ethereum (ERC-20)', 'Sepolia testnet', '0x'] };
const gwA = code => GW.assets.find(a => a.code === code), tok = a => a.code.startsWith('usdc') ? 'USDC' : 'USDT';
const usdt = (v, a) => (+v).toLocaleString('en-US', { maximumFractionDigits: 6 }) + ' ' + (a ? tok(a) : 'USDT');
const gwLabel = code => ({ usdt_trc20: 'USDT (TRC-20)', usdt_bep20: 'USDT (BEP-20)', usdc_bep20: 'USDC (BEP-20)', usdt_erc20: 'USDT (ERC-20)', usdc_erc20: 'USDC (ERC-20)' })[code] || 'USDT';
const gwTok = code => /^usdc/.test(code || '') ? 'USDC' : 'USDT';
const GW_EXP = { nile: 'https://nile.tronscan.org/#/transaction/', mainnet: 'https://tronscan.org/#/transaction/', 'bsc-test': 'https://testnet.bscscan.com/tx/', 'bsc-main': 'https://bscscan.com/tx/', 'eth-test': 'https://sepolia.etherscan.io/tx/', 'eth-main': 'https://etherscan.io/tx/' };
const gwNetKey = (net, asset) => { const c = (asset || '').split('_')[1]; if (!c || c === 'trc20' || net === 'bsc-test' || /-/.test(net)) return net; return (c === 'bep20' ? 'bsc' : 'eth') + '-' + (net === 'mainnet' ? 'main' : 'test'); };
const txLink = (net, tx, asset) => tx ? '<a href="' + (GW_EXP[gwNetKey(net, asset)] || GW_EXP.nile) + esc(tx) + '" target="_blank" rel="noopener">' + esc(tx.slice(0, 8)) + '…' + esc(tx.slice(-6)) + '</a>' : '';
const isTest = net => net === 'nile' || /-test$/.test(net);
const WD_ST = { pending: 'waiting', paid: 'paid', rejected: 'rejected' };
async function gwCheck() {
  const r = await BXS.rpc('bx_gw_mine', { tok: session.token }); if (!r.ok) return;
  const first = !GW.loaded; Object.assign(GW, { loaded: true, on: !!r.enabled && (r.assets || []).length > 0, net: r.network, min_dep: +r.min_dep, min_wd: +r.min_wd, fee: +r.fee, kyc: r.kyc || 'none', address: r.address, evm: r.evm_address, assets: r.assets || [], promo: r.promo || null, dep: r.deposits || [], wd: r.withdrawals || [] });
  const seen = st.gwSeen = st.gwSeen || {}; let ch = false, money_ = false;
  GW.dep.forEach(d => { const k = 'd' + d.id; if (seen[k]) return; seen[k] = 1; ch = true; if (first && !st.gwInit) return;
    const L = gwLabel(d.asset), a = gwA(d.asset);
    if (d.status === 'credited') { const b = usdt(d.amount) .replace('USDT', gwTok(d.asset)) + ' → ' + money(+d.credit, d.cur) + ' added to your Live account' + (+d.bonus ? ' + bonus ' + money0(+d.bonus) : ''); toast(L + ' deposit received', b, 'win'); note(L + ' deposit received', b); beep('win'); money_ = true; gwPaid(d); }
    else { const b = usdt(d.amount).replace('USDT', gwTok(d.asset)) + ' is below the minimum of ' + (a ? a.min_dep : GW.min_dep) + ' ' + gwTok(d.asset) + ', so it was not added. Contact support.'; toast('Deposit too small', b, 'loss'); note(L + ' deposit too small', b); } });
  GW.wd.forEach(w => { const k = 'w' + w.id + w.status; if (seen[k]) return; seen[k] = 1; ch = true; if (first && !st.gwInit || w.status === 'pending') return;
    const T = gwTok(w.asset);
    if (w.status === 'paid') { const b = usdt(w.amount).replace('USDT', T) + ' sent to ' + w.address.slice(0, 6) + '…' + w.address.slice(-4); toast('Withdrawal paid', b, 'win'); note('Withdrawal paid', b); }
    else { const b = usdt(w.amount).replace('USDT', T) + ' returned to your Live account' + (w.reason ? ' · ' + w.reason : ''); toast('Withdrawal rejected', b, 'loss'); note('Withdrawal rejected', b); money_ = true; } });
  if (!st.gwInit) { st.gwInit = 1; ch = true; }
  if (ch) save(); if (money_) srvSync();
}
setInterval(() => document.hidden || gwCheck(), 30000); setTimeout(gwCheck, 4000);

// ---- deposit step 1: amount + bonus code ----
const lcFx = () => (CUR[liveCur()] || CUR.USD).fx;
function gwChips(minL) { const f = [5, 10, 25, 50].map(m => { const v = minL * m, p = Math.pow(10, Math.max(0, String(Math.round(v)).length - 2)); return Math.ceil(v / p) * p; }); return [...new Set(f)]; }
function gwBonus(usd) { const p = GW.promo; if (!p || !(usd > 0) || usd < (+p.min_dep || 0)) return 0; let b = Math.round(usd * p.pct) / 100; if (p.max_bonus != null) b = Math.min(b, +p.max_bonus); return b; }
function openGwAmount(code, keep) {
  const a = gwA(code); if (!a) return openDeposit();
  const ch = GW_CH[a.chain], lc = liveCur(), fx = lcFx(), minL = Math.ceil(a.min_dep * fx), test = isTest(GW.net), row = PMS.find(x => x[0] === gwLabel(code));
  openSheet('Deposit', (test ? '<div class="depdemo">TEST NETWORK — ' + ch[1] + '. Send only free test coins from a faucet.</div>' : '') +
    '<div class="gwsel">' + (row ? row[1] : '') + '<span><b>' + gwLabel(code).replace(/ \(.*/, '') + (row && row[4] ? '<u class="pnet" style="--c:' + PMN[row[4]] + '">' + row[4] + '</u>' : '') + '</b><small>' + ch[0] + '</small></span><button id="gwChg">Change</button>' +
    '<div class="gwmm"><span>Min. amount</span><b>' + money(minL, lc) + ' <small>(' + a.min_dep + ' ' + tok(a) + ')</small></b><span>Goes to</span><b>Live account</b></div></div>' +
    '<div class="gwwarn">' + PM_I.info + '<span><b>Minimum ' + money(minL, lc) + '.</b> Smaller payments are not added.</span></div>' +
    '<label class="ofld gwamt"><span>Deposit amount</span><input id="gwAm" inputmode="decimal" value="' + (keep || '') + '" placeholder="' + minL + '"><i>' + esc((CUR[lc] || CUR.USD).sym) + '</i></label>' +
    '<div class="gwchips">' + gwChips(minL).map(v => '<button data-v="' + v + '">' + money0(v) + '</button>').join('') + '</div>' +
    '<div class="gwbon" id="gwBon"></div>' +
    '<div class="gwsum" id="gwSum"></div>' +
    '<button class="btnp" id="gwGo">Continue to payment</button><div class="kyc-err" id="gwE"></div>' +
    '<button class="btng" id="gwHist">My crypto payments</button>', 'more');
  const upd = () => {
    const v = parseAmt($('#gwAm').value) || 0, usd = v / fx, b = gwBonus(usd) * fx;
    $('#gwSum').innerHTML = (b > 0 ? '<div class="li"><span>Bonus ' + GW.promo.pct + '% · ' + esc(GW.promo.code) + '</span><b class="up">+' + money(b, lc) + '</b></div>' : '') +
      '<div class="li big"><span>You will receive</span><b>' + (v > 0 ? money(v + b, lc) : '—') + '</b></div>' + (v > 0 && fx !== 1 ? '<p class="mnote">You send about <b>' + (Math.ceil(usd * 100) / 100) + ' ' + tok(a) + '</b>. We add what actually arrives, at today’s rate.</p>' : '');
  };
  const bon = () => {
    const p = GW.promo, box = $('#gwBon'); if (!box) return;
    if (p) box.innerHTML = '<div class="gwbh"><span>🎟️ <b>Bonus code</b></span><em class="ok">+' + p.pct + '% bonus</em></div><div class="pcok"><b>' + esc(p.code) + '</b><span>Active: ' + p.pct + '% extra on your next deposit' + (p.max_bonus != null ? ' (up to ' + money0(+p.max_bonus * fx) + ')' : '') + (+p.min_dep ? ' · min. deposit ' + money0(+p.min_dep * fx) : '') + '. <a href="rules.html" target="_blank">Bonus rules</a></span></div>';
    else box.innerHTML = '<button class="gwbh" id="gwBt"><span>🎟️ <b>Bonus code</b></span><em>Add</em></button><div class="pcin" id="gwPc" hidden><input id="pcIn" placeholder="Your promo code" autocomplete="off" autocapitalize="characters" maxlength="20"><button id="pcGo">Apply</button></div>';
    if ($('#gwBt')) $('#gwBt').onclick = () => { $('#gwPc').hidden = !$('#gwPc').hidden; if (!$('#gwPc').hidden) $('#pcIn').focus(); };
    if ($('#pcGo')) $('#pcGo').onclick = async () => {
      const c = $('#pcIn').value.trim().toUpperCase(); if (!c) return;
      $('#pcGo').disabled = true; const r = await BXS.rpc('bx_promo_apply', { tok: session.token, code: c }); if ($('#pcGo')) $('#pcGo').disabled = false;
      if (!r.ok) return toast('Promo code', r.net ? 'Check your internet and try again.' : r.error, 'loss');
      if (r.kind === 'cash') { toast('Promo code ' + r.code + ' applied', money0(+r.amount) + ' bonus added to your Live account', 'win'); depCheck(); srvSync(); }
      else { GW.promo = { code: r.code, pct: +r.pct, min_dep: r.min_dep, max_bonus: r.max_bonus }; toast('Bonus ' + r.code + ' activated', r.pct + '% extra on your next deposit', 'win'); }
      bon(); upd();
    };
  };
  bon(); upd();
  $('#gwAm').oninput = upd;
  $('#sheetBody').querySelectorAll('.gwchips [data-v]').forEach(b => b.onclick = () => { $('#gwAm').value = b.dataset.v; upd(); });
  $('#gwChg').onclick = () => openDepList('crypto');
  $('#gwHist').onclick = () => isDesk() ? openAccount('payments') : openPayments();
  $('#gwGo').onclick = () => { const v = parseAmt($('#gwAm').value) || 0; if (v < minL) return $('#gwE').textContent = 'Minimum is ' + money(minL, lc) + '.'; openGwPay(code, v); };
}
// ---- deposit step 2: address, QR and waiting for the payment ----
let gwWait = null;
async function openGwPay(code, local, reopen) {
  const a = gwA(code); if (!a) return openDeposit();
  const ch = GW_CH[a.chain], fam = a.chain === 'tron' ? 'tron' : 'evm', lc = liveCur(), fx = lcFx(), test = isTest(GW.net);
  openSheet('Deposit · ' + gwLabel(code), '<div class="deppay"><div class="depok wait">⏳</div><p>Getting your deposit address…</p></div>', 'more');
  if (!reopen) { const iv = await BXS.rpc('bx_gw_intent_new', { tok: session.token, asset: code, amount: local }); if (!iv.ok) return openSheet('Deposit · ' + gwLabel(code), '<div class="card"><h3>Not available</h3><p>' + esc(iv.net ? 'Check your internet and try again.' : iv.error || 'Try again later.') + '</p></div><button class="btng" id="gwBack">Back</button>', 'more'), $('#gwBack').onclick = () => openGwAmount(code, local); }
  const r = await BXS.fn('bx-gw', { a: 'address', tok: session.token, fam });
  if (!r.ok) return openSheet('Deposit · ' + gwLabel(code), '<div class="card"><h3>Not available</h3><p>' + esc(r.net ? 'Check your internet and try again.' : r.error || 'Try again later.') + '</p></div><button class="btng" id="gwBack">Back</button>', 'more'), $('#gwBack').onclick = () => openGwAmount(code, local);
  if (fam === 'tron') GW.address = r.address; else GW.evm = r.address;
  const send = Math.ceil(local / fx * 100) / 100, amtTxt = send + ' ' + tok(a);
  let qr = ''; try { const q = qrcode(0, 'M'); q.addData(r.address); q.make(); qr = q.createSvgTag({ cellSize: 5, margin: 3, scalable: true }); } catch (e) {}
  openSheet('Deposit ' + money(local, lc) + ' · ' + gwLabel(code), (test ? '<div class="depdemo">TEST NETWORK — ' + ch[1] + '. Send only free test ' + tok(a) + '. Real coins sent here are lost.</div>' : '') +
    '<div class="gwwarn bad">' + PM_I.info + '<span>Send only <b>' + tok(a) + '</b> on <b>' + ch[0] + '</b>. Other coins or networks are lost.</span></div>' +
    '<div class="gwwarn blue">' + PM_I.info + '<span>Network fees are paid from your wallet. We add the amount that arrives.</span></div>' +
    '<div class="gwpay"><div class="gwqr">' + qr + '</div><div class="gwpt"><small>To finish, send</small><b class="gwbig">' + esc(amtTxt) + '</b><small>to this address</small><b id="gwAddr">' + esc(r.address) + '</b></div></div>' +
    '<div class="gwbtn2"><button class="btnp" id="gwCA">Copy amount</button><button class="btnp" id="gwCopy">Copy address</button></div>' +
    '<div class="gwstat" id="gwStat"><i class="spin"></i><span>Waiting for your payment… It is added automatically about 1–3 minutes after the network confirms it. You can close this window.</span></div>' +
    '<ol class="depsteps"><li>This address is yours and stays the same. You can use it again for every ' + ch[0].split(' (')[0] + ' deposit.</li><li>Minimum ' + a.min_dep + ' ' + tok(a) + '. Smaller amounts are not added.</li>' + (GW.promo ? '<li>Your bonus <b>' + esc(GW.promo.code) + '</b> is added with this deposit.</li>' : '') + '</ol>' +
    '<button class="btng" id="gwHist2">My payments</button><button class="btng" id="gwBack">Back</button>', 'more');
  $('#gwHist2').onclick = () => isDesk() ? openAccount('payments') : openPayments();
  const cp = (t, m) => { try { navigator.clipboard.writeText(t); toast(m, t, 'win'); } catch (e) {} };
  $('#gwCA').onclick = () => cp(String(send), 'Amount copied'); $('#gwCopy').onclick = () => cp(r.address, 'Address copied');
  $('#gwBack').onclick = () => openGwAmount(code, local);
  const since = Math.max(0, ...GW.dep.map(d => d.id)); clearInterval(gwWait);
  gwWait = setInterval(() => { if (!$('#gwStat')) return clearInterval(gwWait); gwCheck(); }, 10000);
  gwPaid.want = { code, since };
}
function gwPaid(d) {
  const w = gwPaid.want; if (!w || !$('#gwStat') || d.id <= w.since) return; clearInterval(gwWait); gwPaid.want = null;
  $('#gwStat').className = 'gwstat ok'; $('#gwStat').innerHTML = '<b>✓</b><span><b>Payment received.</b> ' + usdt(d.amount).replace('USDT', gwTok(d.asset)) + ' → ' + money(+d.credit, d.cur) + ' added to your Live account' + (+d.bonus ? ' + bonus ' + money0(+d.bonus) : '') + '.</span>';
}
function gwHistHtml(table) {
  if (!GW.dep.length && !GW.wd.length) return '';
  const T = x => '<br><small class="muted">' + gwLabel(x.asset) + '</small>';
  if (table) {
    const rows = GW.dep.map(d => '<tr><td>' + dtf(d.at) + '</td><td>Deposit' + (isTest(d.network) ? ' <em class="proto">TEST</em>' : '') + T(d) + '</td><td>' + txLink(d.network, d.txid, d.asset) + '</td><td class="r">' + usdt(d.amount).replace('USDT', gwTok(d.asset)) + (d.credit != null ? '<br><small class="muted">' + money(+d.credit, d.cur) + (+d.bonus ? ' + bonus ' + money0(+d.bonus) : '') + '</small>' : '') + '</td><td><span class="dst ' + (d.status === 'credited' ? 'approved' : 'rejected') + '">' + (d.status === 'credited' ? 'added' : 'too small') + '</span></td></tr>')
      .concat(GW.wd.map(w => '<tr><td>' + dtf(w.at) + '</td><td>Withdrawal' + (isTest(w.network) ? ' <em class="proto">TEST</em>' : '') + T(w) + '<br><small class="muted">' + esc(w.address.slice(0, 8)) + '…' + esc(w.address.slice(-6)) + '</small></td><td>' + txLink(w.network, w.txid, w.asset) + (w.reason ? '<small class="muted">' + esc(w.reason) + '</small>' : '') + '</td><td class="r">' + usdt(w.amount).replace('USDT', gwTok(w.asset)) + '<br><small class="muted">fee ' + (+w.fee) + '</small></td><td><span class="dst ' + (w.status === 'paid' ? 'approved' : w.status) + '">' + WD_ST[w.status] + '</span></td></tr>'));
    return '<table class="actbl"><thead><tr><th>Date</th><th>Type</th><th>Transaction</th><th class="r">Amount</th><th>Status</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>';
  }
  return '<div class="grp">Crypto</div>' + GW.dep.map(d => '<div class="li"><span>Deposit · ' + gwLabel(d.asset) + ' <small class="muted">' + new Date(d.at).toLocaleString('en-GB') + ' · ' + txLink(d.network, d.txid, d.asset) + '</small></span><b>' + usdt(d.amount).replace('USDT', gwTok(d.asset)) + ' <small class="dst ' + (d.status === 'credited' ? 'approved' : 'rejected') + '">' + (d.status === 'credited' ? 'added' : 'too small') + '</small></b></div>').join('') +
    GW.wd.map(w => '<div class="li"><span>Withdrawal · ' + gwLabel(w.asset) + ' <small class="muted">' + new Date(w.at).toLocaleString('en-GB') + ' · to ' + esc(w.address.slice(0, 6)) + '…' + esc(w.address.slice(-4)) + (w.txid ? ' · ' + txLink(w.network, w.txid, w.asset) : '') + (w.reason ? ' · ' + esc(w.reason) : '') + '</small></span><b>' + usdt(w.amount).replace('USDT', gwTok(w.asset)) + ' <small class="dst ' + (w.status === 'paid' ? 'approved' : w.status) + '">' + WD_ST[w.status] + '</small></b></div>').join('');
}
let gwWdA = null;
const wdAssets = () => GW.assets.filter(a => a.wd);
function wdFormHtml() {
  const as = wdAssets(); if (!gwWdA || !as.find(a => a.code === gwWdA)) gwWdA = (as[0] || {}).code;
  const a = gwA(gwWdA) || { wd_fee: GW.fee, chain: 'tron', code: 'usdt_trc20' }, fee = +a.wd_fee, ch = GW_CH[a.chain];
  const lc = liveCur(), fx = lcFx(), maxU = Math.max(0, Math.floor((liveBal() / fx - fee) * 100) / 100), pend = GW.wd.find(w => w.status === 'pending'), test = isTest(GW.net);
  if (GW.kyc !== 'approved') return '<div class="kyc-st ' + (GW.kyc === 'pending' ? 'wait' : 'bad') + '"><b>' + (GW.kyc === 'pending' ? 'Identity check in progress' : 'Verify your identity first') + '</b><span>' + (GW.kyc === 'pending' ? 'You can withdraw as soon as our team approves your documents.' : 'Withdrawals need a verified identity. It takes a few minutes to send your document.') + '</span></div>' + (GW.kyc === 'pending' ? '' : '<button class="btnp" id="wdKyc">Verify identity</button>');
  if (pend) return '<div class="kyc-st wait"><b>Withdrawal #' + pend.id + ' is waiting</b><span>' + usdt(pend.amount).replace('USDT', gwTok(pend.asset)) + ' · ' + gwLabel(pend.asset).replace(/^\S+ /, '') + ' to ' + esc(pend.address) + '. Our team sends it, usually within 24 hours. You can request the next one after it is paid.</span></div>';
  return (test ? '<div class="depdemo">TEST NETWORK — payouts are test coins on ' + ch[1] + '.</div>' : '') +
    '<div class="gwnets">' + as.map(x => '<button data-wa="' + x.code + '"' + (x.code === gwWdA ? ' class="on"' : '') + '>' + gwLabel(x.code) + '</button>').join('') + '</div>' +
    '<div class="li"><span>Live balance</span><b>' + money(liveBal(), lc) + '</b></div><div class="li"><span>You can withdraw up to</span><b>' + usdt(maxU, a) + '</b></div>' +
    '<label class="ofld"><span>Your ' + tok(a) + ' address (' + ch[0] + ')</span><input id="wdAd" maxlength="' + (a.chain === 'tron' ? 34 : 42) + '" autocomplete="off" spellcheck="false" placeholder="' + ch[2] + '…"></label>' +
    '<label class="ofld"><span>Amount (' + tok(a) + ')</span><input id="wdAm" inputmode="decimal" placeholder="Min. ' + GW.min_wd + '"></label>' +
    '<div class="li"><span>Network fee</span><b>' + usdt(fee, a) + '</b></div><div class="li"><span>Taken from Live balance</span><b id="wdTot">—</b></div>' +
    '<p class="mnote">Check the address and network carefully. A payment sent to a wrong address cannot be returned. Close your open Live trades first.</p>' +
    '<button class="btnp" id="wdGo">Request withdrawal</button><div class="kyc-err" id="wdE"></div>';
}
function wdFormBind(redraw) {
  if ($('#wdKyc')) $('#wdKyc').onclick = () => { if (isDesk()) closeAccount(); openKyc(); };
  document.querySelectorAll('[data-wa]').forEach(b => b.onclick = () => { gwWdA = b.dataset.wa; redraw(); });
  if (!$('#wdGo')) return;
  const a = gwA(gwWdA), fee = +a.wd_fee, lc = liveCur(), fx = lcFx();
  $('#wdAm').oninput = () => { const v = parseAmt($('#wdAm').value); $('#wdTot').textContent = v > 0 ? money((v + fee) * fx, lc) : '—'; };
  $('#wdGo').onclick = async () => {
    const ad = $('#wdAd').value.trim(), am = Math.round(parseAmt($('#wdAm').value) * 100) / 100, E = $('#wdE'); E.textContent = '';
    if (a.chain === 'tron' ? !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(ad) : !/^0x[0-9a-fA-F]{40}$/.test(ad)) return E.textContent = a.chain === 'tron' ? 'Enter a TRON (TRC-20) address: 34 characters starting with T.' : 'Enter a ' + GW_CH[a.chain][0] + ' address: 42 characters starting with 0x.';
    if (!(am >= GW.min_wd)) return E.textContent = 'Minimum withdrawal is ' + GW.min_wd + ' ' + tok(a) + '.';
    if ($('#wdGo').disabled) return;
    $('#wdGo').disabled = true; $('#wdGo').textContent = 'Sending…';
    const r = await BXS.fn('bx-gw', { a: 'withdraw', tok: session.token, asset: a.code, address: ad, amount: am });
    $('#wdGo').disabled = false; $('#wdGo').textContent = 'Request withdrawal';
    if (!r.ok) { if (r.code === 'kyc') GW.kyc = 'none'; return E.textContent = r.net ? 'Check your internet and try again.' : r.error; }
    note('Withdrawal requested', usdt(am, a) + ' to ' + ad.slice(0, 6) + '…' + ad.slice(-4)); toast('Withdrawal requested', usdt(am, a) + ' · our team will send it soon', 'win');
    await srvSync(); await gwCheck(); redraw();
  };
}
function openWdSheet() {
  openSheet('Withdrawal · Crypto', wdFormHtml() + gwHistHtml(), 'more'); wdFormBind(openWdSheet);
}
function acWithdrawalGw(b) {
  b.innerHTML = '<div class="acgrid g2">' + acCard('Withdraw crypto', wdFormHtml()) + acCard('How it works', '<ol class="depsteps"><li>Withdrawals are paid in <b>USDT or USDC</b> to your own wallet on the network you choose: ' + wdAssets().map(a => gwLabel(a.code)).join(', ') + '.</li><li>Your identity must be verified.</li><li>The amount plus the network fee is taken from your Live balance right away.</li><li>Our team sends it, usually within 24 hours. If it is rejected, the money comes back to your Live balance.</li></ol>') + '</div>' +
    acCard('Crypto history', GW.wd.length || GW.dep.length ? gwHistHtml(true) : '<p class="acempty">No withdrawals</p>');
  wdFormBind(() => { if (acOpen() && acTab === 'withdrawal') acWithdrawalGw(b); });
}

// ---------- account page (desktop): Withdrawal · Payments · Trades · My account · Analytics ----------
const AC_TABS = [['withdrawal', 'Withdrawal'], ['payments', 'Payments'], ['trades', 'Trades'], ['account', 'My account'], ['analytics', 'Analytics']];
let acTab = 'account', acFilt = 'all';
const dtf = t => new Date(t).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
function openAccount(tab) {
  if (!isDesk()) return ({ withdrawal: () => $('#wdrBtn').onclick(), payments: openPayments, trades: openTradesPage, account: () => openProfile(), analytics: openAnalytics })[tab || 'account']();
  closeAll(); closeModal(); $('#sheet').hidden = true;
  acTab = tab || acTab; let pg = $('#acPage');
  if (!pg) { pg = document.createElement('section'); pg.id = 'acPage'; pg.className = 'acpage'; document.body.appendChild(pg); }
  pg.hidden = false;
  pg.innerHTML = '<div class="ach"><nav class="actabs">' + AC_TABS.map(([k, l]) => '<button data-ac="' + k + '" class="' + (k === acTab ? 'on' : '') + '">' + tr(l) + '</button>').join('') + '</nav><button class="x" id="acX" aria-label="Close">✕</button></div><div class="acb" id="acBody"></div>';
  pg.querySelector('.actabs').onclick = e => { const b = e.target.closest('[data-ac]'); if (b) openAccount(b.dataset.ac); };
  $('#acX').onclick = closeAccount;
  setNav(acTab === 'account' ? 'profile' : 'more');
  const body = $('#acBody');
  ({ withdrawal: acWithdrawal, payments: acPayments, trades: openTradesPage, account: acMine, analytics: openAnalytics })[acTab](body);
}
function closeAccount() { const pg = $('#acPage'); if (pg) pg.hidden = true; setNav('trade'); }
const acOpen = () => { const pg = $('#acPage'); return pg && !pg.hidden; };
function acCard(title, html, cls) { return '<div class="acard ' + (cls || '') + '">' + (title ? '<h4>' + title + '</h4>' : '') + html + '</div>'; }
function acWithdrawal(b) {
  if (!GW.loaded) { b.innerHTML = SKR(3); return gwCheck().then(() => { if (acOpen() && acTab === 'withdrawal') acWithdrawal(b); }); }
  if (GW.on) return acWithdrawalGw(b);
  const demo = st.acct === 'demo' ? st.balance : st.other.balance, live = st.acct === 'live' ? st.balance : st.other.balance;
  b.innerHTML = '<div class="acgrid g3">' +
    acCard('Account balance', '<div class="kv"><span>Demo account</span><b>' + money(demo, st.acct === 'demo' ? st.cur : st.other.cur) + '</b></div><div class="kv"><span>Live account</span><b>' + money(live || 0, st.acct === 'live' ? st.cur : st.other.cur) + '</b></div><div class="kv"><span>Available to withdraw</span><b>' + money(0) + '</b></div>') +
    acCard('Withdrawal', '<p class="acnote">Withdrawals are not available right now. Please try again later or contact support.</p><label class="ofld"><span>Amount</span><input disabled placeholder="Not available"></label><button class="btnp" disabled>Withdraw</button>') +
    acCard('Withdrawal history', '<table class="actbl"><thead><tr><th>Date</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead><tbody><tr><td colspan="4" class="acempty">No withdrawals</td></tr></tbody></table>') + '</div>';
}
async function acPayments(b) {
  const draw = () => { b.innerHTML = '<div class="acrow"><button class="btnp sm" id="acDep">+ Deposit</button></div>' + acCard('Payments', payHtml()); $('#acDep').onclick = () => { closeAccount(); openDeposit(); }; payBind(b, () => { if (acOpen() && acTab === 'payments') draw(); }); };
  draw(); await Promise.all([payLoad(), gwCheck()]); if (acOpen() && acTab === 'payments') draw();
}
function acTrades(b) {
  const all = st.trades.filter(t => t.status !== 'open'), open = st.trades.filter(t => t.status === 'open');
  const list = acFilt === 'open' ? open : acFilt === 'win' ? all.filter(t => t.status === 'win') : acFilt === 'loss' ? all.filter(t => t.status === 'loss') : open.concat(all);
  const F = [['all', 'All'], ['open', 'Open'], ['win', 'Profit'], ['loss', 'Loss']];
  let day = '', rows = '';
  list.slice(0, 300).forEach(t => {
    const p = P[t.pair] || { name: t.pair, dp: 5, ico: ['#888', '?'] }, c = t.cur || st.cur;
    const d = new Date(t.openT).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    if (d !== day) { day = d; rows += '<tr class="dayr"><td colspan="8">' + d + '</td></tr>'; }
    const res = t.status === 'open' ? '<span class="muted">open</span>' : t.status === 'win' ? '<b class="up">+' + money(t.profit, c) + '</b>' : t.status === 'tie' ? '<b>' + money(0, c) + '</b>' : '<b class="dn">' + money(t.profit, c) + '</b>';
    rows += '<tr><td><span class="acpair">' + ico(p, 18) + esc(p.name) + '</span></td><td><span class="dirp ' + (t.dir === 'up' ? 'up' : 'dn') + '">' + (t.dir === 'up' ? '▲ Buy' : '▼ Sell') + '</span></td><td class="r">' + money(t.amt, c) + '</td><td class="r">' + fmtP(t.open, p.dp) + '</td><td class="r">' + (t.close != null ? fmtP(t.close, p.dp) : '—') + '</td><td>' + dtf(t.openT) + '</td><td>' + hms((t.closeT - t.openT) / 1000) + '</td><td class="r">' + res + '</td></tr>';
  });
  b.innerHTML = '<div class="acrow"><div class="seg" id="acF">' + F.map(([k, l]) => '<button data-f="' + k + '" class="' + (k === acFilt ? 'on' : '') + '">' + l + '</button>').join('') + '</div><span class="muted">' + list.length + ' trades · ' + (isLive() ? 'Live' : 'Demo') + ' account</span></div>' +
    acCard('', '<table class="actbl tr"><thead><tr><th>Asset</th><th>Direction</th><th class="r">Amount</th><th class="r">Open price</th><th class="r">Close price</th><th>Opened</th><th>Duration</th><th class="r">Result</th></tr></thead><tbody>' + (rows || '<tr><td colspan="8" class="acempty">No trades</td></tr>') + '</tbody></table>');
  $('#acF').onclick = e => { const x = e.target.closest('[data-f]'); if (x) { acFilt = x.dataset.f; acTrades(b); } };
}
function acMine(b) { openProfile(b); }
// charts: one hue per job — blue = profit line, green/red = win/loss, categorical slots for instruments
const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'], OTHER = '#9AA1B4';
function acAnalytics(b) {
  const s = stats(), done = s.done.slice().sort((a, c) => a.closeT - c.closeT);
  const turnover = done.reduce((x, t) => x + t.amt, 0), maxTrade = done.reduce((x, t) => Math.max(x, t.amt), 0), maxProfit = done.reduce((x, t) => Math.max(x, t.profit || 0), 0);
  const avg = done.length ? turnover / done.length : 0;
  const ring = (pc, col) => '<svg viewBox="0 0 44 44" class="ring"><circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-width="5"/><circle cx="22" cy="22" r="18" fill="none" stroke="' + col + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (pc / 100 * 113.1).toFixed(1) + ' 113.1" transform="rotate(-90 22 22)"/><text x="22" y="26" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">' + pc + '%</text></svg>';
  const tile = (v, l, cls) => '<div class="tile"><b class="' + (cls || '') + '">' + v + '</b><span>' + l + '</span></div>';
  // last 30 days: cumulative profit + share of profitable trades per day
  const D = 30, days = []; const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  for (let i = D - 1; i >= 0; i--) { const a = d0.getTime() - i * 864e5, e = a + 864e5, ts = done.filter(t => t.closeT >= a && t.closeT < e); days.push({ a, n: ts.length, w: ts.filter(t => t.status === 'win').length, pl: ts.reduce((x, t) => x + (t.profit || 0), 0) }); }
  let cum = 0; days.forEach(d => { cum += d.pl; d.cum = cum; });
  const W = 620, H = 180, P0 = 54, lo = Math.min(0, ...days.map(d => d.cum)), hi = Math.max(1, ...days.map(d => d.cum));
  const X = i => P0 + i * (W - P0 - 8) / (D - 1), Y = v => 10 + (hi - v) / (hi - lo || 1) * (H - 34);
  const dl = a => new Date(a).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const line = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="acsvg"><line x1="' + P0 + '" x2="' + (W - 8) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" class="ax"/>' +
    (hi > 1 ? '<text x="' + (P0 - 6) + '" y="' + (Y(hi) + 4) + '" text-anchor="end" class="tk">' + money0(hi) + '</text>' : '') + (lo < 0 ? '<text x="' + (P0 - 6) + '" y="' + (Y(lo) + 4) + '" text-anchor="end" class="tk">−' + money0(-lo) + '</text>' : '') + '<text x="' + (P0 - 6) + '" y="' + (Y(0) + 4) + '" text-anchor="end" class="tk">0</text>' +
    '<polyline fill="none" stroke="' + SERIES[0] + '" stroke-width="2" stroke-linejoin="round" points="' + days.map((d, i) => X(i).toFixed(1) + ',' + Y(d.cum).toFixed(1)).join(' ') + '"/>' +
    days.map((d, i) => '<g class="hv"><rect x="' + (X(i) - 9) + '" y="0" width="18" height="' + (H - 20) + '" fill="transparent"/><circle cx="' + X(i) + '" cy="' + Y(d.cum) + '" r="4" fill="' + SERIES[0] + '"/><title>' + dl(d.a) + ': ' + (d.pl >= 0 ? '+' : '') + money(d.pl) + ' (total ' + money(d.cum) + ')</title></g>').join('') +
    [0, 10, 20, 29].map(i => '<text x="' + X(i) + '" y="' + (H - 4) + '" text-anchor="middle" class="tk">' + dl(days[i].a) + '</text>').join('') + '</svg>';
  const bw = (W - P0 - 8) / D - 4;
  const bars = '<svg viewBox="0 0 ' + W + ' 150" class="acsvg"><line x1="' + P0 + '" x2="' + (W - 8) + '" y1="126" y2="126" class="ax"/><text x="' + (P0 - 6) + '" y="22" text-anchor="end" class="tk">100%</text><text x="' + (P0 - 6) + '" y="130" text-anchor="end" class="tk">0</text>' +
    days.map((d, i) => { const pc = d.n ? d.w / d.n : 0, h = pc * 108, x = P0 + 2 + i * (W - P0 - 8) / D; return '<g class="hv"><rect x="' + x + '" y="10" width="' + bw + '" height="116" fill="transparent"/>' + (d.n ? '<rect x="' + x + '" y="' + (126 - Math.max(2, h)) + '" width="' + bw + '" height="' + Math.max(2, h) + '" rx="3" fill="' + (pc >= .5 ? '#19B35A' : '#E5483B') + '"/>' : '') + '<title>' + dl(d.a) + ': ' + (d.n ? Math.round(pc * 100) + '% profitable (' + d.w + ' of ' + d.n + ')' : 'no trades') + '</title></g>'; }).join('') +
    [0, 10, 20, 29].map(i => '<text x="' + (P0 + 2 + i * (W - P0 - 8) / D + bw / 2) + '" y="146" text-anchor="middle" class="tk">' + dl(days[i].a) + '</text>').join('') + '</svg>';
  // top instruments by number of trades (5 + other)
  const ent = Object.entries(s.byPair).sort((a, c) => c[1].n - a[1].n), top = ent.slice(0, 5), rest = ent.slice(5).reduce((x, e) => x + e[1].n, 0);
  const parts = top.map(([id, v], i) => ({ l: (P[id] || {}).name || id, n: v.n, pl: v.pl, c: SERIES[i] })).concat(rest ? [{ l: 'Other', n: rest, pl: ent.slice(5).reduce((x, e) => x + e[1].pl, 0), c: OTHER }] : []);
  const tot = parts.reduce((x, p) => x + p.n, 0); let ang = -Math.PI / 2;
  const arc = p => { const a0 = ang, a1 = ang + p.n / tot * Math.PI * 2 - (parts.length > 1 ? .03 : 0); ang += p.n / tot * Math.PI * 2; const r = 46, r2 = 28, L = a1 - a0 > Math.PI ? 1 : 0; const pt = (r, a) => (60 + r * Math.cos(a)).toFixed(2) + ' ' + (60 + r * Math.sin(a)).toFixed(2);
    return parts.length === 1 ? '<circle cx="60" cy="60" r="37" fill="none" stroke="' + p.c + '" stroke-width="18"><title>' + esc(p.l) + ': ' + p.n + '</title></circle>' : '<path d="M' + pt(r, a0) + 'A' + r + ' ' + r + ' 0 ' + L + ' 1 ' + pt(r, a1) + 'L' + pt(r2, a1) + 'A' + r2 + ' ' + r2 + ' 0 ' + L + ' 0 ' + pt(r2, a0) + 'Z" fill="' + p.c + '"><title>' + esc(p.l) + ': ' + p.n + ' trades</title></path>'; };
  const donut = tot ? '<div class="donut"><svg viewBox="0 0 120 120">' + parts.map(arc).join('') + '<text x="60" y="58" text-anchor="middle" font-size="16" font-weight="800" fill="currentColor">' + tot + '</text><text x="60" y="72" text-anchor="middle" font-size="8" fill="currentColor" opacity=".6">trades</text></svg><div class="lg">' + parts.map(p => '<div><i style="background:' + p.c + '"></i><span>' + esc(p.l) + '</span><b>' + Math.round(p.n / tot * 100) + '%</b><em class="' + (p.pl >= 0 ? 'up' : 'dn') + '">' + money(p.pl) + '</em></div>').join('') + '</div></div>' : '<p class="acempty">No trades yet</p>';
  const ups = done.filter(t => t.dir === 'up'), dns = done.filter(t => t.dir !== 'up');
  const dirRow = (l, a, col) => { const w = a.filter(t => t.status === 'win').length, pc = a.length ? Math.round(w / a.length * 100) : 0; return '<div class="dirr"><span>' + l + '</span><div class="hbar"><i style="width:' + (done.length ? a.length / done.length * 100 : 0) + '%;background:' + col + '"></i></div><b>' + a.length + '</b><small>' + pc + '% won</small></div>'; };
  b.innerHTML = '<div class="acrow"><span class="muted">' + (isLive() ? 'Live' : 'Demo') + ' account · ' + st.cur + '</span></div>' +
    acCard('General data', '<div class="tiles"><div class="tile rg">' + ring(s.rate, '#19B35A') + '<span>Profitable trades</span></div>' + tile(s.done.length, 'Trades') + tile(money(s.pl), 'Net profit', s.pl >= 0 ? 'up' : 'dn') + tile(money(turnover), 'Turnover') + tile(money(avg), 'Average trade') + tile(money(maxTrade), 'Biggest trade') + tile(money(maxProfit), 'Best profit', 'up') + tile(s.wins + ' / ' + s.losses, 'Wins / losses') + tile(s.best, 'Best win streak') + '</div>') +
    '<div class="acgrid g2">' + acCard('Profit, last 30 days', line) + acCard('Profitable trades per day', bars) + '</div>' +
    '<div class="acgrid g2">' + acCard('Top instruments', donut) + acCard('Buy vs Sell', dirRow('Buy ▲', ups, '#19B35A') + dirRow('Sell ▼', dns, '#E5483B') + '<p class="acnote">Share of your trades in each direction, and how many of them closed in profit.</p>') + '</div>';
}
async function openTop() {
  const seq = openTop.seq = (openTop.seq || 0) + 1;
  openSheet('Leaderboard', SKR(6), 'more'); $('#sheet').dataset.k = 'top';
  const live = () => seq === openTop.seq && !$('#sheet').hidden && $('#sheet').dataset.k === 'top';
  if (openTop.last) drawTop(openTop.last); // last result at once, fresh one follows
  const r = await BXS.rpc('bx_top', { tok: session.token });
  if (!live()) return;
  if (r.ok) openTop.last = r; else if (openTop.last) return;
  const op = $('#sheetBody .lb-det:not([hidden])'), keep = op && op.dataset.d, sc = $('#sheetBody').scrollTop;
  drawTop(r);
  if (keep) { const el = $('#sheetBody .lb-row[data-r="' + keep + '"]'); if (el) el.click(); }
  $('#sheetBody').scrollTop = sc;
}
function drawTop(r) {
  if (!r.ok) { $('#sheetBody').innerHTML = '<p class="empty">' + esc(r.error || 'Could not load the leaderboard') + '</p>'; return; }
  const usd = v => (v < 0 ? '−' : '') + '$' + Math.abs(+v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sgn = v => (+v > 0 ? '+' : '') + usd(v);
  const ini = n => esc(String(n || '?').trim().charAt(0).toUpperCase());
  const flag = cc => /^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(...[...cc].map(c => 127397 + c.charCodeAt(0))) : '';
  const hue = n => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const okAv = a => typeof a === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a);
  const av = (n, cc, pic) => '<span class="lb-av' + (okAv(pic) ? ' pic' : '') + '" style="--h:' + hue(n) + '">' + (okAv(pic) ? '<img src="' + pic + '" alt="">' : ini(n)) + (flag(cc) ? '<i class="lb-fl">' + flag(cc) + '</i>' : '') + '</span>';
  const left = () => { const k = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })); const s0 = 86400 - (k.getHours() * 3600 + k.getMinutes() * 60 + k.getSeconds()); return String(Math.floor(s0 / 3600)).padStart(2, '0') + 'h ' + String(Math.floor(s0 % 3600 / 60)).padStart(2, '0') + 'm'; };
  const myName = me.nick || ('Trader ' + String(me.id || session.id || '').slice(-4));
  const myPic = (st.profile || {}).avatar;
  const mine = r.me, L = r.list || [], cut = +r.cut || 0;
  const td = (r.today || {}).live || { pl: 0, n: 0 }, tpl = +td.pl || 0;
  let goal, pct;
  if (mine && mine.r === 1) { goal = 'You are #1 today. Keep it up!'; pct = 100; }
  else if (mine && mine.next != null) { const need = Math.max(0.01, +mine.next - +mine.profit + 0.01); goal = usd(need) + ' more to reach <b>#' + (mine.r - 1) + '</b>'; pct = Math.max(4, Math.min(100, +mine.profit / +mine.next * 100)); }
  else if (tpl < 0) { goal = 'Today you are at ' + usd(tpl) + '. Resets at 00:00 IST'; pct = 2; }
  else if (cut) { goal = 'Make ' + usd(cut + 0.01) + ' profit today to enter the top 20'; pct = 4; }
  else { goal = 'Close a profitable trade today to get ranked'; pct = 4; }
  const det = x => '<div class="lb-det" data-d="' + x.r + '" hidden><div><b>' + x.n + '</b><small>Trades</small></div><div><b>' + x.w + '</b><small>Profitable</small></div><div><b>' + (x.n ? Math.round(x.w / x.n * 100) : 0) + '%</b><small>Win rate</small></div><div><b>' + usd(x.avg) + '</b><small>Avg profit</small></div><div><b>' + usd(x.min) + '</b><small>Min trade</small></div><div><b>' + usd(x.max) + '</b><small>Max trade</small></div></div>';
  const row = x => '<div class="lb-row' + (x.r <= 3 ? ' p' + x.r : '') + (x.me ? ' me' : '') + '" data-r="' + x.r + '"><span class="lb-rk">' + x.r + '</span>' + av(x.name, x.cc, x.av) + '<span class="lb-nm">' + esc(x.name) + (x.me ? ' <em>you</em>' : '') + '</span><b class="lb-pl">+' + usd(x.profit) + '</b></div>' + det(x);
  $('#sheetBody').innerHTML = '<div class="lb">' +
    '<div class="lb-hero"><div><small>Today\'s ranking</small><b>Top traders</b></div><span class="lb-clock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2.5h6"/></svg>' + left() + '</span></div>' +
    '<div class="lb-mine">' + av(myName, mine && mine.cc, myPic) + '<div class="lb-mt"><b>' + esc(myName) + '</b><small>' + goal + '</small></div><div class="lb-mr"><span class="lb-pos">' + (mine ? '#' + mine.r : '—') + '</span><b class="lb-pl ' + (tpl < 0 ? 'neg' : tpl > 0 ? '' : 'zero') + '" title="Today\'s result on your live account">' + sgn(tpl) + '</b><small class="lb-tdl">Today · live</small></div><div class="lb-bar' + (tpl < 0 ? ' neg' : '') + '"><i style="width:' + pct + '%"></i></div></div>' +
    (L.length ? '<div class="lb-list">' + L.map(row).join('') + '</div>' : '<p class="empty sm">No closed trades in profit today yet. Be the first on the board.</p>') +
    '<details class="lb-how"><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>How does this ranking work?</summary><p>Traders are ranked by total profit from live-account trades closed today (India time). Only traders in profit appear, and the top 20 are shown. Everything resets every night at 00:00 IST. Your own card shows today\'s result even when it is a loss. Tap a trader to see their stats for today.</p></details>' +
    '</div>';
  const SB = $('#sheetBody');
  SB.querySelectorAll('.lb-row').forEach(el => el.onclick = () => { const d = SB.querySelector('[data-d="' + el.dataset.r + '"]'); if (!d) return; const open = d.hidden; SB.querySelectorAll('.lb-det').forEach(x => { x.hidden = true; }); SB.querySelectorAll('.lb-row').forEach(x => x.classList.remove('open')); d.hidden = !open; el.classList.toggle('open', open); });
}
function openSignals() {
  const p = P[st.pair]; const s = window.BXI.summary(base);
  if (!s) return openSheet('Signals', '<p class="empty">Not enough chart data yet for ' + esc(p.name) + '. Wait a moment and open again.</p>', 'more');
  const verdict = s.score >= 5 ? ['Strong buy', 'up'] : s.score >= 2 ? ['Buy', 'up'] : s.score <= -5 ? ['Strong sell', 'dn'] : s.score <= -2 ? ['Sell', 'dn'] : ['Neutral', ''];
  const ang = Math.max(-1, Math.min(1, s.score / s.rows.length)) * 80;
  openSheet('Signals', '<div class="card center"><div class="mpair">' + ico(p, 24) + '<b>' + esc(p.name) + ' · ' + tfLabel(st.tf) + '</b></div>' +
    '<svg viewBox="0 0 200 110" class="gauge"><path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="14"/><path d="M20 100a80 80 0 0 1 50-74" fill="none" stroke="#E5483B" stroke-width="14"/><path d="M130 26a80 80 0 0 1 50 74" fill="none" stroke="#19B35A" stroke-width="14"/><line x1="100" y1="100" x2="100" y2="34" stroke="currentColor" stroke-width="4" stroke-linecap="round" transform="rotate(' + ang + ' 100 100)"/><circle cx="100" cy="100" r="6" fill="currentColor"/></svg>' +
    '<h3 class="' + verdict[1] + '">' + verdict[0] + '</h3><small class="muted">Buy ' + s.buy + ' · Neutral ' + s.neutral + ' · Sell ' + s.sell + '</small></div>' +
    s.rows.map(r => '<div class="li"><span>' + r.name + '</span><small class="muted">' + (r.val == null ? '' : Math.abs(r.val) < 10 ? r.val.toFixed(p.dp > 3 ? 4 : 2) : r.val.toFixed(2)) + '</small><b class="' + (r.sig > 0 ? 'up' : r.sig < 0 ? 'dn' : '') + '">' + (r.sig > 0 ? 'Buy' : r.sig < 0 ? 'Sell' : 'Neutral') + '</b></div>').join('') +
    '<div class="sigb"><button class="sell" id="sgSell"><span>Sell</span></button><button class="buy" id="sgBuy"><span>Buy</span></button></div><p class="mnote">Uses your current time (' + esc($('#timeBtn').textContent) + ') and investment (' + money(curAmt()) + ').</p>' +
    '<p class="risk-note">Automatic summary of common indicators on the current chart. It is not advice and is often wrong in fast markets.</p>', 'more');
  $('#sgBuy').onclick = () => place('up', true); $('#sgSell').onclick = () => place('down', true);
}
const TZC = { '-12': 'Baker Island', '-11': 'Pago Pago, Niue', '-10': 'Honolulu, Tahiti', '-9.5': 'Marquesas Islands', '-9': 'Anchorage', '-8': 'Los Angeles, Vancouver', '-7': 'Denver, Phoenix', '-6': 'Mexico City, Chicago', '-5': 'New York, Toronto, Bogotá', '-4': 'Santiago, Caracas, Halifax', '-3.5': 'St. John’s', '-3': 'São Paulo, Buenos Aires', '-2': 'South Georgia', '-1': 'Azores, Cape Verde', '0': 'London, Lisbon, Accra', '1': 'Paris, Berlin, Lagos', '2': 'Cairo, Athens, Johannesburg', '3': 'Istanbul, Moscow, Nairobi, Riyadh', '3.5': 'Tehran', '4': 'Dubai, Baku', '4.5': 'Kabul', '5': 'Karachi, Tashkent', '5.5': 'Colombo', '5.75': 'Kathmandu', '6': 'Dhaka, Almaty', '6.5': 'Yangon', '7': 'Bangkok, Jakarta, Hanoi', '8': 'Singapore, Hong Kong, Manila', '8.75': 'Eucla', '9': 'Tokyo, Seoul', '9.5': 'Adelaide, Darwin', '10': 'Sydney, Vladivostok', '10.5': 'Lord Howe Island', '11': 'Nouméa, Solomon Islands', '12': 'Auckland, Fiji', '12.75': 'Chatham Islands', '13': 'Samoa, Tonga', '14': 'Kiritimati' };
const TZS = [-12, -11, -10, -9.5, -9, -8, -7, -6, -5, -4, -3.5, -3, -2, -1, 0, 1, 2, 3, 3.5, 4, 4.5, 5, 5.5, 5.75, 6, 6.5, 7, 8, 8.75, 9, 9.5, 10, 10.5, 11, 12, 12.75, 13, 14];
const tzLabel = h => { const sg = h < 0 ? '-' : '+', a = Math.abs(h); return 'UTC' + sg + String(Math.floor(a)).padStart(2, '0') + ':' + String(Math.round(a % 1 * 60)).padStart(2, '0'); };
const UPC = ['#2BD62B', '#19B35A', '#00BFFF', '#6FFFE9', '#FFFFFF'], DNC = ['#FF5E4D', '#E5483B', '#FFC34D', '#E06CFF', '#000000'];
function openSettings() {
  const autoH = -new Date().getTimezoneOffset() / 60;
  const tw = (id, on, label, sub) => '<label class="st-row"><span class="st-t"><b>' + label + '</b><small>' + sub + '</small></span><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><span class="tg"><i></i></span></label>';
  const sw = (k, arr, cur) => '<div class="st-sw">' + arr.map(c => '<button data-' + k + '="' + c + '" style="--c:' + c + '" class="' + (c.toLowerCase() === (cur || '').toLowerCase() ? 'on' : '') + '" aria-label="' + c + '"></button>').join('') + '<label class="st-cust" title="Custom colour"><input type="color" data-' + k + 'c value="' + cur + '"><span>+</span></label></div>';
  const tone = (k, ic, n, sub) => '<button class="st-tone t-' + k + (st.tone === k ? ' on' : '') + '" data-tone="' + k + '"><span class="st-prev"><i></i><i></i><i></i></span><span class="st-tt">' + ic + '<b>' + n + '</b><small>' + sub + '</small></span><span class="st-rad"></span></button>';
  openSheet('Settings',
    '<div class="st-sec"><h4>General</h4><div class="st-card">' +
      '<button type="button" class="st-sel" id="sLangB"><span class="st-ic">🌐</span><span class="st-t"><b>Language</b></span><span class="st-lv notranslate" translate="no">' + (window.BXI ? '<img src="' + BXI.flag(BXI.cur) + '" alt="" style="width:20px;height:20px;border-radius:50%;vertical-align:-5px;margin-right:6px">' + BXI.name(BXI.cur) : 'English') + ' ›</span></button>' +
      '<div class="st-sel st-tzrow"><span class="st-ic">🕒</span><span class="st-t"><b>Timezone</b></span><button type="button" class="tzb" id="sTzB"><span>' + (st.tz == null ? 'Auto · ' + tzLabel(autoH) : tzLabel(st.tz / 60)) + '</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button></div>' +
      '<div class="tzp" id="sTzP" hidden><div class="tzs"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="sTzQ" placeholder="Search city or UTC offset" autocomplete="off"></div><div class="tzl" id="sTzL">' +
        [['auto', 'Auto · ' + tzLabel(autoH), 'Uses your device time']].concat(TZS.map(h => [String(h * 60), tzLabel(h), TZC[String(h)] || ''])).map(([v, l, c]) => '<button type="button" data-tz="' + v + '" class="' + ((v === 'auto' ? st.tz == null : st.tz === +v) ? 'on' : '') + '"><span><b>' + l + '</b><small>' + esc(c) + '</small></span><i></i></button>').join('') + '</div></div>' +
      '<div class="st-sel"><span class="st-ic">💱</span><span class="st-t"><b>Account currency</b></span><button class="chip" id="sCur">' + st.cur + ' · CHANGE</button></div>' +
    '</div></div>' +
    '<div class="st-sec"><h4>Template</h4><div class="st-tones">' + tone('light', '☀️', 'Light', 'Bright and clean') + tone('twilight', '🌆', 'Twilight', 'Soft navy dark') + tone('night', '🌙', 'Full Night', 'Pure black, easy on eyes') + '</div></div>' +
    '<div class="st-sec"><h4>Platform</h4><div class="st-card">' +
      '<div class="st-row"><span class="st-t"><b>Grid opacity</b><small>How strong the chart grid lines are</small></span><div class="st-step"><button id="gMinus" aria-label="Less">−</button><b id="gVal">' + st.gridOp + '</b><button id="gPlus" aria-label="More">+</button></div></div>' +
      tw('sAuto', st.autoScroll, 'Auto-scrolling', 'Chart follows the newest candle') +
      tw('sOne', st.oneClick, '1-click trade', 'Open trades without confirmation') +
      tw('sPerf', st.perf, 'Performance mode', 'Lighter chart updates for slow phones') +
      tw('sShort', st.shortLbl, 'Short order label', 'Show only the amount on the chart') +
      tw('sHide', st.hideRes, 'Hide trade results', 'No result pop-up when a trade closes') +
      tw('sSig', st.sigSkip, 'Skip confirmation for signal trades', 'Place trades from Signals instantly') +
      tw('sSound', st.sound, 'Sounds', 'Beep when a trade opens and closes') +
      tw('sNotes', st.tnotes, 'Trade pop-ups', 'Show a message for each trade') +
    '</div></div>' +
    '<div class="st-sec"><h4>Candle colours</h4><div class="st-card">' +
      '<div class="st-cl"><span class="st-dot" style="background:' + st.upC + '"></span><b>Up trend</b></div>' + sw('up', UPC, st.upC) +
      '<div class="st-cl"><span class="st-dot" style="background:' + st.dnC + '"></span><b>Down trend</b></div>' + sw('dn', DNC, st.dnC) +
      '<div class="st-mini"><svg viewBox="0 0 120 40" width="100%" height="40">' + [[6, 22, 14, 30, 1], [20, 14, 24, 32, 0], [34, 10, 18, 26, 1], [48, 16, 20, 34, 0], [62, 8, 12, 22, 1], [76, 6, 16, 24, 1], [90, 12, 18, 30, 0], [104, 4, 10, 20, 1]].map(([x, h, b1, b2, u]) => '<line x1="' + (x + 4) + '" y1="' + (h - 2) + '" x2="' + (x + 4) + '" y2="' + (b2 + 4) + '" stroke="' + (u ? st.upC : st.dnC) + '" stroke-width="1.5"/><rect x="' + x + '" y="' + h + '" width="8" height="' + (b2 - h) + '" rx="1" fill="' + (u ? st.upC : st.dnC) + '"/>').join('') + '</svg></div>' +
      '<button class="lnk2" id="sColReset">RESET COLOURS</button>' +
    '</div></div>' +
    '<div class="st-sec"><h4>Chart background</h4><label class="st-bg' + (bgImg ? ' has' : '') + '"' + (bgImg ? ' style="background-image:url(\'' + bgImg + '\')"' : '') + '><input type="file" id="sBg" accept="image/*" hidden><span class="st-bgi"><svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="4" width="20" height="16" rx="3" opacity=".25"/><path d="M4 18l5-6 4 4 3-3 4 5z"/><circle cx="16.5" cy="8.5" r="2"/></svg><b>' + (bgImg ? 'Change picture' : 'Choose picture') + '</b><small>Max size — 2 MB</small></span></label>' + (bgImg ? '<button class="lnk2 red" id="sBgDel">REMOVE PICTURE</button>' : '') + '</div>', 'more');
  $('#sheet').classList.add('setp');
  const B = (id, k, after) => { $('#' + id).onchange = e => { st[k] = e.target.checked; save(); after && after(); }; };
  B('sAuto', 'autoScroll', () => chart.timeScale().applyOptions({ shiftVisibleRangeOnNewBar: st.autoScroll }));
  B('sOne', 'oneClick'); B('sPerf', 'perf'); B('sShort', 'shortLbl'); B('sHide', 'hideRes'); B('sSig', 'sigSkip'); B('sSound', 'sound'); B('sNotes', 'tnotes');
  const setG = v => { st.gridOp = Math.max(0, Math.min(10, v)); $('#gVal').textContent = st.gridOp; save(); applyTheme(); };
  $('#gMinus').onclick = () => setG(st.gridOp - 1); $('#gPlus').onclick = () => setG(st.gridOp + 1);
  $('#sheetBody').querySelectorAll('[data-tone]').forEach(b => b.onclick = () => { st.tone = b.dataset.tone; save(); applyTheme(); makeSeries(); buildInd(); openSettings(); });
  const setCol = (k, c) => { st[k] = c; save(); makeSeries(); const y = $('#sheetBody').scrollTop; openSettings(); $('#sheetBody').scrollTop = y; };
  $('#sheetBody').querySelectorAll('[data-up]').forEach(b => b.onclick = () => setCol('upC', b.dataset.up));
  $('#sheetBody').querySelectorAll('[data-dn]').forEach(b => b.onclick = () => setCol('dnC', b.dataset.dn));
  $('#sheetBody').querySelector('[data-upc]').onchange = e => setCol('upC', e.target.value);
  $('#sheetBody').querySelector('[data-dnc]').onchange = e => setCol('dnC', e.target.value);
  $('#sColReset').onclick = () => { st.upC = '#19B35A'; setCol('dnC', '#E5483B'); };
  if ($('#sLangB')) $('#sLangB').onclick = () => window.BXI && BXI.open();
  { const P0 = $('#sTzP'), B0 = $('#sTzB'), Q = $('#sTzQ'), L0 = $('#sTzL');
    const show = on => { P0.hidden = !on; B0.classList.toggle('open', on); if (on) { Q.value = ''; L0.querySelectorAll('button').forEach(b => b.hidden = false); const c = L0.querySelector('.on'); if (c) L0.scrollTop = c.offsetTop - L0.clientHeight / 2 + c.clientHeight / 2; } };
    B0.onclick = () => show(P0.hidden);
    Q.oninput = () => { const q = Q.value.trim().toLowerCase().replace(/^utc/, '').replace(/\s/g, ''); L0.querySelectorAll('button').forEach(b => { b.hidden = !!q && !b.textContent.toLowerCase().replace(/\s/g, '').includes(q); }); };
    L0.onclick = e => { const b = e.target.closest('[data-tz]'); if (!b) return; const v = b.dataset.tz;
      st.tz = v === 'auto' ? null : +v; TZ = (st.tz == null ? -new Date().getTimezoneOffset() : st.tz) * 60; save(); loadPair();
      L0.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); B0.querySelector('span').textContent = st.tz == null ? 'Auto · ' + tzLabel(autoH) : tzLabel(st.tz / 60); show(false);
      toast('Timezone: ' + (st.tz == null ? 'Auto' : tzLabel(st.tz / 60)), '', 'win'); }; }
  $('#sCur').onclick = openCurrency;
  $('#sBg').onchange = e => {
    const f = e.target.files[0]; if (!f) return; if (f.size > 2 * 1024 * 1024) return toast('Picture too big', 'Choose a picture under 2 MB.', 'loss');
    const img = new Image(), u = URL.createObjectURL(f);
    img.onload = () => { const k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      let q = .82, d = c.toDataURL('image/jpeg', q); while (d.length > 1400000 && q > .4) { q -= .1; d = c.toDataURL('image/jpeg', q); }
      try { localStorage.setItem('bintex_bg_' + session.email, d); bgImg = d; } catch (err) { return toast('Could not save picture', 'Phone storage is full.', 'loss'); }
      applyTheme(); openSettings(); toast('Background set', '', 'win'); };
    img.onerror = () => toast('Could not read this picture', '', 'loss'); img.src = u;
  };
  if ($('#sBgDel')) $('#sBgDel').onclick = () => { try { localStorage.removeItem('bintex_bg_' + session.email); } catch (e) {} bgImg = ''; applyTheme(); openSettings(); };
}
// ---------- language (basic) ----------
var HI = { 'Buy': 'खरीदें', 'Sell': 'बेचें', 'Timer': 'टाइमर', 'Time': 'समय', 'Investment': 'निवेश', 'Payout': 'भुगतान', 'Profit': 'लाभ', 'Deposit': 'जमा करें', 'Withdrawal': 'निकासी', 'SWITCH': 'बदलें', 'PENDING TRADE': 'पेंडिंग ट्रेड', 'Trades': 'ट्रेड्स',
  'Settings': 'सेटिंग्स', 'Help': 'सहायता', 'More': 'और', 'Profile': 'प्रोफ़ाइल', 'Market': 'मार्केट', 'Analytics': 'एनालिटिक्स', 'Signals': 'सिग्नल', 'Payments': 'भुगतान', 'Notifications': 'सूचनाएँ', 'Tournaments': 'टूर्नामेंट', 'Logout': 'लॉग आउट', 'Join Us': 'हमसे जुड़ें',
  'FAQ': 'सवाल-जवाब', 'Tutorials': 'ट्यूटोरियल', 'Support': 'सपोर्ट', 'Contact support': 'सपोर्ट से संपर्क करें', 'Account levels': 'अकाउंट लेवल' };
function tr(w) { return w; }
function applyLang() {
  
  [['#buyBtn span', 'Buy'], ['#sellBtn span', 'Sell'], ['#depBtn', 'Deposit', 1], ['#wdrBtn', 'Withdrawal'], ['#switchBtn', 'SWITCH']].forEach(([q, w, keepB]) => { const el = document.querySelector(q); if (!el) return; if (keepB) { const b = el.querySelector('b'); el.textContent = ' ' + tr(w); if (b) el.prepend(b); } else el.textContent = tr(w); });
  const pt = $('#pendTgl'); if (pt && pt.firstChild && pt.firstChild.nodeType === 3) pt.firstChild.textContent = tr('PENDING TRADE') + ' ';
  const il = document.querySelector('.fld .amt') && document.querySelector('.fld .amt').parentElement.querySelector('label'); if (il) il.textContent = tr('Investment');
  const py = document.querySelector('.pay span'); if (py && py.firstChild) py.firstChild.nodeValue = tr('Profit') + ' ';
  const tl = $('#timeLbl'); if (tl) tl.textContent = tr(st.timerMode === 'timer' ? 'Timer' : 'Time');
}
async function logout() { await syncUp(); BXS.rpc('bx_logout', { tok: session.token }, { keepalive: true }); try { localStorage.removeItem('bintex_session'); } catch (e) {} location.href = 'login.html'; }
document.querySelectorAll('.nav button[data-view]').forEach(b => b.onclick = () => {
  const v = b.dataset.view; closeAll(); closeModal();
  if (acOpen()) closeAccount();
  if (v === 'trade') { closeSheet(); setNav('trade'); return; }
  if (v === 'trades' || v === 'top') { (v === 'top' ? openTop : openTradesPage)(); document.querySelectorAll('.nav button[data-view]').forEach(x => x.classList.toggle('on', x === b)); return; }
  ({ help: openHelp, profile: () => isDesk() ? openAccount('account') : openProfile(), tourn: openTourn, more: openMore, market: () => { openMarket(); setNav('market'); } })[v]();
});

// pair info
$('#infoBtn').onclick = () => {
  const p = P[st.pair], m = M[p.id], otc = isOtc(p), now = Date.now() / 1000;
  const open = otc ? otcOpen(p) : !m.dead;
  const last = m.price != null ? m.price : base.length ? base[base.length - 1].close : null;
  const at = sec => { if (!base.length || base[0].time > now - sec) return null; let lo = 0, hi = base.length - 1; while (lo < hi) { const md = (lo + hi + 1) >> 1; if (base[md].time <= now - sec) lo = md; else hi = md - 1; } return base[lo].close; };
  const chg = sec => { const o = at(sec); return o && last != null ? (last - o) / o * 100 : null; };
  const pc = v => v == null ? '<b class="pi-na">—</b>' : '<b class="' + (v >= 0 ? 'up' : 'dn') + '">' + (v >= 0 ? '+' : '') + v.toFixed(2) + '%</b>';
  // market mood from the last 30 candles: share of upward movement
  const c30 = base.slice(-30); let up = 0, dn = 0; c30.forEach(k => { const d = k.close - k.open; if (d > 0) up += d; else dn -= d; });
  const pu = up + dn ? Math.round(up / (up + dn) * 100) : 50;
  // sparkline of the last 60 candles
  const sp = base.slice(-60).map(k => k.close); let svg = '';
  if (sp.length > 2) { const mn = Math.min(...sp), mx = Math.max(...sp) || 1, W = 300, H = 92, r = mx - mn || 1;
    const pts = sp.map((v, i) => [i / (sp.length - 1) * W, 6 + (1 - (v - mn) / r) * (H - 12)]);
    const d = pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ');
    const upc = sp[sp.length - 1] >= sp[0], col = upc ? 'var(--green)' : 'var(--red)';
    svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="piG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (upc ? '#19B35A' : '#E5483B') + '" stop-opacity=".28"/><stop offset="1" stop-color="' + (upc ? '#19B35A' : '#E5483B') + '" stop-opacity="0"/></linearGradient></defs><path d="' + d + ' L' + W + ' ' + H + ' L0 ' + H + 'Z" fill="url(#piG)"/><path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>'; }
  // schedule for the next 7 days, in the chart time zone
  const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const shift = Math.round((TZ - 19800) / 60), hm = t => { const [h, mi] = (t || '00:00').split(':').map(Number); const x = ((h * 60 + mi + shift) % 1440 + 1440) % 1440; return String(x / 60 | 0).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
  const o = otc ? p.otc : null, days = o ? (o.days || [0, 1, 2, 3, 4, 5, 6]) : [0, 1, 2, 3, 4, 5, 6];
  const rows = Array.from({ length: 7 }, (_, i) => { const d = new Date((now + TZ) * 1000 + i * 864e5); const wd = d.getUTCDay();
    const on = otc ? o.enabled && days.includes(wd) : true;
    return '<div class="pi-row' + (i ? '' : ' on') + '"><span>' + (i ? d.getUTCDate() + ' ' + MO[d.getUTCMonth()] : 'Today') + '</span><span>' + D[wd] + '</span><b>' + (on ? (otc ? hm(o.t_from) + ' – ' + hm(o.t_to) : '24 hours') : 'Closed') + '</b></div>'; }).join('');
  const minA = money0(C().min);
  openModal('<div class="pinfo"><div class="pi-h">' + ico(p, 34) + '<div class="pi-t"><b>' + esc(p.name) + '</b><small><i class="pi-dot' + (open ? ' on' : '') + '"></i>' + (open ? 'Open now' : 'Closed now') + '</small></div><em class="pi-pay">' + p.pay + '%</em><button class="x" data-mclose aria-label="Close">✕</button></div>' +
    '<div class="pi-top"><div><small>Price now</small><b class="pi-price">' + fmtP(last, p.dp) + '</b></div><div><small>24h change</small>' + pc(chg(86400)) + '</div><button class="pi-go" data-mclose>Trade now<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>' +
    '<div class="pi-mood"><div class="pi-ml"><b>' + (pu >= 50 ? 'Buyers lead' : 'Sellers lead') + '</b><small>Market mood · last 30 candles</small></div><div class="pi-bar"><span class="dn">' + (100 - pu) + '%</span><div><i style="width:' + (100 - pu) + '%"></i><i style="width:' + pu + '%"></i></div><span class="up">' + pu + '%</span></div></div>' +
    '<div class="pi-stats"><div><small>Min. investment</small><b>' + minA + '</b></div><div><small>Profit · &lt;5 min</small><b class="up">' + p.pay + '%</b></div><div><small>Profit · 5 min +</small><b class="up">' + p.pay5 + '%</b></div><div><small>Trade time</small><b>5 sec – 4 h</b></div></div>' +
    '<div class="pi-grid"><div class="pi-card"><div class="pi-chg"><div><small>5 min</small>' + pc(chg(300)) + '</div><div><small>1 hour</small>' + pc(chg(3600)) + '</div><div><small>1 day</small>' + pc(chg(86400)) + '</div></div><div class="pi-spark">' + (svg || '<p class="pi-na">Not enough data yet</p>') + '</div><small class="pi-cap">Last ' + sp.length + ' candles on your chart</small></div>' +
    '<div class="pi-card"><div class="pi-sh"><b>Trading schedule</b><small>Your chart time</small></div><div class="pi-row pi-hd"><span>Date</span><span>Day</span><b>Hours</b></div>' + rows + '</div></div></div>');
  $('#modalBox').classList.add('piwide');
};

// ---------- tutorial ----------
const TOUR = [
  ['#pairBtn', 'Choose what to trade: currencies, crypto or gold. The % is your profit if you are right.'],
  ['#timeBtn', 'Set how long the trade lasts (Timer) or when it ends (Time).'],
  ['#amt', 'Set your investment. SWITCH changes between an amount and % of balance.'],
  ['.panel .bs', 'Buy if you think the price will go up, Sell if down.'],
  ['#toolBtn', 'Chart tools: drawings, timeframe, chart type and indicators.'],
  ['#tradesFab', 'Your open, closed and pending trades.'],
];
function startTour(i) {
  const old = $('#tour'); if (old) old.remove(); if (i >= TOUR.length) { st.tour = true; save(); return; }
  const [sel, txt] = TOUR[i]; const el = document.querySelector(sel); if (!el || !el.getClientRects().length) return startTour(i + 1);
  const r = el.getBoundingClientRect(); const d = document.createElement('div'); d.id = 'tour';
  const below = r.top < window.innerHeight / 2;
  d.innerHTML = '<div class="th" style="left:' + (r.left - 6) + 'px;top:' + (r.top - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px"></div><div class="tt" style="' + (below ? 'top:' + (r.bottom + 14) : 'bottom:' + (window.innerHeight - r.top + 14)) + 'px"><p>' + txt + '</p><div><small>' + (i + 1) + ' / ' + TOUR.length + '</small><button id="tSkip">Skip</button><button id="tNext" class="on">' + (i === TOUR.length - 1 ? 'Done' : 'Next') + '</button></div></div>';
  document.body.appendChild(d);
  $('#tNext').onclick = () => startTour(i + 1); $('#tSkip').onclick = () => startTour(TOUR.length);
}

// ---------- loops ----------
let lastOpenN = -1;
setInterval(() => {
  $('#clock').textContent = new Date(Date.now() + TZ * 1000).toLocaleTimeString('en-GB', { timeZone: 'UTC' });
  checkPending(); settle();
  const p = P[st.pair], m = M[p.id];
  const s = m.dead ? 'down' : feed[p.src]; const fresh = m.price != null && Date.now() - m.ts < 60000;
  $('#liveDot').className = 'ld ' + (s === 'ok' && fresh ? 'ok' : s === 'down' ? 'bad' : '');
  const cq = document.getElementById('curQ'); if (cq) cq.textContent = fmtP(m.price, p.dp);
  updPayout(); if (isDesk()) updSenti();
  const n = st.trades.filter(t => t.status === 'open').length;
  if ((n || n !== lastOpenN) && (!$('#tradesPanel').hidden || isDesk())) renderTrades();
  lastOpenN = n;
}, 500);
setInterval(updTournBadge, 5000);

// ---------- start ----------
(function navFoot() {
  const fb = $('#nfFull'), sb = $('#nfSound'), gb = $('#nfSet'); if (!fb) return;
  const ON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="m17 9 5 6M22 9l-5 6"/></svg>';
  const upd = () => { sb.innerHTML = st.sound ? ON : OFF; sb.classList.toggle('off', !st.sound); sb.title = st.sound ? 'Trade sounds: on' : 'Trade sounds: off'; fb.classList.toggle('on2', !!document.fullscreenElement); };
  sb.onclick = () => { st.sound = !st.sound; save(); upd(); toast(st.sound ? 'Sounds on' : 'Sounds off', '', ''); if (st.sound) beep('open'); };
  fb.onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {} };
  document.addEventListener('fullscreenchange', upd); document.addEventListener('change', e => { if (e.target && e.target.id === 'sSound') setTimeout(upd); });
  gb.onclick = () => { closeAll(); closeModal(); openSettings(); };
  navFoot.upd = upd; upd();
})();
applyLang(); updAcct(); updBal(); updBell(); updPendingUi(); renderTrades(); updTypeIco(); updTournBadge();
document.querySelectorAll('.nav button[data-view]').forEach(b => { const l = b.querySelector('.nl'); if (l && !b.title) b.title = l.textContent.trim(); });
binanceConnect(); krakenConnect();
Promise.race([otcSync(), new Promise(r => setTimeout(r, 4000))]).then(() => {
  if (wantPair && P[wantPair]) { st.pair = wantPair; pairCat = P[st.pair].cat; }
  loadPair();
});
setInterval(() => document.hidden || otcSync(), 10000);
if (!st.tour) setTimeout(() => startTour(0), 1200);


// ---------- phone: swipe the pair button left/right to switch between favourite (or recent) pairs ----------
(() => {
  const b = $('#pairBtn'); if (!b) return; let x0 = 0, y0 = 0, sw = false;
  b.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; sw = false; }, { passive: true });
  b.addEventListener('touchend', e => {
    const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    sw = true; setTimeout(() => sw = false, 400);
    const favs = (st.favs || []).filter(id => P[id]), list = favs.length >= 2 ? favs : (st.tabs || []).filter(id => P[id]);
    if (list.length < 2) return toast('Swipe to switch pairs', 'Mark 2 or more pairs with ★ in the pair list.', '', true);
    let i = list.indexOf(st.pair); i = i < 0 ? 0 : (i + (dx < 0 ? 1 : -1) + list.length) % list.length;
    b.classList.remove('swl', 'swr'); void b.offsetWidth; b.classList.add(dx < 0 ? 'swl' : 'swr');
    st.pair = list[i]; save(); selDraw = null; loadPair();
  }, { passive: true });
  b.addEventListener('click', e => { if (sw) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
})();
if (location.protocol === 'file:' || location.hostname === '127.0.0.1') window.__bxt = { kycRead, openKyc, openTop, popRes, showResult, st, last: () => base[base.length - 1], get pair() { return st.pair; } }; // local testing only
})();
