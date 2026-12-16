/* PENGUIN SLIDER — the printed art of the cabinet (SVG): Pino on his belly in a spray of powder, Pino standing (waving,
   cheering), the colony's little penguins in their scarves, Granny Norda, Kai the albatross, and the things on the
   slope (fish, the golden fish, seals, walruses, rocks, snowballs, a kicker, a crevasse), the lever and the buttons.
   Print style: an ink outline, a flat colour with one hard shade, a highlight, round picture-book shapes.
   cab/cabinet.js turns each into an image. claude/bitbox-penguin-spec.md §8. */
(function () {
'use strict';
const OL = '#101a34';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
const nid = p => 'pg' + p + (++uid);
// a shape filled, a shade (and a highlight) clipped inside it, then its ink outline
function shaded(d, fill, shade, shadeD, o = {}) {
  const id = nid('c');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${o.hi ? `<path d="${o.hi}" fill="${o.hiC || '#fff'}" opacity="${o.hiA || 0.5}"/>` : ''}${o.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(o.w || 4)}/>`;
}
function rg(stops, cx = 0.5, cy = 0.5, r = 0.5) {
  const id = nid('r');
  return [`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([t, c, a]) => `<stop offset="${t}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`, `url(#${id})`];
}
const pts = P => P.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('') + 'Z';
function star(cx, cy, r, rot = 0, k = 0.45) {
  const P = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * k : r; P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts(P);
}
// a big glossy picture-book eye (ink, a deep blue iris, two highlights)
const eye = (x, y, rx, ry, iris = '#1e3a7a') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x}" cy="${y + ry * 0.22}" rx="${rx * 0.78}" ry="${ry * 0.62}" fill="${iris}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.4}" rx="${rx * 0.42}" ry="${ry * 0.32}" fill="#fff"/><circle cx="${x - rx * 0.36}" cy="${y + ry * 0.45}" r="${rx * 0.2}" fill="#fff" opacity=".85"/>`;
const blush = (x, y, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#ff7a9a" opacity=".55"/>`;
const twinkle = (x, y, r, c = '#fff6c0') => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;
// powder snow: a cloud of round puffs with a blue shade underneath
function puff(P, o = {}) {
  const sh = P.map(([x, y, r]) => `<circle cx="${x + r * 0.12}" cy="${y + r * 0.22}" r="${r}" fill="${o.shade || '#a8c8ee'}"/>`).join('');
  const out = P.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 2.2}" fill="${OL}"/>`).join('');
  const body = P.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('');
  const hi = P.map(([x, y, r]) => `<circle cx="${x - r * 0.25}" cy="${y - r * 0.3}" r="${r * 0.45}" fill="#fff"/>`).join('');
  return (o.ink === false ? '' : out) + body + `<g opacity=".9">${sh}</g>` + hi;
}

const C = {
  bk: '#1d2339', bk2: '#2f3858', bkH: '#6a7ab0', belly: '#f7f9ff', bellyS: '#c9d3ee',
  or: '#f08f2e', orS: '#c4561a', orH: '#ffc262',
  red: '#d4313c', redS: '#981a2b', redH: '#ff8a7a',
  brass: '#e8b83a', brassS: '#a77a1e', lens: '#2299b2', lensH: '#9af0ff',
};

/* ---------------- Pino ---------------- */
// the goggles pushed up on his head: a strap, two brass rims, teal lenses
function goggles(cx, cy, s, rot = 0) {
  return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${s})">
  <path d="M-34 2Q0 -10 34 2" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M-34 2Q0 -10 34 2" fill="none" stroke="#5a3a8a" stroke-width="5" stroke-linecap="round"/>
  ${[-13, 13].map(x => `<circle cx="${x}" cy="-1" r="12" fill="${C.brass}" ${sw(3.4)}/><circle cx="${x}" cy="-1" r="7.5" fill="${C.lens}"/><path d="M${x - 5} -4Q${x - 2} -8 ${x + 3} -6" stroke="${C.lensH}" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="-1" r="7.5" fill="none" stroke="${C.brassS}" stroke-width="1.6"/>`).join('')}
  </g>`;
}
// the face of a penguin facing us: the dark head (outline drawn by the caller), the white mask, eyes, beak, cheeks
function face(cx, cy, s, o = {}) {
  const ex = 15 * s, ey = cy - 2 * s;
  const mask = `M${cx} ${cy + 22 * s}C${cx - 10 * s} ${cy + 22 * s} ${cx - 30 * s} ${cy + 16 * s} ${cx - 30 * s} ${cy - 2 * s}C${cx - 30 * s} ${cy - 16 * s} ${cx - 18 * s} ${cy - 18 * s} ${cx - 10 * s} ${cy - 10 * s}C${cx - 5 * s} ${cy - 6 * s} ${cx + 5 * s} ${cy - 6 * s} ${cx + 10 * s} ${cy - 10 * s}C${cx + 18 * s} ${cy - 18 * s} ${cx + 30 * s} ${cy - 16 * s} ${cx + 30 * s} ${cy - 2 * s}C${cx + 30 * s} ${cy + 16 * s} ${cx + 10 * s} ${cy + 22 * s} ${cx} ${cy + 22 * s}Z`;
  const eyes = o.closed
    ? [-1, 1].map(k => `<path d="M${cx + k * ex - 7 * s} ${ey + 1 * s}Q${cx + k * ex} ${ey - 7 * s} ${cx + k * ex + 7 * s} ${ey + 1 * s}" stroke="${OL}" stroke-width="${3.6 * s}" fill="none" stroke-linecap="round"/>`).join('')
    : eye(cx - ex, ey, 7.4 * s, 9.4 * s, o.iris) + eye(cx + ex, ey, 7.4 * s, 9.4 * s, o.iris);
  const beak = o.open
    ? `<path d="M${cx - 9 * s} ${cy + 7 * s}Q${cx} ${cy + 2 * s} ${cx + 9 * s} ${cy + 7 * s}L${cx} ${cy + 13 * s}Z" fill="${C.or}" ${sw(2.6 * s)}/><path d="M${cx - 7 * s} ${cy + 12 * s}Q${cx} ${cy + 22 * s} ${cx + 7 * s} ${cy + 12 * s}Z" fill="${C.orS}" ${sw(2.6 * s)}/><path d="M${cx - 4 * s} ${cy + 14 * s}Q${cx} ${cy + 18 * s} ${cx + 4 * s} ${cy + 14 * s}Z" fill="#ff7a8a"/>`
    : `<path d="M${cx - 9 * s} ${cy + 6 * s}Q${cx} ${cy + 1 * s} ${cx + 9 * s} ${cy + 6 * s}L${cx} ${cy + 16 * s}Z" fill="${C.or}" ${sw(2.6 * s)}/><path d="M${cx - 5 * s} ${cy + 5 * s}Q${cx - 1 * s} ${cy + 3 * s} ${cx + 2 * s} ${cy + 5 * s}" stroke="${C.orH}" stroke-width="${2 * s}" fill="none" stroke-linecap="round"/>`;
  return `<path d="${mask}" fill="${C.belly}"/><path d="${mask}" fill="none" stroke="${C.bellyS}" stroke-width="${2 * s}"/>` + eyes + blush(cx - 22 * s, cy + 9 * s, 6 * s) + blush(cx + 22 * s, cy + 9 * s, 6 * s) + beak;
}
// Pino on his belly, sliding to the right and a little towards us: the scarf streaming back, his feet kicked up, the
// powder thrown up at his chest. o.spray: false leaves the powder off
function pinoSlide(o = {}) {
  const body = 'M20 98C26 74 62 58 108 58C142 58 170 66 186 84C192 100 176 116 132 118C88 120 40 116 20 98Z';
  const belly = 'M14 104C50 114 120 122 196 98L200 140L10 140Z';
  const back = 'M30 76C60 62 110 56 150 62L150 50L30 50Z';
  const flip = 'M150 92C126 100 96 106 64 104C82 96 112 88 146 82Z';
  const head = 'M154 72C150 48 166 30 190 30C214 30 230 48 228 72C226 94 208 104 190 104C170 104 156 92 154 72Z';
  return svg(260, 150,
    // shadow on the snow
    `<ellipse cx="118" cy="128" rx="104" ry="10" fill="#5b7ab8" opacity=".35"/>`
    // the feet, kicked up behind
    + `<path d="M24 92C12 84 4 74 8 66C16 70 22 78 30 88Z" fill="${C.or}" ${sw(3.4)}/><path d="M32 96C26 82 24 70 30 62C36 68 38 80 40 94Z" fill="${C.or}" ${sw(3.4)}/>`
    // the body: black back with a blue sheen, the white belly on the snow
    + shaded(body, C.bk, C.belly, belly, { hi: 'M40 80C70 64 110 60 140 64C110 66 70 72 46 86Z', hiC: C.bkH, hiA: 0.7, extra: `<path d="${belly}" fill="none" stroke="${C.bellyS}" stroke-width="4" transform="translate(0 6)"/>` })
    // the far flipper swept back along his side
    + shaded(flip, C.bk2, C.bk, 'M150 92C126 100 96 106 64 104L80 100C110 98 130 94 150 88Z', { w: 3.4 })
    // the scarf: a band at the neck and two tails streaming back over him, knitted ribs and a fringe
    + `<path d="M150 66C122 52 92 40 58 40C74 50 98 58 124 70Z" fill="${C.red}" ${sw(3.4)}/>`
    + `<path d="M58 40C52 38 46 40 42 36M60 44C54 44 48 48 44 46M62 48C56 50 52 54 48 54" stroke="${C.redS}" stroke-width="3" stroke-linecap="round" fill="none"/>`
    + [0, 1, 2, 3].map(i => `<path d="M${128 - i * 16} ${57 - i * 4.4}L${122 - i * 16} ${63 - i * 4}" stroke="${C.redS}" stroke-width="2.4" stroke-linecap="round"/>`).join('')
    + shaded(head, C.bk, C.bk2, 'M154 72C156 90 170 104 190 104C178 98 166 88 162 70Z', { hi: 'M168 40C176 34 188 32 198 34C186 36 176 40 170 48Z', hiC: C.bkH, hiA: 0.8 })
    + `<path d="M150 64C158 78 174 92 196 96C178 102 158 96 146 80Z" fill="${C.red}" ${sw(3.4)}/><path d="M154 70L160 82M162 78L168 88M170 84L176 92" stroke="${C.redS}" stroke-width="2.4" stroke-linecap="round"/>`
    + face(194, 70, 1.02, { open: o.open })
    + goggles(190, 36, 0.95, 8)
    + (o.spray === false ? '' : puff([[226, 118, 12], [240, 106, 9], [212, 126, 9], [246, 124, 7], [230, 98, 6]])
      + twinkle(250, 92, 6, '#fff') + twinkle(204, 112, 4, '#dff4ff'))
  );
}
// Pino (or one of the colony) standing and facing us. o.wave: one flipper up; o.cheer: both up; o.scarf: its colour;
// o.goggles: false for the others; o.open: an open beak
function stand(o = {}) {
  const scarf = o.scarf || C.red, scarfS = o.scarfS || C.redS;
  const body = 'M70 34C104 34 120 66 120 112C120 160 100 184 70 184C40 184 20 160 20 112C20 66 36 34 70 34Z';
  const belly = 'M70 92C96 92 108 116 106 144C104 170 90 180 70 180C50 180 36 170 34 144C32 116 44 92 70 92Z';
  const flipL = o.cheer ? 'M28 98C14 84 6 62 10 44C24 58 34 78 38 96Z' : 'M26 100C14 116 10 140 16 158C28 144 34 124 34 106Z';
  const flipR = (o.wave || o.cheer) ? 'M112 98C126 84 134 62 130 44C116 58 106 78 102 96Z' : 'M114 100C126 116 130 140 124 158C112 144 106 124 106 106Z';
  return svg(140, 200,
    `<ellipse cx="70" cy="190" rx="50" ry="7" fill="#5b7ab8" opacity=".35"/>`
    + `<path d="M48 178C38 182 34 192 46 192C56 192 62 188 62 180Z" fill="${C.or}" ${sw(3.4)}/><path d="M92 178C102 182 106 192 94 192C84 192 78 188 78 180Z" fill="${C.or}" ${sw(3.4)}/>`
    + shaded(flipL, C.bk, C.bk2, '', { w: 3.4 }) + shaded(flipR, C.bk, C.bk2, '', { w: 3.4 })
    + shaded(body, C.bk, C.bk, '', { hi: 'M40 60C48 46 60 40 72 40C60 46 50 56 46 72Z', hiC: C.bkH, hiA: 0.8, extra: `<path d="${belly}" fill="${C.belly}"/><path d="M106 144C104 170 90 180 70 180C86 172 98 160 100 140Z" fill="${C.bellyS}"/>` })
    + face(70, 74, 1)
    + (o.open ? `<path d="M64 84Q70 80 76 84L70 92Z" fill="#ff7a8a"/>` : '')
    // the scarf: wound at the neck, its tail down over his chest
    + `<path d="M30 100C46 108 94 108 110 100L108 114C92 122 48 122 32 114Z" fill="${scarf}" ${sw(3.4)}/>`
    + `<path d="M86 114L96 150L84 152L78 118Z" fill="${scarf}" ${sw(3.2)}/><path d="M84 152L82 160M89 151L88 160M94 150L95 158" stroke="${scarf}" stroke-width="3" stroke-linecap="round"/>`
    + [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${38 + i * 11} 106L${40 + i * 11} 116" stroke="${scarfS}" stroke-width="2.2" stroke-linecap="round"/>`).join('')
    + (o.goggles === false ? '' : goggles(70, 40, 1))
    // a knitted hat with a bobble (the others in the race)
    + (o.hat ? `<path d="M30 58C30 26 110 26 110 58L110 64C90 58 50 58 30 64Z" fill="${o.hat}" ${sw(3.4)}/>`
      + [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${36 + i * 9.5} 58L${36 + i * 9.5} 63" stroke="${o.hatS}" stroke-width="2.4" stroke-linecap="round"/>`).join('')
      + `<path d="M44 40C52 32 62 30 70 30" stroke="#fff" stroke-opacity=".45" stroke-width="5" fill="none" stroke-linecap="round"/>`
      + `<circle cx="70" cy="26" r="11" fill="#fff" ${sw(3.2)}/><circle cx="66" cy="22" r="3.4" fill="#e8f2ff"/>` : '')
  );
}

/* ---------------- Granny Norda and Kai ---------------- */
function norda() {
  const body = 'M74 40C108 40 124 74 124 118C124 166 104 186 74 186C44 186 24 166 24 118C24 74 40 40 74 40Z';
  const belly = 'M74 100C98 100 110 122 108 148C106 172 92 182 74 182C56 182 42 172 40 148C38 122 50 100 74 100Z';
  const shawl = 'M22 96C50 116 98 116 126 96L118 124C104 146 92 162 74 170C56 162 44 146 30 124Z';
  return svg(170, 200,
    `<ellipse cx="80" cy="192" rx="62" ry="7" fill="#5b7ab8" opacity=".35"/>`
    // her stick of driftwood
    + `<path d="M140 70L136 190" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M140 70L136 190" stroke="#a66338" stroke-width="6" stroke-linecap="round"/><path d="M134 74C140 62 152 62 154 72" stroke="${OL}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M134 74C140 62 152 62 154 72" stroke="#d1935a" stroke-width="5" fill="none" stroke-linecap="round"/>`
    + `<path d="M52 180C42 184 38 194 50 194C60 194 66 190 66 182Z" fill="${C.or}" ${sw(3.4)}/><path d="M96 180C106 184 110 194 98 194C88 194 82 190 82 182Z" fill="${C.or}" ${sw(3.4)}/>`
    + shaded(body, C.bk, C.bk, '', { hi: 'M44 66C52 52 64 46 76 46C64 52 54 62 50 78Z', hiC: C.bkH, hiA: 0.7, extra: `<path d="${belly}" fill="${C.belly}"/><path d="M108 148C106 172 92 182 74 182C90 174 100 162 102 144Z" fill="${C.bellyS}"/>` })
    // her flipper on the stick
    + shaded('M116 112C126 104 136 100 142 104C138 112 128 120 118 124Z', C.bk, C.bk2, '', { w: 3.4 })
    // the white tuft of feathers on her head
    + `<path d="M60 44C56 30 64 22 70 30C70 18 82 16 82 30C88 22 96 28 90 42Z" fill="#fff" ${sw(3.2)}/>`
    + face(74, 80, 0.95, { closed: true })
    // little round glasses
    + [-14, 14].map(x => `<circle cx="${74 + x}" cy="77" r="11" fill="#d8f5ff" fill-opacity=".35" stroke="${C.brassS}" stroke-width="3.2"/>`).join('') + `<path d="M67 76Q74 72 81 76" stroke="${C.brassS}" stroke-width="2.6" fill="none"/>`
    // the knitted shawl: moss and cream stripes, a fringe at its point
    + shaded(shawl, '#4b7a4a', '#2f5a34', 'M74 170C92 162 104 146 118 124L126 96L126 180Z', { w: 3.6, extra: [0, 1, 2].map(i => `<path d="M${30 + i * 6} ${110 + i * 12}C${54 + i * 4} ${126 + i * 10} ${94 - i * 4} ${126 + i * 10} ${118 - i * 6} ${110 + i * 12}" stroke="#f2e6c4" stroke-width="5" fill="none"/>`).join('') })
    + `<path d="M66 168L64 180M74 170L74 182M82 168L84 180" stroke="#4b7a4a" stroke-width="3.4" stroke-linecap="round"/>`
  );
}
function kai() {
  const body = 'M96 70C130 70 146 100 146 134C146 168 124 182 96 182C68 182 48 168 48 134C48 100 62 70 96 70Z';
  const head = 'M74 60C74 34 92 22 110 24C130 26 140 42 138 62C136 80 122 90 104 90C86 90 74 80 74 60Z';
  const wingL = 'M56 110C30 100 8 84 4 66C22 70 40 78 60 92Z';
  const wingR = 'M136 110C162 100 184 84 188 66C170 70 152 78 132 92Z';
  return svg(200, 200,
    `<ellipse cx="96" cy="192" rx="60" ry="7" fill="#5b7ab8" opacity=".35"/>`
    + `<path d="M76 178C66 182 60 192 74 192C84 192 90 188 88 180Z" fill="#e8b0a0" ${sw(3.4)}/><path d="M116 178C126 182 132 192 118 192C108 192 102 188 104 180Z" fill="#e8b0a0" ${sw(3.4)}/>`
    // the long wings half open: dark tops, white undersides
    + shaded(wingL, '#3a3f52', '#22263a', 'M4 66C22 70 40 78 60 92L58 82C40 72 22 66 4 66Z', { w: 3.6, extra: '<path d="M20 80L28 90M32 86L38 96M44 92L48 100" stroke="#5a6078" stroke-width="2.4"/>' })
    + shaded(wingR, '#3a3f52', '#22263a', 'M188 66C170 70 152 78 132 92L134 82C152 72 170 66 188 66Z', { w: 3.6, extra: '<path d="M172 80L164 90M160 86L154 96M148 92L144 100" stroke="#5a6078" stroke-width="2.4"/>' })
    + shaded(body, '#ffffff', '#d4dcf0', 'M146 134C146 168 124 182 96 182C116 172 132 156 136 126Z', { w: 4 })
    // the satchel and its strap
    + `<path d="M76 86L130 150" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M76 86L130 150" stroke="#784325" stroke-width="5" stroke-linecap="round"/>`
    + shaded('M112 140L148 136L150 166L114 170Z', '#a66338', '#784325', 'M114 160L150 156L150 166L114 170Z', { w: 3.6, extra: '<path d="M112 140L148 136L146 150L114 154Z" fill="#d1935a"/>' })
    + shaded(head, '#ffffff', '#d4dcf0', 'M74 60C76 80 88 90 104 90C92 84 84 74 82 60Z', { w: 4 })
    // the dark brow of an albatross, the eye, the long hooked beak
    + `<path d="M98 48Q108 42 118 48" stroke="#5a6078" stroke-width="5" fill="none" stroke-linecap="round"/>` + eye(110, 55, 6, 7.4)
    + shaded('M118 64C134 60 156 62 166 70C168 78 162 82 156 78C146 74 132 74 120 76Z', '#f2c890', '#d89a5a', 'M120 76C132 74 146 74 156 78L154 72C140 70 128 72 120 72Z', { w: 3.4, extra: '<path d="M124 66C136 64 148 65 156 68" stroke="#fff4d8" stroke-width="2.4" fill="none"/>' })
    + blush(100, 68, 6)
    // the sailor's cap, navy with a white band and an anchor
    + shaded('M82 34C86 18 104 10 120 14C134 18 140 28 138 36C120 30 100 30 82 34Z', '#22348a', '#141e5a', 'M82 34C100 30 120 30 138 36L136 30C118 26 100 26 84 28Z', { w: 3.6 })
    + `<path d="M84 34C100 30 120 30 138 36" stroke="#fff" stroke-width="4" fill="none"/><path d="${star(110, 22, 5)}" fill="#ffd23f"/>`
  );
}

/* ---------------- on the slope ---------------- */
function fish(gold) {
  const [b, s, h, f] = gold ? ['#f2bd28', '#c0800e', '#fff08a', '#e09a18'] : ['#5cb0d8', '#2970a2', '#b4eaff', '#2970a2'];
  const body = 'M16 40C30 18 70 12 96 32C100 36 100 44 96 48C70 68 30 62 16 40Z';
  return svg(130, 80,
    shaded('M18 40L2 22C0 34 0 46 2 58Z', f, s, '', { w: 3.4 })
    + shaded('M50 22C58 8 74 6 82 20Z', f, s, '', { w: 3.2 })
    + shaded(body, b, s, 'M16 40C30 62 70 68 96 48L96 44C70 56 36 56 16 40Z', { w: 4, hi: 'M30 32C46 22 70 20 86 28C70 26 50 28 34 36Z', hiC: h, hiA: 0.9, extra: [0, 1, 2, 3].map(i => `<path d="M${40 + i * 10} 34Q${44 + i * 10} 40 ${40 + i * 10} 46" stroke="${s}" stroke-width="2" fill="none" opacity=".7"/>`).join('') })
    + `<path d="M78 24Q72 40 78 56" stroke="${s}" stroke-width="3" fill="none"/>`
    + eye(86, 36, 4.6, 5.4, '#123a5a') + `<path d="M96 46Q92 48 88 47" stroke="${OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    + (gold ? twinkle(112, 16, 11, '#fff6c0') + twinkle(8, 70, 7, '#fff6c0') + twinkle(116, 66, 6, '#fff') : '')
  );
}
function rock() {
  const d = 'M10 84C6 64 18 40 38 30C56 20 80 22 96 36C112 48 118 68 112 86Z';
  return svg(124, 96,
    `<ellipse cx="62" cy="88" rx="56" ry="6" fill="#5b7ab8" opacity=".4"/>`
    + shaded(d, '#5b5164', '#403949', 'M70 26C92 30 112 48 116 86L70 86Z', { hi: 'M24 56C30 44 40 36 52 32C42 40 34 50 30 62Z', hiC: '#a497a6', hiA: 0.8 })
    + shaded('M26 38C38 24 64 16 86 24C98 28 104 36 100 42C90 36 78 40 70 46C60 38 44 44 36 50C28 50 22 44 26 38Z', '#fff', '#c6d9f6', 'M36 50C44 44 60 38 70 46C78 40 90 36 100 42L100 50L36 54Z', { w: 3.4 })
  );
}
function seal() {
  const body = 'M14 70C14 50 40 36 76 36C104 36 118 50 118 66C118 80 100 86 66 86C36 86 14 82 14 70Z';
  return svg(140, 100,
    `<ellipse cx="68" cy="88" rx="62" ry="7" fill="#5b7ab8" opacity=".4"/>`
    + shaded('M20 72C8 66 2 58 4 50C12 56 20 60 28 66Z', '#6b7490', '#454c63', '', { w: 3.4 })
    + shaded(body, '#959fba', '#6b7490', 'M14 70C30 84 90 90 118 70L118 86L14 86Z', { hi: 'M40 46C56 40 76 38 92 42C76 44 58 48 46 54Z', hiC: '#fff', hiA: 0.6, extra: '<circle cx="50" cy="62" r="3" fill="#6b7490"/><circle cx="62" cy="54" r="2.4" fill="#6b7490"/><circle cx="40" cy="54" r="2" fill="#6b7490"/>' })
    + shaded('M80 76C86 84 98 88 104 84C100 78 92 74 84 72Z', '#6b7490', '#454c63', '', { w: 3 })
    + shaded('M84 30C84 14 100 6 114 10C128 14 134 28 130 42C126 54 112 58 100 56C90 54 84 44 84 30Z', '#959fba', '#6b7490', 'M84 30C84 44 90 54 100 56C94 48 92 40 92 30Z', { w: 4 })
    + eye(100, 28, 5.2, 6.4, '#1a1a2a') + eye(120, 28, 5.2, 6.4, '#1a1a2a')
    + `<ellipse cx="112" cy="40" rx="9" ry="6" fill="#c4cbe0"/><ellipse cx="112" cy="37" rx="3.4" ry="2.4" fill="${OL}"/>`
    + `<path d="M104 42L88 40M104 44L88 46M120 42L134 38M120 44L134 46" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>` + blush(96, 40, 5) + blush(126, 40, 5)
  );
}
function walrus() {
  const body = 'M10 96C8 60 36 30 76 30C114 30 136 58 134 96Z';
  return svg(146, 112,
    `<ellipse cx="72" cy="100" rx="66" ry="7" fill="#5b7ab8" opacity=".4"/>`
    + shaded(body, '#95603e', '#673c26', 'M100 34C124 44 136 68 134 96L96 96Z', { hi: 'M30 60C40 44 56 36 72 34C58 42 44 52 38 66Z', hiC: '#eab88e', hiA: 0.7 })
    + `<path d="M40 56Q46 62 40 68M100 54Q94 60 100 66" stroke="#673c26" stroke-width="2.4" fill="none"/>`
    + `<path d="M54 50Q60 44 64 50M84 50Q90 44 94 50" stroke="${OL}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`
    + `<path d="M58 70L54 100L64 96L66 72Z" fill="#f2ead0" ${sw(3.2)}/><path d="M88 70L92 100L82 96L80 72Z" fill="#f2ead0" ${sw(3.2)}/>`
    + shaded('M48 66C48 54 62 52 72 58C82 52 96 54 96 66C96 76 84 80 72 76C60 80 48 76 48 66Z', '#c48a60', '#95603e', 'M48 66C50 74 62 80 72 76C84 80 94 74 96 66L96 80L48 80Z', { w: 3.4, extra: '<circle cx="60" cy="64" r="1.6" fill="#673c26"/><circle cx="66" cy="68" r="1.6" fill="#673c26"/><circle cx="78" cy="68" r="1.6" fill="#673c26"/><circle cx="84" cy="64" r="1.6" fill="#673c26"/>' })
    + `<ellipse cx="72" cy="58" rx="6" ry="4" fill="${OL}"/>`
  );
}
function snowball() {
  return svg(100, 100,
    `<ellipse cx="50" cy="92" rx="38" ry="5" fill="#5b7ab8" opacity=".4"/>`
    + shaded('M50 8C74 8 92 26 92 50C92 74 74 90 50 90C26 90 8 74 8 50C8 26 26 8 50 8Z', '#fff', '#c6d9f6', 'M92 50C92 74 74 90 50 90C30 90 16 78 12 62C24 76 44 80 62 74C78 68 88 58 92 50Z', { w: 4.4, hi: 'M24 30C30 20 40 16 50 16C40 22 32 30 30 40Z', hiC: '#fff', hiA: 1, extra: '<circle cx="64" cy="40" r="3" fill="#dce8f8"/><circle cx="40" cy="58" r="4" fill="#dce8f8"/><circle cx="70" cy="64" r="2.6" fill="#c6d9f6"/>' })
  );
}
// the kicker: a ramp of packed snow with a red flag at its lip
function kicker() {
  return svg(150, 110,
    `<ellipse cx="72" cy="100" rx="66" ry="6" fill="#5b7ab8" opacity=".4"/>`
    + shaded('M8 98L118 98L124 46C88 54 44 74 8 98Z', '#e6f1ff', '#9cb3e0', 'M118 98L124 46L132 50L126 98Z', { w: 4, hi: 'M20 92C50 74 84 60 116 52L116 58C86 66 54 80 26 96Z', hiC: '#fff', hiA: 1 })
    + shaded('M118 98L124 46L136 52L130 98Z', '#9cb3e0', '#7088ba', '', { w: 4 })
    + `<path d="M40 88L64 76M60 82L86 70" stroke="#c6d9f6" stroke-width="3" stroke-linecap="round"/>`
    + `<path d="M134 52L134 8" stroke="${OL}" stroke-width="6" stroke-linecap="round"/><path d="M134 52L134 8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`
    + shaded('M134 10C122 12 110 18 104 26C114 26 124 28 134 32Z', '#d4313c', '#981a2b', 'M134 22C124 22 114 24 104 26C114 26 124 28 134 32Z', { w: 3.4 })
  );
}
// a crevasse: a split in the snow, dark blue ice inside, a lip of overhanging snow
function crevasse() {
  return svg(170, 80,
    `<path d="M4 40C30 26 70 22 96 24C124 26 152 32 166 40C150 54 112 60 84 58C52 56 22 52 4 40Z" fill="#e6f1ff" ${sw(3.6)}/>`
    + `<path d="M22 40C46 30 76 30 100 32C122 34 140 36 150 40C138 48 112 52 86 50C58 50 36 48 22 40Z" fill="#08203f" ${sw(3.4)}/>`
    + `<path d="M26 40C48 34 74 34 98 36C120 38 136 38 146 40C130 38 110 40 88 42C62 42 42 42 26 40Z" fill="#3486c6"/><path d="M40 44L52 50L64 46L80 50" stroke="#1a5b98" stroke-width="2.4" fill="none"/>`
    + `<path d="M22 40C46 30 76 30 100 32C122 34 140 36 150 40" stroke="#fff" stroke-width="3.6" fill="none"/>`
    + twinkle(132, 46, 4, '#a2dff8')
  );
}
function icicle() {
  return svg(100, 120,
    shaded('M14 16L86 16L80 30L68 112L58 36L48 86L40 34L28 72L22 30Z', '#a2dff8', '#62b4e6', 'M56 16L86 16L80 30L68 112L62 40Z', { w: 3.6, hi: 'M30 22L36 24L32 50Z', hiC: '#fff', hiA: 0.9 })
    + shaded('M8 8C30 2 70 2 92 8C96 14 92 20 86 20C62 16 38 16 14 20C8 20 4 14 8 8Z', '#fff', '#c6d9f6', 'M8 16C30 12 70 12 92 16L92 22L8 22Z', { w: 3.6 })
  );
}

/* ---------------- the lever and the buttons ---------------- */
function lever() {
  const [g1, u1] = rg([[0, '#e8f8ff'], [0.4, '#4aa8e0'], [1, '#1a4a8a']], 0.35, 0.3, 0.7);
  return svg(120, 180, `<ellipse cx="60" cy="160" rx="50" ry="14" fill="#141a28"/><ellipse cx="60" cy="156" rx="46" ry="12" fill="#343c50"/><path d="M60 156L60 60" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M60 156L60 60" stroke="#c8d0e0" stroke-width="8" stroke-linecap="round"/><circle cx="60" cy="44" r="34" fill="${u1}" ${sw(5)}/><ellipse cx="50" cy="32" rx="12" ry="8" fill="#fff" opacity=".7"/>`, g1);
}
function button(top, side) {
  return svg(120, 90, `<ellipse cx="60" cy="56" rx="52" ry="26" fill="${side}" ${sw(5)}/><ellipse cx="60" cy="42" rx="52" ry="26" fill="${top}" ${sw(5)}/><ellipse cx="46" cy="34" rx="18" ry="8" fill="#fff" opacity=".5"/>`);
}
// the medal of the fastest belly (the ending's prize)
function medal() {
  return svg(120, 160, `<path d="M38 8L60 70L82 8Z" fill="#d4313c" ${sw(3.4)}/><path d="M48 8L60 44L72 8Z" fill="#fff"/>`
    + `<circle cx="60" cy="104" r="48" fill="#f2bd28" ${sw(4.5)}/><circle cx="60" cy="104" r="36" fill="#ffd84a" stroke="#c0800e" stroke-width="3"/>`
    + `<path d="M34 104C42 92 62 88 78 98C80 100 80 108 78 110C62 120 42 116 34 104Z" fill="#c0800e"/><path d="M36 104L26 96L28 112Z" fill="#c0800e"/><circle cx="70" cy="101" r="3" fill="#fff6c0"/>`
    + twinkle(92, 70, 9, '#fff'));
}

window.PENGUIN_ART = {
  slide: pinoSlide, stand, norda, kai, fish, rock, seal, walrus, snowball, kicker, crevasse, icicle, lever, button, medal, star,
  C,
};
})();
