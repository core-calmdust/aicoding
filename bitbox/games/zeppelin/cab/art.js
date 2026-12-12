/* IRON ZEPPELIN — the printed art of the cabinet (SVG): the ALBATROSS, Captain Vera Hale, her crew, the Black Squall's
   planes and airships, the flagship STORMCROWN, the lever and buttons. Print style: an ink outline, painted metal (a
   gradient and one hard shade), a highlight. cab/cabinet.js turns each into an image. claude/bitbox-zeppelin-spec.md §8. */
(function () {
'use strict';
const OL = '#1b1424';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
const nid = p => p + (++uid);
// a shape filled, a shade (and a highlight) clipped inside it, then its ink outline
function shaded(d, fill, shade, shadeD, o = {}) {
  const id = nid('c');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${o.hi ? `<path d="${o.hi}" fill="${o.hiC || '#fff'}" opacity="${o.hiA || 0.6}"/>` : ''}${o.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(o.w || 4)}/>`;
}
// a vertical gradient (stops [[t, colour], …]) as a <linearGradient>; returns [defs, url]
function vg(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
  const id = nid('g');
  return [`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([t, c, a]) => `<stop offset="${t}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`, `url(#${id})`];
}
function rg(stops, cx = 0.5, cy = 0.5, r = 0.5, fx, fy) {
  const id = nid('r');
  return [`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx != null ? ` fx="${fx}" fy="${fy}"` : ''}>${stops.map(([t, c, a]) => `<stop offset="${t}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`, `url(#${id})`];
}
const pts = P => P.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('') + 'Z';
const rivets = (P, r = 2.2, c = '#e8d8a8') => P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${OL}"/><circle cx="${x - r * 0.25}" cy="${y - r * 0.25}" r="${r * 0.5}" fill="${c}"/>`).join('');
// a superellipse envelope (the airships' gasbags): centre, half-length, half-height, exponent, nose/tail bias
function envP(cx, cy, rx, ry, n = 2.4, k = 0, N = 96) {
  const P = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    // k > 0: a fuller nose (right), a finer tail (left)
    P.push([cx + x * rx, cy + y * ry * (1 + k * x)]);
  }
  return P;
}
const halfH = (x, rx, ry, n = 2.4, k = 0) => { const u = Math.min(1, Math.abs(x) / rx); return ry * Math.pow(1 - Math.pow(u, n), 1 / n) * (1 + k * Math.sign(x) * u); };

/* ---------- a muzzle flash (a burst star): centre, size, angle ---------- */
function flash(x, y, s, a = 0) {
  const P = []; for (let i = 0; i < 14; i++) { const r = i % 2 ? s * 0.42 : s * (i % 4 ? 0.8 : 1.1); const t = a + i / 14 * Math.PI * 2; P.push([x + Math.cos(t) * r * (Math.abs(Math.cos(t - a)) * 0.9 + 0.5), y + Math.sin(t) * r * 0.85]); }
  return `<path d="${pts(P)}" fill="#ffe46a" ${sw(3)}/><circle cx="${x}" cy="${y}" r="${s * 0.3}" fill="#fff8d0"/>`;
}

/* ---------------- the ALBATROSS (facing right): a riveted steel gasbag with iron caps, the red-and-gold roundel, red
   tail fins, the iron gondola with lit brass windows and a glazed bridge, two armoured turrets, the engine pod and its
   propeller. o.fire: the broadside gun ports blazing; o.aim: the turrets' angle (radians, 0 = forward) ---------------- */
function albatross(o = {}) {
  const W = 640, H = 330, cx = 330, cy = 128, rx = 250, ry = 76, n = 2.5, k = 0.06;
  const defs = [], b = [];
  const [gEnv, uEnv] = vg([[0, '#f4f7fc'], [0.22, '#c9d1e2'], [0.55, '#98a3bb'], [0.8, '#6c7690'], [1, '#4a526a']]); defs.push(gEnv);
  const [gIron, uIron] = vg([[0, '#9aa0b4'], [0.35, '#5c627a'], [1, '#2c3044']]); defs.push(gIron);
  const [gGon, uGon] = vg([[0, '#5a4a62'], [0.5, '#3a2e46'], [1, '#221a2c']]); defs.push(gGon);
  const [gFin, uFin] = vg([[0, '#ff5a5a'], [0.5, '#d22a3a'], [1, '#8e1626']]); defs.push(gFin);
  const [gBr, uBr] = vg([[0, '#fff0b0'], [0.4, '#e8b448'], [1, '#9a6418']]); defs.push(gBr);
  const ENV = envP(cx, cy, rx, ry, n, k), dEnv = pts(ENV), clip = nid('e');
  defs.push(`<clipPath id="${clip}"><path d="${dEnv}"/></clipPath>`);
  const tailX = cx - rx;
  // tail fins (behind the gasbag): upper, lower, and the far one peeking
  const fin = (dir) => {
    const s = dir, d = `M${tailX + 70} ${cy - s * 40}L${tailX + 4} ${cy - s * 108}L${tailX - 24} ${cy - s * 112}L${tailX - 16} ${cy - s * 30}Z`;
    const stripe = `M${tailX + 40} ${cy - s * 60}L${tailX - 10} ${cy - s * 96}L${tailX - 18} ${cy - s * 92}L${tailX + 30} ${cy - s * 54}Z`;
    return shaded(d, uFin, '#7a1222', `M${tailX - 30} ${cy - s * 10}L${tailX + 80} ${cy - s * 10}L${tailX + 80} ${cy - s * 44}L${tailX - 30} ${cy - s * 70}Z`, { extra: `<path d="${stripe}" fill="#fff6ea"/>`, w: 4.5 });
  };
  b.push(shaded(`M${tailX + 60} ${cy - 6}L${tailX - 40} ${cy - 10}L${tailX - 44} ${cy + 4}L${tailX + 60} ${cy + 10}Z`, '#4a4258', '#2c2638', `M${tailX - 50} ${cy + 1}L${tailX + 70} ${cy + 1}L${tailX + 70} ${cy + 20}L${tailX - 50} ${cy + 20}Z`));
  b.push(fin(1), fin(-1));
  // the engine pod and its strut, under the stern; the propeller a blurred disc with two blades showing
  const px = cx - 150, py = cy + 84;
  b.push(`<path d="M${px + 10} ${py - 10}L${px + 30} ${cy + 46}" ${sw(9)}/><path d="M${px + 10} ${py - 10}L${px + 30} ${cy + 46}" stroke="#5c627a" stroke-width="4"/>`);
  b.push(shaded(`M${px - 30} ${py}C${px - 30} ${py - 16} ${px + 30} ${py - 18} ${px + 46} ${py - 6}C${px + 54} ${py} ${px + 54} ${py + 6} ${px + 46} ${py + 10}C${px + 30} ${py + 20} ${px - 30} ${py + 16} ${px - 30} ${py}Z`, uIron, '#23263a', `M${px - 40} ${py + 3}L${px + 60} ${py + 3}L${px + 60} ${py + 30}L${px - 40} ${py + 30}Z`, { hi: `M${px - 18} ${py - 9}C${px} ${py - 13} ${px + 24} ${py - 12} ${px + 36} ${py - 8}L${px + 34} ${py - 5}C${px + 20} ${py - 8} ${px} ${py - 9} ${px - 16} ${py - 6}Z`, hiA: 0.7 }));
  b.push(rivets([[px - 14, py - 2], [px + 2, py - 4], [px + 18, py - 4], [px + 34, py - 2]], 1.8));
  b.push(`<ellipse cx="${px - 36}" cy="${py}" rx="9" ry="38" fill="#dfe6f2" opacity=".35" ${sw(2.5)}/>`);
  b.push(`<path d="M${px - 36} ${py - 36}C${px - 30} ${py - 20} ${px - 42} ${py - 8} ${px - 36} ${py}C${px - 30} ${py + 8} ${px - 42} ${py + 22} ${px - 36} ${py + 36}" fill="none" stroke="#3a3048" stroke-width="7" stroke-linecap="round"/>`);
  b.push(`<circle cx="${px - 34}" cy="${py}" r="6" fill="${uBr}" ${sw(3)}/>`);
  // the gasbag
  b.push(`<path d="${dEnv}" fill="${uEnv}"/>`);
  { const s = [];
    // the frames (ribs) under the fabric: a darker band each, lit edge on one side
    for (let x = -rx + 50; x < rx - 30; x += 34) { const h = halfH(x, rx, ry, n, k) - 2, X = cx + x; s.push(`<path d="M${X} ${cy - h}C${X - 9} ${cy - h * 0.4} ${X - 9} ${cy + h * 0.4} ${X} ${cy + h}" fill="none" stroke="#5a6480" stroke-width="2.4" opacity=".55"/><path d="M${X + 3} ${cy - h}C${X - 6} ${cy - h * 0.4} ${X - 6} ${cy + h * 0.4} ${X + 3} ${cy + h}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".45"/>`); }
    // the hard shade along the belly and the reflected light under it
    s.push(`<path d="${pts(envP(cx + 6, cy + 30, rx + 10, ry * 0.78, n, k))}" fill="#4a526a" opacity=".45"/>`);
    s.push(`<path d="M${cx - rx} ${cy + ry * 0.92}L${cx + rx} ${cy + ry * 0.92}L${cx + rx} ${cy + ry + 10}L${cx - rx} ${cy + ry + 10}Z" fill="#e8a070" opacity=".28"/>`);
    // a long highlight along the top
    s.push(`<path d="M${cx - rx * 0.7} ${cy - ry * 0.7}C${cx - rx * 0.3} ${cy - ry * 0.96} ${cx + rx * 0.4} ${cy - ry * 0.98} ${cx + rx * 0.78} ${cy - ry * 0.62}L${cx + rx * 0.74} ${cy - ry * 0.52}C${cx + rx * 0.4} ${cy - ry * 0.82} ${cx - rx * 0.3} ${cy - ry * 0.8} ${cx - rx * 0.68} ${cy - ry * 0.58}Z" fill="#fff" opacity=".75"/>`);
    // the iron nose cap and tail cap, riveted
    s.push(`<path d="M${cx + rx - 46} ${cy - ry}L${cx + rx + 20} ${cy - ry}L${cx + rx + 20} ${cy + ry + 10}L${cx + rx - 46} ${cy + ry + 10}Z" fill="${uIron}"/>`);
    s.push(`<path d="M${cx + rx - 46} ${cy - ry}C${cx + rx - 56} ${cy - ry * 0.3} ${cx + rx - 56} ${cy + ry * 0.4} ${cx + rx - 46} ${cy + ry + 10}" fill="none" ${sw(4)}/>`);
    s.push(`<path d="M${cx - rx - 10} ${cy - ry}L${cx - rx + 40} ${cy - ry}L${cx - rx + 40} ${cy + ry}L${cx - rx - 10} ${cy + ry}Z" fill="${uIron}"/>`);
    s.push(`<path d="M${cx - rx + 40} ${cy - ry}C${cx - rx + 48} ${cy - ry * 0.3} ${cx - rx + 48} ${cy + ry * 0.3} ${cx - rx + 40} ${cy + ry}" fill="none" ${sw(4)}/>`);
    s.push(`<path d="M${cx + rx - 40} ${cy - ry * 0.55}C${cx + rx - 20} ${cy - ry * 0.62} ${cx + rx} ${cy - ry * 0.4} ${cx + rx + 4} ${cy - ry * 0.2}" fill="none" stroke="#fff" stroke-width="5" opacity=".6" stroke-linecap="round"/>`);
    { const R = []; for (let t = -0.8; t <= 0.81; t += 0.2) { R.push([cx + rx - 50 + Math.abs(t) * 2, cy + t * ry * 0.95]); R.push([cx - rx + 44 - Math.abs(t) * 2, cy + t * ry * 0.9]); } s.push(rivets(R, 2)); }
    // a riveted seam along the side
    { const R = []; for (let x = -rx + 60; x < rx - 60; x += 14) R.push([cx + x, cy - 10 + x * x / 22000 * 4]); s.push(`<path d="M${cx - rx + 60} ${cy - 10 + (rx - 60) * (rx - 60) / 5500}Q${cx} ${cy - 14} ${cx + rx - 60} ${cy - 10 + (rx - 60) * (rx - 60) / 5500}" fill="none" stroke="#3a4058" stroke-width="2.5" opacity=".6"/>`, rivets(R, 1.6, '#f4f0e0')); }
    // the name band: a red stripe with a gold pinline along the side
    s.push(`<path d="M${cx - rx + 44} ${cy + 22}Q${cx} ${cy + 30} ${cx + rx - 50} ${cy + 22}L${cx + rx - 50} ${cy + 32}Q${cx} ${cy + 40} ${cx - rx + 44} ${cy + 32}Z" fill="#c8283a"/><path d="M${cx - rx + 44} ${cy + 20}Q${cx} ${cy + 28} ${cx + rx - 50} ${cy + 20}" fill="none" stroke="#f0c050" stroke-width="2.5"/><path d="M${cx - rx + 44} ${cy + 34}Q${cx} ${cy + 42} ${cx + rx - 50} ${cy + 34}" fill="none" stroke="#f0c050" stroke-width="2.5"/>`);
    b.push(`<g clip-path="url(#${clip})">${s.join('')}</g>`);
  }
  b.push(`<path d="${dEnv}" fill="none" ${sw(5)}/>`);
  // the roundel: red, white, red, with swept gold wings
  { const rx0 = cx + 150, ry0 = cy - 14;
    const wing = (d) => `<path d="M${rx0 + d * 18} ${ry0 - 6}C${rx0 + d * 50} ${ry0 - 22} ${rx0 + d * 76} ${ry0 - 18} ${rx0 + d * 92} ${ry0 - 26}C${rx0 + d * 84} ${ry0 - 10} ${rx0 + d * 70} ${ry0 - 4} ${rx0 + d * 78} ${ry0 + 2}C${rx0 + d * 62} ${ry0 + 2} ${rx0 + d * 52} ${ry0 + 6} ${rx0 + d * 18} ${ry0 + 6}Z" fill="${uBr}" ${sw(3)}/><path d="M${rx0 + d * 30} ${ry0 - 4}L${rx0 + d * 70} ${ry0 - 14}M${rx0 + d * 30} ${ry0 + 1}L${rx0 + d * 62} ${ry0 - 3}" stroke="#9a6418" stroke-width="2"/>`;
    b.push(wing(-1), wing(1));
    b.push(`<circle cx="${rx0}" cy="${ry0}" r="24" fill="#c8283a" ${sw(4)}/><circle cx="${rx0}" cy="${ry0}" r="16" fill="#fff6ea"/><circle cx="${rx0}" cy="${ry0}" r="8" fill="#c8283a"/><path d="M${rx0 - 6} ${ry0 - 18}A20 20 0 0 1 ${rx0 + 16} ${ry0 - 10}" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>`);
  }
  // struts and the gondola: dark iron, brass trim, a row of lit windows, the glazed bridge at the front, gun ports
  const gx0 = cx - 110, gx1 = cx + 90, gy0 = cy + ry - 14, gy1 = gy0 + 52;
  for (const x of [gx0 + 30, gx0 + 90, gx1 - 50]) b.push(`<path d="M${x} ${gy0 + 4}L${x + 14} ${cy + ry - 30}" ${sw(7)}/><path d="M${x} ${gy0 + 4}L${x + 14} ${cy + ry - 30}" stroke="#7a8098" stroke-width="3"/>`);
  { const d = `M${gx0} ${gy0}L${gx1} ${gy0}C${gx1 + 34} ${gy0} ${gx1 + 46} ${gy0 + 24} ${gx1 + 40} ${gy1 - 8}C${gx1 + 36} ${gy1} ${gx1 + 20} ${gy1 + 4} ${gx1} ${gy1 + 4}L${gx0 + 14} ${gy1 + 4}C${gx0 - 6} ${gy1 + 4} ${gx0 - 12} ${gy0 + 14} ${gx0} ${gy0}Z`;
    const ex = [];
    ex.push(`<path d="M${gx0 - 20} ${gy0 + 4}L${gx1 + 60} ${gy0 + 4}L${gx1 + 60} ${gy0 - 10}L${gx0 - 20} ${gy0 - 10}Z" fill="${uBr}"/>`);
    ex.push(`<path d="M${gx0 - 20} ${gy1 - 8}L${gx1 + 60} ${gy1 - 8}L${gx1 + 60} ${gy1 - 4}L${gx0 - 20} ${gy1 - 4}Z" fill="${uBr}" opacity=".9"/>`);
    // windows: brass rims, warm light
    for (let i = 0; i < 7; i++) { const wx = gx0 + 22 + i * 24; ex.push(`<rect x="${wx - 8}" y="${gy0 + 12}" width="16" height="13" rx="3" fill="#ffd86a" ${sw(2.5)}/><rect x="${wx - 6}" y="${gy0 + 14}" width="6" height="4" fill="#fff8d0"/>`); }
    // gun ports along the bottom edge (the broadside)
    for (let i = 0; i < 6; i++) { const wx = gx0 + 30 + i * 28; ex.push(`<circle cx="${wx}" cy="${gy1 - 16}" r="5.5" fill="#120c18" stroke="#e8b448" stroke-width="2.5"/>`); }
    // the bridge glass
    ex.push(`<path d="M${gx1 + 4} ${gy0 + 8}L${gx1 + 26} ${gy0 + 8}C${gx1 + 34} ${gy0 + 12} ${gx1 + 38} ${gy0 + 22} ${gx1 + 37} ${gy0 + 30}L${gx1 + 4} ${gy0 + 30}Z" fill="#8fd8ff" ${sw(2.5)}/><path d="M${gx1 + 14} ${gy0 + 8}L${gx1 + 14} ${gy0 + 30}M${gx1 + 26} ${gy0 + 8}L${gx1 + 26} ${gy0 + 30}" stroke="${OL}" stroke-width="2.5"/><path d="M${gx1 + 7} ${gy0 + 11}L${gx1 + 11} ${gy0 + 11}L${gx1 + 8} ${gy0 + 26}Z" fill="#fff" opacity=".8"/>`);
    b.push(shaded(d, uGon, '#1a1222', `M${gx0 - 20} ${gy1 - 6}L${gx1 + 60} ${gy1 - 6}L${gx1 + 60} ${gy1 + 10}L${gx0 - 20} ${gy1 + 10}Z`, { extra: ex.join(''), w: 4.5 }));
    b.push(rivets([[gx0 + 10, gy1 - 2], [gx0 + 60, gy1 - 2], [gx0 + 110, gy1 - 2], [gx0 + 160, gy1 - 2], [gx1 + 20, gy1 - 2]], 1.8));
    if (o.fire) for (let i = 0; i < 6; i++) { const wx = gx0 + 30 + i * 28; b.push(flash(wx + 8, gy1 - 8, 16 + (i % 2) * 5, 0.9)); }
  }
  // the turrets: an armoured dome, twin barrels aimed by o.aim
  const tur = (tx, ty, up) => {
    const a = o.aim != null ? o.aim : -0.35, s = up ? 1 : -1, L = 52;
    const bar = (off) => { const bx = tx + Math.cos(a + Math.PI / 2) * off, by = ty + Math.sin(a + Math.PI / 2) * off; return `<path d="M${bx} ${by}L${bx + Math.cos(a) * L} ${by + Math.sin(a) * L}" ${sw(11)}/><path d="M${bx} ${by}L${bx + Math.cos(a) * L} ${by + Math.sin(a) * L}" stroke="#6a7088" stroke-width="5"/><path d="M${bx + Math.cos(a) * (L - 8)} ${by + Math.sin(a) * (L - 8)}L${bx + Math.cos(a) * L} ${by + Math.sin(a) * L}" stroke="#2c3044" stroke-width="6"/>`; };
    const r = [bar(-5), bar(5)];
    r.push(shaded(`M${tx - 30} ${ty + s * 10}C${tx - 30} ${ty - s * 22} ${tx + 30} ${ty - s * 22} ${tx + 30} ${ty + s * 10}Z`, uIron, '#23263a', up ? `M${tx - 40} ${ty}L${tx + 40} ${ty}L${tx + 40} ${ty + 20}L${tx - 40} ${ty + 20}Z` : `M${tx - 40} ${ty}L${tx + 40} ${ty}L${tx + 40} ${ty - 30}L${tx - 40} ${ty - 30}Z`, { hi: up ? `M${tx - 18} ${ty - 6}C${tx - 10} ${ty - 14} ${tx + 6} ${ty - 15} ${tx + 14} ${ty - 10}L${tx + 10} ${ty - 6}C${tx + 2} ${ty - 9} ${tx - 8} ${ty - 9} ${tx - 14} ${ty - 3}Z` : '', hiA: 0.7 }));
    r.push(`<rect x="${tx - 36}" y="${up ? ty + 6 : ty - 14}" width="72" height="8" rx="2" fill="${uBr}" ${sw(3)}/>`);
    r.push(rivets([[tx - 24, ty + s * 10 - (up ? 0 : 0)], [tx - 8, ty + s * 10], [tx + 8, ty + s * 10], [tx + 24, ty + s * 10]].map(([x, y]) => [x, up ? ty + 10 : ty - 10]), 1.6));
    if (o.fire) r.push(flash(tx + Math.cos(a) * (L + 12), ty + Math.sin(a) * (L + 12), 18, a));
    return r.join('');
  };
  b.push(tur(cx + 60, cy - ry + 2, true));
  b.push(tur(cx - 10, gy1 + 10, false));
  // a pennant on a short mast at the stern top
  b.push(`<path d="M${cx - 170} ${cy - ry + 20}L${cx - 170} ${cy - ry - 30}" ${sw(6)}/><path d="M${cx - 170} ${cy - ry + 20}L${cx - 170} ${cy - ry - 30}" stroke="#e8b448" stroke-width="2.5"/><path d="M${cx - 168} ${cy - ry - 30}C${cx - 140} ${cy - ry - 34} ${cx - 120} ${cy - ry - 22} ${cx - 96} ${cy - ry - 26}C${cx - 116} ${cy - ry - 16} ${cx - 140} ${cy - ry - 16} ${cx - 168} ${cy - ry - 14}Z" fill="#c8283a" ${sw(3)}/>`);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- the Black Squall's mark: a black storm cloud with a red bolt in a crimson ring ---------------- */
function squallMark(x, y, r) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#c8283a" ${sw(r * 0.18)}/><circle cx="${x}" cy="${y}" r="${r * 0.74}" fill="#16121e"/><path d="M${x - r * 0.5} ${y - r * 0.05}C${x - r * 0.55} ${y - r * 0.35} ${x - r * 0.2} ${y - r * 0.45} ${x - r * 0.05} ${y - r * 0.3}C${x + r * 0.1} ${y - r * 0.55} ${x + r * 0.5} ${y - r * 0.4} ${x + r * 0.45} ${y - r * 0.08}C${x + r * 0.6} ${y} ${x + r * 0.5} ${y + r * 0.12} ${x + r * 0.35} ${y + r * 0.1}L${x - r * 0.4} ${y + r * 0.1}C${x - r * 0.6} ${y + r * 0.1} ${x - r * 0.6} ${y - r * 0.02} ${x - r * 0.5} ${y - r * 0.05}Z" fill="#5a5470"/><path d="M${x + r * 0.05} ${y + r * 0.05}L${x - r * 0.15} ${y + r * 0.35}L${x + r * 0.02} ${y + r * 0.33}L${x - r * 0.08} ${y + r * 0.62}L${x + r * 0.22} ${y + r * 0.22}L${x + r * 0.05} ${y + r * 0.24}L${x + r * 0.18} ${y + r * 0.05}Z" fill="#ff4a4a"/>`;
}

/* ---------------- GNAT: a little biplane facing left, crimson fuselage, dark wings, a goggled pilot ---------------- */
function gnat() {
  const W = 260, H = 150, b = [], defs = [];
  const [gF, uF] = vg([[0, '#ff6a6a'], [0.5, '#c8283a'], [1, '#7a1222']]); defs.push(gF);
  const [gW, uW] = vg([[0, '#5a5470'], [1, '#26222e']]); defs.push(gW);
  // the far (lower) wing, struts, the tail
  b.push(shaded('M70 96L200 92L204 104L72 110Z', uW, '#18141e', 'M60 104L210 100L210 120L60 120Z', { w: 3.5 }));
  b.push(shaded('M196 58L238 34L248 40L236 72L204 76Z', uF, '#7a1222', 'M190 66L250 60L250 80L190 80Z', { extra: squallMark(226, 54, 11), w: 3.5 }));
  b.push(shaded('M200 76L250 70L252 82L202 86Z', uW, '#18141e', 'M196 82L256 78L256 92L196 92Z', { w: 3 }));
  // the fuselage
  b.push(shaded('M40 66C44 54 70 50 100 52L210 62L212 82L100 92C70 94 44 88 40 76Z', uF, '#7a1222', 'M30 80L220 74L220 100L30 100Z', { hi: 'M60 58C80 54 110 54 150 58L148 62C110 60 80 60 62 62Z', hiC: '#ffd0d0', w: 4 }));
  // the cowl and the propeller disc
  b.push(shaded('M30 60C24 64 22 80 30 86L48 88C52 80 52 66 48 58Z', '#3a3448', '#1e1a26', 'M20 76L56 76L56 92L20 92Z', { w: 3.5 }));
  b.push(`<ellipse cx="22" cy="72" rx="7" ry="44" fill="#e8ecf4" opacity=".35" ${sw(2)}/><path d="M22 30C28 50 16 62 22 72C28 82 16 96 22 114" fill="none" stroke="#3a3448" stroke-width="6" stroke-linecap="round"/><circle cx="22" cy="72" r="6" fill="#e8b448" ${sw(2.5)}/>`);
  // the pilot: leather helmet, goggles, a white scarf flapping
  b.push(`<path d="M104 50C104 34 130 30 136 46" fill="#7a4a2a" ${sw(3.5)}/><circle cx="114" cy="44" r="6" fill="#e8b448" ${sw(2.5)}/><circle cx="114" cy="44" r="3" fill="#8af0d8"/><path d="M134 46C150 42 160 48 172 44C162 52 150 54 136 52Z" fill="#fff" ${sw(2.5)}/>`);
  // the upper wing on struts
  b.push(`<path d="M86 54L80 30M150 58L156 32M80 30L150 58" stroke="${OL}" stroke-width="4"/>`);
  b.push(shaded('M50 22L190 26L194 38L54 36Z', uW, '#18141e', 'M40 32L200 34L200 44L40 44Z', { extra: '<path d="M70 24L72 36M110 25L111 37M150 26L151 37" stroke="#c8283a" stroke-width="5"/>', w: 3.5 }));
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- HORNET: a gull-winged dive bomber nosing down to the left, olive and black, yellow cowl, a bomb ------ */
function hornet() {
  const W = 260, H = 170, b = [], defs = [];
  const [gF, uF] = vg([[0, '#8a9a4a'], [0.5, '#5a6a2a'], [1, '#2e3818']]); defs.push(gF);
  const g = [];
  g.push(shaded('M60 84L150 70L210 86L150 92Z', '#2e3818', '#1a2010', '', { w: 3 }));
  g.push(shaded('M40 70C50 56 90 54 130 58L224 66L226 82L130 90C90 94 50 88 40 78Z', uF, '#2e3818', 'M30 80L230 76L230 100L30 100Z', { hi: 'M66 60C90 56 120 56 160 62L158 66C120 62 90 62 68 64Z', hiC: '#e8f0b0', w: 4 }));
  // yellow and black bands on the tail
  g.push(`<path d="M176 64L190 65L190 84L176 85Z" fill="#ffd23f"/><path d="M190 65L204 66L204 83L190 84Z" fill="#1a1a1a"/>`);
  g.push(shaded('M206 66L234 36L246 40L238 70Z', uF, '#2e3818', 'M200 60L250 56L250 76L200 76Z', { w: 3.5 }));
  // the gull wing (near side), the bomb under it
  g.push(shaded('M96 72L80 104L120 118L148 98L140 76Z', '#3a4620', '#1e2610', 'M70 104L150 100L150 124L70 124Z', { extra: '<path d="M104 80L96 102" stroke="#ffd23f" stroke-width="6"/>', w: 4 }));
  g.push(shaded('M92 118C92 110 124 108 140 114L154 108L156 128L140 122C124 128 92 126 92 118Z', '#3a3a3a', '#1a1a1a', 'M90 120L160 120L160 132L90 132Z', { extra: '<path d="M100 114L100 124" stroke="#ffd23f" stroke-width="4"/>', w: 3.5 }));
  // the yellow cowl, propeller
  g.push(shaded('M30 60C22 64 20 82 30 88L50 90C54 80 54 66 50 58Z', '#ffd23f', '#c89a10', 'M20 78L60 78L60 96L20 96Z', { w: 3.5 }));
  g.push(`<ellipse cx="22" cy="74" rx="7" ry="42" fill="#e8ecf4" opacity=".35" ${sw(2)}/><path d="M22 34C28 54 16 64 22 74C28 84 16 98 22 114" fill="none" stroke="#3a3448" stroke-width="6" stroke-linecap="round"/>`);
  // canopy
  g.push(`<path d="M108 58C112 42 146 40 156 60Z" fill="#8fd8ff" ${sw(3.5)}/><path d="M120 46L122 58M138 44L140 60" stroke="${OL}" stroke-width="2.5"/><path d="M114 54C116 48 120 46 124 46" stroke="#fff" stroke-width="3" fill="none"/>`);
  g.push(squallMark(168, 76, 9));
  b.push(`<g transform="rotate(-14 130 80)">${g.join('')}</g>`);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- WHIRLIGIG: an autogyro gunship, a fat round cabin, the rotor above, three guns in the chin -------- */
function gyro() {
  const W = 240, H = 200, b = [], defs = [];
  const [gF, uF] = vg([[0, '#6a6488'], [0.5, '#3e3856'], [1, '#1e1a2c']]); defs.push(gF);
  b.push(`<path d="M120 60L120 30" ${sw(8)}/><path d="M120 60L120 30" stroke="#8a90a8" stroke-width="3"/>`);
  b.push(`<ellipse cx="120" cy="28" rx="112" ry="12" fill="#e8ecf4" opacity=".25" ${sw(2)}/><path d="M10 30L230 24" stroke="#3a3448" stroke-width="9" stroke-linecap="round"/><path d="M10 30L230 24" stroke="#8a90a8" stroke-width="3" stroke-linecap="round"/><circle cx="120" cy="27" r="9" fill="#c8283a" ${sw(3)}/>`);
  b.push(shaded('M164 100L222 76L230 84L196 120Z', '#3e3856', '#1e1a2c', 'M180 100L240 96L240 130L180 130Z', { extra: squallMark(210, 90, 10), w: 3.5 }));
  b.push(shaded('M60 100C60 66 92 52 124 52C160 52 186 70 186 104C186 136 158 152 122 152C88 152 60 134 60 100Z', uF, '#1e1a2c', 'M50 120L200 116L200 160L50 160Z', { hi: 'M84 72C98 60 126 58 150 64L146 70C126 66 102 68 90 78Z', hiC: '#c8c0f0', w: 4.5, extra: '<path d="M64 108L184 108" stroke="#c8283a" stroke-width="8"/>' }));
  b.push(`<path d="M70 90C72 70 96 62 112 66L110 98L72 100Z" fill="#8fd8ff" ${sw(3)}/><path d="M78 80C82 72 90 70 96 70" stroke="#fff" stroke-width="3" fill="none"/>`);
  for (const [a, x] of [[2.3, 96], [1.9, 120], [1.5, 144]]) b.push(`<path d="M${x} 146L${x + Math.cos(a) * 34} ${146 + Math.sin(a) * 34}" ${sw(10)}/><path d="M${x} 146L${x + Math.cos(a) * 34} ${146 + Math.sin(a) * 34}" stroke="#6a7088" stroke-width="4"/>`);
  b.push(`<path d="M80 150L76 172L168 172L162 150" fill="none" ${sw(5)}/><path d="M70 172L176 172" ${sw(7)}/>`);
  b.push(rivets([[80, 118], [100, 124], [124, 126], [148, 124], [168, 118]], 2));
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- KITE MINE: a barrage balloon on a cable, a spiked mine slung under it ---------------- */
function kite() {
  const W = 200, H = 250, b = [], defs = [];
  const [gB, uB] = vg([[0, '#8a8aa0'], [0.5, '#5a5a74'], [1, '#2e2e44']]); defs.push(gB);
  b.push(`<path d="M100 96C96 130 104 150 100 176" fill="none" ${sw(3)}/>`);
  for (const s of [-1, 1]) b.push(shaded(`M${100 + s * 50} 70L${100 + s * 90} 30L${100 + s * 94} 44L${100 + s * 70} 84Z`, uB, '#2e2e44', '', { w: 3.5 }));
  b.push(shaded('M30 66C30 36 70 22 106 24C150 26 176 44 176 66C176 90 150 104 106 106C66 108 30 96 30 66Z', uB, '#2e2e44', 'M20 80L190 74L190 120L20 120Z', { hi: 'M56 40C76 30 110 28 140 34L138 40C110 34 80 36 60 46Z', hiC: '#e0e0f0', w: 4.5, extra: '<path d="M60 26C56 50 56 84 62 104M100 22C96 50 96 84 100 108M140 28C136 52 136 84 140 102" stroke="#3a3a52" stroke-width="2.5" fill="none" opacity=".6"/>' }));
  b.push(squallMark(110, 64, 15));
  // the mine
  const mx = 100, my = 200;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.push(`<path d="M${mx + Math.cos(a) * 18} ${my + Math.sin(a) * 18}L${mx + Math.cos(a) * 32} ${my + Math.sin(a) * 32}" ${sw(7)}/><path d="M${mx + Math.cos(a) * 18} ${my + Math.sin(a) * 18}L${mx + Math.cos(a) * 30} ${my + Math.sin(a) * 30}" stroke="#8a90a8" stroke-width="3"/>`); }
  b.push(shaded(`M${mx - 24} ${my}A24 24 0 1 1 ${mx + 24} ${my}A24 24 0 1 1 ${mx - 24} ${my}Z`, '#3a3a52', '#1e1e2e', `M${mx - 30} ${my + 6}L${mx + 30} ${my + 6}L${mx + 30} ${my + 30}L${mx - 30} ${my + 30}Z`, { hi: `M${mx - 14} ${my - 10}C${mx - 8} ${my - 18} ${mx + 2} ${my - 18} ${mx + 8} ${my - 14}L${mx + 4} ${my - 10}C${mx} ${my - 13} ${mx - 6} ${my - 13} ${mx - 10} ${my - 6}Z`, hiA: 0.5, w: 4 }));
  b.push(`<circle cx="${mx}" cy="${my}" r="7" fill="#ff3a3a" ${sw(2.5)}/><circle cx="${mx - 2}" cy="${my - 2}" r="2.5" fill="#fff"/>`);
  return svg(W, H, b.join(''), defs.join(''));
}
/* ---------------- an enemy airship (CORVETTE, and big = the flagship STORMCROWN): facing left, black armoured gasbag,
   crimson stripe, the Squall's mark, gun blisters under the keel, a bridge gondola with red windows, a smoking stack --- */
function corvette() {
  const W = 460, H = 260, cx = 236, cy = 130, rx = 170, ry = 52, b = [], defs = [];
  const [gE, uE] = vg([[0, '#6a6488'], [0.3, '#3e3856'], [0.7, '#24202e'], [1, '#14101c']]); defs.push(gE);
  const ENV = envP(cx, cy, rx, ry, 2.3, -0.06), d = pts(ENV), clip = nid('e');
  defs.push(`<clipPath id="${clip}"><path d="${d}"/></clipPath>`);
  // tail fins (right)
  for (const s of [-1, 1]) b.push(shaded(`M${cx + rx - 50} ${cy - s * 26}L${cx + rx + 10} ${cy - s * 78}L${cx + rx + 30} ${cy - s * 76}L${cx + rx + 20} ${cy - s * 16}Z`, '#c8283a', '#7a1222', '', { w: 4 }));
  b.push(`<path d="${d}" fill="${uE}"/>`);
  b.push(`<g clip-path="url(#${clip})"><path d="M${cx - rx} ${cy + 6}L${cx + rx} ${cy + 6}L${cx + rx} ${cy + 16}L${cx - rx} ${cy + 16}Z" fill="#c8283a"/>
    ${Array.from({ length: 9 }, (_, i) => { const X = cx - rx + 30 + i * 36; return `<path d="M${X} ${cy - ry}C${X - 6} ${cy} ${X - 6} ${cy} ${X} ${cy + ry}" stroke="#7a7498" stroke-width="2" fill="none" opacity=".5"/>`; }).join('')}
    <path d="M${cx - rx * 0.7} ${cy - ry * 0.68}C${cx - rx * 0.2} ${cy - ry * 0.96} ${cx + rx * 0.4} ${cy - ry * 0.96} ${cx + rx * 0.76} ${cy - ry * 0.66}L${cx + rx * 0.72} ${cy - ry * 0.56}C${cx + rx * 0.4} ${cy - ry * 0.8} ${cx - rx * 0.2} ${cy - ry * 0.8} ${cx - rx * 0.66} ${cy - ry * 0.56}Z" fill="#b8b0e0" opacity=".45"/>
    <path d="M${cx - rx} ${cy - ry}L${cx - rx + 44} ${cy - ry}L${cx - rx + 44} ${cy + ry}L${cx - rx} ${cy + ry}Z" fill="#2c2838"/>
    <path d="M${cx - rx} ${cy + ry * 0.7}L${cx + rx} ${cy + ry * 0.7}L${cx + rx} ${cy + ry}L${cx - rx} ${cy + ry}Z" fill="#0a0810" opacity=".5"/></g>`);
  b.push(`<path d="M${cx - rx + 44} ${cy - ry + 4}C${cx - rx + 36} ${cy - 10} ${cx - rx + 36} ${cy + 10} ${cx - rx + 44} ${cy + ry - 4}" fill="none" ${sw(3.5)}/>`);
  b.push(`<path d="${d}" fill="none" ${sw(4.5)}/>`);
  // the ram spike at the nose
  b.push(shaded(`M${cx - rx + 4} ${cy - 12}L${cx - rx - 40} ${cy + 2}L${cx - rx + 4} ${cy + 14}Z`, '#8a90a8', '#3a4058', `M${cx - rx - 50} ${cy + 4}L${cx - rx + 10} ${cy + 4}L${cx - rx + 10} ${cy + 20}L${cx - rx - 50} ${cy + 20}Z`, { w: 4 }));
  b.push(squallMark(cx + 60, cy - 18, 20));
  // the gondola and the blisters
  b.push(shaded(`M${cx - 80} ${cy + ry - 8}L${cx + 70} ${cy + ry - 8}L${cx + 60} ${cy + ry + 22}L${cx - 70} ${cy + ry + 22}Z`, '#2c2838', '#14101c', `M${cx - 90} ${cy + ry + 12}L${cx + 80} ${cy + ry + 12}L${cx + 80} ${cy + ry + 30}L${cx - 90} ${cy + ry + 30}Z`, { w: 4, extra: Array.from({ length: 7 }, (_, i) => `<rect x="${cx - 62 + i * 18}" y="${cy + ry - 2}" width="10" height="8" rx="1.5" fill="#ff4a4a"/><rect x="${cx - 61 + i * 18}" y="${cy + ry - 1}" width="4" height="3" fill="#ffd0c0"/>`).join('') }));
  for (const gx of [cx - 50, cx, cx + 46]) b.push(`<path d="M${gx} ${cy + ry + 24}L${gx - 22} ${cy + ry + 40}" ${sw(9)}/><path d="M${gx} ${cy + ry + 24}L${gx - 22} ${cy + ry + 40}" stroke="#6a7088" stroke-width="3.5"/><path d="M${gx - 12} ${cy + ry + 22}A12 10 0 0 0 ${gx + 12} ${cy + ry + 22}Z" fill="#3e3856" ${sw(3.5)}/>`);
  // the stack and its smoke
  b.push(`<rect x="${cx + 10}" y="${cy - ry - 26}" width="18" height="30" fill="#2c2838" ${sw(3.5)}/><rect x="${cx + 8}" y="${cy - ry - 30}" width="22" height="7" fill="#c8283a" ${sw(3)}/>`);
  b.push(`<circle cx="${cx + 30}" cy="${cy - ry - 44}" r="12" fill="#4a4458" opacity=".85"/><circle cx="${cx + 48}" cy="${cy - ry - 58}" r="15" fill="#4a4458" opacity=".7"/><circle cx="${cx + 72}" cy="${cy - ry - 66}" r="18" fill="#4a4458" opacity=".5"/>`);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- CARRIER: a fat grey supply balloon, a crate slung under it in a net (P or R) ---------------- */
function carrier(item = 'P') {
  const W = 220, H = 230, b = [], defs = [];
  const [gB, uB] = vg([[0, '#e0e4ee'], [0.5, '#9aa0b4'], [1, '#5a6074']]); defs.push(gB);
  b.push(shaded('M24 76C24 40 66 20 112 20C160 20 196 42 196 76C196 110 160 130 112 130C66 130 24 112 24 76Z', uB, '#5a6074', 'M14 96L206 90L206 140L14 140Z', { hi: 'M54 40C74 30 110 26 144 32L142 38C110 32 80 36 58 46Z', w: 4.5, extra: '<path d="M60 22C54 50 54 102 62 126M112 20C106 52 106 102 112 130M160 26C154 52 154 100 160 124" stroke="#6a7088" stroke-width="2.5" fill="none" opacity=".55"/>' }));
  b.push(`<path d="M70 124L88 160M154 124L136 160M112 130L112 160" stroke="${OL}" stroke-width="3"/>`);
  b.push(crate(112, 186, 58, item));
  return svg(W, H, b.join(''), defs.join(''));
}
function crate(x, y, s, item) {
  const h = s * 0.8, l = x - s / 2, t = y - h / 2, col = item === 'R' ? '#2f9a4a' : '#c8283a', dk = item === 'R' ? '#145a2a' : '#7a1222';   // the game's crates: crimson P, green R (こあ 12-12「PとEアイテムのデザインを改善」)
  return `<rect x="${l}" y="${t}" width="${s}" height="${h}" rx="4" fill="${col}" ${sw(4)}/><path d="M${l} ${t + h * 0.62}L${l + s} ${t + h * 0.62}L${l + s} ${t + h}L${l} ${t + h}Z" fill="${dk}" opacity=".6"/>
    <path d="M${l + 4} ${t + 4}L${l + s - 4} ${t + h - 4}M${l + s - 4} ${t + 4}L${l + 4} ${t + h - 4}" stroke="${dk}" stroke-width="3" opacity=".5"/>
    <circle cx="${x}" cy="${y}" r="${s * 0.3}" fill="#fff8e8" ${sw(3)}/>
    ${item === 'R' ? `<path d="M${x - s * 0.12} ${y + s * 0.2}L${x - s * 0.12} ${y - s * 0.2}L${x + s * 0.04} ${y - s * 0.2}C${x + s * 0.2} ${y - s * 0.2} ${x + s * 0.2} ${y + s * 0.02} ${x + s * 0.04} ${y + s * 0.02}L${x + s * 0.16} ${y + s * 0.2}L${x + s * 0.06} ${y + s * 0.2}L${x - s * 0.04} ${y + s * 0.04}L${x - s * 0.04} ${y + s * 0.2}Z" fill="#145a2a"/>` : `<path d="M${x - s * 0.12} ${y + s * 0.2}L${x - s * 0.12} ${y - s * 0.2}L${x + s * 0.04} ${y - s * 0.2}C${x + s * 0.2} ${y - s * 0.2} ${x + s * 0.2} ${y + s * 0.02} ${x + s * 0.04} ${y + s * 0.02}L${x - s * 0.04} ${y + s * 0.02}L${x - s * 0.04} ${y + s * 0.2}Z" fill="#a8781a"/>`}`;
}

/* ---------------- FLAK GUN: a deck anti-aircraft gun on its turntable, barrel raised ---------------- */
function flak() {
  const W = 200, H = 160, b = [], defs = [];
  const [gM, uM] = vg([[0, '#8a90a8'], [1, '#2c3044']]); defs.push(gM);
  b.push(`<path d="M100 96L164 22" ${sw(18)}/><path d="M100 96L164 22" stroke="#6a7088" stroke-width="10"/><path d="M152 36L168 18" stroke="#2c3044" stroke-width="14"/>`);
  b.push(shaded('M56 106C56 76 76 62 100 62C124 62 144 76 144 106Z', '#c8283a', '#7a1222', 'M110 60L150 60L150 110L110 110Z', { hi: 'M70 84C78 72 92 68 104 68L102 74C90 74 80 78 74 88Z', hiC: '#ffd0d0', w: 4 }));
  b.push(shaded('M30 104L170 104L184 130L16 130Z', uM, '#2c3044', 'M10 120L190 120L190 136L10 136Z', { w: 4.5 }));
  b.push(rivets([[40, 116], [70, 116], [100, 116], [130, 116], [160, 116]], 2.2));
  b.push(squallMark(100, 86, 12));
  b.push(`<path d="M8 130L192 130L192 146L8 146Z" fill="#3a3448" ${sw(4)}/>`);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- STORMCROWN: the flagship, facing left — a vast black armoured hull, the crown of five spires on its
   back lit red, the ram cannon at the bow, a row of broadside guns, the power core glowing under the keel ---------------- */
function crown() {
  const W = 700, H = 380, cx = 350, cy = 210, rx = 270, ry = 70, b = [], defs = [];
  const [gE, uE] = vg([[0, '#5a5478'], [0.3, '#2e2a40'], [0.7, '#1a1626'], [1, '#0c0a12']]); defs.push(gE);
  const [gC, uC] = rg([[0, '#fff0d0'], [0.3, '#ff5a3a'], [1, '#6a0a1a']], 0.5, 0.5, 0.5); defs.push(gC);
  const [gG, uG] = vg([[0, '#ffe8a0'], [0.5, '#e0a83a'], [1, '#7a4a10']]); defs.push(gG);
  const ENV = envP(cx, cy, rx, ry, 2.6, -0.08), d = pts(ENV), clip = nid('e');
  defs.push(`<clipPath id="${clip}"><path d="${d}"/></clipPath>`);
  // propellers at the stern (right), behind
  for (const s of [-1, 1]) b.push(`<ellipse cx="${cx + rx + 26}" cy="${cy + s * 40}" rx="8" ry="34" fill="#e8ecf4" opacity=".22" ${sw(2)}/><path d="M${cx + rx - 10} ${cy + s * 36}L${cx + rx + 26} ${cy + s * 40}" ${sw(8)}/>`);
  for (const s of [-1, 1]) b.push(shaded(`M${cx + rx - 70} ${cy - s * 40}L${cx + rx + 6} ${cy - s * 110}L${cx + rx + 30} ${cy - s * 106}L${cx + rx + 16} ${cy - s * 24}Z`, '#2e2a40', '#14101c', '', { w: 4, extra: `<path d="M${cx + rx - 20} ${cy - s * 70}L${cx + rx + 14} ${cy - s * 100}" stroke="#c8283a" stroke-width="8"/>` }));
  // the crown: five spires on the back, gold-capped, red windows
  for (let i = 0; i < 5; i++) {
    const sx = cx - 120 + i * 60, hgt = [70, 96, 120, 96, 70][i], w = 24;
    b.push(shaded(`M${sx - w / 2} ${cy - ry + 18}L${sx - w / 2 + 3} ${cy - ry - hgt + 20}L${sx} ${cy - ry - hgt}L${sx + w / 2 - 3} ${cy - ry - hgt + 20}L${sx + w / 2} ${cy - ry + 18}Z`, '#2e2a40', '#14101c', `M${sx} ${cy - ry - hgt - 10}L${sx + w} ${cy - ry - hgt - 10}L${sx + w} ${cy}L${sx} ${cy}Z`, { w: 3.5, extra: `<rect x="${sx - 4}" y="${cy - ry - hgt + 30}" width="8" height="12" fill="#ff4a4a"/><rect x="${sx - 4}" y="${cy - ry - hgt + 50}" width="8" height="12" fill="#ff4a4a" opacity=".8"/>` }));
    b.push(`<path d="M${sx - 7} ${cy - ry - hgt + 12}L${sx} ${cy - ry - hgt - 14}L${sx + 7} ${cy - ry - hgt + 12}Z" fill="${uG}" ${sw(3)}/><circle cx="${sx}" cy="${cy - ry - hgt - 16}" r="5" fill="#ff3a3a" ${sw(2.5)}/>`);
  }
  b.push(`<path d="M${cx - 150} ${cy - ry + 14}L${cx + 150} ${cy - ry + 14}L${cx + 140} ${cy - ry + 30}L${cx - 140} ${cy - ry + 30}Z" fill="${uG}" ${sw(3.5)}/>`);
  b.push(`<path d="${d}" fill="${uE}"/>`);
  b.push(`<g clip-path="url(#${clip})">
    ${Array.from({ length: 13 }, (_, i) => { const X = cx - rx + 40 + i * 40; return `<path d="M${X} ${cy - ry}C${X - 8} ${cy} ${X - 8} ${cy} ${X} ${cy + ry}" stroke="#6a6488" stroke-width="2.5" fill="none" opacity=".45"/>`; }).join('')}
    <path d="M${cx - rx} ${cy + 2}L${cx + rx} ${cy + 2}L${cx + rx} ${cy + 12}L${cx - rx} ${cy + 12}Z" fill="#c8283a"/>
    <path d="M${cx - rx * 0.75} ${cy - ry * 0.7}C${cx - rx * 0.2} ${cy - ry} ${cx + rx * 0.4} ${cy - ry} ${cx + rx * 0.8} ${cy - ry * 0.66}L${cx + rx * 0.76} ${cy - ry * 0.56}C${cx + rx * 0.4} ${cy - ry * 0.82} ${cx - rx * 0.2} ${cy - ry * 0.82} ${cx - rx * 0.7} ${cy - ry * 0.56}Z" fill="#9a90d0" opacity=".35"/>
    ${Array.from({ length: 10 }, (_, i) => `<rect x="${cx - 190 + i * 40}" y="${cy + 26}" width="16" height="12" rx="2" fill="#0a0810" stroke="#e0a83a" stroke-width="2"/><rect x="${cx - 186 + i * 40}" y="${cy + 29}" width="6" height="5" fill="#ff5a3a"/>`).join('')}
    <path d="M${cx - rx} ${cy + ry * 0.66}L${cx + rx} ${cy + ry * 0.66}L${cx + rx} ${cy + ry}L${cx - rx} ${cy + ry}Z" fill="#000" opacity=".45"/>
    <path d="M${cx - rx} ${cy - ry}L${cx - rx + 60} ${cy - ry}L${cx - rx + 60} ${cy + ry}L${cx - rx} ${cy + ry}Z" fill="#14101c"/></g>`);
  b.push(`<path d="${d}" fill="none" ${sw(5)}/>`);
  // the ram cannon at the bow
  b.push(shaded(`M${cx - rx + 20} ${cy - 18}L${cx - rx - 70} ${cy - 10}L${cx - rx - 70} ${cy + 14}L${cx - rx + 20} ${cy + 22}Z`, '#6a7088', '#2c3044', `M${cx - rx - 80} ${cy + 6}L${cx - rx + 30} ${cy + 6}L${cx - rx + 30} ${cy + 30}L${cx - rx - 80} ${cy + 30}Z`, { w: 4.5, extra: `<path d="M${cx - rx - 60} ${cy - 12}L${cx - rx - 60} ${cy + 16}M${cx - rx - 30} ${cy - 14}L${cx - rx - 30} ${cy + 18}" stroke="#e0a83a" stroke-width="5"/>` }));
  b.push(`<ellipse cx="${cx - rx - 72}" cy="${cy + 2}" rx="6" ry="12" fill="#ff4a2a" ${sw(3)}/>`);
  b.push(squallMark(cx + 120, cy - 30, 26));
  // the power core slung under the keel, glowing
  b.push(`<path d="M${cx - 30} ${cy + ry - 6}L${cx - 20} ${cy + ry + 30}M${cx + 30} ${cy + ry - 6}L${cx + 20} ${cy + ry + 30}" ${sw(6)}/>`);
  b.push(`<circle cx="${cx}" cy="${cy + ry + 50}" r="34" fill="${uC}" ${sw(5)}/><circle cx="${cx}" cy="${cy + ry + 50}" r="34" fill="none" stroke="#e0a83a" stroke-width="5" stroke-dasharray="10 8"/><circle cx="${cx - 8}" cy="${cy + ry + 42}" r="8" fill="#fff" opacity=".8"/>`);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- the lever and the buttons (the controls diagram) ---------------- */
function lever() {
  const [g1, u1] = rg([[0, '#ffb0a0'], [0.4, '#e8283a'], [1, '#7a0a1a']], 0.35, 0.3, 0.7);
  return svg(120, 180, `<ellipse cx="60" cy="160" rx="50" ry="14" fill="#1a1424"/><ellipse cx="60" cy="156" rx="46" ry="12" fill="#3a3448"/><path d="M60 156L60 60" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M60 156L60 60" stroke="#c8d0e0" stroke-width="8" stroke-linecap="round"/><circle cx="60" cy="44" r="34" fill="${u1}" ${sw(5)}/><ellipse cx="50" cy="32" rx="12" ry="8" fill="#fff" opacity=".7"/>`, g1);
}
function button(top, side) {
  return svg(120, 90, `<ellipse cx="60" cy="56" rx="52" ry="26" fill="${side}" ${sw(5)}/><ellipse cx="60" cy="42" rx="52" ry="26" fill="${top}" ${sw(5)}/><ellipse cx="46" cy="34" rx="18" ry="8" fill="#fff" opacity=".5"/>`);
}
// a shell burst (flak): a ragged black-and-orange puff
function burst() {
  const b = []; const P = [];
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = i % 2 ? 40 : 58 + (i % 3) * 6; P.push([80 + Math.cos(a) * r, 80 + Math.sin(a) * r]); }
  b.push(`<path d="${pts(P)}" fill="#ff8a2a" ${sw(4)}/>`);
  const Q = P.map(([x, y]) => [80 + (x - 80) * 0.62, 80 + (y - 80) * 0.62]); b.push(`<path d="${pts(Q)}" fill="#ffe46a"/><circle cx="80" cy="80" r="16" fill="#fff8d0"/>`);
  for (const [x, y, r] of [[30, 40, 16], [130, 36, 14], [136, 124, 18], [26, 120, 14]]) b.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#3a3448" ${sw(3)}/>`);
  return svg(160, 160, b.join(''));
}

window.ZEP_ART = { albatross, gnat, hornet, gyro, kite, corvette, carrier, crate: (item) => svg(80, 70, crate(40, 35, 60, item)), flak, crown, lever, button, burst };
})();
