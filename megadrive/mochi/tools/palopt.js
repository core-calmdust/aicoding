// PETTANTAN! (Mega Drive): fit pictures drawn in the browser palette (45 letters, bitbox/js/core.js BB.PAL) into the
// Mega Drive's four 16-colour palettes (9-bit colour, index 0 transparent). Each item (an 8×8 tile or a sprite strip)
// uses one palette; some palette slots are fixed, the rest are chosen to make the total error small.
let PAL = null;
const md = {};   // letter -> [r,g,b] on the Mega Drive's 3-bit scale (0..7)
// The VDP's colour DAC is not linear: the 8 steps come out at these levels (measured on hardware; the site's mdcore,
// arcade/retro/md, shows the same table). Rounding v/255*7 on a straight line, as before, lifted the darks and pulled the
// lights down on screen: every colour looked paler and greyer than the arcade's (こあ2 2026-12-14「メガドラはカラーがやや淡め」).
// So each letter takes the 9-bit colour whose output on this curve is nearest (CIEDE2000, see setPal), and letters that are
// different colours in the arcade palette stay different here.
const DAC = [0, 52, 87, 116, 144, 172, 206, 255];
const lab = c => {
  const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
};
// CIEDE2000 colour difference
function de2000(L1,L2,kL=1){const [l1,a1,b1]=L1,[l2,a2,b2]=L2,rad=Math.PI/180;
const C1=Math.hypot(a1,b1),C2=Math.hypot(a2,b2),Cb=(C1+C2)/2,G=0.5*(1-Math.sqrt(Math.pow(Cb,7)/(Math.pow(Cb,7)+Math.pow(25,7))));
const a1p=(1+G)*a1,a2p=(1+G)*a2,C1p=Math.hypot(a1p,b1),C2p=Math.hypot(a2p,b2);
const h=(b,a)=>{if(!a&&!b)return 0;let x=Math.atan2(b,a)/rad;return x<0?x+360:x;};const h1=h(b1,a1p),h2=h(b2,a2p);
const dL=l2-l1,dC=C2p-C1p;let dh=0;if(C1p*C2p){dh=h2-h1;if(dh>180)dh-=360;else if(dh<-180)dh+=360;}
const dH=2*Math.sqrt(C1p*C2p)*Math.sin(dh*rad/2);const Lb=(l1+l2)/2,Cbp=(C1p+C2p)/2;let hb=h1+h2;
if(C1p*C2p){if(Math.abs(h1-h2)>180)hb=(h1+h2+360)/2;else hb=(h1+h2)/2;if(hb>=360)hb-=360;}
const T=1-0.17*Math.cos((hb-30)*rad)+0.24*Math.cos(2*hb*rad)+0.32*Math.cos((3*hb+6)*rad)-0.20*Math.cos((4*hb-63)*rad);
const dth=30*Math.exp(-Math.pow((hb-275)/25,2)),RC=2*Math.sqrt(Math.pow(Cbp,7)/(Math.pow(Cbp,7)+Math.pow(25,7)));
const SL=1+0.015*Math.pow(Lb-50,2)/Math.sqrt(20+Math.pow(Lb-50,2)),SC=1+0.045*Cbp,SH=1+0.015*Cbp*T,RT=-Math.sin(2*dth*rad)*RC;
return Math.sqrt(Math.pow(dL/(kL*SL),2)+Math.pow(dC/SC,2)+Math.pow(dH/SH,2)+RT*(dC/SC)*(dH/SH));}
// a tint turned the other way round (a cream gone bluish, a grey gone pink) reads as a different colour even when the
// difference is small: such candidates come last unless nothing else is near
// and a colour that loses its colourfulness is exactly the paleness this is about: half of the chroma lost is added on
// (a twentieth of any gained: of two near ties, the less garish one — a brown stays brown rather than red)
const hueFlip = (A, B) => { const ca = Math.hypot(A[1], A[2]), cb = Math.hypot(B[1], B[2]), loss = Math.max(0, ca - cb) * 0.5 + Math.max(0, cb - ca) * 0.05; if (ca < 4 || cb < 4) return loss; const cos = (A[1] * B[1] + A[2] * B[2]) / (ca * cb); return loss + (cos < 0 ? 12 : 0); };
const LAB9 = []; for (let i = 0; i < 512; i++) LAB9.push(lab([DAC[i & 7], DAC[(i >> 3) & 7], DAC[i >> 6]]));
// arcade colours closer than this are one colour here (the night sky's two dark blues I and 2, the two skin tones b and
// G): the 3-bit steps cannot show that difference truly, and keeping them apart made the dithered skies cost many more
// backdrop tiles than VRAM has (S1 360 → 444 of 399)
const SAME = 5;
function setPal(p) {
  PAL = p; D.clear();
  const ks = Object.keys(p), L = {}; for (const k of ks) L[k] = lab([1, 3, 5].map(i => parseInt(p[k].slice(i, i + 2), 16)));
  // groups: letters of the same hex, or closer than SAME (joined in chains)
  const grp = {}; ks.forEach(k => { grp[k] = k; }); const root = k => grp[k] === k ? k : (grp[k] = root(grp[k]));
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) if (p[ks[i]].toLowerCase() === p[ks[j]].toLowerCase() || de2000(L[ks[i]], L[ks[j]]) < SAME) grp[root(ks[j])] = root(ks[i]);
  const groups = [...new Set(ks.map(root))].map(r => ks.filter(k => root(k) === r));
  // a group's error on each 9-bit colour (index r | g << 3 | b << 6): the sum of its letters'; its 12 nearest are candidates
  const cand = groups.map(g => LAB9.map((q, i) => [g.reduce((e, k) => e + de2000(L[k], q) + hueFlip(L[k], q), 0), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 12));
  // different groups may not land on one colour (a face's light and shade, white and cream): the assignment with the
  // smallest total error under that rule (Hungarian method)
  const cols = [...new Set(cand.flatMap(c => c.map(x => x[1])))];
  const cost = cand.map(c => { const m = new Map(c.map(x => [x[1], x[0]])); return cols.map(i => m.has(i) ? m.get(i) : 1e6); });
  const hit = hungarian(cost);
  groups.forEach((g, r) => { const i = cols[hit[r]]; for (const k of g) md[k] = [i & 7, (i >> 3) & 7, i >> 6]; });
}
// rows ≤ columns; returns the column of each row (minimum total cost)
function hungarian(a) {
  const n = a.length, m = a[0].length, INF = 1e18, u = new Array(n + 1).fill(0), v = new Array(m + 1).fill(0), pp = new Array(m + 1).fill(0), way = new Array(m + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    pp[0] = i; let j0 = 0; const minv = new Array(m + 1).fill(INF), used = new Array(m + 1).fill(false);
    do {
      used[j0] = true; const i0 = pp[j0]; let d = INF, j1 = 0;
      for (let j = 1; j <= m; j++) if (!used[j]) { const c = a[i0 - 1][j - 1] - u[i0] - v[j]; if (c < minv[j]) { minv[j] = c; way[j] = j0; } if (minv[j] < d) { d = minv[j]; j1 = j; } }
      for (let j = 0; j <= m; j++) if (used[j]) { u[pp[j]] += d; v[j] -= d; } else minv[j] -= d;
      j0 = j1;
    } while (pp[j0] !== 0);
    do { const j1 = way[j0]; pp[j0] = pp[j1]; j0 = j1; } while (j0);
  }
  const r = new Array(n); for (let j = 1; j <= m; j++) if (pp[j]) r[pp[j] - 1] = j - 1; return r;
}
const mdWord = l => { const [r, g, b] = md[l]; return (b << 9) | (g << 5) | (r << 1); };
const rgb8 = l => md[l].map(v => DAC[v]);   // what the screen shows
// redmean distance on 8-bit values
const D = new Map();
function dist(a, b) {
  if (a === b) return 0;
  const k = a < b ? a + b : b + a; let v = D.get(k); if (v != null) return v;
  const A = rgb8(a), B = rgb8(b), rm = (A[0] + B[0]) / 2, dr = A[0] - B[0], dg = A[1] - B[1], db = A[2] - B[2];
  v = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
  D.set(k, v); return v;
}
// error of an item (histogram letter->count) on a palette (array of letters, null = unused); 0 when all colours exist
function itemErr(hist, pal) {
  let e = 0;
  for (const l in hist) { let best = Infinity; for (const p of pal) if (p != null) { const d = dist(l, p); if (d < best) best = d; if (!d) break; } e += best * hist[l]; }
  return e;
}
function nearest(l, pal) { let bi = 1, best = Infinity; for (let i = 1; i < pal.length; i++) { const p = pal[i]; if (p == null) continue; const d = dist(l, p); if (d < best) { best = d; bi = i; } } return bi; }
// pals: [{ slots: [16 letters or null], free: [slot indexes the optimiser may set] }]; items: [{ hist, w, allow: [palette indexes] }]
function optimise(pals, items, iters) {
  iters = iters || 12;
  const assign = () => {
    let tot = 0;
    for (const it of items) { let be = Infinity, bp = it.allow[0]; for (const p of it.allow) { const e = itemErr(it.hist, pals[p].slots); if (e < be) { be = e; bp = p; } } it.pal = bp; it.err = be; tot += be * it.w; }
    return tot;
  };
  // initial fill of the free slots: the most-used colours not already present, palette by palette
  const fill = (pi, pool) => {
    const P = pals[pi]; const have = new Set(P.slots.filter((l, i) => l != null && !P.free.includes(i)));
    const cnt = {}; for (const it of pool) for (const l in it.hist) if (!have.has(l)) cnt[l] = (cnt[l] || 0) + it.hist[l] * it.w;
    const order = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
    P.free.forEach((s, k) => { P.slots[s] = order[k] != null ? order[k] : null; });
  };
  const freeP = pals.map((p, i) => i).filter(i => pals[i].free.length);
  // seed: palette after palette takes the colours the earlier ones serve worst
  for (const pi of freeP) { pals[pi].free.forEach(s => { pals[pi].slots[s] = null; }); }
  for (const pi of freeP) { assign(); const pool = items.filter(it => it.allow.includes(pi) && it.err > 0); fill(pi, pool.length ? pool : items.filter(it => it.allow.includes(pi))); }
  let tot = assign();
  for (let k = 0; k < iters; k++) {
    for (const pi of freeP) { const pool = items.filter(it => it.pal === pi); if (pool.length) fill(pi, pool); }
    const t2 = assign(); if (t2 >= tot - 1e-6) { tot = t2; break; } tot = t2;
  }
  // local search: swap a free slot for any other colour if that lowers the total
  const letters = [...new Set(items.flatMap(it => Object.keys(it.hist)))];
  for (let round = 0; round < 3; round++) {
    let improved = false;
    for (const pi of freeP) for (const s of pals[pi].free) {
      const old = pals[pi].slots[s]; let best = tot, bl = old;
      for (const l of letters.concat([null])) { if (l === old || (l != null && pals[pi].slots.includes(l))) continue; pals[pi].slots[s] = l; const t = assign(); if (t < best - 1e-6) { best = t; bl = l; } }
      pals[pi].slots[s] = bl; tot = assign(); if (bl !== old) improved = true;
    }
    if (!improved) break;
  }
  // a palette left with empty slots while some items still miss colours (a local optimum: one colour at a time does not
  // pay until a whole item's set is there): move the worst item's missing colours in at once, keep it if the total drops
  for (let round = 0; round < 40; round++) {
    let done = false;
    const worst = items.filter(it => it.err > 0).sort((a, b) => b.err * b.w - a.err * a.w);
    for (const it of worst.slice(0, 12)) {
      for (const pi of freeP) {
        if (!it.allow.includes(pi)) continue;
        const P = pals[pi], empty = P.free.filter(s => P.slots[s] == null), miss = Object.keys(it.hist).filter(l => !P.slots.includes(l));
        if (!miss.length || miss.length > empty.length) continue;
        miss.forEach((l, k) => { P.slots[empty[k]] = l; });
        const t = assign(); if (t < tot - 1e-6) { tot = t; done = true; break; }
        miss.forEach((l, k) => { P.slots[empty[k]] = null; }); assign();
      }
      if (done) break;
    }
    if (!done) break;
  }
  return tot;
}
module.exports = { setPal, md, mdWord, dist, itemErr, nearest, optimise, rgb8 };
