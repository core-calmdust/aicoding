/* ROLLER BLAZE — the printed art of the cabinet (instruction cards, marquee, side art, control panel): the cast drawn as
   flat cel illustrations, not pixels, in the colours of their sprites. Each entry returns an SVG string; cabinet.js turns
   them into images. All characters are originals of this game (claude/bitbox-roller-spec.md §2). Ink line OL, one shade
   tone, a highlight. Limbs are drawn as round-capped strokes (an ink stroke, then the colour inside it). */
(function () {
'use strict';
const OL = '#1c1030';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
// fill a shape, then lay a shade (and a highlight) clipped to it
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 'r' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.7}"/>` : ''}${opt.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
// a limb: a polyline drawn as a fat round stroke with an ink rim; sh = a thinner darker stroke along one side
const P = pts => 'M' + pts.map(p => p.join(' ')).join('L');
function limb(pts, w, fill, sh) {
  return `<path d="${P(pts)}" fill="none" ${sw(w + 8)}/><path d="${P(pts)}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
    (sh ? `<path d="${P(pts.map(([x, y]) => [x + sh[1], y + sh[2]]))}" fill="none" stroke="${sh[0]}" stroke-width="${w * 0.38}" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>` : '');
}
const eye = (x, y, rx = 7, ry = 11, c = '#2a7fd0') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x}" cy="${y + ry * 0.25}" rx="${rx * 0.72}" ry="${ry * 0.55}" fill="${c}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.4}" rx="${rx * 0.42}" ry="${ry * 0.3}" fill="#fff"/><circle cx="${x - rx * 0.35}" cy="${y + ry * 0.5}" r="${rx * 0.2}" fill="#fff" opacity=".85"/>`;
const blush = (x, y, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#ff6f9c" opacity=".5"/>`;
const SKIN = '#f8cba6', SKIN2 = '#e59c78';

/* ---------- a quad roller skate: white high-top, pink laces and toe stop, orange wheels. (x,y) = middle of the sole ---------- */
function skate(x, y, rot = 0, s = 1) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <rect x="-24" y="-3" width="48" height="8" rx="3" fill="#b9bfd6" ${sw(3.5)}/>
    ${[-15, 15].map(cx => `<circle cx="${cx}" cy="11" r="9.5" fill="#ff9a1f" ${sw(3.5)}/><circle cx="${cx}" cy="11" r="3.6" fill="#fff4c8" ${sw(2)}/><path d="M${cx - 6} ${8}a7 7 0 0 1 5 -4" stroke="#ffd27a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('')}
    ${shaded('M-20 -3C-22 -14 -20 -26 -16 -36L6 -36C6 -26 10 -20 18 -16C26 -13 28 -8 26 -3Z', '#fff', '#d9dcf0', 'M-30 -12L30 -12L30 0L-30 0Z', { w: 3.5, extra: '<path d="M-16 -36L6 -36L6 -30L-16 -30Z" fill="#ff4d6d"/>' })}
    <path d="M-2 -28l8 4M-3 -21l9 4M0 -14l7 3" stroke="#ff4d6d" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M22 -4l8 2v5l-9 -1z" fill="#ff4d6d" ${sw(2.5)}/>
  </g>`;
}
/* ---------- RIKO ---------- */
// the head (centred near 0,0, facing right), shared by the poses. mood: 'grin' | 'yell'
function rikoHead(mood = 'grin', pony = 'back') {
  const s = [];
  // ponytail streaming behind (drawn first, under the head), tied with a yellow scrunchie
  const tail = pony === 'up'
    ? 'M-34 -30C-60 -64 -92 -78 -118 -70C-100 -66 -88 -58 -82 -48C-104 -52 -122 -46 -134 -34C-110 -34 -90 -26 -78 -14C-62 -6 -44 -10 -30 -16Z'
    : 'M-38 -26C-70 -40 -104 -32 -132 -6C-112 -12 -96 -10 -86 -4C-108 2 -124 18 -130 36C-110 20 -90 16 -74 18C-86 28 -92 44 -90 58C-74 36 -54 22 -32 6Z';
  s.push(shaded(tail, '#ff7aa8', '#e0508a', pony === 'up' ? 'M-140 -40L-30 -40L-30 0L-140 0Z' : 'M-140 14L-30 4L-30 70L-140 70Z',
    { hi: pony === 'up' ? 'M-44 -34C-62 -56 -84 -66 -104 -66C-84 -60 -66 -48 -54 -30Z' : 'M-44 -22C-70 -30 -96 -26 -116 -12C-92 -20 -66 -20 -48 -12Z', hiC: '#ffc4d8', hiA: 0.9 }));
  s.push(`<path d="M-44 -34C-36 -40 -26 -36 -24 -26C-22 -16 -30 -8 -40 -12C-48 -16 -50 -28 -44 -34Z" fill="#ffd23f" ${sw(3.5)}/><path d="M-40 -30q4 6 0 12" stroke="#e0a010" stroke-width="2.4" fill="none"/>`);
  // the face
  s.push(shaded('M-36 -10C-36 -40 -12 -56 12 -56C40 -56 56 -38 56 -8C56 18 40 42 12 44C-16 44 -36 24 -36 -10Z', SKIN, SKIN2, 'M-40 10C-24 34 0 46 30 40L-40 60Z', { hi: 'M40 -20C44 -14 46 -6 44 2C42 -4 40 -12 36 -18Z', hiA: 0.5 }));
  // hair: a big 80s volume, bangs swept to the front in spikes
  s.push(shaded('M-44 -4C-52 -38 -30 -70 6 -72C38 -74 62 -54 64 -26C60 -32 54 -36 48 -36C52 -26 50 -16 46 -10C42 -20 36 -28 28 -32C30 -22 26 -14 20 -8C18 -18 12 -26 4 -30C2 -20 -4 -12 -12 -8C-14 -16 -16 -22 -18 -28C-22 -14 -26 -4 -34 4Z',
    '#ff7aa8', '#e0508a', 'M-50 -20C-40 -10 -30 0 -36 10L-60 10Z', { hi: 'M-22 -58C-6 -68 20 -68 38 -58C20 -62 0 -62 -16 -54Z', hiC: '#ffc4d8', hiA: 0.95 }));
  // headphones: the band over the hair, a red cup over the ear
  s.push(`<path d="M-14 -66C10 -82 44 -74 58 -50" fill="none" ${sw(11)}/><path d="M-14 -66C10 -82 44 -74 58 -50" fill="none" stroke="#c8ccdc" stroke-width="5" stroke-linecap="round"/>`);
  s.push(shaded('M-30 -12C-30 -26 -20 -32 -10 -30C0 -28 4 -18 4 -6C4 6 -4 14 -14 12C-24 10 -30 2 -30 -12Z', '#ff4d6d', '#c81e3a', 'M-14 2L10 -10L10 20L-30 20Z', { w: 4, hi: 'M-24 -18C-22 -24 -16 -26 -12 -26C-16 -22 -18 -18 -20 -14Z', hiA: 0.8 }));
  s.push(`<path d="M-10 -24C-18 -36 -18 -52 -12 -64" fill="none" ${sw(8)}/><path d="M-10 -24C-18 -36 -18 -52 -12 -64" fill="none" stroke="#c8ccdc" stroke-width="3" stroke-linecap="round"/>`);
  // eyes (the near one big, the far one narrower), brows, mouth
  s.push(eye(24, -6, 7.5, 12), eye(46, -6, 5.5, 11));
  s.push(`<path d="M15 -24q9 -6 18 -2M40 -25q6 -3 11 0" fill="none" ${sw(3)}/>`);
  s.push(blush(16, 14), blush(50, 12, 5));
  if (mood === 'yell') s.push(`<path d="M30 18C34 30 48 30 50 18Z" fill="#7a0f2a" ${sw(3)}/><path d="M36 26q6 3 11 -1" fill="none" stroke="#ff7a8a" stroke-width="3"/>`);
  else s.push(`<path d="M28 18C34 26 46 26 52 16C46 18 36 20 28 18Z" fill="#7a0f2a" ${sw(3)}/><path d="M32 19q8 3 16 -1" stroke="#fff" stroke-width="2.4" fill="none"/>`);
  return s.join('');
}
// the jacket: sky blue, a yellow and pink chest stripe, white zip; the torso path is given per pose
function jacket(d, shadeD) {
  return shaded(d, '#7ee8ff', '#2ec4e6', shadeD, { w: 4, extra: '<path d="M-60 -52L80 -72L80 -62L-60 -42Z" fill="#ffd23f"/><path d="M-60 -42L80 -62L80 -55L-60 -35Z" fill="#ff4d6d"/>' });
}
function riko(pose = 'skate') {
  const s = [];
  if (pose === 'skate') {   // pushing off: leaning in, back leg out behind, arms swinging
    s.push(`<g transform="translate(124 196)">`);
    // back arm (behind the body) and back leg
    s.push(limb([[-6, -66], [-38, -48], [-66, -50]], 15, '#7ee8ff', ['#2ec4e6', 0, 3]));
    s.push(`<circle cx="-70" cy="-50" r="9" fill="${SKIN}" ${sw(3.5)}/>`);
    s.push(limb([[-8, -12], [-40, 8], [-74, 4]], 17, SKIN, [SKIN2, 0, 4]));
    s.push(limb([[-60, 6], [-72, 4]], 15, '#fff'));   // sock
    s.push(`<path d="M-66 -2v14M-60 -1v14" stroke="#ff4d6d" stroke-width="3"/>`);
    s.push(skate(-98, 16, 18, 0.92));
    // shorts
    s.push(shaded('M-22 -26L20 -32L28 -4L12 2L4 -8L-4 4L-26 -2Z', '#4a2a6e', '#2c1848', 'M4 -40L40 -40L40 10L4 10Z', { w: 4 }));
    // front leg: thigh forward, knee bent, shin down; striped sock, orange knee pad
    s.push(limb([[12, -6], [38, 18], [30, 48]], 18, SKIN, [SKIN2, -4, 2]));
    s.push(`<ellipse cx="38" cy="18" rx="12" ry="11" fill="#ff9a1f" ${sw(3.5)}/><path d="M30 14q8 -4 16 2" stroke="#ffd27a" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    s.push(limb([[31, 38], [30, 50]], 16, '#fff'));
    s.push(`<path d="M22 40h17M22 46h17" stroke="#ff4d6d" stroke-width="3"/>`);
    s.push(skate(34, 72, 0, 1));
    // torso
    s.push(jacket('M-24 -80C-10 -90 16 -94 30 -84C34 -64 32 -44 22 -26L-22 -20C-28 -40 -30 -62 -24 -80Z', 'M6 -100L50 -100L50 -10L14 -10Z'));
    s.push(`<path d="M4 -88L0 -24" stroke="#fff" stroke-width="3"/><path d="M-24 -80C-10 -90 16 -94 30 -84" fill="none" ${sw(4)}/>`);
    // front arm reaching forward
    s.push(limb([[20, -76], [50, -66], [78, -76]], 15, '#7ee8ff', ['#2ec4e6', 0, 3]));
    s.push(`<path d="M64 -78l6 16" stroke="#ff4d6d" stroke-width="6"/>`);
    s.push(`<circle cx="84" cy="-78" r="9.5" fill="${SKIN}" ${sw(3.5)}/><path d="M80 -86q8 -2 12 4" stroke="${OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    s.push(`<g transform="translate(16 -130) rotate(6)">${rikoHead('grin')}</g>`);
    s.push('</g>');
    return svg(260, 330, `<g transform="translate(20 44)">${s.join('')}</g>`);
  }
  // 'air': a tucked spin off a ramp, one fist up
  s.push(`<g transform="translate(140 168)">`);
  s.push(limb([[-8, -60], [-36, -40], [-30, -14]], 15, '#7ee8ff', ['#2ec4e6', 0, 3]));
  s.push(`<circle cx="-28" cy="-10" r="9" fill="${SKIN}" ${sw(3.5)}/>`);
  // back leg tucked
  s.push(limb([[-6, -10], [-36, 10], [-20, 34]], 17, SKIN, [SKIN2, 0, 4]));
  s.push(skate(-14, 52, -24, 0.9));
  s.push(shaded('M-24 -24L22 -30L28 -2L10 4L2 -6L-6 6L-28 0Z', '#4a2a6e', '#2c1848', 'M4 -40L40 -40L40 10L4 10Z', { w: 4 }));
  // front leg: knee up high
  s.push(limb([[12, -6], [46, -14], [44, 22]], 18, SKIN, [SKIN2, -4, 2]));
  s.push(`<ellipse cx="46" cy="-12" rx="12" ry="11" fill="#ff9a1f" ${sw(3.5)}/>`);
  s.push(limb([[44, 14], [44, 24]], 16, '#fff')); s.push(`<path d="M36 16h17M36 22h17" stroke="#ff4d6d" stroke-width="3"/>`);
  s.push(skate(52, 44, -14, 1));
  s.push(jacket('M-26 -76C-12 -88 14 -92 30 -82C34 -62 32 -42 22 -24L-24 -18C-30 -38 -32 -58 -26 -76Z', 'M6 -100L50 -100L50 -10L14 -10Z'));
  s.push(`<path d="M4 -86L0 -22" stroke="#fff" stroke-width="3"/>`);
  // the fist up
  s.push(limb([[20, -76], [66, -86], [92, -122]], 15, '#7ee8ff', ['#2ec4e6', 3, 0]));
  s.push(`<path d="M80 -112l14 8" stroke="#ff4d6d" stroke-width="6"/>`);
  s.push(`<path d="M88 -142C88 -150 100 -152 106 -146C110 -138 108 -128 100 -126C92 -124 86 -132 88 -142Z" fill="${SKIN}" ${sw(3.5)}/><path d="M92 -144l12 4M91 -138l13 4" stroke="${OL}" stroke-width="2.4"/>`);
  s.push(`<g transform="translate(6 -126) rotate(-8)">${rikoHead('yell', 'up')}</g>`);
  s.push('</g>');
  return svg(290, 310, `<g transform="translate(10 60)">${s.join('')}</g>`);
}

/* ---------- the DUST DEVILS ---------- */
// PUNK: green mohawk, studded navy jacket, on a skateboard, sneering
function punk() {
  const s = [];
  s.push(`<g transform="translate(100 254)">`);
  // board
  s.push(`<path d="M-62 -8C-70 -8 -74 -14 -70 -20L-64 -14H60L66 -20C70 -14 66 -8 58 -8Z" fill="#c0702e" ${sw(3.5)}/><path d="M-58 -12H54" stroke="#e8a05a" stroke-width="2.4"/>`);
  for (const x of [-42, 38]) s.push(`<circle cx="${x}" cy="0" r="8" fill="#ffd23f" ${sw(3.2)}/><circle cx="${x}" cy="0" r="2.6" fill="${OL}"/>`);
  // legs (ripped jeans) and boots
  s.push(limb([[-6, -84], [-22, -50], [-30, -22]], 18, '#4a5ab8', ['#33408a', 4, 0]));
  s.push(limb([[12, -84], [24, -54], [24, -22]], 18, '#4a5ab8', ['#33408a', 4, 0]));
  s.push(`<path d="M18 -60h12M-24 -46h10" stroke="${SKIN}" stroke-width="4"/>`);
  for (const [x, f] of [[-34, -1], [22, 1]]) s.push(`<path d="M${x - 10} -14V-30H${x + 10}V-22C${x + 10 + f * 8} -22 ${x + 12 + f * 8} -14 ${x + 10 + f * 6} -14Z" fill="#2a2240" ${sw(3.5)}/><path d="M${x - 10} -18H${x + 12}" stroke="#ff4d6d" stroke-width="2.4"/>`);
  // torso: studded jacket over a red tee
  s.push(shaded('M-26 -148C-10 -156 16 -156 30 -148C34 -124 32 -100 26 -80L-24 -78C-30 -100 -32 -124 -26 -148Z', '#2c2a5c', '#1c1a40', 'M8 -160L40 -160L40 -70L8 -70Z', { extra: '<path d="M-6 -152L2 -80L10 -152Z" fill="#e8344e"/><path d="M-4 -124l6 -8l6 8" stroke="#fff" stroke-width="2.4" fill="none"/>' + [-20, -12, 18, 24].map((x, i) => `<circle cx="${x}" cy="${-140 + (i % 2) * 6}" r="2.6" fill="#d8dcf0"/>`).join('') }));
  // arms: one out for balance, one fist on the hip
  s.push(limb([[-20, -144], [-48, -124], [-66, -134]], 15, '#2c2a5c', ['#1c1a40', 0, 3]));
  s.push(`<circle cx="-70" cy="-136" r="9" fill="${SKIN}" ${sw(3.5)}/>`);
  s.push(limb([[24, -144], [44, -118], [30, -100]], 15, '#2c2a5c', ['#1c1a40', 0, 3]));
  s.push(`<circle cx="28" cy="-98" r="9" fill="${SKIN}" ${sw(3.5)}/>`);
  // head + mohawk
  s.push(`<path d="M-18 -206L-24 -236L-6 -214L-2 -246L10 -214L22 -240L24 -210L40 -226L34 -198Z" fill="#6cc644" ${sw(3.5)}/><path d="M-6 -214L-2 -236M10 -214L20 -232" stroke="#c8f070" stroke-width="3"/>`);
  s.push(shaded('M-24 -186C-24 -206 -8 -214 8 -214C26 -214 38 -202 38 -184C38 -166 26 -154 8 -154C-10 -154 -24 -166 -24 -186Z', SKIN, SKIN2, 'M-30 -170C-14 -152 10 -148 30 -158L-30 -140Z'));
  s.push(`<path d="M-24 -196C-26 -186 -22 -176 -16 -172L-12 -200Z" fill="#3a8a2a" ${sw(3)}/>`);
  s.push(`<path d="M8 -192l14 4M28 -190l8 0" ${sw(4)}/><circle cx="16" cy="-182" r="3.4" fill="${OL}"/><circle cx="32" cy="-182" r="3" fill="${OL}"/>`);
  s.push(`<path d="M14 -166C22 -164 30 -168 34 -172" fill="none" ${sw(3.5)}/><circle cx="-12" cy="-176" r="3" fill="#ffd23f" ${sw(1.5)}/>`);
  s.push('</g>');
  return svg(200, 274, s.join(''));
}
// BIKER: black helmet with a red stripe and a cyan visor, on a red street bike, leaning in hard
function biker() {
  const s = [];
  s.push(`<g transform="translate(150 150)">`);
  const wheel = (x) => `<circle cx="${x}" cy="0" r="30" fill="#1c1a30" ${sw(4)}/><circle cx="${x}" cy="0" r="18" fill="#9aa0b5" ${sw(3)}/><circle cx="${x}" cy="0" r="7" fill="#5d6278" ${sw(2.5)}/>${[0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2; return `<path d="M${x + Math.cos(a) * 7} ${Math.sin(a) * 7}L${x + Math.cos(a) * 17} ${Math.sin(a) * 17}" stroke="#5d6278" stroke-width="3"/>`; }).join('')}`;
  s.push(wheel(-84), wheel(84));
  // the frame, exhaust, tank, fairing
  s.push(`<path d="M-84 0L-30 -30L40 -26L84 0" fill="none" ${sw(9)}/><path d="M-84 0L-30 -30L40 -26L84 0" fill="none" stroke="#9aa0b5" stroke-width="4" stroke-linecap="round"/>`);
  s.push(`<path d="M-70 -14L-20 -14L-14 -6L-76 -6Z" fill="#c8ccdc" ${sw(3)}/><ellipse cx="-80" cy="-10" rx="6" ry="5" fill="#2a2240" ${sw(2.5)}/>`);
  s.push(shaded('M-40 -34C-30 -54 10 -60 40 -50L84 -36C90 -26 86 -16 76 -14L30 -18L-36 -18C-46 -22 -46 -28 -40 -34Z', '#ff4d6d', '#c81e3a', 'M-50 -26L90 -26L90 -10L-50 -10Z', { hi: 'M-24 -44C-8 -52 16 -54 34 -50C14 -48 -6 -46 -20 -40Z', hiA: 0.8, extra: '<path d="M40 -46L84 -34" stroke="#fff" stroke-width="5"/><text x="-12" y="-26" font-family="sans-serif" font-weight="900" font-size="14" fill="#fff">DD</text>' }));
  s.push(`<path d="M60 -52L80 -64" ${sw(5)}/><path d="M74 -40L88 -38" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>`);
  // rider: leathers, knees out, crouched over the tank
  s.push(limb([[-28, -66], [10, -46], [-2, -22]], 17, '#2c2a5c', ['#1c1a40', 0, 4]));
  s.push(`<path d="M-14 -24h22v10h-26z" fill="#1a1428" ${sw(3)}/>`);
  s.push(shaded('M-56 -80C-40 -104 0 -112 28 -96C34 -84 26 -72 14 -66L-34 -58C-50 -60 -60 -68 -56 -80Z', '#2c2a5c', '#1c1a40', 'M-60 -70L40 -80L40 -50L-60 -50Z', { extra: '<path d="M-40 -96L20 -100" stroke="#ff4d6d" stroke-width="5"/>' }));
  s.push(limb([[16, -98], [40, -82], [60, -66]], 14, '#2c2a5c', ['#1c1a40', 0, 3]));
  s.push(`<path d="M54 -72h14v12h-14z" fill="#1a1428" ${sw(3)}/>`);
  // helmet
  s.push(shaded('M10 -112C10 -136 30 -150 52 -146C72 -142 82 -126 78 -106C76 -96 66 -92 54 -92L20 -94C12 -96 10 -104 10 -112Z', '#2a2240', '#15102a', 'M-10 -110L90 -96L90 -80L-10 -80Z', { hi: 'M22 -132C30 -142 44 -146 56 -142C44 -140 32 -134 26 -126Z', hiA: 0.5, extra: '<path d="M14 -128C30 -146 58 -150 76 -132L72 -124C56 -140 32 -138 18 -120Z" fill="#ff4d6d"/>' }));
  s.push(`<path d="M44 -124C58 -128 72 -124 80 -114L78 -102C66 -104 54 -106 44 -110Z" fill="#7ee8ff" ${sw(3.5)}/><path d="M52 -120l18 2" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
  // speed streaks
  s.push(`<path d="M-140 -60H-100M-150 -40H-108M-136 -20H-112" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`);
  s.push('</g>');
  return svg(280, 190, s.join(''));
}
// BULL: a cream bulldog in a spiked red collar, mid-charge
function bull() {
  const s = [];
  s.push(`<g transform="translate(112 120)">`);
  for (const [x, y, r] of [[-46, 30, 0], [-30, 32, 10], [36, 30, -14], [52, 30, 8]]) s.push(`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-8 -26V2H10V-6H4V-26Z" fill="#efe3c2" ${sw(3.5)}/></g>`);
  s.push(shaded('M-62 -14C-66 -40 -40 -54 -6 -52C30 -50 58 -42 64 -18C68 2 56 16 30 18L-40 18C-60 16 -62 4 -62 -14Z', '#efe3c2', '#cdbb90', 'M-70 0L70 4L70 30L-70 30Z', { hi: 'M-44 -40C-30 -48 -10 -50 6 -48C-12 -44 -30 -40 -40 -32Z', hiA: 0.8, extra: '<ellipse cx="-20" cy="-26" rx="14" ry="10" fill="#c8a070" opacity=".7"/>' }));
  s.push(`<path d="M-62 -26C-74 -34 -78 -44 -72 -48" fill="none" ${sw(8)}/><path d="M-62 -26C-74 -34 -78 -44 -72 -48" fill="none" stroke="#efe3c2" stroke-width="3" stroke-linecap="round"/>`);
  // head: big jowls, underbite with two fangs, tongue
  s.push(shaded('M34 -56C40 -80 70 -88 92 -76C110 -66 112 -40 100 -22C90 -8 64 -6 46 -14C34 -22 30 -40 34 -56Z', '#efe3c2', '#cdbb90', 'M30 -30C50 -14 90 -10 110 -30L110 0L30 0Z'));
  s.push(`<path d="M48 -76C42 -90 50 -98 58 -92C60 -86 58 -80 54 -74Z" fill="#c8a070" ${sw(3)}/>`);
  s.push(`<path d="M60 -30C70 -18 92 -18 102 -30C98 -10 66 -8 60 -30Z" fill="#7a0f2a" ${sw(3)}/><path d="M74 -22C76 -12 86 -12 88 -22Z" fill="#ff6f9c" ${sw(2)}/><path d="M66 -30l3 -8l3 8M92 -30l3 -8l3 8" fill="#fff" ${sw(2)}/>`);
  s.push(`<ellipse cx="102" cy="-56" rx="9" ry="7" fill="${OL}"/><circle cx="99" cy="-58" r="2.4" fill="#fff"/>`);
  s.push(`<path d="M66 -66l18 6" ${sw(5)}/><circle cx="80" cy="-54" r="5" fill="${OL}"/><circle cx="81" cy="-56" r="1.6" fill="#fff"/>`);
  s.push(`<path d="M38 -54C46 -38 50 -26 46 -14" fill="none" stroke="#e8344e" stroke-width="12" stroke-linecap="round"/><path d="M38 -54C46 -38 50 -26 46 -14" fill="none" ${sw(3)} opacity=".6"/>` + [-48, -38, -28, -18].map((y, i) => `<path d="M${44 + i * 2} ${y}l-8 -3l3 8z" fill="#d8dcf0" ${sw(1.5)}/>`).join(''));
  // dust clouds behind
  s.push(`<g fill="#fff" opacity=".85" ${sw(3)}><circle cx="-84" cy="34" r="10"/><circle cx="-98" cy="28" r="7"/><circle cx="-72" cy="40" r="6"/></g>`);
  s.push('</g>');
  return svg(230, 170, s.join(''));
}
// POT: the man in the window upstairs with a flowerpot over his head
function potman() {
  const s = [];
  // the window frame
  s.push(`<rect x="10" y="60" width="180" height="140" rx="6" fill="#3d3a7a" ${sw(4)}/><rect x="22" y="72" width="156" height="118" fill="#ffd27a"/><path d="M22 72H178V190H22Z" fill="none" ${sw(3)}/>`);
  s.push(`<path d="M22 72L60 72L30 190L22 190Z" fill="#fff" opacity=".25"/>`);
  // the man: vest over a purple shirt, bald spot, a moustache, angry
  s.push(shaded('M44 190C44 150 66 132 100 132C134 132 156 150 156 190Z', '#b07ae0', '#6b2a7a', 'M100 130L170 130L170 200L100 200Z', { extra: '<path d="M80 136L100 190L120 136" fill="#fff" opacity=".5"/>' }));
  s.push(shaded('M70 98C70 78 82 66 100 66C118 66 130 78 130 98C130 120 118 134 100 134C82 134 70 120 70 98Z', SKIN, SKIN2, 'M70 110C80 130 120 134 132 116L132 140L70 140Z', { hi: 'M84 72C92 66 104 66 112 70C102 70 92 72 86 78Z', hiA: 0.8 }));
  s.push(`<path d="M68 96C66 82 70 74 76 72C76 82 74 90 74 100Z" fill="#5d4a3a" ${sw(3)}/><path d="M132 96C134 82 130 74 124 72C124 82 126 90 126 100Z" fill="#5d4a3a" ${sw(3)}/>`);
  s.push(`<path d="M84 92l12 4M116 92l-12 4" ${sw(4)}/><circle cx="90" cy="102" r="3.6" fill="${OL}"/><circle cx="110" cy="102" r="3.6" fill="${OL}"/>`);
  s.push(`<path d="M84 118C90 110 110 110 116 118C110 114 90 114 84 118Z" fill="#5d4a3a" ${sw(3)}/>`);
  // arms up, holding the pot over his head
  s.push(limb([[56, 160], [44, 110], [66, 50]], 16, '#b07ae0', ['#6b2a7a', 3, 0]));
  s.push(limb([[144, 160], [156, 110], [134, 50]], 16, '#b07ae0', ['#6b2a7a', -3, 0]));
  s.push(`<path d="M62 54C54 30 146 30 138 54L128 6H72Z" fill="none"/>`);
  s.push(shaded('M66 52L74 10H126L134 52Z', '#e07a3a', '#b0521e', 'M104 0L140 0L140 60L104 60Z', { extra: '<path d="M60 10H140V20H60Z" fill="#c8642a"/>' }));
  s.push(`<rect x="64" y="4" width="72" height="14" rx="3" fill="#e8884a" ${sw(3.5)}/>`);
  s.push(`<path d="M100 4C96 -14 80 -22 70 -18C78 -10 88 -6 98 2Z" fill="#6cc644" ${sw(3)}/><path d="M100 4C104 -18 120 -26 132 -20C122 -12 112 -4 102 4Z" fill="#45a838" ${sw(3)}/><circle cx="100" cy="-6" r="8" fill="#ff4d6d" ${sw(3)}/><circle cx="100" cy="-6" r="3" fill="#ffd23f"/>`);
  s.push(`<circle cx="60" cy="52" r="9" fill="${SKIN}" ${sw(3)}/><circle cx="140" cy="52" r="9" fill="${SKIN}" ${sw(3)}/>`);
  // the window box (sill)
  s.push(`<rect x="0" y="196" width="200" height="18" rx="3" fill="#8a91e0" ${sw(4)}/>`);
  return svg(200, 244, `<g transform="translate(0 24)">${s.join('')}</g>`);
}
// BARON: the gang's boss — pompadour, shades, a long coat with a fur collar, on a chromed three-wheeler with a flag
function baron() {
  const s = [];
  s.push(`<g transform="translate(190 384)">`);
  const wheel = (x, r) => `<circle cx="${x}" cy="${-r}" r="${r}" fill="#1c1a30" ${sw(5)}/><circle cx="${x}" cy="${-r}" r="${r * 0.62}" fill="#c8ccdc" ${sw(3.5)}/><circle cx="${x}" cy="${-r}" r="${r * 0.28}" fill="#ffd23f" ${sw(3)}/>` + [0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * Math.PI * 2; return `<path d="M${x + Math.cos(a) * r * 0.28} ${-r + Math.sin(a) * r * 0.28}L${x + Math.cos(a) * r * 0.6} ${-r + Math.sin(a) * r * 0.6}" stroke="#8a91a8" stroke-width="4"/>`; }).join('') + `<path d="M${x - r * 0.5} ${-r * 1.5}a${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.6} -${r * 0.2}" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`;
  // flag on a pole off the back
  s.push(`<path d="M-140 -90L-176 -200" ${sw(6)}/><path d="M-140 -90L-176 -200" stroke="#c8ccdc" stroke-width="2.4"/>`);
  s.push(`<path d="M-176 -200C-150 -210 -124 -190 -100 -200L-110 -164C-132 -156 -152 -172 -164 -166Z" fill="#ff4d6d" ${sw(4)}/><text x="-160" y="-176" font-family="sans-serif" font-weight="900" font-size="20" fill="#fff" transform="rotate(-8 -140 -180)">DD</text>`);
  s.push(wheel(-110, 54), wheel(-46, 54), wheel(124, 40));
  // body: a long red tank, chrome pipes, a fork out front
  s.push(`<path d="M84 -100L124 -40" ${sw(12)}/><path d="M84 -100L124 -40" stroke="#c8ccdc" stroke-width="5" stroke-linecap="round"/>`);
  s.push(shaded('M-150 -108C-150 -130 -120 -138 -80 -136L40 -132C70 -130 96 -120 102 -100C104 -86 92 -78 76 -78L-130 -76C-146 -78 -152 -92 -150 -108Z', '#e8344e', '#a8182e', 'M-160 -96L110 -92L110 -60L-160 -60Z', { hi: 'M-120 -126C-80 -132 0 -132 50 -126C0 -124 -80 -122 -116 -118Z', hiA: 0.7, extra: '<path d="M-150 -104L102 -102L102 -96L-150 -98Z" fill="#ffd23f"/>' }));
  s.push(`<path d="M-120 -70C-80 -64 -30 -64 20 -70" fill="none" ${sw(12)}/><path d="M-120 -70C-80 -64 -30 -64 20 -70" fill="none" stroke="#d8dcf0" stroke-width="6" stroke-linecap="round"/><ellipse cx="22" cy="-70" rx="8" ry="7" fill="#2a2240" ${sw(3)}/>`);
  s.push(`<path d="M80 -140L110 -164" ${sw(7)}/><circle cx="104" cy="-108" r="12" fill="#ffd23f" ${sw(4)}/><circle cx="101" cy="-111" r="4" fill="#fff"/>`);
  // Baron: boots, coat, fur collar, crossed arms are too calm — one fist raised
  s.push(limb([[-34, -150], [10, -136], [12, -100]], 20, '#2c2a5c', ['#1c1a40', 0, 5]));
  s.push(`<path d="M-2 -104h30v14h-34z" fill="#1a1428" ${sw(3.5)}/>`);
  s.push(shaded('M-74 -226C-56 -246 -10 -250 12 -232C20 -206 18 -170 8 -146L-72 -140C-82 -170 -84 -204 -74 -226Z', '#2c2a5c', '#1c1a40', 'M-10 -250L30 -250L30 -130L-10 -130Z', { extra: '<path d="M-36 -238L-30 -146" stroke="#ffd23f" stroke-width="4"/>' + [-210, -190, -170].map(y => `<circle cx="-26" cy="${y}" r="3.4" fill="#ffd23f"/>`).join('') }));
  s.push(`<path d="M-80 -232C-70 -246 -50 -252 -34 -248C-20 -254 0 -250 14 -238C8 -226 -6 -222 -20 -226C-36 -220 -60 -220 -80 -232Z" fill="#f4efe0" ${sw(3.5)}/>`);
  s.push(limb([[4, -226], [40, -232], [62, -272]], 18, '#2c2a5c', ['#1c1a40', 3, 0]));
  s.push(`<path d="M52 -296C52 -306 68 -308 74 -300C78 -290 74 -278 64 -276C56 -276 50 -286 52 -296Z" fill="${SKIN}" ${sw(3.5)}/><path d="M56 -298l14 4M55 -290l15 4" stroke="${OL}" stroke-width="2.6"/>`);
  s.push(limb([[-70, -222], [-86, -186], [-60, -160]], 18, '#2c2a5c', ['#1c1a40', 0, 3]));
  s.push(`<circle cx="-56" cy="-158" r="10" fill="${SKIN}" ${sw(3.5)}/>`);
  // head: square jaw, shades, a towering black pompadour
  s.push(shaded('M-54 -282C-54 -306 -36 -318 -14 -318C10 -318 24 -304 24 -282C24 -262 14 -246 -14 -244C-40 -244 -54 -260 -54 -282Z', SKIN, SKIN2, 'M-60 -266C-40 -246 0 -240 30 -258L30 -230L-60 -230Z'));
  s.push(`<path d="M-58 -290C-72 -330 -52 -370 -6 -372C30 -374 62 -358 70 -328C58 -338 42 -338 32 -330C38 -318 32 -304 24 -294C10 -308 -14 -312 -36 -304C-46 -300 -54 -296 -58 -290Z" fill="#1a1428" ${sw(4)}/><path d="M-44 -334C-28 -358 10 -362 40 -350M-50 -312C-40 -330 -18 -338 6 -336" stroke="#5b5fb5" stroke-width="5" fill="none" stroke-linecap="round"/>`);
  s.push(`<path d="M-36 -290H22L18 -276C10 -268 -4 -268 -8 -278C-12 -268 -30 -268 -34 -276Z" fill="${OL}"/><path d="M-30 -286l10 0M0 -286l10 0" stroke="#7ee8ff" stroke-width="3.4" stroke-linecap="round"/>`);
  s.push(`<path d="M-24 -258C-14 -252 4 -252 12 -260" fill="none" ${sw(4)}/><path d="M-6 -256l4 6l4 -6" fill="#fff" ${sw(1.5)}/>`);
  s.push('</g>');
  return svg(372, 392, s.join(''));
}

/* ---------- things ---------- */
// the pink cassette (100 points; 50 for a life)
function tape(c = '#ff4d6d', c2 = '#c81e3a') {
  return svg(150, 100, shaded('M10 12C10 8 14 4 18 4H132C136 4 140 8 140 12V88C140 92 136 96 132 96H18C14 96 10 92 10 88Z', c, c2, 'M10 70L140 70L140 100L10 100Z',
    { w: 5, extra: `<rect x="24" y="16" width="102" height="30" rx="4" fill="#fff4dc"/><path d="M30 26H120M30 36H96" stroke="${c}" stroke-width="3.5"/><rect x="42" y="50" width="66" height="22" rx="11" fill="#2a2240"/>${[56, 94].map(x => `<circle cx="${x}" cy="61" r="8" fill="#fff"/><circle cx="${x}" cy="61" r="3" fill="#2a2240"/>`).join('')}<path d="M36 96L44 78H106L114 96Z" fill="#2a2240" opacity=".3"/><path d="M18 10L50 10" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round"/>` }));
}
function cone() {
  return svg(100, 120, `<path d="M6 104H94L90 116H10Z" fill="#ff7a1e" ${sw(4)}/>${shaded('M36 10C40 4 60 4 64 10L84 104H16Z', '#ff9a1f', '#d9561c', 'M54 0L100 0L100 110L54 110Z', { w: 4, extra: '<path d="M28 44H72L76 62H24Z M20 80H80L82 92H18Z" fill="#fff"/>' })}`);
}
function barrier() {
  return svg(200, 110, `<path d="M40 40V104M160 40V104" ${sw(12)}/><path d="M40 40V104M160 40V104" stroke="#c8ccdc" stroke-width="5"/><path d="M24 104H56M144 104H176" ${sw(9)}/>` +
    shaded('M6 16H194V48H6Z', '#fff', '#d8dcf0', 'M6 40H194V48H6Z', { w: 4, extra: [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${-10 + i * 32} 48L${10 + i * 32} 16H${26 + i * 32}L${6 + i * 32} 48Z" fill="#ff9a1f"/>`).join('') }) +
    `<circle cx="20" cy="10" r="7" fill="#ffd23f" ${sw(3)}/><circle cx="180" cy="10" r="7" fill="#ffd23f" ${sw(3)}/>`);
}
function helmet() {
  return svg(120, 90, shaded('M10 74C8 36 34 10 64 10C94 10 114 34 112 66L112 74Z', '#ff4d6d', '#c81e3a', 'M64 50L120 40L120 80L64 80Z', { w: 4.5, hi: 'M24 46C30 28 44 18 60 18C46 24 34 34 30 50Z', hiA: 0.8, extra: '<path d="M40 14L44 74M64 10V74M86 14L84 74" stroke="#fff" stroke-width="5" opacity=".85"/>' }) + `<path d="M4 74H116V84H4Z" fill="#2a2240" ${sw(4)}/>`);
}
function juice() {
  return svg(80, 130, shaded('M12 24C12 18 16 14 22 14H58C64 14 68 18 68 24V112C68 118 64 122 58 122H22C16 122 12 118 12 112Z', '#7ee8ff', '#2ec4e6', 'M44 10L80 10L80 130L44 130Z', { w: 4.5, extra: '<path d="M12 50H68V86H12Z" fill="#ffd23f"/><path d="M22 60q18 -8 36 0q-18 22 -36 0Z" fill="#ff9a1f"/><path d="M20 22V110" stroke="#fff" stroke-width="5" opacity=".7"/>' }) + `<path d="M22 14V6H58V14" fill="#c8ccdc" ${sw(4)}/>`);
}
function heart() {
  return svg(100, 90, shaded('M50 84C30 68 6 50 6 28C6 14 18 4 30 4C40 4 46 10 50 18C54 10 60 4 70 4C82 4 94 14 94 28C94 50 70 68 50 84Z', '#ff4d6d', '#c81e3a', 'M60 40L100 30L100 90L60 90Z', { w: 5, hi: 'M18 24C18 16 24 12 30 12C26 16 24 20 24 28Z', hiA: 0.9 }));
}
function drum() {
  return svg(100, 120, shaded('M12 16C12 8 88 8 88 16V104C88 112 12 112 12 104Z', '#e8344e', '#a8182e', 'M60 0L100 0L100 120L60 120Z', { w: 4.5, extra: '<path d="M12 40H88M12 76H88" stroke="#7a0f2a" stroke-width="6"/><path d="M24 20V100" stroke="#fff" stroke-width="5" opacity=".5"/>' }) + `<ellipse cx="50" cy="16" rx="38" ry="8" fill="#ff6f80" ${sw(4)}/>`);
}
// a lever (ball top) and a button, as drawn on the "how to play" diagram
function lever() {
  return svg(100, 130, `<ellipse cx="50" cy="112" rx="40" ry="12" fill="#1a1530" ${sw(3)}/><ellipse cx="50" cy="108" rx="22" ry="7" fill="#3a3560" ${sw(2.5)}/>
    <rect x="45" y="52" width="10" height="56" fill="#c8ccdc" ${sw(3)}/><rect x="47" y="54" width="3" height="52" fill="#fff" opacity=".7"/>
    ${shaded('M50 12C66 12 76 24 76 38C76 52 66 62 50 62C34 62 24 52 24 38C24 24 34 12 50 12Z', '#ff3b5c', '#c81e3a', 'M56 0L90 0L90 70L40 70Z', { hi: 'M32 32C34 24 40 18 48 18C42 22 38 28 38 34Z', hiA: 0.9 })}`);
}
function button(c, c2) {
  return svg(100, 70, `<ellipse cx="50" cy="44" rx="44" ry="20" fill="#1a1530" ${sw(3)}/><path d="M14 36V42C14 52 30 60 50 60C70 60 86 52 86 42V36" fill="${c2}" ${sw(3)}/><ellipse cx="50" cy="34" rx="36" ry="16" fill="${c}" ${sw(3)}/><ellipse cx="42" cy="30" rx="16" ry="6" fill="#fff" opacity=".55"/>`);
}

// the GOAL flag on its pole
function flag() {
  return svg(110, 150, `<path d="M20 10V140" ${sw(9)}/><path d="M20 10V140" stroke="#c8ccdc" stroke-width="4"/><circle cx="20" cy="10" r="8" fill="#ffd23f" ${sw(3)}/>` +
    shaded('M24 18C50 8 74 30 102 20L96 74C70 84 48 62 24 72Z', '#ff4d6d', '#c81e3a', 'M60 60L110 50L110 90L60 90Z', { w: 4, extra: '<text x="34" y="56" font-family="sans-serif" font-weight="900" font-size="22" fill="#fff" transform="rotate(-6 60 46)">GOAL</text>' }) +
    `<path d="M6 140H34" ${sw(8)}/>`);
}
// a grind rail on two posts, sparks flying off it
function rail() {
  return svg(200, 110, `<path d="M40 40V104M160 40V104" ${sw(10)}/><path d="M40 40V104M160 40V104" stroke="#8a91e0" stroke-width="4"/>` +
    `<path d="M8 40H192" ${sw(16)}/><path d="M8 40H192" stroke="#d8dcf0" stroke-width="8" stroke-linecap="round"/><path d="M14 37H186" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` +
    [[110, 30, -40], [120, 26, -70], [100, 28, -20], [126, 34, -100]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0L22 0" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>`).join('') +
    `<circle cx="112" cy="32" r="7" fill="#fff27a"/>`);
}

window.ROLLER_ART = { OL, riko, punk, biker, bull, potman, baron, tape, cone, barrier, helmet, juice, heart, drum, lever, button, flag, rail };
})();
