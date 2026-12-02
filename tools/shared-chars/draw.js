/* 共通キャラ図鑑 — フェルトと毛糸の手芸風（v4、2026-12-02 ユーザー決定）で1体を描く。
   window.SCDraw.draw(D, { bust }) → Promise<SVG 文字列>（300×300 の箱。bust＝顔の寄り）。
   体は「部品の集まり」（path・円・角丸の四角・文字）で定義し、顔・腕・足・耳・帽子の位置は体の形（マスク）から自動で決める
   （内接円が最大の点＝顔、その高さの左右の端＝腕、真上の輪郭＝耳と帽子）。
   色：淡いパステルのフェルト（名簿の色を白に寄せる）、模様は白を薄く、縫い目は白っぽい糸、目は最初の案3の×ボタン。
   外部の画像素材は使わない。 */
(function () {
'use strict';
let U = 0; const uid = p => p + (++U).toString(36);
const hex = n => typeof n === 'string' ? n : '#' + (n >>> 0).toString(16).padStart(6, '0');
const rgb = h => { h = hex(h).slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const pastel = (c, k) => mix(c, '#ffffff', k == null ? .36 : k);
const f1 = v => Math.round(v * 10) / 10;
/* ---------------- primitives (markup for one fill colour) ---------------- */
const P = d => f => `<path d="${d}" fill="${f}"/>`;
const RR = (x, y, w, h, r) => f => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(r)}" fill="${f}"/>`;
const CI = (x, y, r) => f => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}"/>`;
const EL = (x, y, rx, ry, rot) => f => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${f}"${rot ? ` transform="rotate(${rot} ${f1(x)} ${f1(y)})"` : ''}/>`;
// a glyph made plump: Fredoka 700, fattened by a stroke of the same colour (round joins)
const GL = (ch, x, y, size, fat, rot) => f => { const G = (window.SCGlyphs || {})[ch]; if (!G) return ''; const k = size / 1000, tx = x - (G.x1 + G.x2) / 2 * k; return `<path d="${G.d}" transform="${rot ? `rotate(${rot} ${x} ${y}) ` : ''}translate(${f1(tx)} ${f1(y)}) scale(${k})" fill="${f}" stroke="${f}" stroke-width="${f1(fat / k)}" stroke-linejoin="round"/>`; };
// a rounded polygon (stroke of the same colour rounds the corners)
const RP = (pts, r) => f => `<polygon points="${pts.map(p => p.map(f1).join(',')).join(' ')}" fill="${f}" stroke="${f}" stroke-width="${r * 2}" stroke-linejoin="round"/>`;
const SL = (d, w) => f => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;   // a thick line as a part
const star = (x, y, R, r, n, rot) => { n = n || 5; const p = []; for (let i = 0; i < n * 2; i++) { const a = (rot || 0) + i / (n * 2) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r : R; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } return p; };
const poly = (x, y, R, n, rot) => { const p = []; for (let i = 0; i < n; i++) { const a = (rot || 0) + i / n * Math.PI * 2 - Math.PI / 2; p.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); } return p; };
const heartD = (x, y, s) => `M${x} ${y + 34 * s}C${x - 6 * s} ${y + 26 * s} ${x - 46 * s} ${y + 4 * s} ${x - 46 * s} ${y - 20 * s}C${x - 46 * s} ${y - 40 * s} ${x - 30 * s} ${y - 50 * s} ${x - 16 * s} ${y - 50 * s}C${x - 6 * s} ${y - 50 * s} ${x} ${y - 42 * s} ${x} ${y - 34 * s}C${x} ${y - 42 * s} ${x + 6 * s} ${y - 50 * s} ${x + 16 * s} ${y - 50 * s}C${x + 30 * s} ${y - 50 * s} ${x + 46 * s} ${y - 40 * s} ${x + 46 * s} ${y - 20 * s}C${x + 46 * s} ${y + 4 * s} ${x + 6 * s} ${y + 26 * s} ${x} ${y + 34 * s}z`;
/* part: { m: primitive, c: colour key ('m' main, 's' shade, 'a' accent, 'l' light, 'w' white felt, or a hex), tex: felt texture, st: stitched edge } */
const part = (m, c, o) => { const p = Object.assign({ m, c: c || 'm', tex: true, st: true }, o || {}); if (p.rot) { const m0 = m; p.m = f => `<g transform="rotate(${p.rot} 150 160)">${m0(f)}</g>`; } return p; };
const deco = (m, c, o) => Object.assign({ m, c, tex: false, st: false, deco: true }, o || {});   // drawn on top, not part of the silhouette
/* ---------------- the bodies ----------------
   Each returns { parts, face?: [x, y, s], noArms, feet: [[x, y]…], arms?: [[x, y, rot]…], ground }  (face etc. are found from the
   mask when not given). Sizes: the body sits in about x 60–240, y 40–266. */
const B = {};
const kid = (sh) => sh === 'bean' ? [part(EL(150, 172, 74, 86))] : sh === 'mochi' ? [part(P('M76 250c-14 0-22-10-20-24 6-70 40-124 94-124s88 54 94 124c2 14-6 24-20 24z'))] : [part(CI(150, 168, 84))];
B.digit = o => {   // the numbers 0–9: big plump glyphs
  const n = String(o.n), sz = n === '1' ? 250 : 236;
  return { parts: [part(GL(n, 150, 254, sz, 34))], glyph: true };
};
B.glyph = o => ({ parts: [part(GL(o.g, 150, o.y || 250, o.size || 230, o.fat || 34))], glyph: true });
B.crest = o => ({ parts: kid(o.s), crest: o.n != null ? String(o.n) : { '+': '+', '-': '−', 'x': '×', '/': '÷' }[o.k] || o.k });   // a round kid with a number crown
B.kid = o => ({ parts: kid(o.s || 'ball') });
B.op = o => {
  const k = o.k;
  if (k === '+') return { parts: [part(RP([[124, 70], [176, 70], [176, 130], [236, 130], [236, 182], [176, 182], [176, 246], [124, 246], [124, 182], [64, 182], [64, 130], [124, 130]], 16))], face: [150, 156, 1] };
  if (k === '-') return { parts: [part(RR(52, 120, 196, 84, 42))], face: [150, 160, 1], feet: [[112, 214], [188, 214]] };
  if (k === 'x') return { parts: [part(SL('M86 88L214 236M214 88L86 236', 62))], face: [150, 160, .95] };
  if (k === '/') return { parts: [part(RR(54, 136, 192, 58, 29)), part(CI(150, 86, 30)), part(CI(150, 244, 26))], face: [150, 164, .95] };
  if (k === '=') return { parts: [part(RR(56, 110, 188, 58, 29)), part(RR(56, 182, 188, 58, 29))], face: [150, 140, .95] };
  return { parts: [part(SL('M214 76L86 240', 40)), part(CI(96, 96, 40)), part(CI(204, 220, 40))], face: [204, 220, .8] };   // %
};
B.tile = o => ({ parts: [part(RR(66, 86, 168, 168, 30))], tile: o.t, face: [150, 206, .9] });
B.pencil = () => ({ parts: [part(RR(98, 104, 104, 136, 12)), part(P('M102 108 150 30l48 78z'), '#f7d9b4'), part(P('M139 50 150 30l11 20z'), 'a', { tex: false, st: false }), part(RR(98, 236, 104, 20, 6), '#e3e6f0'), part(RR(102, 252, 96, 18, 9), '#ffc2d2')], face: [150, 170, 1], stripe: [168, 104, 16, 136] });
B.crayon = () => ({ parts: [part(RR(102, 96, 96, 168, 16)), part(P('M110 100c0-30 14-58 40-70 26 12 40 40 40 70z'), 's'), part(RR(102, 132, 96, 92, 6), 'l', { tex: false })], face: [150, 178, .95] });
B.eraser = () => ({ parts: [part(RR(58, 112, 184, 132, 30)), part(RR(58, 112, 72, 132, 30), 'a'), part(RR(100, 112, 30, 132, 0), 'a', { st: false })], face: [180, 178, .95] });
B.ruler = () => ({ parts: [part(RR(104, 44, 92, 220, 18))], ticks: true, face: [158, 160, .9] });
B.triangle = () => ({ parts: [part(RP([[86, 52], [86, 254], [236, 254]], 18))], hole: true, face: [128, 210, .82] });
B.protractor = () => ({ parts: [part(P('M44 236a106 106 0 0 1 212 0z'))], arcTicks: true, face: [150, 196, .95] });
B.notebook = () => ({ parts: [part(RR(76, 62, 152, 196, 16)), part(RR(76, 62, 24, 196, 10), 's')], rings: true, face: [164, 168, 1] });
B.book = () => ({ parts: [part(P('M60 96q45-16 90 4q45-20 90-4v150q-45-16-90 4q-45-20-90-4z')), part(P('M146 100h8v150h-8z'), 's', { st: false })], face: [150, 172, 1] });
B.sharpener = () => ({ parts: [part(RR(76, 112, 148, 136, 24)), part(CI(150, 160, 26), 'w', { tex: false })], face: [150, 210, .85] });
B.glue = () => ({ parts: [part(RR(96, 112, 108, 148, 22)), part(RR(118, 74, 64, 44, 12), 'a'), part(P('M136 74c0-24 4-36 14-36s14 12 14 36z'), 'a')], face: [150, 184, .95] });
B.clip = () => ({ parts: [part(SL('M120 236V92a30 30 0 0 1 60 0v138a20 20 0 0 1-40 0V108', 34))], face: [150, 92, .7] });
B.pin = () => ({ parts: [part(EL(150, 112, 70, 56)), part(RR(120, 150, 60, 40, 14), 's'), part(P('M144 188h12l-6 66z'), '#c9ccd6', { tex: false, st: false })], face: [150, 112, 1] });
B.chalk = () => ({ parts: [part(RR(104, 60, 92, 196, 40))], face: [150, 160, .95] });
B.bag = () => ({ parts: [part(RR(66, 92, 168, 168, 40)), part(P('M66 132a84 60 0 0 1 168 0v36H66z'), 's')], strap: true, face: [150, 212, .95] });
B.calc = () => ({ parts: [part(RR(76, 56, 148, 204, 22)), part(RR(90, 70, 120, 70, 10), '#e7f4e4', { tex: false })], keys: true, face: [150, 106, .84] });
B.abacus = () => ({ parts: [part(RR(60, 72, 180, 174, 18), 's'), part(RR(80, 92, 140, 134, 8), 'l', { tex: false })], beads: true, face: [150, 160, .9] });
B.clock = () => ({ parts: [part(CI(150, 160, 92)), part(CI(150, 160, 70), 'w', { tex: false }), part(CI(96, 74, 22), 'a'), part(CI(204, 74, 22), 'a')], clockHands: true, face: [150, 176, .9] });
B.hourglass = () => ({ parts: [part(RR(80, 48, 140, 22, 11), 's'), part(RR(80, 236, 140, 22, 11), 's'), part(P('M96 70h108c0 50-38 64-38 90s38 40 38 76H96c0-36 38-50 38-76s-38-40-38-90z'), 'l')], sand: true, face: [150, 116, .78] });
B.dice = () => ({ parts: [part(RR(70, 86, 160, 160, 36))], pips: true, face: [150, 172, 1] });
B.coin = () => ({ parts: [part(CI(150, 164, 90)), part(CI(150, 164, 72), 'l', { tex: false })], face: [150, 168, 1] });
B.magnifier = () => ({ parts: [part(SL('M196 210L238 252', 30), 'a'), part(CI(142, 142, 78)), part(CI(142, 142, 58), '#eaf6ff', { tex: false })], face: [142, 150, .95] });
B.scale = () => ({ parts: [part(RR(62, 136, 176, 118, 30)), part(RR(76, 112, 148, 30, 15), 's'), part(RR(132, 128, 36, 14, 4), 's', { st: false })], face: [150, 196, .96] });
B.ball = () => ({ parts: [part(CI(150, 168, 86))] });
B.cube = () => ({ parts: [part(P('M150 60l86 36v104l-86 44-86-44V96z'), 's'), part(P('M150 60l86 36-86 38-86-38z'), 'l'), part(P('M64 96l86 38v110l-86-44z'), 'm')], face: [108, 176, .82] });
B.pyramid = () => ({ parts: [part(RP([[150, 50], [246, 246], [54, 246]], 18))], face: [150, 196, .95] });
B.cone = () => ({ parts: [part(P('M150 44L232 230a82 30 0 0 1-164 0z'))], face: [150, 190, .9] });
B.cylinder = () => ({ parts: [part(P('M78 92v140a72 24 0 0 0 144 0V92z')), part(EL(150, 92, 72, 24), 'l')], face: [150, 172, 1] });
B.hexagon = () => ({ parts: [part(RP(poly(150, 160, 96, 6, Math.PI / 6), 16))], face: [150, 164, 1] });
B.star = () => ({ parts: [part(RP(star(150, 166, 116, 56), 18))], face: [150, 176, .9] });
B.heart = () => ({ parts: [part(P(heartD(150, 176, 1.9)))], face: [150, 156, 1] });
B.moon = () => ({ parts: [part(P('M196 56a106 106 0 1 0 50 152a86 86 0 1 1-50-152z'))], face: [118, 168, .9] });
B.donut = () => ({ parts: [part(P('M150 70c58 0 98 38 98 92s-40 92-98 92-98-38-98-92 40-92 98-92zm0 38c-16 0-28 8-28 18s12 18 28 18 28-8 28-18-12-18-28-18z'), '#f5d7a8'), part(P('M150 78c52 0 88 32 90 76-8 8-18 2-24 10s-16 2-22 8-16 0-24 4c-6-6-12-8-20-8s-14 2-20 8c-8-4-18 2-24-4s-14 0-22-8-16-2-24-10c2-44 38-76 90-76zm0 30c-16 0-28 8-28 18s12 18 28 18 28-8 28-18-12-18-28-18z'), 'm')], sprinkle: true, face: [150, 198, .92] });
B.half = () => ({ parts: [part(P('M60 168a90 90 0 0 1 180 0z')), part(P('M60 176h180a90 90 0 0 1-180 0z'), 'a')], face: [150, 142, .92] });
B.pi = () => ({ parts: [part(RR(56, 78, 188, 46, 23)), part(SL('M112 112v130', 46)), part(SL('M188 112v108q0 24 26 22', 46))], face: [150, 100, .62] });
B.infinity = () => ({ parts: [part(SL('M150 160c-24-34-44-52-68-52a52 52 0 0 0 0 104c24 0 44-18 68-52s44-52 68-52a52 52 0 0 1 0 104c-24 0-44-18-68-52', 40))], face: [82, 160, .66] });
B.icecream = () => ({ parts: [part(P('M104 150l46 112 46-112z'), '#f2c98f'), part(P('M88 150c-14-50 20-96 62-96s76 46 62 96c-10 10-22 6-30 12s-22 0-32 6-22-6-32-6-18 0-30-12z'))], face: [150, 118, .9] });
B.root = () => ({ parts: [part(SL('M46 158l30-12 36 92 50-164h94', 30), 'a'), part(CI(198, 172, 56))], face: [198, 174, .98] });
/* ---- new bodies (2026-12): sudoku, one-stroke, maths, the atlas's games, shapes, school ---- */
B.cell = () => ({ parts: [part(RR(62, 84, 176, 170, 40))], marks: true, face: [150, 186, 1] });
B.block = () => ({ parts: [part(RR(68, 86, 164, 164, 36))], grid3: true, face: [150, 172, 1.02], feet: [[118, 252], [182, 252]] });
B.memo = () => ({ parts: [part(P('M72 70h156v134l-48 48H72z')), part(P('M228 204h-40a8 8 0 0 0-8 8v40z'), 's')], face: [146, 162, 1] });
B.region = () => ({ parts: [part(P('M70 68h96v74h68v112H70z'))], face: [130, 196, 1] });
B.cage = () => ({ parts: [part(P('M150 56c62 0 92 28 92 80v52c0 44-30 66-92 66s-92-22-92-66v-52c0-52 30-80 92-80z'))], cageLine: true, face: [150, 170, 1] });
B.medal = () => ({ parts: [part(P('M112 40h28l22 70h-30z'), 'a'), part(P('M188 40h-28l-22 70h30z'), 's'), part(CI(150, 174, 76)), part(CI(150, 174, 58), 'l', { tex: false })], face: [150, 178, .92] });
B.trophy = () => ({ parts: [part(SL('M86 96c-30 0-30 52 6 52M214 96c30 0 30 52-6 52', 16)), part(P('M84 70h132v40c0 50-30 76-66 76s-66-26-66-76z')), part(RR(134, 184, 32, 30, 6), 's'), part(RR(98, 210, 104, 40, 12), 's')], face: [150, 122, .9] });
B.calendar = () => ({ parts: [part(RR(66, 82, 168, 170, 22), 'w'), part(P('M66 108a26 26 0 0 1 26-26h116a26 26 0 0 1 26 26v24H66z')), part(RR(100, 64, 14, 36, 7), 's'), part(RR(186, 64, 14, 36, 7), 's')], face: [150, 192, .95] });
B.stamp = () => ({ parts: [part(EL(150, 82, 40, 34)), part(RR(132, 104, 36, 60, 12), 's'), part(RR(70, 160, 160, 90, 26))], face: [150, 210, .9] });
B.dot = () => ({ parts: [part(CI(150, 164, 62)), part(P('M150 64a100 100 0 1 1 0 200a100 100 0 1 1 0-200zm0 18a82 82 0 1 0 0 164a82 82 0 1 0 0-164z'), 's')], face: [150, 168, 1.02] });
B.ink = () => ({ parts: [part(P('M150 60c44 0 80 30 84 74 22 6 30 30 14 42 10 18 0 44-28 40-14 26-56 34-82 20-30 14-70 4-78-26-26-6-34-36-12-50-6-46 40-100 102-100z')), part(CI(244, 110, 12)), part(CI(60, 120, 9)), part(EL(220, 252, 12, 8))], face: [150, 168, 1.05] });
B.inkpot = () => ({ parts: [part(RR(124, 56, 52, 40, 10), 's'), part(P('M110 96h80c40 30 52 60 52 96 0 44-36 66-92 66s-92-22-92-66c0-36 12-66 52-96z')), part(RR(82, 200, 136, 36, 6), 'w', { tex: false })], label: true, face: [150, 150, .95] });   // the label sits under the face (2026-12-02)
B.nib = () => ({ parts: [part(P('M150 254c-6-36-62-80-62-140V64h124v50c0 60-56 104-62 140z')), part(CI(150, 140, 10), '#ffffff', { tex: false, st: false })], slit: true, face: [150, 104, .82] });
B.brush = () => ({ parts: [part(RR(134, 28, 32, 98, 14), 's'), part(RR(118, 118, 64, 22, 8), '#d9c08a'), part(P('M104 140h92c26 40 16 92-46 120-62-28-72-80-46-120z'))], face: [150, 192, .92] });
B.quill = () => ({ parts: [part(P('M210 36c34 64 6 150-58 196-10 6-24 4-30-6-24-38 28-150 88-190z')), part(SL('M128 222l-26 36', 7), '#8a7fa8', { tex: false, st: false })], face: [164, 134, .86] });
B.yarn = () => ({ parts: [part(CI(150, 164, 86))], yarn: true, face: [150, 176, 1] });
B.spool = () => ({ parts: [part(RR(72, 56, 156, 34, 16), '#e9cfa6'), part(RR(72, 228, 156, 34, 16), '#e9cfa6'), part(RR(92, 88, 116, 142, 10))], spoolLines: true, face: [150, 160, .95] });
B.cushion = () => ({ parts: [part(P('M62 168c0-56 40-90 88-90s88 34 88 90c0 46-30 82-88 82s-88-36-88-82z')), part(RR(108, 236, 84, 22, 11), 'a')], pins: true, face: [150, 178, 1] });
B.constel = () => ({ parts: [part(RP(star(150, 168, 100, 50, 4), 22))], lines: true, face: [150, 172, .92] });
B.comet = () => ({ parts: [part(P('M214 66c-40 16-110 60-124 84l30 30c24-14 70-84 94-114z'), 'l'), part(CI(116, 186, 70))], face: [116, 190, .95] });
B.planet = () => ({ parts: [part(P('M40 204c-14-30 90-86 196-110 30-6 40 8 18 22-40 26-150 84-206 92z'), 'a', { st: false, back: true }), part(CI(150, 160, 76)), deco(P('M74 170c30 18 120-6 158-40 4 14-2 24-14 30-50 30-120 40-144 10z'), 'a')], face: [150, 152, .96] });
B.squiggle = () => ({ parts: [part(SL('M150 196c30-40 50 40 76 0s34-44 34-44', 38)), part(CI(110, 170, 62))], face: [110, 172, .98] });
B.envelope = () => ({ parts: [part(RR(54, 100, 192, 140, 18)), part(P('M60 108l90 70 90-70'), 'l', { st: false })], flap: true, face: [150, 196, .95] });
B.house = () => ({ parts: [part(RP([[150, 46], [236, 120], [236, 250], [64, 250], [64, 120]], 14))], face: [150, 180, 1] });
B.kite = () => ({ parts: [part(RP([[150, 40], [236, 140], [150, 250], [64, 140]], 14)), part(SL('M150 250c-20 10 10 20-6 30', 6), '#8a7fa8', { tex: false, st: false })], face: [150, 150, .95] });
B.fish = () => ({ parts: [part(P('M60 160c30-60 120-76 160-10l34-34v92l-34-34c-40 66-130 50-160-14z'))], face: [126, 158, .9] });
B.cloud = () => ({ parts: [part(P('M84 236c-36 0-48-48-14-62-8-40 34-66 64-44 14-36 70-36 82 4 34-6 56 28 40 56 30 12 22 46-10 46z'))], face: [150, 192, .95] });
B.drop = () => ({ parts: [part(P('M150 44c40 70 86 106 86 148a86 86 0 0 1-172 0c0-42 46-78 86-148z'))], face: [150, 190, 1] });
B.lantern = () => ({ parts: [part(RR(120, 48, 60, 24, 8), 's'), part(RR(120, 232, 60, 24, 8), 's'), part(EL(150, 152, 86, 88))], lanternLines: true, face: [150, 160, .95] });
B.graph = () => ({ parts: [part(RR(66, 150, 46, 100, 12), 'a'), part(RR(126, 100, 46, 150, 12)), part(RR(186, 70, 46, 180, 12), 's')], face: [150, 160, .7] });
B.pie = () => ({ parts: [part(P('M150 166V74a92 92 0 1 1-90 70z')), part(P('M142 158L56 128a92 92 0 0 1 86-62z'), 'a')], face: [168, 186, .95] });
B.compass = () => ({ parts: [part(SL('M150 120L100 252M150 120l50 132', 24), 's'), part(CI(150, 110, 56)), part(RR(140, 36, 20, 24, 8), 's')], face: [150, 112, .96] });
B.tape = () => ({ parts: [part(RR(62, 86, 176, 168, 56)), part(RR(222, 206, 50, 30, 8), '#fff3a8')], face: [148, 170, 1.02] });
B.beaker = () => ({ parts: [part(P('M88 66h124l-8 16v150a22 22 0 0 1-22 22h-64a22 22 0 0 1-22-22V82z'), '#eaf6ff'), part(P('M96 150h108v82a22 22 0 0 1-22 22h-64a22 22 0 0 1-22-22z'))], face: [150, 196, .9] });
B.flask = () => ({ parts: [part(P('M126 50h48v64l60 112c8 16-2 30-20 30H86c-18 0-28-14-20-30l60-112z'), '#eaf6ff'), part(P('M100 170h100l34 56c8 16-2 30-20 30H86c-18 0-28-14-20-30z'))], face: [150, 210, .85] });
B.weight = () => ({ parts: [part(SL('M110 120c0-50 80-50 80 0', 24), 's'), part(P('M88 130h124l24 108c4 14-6 22-20 22H84c-14 0-24-8-20-22z'))], face: [150, 196, 1] });
B.timer = () => ({ parts: [part(EL(150, 160, 84, 96)), part(RR(140, 52, 20, 18, 6), 's'), part(EL(150, 116, 84, 30), 'l', { tex: false })], face: [150, 188, .95] });
B.pawn = () => ({ parts: [part(RR(76, 222, 148, 36, 18), 's'), part(P('M104 226c4-40 20-64 46-64s42 24 46 64z')), part(RR(108, 150, 84, 22, 11), 's'), part(CI(150, 110, 48))], face: [150, 114, .9] });
B.rook = () => ({ parts: [part(RR(70, 224, 160, 34, 16), 's'), part(P('M92 106h116l-14 118H106z')), part(P('M80 60h30v20h20V60h40v20h20V60h30v54H80z'), 's')], face: [150, 170, .95] });
B.shogi = () => ({ parts: [part(RP([[150, 44], [218, 76], [238, 252], [62, 252], [82, 76]], 14))], kanji: true, face: [150, 196, .95] });
B.stone = () => ({ parts: [part(EL(150, 186, 96, 64))], face: [150, 186, 1] });
B.disk = () => ({ parts: [part(EL(150, 196, 96, 40), 'a'), part(EL(150, 178, 96, 40))], face: [150, 176, .82] });
B.mahjong = () => ({ parts: [part(RR(84, 60, 132, 190, 22), 'w'), part(RR(84, 60, 132, 50, 22))], dots: true, face: [150, 196, .9] });
B.card = () => ({ parts: [part(RR(80, 54, 140, 200, 18), 'w')], suit: true, face: [150, 180, .95] });
B.domino = () => ({ parts: [part(RR(96, 44, 108, 212, 22), 'w')], dominoPips: true, face: [150, 196, .82] });
B.meeple = () => ({ parts: [part(P('M150 44a34 34 0 0 1 22 60c30 6 62 18 62 40 0 14-16 16-34 14l26 84c4 12-6 18-18 18h-30l-28-50-28 50h-30c-12 0-22-6-18-18l26-84c-18 2-34 0-34-14 0-22 32-34 62-40a34 34 0 0 1 22-60z'))], face: [150, 82, .62] });
B.checker = () => ({ parts: [part(EL(150, 222, 92, 32), 's'), part(RR(58, 176, 184, 46, 4), 's'), part(EL(150, 176, 92, 32)), part(RR(58, 130, 184, 46, 4)), part(EL(150, 130, 92, 32), 'l')], face: [150, 190, .86] });
B.ludo = () => ({ parts: [part(P('M110 250l18-104h44l18 104z')), part(CI(150, 112, 46))], face: [150, 116, .9] });
B.bowl = () => ({ parts: [part(P('M48 132h204c0 70-44 118-102 118S48 202 48 132z')), part(EL(150, 132, 102, 20), 's')], seeds: true, face: [150, 190, 1] });
B.rosette = () => ({ parts: [part(RR(64, 76, 172, 172, 22), 'w'), part(RP(star(150, 162, 70, 38, 8), 8))], face: [150, 164, .82] });
B.jigsaw = () => ({ parts: [part(P('M72 96h46a26 26 0 1 1 52 0h46v48a26 26 0 1 1 0 52v52h-52a26 26 0 1 0-52 0H72v-52a26 26 0 1 0 0-52z'))], face: [146, 172, 1] });
B.tangram = () => ({ parts: [part(P('M56 250L150 64l94 186z'), 'm'), part(P('M150 64l47 93H103z'), 'a'), part(P('M103 157h94l-47 93z'), 's')], face: [150, 184, .92] });
B.maze = () => ({ parts: [part(RR(60, 76, 180, 176, 28))], mazeLines: true, face: [150, 170, 1] });
B.slider = () => ({ parts: [part(RR(70, 92, 160, 160, 26))], slideNum: true, face: [150, 196, .9] });
B.balloon = () => ({ parts: [part(EL(150, 136, 80, 92)), part(P('M140 224h20l-4 12h-12z'), 's'), part(SL('M150 236c-14 14 14 16 0 30', 5), '#a89fc8', { tex: false, st: false })], face: [150, 144, 1] });
B.gift = () => ({ parts: [part(RR(68, 128, 164, 124, 16)), part(RR(60, 104, 180, 36, 12), 's'), part(RR(138, 104, 24, 148, 4), 'a')], bow: true, face: [150, 196, .95] });
B.bell = () => ({ parts: [part(P('M150 50c-50 0-70 40-70 96 0 40-10 58-26 70v20h192v-20c-16-12-26-30-26-70 0-56-20-96-70-96z')), part(CI(150, 246, 18), 's')], face: [150, 160, 1] });
B.egg = () => ({ parts: [part(P('M150 48c52 0 86 82 86 130 0 52-38 80-86 80s-86-28-86-80c0-48 34-130 86-130z'))], face: [150, 180, 1] });
B.gem = () => ({ parts: [part(P('M88 74h124l44 56-106 128L44 130z')), part(P('M88 74h124l44 56H44z'), 'l')], face: [150, 176, .9] });
B.octagon = () => ({ parts: [part(RP(poly(150, 162, 98, 8, Math.PI / 8), 14))], face: [150, 168, 1] });
B.pentagon = () => ({ parts: [part(RP(poly(150, 168, 100, 5), 16))], face: [150, 176, 1] });
B.capsule = () => ({ parts: [part(RR(92, 40, 116, 220, 58)), part(RR(92, 150, 116, 110, 0), 'a', { st: false }), part(P('M92 150h116v52a58 58 0 0 1-116 0z'), 'a')], face: [150, 118, .95] });
B.leaf = () => ({ parts: [part(P('M150 254C70 220 60 120 150 44c90 76 80 176 0 210z')), part(SL('M150 250V90', 5), 's', { tex: false, st: false })], face: [150, 168, .9] });
B.flower = () => ({ parts: [...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2 - Math.PI / 2; return part(CI(150 + Math.cos(a) * 62, 160 + Math.sin(a) * 62, 46), 'm'); }), part(CI(150, 160, 56), 'a')], face: [150, 164, .9] });
B.arrow = () => ({ parts: [part(RP([[60, 130], [150, 130], [150, 74], [246, 162], [150, 250], [150, 194], [60, 194]], 14))], face: [128, 164, .9] });
B.ring = () => ({ parts: [part(P('M150 78a88 88 0 1 1 0 176a88 88 0 1 1 0-176zm0 74a20 20 0 1 0 0 40a20 20 0 1 0 0-40z')), part(RP(star(150, 66, 30, 16, 4), 6), 'a')], face: [150, 216, .78] });
B.globe = () => ({ parts: [part(RR(100, 236, 100, 22, 11), 's'), part(SL('M218 84a100 100 0 0 1-30 150', 10), 's', { tex: false }), part(CI(150, 150, 80))], land: true, face: [150, 156, .92] });
B.palette = () => ({ parts: [part(P('M150 60c70 0 104 46 104 92 0 36-26 44-46 40-22-4-30 12-24 30 8 22-6 38-34 38-66 0-102-44-102-100S80 60 150 60z'))], paints: true, face: [126, 164, .92] });
B.marker = () => ({ parts: [part(RR(108, 98, 84, 162, 30)), part(RR(108, 58, 84, 56, 26), 'a'), part(RR(108, 98, 84, 16, 0), 's', { st: false })], face: [150, 180, .9] });
B.scissors = () => ({ parts: [part(SL('M150 160L96 46M150 160L204 46', 24), '#d9dde8'), part(CI(104, 212, 46)), part(CI(196, 212, 46)), part(CI(150, 160, 34), 'a')], face: [150, 164, .74] });
B.case = () => ({ parts: [part(RR(46, 120, 208, 116, 44)), part(SL('M70 140h160', 6), 's', { tex: false, st: false })], face: [150, 192, 1] });
B.folder = () => ({ parts: [part(P('M60 94h64l16 20h96v132H60z'), 's'), part(P('M60 130h180v116H60z'))], face: [150, 192, 1] });
B.bookmark = () => ({ parts: [part(P('M108 44h84v214l-42-36-42 36z'))], face: [150, 132, .92] });
B.lunch = () => ({ parts: [part(RR(60, 120, 180, 128, 26)), part(RR(52, 104, 196, 40, 16), 's'), part(RR(128, 84, 44, 24, 10), 'a')], face: [150, 196, 1] });
B.stopwatch = () => ({ parts: [part(RR(138, 42, 24, 30, 8), 's'), part(RR(124, 34, 52, 16, 8), 's'), part(CI(150, 166, 88)), part(CI(150, 166, 66), 'w', { tex: false })], clockHands: true, face: [150, 180, .88] });
B.rocket = () => ({ parts: [part(P('M150 36c50 30 62 110 40 190h-80c-22-80-10-160 40-190z')), part(P('M110 190l-36 50 40-8z'), 'a'), part(P('M190 190l36 50-40-8z'), 'a'), part(CI(150, 110, 24), '#eaf6ff', { tex: false })], face: [150, 168, .82] });
B.shoe = () => ({ parts: [part(P('M60 150c0-50 30-60 60-60 6 40 46 50 66 56 30 8 60 22 60 56v26H60z')), part(RR(56, 226, 196, 26, 12), 'w')], face: [118, 168, .88] });
B.bolt = () => ({ parts: [part(RP([[170, 40], [86, 166], [146, 166], [124, 258], [216, 120], [156, 120]], 12))], face: [146, 150, .72] });
B.flag = () => ({ parts: [part(RR(76, 44, 16, 214, 8), 's'), part(P('M92 54c50-20 90 20 146 0v108c-56 20-96-20-146 0z'))], check: true, face: [166, 110, .82] });
B.goggles = () => ({ parts: [part(RR(52, 120, 196, 106, 52)), part(CI(108, 170, 36), '#eaf6ff', { tex: false }), part(CI(192, 170, 36), '#eaf6ff', { tex: false })], face: [150, 214, .6] });
B.wheel = () => ({ parts: [part(CI(150, 166, 92), 's'), part(CI(150, 166, 64)), part(CI(150, 166, 24), 'a')], face: [150, 168, .82] });
/* ---- 42 more shapes (2026-12-02, to reach 170+ silhouettes) ---- */
B.button = () => ({ parts: [part(CI(150, 160, 92)), part(CI(150, 160, 74), 'l', { tex: false })], holes4: true, face: [150, 172, .95] });
B.thimble = () => ({ parts: [part(P('M96 250V130c0-50 24-76 54-76s54 26 54 76v120z')), part(RR(88, 230, 124, 26, 12), 's')], pits: true, face: [150, 176, .95] });
B.bulb = () => ({ parts: [part(P('M150 40c52 0 84 38 84 82 0 34-22 52-30 76h-108c-8-24-30-42-30-76 0-44 32-82 84-82z')), part(RR(110, 196, 80, 46, 12), '#d9dde8'), part(RR(124, 238, 52, 20, 10), 's')], face: [150, 128, 1] });
B.paperplane = () => ({ parts: [part(P('M40 168L258 70 196 236 150 194z')), part(P('M150 194l46 42 62-166z'), 's')], face: [150, 160, .8] });
B.crane = () => ({ parts: [part(P('M150 96l70 70-70 70-70-70z')), part(P('M80 166l-46-90 86 70z'), 's'), part(P('M220 166l46-90-86 70z'), 's'), part(P('M150 96l-6-46 26 16z'), 'a')], face: [150, 172, .95] });
B.speech = () => ({ parts: [part(P('M78 64h144c22 0 34 12 34 34v80c0 22-12 34-34 34h-74l-40 40v-40h-30c-22 0-34-12-34-34V98c0-22 12-34 34-34z'))], face: [150, 140, 1] });
B.ticket = () => ({ parts: [part(P('M60 92h180v34a22 22 0 0 0 0 44v34H60v-34a22 22 0 0 0 0-44z'))], perf: true, face: [150, 152, 1] });
B.tag = () => ({ parts: [part(P('M96 70h116l30 40v130H96z')), part(CI(214, 102, 10), '#ffffff', { tex: false })], string: true, face: [160, 172, 1] });
B.key = () => ({ parts: [part(CI(150, 110, 66)), part(RR(132, 160, 36, 100, 12)), part(RR(160, 210, 34, 16, 6)), part(RR(160, 236, 26, 16, 6))], face: [150, 112, 1] });
B.padlock = () => ({ parts: [part(SL('M106 130V100a44 44 0 0 1 88 0v30', 24), '#d9dde8'), part(RR(70, 124, 160, 130, 30))], keyhole: true, face: [150, 178, 1] });
B.magnet = () => ({ parts: [part(SL('M96 220V140a54 54 0 0 1 108 0v80', 50)), part(RR(71, 206, 50, 40, 6), '#e3e6f0'), part(RR(179, 206, 50, 40, 6), '#e3e6f0')], face: [150, 92, .78] });
B.battery = () => ({ parts: [part(RR(128, 42, 44, 22, 8), 's'), part(RR(86, 60, 128, 196, 26)), part(RR(86, 196, 128, 60, 26), 'a', { st: false }), part(P('M86 196h128v34a26 26 0 0 1-26 26h-76a26 26 0 0 1-26-26z'), 'a')], face: [150, 140, 1] });
B.sun = () => ({ parts: [part(RP(star(150, 162, 112, 84, 12), 10), 'a'), part(CI(150, 162, 78))], face: [150, 166, 1] });
B.rainbow = () => ({ parts: [part(P('M34 240a116 116 0 0 1 232 0h-30a86 86 0 0 0-172 0z'), '#ff9e9e'), part(P('M64 240a86 86 0 0 1 172 0h-24a62 62 0 0 0-124 0z'), '#ffe08a'), part(P('M88 240a62 62 0 0 1 124 0z'), '#9fd8f0'), part(CI(52, 242, 28), '#ffffff'), part(CI(248, 242, 28), '#ffffff')], face: [150, 212, .9] });
B.snowflake = () => ({ parts: [part(SL('M150 50v220M55 105l190 110M55 215l190-110', 26)), part(CI(150, 160, 58))], face: [150, 162, .95] });
B.shell = () => ({ parts: [part(P('M150 60c70 0 110 60 100 120-6 40-42 70-100 70S56 220 50 180C40 120 80 60 150 60z')), part(RR(118, 236, 64, 26, 10), 's')], ribs: true, face: [150, 170, .95] });
B.tent = () => ({ parts: [part(RP([[150, 54], [250, 246], [50, 246]], 14)), part(P('M150 140l-30 106h60z'), 's')], face: [150, 168, .8] });
B.umbrella = () => ({ parts: [part(P('M40 150a110 96 0 0 1 220 0c-18-10-36-10-55 0-18-10-37-10-55 0-18-10-37-10-55 0-18-10-37-10-55 0z')), part(SL('M150 150v86q0 22-22 18', 10), '#a89fc8', { tex: false })], face: [150, 112, 1] });
B.boat = () => ({ parts: [part(P('M150 50v120h70z'), 'w'), part(P('M140 70v100H84z'), 'l'), part(P('M50 176h200l-30 70H80z'))], face: [150, 210, .82] });
B.train = () => ({ parts: [part(RR(70, 80, 160, 150, 30)), part(RR(90, 100, 120, 60, 14), '#eaf6ff', { tex: false }), part(CI(110, 236, 18), 's'), part(CI(190, 236, 18), 's')], face: [150, 196, .82] });
B.ufo = () => ({ parts: [part(P('M96 138a54 54 0 0 1 108 0z'), '#eaf6ff'), part(EL(150, 160, 106, 38)), part(EL(150, 196, 60, 16), 's')], lights: true, face: [150, 116, .62] });
B.mug = () => ({ parts: [part(SL('M206 120c40 0 40 70 0 70', 18)), part(RR(80, 90, 128, 160, 26))], face: [144, 172, 1] });
B.onigiri = () => ({ parts: [part(RP([[150, 56], [246, 236], [54, 236]], 36), 'w'), part(RR(116, 180, 68, 68, 6), '#5b5577')], face: [150, 160, .9] });
B.pudding = () => ({ parts: [part(P('M82 250l18-130h100l18 130z')), part(P('M100 120c0-30 22-44 50-44s50 14 50 44c-18 10-28 0-50 6s-32 4-50-6z'), '#d9b08a'), part(CI(150, 62, 16), '#ff8f9a')], face: [150, 188, 1] });
B.cupcake = () => ({ parts: [part(P('M78 168h144l-18 86H96z'), 'a'), part(P('M66 172c-10-50 30-90 84-96 54 6 94 46 84 96z')), part(CI(150, 70, 16), '#ff8f9a')], face: [150, 142, .9] });
B.cookie = () => ({ parts: [part(P('M150 72a90 90 0 1 0 88 72c-16 6-34-8-30-24-18 4-34-12-28-30-14-4-24-12-30-18z'))], chips: true, face: [142, 174, 1] });
B.macaron = () => ({ parts: [part(RR(66, 92, 168, 64, 32)), part(RR(72, 150, 156, 18, 6), 'w'), part(RR(66, 166, 168, 64, 32))], face: [150, 198, .86] });
B.candy = () => ({ parts: [part(P('M80 160l-46-40v80z'), 'a'), part(P('M220 160l46-40v80z'), 'a'), part(EL(150, 160, 80, 62))], swirl: true, face: [150, 166, .95] });
B.apple = () => ({ parts: [part(P('M150 96c-30-22-96-16-96 56 0 60 42 104 70 104 12 0 18-6 26-6s14 6 26 6c28 0 70-44 70-104 0-72-66-78-96-56z')), part(SL('M150 96c-2-20 4-34 14-42', 8), '#d9b08a', { tex: false })], face: [150, 174, 1] });
B.acorn = () => ({ parts: [part(P('M90 140c0 70 30 110 60 116 30-6 60-46 60-116z')), part(P('M74 142c0-46 34-70 76-70s76 24 76 70z'), '#d9b08a'), part(RR(144, 50, 12, 26, 6), '#d9b08a')], face: [150, 190, .95] });
B.mushroom = () => ({ parts: [part(RR(112, 160, 76, 96, 30), 'w'), part(P('M44 170c0-70 50-112 106-112s106 42 106 112z'))], dots: false, spots: true, face: [150, 206, .78] });
B.cactus = () => ({ parts: [part(SL('M90 170v-40M210 150v-40', 34)), part(SL('M90 170q0 20 30 20M210 150q0 20-30 20', 30)), part(RR(112, 60, 76, 190, 38)), part(P('M96 230h108l-10 30H106z'), '#d9b08a')], face: [150, 150, .9] });
B.pot = () => ({ parts: [part(P('M84 150h132l-18 104h-96z'), '#d9b08a'), part(RR(74, 136, 152, 28, 10), '#d9b08a'), part(EL(116, 96, 30, 18, -30), 'a'), part(EL(184, 96, 30, 18, 30), 'a'), part(SL('M150 140V90', 10), 'a')], face: [150, 198, .9] });
B.cherry = () => ({ parts: [part(SL('M110 170c10-60 30-100 60-120M196 160c-6-50-16-80-26-110', 8), '#7cc47a', { tex: false }), part(CI(106, 196, 56)), part(CI(200, 186, 46))], face: [106, 200, .95] });
B.snowman = () => ({ parts: [part(CI(150, 206, 62), 'w'), part(CI(150, 112, 52), 'w'), part(RR(96, 150, 108, 16, 8))], face: [150, 114, 1] });
B.mitten = () => ({ parts: [part(P('M96 250V120c0-40 22-62 54-62s54 22 54 62v130z')), part(EL(214, 150, 22, 36, 25)), part(RR(88, 226, 124, 32, 14), 'w')], face: [150, 150, .95] });
B.sock = () => ({ parts: [part(P('M110 50h80v110c40 10 62 40 56 70-6 26-36 30-60 20l-62-26c-20-8-14-30-14-50z')), part(RR(106, 50, 88, 30, 10), 'w')], face: [150, 130, .9] });
B.pinwheel = () => ({ parts: [part(SL('M150 160v100', 10), '#c9a65a', { tex: false }), ...[0, 1, 2, 3].map(i => part(P('M150 160l0-90a46 46 0 0 1 46 46z'), ['m', 'a', 'l', 's'][i], { rot: i * 90 })), part(CI(150, 160, 40))], face: [150, 160, .8] });
B.crownb = () => ({ parts: [part(P('M60 230l-8-130 50 44 48-80 48 80 50-44-8 130z')), part(RR(56, 214, 188, 36, 12), 's')], jewels: true, face: [150, 180, .9] });
B.shield = () => ({ parts: [part(P('M150 46c40 18 70 22 96 22 0 110-30 160-96 192-66-32-96-82-96-192 26 0 56-4 96-22z'))], face: [150, 152, 1] });
B.musicnote = () => ({ parts: [part(SL('M196 210V60l40 18', 24)), part(EL(150, 210, 64, 50, -20))], face: [148, 212, .9] });
B.bucket = () => ({ parts: [part(SL('M82 120c0-80 136-80 136 0', 10), '#a89fc8', { tex: false }), part(P('M70 112h160l-18 140H88z')), part(RR(64, 104, 172, 22, 10), 's')], face: [150, 184, 1] });
/* ---------------- the felt look ---------------- */
const THREAD = '#fffaf2';
function defs(Pk, C) {
  return `<defs>
  <radialGradient id="${Pk}hl" cx=".36" cy=".2" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="${C.s}" stop-opacity=".45"/></radialGradient>
  <pattern id="${Pk}kn" width="12" height="10" patternUnits="userSpaceOnUse"><path d="M0 0l6 8 6-8" fill="none" stroke="#fff" stroke-opacity=".36" stroke-width="2.4" stroke-linejoin="round"/></pattern>
  <filter id="${Pk}fz" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2 1.15"/></filter>
  <filter id="${Pk}st" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="erode" radius="5.2" result="a"/><feMorphology in="SourceAlpha" operator="erode" radius="7.6" result="b"/><feComposite in="a" in2="b" operator="out" result="ring"/><feImage href="data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><path d="M-2 10L10 -2M-2 2L2 -2M6 10L10 6" stroke="#000" stroke-width="3.2"/></svg>')}" width="8" height="8" result="t0"/><feTile in="t0" result="t"/><feComposite in="ring" in2="t" operator="out" result="dash"/><feFlood flood-color="${THREAD}"/><feComposite in2="dash" operator="in" result="w"/><feOffset in="dash" dx=".6" dy=".9" result="o"/><feFlood flood-color="${C.s}" flood-opacity=".5"/><feComposite in2="o" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="w"/></feMerge></filter>
  <filter id="${Pk}ol" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="d"/><feFlood flood-color="${C.o}" flood-opacity=".75"/><feComposite in2="d" operator="in"/></filter>
  <filter id="${Pk}blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>
  <radialGradient id="${Pk}gold" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff6c8"/><stop offset=".6" stop-color="#ffd966"/><stop offset="1" stop-color="#f0b03a"/></radialGradient>
  <pattern id="satin" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v3" stroke="#fff" stroke-width=".8" opacity=".5"/></pattern>
</defs>`;
}
const colOf = (C, k) => k == null ? C.m : C[k] || k;
/* a stitched felt piece outside the body (hats, props, arms): flat colour + its own stitched edge */
const felt = (Pk, m, fill) => `<g>${m(fill)}<g filter="url(#${Pk}st)">${m('#000')}</g></g>`;
/* ---------------- face (v4: the first proposal's × buttons) ---------------- */
const EYE = '#3a2d4d', MOUTH = '#7a3d55', CHEEK = '#ffadc2', LID = '#4a3450';
function xEye(x, y, s, look, k) {
  k = k || 1; const r = 10.5 * s * k; x += (look || 0) * 3 * s;
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="#2d2433"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * .76)}" fill="none" stroke="#4a3d55" stroke-width="${f1(1.6 * s)}"/>` +
    `<g fill="#d9cfe4">${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${f1(x + a * r * .3)}" cy="${f1(y + b * r * .3)}" r="${f1(1.4 * s * k)}"/>`).join('')}</g>` +
    `<path d="M${f1(x - r * .3)} ${f1(y - r * .3)}l${f1(r * .6)} ${f1(r * .6)}M${f1(x + r * .3)} ${f1(y - r * .3)}l${f1(-r * .6)} ${f1(r * .6)}" stroke="#f3e6c8" stroke-width="${f1(1.3 * s * k)}"/>` +
    `<ellipse cx="${f1(x - r * .33)}" cy="${f1(y - r * .43)}" rx="${f1(2.6 * s * k)}" ry="${f1(1.8 * s * k)}" fill="#fff" opacity=".55"/>`;
}
const stitchArc = (x, y, s, up) => `<path d="M${f1(x - 10 * s)} ${f1(y + (up ? 3 : -2) * s)}q${f1(10 * s)} ${f1((up ? -13 : 11) * s)} ${f1(20 * s)} 0" fill="none" stroke="${LID}" stroke-width="${f1(4 * s)}" stroke-linecap="round" stroke-dasharray="${f1(5.5 * s)} ${f1(2.6 * s)}"/>`;
function lidEye(x, y, s, fill) { const r = 12.4 * s; return xEye(x, y + 1.5 * s, s) + `<path d="M${f1(x - r)} ${f1(y + s)}a${f1(r)} ${f1(r)} 0 0 1 ${f1(r * 2)} 0z" fill="${fill}"/><path d="M${f1(x - r + 1)} ${f1(y + s)}h${f1(r * 2 - 2)}" stroke="${LID}" stroke-width="${f1(2.4 * s)}" stroke-linecap="round"/>`; }
function starEye(x, y, s) { const p = star(x, y, 13 * s, 6.2 * s); const d = 'M' + p.map(q => q.map(f1).join(' ')).join('L') + 'z'; return `<path d="${d}" fill="#2d2433" stroke="#4a3d55" stroke-width="${f1(1.6 * s)}" stroke-linejoin="round"/><path d="M${f1(x - 2.4 * s)} ${f1(y - 1.4 * s)}l${f1(4.8 * s)} ${f1(4.8 * s)}M${f1(x + 2.4 * s)} ${f1(y - 1.4 * s)}l${f1(-4.8 * s)} ${f1(4.8 * s)}" stroke="#f3e6c8" stroke-width="${f1(1.2 * s)}"/>`; }
const brow = (x, y, s, tilt) => `<path d="M${f1(x - 7 * s)} ${f1(y + tilt * s)}q${f1(7 * s)} ${f1((-5 - Math.abs(tilt) * .2) * s)} ${f1(14 * s)} ${f1(-tilt * s)}" fill="none" stroke="${MOUTH}" stroke-width="${f1(3 * s)}" stroke-linecap="round" opacity=".8"/>`;
function cheeks(cx, cy, s, k, sp) { sp = sp || 34; const one = x => `<circle cx="${f1(x)}" cy="${f1(cy + 15 * s)}" r="${f1(9 * s * (k || 1))}" fill="${CHEEK}" opacity=".92"/><circle cx="${f1(x)}" cy="${f1(cy + 15 * s)}" r="${f1(6.4 * s * (k || 1))}" fill="none" stroke="#fff" stroke-width="${f1(1.3 * s)}" stroke-dasharray="${f1(2.2 * s)} ${f1(2 * s)}" opacity=".9"/>`; return one(cx - sp * s) + one(cx + sp * s); }
const mline = (d, s, dash) => `<path d="${d}" fill="none" stroke="${MOUTH}" stroke-width="${f1(2.9 * s)}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${f1(4 * s)} ${f1(2.4 * s)}"` : ''}/>`;
/* the 13 expressions (roster x): smile grin calm determined wink angry tear surprise shy smug sleepy yum star */
function face(cx, cy, s, ex, fill) {
  const L = cx - 21 * s, R = cx + 21 * s, ey = cy - 2 * s, by = cy - 22 * s;
  const q = (a, b, c, d) => `${f1(a)} ${f1(b)}`;
  const smileD = `M${f1(cx - 8 * s)} ${f1(cy + 11 * s)}q${f1(8 * s)} ${f1(9 * s)} ${f1(16 * s)} 0`;
  const open = `<path d="M${f1(cx - 9 * s)} ${f1(cy + 10 * s)}q${f1(9 * s)} ${f1(15 * s)} ${f1(18 * s)} 0z" fill="${MOUTH}"/><path d="M${f1(cx - 5 * s)} ${f1(cy + 17 * s)}q${f1(5 * s)} ${f1(-4 * s)} ${f1(10 * s)} 0q${f1(-5 * s)} ${f1(4 * s)} ${f1(-10 * s)} 0z" fill="#ff8fa8"/>`;
  const zz = `<text x="${f1(cx + 40 * s)}" y="${f1(cy - 30 * s)}" font-family="SCFredoka" font-weight="700" font-size="${f1(16 * s)}" fill="#9a90d0">z</text><text x="${f1(cx + 52 * s)}" y="${f1(cy - 44 * s)}" font-family="SCFredoka" font-weight="700" font-size="${f1(11 * s)}" fill="#9a90d0">z</text>`;
  switch (ex) {
    case 'grin': return stitchArc(L, ey, s, true) + stitchArc(R, ey, s, true) + cheeks(cx, cy, s, 1.1) + open;
    case 'calm': return stitchArc(L, ey + 2 * s, s, false) + stitchArc(R, ey + 2 * s, s, false) + cheeks(cx, cy, s) + mline(smileD, s, true);
    case 'determined': return xEye(L, ey, s) + xEye(R, ey, s) + brow(L, by, s, 4) + brow(R, by, s, -4) + cheeks(cx, cy, s) + mline(`M${f1(cx - 8 * s)} ${f1(cy + 14 * s)}q${f1(8 * s)} ${f1(4 * s)} ${f1(16 * s)} ${f1(-2 * s)}`, s);
    case 'wink': return xEye(L, ey, s) + `<path d="M${f1(R - 9 * s)} ${f1(ey - 4 * s)}l${f1(12 * s)} ${f1(4 * s)}l${f1(-12 * s)} ${f1(5 * s)}" fill="none" stroke="${LID}" stroke-width="${f1(4 * s)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${f1(5 * s)} ${f1(2.2 * s)}"/>` + cheeks(cx, cy, s) + open;
    case 'angry': { const ax = cx + 46 * s, ay = cy - 40 * s; return xEye(L, ey, s) + xEye(R, ey, s) + brow(L, by, s, 5) + brow(R, by, s, -5) + cheeks(cx, cy, s, 1.15) + mline(`M${f1(cx - 7 * s)} ${f1(cy + 17 * s)}q${f1(7 * s)} ${f1(-6 * s)} ${f1(14 * s)} 0`, s) + `<g transform="translate(${f1(ax)} ${f1(ay)}) scale(${f1(s)})">${[0, 90, 180, 270].map(a => `<path transform="rotate(${a})" d="M3 -12q4 6 9 9q-6-1-9 3z" fill="#ff8a8a" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 1.6"/>`).join('')}</g>`; }
    case 'tear': return xEye(L, ey, s) + xEye(R, ey, s) + brow(L, by, s, -3) + brow(R, by, s, 3) + [L - 2 * s, R + 2 * s].map(x => `<path d="M${f1(x)} ${f1(ey + 13 * s)}q${f1(-5 * s)} ${f1(9 * s)} 0 ${f1(13 * s)}q${f1(5 * s)} ${f1(-4 * s)} 0 ${f1(-13 * s)}z" fill="#a6dcff"/><path d="M${f1(x)} ${f1(ey + 15 * s)}q${f1(-3.4 * s)} ${f1(7 * s)} 0 ${f1(9.6 * s)}" fill="none" stroke="#fff" stroke-width="${f1(1.2 * s)}" stroke-dasharray="${f1(2 * s)} ${f1(1.6 * s)}"/>`).join('') + cheeks(cx, cy, s, .8) + mline(`M${f1(cx - 8 * s)} ${f1(cy + 17 * s)}q${f1(4 * s)} ${f1(-5 * s)} ${f1(8 * s)} 0q${f1(4 * s)} ${f1(5 * s)} ${f1(8 * s)} 0`, s);
    case 'surprise': return xEye(L, ey, s, 0, 1.25) + xEye(R, ey, s, 0, 1.25) + brow(L, by - 6 * s, s, -2) + brow(R, by - 6 * s, s, 2) + cheeks(cx, cy, s, .8) + `<ellipse cx="${f1(cx)}" cy="${f1(cy + 17 * s)}" rx="${f1(5 * s)}" ry="${f1(6.5 * s)}" fill="${MOUTH}"/>`;
    case 'shy': return xEye(L, ey, s, 1) + xEye(R, ey, s, 1) + cheeks(cx, cy, s, 1.25) + [-1, 1].map(k => [0, 1, 2].map(j => `<path d="M${f1(cx + k * 34 * s - 6 * s + j * 5 * s)} ${f1(cy + 11 * s)}l${f1(-3 * s)} ${f1(7 * s)}" stroke="#ff7d9e" stroke-width="${f1(1.8 * s)}" stroke-linecap="round"/>`).join('')).join('') + mline(`M${f1(cx - 7 * s)} ${f1(cy + 14 * s)}q${f1(3.5 * s)} ${f1(-3 * s)} ${f1(7 * s)} 0q${f1(3.5 * s)} ${f1(3 * s)} ${f1(7 * s)} 0`, s);
    case 'smug': return lidEye(L, ey, s, fill) + lidEye(R, ey, s, fill) + brow(L, by, s, -2) + brow(R, by, s, 2) + cheeks(cx, cy, s) + mline(`M${f1(cx - 9 * s)} ${f1(cy + 12 * s)}q${f1(9 * s)} ${f1(9 * s)} ${f1(18 * s)} ${f1(-2 * s)}`, s);
    case 'sleepy': return lidEye(L, ey, s, fill) + lidEye(R, ey, s, fill) + cheeks(cx, cy, s) + `<ellipse cx="${f1(cx)}" cy="${f1(cy + 15 * s)}" rx="${f1(3.6 * s)}" ry="${f1(4.2 * s)}" fill="${MOUTH}"/>` + zz;
    case 'yum': return stitchArc(L, ey, s, true) + stitchArc(R, ey, s, true) + cheeks(cx, cy, s, 1.1) + mline(`M${f1(cx - 8 * s)} ${f1(cy + 11 * s)}q${f1(8 * s)} ${f1(8 * s)} ${f1(16 * s)} 0`, s) + `<path d="M${f1(cx + 2 * s)} ${f1(cy + 14 * s)}q${f1(4 * s)} ${f1(8 * s)} ${f1(8 * s)} ${f1(s)}" fill="#ff8fa8"/>`;
    case 'star': return starEye(L, ey, s) + starEye(R, ey, s) + cheeks(cx, cy, s, 1.05) + open;
    default: return xEye(L, ey, s) + xEye(R, ey, s) + cheeks(cx, cy, s) + mline(smileD, s, true);   // smile (the first proposal's face)
  }
}
/* ---------------- accessories ---------------- */
function ears(Pk, kind, x, y, s, C, earc) {
  const c = earc ? hex(earc) : C.m, inn = '#ffc7d6', g = (m, f) => felt(Pk, m, f);
  const pair = fn => fn(-1) + fn(1);
  switch (kind) {
    case 'cat': return pair(k => g(RP([[x + k * 26 * s, y + 10 * s], [x + k * 50 * s, y - 34 * s], [x + k * 62 * s, y + 12 * s]], 6), c) + g(RP([[x + k * 36 * s, y + 6 * s], [x + k * 50 * s, y - 18 * s], [x + k * 56 * s, y + 8 * s]], 3), inn));
    case 'bunny': return pair(k => g(EL(x + k * 24 * s, y - 38 * s, 15 * s, 42 * s, k * 10), c) + g(EL(x + k * 24 * s, y - 36 * s, 7 * s, 30 * s, k * 10), inn));
    case 'bear': return pair(k => g(CI(x + k * 46 * s, y - 2 * s, 20 * s), c) + g(CI(x + k * 46 * s, y - 2 * s, 10 * s), inn));
    case 'mouse': return pair(k => g(CI(x + k * 50 * s, y - 8 * s, 28 * s), c) + g(CI(x + k * 50 * s, y - 8 * s, 16 * s), inn));
    case 'antenna': return pair(k => `<path d="M${f1(x + k * 14 * s)} ${f1(y + 6 * s)}q${f1(k * 4 * s)} ${f1(-26 * s)} ${f1(k * 18 * s)} ${f1(-38 * s)}" stroke="${C.s}" stroke-width="${f1(4 * s)}" fill="none" stroke-linecap="round"/>` + g(CI(x + k * 32 * s, y - 34 * s, 9 * s), C.a));
    case 'leaf': return g(P(`M${f1(x)} ${f1(y + 4 * s)}c${f1(-4 * s)} ${f1(-20 * s)} ${f1(-26 * s)} ${f1(-34 * s)} ${f1(-40 * s)} ${f1(-30 * s)}c${f1(6 * s)} ${f1(22 * s)} ${f1(24 * s)} ${f1(32 * s)} ${f1(40 * s)} ${f1(30 * s)}z`), '#9fdc9a') + g(P(`M${f1(x)} ${f1(y + 4 * s)}c${f1(4 * s)} ${f1(-16 * s)} ${f1(20 * s)} ${f1(-26 * s)} ${f1(32 * s)} ${f1(-22 * s)}c${f1(-4 * s)} ${f1(16 * s)} ${f1(-18 * s)} ${f1(24 * s)} ${f1(-32 * s)} ${f1(22 * s)}z`), '#b8e8a6');
    case 'tuft': return `<path d="M${f1(x - 4 * s)} ${f1(y + 4 * s)}c${f1(-6 * s)} ${f1(-26 * s)} ${f1(18 * s)} ${f1(-34 * s)} ${f1(14 * s)} ${f1(-16 * s)}" stroke="${C.s}" stroke-width="${f1(7 * s)}" fill="none" stroke-linecap="round"/>`;
    case 'horn': return pair(k => g(RP([[x + k * 18 * s, y + 6 * s], [x + k * 30 * s, y - 28 * s], [x + k * 40 * s, y + 6 * s]], 5), '#fff3c8'));
    case 'sprout': return `<path d="M${f1(x)} ${f1(y + 4 * s)}v${f1(-22 * s)}" stroke="#7cc47a" stroke-width="${f1(5 * s)}" stroke-linecap="round"/>` + g(EL(x - 12 * s, y - 24 * s, 14 * s, 8 * s, -20), '#9fdc9a') + g(EL(x + 12 * s, y - 24 * s, 14 * s, 8 * s, 20), '#9fdc9a');
    default: return '';
  }
}
function hat(Pk, kind, x, y, s, C) {
  const g = (m, f) => felt(Pk, m, f);
  switch (kind) {
    case 'cap': return g(P(`M${f1(x - 46 * s)} ${f1(y + 6 * s)}a${f1(46 * s)} ${f1(40 * s)} 0 0 1 ${f1(92 * s)} 0z`), C.a) + g(EL(x + 40 * s, y + 6 * s, 30 * s, 9 * s), C.a) + g(CI(x, y - 32 * s, 6 * s), '#fff');
    case 'beret': return g(P(`M${f1(x - 54 * s)} ${f1(y + 6 * s)}c${f1(4 * s)} ${f1(-28 * s)} ${f1(40 * s)} ${f1(-42 * s)} ${f1(72 * s)} ${f1(-36 * s)}c${f1(28 * s)} ${f1(6 * s)} ${f1(40 * s)} ${f1(22 * s)} ${f1(34 * s)} ${f1(34 * s)}c${f1(-28 * s)} ${f1(6 * s)} ${f1(-76 * s)} ${f1(8 * s)} ${f1(-106 * s)} ${f1(2 * s)}z`), '#ff9e9e') + `<circle cx="${f1(x + 2 * s)}" cy="${f1(y - 34 * s)}" r="${f1(6 * s)}" fill="#ff8585"/>`;
    case 'party': return g(RP([[x - 30 * s, y + 6 * s], [x, y - 64 * s], [x + 30 * s, y + 6 * s]], 4), C.a) + `<circle cx="${f1(x)}" cy="${f1(y - 66 * s)}" r="${f1(8 * s)}" fill="#fff"/>` + [0, 1, 2].map(i => `<circle cx="${f1(x - 10 * s + i * 10 * s)}" cy="${f1(y - 14 * s - i * 14 * s)}" r="${f1(3.4 * s)}" fill="#fff" opacity=".9"/>`).join('');
    case 'tiara': return g(P(`M${f1(x - 34 * s)} ${f1(y + 6 * s)}l${f1(6 * s)} ${f1(-26 * s)}l${f1(14 * s)} ${f1(14 * s)}l${f1(14 * s)} ${f1(-26 * s)}l${f1(14 * s)} ${f1(26 * s)}l${f1(14 * s)} ${f1(-14 * s)}l${f1(6 * s)} ${f1(26 * s)}z`), `url(#${Pk}gold)`) + `<circle cx="${f1(x)}" cy="${f1(y - 22 * s)}" r="${f1(5 * s)}" fill="#ff8fb6"/>`;
    case 'crown': return g(P(`M${f1(x - 40 * s)} ${f1(y + 8 * s)}l${f1(-4 * s)} ${f1(-44 * s)}l${f1(22 * s)} ${f1(20 * s)}l${f1(22 * s)} ${f1(-34 * s)}l${f1(22 * s)} ${f1(34 * s)}l${f1(22 * s)} ${f1(-20 * s)}l${f1(-4 * s)} ${f1(44 * s)}z`), `url(#${Pk}gold)`) + [-1, 0, 1].map(k => `<circle cx="${f1(x + k * 20 * s)}" cy="${f1(y - 4 * s)}" r="${f1(4.5 * s)}" fill="${['#ff8fb6', '#8fd0ff', '#9fe0b4'][k + 1]}"/>`).join('');
    case 'bow': return g(P(`M${f1(x)} ${f1(y)}l${f1(-30 * s)} ${f1(-18 * s)}v${f1(36 * s)}z`), '#ff9eb8') + g(P(`M${f1(x)} ${f1(y)}l${f1(30 * s)} ${f1(-18 * s)}v${f1(36 * s)}z`), '#ff9eb8') + g(CI(x, y, 9 * s), '#ff85a6');
    case 'headband': return `<path d="M${f1(x - 50 * s)} ${f1(y + 14 * s)}q${f1(50 * s)} ${f1(-40 * s)} ${f1(100 * s)} 0" stroke="${C.a}" stroke-width="${f1(9 * s)}" fill="none" stroke-linecap="round"/>` + g(CI(x + 30 * s, y - 4 * s, 12 * s), '#ffd36b');
    case 'mortarboard': return g(RP([[x - 50 * s, y - 16 * s], [x, y - 34 * s], [x + 50 * s, y - 16 * s], [x, y + 2 * s]], 3), '#5b5577') + g(RR(x - 26 * s, y - 12 * s, 52 * s, 20 * s, 6 * s), '#5b5577') + `<path d="M${f1(x)} ${f1(y - 16 * s)}l${f1(40 * s)} ${f1(10 * s)}v${f1(22 * s)}" stroke="#ffd36b" stroke-width="${f1(2.6 * s)}" fill="none"/>`;
    case 'flower': return [0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2; return g(CI(x + 24 * s + Math.cos(a) * 9 * s, y - 6 * s + Math.sin(a) * 9 * s, 7 * s), '#ffb3c7'); }).join('') + `<circle cx="${f1(x + 24 * s)}" cy="${f1(y - 6 * s)}" r="${f1(5 * s)}" fill="#ffe08a"/>`;
    case 'straw': return g(EL(x, y + 2 * s, 66 * s, 14 * s), '#f6dfa0') + g(P(`M${f1(x - 34 * s)} ${f1(y + 2 * s)}c0 ${f1(-40 * s)} ${f1(68 * s)} ${f1(-40 * s)} ${f1(68 * s)} 0z`), '#f6dfa0') + `<path d="M${f1(x - 34 * s)} ${f1(y - 6 * s)}h${f1(68 * s)}" stroke="#ff8f8f" stroke-width="${f1(6 * s)}"/>`;
    case 'beanie': return g(P(`M${f1(x - 44 * s)} ${f1(y + 8 * s)}a${f1(44 * s)} ${f1(44 * s)} 0 0 1 ${f1(88 * s)} 0z`), C.a) + g(RR(x - 46 * s, y - 2 * s, 92 * s, 16 * s, 8 * s), '#fff') + g(CI(x, y - 40 * s, 10 * s), '#fff');
    case 'hood': return '';
    case 'goggle': return g(RR(x - 40 * s, y - 14 * s, 80 * s, 26 * s, 13 * s), '#7a6f99') + g(CI(x - 18 * s, y - 1 * s, 10 * s), '#bfe6ff') + g(CI(x + 18 * s, y - 1 * s, 10 * s), '#bfe6ff');
    case 'halo': return `<ellipse cx="${f1(x)}" cy="${f1(y - 26 * s)}" rx="${f1(34 * s)}" ry="${f1(9 * s)}" fill="none" stroke="#ffd966" stroke-width="${f1(6 * s)}"/>`;
    default: return '';
  }
}
function prop(Pk, kind, x, y, s, C) {   // a small object held at (x, y)
  const g = (m, f) => felt(Pk, m, f);
  switch (kind) {
    case 'star': return g(RP(star(x, y, 17 * s, 8 * s), 2), `url(#${Pk}gold)`);
    case 'heart': return g(P(heartD(x, y + 4 * s, .4 * s)), '#ff9eb8');
    case 'clover': return [0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2 - Math.PI / 2; return g(CI(x + Math.cos(a) * 8 * s, y + Math.sin(a) * 8 * s, 8 * s), '#8fd88a'); }).join('');
    case 'flag': return `<path d="M${f1(x)} ${f1(y + 20 * s)}v${f1(-52 * s)}" stroke="#8a7fa8" stroke-width="${f1(3.4 * s)}" stroke-linecap="round"/>` + g(P(`M${f1(x)} ${f1(y - 32 * s)}l${f1(30 * s)} ${f1(10 * s)}l${f1(-30 * s)} ${f1(10 * s)}z`), C.a);
    case 'pencil': return `<g transform="rotate(-24 ${f1(x)} ${f1(y)})">${g(RR(x - 7 * s, y - 34 * s, 14 * s, 60 * s, 3 * s), '#ffe58c')}<path d="M${f1(x - 7 * s)} ${f1(y - 34 * s)}l${f1(7 * s)} ${f1(-16 * s)}l${f1(7 * s)} ${f1(16 * s)}z" fill="#f7d9b4"/><path d="M${f1(x - 2.4 * s)} ${f1(y - 44 * s)}l${f1(2.4 * s)} ${f1(-6 * s)}l${f1(2.4 * s)} ${f1(6 * s)}z" fill="#8a7fa8"/>${g(RR(x - 7 * s, y + 24 * s, 14 * s, 10 * s, 4 * s), '#ffc2d2')}</g>`;
    case 'balloon': return `<path d="M${f1(x)} ${f1(y + 18 * s)}q${f1(-8 * s)} ${f1(-20 * s)} 0 ${f1(-38 * s)}" stroke="#a89fc8" stroke-width="${f1(2 * s)}" fill="none"/>` + g(EL(x, y - 52 * s, 17 * s, 21 * s), C.a);
    case 'wand': return `<path d="M${f1(x)} ${f1(y + 20 * s)}l${f1(14 * s)} ${f1(-44 * s)}" stroke="#c9a65a" stroke-width="${f1(4 * s)}" stroke-linecap="round"/>` + g(RP(star(x + 15 * s, y - 30 * s, 14 * s, 6.5 * s), 2), `url(#${Pk}gold)`);
    case 'coin': return g(CI(x, y, 14 * s), `url(#${Pk}gold)`) + `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(9 * s)}" fill="none" stroke="#fff6c8" stroke-width="${f1(1.6 * s)}" stroke-dasharray="${f1(2 * s)} ${f1(2 * s)}"/>`;
    case 'ruler': return `<g transform="rotate(-30 ${f1(x)} ${f1(y)})">${g(RR(x - 8 * s, y - 34 * s, 16 * s, 64 * s, 4 * s), '#ffe58c')}${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${f1(x - 8 * s)} ${f1(y - 28 * s + i * 10 * s)}h${f1(6 * s)}" stroke="#c9a65a" stroke-width="${f1(1.4 * s)}"/>`).join('')}</g>`;
    case 'book': return g(RR(x - 18 * s, y - 14 * s, 36 * s, 28 * s, 4 * s), '#9fb9f0') + `<path d="M${f1(x)} ${f1(y - 14 * s)}v${f1(28 * s)}" stroke="#fff" stroke-width="${f1(1.6 * s)}"/>`;
    case 'magnifier': return `<path d="M${f1(x + 8 * s)} ${f1(y + 8 * s)}l${f1(12 * s)} ${f1(12 * s)}" stroke="#8a7fa8" stroke-width="${f1(5 * s)}" stroke-linecap="round"/>` + g(CI(x, y, 14 * s), '#d4ecff');
    case 'cup': return g(P(`M${f1(x - 14 * s)} ${f1(y - 12 * s)}h${f1(28 * s)}l${f1(-4 * s)} ${f1(26 * s)}h${f1(-20 * s)}z`), '#fff') + `<path d="M${f1(x - 10 * s)} ${f1(y - 18 * s)}q${f1(4 * s)} ${f1(-6 * s)} 0 ${f1(-10 * s)}M${f1(x + 2 * s)} ${f1(y - 18 * s)}q${f1(4 * s)} ${f1(-6 * s)} 0 ${f1(-10 * s)}" stroke="#d9cfe4" stroke-width="${f1(2 * s)}" fill="none"/>`;
    case 'ink': return g(P(`M${f1(x)} ${f1(y - 18 * s)}c${f1(8 * s)} ${f1(12 * s)} ${f1(16 * s)} ${f1(20 * s)} ${f1(16 * s)} ${f1(28 * s)}a${f1(16 * s)} ${f1(16 * s)} 0 0 1 ${f1(-32 * s)} 0c0 ${f1(-8 * s)} ${f1(8 * s)} ${f1(-16 * s)} ${f1(16 * s)} ${f1(-28 * s)}z`), '#8fa8f0');
    case 'dice': return g(RR(x - 14 * s, y - 14 * s, 28 * s, 28 * s, 7 * s), '#fff') + [[-1, -1], [1, 1], [0, 0]].map(([a, b]) => `<circle cx="${f1(x + a * 7 * s)}" cy="${f1(y + b * 7 * s)}" r="${f1(2.6 * s)}" fill="#ff7a8a"/>`).join('');
    case 'bolt': return g(RP([[x + 6 * s, y - 24 * s], [x - 12 * s, y + 4 * s], [x, y + 4 * s], [x - 6 * s, y + 24 * s], [x + 14 * s, y - 6 * s], [x + 2 * s, y - 6 * s]], 2), '#ffd84a');
    case 'note': return g(CI(x - 6 * s, y + 12 * s, 9 * s), '#8a7fa8') + `<path d="M${f1(x + 2 * s)} ${f1(y + 12 * s)}v${f1(-34 * s)}l${f1(14 * s)} ${f1(6 * s)}" stroke="#8a7fa8" stroke-width="${f1(4 * s)}" fill="none" stroke-linecap="round"/>`;
    case 'leaf': return g(P(`M${f1(x)} ${f1(y + 16 * s)}c${f1(-20 * s)} ${f1(-10 * s)} ${f1(-16 * s)} ${f1(-34 * s)} ${f1(4 * s)} ${f1(-40 * s)}c${f1(10 * s)} ${f1(14 * s)} ${f1(8 * s)} ${f1(34 * s)} ${f1(-4 * s)} ${f1(40 * s)}z`), '#9fdc9a');
    default: return '';
  }
}
/* body details (drawn on the felt) */
function details(Pk, D, Bd, C, s) {
  let h = '';
  const thread = (d, w, col) => `<path d="${d}" fill="none" stroke="${col || THREAD}" stroke-width="${w || 2.4}" stroke-linecap="round" stroke-dasharray="5 4"/>`;
  if (Bd.grid3) { for (let k = 1; k < 3; k++) h += thread(`M${f1(68 + k * 164 / 3)} 100v136M82 ${f1(86 + k * 164 / 3)}h136`); h += `<text x="96" y="130" font-family="SCFredoka" font-weight="700" font-size="28" fill="${C.d}" text-anchor="middle">${D.o && D.o.d || 5}</text><g font-family="SCFredoka" font-weight="700" font-size="11" fill="${C.d}" opacity=".75"><text x="132" y="104">1</text><text x="156" y="104">4</text><text x="200" y="104">7</text></g>`; }
  if (Bd.marks) h += `<g font-family="SCFredoka" font-weight="700" font-size="16" fill="${C.d}" opacity=".7">${[1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => ((D.o && D.o.mk) || '1357').includes(String(n))).map(n => `<text x="${86 + ((n - 1) % 3) * 64}" y="${112 + Math.floor((n - 1) / 3) * 0}" text-anchor="middle">${n}</text>`).join('')}</g>`;
  if (Bd.tile) h += `<text x="150" y="158" font-family="SCFredoka" font-weight="700" font-size="${String(Bd.tile).length > 2 ? 42 : 60}" fill="${C.d}" text-anchor="middle">${Bd.tile}</text>`;
  if (Bd.crest) h += '';
  if (Bd.stripe) h += `<rect x="${Bd.stripe[0]}" y="${Bd.stripe[1]}" width="${Bd.stripe[2]}" height="${Bd.stripe[3]}" fill="${C.s}" opacity=".3"/>`;
  if (Bd.ticks) h += [...Array(10).keys()].map(i => `<path d="M104 ${60 + i * 20}h${i % 2 ? 12 : 22}" stroke="${C.d}" stroke-width="3" stroke-linecap="round" opacity=".55"/>`).join('');
  if (Bd.arcTicks) h += [...Array(9).keys()].map(i => { const a = Math.PI + i / 8 * Math.PI, r1 = 92, r2 = i % 2 ? 82 : 76; return `<path d="M${f1(150 + Math.cos(a) * r1)} ${f1(236 + Math.sin(a) * r1)}L${f1(150 + Math.cos(a) * r2)} ${f1(236 + Math.sin(a) * r2)}" stroke="${C.d}" stroke-width="3" stroke-linecap="round" opacity=".55"/>`; }).join('');
  if (Bd.rings) h += [0, 1, 2, 3, 4].map(i => `<circle cx="88" cy="${90 + i * 36}" r="6" fill="#fff" opacity=".85"/>`).join('');
  if (Bd.keys) h += [0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${96 + c * 38}" y="${152 + r * 34}" width="30" height="26" rx="8" fill="#fff" opacity=".55"/>`).join('')).join('');
  if (Bd.beads) h += [0, 1, 2].map(r => `<path d="M80 ${118 + r * 40}h140" stroke="${C.d}" stroke-width="3" opacity=".5"/>` + [0, 1, 2, 3].map(c => `<ellipse cx="${100 + c * 32 + (r % 2) * 12}" cy="${118 + r * 40}" rx="13" ry="10" fill="${[C.a, '#ffd36b', '#9fd8f0'][r]}"/>`).join('')).join('');
  if (Bd.clockHands) h += `<path d="M150 166V112M150 166l34 18" stroke="${C.d}" stroke-width="6" stroke-linecap="round"/><circle cx="150" cy="166" r="7" fill="${C.d}"/>`;
  if (Bd.sand) h += `<path d="M116 236c8-22 24-30 34-30s26 8 34 30z" fill="#f2c98f"/>`;
  if (Bd.pips) h += [[116, 120], [184, 120], [150, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#ff8fa8"/>`).join('');
  if (Bd.sprinkle) h += [[92, 130, 20], [118, 96, -30], [186, 96, 40], [212, 136, -10], [154, 152, 70]].map(([x, y, r]) => `<rect x="${x - 7}" y="${y - 2.5}" width="14" height="5" rx="2.5" fill="${['#ff9eb8', '#8fd0ff', '#ffe08a', '#9fe0b4', '#c7a8ff'][(x + y) % 5]}" transform="rotate(${r} ${x} ${y})"/>`).join('');
  if (Bd.hole) h += `<path d="M112 146v66h52z" fill="#fff" opacity=".5"/>`;
  if (Bd.strap) h += thread('M106 130v-36a44 44 0 0 1 88 0v36', 3);
  if (Bd.cageLine) h += `<path d="M150 70c52 0 78 24 78 68v48c0 38-26 56-78 56s-78-18-78-56v-48c0-44 26-68 78-68z" fill="none" stroke="${C.d}" stroke-width="2.4" stroke-dasharray="8 6" opacity=".55"/><text x="88" y="104" font-family="SCFredoka" font-weight="700" font-size="20" fill="${C.d}" opacity=".7">${D.o && D.o.sum || 12}</text>`;
  if (Bd.label) h += `<text x="150" y="226" font-family="SCFredoka" font-weight="700" font-size="20" fill="${C.d}" text-anchor="middle" opacity=".55">INK</text>`;
  if (Bd.slit) h += `<path d="M150 150v90" stroke="${C.d}" stroke-width="3" opacity=".5"/>`;
  if (Bd.yarn) h += [0, 1, 2, 3].map(i => `<path d="M${80 + i * 8} ${110 + i * 30}q70 ${-30 + i * 6} 140 ${10 + i * 8}" fill="none" stroke="#fff" stroke-width="3" opacity=".45"/>`).join('') + `<path d="M224 200q30 20 10 50" fill="none" stroke="${C.m}" stroke-width="7" stroke-linecap="round"/>`;
  if (Bd.spoolLines) h += [0, 1, 2, 3, 4, 5].map(i => `<path d="M92 ${100 + i * 22}h116" stroke="#fff" stroke-width="3" opacity=".4"/>`).join('');
  if (Bd.pins) h += [[100, 110, '#ff8fa8'], [196, 104, '#8fd0ff'], [150, 92, '#ffe08a']].map(([x, y, c]) => `<path d="M${x} ${y}l${(150 - x) * .2} 26" stroke="#c9ccd6" stroke-width="3"/><circle cx="${x}" cy="${y}" r="8" fill="${c}"/>`).join('');
  if (Bd.lines) h += `<path d="M150 80L96 150 150 168 210 138 190 236" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 4" opacity=".8"/>` + [[150, 80], [96, 150], [210, 138], [190, 236]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`).join('');
  if (Bd.flap) h += thread('M60 108l90 70 90-70', 2.6);
  if (Bd.lanternLines) h += [-50, -25, 0, 25, 50].map(dx => `<path d="M${150 + dx} 70q${dx * .7} 82 0 164" fill="none" stroke="${C.s}" stroke-width="3" opacity=".55"/>`).join('');
  if (Bd.kanji) h += `<text x="150" y="132" font-family="serif" font-weight="700" font-size="44" fill="${C.d}" text-anchor="middle" opacity=".75">${D.o && D.o.kj || '歩'}</text>`;
  if (Bd.dots) h += [[124, 138], [176, 138], [150, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${C.a}"/>`).join('');
  if (Bd.suit) h += `<text x="100" y="92" font-family="SCFredoka" font-weight="700" font-size="28" fill="#ff6f8f">${D.o && D.o.cd || 'A'}</text><text x="194" y="236" font-family="serif" font-size="34" fill="#ff6f8f" text-anchor="middle">${D.o && D.o.su || '♥'}</text>`;
  if (Bd.dominoPips) h += `<path d="M104 150h92" stroke="${C.d}" stroke-width="3" opacity=".4"/>` + [[126, 76], [174, 120], [150, 98]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.d}" opacity=".7"/>`).join('');
  if (Bd.seeds) h += [[110, 128], [134, 122], [160, 126], [186, 124], [122, 136], [172, 136]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" fill="${['#ff9eb8', '#8fd0ff', '#ffe08a', '#9fe0b4', '#c7a8ff', '#ffc89a'][i]}"/>`).join('');
  if (Bd.mazeLines) h += `<path d="M84 100h80M84 100v40h40M200 100v60h-40M84 236h60v-36M180 236v-40h40" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".65"/>`;
  if (Bd.slideNum) h += `<text x="150" y="150" font-family="SCFredoka" font-weight="700" font-size="54" fill="${C.d}" text-anchor="middle" opacity=".7">${D.o && D.o.sn || 15}</text>`;
  if (Bd.bow) h += felt(Pk, P('M150 104l-34-24v34zM150 104l34-24v34z'), '#ff9eb8') + felt(Pk, CI(150, 104, 10), '#ff85a6');
  if (Bd.land) h += `<path d="M110 120c20-10 30 10 50 4s20 24 0 30-36-4-50-34zM172 178c14-6 30 4 26 18s-22 10-26-18z" fill="#9fdc9a" opacity=".9"/>`;
  if (Bd.paints) h += [[178, 102, '#ff8fa8'], [214, 130, '#8fd0ff'], [196, 168, '#ffe08a'], [148, 84, '#9fe0b4']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}"/>`).join('');
  if (Bd.dial) h += `<path d="M150 196l14-18" stroke="${C.d}" stroke-width="4" stroke-linecap="round"/>`;
  if (Bd.holes4) h += [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${150 + a * 22}" cy="${118 + b * 14}" r="7" fill="${C.s}"/>`).join('') + `<path d="M128 104l44 28M172 104l-44 28" stroke="${THREAD}" stroke-width="3"/>`;
  if (Bd.pits) h += [0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(c => `<circle cx="${110 + c * 20 + (r % 2) * 10}" cy="${80 + r * 18}" r="3.4" fill="${C.s}" opacity=".7"/>`).join('')).join('');
  if (Bd.perf) h += `<path d="M196 96v148" stroke="#fff" stroke-width="3" stroke-dasharray="4 6"/>`;
  if (Bd.string) h += `<path d="M214 102c30-20 40-40 30-60" fill="none" stroke="#a89fc8" stroke-width="3"/>`;
  if (Bd.keyhole) h += `<circle cx="150" cy="226" r="9" fill="${C.d}" opacity=".6"/><path d="M146 230h8l2 16h-12z" fill="${C.d}" opacity=".6"/>`;
  if (Bd.ribs) h += [-50, -25, 0, 25, 50].map(dx => `<path d="M150 236L${150 + dx * 1.6} 76" stroke="#fff" stroke-width="3" opacity=".45"/>`).join('');
  if (Bd.lights) h += [-70, -35, 0, 35, 70].map((dx, i) => `<circle cx="${150 + dx}" cy="166" r="7" fill="${['#ffe08a', '#ff9eb8', '#9fd8f0', '#ffe08a', '#ff9eb8'][i]}"/>`).join('');
  if (Bd.chips) h += [[110, 120], [186, 140], [104, 214], [190, 214], [146, 98]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#8a5a3a" opacity=".8"/>`).join('');
  if (Bd.swirl) h += `<path d="M110 150c20-30 60-30 80 0M106 176c24 26 64 26 88 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>`;
  if (Bd.spots) h += [[100, 130, 14], [200, 120, 18], [150, 90, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".9"/>`).join('');
  if (Bd.jewels) h += [[102, 232, '#ff8fb6'], [150, 232, '#8fd0ff'], [198, 232, '#9fe0b4']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="8" fill="${c}"/>`).join('');
  if (Bd.check) h += [0, 1, 2, 3].map(i => [0, 1, 2].map(j => (i + j) % 2 ? '' : `<rect x="${104 + i * 30}" y="${62 + j * 30}" width="30" height="30" fill="#fff" opacity=".55"/>`).join('')).join('');
  return h;
}
/* ---------------- the layout from the mask: face, arms, top ---------------- */
async function measure(maskSvg) {
  const img = new Image(); img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(maskSvg);
  await img.decode();
  const N = 150, cv = document.createElement('canvas'); cv.width = cv.height = N; const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, N, N);
  const a = ctx.getImageData(0, 0, N, N).data, M = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) M[i] = a[i * 4 + 3] > 128 ? 1 : 0;
  // distance to the nearest outside pixel (two-pass chamfer)
  const Dt = new Float32Array(N * N); const INF = 1e9;
  for (let i = 0; i < N * N; i++) Dt[i] = M[i] ? INF : 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!Dt[i]) continue; let v = Dt[i]; if (x > 0) v = Math.min(v, Dt[i - 1] + 1); if (y > 0) v = Math.min(v, Dt[i - N] + 1); if (x > 0 && y > 0) v = Math.min(v, Dt[i - N - 1] + 1.414); if (x < N - 1 && y > 0) v = Math.min(v, Dt[i - N + 1] + 1.414); Dt[i] = x === 0 || y === 0 || x === N - 1 || y === N - 1 ? Math.min(v, 1) : v; }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (!Dt[i]) continue; let v = Dt[i]; if (x < N - 1) v = Math.min(v, Dt[i + 1] + 1); if (y < N - 1) v = Math.min(v, Dt[i + N] + 1); if (x < N - 1 && y < N - 1) v = Math.min(v, Dt[i + N + 1] + 1.414); if (x > 0 && y < N - 1) v = Math.min(v, Dt[i + N - 1] + 1.414); Dt[i] = v; }
  let best = -1, bx = 75, by = 75;
  let top = N, bot = 0, lft = N, rgt = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (M[i]) { top = Math.min(top, y); bot = Math.max(bot, y); lft = Math.min(lft, x); rgt = Math.max(rgt, x); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = Dt[y * N + x] - Math.abs(x - 75) * .04 - Math.max(0, y - (top + bot) / 2) * .03; if (v > best) { best = v; bx = x; by = y; } }
  const k = 300 / N, r = Dt[by * N + bx] * k;
  const edgeAt = (yy) => { const y = Math.max(0, Math.min(N - 1, Math.round(yy / k))); let L = -1, R = -1; for (let x = 0; x < N; x++) if (M[y * N + x]) { if (L < 0) L = x; R = x; } return L < 0 ? null : [L * k, R * k]; };
  const topAt = (xx) => { const x = Math.max(0, Math.min(N - 1, Math.round(xx / k))); for (let y = 0; y < N; y++) if (M[y * N + x]) return y * k; return top * k; };
  return { cx: bx * k, cy: by * k, r, top: top * k, bot: bot * k, left: lft * k, right: rgt * k, edgeAt, topAt };
}
/* ---------------- one character ---------------- */
const RAR = ['N', 'R', 'SR', 'SSR', 'UR', 'SP'];
const NOBULGE = new Set(['rainbow', 'calc', 'cube', 'donut', 'disk', 'rosette']);
async function draw(D, opt) {
  opt = opt || {};
  const Pk = uid('c'), r = D.r | 0, o = D.o || {};
  const m0 = hex(D.c[0]), a0 = hex(D.c[2]);
  const lum = c => { const [r_, g_, b_] = rgb(c); return (r_ * .3 + g_ * .59 + b_ * .11) / 255; };
  const pale = lum(m0) > .9;   // white / cream felt: keep its own tint, a firmer shade
  const C = { m: pastel(m0, pale ? .05 : .36), s: pale ? mix(m0, hex(D.c[1]), .55) : mix(pastel(m0, .18), hex(D.c[1]), .35), l: pastel(m0, .78), a: pastel(a0, .3), d: mix(hex(D.c[1]), '#3a2d4d', .45), w: '#fffaf2' };
  C.o = mix(C.s, '#6b5a8a', pale ? .45 : .2);
  const Bd = (B[D.b] || B.ball)(o);
  const parts = Bd.parts;
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300"><style>@font-face{font-family:SCFredoka;src:url(${window.SC_FONT})}</style>${parts.filter(p => !p.deco).map(p => p.m('#000')).join('')}</svg>`;
  const L = await measure(mask);
  let fx, fy, fs;
  if (Bd.face) [fx, fy, fs] = Bd.face; else { fx = L.cx; fy = L.cy; fs = Math.max(.6, Math.min(1.1, L.r / 44)); }
  let bulge = false;
  if (!Bd.glyph && !NOBULGE.has(D.b) && fs < .86) {   // a narrow body: a felt face patch (the body swells where the face is)
    bulge = true; fs = Math.max(fs, .9); parts.push(part(EL(fx, fy + 3 * fs, 47 * fs, 41 * fs)));
  }
  if (D.fs) fs *= D.fs;
  const ex = D.x || 'smile';
  /* the face's clear zone (2026-12-02, user: "lines on the face look like scribbles"): eyes, mouth and cheeks sit on plain felt.
     Details, appliqué, patterns, labels' letters and inner stitches are cut away inside it (soft edge), and when the zone
     crosses a second felt colour (a label band, a stripe) a patch of the face's own colour is laid under the face. */
  const Z = { x: fx, y: fy - 3 * fs, rx: 58 * fs + 4, ry: 42 * fs + 4 };   // brows to cheeks, with a margin
  const zoneColours = await (async () => {
    const svgF = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300">${parts.filter(p => !p.deco).map(p => p.m(colOf(C, p.c))).join('')}</svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svgF); await img.decode();
    const N = 150, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, N, N);
    const a = cx.getImageData(0, 0, N, N).data, k = N / 300, cols = {}; let n = 0;
    for (let y = Math.floor((Z.y - Z.ry) * k); y <= (Z.y + Z.ry) * k; y++) for (let x = Math.floor((Z.x - Z.rx) * k); x <= (Z.x + Z.rx) * k; x++) {
      if (x < 0 || y < 0 || x >= N || y >= N) continue; const dx = (x / k - Z.x) / Z.rx, dy = (y / k - Z.y) / Z.ry; if (dx * dx + dy * dy > 1) continue;
      const i = (y * N + x) * 4; if (a[i + 3] < 200) continue; n++; const key = [a[i] >> 3, a[i + 1] >> 3, a[i + 2] >> 3].join(','); if (!cols[key]) cols[key] = [0, '#' + [a[i], a[i + 1], a[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('')]; cols[key][0]++;
    }
    const top = Object.values(cols).sort((p, q) => q[0] - p[0]);
    const ci = (() => { const N2 = 150, x = Math.round(Z.x * k), y = Math.round((fy) * k); const i = (y * N2 + x) * 4; return '#' + [a[i], a[i + 1], a[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); })();
    return { mixed: top.length > 1 && n && (n - top[0][0]) / n > .03, centre: top.length ? top[0][1] : ci };
  })();
  // arms: the body's edges a little below the face
  const ay = fy + 26 * fs, ed0 = L.edgeAt(ay) || [fx - 60, fx + 60], ed = bulge ? [Math.min(ed0[0], fx - 44 * fs), Math.max(ed0[1], fx + 44 * fs)] : ed0;
  const arms = Bd.noArms ? [] : Bd.arms || [[ed[0] - 4, ay, -30], [ed[1] + 4, ay, 30]];
  const up = r >= 2 && r < 5 || D.pose === 'up';   // SR and up: one hand raised
  const topY = L.topAt(fx);
  let h = defs(Pk, C);
  // shadow, rarity backgrounds (capes, wings, plinth)
  const gy = Math.min(272, L.bot + 6);
  if (r >= 3 && r < 5) h += `<path d="M${f1(L.cx - 70)} ${f1(gy + 6)}c4-22 20-30 70-30s66 8 70 30z" fill="${r === 4 ? `url(#${Pk}gold)` : '#d8cdf0'}"/>`;
  h += `<ellipse cx="150" cy="${f1(gy + 4)}" rx="${f1(Math.max(50, (L.right - L.left) * .42))}" ry="8" fill="#6b5a8a" opacity=".15" filter="url(#${Pk}blur)"/>`;
  if (r === 4) h += [-1, 1].map(k => felt(Pk, P(`M${f1(fx + k * 40)} ${f1(fy + 10)}c${k * 40} -60 ${k * 100} -60 ${k * 110} -20c${k * -10} 10 ${k * -20} 10 ${k * -30} 4c${k * 6} 16 ${k * -6} 26 ${k * -24} 20c${k * 0} 14 ${k * -20} 18 ${k * -40} 8z`), '#ffffff')).join('');
  if (r >= 3 && r < 5) h += felt(Pk, P(`M${f1(fx - 46 * fs)} ${f1(fy + 4)}C${f1(fx - 90)} ${f1(fy + 70)} ${f1(fx - 96)} ${f1(gy)} ${f1(fx - 84)} ${f1(gy - 4)}H${f1(fx + 84)}C${f1(fx + 96)} ${f1(gy)} ${f1(fx + 90)} ${f1(fy + 70)} ${f1(fx + 46 * fs)} ${f1(fy + 4)}z`), r === 4 ? '#ff8f9a' : '#b9a8ff') + `<path d="M${f1(fx - 84)} ${f1(gy - 6)}H${f1(fx + 84)}" stroke="#ffd966" stroke-width="5" stroke-linecap="round"/>`;
  // arms and feet (behind the body)
  arms.forEach(([x, y, rot], k) => { const raise = up && k === 1; h += `<g transform="rotate(${raise ? -150 : rot} ${f1(x)} ${f1(y)})">${felt(Pk, EL(x, y + 12, 13 * Math.max(.8, fs), 17 * Math.max(.8, fs)), C.m)}</g>`; });
  (Bd.feet || []).forEach(([x, y]) => { h += felt(Pk, EL(x, y, 18, 11), C.s); });
  if (D.ears) h += ears(Pk, D.ears, fx, topY + 6, Math.max(.8, fs), C, D.ear);   // behind the head
  // the body: flat felt + texture + light + stitched edges (each piece)
  const fillOf = p => colOf(C, p.c);
  const bodyM = parts.filter(p => !p.deco);
  const clip = `<clipPath id="${Pk}cl">${bodyM.filter(p => p.tex).map(p => p.m('#000')).join('')}</clipPath>`;
  h += clip;
  h += `<g filter="url(#${Pk}ol)">${bodyM.map(p => p.m('#000')).join('')}</g>`;
  h += `<g data-l="fill">${bodyM.map(p => p.m(fillOf(p))).join('')}</g>`;
  h += `<g clip-path="url(#${Pk}cl)"><rect width="300" height="300" fill="url(#${Pk}kn)"/><rect width="300" height="300" fill="#fff" opacity=".42" filter="url(#${Pk}fz)"/><rect x="${f1(L.left)}" y="${f1(L.top)}" width="${f1(L.right - L.left)}" height="${f1(L.bot - L.top)}" fill="url(#${Pk}hl)"/></g>`;
  h += `<defs><filter id="${Pk}zb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f1(2.5 * fs)}"/></filter><mask id="${Pk}fz0" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><rect width="300" height="300" fill="#fff"/><ellipse cx="${f1(Z.x)}" cy="${f1(Z.y)}" rx="${f1(Z.rx)}" ry="${f1(Z.ry)}" fill="#000" filter="url(#${Pk}zb)"/></mask><mask id="${Pk}fz1" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><ellipse cx="${f1(Z.x)}" cy="${f1(Z.y)}" rx="${f1(Z.rx)}" ry="${f1(Z.ry)}" fill="#fff" filter="url(#${Pk}zb)"/></mask></defs>`;
  const ZM = opt.noClear ? '' : ` mask="url(#${Pk}fz0)"`;   // opt.noClear: the drawing before the rule (for the before/after sheet)
  if (zoneColours.mixed && !opt.noClear) h += `<g data-l="patch" clip-path="url(#${Pk}cl)">${felt(Pk, EL(Z.x, Z.y, Z.rx + 3, Z.ry + 3), zoneColours.centre)}</g>`;   // a felt face plate of one colour
  h += `<g data-l="st"${ZM}>` + bodyM.filter(p => p.st).map(p => `<g filter="url(#${Pk}st)">${p.m('#000')}</g>`).join('') + '</g>';
  h += `<g data-l="det"${ZM}>${details(Pk, D, Bd, C, fs)}</g>`;
  h += `<g data-l="deco"${ZM}>${parts.filter(p => p.deco).map(p => felt(Pk, p.m, colOf(C, p.c))).join('')}</g>`;
  // rarity patterns (felt appliqué) — also kept off the face
  h += `<g data-l="pat"${ZM}>`;
  if (D.pat === 'dots') h += `<g clip-path="url(#${Pk}cl)" opacity=".85">${[[0, 0], [1, 1], [2, 0], [0, 2], [2, 2], [1, 3], [3, 1], [3, 3]].map(([i, j]) => `<circle cx="${f1(L.left + 18 + i * 44 + (j % 2) * 10)}" cy="${f1(L.top + 30 + j * 40)}" r="6" fill="#fff"/>`).join('')}</g>`;
  if (D.pat === 'stars' || r >= 3 && r < 5) h += `<g clip-path="url(#${Pk}cl)">${[[.15, .25], [.82, .3], [.2, .78], [.8, .75]].map(([a, b]) => `<path d="${'M' + star(L.left + a * (L.right - L.left), L.top + b * (L.bot - L.top), 8, 3.6).map(q => q.map(f1).join(' ')).join('L')}z" fill="${r >= 3 ? '#ffd966' : '#fff'}" opacity=".9"/>`).join('')}</g>`;
  if (D.pat === 'stitch') h += `<g clip-path="url(#${Pk}cl)"><path d="M${f1(L.left)} ${f1(L.top + 40)}h300M${f1(L.left)} ${f1(L.bot - 40)}h300" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" opacity=".75"/></g>`;
  h += '</g>';
  // the crown of a crest kid: the number as a felt badge on top
  if (Bd.crest) { const cx = fx, cy = topY + 8; h += felt(Pk, RR(cx - 26, cy - 30, 52, 44, 14), C.a) + `<text x="${cx}" y="${cy + 6}" font-family="SCFredoka" font-weight="700" font-size="34" fill="#fff" text-anchor="middle">${Bd.crest}</text>`; }
  // ears, deco, hat
  h += `<g data-l="face">${face(fx, fy, fs, ex, C.m)}</g>`;
  if (D.deco && D.deco.includes('scarf')) h += felt(Pk, P(`M${f1(fx - 50 * fs)} ${f1(fy + 34 * fs)}q${f1(50 * fs)} ${f1(18 * fs)} ${f1(100 * fs)} 0v${f1(14 * fs)}q${f1(-50 * fs)} ${f1(18 * fs)} ${f1(-100 * fs)} 0z`), C.a) + felt(Pk, RR(fx + 20 * fs, fy + 40 * fs, 16 * fs, 34 * fs, 6 * fs), C.a);
  if (D.deco && D.deco.includes('bell')) h += felt(Pk, CI(fx, fy + 44 * fs, 10 * fs), `url(#${Pk}gold)`);
  const hk = D.hat || (r === 4 ? 'crown' : r === 3 ? 'tiara' : '');
  if (hk) h += hat(Pk, hk, fx, (Bd.crest ? topY - 18 : topY) + 6, Math.max(.75, fs), C);
  if (r === 4) h += hat(Pk, 'halo', fx, (Bd.crest ? topY - 30 : topY) - 30, Math.max(.75, fs), C) + `<g opacity=".95">${[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * Math.PI * 2; return `<path d="${'M' + star(150 + Math.cos(a) * 128, 164 + Math.sin(a) * 44, 7, 3).map(q => q.map(f1).join(' ')).join('L')}z" fill="#ffd966"/>`; }).join('')}</g>`;
  // props: R one (held low), SR+ the main one held up + a second one
  const pk = D.p || (r >= 2 && r < 5 ? 'star' : '');
  if (pk) { const [x, y] = up ? [arms[1][0] + 18, arms[1][1] - 40] : arms[1] ? [arms[1][0] + 10, arms[1][1] + 14] : [fx + 70, fy + 30]; h += prop(Pk, pk, x, y, 1.25, C); }
  if (D.p2 && arms[0]) h += prop(Pk, D.p2, arms[0][0] - 10, arms[0][1] + 18, 1.1, C);
  if (r >= 2 && r < 5 || r === 4) h += `<g fill="#fff">${[[L.left - 6, L.top + 30, 6], [L.right + 8, L.top + 60, 5], [L.right - 4, L.bot - 24, 4]].map(([x, y, q]) => `<path d="M${f1(x)} ${f1(y - q * 2)}q${f1(q * .3)} ${f1(q * 1.7)} ${f1(q * 2)} ${f1(q * 2)}q${f1(-q * 1.7)} ${f1(q * .3)} ${f1(-q * 2)} ${f1(q * 2)}q${f1(-q * .3)} ${f1(-q * 1.7)} ${f1(-q * 2)} ${f1(-q * 2)}q${f1(q * 1.7)} ${f1(-q * .3)} ${f1(q * 2)} ${f1(-q * 2)}z"/>`).join('')}</g>`;
  if (r === 5) h += `<g>${felt(Pk, RP(star(L.right - 6, L.top + 18, 20, 9), 2), '#ffb36b')}<path d="M${f1(L.left - 18)} ${f1(fy)}h-26M${f1(L.left - 14)} ${f1(fy + 18)}h-36M${f1(L.left - 18)} ${f1(fy + 36)}h-22" stroke="#ffb36b" stroke-width="5" stroke-linecap="round" stroke-dasharray="8 5"/></g>`;   // SP: speed lines + an orange star
  window.SC_LAST = { fs, pale, r: L.r, bulge, zone: Z, patched: zoneColours.mixed };
  // view box: whole body, or the face close-up
  let vb = '0 0 300 300';
  if (opt.bust) { const w = Math.max(96, 118 * fs); vb = `${f1(fx - w / 2)} ${f1(fy - w * .52)} ${f1(w)} ${f1(w)}`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="600" height="600"><style>@font-face{font-family:SCFredoka;src:url(${window.SC_FONT})}</style>${h}</svg>`;
}
window.SCDraw = { draw, B, RAR, pastel, mix };
})();
