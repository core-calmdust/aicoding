/* PANCAKE TOWER — the printed art of the cabinet (SVG): Pom on her roller skates with the plate and a tower of pancakes,
   Bruno the bear chef, Coco the squirrel, Baron Scorch, King Maple, the things that fly over the café (pancakes,
   the golden one, toppings, the syrup bottle, burnt ones and the Baron's junk), the lever and the buttons. Print style:
   an ink outline, a flat colour with one hard shade, a highlight, round picture-book shapes (as broom/cab/art.js).
   cab/cabinet.js turns each into an image. claude/bitbox-pancake-spec.md §8. */
(function () {
'use strict';
const OL = '#2a1620';
const sw = w => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
const nid = p => 'pt' + p + (++uid);
// a shape filled, a shade (and a highlight) clipped inside it, then its ink outline
function shaded(d, fill, shade, shadeD, o = {}) {
  const id = nid('c');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${o.hi ? `<path d="${o.hi}" fill="${o.hiC || '#fff'}" opacity="${o.hiA || 0.55}"/>` : ''}${o.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(o.w || 4)}/>`;
}
const E = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const R = (x, y, w, h, r = 0) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`;
const eye = (x, y, rx, ry, iris = '#7a2a5a') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x}" cy="${y + ry * 0.22}" rx="${rx * 0.78}" ry="${ry * 0.62}" fill="${iris}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.4}" rx="${rx * 0.42}" ry="${ry * 0.32}" fill="#fff"/><circle cx="${x - rx * 0.36}" cy="${y + ry * 0.45}" r="${rx * 0.2}" fill="#fff" opacity=".85"/>`;
const blush = (x, y, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#ff7a9a" opacity=".6"/>`;
const twinkle = (x, y, r, c = '#fff6c0') => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;

/* ---------------- pancakes ---------------- */
const CAKE = {
  plain: ['#f2b25a', '#c87a2a', '#ffd88a'], choco: ['#7a4224', '#4e2614', '#a8643a'], matcha: ['#8ac25a', '#5a8a32', '#c4e48a'],
  berry: ['#f2a0b4', '#c8607a', '#ffd0dc'], golden: ['#ffd23f', '#e0961a', '#fff2a0'], burnt: ['#3a2a26', '#1a1210', '#5a4640'],
};
// one pancake seen a little from above, centred on (cx, cy), half-width rx
function cakeG(cx, cy, rx, k = 'plain', o = {}) {
  const [c, d, l] = CAKE[k] || CAKE.plain, ry = rx * 0.32, th = rx * 0.26;
  const side = `M${cx - rx} ${cy}v${th}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-th}Z`;
  let s = shaded(side, d, '#00000022', `M${cx + rx * 0.4} ${cy}h${rx}v${th + ry}h${-rx}Z`, { w: 3.5 });
  // the cooked rim line
  s += `<path d="M${cx - rx + 3} ${cy + th * 0.55}a${rx - 3} ${ry} 0 0 0 ${(rx - 3) * 2} 0" fill="none" stroke="${l}" stroke-width="2" opacity=".55"/>`;
  s += shaded(E(cx, cy, rx, ry), c, d, `M${cx - rx} ${cy + ry * 0.2}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${ry}h${-rx * 2}Z`, { w: 3.5, hi: E(cx - rx * 0.25, cy - ry * 0.3, rx * 0.45, ry * 0.32), hiC: l, hiA: 0.7 });
  if (k === 'burnt') { s += `<path d="M${cx - rx * 0.5} ${cy - ry * 0.1}q${rx * 0.2} ${-ry * 0.5} ${rx * 0.4} 0M${cx + rx * 0.1} ${cy + ry * 0.2}q${rx * 0.2} ${-ry * 0.4} ${rx * 0.35} 0" stroke="#ff6a2a" stroke-width="2.4" fill="none" opacity=".8"/>`; }
  if (k === 'golden' && !o.plainGold) s += twinkle(cx + rx * 0.5, cy - ry * 0.6, rx * 0.22) + twinkle(cx - rx * 0.55, cy + ry * 0.1, rx * 0.13);
  return s;
}
// a stack of pancakes on a plate, with toppings on top
function stackG(cx, by, rx, kinds, o = {}) {
  let s = '';
  if (o.plate !== false) {
    const pr = rx * 1.3, pry = pr * 0.3;
    s += shaded(E(cx, by + pry * 0.4, pr, pry), '#eef2fe', '#c0c8da', `M${cx - pr} ${by + pry * 0.6}h${pr * 2}v${pry * 2}h${-pr * 2}Z`, { w: 3.5 });
    s += `<ellipse cx="${cx}" cy="${by + pry * 0.25}" rx="${pr * 0.72}" ry="${pry * 0.62}" fill="none" stroke="#c0c8da" stroke-width="2.5"/>`;
  }
  const step = rx * 0.27;
  kinds.forEach((k, i) => { const wob = (o.wob || 0) * Math.sin(i * 1.7) * rx * 0.06; s += cakeG(cx + wob, by - rx * 0.12 - i * step, rx * (1 - (i % 3 === 2 ? 0.03 : 0)), k); });
  const top = by - rx * 0.12 - (kinds.length - 1) * step;
  if (o.syrup) {
    s += `<path d="M${cx - rx * 0.7} ${top - 2}q${rx * 0.7} ${-rx * 0.35} ${rx * 1.4} 0q${-rx * 0.1} ${rx * 0.2} ${-rx * 0.1} ${rx * 0.5}q${-rx * 0.06} ${rx * 0.12} ${-rx * 0.1} 0q0 ${-rx * 0.2} ${-rx * 0.4} ${-rx * 0.2}q${-rx * 0.3} 0 ${-rx * 0.4} ${rx * 0.4}q${-rx * 0.06} ${rx * 0.12} ${-rx * 0.12} 0q0 ${-rx * 0.3} ${-rx * 0.28} ${-rx * 0.3}Z" fill="#c8661a" ${sw(3)}/><path d="M${cx - rx * 0.4} ${top - rx * 0.1}q${rx * 0.3} ${-rx * 0.12} ${rx * 0.5} 0" stroke="#ffc66a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  if (o.butter) s += shaded(R(cx - rx * 0.2, top - rx * 0.32, rx * 0.4, rx * 0.22, 3), '#fff2a0', '#e8c84a', R(cx - rx * 0.2, top - rx * 0.18, rx * 0.4, rx * 0.1), { w: 3 });
  if (o.cream) s += creamG(cx, top - rx * 0.08, rx * 0.42);
  if (o.berry) s += berryG(cx + (o.cream ? 0 : rx * 0.3), top - rx * (o.cream ? 0.6 : 0.2), rx * 0.2);
  return s;
}
function creamG(cx, by, r) {
  const d = `M${cx - r} ${by}q${-r * 0.1} ${-r * 0.5} ${r * 0.3} ${-r * 0.55}q${-r * 0.05} ${-r * 0.5} ${r * 0.45} ${-r * 0.55}q${r * 0.1} ${-r * 0.4} ${r * 0.35} ${-r * 0.55}q${r * 0.25} ${r * 0.2} ${r * 0.15} ${r * 0.5}q${r * 0.5} ${0} ${r * 0.45} ${r * 0.55}q${r * 0.45} ${r * 0.05} ${r * 0.3} ${r * 0.6}Z`;
  return shaded(d, '#fffaf2', '#f0d8c8', `M${cx - r * 1.2} ${by - r * 0.3}h${r * 2.6}v${r}h${-r * 2.6}Z`, { w: 3.5 });
}
function berryG(cx, cy, r) {
  const d = `M${cx} ${cy + r * 1.15}C${cx - r * 1.3} ${cy + r * 0.2} ${cx - r * 1.1} ${cy - r} ${cx} ${cy - r * 0.75}C${cx + r * 1.1} ${cy - r} ${cx + r * 1.3} ${cy + r * 0.2} ${cx} ${cy + r * 1.15}Z`;
  let s = shaded(d, '#e8283a', '#a8142a', `M${cx + r * 0.2} ${cy - r}h${r * 2}v${r * 3}h${-r * 2}Z`, { w: 3, hi: E(cx - r * 0.4, cy - r * 0.2, r * 0.22, r * 0.35), hiA: 0.7 });
  for (const [dx, dy] of [[-0.4, 0.15], [0.1, -0.2], [0.35, 0.35], [-0.1, 0.6], [0.45, -0.15]]) s += `<ellipse cx="${cx + dx * r}" cy="${cy + dy * r}" rx="${r * 0.07}" ry="${r * 0.11}" fill="#ffe27a"/>`;
  s += `<path d="M${cx - r * 0.55} ${cy - r * 0.8}l${r * 0.3} ${r * 0.2}l${r * 0.25} ${-r * 0.3}l${r * 0.25} ${r * 0.3}l${r * 0.3} ${-r * 0.2}l${-r * 0.1} ${r * 0.35}h${-r * 0.9}Z" fill="#3f8a36" ${sw(2.5)}/>`;
  return s;
}

/* ---------------- Pom: roller waitress, pink buns, mint dress, white apron, red skates, the plate overhead ---------------- */
function pomG(cx, by, o = {}) {
  // by: the floor under her skates. About 300 tall at s = 1
  const s = o.s || 1, X = v => cx + v * s, Y = v => by - v * s;
  let g = '';
  const lean = o.lean || 0;
  // skates: red boots on yellow wheels
  for (const dx of [-22, 22]) {
    for (const wx of [dx - 13, dx + 13]) g += `<circle cx="${X(wx)}" cy="${Y(9)}" r="${8 * s}" fill="#ffd23f" ${sw(3)}/><circle cx="${X(wx)}" cy="${Y(9)}" r="${2.6 * s}" fill="${OL}"/>`;
    g += shaded(`M${X(dx - 12)} ${Y(50)}h${22 * s}v${22 * s}q${14 * s} ${2 * s} ${14 * s} ${12 * s}v${4 * s}h${-40 * s}Z`, '#e8283a', '#a8142a', `M${X(dx - 24)} ${Y(22)}h${60 * s}v${10 * s}h${-60 * s}Z`, { w: 3.5, extra: `<path d="M${X(dx - 12)} ${Y(42)}h${22 * s}" stroke="#fff" stroke-width="${3 * s}"/>` });
  }
  // legs (white socks with a pink band)
  g += `<path d="M${X(-30)} ${Y(104)}v${54 * s}h${15 * s}v${-54 * s}ZM${X(15)} ${Y(104)}v${54 * s}h${15 * s}v${-54 * s}Z" fill="#fff2e6" ${sw(3)}/>`;
  g += `<path d="M${X(-30)} ${Y(64)}h${15 * s}M${X(15)} ${Y(64)}h${15 * s}" stroke="#e4649c" stroke-width="${4 * s}"/>`;
  // dress: mint, a full skirt
  const sk = `M${X(-24)} ${Y(178)}C${X(-40)} ${Y(150)} ${X(-62)} ${Y(118)} ${X(-64)} ${Y(104)}Q${X(0)} ${Y(86)} ${X(64)} ${Y(104)}C${X(62)} ${Y(118)} ${X(40)} ${Y(150)} ${X(24)} ${Y(178)}Z`;
  g += shaded(sk, '#2fb8a0', '#1a8a78', `M${X(10)} ${Y(190)}h${70 * s}v${110 * s}h${-70 * s}Z`, { w: 4, hi: `M${X(-40)} ${Y(140)}q${10 * s} ${-14 * s} ${18 * s} ${-10 * s}l${-8 * s} ${30 * s}Z`, hiA: 0.35 });
  // the petticoat frill
  let fr = `M${X(-64)} ${Y(104)}`; for (let i = 0; i < 8; i++) fr += `q${8 * s} ${10 * s} ${16 * s} 0`; fr += `Q${X(0)} ${Y(92)} ${X(-64)} ${Y(104)}Z`;
  g += `<path d="${fr}" fill="#fffaf2" ${sw(3)}/>`;
  // apron
  g += shaded(`M${X(-20)} ${Y(168)}h${40 * s}l${12 * s} ${-60 * s}q${-32 * s} ${8 * s} ${-64 * s} 0Z`, '#fffaf2', '#f0d8c8', `M${X(6)} ${Y(170)}h${30 * s}v${70 * s}h${-30 * s}Z`, { w: 3 });
  g += `<path d="M${X(-28)} ${Y(112)}q${28 * s} ${6 * s} ${56 * s} 0" stroke="#ffa2c4" stroke-width="${4 * s}" fill="none"/>`;
  // bodice + bow
  g += shaded(`M${X(-22)} ${Y(210)}q${22 * s} ${-8 * s} ${44 * s} 0l${2 * s} ${-34 * s}h${-48 * s}Z`, '#2fb8a0', '#1a8a78', `M${X(6)} ${Y(214)}h${30 * s}v${40 * s}h${-30 * s}Z`, { w: 3.5 });
  g += `<path d="M${X(0)} ${Y(198)}l${-14 * s} ${-8 * s}v${16 * s}ZM${X(0)} ${Y(198)}l${14 * s} ${-8 * s}v${16 * s}Z" fill="#e4649c" ${sw(2.5)}/><circle cx="${X(0)}" cy="${Y(198)}" r="${4 * s}" fill="#ffa2c4" ${sw(2)}/>`;
  // arms up to the plate (or one waving)
  const ax = lean * 10;
  g += `<path d="M${X(-20)} ${Y(206)}Q${X(-54)} ${Y(240)} ${X(-36 + ax)} ${Y(296)}" fill="none" stroke="${OL}" stroke-width="${15 * s}" stroke-linecap="round"/><path d="M${X(-20)} ${Y(206)}Q${X(-54)} ${Y(240)} ${X(-36 + ax)} ${Y(296)}" fill="none" stroke="#ffe0c8" stroke-width="${9 * s}" stroke-linecap="round"/>`;
  if (o.wave) g += `<path d="M${X(20)} ${Y(206)}Q${X(54)} ${Y(214)} ${X(62)} ${Y(250)}" fill="none" stroke="${OL}" stroke-width="${15 * s}" stroke-linecap="round"/><path d="M${X(20)} ${Y(206)}Q${X(54)} ${Y(214)} ${X(62)} ${Y(250)}" fill="none" stroke="#ffe0c8" stroke-width="${9 * s}" stroke-linecap="round"/><circle cx="${X(62)}" cy="${Y(256)}" r="${9 * s}" fill="#ffe0c8" ${sw(3)}/>`;
  else g += `<path d="M${X(20)} ${Y(206)}Q${X(54)} ${Y(240)} ${X(36 + ax)} ${Y(296)}" fill="none" stroke="${OL}" stroke-width="${15 * s}" stroke-linecap="round"/><path d="M${X(20)} ${Y(206)}Q${X(54)} ${Y(240)} ${X(36 + ax)} ${Y(296)}" fill="none" stroke="#ffe0c8" stroke-width="${9 * s}" stroke-linecap="round"/>`;
  // puff sleeves
  for (const d of [-1, 1]) g += shaded(E(X(d * 24), Y(204), 12 * s, 10 * s), '#2fb8a0', '#1a8a78', E(X(d * 24 + 4), Y(200), 12 * s, 10 * s), { w: 3 });
  // head
  const hy = 246;
  // buns
  for (const d of [-1, 1]) g += shaded(E(X(d * 36), Y(hy + 18), 16 * s, 16 * s), '#ff7ab4', '#d84a8a', E(X(d * 36 + 6), Y(hy + 12), 14 * s, 14 * s), { w: 3.5, hi: E(X(d * 36 - 5), Y(hy + 24), 5 * s, 4 * s) }) + `<path d="M${X(d * 36 - 9)} ${Y(hy + 30)}q${9 * s} ${-6 * s} ${18 * s} 0" stroke="#fff" stroke-width="${4 * s}" fill="none"/>`;
  g += shaded(E(X(0), Y(hy), 36 * s, 34 * s), '#ffe8d6', '#f4c8b0', E(X(8), Y(hy - 10), 34 * s, 30 * s), { w: 4 });
  // hair: bangs over the forehead, a little scalloped
  g += shaded(`M${X(-36)} ${Y(hy + 6)}C${X(-40)} ${Y(hy + 38)} ${X(-14)} ${Y(hy + 40)} ${X(0)} ${Y(hy + 36)}C${X(14)} ${Y(hy + 40)} ${X(40)} ${Y(hy + 38)} ${X(36)} ${Y(hy + 6)}q${-5 * s} ${8 * s} ${-12 * s} ${10 * s}q${-3 * s} ${-6 * s} ${-8 * s} ${-8 * s}q${-6 * s} ${10 * s} ${-16 * s} ${10 * s}q${-2 * s} ${-6 * s} ${-6 * s} ${-9 * s}q${-6 * s} ${10 * s} ${-16 * s} ${9 * s}q${-6 * s} ${-4 * s} ${-10 * s} ${-12 * s}Z`, '#ff7ab4', '#d84a8a', `M${X(12)} ${Y(hy + 46)}h${40 * s}v${60 * s}h${-40 * s}Z`, { w: 3.5, hi: `M${X(-22)} ${Y(hy + 28)}q${10 * s} ${4 * s} ${20 * s} ${2 * s}l${-2 * s} ${4 * s}q${-10 * s} ${2 * s} ${-18 * s} ${-2 * s}Z`, hiA: 0.6 });
  // white cap (waitress)
  g += `<path d="M${X(-20)} ${Y(hy + 38)}q${20 * s} ${-12 * s} ${40 * s} 0l${-4 * s} ${8 * s}q${-16 * s} ${-6 * s} ${-32 * s} 0Z" fill="#fffaf2" ${sw(2.5)}/>`;
  // face
  if (o.oops) g += `<path d="M${X(-20)} ${Y(hy - 2)}l${10 * s} ${-6 * s}M${X(-20)} ${Y(hy - 14)}l${10 * s} ${6 * s}M${X(20)} ${Y(hy - 2)}l${-10 * s} ${-6 * s}M${X(20)} ${Y(hy - 14)}l${-10 * s} ${6 * s}" stroke="${OL}" stroke-width="${3.5 * s}" stroke-linecap="round"/>`;
  else g += eye(X(-15), Y(hy - 6), 7 * s, 10 * s, '#c83a7a') + eye(X(15), Y(hy - 6), 7 * s, 10 * s, '#c83a7a');
  g += blush(X(-24), Y(hy - 20), 7 * s) + blush(X(24), Y(hy - 20), 7 * s);
  g += o.oops ? `<ellipse cx="${X(0)}" cy="${Y(hy - 24)}" rx="${5 * s}" ry="${6 * s}" fill="#a8143a" ${sw(2.5)}/>` : `<path d="M${X(-7)} ${Y(hy - 20)}q${7 * s} ${9 * s} ${14 * s} 0Z" fill="#a8143a" ${sw(2.5)}/>`;
  return g;
}
function pom(o = {}) {
  const w = 230, h = 470; let b = '';
  const px = 115 + (o.lean || 0) * 10;
  b += pomG(115, 460, o);
  if (!o.empty) {
    const kinds = o.kinds || ['plain', 'choco', 'plain', 'berry', 'plain', 'golden', 'plain'];
    b += stackG(px - (o.wave ? 26 : 0), 150, 46, kinds, { syrup: 1, cream: 1, berry: 1, wob: 1 });
  } else b += stackG(px, 150, 46, [], {});
  return svg(w, h, b);
}
function pomHead() { return svg(120, 120, pomG(60, 312, {}).replace(/^/, '')); }

/* ---------------- Bruno: the bear chef, tall white hat, a big moustache, a frying pan ---------------- */
function bruno(o = {}) {
  let b = '';
  // body + apron
  b += shaded(`M40 260C30 200 44 150 100 146C156 150 170 200 160 260Z`, '#fffaf2', '#e8dccc', `M110 140h70v130h-70Z`, { w: 4 });
  b += `<path d="M76 170h48v70h-48Z" fill="#e4649c" opacity=".0"/>`;
  for (const y of [172, 196, 220]) b += `<circle cx="100" cy="${y}" r="4.5" fill="#c8a070" ${sw(2)}/>`;
  b += `<path d="M66 154q34 22 68 0l-6 14q-28 14 -56 0Z" fill="#e8283a" ${sw(3)}/>`;
  // arms; the pan in the right paw (raised when flipping)
  b += shaded(E(46, 196, 18, 30), '#a46e3c', '#764828', E(52, 204, 16, 28), { w: 3.5 });
  const fy = o.flip ? 120 : 176;
  b += shaded(E(156, fy + 18, 18, 24), '#a46e3c', '#764828', E(162, fy + 24, 16, 22), { w: 3.5 });
  b += `<path d="M166 ${fy + 4}l30 -26" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M166 ${fy + 4}l30 -26" stroke="#5a3a2a" stroke-width="6" stroke-linecap="round"/>`;
  b += shaded(E(214, fy - 30, 34, 12), '#4a4a5a', '#2a2a3a', E(214, fy - 24, 34, 10), { w: 4 });
  if (o.flip) b += cakeG(214, fy - 92, 26, 'plain') + `<path d="M196 ${fy - 54}q-8 -14 0 -24M232 ${fy - 54}q8 -14 0 -24" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/>`;
  else b += `<ellipse cx="214" cy="${fy - 34}" rx="24" ry="6" fill="#f2b25a"/>`;
  // head
  b += shaded(E(64, 92, 16, 16), '#a46e3c', '#764828', E(70, 96, 14, 14), { w: 3.5 }) + `<circle cx="64" cy="92" r="7" fill="#d29e5e"/>`;
  b += shaded(E(136, 92, 16, 16), '#a46e3c', '#764828', E(142, 96, 14, 14), { w: 3.5 }) + `<circle cx="136" cy="92" r="7" fill="#d29e5e"/>`;
  b += shaded(E(100, 114, 46, 40), '#a46e3c', '#764828', E(116, 124, 44, 38), { w: 4 });
  b += shaded(E(100, 128, 24, 17), '#f0c88c', '#d29e5e', E(104, 134, 22, 14), { w: 3 });
  b += `<ellipse cx="100" cy="118" rx="9" ry="6.5" fill="${OL}"/><ellipse cx="97" cy="116" rx="3" ry="2" fill="#fff" opacity=".7"/>`;
  // the moustache
  b += `<path d="M100 128c-10 -6 -26 -6 -34 4c8 2 16 8 22 4c6 -2 10 -6 12 -8c2 2 6 6 12 8c6 4 14 -2 22 -4c-8 -10 -24 -10 -34 -4Z" fill="#4a2c1a" ${sw(3)}/>`;
  b += eye(82, 100, 5, 7, '#4a2c1a') + eye(118, 100, 5, 7, '#4a2c1a');
  b += blush(72, 116, 6) + blush(128, 116, 6);
  // the chef's hat
  b += shaded(`M66 84h68v-14h-68Z`, '#fffaf2', '#e8dccc', `M110 60h30v30h-30Z`, { w: 3.5 });
  b += shaded(`M62 72C40 66 40 30 66 30C66 6 100 0 108 20C122 4 156 16 144 40C164 46 158 76 138 72Z`, '#fffaf2', '#e8dccc', `M120 30h50v50h-50Z`, { w: 4 });
  return svg(250, 270, b);
}

/* ---------------- Coco: the squirrel, a huge curled tail, a striped top, a basket of berries ---------------- */
function coco(o = {}) {
  let b = '';
  // the tail
  b += shaded(`M120 190C190 200 196 110 160 74C140 54 112 62 118 86C140 90 150 120 132 140C120 150 112 170 120 190Z`, '#ee782e', '#bc4616', `M150 60h60v140h-60Z`, { w: 4, hi: `M150 84q10 8 10 22l-6 -2q0 -10 -8 -16Z`, hiC: '#ffd8a0', hiA: 0.8 });
  b += `<path d="M140 80q16 10 18 30M128 150q20 -6 30 -30" stroke="#ffae5c" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  // body: a striped top
  const body = `M56 200C50 160 60 130 90 128C120 130 130 160 124 200Z`;
  b += shaded(body, '#fffaf2', '#e8dccc', `M96 120h40v90h-40Z`, { w: 4, extra: [140, 154, 168, 182].map(y => `<path d="M40 ${y}h100" stroke="#3a6ad8" stroke-width="6"/>`).join('') });
  // feet
  b += shaded(E(70, 202, 14, 7), '#ee782e', '#bc4616', E(74, 206, 12, 5), { w: 3 }) + shaded(E(110, 202, 14, 7), '#ee782e', '#bc4616', E(114, 206, 12, 5), { w: 3 });
  // arms holding up a berry (throw) or a basket
  if (o.throw) b += `<path d="M106 146q20 -20 24 -46" stroke="${OL}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M106 146q20 -20 24 -46" stroke="#ee782e" stroke-width="7" stroke-linecap="round" fill="none"/>` + berryG(132, 84, 14);
  else b += shaded(`M62 156h56l-6 30h-44Z`, '#c8904a', '#9a6428', `M92 150h30v40h-30Z`, { w: 3.5, extra: `<path d="M64 166h52M66 176h48" stroke="#9a6428" stroke-width="2"/>` }) + berryG(76, 150, 9) + berryG(94, 146, 9) + berryG(108, 152, 8);
  // head
  b += shaded(E(66, 66, 11, 15), '#ee782e', '#bc4616', E(70, 70, 10, 13), { w: 3.5 }) + `<ellipse cx="66" cy="68" rx="5" ry="8" fill="#ffae5c"/>`;
  b += shaded(E(114, 66, 11, 15), '#ee782e', '#bc4616', E(118, 70, 10, 13), { w: 3.5 }) + `<ellipse cx="114" cy="68" rx="5" ry="8" fill="#ffae5c"/>`;
  b += shaded(E(90, 100, 36, 32), '#ee782e', '#bc4616', E(102, 110, 34, 30), { w: 4 });
  b += shaded(E(90, 112, 22, 16), '#fff2e6', '#f0d8c8', E(94, 118, 20, 14), { w: 3 });
  b += eye(76, 96, 6, 9, '#4a2c1a') + eye(104, 96, 6, 9, '#4a2c1a');
  b += `<ellipse cx="90" cy="108" rx="4.5" ry="3.5" fill="${OL}"/><path d="M84 116q6 6 12 0" stroke="${OL}" stroke-width="2.5" fill="none" stroke-linecap="round"/>` + blush(68, 110, 6) + blush(112, 110, 6);
  // a red bow
  b += `<path d="M104 72l-12 -10v20ZM104 72l12 -10v20Z" fill="#e8283a" ${sw(2.5)}/><circle cx="104" cy="72" r="4" fill="#ff7a8a" ${sw(2)}/>`;
  return svg(210, 214, b);
}

/* ---------------- Baron Scorch: tall black chef's hat, curled moustache, violet coat, a charcoal pancake ---------------- */
function baron(o = {}) {
  let b = '';
  // the coat
  b += shaded(`M50 300L64 170Q100 150 136 170L150 300Z`, '#5a2c7c', '#341a50', `M104 150h60v160h-60Z`, { w: 4, extra: `<path d="M100 168v130" stroke="#341a50" stroke-width="3"/>` });
  for (const y of [190, 220, 250]) b += `<circle cx="100" cy="${y}" r="5" fill="#ffd23f" ${sw(2)}/>`;
  b += `<path d="M80 166l20 24l20 -24" fill="#fffaf2" ${sw(3)}/><path d="M92 176l8 8l8 -8l-8 -6Z" fill="#e8283a" ${sw(2)}/>`;
  // arms: one hand on hip, one holding a burnt pancake out (sneering) or up (laughing)
  b += `<path d="M66 178q-24 30 -4 60" stroke="${OL}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M66 178q-24 30 -4 60" stroke="#5a2c7c" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  const hy = o.laugh ? 120 : 200;
  b += `<path d="M134 178q30 ${o.laugh ? -30 : 10} 40 ${o.laugh ? -56 : 18}" stroke="${OL}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M134 178q30 ${o.laugh ? -30 : 10} 40 ${o.laugh ? -56 : 18}" stroke="#5a2c7c" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  b += `<circle cx="176" cy="${hy}" r="9" fill="#fffaf2" ${sw(3)}/>`;
  b += cakeG(178, hy - 22, 26, 'burnt') + `<path d="M170 ${hy - 40}q-6 -14 4 -24q8 -8 2 -20M186 ${hy - 40}q6 -12 -2 -22" stroke="#8a8a9a" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>`;
  // legs
  b += `<path d="M78 300v28h18v-28ZM104 300v28h18v-28Z" fill="#1a0c2a" ${sw(3)}/><path d="M70 330h30v-6h-30ZM100 330h30v-6h-30Z" fill="#1a0c2a" ${sw(3)}/>`;
  // head: a long sallow face
  b += shaded(`M74 112Q72 160 100 166Q128 160 126 112Z`, '#f4dcc4', '#d8b49a', `M108 100h30v70h-30Z`, { w: 4 });
  b += `<path d="M78 124l14 4M122 124l-14 4" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`;
  b += `<path d="M84 134q6 -4 12 0M104 134q6 -4 12 0" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  // the moustache, curled
  b += `<path d="M100 146c-8 -4 -20 -4 -28 4c-6 6 -2 14 4 10c-4 -6 4 -10 10 -6c6 2 10 0 14 -4c4 4 8 6 14 4c6 -4 14 0 10 6c6 4 10 -4 4 -10c-8 -8 -20 -8 -28 -4Z" fill="${OL}"/>`;
  if (o.laugh) b += `<path d="M88 152q12 12 24 0Z" fill="#a8143a" ${sw(2.5)}/>`;
  // the tall black hat (like the in-game one: a busby-tall chef's toque in black)
  b += shaded(`M72 112C60 100 62 30 82 12C96 -2 112 2 122 14C140 34 140 100 128 112Z`, '#2a2430', '#1a1420', `M108 0h40v120h-40Z`, { w: 4, hi: `M80 40q4 -20 14 -28l2 6q-8 8 -10 26Z`, hiC: '#8a7a9a', hiA: 0.6 });
  b += `<path d="M70 110h60v8h-60Z" fill="#5a2c7c" ${sw(3)}/>`;
  return svg(220, 336, b);
}

/* ---------------- King Maple: round, a crown with a pancake on top, a red nose, an orange robe with ermine ---------------- */
function king(o = {}) {
  let b = '';
  // robe
  b += shaded(`M30 260C20 190 50 140 110 136C170 140 200 190 190 260Z`, '#bc4616', '#74260e', `M120 130h80v140h-80Z`, { w: 4 });
  b += shaded(`M86 146h48l-4 114h-40Z`, '#fffaf2', '#e8dccc', `M112 140h30v130h-30Z`, { w: 3, extra: [170, 200, 230].map(y => `<path d="M108 ${y}l2 6l2 -6" fill="${OL}"/>`).join('') });
  // arms: up (cheer) or holding a fork and knife
  if (o.cheer) b += `<path d="M52 180q-30 -30 -26 -70M168 180q30 -30 26 -70" stroke="${OL}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M52 180q-30 -30 -26 -70M168 180q30 -30 26 -70" stroke="#bc4616" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="26" cy="106" r="11" fill="#fff2e6" ${sw(3)}/><circle cx="194" cy="106" r="11" fill="#fff2e6" ${sw(3)}/>`;
  else b += `<circle cx="48" cy="210" r="11" fill="#fff2e6" ${sw(3)}/><circle cx="172" cy="210" r="11" fill="#fff2e6" ${sw(3)}/><path d="M48 200v-50M172 200v-50" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M48 200v-50M172 200v-50" stroke="#c0c8da" stroke-width="3.5" stroke-linecap="round"/><path d="M42 150v-14M48 150v-14M54 150v-14" stroke="${OL}" stroke-width="3" stroke-linecap="round"/><path d="M168 150q4 -16 8 -14v14Z" fill="#c0c8da" ${sw(2.5)}/>`;
  // head
  b += shaded(E(110, 100, 46, 42), '#ffe8d6', '#f4c8b0', E(124, 110, 44, 40), { w: 4 });
  // beard
  b += shaded(`M66 104C66 150 92 166 110 166C128 166 154 150 154 104C146 120 134 124 110 124C86 124 74 120 66 104Z`, '#fffaf2', '#e8dccc', `M120 100h40v70h-40Z`, { w: 3.5 });
  b += `<circle cx="110" cy="108" r="9" fill="#ff5a6a" ${sw(3)}/><circle cx="107" cy="105" r="2.5" fill="#fff" opacity=".8"/>`;
  b += `<path d="M84 92q8 -8 16 0M120 92q8 -8 16 0" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/>` + blush(80, 106, 8) + blush(140, 106, 8);
  b += o.cheer ? `<path d="M98 132q12 14 24 0Z" fill="#a8143a" ${sw(2.5)}/>` : '';
  // the crown, a pancake stack on top
  b += shaded(`M72 70L68 40L86 54L98 30L110 50L122 30L134 54L152 40L148 70Z`, '#ffd23f', '#e0961a', `M120 20h40v60h-40Z`, { w: 3.5 });
  for (const [x, c] of [[88, '#e8283a'], [110, '#3a6ad8'], [132, '#2fb8a0']]) b += `<circle cx="${x}" cy="62" r="4.5" fill="${c}" ${sw(2)}/>`;
  b += stackG(110, 30, 26, ['plain', 'plain', 'golden'], { plate: false, butter: 1 });
  return svg(220, 270, b);
}

/* ---------------- things in the air ---------------- */
function cake(k = 'plain', o = {}) { return svg(120, 70, cakeG(60, 30, 50, k, o)); }
function stackPic(n = 5, o = {}) { const K = ['plain', 'choco', 'plain', 'berry', 'plain', 'matcha', 'plain', 'golden', 'plain', 'choco', 'plain', 'plain']; return svg(160, 60 + n * 15 + 50, stackG(80, 60 + n * 15, 52, K.slice(0, n), Object.assign({ syrup: 1, butter: 1 }, o))); }
function berry() { return svg(70, 76, berryG(35, 40, 24)); }
function banana() {
  const d = 'M16 20C14 44 30 66 62 64C76 62 82 54 84 48C70 56 48 54 36 40C28 30 24 22 22 14Z';
  return svg(100, 80, shaded(d, '#ffd23f', '#e0a01a', 'M10 40C30 66 60 72 90 52v30H10Z', { w: 4, hi: 'M24 24q4 18 18 28l-2 3q-16 -10 -20 -30Z', hiA: 0.7 }) + `<path d="M22 14l-4 -8l8 -2Z" fill="#5a3a1a" ${sw(3)}/>`);
}
function cream() { return svg(90, 76, creamG(45, 64, 36)); }
function butter() { return svg(90, 60, shaded(R(14, 16, 62, 30, 6), '#fff2a0', '#e8c84a', R(14, 34, 62, 12), { w: 4, hi: R(20, 20, 22, 6, 3), hiA: 0.8 }) + shaded(R(10, 40, 70, 12, 6), '#eef2fe', '#c0c8da', R(10, 46, 70, 6), { w: 3.5 })); }
function syrup() {
  let b = '';
  b += shaded('M34 40Q20 50 20 72V128Q20 140 32 140H74Q86 140 86 128V72Q86 50 72 40Z', '#c8661a', '#8a3a0a', 'M58 36h40v110h-40Z', { w: 4, hi: 'M28 70q0 -12 8 -18l4 4q-6 6 -6 16v50h-6Z', hiC: '#ffc66a', hiA: 0.8 });
  b += shaded(R(36, 18, 34, 24, 4), '#fffaf2', '#e8dccc', R(54, 18, 16, 24), { w: 3.5 });
  b += shaded(R(40, 4, 26, 16, 4), '#e8283a', '#a8142a', R(54, 4, 12, 16), { w: 3.5 });
  b += shaded(R(30, 76, 46, 40, 6), '#fffaf2', '#f0d8c8', R(56, 76, 20, 40), { w: 3, extra: `<path d="M40 90h26M40 98h26M40 106h18" stroke="#c8904a" stroke-width="3" stroke-linecap="round"/>` });
  b += `<path d="M53 84c-4 4 -4 10 0 12c4 -2 4 -8 0 -12Z" fill="#e8283a"/>`;
  return svg(106, 150, b);
}
function boot() {
  let b = shaded('M30 10h34v52l30 10q8 4 8 14v10H22V20Z', '#6a4a2a', '#4a2c1a', 'M50 6h30v60h-30Z', { w: 4, hi: 'M36 16h10v40h-10Z', hiA: 0.25 });
  b += `<path d="M22 96h80v6H22Z" fill="${OL}"/><path d="M38 30h18M38 40h18M38 50h18" stroke="#2a1810" stroke-width="3" stroke-linecap="round"/>`;
  b += `<path d="M70 40l6 -6M80 44l6 -6" stroke="#8a8a9a" stroke-width="3" opacity=".7"/>`;
  return svg(116, 110, b);
}
function fish() {
  return svg(120, 70, shaded('M16 36C30 14 70 10 92 34L110 18V54L92 38C70 62 30 58 16 36Z', '#8690aa', '#505872', 'M10 38h110v30H10Z', { w: 4, hi: 'M30 30q20 -10 40 -6l-2 4q-18 -2 -36 6Z', hiA: 0.7 }) + `<circle cx="34" cy="32" r="5" fill="#fff" ${sw(2.5)}/><path d="M33 30l3 3M36 30l-3 3" stroke="${OL}" stroke-width="2"/><path d="M50 26v20M60 24v24" stroke="#505872" stroke-width="2"/>`);
}
function can() {
  return svg(84, 100, shaded('M18 16h48v70H18Z', '#c0c8da', '#8690aa', 'M48 10h24v80h-24Z', { w: 4, extra: '<path d="M18 40h48v26H18Z" fill="#e8283a"/><path d="M28 48l8 10l6 -12l8 10" stroke="#fff" stroke-width="3" fill="none"/>' }) + `<ellipse cx="42" cy="16" rx="24" ry="6" fill="#eef2fe" ${sw(3.5)}/><path d="M24 84l8 -10l6 8l8 -12l8 10l8 -6" stroke="${OL}" stroke-width="3" fill="none"/>`);
}
function plate() { return svg(160, 60, stackG(80, 24, 52, [], {})); }
function skate() {
  let b = shaded('M20 20h70q12 0 12 14v12H14V30q0 -10 6 -10Z', '#e8283a', '#a8142a', 'M10 36h100v12H10Z', { w: 4 }) + `<path d="M26 6h44v16H26Z" fill="#fffaf2" ${sw(3)}/>`;
  for (const x of [30, 86]) b += `<circle cx="${x}" cy="56" r="12" fill="#ffd23f" ${sw(3.5)}/><circle cx="${x}" cy="56" r="4" fill="${OL}"/>`;
  return svg(116, 74, b);
}
function cherry() { return svg(60, 70, `<path d="M30 30q4 -18 20 -24" stroke="#3f8a36" stroke-width="4" fill="none" stroke-linecap="round"/>` + shaded(E(26, 46, 18, 17), '#e8283a', '#a8142a', E(32, 52, 16, 15), { w: 3.5, hi: E(20, 40, 5, 4), hiA: 0.8 })); }
function lever() {
  return svg(80, 130, shaded(E(40, 112, 34, 12), '#2a2430', '#1a1420', E(40, 118, 34, 8), { w: 4 }) + `<path d="M40 110V40" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M40 110V40" stroke="#c0c8da" stroke-width="6" stroke-linecap="round"/>` + shaded(E(40, 32, 24, 24), '#e8283a', '#a8142a', E(48, 40, 22, 22), { w: 4, hi: E(32, 22, 8, 6), hiA: 0.8 }));
}
function button(top, side) { return svg(100, 80, shaded(E(50, 48, 42, 22), side, '#0004', E(50, 58, 42, 16), { w: 4 }) + shaded(E(50, 36, 38, 18), top, side, E(56, 42, 38, 14), { w: 4, hi: E(40, 28, 14, 6), hiA: 0.7 })); }

window.PANCAKE_ART = { pom, bruno, coco, baron, king, cake, stack: stackPic, berry, banana, cream, butter, syrup, boot, fish, can, plate, skate, cherry, lever, button };
})();
