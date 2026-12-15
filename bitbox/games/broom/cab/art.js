/* BROOM EXPRESS — the printed art of the cabinet (SVG): Pechka on her broom with Susu and the parcels, Susu, Postmaster
   Hoo, the things on the route (rings, parcels, letters, balloons, crows, bells, fireworks), a paper lantern, the
   moon, the lever and buttons. Print style: an ink outline, a flat colour with one hard shade, a highlight, round
   picture-book shapes. cab/cabinet.js turns each into an image. claude/bitbox-broom-spec.md §8. */
(function () {
'use strict';
const OL = '#22163a';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
const nid = p => 'br' + p + (++uid);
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
const pts = P => P.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('') + 'Z';
// a five-pointed star path
function star(cx, cy, r, rot = 0, k = 0.45) {
  const P = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * k : r; P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts(P);
}
// a big glossy picture-book eye (ink, two highlights)
const eye = (x, y, rx, ry, iris = '#3a2a6a') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x}" cy="${y + ry * 0.22}" rx="${rx * 0.78}" ry="${ry * 0.62}" fill="${iris}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.4}" rx="${rx * 0.42}" ry="${ry * 0.32}" fill="#fff"/><circle cx="${x - rx * 0.36}" cy="${y + ry * 0.45}" r="${rx * 0.2}" fill="#fff" opacity=".85"/>`;
const blush = (x, y, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#ff7a9a" opacity=".55"/>`;
// a sparkle (four points)
const twinkle = (x, y, r, c = '#fff6c0') => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;

/* ---------------- Susu, the black cat (on her own and riding the broom) ---------------- */
// drawn round (cx, cy) facing right, about 70 wide: a sitting loaf, big gold eyes, the red collar and its bell, the tail up
function susuG(cx, cy, s = 1, o = {}) {
  const b = [];
  b.push(`<g transform="translate(${cx} ${cy}) scale(${s})">`);
  // tail curling up behind
  b.push(`<path d="M-24 14C-44 10 -50 -14 -40 -30C-34 -38 -26 -34 -30 -26C-38 -14 -32 2 -18 4" fill="#2a2440" ${sw(4)}/>`);
  // body
  b.push(shaded('M-28 22C-32 0 -20 -12 0 -12C22 -12 32 2 28 22Z', '#2a2440', '#171428', 'M6 -20L40 -20L40 30L8 30Z', { hi: 'M-20 0C-16 -8 -8 -10 -2 -10C-10 -6 -14 -2 -18 4Z', hiC: '#5a5480', hiA: 0.8 }));
  // front paws
  b.push(`<ellipse cx="4" cy="22" rx="8" ry="5" fill="#2a2440" ${sw(3.5)}/><ellipse cx="18" cy="22" rx="8" ry="5" fill="#2a2440" ${sw(3.5)}/>`);
  // head: round with two ears
  b.push(shaded('M-6 -30C-8 -40 -6 -54 -2 -58C4 -54 8 -48 10 -44C16 -46 22 -46 26 -44C30 -50 36 -56 42 -58C44 -50 44 -40 40 -30C44 -16 34 -4 18 -4C2 -4 -10 -14 -6 -30Z', '#2a2440', '#171428', 'M24 -60L60 -60L60 0L28 0Z', { hi: 'M0 -40C2 -46 6 -48 10 -44C6 -40 4 -38 2 -34Z', hiC: '#5a5480', hiA: 0.9 }));
  // inner ears
  b.push('<path d="M-2 -52C0 -48 2 -46 5 -45C1 -42 -2 -42 -3 -44Z" fill="#c86a9a"/><path d="M40 -52C38 -48 36 -46 33 -45C37 -42 40 -42 41 -44Z" fill="#c86a9a"/>');
  // eyes: gold with a slit, or happy arcs
  if (o.happy) b.push(`<path d="M2 -26Q8 -32 14 -26M22 -26Q28 -32 34 -26" fill="none" stroke="#ffd23f" stroke-width="3.4" stroke-linecap="round"/>`);
  else for (const ex of [8, 28]) b.push(`<ellipse cx="${ex}" cy="-26" rx="7" ry="8" fill="#ffd23f" ${sw(2.5)}/><ellipse cx="${ex + 1}" cy="-25" rx="2.4" ry="5.6" fill="${OL}"/><circle cx="${ex + 3}" cy="-29" r="2.2" fill="#fff"/>`);
  // nose, mouth, whiskers
  b.push(`<path d="M16 -19l2 2 2 -2Z" fill="#ff8ab0"/><path d="M13 -14Q16 -11 18 -15Q20 -11 23 -14" fill="none" stroke="#8a84b0" stroke-width="1.8" stroke-linecap="round"/>`);
  b.push('<path d="M-2 -18L-14 -20M-2 -14L-14 -12M38 -18L50 -20M38 -14L50 -12" stroke="#8a84b0" stroke-width="1.6" stroke-linecap="round"/>');
  // the red collar and the gold bell
  b.push(`<path d="M0 -8Q18 0 36 -8" fill="none" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M0 -8Q18 0 36 -8" fill="none" stroke="#e8283a" stroke-width="4.4" stroke-linecap="round"/>`);
  b.push(`<circle cx="18" cy="-1" r="5.6" fill="#ffc83a" ${sw(2.5)}/><path d="M14 -1h8" stroke="${OL}" stroke-width="1.6"/><circle cx="16.4" cy="-3" r="1.6" fill="#fff"/>`);
  b.push('</g>');
  return b.join('');
}
function susu(o = {}) { return svg(110, 100, susuG(44, 70, 1, o)); }

/* ---------------- Pechka on her broom, flying right ---------------- */
// o.wave: her free hand up and waving (else both hands on the handle); o.parcels: the parcels tied to the broom (default
// on); o.cat: Susu riding behind her (default on)
function pechka(o = {}) {
  const b = [], wave = !!o.wave, parcels = o.parcels !== false, cat = o.cat !== false;
  const [d1, hatG] = vg([[0, '#9a5ae0'], [1, '#5a2a9a']]);
  const [d2, cloakG] = vg([[0, '#7a40c8'], [1, '#3e1c78']]);
  const [d3, sparkG] = rg([[0, '#fff6c0', 1], [0.4, '#ffd23f', 0.8], [1, '#ff9a2a', 0]]);
  // the magic trail behind the bristles
  b.push(`<path d="M2 172C30 158 50 160 70 150" fill="none" stroke="#ffd23f" stroke-width="10" stroke-linecap="round" opacity=".35"/><path d="M14 186C40 170 56 172 74 158" fill="none" stroke="#7cf0ff" stroke-width="6" stroke-linecap="round" opacity=".4"/>`);
  b.push(`<circle cx="40" cy="160" r="22" fill="${sparkG}"/>`, twinkle(16, 150, 9), twinkle(30, 186, 6, '#bff6ff'), twinkle(58, 176, 5));
  // the cloak streaming back (behind everything of her)
  b.push(shaded('M150 92C134 88 120 92 108 98C114 102 116 106 112 110C122 108 126 112 126 118C134 114 140 118 142 124C148 116 152 108 156 102Z', cloakG, '#2c1258', 'M80 116L160 104L160 140L80 140Z', { hi: 'M100 104C114 98 130 96 146 96C132 100 116 104 104 108Z', hiC: '#b48aff', hiA: 0.5 }));
  // the braids flying back, with teal ribbons
  for (const [y, k] of [[70, 0], [82, 1]]) {
    const dd = `M152 ${y}C138 ${y - 4 + k * 6} 124 ${y + 2 + k * 6} 110 ${y - 2 + k * 10}`;
    b.push(`<path d="${dd}" fill="none" stroke="${OL}" stroke-width="15" stroke-linecap="round"/><path d="${dd}" fill="none" stroke="#f0642a" stroke-width="9" stroke-linecap="round"/><path d="${dd}" fill="none" stroke="#ffa060" stroke-width="2.5" stroke-dasharray="4 6" stroke-linecap="round"/>`);
    const ex = 110, ey = y - 2 + k * 10;
    b.push(`<path d="M${ex + 2} ${ey}l-12 -9 -2 12Z M${ex + 2} ${ey}l-10 10 6 4Z" fill="#2ac8b8" ${sw(2.6)}/><circle cx="${ex + 3}" cy="${ey}" r="3.6" fill="#2ac8b8" ${sw(2.4)}/>`);
  }
  // the broom: the handle, the bristles fanned at the back and tied with red twine
  b.push(`<path d="M72 150L286 108" stroke="${OL}" stroke-width="13" stroke-linecap="round"/><path d="M72 150L286 108" stroke="#b46a2e" stroke-width="7" stroke-linecap="round"/><path d="M90 144L284 107" stroke="#e8a060" stroke-width="2" stroke-linecap="round"/>`);
  b.push(`<circle cx="287" cy="108" r="6" fill="#ffd23f" ${sw(3)}/>`);
  b.push(shaded('M84 140C66 132 40 132 20 142C14 150 16 164 26 172C44 174 66 166 88 156Z', '#f0c050', '#c88a26', 'M10 158L96 150L96 190L10 190Z', { extra: '<path d="M30 140L80 148M24 150L82 152M24 160L80 156M30 168L78 158" stroke="#b07a20" stroke-width="2" stroke-linecap="round"/>', hi: 'M30 142C46 138 62 138 76 142C60 142 44 144 32 146Z', hiC: '#fff2b0' }));
  b.push(`<path d="M80 136C84 144 86 152 86 158" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M80 136C84 144 86 152 86 158" stroke="#e8283a" stroke-width="5" stroke-linecap="round"/>`);
  // the parcels hanging under the broom on string
  if (parcels) {
    b.push(`<path d="M112 146L112 160M136 141L138 162" stroke="${OL}" stroke-width="2.4"/>`);
    b.push(parcel(96, 160, 30, 24, '#e8d4a8', '#e8283a'), parcel(124, 162, 26, 22, '#a8d8f0', '#ff7aa2'));
  }
  // Susu riding behind her on the handle, in front of the cloak's tail
  if (cat) b.push(susuG(98, 131, 0.66, { happy: o.catHappy }));
  // her legs and boots, under the skirt, astride the broom
  b.push(`<path d="M176 140C178 154 176 164 172 172" stroke="${OL}" stroke-width="15" stroke-linecap="round" fill="none"/><path d="M176 140C178 154 176 164 172 172" stroke="#f4eadc" stroke-width="9" stroke-linecap="round" fill="none"/>`);
  b.push(`<path d="M172 140C176 150 186 158 194 160" stroke="${OL}" stroke-width="15" stroke-linecap="round" fill="none"/><path d="M172 140C176 150 186 158 194 160" stroke="#e8e0f0" stroke-width="9" stroke-linecap="round" fill="none"/>`);
  b.push(shaded('M164 168C160 176 164 184 174 184C184 184 190 180 188 174C184 170 176 168 170 164Z', '#8a3a2a', '#5a2218', 'M150 178L200 178L200 190L150 190Z', { w: 3.5, hi: 'M168 172C172 170 178 172 182 174C178 174 172 174 170 176Z', hiC: '#d88a6a' }));
  b.push(shaded('M190 152C186 160 192 168 202 166C210 164 214 158 210 154C204 150 196 150 192 148Z', '#8a3a2a', '#5a2218', 'M184 160L220 160L220 172L184 172Z', { w: 3.5 }));
  // the dress: a purple bodice, a skirt flared over the broom, a gold star on the chest
  b.push(shaded('M150 96C142 112 144 132 150 142C162 148 186 148 200 140C204 126 196 106 184 96C174 90 160 90 150 96Z', cloakG, '#2c1258', 'M176 90L210 90L210 150L180 150Z', { hi: 'M156 102C162 96 170 96 176 98C166 102 160 108 156 116Z', hiC: '#b48aff', hiA: 0.55 }));
  b.push(`<path d="${star(170, 118, 9, 0.1)}" fill="#ffd23f" ${sw(2.6)}/>`);
  // the skirt's hem with a gold trim
  b.push(`<path d="M146 136C160 148 190 148 204 136" fill="none" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M146 136C160 148 190 148 204 136" fill="none" stroke="#ffc83a" stroke-width="3.4" stroke-linecap="round"/>`);
  // the arms: one on the handle ahead, the other on the handle or waving
  const arm = (dd) => `<path d="${dd}" fill="none" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="${dd}" fill="none" stroke="#6a34b8" stroke-width="10" stroke-linecap="round"/>`;
  const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#ffd8b8" ${sw(3.2)}/>`;
  b.push(arm('M186 106C202 112 214 118 222 124'), hand(224, 125));
  if (!wave) b.push(arm('M176 108C190 118 202 124 212 128'), hand(212, 129));
  // the teal scarf: knotted at the neck, its tail streaming back
  b.push(shaded('M156 92C150 86 158 78 172 80C186 80 196 86 190 94C180 98 166 98 156 92Z', '#2ac8b8', '#16968a', 'M150 92L200 92L200 104L150 104Z', { w: 3.5 }));
  b.push(shaded('M160 90C146 92 132 88 118 96C124 100 128 104 126 108C138 102 150 102 162 98Z', '#2ac8b8', '#16968a', 'M110 102L170 100L170 112L110 112Z', { w: 3.5, extra: '<path d="M124 100l4 -6M132 98l4 -6M140 96l4 -6" stroke="#9af0e6" stroke-width="2" stroke-linecap="round"/>' }));
  // the head: round face looking ahead (3/4 to the right)
  b.push(shaded('M150 56C148 32 166 22 184 24C204 26 216 42 214 60C212 78 198 88 182 88C164 88 152 76 150 56Z', '#ffd8b8', '#f0b090', 'M146 70C160 84 186 92 214 76L214 96L146 96Z', { hi: 'M196 36C204 40 208 48 208 54C204 48 200 42 194 38Z', hiC: '#fff2e4', hiA: 0.9 }));
  // the hair: orange-red, bangs across the brow, a lock over the ear
  b.push(shaded('M148 60C144 38 156 20 180 18C200 18 214 30 216 46C206 40 198 42 192 46C190 40 186 38 182 42C176 38 170 40 168 46C164 42 158 44 156 52C154 58 152 62 148 60Z', '#f0642a', '#c03e1a', 'M146 50L180 40L180 70L146 70Z', { hi: 'M168 26C178 22 192 22 200 28C190 26 180 28 172 32Z', hiC: '#ffb080', hiA: 0.9 }));
  b.push(shaded('M150 54C144 62 144 76 152 82C156 74 158 66 156 58Z', '#f0642a', '#c03e1a', 'M140 70L160 70L160 90L140 90Z', { w: 3.5 }));
  // the waving hand, raised beside her face (over the hair, under the hat's brim)
  if (wave) b.push(arm('M160 102C146 92 136 78 136 62'), hand(135, 56), `<path d="M122 52q-6 -6 -4 -14M126 36q2 -8 8 -10" stroke="#fff6c0" stroke-width="3" fill="none" stroke-linecap="round"/>`);
  // the face: two big eyes (the near one larger), brows, a happy open mouth, blush, freckles
  b.push(eye(176, 58, 6.4, 9, '#3a5ab0'), eye(198, 57, 7.4, 10, '#3a5ab0'));
  b.push(`<path d="M170 45q6 -4 11 -1M193 43q7 -4 12 0" fill="none" stroke="#a03a1a" stroke-width="2.4" stroke-linecap="round"/>`);
  b.push(`<path d="M182 72Q190 82 200 72Q192 76 182 72Z" fill="#c83a4a" ${sw(2.6)}/><path d="M186 76Q191 80 196 76" fill="#ff8a9a"/>`);
  b.push(blush(168, 70, 7), blush(206, 69, 6));
  b.push('<circle cx="166" cy="66" r="1.2" fill="#d07a50"/><circle cx="170" cy="68" r="1.2" fill="#d07a50"/><circle cx="208" cy="64" r="1.2" fill="#d07a50"/>');
  // the hat: a wide brim tilted, the cone bent back by the wind, a gold band with a star buckle
  b.push(shaded('M128 34C146 22 196 14 226 22C236 26 230 34 214 36C186 40 150 42 132 42C122 42 120 38 128 34Z', hatG, '#3e1c78', 'M120 36L236 28L236 46L120 46Z', { hi: 'M140 30C162 24 190 20 212 22C190 24 164 28 146 32Z', hiC: '#c8a0ff', hiA: 0.6 }));
  b.push(shaded('M156 30C152 18 154 4 146 -4C138 -10 116 -8 98 6C114 4 126 4 132 12C138 20 140 26 142 32C160 34 178 32 196 28C192 20 184 14 172 12C166 12 160 18 156 30Z', hatG, '#3e1c78', 'M150 -12L200 -12L200 40L160 40Z', { hi: 'M120 0C130 -4 140 -4 144 0C136 0 128 2 122 4Z', hiC: '#c8a0ff', hiA: 0.7 }));
  b.push(`<path d="M143 30C160 32 180 30 196 27" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M143 30C160 32 180 30 196 27" fill="none" stroke="#ffc83a" stroke-width="5.6" stroke-linecap="round"/>`);
  b.push(`<path d="${star(170, 30, 8.5, 0.15)}" fill="#ffe27a" ${sw(2.6)}/>`);
  b.push(`<circle cx="98" cy="6" r="5" fill="#ffd23f" ${sw(2.6)}/>`);   // the tip's pompom
  return svg(300, 200, b.join(''), d1 + d2 + d3);
}

/* ---------------- a parcel: brown paper or coloured, tied with ribbon in a bow ---------------- */
function parcel(x, y, w, h, paper, ribbon) {
  const b = [];
  b.push(shaded(`M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`, paper, 'rgba(0,0,0,.16)', `M${x + w * 0.62} ${y - 2}L${x + w + 2} ${y - 2}L${x + w + 2} ${y + h + 2}L${x + w * 0.62} ${y + h + 2}Z`, { w: 3, hi: `M${x + 2} ${y + 2}L${x + w * 0.4} ${y + 2}L${x + 2} ${y + h * 0.3}Z`, hiA: 0.45 }));
  b.push(`<path d="M${x + w * 0.5} ${y}V${y + h}M${x} ${y + h * 0.5}H${x + w}" stroke="${ribbon}" stroke-width="${w * 0.13}"/>`);
  const cx = x + w * 0.5, cy = y;
  b.push(`<path d="M${cx} ${cy}C${cx - w * 0.36} ${cy - h * 0.5} ${cx - w * 0.44} ${cy + h * 0.02} ${cx} ${cy}C${cx + w * 0.44} ${cy + h * 0.02} ${cx + w * 0.36} ${cy - h * 0.5} ${cx} ${cy}Z" fill="${ribbon}" ${sw(2.4)}/>`);
  return b.join('');
}
function parcelPic() { return svg(90, 84, parcel(12, 26, 66, 52, '#e8d4a8', '#e8283a') + `<path d="M18 52h20M18 58h14" stroke="#9a7a50" stroke-width="2.4" stroke-linecap="round"/>`); }

/* ---------------- a letter: a cream envelope with a red wax seal (and a stamp) ---------------- */
function letterG(x, y, w, h) {
  return shaded(`M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`, '#fff4dc', '#ecd8b0', `M${x} ${y + h * 0.55}L${x + w * 0.5} ${y + h * 0.95}L${x + w} ${y + h * 0.55}L${x + w} ${y + h + 4}L${x - 4} ${y + h + 4}Z`, { w: 3.4 })
    + `<path d="M${x} ${y}L${x + w * 0.5} ${y + h * 0.6}L${x + w} ${y}" fill="none" ${sw(3)}/>`
    + `<circle cx="${x + w * 0.5}" cy="${y + h * 0.58}" r="${h * 0.16}" fill="#d0283a" ${sw(2.4)}/><path d="${star(x + w * 0.5, y + h * 0.58, h * 0.08)}" fill="#ff8a8a"/>`
    + `<rect x="${x + w * 0.76}" y="${y + h * 0.1}" width="${w * 0.14}" height="${h * 0.24}" fill="#5ac8f0" stroke="${OL}" stroke-width="1.8" stroke-dasharray="2 1.4"/>`;
}
function letter() { return svg(120, 84, letterG(10, 12, 100, 62)); }

/* ---------------- a lit window with the glowing letter and the gold NOW! ring (the delivery target) ---------------- */
function window_(o = {}) {
  const b = [];
  const [d1, glowG] = rg([[0, '#fff4c0'], [0.6, '#ffc84a'], [1, '#e8862a']]);
  const [d2, haloG] = rg([[0, '#ffe27a', 0.7], [1, '#ffd23f', 0]]);
  b.push(`<circle cx="80" cy="84" r="80" fill="${haloG}"/>`);
  // the wall and the window
  b.push(shaded('M20 20L140 20L140 150L20 150Z', '#7a5aa0', '#5a3e80', 'M100 10L150 10L150 160L100 160Z', { w: 4, extra: '<path d="M20 50h120M20 86h120M20 122h120" stroke="#5a3e80" stroke-width="2"/>' }));
  b.push(`<path d="M40 40L120 40L120 126L40 126Z" fill="${glowG}" ${sw(5)}/><path d="M80 40V126M40 82H120" stroke="${OL}" stroke-width="5"/>`);
  b.push(`<path d="M32 126L128 126L128 136L32 136Z" fill="#9a6a3a" ${sw(3.5)}/>`);
  b.push(letterG(56, 64, 48, 32));
  if (o.ring !== false) {
    b.push(`<circle cx="80" cy="82" r="54" fill="none" stroke="${OL}" stroke-width="10"/><circle cx="80" cy="82" r="54" fill="none" stroke="#ffd23f" stroke-width="5"/>`);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const x = 80 + Math.cos(a) * 54, y = 82 + Math.sin(a) * 54; b.push(`<path d="M${x - Math.cos(a) * 14} ${y - Math.sin(a) * 14}L${x + Math.cos(a) * 6} ${y + Math.sin(a) * 6}" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M${x - Math.cos(a) * 14} ${y - Math.sin(a) * 14}L${x + Math.cos(a) * 6} ${y + Math.sin(a) * 6}" stroke="#fff4a0" stroke-width="4" stroke-linecap="round"/>`); }
  }
  return svg(160, 170, b.join(''), d1 + d2);
}

/* ---------------- the magic rings: a glowing cyan hoop, or the gold one ---------------- */
function ring(gold) {
  const c = gold ? ['#fff4a0', '#ffc83a', '#c87a10'] : ['#e0fcff', '#4ae0f0', '#1a8ab0'];
  const [d1, glow] = rg([[0.55, c[1], 0], [0.72, c[1], 0.5], [0.9, c[1], 0]]);
  const b = [`<circle cx="70" cy="70" r="68" fill="${glow}"/>`];
  b.push(`<ellipse cx="70" cy="70" rx="44" ry="50" fill="none" stroke="${OL}" stroke-width="18"/><ellipse cx="70" cy="70" rx="44" ry="50" fill="none" stroke="${c[2]}" stroke-width="12"/><ellipse cx="70" cy="70" rx="44" ry="50" fill="none" stroke="${c[1]}" stroke-width="7"/>`);
  b.push(`<path d="M34 46C40 32 52 24 64 22" fill="none" stroke="${c[0]}" stroke-width="4" stroke-linecap="round"/>`);
  if (gold) b.push(`<path d="${star(70, 20, 9)}" fill="#fff4a0" ${sw(2.6)}/>`);
  b.push(twinkle(114, 30, 9, c[0]), twinkle(22, 108, 7, c[0]), twinkle(118, 104, 5, c[0]));
  return svg(140, 140, b.join(''), d1);
}

/* ---------------- a balloon (pop it for points) ---------------- */
function balloon(col = '#ff6aa8', dk = '#c8306e') {
  return svg(90, 150, `<path d="M45 92C40 106 52 116 44 130C38 140 46 146 44 150" fill="none" stroke="${OL}" stroke-width="2.4"/>`
    + shaded('M45 6C22 6 8 26 10 48C12 70 30 88 45 92C60 88 78 70 80 48C82 26 68 6 45 6Z', col, dk, 'M58 0L90 0L90 96L48 96Z', { hi: 'M22 30C24 20 32 14 40 14C32 20 28 26 26 36Z', hiA: 0.75 })
    + `<path d="M40 92L50 92L47 100L43 100Z" fill="${col}" ${sw(2.6)}/>`);
}

/* ---------------- a crow (a nuisance: flies at her and knocks a parcel loose) ---------------- */
function crow() {
  const b = [];
  b.push(shaded('M20 50C36 16 70 10 88 34C72 30 56 36 50 50Z', '#2a2440', '#171428', 'M60 0L100 0L100 60L60 60Z', { w: 3.6, extra: '<path d="M40 30l10 10M52 24l8 12M64 22l6 12" stroke="#4a4470" stroke-width="2.4"/>' }));
  b.push(shaded('M44 54C40 40 54 32 76 34C100 36 116 46 120 56C112 68 88 74 66 72C54 70 46 64 44 54Z', '#2a2440', '#171428', 'M44 62L124 58L124 80L44 80Z', { w: 3.8, hi: 'M60 40C72 36 90 38 100 44C88 42 74 42 64 46Z', hiC: '#5a5480', hiA: 0.9 }));
  b.push(shaded('M116 40C112 28 124 18 138 22C150 26 152 40 144 48C136 54 122 52 116 40Z', '#2a2440', '#171428', 'M140 20L160 20L160 60L140 60Z', { w: 3.6 }));
  b.push(`<path d="M146 32L166 38L146 44Z" fill="#ffb02a" ${sw(3)}/>`);
  b.push(`<circle cx="134" cy="34" r="6" fill="#fff" ${sw(2.4)}/><circle cx="136" cy="35" r="3" fill="${OL}"/><path d="M126 26L142 30" stroke="${OL}" stroke-width="3.4" stroke-linecap="round"/>`);
  b.push(`<path d="M46 58L20 50L26 62L14 66L44 64Z" fill="#2a2440" ${sw(3.4)}/>`);
  b.push(shaded('M70 56C66 80 82 96 100 96C92 84 92 70 96 58Z', '#3a3456', '#22203a', 'M86 60L110 60L110 100L86 100Z', { w: 3.6 }));
  b.push(`<path d="M86 72L92 84M80 68l4 14" stroke="#5a5480" stroke-width="2"/><path d="M100 72l-2 12 6 -4M108 72l2 10 4 -6" stroke="#ffb02a" stroke-width="3" fill="none" stroke-linecap="round"/>`);
  return svg(170, 104, b.join(''));
}

/* ---------------- a bell swinging on its bracket ---------------- */
function bell() {
  const [d1, g1] = vg([[0, '#fff0a0'], [0.35, '#ffc83a'], [1, '#a86a10']], 0, 0, 1, 0);
  return svg(130, 150, `<path d="M10 14L120 14" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M10 14L120 14" stroke="#5a4a6a" stroke-width="6" stroke-linecap="round"/><path d="M65 14V30" stroke="${OL}" stroke-width="5"/>`
    + `<g transform="rotate(-12 65 30)">` + shaded('M65 30C44 30 38 50 38 72C38 92 30 100 22 108L108 108C100 100 92 92 92 72C92 50 86 30 65 30Z', g1, '#a86a10', 'M78 26L120 26L120 112L84 112Z', { hi: 'M50 52C52 42 58 38 64 38C58 44 54 52 54 64Z', hiC: '#fffbe0', hiA: 0.9 })
    + `<path d="M24 102L106 102" stroke="#a86a10" stroke-width="3"/><circle cx="65" cy="116" r="9" fill="#ffc83a" ${sw(3.4)}/></g>`
    + `<path d="M108 60q10 -4 14 -14M114 78q10 0 14 -8M14 66q-8 -4 -8 -14" fill="none" stroke="#fff6c0" stroke-width="3.4" stroke-linecap="round"/>`, d1);
}

/* ---------------- a festival firework: the rocket going up, and its burst ---------------- */
function firework() {
  const b = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, r0 = 18, r1 = 50 + (i % 2) * 12, cx = 70, cy = 62, col = ['#ff6aa8', '#ffd23f', '#7cf0ff', '#a8ff7a'][i % 4];
    b.push(`<path d="M${cx + Math.cos(a) * r0} ${cy + Math.sin(a) * r0}L${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1}" stroke="${col}" stroke-width="5" stroke-linecap="round"/><circle cx="${cx + Math.cos(a) * (r1 + 7)}" cy="${cy + Math.sin(a) * (r1 + 7)}" r="3.4" fill="${col}"/>`);
  }
  b.push(`<circle cx="70" cy="62" r="12" fill="#fff6d0"/>`);
  b.push(`<path d="M70 196C66 176 74 160 70 140" stroke="#ffc83a" stroke-width="3" stroke-dasharray="3 5" fill="none"/>`);
  b.push(shaded('M62 150L78 150L78 186L62 186Z', '#e8283a', '#a01428', 'M72 146L84 146L84 190L72 190Z', { w: 3.4, extra: '<path d="M62 162h16M62 174h16" stroke="#ffd23f" stroke-width="3"/>' }));
  b.push(`<path d="M60 150L70 132L80 150Z" fill="#ffd23f" ${sw(3)}/><path d="M66 186L66 200M74 186L76 200" stroke="#ffa02a" stroke-width="4" stroke-linecap="round"/>`);
  return svg(140, 204, b.join(''));
}

/* ---------------- a washing line between two posts, shirts and a sock on it ---------------- */
function washing() {
  const b = [];
  b.push(`<path d="M10 40Q90 64 170 40" fill="none" stroke="${OL}" stroke-width="3"/>`);
  for (const [x, y, c, k] of [[40, 50, '#ff8a8a', 0], [86, 56, '#8ad0ff', 1], [128, 52, '#ffe08a', 2]]) {
    if (k === 1) b.push(shaded(`M${x - 14} ${y}L${x + 14} ${y}L${x + 10} ${y + 30}L${x - 10} ${y + 30}Z`, c, 'rgba(0,0,0,.15)', `M${x + 2} ${y}L${x + 20} ${y}L${x + 20} ${y + 34}L${x + 2} ${y + 34}Z`, { w: 3 }));
    else if (k === 2) b.push(`<path d="M${x - 4} ${y}L${x + 6} ${y}L${x + 6} ${y + 18}L${x + 14} ${y + 24}L${x + 10} ${y + 30}L${x - 4} ${y + 22}Z" fill="${c}" ${sw(3)}/>`);
    else b.push(shaded(`M${x - 18} ${y}L${x + 18} ${y}L${x + 24} ${y + 10}L${x + 14} ${y + 14}L${x + 14} ${y + 36}L${x - 14} ${y + 36}L${x - 14} ${y + 14}L${x - 24} ${y + 10}Z`, c, 'rgba(0,0,0,.15)', `M${x + 4} ${y - 2}L${x + 26} ${y - 2}L${x + 26} ${y + 40}L${x + 4} ${y + 40}Z`, { w: 3 }));
    b.push(`<path d="M${x - 6} ${y - 6}v10M${x + 6} ${y - 6}v10" stroke="#c89a5a" stroke-width="4" stroke-linecap="round"/>`);
  }
  return svg(180, 100, b.join(''));
}

/* ---------------- Postmaster Hoo, the owl ---------------- */
function owl(o = {}) {
  const b = [];
  const [d1, coatG] = vg([[0, '#2e3a7a'], [1, '#18204a']]);
  // the body in the navy postman's coat
  b.push(shaded('M40 140C30 172 36 210 54 230L166 230C184 210 190 172 180 140C170 116 150 108 110 108C70 108 50 116 40 140Z', coatG, '#121838', 'M120 100L200 100L200 240L130 240Z', { w: 4.5, hi: 'M52 150C58 130 72 120 92 116C76 128 64 140 58 160Z', hiC: '#5a6ab8', hiA: 0.5 }));
  // the lapels and the gold buttons, the satchel strap
  b.push(`<path d="M90 116L110 156L130 116" fill="none" stroke="${OL}" stroke-width="4"/><path d="M92 118L110 152L128 118Z" fill="#f4ead8"/>`);
  for (const y of [170, 192, 214]) b.push(`<circle cx="110" cy="${y}" r="5" fill="#ffc83a" ${sw(2.4)}/>`);
  b.push(`<path d="M60 128L166 220" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M60 128L166 220" stroke="#8a4a2a" stroke-width="8" stroke-linecap="round"/>`);
  // a wing raised holding a letter (o.letter), the other at the side
  b.push(shaded('M40 146C24 160 22 186 34 204C44 196 52 180 54 160Z', '#8a5a34', '#5a3a1e', 'M24 180L60 180L60 210L24 210Z', { w: 4 }));
  if (o.letter !== false) {
    b.push(shaded('M178 146C196 140 206 124 204 106C192 110 182 124 176 136Z', '#8a5a34', '#5a3a1e', 'M190 120L220 120L220 150L190 150Z', { w: 4 }));
    b.push(`<g transform="rotate(-14 206 96)">${letterG(184, 78, 46, 30)}</g>`);
  } else b.push(shaded('M180 146C196 160 198 186 186 204C176 196 168 180 166 160Z', '#8a5a34', '#5a3a1e', 'M160 180L200 180L200 210L160 210Z', { w: 4 }));
  // the head: brown and round, two ear tufts, a pale facial disc
  b.push(shaded('M44 76C40 40 70 18 110 18C150 18 180 40 176 76C174 106 146 124 110 124C74 124 46 106 44 76Z', '#a8723e', '#7a4e26', 'M130 10L190 10L190 130L136 130Z', { w: 4.5, hi: 'M64 44C74 30 92 24 108 24C90 30 78 38 70 50Z', hiC: '#e0a868', hiA: 0.7, extra: '<path d="M60 96q6 4 12 0M68 106q6 4 12 0M140 100q6 4 12 0M150 92q6 4 12 0" stroke="#7a4e26" stroke-width="2.4" fill="none" stroke-linecap="round"/>' }));
  b.push(`<path d="M52 44L44 14L74 32Z" fill="#a8723e" ${sw(4)}/><path d="M168 44L176 14L146 32Z" fill="#a8723e" ${sw(4)}/>`);
  b.push(`<path d="M110 52C96 40 66 40 60 66C56 90 80 104 110 98C140 104 164 90 160 66C154 40 124 40 110 52Z" fill="#f4dcb0" ${sw(3)}/>`);
  // the round gold spectacles and the eyes behind them (o.smile: happy arcs)
  for (const x of [84, 136]) {
    b.push(`<circle cx="${x}" cy="70" r="20" fill="#fff8e8" opacity=".65"/>`);
    if (o.smile) b.push(`<path d="M${x - 9} 72Q${x} 62 ${x + 9} 72" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`);
    else b.push(eye(x, 70, 8, 9.5, '#c87a10'));
    b.push(`<circle cx="${x}" cy="70" r="20" fill="none" stroke="${OL}" stroke-width="6"/><circle cx="${x}" cy="70" r="20" fill="none" stroke="#ffc83a" stroke-width="3"/>`);
  }
  b.push(`<path d="M104 68Q110 62 116 68" fill="none" stroke="${OL}" stroke-width="5"/><path d="M104 68Q110 62 116 68" fill="none" stroke="#ffc83a" stroke-width="2.4"/>`);
  // the beak and the white moustache
  b.push(`<path d="M102 82L118 82L110 100Z" fill="#ffb02a" ${sw(3)}/>`);
  b.push(`<path d="M110 92C100 88 88 90 80 98C92 98 100 100 108 98Z M110 92C120 88 132 90 140 98C128 98 120 100 112 98Z" fill="#fff" ${sw(2.6)}/>`);
  // the postman's cap: navy crown, a red band, the gold crescent badge, a shiny peak
  b.push(shaded('M58 30C58 8 84 -2 110 -2C136 -2 162 8 162 30Z', '#2e3a7a', '#1a2250', 'M126 -10L170 -10L170 34L132 34Z', { w: 4.5, hi: 'M72 16C80 6 94 2 106 2C94 6 84 10 78 18Z', hiC: '#7a8ad8', hiA: 0.6 }));
  b.push(`<path d="M56 28L164 28L164 40L56 40Z" fill="#e8283a" ${sw(3.5)}/>`);
  b.push(`<path d="M56 40C74 52 146 52 164 40" fill="#141a3a" ${sw(3.5)}/><path d="M74 44C92 48 112 48 128 46" stroke="#6a7ac8" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
  b.push(`<path d="M116 8A12 12 0 1 0 116 30A9 9 0 1 1 116 8Z" fill="#ffc83a" ${sw(2.4)}/>`);
  return svg(232, 236, b.join(''), d1);
}

/* ---------------- a paper festival lantern ---------------- */
function lantern(col = '#ff7a3a') {
  const [d1, g1] = rg([[0, '#fff4c0'], [0.5, col], [1, '#a8301a']], 0.45, 0.45, 0.6);
  return svg(70, 110, `<path d="M35 0V12" stroke="${OL}" stroke-width="3"/><rect x="22" y="10" width="26" height="8" rx="2" fill="#3a2a4a" ${sw(2.4)}/>`
    + `<path d="M35 18C10 18 6 40 6 54C6 70 10 90 35 90C60 90 64 70 64 54C64 40 60 18 35 18Z" fill="${g1}" ${sw(3.4)}/>`
    + `<path d="M8 40Q35 46 62 40M6 56Q35 62 64 56M8 72Q35 78 62 72" fill="none" stroke="#a8301a" stroke-width="2" opacity=".7"/>`
    + `<rect x="22" y="88" width="26" height="8" rx="2" fill="#3a2a4a" ${sw(2.4)}/><path d="M30 96v10M35 96v12M40 96v10" stroke="#ffd23f" stroke-width="2.4"/>`, d1);
}

/* ---------------- the full moon (cratered, warm) ---------------- */
function moon() {
  const [d1, g1] = rg([[0, '#fffbe8'], [0.7, '#ffeeb0'], [1, '#f0c870']], 0.4, 0.38, 0.7);
  return svg(200, 200, `<circle cx="100" cy="100" r="92" fill="${g1}"/><circle cx="70" cy="76" r="18" fill="#f0d488" opacity=".6"/><circle cx="126" cy="120" r="24" fill="#f0d488" opacity=".55"/><circle cx="118" cy="58" r="10" fill="#f0d488" opacity=".6"/><circle cx="66" cy="132" r="9" fill="#f0d488" opacity=".6"/>`, d1);
}

/* ---------------- the lever and the buttons (the controls diagram) ---------------- */
function lever() {
  const [g1, u1] = rg([[0, '#e8c8ff'], [0.4, '#9358cc'], [1, '#3e1c78']], 0.35, 0.3, 0.7);
  return svg(120, 180, `<ellipse cx="60" cy="160" rx="50" ry="14" fill="#1a1424"/><ellipse cx="60" cy="156" rx="46" ry="12" fill="#3a3448"/><path d="M60 156L60 60" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M60 156L60 60" stroke="#c8d0e0" stroke-width="8" stroke-linecap="round"/><circle cx="60" cy="44" r="34" fill="${u1}" ${sw(5)}/><ellipse cx="50" cy="32" rx="12" ry="8" fill="#fff" opacity=".7"/>`, g1);
}
function button(top, side) {
  return svg(120, 90, `<ellipse cx="60" cy="56" rx="52" ry="26" fill="${side}" ${sw(5)}/><ellipse cx="60" cy="42" rx="52" ry="26" fill="${top}" ${sw(5)}/><ellipse cx="46" cy="34" rx="18" ry="8" fill="#fff" opacity=".5"/>`);
}
// the star badge (the ending's reward)
function badge() {
  return svg(120, 150, `<path d="M40 84L28 146L48 134L60 146L60 90Z" fill="#e8283a" ${sw(3.4)}/><path d="M80 84L92 146L72 134L60 146L60 90Z" fill="#2a3a8a" ${sw(3.4)}/>`
    + `<path d="${star(60, 56, 52, 0, 0.5)}" fill="#ffc83a" ${sw(4.5)}/><path d="${star(60, 56, 38, 0, 0.5)}" fill="#ffe27a"/><path d="M60 34A20 20 0 1 0 74 70A16 16 0 1 1 60 34Z" fill="#2a3a8a" ${sw(2.6)}/>`);
}

/* ---------------- a magic star (MAGIC back) and the CHECK POINT gate (more time) ---------------- */
function mstar() {
  const [d1, glow] = rg([[0.3, '#7ef0ff', 0.7], [1, '#7ef0ff', 0]]);
  return svg(120, 120, `<circle cx="60" cy="62" r="58" fill="${glow}"/>`
    + shaded(star(60, 64, 44, 0, 0.5), '#4ae0f0', '#1a8ab0', 'M60 0L120 0L120 120L60 120Z', { w: 4.5 })
    + `<path d="${star(56, 60, 22, 0, 0.5)}" fill="#ff9ccb"/><ellipse cx="46" cy="46" rx="6" ry="8" fill="#fff"/>`
    + twinkle(100, 20, 9, '#e0fcff') + twinkle(18, 96, 7, '#e0fcff'));
}
const DOT5 = { C: '01110100011000010000100000100001110', H: '10001100011000111111100011000110001', E: '11111100001000011110100001000011111', K: '10001100101010011000101001001010001',
  P: '11110100011000111110100001000010000', O: '01110100011000110001100011000101110', I: '01110001000010000100001000010001110', N: '10001110011010110011100011000110001', T: '11111001000010000100001000010000100' };
function cpgate() {
  const b = [];
  for (const x of [22, 198]) b.push(shaded(`M${x - 9} 62L${x + 9} 62L${x + 9} 196L${x - 9} 196Z`, '#8a8ab0', '#5a5a80', `M${x + 2} 50L${x + 20} 50L${x + 20} 200L${x + 2} 200Z`), `<circle cx="${x}" cy="52" r="12" fill="#ffd96a" ${sw(3.5)}/>`);
  b.push(`<path d="M18 88A92 80 0 0 1 202 88" fill="none" stroke="${OL}" stroke-width="16"/><path d="M18 88A92 80 0 0 1 202 88" fill="none" stroke="#d8902a" stroke-width="10"/><path d="M18 88A92 80 0 0 1 202 88" fill="none" stroke="#ffcf4a" stroke-width="4"/>`);
  for (let k = 0; k <= 8; k++) { const a = Math.PI * (1 + k / 8); b.push(`<path d="${star(110 + Math.cos(a) * 92, 88 + Math.sin(a) * 80, 8)}" fill="#fff19a" ${sw(2.2)}/>`); }
  b.push(`<path d="M68 30L68 46M152 30L152 46" stroke="${OL}" stroke-width="3"/>`, shaded('M40 44L180 44L180 76L40 76Z', '#1f7a78', '#13504f', 'M40 66L180 66L180 80L40 80Z', { w: 4 }));
  const txt = 'CHECK POINT', d = 2.4, w = txt.length * 6 * d - d; let x = 110 - w / 2;
  for (const ch of txt) { const f = DOT5[ch]; if (f) for (let k = 0; k < 35; k++) if (f[k] === '1') b.push(`<rect x="${(x + (k % 5) * d).toFixed(1)}" y="${(51.6 + ((k / 5) | 0) * d).toFixed(1)}" width="${d}" height="${d}" fill="#fff19a"/>`); x += 6 * d; }
  b.push(twinkle(110, 128, 12), twinkle(70, 150, 7), twinkle(150, 146, 8));
  return svg(220, 200, b.join(''));
}

window.BROOM_ART = { pechka, susu, owl, parcel: parcelPic, letter, window: window_, ring, balloon, crow, bell, firework, washing, lantern, moon, lever, button, badge, star, mstar, cpgate };
})();
