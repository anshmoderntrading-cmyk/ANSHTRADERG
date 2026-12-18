/* Bintex indicators — pure math on candles [{time,open,high,low,close}] (time in unix seconds). */
(function () {
'use strict';
const N = v => new Array(v).fill(null);
const lead = v => { let s = 0; while (s < v.length && v[s] == null) s++; return s; };
function SMA(v, n) { const o = N(v.length), s = lead(v); let sum = 0; for (let i = s; i < v.length; i++) { sum += v[i]; if (i - s >= n) sum -= v[i - n]; if (i - s >= n - 1) o[i] = sum / n; } return o; }
function expo(v, n, a) { const o = N(v.length), s = lead(v); if (v.length - s < n) return o; let e = 0; for (let i = s; i < s + n; i++) e += v[i]; e /= n; o[s + n - 1] = e; for (let i = s + n; i < v.length; i++) { e = v[i] * a + e * (1 - a); o[i] = e; } return o; }
const EMA = (v, n) => expo(v, n, 2 / (n + 1));
const SMMA = (v, n) => expo(v, n, 1 / n);
function WMA(v, n) { const o = N(v.length), s = lead(v), d = n * (n + 1) / 2; for (let i = s + n - 1; i < v.length; i++) { let x = 0; for (let j = 0; j < n; j++) x += v[i - j] * (n - j); o[i] = x / d; } return o; }
const MA = (v, n, t) => ({ sma: SMA, ema: EMA, wma: WMA, smma: SMMA }[t] || SMA)(v, n);
function STD(v, n, m) { const o = N(v.length); for (let i = 0; i < v.length; i++) { if (m[i] == null) continue; let x = 0; for (let j = i - n + 1; j <= i; j++) x += (v[j] - m[i]) ** 2; o[i] = Math.sqrt(x / n); } return o; }
function HH(v, n) { return v.map((_, i) => { if (i < n - 1) return null; let h = -Infinity; for (let j = i - n + 1; j <= i; j++) h = Math.max(h, v[j]); return h; }); }
function LL(v, n) { return v.map((_, i) => { if (i < n - 1) return null; let l = Infinity; for (let j = i - n + 1; j <= i; j++) l = Math.min(l, v[j]); return l; }); }
const TR = c => c.map((k, i) => i ? Math.max(k.high - k.low, Math.abs(k.high - c[i - 1].close), Math.abs(k.low - c[i - 1].close)) : k.high - k.low);
const ATR = (c, n) => SMMA(TR(c), n);
const op = (a, b, f) => a.map((x, i) => x == null || b[i] == null ? null : f(x, b[i]));
const shift = (v, k) => { const o = N(v.length + Math.max(0, k)); v.forEach((x, i) => { const j = i + k; if (j >= 0) o[j] = x; }); return o; };

// series helpers: values array (index-aligned with candles, may be longer for forward shift) -> chart data
function line(c, v, tf) {
  const out = [], n = c.length;
  for (let i = 0; i < v.length; i++) {
    if (v[i] == null || !isFinite(v[i])) continue;
    const t = i < n ? c[i].time : c[n - 1].time + (i - n + 1) * tf;
    out.push({ time: t, value: v[i] });
  }
  return out;
}
function hist(c, v, up, dn, byRise) {
  const out = [];
  v.forEach((x, i) => { if (x == null || !isFinite(x)) return; const prev = v[i - 1]; const rising = byRise ? (prev == null || x >= prev) : x >= 0; out.push({ time: c[i].time, value: x, color: rising ? up : dn }); });
  return out;
}
const H = c => c.map(k => k.high), L = c => c.map(k => k.low), C = c => c.map(k => k.close), MED = c => c.map(k => (k.high + k.low) / 2), TP = c => c.map(k => (k.high + k.low + k.close) / 3);

function psar(c, step, max) {
  const o = N(c.length); if (c.length < 3) return o;
  let up = c[1].close >= c[0].close, af = step, ep = up ? c[0].high : c[0].low, sar = up ? c[0].low : c[0].high;
  for (let i = 1; i < c.length; i++) {
    sar = sar + af * (ep - sar);
    if (up) { sar = Math.min(sar, c[i - 1].low, i > 1 ? c[i - 2].low : c[i - 1].low); if (c[i].low < sar) { up = false; sar = ep; ep = c[i].low; af = step; } else if (c[i].high > ep) { ep = c[i].high; af = Math.min(af + step, max); } }
    else { sar = Math.max(sar, c[i - 1].high, i > 1 ? c[i - 2].high : c[i - 1].high); if (c[i].high > sar) { up = true; sar = ep; ep = c[i].high; af = step; } else if (c[i].low < ep) { ep = c[i].low; af = Math.min(af + step, max); } }
    o[i] = sar;
  }
  return o;
}
function supertrend(c, n, m) {
  const a = ATR(c, n), val = N(c.length), dir = N(c.length); let fu = null, fl = null, upT = true;
  c.forEach((k, i) => {
    if (a[i] == null) return;
    const mid = (k.high + k.low) / 2, bu = mid + m * a[i], bl = mid - m * a[i], pc = i ? c[i - 1].close : k.close;
    fu = fu == null || bu < fu || pc > fu ? bu : fu;
    fl = fl == null || bl > fl || pc < fl ? bl : fl;
    if (upT && k.close < fl) upT = false; else if (!upT && k.close > fu) upT = true;
    val[i] = upT ? fl : fu; dir[i] = upT;
  });
  return [val, dir];
}
function zigzag(c, dev) {
  const o = N(c.length); if (c.length < 2) return o;
  let tr = 0, pi = 0, pv = c[0].close; o[0] = pv; const f = dev / 100;
  for (let i = 1; i < c.length; i++) {
    const hi = c[i].high, lo = c[i].low;
    if (tr === 1 && hi > pv) { o[pi] = null; pi = i; pv = hi; o[i] = hi; }
    else if (tr === -1 && lo < pv) { o[pi] = null; pi = i; pv = lo; o[i] = lo; }
    else if (tr !== 1 && hi >= pv * (1 + f)) { tr = 1; pi = i; pv = hi; o[i] = hi; }
    else if (tr !== -1 && lo <= pv * (1 - f)) { tr = -1; pi = i; pv = lo; o[i] = lo; }
  }
  const last = c.length - 1; if (o[last] == null) o[last] = c[last].close;
  return o;
}
function adx(c, n) {
  const pdm = N(c.length), mdm = N(c.length);
  c.forEach((k, i) => { if (!i) return; const u = k.high - c[i - 1].high, d = c[i - 1].low - k.low; pdm[i] = u > d && u > 0 ? u : 0; mdm[i] = d > u && d > 0 ? d : 0; });
  const tr = TR(c); tr[0] = null;
  const atr = SMMA(tr, n), sp = SMMA(pdm, n), sm = SMMA(mdm, n);
  const pdi = op(sp, atr, (a, b) => b ? 100 * a / b : 0), mdi = op(sm, atr, (a, b) => b ? 100 * a / b : 0);
  const dx = op(pdi, mdi, (a, b) => a + b ? 100 * Math.abs(a - b) / (a + b) : 0);
  return [SMMA(dx, n), pdi, mdi];
}
function aroon(c, n) {
  const up = N(c.length), dn = N(c.length);
  for (let i = n; i < c.length; i++) { let hi = i, lo = i; for (let j = i - n; j <= i; j++) { if (c[j].high >= c[hi].high) hi = j; if (c[j].low <= c[lo].low) lo = j; } up[i] = 100 * (n - (i - hi)) / n; dn[i] = 100 * (n - (i - lo)) / n; }
  return [up, dn];
}
function ao(c) { const m = MED(c); return op(SMA(m, 5), SMA(m, 34), (a, b) => a - b); }
function cci(c, n) { const tp = TP(c), m = SMA(tp, n); return tp.map((x, i) => { if (m[i] == null) return null; let d = 0; for (let j = i - n + 1; j <= i; j++) d += Math.abs(tp[j] - m[i]); d /= n; return d ? (x - m[i]) / (0.015 * d) : 0; }); }
function demarker(c, n) { const mx = N(c.length), mn = N(c.length); c.forEach((k, i) => { if (!i) return; mx[i] = Math.max(k.high - c[i - 1].high, 0); mn[i] = Math.max(c[i - 1].low - k.low, 0); }); const a = SMA(mx, n), b = SMA(mn, n); return op(a, b, (x, y) => x + y ? x / (x + y) : .5); }
function macd(c, f, s, g) { const v = C(c); const m = op(EMA(v, f), EMA(v, s), (a, b) => a - b); const sig = EMA(m, g); return [m, sig, op(m, sig, (a, b) => a - b)]; }
function rsi(c, n) { const v = C(c), g = N(v.length), l = N(v.length); v.forEach((x, i) => { if (!i) return; const d = x - v[i - 1]; g[i] = Math.max(d, 0); l[i] = Math.max(-d, 0); }); return op(SMMA(g, n), SMMA(l, n), (a, b) => b === 0 ? 100 : 100 - 100 / (1 + a / b)); }
function stoch(c, k, d, sl) { const hh = HH(H(c), k), ll = LL(L(c), k); const raw = c.map((x, i) => hh[i] == null ? null : hh[i] - ll[i] ? 100 * (x.close - ll[i]) / (hh[i] - ll[i]) : 50); const K = SMA(raw, sl); return [K, SMA(K, d)]; }
function stc(c, f, s, cyc) {
  const v = C(c); const m = op(EMA(v, f), EMA(v, s), (a, b) => a - b);
  const pass = (x) => { const out = N(x.length); let prev = null; const hh = HH(x.map(y => y == null ? NaN : y), cyc), ll = LL(x.map(y => y == null ? NaN : y), cyc);
    x.forEach((y, i) => { if (y == null || hh[i] == null || !isFinite(hh[i]) || !isFinite(ll[i])) return; const r = hh[i] - ll[i]; const st = r > 0 ? 100 * (y - ll[i]) / r : (prev == null ? 50 : prev); prev = prev == null ? st : prev + .5 * (st - prev); out[i] = prev; }); return out; };
  return pass(pass(m));
}
function vortex(c, n) { const vp = N(c.length), vm = N(c.length); c.forEach((k, i) => { if (!i) return; vp[i] = Math.abs(k.high - c[i - 1].low); vm[i] = Math.abs(k.low - c[i - 1].high); }); const tr = TR(c); tr[0] = null; const sum = (v) => v.map((_, i) => { if (i < n) return null; let s = 0; for (let j = i - n + 1; j <= i; j++) s += v[j]; return s; }); const st = sum(tr); return [op(sum(vp), st, (a, b) => b ? a / b : 0), op(sum(vm), st, (a, b) => b ? a / b : 0)]; }
function willr(c, n) { const hh = HH(H(c), n), ll = LL(L(c), n); return c.map((k, i) => hh[i] == null ? null : hh[i] - ll[i] ? -100 * (hh[i] - k.close) / (hh[i] - ll[i]) : -50); }

const P = (k, label, def, min, max, stepv) => ({ k, label, def, min, max, step: stepv || 1 });
const MAT = { k: 'type', label: 'Type', def: 'ema', opts: [['sma', 'Simple'], ['ema', 'Exponential'], ['wma', 'Weighted'], ['smma', 'Smoothed']] };
const G = '#19B35A', R = '#E5483B';
// each def: name, group, params, colors (default palette), calc(c, p, tf) => [{kind,data,color}], levels
const DEFS = {
  allig: { name: 'Alligator', group: 'trend', params: [P('jaw', 'Jaw period', 13, 2, 100), P('teeth', 'Teeth period', 8, 2, 100), P('lips', 'Lips period', 5, 2, 100)], colors: ['#2F6FEB', '#E5483B', '#19B35A'],
    calc: (c, p, tf, col) => { const m = MED(c); return [[p.jaw, 8], [p.teeth, 5], [p.lips, 3]].map(([n, s], i) => ({ kind: 'line', color: col[i], data: line(c, shift(SMMA(m, n), s), tf) })); } },
  bb: { name: 'Bollinger Bands', group: 'trend', params: [P('n', 'Period', 20, 2, 200), P('dev', 'Deviation', 2, .5, 5, .1)], colors: ['#1E88F5'],
    calc: (c, p, tf, col) => { const v = C(c), m = SMA(v, p.n), s = STD(v, p.n, m); return [{ kind: 'line', color: col[0], data: line(c, m, tf), w: 1 }, { kind: 'line', color: col[0], data: line(c, op(m, s, (a, b) => a + p.dev * b), tf), alpha: .6 }, { kind: 'line', color: col[0], data: line(c, op(m, s, (a, b) => a - p.dev * b), tf), alpha: .6 }]; } },
  env: { name: 'Envelopes', group: 'trend', params: [P('n', 'Period', 14, 2, 200), P('dev', 'Deviation %', .1, .01, 5, .01), MAT], colors: ['#D946EF'],
    calc: (c, p, tf, col) => { const m = MA(C(c), p.n, p.type); return [{ kind: 'line', color: col[0], data: line(c, m.map(x => x == null ? null : x * (1 + p.dev / 100)), tf) }, { kind: 'line', color: col[0], data: line(c, m.map(x => x == null ? null : x * (1 - p.dev / 100)), tf) }]; } },
  fractal: { name: 'Fractal', group: 'trend', params: [], colors: [G, R],
    calc: (c, p, tf, col) => { const up = N(c.length), dn = N(c.length); for (let i = 2; i < c.length - 2; i++) { const h = c[i].high, l = c[i].low; if (h > c[i - 1].high && h > c[i - 2].high && h > c[i + 1].high && h > c[i + 2].high) up[i] = h; if (l < c[i - 1].low && l < c[i - 2].low && l < c[i + 1].low && l < c[i + 2].low) dn[i] = l; } return [{ kind: 'dots', color: col[0], data: line(c, up, tf), r: 3 }, { kind: 'dots', color: col[1], data: line(c, dn, tf), r: 3 }]; } },
  ichi: { name: 'Ichimoku Cloud', group: 'trend', params: [P('t', 'Tenkan-sen', 9, 2, 100), P('k', 'Kijun-sen', 26, 2, 100), P('s', 'Senkou span B', 52, 2, 200)], colors: ['#1E88F5', '#E5483B', '#19B35A', '#F29A12', '#9B59B6'],
    calc: (c, p, tf, col) => { const h = H(c), l = L(c); const mid = n => op(HH(h, n), LL(l, n), (a, b) => (a + b) / 2); const t = mid(p.t), k = mid(p.k), a = op(t, k, (x, y) => (x + y) / 2), b = mid(p.s);
      return [{ kind: 'line', color: col[0], data: line(c, t, tf) }, { kind: 'line', color: col[1], data: line(c, k, tf) }, { kind: 'line', color: col[2], data: line(c, shift(a, p.k), tf), alpha: .8 }, { kind: 'line', color: col[3], data: line(c, shift(b, p.k), tf), alpha: .8 }, { kind: 'line', color: col[4], data: line(c, shift(C(c), -p.k), tf), alpha: .7 }]; } },
  kelt: { name: 'Keltner channel', group: 'trend', params: [P('n', 'Period', 20, 2, 200), P('m', 'Multiplier', 2, .5, 5, .1)], colors: ['#65A30D'],
    calc: (c, p, tf, col) => { const e = EMA(C(c), p.n), a = ATR(c, p.n); return [{ kind: 'line', color: col[0], data: line(c, e, tf) }, { kind: 'line', color: col[0], alpha: .6, data: line(c, op(e, a, (x, y) => x + p.m * y), tf) }, { kind: 'line', color: col[0], alpha: .6, data: line(c, op(e, a, (x, y) => x - p.m * y), tf) }]; } },
  don: { name: 'Donchian channel', group: 'trend', params: [P('n', 'Period', 20, 2, 200)], colors: ['#0EA5A4'],
    calc: (c, p, tf, col) => { const u = HH(H(c), p.n), d = LL(L(c), p.n); return [{ kind: 'line', color: col[0], data: line(c, u, tf) }, { kind: 'line', color: col[0], alpha: .5, data: line(c, op(u, d, (a, b) => (a + b) / 2), tf) }, { kind: 'line', color: col[0], data: line(c, d, tf) }]; } },
  st: { name: 'Supertrend', group: 'trend', params: [P('n', 'ATR period', 10, 2, 100), P('m', 'Multiplier', 3, .5, 10, .1)], colors: [G, R],
    calc: (c, p, tf, col) => { const [v, d] = supertrend(c, p.n, p.m); return [{ kind: 'line', color: col[0], data: line(c, v, tf).map(x => { const i = c.findIndex(k => k.time === x.time); return Object.assign(x, { color: d[i] ? col[0] : col[1] }); }) }]; } },
  ma: { name: 'Moving Average', group: 'trend', params: [P('n', 'Period', 20, 2, 500), MAT], colors: ['#F29A12'],
    calc: (c, p, tf, col) => [{ kind: 'line', color: col[0], data: line(c, MA(C(c), p.n, p.type), tf) }] },
  sar: { name: 'Parabolic SAR', group: 'trend', params: [P('step', 'Step', .02, .001, .5, .001), P('max', 'Maximum', .2, .01, 1, .01)], colors: ['#7C3AED'],
    calc: (c, p, tf, col) => [{ kind: 'dots', color: col[0], data: line(c, psar(c, p.step, p.max), tf), r: 1.6 }] },
  zz: { name: 'Zig Zag', group: 'trend', params: [P('dev', 'Deviation %', .2, .01, 20, .01)], colors: ['#E11D48'],
    calc: (c, p, tf, col) => [{ kind: 'line', color: col[0], data: line(c, zigzag(c, p.dev), tf), w: 2 }] },

  ac: { name: 'Accelerator Oscillator', group: 'osc', params: [], colors: [G, R], levels: [0],
    calc: (c, p, tf, col) => { const a = ao(c); return [{ kind: 'hist', data: hist(c, op(a, SMA(a, 5), (x, y) => x - y), col[0], col[1], true) }]; } },
  adx: { name: 'ADX', group: 'osc', params: [P('n', 'Period', 14, 2, 100)], colors: ['#1E88F5', G, R], levels: [25],
    calc: (c, p, tf, col) => adx(c, p.n).map((v, i) => ({ kind: 'line', color: col[i], data: line(c, v, tf), w: i ? 1 : 2 })) },
  aroon: { name: 'Aroon', group: 'osc', params: [P('n', 'Period', 14, 2, 100)], colors: [G, R], levels: [70, 30],
    calc: (c, p, tf, col) => aroon(c, p.n).map((v, i) => ({ kind: 'line', color: col[i], data: line(c, v, tf) })) },
  ao: { name: 'Awesome Oscillator', group: 'osc', params: [], colors: [G, R], levels: [0],
    calc: (c, p, tf, col) => [{ kind: 'hist', data: hist(c, ao(c), col[0], col[1], true) }] },
  atr: { name: 'Average True Range', group: 'osc', params: [P('n', 'Period', 14, 2, 100)], colors: ['#0EA5A4'],
    calc: (c, p, tf, col) => [{ kind: 'line', color: col[0], data: line(c, ATR(c, p.n), tf) }] },
  bears: { name: 'Bears power', group: 'osc', params: [P('n', 'Period', 13, 2, 100)], colors: [G, R], levels: [0],
    calc: (c, p, tf, col) => { const e = EMA(C(c), p.n); return [{ kind: 'hist', data: hist(c, op(L(c), e, (a, b) => a - b), col[0], col[1]) }]; } },
  bulls: { name: 'Bulls power', group: 'osc', params: [P('n', 'Period', 13, 2, 100)], colors: [G, R], levels: [0],
    calc: (c, p, tf, col) => { const e = EMA(C(c), p.n); return [{ kind: 'hist', data: hist(c, op(H(c), e, (a, b) => a - b), col[0], col[1]) }]; } },
  cci: { name: 'CCI', group: 'osc', params: [P('n', 'Period', 20, 2, 200)], colors: ['#8B5CF6'], levels: [100, -100],
    calc: (c, p, tf, col) => [{ kind: 'line', color: col[0], data: line(c, cci(c, p.n), tf) }] },
  dem: { name: 'DeMarker', group: 'osc', params: [P('n', 'Period', 14, 2, 100)], colors: ['#0EA5E9'], levels: [.7, .3],
    calc: (c, p, tf, col) => [{ kind: 'line', color: col[0], data: line(c, demarker(c, p.n), tf) }] },
  macd: { name: 'MACD', group: 'osc', params: [P('f', 'Fast EMA', 12, 2, 100), P('s', 'Slow EMA', 26, 2, 200), P('g', 'Signal', 9, 2, 100)], colors: ['#1E88F5', '#F29A12', G, R], levels: [0],
    calc: (c, p, tf, col) => { const [m, s, h] = macd(c, p.f, p.s, p.g); return [{ kind: 'hist', data: hist(c, h, col[2], col[3]) }, { kind: 'line', color: col[0], data: line(c, m, tf) }, { kind: 'line', color: col[1], data: line(c, s, tf) }]; } },
  mom: { name: 'Momentum', group: 'osc', params: [P('n', 'Period', 14, 1, 200)], colors: ['#14B8A6'], levels: [100],
    calc: (c, p, tf, col) => { const v = C(c); return [{ kind: 'line', color: col[0], data: line(c, v.map((x, i) => i >= p.n && v[i - p.n] ? x / v[i - p.n] * 100 : null), tf) }]; } },
  osma: { name: 'OsMA', group: 'osc', params: [P('f', 'Fast EMA', 12, 2, 100), P('s', 'Slow EMA', 26, 2, 200), P('g', 'Signal', 9, 2, 100)], colors: [G, R], levels: [0],
    calc: (c, p, tf, col) => [{ kind: 'hist', data: hist(c, macd(c, p.f, p.s, p.g)[2], col[0], col[1], true) }] },
  roc: { name: 'Rate of Change', group: 'osc', params: [P('n', 'Period', 12, 1, 200)], colors: ['#F97316'], levels: [0],
    calc: (c, p, tf, col) => { const v = C(c); return [{ kind: 'line', color: col[0], data: line(c, v.map((x, i) => i >= p.n && v[i - p.n] ? (x - v[i - p.n]) / v[i - p.n] * 100 : null), tf) }]; } },
  rsi: { name: 'RSI', group: 'osc', params: [P('n', 'Period', 14, 2, 100)], colors: ['#8B5CF6'], levels: [70, 30],
    calc: (c, p, tf, col) => [{ kind: 'line', color: col[0], data: line(c, rsi(c, p.n), tf) }] },
  stc: { name: 'Schaff Trend Cycle', group: 'osc', params: [P('f', 'Fast', 23, 2, 100), P('s', 'Slow', 50, 2, 200), P('cyc', 'Cycle', 10, 2, 100)], colors: ['#EC4899'], levels: [75, 25],
    calc: (c, p, tf, col) => [{ kind: 'line', color: col[0], data: line(c, stc(c, p.f, p.s, p.cyc), tf) }] },
  stoch: { name: 'Stochastic Oscillator', group: 'osc', params: [P('k', '%K period', 14, 2, 100), P('d', '%D period', 3, 1, 50), P('sl', 'Slowing', 3, 1, 50)], colors: ['#1E88F5', '#E5483B'], levels: [80, 20],
    calc: (c, p, tf, col) => stoch(c, p.k, p.d, p.sl).map((v, i) => ({ kind: 'line', color: col[i], data: line(c, v, tf) })) },
  vortex: { name: 'Vortex', group: 'osc', params: [P('n', 'Period', 14, 2, 100)], colors: [G, R], levels: [1],
    calc: (c, p, tf, col) => vortex(c, p.n).map((v, i) => ({ kind: 'line', color: col[i], data: line(c, v, tf) })) },
  willr: { name: 'Williams %R', group: 'osc', params: [P('n', 'Period', 14, 2, 100)], colors: ['#06B6D4'], levels: [-20, -80],
    calc: (c, p, tf, col) => [{ kind: 'line', color: col[0], data: line(c, willr(c, p.n), tf) }] },
};

// quick technical summary for the Signals page
function summary(c) {
  if (c.length < 60) return null;
  const last = a => { for (let i = a.length - 1; i >= 0; i--) if (a[i] != null) return a[i]; return null; };
  const close = c[c.length - 1].close, v = C(c), out = [];
  const add = (name, val, sig) => out.push({ name, val, sig });
  const r = last(rsi(c, 14)); add('RSI (14)', r, r < 30 ? 1 : r > 70 ? -1 : 0);
  const [K] = stoch(c, 14, 3, 3); const k = last(K); add('Stochastic (14,3,3)', k, k < 20 ? 1 : k > 80 ? -1 : 0);
  const [m, s] = macd(c, 12, 26, 9); const mv = last(m), sv = last(s); add('MACD (12,26,9)', mv, mv > sv ? 1 : mv < sv ? -1 : 0);
  const cc = last(cci(c, 20)); add('CCI (20)', cc, cc < -100 ? 1 : cc > 100 ? -1 : 0);
  const w = last(willr(c, 14)); add('Williams %R (14)', w, w < -80 ? 1 : w > -20 ? -1 : 0);
  const a = last(ao(c)); add('Awesome Oscillator', a, a > 0 ? 1 : a < 0 ? -1 : 0);
  [10, 20, 50].forEach(n => { const e = last(EMA(v, n)); add('EMA (' + n + ')', e, close > e ? 1 : close < e ? -1 : 0); const sm = last(SMA(v, n)); add('SMA (' + n + ')', sm, close > sm ? 1 : close < sm ? -1 : 0); });
  const score = out.reduce((x, o) => x + o.sig, 0);
  return { rows: out, score, buy: out.filter(o => o.sig > 0).length, sell: out.filter(o => o.sig < 0).length, neutral: out.filter(o => !o.sig).length };
}

window.BXI = Object.assign(window.BXI || {}, { DEFS, summary }); // keep the language picker (i18n.js) on the same object
})();
