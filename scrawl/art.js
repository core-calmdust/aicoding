/* SCRAWL — pencil art. Everything is drawn in code as SVG: wobbly double strokes like a soft graphite pencil, hatching for
   shade, a few smudges. No filters (cheap to animate on phones). window.ScrawlArt.
   rough(d, seed): turns a simple path (M/L/C/Q/Z, absolute) into two slightly different hand-drawn passes.
   icon(id), monster(artId), portrait helpers and map drawing helpers are built on it. */
(function () {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hs = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const f1 = n => Math.round(n * 10) / 10;

/* ---------- parse a tiny path language into segments ---------- */
function parse(d) {
  const t = d.match(/[MLCQZmlcqz]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], out = []; let i = 0, cmd = null, cx = 0, cy = 0, sx = 0, sy = 0;
  const num = () => parseFloat(t[i++]);
  while (i < t.length) {
    if (/[A-Za-z]/.test(t[i])) cmd = t[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (C === 'Z') { out.push(['L', sx, sy]); cx = sx; cy = sy; continue; }
    if (C === 'M') { let x = num(), y = num(); if (rel) { x += cx; y += cy; } out.push(['M', x, y]); cx = sx = x; cy = sy = y; cmd = rel ? 'l' : 'L'; continue; }
    if (C === 'L') { let x = num(), y = num(); if (rel) { x += cx; y += cy; } out.push(['L', x, y]); cx = x; cy = y; continue; }
    if (C === 'Q') { let a = num(), b = num(), x = num(), y = num(); if (rel) { a += cx; b += cy; x += cx; y += cy; } out.push(['Q', a, b, x, y]); cx = x; cy = y; continue; }
    if (C === 'C') { let a = num(), b = num(), c = num(), e = num(), x = num(), y = num(); if (rel) { a += cx; b += cy; c += cx; e += cy; x += cx; y += cy; } out.push(['C', a, b, c, e, x, y]); cx = x; cy = y; continue; }
    i++;
  }
  return out;
}
// one hand-drawn pass: jitter the points, bow straight lines a little, overshoot the ends
function pass(segs, R, amp, k) {
  let d = '', px = 0, py = 0;
  const j = () => (R() - .5) * 2 * amp;
  for (const s of segs) {
    if (s[0] === 'M') { px = s[1] + j(); py = s[2] + j(); d += `M${f1(px)} ${f1(py)}`; continue; }
    if (s[0] === 'L') {
      const x = s[1] + j(), y = s[2] + j(), len = Math.hypot(x - px, y - py), bow = Math.min(len * .04, amp * 1.4) * (R() - .5) * 2;
      const mx = (px + x) / 2 - (y - py) / (len || 1) * bow, my = (py + y) / 2 + (x - px) / (len || 1) * bow;
      d += `Q${f1(mx)} ${f1(my)} ${f1(x)} ${f1(y)}`; px = x; py = y; continue;
    }
    if (s[0] === 'Q') { const x = s[3] + j(), y = s[4] + j(); d += `Q${f1(s[1] + j())} ${f1(s[2] + j())} ${f1(x)} ${f1(y)}`; px = x; py = y; continue; }
    if (s[0] === 'C') { const x = s[5] + j(), y = s[6] + j(); d += `C${f1(s[1] + j())} ${f1(s[2] + j())} ${f1(s[3] + j())} ${f1(s[4] + j())} ${f1(x)} ${f1(y)}`; px = x; py = y; }
  }
  return d;
}
function rough(d, seed, amp) {
  const segs = parse(d), R = rng(seed || hs(d)); amp = amp == null ? .8 : amp;
  return [pass(segs, R, amp, 0), pass(segs, R, amp * 1.15, 1)];
}
// SVG markup for a rough stroke: two passes, the second fainter and thinner
function stroke(d, o) {
  o = o || {}; const [a, b] = rough(d, o.seed, o.amp), w = o.w || 1.6, c = o.c || 'var(--graphite)', op = o.op == null ? 1 : o.op;
  return `<path d="${a}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${f1(.88 * op)}"${o.cls ? ` class="${o.cls}"` : ''}/>` +
         `<path d="${b}" fill="none" stroke="${c}" stroke-width="${f1(w * .55)}" stroke-linecap="round" stroke-linejoin="round" opacity="${f1(.42 * op)}"${o.cls ? ` class="${o.cls}"` : ''}/>`;
}
// hatching inside a closed path (clip), angle in degrees, gap in px
let clipN = 0;
function hatch(d, o) {
  o = o || {}; const id = 'hc' + (++clipN) + '_' + (hs(d) % 9999), gap = o.gap || 3.2, ang = (o.ang == null ? 38 : o.ang) * Math.PI / 180, R = rng(o.seed || hs(d) + 7);
  const segs = parse(d); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  segs.forEach(s => { for (let k = 1; k < s.length; k += 2) { x0 = Math.min(x0, s[k]); x1 = Math.max(x1, s[k]); y0 = Math.min(y0, s[k + 1]); y1 = Math.max(y1, s[k + 1]); } });
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, ca = Math.cos(ang), sa = Math.sin(ang);
  let lines = '';
  for (let t = -r; t <= r; t += gap * (.85 + R() * .3)) {
    const ax = cx - sa * t - ca * r, ay = cy + ca * t - sa * r, bx = cx - sa * t + ca * r, by = cy + ca * t + sa * r;
    lines += `M${f1(ax + (R() - .5))} ${f1(ay + (R() - .5))}L${f1(bx + (R() - .5))} ${f1(by + (R() - .5))}`;
  }
  const cross = o.cross ? (() => { let l = ''; const c2 = Math.cos(ang + 1.4), s2 = Math.sin(ang + 1.4); for (let t = -r; t <= r; t += gap * 1.3) { l += `M${f1(cx - s2 * t - c2 * r)} ${f1(cy + c2 * t - s2 * r)}L${f1(cx - s2 * t + c2 * r)} ${f1(cy + c2 * t + s2 * r)}`; } return l; })() : '';
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})" stroke="${o.c || 'var(--graphite)'}" stroke-width="${o.w || .7}" opacity="${o.op || .55}" stroke-linecap="round"><path d="${lines}${cross}" fill="none"/></g>`;
}
// soft smudge under a shape (graphite rubbed with a finger)
function smudge(cx, cy, rx, ry, op) { return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="var(--graphite)" opacity="${op || .08}"/>`; }
function fill(d, c, op) { return `<path d="${d}" fill="${c}" opacity="${op == null ? 1 : op}"/>`; }
const circ = (cx, cy, r) => `M${cx + r} ${cy}C${cx + r} ${cy + r * .56} ${cx + r * .56} ${cy + r} ${cx} ${cy + r}C${cx - r * .56} ${cy + r} ${cx - r} ${cy + r * .56} ${cx - r} ${cy}C${cx - r} ${cy - r * .56} ${cx - r * .56} ${cy - r} ${cx} ${cy - r}C${cx + r * .56} ${cy - r} ${cx + r} ${cy - r * .56} ${cx + r * 1.02} ${cy + r * .06}`;
const ell = (cx, cy, rx, ry) => `M${cx + rx} ${cy}C${cx + rx} ${cy + ry * .56} ${cx + rx * .56} ${cy + ry} ${cx} ${cy + ry}C${cx - rx * .56} ${cy + ry} ${cx - rx} ${cy + ry * .56} ${cx - rx} ${cy}C${cx - rx} ${cy - ry * .56} ${cx - rx * .56} ${cy - ry} ${cx} ${cy - ry}C${cx + rx * .56} ${cy - ry} ${cx + rx} ${cy - ry * .56} ${cx + rx} ${cy}Z`;

/* ---------- icons (24×24, stroke paths) ---------- */
const ICONS = {
  sword: 'M5 19L17 7M17 7L19 4L20 5L17 7M8 13L11 16M6 18L4 20M14.5 5.5L18.5 9.5',
  shield: 'M12 3L19 6Q19 15 12 21Q5 15 5 6Z M12 7L12 17',
  boot: 'M8 3L8 14L5 16Q4 19 7 19L17 19Q19 19 18 16L13 14L13 3Z M8 8L13 8',
  heart: 'M12 20Q4 14 4 9Q4 5 8 5Q11 5 12 8Q13 5 16 5Q20 5 20 9Q20 14 12 20Z',
  flame: 'M12 21Q6 20 6 14Q6 10 9 7Q9 11 11 11Q10 6 14 3Q14 7 17 10Q19 13 18 16Q17 20 12 21Z',
  bolt: 'M13 3L6 13L11 13L10 21L18 10L13 10Z',
  sun: 'M12 8Q16 8 16 12Q16 16 12 16Q8 16 8 12Q8 8 12 8Z M12 3L12 5M12 19L12 21M3 12L5 12M19 12L21 12M5.5 5.5L7 7M17 17L18.5 18.5M5.5 18.5L7 17M17 7L18.5 5.5',
  dagger: 'M6 18L15 9M15 9L18 4L19 5L15 9M9 12L12 15M7 17L5 19',
  key: 'M8 12Q4 12 4 9Q4 6 8 6Q11 6 11 9Q11 12 8 12Z M11 9L20 9M17 9L17 12M20 9L20 12',
  arrow: 'M4 20L18 6M18 6L13 6M18 6L18 11M4 20L4 16M4 20L8 20',
  track: 'M6 18Q8 12 6 6M12 20Q14 14 12 8M18 18Q20 12 18 6',
  flask: 'M10 3L14 3M10 3L10 9L5 18Q4 21 7 21L17 21Q20 21 19 18L14 9L14 3 M7 15L17 15',
  bomb: 'M11 21Q5 21 5 15Q5 9 11 9Q17 9 17 15Q17 21 11 21Z M14 9L16 6M16 6Q18 4 20 5M19 2L19 3M21 3L20 4',
  potion: 'M10 3L14 3M10 3L10 8Q6 10 6 14Q6 20 12 20Q18 20 18 14Q18 10 14 8L14 3 M7 14L17 14',
  clover: 'M12 12Q8 4 6 8Q4 12 12 12Q4 12 8 16Q12 18 12 12Q16 18 18 15Q20 11 12 12Q20 12 17 8Q14 5 12 12 M12 12Q12 18 10 21',
  coin: 'M12 4Q19 4 19 12Q19 20 12 20Q5 20 5 12Q5 4 12 4Z M12 8L12 16M10 9.5Q10 8 12 8Q14 8 14 9.5M10 14.5Q10 16 12 16Q14 16 14 14.5',
  gem: 'M7 5L17 5L21 10L12 20L3 10Z M3 10L21 10M9 5L8 10L12 20M15 5L16 10L12 20',
  skull: 'M12 3Q19 3 19 10Q19 13 17 14L17 18L7 18L7 14Q5 13 5 10Q5 3 12 3Z M9 9Q10.5 9 10.5 10.5Q10.5 12 9 12Q7.5 12 7.5 10.5Q7.5 9 9 9Z M15 9Q16.5 9 16.5 10.5Q16.5 12 15 12Q13.5 12 13.5 10.5Q13.5 9 15 9Z M10 18L10 16M14 18L14 16M12 13L11.5 14.5L12.5 14.5',
  fang: 'M4 6L20 6M6 6L8 13L10 6M14 6L16 13L18 6M5 6Q4 18 12 19Q20 18 19 6',
  question: 'M8 8Q8 4 12 4Q16 4 16 8Q16 11 12 12L12 15M12 19L12 19.5',
  chest: 'M3 10L21 10L21 20L3 20Z M3 10Q3 5 12 5Q21 5 21 10 M10 12L14 12L14 15L10 15Z',
  lock: 'M6 11L18 11L18 20L6 20Z M8 11L8 8Q8 4 12 4Q16 4 16 8L16 11 M12 14L12 17',
  spikes: 'M3 20L21 20M4 20L6 12L8 20M9 20L11 10L13 20M14 20L16 12L18 20',
  candle: 'M9 10L15 10L15 21L9 21Z M12 10L12 7M12 7Q9 5 12 2Q15 5 12 7Z',
  shop: 'M5 9L19 9L18 20L6 20Z M9 9Q9 4 12 4Q15 4 15 9 M10 14L14 14',
  door: 'M6 21L6 5Q6 3 12 3Q18 3 18 5L18 21Z M15 13L15 13.5 M3 21L21 21',
  crown: 'M4 18L4 8L8 12L12 5L16 12L20 8L20 18Z M4 21L20 21',
  torch: 'M10 21L14 21L15 11L9 11Z M8 11L16 11M12 11Q7 8 10 4Q11 6 12 5Q13 2 15 5Q17 8 12 11',
  eye: 'M3 12Q12 3 21 12Q12 21 3 12Z M12 9Q15 9 15 12Q15 15 12 15Q9 15 9 12Q9 9 12 9Z',
  star: 'M12 3L14.5 9L21 9.5L16 14L17.5 20.5L12 17L6.5 20.5L8 14L3 9.5L9.5 9Z',
  blot: 'M12 5Q16 3 17 7Q21 8 19 12Q21 16 16 17Q14 21 11 18Q6 20 6 15Q2 12 6 9Q6 4 12 5Z',
  relic: 'M12 3L15 8L12 21L9 8Z M6 8L18 8M9 8L12 3L15 8',
  scroll: 'M6 5L18 5Q20 5 20 7Q20 9 18 9L18 19Q18 21 16 21L6 21Q4 21 4 19Q4 17 6 17L6 5 M9 9L15 9M9 12L15 12M9 15L13 15',
  hourglass: 'M6 3L18 3M6 21L18 21M7 3Q7 10 12 12Q17 10 17 3M7 21Q7 14 12 12Q17 14 17 21',
  dice: 'M4 4L20 4L20 20L4 20Z M8 8L8 8.5M16 8L16 8.5M12 12L12 12.5M8 16L8 16.5M16 16L16 16.5',
  reroll: 'M5 12Q5 5 12 5Q17 5 19 9M19 4L19 9L14 9M19 12Q19 19 12 19Q7 19 5 15M5 20L5 15L10 15',
  poison: 'M12 3Q18 11 18 15Q18 21 12 21Q6 21 6 15Q6 11 12 3Z M9 15L15 15M12 12L12 18',
  wave: 'M3 10Q6 7 9 10Q12 13 15 10Q18 7 21 10M3 15Q6 12 9 15Q12 18 15 15Q18 12 21 15',
  portal: 'M12 12Q12 10 14 10Q16 10 16 12Q16 16 12 16Q7 16 7 12Q7 6 12 6Q19 6 19 12Q19 20 12 20',
  pawn: 'M12 3Q15 3 15 6Q15 9 12 9Q9 9 9 6Q9 3 12 3Z M9 9L10 14L7 20L17 20L14 14L15 9',
  gear: 'M18.1 10.6L20.9 10.8L20.9 13.2L18.1 13.4L17.3 15.4L19.1 17.5L17.5 19.1L15.4 17.3L13.4 18.1L13.2 20.9L10.8 20.9L10.6 18.1L8.6 17.3L6.5 19.1L4.9 17.5L6.7 15.4L5.9 13.4L3.1 13.2L3.1 10.8L5.9 10.6L6.7 8.6L4.9 6.5L6.5 4.9L8.6 6.7L10.6 5.9L10.8 3.1L13.2 3.1L13.4 5.9L15.4 6.7L17.5 4.9L19.1 6.5L17.3 8.6Z M12 9Q15 9 15 12Q15 15 12 15Q9 15 9 12Q9 9 12 9Z',
  home: 'M3 11L12 3L21 11M5 9L5 21L19 21L19 9M10 21L10 15L14 15L14 21',
  book: 'M4 5Q8 3 12 6Q16 3 20 5L20 20Q16 18 12 21Q8 18 4 20Z M12 6L12 21',
  trophy: 'M7 4L17 4L17 10Q17 15 12 15Q7 15 7 10Z M7 6L4 6Q4 11 8 11M17 6L20 6Q20 11 16 11M12 15L12 18M8 21L16 21L15 18L9 18Z',
  calendar: 'M4 6L20 6L20 20L4 20Z M4 10L20 10M8 3L8 7M16 3L16 7M8 14L9 14M12 14L13 14M16 14L17 14M8 17L9 17M12 17L13 17',
  map: 'M3 6L9 4L15 6L21 4L21 18L15 20L9 18L3 20Z M9 4L9 18M15 6L15 20',
  party: 'M8 4Q11 4 11 7Q11 10 8 10Q5 10 5 7Q5 4 8 4Z M3 20Q3 13 8 13Q13 13 13 20M16 6Q19 6 19 9Q19 12 16 12Q13 12 13 9Q13 6 16 6Z M14 20Q14 15 18 15Q21 15 21 20',
  play: 'M7 4L19 12L7 20Z',
  close: 'M6 6L18 18M18 6L6 18',
  back: 'M15 5L8 12L15 19',
  next: 'M9 5L16 12L9 19',
  check: 'M5 12L10 17L19 7',
  lockc: 'M6 11L18 11L18 20L6 20Z M8 11L8 8Q8 4 12 4Q16 4 16 8L16 11',
  armor: 'M7 4L12 6L17 4L20 7L18 11L18 20L6 20L6 11L4 7Z M12 6L12 20',
  xp: 'M4 18L9 12L13 15L20 6M15 6L20 6L20 11',
  sound: 'M4 9L8 9L13 5L13 19L8 15L4 15Z M16 9Q18 12 16 15M18.5 7Q22 12 18.5 17',
  globe: 'M12 3Q21 3 21 12Q21 21 12 21Q3 21 3 12Q3 3 12 3Z M3 12L21 12M12 3Q16 8 16 12Q16 16 12 21Q8 16 8 12Q8 8 12 3Z',
  hint: 'M9 17L15 17M10 20L14 20M12 3Q18 3 18 9Q18 12 15 14L15 17L9 17L9 14Q6 12 6 9Q6 3 12 3Z',
  info: 'M12 3Q21 3 21 12Q21 21 12 21Q3 21 3 12Q3 3 12 3Z M12 11L12 17M12 7.5L12 8',
  swarm: 'M7 8L7 8.6M12 6L12 6.6M17 8L17 8.6M9 13L9 13.6M15 13L15 13.6M12 17L12 17.6M5 16L5 16.6M19 16L19 16.6',
  regen: 'M12 5L12 19M5 12L19 12',
  swift: 'M4 8L14 8M7 12L18 12M4 16L14 16M16 6L20 12L16 18',
  ghost: 'M6 20L6 10Q6 4 12 4Q18 4 18 10L18 20L15.5 18L13.5 20L12 18L10.5 20L8.5 18Z M10 10L10 11M14 10L14 11',
  thief: 'M4 9Q12 5 20 9L19 12Q12 9 5 12Z M8 10L8 11M16 10L16 11',
  brute: 'M7 15L7 8Q7 6 9 6L9 11M9 7Q9 5 11 5L11 11M11 6Q11 4 13 4L13 11M13 6Q13 5 15 5L15 12Q18 11 18 14Q17 18 13 20L9 20Q7 18 7 15Z',
  curse: 'M12 3Q16 7 12 11Q8 15 12 19M7 6Q11 9 7 12M17 12Q13 15 17 18',
  undead: 'M8 4L16 4L16 9L14 9L14 20L10 20L10 9L8 9Z',
};
function icon(id, o) {
  o = o || {}; const d = ICONS[id] || ICONS.question;
  const parts = d.split(/(?=M)/).map((p, k) => stroke(p, { seed: hs(id) + k * 13, amp: o.amp == null ? .35 : o.amp, w: o.w || 1.7, c: o.c })).join('');
  return `<svg class="ic ${o.cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${parts}</svg>`;
}

/* ---------- creatures: portraits drawn from shapes (100×100), shaded with hatching ---------- */
// each entry: list of [kind, data, opts]: 's' stroke, 'h' hatch (closed path), 'f' flat fill (accent), 'e' eyes
const B = {
  rat: [['h', 'M20 70Q22 46 46 44Q70 42 78 60Q82 72 70 76L28 77Q20 76 20 70Z', { gap: 4 }], ['s', 'M20 70Q22 46 46 44Q70 42 78 60Q82 72 70 76L28 77Q20 76 20 70Z'], ['s', 'M78 60Q88 56 90 62Q88 66 82 66'], ['s', 'M30 46Q26 34 34 36Q38 40 36 46'], ['s', 'M20 72Q8 78 6 90Q10 92 14 84'], ['e', [[84, 60, 1.6]]], ['s', 'M90 62L96 58M90 63L97 64M30 77L30 82M46 77L46 82M62 77L62 82']],
  slime: [['h', 'M18 82Q14 58 30 42Q42 26 54 30Q76 34 82 58Q88 80 80 82Z', { gap: 3.4, ang: 60 }], ['s', 'M18 82Q14 58 30 42Q42 26 54 30Q76 34 82 58Q88 80 80 82Z'], ['s', 'M30 82Q30 90 34 90Q38 90 38 82M60 82Q60 94 65 94Q70 94 69 82'], ['e', [[42, 54, 3], [62, 52, 3.5]]], ['s', 'M44 66Q52 72 60 66'], ['s', 'M36 38Q40 34 46 36', { op: .5 }]],
  skeleton: [['s', 'M50 12Q66 12 66 28Q66 36 60 40L60 46L40 46L40 40Q34 36 34 28Q34 12 50 12Z'], ['h', 'M42 24Q47 24 47 29Q47 33 42 33Q38 33 38 29Q38 24 42 24Z M58 24Q62 24 62 29Q62 33 58 33Q53 33 53 29Q53 24 58 24Z', { gap: 1.6, op: .9 }], ['s', 'M50 46L50 80M36 54L64 54M38 62L62 62M40 70L60 70M50 80L40 96M50 80L60 96M36 54L24 72L20 84M64 54L76 70L84 64'], ['s', 'M84 40L84 90M80 46L88 46', { w: 2.2 }], ['s', 'M46 40L46 44M50 40L50 44M54 40L54 44']],
  goblin: [['h', 'M30 40Q30 20 50 20Q70 20 70 40Q70 58 50 60Q30 58 30 40Z', { gap: 4 }], ['s', 'M30 40Q30 20 50 20Q70 20 70 40Q70 58 50 60Q30 58 30 40Z'], ['s', 'M30 34L10 26L30 44M70 34L90 26L70 44'], ['e', [[42, 38, 2.4], [58, 38, 2.4]]], ['s', 'M42 50L46 48L50 50L54 48L58 50'], ['s', 'M38 60L32 92M62 60L68 92M38 66L62 66L66 90L34 90Z'], ['s', 'M70 70L86 52M84 50L90 54', { w: 2 }]],
  bat: [['h', 'M50 40Q58 40 58 52Q58 64 50 64Q42 64 42 52Q42 40 50 40Z', { gap: 2.4 }], ['s', 'M50 40Q58 40 58 52Q58 64 50 64Q42 64 42 52Q42 40 50 40Z'], ['s', 'M44 42L42 32L48 40M56 42L58 32L52 40'], ['s', 'M42 50Q30 30 8 36Q16 44 14 52Q22 48 26 56Q32 50 42 56M58 50Q70 30 92 36Q84 44 86 52Q78 48 74 56Q68 50 58 56'], ['h', 'M42 50Q30 30 8 36Q16 44 14 52Q22 48 26 56Q32 50 42 56Z M58 50Q70 30 92 36Q84 44 86 52Q78 48 74 56Q68 50 58 56Z', { gap: 5, op: .35 }], ['e', [[46, 49, 1.6], [54, 49, 1.6]]], ['s', 'M47 56L48 59L49 56M51 56L52 59L53 56']],
  spider: [['h', 'M50 34Q64 34 64 50Q64 66 50 66Q36 66 36 50Q36 34 50 34Z', { gap: 2.2, cross: 1 }], ['s', 'M50 34Q64 34 64 50Q64 66 50 66Q36 66 36 50Q36 34 50 34Z'], ['s', 'M38 44L22 30L10 40M38 50L18 48L6 58M40 58L22 66L14 80M44 63L34 80L32 94M62 44L78 30L90 40M62 50L82 48L94 58M60 58L78 66L86 80M56 63L66 80L68 94'], ['e', [[45, 40, 1.4], [55, 40, 1.4], [48, 36, 1], [52, 36, 1]]], ['s', 'M50 4L50 34', { op: .4, w: .8 }]],
  beetle: [['h', 'M50 26Q72 30 72 58Q72 84 50 86Q28 84 28 58Q28 30 50 26Z', { gap: 3, ang: 80 }], ['s', 'M50 26Q72 30 72 58Q72 84 50 86Q28 84 28 58Q28 30 50 26Z'], ['s', 'M50 30L50 86M36 22Q42 14 50 20Q58 14 64 22M30 44L14 36M30 58L12 60M32 72L16 84M70 44L86 36M70 58L88 60M68 72L84 84M44 18L38 6M56 18L62 6']],
  wisp: [['s', 'M50 88Q30 80 34 58Q38 42 50 30Q48 44 56 46Q60 34 58 20Q76 40 70 64Q66 82 50 88Z'], ['h', 'M50 88Q30 80 34 58Q38 42 50 30Q48 44 56 46Q60 34 58 20Q76 40 70 64Q66 82 50 88Z', { gap: 5, op: .25, ang: 90 }], ['e', [[46, 62, 2.4], [58, 62, 2.4]]], ['s', 'M24 40Q20 34 24 30M78 30Q84 26 82 20M20 70Q14 66 16 60', { op: .45 }]],
  mushroom: [['h', 'M14 50Q16 20 50 18Q84 20 86 50Z', { gap: 3.2 }], ['s', 'M14 50Q16 20 50 18Q84 20 86 50Z'], ['s', 'M38 50L36 86Q50 92 64 86L62 50'], ['s', 'M30 32Q34 28 38 32Q34 36 30 32M58 26Q63 23 67 27Q62 31 58 26M70 40Q74 37 77 41Q73 44 70 40', { op: .7 }], ['e', [[44, 64, 2], [56, 64, 2]]], ['s', 'M46 74Q50 76 54 74'], ['s', 'M20 12L22 8M80 10L82 6M90 30L94 28M8 30L4 28', { op: .4 }]],
  kobold: [['h', 'M34 30Q52 14 70 30L82 36L70 42Q66 54 50 54Q34 54 34 40Z', { gap: 3.6 }], ['s', 'M34 30Q52 14 70 30L82 36L70 42Q66 54 50 54Q34 54 34 40Z'], ['s', 'M40 24L34 10L46 22M60 22L66 8L64 24'], ['e', [[58, 32, 2]]], ['s', 'M40 54L38 86L62 86L60 54M38 70L18 58M62 66L80 80M16 56L20 96', { w: 1.8 }]],
  ghoul: [['h', 'M36 30Q36 12 52 12Q68 12 68 30Q68 44 60 48L44 48Q36 44 36 30Z', { gap: 2.8 }], ['s', 'M36 30Q36 12 52 12Q68 12 68 30Q68 44 60 48L44 48Q36 44 36 30Z'], ['e', [[46, 28, 2.6], [58, 28, 2.6]]], ['s', 'M46 40L48 38L50 41L52 38L54 41L56 38L58 40'], ['s', 'M44 48Q36 60 38 78L30 94M60 48Q70 60 66 78L74 94M40 58L18 70L10 66M64 58L84 70L92 64M12 64L8 70M90 62L94 68'], ['s', 'M40 60Q52 66 64 60M40 68Q52 74 64 68', { op: .5 }]],
  orc: [['h', 'M28 36Q28 14 50 14Q72 14 72 36Q72 56 50 58Q28 56 28 36Z', { gap: 2.6, cross: 1, op: .4 }], ['s', 'M28 36Q28 14 50 14Q72 14 72 36Q72 56 50 58Q28 56 28 36Z'], ['e', [[41, 32, 2.2], [59, 32, 2.2]]], ['s', 'M36 26L46 30M64 26L54 30M40 46Q50 52 60 46M42 48L40 40M58 48L60 40'], ['s', 'M22 58Q50 50 78 58L84 92L16 92Z'], ['h', 'M22 58Q50 50 78 58L84 92L16 92Z', { gap: 4, ang: 100, op: .3 }], ['s', 'M86 30L86 96M78 30Q86 18 94 30Q86 40 78 30', { w: 2.2 }]],
  golem: [['h', 'M30 20L70 20L74 48L26 48Z', { gap: 3.2, ang: 20 }], ['s', 'M30 20L70 20L74 48L26 48Z'], ['s', 'M20 50L80 50L84 84L16 84Z'], ['h', 'M20 50L80 50L84 84L16 84Z', { gap: 5, ang: 70, op: .3 }], ['s', 'M24 84L22 96L44 96L42 84M58 84L56 96L78 96L76 84M16 52L4 76L12 80M84 52L96 76L88 80'], ['e', [[42, 34, 2.4], [58, 34, 2.4]]], ['s', 'M36 62L44 58M56 70L64 64M30 74L36 78', { op: .6 }]],
  wolf: [['h', 'M14 60Q16 40 40 38L56 30L60 20L66 30L80 36L92 48L84 52L74 50Q72 66 60 72L24 74Q14 70 14 60Z', { gap: 3 }], ['s', 'M14 60Q16 40 40 38L56 30L60 20L66 30L80 36L92 48L84 52L74 50Q72 66 60 72L24 74Q14 70 14 60Z'], ['e', [[72, 40, 1.8]]], ['s', 'M24 74L22 92M34 74L36 92M54 72L52 92M62 70L66 92M14 58Q4 50 6 40'], ['s', 'M84 52L86 48M88 50L90 47']],
  mimic: [['s', 'M14 50L86 50L86 88L14 88Z'], ['h', 'M14 50L86 50L86 88L14 88Z', { gap: 5, ang: 0, op: .35 }], ['s', 'M14 50Q12 22 50 18Q88 22 86 50'], ['s', 'M18 50L24 60L30 50L36 62L42 50L48 62L54 50L60 62L66 50L72 60L78 50L84 58'], ['s', 'M18 48L24 40L30 48L36 38L42 48L48 38L54 48L60 38L66 48L72 40L78 48'], ['e', [[36, 32, 3], [64, 32, 3]]], ['s', 'M44 66L56 66L56 76L44 76Z']],
  cultist: [['s', 'M50 10Q70 16 70 40L84 92L16 92L30 40Q30 16 50 10Z'], ['h', 'M50 10Q70 16 70 40L84 92L16 92L30 40Q30 16 50 10Z', { gap: 2.4, cross: 1, op: .38 }], ['h', 'M40 30Q50 22 60 30L58 46L42 46Z', { gap: 1.2, op: .95 }], ['e', [[45, 36, 1.4], [55, 36, 1.4]]], ['s', 'M50 56Q56 62 50 68Q44 62 50 56Z M50 50L50 74', { c: 'var(--blood)' }]],
  knight: [['s', 'M34 16L66 16L68 44Q50 52 32 44Z'], ['h', 'M34 16L66 16L68 44Q50 52 32 44Z', { gap: 2.2, op: .45 }], ['s', 'M36 30L64 30', { w: 3, c: 'var(--paper)' }], ['s', 'M36 30L64 30'], ['s', 'M28 50Q50 44 72 50L78 94L22 94Z'], ['h', 'M28 50Q50 44 72 50L78 94L22 94Z', { gap: 6, ang: 90, op: .25 }], ['s', 'M80 8L80 92M72 22L88 22', { w: 2.2 }], ['e', [[44, 30, 1.6], [56, 30, 1.6]]]],
  ogre: [['h', 'M30 30Q30 10 52 10Q74 10 74 30Q74 46 52 48Q30 46 30 30Z', { gap: 3 }], ['s', 'M30 30Q30 10 52 10Q74 10 74 30Q74 46 52 48Q30 46 30 30Z'], ['e', [[44, 26, 2], [60, 26, 2]]], ['s', 'M42 38Q52 34 62 38M45 37L46 42M59 37L58 42'], ['s', 'M14 50Q52 38 90 50L84 84Q52 94 20 84Z'], ['h', 'M14 50Q52 38 90 50L84 84Q52 94 20 84Z', { gap: 4, ang: 120, op: .3 }], ['s', 'M14 52L4 28Q2 20 10 22L14 34', { w: 2.4 }]],
  serpent: [['s', 'M8 84Q28 92 40 78Q50 64 36 54Q24 44 38 32Q52 22 66 28'], ['s', 'M14 92Q34 100 48 84Q60 68 46 56Q36 48 46 40Q56 34 66 38'], ['h', 'M8 84Q28 92 40 78Q50 64 36 54Q24 44 38 32Q52 22 66 28L66 38Q56 34 46 40Q36 48 46 56Q60 68 48 84Q34 100 14 92Z', { gap: 2.4, cross: 1, op: .35 }], ['s', 'M66 28Q86 22 92 32Q90 40 66 38'], ['e', [[78, 30, 1.6]]], ['s', 'M92 34L98 36M98 32L94 34']],
  gargoyle: [['h', 'M36 34Q36 20 50 20Q64 20 64 34Q64 46 50 48Q36 46 36 34Z', { gap: 2.2 }], ['s', 'M36 34Q36 20 50 20Q64 20 64 34Q64 46 50 48Q36 46 36 34Z'], ['s', 'M38 24L32 10L42 20M62 24L68 10L58 20'], ['s', 'M36 40Q16 18 4 28Q12 34 8 46Q18 42 22 52Q28 46 36 54M64 40Q84 18 96 28Q88 34 92 46Q82 42 78 52Q72 46 64 54'], ['s', 'M38 50L36 84L64 84L62 50M30 84L70 84L74 94L26 94Z'], ['e', [[44, 32, 1.8], [56, 32, 1.8]]]],
  imp: [['h', 'M36 38Q36 22 50 22Q64 22 64 38Q64 52 50 54Q36 52 36 38Z', { gap: 2.6 }], ['s', 'M36 38Q36 22 50 22Q64 22 64 38Q64 52 50 54Q36 52 36 38Z'], ['s', 'M40 26L32 12L44 22M60 26L68 12L56 22'], ['e', [[44, 36, 2], [56, 36, 2]]], ['s', 'M44 46Q50 50 56 46M42 54L40 80L60 80L58 54M58 74Q80 80 82 62Q84 54 90 56'], ['s', 'M16 70L18 74M24 82L26 86M80 30L82 34M12 40L14 44', { op: .6 }]],
  drake: [['h', 'M20 70Q22 50 44 46Q56 30 72 28L88 34L76 42Q74 60 60 70L30 76Z', { gap: 2.8 }], ['s', 'M20 70Q22 50 44 46Q56 30 72 28L88 34L76 42Q74 60 60 70L30 76Z'], ['s', 'M44 46Q34 16 58 8Q54 22 62 30M50 46Q48 26 64 18'], ['e', [[76, 32, 1.6]]], ['s', 'M30 76L28 92M56 70L58 90M20 70Q6 72 4 60'], ['s', 'M88 34Q96 30 98 24M90 38Q98 38 100 34', { c: 'var(--blood)', op: .8 }]],
  // bosses (bigger, more detail)
  ratking: [['h', 'M12 76Q10 48 40 42Q70 36 84 56Q92 70 80 80L22 82Q12 82 12 76Z', { gap: 2.6, cross: 1, op: .4 }], ['s', 'M12 76Q10 48 40 42Q70 36 84 56Q92 70 80 80L22 82Q12 82 12 76Z'], ['s', 'M40 42L34 24L44 32L50 18L56 32L66 22L62 42', { w: 1.9 }], ['f', 'M40 42L34 24L44 32L50 18L56 32L66 22L62 42Z', 'var(--gold)', .35], ['e', [[78, 58, 2.2], [70, 56, 1.4]]], ['s', 'M84 60L96 56M84 62L97 64M12 78Q2 86 8 96M22 82L20 90M40 82L40 90M58 82L58 90M74 80L76 88'], ['s', 'M24 60Q30 56 34 62M48 64Q54 60 58 66', { op: .6 }]],
  bonewarden: [['s', 'M50 8Q68 8 68 26Q68 34 62 38L62 44L38 44L38 38Q32 34 32 26Q32 8 50 8Z'], ['h', 'M42 20Q47 20 47 25Q47 29 42 29Q38 29 38 25Q38 20 42 20Z M58 20Q62 20 62 25Q62 29 58 29Q53 29 53 25Q53 20 58 20Z', { gap: 1.4, op: .95 }], ['s', 'M24 46L76 46L80 92L20 92Z'], ['h', 'M24 46L76 46L80 92L20 92Z', { gap: 2.4, cross: 1, op: .35 }], ['s', 'M38 56L62 56M36 66L64 66M34 76L66 76'], ['s', 'M86 4L86 96M78 14L94 14L86 4', { w: 2.4 }], ['s', 'M8 50L24 46L22 70L8 64Z']],
  inkmother: [['f', 'M10 88Q6 60 22 44Q36 22 56 26Q84 30 90 60Q96 86 86 88Z', 'var(--ink)', .82], ['s', 'M10 88Q6 60 22 44Q36 22 56 26Q84 30 90 60Q96 86 86 88Z'], ['s', 'M18 88Q18 98 24 96M44 88Q42 100 50 98M70 88Q72 96 78 94', { w: 2 }], ['e', [[40, 50, 3.4, 'var(--paper)'], [62, 48, 4, 'var(--paper)']]], ['s', 'M40 66Q52 74 64 66', { c: 'var(--paper)' }], ['s', 'M30 20Q34 12 40 16M70 18Q76 10 82 16', { op: .5 }]],
  mirrorknight: [['s', 'M30 10L70 10L74 40Q50 50 26 40Z'], ['f', 'M30 10L70 10L74 40Q50 50 26 40Z', 'var(--steel)', .35], ['s', 'M34 26L66 26M50 10L50 26'], ['s', 'M22 46Q50 38 78 46L84 96L16 96Z'], ['h', 'M22 46Q50 38 78 46L84 96L16 96Z', { gap: 3, ang: 135, op: .3 }], ['s', 'M4 40L24 40L22 80Q12 88 4 80Z'], ['f', 'M4 40L24 40L22 80Q12 88 4 80Z', 'var(--steel)', .4], ['s', 'M7 48L14 56M8 62L18 72', { c: 'var(--paper)', op: .9 }], ['s', 'M88 6L88 92M80 18L96 18', { w: 2.4 }]],
  broodqueen: [['h', 'M50 30Q68 30 68 50Q68 72 50 76Q32 72 32 50Q32 30 50 30Z', { gap: 2, cross: 1 }], ['s', 'M50 30Q68 30 68 50Q68 72 50 76Q32 72 32 50Q32 30 50 30Z'], ['s', 'M50 30Q58 22 50 12Q42 22 50 30Z'], ['f', 'M44 50Q50 44 56 50Q50 56 44 50Z', 'var(--blood)', .7], ['s', 'M34 42L14 22L4 30M33 50L10 46L2 56M35 60L16 70L8 86M40 70L30 86L28 98M66 42L86 22L96 30M67 50L90 46L98 56M65 60L84 70L92 86M60 70L70 86L72 98', { w: 1.9 }], ['e', [[46, 20, 1.2], [54, 20, 1.2]]], ['s', 'M18 6Q30 14 22 26M84 6Q72 14 80 26', { op: .35, w: .8 }]],
  abbot: [['s', 'M50 6Q72 12 72 40L88 96L12 96L28 40Q28 12 50 6Z'], ['h', 'M50 6Q72 12 72 40L88 96L12 96L28 40Q28 12 50 6Z', { gap: 2.2, cross: 1, op: .42 }], ['h', 'M38 26Q50 16 62 26L60 46L40 46Z', { gap: 1, op: 1 }], ['e', [[45, 34, 1.6, 'var(--paper)'], [55, 34, 1.6, 'var(--paper)']]], ['s', 'M76 30L76 96M70 38L82 38M66 30Q76 20 86 30', { w: 2.2 }], ['s', 'M30 70Q50 60 70 70', { op: .5 }]],
  paperwyrm: [['s', 'M6 80L30 66L22 50L46 44L40 28L66 30L70 12L84 30L96 26L86 40L72 46L76 60L56 62L60 78L36 76L32 92Z'], ['h', 'M6 80L30 66L22 50L46 44L40 28L66 30L70 12L84 30L96 26L86 40L72 46L76 60L56 62L60 78L36 76L32 92Z', { gap: 5, ang: 15, op: .3 }], ['s', 'M30 66L46 44L66 30M22 50L40 28M56 62L72 46M36 76L56 62', { op: .5 }], ['e', [[80, 32, 1.8]]], ['s', 'M86 40Q94 46 98 44', { c: 'var(--blood)' }]],
  eraser: [['s', 'M18 40L70 22L88 52L36 72Z'], ['f', 'M18 40L70 22L88 52L36 72Z', 'var(--rose)', .45], ['s', 'M18 40L26 66L36 72M26 66L78 48L88 52'], ['s', 'M40 34L50 52M56 28L66 46', { op: .4 }], ['e', [[46, 42, 2.4], [62, 36, 2.4]]], ['s', 'M50 56Q58 54 64 48'], ['s', 'M10 80Q30 84 50 80Q70 76 92 80M14 88Q40 92 66 88', { op: .35, w: 3 }]],
  marginlich: [['s', 'M50 8Q66 8 66 24Q66 32 60 36L60 42L40 42L40 36Q34 32 34 24Q34 8 50 8Z'], ['h', 'M43 20Q47 20 47 24Q47 27 43 27Q39 27 39 24Q39 20 43 20Z M57 20Q61 20 61 24Q61 27 57 27Q53 27 53 24Q53 20 57 20Z', { gap: 1.2, op: 1 }], ['f', 'M43 22Q45 22 45 24Q45 26 43 26Q41 26 41 24Q41 22 43 22Z M57 22Q59 22 59 24Q59 26 57 26Q55 26 55 24Q55 22 57 22Z', 'var(--magic)', .9], ['s', 'M36 6L40 12L44 2L50 10L56 2L60 12L64 6'], ['s', 'M26 44Q50 36 74 44L92 96L8 96Z'], ['h', 'M26 44Q50 36 74 44L92 96L8 96Z', { gap: 2.6, cross: 1, op: .32 }], ['s', 'M10 30L10 96M4 30Q10 20 16 30Q10 38 4 30Z', { w: 2 }], ['s', 'M80 20L84 16M88 30L92 28M76 10L78 6', { c: 'var(--magic)', op: .7 }]],
};
function creature(art, o) {
  o = o || {}; const L = B[art] || B.slime, seed = hs(art);
  let s = `<svg class="cr ${o.cls || ''}" viewBox="0 0 100 100" aria-hidden="true">` + smudge(50, 92, 36, 5, .1);
  L.forEach((x, k) => {
    const [kind, d, op] = x, opt = Object.assign({ seed: seed + k * 31 }, op || {});
    if (kind === 's') s += stroke(d, Object.assign({ w: 1.7, amp: .9 }, opt));
    else if (kind === 'h') s += hatch(d, opt);
    else if (kind === 'f') s += fill(d, x[2], x[3]);
    else if (kind === 'e') d.forEach(e => { s += `<circle cx="${e[0]}" cy="${e[1]}" r="${e[2]}" fill="${e[3] || 'var(--graphite)'}"/>`; });
  });
  return s + '</svg>';
}

/* ---------- dice faces (pips) ---------- */
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
function face(v) {
  if (v === 1) return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 30Q62 24 66 36Q78 38 72 50Q80 62 66 66Q62 78 50 72Q38 80 34 66Q20 62 28 50Q22 38 34 36Q38 24 50 30Z" fill="var(--blot)"/><circle cx="74" cy="74" r="3" fill="var(--blot)"/><circle cx="24" cy="30" r="2" fill="var(--blot)"/></svg>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${PIPS[v].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="var(--pip)"/>`).join('')}</svg>`;
}

/* ---------- handwritten-looking digits for big numbers are set in the Klee One face; marks drawn here ---------- */
function slash(seed, w, h) { const R = rng(seed); const x0 = 2 + R() * 3, y0 = h - 3 - R() * 3, x1 = w - 2 - R() * 3, y1 = 3 + R() * 3; return `M${f1(x0)} ${f1(y0)}Q${f1((x0 + x1) / 2 + (R() - .5) * 4)} ${f1((y0 + y1) / 2 + (R() - .5) * 4)} ${f1(x1)} ${f1(y1)}`; }
function cross(seed, w, h) { const R = rng(seed); return `M${f1(2 + R() * 2)} ${f1(2 + R() * 2)}L${f1(w - 2 - R() * 2)} ${f1(h - 2 - R() * 2)}M${f1(w - 2 - R() * 2)} ${f1(2 + R() * 2)}L${f1(2 + R() * 2)} ${f1(h - 2 - R() * 2)}`; }

window.ScrawlArt = { rough, stroke, hatch, smudge, icon, creature, face, slash, cross, circ, ell, hs, rng, ICONS, CREATURES: B };
})();
