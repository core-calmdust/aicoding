/* FLARE DIVE — the printed art of the cabinet (SVG strings; cabinet.js turns them into pictures).
   Print style shared with the other BITBOX cabinets: ink outline, flat colour, one shade tone, a highlight.
   Flint (orange caver's parka, hood up, goggles pushed up, a bandolier of red flares), GLIM the firefly, the flares
   and lanterns, the creatures of the dark, GRIMWEB and THE GLOOM. claude/bitbox-flare-spec.md §9. */
(function () {
'use strict';
const OL = '#1a1226';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 'f' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>` +
    `<g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.55}"/>` : ''}${opt.extra || ''}</g>` +
    `<path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const eye = (x, y, rx = 5, ry = 7) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.4}" rx="${rx * 0.42}" ry="${ry * 0.34}" fill="#fff"/>`;
const limb = (d, w, col, shade) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` + (shade ? `<path d="${d}" fill="none" stroke="${shade}" stroke-width="${w * 0.35}" stroke-linecap="round" transform="translate(${w * 0.22} ${w * 0.18})" opacity=".8"/>` : '');
// a soft glow (radial gradient)
const glowDef = (id, c1, c2) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c1}" stop-opacity=".95"/><stop offset=".45" stop-color="${c2}" stop-opacity=".55"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient>`;
const C = { skin: '#ffd2a8', skinS: '#ef9f74', parka: '#ff8a1c', parkaS: '#d2560e', fur: '#fff3dc', furS: '#e8cfa6', pants: '#3b4a8a', pantsS: '#273266', boot: '#6b3a22', bootS: '#45220f', gog: '#7ee8ff', gogR: '#5d6278', flare: '#e8344e', flareS: '#a81e34', belt: '#5a3a26' };

/* ---------------- a flare: red stick, white band, the flame and sparks ---------------- */
function flareStick(x, y, a, s = 1) {
  return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">` +
    `<circle cx="0" cy="-30" r="26" fill="url(#fglow)"/>` +
    shaded('M-5 -18h10v40a3 3 0 0 1 -3 3h-4a3 3 0 0 1 -3 -3Z', C.flare, C.flareS, 'M1 -18h4v43h-4Z', { w: 3 }) +
    `<path d="M-5 -4h10v5h-10Z" fill="#fff" ${sw(2)}/>` +
    `<path d="M0 -44C8 -34 9 -26 4 -19H-4C-9 -26 -6 -34 0 -44Z" fill="#ffd23f" ${sw(3)}/><path d="M0 -36C4 -30 4 -25 2 -21H-2C-4 -25 -3 -30 0 -36Z" fill="#fff"/>` +
    `<g fill="#fff27a">${[[-12, -40, 2], [13, -36, 2.4], [-9, -52, 1.6], [9, -50, 1.8], [-16, -28, 1.4], [17, -24, 1.4]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('')}</g></g>`;
}

/* ---------------- Flint ---------------- */
// his head (centred 0,0, r ≈ 30): the parka hood with its fur rim, goggles pushed up, a grin
function flintHead(o = {}) {
  const look = o.look || 0;
  return shaded('M-36 4C-38 -28 -18 -44 2 -44C24 -44 40 -28 38 4C38 26 22 38 0 38C-22 38 -36 26 -36 4Z', C.parka, C.parkaS, 'M14 -40C30 -34 40 -18 38 4C38 22 26 34 10 37C24 24 28 2 14 -40Z', { hi: 'M-24 -30C-16 -38 -4 -40 6 -40C-6 -36 -16 -30 -22 -22Z' }) +
    shaded('M-28 6C-30 -18 -14 -30 2 -30C20 -30 32 -18 30 6C30 22 18 32 0 32C-18 32 -28 22 -28 6Z', C.fur, C.furS, 'M10 -28C24 -20 32 -6 30 8C28 20 20 28 8 32C20 18 22 -2 10 -28Z', { w: 3.5 }) +
    shaded('M-20 8C-21 -8 -10 -16 1 -16C14 -16 22 -8 21 8C21 20 12 27 0 27C-12 27 -20 20 -20 8Z', C.skin, C.skinS, 'M8 -15C18 -10 22 0 21 10C20 18 14 24 6 26C14 16 14 0 8 -15Z', { w: 3 }) +
    // goggles up on the hood
    `<path d="M-24 -16C-14 -24 14 -24 26 -16" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M-24 -16C-14 -24 14 -24 26 -16" fill="none" stroke="#3d3a7a" stroke-width="4" stroke-linecap="round"/>` +
    `<circle cx="-9" cy="-20" r="8" fill="${C.gog}" ${sw(3.5)}/><circle cx="11" cy="-20" r="8" fill="${C.gog}" ${sw(3.5)}/><path d="M-12 -23l4 -2M8 -23l4 -2" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>` +
    eye(-7 + look, 5, 4, 6) + eye(9 + look, 5, 4, 6) +
    `<path d="M-15 0l5 -2M14 -2l5 2" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/>` +
    `<ellipse cx="-14" cy="14" rx="4" ry="2.4" fill="#ff8a8a" opacity=".6"/><ellipse cx="17" cy="14" rx="4" ry="2.4" fill="#ff8a8a" opacity=".6"/>` +
    (o.shout ? `<path d="M-6 15C-4 25 8 25 10 15Z" fill="#7a0f2a" ${sw(2.6)}/><path d="M-3 21C0 24 5 24 7 21" fill="#ff7aa8"/>` : `<path d="M-6 16C-2 21 6 21 10 15" fill="none" ${sw(3)}/>`);
}
// the parka body (around 0,0 at the chest): bandolier of flares across it
function parka() {
  return shaded('M-30 -20C-34 2 -32 30 -26 46H28C34 30 34 2 30 -20C20 -28 -20 -28 -30 -20Z', C.parka, C.parkaS, 'M14 -24C28 -16 32 8 28 46H12C20 20 20 -4 14 -24Z', { hi: 'M-24 -16C-26 0 -26 14 -24 26C-20 10 -18 -6 -16 -20Z' }) +
    `<path d="M-30 40H28" stroke="${C.fur}" stroke-width="9" stroke-linecap="round"/><path d="M-30 40H28" fill="none" stroke="${OL}" stroke-width="2.5" transform="translate(0 5)"/>` +
    `<path d="M-1 -22V40" stroke="${C.parkaS}" stroke-width="3"/>` +
    // the bandolier: a strap from shoulder to hip, five red flares in it
    `<path d="M-26 -16L24 34" stroke="${OL}" stroke-width="13" stroke-linecap="round"/><path d="M-26 -16L24 34" stroke="${C.belt}" stroke-width="7" stroke-linecap="round"/>` +
    [[-18, -8], [-8, 2], [2, 12], [12, 22]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(45)"><rect x="-3.5" y="-11" width="7" height="16" rx="2" fill="${C.flare}" ${sw(2.4)}/><path d="M-3.5 -5h7" stroke="#fff" stroke-width="2"/></g>`).join('');
}
// Flint diving: falling feet first, one arm up holding a lit flare, the other reaching down, parka flapping
function flintDive() {
  const defs = glowDef('fglow', '#fff7c0', '#ffb020');
  const body =
    `<g transform="translate(110 160)">` +
    // legs (bent, boots below)
    limb('M-12 40C-18 62 -30 72 -34 92', 14, C.pants, C.pantsS) + limb('M12 40C22 58 22 74 30 90', 14, C.pants, C.pantsS) +
    shaded('M-48 88C-48 80 -40 76 -32 78L-22 82C-20 92 -24 100 -34 100H-44C-48 100 -50 94 -48 88Z', C.boot, C.bootS, 'M-48 94H-22V100H-48Z', { w: 3.5 }) +
    shaded('M18 86C20 78 28 76 36 80L44 86C46 94 42 100 34 100H22C18 100 16 94 18 86Z', C.boot, C.bootS, 'M16 94H46V100H16Z', { w: 3.5 }) +
    // the arm down (reaching), behind the body
    limb('M24 -6C44 8 52 26 58 44', 12, C.parka, C.parkaS) + `<circle cx="60" cy="48" r="8" fill="${C.skin}" ${sw(3.5)}/>` +
    parka() +
    // the arm up with the flare
    limb('M-24 -14C-42 -34 -48 -58 -50 -78', 12, C.parka, C.parkaS) + `<circle cx="-50" cy="-82" r="8.5" fill="${C.skin}" ${sw(3.5)}/>` +
    flareStick(-50, -86, -8, 1.15) +
    `<g transform="translate(4 -58)">${flintHead({ shout: 1, look: 1 })}</g>` +
    // wind streaks
    `<g stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M-70 30V-4M72 -30V-62M80 10V-14M-62 84V60"/></g>` +
    `</g>`;
  return svg(220, 280, body, defs);
}
// Flint standing, holding a flare high, GLIM by his shoulder
function flintStand() {
  const defs = glowDef('fglow', '#fff7c0', '#ffb020');
  const body =
    `<g transform="translate(100 150)">` +
    limb('M-12 42V82', 15, C.pants, C.pantsS) + limb('M12 42V82', 15, C.pants, C.pantsS) +
    shaded('M-30 86C-30 78 -22 76 -14 78H-2C0 88 -2 96 -12 96H-26C-30 96 -32 92 -30 86Z', C.boot, C.bootS, 'M-32 90H0V96H-32Z', { w: 3.5 }) +
    shaded('M30 86C30 78 22 76 14 78H2C0 88 2 96 12 96H26C30 96 32 92 30 86Z', C.boot, C.bootS, 'M32 90H0V96H32Z', { w: 3.5 }) +
    limb('M26 -10C38 6 36 24 30 34', 12, C.parka, C.parkaS) + `<circle cx="29" cy="38" r="8" fill="${C.skin}" ${sw(3.5)}/>` +
    parka() +
    limb('M-24 -14C-38 -30 -40 -52 -36 -72', 12, C.parka, C.parkaS) + `<circle cx="-36" cy="-76" r="8.5" fill="${C.skin}" ${sw(3.5)}/>` +
    flareStick(-36, -80, 6, 1.1) +
    `<g transform="translate(2 -56)">${flintHead({ look: -1 })}</g>` +
    `</g>`;
  return svg(200, 260, body, defs);
}

/* ---------------- GLIM: the firefly ---------------- */
function glim() {
  const defs = glowDef('gg', '#f6ffb0', '#b6f04a');
  const body = `<g transform="translate(60 56)">` +
    `<circle cx="-6" cy="16" r="40" fill="url(#gg)"/>` +
    `<path d="M-4 -10C-26 -36 -44 -30 -40 -16C-36 -4 -18 -4 -4 -10Z" fill="#e8f6ff" opacity=".85" ${sw(3)}/>` +
    `<path d="M6 -12C18 -40 38 -38 36 -22C34 -10 18 -8 6 -12Z" fill="#e8f6ff" opacity=".85" ${sw(3)}/>` +
    shaded(ell(-6, 16, 15, 18), '#f6ff8a', '#c8f070', ell(2, 22, 12, 14), { hi: ell(-11, 8, 5, 6), hiA: 0.9, w: 3.5 }) +
    shaded(ell(4, -6, 15, 13), '#3d3a7a', '#2b2350', ell(10, -2, 10, 10), { w: 3.5 }) +
    eye(-1, -7, 3.6, 5) + eye(10, -7, 3.6, 5) + `<path d="M1 1C4 4 8 4 10 1" fill="none" ${sw(2.4)}/>` +
    `<path d="M0 -18C-4 -30 -10 -34 -14 -34M8 -18C10 -30 16 -34 20 -34" fill="none" ${sw(2.6)}/><circle cx="-14" cy="-34" r="3" fill="#fff27a" ${sw(2)}/><circle cx="20" cy="-34" r="3" fill="#fff27a" ${sw(2)}/>` +
    `</g>`;
  return svg(120, 110, body, defs);
}

/* ---------------- things ---------------- */
function flare() { return svg(80, 120, `<g transform="translate(40 76)">${flareStick(0, 0, 0, 1.3)}</g>`, glowDef('fglow', '#fff7c0', '#ffb020')); }
function lantern(on = true) {
  const defs = glowDef('lg', '#fff7c0', '#ffb020');
  const body = `<g transform="translate(50 64)">` + (on ? `<circle cx="0" cy="6" r="46" fill="url(#lg)"/>` : '') +
    `<path d="M0 -58V-40" ${sw(3)}/><circle cx="0" cy="-44" r="6" fill="none" ${sw(3)}/>` +
    shaded('M-16 -36H16L20 -28H-20Z', '#5d6278', '#3d3a7a', 'M4 -36H16L20 -28H8Z', { w: 3 }) +
    shaded('M-18 -28H18C20 -10 20 20 18 32H-18C-20 20 -20 -10 -18 -28Z', on ? '#ffe27a' : '#3d3a7a', on ? '#ffb020' : '#2b2350', 'M6 -28H18C20 -10 20 20 18 32H8C10 14 10 -8 6 -28Z', { w: 3.5, hi: on ? 'M-12 -22C-14 -6 -14 10 -12 24C-10 8 -10 -8 -8 -22Z' : '', hiA: 0.8 }) +
    (on ? `<path d="M0 -12C8 -2 8 8 0 16C-8 8 -8 -2 0 -12Z" fill="#fff" ${sw(2)}/>` : '') +
    `<path d="M-6 -28V32M6 -28V32" stroke="${OL}" stroke-width="2.5"/>` +
    shaded('M-20 32H20L16 40H-16Z', '#5d6278', '#3d3a7a', 'M4 32H20L16 40H8Z', { w: 3 }) + `</g>`;
  return svg(100, 120, body, defs);
}
function gem(col = '#7ee8ff', colS = '#2ec4e6') {
  return svg(60, 60, `<g transform="translate(30 30)">${shaded('M-16 -6L-8 -18H8L16 -6L0 20Z', col, colS, 'M0 -18H8L16 -6L0 20Z', { hi: 'M-10 -6L-5 -15H0L-4 -6Z', hiA: 0.9, w: 3.5 })}<path d="M-16 -6H16M-8 -18L-4 -6L0 20M8 -18L4 -6" fill="none" ${sw(2)}/></g>`);
}

/* ---------------- the creatures of the dark ---------------- */
function bat() {
  const body = `<g transform="translate(80 50)">` +
    shaded('M-8 -4C-30 -26 -60 -24 -74 -6C-62 -8 -56 2 -52 10C-44 2 -36 4 -32 14C-24 4 -16 6 -10 12Z', '#6b2a7a', '#4a2a6e', 'M-52 10C-44 2 -36 4 -32 14C-24 4 -16 6 -10 12L-12 2Z') +
    shaded('M8 -4C30 -26 60 -24 74 -6C62 -8 56 2 52 10C44 2 36 4 32 14C24 4 16 6 10 12Z', '#6b2a7a', '#4a2a6e', 'M52 10C44 2 36 4 32 14C24 4 16 6 10 12L12 2Z') +
    shaded(ell(0, 4, 16, 18), '#8a4aa8', '#6b2a7a', ell(6, 10, 12, 14), { w: 3.5 }) +
    `<path d="M-12 -10L-14 -26L-4 -14M12 -10L14 -26L4 -14" fill="#8a4aa8" ${sw(3)}/>` +
    `<ellipse cx="-6" cy="0" rx="4" ry="5" fill="#ff4d6d" ${sw(2)}/><ellipse cx="6" cy="0" rx="4" ry="5" fill="#ff4d6d" ${sw(2)}/>` +
    `<path d="M-4 10l2 4l2 -4M2 10l2 4l2 -4" fill="#fff" ${sw(1.6)}/></g>`;
  return svg(160, 90, body);
}
function slug() {
  const body = `<g transform="translate(60 50)">` +
    shaded('M-46 20C-44 0 -24 -16 0 -16C20 -16 34 -6 40 8L48 20Z', '#6cc644', '#2f8a3a', 'M-46 20C-40 12 -20 8 0 10C20 10 36 14 48 20Z', { hi: 'M-30 -2C-20 -10 -6 -12 6 -12C-8 -8 -20 -4 -28 2Z' }) +
    `<path d="M18 -14L22 -32M28 -10L36 -28" ${sw(3)}/><circle cx="22" cy="-34" r="5" fill="#fff" ${sw(2.5)}/><circle cx="36" cy="-30" r="5" fill="#fff" ${sw(2.5)}/><circle cx="23" cy="-34" r="2" fill="${OL}"/><circle cx="37" cy="-30" r="2" fill="${OL}"/>` +
    `<path d="M20 4C24 8 30 8 32 4" fill="none" ${sw(2.4)}/></g>`;
  return svg(120, 80, body);
}
function moth() {
  const body = `<g transform="translate(70 56)">` +
    shaded('M-4 -6C-26 -40 -58 -36 -60 -14C-62 4 -40 10 -6 6Z', '#e8dcb8', '#c8b88a', 'M-60 -14C-56 0 -40 6 -6 6L-8 -2C-30 -2 -48 -6 -60 -14Z') +
    shaded('M4 -6C26 -40 58 -36 60 -14C62 4 40 10 6 6Z', '#e8dcb8', '#c8b88a', 'M60 -14C56 0 40 6 6 6L8 -2C30 -2 48 -6 60 -14Z') +
    `<circle cx="-34" cy="-16" r="8" fill="#ff8a1c" ${sw(2.5)}/><circle cx="34" cy="-16" r="8" fill="#ff8a1c" ${sw(2.5)}/><circle cx="-34" cy="-16" r="3" fill="${OL}"/><circle cx="34" cy="-16" r="3" fill="${OL}"/>` +
    shaded(ell(0, 6, 9, 22), '#9aa0b5', '#5d6278', ell(4, 10, 6, 18), { w: 3.5 }) +
    `<path d="M-3 -14C-10 -30 -16 -34 -22 -34M3 -14C10 -30 16 -34 22 -34" fill="none" ${sw(2.6)}/>` + eye(-4, -8, 2.6, 3.4) + eye(4, -8, 2.6, 3.4) + `</g>`;
  return svg(140, 100, body);
}
function crab() {
  const body = `<g transform="translate(70 60)">` +
    [-30, -14, 14, 30].map(x => limb(`M${x * 0.6} 10L${x} 28L${x * 1.2} 34`, 5, '#a8532e')).join('') +
    shaded('M-40 10C-40 -8 -20 -18 0 -18C20 -18 40 -8 40 10C30 18 -30 18 -40 10Z', '#e08a5a', '#a8532e', 'M-40 10C-30 16 30 16 40 10L38 4C24 10 -24 10 -38 4Z', { w: 3.5 }) +
    // the crystal back
    [[-22, -16, 22], [-6, -20, 30], [10, -18, 26], [24, -12, 18]].map(([x, y, h]) => `<path d="M${x - 7} ${y + 4}L${x} ${y - h}L${x + 7} ${y + 4}Z" fill="#7ee8ff" ${sw(3)}/><path d="M${x} ${y - h}L${x + 7} ${y + 4}H${x + 1}Z" fill="#2ec4e6"/><path d="M${x - 3} ${y - 2}L${x - 1} ${y - h * 0.6}" stroke="#fff" stroke-width="2"/>`).join('') +
    `<path d="M-30 4L-38 -12M30 4L38 -12" ${sw(3)}/><circle cx="-38" cy="-14" r="5" fill="#fff" ${sw(2.4)}/><circle cx="38" cy="-14" r="5" fill="#fff" ${sw(2.4)}/><circle cx="-37" cy="-14" r="2" fill="${OL}"/><circle cx="37" cy="-14" r="2" fill="${OL}"/>` +
    `</g>`;
  return svg(140, 100, body);
}
function eel() {
  const body = `<g transform="translate(90 50)">` +
    shaded('M-80 10C-60 -6 -40 20 -20 6C0 -8 20 -20 46 -16C64 -12 74 0 72 10C70 20 56 26 40 22C20 18 0 26 -20 26C-40 26 -60 24 -80 10Z', '#2ec4e6', '#1a7fa8', 'M-80 10C-60 24 -40 26 -20 26C0 26 20 18 40 22C56 26 70 20 72 10C60 16 40 14 20 12C0 14 -40 20 -80 10Z', { hi: 'M10 -10C24 -14 40 -14 52 -10C40 -10 24 -8 12 -6Z' }) +
    `<path d="M-30 4C-20 -14 0 -20 10 -14" fill="none" stroke="#7ee8ff" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M54 12L72 12" ${sw(3)}/><path d="M58 12l3 5l3 -5l3 5" fill="#fff" ${sw(1.6)}/>` + eye(50, -2, 4, 5) + `</g>`;
  return svg(180, 90, body);
}
function cinder() {
  const defs = glowDef('cg', '#fff7c0', '#ff6a1c');
  const body = `<g transform="translate(50 56)"><circle cx="0" cy="0" r="46" fill="url(#cg)"/>` +
    shaded('M0 -34C20 -26 26 -4 20 14C14 30 -14 32 -20 14C-26 -4 -20 -26 0 -34Z', '#ff8a1c', '#d9561c', 'M8 -30C22 -20 26 0 20 14C14 26 2 30 -6 28C10 16 14 -6 8 -30Z', { hi: 'M-10 -20C-14 -10 -14 0 -12 8C-8 -2 -6 -12 -4 -22Z', hiC: '#fff27a', hiA: 0.9 }) +
    `<path d="M-10 26C-14 36 -6 44 0 40C6 44 14 36 10 26" fill="#ff4d6d" ${sw(3)}/>` + eye(-7, -4, 3.6, 5) + eye(7, -4, 3.6, 5) +
    `<path d="M-6 8C-2 12 4 12 6 8" fill="none" ${sw(2.4)}/></g>`;
  return svg(100, 110, body, defs);
}
function shade() {
  const body = `<g transform="translate(60 64)">` +
    `<path d="M-34 40C-40 10 -36 -30 0 -40C36 -30 40 10 34 40C26 32 20 46 12 36C6 46 -6 46 -12 36C-20 46 -26 32 -34 40Z" fill="#241640" ${sw(4)}/>` +
    `<path d="M-24 -20C-16 -32 -4 -36 6 -36C-6 -30 -16 -24 -20 -14Z" fill="#4a2a6e"/>` +
    `<path d="M-18 -6h12M6 -6h12" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`;
  return svg(120, 120, body);
}

function spine() {
  const spikes = [-30, -18, -6, 6, 18, 30].map((x, i) => { const h = 22 + (i % 2) * 8; return `<path d="M${x - 7} -2L${x} ${-h}L${x + 7} -2Z" fill="#fff3dc" ${sw(3)}/><path d="M${x} ${-h}L${x + 7} -2H${x + 2}Z" fill="#e8cfa6"/>`; }).join('');
  const body = `<g transform="translate(60 54)">` + spikes +
    shaded('M-44 20C-44 0 -24 -10 0 -10C24 -10 42 0 46 14L48 20Z', '#ff8a1c', '#d2560e', 'M-44 20C-30 12 0 10 48 20Z', { hi: 'M-30 2C-20 -4 -8 -6 4 -6C-8 -2 -20 2 -28 6Z' }) +
    eye(28, 4, 3.6, 4.6) + `<path d="M30 14C33 16 37 16 39 13" fill="none" ${sw(2.2)}/></g>`;
  return svg(120, 80, body);
}
function spider() {
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.55; legs.push(limb(`M${s * 8} 6Q${s * (26 + i * 2)} ${-14 + i * 10} ${s * (34 + i * 3)} ${10 + i * 8}`, 4, '#4a2a6e')); }
  const body = `<g transform="translate(60 70)"><path d="M0 -70V-14" stroke="#e8f6ff" stroke-width="2.5"/>` + legs.join('') +
    shaded(ell(0, 10, 20, 22), '#6b2a7a', '#4a2a6e', ell(6, 16, 16, 18), { w: 3.5, hi: ell(-8, 2, 5, 6) }) +
    shaded(ell(0, -10, 12, 10), '#8a4aa8', '#6b2a7a', ell(4, -6, 10, 8), { w: 3.5 }) +
    `<g fill="#ff4d6d" ${sw(1.6)}><circle cx="-5" cy="-12" r="3.4"/><circle cx="5" cy="-12" r="3.4"/><circle cx="-10" cy="-7" r="2.2"/><circle cx="10" cy="-7" r="2.2"/></g></g>`;
  return svg(120, 110, body);
}
function heart() {
  return svg(64, 60, `<g transform="translate(32 30)">${shaded('M0 20C-30 2 -28 -20 -14 -22C-6 -23 -2 -18 0 -14C2 -18 6 -23 14 -22C28 -20 30 2 0 20Z', '#ff4d6d', '#c81e3a', 'M0 20C14 10 24 0 24 -10C20 2 10 10 0 14Z', { hi: 'M-18 -14C-20 -8 -18 -2 -14 2C-14 -4 -12 -10 -10 -14Z', hiA: 0.85, w: 3.5 })}</g>`);
}
function pouch() {
  const body = `<g transform="translate(40 46)">` +
    flareStick(-8, -6, -14, 0.55) + flareStick(8, -8, 12, 0.55) +
    shaded('M-22 -8H22C24 6 22 22 14 28H-14C-22 22 -24 6 -22 -8Z', '#a86a3a', '#6b3a22', 'M8 -8H22C24 6 22 22 14 28H4C12 18 12 4 8 -8Z', { w: 3.5, hi: 'M-16 -2C-18 6 -16 16 -12 22C-12 12 -12 4 -10 -2Z' }) +
    `<path d="M-24 -10H24" ${sw(5)}/><path d="M-24 -10H24" stroke="#c88a4a" stroke-width="2"/><circle cx="0" cy="8" r="5" fill="#ffd23f" ${sw(2.5)}/></g>`;
  return svg(80, 84, body, glowDef('fglow', '#fff7c0', '#ffb020'));
}

/* ---------------- the bosses ---------------- */
function grimweb() {
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const hx = s * (14 + i * 4), hy = 10 + i * 6, kx = s * (56 + i * 10), ky = -22 + i * 16, fx = s * (78 + i * 6), fy = 40 + i * 14;
    legs.push(limb(`M${hx} ${hy}L${kx} ${ky}L${fx} ${fy}`, 7, '#4a2a6e'));
  }
  const body = `<g transform="translate(110 96)">` +
    `<path d="M0 -96V-40" stroke="#c3c8ff" stroke-width="2.5" stroke-dasharray="4 3"/>` + legs.join('') +
    shaded(ell(0, -30, 34, 30), '#6b2a7a', '#4a2a6e', ell(10, -22, 28, 26), { hi: ell(-14, -42, 10, 6), hiC: '#b07ae0', w: 4.5 }) +
    `<path d="M-6 -50L6 -50L0 -34ZM-6 -22L6 -22L0 -34Z" fill="#ff4d6d" ${sw(2.5)}/>` +
    shaded(ell(0, 14, 24, 20), '#6b2a7a', '#4a2a6e', ell(8, 20, 18, 16), { w: 4.5 }) +
    [[-12, 6], [-4, 2], [4, 2], [12, 6], [-8, 14], [-2, 12], [2, 12], [8, 14]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i < 4 ? 3.8 : 2.8}" fill="#ff4d6d" ${sw(1.8)}/><circle cx="${x - 1}" cy="${y - 1}" r="1" fill="#fff"/>`).join('') +
    `<path d="M-9 30L-6 44L-2 30M9 30L6 44L2 30" fill="#fff" ${sw(2.6)}/></g>`;
  return svg(220, 200, body);
}
function gloom() {
  const defs = glowDef('hl', '#fff7c0', '#ffb020') + `<radialGradient id="gm"><stop offset=".55" stop-color="#0b0614"/><stop offset="1" stop-color="#241640"/></radialGradient>`;
  const lumps = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, d = 58, r = 30 + (i % 3) * 6; lumps.push(`<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d * 0.78).toFixed(1)}" r="${r}"/>`); }
  const body = `<g transform="translate(130 120)">` +
    `<g fill="#4a2a6e" stroke="${OL}" stroke-width="5">${lumps.join('')}</g>` +
    `<g fill="url(#gm)">${lumps.join('')}<ellipse cx="0" cy="0" rx="74" ry="58"/></g>` +
    // tendrils below
    `<g fill="none" stroke="#241640" stroke-width="10" stroke-linecap="round">${[-50, -20, 10, 40].map((x, i) => `<path d="M${x} 60C${x - 10} 80 ${x + 12} 92 ${x} ${110 + i * 4}"/>`).join('')}</g>` +
    // the stolen Heartlight inside
    `<circle cx="0" cy="16" r="34" fill="url(#hl)"/><circle cx="0" cy="16" r="10" fill="#fff27a" ${sw(3)}/><circle cx="-3" cy="13" r="3" fill="#fff"/>` +
    // two pale eyes
    `<path d="M-46 -26C-38 -34 -22 -34 -16 -24C-24 -18 -40 -18 -46 -26Z" fill="#c3c8ff" ${sw(3)}/><path d="M46 -26C38 -34 22 -34 16 -24C24 -18 40 -18 46 -26Z" fill="#c3c8ff" ${sw(3)}/>` +
    `<circle cx="-30" cy="-26" r="3.5" fill="#fff"/><circle cx="30" cy="-26" r="3.5" fill="#fff"/></g>`;
  return svg(260, 250, body, defs);
}

window.FLARE_ART = { spine, spider, heart, pouch, flintDive, flintStand, glim, flare, lantern, lanternOff: () => lantern(false), gem, bigGem: () => gem('#c3c8ff', '#8a91e0'), bat, slug, moth, crab, eel, cinder, shade, grimweb, gloom };
})();
