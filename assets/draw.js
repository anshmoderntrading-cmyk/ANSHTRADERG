/* Bintex drawing tools — rendered on a canvas over the chart.
   Each tool gets points in pixels {x,y} plus their price/time {p,t}; returns hit segments for selection. */
(function () {
'use strict';
const TOOLS = [
  ['arc', 'Arc', 3], ['cross', 'Cross Line', 1], ['curve', 'Curve', 3], ['cyc', 'Cyclic Lines', 2],
  ['dpr', 'Date and Price Range', 2], ['dr', 'Date Range', 2], ['djc', 'Disjoint Channel', 3], ['ext', 'Extended Line', 2],
  ['fibf', 'Fibonacci Fan', 2], ['fibr', 'Fibonacci Retracement', 2], ['flat', 'Flat Top/Bottom', 3], ['gann', 'Gann Box', 2],
  ['hline', 'Horizontal line', 1], ['pch', 'Parallel Channel', 3], ['pfan', 'Pitchfan', 3], ['pfork', 'Pitchfork', 3],
  ['pr', 'Price Range', 2], ['ray', 'Ray', 2], ['rect', 'Rectangle', 2], ['trend', 'Trend Line', 2], ['tri', 'Triangle', 3], ['vline', 'Vertical line', 1],
].map(([k, name, n]) => ({ k, name, n }));
const FIB = [0, .236, .382, .5, .618, .786, 1];

function alpha(hex, a) { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
const far = (a, b, both) => { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, k = 1e5 / L; return [both ? { x: a.x - dx * k, y: a.y - dy * k } : a, { x: b.x + dx * k, y: b.y + dy * k }]; };
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, p: (a.p + b.p) / 2, t: (a.t + b.t) / 2 });

function render(ctx, d, pts, env) {
  const { W, H, fmtP, fmtT, tf } = env; const col = d.c || '#1E88F5'; const segs = [];
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = alpha(col, .12); ctx.lineWidth = (d.w || 1.6) + (d.sel ? .9 : 0); if (d.ls === 'dash') ctx.setLineDash([7, 5]); else if (d.ls === 'dot') ctx.setLineDash([2, 4]); ctx.font = '600 11px Inter, sans-serif';
  const seg = (a, b) => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); segs.push([a.x, a.y, b.x, b.y]); };
  const poly = (ps, fill) => { ctx.beginPath(); ps.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); if (fill !== false) ctx.fill(); ctx.stroke(); ps.forEach((p, i) => { const q = ps[(i + 1) % ps.length]; segs.push([p.x, p.y, q.x, q.y]); }); };
  const label = (txt, x, y, bg) => { const w = ctx.measureText(txt).width + 10; ctx.save(); ctx.fillStyle = bg || col; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y - 9, w, 18, 4); else ctx.rect(x, y - 9, w, 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(txt, x + 5, y + 4); ctx.restore(); };
  const [a, b, c] = pts;
  const k = d.k;
  if (k === 'hline') { seg({ x: 0, y: a.y }, { x: W, y: a.y }); label(fmtP(a.p), W - ctx.measureText(fmtP(a.p)).width - 16, a.y); }
  else if (k === 'vline') { seg({ x: a.x, y: 0 }, { x: a.x, y: H }); label(fmtT(a.t), a.x + 4, H - 14); }
  else if (k === 'cross') { seg({ x: 0, y: a.y }, { x: W, y: a.y }); seg({ x: a.x, y: 0 }, { x: a.x, y: H }); label(fmtP(a.p), W - ctx.measureText(fmtP(a.p)).width - 16, a.y); }
  else if (k === 'trend' && b) seg(a, b);
  else if (k === 'ray' && b) { const [p, q] = far(a, b); seg(p, q); }
  else if (k === 'ext' && b) { const [p, q] = far(a, b, true); seg(p, q); }
  else if (k === 'rect' && b) poly([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }]);
  else if (k === 'tri' && b) { if (c) poly([a, b, c]); else seg(a, b); }
  else if (k === 'arc' && b) {
    if (!c) seg(a, b);
    else {
      const D = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
      if (Math.abs(D) < 1e-6) { seg(a, c); }
      else {
        const s1 = a.x * a.x + a.y * a.y, s2 = b.x * b.x + b.y * b.y, s3 = c.x * c.x + c.y * c.y;
        const ux = (s1 * (b.y - c.y) + s2 * (c.y - a.y) + s3 * (a.y - b.y)) / D, uy = (s1 * (c.x - b.x) + s2 * (a.x - c.x) + s3 * (b.x - a.x)) / D;
        const r = Math.hypot(a.x - ux, a.y - uy), A1 = Math.atan2(a.y - uy, a.x - ux), A2 = Math.atan2(b.y - uy, b.x - ux), A3 = Math.atan2(c.y - uy, c.x - ux);
        const norm = x => (x % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
        const ccw = !(norm(A2 - A1) < norm(A3 - A1));
        ctx.beginPath(); ctx.arc(ux, uy, r, A1, A3, ccw); ctx.fill(); ctx.stroke();
        for (let i = 0; i <= 24; i++) { const f = i / 24; const sweep = ccw ? -norm(A1 - A3) : norm(A3 - A1); const t0 = A1 + sweep * f, t1 = A1 + sweep * (f + 1 / 24); if (i < 24) segs.push([ux + r * Math.cos(t0), uy + r * Math.sin(t0), ux + r * Math.cos(t1), uy + r * Math.sin(t1)]); }
      }
    }
  }
  else if (k === 'curve' && b) {
    if (!c) seg(a, b);
    else { const cp = { x: 2 * b.x - (a.x + c.x) / 2, y: 2 * b.y - (a.y + c.y) / 2 }; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cp.x, cp.y, c.x, c.y); ctx.stroke();
      let prev = a; for (let i = 1; i <= 20; i++) { const t = i / 20; const q = { x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cp.x + t * t * c.x, y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cp.y + t * t * c.y }; segs.push([prev.x, prev.y, q.x, q.y]); prev = q; } }
  }
  else if (k === 'cyc' && b) { const dx = b.x - a.x; if (Math.abs(dx) < 4) seg({ x: a.x, y: 0 }, { x: a.x, y: H }); else { const st = Math.sign(dx); for (let x = a.x, i = 0; i < 400 && x >= -5 && x <= W + 5; x += dx, i++) { ctx.globalAlpha = i ? .8 : 1; seg({ x, y: 0 }, { x, y: H }); } ctx.globalAlpha = 1; void st; } }
  else if (k === 'dr' && b) {
    ctx.fillRect(Math.min(a.x, b.x), 0, Math.abs(b.x - a.x), H); seg({ x: a.x, y: 0 }, { x: a.x, y: H }); seg({ x: b.x, y: 0 }, { x: b.x, y: H });
    const bars = Math.round(Math.abs(b.t - a.t) / tf); label(bars + ' bars · ' + dur(Math.abs(b.t - a.t)), Math.min(a.x, b.x) + 4, 18);
  }
  else if (k === 'pr' && b) {
    ctx.fillRect(0, Math.min(a.y, b.y), W, Math.abs(b.y - a.y)); seg({ x: 0, y: a.y }, { x: W, y: a.y }); seg({ x: 0, y: b.y }, { x: W, y: b.y });
    const dp = b.p - a.p; label((dp >= 0 ? '+' : '') + fmtP(dp) + ' (' + (dp / a.p * 100).toFixed(2) + '%)', Math.max(4, Math.min(a.x, W - 160)), (a.y + b.y) / 2);
  }
  else if (k === 'dpr' && b) {
    poly([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }]);
    ctx.save(); ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo((a.x + b.x) / 2, a.y); ctx.lineTo((a.x + b.x) / 2, b.y); ctx.moveTo(a.x, (a.y + b.y) / 2); ctx.lineTo(b.x, (a.y + b.y) / 2); ctx.stroke(); ctx.restore();
    const dp = b.p - a.p, bars = Math.round(Math.abs(b.t - a.t) / tf);
    label((dp >= 0 ? '+' : '') + fmtP(dp) + ' (' + (dp / a.p * 100).toFixed(2) + '%) · ' + bars + ' bars · ' + dur(Math.abs(b.t - a.t)), Math.min(a.x, b.x), Math.max(a.y, b.y) + 16, dp >= 0 ? '#19B35A' : '#E5483B');
  }
  else if ((k === 'pch' || k === 'djc' || k === 'flat') && b) {
    if (!c) seg(a, b);
    else {
      let c2;
      if (k === 'pch') { const slope = (b.y - a.y) / ((b.x - a.x) || 1e-9); const off = c.y - (a.y + (c.x - a.x) * slope); c2 = [{ x: a.x, y: a.y + off }, { x: b.x, y: b.y + off }]; }
      else if (k === 'djc') c2 = [c, { x: c.x + (b.x - a.x), y: c.y - (b.y - a.y) }];
      else c2 = [{ x: a.x, y: c.y }, { x: b.x, y: c.y }];
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c2[1].x, c2[1].y); ctx.lineTo(c2[0].x, c2[0].y); ctx.closePath(); ctx.fill();
      seg(a, b); seg(c2[0], c2[1]);
      if (k === 'pch') { ctx.save(); ctx.setLineDash([5, 4]); ctx.globalAlpha = .7; seg(mid(a, c2[0]), mid(b, c2[1])); ctx.restore(); }
    }
  }
  else if (k === 'fibr' && b) {
    const x0 = Math.min(a.x, b.x);
    FIB.forEach((l, i) => {
      const p = b.p + (a.p - b.p) * l, y = b.y + (a.y - b.y) * l;
      if (i) { const yp = b.y + (a.y - b.y) * FIB[i - 1]; ctx.save(); ctx.fillStyle = alpha(col, i % 2 ? .1 : .05); ctx.fillRect(x0, Math.min(y, yp), W - x0, Math.abs(y - yp)); ctx.restore(); }
      seg({ x: x0, y }, { x: W, y }); ctx.save(); ctx.fillStyle = col; ctx.fillText(l + ' (' + fmtP(p) + ')', x0 + 4, y - 4); ctx.restore();
    });
    ctx.save(); ctx.setLineDash([4, 3]); ctx.globalAlpha = .6; seg(a, b); ctx.restore();
  }
  else if (k === 'fibf' && b) {
    FIB.forEach(l => { if (!l) return; const t = { x: b.x, y: a.y + (b.y - a.y) * l }; const [p, q] = far(a, t); ctx.globalAlpha = l === 1 ? 1 : .75; seg(p, q); ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillText(String(l), t.x + 4, t.y - 3); });
    ctx.fillStyle = alpha(col, .12); seg({ x: b.x, y: a.y }, { x: b.x, y: b.y });
  }
  else if (k === 'gann' && b) {
    poly([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }]);
    ctx.save(); ctx.globalAlpha = .55; [.25, .382, .5, .618, .75].forEach(f => { const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; seg({ x, y: a.y }, { x, y: b.y }); seg({ x: a.x, y }, { x: b.x, y }); }); seg(a, b); seg({ x: a.x, y: b.y }, { x: b.x, y: a.y }); ctx.restore();
  }
  else if ((k === 'pfork' || k === 'pfan') && b) {
    if (!c) seg(a, b);
    else {
      const m = mid(b, c);
      if (k === 'pfork') {
        const dx = m.x - a.x, dy = m.y - a.y;
        const [p0, p1] = far(a, m); seg(p0, p1);
        const fb = far(b, { x: b.x + dx, y: b.y + dy }), fc = far(c, { x: c.x + dx, y: c.y + dy });
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(fb[1].x, fb[1].y); ctx.lineTo(fc[1].x, fc[1].y); ctx.lineTo(c.x, c.y); ctx.closePath(); ctx.fill();
        seg(fb[0], fb[1]); seg(fc[0], fc[1]); seg(b, c);
      } else {
        [b, mid(b, m), m, mid(m, c), c].forEach((t, i) => { const [p, q] = far(a, t); ctx.globalAlpha = i === 2 ? 1 : .75; seg(p, q); }); ctx.globalAlpha = 1; seg(b, c);
      }
    }
  }
  else if (b) seg(a, b);
  // handles
  ctx.setLineDash([]);
  if (d.sel || env.placing) pts.forEach(p => { ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
  ctx.restore();
  return segs;
}
function dur(s) { s = Math.round(s); if (s < 3600) return Math.floor(s / 60) + 'm ' + (s % 60) + 's'; if (s < 86400) return Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm'; return Math.floor(s / 86400) + 'd ' + Math.floor(s % 86400 / 3600) + 'h'; }
function hit(segs, x, y) {
  let best = Infinity;
  (segs || []).forEach(([x1, y1, x2, y2]) => { const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy; let t = L ? ((x - x1) * dx + (y - y1) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); best = Math.min(best, Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))); });
  return best;
}
window.BXD = { TOOLS, render, hit };
})();
