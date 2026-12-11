/* FIZZ FORCE — the printed art of the cabinet (instruction cards, marquee, side art, control panel): the cast drawn as
   flat cel illustrations, not pixels. Each entry returns an SVG string; cabinet.js turns them into images.
   All characters are originals of this game (claude/bitbox-spec.md §3.1). Ink outline OL, one shade tone, a highlight. */
(function () {
'use strict';
const OL = '#1e1430';                  // ink line
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
// fill a shape, then lay a shade (and a highlight) clipped to it, then the ink line
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 'fz' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.7}"/>` : ''}${opt.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
const rect = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
// a limb: an inked tube along a path, its colour on top
const limb = (d, c, w) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eye = (x, y, rx = 7, ry = 10.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.42}" rx="${rx * 0.46}" ry="${ry * 0.34}" fill="#fff"/><circle cx="${x - rx * 0.3}" cy="${y + ry * 0.45}" r="${rx * 0.2}" fill="#fff" opacity=".8"/>`;
const bubble = (x, y, r, a = 1) => `<g opacity="${a}"><circle cx="${x}" cy="${y}" r="${r}" fill="#c9f6ff" ${sw(Math.max(2, r * 0.22))}/><circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="#8fe6ff"/><ellipse cx="${x - r * 0.32}" cy="${y - r * 0.34}" rx="${r * 0.3}" ry="${r * 0.2}" fill="#fff" transform="rotate(-35 ${x - r * 0.32} ${y - r * 0.34})"/></g>`;
// a foam puff: overlapping white blobs with a pale shade
const foam = (x, y, r) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${sw(3)}/><circle cx="${x + r * 0.2}" cy="${y + r * 0.25}" r="${r * 0.62}" fill="#dff7ff"/><circle cx="${x - r * 0.25}" cy="${y - r * 0.3}" r="${r * 0.28}" fill="#fff"/></g>`;

/* ---------- the soda can: mint body, a white swoosh with FIZZ, a gold star, silver lid ---------- */
function canG(x, y, s, rot, hot) {
  const body = hot ? '#ffb02e' : '#45d6a0', shade = hot ? '#e0700a' : '#1f9a70';
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    ${shaded('M-22 -36Q-22 -42 -16 -44H16Q22 -42 22 -36V36Q22 42 16 44H-16Q-22 42 -22 36Z', body, shade, 'M8 -60H40V60H8Z', { hi: 'M-16 -36H-10V36H-16Z', hiA: 0.55, extra: `<path d="M-30 6C-10 -6 10 -14 30 -12V4C10 2 -10 12 -30 24Z" fill="#fff"/><path d="M-30 24C-10 12 10 2 30 4V8C10 6 -10 16 -30 28Z" fill="${hot ? '#c81e3a' : '#ff4d6d'}"/>` })}
    <text x="0" y="2" transform="rotate(-14)" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="13" fill="#c81e3a" letter-spacing="-0.5">FIZZ</text>
    <path d="M0 -30l3 6.5 7 .8-5.2 4.8 1.4 7-6.2-3.5-6.2 3.5 1.4-7-5.2-4.8 7-.8z" fill="#ffd23f" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/>
    ${shaded('M-20 -44Q-20 -52 0 -52Q20 -52 20 -44Q20 -38 0 -38Q-20 -38 -20 -44Z', '#e8ecf6', '#a6acc0', 'M0 -60H30V-30H0Z', { w: 3.5 })}
    <ellipse cx="0" cy="-45" rx="13" ry="3.6" fill="#c3c8da" ${sw(2)}/><path d="M-4 -46h9" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-20 38Q-20 46 0 46Q20 46 20 38" fill="#c3c8da" ${sw(3)}/>
  </g>`;
}
function can(hot) { return svg(80, 120, canG(40, 60, 1.15, 0, hot)); }

/* ---------- Pip: red cap, goggles up on it, yellow tee, blue overalls, red sneakers ---------- */
const SKIN = '#ffd3ac', SKIN2 = '#efa877', CAP = '#ff3b4e', CAP2 = '#c81e3a', TEE = '#ffd23f', TEE2 = '#f29b1d', DEN = '#2f7ee0', DEN2 = '#1b55a8';
function pipHead(x, y, mood) {
  const open = mood !== 'calm';
  return `<g transform="translate(${x} ${y})">
    <path d="M-60 -4l-12 16 16-3-4 16 14-12 2 12 8-14Z" fill="#8a4a24" ${sw(3)}/>
    <circle cx="-56" cy="8" r="11" fill="${SKIN}" ${sw(3.5)}/><path d="M-58 4q4 2 2 8" stroke="${SKIN2}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${shaded('M0 -50C36 -50 62 -28 62 2C62 34 36 54 0 54C-36 54 -62 34 -62 2C-62 -28 -36 -50 0 -50Z', SKIN, SKIN2, 'M-70 18C-40 46 20 52 70 22V70H-70Z', { w: 4.5 })}
    <path d="M30 -10l10 12-14-2z" fill="#8a4a24" ${sw(3)}/>
    ${shaded('M-64 -2C-66 -42 -34 -66 2 -66C40 -66 66 -42 62 -6C40 -18 -36 -18 -64 -2Z', CAP, CAP2, 'M-70 -20C-40 -30 30 -32 70 -18V0H-70Z', { w: 4.5, hi: 'M-40 -50C-28 -60 -10 -62 4 -60C-12 -56 -28 -50 -36 -42Z', hiA: 0.5 })}
    ${shaded('M54 -14C74 -18 98 -12 108 -2C96 6 72 6 52 0Z', CAP2, '#8f1028', 'M50 -2H110V10H50Z', { w: 4 })}
    <path d="M-62 -26C-30 -40 30 -42 60 -28" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M-62 -26C-30 -40 30 -42 60 -28" fill="none" stroke="#3d3a7a" stroke-width="4" stroke-linecap="round"/>
    ${[[-8, -36], [24, -38]].map(([gx, gy]) => `<circle cx="${gx}" cy="${gy}" r="15" fill="#ffd23f" ${sw(4)}/><circle cx="${gx}" cy="${gy}" r="9.5" fill="#7ee8ff" ${sw(2.5)}/><path d="M${gx - 5} ${gy - 2}a6 6 0 0 1 6 -5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}
    <path d="M6 -36h4" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
    <path d="M6 -8l18 5M40 -6l16 -3" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
    ${eye(16, 10, 7.5, 11.5)}${eye(46, 8, 7.5, 11.5)}
    <ellipse cx="0" cy="28" rx="10" ry="6" fill="#ff7aa2" opacity=".6"/><ellipse cx="58" cy="24" rx="7" ry="5" fill="#ff7aa2" opacity=".6"/>
    ${open ? `<path d="M20 28Q34 50 54 26Q36 32 20 28Z" fill="#7a0f2a" ${sw(3.5)}/><path d="M28 38Q36 34 44 38Q38 44 30 41Z" fill="#ff7aa2"/><path d="M22 29Q36 33 52 27" stroke="#fff" stroke-width="3" fill="none"/>`
      : `<path d="M22 30Q36 40 52 28" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/>`}
  </g>`;
}
function pipBody(x, y, legs) {
  // tee, overalls bib + straps + buttons, the legs and red sneakers (legs: 'plant' | 'tuck')
  const L = legs === 'tuck'
    ? `${limb('M-14 46Q-22 58 -30 56', DEN, 18)}${limb('M14 46Q26 62 18 72', DEN, 18)}
       ${shaded('M-50 48Q-52 40 -40 40L-24 46Q-20 58 -34 60L-46 58Q-52 56 -50 48Z', '#ff3b4e', '#c81e3a', 'M-60 52H-10V70H-60Z', { w: 3.5 })}
       ${shaded('M6 70Q4 62 16 62L32 66Q36 78 22 80L10 79Q4 78 6 70Z', '#ff3b4e', '#c81e3a', 'M0 74H40V90H0Z', { w: 3.5 })}`
    : `${limb('M-14 46L-20 70', DEN, 18)}${limb('M14 46L22 70', DEN, 18)}
       ${shaded('M-40 78Q-42 66 -26 66H-12Q-6 66 -6 74V80H-38Q-40 80 -40 78Z', '#ff3b4e', '#c81e3a', 'M-50 74H0V90H-50Z', { w: 3.5 })}<path d="M-40 80H-6" stroke="#fff" stroke-width="4"/>
       ${shaded('M10 78Q8 66 22 66H36Q46 66 46 74V80H12Q10 80 10 78Z', '#ff3b4e', '#c81e3a', 'M0 74H50V90H0Z', { w: 3.5 })}<path d="M10 80H46" stroke="#fff" stroke-width="4"/>`;
  return `<g transform="translate(${x} ${y})">${L}
    ${shaded('M-26 -30Q0 -38 26 -30L30 10H-30Z', TEE, TEE2, 'M8 -40H40V20H8Z', { w: 4 })}
    ${shaded('M-30 6H30L32 46Q16 52 0 50Q-16 52 -32 46Z', DEN, DEN2, 'M10 0H40V60H10Z', { w: 4, extra: '<path d="M0 30V50" stroke="#1e1430" stroke-width="3"/>' })}
    ${shaded('M-18 -10H18V12H-18Z', DEN, DEN2, 'M8 -20H30V20H8Z', { w: 4 })}
    <path d="M-16 -10L-22 -30M16 -10L22 -30" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M-16 -10L-22 -30M16 -10L22 -30" stroke="${DEN}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="-14" cy="-6" r="4" fill="#ffd23f" ${sw(2.5)}/><circle cx="14" cy="-6" r="4" fill="#ffd23f" ${sw(2.5)}/>
    <path d="M-8 2h16v6h-16z" fill="#ffd23f" ${sw(2.5)}/>
  </g>`;
}
const fist = (x, y, r = 12) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${SKIN}" ${sw(4)}/><path d="M${x - r * 0.4} ${y - r * 0.5}q${r * 0.5} ${r * 0.3} ${r * 0.1} ${r * 0.9}" stroke="${SKIN2}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
const sleeve = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">${shaded('M-13 -10Q0 -16 13 -10L12 10Q0 14 -12 10Z', TEE, TEE2, 'M4 -20H20V20H4Z', { w: 3.5 })}</g>`;
function pip(pose = 'shake') {
  if (pose === 'jet') {
    // rocketing up on the can's spray: can pointed down under him, the other fist up, knees tucked
    const spray = [[124, 300, 22], [112, 330, 26], [138, 338, 24], [124, 362, 30], [100, 362, 20], [150, 366, 22], [120, 392, 30], [92, 394, 24], [150, 398, 26]]
      .map(([x, y, r]) => foam(x, y, r)).join('');
    const drops = [[74, 330, 6], [176, 318, 7], [60, 372, 5], [190, 362, 6], [80, 296, 4], [170, 290, 5]].map(([x, y, r]) => bubble(x, y, r)).join('');
    return svg(260, 420, `${spray}${drops}
      <g transform="rotate(-8 130 200)">
      ${limb('M104 170Q70 150 58 96', SKIN, 14)}${sleeve(106, 170, 40)}${fist(56, 88, 14)}
      ${pipBody(130, 196, 'tuck')}
      ${limb('M156 172Q164 214 140 246', SKIN, 14)}${sleeve(154, 170, -10)}
      ${canG(134, 266, 0.95, 172)}${fist(140, 244, 12)}
      ${pipHead(130, 108, 'open')}
      </g>
      <path d="M40 150Q30 190 44 230M70 176Q62 210 72 244M212 160Q222 196 208 232" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>`);
  }
  // shaking: the can up beside his head, motion arcs, the first bubbles spurting
  const burst = [[232, 10, 9], [250, 34, 6], [212, 4, 6], [244, 0, 5], [226, 30, 4]].map(([x, y, r]) => bubble(x, y + 14, r)).join('');
  return svg(270, 300, `${burst}
    ${limb('M100 170Q80 186 86 206', SKIN, 14)}${sleeve(102, 172, 30)}${fist(88, 210, 12)}
    ${pipBody(124, 200, 'plant')}
    ${pipHead(120, 108, 'open')}
    ${limb('M150 172Q190 160 200 120', SKIN, 14)}${sleeve(150, 174, -50)}
    ${canG(214, 84, 0.95, 24)}${fist(202, 112, 13)}
    <path d="M172 66Q158 92 172 120M180 54Q164 88 180 128" stroke="${OL}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M250 70Q264 98 248 128M258 60Q276 98 256 138" stroke="${OL}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
}

/* ---------- the Flatbots: grey sheet-metal robots, a black visor with one glowing eye (they face left) ---------- */
const MET = '#b9bdcd', MET2 = '#7d8298', MET3 = '#5d6278';
const visor = (x, y, w, h, ex) => `<path d="${rect(x, y, w, h, h / 2)}" fill="${OL}"/><ellipse cx="${ex}" cy="${y + h / 2}" rx="${h * 0.62}" ry="${h * 0.36}" fill="#ff4d6d" opacity=".45"/><ellipse cx="${ex}" cy="${y + h / 2}" rx="${h * 0.34}" ry="${h * 0.28}" fill="#ff4d6d"/><ellipse cx="${ex}" cy="${y + h / 2}" rx="${h * 0.15}" ry="${h * 0.13}" fill="#ffe27a"/><path d="M${x + w - h * 0.6} ${y + h * 0.3}h${h * 0.25}" stroke="#5b5fb5" stroke-width="2.5" stroke-linecap="round"/>`;
const bolt = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${MET3}"/><circle cx="${x - 0.8}" cy="${y - 0.8}" r="1.3" fill="#fff" opacity=".7"/>`;
const vents = (x, y, n) => Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * 8}h18" stroke="${MET3}" stroke-width="3.5" stroke-linecap="round"/>`).join('');
function plonk() {
  return svg(160, 140, `
    <rect x="48" y="92" width="16" height="26" fill="${MET3}" ${sw(4)}/><rect x="96" y="92" width="16" height="26" fill="${MET3}" ${sw(4)}/>
    ${shaded(rect(30, 112, 40, 16, 7), MET, MET2, 'M30 122H72V130H30Z', { w: 4 })}${shaded(rect(82, 112, 40, 16, 7), MET, MET2, 'M82 122H124V130H82Z', { w: 4 })}
    <path d="M104 22V8" stroke="${OL}" stroke-width="4"/><circle cx="104" cy="8" r="6" fill="#ff4d6d" ${sw(3)}/>
    ${shaded(rect(18, 20, 124, 76, 14), MET, MET2, 'M10 74H150V100H10Z', { w: 4.5, hi: 'M30 26H130V32H30Z', hiA: 0.8 })}
    ${visor(28, 38, 76, 28, 46)}${vents(112, 42, 3)}${bolt(28, 84)}${bolt(132, 84)}`);
}
function boing() {
  const coil = Array.from({ length: 5 }, (_, i) => `<ellipse cx="80" cy="${84 + i * 10}" rx="24" ry="7" fill="none" stroke="${OL}" stroke-width="9"/><ellipse cx="80" cy="${84 + i * 10}" rx="24" ry="7" fill="none" stroke="#2ec4e6" stroke-width="4.5"/>`).join('');
  return svg(160, 150, `${coil}
    ${shaded(rect(36, 126, 88, 18, 8), MET, MET2, 'M30 136H130V150H30Z', { w: 4 })}
    ${shaded(rect(30, 18, 100, 64, 14), MET, MET2, 'M20 62H140V90H20Z', { w: 4.5, hi: 'M42 24H118V30H42Z', hiA: 0.8 })}
    ${visor(40, 34, 64, 26, 56)}${bolt(40, 72)}${bolt(120, 72)}
    <path d="M110 40h10M110 50h10" stroke="${MET3}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M18 98l-10 4M20 112l-12 2M142 98l10 4M140 112l12 2" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/>`);
}
function whirr() {
  return svg(170, 140, `
    <ellipse cx="85" cy="16" rx="70" ry="9" fill="#dfe3f0" opacity=".75" ${sw(3)}/><path d="M28 12q20 -6 40 -2M100 10q20 -4 42 2" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="78" y="16" width="14" height="20" fill="${MET3}" ${sw(4)}/>
    ${shaded('M30 70Q30 34 85 34Q140 34 140 70Q140 96 85 96Q30 96 30 70Z', MET, MET2, 'M20 78H150V110H20Z', { w: 4.5, hi: 'M50 44Q70 38 100 40Q78 44 58 50Z', hiA: 0.8 })}
    ${visor(40, 54, 70, 26, 58)}${bolt(124, 60)}
    <path d="M60 96L50 118L60 126M110 96L120 118L110 126" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M60 96L50 118L60 126M110 96L120 118L110 126" fill="none" stroke="${MET2}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M152 56q8 6 0 12M160 50q12 12 0 24" stroke="${OL}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`);
}
function spout() {
  return svg(184, 140, `
    ${shaded(rect(6, 46, 64, 22, 6), MET2, MET3, 'M6 60H70V70H6Z', { w: 4.5 })}<rect x="2" y="42" width="12" height="30" rx="4" fill="${MET3}" ${sw(4)}/>
    <circle cx="8" cy="57" r="22" fill="#ff4d6d" opacity=".18"/>
    ${shaded('M44 96Q44 30 100 30Q156 30 156 96Z', MET, MET2, 'M118 20H170V100H118Z', { w: 4.5, hi: 'M64 52Q76 38 96 36Q80 46 72 58Z', hiA: 0.8 })}
    ${visor(58, 54, 64, 26, 74)}
    ${shaded(rect(30, 94, 140, 22, 6), MET2, MET3, 'M30 108H170V118H30Z', { w: 4.5 })}
    ${[44, 70, 96, 122, 148].map(x => bolt(x, 105)).join('')}
    ${shaded(rect(22, 114, 156, 20, 6), MET, MET2, 'M22 126H178V136H22Z', { w: 4.5 })}`);
}
function bulk() {
  const wheels = [52, 86, 120, 154].map(x => `<circle cx="${x}" cy="128" r="11" fill="${MET2}" ${sw(3.5)}/><circle cx="${x}" cy="128" r="4" fill="${MET}"/>`).join('');
  return svg(200, 150, `
    ${shaded(rect(36, 112, 136, 32, 16), '#3d3a7a', '#241640', 'M36 132H172V146H36Z', { w: 4.5 })}${wheels}
    ${shaded(rect(62, 54, 112, 60, 10), MET, MET2, 'M150 40H180V120H150Z', { w: 4.5, hi: 'M74 60H150V66H74Z', hiA: 0.8 })}
    ${shaded(rect(84, 14, 72, 44, 12), MET, MET2, 'M140 6H160V60H140Z', { w: 4.5 })}
    ${visor(92, 26, 50, 22, 106)}${vents(146, 74, 3)}${bolt(140, 102)}${bolt(164, 102)}
    <rect x="150" y="2" width="8" height="14" fill="${MET3}" ${sw(3)}/>
    ${shaded('M14 40Q14 30 26 30H62Q72 30 72 40V118Q72 128 62 128H26Q14 128 14 118Z', '#0e4a73', '#072e4a', 'M48 20H80V140H48Z', { w: 5, hi: 'M22 38H30V120H22Z', hiC: '#7ee8ff', hiA: 0.7 })}
    ${[[30, 46], [56, 46], [30, 112], [56, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#7ee8ff"/>`).join('')}
    <path d="M30 66h26M30 80h26M30 94h26" stroke="#2ec4e6" stroke-width="3" stroke-linecap="round" opacity=".7"/>`);
}

/* ---------- the bosses ---------- */
function vendo() {
  const cans = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const col = ['#45d6a0', '#ffd23f', '#2ec4e6', '#ff4d6d'][(r + c) % 4]; cans.push(`<rect x="${32 + c * 17}" y="${36 + r * 26}" width="12" height="20" rx="3" fill="${col}" ${sw(2.5)}/><rect x="${34 + c * 17}" y="${38 + r * 26}" width="3" height="16" fill="#fff" opacity=".6"/>`); }
  return svg(180, 200, `
    <rect x="30" y="182" width="24" height="14" rx="3" fill="${OL}"/><rect x="126" y="182" width="24" height="14" rx="3" fill="${OL}"/>
    ${shaded(rect(14, 10, 152, 176, 12), '#ff4d6d', '#c81e3a', 'M140 0H180V200H140Z', { w: 5, hi: 'M24 16H130V22H24Z', hiA: 0.6 })}
    <path d="${rect(24, 26, 80, 90, 6)}" fill="#0e4a73" ${sw(4)}/>${cans.join('')}<path d="M30 28L52 28L30 60Z" fill="#fff" opacity=".25"/>
    <path d="${rect(112, 26, 44, 90, 6)}" fill="#3d3a7a" ${sw(4)}/>
    <path d="M114 40l38 10M154 40l-38 10" stroke="${OL}" stroke-width="5" stroke-linecap="round" opacity="0"/>
    <path d="M116 44L132 52M152 44L136 52" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="124" cy="62" r="9" fill="#ffd23f" ${sw(3.5)}/><circle cx="146" cy="62" r="9" fill="#ffd23f" ${sw(3.5)}/><circle cx="126" cy="64" r="4" fill="${OL}"/><circle cx="144" cy="64" r="4" fill="${OL}"/>
    <path d="${rect(120, 84, 28, 22, 5)}" fill="${OL}"/><path d="M124 86l4 7 4 -7 4 7 4 -7 4 7" stroke="#fff" stroke-width="2.5" fill="none" stroke-linejoin="round"/>
    <path d="${rect(24, 126, 132, 26, 6)}" fill="${OL}"/><path d="M30 132H150V146H30Z" fill="#241640"/>
    <path d="${rect(24, 158, 132, 20, 5)}" fill="#7a0f2a" ${sw(3)}/>
    <text x="90" y="174" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="16" fill="#ffd23f" letter-spacing="2">VENDO</text>`);
}
function chiller() {
  const ice = [26, 50, 74, 98, 122, 146].map((x, i) => `<path d="M${x} 118L${x + 8} ${138 + (i % 2) * 14}L${x + 16} 118Z" fill="#c9f6ff" ${sw(3)}/>`).join('');
  return svg(180, 170, `${ice}
    <ellipse cx="14" cy="40" rx="12" ry="26" fill="#dfe3f0" opacity=".7" ${sw(3)}/><ellipse cx="166" cy="40" rx="12" ry="26" fill="#dfe3f0" opacity=".7" ${sw(3)}/>
    ${shaded(rect(22, 14, 136, 108, 12), '#e6e9ff', '#a8aedd', 'M130 0H170V130H130Z', { w: 5, hi: 'M32 20H120V26H32Z', hiA: 0.9 })}
    <path d="M22 70H158" stroke="${OL}" stroke-width="4"/><rect x="130" y="80" width="10" height="30" rx="4" fill="#9aa0b5" ${sw(3)}/>
    <path d="${rect(36, 28, 108, 32, 12)}" fill="${OL}"/>
    <path d="M48 36L76 44M132 36L104 44" stroke="#7ee8ff" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="66" cy="48" rx="13" ry="7" fill="#2ec4e6"/><ellipse cx="114" cy="48" rx="13" ry="7" fill="#2ec4e6"/><circle cx="62" cy="48" r="4" fill="#fff"/><circle cx="110" cy="48" r="4" fill="#fff"/>
    <path d="M40 92l6 -6 6 6 6 -6 6 6M104 92l6 -6 6 6" stroke="#7ee8ff" stroke-width="3" fill="none" stroke-linecap="round"/>`);
}
function grinder() {
  return svg(180, 200, `
    <rect x="0" y="6" width="180" height="12" fill="#8f7a52" ${sw(4)}/>${[10, 40, 70, 100, 130, 160].map(x => `<path d="M${x} 9v6" stroke="#6b2e1b" stroke-width="3"/>`).join('')}
    ${shaded(rect(62, 0, 56, 30, 6), '#d8d2b8', '#8f7a52', 'M100 0H120V30H100Z', { w: 4 })}
    <rect x="84" y="30" width="12" height="40" fill="#9aa0b5" ${sw(4)}/>
    ${shaded(rect(48, 66, 84, 14, 5), '#9aa0b5', '#5d6278', 'M110 60H140V90H110Z', { w: 4 })}
    ${shaded(rect(52, 78, 76, 60, 12), '#f29b1d', '#d9561c', 'M108 70H140V150H108Z', { w: 5, hi: 'M60 86H68V130H60Z', hiA: 0.7, extra: '<circle cx="80" cy="104" r="16" fill="#fff27a" opacity=".85"/><circle cx="98" cy="118" r="7" fill="#fff27a" opacity=".7"/>' })}
    ${shaded(rect(48, 134, 84, 14, 5), '#9aa0b5', '#5d6278', 'M110 130H140V150H110Z', { w: 4 })}
    ${shaded('M44 146L74 146L70 186L58 178L52 190L44 176Z', '#c3c8ff', '#8a91e0', 'M64 140H80V200H64Z', { w: 4.5 })}
    ${shaded('M106 146L136 146L136 176L128 190L122 178L110 186Z', '#c3c8ff', '#8a91e0', 'M124 140H140V200H124Z', { w: 4.5 })}
    <path d="M56 100l10 -6M124 100l-10 -6" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`);
}
// Baron Flat: a pompous little man with a pancake-flat top hat, monocle and a huge moustache, in a glass dome on his
// hover-sucker (the hose that drinks the town's fizz)
function baron(big) {
  return svg(220, 230, `
    <path d="M196 120Q214 150 196 176Q186 192 202 214" fill="none" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M196 120Q214 150 196 176Q186 192 202 214" fill="none" stroke="#5b5fb5" stroke-width="12" stroke-linecap="round"/>
    ${[0, 1, 2, 3, 4].map(i => `<path d="M${200 + (i % 2) * 4} ${132 + i * 16}h12" stroke="#3d3a7a" stroke-width="3" stroke-linecap="round"/>`).join('')}
    <ellipse cx="204" cy="216" rx="16" ry="8" fill="#3d3a7a" ${sw(4)}/>
    ${shaded('M24 150Q24 130 44 130H176Q196 130 196 150V176Q196 196 176 196H44Q24 196 24 176Z', '#9aa0b5', '#5d6278', 'M24 176H200V200H24Z', { w: 5, hi: 'M40 138H170V144H40Z', hiA: 0.7 })}
    ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${44 + i * 23}" y="156" width="14" height="14" rx="3" fill="${i % 3 ? '#c81e3a' : '#ff4d6d'}" ${sw(2.5)}/>`).join('')}
    <path d="M60 196L52 212M110 196V214M160 196L168 212" stroke="${OL}" stroke-width="6" stroke-linecap="round"/>
    ${[52, 110, 168].map(x => `<ellipse cx="${x}" cy="218" rx="12" ry="5" fill="#f29b1d" opacity=".9"/><ellipse cx="${x}" cy="218" rx="6" ry="3" fill="#fff27a"/>`).join('')}
    <path d="M40 132Q40 40 110 40Q180 40 180 132Z" fill="#7ee8ff" opacity=".22"/>
    <g>
      ${shaded('M66 132Q66 96 110 96Q154 96 154 132Z', '#4a2a6e', '#241640', 'M130 90H160V140H130Z', { w: 4.5 })}
      <path d="M100 100L110 124L120 100" fill="#fff" ${sw(3)}/><path d="M106 104l4 6 4 -6-4 -3z" fill="#c81e3a" ${sw(2)}/>
      ${shaded('M110 50C134 50 146 66 146 82C146 98 132 108 110 108C88 108 74 98 74 82C74 66 86 50 110 50Z', '#ffd3ac', '#efa877', 'M60 92C90 112 130 112 160 92V120H60Z', { w: 4.5 })}
      <ellipse cx="146" cy="82" rx="7" ry="9" fill="#ffd3ac" ${sw(3.5)}/><ellipse cx="74" cy="82" rx="7" ry="9" fill="#ffd3ac" ${sw(3.5)}/>
      <path d="M84 66l16 4M136 66l-16 4" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="96" cy="78" rx="4" ry="5" fill="${OL}"/>
      <circle cx="124" cy="78" r="10" fill="#c9f6ff" opacity=".6" ${sw(3)}/><ellipse cx="124" cy="78" rx="4" ry="5" fill="${OL}"/><path d="M134 80Q140 96 132 104" stroke="#ffd23f" stroke-width="2.5" fill="none"/>
      <path d="M110 84l-4 8h8z" fill="#efa877" ${sw(2.5)}/>
      ${shaded('M110 92C100 90 86 92 74 100C66 106 56 102 52 96C58 106 70 112 84 108C96 106 104 102 110 100C116 102 124 106 136 108C150 112 162 106 168 96C164 102 154 106 146 100C134 92 120 90 110 92Z', '#3a1a12', '#1e1430', '', { w: 3.5 })}
      <path d="M100 102Q110 98 120 102" stroke="${OL}" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${shaded(rect(70, 44, 80, 10, 4), '#2b2350', '#1a1028', 'M70 50H150V56H70Z', { w: 4 })}
      ${shaded(rect(82, 34, 56, 12, 3), '#2b2350', '#1a1028', 'M82 42H138V46H82Z', { w: 4 })}
      <path d="M82 40H138" stroke="#c81e3a" stroke-width="4"/>
    </g>
    <path d="M40 132Q40 40 110 40Q180 40 180 132" fill="none" ${sw(5)}/><path d="M56 112Q58 64 96 52" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/><path d="M62 124Q62 118 63 112" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
    ${big ? '' : ''}`);
}

/* ---------- items ---------- */
function capG(c, c2, hi) {
  const teeth = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; return `${50 + Math.cos(a) * 40} ${50 + Math.sin(a) * 40}L${50 + Math.cos(a + Math.PI / 18) * 34} ${50 + Math.sin(a + Math.PI / 18) * 34}`; }).join('L');
  return svg(100, 100, `${shaded(`M${teeth}Z`, c, c2, 'M50 50L100 20V100H20Z', { w: 4 })}<circle cx="50" cy="50" r="24" fill="${hi}" ${sw(3)}/><path d="M50 36l4 9 9.5 1-7 6.5 2 9.5-8.5-5-8.5 5 2-9.5-7-6.5 9.5-1z" fill="${c}" ${sw(2.5)}/><path d="M30 34Q38 24 50 22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`);
}
const cap = () => capG('#ff4d6d', '#c81e3a', '#ffe8e8');
const gold = () => capG('#ffd23f', '#d98a10', '#fff6c8');
function heart() { return svg(100, 90, shaded('M50 84C20 62 6 46 6 28C6 14 18 4 31 4C40 4 46 9 50 16C54 9 60 4 69 4C82 4 94 14 94 28C94 46 80 62 50 84Z', '#ff4d6d', '#c81e3a', 'M60 0H100V90H50Z', { w: 5, hi: 'M18 24C20 16 26 12 32 12C26 16 22 22 22 28Z', hiA: 0.9 })); }
function lever() {
  return svg(100, 130, `<ellipse cx="50" cy="112" rx="40" ry="12" fill="#1a1530" ${sw(3)}/><ellipse cx="50" cy="108" rx="22" ry="7" fill="#3a3560" ${sw(2.5)}/>
    <rect x="45" y="52" width="10" height="56" fill="#c8ccdc" ${sw(3)}/><rect x="47" y="54" width="3" height="52" fill="#fff" opacity=".7"/>
    ${shaded('M50 12C66 12 76 24 76 38C76 52 66 62 50 62C34 62 24 52 24 38C24 24 34 12 50 12Z', '#ff3b5c', '#c81e3a', 'M56 0L90 0L90 70L40 70Z', { hi: 'M32 32C34 24 40 18 48 18C42 22 38 28 38 34Z', hiA: 0.9 })}`);
}
function button(c, c2) {
  return svg(100, 70, `<ellipse cx="50" cy="44" rx="44" ry="20" fill="#1a1530" ${sw(3)}/><path d="M14 36V42C14 52 30 60 50 60C70 60 86 52 86 42V36" fill="${c2}" ${sw(3)}/><ellipse cx="50" cy="34" rx="36" ry="16" fill="${c}" ${sw(3)}/><ellipse cx="42" cy="30" rx="16" ry="6" fill="#fff" opacity=".55"/>`);
}
// a burst of fizz: a can spraying a fan of foam and bubbles (for the marquee and side art)
function spray() {
  const b = [[60, 30, 14], [96, 18, 10], [30, 58, 9], [120, 46, 8], [80, 60, 7], [44, 10, 7], [140, 20, 6], [16, 30, 5]].map(([x, y, r]) => bubble(x, y, r)).join('');
  return svg(160, 200, `${b}${foam(70, 92, 20)}${foam(92, 108, 16)}${foam(56, 116, 14)}${canG(80, 150, 0.9, -14)}`);
}

/* ---------- a fizzed Flatbot: blown up into a pink balloon on a string, its neighbour bursting in a star ---------- */
function balloon() {
  const B = '#ff8fb8', B2 = '#e8507e';
  const bot = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 58q-6 16 4 30t-2 30" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-7 52h14l-4 8h-6z" fill="${B2}" ${sw(3)}/>
    ${shaded(ell(0, 0, 58, 54), B, B2, ell(18, 22, 58, 50), { w: 4.5, hi: ell(-26, -26, 16, 10), hiA: 0.85 })}
    ${visor(-38, -16, 76, 26, 0)}
    <path d="M-40 26q8 6 16 0M24 26q8 6 16 0" stroke="${OL}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M30 -48V-62" stroke="${OL}" stroke-width="4"/><circle cx="30" cy="-64" r="6" fill="#ff4d6d" ${sw(3)}/></g>`;
  const star = (x, y, r) => { let d = ''; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? r * 0.55 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; };
  return svg(220, 200, `
    <path d="${star(160, 70, 54)}" fill="#ffd23f" ${sw(4)}/><path d="${star(160, 70, 32)}" fill="#fff"/>
    ${foam(126, 46, 9)}${foam(196, 96, 8)}${foam(186, 30, 7)}${bubble(206, 58, 6)}${bubble(136, 112, 5)}
    ${bot(78, 86, 0.95)}
    <path d="M150 66l8 -8M166 82l10 -2M158 86l-2 10" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/>`);
}
window.FIZZ_ART = { OL, balloon, pip, can, plonk, boing, whirr, spout, bulk, vendo, chiller, grinder, baron, cap, gold, heart, lever, button, spray, bubbleSvg: (r) => svg(r * 2 + 6, r * 2 + 6, bubble(r + 3, r + 3, r)) };
})();
