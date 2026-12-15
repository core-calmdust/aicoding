/* GHOST TAXI — the printed art of the cabinet (SVG): Tomori at the wheel, Old Moth the cab, Hinoko, Madam Moira,
   the fares (Granny Ume, Mr. Bones, Chochin, Sir Nohead, the Bride, Kasa, Nekomata), what is in the way (the black
   cat, the lion dance, road works, a pumpkin, a puddle), the pillars of light, a paper lantern, the moon, the lever
   and buttons. Print style: an ink outline, a flat colour with one hard shade, a highlight, round picture-book shapes.
   cab/cabinet.js turns each into an image. claude/bitbox-taxi-spec.md §8. */
(function () {
'use strict';
const OL = '#1c1530';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
const nid = p => 'tx' + p + (++uid);
// a shape filled, a shade (and a highlight) clipped inside it, then its ink outline
function shaded(d, fill, shade, shadeD, o = {}) {
  const id = nid('c');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${o.hi ? `<path d="${o.hi}" fill="${o.hiC || '#fff'}" opacity="${o.hiA || 0.6}"/>` : ''}${o.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(o.w || 4)}/>`;
}
function vg(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
  const id = nid('g');
  return [`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([t, c, a]) => `<stop offset="${t}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`, `url(#${id})`];
}
function rg(stops, cx = 0.5, cy = 0.5, r = 0.5) {
  const id = nid('r');
  return [`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([t, c, a]) => `<stop offset="${t}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`, `url(#${id})`];
}
const eye = (x, y, rx, ry, iris = '#3a2a6a') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x}" cy="${y + ry * 0.22}" rx="${rx * 0.78}" ry="${ry * 0.62}" fill="${iris}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.35}" rx="${rx * 0.4}" ry="${ry * 0.3}" fill="#fff"/><circle cx="${x - rx * 0.35}" cy="${y + ry * 0.45}" r="${rx * 0.18}" fill="#fff" opacity=".8"/>`;
const blush = (x, y, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#ff7a9a" opacity=".55"/>`;
const twinkle = (x, y, r, c = '#fff6c0') => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;
// a chequer band (the taxi's stripe) from x0 to x1 at y, cells of size c, two rows
function chequer(x0, y, x1, c, a = OL, b = '#fff4d8') {
  let s = `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${c * 2}" fill="${b}"/>`;
  for (let x = x0, k = 0; x < x1 - 0.1; x += c, k++) s += `<rect x="${x}" y="${y + (k & 1) * c}" width="${Math.min(c, x1 - x)}" height="${c}" fill="${a}"/>`;
  return s;
}

/* ---------------- Hinoko, the guide wisp ---------------- */
function hinokoG(cx, cy, s = 1, o = {}) {
  const [d1, f1] = rg([[0, '#fffbe0'], [0.45, '#ffd25a'], [1, '#ff8a2c']], 0.5, 0.62, 0.6);
  const b = [`<g transform="translate(${cx} ${cy}) scale(${s})">`];
  b.push(`<ellipse cx="0" cy="6" rx="46" ry="46" fill="#ffb040" opacity=".22"/>`);
  b.push(`<path d="M0 -46C8 -30 26 -24 28 0C30 22 16 34 0 34C-16 34 -30 22 -28 0C-26 -16 -14 -20 -10 -34C-6 -26 -4 -24 -2 -22C-2 -32 -2 -40 0 -46Z" fill="${f1}" ${sw(4)}/>`);
  b.push('<path d="M-8 -8C-14 6 -10 22 2 26C-8 18 -10 6 -4 -6Z" fill="#fff" opacity=".55"/>');
  if (o.happy) b.push(`<path d="M-11 4Q-7 -2 -3 4M5 4Q9 -2 13 4" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>`);
  else b.push(eye(-7, 4, 4.5, 6, '#7a3a10'), eye(9, 4, 4.5, 6, '#7a3a10'));
  b.push(blush(-14, 13, 5), blush(16, 13, 5), `<path d="M-1 14Q2 18 5 14" fill="none" stroke="${OL}" stroke-width="2.4" stroke-linecap="round"/>`);
  b.push('</g>');
  return [d1, b.join('')];
}
function hinoko(o = {}) { const [d, b] = hinokoG(60, 60, 1, o); return svg(120, 120, b, d); }

/* ---------------- Old Moth, grandpa's cab: a round-fendered fifties saloon, three-quarter view from the front ---------------- */
function cabG(cx, cy, s = 1, o = {}) {
  const b = [`<g transform="translate(${cx} ${cy}) scale(${s})">`];
  const [d1, body] = vg([[0, '#fff4c2'], [0.5, '#ffd25a'], [1, '#e8a020']]);
  const [d2, glass] = vg([[0, '#8af5cf'], [1, '#2a6a8a']]);
  // shadow, glow of the lamps on the road
  b.push('<ellipse cx="0" cy="66" rx="150" ry="16" fill="#000" opacity=".35"/>');
  // the body: long side to the right, the face to the left
  b.push(shaded('M-132 30C-138 8 -126 -4 -104 -8L-70 -12C-54 -40 -30 -54 6 -56L64 -56C96 -56 112 -38 122 -14L140 -8C152 -4 156 10 154 28L150 50L-128 54Z', body, '#c8801a', 'M-140 34L160 26L160 70L-140 70Z', { hi: 'M-110 -2L-60 -8L-70 0L-112 6Z', hiA: 0.7 }));
  // the roof and windows
  b.push(shaded('M-60 -12C-46 -36 -24 -46 4 -48L62 -48C88 -48 102 -32 110 -14Z', '#2a2440', '#171428', '', { w: 3.5 }));
  b.push(`<path d="M-52 -14C-40 -32 -22 -40 0 -42L8 -42L2 -14Z" fill="${glass}" ${sw(3)}/><path d="M12 -42L56 -42L58 -14L8 -14Z" fill="${glass}" ${sw(3)}/><path d="M64 -42C84 -42 96 -30 102 -14L64 -14Z" fill="${glass}" ${sw(3)}/>`);
  b.push('<path d="M-40 -18L-20 -36L-10 -36L-30 -18Z" fill="#fff" opacity=".5"/><path d="M20 -18L36 -38L44 -38L28 -18Z" fill="#fff" opacity=".45"/>');
  // Tomori at the wheel (a little face in the front window), a passenger in the back
  if (o.driver !== false) b.push('<ellipse cx="-18" cy="-24" rx="9" ry="9" fill="#ffd8b8" stroke="#1c1530" stroke-width="2"/><path d="M-28 -28C-26 -38 -12 -40 -8 -30L-8 -34L-28 -34Z" fill="#ffd25a" stroke="#1c1530" stroke-width="2"/><path d="M-26 -26C-28 -18 -24 -14 -22 -14" fill="none" stroke="#2a2440" stroke-width="4"/>');
  if (o.fare) b.push('<path d="M70 -16C68 -32 86 -36 90 -22C92 -16 90 -14 88 -14Z" fill="#c6ffe6" opacity=".85" stroke="#1c1530" stroke-width="2"/><circle cx="76" cy="-26" r="1.6" fill="#1c1530"/><circle cx="83" cy="-26" r="1.6" fill="#1c1530"/>');
  // the chequer band along the side
  b.push(chequer(-60, 4, 146, 7));
  b.push(`<path d="M-60 4L146 4M-60 18L146 18" ${sw(2.5)}/>`);
  // the face: grille, bumper, round lamps
  b.push(shaded('M-138 22C-140 12 -134 6 -124 6L-82 6C-74 6 -70 12 -70 20L-70 34L-138 38Z', '#f0b030', '#c8801a', 'M-140 28L-60 26L-60 40L-140 40Z', { w: 3.5 }));
  for (let k = 0; k < 6; k++) b.push(`<path d="M${-126 + k * 9} 14L${-126 + k * 9} 32" stroke="#8a5a10" stroke-width="2.4"/>`);
  b.push(`<path d="M-144 40C-146 34 -140 32 -132 32L-62 30L-58 42L-142 48Z" fill="#d8dce8" ${sw(3)}/><path d="M-138 38L-66 35" stroke="#fff" stroke-width="2"/>`);
  for (const [lx, ly, r] of [[-120, -2, 9], [-80, -4, 8]]) b.push(`<circle cx="${lx}" cy="${ly}" r="${r + 3}" fill="#d8dce8" ${sw(3)}/><circle cx="${lx}" cy="${ly}" r="${r}" fill="#fff6c0"/><circle cx="${lx - 2}" cy="${ly - 3}" r="${r * 0.35}" fill="#fff"/>`);
  // the rear bumper and tail lamp
  b.push(`<path d="M140 34L156 32L158 46L138 48Z" fill="#d8dce8" ${sw(3)}/><rect x="146" y="6" width="9" height="14" rx="3" fill="#e8283a" ${sw(2.5)}/>`);
  // wheels with chrome caps and white walls
  for (const [wx, wy, r] of [[-98, 50, 22], [90, 48, 24]]) b.push(`<circle cx="${wx}" cy="${wy}" r="${r}" fill="#2a2440" ${sw(3.5)}/><circle cx="${wx}" cy="${wy}" r="${r * 0.62}" fill="#f4f0e4"/><circle cx="${wx}" cy="${wy}" r="${r * 0.42}" fill="#b8bccc" ${sw(2)}/><circle cx="${wx - r * 0.12}" cy="${wy - r * 0.14}" r="${r * 0.14}" fill="#fff"/>`);
  // the roof sign: a lit box with GHOST TAXI and a little ghost
  b.push(`<path d="M-6 -58L-2 -64L62 -64L66 -58Z" fill="#2a2440" ${sw(2.5)}/>`);
  b.push(`<rect x="2" y="-86" width="56" height="22" rx="5" fill="#fff6c0" ${sw(3)}/><rect x="2" y="-70" width="56" height="6" fill="${OL}"/>`);
  for (let k = 0; k < 7; k++) b.push(`<rect x="${4 + k * 7.6}" y="${-70 + (k & 1) * 3}" width="3.8" height="3" fill="#fff6c0"/>`);
  b.push(`<text x="25" y="-74" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="8.5" fill="#2a6a5a">GHOST</text>`);
  b.push(`<path d="M44 -82C44 -86 52 -86 52 -82L52 -76L50 -78L48 -76L46 -78L44 -76Z" fill="#c6ffe6" stroke="${OL}" stroke-width="1.2" transform="translate(4 0)"/>`);
  if (o.ghost) b.push('<path d="M-140 -60L160 -60L160 80L-140 80Z" fill="#8af5cf" opacity=".18"/>');
  b.push('</g>');
  return [d1 + d2, b.join('')];
}
function cab(o = {}) { const [d, b] = cabG(180, 110, 1, o); return svg(360, 200, b, d); }

/* ---------------- Tomori: the driver, waving from beside her cab or giving a thumbs-up ---------------- */
function tomoriG(cx, cy, s = 1, o = {}) {
  const b = [`<g transform="translate(${cx} ${cy}) scale(${s})">`];
  const [d1, cap] = vg([[0, '#ffe27a'], [1, '#f0a020']]);
  // body: the navy driver's jacket with gold buttons, the teal tie
  b.push(shaded('M-44 120C-46 80 -40 56 -22 46L22 46C40 56 46 80 44 120Z', '#2a3a7a', '#1a2454', 'M4 40L60 40L60 130L10 130Z', { hi: 'M-34 70C-32 60 -26 54 -20 52C-24 62 -26 72 -28 84Z', hiC: '#5a6ab0', hiA: 0.8 }));
  b.push(`<path d="M-14 46L0 64L14 46Z" fill="#fff4e8" ${sw(3)}/><path d="M-4 54L4 54L6 84L0 92L-6 84Z" fill="#2ac8a8" ${sw(3)}/>`);
  for (const by of [74, 92, 110]) b.push(`<circle cx="22" cy="${by}" r="3.4" fill="#ffd25a" ${sw(1.8)}/>`);
  b.push(`<path d="M-44 60L-30 56L-30 64Z" fill="#ffd25a" ${sw(2)}/>`);
  // the waving arm (her right, our left) in a white glove, or both down
  if (o.wave !== false) {
    b.push(shaded('M-30 56C-50 50 -62 30 -66 6L-52 2C-48 22 -40 34 -22 40Z', '#2a3a7a', '#1a2454', 'M-70 20L-40 30L-40 60L-70 60Z', { w: 3.5 }));
    b.push(`<path d="M-72 4C-78 -6 -76 -18 -68 -20C-64 -26 -56 -24 -54 -18C-50 -22 -44 -18 -46 -10C-44 -4 -48 2 -52 4Z" fill="#fff" ${sw(3)}/>`);
  } else b.push(shaded('M-36 60C-50 74 -54 96 -50 112L-38 112C-40 96 -36 82 -26 72Z', '#2a3a7a', '#1a2454', '', { w: 3.5 }));
  // the other arm holding the brass taxi lamp / keys
  b.push(shaded('M32 58C46 70 50 90 46 108L34 108C36 92 32 80 24 72Z', '#2a3a7a', '#1a2454', 'M30 60L60 60L60 120L36 120Z', { w: 3.5 }));
  b.push(`<circle cx="42" cy="112" r="8" fill="#fff" ${sw(3)}/>`);
  // neck and head
  b.push(`<path d="M-8 34L8 34L8 48L-8 48Z" fill="#ffd8b8" ${sw(3)}/>`);
  b.push(shaded('M-34 0C-34 -26 -18 -40 0 -40C18 -40 34 -26 34 0C34 22 18 38 0 38C-18 38 -34 22 -34 0Z', '#ffe2c8', '#f6c4a4', 'M14 -40L50 -40L50 40L20 40Z', { w: 3.5 }));
  // the black bob with a fringe, tucked under the cap
  b.push(`<path d="M-36 -6C-40 14 -38 30 -30 40C-26 30 -26 18 -24 8C-18 -2 -8 -6 4 -6C14 -6 22 -2 26 6C28 18 26 30 30 40C38 30 40 14 36 -6Z" fill="#2a2440" ${sw(3)}/>`);
  b.push('<path d="M-30 6C-30 20 -30 28 -27 34" stroke="#5a5480" stroke-width="3" fill="none" stroke-linecap="round"/>');
  // the cap: a gold driver's cap, a black peak, a chequer band and a little ghost badge
  b.push(`<path d="M-38 -14C-42 -34 -24 -50 0 -50C26 -50 44 -36 40 -14Z" fill="${cap}" ${sw(3.5)}/>`);
  b.push(chequer(-38, -20, 40, 4));
  b.push(`<path d="M-38 -20L40 -20M-38 -12L40 -12" ${sw(2.5)}/>`);
  b.push(`<path d="M-40 -12C-30 -4 8 -2 30 -10L36 -12C20 0 -24 2 -44 -8Z" fill="#2a2440" ${sw(3)}/>`);
  b.push(`<path d="M-6 -42C-6 -48 6 -48 6 -42L6 -32L3 -34L0 -32L-3 -34L-6 -32Z" fill="#c6ffe6" ${sw(2)}/><circle cx="-2" cy="-40" r="1.2" fill="${OL}"/><circle cx="2.5" cy="-40" r="1.2" fill="${OL}"/>`);
  b.push('<path d="M-28 -40C-20 -46 -10 -48 -2 -48C-12 -44 -20 -40 -24 -34Z" fill="#fff" opacity=".5"/>');
  // face: big eyes, a grin
  b.push(eye(-13, 10, 6.5, 8.5, '#6a3a1a'), eye(13, 10, 6.5, 8.5, '#6a3a1a'));
  b.push(`<path d="M-21 -1Q-14 -5 -7 -1M7 -1Q14 -5 21 -1" fill="none" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/>`);
  b.push(blush(-22, 22, 6), blush(22, 22, 6));
  b.push(`<path d="M-8 24Q0 34 8 24Z" fill="#c83a4a" ${sw(2.4)}/><path d="M-5 25L5 25L4 27L-4 27Z" fill="#fff"/>`);
  b.push('</g>');
  return [d1, b.join('')];
}
function tomori(o = {}) { const [d, b] = tomoriG(90, 62, 1, o); return svg(180, 192, b, d); }

/* ---------------- Madam Moira, the dispatcher: a tall purple coif, a headset, a long ghostly tail ---------------- */
function moira(o = {}) {
  const [d1, robe] = vg([[0, '#8a5ad8'], [1, '#3a2478']]);
  const [d2, tail] = vg([[0, '#c6ffe6'], [1, '#c6ffe6', 0]]);
  const b = [];
  b.push(`<path d="M50 140C40 170 60 190 90 196C120 190 140 170 130 140Z" fill="${tail}"/>`);
  b.push(shaded('M44 150C38 118 48 96 70 88L110 88C132 96 142 118 136 150C120 160 60 160 44 150Z', robe, '#2a1a5a', 'M96 80L150 80L150 170L104 170Z', { hi: 'M54 126C56 110 64 100 72 96C66 108 62 118 60 132Z', hiC: '#b48aff', hiA: 0.7 }));
  b.push(`<path d="M78 88L90 104L102 88Z" fill="#c6ffe6" ${sw(3)}/><circle cx="90" cy="112" r="7" fill="#ff6ac0" ${sw(2.5)}/><circle cx="88" cy="110" r="2" fill="#fff"/>`);
  for (let k = 0; k < 9; k++) b.push(`<circle cx="${70 + k * 5}" cy="${92 + Math.sin(k / 8 * Math.PI) * 12}" r="2.6" fill="#fff6e8" ${sw(1.2)}/>`);
  // face (pale teal), the tall coif
  b.push(shaded('M58 48C58 26 72 14 90 14C108 14 122 26 122 48C122 70 108 84 90 84C72 84 58 70 58 48Z', '#b8f0dc', '#8ad6c0', 'M104 10L140 10L140 90L108 90Z', { w: 3.5 }));
  b.push(shaded('M54 44C46 20 56 -6 74 -16C68 -24 76 -34 90 -34C104 -34 112 -24 106 -16C124 -6 134 20 126 44C118 30 108 24 90 24C72 24 62 30 54 44Z', '#7a3ac8', '#4a2290', 'M96 -40L140 -40L140 50L104 50Z', { hi: 'M64 18C64 4 70 -6 78 -10C74 0 72 10 72 20Z', hiC: '#c89aff', hiA: 0.8 }));
  b.push(`<path d="M78 -8C84 -14 96 -14 102 -8" fill="none" stroke="#c89aff" stroke-width="3" stroke-linecap="round"/><circle cx="90" cy="-24" r="5" fill="#ffd25a" ${sw(2)}/>`);
  // the headset: a band, an ear cup and a mic
  b.push(`<path d="M56 40C52 20 60 4 72 -2" fill="none" ${sw(4)}/><rect x="48" y="38" width="14" height="20" rx="6" fill="#2a2440" ${sw(2.5)}/><path d="M56 56C58 70 66 76 76 74" fill="none" stroke="${OL}" stroke-width="3"/><circle cx="78" cy="74" r="4" fill="#ff6ac0" ${sw(2)}/>`);
  if (o.smile) b.push(`<path d="M70 44Q76 38 82 44M98 44Q104 38 110 44" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>`);
  else { b.push(eye(76, 46, 6, 7, '#7a1a6a'), eye(104, 46, 6, 7, '#7a1a6a')); b.push(`<path d="M68 38L82 40M112 38L98 40" stroke="${OL}" stroke-width="2.4" stroke-linecap="round"/>`); }
  b.push(`<path d="M84 64Q90 70 96 64" fill="none" stroke="#a8285a" stroke-width="3" stroke-linecap="round"/>`, blush(68, 58, 6), blush(112, 58, 6));
  return svg(180, 244, '<g transform="translate(0 44)">' + b.join('') + '</g>', d1 + d2);
}

/* ---------------- the fares ---------------- */
// a ghost's body: a round head and a wavy hem, pale teal, its own colour fill
const ghostBody = (fill, shade) => shaded('M-30 30C-34 -6 -24 -36 0 -36C24 -36 34 -6 30 30L22 24L14 32L6 24L-2 32L-10 24L-18 32Z', fill, shade, 'M10 -40L40 -40L40 40L14 40Z', { hi: 'M-22 -4C-20 -20 -12 -28 -4 -30C-12 -20 -16 -10 -16 2Z', hiA: 0.7 });
function fare(kind) {
  const b = ['<g transform="translate(60 64)">'];
  if (kind === 'granny') {
    b.push(ghostBody('#e8fff4', '#b8e8d8'));
    b.push(`<path d="M-24 -20C-24 -40 24 -40 24 -20C14 -28 -14 -28 -24 -20Z" fill="#d8dce8" ${sw(3)}/><circle cx="0" cy="-40" r="9" fill="#d8dce8" ${sw(3)}/>`);
    b.push(`<path d="M-12 -30L0 -44L12 -30Z" fill="#fff" ${sw(2.5)}/>`);
    b.push(`<path d="M-14 -6Q-9 -10 -4 -6M4 -6Q9 -10 14 -6" fill="none" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/><path d="M-5 6Q0 10 5 6" fill="none" stroke="${OL}" stroke-width="2.4" stroke-linecap="round"/>`, blush(-16, 2, 5), blush(16, 2, 5));
    b.push(`<path d="M-22 14C-12 20 12 20 22 14L20 24C10 28 -10 28 -20 24Z" fill="#7a4ac8" ${sw(2.5)}/>`);
  } else if (kind === 'bones') {
    b.push(shaded('M-22 30L-18 0L18 0L22 30Z', '#2a2440', '#171428', 'M4 -2L30 -2L30 34L6 34Z', { w: 3.5 }));
    b.push(`<path d="M-8 0L0 14L8 0Z" fill="#fff" ${sw(2)}/><path d="M-3 4L3 4L2 12L-2 12Z" fill="#e8283a"/>`);
    b.push(shaded('M-20 -14C-20 -32 -10 -40 0 -40C10 -40 20 -32 20 -14C20 -4 14 2 0 2C-14 2 -20 -4 -20 -14Z', '#fff8ec', '#d8ccb8', 'M8 -44L30 -44L30 6L10 6Z', { w: 3.5 }));
    b.push(`<ellipse cx="-8" cy="-18" rx="5.5" ry="6.5" fill="${OL}"/><ellipse cx="8" cy="-18" rx="5.5" ry="6.5" fill="${OL}"/><circle cx="-6" cy="-20" r="1.8" fill="#8af5cf"/><circle cx="10" cy="-20" r="1.8" fill="#8af5cf"/><path d="M-2 -8L0 -12L2 -8Z" fill="${OL}"/>`);
    b.push(`<path d="M-8 -3L8 -3" stroke="${OL}" stroke-width="2"/><path d="M-5 -5L-5 -1M0 -5L0 -1M5 -5L5 -1" stroke="${OL}" stroke-width="1.6"/>`);
    b.push(`<path d="M-18 -34L18 -34L16 -40L14 -62L-14 -62L-16 -40Z" fill="#2a2440" ${sw(3)}/><path d="M-26 -34L26 -34" ${sw(5)}/><path d="M-14 -44L14 -44" stroke="#e8283a" stroke-width="4"/>`);
  } else if (kind === 'chochin') {
    const [d, f] = rg([[0, '#fff6c0'], [0.6, '#ffb040'], [1, '#e8602a']], 0.4, 0.4, 0.7); b.push(d);
    b.push(`<rect x="-14" y="-46" width="28" height="8" rx="2" fill="#2a2440" ${sw(2.5)}/><rect x="-14" y="30" width="28" height="8" rx="2" fill="#2a2440" ${sw(2.5)}/>`);
    b.push(`<path d="M-14 -38C-34 -30 -36 22 -14 30L14 30C36 22 34 -30 14 -38Z" fill="${f}" ${sw(3.5)}/>`);
    for (const y of [-26, -14, -2, 10, 20]) b.push(`<path d="M${-30 + Math.abs(y + 4) * 0.2} ${y}Q0 ${y + 4} ${30 - Math.abs(y + 4) * 0.2} ${y}" fill="none" stroke="#c8501a" stroke-width="2"/>`);
    b.push('<path d="M-22 -24C-26 -8 -24 8 -18 18C-20 4 -20 -10 -16 -24Z" fill="#fff" opacity=".6"/>');
    b.push(`<path d="M-14 -16C-14 -26 14 -26 14 -16C14 -6 -14 -6 -14 -16Z" fill="#fff" ${sw(2.5)}/><circle cx="2" cy="-15" r="6" fill="${OL}"/><circle cx="4" cy="-17" r="2" fill="#fff"/>`);
    b.push(`<path d="M-12 4Q0 14 12 4Q0 8 -12 4Z" fill="${OL}"/><path d="M-4 8C-6 22 6 26 6 10Z" fill="#ff5a7a" ${sw(2)}/>`);
  } else if (kind === 'knight') {
    b.push(shaded('M-26 34L-28 -4C-28 -14 -18 -20 0 -20C18 -20 28 -14 28 -4L26 34Z', '#b8c0d8', '#7a84a8', 'M6 -24L34 -24L34 40L8 40Z', { hi: 'M-22 0C-20 -10 -14 -14 -8 -16C-14 -8 -16 0 -18 8Z', hiA: 0.8 }));
    b.push(`<path d="M-8 -20L8 -20L6 -26L-6 -26Z" fill="#8af5cf" opacity=".8" ${sw(2)}/><path d="M-30 6L30 6" stroke="#e8283a" stroke-width="5"/>`);
    // his helmet in his arm, eyes glowing in the visor
    b.push(shaded('M10 -6C10 -24 22 -32 34 -32C46 -32 54 -24 54 -6L54 8L10 8Z', '#d8dce8', '#9aa0b8', 'M36 -36L60 -36L60 12L40 12Z', { w: 3.5 }));
    b.push(`<rect x="16" y="-14" width="32" height="8" rx="3" fill="${OL}"/><circle cx="26" cy="-10" r="2.5" fill="#8af5cf"/><circle cx="38" cy="-10" r="2.5" fill="#8af5cf"/><path d="M32 -32C30 -46 40 -50 46 -44" fill="none" stroke="#e8283a" stroke-width="5" stroke-linecap="round"/>`);
    b.push('<path d="M-8 -30C-6 -38 6 -38 8 -30" fill="none" stroke="#8af5cf" stroke-width="3" opacity=".7"/>');
  } else if (kind === 'bride') {
    b.push(ghostBody('#fffaf4', '#e8dcd0'));
    b.push(`<path d="M-34 -6C-36 -36 -18 -50 0 -50C18 -50 36 -36 34 -6C26 -20 14 -26 0 -26C-14 -26 -26 -20 -34 -6Z" fill="#fff" ${sw(3)}/><path d="M-26 -18C-22 -34 -10 -42 0 -44" fill="none" stroke="#e8dcd0" stroke-width="3"/>`);
    b.push(`<path d="M-30 -4L-36 22M30 -4L36 22" ${sw(2.5)}/>`);
    b.push(`<path d="M-14 -6Q-9 -2 -4 -6M4 -6Q9 -2 14 -6" fill="none" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/><path d="M-3 6L3 6L2 9L-2 9Z" fill="#e8283a"/>`, blush(-16, 2, 5), blush(16, 2, 5));
    b.push(`<path d="M-20 18C-10 24 10 24 20 18L18 26L-18 26Z" fill="#e8283a" ${sw(2.5)}/>`);
  } else if (kind === 'kasa') {
    b.push(`<path d="M0 20L0 44" ${sw(6)}/><path d="M0 20L0 44" stroke="#d8a060" stroke-width="3"/><path d="M-10 46L12 46L8 52L-8 52Z" fill="#c8501a" ${sw(2.5)}/>`);
    b.push(shaded('M-44 20C-40 -22 -18 -44 0 -44C18 -44 40 -22 44 20C30 12 14 12 0 20C-14 12 -30 12 -44 20Z', '#e8283a', '#a01a2a', 'M8 -50L50 -50L50 24L12 24Z', { hi: 'M-30 4C-26 -18 -16 -32 -6 -38C-14 -24 -20 -10 -22 6Z', hiA: 0.55 }));
    for (const x of [-24, 0, 24]) b.push(`<path d="M0 -44L${x} 16" stroke="#7a1020" stroke-width="2"/>`);
    b.push(`<circle cx="0" cy="-48" r="4" fill="#2a2440" ${sw(2)}/>`);
    b.push(`<ellipse cx="-2" cy="-8" rx="11" ry="12" fill="#fff" ${sw(2.5)}/><circle cx="0" cy="-6" r="6" fill="${OL}"/><circle cx="2" cy="-9" r="2.2" fill="#fff"/>`);
    b.push(`<path d="M-10 6Q0 10 10 6L4 10C10 22 0 24 0 12Z" fill="#ff5a7a" ${sw(2)}/>`);
  } else if (kind === 'neko') {
    for (const [tx, r] of [[-20, -0.4], [-26, 0.2]]) b.push(`<path d="M-18 24C${tx - 20} ${20} ${tx - 26} ${-10 + r * 20} ${tx - 10} ${-20 + r * 10}" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M-18 24C${tx - 20} ${20} ${tx - 26} ${-10 + r * 20} ${tx - 10} ${-20 + r * 10}" fill="none" stroke="#fff4e8" stroke-width="6" stroke-linecap="round"/><circle cx="${tx - 10}" cy="${-20 + r * 10}" r="5" fill="#8af5cf" opacity=".85"/>`);
    b.push(shaded('M-26 34C-30 8 -18 -8 0 -8C18 -8 30 8 26 34Z', '#fff4e8', '#e8d0b8', 'M8 -12L40 -12L40 40L10 40Z', { w: 3.5, extra: '<path d="M-26 0C-16 6 -16 16 -26 22Z" fill="#e8902a"/><path d="M14 4C22 8 24 18 28 20L28 0Z" fill="#2a2440"/>' }));
    b.push(shaded('M-26 -22C-28 -34 -26 -46 -20 -50C-14 -46 -10 -40 -8 -38C-2 -40 4 -40 8 -38C12 -42 18 -48 24 -50C28 -44 28 -32 26 -22C30 -6 18 6 0 6C-18 6 -30 -6 -26 -22Z', '#fff4e8', '#e8d0b8', 'M10 -56L40 -56L40 10L14 10Z', { w: 3.5, extra: '<path d="M-28 -52L-6 -40L-12 -20L-30 -24Z" fill="#e8902a"/><path d="M28 -52L10 -40L16 -24L30 -26Z" fill="#2a2440"/>' }));
    b.push(`<path d="M-14 -24Q-9 -30 -4 -24M4 -24Q9 -30 14 -24" fill="none" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/><path d="M-2 -16l2 2 2 -2Z" fill="#ff8ab0"/><path d="M-5 -11Q-2 -8 0 -12Q2 -8 5 -11" fill="none" stroke="${OL}" stroke-width="1.8"/>`);
    b.push('<path d="M-12 -14L-26 -16M-12 -10L-26 -8M12 -14L26 -16M12 -10L26 -8" stroke="#8a84b0" stroke-width="1.6"/>', blush(-15, -14, 4), blush(15, -14, 4));
    b.push(`<path d="M-14 0L14 0" stroke="#e8283a" stroke-width="5"/><circle cx="0" cy="5" r="5" fill="#ffd25a" ${sw(2)}/><rect x="10" y="10" width="14" height="10" rx="2" fill="#ffd25a" ${sw(2)}/><text x="17" y="18.5" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="8" fill="#a05a10">¥</text>`);
  }
  b.push('</g>');
  return svg(120, 124, b.join(''));
}

/* ---------------- what is in the way ---------------- */
function blackcat() {
  return svg(120, 90, `<g transform="translate(60 52)">
  <path d="M30 6C44 4 50 -10 44 -22C42 -26 38 -24 40 -20C44 -10 38 -2 28 -2" fill="#2a2440" ${sw(3.5)}/>
  ${shaded('M-30 22C-34 0 -18 -12 4 -12C24 -12 34 0 32 22Z', '#2a2440', '#171428', 'M8 -16L40 -16L40 30L10 30Z', { hi: 'M-22 2C-16 -6 -8 -8 -2 -8C-10 -4 -14 0 -18 6Z', hiC: '#5a5480', hiA: 0.8 })}
  <path d="M-26 22L-26 32M-12 22L-12 32M8 22L8 32M22 22L22 32" ${sw(7)}/><path d="M-26 22L-26 31M-12 22L-12 31M8 22L8 31M22 22L22 31" stroke="#2a2440" stroke-width="4"/>
  ${shaded('M-46 -12C-48 -22 -46 -32 -42 -36C-38 -32 -34 -28 -32 -26C-28 -28 -22 -28 -18 -26C-14 -30 -10 -34 -6 -36C-2 -30 -2 -20 -4 -12C-2 2 -12 10 -24 10C-38 10 -48 2 -46 -12Z', '#2a2440', '#171428', '', { w: 3.5 })}
  <ellipse cx="-33" cy="-12" rx="5" ry="6" fill="#ffd23f" ${sw(2)}/><ellipse cx="-16" cy="-12" rx="5" ry="6" fill="#ffd23f" ${sw(2)}/><ellipse cx="-32" cy="-11" rx="1.8" ry="4.4" fill="${OL}"/><ellipse cx="-15" cy="-11" rx="1.8" ry="4.4" fill="${OL}"/>
  <path d="M-36 2L-14 2" stroke="#e8283a" stroke-width="4"/><circle cx="-25" cy="6" r="4" fill="#ffd25a" ${sw(1.8)}/></g>`);
}
function lion() {
  return svg(160, 110, `<g transform="translate(80 60)">
  ${shaded('M-10 -20C20 -30 60 -24 74 -4C80 10 70 26 50 28L-10 28Z', '#2aa060', '#1a6a40', 'M-10 10L80 10L80 40L-10 40Z', { w: 3.5, extra: '<path d="M0 -10C10 -14 20 -6 30 -12C40 -18 50 -8 60 -12" fill="none" stroke="#fff" stroke-width="5"/><path d="M4 6C14 2 24 10 34 4C44 -2 54 8 64 4" fill="none" stroke="#fff" stroke-width="5"/>' })}
  <path d="M20 28L20 44M50 28L50 44" ${sw(7)}/><path d="M20 28L20 43M50 28L50 43" stroke="#ffe2c8" stroke-width="4"/>
  ${shaded('M-62 -6C-66 -34 -44 -48 -22 -46C0 -44 10 -28 6 -8C4 8 -6 16 -20 18L-58 16C-66 12 -64 2 -62 -6Z', '#e8283a', '#a01a2a', 'M-20 -50L10 -50L10 20L-16 20Z', { hi: 'M-54 -20C-50 -36 -40 -42 -30 -42C-40 -36 -46 -28 -48 -16Z', hiA: 0.5 })}
  <path d="M-52 -40C-58 -54 -46 -58 -42 -46M-24 -46C-22 -60 -10 -58 -14 -44" fill="#ffd25a" ${sw(3)}/>
  <ellipse cx="-44" cy="-22" rx="8" ry="7" fill="#fff" ${sw(2.5)}/><ellipse cx="-22" cy="-24" rx="8" ry="7" fill="#fff" ${sw(2.5)}/><circle cx="-42" cy="-21" r="3.5" fill="${OL}"/><circle cx="-20" cy="-23" r="3.5" fill="${OL}"/>
  <path d="M-60 0C-50 14 -24 14 -10 2L-12 12C-26 24 -50 22 -60 10Z" fill="#fff" ${sw(3)}/><path d="M-54 4L-50 10M-44 6L-42 12M-34 6L-34 12M-24 4L-26 10" stroke="${OL}" stroke-width="2"/>
  <path d="M-36 -12C-34 -6 -28 -6 -26 -12" fill="#2a2440" ${sw(2)}/>
  <path d="M-64 -10C-74 -2 -72 12 -62 16M2 -20C12 -18 14 -6 8 0" fill="none" stroke="#ffd25a" stroke-width="6" stroke-linecap="round"/></g>`);
}
function barrier() {
  const stripes = []; for (let x = -54; x < 60; x += 16) stripes.push(`<path d="M${x} -16L${x + 8} -16L${x - 2} 0L${x - 10} 0Z" fill="${OL}"/>`);
  return svg(140, 90, `<g transform="translate(70 50)">
  <path d="M-48 0L-48 30M48 0L48 30" ${sw(6)}/><path d="M-48 0L-48 30M48 0L48 30" stroke="#d8dce8" stroke-width="3"/>
  <path d="M-58 30L-38 30M38 30L58 30" ${sw(6)}/>
  <rect x="-60" y="-16" width="120" height="16" rx="3" fill="#ffd25a" ${sw(3.5)}/>
  <g clip-path="url(#txbar)">${stripes.join('')}</g><rect x="-60" y="-16" width="120" height="16" rx="3" fill="none" ${sw(3.5)}/>
  <circle cx="-48" cy="-24" r="7" fill="#ff8a2c" ${sw(2.5)}/><circle cx="48" cy="-24" r="7" fill="#ff8a2c" ${sw(2.5)}/><circle cx="-50" cy="-26" r="2.4" fill="#fff6c0"/><circle cx="46" cy="-26" r="2.4" fill="#fff6c0"/>
  <path d="M-20 30L-12 4L-4 30Z" fill="#ff8a2c" ${sw(3)}/><path d="M-17 20L-7 20" stroke="#fff" stroke-width="3"/></g>`, `<clipPath id="txbar"><rect x="-60" y="-16" width="120" height="16" rx="3"/></clipPath>`);
}
function pumpkin() {
  return svg(100, 96, `<g transform="translate(50 52)">
  <path d="M0 -30C-2 -40 4 -46 10 -44" fill="none" stroke="#2a6a2a" stroke-width="6" stroke-linecap="round"/>
  ${shaded('M0 -30C-18 -36 -40 -24 -40 2C-40 26 -20 36 0 34C20 36 40 26 40 2C40 -24 18 -36 0 -30Z', '#ff8a2c', '#d85a10', 'M10 -40L50 -40L50 40L16 40Z', { hi: 'M-30 -10C-28 -22 -20 -28 -12 -28C-20 -20 -24 -10 -26 2Z', hiA: 0.5 })}
  <path d="M-14 -30C-22 -10 -22 16 -14 32M14 -30C22 -10 22 16 14 32" fill="none" stroke="#c84a10" stroke-width="2.6"/>
  <path d="M-22 -6L-12 -14L-6 -4Z M6 -4L12 -14L22 -6Z" fill="#ffe27a" ${sw(2)}/><path d="M-20 10L-14 6L-8 12L-2 6L4 12L10 6L16 10L12 18L-16 18Z" fill="#ffe27a" ${sw(2)}/></g>`);
}
function puddle() {
  return svg(140, 60, `<ellipse cx="70" cy="32" rx="62" ry="20" fill="#3a5a9a" ${sw(3.5)}/><ellipse cx="70" cy="30" rx="50" ry="14" fill="#5a8ad8"/><path d="M40 26C54 20 80 20 96 26" fill="none" stroke="#c6e8ff" stroke-width="3" stroke-linecap="round"/><path d="M58 34C66 31 78 31 84 34" fill="none" stroke="#c6e8ff" stroke-width="2" stroke-linecap="round"/><path d="M86 22a8 4 0 1 0 0.1 0" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/>`);
}
function skeleton() {
  return svg(90, 140, `<g transform="translate(45 74)">
  <path d="M-4 14L-12 52M4 14L12 52M-10 -14L-26 12M10 -14L26 10" ${sw(8)}/><path d="M-4 14L-12 52M4 14L12 52M-10 -14L-26 12M10 -14L26 10" stroke="#fff8ec" stroke-width="4.5"/>
  ${shaded('M-14 -20L14 -20L10 14L-10 14Z', '#fff8ec', '#d8ccb8', 'M2 -24L20 -24L20 18L4 18Z', { w: 3.5, extra: '<path d="M-10 -12L10 -12M-10 -4L10 -4M-8 4L8 4" stroke="#1c1530" stroke-width="2.4"/>' })}
  ${shaded('M-18 -38C-18 -56 -10 -62 0 -62C10 -62 18 -56 18 -38C18 -28 12 -24 0 -24C-12 -24 -18 -28 -18 -38Z', '#fff8ec', '#d8ccb8', 'M6 -66L24 -66L24 -20L8 -20Z', { w: 3.5 })}
  <ellipse cx="-7" cy="-42" rx="5" ry="6" fill="${OL}"/><ellipse cx="7" cy="-42" rx="5" ry="6" fill="${OL}"/><circle cx="-5" cy="-44" r="1.6" fill="#8af5cf"/><circle cx="9" cy="-44" r="1.6" fill="#8af5cf"/>
  <path d="M-7 -30L7 -30" stroke="${OL}" stroke-width="2"/><path d="M-3 -32L-3 -28M2 -32L2 -28" stroke="${OL}" stroke-width="1.6"/></g>`);
}

/* ---------------- the pillars of light: green where a fare waits, gold at the stop ---------------- */
function pillar(gold) {
  const c = gold ? ['#fff6c0', '#ffd25a', '#ff9a2a'] : ['#e8fff4', '#8af5cf', '#2ac8a8'];
  const [d1, f] = vg([[0, c[1], 0], [0.35, c[1], 0.65], [1, c[0], 0.95]]);
  const [d2, f2] = vg([[0, c[0], 0], [0.5, c[0], 0.8], [1, '#fff', 1]], 0, 0, 1, 0);
  return svg(100, 220, `<ellipse cx="50" cy="196" rx="46" ry="16" fill="${c[2]}" opacity=".5"/>
  <path d="M14 196L22 10L78 10L86 196Z" fill="${f}"/><path d="M38 196L44 10L56 10L62 196Z" fill="#fff" opacity=".45"/>
  <ellipse cx="50" cy="196" rx="36" ry="11" fill="none" stroke="${c[0]}" stroke-width="4"/><ellipse cx="50" cy="196" rx="14" ry="4.5" fill="${c[0]}"/>
  ${twinkle(24, 70, 7)}${twinkle(76, 120, 5)}${twinkle(64, 40, 6)}${twinkle(30, 150, 5, '#fff')}`, d1 + d2);
}

/* ---------------- a paper lantern (chochin, on a string), the moon, a candle, the lever, a button ---------------- */
function lantern(col = '#e8283a', mark = '霊') {
  const [d1, f] = rg([[0, '#fff6c0'], [0.5, col], [1, '#5a0a1a']], 0.4, 0.4, 0.7);
  const ribs = []; for (let y = -18; y <= 18; y += 7) ribs.push(`<path d="M${-22 + Math.abs(y) * 0.25} ${y}Q0 ${y + 3} ${22 - Math.abs(y) * 0.25} ${y}" fill="none" stroke="#5a0a1a" stroke-width="1.4" opacity=".6"/>`);
  return svg(60, 80, `<g transform="translate(30 42)"><path d="M0 -40L0 -30" ${sw(2)}/>
  <rect x="-10" y="-31" width="20" height="6" rx="1.5" fill="#2a2440" ${sw(2)}/><rect x="-10" y="25" width="20" height="6" rx="1.5" fill="#2a2440" ${sw(2)}/>
  <path d="M-10 -25C-28 -18 -28 18 -10 25L10 25C28 18 28 -18 10 -25Z" fill="${f}" ${sw(2.6)}/>${ribs.join('')}
  <text x="0" y="6" text-anchor="middle" font-family="serif" font-weight="900" font-size="18" fill="#2a0a10" opacity=".75">${mark}</text>
  <path d="M-16 -14C-18 -4 -18 6 -14 14" fill="none" stroke="#fff" stroke-width="2.4" opacity=".55" stroke-linecap="round"/>
  <path d="M0 31L0 38" ${sw(2)}/><path d="M-3 38L3 38L0 46Z" fill="#e8283a"/></g>`, d1);
}
function moon() {
  const [d1, f] = rg([[0, '#fffbe8'], [0.7, '#fff0b8'], [1, '#f0d070']], 0.42, 0.4, 0.6);
  return svg(120, 120, `<circle cx="60" cy="60" r="54" fill="${f}" ${sw(3)}/><circle cx="40" cy="44" r="10" fill="#f0d890" opacity=".7"/><circle cx="74" cy="78" r="14" fill="#f0d890" opacity=".6"/><circle cx="80" cy="36" r="6" fill="#f0d890" opacity=".6"/><circle cx="38" cy="82" r="5" fill="#f0d890" opacity=".6"/>`, d1);
}
function candle() {
  return svg(40, 80, `<path d="M20 4C26 14 28 20 20 28C12 20 14 14 20 4Z" fill="#ffd25a" ${sw(2)}/><path d="M20 12C22 18 22 22 20 24C18 22 18 18 20 12Z" fill="#fff6c0"/>
  <rect x="10" y="28" width="20" height="44" rx="3" fill="#fff4e8" ${sw(2.6)}/><path d="M10 34C14 38 16 34 20 38" fill="none" stroke="#e8dcd0" stroke-width="2"/><rect x="6" y="70" width="28" height="6" rx="2" fill="#c8801a" ${sw(2)}/>`);
}
function lever() {
  const [d1, f] = rg([[0, '#ffb0a0'], [0.6, '#e8283a'], [1, '#8a0a1a']], 0.35, 0.3, 0.7);
  return svg(120, 140, `<ellipse cx="60" cy="118" rx="44" ry="14" fill="#2a2440" ${sw(3)}/><path d="M56 118L56 50L64 50L64 118Z" fill="#b8bccc" ${sw(3)}/><circle cx="60" cy="40" r="26" fill="${f}" ${sw(3.5)}/><ellipse cx="52" cy="30" rx="9" ry="6" fill="#fff" opacity=".6"/>`, d1);
}
function button(c1, c2) {
  return svg(100, 100, `<ellipse cx="50" cy="62" rx="44" ry="30" fill="#2a2440" ${sw(3)}/><ellipse cx="50" cy="54" rx="38" ry="26" fill="${c2}" ${sw(3)}/><ellipse cx="50" cy="48" rx="34" ry="22" fill="${c1}" ${sw(2.5)}/><ellipse cx="38" cy="40" rx="12" ry="6" fill="#fff" opacity=".55"/>`);
}
// a taxi meter (the clock): a brass box with green digits
function meter() {
  return svg(130, 90, `<rect x="8" y="14" width="114" height="66" rx="8" fill="#2a2440" ${sw(3.5)}/><rect x="16" y="22" width="98" height="38" rx="4" fill="#0a0a14" ${sw(2.5)}/>
  <text x="65" y="52" text-anchor="middle" font-family="Courier New, monospace" font-weight="900" font-size="30" fill="#8af5cf">0:59</text>
  <rect x="40" y="2" width="50" height="14" rx="3" fill="#e8283a" ${sw(2.5)}/><text x="65" y="12.5" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="9" fill="#fff">EMPTY</text>
  <circle cx="30" cy="70" r="5" fill="#ffd25a" ${sw(2)}/><circle cx="100" cy="70" r="5" fill="#ffd25a" ${sw(2)}/><rect x="48" y="66" width="34" height="8" rx="2" fill="#5a5480"/>`);
}

window.TAXI_ART = {
  hinoko, cab, tomori, moira, fare, blackcat, lion, barrier, pumpkin, puddle, skeleton, pillar, lantern, moon, candle, lever, button, meter,
};
})();
