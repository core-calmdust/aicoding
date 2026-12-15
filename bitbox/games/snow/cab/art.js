/* SNOWBALL FRONT — the printed art of the cabinet (instruction cards, marquee, side art, control panel): the cast as flat
   cel illustrations in the colours of their sprites. Each entry returns an SVG string; cabinet.js turns them into images.
   All characters are originals of this game (claude/bitbox-snow-spec.md §2). Ink line OL, one shade tone, a highlight;
   snow is white with a cold blue shade. */
(function () {
'use strict';
const OL = '#151a3a';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 's' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.7}"/>` : ''}${opt.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
const P = pts => 'M' + pts.map(p => p.join(' ')).join('L');
function limb(pts, w, fill, sh) {
  return `<path d="${P(pts)}" fill="none" ${sw(w + 8)}/><path d="${P(pts)}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
    (sh ? `<path d="${P(pts.map(([x, y]) => [x + sh[1], y + sh[2]]))}" fill="none" stroke="${sh[0]}" stroke-width="${w * 0.38}" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>` : '');
}
const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
// a ball of snow: white, a cold blue crescent of shade low right, a bright spot high left
function snowball(cx, cy, r, o = {}) {
  return shaded(ell(cx, cy, r, r * (o.sq || 1)), '#fbfdff', o.shade || '#c6d4f0', ell(cx + r * 0.35, cy + r * 0.38, r * 1.05, r * 0.95), { w: o.w || 4, hi: ell(cx - r * 0.38, cy - r * 0.42, r * 0.28, r * 0.18), hiA: 0.95 });
}
const eye = (x, y, rx = 7, ry = 11, c = '#3a6ad8') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x}" cy="${y + ry * 0.25}" rx="${rx * 0.72}" ry="${ry * 0.55}" fill="${c}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.4}" rx="${rx * 0.42}" ry="${ry * 0.3}" fill="#fff"/><circle cx="${x - rx * 0.35}" cy="${y + ry * 0.5}" r="${rx * 0.2}" fill="#fff" opacity=".85"/>`;
const blush = (x, y, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#ff6f9c" opacity=".55"/>`;
const coal = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#22232e"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.3}" fill="#6a6f88"/>`;
const carrot = (x, y, len, ang = 0) => `<g transform="translate(${x} ${y}) rotate(${ang})"><path d="M0 -5L${len} 0L0 5Z" fill="#ff8a1f" ${sw(3)}/><path d="M${len * 0.3} -2l2 4M${len * 0.55} -1l1.5 3" stroke="#c85a00" stroke-width="1.6"/></g>`;
const twig = (pts, w = 5) => `<path d="${P(pts)}" fill="none" ${sw(w + 5)}/><path d="${P(pts)}" fill="none" stroke="#7a4a26" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const SKIN = '#f8cfae', SKIN2 = '#e8a07c';
const RED = '#e2343f', RED2 = '#a8182a', YEL = '#ffc42e', YEL2 = '#e0921a', BLUE = '#3b6fe0', BLUE2 = '#2448a8', HAIR = '#6a3a22', HAIR2 = '#4a2414';

/* ---------- MITTEN ---------- */
// the head, facing the viewer a little to the right: round face, chestnut hair in two bunches, the yellow knit hat with
// its white pompom, big eyes. mood: 'smile' | 'shout' | 'wink'
function mittenHead(mood = 'smile') {
  const s = [];
  // hair bunches either side (under the hat)
  s.push(shaded('M-46 -6C-66 4 -70 34 -58 52C-50 40 -42 30 -36 20Z', HAIR, HAIR2, 'M-70 30L-30 30L-30 60L-70 60Z'));
  s.push(shaded('M44 -6C64 4 68 34 56 52C48 40 40 30 34 20Z', HAIR, HAIR2, 'M30 30L70 30L70 60L30 60Z'));
  // the face
  s.push(shaded('M-40 -6C-40 -36 -20 -48 0 -48C22 -48 42 -36 42 -6C42 22 24 40 0 40C-22 40 -40 22 -40 -6Z', SKIN, SKIN2, 'M-44 14C-30 36 0 46 30 40L-44 60Z', { hi: 'M26 -26C32 -20 34 -12 34 -4C30 -10 28 -18 24 -22Z', hiA: 0.5 }));
  // fringe
  s.push(shaded('M-40 -12C-40 -34 -22 -46 0 -46C22 -46 42 -34 42 -12C34 -20 26 -24 18 -24C16 -16 12 -12 6 -10C4 -18 0 -22 -6 -24C-10 -16 -18 -12 -26 -12C-30 -14 -36 -14 -40 -12Z', HAIR, HAIR2, 'M-44 -20L44 -20L44 -6L-44 -6Z', { hi: 'M-20 -38C-6 -42 10 -42 24 -36C10 -38 -6 -38 -18 -34Z', hiC: '#a8683e', hiA: 0.9 }));
  // the knit hat: a dome with ribbed band, a pompom
  s.push(shaded('M-48 -16C-50 -56 -26 -78 2 -78C30 -78 52 -56 50 -16Z', YEL, YEL2, 'M14 -80L60 -80L60 -10L24 -10Z', { hi: 'M-30 -50C-24 -64 -12 -70 0 -72C-10 -66 -18 -58 -22 -48Z', hiC: '#fff2a8', hiA: 0.9,
    extra: [-36, -24, -12, 0, 12, 24, 36].map(x => `<path d="M${x} -76C${x - 2} -60 ${x - 2} -40 ${x} -18" stroke="${YEL2}" stroke-width="2.4" fill="none" opacity=".6"/>`).join('') }));
  s.push(shaded('M-52 -22C-52 -14 -50 -8 -46 -6L48 -6C52 -8 54 -14 54 -22C30 -26 -28 -26 -52 -22Z', '#ffd863', YEL2, 'M-60 -14L60 -14L60 0L-60 0Z', { extra: [-44, -34, -24, -14, -4, 6, 16, 26, 36, 46].map(x => `<path d="M${x} -24v18" stroke="${YEL2}" stroke-width="2.2"/>`).join('') }));
  s.push(snowball(4, -88, 16));
  // eyes, brows, mouth, cheeks
  if (mood === 'wink') s.push(`<path d="M-24 -4q8 -6 16 0" fill="none" ${sw(4)}/>`); else s.push(eye(-16, -4, 8, 12));
  s.push(eye(18, -4, 8, 12));
  s.push(`<path d="M-26 -22q9 -5 18 -1M10 -23q9 -4 18 1" fill="none" ${sw(3)}/>`);
  s.push(blush(-26, 14), blush(28, 14));
  if (mood === 'shout') s.push(`<path d="M-8 18C-6 32 10 32 12 18Z" fill="#7a0f2a" ${sw(3)}/><path d="M-3 26q5 3 10 -1" fill="none" stroke="#ff7a8a" stroke-width="3"/>`);
  else s.push(`<path d="M-8 18C-4 26 8 26 12 18C6 20 -2 20 -8 18Z" fill="#7a0f2a" ${sw(3)}/><path d="M-4 19q6 3 12 -1" stroke="#fff" stroke-width="2.2" fill="none"/>`);
  return s.join('');
}
// the coat: red, double row of gold buttons, white fur trim at the hem; the yellow scarf with a tail
function coat(d, shadeD) {
  return shaded(d, RED, RED2, shadeD, { w: 4, hi: 'M-30 -40C-26 -60 -18 -70 -8 -74C-16 -62 -20 -50 -22 -38Z', hiC: '#ff8a8a', hiA: 0.6 });
}
function mitten(pose = 'throw') {
  const s = [];
  if (pose === 'throw') {
    // winding up: leaning back, the right arm (her right, our left) up behind her head with a snowball; the left pointing at the target
    s.push(`<g transform="translate(150 262)">`);
    // boots and legs (tights) under the coat
    s.push(limb([[-14, -54], [-26, -16], [-34, -4]], 15, '#4a3a8a', ['#2e2460', 3, 0]));
    s.push(limb([[14, -54], [26, -14], [34, -2]], 15, '#4a3a8a', ['#2e2460', 3, 0]));
    s.push(shaded('M-52 0C-52 -14 -40 -20 -28 -20C-18 -20 -14 -12 -14 -4C-14 4 -22 8 -34 8C-44 8 -52 6 -52 0Z', '#7a4a26', '#4a2a14', 'M-60 0L0 0L0 12L-60 12Z'));
    s.push(shaded('M16 -2C16 -12 24 -20 36 -20C48 -20 58 -12 58 -2C58 6 50 8 38 8C26 8 16 6 16 -2Z', '#7a4a26', '#4a2a14', 'M10 0L60 0L60 12L10 12Z'));
    // the throwing arm behind (drawn first)
    s.push(limb([[-28, -132], [-62, -150], [-72, -186]], 19, RED, [RED2, 3, 2]));
    s.push(shaded(circ(-74, -194, 15), BLUE, BLUE2, circ(-68, -188, 14)));
    s.push(snowball(-78, -222, 22));
    // the coat (A-line, swinging)
    s.push(coat('M-36 -152C-52 -110 -66 -78 -70 -52C-40 -40 40 -40 72 -54C64 -80 52 -112 34 -152C14 -162 -16 -162 -36 -152Z', 'M20 -156L80 -156L80 -40L30 -40C40 -80 34 -120 20 -156Z'));
    s.push(`<path d="M-70 -52C-40 -38 40 -38 72 -54" fill="none" ${sw(16)}/><path d="M-70 -52C-40 -38 40 -38 72 -54" fill="none" stroke="#fbfdff" stroke-width="10" stroke-linecap="round"/>`);
    for (const y of [-128, -106, -84]) s.push(`<circle cx="-10" cy="${y}" r="4.5" fill="${YEL}" ${sw(2.5)}/><circle cx="12" cy="${y}" r="4.5" fill="${YEL}" ${sw(2.5)}/>`);
    // the pointing arm in front
    s.push(limb([[28, -136], [62, -132], [96, -142]], 19, RED, [RED2, 2, 3]));
    s.push(shaded(circ(104, -144, 15), BLUE, BLUE2, circ(110, -138, 14)));
    // scarf, the tail flying back
    s.push(shaded('M-34 -158C-20 -146 20 -146 36 -158C34 -170 -32 -172 -34 -158Z', YEL, YEL2, 'M-40 -156L40 -156L40 -146L-40 -146Z'));
    s.push(shaded('M-26 -156C-44 -150 -62 -156 -78 -146C-70 -160 -60 -168 -40 -170Z', YEL, YEL2, 'M-80 -150L-30 -150L-30 -140L-80 -140Z', { extra: '<path d="M-74 -150l-6 6M-66 -152l-5 6" stroke="#e0921a" stroke-width="2"/>' }));
    s.push(`<g transform="translate(4 -206) rotate(-6)">${mittenHead('shout')}</g>`);
    s.push(`</g>`);
    return svg(260, 280, s.join(''));
  }
  // 'cheer': both arms up, a snowball in one mitten; 'wave'
  s.push(`<g transform="translate(130 262)">`);
  s.push(limb([[-14, -54], [-18, -12]], 15, '#4a3a8a', ['#2e2460', 3, 0]), limb([[14, -54], [18, -12]], 15, '#4a3a8a', ['#2e2460', 3, 0]));
  s.push(shaded('M-44 -2C-44 -14 -34 -20 -22 -20C-10 -20 -6 -12 -6 -4C-6 4 -14 8 -26 8C-36 8 -44 6 -44 -2Z', '#7a4a26', '#4a2a14', 'M-50 0L0 0L0 12L-50 12Z'));
  s.push(shaded('M6 -4C6 -12 10 -20 22 -20C34 -20 44 -14 44 -2C44 6 36 8 26 8C14 8 6 4 6 -4Z', '#7a4a26', '#4a2a14', 'M0 0L50 0L50 12L0 12Z'));
  const up = pose === 'cheer';
  s.push(limb(up ? [[-28, -140], [-58, -170], [-66, -206]] : [[-28, -140], [-50, -110], [-56, -84]], 19, RED, [RED2, 3, 2]));
  s.push(limb(up ? [[28, -140], [58, -170], [66, -206]] : [[28, -140], [58, -160], [70, -196]], 19, RED, [RED2, 3, 2]));
  s.push(coat('M-34 -152C-48 -110 -58 -78 -62 -52C-30 -40 30 -40 62 -52C58 -78 48 -110 34 -152C14 -162 -14 -162 -34 -152Z', 'M20 -156L70 -156L70 -40L30 -40C40 -80 34 -120 20 -156Z'));
  s.push(`<path d="M-62 -52C-30 -38 30 -38 62 -52" fill="none" ${sw(16)}/><path d="M-62 -52C-30 -38 30 -38 62 -52" fill="none" stroke="#fbfdff" stroke-width="10" stroke-linecap="round"/>`);
  for (const y of [-128, -106, -84]) s.push(`<circle cx="-11" cy="${y}" r="4.5" fill="${YEL}" ${sw(2.5)}/><circle cx="11" cy="${y}" r="4.5" fill="${YEL}" ${sw(2.5)}/>`);
  s.push(shaded(circ(up ? -68 : -58, up ? -214 : -78, 15), BLUE, BLUE2, circ(up ? -62 : -52, up ? -208 : -72, 14)));
  s.push(shaded(circ(up ? 68 : 72, up ? -214 : -204, 15), BLUE, BLUE2, circ(up ? 74 : 78, up ? -208 : -198, 14)));
  if (up) s.push(snowball(76, -244, 18));
  s.push(shaded('M-34 -158C-20 -146 20 -146 36 -158C34 -170 -32 -172 -34 -158Z', YEL, YEL2, 'M-40 -156L40 -156L40 -146L-40 -146Z'));
  s.push(shaded('M14 -152C18 -132 16 -114 22 -98C28 -114 30 -132 28 -152Z', YEL, YEL2, 'M20 -150L40 -150L40 -90L20 -90Z'));
  s.push(`<g transform="translate(0 -206)">${mittenHead(up ? 'shout' : 'wink')}</g>`);
  s.push(`</g>`);
  return svg(260, 280, s.join(''));
}

/* ---------- the Snowman Army ---------- */
// a snowman soldier: two balls, a bucket helmet (green private / red officer / blue runner), a red scarf, twig arms,
// coal eyes under angry brows, a carrot nose. arms: 'throw' | 'stand'
function trooper(helm = '#3f9a3a', helm2 = '#21682a', arms = 'throw') {
  const s = [];
  s.push(`<g transform="translate(80 178)">`);
  if (arms === 'throw') s.push(twig([[22, -96], [52, -118], [60, -142]]), twig([[56, -132], [68, -136]], 3));
  s.push(snowball(0, -44, 46));
  s.push(coal(0, -58, 4), coal(0, -38, 4), coal(0, -18, 4));
  s.push(twig(arms === 'throw' ? [[-22, -96], [-52, -84], [-70, -92]] : [[-22, -96], [-52, -80], [-64, -60]]));
  if (arms !== 'throw') s.push(twig([[22, -96], [52, -80], [64, -60]]));
  s.push(snowball(0, -112, 32));
  // scarf
  s.push(shaded('M-30 -86C-12 -78 12 -78 30 -86C32 -96 -32 -98 -30 -86Z', RED, RED2, 'M-34 -86L34 -86L34 -78L-34 -78Z'));
  s.push(shaded('M10 -84C14 -70 12 -60 18 -50C24 -62 26 -74 24 -86Z', RED, RED2, 'M16 -84L30 -84L30 -48L16 -48Z', { extra: '<path d="M14 -56l6 0M15 -62l6 0" stroke="#fff" stroke-width="2"/>' }));
  // face
  s.push(coal(-12, -118, 4.5), coal(12, -118, 4.5));
  s.push(`<path d="M-22 -132l14 6M22 -132l-14 6" ${sw(4)}/>`);
  s.push(carrot(0, -108, 24, 8));
  s.push([-10, -5, 0, 5, 10].map((x, i) => `<circle cx="${x}" cy="${-96 + Math.abs(i - 2) * -1.5 + 2}" r="2" fill="#22232e"/>`).join(''));
  // the bucket helmet, tilted
  s.push(`<g transform="translate(2 -140) rotate(-10)">${shaded('M-26 0L26 0L20 -30L-20 -30Z', helm, helm2, 'M8 -32L30 -32L30 2L12 2Z', { hi: 'M-18 -26L-12 -26L-16 -4L-22 -4Z', hiA: 0.45 })}<path d="M-30 0L30 0" ${sw(9)}/><path d="M-30 0L30 0" stroke="${helm}" stroke-width="4" stroke-linecap="round"/><path d="M-22 -18C-30 -6 -30 6 -24 12" fill="none" stroke="#9aa0b5" stroke-width="2.4"/></g>`);
  if (arms === 'throw') s.push(snowball(64, -152, 13));
  s.push(`</g>`);
  return svg(170, 190, s.join(''));
}
function guard() {
  const s = [trooper('#3f9a3a', '#21682a', 'stand').replace(/^<svg[^>]*>|<\/svg>$/g, '').replace('<defs></defs>', '')];
  // the shield: a round lid of ice with the army's star
  s.push(`<g transform="translate(52 128)">${shaded(circ(0, 0, 38), '#9fd8f4', '#5aa8d6', circ(10, 10, 38), { hi: ell(-14, -14, 12, 8), hiA: 0.8 })}<path d="${circ(0, 0, 26)}" fill="none" stroke="#5aa8d6" stroke-width="3"/>
    <path d="M0 -14L4 -4L15 -4L6 3L9 14L0 7L-9 14L-6 3L-15 -4L-4 -4Z" fill="${RED}" ${sw(2.5)}/></g>`);
  return svg(170, 190, s.join(''));
}
function sled() {
  return svg(200, 130, `<g transform="translate(100 112)">
    <path d="M-80 0L70 0C86 0 92 -10 90 -20" fill="none" ${sw(10)}/><path d="M-80 0L70 0C86 0 92 -10 90 -20" fill="none" stroke="#c8ccdc" stroke-width="5" stroke-linecap="round"/>
    <path d="M-50 0v-16M40 0v-16" ${sw(6)}/>
    ${shaded('M-74 -16L72 -16L66 -34L-70 -34Z', '#c8503a', '#8a2a1a', 'M-74 -24L72 -24L72 -16L-74 -16Z', { extra: '<path d="M-60 -30L58 -30" stroke="#ff8a6a" stroke-width="2"/>' })}
    ${snowball(-10, -60, 30)}${snowball(-6, -106, 22)}
    ${coal(-14, -110, 3.5)}${coal(4, -110, 3.5)}${carrot(-4, -102, 20, 14)}
    <path d="M-22 -122l10 4M12 -122l-8 4" ${sw(3.5)}/>
    <g transform="translate(-4 -126) rotate(-8)">${shaded('M-18 0L18 0L14 -20L-14 -20Z', '#3f9a3a', '#21682a', 'M6 -22L22 -22L22 2L8 2Z')}<path d="M-22 0L22 0" ${sw(8)}/><path d="M-22 0L22 0" stroke="#3f9a3a" stroke-width="3" stroke-linecap="round"/></g>
    ${twig([[14, -66], [40, -50], [56, -40]])}${twig([[-30, -66], [-54, -48], [-60, -34]])}
    <path d="M-96 -30h-30M-100 -48h-40M-96 -64h-24" stroke="#c6d4f0" stroke-width="5" stroke-linecap="round"/>
  </g>`);
}
function mortar() {
  return svg(200, 150, `<g transform="translate(100 140)">
    ${shaded('M-30 -6L30 -6L24 -40L-24 -40Z', '#5a6278', '#3a4058', 'M8 -42L34 -42L34 -4L10 -4Z')}
    <g transform="rotate(-35 0 -30)">${shaded('M-14 -30L14 -30L10 -86L-10 -86Z', '#7a8296', '#4a5068', 'M4 -88L18 -88L18 -28L6 -28Z')}<path d="M-14 -86h28" ${sw(8)}/></g>
    ${snowball(62, -96, 14)}
    ${snowball(-58, -26, 24)}${snowball(-58, -64, 17)}${coal(-64, -68, 3)}${coal(-52, -68, 3)}${carrot(-58, -62, 14, 10)}
    <g transform="translate(-58 -80) rotate(6)">${shaded('M-14 0L14 0L10 -14L-10 -14Z', '#3f9a3a', '#21682a', 'M4 -16L18 -16L18 2L6 2Z')}</g>
    ${twig([[-40, -40], [-14, -40]])}
  </g>`);
}
function para() {
  return svg(170, 220, `<g transform="translate(85 210)">
    ${shaded('M-76 -150C-70 -196 70 -196 76 -150C56 -160 40 -160 26 -150C14 -162 -14 -162 -26 -150C-40 -160 -56 -160 -76 -150Z', '#ff7aa8', '#d84a80', 'M0 -200L80 -200L80 -146L26 -150Z', { hi: 'M-56 -170C-40 -186 -18 -190 0 -190C-20 -184 -36 -176 -48 -166Z', hiA: 0.7 })}
    <path d="M0 -190V-60" ${sw(6)}/><path d="M0 -190V-60" stroke="#c8ccdc" stroke-width="2.5"/><path d="M0 -60q-8 8 -2 14" fill="none" ${sw(5)}/>
    ${twig([[18, -92], [8, -112], [2, -120]])}
    ${snowball(0, -40, 32)}${snowball(0, -96, 22)}${coal(-8, -100, 3.5)}${coal(8, -100, 3.5)}${carrot(0, -92, 18, 14)}
    <g transform="translate(0 -116) rotate(-6)">${shaded('M-16 0L16 0L12 -18L-12 -18Z', '#3f9a3a', '#21682a', 'M6 -20L20 -20L20 2L8 2Z')}</g>
    ${twig([[-18, -86], [-40, -70], [-46, -52]])}
  </g>`);
}
function roller() {
  return svg(160, 160, `${snowball(80, 82, 70, { shade: '#b4c6ea' })}
    <path d="M28 70C40 64 52 66 60 72M100 72C108 66 120 64 132 70" fill="none" ${sw(6)}/>
    ${coal(48, 84, 8)}${coal(112, 84, 8)}
    <path d="M44 120C64 104 96 104 116 120" fill="none" ${sw(7)}/>${[52, 66, 80, 94, 108].map(x => `<path d="M${x} ${116 - (x === 80 ? 6 : 2)}v8" stroke="#fff" stroke-width="4"/>`).join('')}
    <path d="M10 60l10 4M14 104l12 -2M146 50l-10 6M150 110l-12 -4" stroke="#7a4a26" stroke-width="5" stroke-linecap="round"/>`);
}
function sniper() {
  return svg(170, 200, `<g transform="translate(85 190)">
    ${snowball(0, -44, 42)}${snowball(0, -110, 28)}
    ${coal(10, -114, 4)}<path d="M-18 -120h16" ${sw(4)}/>${carrot(4, -106, 22, 6)}
    <g transform="translate(0 -132) rotate(-4)">${shaded('M-30 0L30 0L28 -8L-28 -8Z', '#e8eef8', '#a8b4cc', 'M-30 -4L30 -4L30 0L-30 0Z')}${shaded('M-20 -8L20 -8L16 -24L-16 -24Z', '#e8eef8', '#a8b4cc', 'M6 -26L22 -26L22 -6L8 -6Z')}</g>
    ${shaded('M-30 -84C-12 -76 12 -76 30 -84C32 -94 -32 -96 -30 -84Z', '#e8eef8', '#a8b4cc', 'M-34 -84L34 -84L34 -76L-34 -76Z')}
    <g transform="translate(14 -76) rotate(-12)"><path d="M0 0H78" ${sw(10)}/><path d="M0 0H78" stroke="#7a4a26" stroke-width="5"/>${shaded('M62 -14L92 0L62 14Z', '#9fe4ff', '#5ab4e0', 'M76 0L92 0L62 14Z')}<path d="M30 -16C40 -10 40 10 30 16" fill="none" ${sw(5)}/></g>
    ${twig([[-20, -84], [10, -70]])}
    <path d="M60 -150l6 -14l6 14l14 6l-14 6l-6 14l-6 -14l-14 -6z" fill="#fff" ${sw(2)}/>
  </g>`);
}
function bunny() {
  return svg(130, 120, `<g transform="translate(66 110)">
    ${shaded('M-20 -60C-28 -96 -24 -112 -14 -112C-4 -112 -2 -94 -6 -62Z', '#fbfdff', '#c6d4f0', 'M-14 -110L0 -110L0 -60L-10 -60Z', { extra: '<path d="M-16 -100C-18 -88 -16 -76 -12 -66" stroke="#ffb3c7" stroke-width="5" fill="none"/>' })}
    ${shaded('M6 -60C8 -96 18 -110 26 -106C34 -102 28 -84 18 -58Z', '#fbfdff', '#c6d4f0', 'M20 -104L36 -104L36 -58L20 -58Z', { extra: '<path d="M14 -94C12 -82 12 -72 14 -64" stroke="#ffb3c7" stroke-width="5" fill="none"/>' })}
    ${snowball(-4, -26, 40, { sq: 0.68 })}${snowball(6, -54, 26)}
    ${eye(0, -58, 5, 7, '#ff4d6d')}${eye(18, -58, 4, 6, '#ff4d6d')}<path d="M8 -48q4 3 8 0" fill="none" ${sw(2.5)}/>${blush(-4, -46, 5)}${blush(24, -46, 4)}
    ${snowball(-46, -20, 11)}
  </g>`);
}
// the item balloon and the items
function balloon(c = '#ffd23f', c2 = '#e0a010') {
  return svg(80, 150, `${shaded(ell(40, 46, 32, 38), c, c2, ell(52, 56, 32, 38), { hi: ell(28, 32, 8, 12), hiA: 0.9 })}<path d="M36 84L44 84L40 92Z" fill="${c}" ${sw(3)}/><path d="M40 92C30 108 50 120 40 146" fill="none" ${sw(3)}/>`);
}
function cocoa() {
  return svg(110, 110, `${shaded('M20 40L80 40L74 96C72 102 28 102 26 96Z', '#e2343f', '#a8182a', 'M56 38L84 38L76 100L58 100Z', { extra: '<path d="M30 60h44M30 70h44" stroke="#fff" stroke-width="5" opacity=".9"/>' })}
    <path d="M80 54C98 54 98 80 78 80" fill="none" ${sw(10)}/><path d="M80 54C98 54 98 80 78 80" fill="none" stroke="#e2343f" stroke-width="5"/>
    <ellipse cx="50" cy="40" rx="30" ry="8" fill="#6a3a22" ${sw(3)}/>${snowball(40, 36, 9)}${snowball(56, 34, 8)}
    <path d="M36 24C30 14 42 10 36 0M54 22C48 12 60 8 54 -2" fill="none" stroke="#c6d4f0" stroke-width="4" stroke-linecap="round"/>`);
}
function bucket() {
  return svg(100, 90, `<g transform="translate(50 80) rotate(-8)">${shaded('M-34 0L34 0L26 -56L-26 -56Z', '#9aa0b5', '#5d6278', 'M10 -58L40 -58L40 2L14 2Z', { hi: 'M-22 -50L-14 -50L-20 -6L-28 -6Z', hiA: 0.55 })}<path d="M-38 0H38" ${sw(10)}/><path d="M-38 0H38" stroke="#c8ccdc" stroke-width="5" stroke-linecap="round"/><path d="M-26 -40C-40 -20 -36 6 -30 12" fill="none" stroke="#5d6278" stroke-width="3"/></g>`);
}
function cannon() {
  return svg(120, 90, `<g transform="translate(60 70) rotate(-14)">${shaded('M-46 -14L34 -14L34 14L-46 14Z', '#3b6fe0', '#2448a8', 'M-46 4L34 4L34 14L-46 14Z', { hi: 'M-40 -10L28 -10L28 -6L-40 -6Z', hiA: 0.5 })}${shaded(ell(36, 0, 10, 18), '#ffc42e', '#e0921a', ell(40, 6, 10, 18))}<path d="M-30 14L-36 34L-20 34L-14 14" fill="#7a4a26" ${sw(3.5)}/></g>${snowball(108, 28, 10)}${snowball(96, 12, 7)}`);
}
function heart() {
  return svg(60, 56, `${shaded('M30 52C10 36 2 26 2 16C2 6 10 0 18 0C24 0 28 4 30 8C32 4 36 0 42 0C50 0 58 6 58 16C58 26 50 36 30 52Z', '#ff4d6d', '#c81e3a', 'M30 52L60 20L60 56Z', { hi: 'M10 12C12 6 18 4 22 6C16 8 14 12 12 16Z', hiA: 0.9 })}`);
}
const ball = () => svg(60, 60, snowball(30, 30, 26));

/* ---------- the bosses ---------- */
function general() {
  const s = [];
  s.push(`<g transform="translate(130 330)">`);
  // the cape behind
  s.push(shaded('M-60 -210C-100 -150 -110 -70 -96 -6L96 -6C110 -70 100 -150 60 -210Z', '#6b2a9a', '#3e1460', 'M30 -214L110 -214L110 -4L50 -4C64 -70 56 -150 30 -214Z', { extra: '<path d="M-96 -6L96 -6" stroke="#ffd23f" stroke-width="6"/>' }));
  // the sabre (an icicle) raised behind his right
  s.push(`<g transform="translate(70 -170) rotate(28)"><path d="M0 0V-120" ${sw(14)}/>${shaded('M-6 0L6 0L4 -112L0 -128L-4 -112Z', '#bfeaff', '#6ab8e8', 'M0 -130L8 -130L8 2L2 2Z', { w: 3 })}<path d="M-16 6H16" ${sw(10)}/><path d="M-16 6H16" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/></g>`);
  s.push(snowball(0, -70, 78));
  // the coat: navy with gold buttons and a red sash
  s.push(shaded('M-56 -196C-70 -160 -74 -120 -66 -86L66 -86C74 -120 70 -160 56 -196C30 -210 -30 -210 -56 -196Z', '#2448a8', '#14286a', 'M24 -206L80 -206L80 -84L34 -84Z', { hi: 'M-46 -180C-42 -196 -30 -202 -18 -204C-30 -194 -38 -184 -40 -170Z', hiC: '#5a86ff', hiA: 0.6,
    extra: '<path d="M-60 -180L60 -100" stroke="#e2343f" stroke-width="12"/>' }));
  for (const y of [-180, -156, -132, -108]) s.push(`<circle cx="-14" cy="${y}" r="5" fill="#ffd23f" ${sw(2.5)}/><circle cx="14" cy="${y}" r="5" fill="#ffd23f" ${sw(2.5)}/>`);
  // epaulettes
  for (const sd of [-1, 1]) s.push(`<g transform="translate(${sd * 60} -192)">${shaded(ell(0, 0, 22, 10), '#ffd23f', '#e0a010', ell(4, 4, 22, 10))}${[-14, -7, 0, 7, 14].map(x => `<path d="M${x} 8v12" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>`).join('')}</g>`);
  s.push(twig([[-62, -176], [-104, -150], [-118, -120]], 7));
  // the head
  s.push(snowball(0, -244, 48));
  s.push(coal(-18, -252, 6), coal(18, -252, 6));
  s.push(`<path d="M-34 -274l24 12M34 -274l-24 12" ${sw(6)}/>`);
  s.push(carrot(0, -238, 34, 10));
  // an icicle moustache
  s.push(`<path d="M-4 -226C-18 -222 -30 -214 -38 -200C-26 -208 -14 -212 -2 -214Z" fill="#bfeaff" ${sw(3)}/><path d="M4 -226C18 -222 30 -214 38 -200C26 -208 14 -212 2 -214Z" fill="#bfeaff" ${sw(3)}/>`);
  // the ice crown
  s.push(shaded('M-40 -284L-46 -326L-24 -304L-12 -338L0 -306L12 -338L24 -304L46 -326L40 -284Z', '#bfeaff', '#6ab8e8', 'M8 -340L50 -340L50 -282L16 -282Z', { hi: 'M-36 -294L-38 -312L-28 -300Z', hiA: 0.9, extra: '<path d="M-40 -290H40" stroke="#ffd23f" stroke-width="7"/><circle cx="0" cy="-292" r="5" fill="#3b6fe0"/>' }));
  s.push(`</g>`);
  return svg(260, 340, s.join(''));
}
function bigman() {
  return svg(200, 260, `<g transform="translate(100 250)">
    ${twig([[30, -150], [76, -176], [86, -206]], 7)}${twig([[-30, -150], [-74, -130], [-92, -146]], 7)}
    ${snowball(0, -60, 64)}${snowball(0, -150, 46)}
    <path d="M-40 -178L48 -122" stroke="#e2343f" stroke-width="12"/>${[-16, 0, 16].map((x, i) => `<circle cx="${x}" cy="${-166 + i * 10}" r="6" fill="#ffd23f" ${sw(2.5)}/>`).join('')}
    ${snowball(0, -214, 32)}${coal(-12, -220, 5)}${coal(12, -220, 5)}<path d="M-24 -236l14 7M24 -236l-14 7" ${sw(5)}/>${carrot(0, -208, 26, 10)}
    <g transform="translate(0 -244) rotate(-4)">${shaded('M-26 0L26 0L20 -26L-20 -26Z', '#e2343f', '#a8182a', 'M8 -28L30 -28L30 2L12 2Z')}<path d="M-32 0H32" ${sw(10)}/><path d="M-32 0H32" stroke="#e2343f" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-13" r="5" fill="#ffd23f" ${sw(2)}/></g>
    ${snowball(92, -222, 20)}
  </g>`);
}

/* ---------- the controls, as drawn on the "how to play" diagram ---------- */
// the gun: a chunky toy snowball blaster in Mitten's red with a yellow drum and a blue grip
function gun() {
  return svg(180, 120, `<g transform="translate(20 20)">
    ${shaded('M10 26L120 20C134 20 142 30 140 44L136 52L12 56C4 56 0 48 0 40C0 32 4 26 10 26Z', RED, RED2, 'M0 44L140 40L140 60L0 60Z', { hi: 'M14 30L112 26L112 30L14 34Z', hiA: 0.6 })}
    ${shaded(ell(136, 38, 8, 16), '#ffc42e', '#e0921a', ell(140, 42, 8, 16))}
    ${shaded(ell(70, 30, 22, 18), '#ffc42e', '#e0921a', ell(76, 36, 22, 18), { hi: ell(62, 24, 7, 5), hiA: 0.9 })}
    ${shaded('M18 54L50 54L40 96C38 100 30 102 26 100L12 94C8 92 8 88 10 84Z', BLUE, BLUE2, 'M30 54L52 54L42 102L28 102Z')}
    <path d="M52 56C52 72 62 76 70 70" fill="none" ${sw(5)}/><path d="M52 58L58 70" ${sw(4)}/>
    <path d="M2 40C-12 50 -16 70 -10 92" fill="none" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
  </g>`);
}
function button(c, c2) {
  return svg(100, 70, `<ellipse cx="50" cy="44" rx="44" ry="20" fill="#1a1530" ${sw(3)}/><path d="M14 36V42C14 52 30 60 50 60C70 60 86 52 86 42V36" fill="${c2}" ${sw(3)}/><ellipse cx="50" cy="34" rx="36" ry="16" fill="${c}" ${sw(3)}/><ellipse cx="42" cy="30" rx="16" ry="6" fill="#fff" opacity=".55"/>`);
}
// a stretch of the snow wall (for the cards)
function wall() {
  return svg(220, 90, `${shaded('M4 86L4 30C20 18 40 24 56 16C74 8 92 22 110 14C130 6 148 20 166 12C186 4 204 18 216 26L216 86Z', '#fbfdff', '#c6d4f0', 'M4 50L216 46L216 86L4 86Z', { hi: 'M14 28C28 22 44 26 58 20C44 28 28 30 16 34Z', hiA: 0.95 })}
    <path d="M4 58H216M60 58V86M120 58V86M180 58V86M30 30V58M90 26V58M150 26V58" stroke="#a8badf" stroke-width="2.5" fill="none"/>`);
}

window.SNOW_ART = { OL, mitten, trooper, guard, sled, mortar, para, roller, sniper, bunny, balloon, cocoa, bucket, cannon, heart, ball, general, bigman, gun, button, wall };
})();
