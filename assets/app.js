/* Bintex trading terminal — DEMO account only.
   Live prices: Binance public market data (crypto, gold via PAXG) and Kraken public WebSocket (forex).
   No API keys. All trades and balance are virtual and stored only in this browser. */
(function () {
'use strict';

// ---------- pairs ----------
const PAIRS = [
  // crypto (Binance)
  { id:'BTCUSDT',  name:'BTC/USD',  cat:'crypto', src:'binance', dp:2, pay:85, ico:['#F7931A','₿'] },
  { id:'ETHUSDT',  name:'ETH/USD',  cat:'crypto', src:'binance', dp:2, pay:85, ico:['#627EEA','Ξ'] },
  { id:'BNBUSDT',  name:'BNB/USD',  cat:'crypto', src:'binance', dp:2, pay:84, ico:['#F3BA2F','B'] },
  { id:'SOLUSDT',  name:'SOL/USD',  cat:'crypto', src:'binance', dp:2, pay:84, ico:['#14F195','S'] },
  { id:'XRPUSDT',  name:'XRP/USD',  cat:'crypto', src:'binance', dp:4, pay:83, ico:['#23292F','X'] },
  { id:'DOGEUSDT', name:'DOGE/USD', cat:'crypto', src:'binance', dp:5, pay:83, ico:['#C2A633','Ð'] },
  { id:'ADAUSDT',  name:'ADA/USD',  cat:'crypto', src:'binance', dp:4, pay:82, ico:['#0033AD','A'] },
  { id:'LTCUSDT',  name:'LTC/USD',  cat:'crypto', src:'binance', dp:2, pay:82, ico:['#345D9D','Ł'] },
  { id:'TRXUSDT',  name:'TRX/USD',  cat:'crypto', src:'binance', dp:5, pay:82, ico:['#EF0027','T'] },
  { id:'AVAXUSDT', name:'AVAX/USD', cat:'crypto', src:'binance', dp:2, pay:82, ico:['#E84142','A'] },
  { id:'LINKUSDT', name:'LINK/USD', cat:'crypto', src:'binance', dp:3, pay:82, ico:['#2A5ADA','L'] },
  { id:'DOTUSDT',  name:'DOT/USD',  cat:'crypto', src:'binance', dp:3, pay:81, ico:['#E6007A','D'] },
  // commodities (tokenised gold, Binance)
  { id:'PAXGUSDT', name:'Gold (PAXG)', cat:'commodities', src:'binance', dp:2, pay:80, ico:['#D4AF37','Au'] },
  // forex (Kraken)
  { id:'EURUSD', name:'EUR/USD', cat:'forex', src:'kraken', sym:'EUR/USD', dp:5, pay:82, flags:'🇪🇺🇺🇸' },
  { id:'GBPUSD', name:'GBP/USD', cat:'forex', src:'kraken', sym:'GBP/USD', dp:5, pay:82, flags:'🇬🇧🇺🇸' },
  { id:'USDJPY', name:'USD/JPY', cat:'forex', src:'kraken', sym:'USD/JPY', dp:3, pay:82, flags:'🇺🇸🇯🇵' },
  { id:'AUDUSD', name:'AUD/USD', cat:'forex', src:'kraken', sym:'AUD/USD', dp:5, pay:81, flags:'🇦🇺🇺🇸' },
  { id:'USDCAD', name:'USD/CAD', cat:'forex', src:'kraken', sym:'USD/CAD', dp:5, pay:81, flags:'🇺🇸🇨🇦' },
  { id:'USDCHF', name:'USD/CHF', cat:'forex', src:'kraken', sym:'USD/CHF', dp:5, pay:81, flags:'🇺🇸🇨🇭' },
  { id:'EURGBP', name:'EUR/GBP', cat:'forex', src:'kraken', sym:'EUR/GBP', dp:5, pay:80, flags:'🇪🇺🇬🇧' },
  { id:'EURJPY', name:'EUR/JPY', cat:'forex', src:'kraken', sym:'EUR/JPY', dp:3, pay:80, flags:'🇪🇺🇯🇵' },
];
const P = Object.fromEntries(PAIRS.map(p => [p.id, p]));
const CATS = [['crypto','CRYPTO'],['forex','FOREX'],['commodities','COMMODITIES']];

const TFS = [[5,'5s'],[15,'15s'],[30,'30s'],[60,'1m'],[300,'5m'],[900,'15m'],[3600,'1h']];
const TIMERS = [5,10,15,30,60,120,300,600,900,1800,3600,7200];
const TZ = -new Date().getTimezoneOffset() * 60; // show local time on chart

// ---------- storage ----------
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
const session = LS.get('bintex_session', null);
if (!session) { location.replace('login.html'); return; }
const users = LS.get('bintex_users', {});
const me = users[session.email] || { id: session.id || 0, nick: '' };
const KEY = 'bintex_demo_' + session.email;
const START_BAL = 10000;
const st = Object.assign({ balance: START_BAL, trades: [], favs: [], pair: 'BTCUSDT', tf: 60, type: 'candles', ind: [], timerMode: 'timer', timer: 60, amt: 10, amtPct: false, notes: [] }, LS.get(KEY, {}));
if (!P[st.pair]) st.pair = 'BTCUSDT';
const save = () => LS.set(KEY, st);

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const money = v => (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtP = (v, dp) => v == null ? '—' : Number(v).toFixed(dp);
const pad = n => String(n).padStart(2, '0');
const hms = s => { s = Math.max(0, Math.round(s)); return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const ico = p => p.flags ? '<span class="pico">' + p.flags + '</span>' : '<span class="pico"><span class="c" style="background:' + p.ico[0] + '">' + p.ico[1] + '</span></span>';
const tfLabel = s => (TFS.find(t => t[0] === s) || [0, s + 's'])[1];
const durLabel = s => s < 60 ? s + 's' : s < 3600 ? (s / 60) + 'm' : (s / 3600) + 'h';

// ---------- market data ----------
const M = {}; // id -> { price, chg, ts, ticks: [[ms, price]] }
PAIRS.forEach(p => M[p.id] = { price: null, chg: null, ts: 0, ticks: [] });
const listeners = new Set();
function tick(id, price, chg) {
  const m = M[id]; if (!m || !isFinite(price)) return;
  const now = Date.now();
  m.price = price; m.ts = now; if (chg != null && isFinite(chg)) m.chg = chg;
  m.ticks.push([now, price]);
  if (m.ticks.length > 8000) m.ticks.splice(0, m.ticks.length - 7000);
  listeners.forEach(f => f(id, price, now));
}

const feed = { binance: 'connecting', kraken: 'connecting' };
function setFeed(src, s) { feed[src] = s; updateLive(); }

// Binance
const BN_REST = 'https://data-api.binance.vision/api/v3/klines';
const BN_WS = 'wss://data-stream.binance.vision/stream?streams=';
function binanceConnect(delay = 1000) {
  const syms = PAIRS.filter(p => p.src === 'binance').map(p => p.id.toLowerCase() + '@miniTicker');
  let ws;
  try { ws = new WebSocket(BN_WS + syms.join('/')); } catch (e) { setFeed('binance', 'down'); return setTimeout(() => binanceConnect(Math.min(delay * 2, 30000)), delay); }
  ws.onopen = () => { delay = 1000; };
  ws.onmessage = e => {
    try {
      const d = JSON.parse(e.data).data; if (!d || !d.s) return;
      const c = +d.c, o = +d.o;
      tick(d.s, c, o ? (c - o) / o * 100 : null);
      if (feed.binance !== 'ok') setFeed('binance', 'ok');
    } catch (err) {}
  };
  ws.onclose = () => { setFeed('binance', 'down'); setTimeout(() => binanceConnect(Math.min(delay * 2, 30000)), delay); };
  ws.onerror = () => { try { ws.close(); } catch (e) {} };
}
async function binanceHistory(p, tf) {
  const iv = tf < 60 ? '1s' : { 60:'1m', 300:'5m', 900:'15m', 3600:'1h' }[tf];
  const r = await fetch(BN_REST + '?symbol=' + p.id + '&interval=' + iv + '&limit=' + (tf < 60 ? 1000 : 500));
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const rows = await r.json();
  let c = rows.map(k => ({ time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4] }));
  if (tf < 60 && tf > 1) c = aggregate(c, tf);
  return c;
}

// Kraken
const KR_WS = 'wss://ws.kraken.com/v2';
let kws = null; const krWait = [];
function krakenConnect(delay = 1000) {
  try { kws = new WebSocket(KR_WS); } catch (e) { setFeed('kraken', 'down'); return setTimeout(() => krakenConnect(Math.min(delay * 2, 30000)), delay); }
  kws.onopen = () => {
    delay = 1000;
    kws.send(JSON.stringify({ method: 'subscribe', params: { channel: 'ticker', symbol: PAIRS.filter(p => p.src === 'kraken').map(p => p.sym) } }));
  };
  kws.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch (err) { return; }
    if (m.channel === 'ticker' && Array.isArray(m.data)) {
      m.data.forEach(d => {
        const p = PAIRS.find(x => x.sym === d.symbol); if (!p) return;
        const mid = (d.bid && d.ask) ? (+d.bid + +d.ask) / 2 : +d.last;
        tick(p.id, mid, d.change_pct != null ? +d.change_pct : null);
      });
      if (feed.kraken !== 'ok') setFeed('kraken', 'ok');
    } else if (m.channel === 'ohlc' && Array.isArray(m.data)) {
      for (let i = krWait.length - 1; i >= 0; i--) {
        const w = krWait[i];
        const rows = m.data.filter(d => d.symbol === w.sym && +d.interval === w.iv);
        if (rows.length && m.type === 'snapshot') { krWait.splice(i, 1); w.done(rows); }
      }
    }
  };
  kws.onclose = () => { setFeed('kraken', 'down'); setTimeout(() => krakenConnect(Math.min(delay * 2, 30000)), delay); };
  kws.onerror = () => { try { kws.close(); } catch (e) {} };
}
function krakenHistory(p, tf) {
  if (tf < 60) return Promise.resolve(fromTicks(p.id, tf));
  const iv = tf / 60;
  return new Promise((res, rej) => {
    if (!kws || kws.readyState !== 1) return rej(new Error('kraken not connected'));
    const params = { channel: 'ohlc', symbol: [p.sym], interval: iv, snapshot: true };
    const w = { sym: p.sym, iv, done: rows => {
      clearTimeout(to);
      try { kws.send(JSON.stringify({ method: 'unsubscribe', params: { channel: 'ohlc', symbol: [p.sym], interval: iv } })); } catch (e) {}
      res(rows.map(d => ({ time: Math.floor(Date.parse(d.interval_begin || d.timestamp) / 1000), open: +d.open, high: +d.high, low: +d.low, close: +d.close }))
        .filter(c => isFinite(c.time)).sort((a, b) => a.time - b.time));
    } };
    const to = setTimeout(() => { const i = krWait.indexOf(w); if (i >= 0) krWait.splice(i, 1); rej(new Error('timeout')); }, 9000);
    krWait.push(w);
    kws.send(JSON.stringify({ method: 'subscribe', params }));
  });
}

function aggregate(c, tf) {
  const out = [];
  c.forEach(k => {
    const t = Math.floor(k.time / tf) * tf; const l = out[out.length - 1];
    if (l && l.time === t) { l.high = Math.max(l.high, k.high); l.low = Math.min(l.low, k.low); l.close = k.close; }
    else out.push({ time: t, open: k.open, high: k.high, low: k.low, close: k.close });
  });
  return out;
}
function fromTicks(id, tf) {
  return aggregate(M[id].ticks.map(([ms, v]) => ({ time: Math.floor(ms / 1000), open: v, high: v, low: v, close: v })), tf);
}

// ---------- chart ----------
const LC = window.LightweightCharts;
const chartEl = $('#chart');
const chart = LC.createChart(chartEl, {
  autoSize: true,
  layout: { background: { type: 'solid', color: '#050A24' }, textColor: '#8C9AC8', fontFamily: 'Inter, sans-serif' },
  grid: { vertLines: { color: 'rgba(120,160,255,.06)' }, horzLines: { color: 'rgba(120,160,255,.06)' } },
  rightPriceScale: { borderColor: 'rgba(120,160,255,.14)', scaleMargins: { top: .18, bottom: .12 } },
  timeScale: { borderColor: 'rgba(120,160,255,.14)', timeVisible: true, secondsVisible: true, rightOffset: 14, barSpacing: 9 },
  crosshair: { mode: 0 },
  localization: { priceFormatter: v => fmtP(v, P[st.pair].dp) },
});
let series = null, base = [], indSeries = [], drawLines = [], tradeLines = {};
let loadSeq = 0;

function heikin(c) {
  const out = [];
  c.forEach((k, i) => {
    const close = (k.open + k.high + k.low + k.close) / 4;
    const open = i ? (out[i - 1].open + out[i - 1].close) / 2 : (k.open + k.close) / 2;
    out.push({ time: k.time, open, high: Math.max(k.high, open, close), low: Math.min(k.low, open, close), close });
  });
  return out;
}
const shift = c => ({ ...c, time: c.time + TZ });
function seriesData() {
  if (st.type === 'area') return base.map(k => ({ time: k.time + TZ, value: k.close }));
  return (st.type === 'heikin' ? heikin(base) : base).map(shift);
}
function makeSeries() {
  if (series) { chart.removeSeries(series); series = null; tradeLines = {}; }
  const pf = { type: 'price', precision: P[st.pair].dp, minMove: Math.pow(10, -P[st.pair].dp) };
  const up = '#18C27A', dn = '#F0475A';
  if (st.type === 'area') series = chart.addAreaSeries({ lineColor: '#19C3FF', topColor: 'rgba(25,195,255,.35)', bottomColor: 'rgba(25,195,255,0)', lineWidth: 2, priceFormat: pf });
  else if (st.type === 'bars') series = chart.addBarSeries({ upColor: up, downColor: dn, priceFormat: pf });
  else series = chart.addCandlestickSeries({ upColor: up, downColor: dn, borderVisible: false, wickUpColor: up, wickDownColor: dn, priceFormat: pf });
  series.setData(seriesData());
  drawLines = drawLines.map(l => series.createPriceLine(l.options()));
  refreshTrades(true);
}
function sma(c, n) { const o = []; let s = 0; c.forEach((k, i) => { s += k.close; if (i >= n) s -= c[i - n].close; if (i >= n - 1) o.push({ time: k.time + TZ, value: s / n }); }); return o; }
function ema(c, n) { const o = []; const a = 2 / (n + 1); let e; c.forEach((k, i) => { e = i ? k.close * a + e * (1 - a) : k.close; if (i >= n - 1) o.push({ time: k.time + TZ, value: e }); }); return o; }
function boll(c, n, m) {
  const mid = [], up = [], lo = [];
  for (let i = n - 1; i < c.length; i++) {
    let s = 0; for (let j = i - n + 1; j <= i; j++) s += c[j].close; const mean = s / n;
    let v = 0; for (let j = i - n + 1; j <= i; j++) v += (c[j].close - mean) ** 2; const sd = Math.sqrt(v / n);
    const t = c[i].time + TZ; mid.push({ time: t, value: mean }); up.push({ time: t, value: mean + m * sd }); lo.push({ time: t, value: mean - m * sd });
  }
  return [mid, up, lo];
}
const IND = {
  sma20: { name: 'Moving Average (20)', make: () => [[sma(base, 20), '#FFB547']] },
  ema50: { name: 'EMA (50)', make: () => [[ema(base, 50), '#C084FC']] },
  bb: { name: 'Bollinger Bands (20, 2)', make: () => { const [m, u, l] = boll(base, 20, 2); return [[m, 'rgba(25,195,255,.8)'], [u, 'rgba(25,195,255,.45)'], [l, 'rgba(25,195,255,.45)']]; } },
};
function drawInd() {
  indSeries.forEach(s => chart.removeSeries(s)); indSeries = [];
  st.ind.forEach(k => { if (!IND[k]) return; IND[k].make().forEach(([data, color]) => { const s = chart.addLineSeries({ color, lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }); s.setData(data); indSeries.push(s); }); });
}
let indTimer = 0;
function updInd() { if (!st.ind.length) return; const now = Date.now(); if (now - indTimer < 1000) return; indTimer = now; drawInd(); }

async function loadPair() {
  const p = P[st.pair], seq = ++loadSeq;
  $('#pName').textContent = p.name; $('#pPay').textContent = p.pay + '%'; $('#pIco').innerHTML = ico(p).replace(/^<span class="pico">|<\/span>$/g, '');
  $('#tfBtn').textContent = tfLabel(st.tf);
  chart.applyOptions({ localization: { priceFormatter: v => fmtP(v, p.dp) }, timeScale: { secondsVisible: st.tf < 3600 } });
  base = [];
  makeSeries(); drawInd(); updPayout();
  let c = [];
  for (let attempt = 0; attempt < 3 && seq === loadSeq; attempt++) {
    try { c = p.src === 'binance' ? await binanceHistory(p, st.tf) : await krakenHistory(p, st.tf); break; }
    catch (e) { await new Promise(r => setTimeout(r, 1500)); }
  }
  if (seq !== loadSeq) return;
  base = c.length ? c : fromTicks(p.id, st.tf);
  series.setData(seriesData()); drawInd(); refreshTrades(true);
  chart.timeScale().scrollToRealTime();
}
listeners.add((id, price, ms) => {
  if (id !== st.pair || !series) return;
  const t = Math.floor(ms / 1000 / st.tf) * st.tf;
  const l = base[base.length - 1];
  if (l && l.time === t) { l.high = Math.max(l.high, price); l.low = Math.min(l.low, price); l.close = price; }
  else if (!l || t > l.time) base.push({ time: t, open: l ? l.close : price, high: Math.max(price, l ? l.close : price), low: Math.min(price, l ? l.close : price), close: price });
  else return;
  if (base.length > 3000) base.splice(0, base.length - 2500);
  if (st.type === 'heikin') series.setData(seriesData());
  else { const k = base[base.length - 1]; series.update(st.type === 'area' ? { time: k.time + TZ, value: k.close } : shift(k)); }
  updInd();
});

// drawings: horizontal lines
let drawMode = false;
chart.subscribeClick(param => {
  if (!drawMode || !param.point || !series) return;
  const price = series.coordinateToPrice(param.point.y); if (price == null) return;
  drawLines.push(series.createPriceLine({ price, color: '#FFB547', lineWidth: 1, lineStyle: 0, axisLabelVisible: true, title: '' }));
  drawMode = false; $('#drawHint').hidden = true;
});

// ---------- trading ----------
function curAmt() {
  if (!st.amtPct) return Math.round(st.amt * 100) / 100;
  return Math.round(st.balance * st.amt) / 100;
}
function expiryTs() {
  if (st.timerMode === 'timer') return Date.now() + st.timer * 1000;
  return st.timeAt && st.timeAt > Date.now() + 5000 ? st.timeAt : nextTimes()[0];
}
function nextTimes() {
  const now = new Date(); const m0 = new Date(now); m0.setSeconds(0, 0);
  let first = m0.getTime() + 60000; if (first - now < 30000) first += 60000;
  const out = [];
  [0, 1, 2, 3, 4].forEach(i => out.push(first + i * 60000));
  [10, 15, 30, 45, 60, 120, 240].forEach(i => out.push(first + i * 60000));
  return out;
}
function place(dir) {
  const p = P[st.pair], m = M[p.id];
  if (m.price == null || Date.now() - m.ts > 30000) return toast('No live price', 'Waiting for market data for ' + p.name + '.', '');
  const amt = curAmt();
  if (!(amt >= 1)) return toast('Minimum trade is $1', '', '');
  if (amt > st.balance) return toast('Not enough demo balance', 'Reset or top up your demo balance.', 'loss');
  const close = expiryTs();
  const t = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), pair: p.id, dir, amt, pay: p.pay, open: m.price, openT: Date.now(), closeT: close, status: 'open' };
  st.balance = Math.round((st.balance - amt) * 100) / 100;
  st.trades.unshift(t); if (st.trades.length > 300) st.trades.length = 300;
  save(); updBal(); refreshTrades(); renderOpen();
  toast((dir === 'up' ? '▲ Buy ' : '▼ Sell ') + p.name, money(amt) + ' at ' + fmtP(m.price, p.dp) + ' · ' + hms((close - Date.now()) / 1000), '');
}
function settle() {
  const now = Date.now(); let changed = false;
  st.trades.forEach(t => {
    if (t.status !== 'open' || now < t.closeT) return;
    const m = M[t.pair];
    if (m.price == null) return; // wait for a price
    t.close = m.price;
    const diff = t.close - t.open;
    if (diff === 0) { t.status = 'tie'; t.profit = 0; st.balance += t.amt; }
    else if ((diff > 0) === (t.dir === 'up')) { t.status = 'win'; t.profit = Math.round(t.amt * t.pay) / 100; st.balance += t.amt + t.profit; }
    else { t.status = 'loss'; t.profit = -t.amt; }
    st.balance = Math.round(st.balance * 100) / 100;
    const p = P[t.pair];
    const title = t.status === 'win' ? 'Won +' + money(t.profit).slice(0) : t.status === 'loss' ? 'Lost ' + money(t.amt) : 'Tie — refunded';
    toast(title, p.name + ' · ' + fmtP(t.open, p.dp) + ' → ' + fmtP(t.close, p.dp), t.status === 'win' ? 'win' : t.status === 'loss' ? 'loss' : '');
    st.notes.unshift({ t: now, title: p.name + ': ' + title, body: (t.dir === 'up' ? 'Buy ' : 'Sell ') + money(t.amt) }); st.notes.length = Math.min(st.notes.length, 50);
    $('#bellDot').hidden = false;
    changed = true;
  });
  if (changed) { save(); updBal(); refreshTrades(true); renderOpen(); if (curView === 'trades') openTrades(); }
}
function refreshTrades(rebuild) {
  if (!series) return;
  const open = st.trades.filter(t => t.status === 'open' && t.pair === st.pair);
  const ids = new Set(open.map(t => t.id));
  Object.keys(tradeLines).forEach(id => { if (rebuild || !ids.has(id)) { try { series.removePriceLine(tradeLines[id]); } catch (e) {} delete tradeLines[id]; } });
  const now = Date.now();
  open.forEach(t => {
    const title = (t.dir === 'up' ? '▲ ' : '▼ ') + money(t.amt) + '  ' + hms((t.closeT - now) / 1000);
    const color = t.dir === 'up' ? '#18C27A' : '#F0475A';
    if (tradeLines[t.id]) tradeLines[t.id].applyOptions({ title });
    else tradeLines[t.id] = series.createPriceLine({ price: t.open, color, lineWidth: 2, lineStyle: 2, axisLabelVisible: true, title });
  });
  const marks = st.trades.filter(t => t.pair === st.pair && t.openT > (base[0] ? base[0].time * 1000 : 0)).slice(0, 50).map(t => ({
    time: Math.floor(t.openT / 1000 / st.tf) * st.tf + TZ, position: t.dir === 'up' ? 'belowBar' : 'aboveBar',
    color: t.status === 'open' ? (t.dir === 'up' ? '#18C27A' : '#F0475A') : t.status === 'win' ? '#18C27A' : '#8C9AC8',
    shape: t.dir === 'up' ? 'arrowUp' : 'arrowDown', text: t.status === 'open' ? '' : t.status === 'win' ? '+' + Math.round(t.profit) : '',
  })).sort((a, b) => a.time - b.time);
  try { series.setMarkers(st.type === 'area' ? [] : marks); } catch (e) {}
  const n = st.trades.filter(t => t.status === 'open').length;
  $('#openBadge').hidden = !n; $('#openBadge').textContent = n;
}
function renderOpen() {
  const el = $('#openList'); const open = st.trades.filter(t => t.status === 'open');
  el.innerHTML = '<div style="color:var(--muted);font-size:12px;letter-spacing:.1em;margin-bottom:4px">OPEN TRADES (' + open.length + ')</div>' +
    (open.length ? open.map(tradeRow).join('') : '<p class="empty" style="padding:14px 0">No open trades</p>');
}
function tradeRow(t) {
  const p = P[t.pair]; const now = Date.now(); const m = M[t.pair];
  let right;
  if (t.status === 'open') {
    const winning = m.price != null && ((m.price - t.open) > 0) === (t.dir === 'up') && m.price !== t.open;
    right = '<b class="' + (winning ? 'up' : 'dn') + '">' + (winning ? '+' + money(t.amt * t.pay / 100) : '−' + money(t.amt).replace('$', '$')) + '</b><small>' + hms((t.closeT - now) / 1000) + '</small>';
  } else {
    right = '<b class="' + (t.status === 'win' ? 'up' : t.status === 'loss' ? 'dn' : '') + '">' + (t.status === 'win' ? '+' + money(t.profit) : t.status === 'loss' ? money(-t.amt) : '$0.00') + '</b><small>' + fmtP(t.open, p.dp) + ' → ' + fmtP(t.close, p.dp) + '</small>';
  }
  return '<div class="trow"><span class="ar ' + (t.dir === 'up' ? 'u' : 'd') + '">' + (t.dir === 'up' ? '↑' : '↓') + '</span><div><b>' + esc(p.name) + '</b><small>' + money(t.amt) + ' · ' + new Date(t.openT).toLocaleTimeString() + '</small></div><div class="r">' + right + '</div></div>';
}

// ---------- UI ----------
function updBal() { $('#balance').textContent = money(st.balance); $('#dBal').textContent = money(st.balance); updPayout(); }
function updPayout() {
  const p = P[st.pair], a = curAmt();
  $('#payout').textContent = money(a + a * p.pay / 100);
  $('#payInv').hidden = !st.amtPct; $('#invAbs').textContent = money(a);
  $('#amtUnit').textContent = st.amtPct ? '%' : '$';
  if (document.activeElement !== $('#amt')) $('#amt').value = st.amt;
  $('#timeLbl').textContent = st.timerMode === 'timer' ? 'Timer' : 'Time';
  $('#timeBtn').textContent = st.timerMode === 'timer' ? hms(st.timer) : hm(new Date(expiryTs()));
}
function updateLive() {
  const p = P[st.pair]; const s = feed[p.src]; const el = $('#liveTag');
  el.className = 'live ' + (s === 'ok' ? 'ok' : s === 'down' ? 'bad' : '');
  $('#liveTxt').textContent = s === 'ok' ? 'Live' : s === 'down' ? 'Reconnecting' : 'Connecting';
}
function toast(title, body, kind) {
  const d = document.createElement('div'); d.className = 'toast ' + (kind || '');
  d.innerHTML = '<b>' + esc(title) + '</b>' + (body ? '<span>' + esc(body) + '</span>' : '');
  $('#toasts').appendChild(d); setTimeout(() => d.remove(), 3800);
}

// sheet
let curView = 'trade';
function openSheet(title, html, view) {
  $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = html; $('#sheet').hidden = false;
  if (view) setNav(view);
}
function closeSheet() { $('#sheet').hidden = true; setNav('trade'); }
$('#sheetX').onclick = closeSheet;
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closePop(); $('#acctDrop').hidden = true; } });
function setNav(v) { curView = v; document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('on', b.dataset.view === v)); }

// pair picker
let pairCat = P[st.pair].cat, pairQ = '';
function pairList() {
  const q = pairQ.toLowerCase();
  const list = PAIRS.filter(p => (pairCat === 'fav' ? st.favs.includes(p.id) : p.cat === pairCat) && (!q || p.name.toLowerCase().includes(q)));
  return list.map(p => {
    const m = M[p.id]; const ch = m.chg;
    return '<div class="prow" data-pick="' + p.id + '" role="button" tabindex="0"><button class="star ' + (st.favs.includes(p.id) ? 'on' : '') + '" data-fav="' + p.id + '" aria-label="Favourite">★</button>' + ico(p) +
      '<span class="nm"><b>' + esc(p.name) + '</b><small>Payout <em>' + p.pay + '%</em></small></span><span class="px"><b>' + fmtP(m.price, p.dp) + '</b><small class="' + (ch >= 0 ? 'up' : 'dn') + '">' + (ch == null ? '' : (ch >= 0 ? '+' : '') + ch.toFixed(2) + '%') + '</small></span></div>';
  }).join('') || '<p class="empty">Nothing here yet</p>';
}
function openPairs() {
  openSheet('Select trade pair',
    '<div class="tabs">' + [['fav', '★ ' + st.favs.length]].concat(CATS).map(([k, l]) => '<button data-cat="' + k + '" class="' + (k === pairCat ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
    '<div class="search"><input id="pq" placeholder="Search" value="' + esc(pairQ) + '" autocomplete="off"></div><div id="plist">' + pairList() + '</div>');
  const body = $('#sheetBody');
  body.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { pairCat = b.dataset.cat; openPairs(); });
  $('#pq').oninput = e => { pairQ = e.target.value; $('#plist').innerHTML = pairList(); };
  $('#plist').onclick = e => {
    const f = e.target.closest('[data-fav]');
    if (f) { const id = f.dataset.fav; st.favs = st.favs.includes(id) ? st.favs.filter(x => x !== id) : st.favs.concat(id); save(); $('#plist').innerHTML = pairList(); return; }
    const r = e.target.closest('[data-pick]'); if (!r) return;
    st.pair = r.dataset.pick; save(); closeSheet(); loadPair(); updateLive();
  };
  clearInterval(openPairs.t); openPairs.t = setInterval(() => { if ($('#sheet').hidden || !$('#plist')) return clearInterval(openPairs.t); $('#plist').innerHTML = pairList(); }, 1500);
}
$('#pairBtn').onclick = openPairs;

// expiry picker
function openTime() {
  const mode = st.timerMode;
  const btns = mode === 'timer'
    ? TIMERS.map(s => '<button data-tm="' + s + '" class="' + (s === st.timer ? 'on' : '') + '">' + hms(s).replace(/^00:/, '') + '</button>').join('')
    : nextTimes().map(ts => '<button data-at="' + ts + '" class="' + (ts === expiryTs() ? 'on' : '') + '">' + hm(new Date(ts)) + '</button>').join('');
  openSheet('Trade time', '<div class="tsel"><button data-mode="timer" class="' + (mode === 'timer' ? 'on' : '') + '">TIMER</button><button data-mode="time" class="' + (mode === 'time' ? 'on' : '') + '">TIME</button></div><div class="tgrid">' + btns + '</div>');
  const b = $('#sheetBody');
  b.querySelectorAll('[data-mode]').forEach(x => x.onclick = () => { st.timerMode = x.dataset.mode; save(); openTime(); updPayout(); });
  b.querySelectorAll('[data-tm]').forEach(x => x.onclick = () => { st.timer = +x.dataset.tm; save(); updPayout(); closeSheet(); });
  b.querySelectorAll('[data-at]').forEach(x => x.onclick = () => { st.timeAt = +x.dataset.at; save(); updPayout(); closeSheet(); });
}
$('#timeBtn').onclick = openTime;

// amount
const amtIn = $('#amt');
function setAmt(v) {
  v = Math.round(v * 100) / 100;
  if (st.amtPct) v = Math.min(100, Math.max(1, Math.round(v)));
  else v = Math.max(1, Math.min(v, 50000));
  st.amt = v; save(); amtIn.value = v; updPayout();
}
const step = () => st.amtPct ? 1 : st.amt < 10 ? 1 : st.amt < 100 ? 5 : st.amt < 1000 ? 50 : 500;
$('#plus').onclick = () => setAmt(st.amt + step());
$('#minus').onclick = () => setAmt(st.amt - step());
amtIn.addEventListener('change', () => setAmt(parseFloat(amtIn.value.replace(',', '.')) || 1));
amtIn.addEventListener('input', () => { const v = parseFloat(amtIn.value.replace(',', '.')); if (v > 0) { st.amt = v; updPayout(); } });
$('#switchBtn').onclick = () => { st.amtPct = !st.amtPct; st.amt = st.amtPct ? 1 : 10; save(); updPayout(); };
$('#buyBtn').onclick = () => place('up');
$('#sellBtn').onclick = () => place('down');

// chart tool menus
let popOpen = null;
function closePop() { $('#pop').hidden = true; popOpen = null; document.querySelectorAll('.tool').forEach(t => t.classList.remove('on')); }
document.querySelectorAll('.tool').forEach(b => b.onclick = e => {
  e.stopPropagation();
  const k = b.dataset.menu; if (popOpen === k) return closePop();
  closePop(); popOpen = k; b.classList.add('on');
  const pop = $('#pop');
  if (k === 'tf') pop.innerHTML = '<div class="grid">' + TFS.map(([s, l]) => '<button class="opt ' + (s === st.tf ? 'on' : '') + '" data-tf="' + s + '">' + l + '</button>').join('') + '</div>';
  if (k === 'type') pop.innerHTML = [['area', 'Area'], ['candles', 'Candles'], ['bars', 'Bars'], ['heikin', 'Heikin Ashi']].map(([v, l]) => '<button class="opt ' + (v === st.type ? 'on' : '') + '" data-type="' + v + '">' + l + '</button>').join('');
  if (k === 'ind') pop.innerHTML = '<div class="ttl">Indicators</div>' + Object.entries(IND).map(([v, d]) => '<button class="opt ' + (st.ind.includes(v) ? 'on' : '') + '" data-ind="' + v + '"><span class="chk">' + (st.ind.includes(v) ? '✓' : '') + '</span>' + d.name + '</button>').join('');
  if (k === 'draw') pop.innerHTML = '<div class="ttl">Drawings</div><button class="opt" data-draw="h">— Horizontal line</button><button class="opt del" data-draw="clear">🗑 Delete all</button>';
  pop.hidden = false;
});
$('#pop').addEventListener('click', e => {
  e.stopPropagation();
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tf) { st.tf = +b.dataset.tf; save(); closePop(); loadPair(); }
  else if (b.dataset.type) { st.type = b.dataset.type; save(); closePop(); makeSeries(); drawInd(); }
  else if (b.dataset.ind) { const v = b.dataset.ind; st.ind = st.ind.includes(v) ? st.ind.filter(x => x !== v) : st.ind.concat(v); save(); drawInd(); b.classList.toggle('on'); b.querySelector('.chk').textContent = st.ind.includes(v) ? '✓' : ''; }
  else if (b.dataset.draw === 'h') { closePop(); drawMode = true; $('#drawHint').hidden = false; }
  else if (b.dataset.draw === 'clear') { drawLines.forEach(l => { try { series.removePriceLine(l); } catch (err) {} }); drawLines = []; closePop(); }
});
document.addEventListener('click', e => { if (popOpen && !e.target.closest('.pop')) closePop(); const d = $('#acctDrop'); if (!d.hidden && !e.target.closest('#acctDrop,#acctBtn')) { d.hidden = true; $('#acctBtn').setAttribute('aria-expanded', 'false'); } });

// account dropdown
$('#dEmail').textContent = session.email; $('#dId').textContent = 'ID: ' + me.id;
$('#acctBtn').onclick = e => { e.stopPropagation(); const d = $('#acctDrop'); d.hidden = !d.hidden; $('#acctBtn').setAttribute('aria-expanded', String(!d.hidden)); };
function resetBal() { st.balance = START_BAL; save(); updBal(); toast('Demo balance reset', money(START_BAL), 'win'); $('#acctDrop').hidden = true; }
$('#resetBtn').onclick = resetBal;
$('#topupBtn').onclick = () => openSheet('Top up', '<p style="color:var(--muted)">This is a <b style="color:var(--text)">demo account</b>. No real money can be deposited or withdrawn. You can refill your demo balance to ' + money(START_BAL) + ' at any time.</p><button class="btnp" id="refill">Refill demo balance</button>');
document.addEventListener('click', e => { if (e.target.id === 'refill') { resetBal(); closeSheet(); } });
$('#logoutBtn').onclick = () => { try { localStorage.removeItem('bintex_session'); } catch (e) {} location.href = 'login.html'; };

// notifications
$('#bellBtn').onclick = () => {
  $('#bellDot').hidden = true;
  openSheet('Notifications', st.notes.length ? st.notes.map(n => '<div class="note-i"><b>' + esc(n.title) + '</b><small>' + esc(n.body) + ' · ' + new Date(n.t).toLocaleString() + '</small></div>').join('') : '<p class="empty">No notifications yet</p>');
};

// bottom nav views
function openTrades() {
  const open = st.trades.filter(t => t.status === 'open'), done = st.trades.filter(t => t.status !== 'open');
  openSheet('Trades', '<div class="ttl" style="color:var(--muted);font-size:12px;letter-spacing:.1em">OPEN (' + open.length + ')</div>' + (open.length ? open.map(tradeRow).join('') : '<p class="empty">No open trades</p>') +
    '<div class="ttl" style="color:var(--muted);font-size:12px;letter-spacing:.1em;margin-top:18px">CLOSED (' + done.length + ')</div>' + (done.length ? done.slice(0, 100).map(tradeRow).join('') : '<p class="empty">No closed trades yet</p>'), 'trades');
}
function openProfile() {
  const done = st.trades.filter(t => t.status !== 'open');
  const wins = done.filter(t => t.status === 'win').length;
  const pl = done.reduce((s, t) => s + (t.profit || 0), 0);
  openSheet('Profile',
    '<div class="prof"><div class="ava">' + esc((me.nick || session.email)[0].toUpperCase()) + '</div><div><b style="font-size:17px;word-break:break-all">' + esc(session.email) + '</b><div style="color:var(--muted)">ID: ' + me.id + '</div><span class="tag" style="display:inline-block;margin-top:6px">DEMO ACCOUNT</span></div></div>' +
    '<div class="stats"><div><b>' + done.length + '</b><span>Trades</span></div><div><b>' + (done.length ? Math.round(wins / done.length * 100) : 0) + '%</b><span>Win rate</span></div><div><b class="' + (pl >= 0 ? 'up' : 'dn') + '">' + money(pl) + '</b><span>Profit</span></div></div>' +
    '<div class="inp"><label for="nick">Nickname</label><input id="nick" value="' + esc(me.nick || '') + '" maxlength="24" placeholder="Your nickname"></div>' +
    '<button class="btnp" id="saveNick">Save</button><button class="btng" id="resetAll">Reset demo balance</button><button class="btng" style="color:var(--red)" id="lo2">Log out</button>' +
    '<p class="risk-note">Bintex is in demo mode. Prices are live market data; all trades and balances are virtual. Trading real money is risky and you can lose it.</p>', 'profile');
  $('#saveNick').onclick = () => { me.nick = $('#nick').value.trim(); const u = LS.get('bintex_users', {}); if (u[session.email]) { u[session.email].nick = me.nick; LS.set('bintex_users', u); } toast('Saved', '', 'win'); };
  $('#resetAll').onclick = resetBal; $('#lo2').onclick = () => $('#logoutBtn').click();
}
function openHelp() {
  openSheet('Help',
    '<details class="faq"><summary>How does a trade work?</summary><p>Pick a pair, a time and an amount. Press Buy if you think the price will be higher at the end, Sell if lower. If you are right you get your amount back plus the payout %. If you are wrong you lose the amount. Same price = refund.</p></details>' +
    '<details class="faq"><summary>Is the market data real?</summary><p>Yes. Crypto and gold prices come live from Binance, forex prices live from Kraken. Your trades are only on the demo account.</p></details>' +
    '<details class="faq"><summary>Can I deposit real money?</summary><p>No. This is a demo. Use “Top up” to refill your demo balance.</p></details>' +
    '<details class="faq"><summary>Why does a pair say “Reconnecting”?</summary><p>The live price feed dropped. It reconnects automatically; trading on that pair waits until prices come back.</p></details>' +
    '<details class="faq"><summary>Chart tools</summary><p>Use the buttons on the left of the chart: timeframe, chart type (area, candles, bars, Heikin Ashi), indicators (MA, EMA, Bollinger) and horizontal lines.</p></details>', 'help');
}
document.querySelectorAll('.nav button').forEach(b => b.onclick = () => {
  const v = b.dataset.view;
  if (v === 'trade') return closeSheet();
  if (v === 'trades') openTrades(); else if (v === 'profile') openProfile(); else if (v === 'help') openHelp();
});

// clock + loops
setInterval(() => {
  $('#clock').textContent = new Date().toLocaleTimeString();
  settle(); refreshTrades(); renderOpen();
  if (st.timerMode === 'time') updPayout();
  updateLive();
}, 500);

// ---------- start ----------
updBal(); renderOpen();
binanceConnect(); krakenConnect();
loadPair();
updateLive();
})();
