/* CART RUSH — the printed art of the cabinet (SVG): Nora riding cart No.7 at us (leaning into a bend, her lamp lit),
   Nora standing (cheering with her pick), Grandpa Bolt with his lantern, Pico the canary, the gems (ruby, emerald,
   sapphire, diamond, a gold nugget, the pocket watch), the things on the line (a rock fall, a low beam, broken track,
   a bat, a fireball, an icicle), the fork's signpost, the foreman's gold helmet, the lever and the buttons.
   Print style: an ink outline, a flat colour with one hard shade, a highlight, round picture-book shapes.
   cab/cabinet.js turns each into an image. claude/bitbox-cart-spec.md §8. */
(function () {
'use strict';
const OL = '#1c0c06';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
// the gradients made since the last picture go into its <defs> (rg() registers them)
let DEFS = [];
const svg = (w, h, body, defs = '') => { const d = DEFS.join('') + defs; DEFS = []; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><defs>${d}</defs>${body}</svg>`; };
let uid = 0;
const nid = p => 'ct' + p + (++uid);
// a shape filled, a shade (and a highlight) clipped inside it, then its ink outline
function shaded(d, fill, shade, shadeD, o = {}) {
  const id = nid('c');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${o.hi ? `<path d="${o.hi}" fill="${o.hiC || '#fff'}" opacity="${o.hiA || 0.5}"/>` : ''}${o.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(o.w || 4)}/>`;
}
function rg(stops, cx = 0.5, cy = 0.5, r = 0.5) {
  const id = nid('r'), def = `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([t, c, a]) => `<stop offset="${t}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;
  DEFS.push(def); return [def, `url(#${id})`];
}
const pts = P => P.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('') + 'Z';
function star(cx, cy, r, rot = 0, k = 0.45) {
  const P = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * k : r; P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts(P);
}
const twinkle = (x, y, r, c = '#fff6c0') => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;
const blush = (x, y, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#ff6a5a" opacity=".5"/>`;
// a big glossy picture-book eye: ink, an amber iris, two highlights (her eyes are amber like the game's)
const eye = (x, y, rx, ry, iris = '#b8641a', irisH = '#f0a03a') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x}" cy="${y + ry * 0.18}" rx="${rx * 0.8}" ry="${ry * 0.68}" fill="${iris}"/><ellipse cx="${x}" cy="${y + ry * 0.48}" rx="${rx * 0.55}" ry="${ry * 0.3}" fill="${irisH}"/><ellipse cx="${x}" cy="${y + ry * 0.1}" rx="${rx * 0.34}" ry="${ry * 0.42}" fill="${OL}"/><ellipse cx="${x + rx * 0.32}" cy="${y - ry * 0.38}" rx="${rx * 0.38}" ry="${ry * 0.28}" fill="#fff"/><circle cx="${x - rx * 0.34}" cy="${y + ry * 0.46}" r="${rx * 0.16}" fill="#fff" opacity=".85"/>`;

const C = {
  hel: '#f5c21b', helS: '#c88a0c', helH: '#fff1a0',
  skin: '#f7cba2', skinS: '#df9a6c', hair: '#7a3e1c', hairS: '#4e2410', hairH: '#b8743c',
  red: '#d8302a', redS: '#8e1a16', redH: '#ff8a6a',
  shirt: '#e2a62a', shirtS: '#a8700e', den: '#3a5fa8', denS: '#24407a', denH: '#7a9ad8',
  brass: '#e8b83a', brassS: '#a77a1e', brassH: '#fff0a0',
  steel: '#76808f', steelS: '#4a525e', steelH: '#b4bcc8', steelD: '#2e343c', rust: '#a4552a', rustS: '#6e3014',
  wood: '#a86a34', woodS: '#6e4018', woodH: '#d8a066', boot: '#5a3418', bootS: '#36200c',
  lamp: '#fff6c8', glow: '#ffd75a',
  pico: '#ffd632', picoS: '#e09a10', picoH: '#fff6a8',
};

/* ---------------- the people ---------------- */
// Nora's head facing us (the caller places it): the braid is drawn by the caller behind it. s = scale, o.open (mouth),
// o.joy (eyes shut in a smile), o.look (the irises' shift, -1…1)
function noraHead(cx, cy, s, o = {}) {
  const S = v => (v * s).toFixed(1);
  const faceD = `M${cx - 30 * s} ${cy - 6 * s}C${cx - 32 * s} ${cy + 18 * s} ${cx - 18 * s} ${cy + 34 * s} ${cx} ${cy + 35 * s}C${cx + 18 * s} ${cy + 34 * s} ${cx + 32 * s} ${cy + 18 * s} ${cx + 30 * s} ${cy - 6 * s}C${cx + 28 * s} ${cy - 30 * s} ${cx - 28 * s} ${cy - 30 * s} ${cx - 30 * s} ${cy - 6 * s}Z`;
  const ex = 13 * s, ey = cy + 6 * s, lk = (o.look || 0) * 2 * s;
  const eyes = o.joy
    ? [-1, 1].map(k => `<path d="M${cx + k * ex - 8 * s} ${ey + 2 * s}Q${cx + k * ex} ${ey - 8 * s} ${cx + k * ex + 8 * s} ${ey + 2 * s}" stroke="${OL}" stroke-width="${S(3.6)}" fill="none" stroke-linecap="round"/>`).join('')
    : eye(cx - ex + lk, ey, 7.2 * s, 9.2 * s) + eye(cx + ex + lk, ey, 7.2 * s, 9.2 * s)
      + [-1, 1].map(k => `<path d="M${cx + k * ex - 9 * s} ${ey - 9 * s}Q${cx + k * ex} ${ey - 14 * s} ${cx + k * ex + 9 * s} ${ey - 9 * s}" stroke="${OL}" stroke-width="${S(2.6)}" fill="none" stroke-linecap="round"/>`).join('')
      // a lash flick at the outer corner
      + [-1, 1].map(k => `<path d="M${cx + k * (ex + 7 * s)} ${ey - 5 * s}L${cx + k * (ex + 11 * s)} ${ey - 8 * s}" stroke="${OL}" stroke-width="${S(2.2)}" stroke-linecap="round"/>`).join('');
  // brows: set and determined (o.worry: tilted up in the middle)
  const brow = [-1, 1].map(k => o.worry
    ? `<path d="M${cx + k * 6 * s} ${cy - 8 * s}L${cx + k * 20 * s} ${cy - 11 * s}" stroke="${C.hairS}" stroke-width="${S(3.2)}" stroke-linecap="round"/>`
    : `<path d="M${cx + k * 6 * s} ${cy - 9 * s}L${cx + k * 20 * s} ${cy - 13 * s}" stroke="${C.hairS}" stroke-width="${S(3.2)}" stroke-linecap="round"/>`).join('');
  const mouth = o.open
    ? `<path d="M${cx - 9 * s} ${cy + 20 * s}Q${cx} ${cy + 18 * s} ${cx + 9 * s} ${cy + 20 * s}Q${cx + 7 * s} ${cy + 31 * s} ${cx} ${cy + 31 * s}Q${cx - 7 * s} ${cy + 31 * s} ${cx - 9 * s} ${cy + 20 * s}Z" fill="#7a1a1a" ${sw(2.4 * s)}/><path d="M${cx - 7 * s} ${cy + 21 * s}L${cx + 7 * s} ${cy + 21 * s}L${cx + 6 * s} ${cy + 24 * s}L${cx - 6 * s} ${cy + 24 * s}Z" fill="#fff"/><ellipse cx="${cx}" cy="${cy + 28 * s}" rx="${4 * s}" ry="${2.4 * s}" fill="#ff7a7a"/>`
    : `<path d="M${cx - 8 * s} ${cy + 21 * s}Q${cx} ${cy + 27 * s} ${cx + 9 * s} ${cy + 20 * s}" stroke="${OL}" stroke-width="${S(2.8)}" fill="none" stroke-linecap="round"/>`;
  return shaded(faceD, C.skin, C.skinS, `M${cx + 18 * s} ${cy - 30 * s}C${cx + 34 * s} ${cy - 10 * s} ${cx + 30 * s} ${cy + 24 * s} ${cx + 6 * s} ${cy + 36 * s}L${cx + 40 * s} ${cy + 40 * s}L${cx + 40 * s} ${cy - 30 * s}Z`, { w: 3.6 * s })
    // the fringe under the helmet: three locks of hair
    + shaded(`M${cx - 31 * s} ${cy - 4 * s}C${cx - 30 * s} ${cy - 18 * s} ${cx - 24 * s} ${cy - 22 * s} ${cx - 16 * s} ${cy - 22 * s}L${cx + 22 * s} ${cy - 22 * s}C${cx + 28 * s} ${cy - 20 * s} ${cx + 32 * s} ${cy - 12 * s} ${cx + 31 * s} ${cy - 2 * s}C${cx + 26 * s} ${cy - 10 * s} ${cx + 20 * s} ${cy - 12 * s} ${cx + 14 * s} ${cy - 13 * s}C${cx + 10 * s} ${cy - 8 * s} ${cx + 4 * s} ${cy - 6 * s} ${cx - 2 * s} ${cy - 8 * s}C${cx - 8 * s} ${cy - 6 * s} ${cx - 16 * s} ${cy - 8 * s} ${cx - 20 * s} ${cy - 12 * s}C${cx - 24 * s} ${cy - 10 * s} ${cx - 28 * s} ${cy - 8 * s} ${cx - 31 * s} ${cy - 4 * s}Z`,
      C.hair, C.hairS, `M${cx + 10 * s} ${cy - 22 * s}L${cx + 34 * s} ${cy - 22 * s}L${cx + 34 * s} ${cy}Z`, { w: 3 * s, hi: `M${cx - 18 * s} ${cy - 18 * s}Q${cx - 6 * s} ${cy - 20 * s} ${cx + 6 * s} ${cy - 18 * s}L${cx + 4 * s} ${cy - 15 * s}Q${cx - 6 * s} ${cy - 17 * s} ${cx - 16 * s} ${cy - 15 * s}Z`, hiC: C.hairH, hiA: 0.9 })
    + brow + eyes + blush(cx - 21 * s, cy + 17 * s, 6 * s) + blush(cx + 21 * s, cy + 17 * s, 6 * s)
    // a smudge of ore dust on her cheek, the nose
    + `<ellipse cx="${cx + 20 * s}" cy="${cy + 24 * s}" rx="${4 * s}" ry="${2 * s}" fill="#8a5a3a" opacity=".45"/><path d="M${cx - 1 * s} ${cy + 14 * s}Q${cx + 2 * s} ${cy + 16 * s} ${cx} ${cy + 17 * s}" stroke="${C.skinS}" stroke-width="${S(2.2)}" fill="none" stroke-linecap="round"/>`
    + mouth;
}
// the yellow helmet: a dome, a brim, the brass lamp on the front (o.lit: a glow round the lens)
function helmet(cx, cy, s, o = {}) {
  const dome = `M${cx - 36 * s} ${cy}C${cx - 36 * s} ${cy - 40 * s} ${cx + 36 * s} ${cy - 40 * s} ${cx + 36 * s} ${cy}Z`;
  const brim = `M${cx - 46 * s} ${cy + 2 * s}C${cx - 46 * s} ${cy - 6 * s} ${cx + 46 * s} ${cy - 6 * s} ${cx + 46 * s} ${cy + 2 * s}C${cx + 46 * s} ${cy + 10 * s} ${cx - 46 * s} ${cy + 10 * s} ${cx - 46 * s} ${cy + 2 * s}Z`;
  const [gd, gu] = rg([[0, '#fffbe0', 1], [0.35, '#ffe27a', 0.7], [1, '#ffd75a', 0]]);
  return (o.lit ? `<circle cx="${cx}" cy="${cy - 22 * s}" r="${30 * s}" fill="${gu}"/>` : '')
    + shaded(dome, o.gold ? '#f2c43a' : C.hel, o.gold ? '#b8801a' : C.helS, `M${cx + 12 * s} ${cy - 30 * s}C${cx + 32 * s} ${cy - 24 * s} ${cx + 36 * s} ${cy - 10 * s} ${cx + 36 * s} ${cy}L${cx + 40 * s} ${cy}L${cx + 40 * s} ${cy - 34 * s}Z`, { w: 3.6 * s, hi: `M${cx - 26 * s} ${cy - 10 * s}C${cx - 24 * s} ${cy - 24 * s} ${cx - 12 * s} ${cy - 30 * s} ${cx - 2 * s} ${cy - 30 * s}C${cx - 12 * s} ${cy - 26 * s} ${cx - 20 * s} ${cy - 20 * s} ${cx - 22 * s} ${cy - 8 * s}Z`, hiC: '#fff', hiA: 0.7 })
    // the ridge down the middle of the dome
    + `<path d="M${cx - 4 * s} ${cy - 29 * s}Q${cx - 5 * s} ${cy - 14 * s} ${cx - 4 * s} ${cy}" stroke="${o.gold ? '#b8801a' : C.helS}" stroke-width="${3 * s}" fill="none"/>`
    + shaded(brim, o.gold ? '#f2c43a' : C.hel, o.gold ? '#b8801a' : C.helS, `M${cx - 46 * s} ${cy + 3 * s}C${cx - 46 * s} ${cy + 10 * s} ${cx + 46 * s} ${cy + 10 * s} ${cx + 46 * s} ${cy + 3 * s}L${cx + 46 * s} ${cy + 12 * s}L${cx - 46 * s} ${cy + 12 * s}Z`, { w: 3.4 * s })
    // the lamp: a brass ring and the lens
    + `<circle cx="${cx}" cy="${cy - 22 * s}" r="${11 * s}" fill="${C.brass}" ${sw(3 * s)}/><circle cx="${cx}" cy="${cy - 22 * s}" r="${7 * s}" fill="${o.lit ? C.lamp : '#c8d8e8'}" stroke="${C.brassS}" stroke-width="${1.6 * s}"/><circle cx="${cx - 2.4 * s}" cy="${cy - 24.4 * s}" r="${2.4 * s}" fill="#fff"/>`
    + (o.gold ? `<path d="${star(cx + 18 * s, cy - 12 * s, 6 * s)}" fill="#fff6c0" stroke="#b8801a" stroke-width="${1.2 * s}"/>` : '');
}
// her braid: a thick rope of hair from behind the right ear, tied with a red ribbon. (x0, y0) its root, (x1, y1) the end,
// bend: how far it swings out
function braid(x0, y0, x1, y1, bend, s) {
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2;
  const n = 7; let out = `<path d="M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}" stroke="${OL}" stroke-width="${21 * s}" fill="none" stroke-linecap="round"/><path d="M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}" stroke="${C.hair}" stroke-width="${15 * s}" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
    out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${6 * s}" ry="${3.4 * s}" fill="${i & 1 ? C.hairS : C.hairH}" transform="rotate(${(Math.atan2(y1 - y0, x1 - x0) * 57.3 + 60).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return out + `<path d="M${x1 - 8 * s} ${y1 - 4 * s}L${x1 + 8 * s} ${y1 - 8 * s}L${x1 + 4 * s} ${y1 + 4 * s}Z" fill="${C.red}" ${sw(2.2 * s)}/>`
    + `<path d="M${x1} ${y1}Q${x1 - 4 * s} ${y1 + 10 * s} ${x1 + 2 * s} ${y1 + 16 * s}" stroke="${C.hairS}" stroke-width="${5 * s}" fill="none" stroke-linecap="round"/>`;
}
// the red scarf knotted at her throat, its ends streaming to one side (dir -1 left, 1 right) by len
function scarf(cx, cy, s, dir = -1, len = 1) {
  const e = (k, dy) => `M${cx + dir * 6 * s} ${cy + 2 * s}C${cx + dir * 26 * s * len} ${cy + (dy - 8) * s} ${cx + dir * 46 * s * len} ${cy + (dy + 6) * s} ${cx + dir * 66 * s * len} ${cy + (dy - 4) * s}L${cx + dir * 60 * s * len} ${cy + (dy + 8) * s}C${cx + dir * 44 * s * len} ${cy + (dy + 16) * s} ${cx + dir * 24 * s * len} ${cy + (dy + 6) * s} ${cx + dir * 6 * s} ${cy + 10 * s}Z`;
  return shaded(e(0, 10), C.redS, C.redS, '', { w: 3 * s }) + shaded(e(0, -2), C.red, C.redS, '', { w: 3 * s, hi: `M${cx + dir * 14 * s} ${cy}C${cx + dir * 30 * s * len} ${cy - 6 * s} ${cx + dir * 44 * s * len} ${cy} ${cx + dir * 56 * s * len} ${cy - 4 * s}`, hiC: C.redH, hiA: 0.6 })
    + shaded(`M${cx - 18 * s} ${cy - 4 * s}Q${cx} ${cy + 10 * s} ${cx + 18 * s} ${cy - 4 * s}L${cx + 14 * s} ${cy + 8 * s}Q${cx} ${cy + 18 * s} ${cx - 14 * s} ${cy + 8 * s}Z`, C.red, C.redS, `M${cx} ${cy + 6 * s}L${cx + 20 * s} ${cy - 4 * s}L${cx + 20 * s} ${cy + 20 * s}Z`, { w: 3 * s })
    + `<circle cx="${cx + dir * 6 * s}" cy="${cy + 6 * s}" r="${6 * s}" fill="${C.red}" ${sw(2.6 * s)}/>`
    // white polka dots, like a bandana
    + [[-10, 2], [8, 4], [0, 10]].map(([dx, dy]) => `<circle cx="${cx + dx * s}" cy="${cy + dy * s}" r="${1.6 * s}" fill="#fff" opacity=".85"/>`).join('');
}
// Pico the canary: a round yellow bird, a dark eye, a little orange beak. o.fly: the wings up; o.sing: the beak open and
// a note; facing right (flip it in the caller)
function pico(o = {}) {
  const body = 'M18 46C14 28 28 14 46 14C64 14 74 28 72 44C70 60 56 68 42 68C28 68 20 60 18 46Z';
  const wing = o.fly
    ? shaded('M36 38C26 22 12 14 4 18C10 26 14 34 22 40C14 40 8 44 6 48C18 50 30 48 38 44Z', C.pico, C.picoS, 'M6 48C18 50 30 48 38 44L36 38C28 42 16 44 6 48Z', { w: 3.2, hi: 'M12 22C20 24 28 30 32 36L28 36C24 30 18 26 12 22Z', hiC: '#fff', hiA: 0.6 })
    : shaded('M30 40C36 34 50 34 54 44C56 52 48 58 38 56C30 54 26 46 30 40Z', C.pico, C.picoS, 'M30 48C34 54 44 58 54 50L56 60L28 60Z', { w: 3.2 });
  return svg(92, 82,
    (o.fly ? '' : `<ellipse cx="46" cy="76" rx="22" ry="4" fill="${OL}" opacity=".25"/>`)
    // the tail
    + shaded('M22 54L4 66L8 52L2 46L20 46Z', C.picoS, C.picoS, '', { w: 3 })
    + shaded(body, C.pico, C.picoS, 'M60 20C72 30 74 48 64 60C56 68 40 70 30 64C48 62 62 52 64 36C64 30 62 24 60 20Z', { w: 3.6, hi: 'M30 26C34 20 42 18 48 18C40 22 34 28 32 36Z', hiC: '#fff', hiA: 0.7 })
    // the crest feathers on top
    + shaded('M44 16C42 8 46 4 50 4C48 8 50 12 52 14C54 8 58 8 60 10C56 12 56 16 54 18Z', C.pico, C.picoS, '', { w: 2.8 })
    + wing
    + `<ellipse cx="56" cy="36" rx="5.2" ry="6.4" fill="${OL}"/><ellipse cx="57.6" cy="33.6" rx="2" ry="2.4" fill="#fff"/><circle cx="54.6" cy="39" r="1" fill="#fff" opacity=".8"/>`
    + blush(52, 46, 5)
    + (o.sing
      ? `<path d="M66 40L82 34L70 44Z" fill="#f08a1a" ${sw(2.6)}/><path d="M66 44L80 48L68 48Z" fill="#c4561a" ${sw(2.6)}/>`
        + `<path d="M84 16L84 4L90 6" stroke="${OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse cx="81.6" cy="16.6" rx="3.6" ry="2.8" fill="${OL}" transform="rotate(-20 81.6 16.6)"/>`
      : `<path d="M66 38L80 42L66 46Z" fill="#f08a1a" ${sw(2.6)}/>`)
    // the little legs (perched)
    + (o.fly ? '' : `<path d="M40 66L38 74M48 66L48 74M34 74L44 74M44 74L52 74" stroke="#e07a1a" stroke-width="2.6" stroke-linecap="round"/>`)
  );
}
// Nora's top half in the cart, seen from the front: shoulders, the shirt and overall bib, her hands on the rim.
// Drawn by noraCart only.
function noraTop(cx, by, s, lean, o = {}) {
  const hx = cx + lean * 14 * s, hy = by - 78 * s;
  // the braid flies out behind her right shoulder
  const back = braid(hx + 22 * s, hy + 10 * s, hx + 70 * s, hy + 20 * s - lean * 6 * s, -10 * s, s);
  const torso = `M${cx - 40 * s} ${by}C${cx - 42 * s} ${by - 30 * s} ${cx - 30 * s} ${by - 44 * s} ${hx} ${by - 46 * s}C${cx + 30 * s} ${by - 44 * s} ${cx + 42 * s} ${by - 30 * s} ${cx + 40 * s} ${by}Z`;
  const bib = `M${cx - 18 * s + lean * 4 * s} ${by}L${cx - 16 * s + lean * 6 * s} ${by - 26 * s}L${cx + 16 * s + lean * 6 * s} ${by - 26 * s}L${cx + 18 * s + lean * 4 * s} ${by}Z`;
  // the arms: from the shoulders down and out to her hands on the rim
  const arm = k => {
    const sx = cx + k * 30 * s + lean * 6 * s, sy = by - 38 * s, ex = cx + k * 62 * s, ey = by + 6 * s;
    return `<path d="M${sx} ${sy}Q${cx + k * 58 * s} ${by - 34 * s} ${ex} ${ey}" stroke="${OL}" stroke-width="${22 * s}" fill="none" stroke-linecap="round"/><path d="M${sx} ${sy}Q${cx + k * 58 * s} ${by - 34 * s} ${ex} ${ey}" stroke="${C.shirt}" stroke-width="${15 * s}" fill="none" stroke-linecap="round"/>`
      // the rolled sleeve
      + `<path d="M${cx + k * 50 * s} ${by - 24 * s}L${cx + k * 62 * s} ${by - 18 * s}" stroke="${OL}" stroke-width="${16 * s}" stroke-linecap="round"/><path d="M${cx + k * 50 * s} ${by - 24 * s}L${cx + k * 62 * s} ${by - 18 * s}" stroke="${C.shirtS}" stroke-width="${10 * s}" stroke-linecap="round"/>`
      // the work glove gripping the rim
      + `<ellipse cx="${ex}" cy="${ey}" rx="${11 * s}" ry="${9 * s}" fill="#c08a4a" ${sw(3 * s)}/><path d="M${ex - 6 * s} ${ey + 2 * s}L${ex + 6 * s} ${ey + 2 * s}" stroke="#8a5a2a" stroke-width="${2 * s}"/>`;
  };
  return back + arm(-1) + arm(1)
    + shaded(torso, C.shirt, C.shirtS, `M${cx + 10 * s} ${by - 46 * s}C${cx + 30 * s} ${by - 44 * s} ${cx + 42 * s} ${by - 30 * s} ${cx + 40 * s} ${by}L${cx + 50 * s} ${by}L${cx + 50 * s} ${by - 50 * s}Z`, { w: 3.6 * s })
    + shaded(bib, C.den, C.denS, `M${cx + 4 * s} ${by - 26 * s}L${cx + 20 * s} ${by - 26 * s}L${cx + 22 * s} ${by}L${cx + 6 * s} ${by}Z`, { w: 3 * s })
    + [-1, 1].map(k => `<path d="M${cx + k * 14 * s + lean * 6 * s} ${by - 24 * s}L${cx + k * 22 * s + lean * 3 * s} ${by - 46 * s}" stroke="${OL}" stroke-width="${10 * s}" stroke-linecap="round"/><path d="M${cx + k * 14 * s + lean * 6 * s} ${by - 24 * s}L${cx + k * 22 * s + lean * 3 * s} ${by - 46 * s}" stroke="${C.den}" stroke-width="${6 * s}" stroke-linecap="round"/><rect x="${cx + k * 14 * s + lean * 6 * s - 4 * s}" y="${by - 28 * s}" width="${8 * s}" height="${7 * s}" rx="${1.4 * s}" fill="${C.brass}" ${sw(1.8 * s)}/>`).join('')
    + `<rect x="${cx - 8 * s + lean * 5 * s}" y="${by - 16 * s}" width="${16 * s}" height="${10 * s}" rx="${2 * s}" fill="${C.denH}" opacity=".6"/>`
    // the neck, the head, the scarf, the helmet
    + `<rect x="${hx - 9 * s}" y="${hy + 26 * s}" width="${18 * s}" height="${16 * s}" fill="${C.skinS}" ${sw(3 * s)}/>`
    + noraHead(hx, hy, s, { open: o.open, look: lean * 0.6 })
    + scarf(hx, hy + 40 * s, s, -1, 1.1)
    + helmet(hx, hy - 18 * s, s * 0.9, { lit: 1 });
}
// cart No.7 coming at us, Nora in it leaning into the bend (o.lean -1…1), sparks off the wheels (o.sparks: false to leave
// them off), Pico on the front rim (o.pico: false). The view is a little from above and to the left.
function noraCart(o = {}) {
  const lean = o.lean == null ? 0.5 : o.lean, W = 300, H = 290, cx = 150;
  const top = 168, bot = 252, tl = 52, tr = 248, bl = 72, br = 228;   // the front face
  const face = `M${tl} ${top}L${tr} ${top}L${br} ${bot}L${bl} ${bot}Z`;
  const rim = `M${tl - 6} ${top - 8}L${tr + 6} ${top - 8}L${tr + 6} ${top + 6}L${tl - 6} ${top + 6}Z`;
  const backRim = `M${tl + 18} ${top - 30}L${tr - 14} ${top - 30}L${tr + 6} ${top - 8}L${tl - 6} ${top - 8}Z`;
  const side = `M${tr + 6} ${top - 8}L${tr - 14} ${top - 30}L${tr - 6} ${bot - 30}L${br} ${bot}L${tr} ${top + 6}Z`;
  const wheel = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="20" fill="${C.steelD}" ${sw(4)}/><ellipse cx="${x}" cy="${y}" rx="13" ry="12" fill="${C.steel}"/><ellipse cx="${x}" cy="${y}" rx="5" ry="5" fill="${OL}"/><path d="M${x - 12} ${y - 8}Q${x - 6} ${y - 14} ${x + 4} ${y - 13}" stroke="${C.steelH}" stroke-width="2.4" fill="none"/>`;
  // sparks: bright streaks flying back off the wheels on the side she leans away from
  const sparks = o.sparks === false ? '' : (() => {
    let s = ''; const sd = lean >= 0 ? -1 : 1, x0 = sd < 0 ? bl + 4 : br - 4, y0 = bot + 22;
    for (let i = 0; i < 12; i++) {
      const a = (sd < 0 ? Math.PI : 0) + (i / 11 - 0.5) * 1.1 - sd * 0.35, l = 26 + (i * 37 % 30), x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l * 0.7 - 6;
      s += `<path d="M${x0} ${y0}L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${i % 3 ? '#ffd75a' : '#fff6c8'}" stroke-width="${i % 3 ? 2.4 : 3.4}" stroke-linecap="round"/>`;
    }
    const [g0, u0] = rg([[0, '#fff6c8', 1], [0.4, '#ffb02a', 0.6], [1, '#ff6a1a', 0]]);
    return `<circle cx="${x0}" cy="${y0}" r="18" fill="${u0}"/>` + s;
  })();
  // the rivets along the rim and down the face
  const rivets = Array.from({ length: 9 }, (_, i) => { const x = tl + 6 + i * (tr - tl - 12) / 8; return `<circle cx="${x.toFixed(1)}" cy="${top - 1}" r="3" fill="${C.steelH}" ${sw(1.6)}/>`; }).join('')
    + [0.25, 0.75].map(t => `<path d="M${tl + (tr - tl) * t + (bl - tl) * 0} ${top + 10}L${bl + (br - bl) * t} ${bot - 6}" stroke="${C.steelS}" stroke-width="5"/>`).join('');
  return svg(W, H,
    `<ellipse cx="${cx}" cy="${bot + 30}" rx="${120}" ry="12" fill="${OL}" opacity=".35"/>`
    // the back of the tub and its inside, the wheels behind
    + wheel(br - 6, bot + 18) + wheel(bl + 6, bot + 18)
    + shaded(side, C.steelS, C.steelD, '', { w: 4 })
    + shaded(backRim, C.steelD, C.steelD, '', { w: 4 })
    // Nora in it
    + noraTop(cx + 4, top + 2, 1, lean, o)
    // the front of the tub: dented steel, rust streaks, the brass number plate, the brake lever and the lantern
    + shaded(face, C.steel, C.steelS, `M${cx + 40} ${top}L${tr} ${top}L${br} ${bot}L${cx + 30} ${bot}Z`, {
      w: 4.4, hi: `M${tl + 10} ${top + 10}L${cx - 30} ${top + 10}L${cx - 40} ${top + 22}L${tl + 14} ${top + 22}Z`, hiC: C.steelH, hiA: 0.7,
      extra: `<path d="M${cx - 50} ${top + 12}Q${cx - 54} ${top + 40} ${cx - 46} ${bot - 4}" stroke="${C.rust}" stroke-width="6" fill="none" opacity=".75"/><path d="M${cx + 64} ${top + 14}Q${cx + 58} ${top + 44} ${cx + 66} ${bot - 10}" stroke="${C.rust}" stroke-width="5" fill="none" opacity=".7"/><ellipse cx="${cx - 74}" cy="${bot - 22}" rx="10" ry="6" fill="${C.rustS}" opacity=".5"/>`,
    })
    + rivets
    + shaded(rim, C.steelH, C.steel, `M${tl - 6} ${top}L${tr + 6} ${top}L${tr + 6} ${top + 6}L${tl - 6} ${top + 6}Z`, { w: 4 })
    // her gloves over the rim (drawn again in front of it)
    + [-1, 1].map(k => `<ellipse cx="${cx + 4 + k * 62}" cy="${top + 2 + 6}" rx="11" ry="9" fill="#c08a4a" ${sw(3)}/><path d="M${cx + 4 + k * 62 - 7} ${top + 8}L${cx + 4 + k * 62 - 7} ${top + 14}M${cx + 4 + k * 62} ${top + 9}L${cx + 4 + k * 62} ${top + 15}M${cx + 4 + k * 62 + 7} ${top + 8}L${cx + 4 + k * 62 + 7} ${top + 14}" stroke="#8a5a2a" stroke-width="2"/>`).join('')
    + `<rect x="${cx - 24}" y="${top + 36}" width="48" height="30" rx="4" fill="${C.brass}" ${sw(3.4)}/><rect x="${cx - 19}" y="${top + 41}" width="38" height="20" rx="2" fill="#f6e2a8"/><text x="${cx}" y="${top + 58}" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="18" fill="${C.red}">07</text>`
    + [[cx - 20, top + 40], [cx + 20, top + 40], [cx - 20, top + 62], [cx + 20, top + 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${C.brassS}"/>`).join('')
    // the brake lever on the right side, its red knob
    + `<path d="M${tr - 2} ${top + 20}L${tr + 22} ${top - 70}" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M${tr - 2} ${top + 20}L${tr + 22} ${top - 70}" stroke="${C.steelH}" stroke-width="4.4" stroke-linecap="round"/><circle cx="${tr + 23}" cy="${top - 74}" r="10" fill="${C.red}" ${sw(3.4)}/><circle cx="${tr + 20}" cy="${top - 77}" r="3.4" fill="#fff" opacity=".6"/>`
    // the lantern hanging off the left corner, lit
    + (() => { const [g1, u1] = rg([[0, '#fff6c8', 1], [0.35, '#ffd75a', 0.55], [1, '#ff9a2a', 0]]); return `<circle cx="${tl - 10}" cy="${top + 34}" r="34" fill="${u1}"/>`; })()
    + `<path d="M${tl - 2} ${top - 4}Q${tl - 12} ${top + 2} ${tl - 10} ${top + 14}" stroke="${OL}" stroke-width="3" fill="none"/>`
    + shaded(`M${tl - 22} ${top + 18}L${tl + 2} ${top + 18}L${tl} ${top + 50}L${tl - 20} ${top + 50}Z`, '#fff1a0', '#ffd75a', `M${tl - 10} ${top + 18}L${tl + 2} ${top + 18}L${tl} ${top + 50}L${tl - 10} ${top + 50}Z`, { w: 3.2 })
    + `<path d="M${tl - 24} ${top + 18}L${tl + 4} ${top + 18}M${tl - 22} ${top + 50}L${tl + 2} ${top + 50}" stroke="${OL}" stroke-width="5" stroke-linecap="round"/><path d="M${tl - 24} ${top + 18}L${tl + 4} ${top + 18}M${tl - 22} ${top + 50}L${tl + 2} ${top + 50}" stroke="${C.brass}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="${tl - 10}" cy="${top + 36}" rx="4" ry="7" fill="#ff8a1a"/><ellipse cx="${tl - 10}" cy="${top + 38}" rx="2" ry="4" fill="#fff6c8"/>`
    + sparks
    // Pico on the front rim, singing
    + (o.pico === false ? '' : `<g transform="translate(${tr - 70} ${top - 52}) scale(.62)">${pico({ sing: 1 }).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<defs><\/defs>/, '')}</g>`)
  );
}
// Nora standing: the whole of her, boots and all. o.cheer: the pick raised in her right hand, the other fist up;
// o.wave: one hand up; else her hands on her hips
function noraStand(o = {}) {
  const cx = 90, by = 300;
  const legs = [-1, 1].map(k => shaded(`M${cx + k * 6} ${by - 112}L${cx + k * 30} ${by - 112}L${cx + k * 28} ${by - 30}L${cx + k * 8} ${by - 30}Z`, C.den, C.denS, k > 0 ? `M${cx + k * 20} ${by - 112}L${cx + k * 32} ${by - 112}L${cx + k * 30} ${by - 30}L${cx + k * 18} ${by - 30}Z` : '', { w: 3.6 })
    + `<path d="M${cx + k * 8} ${by - 40}L${cx + k * 28} ${by - 40}" stroke="${C.denH}" stroke-width="5"/>`
    + shaded(`M${cx + k * 4} ${by - 34}L${cx + k * 30} ${by - 34}L${cx + k * 34} ${by - 12}C${cx + k * 36} ${by - 2} ${cx + k * 30} ${by} ${cx + k * 20} ${by}L${cx + k * 4} ${by}Z`, C.boot, C.bootS, `M${cx + k * 4} ${by - 8}L${cx + k * 38} ${by - 8}L${cx + k * 38} ${by + 2}L${cx + k * 4} ${by + 2}Z`, { w: 3.6 })).join('');
  const torso = `M${cx - 34} ${by - 104}C${cx - 38} ${by - 140} ${cx - 34} ${by - 170} ${cx} ${by - 172}C${cx + 34} ${by - 170} ${cx + 38} ${by - 140} ${cx + 34} ${by - 104}Z`;
  const overall = `M${cx - 34} ${by - 120}L${cx - 22} ${by - 150}L${cx + 22} ${by - 150}L${cx + 34} ${by - 120}L${cx + 34} ${by - 102}L${cx - 34} ${by - 102}Z`;
  // an arm from the shoulder (sx, sy) through the elbow to the hand
  const arm = (sx, sy, ex, ey, hx, hy, glove = 1) => `<path d="M${sx} ${sy}Q${ex} ${ey} ${hx} ${hy}" stroke="${OL}" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M${sx} ${sy}Q${ex} ${ey} ${hx} ${hy}" stroke="${C.shirt}" stroke-width="15" fill="none" stroke-linecap="round"/>`
    + (glove ? `<circle cx="${hx}" cy="${hy}" r="11" fill="#c08a4a" ${sw(3)}/><path d="M${hx - 6} ${hy - 2}L${hx + 6} ${hy - 2}" stroke="#8a5a2a" stroke-width="2"/>` : '');
  const pick = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0L0 -96" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M0 0L0 -96" stroke="${C.wood}" stroke-width="6" stroke-linecap="round"/>${shaded('M-46 -88C-20 -106 20 -106 46 -88L40 -84C18 -96 -18 -96 -40 -84Z', '#b4bcc8', '#76808f', 'M-46 -88L-40 -84C-18 -96 18 -96 40 -84L46 -88L46 -80L-46 -80Z', { w: 3.4 })}<rect x="-7" y="-104" width="14" height="18" rx="2" fill="#76808f" ${sw(3)}/></g>`;
  let arms;
  if (o.cheer) arms = pick(cx + 66, by - 198, 18) + arm(cx + 28, by - 160, cx + 56, by - 170, cx + 64, by - 204) + arm(cx - 28, by - 160, cx - 54, by - 176, cx - 50, by - 206);
  else if (o.wave) arms = arm(cx + 28, by - 160, cx + 44, by - 130, cx + 36, by - 112) + arm(cx - 28, by - 160, cx - 58, by - 178, cx - 54, by - 210);
  else arms = arm(cx + 28, by - 160, cx + 50, by - 140, cx + 34, by - 116) + arm(cx - 28, by - 160, cx - 50, by - 140, cx - 34, by - 116);
  const hy = by - 214;
  return svg(190, 310,
    `<ellipse cx="${cx}" cy="${by + 2}" rx="56" ry="7" fill="${OL}" opacity=".3"/>`
    + braid(cx + 24, hy + 8, cx + 44, hy + 84, 18, 1)
    + legs
    + shaded(torso, C.shirt, C.shirtS, `M${cx + 12} ${by - 172}C${cx + 34} ${by - 168} ${cx + 38} ${by - 140} ${cx + 34} ${by - 104}L${cx + 44} ${by - 104}L${cx + 44} ${by - 176}Z`, { w: 3.6 })
    + shaded(overall, C.den, C.denS, `M${cx + 14} ${by - 150}L${cx + 22} ${by - 150}L${cx + 34} ${by - 120}L${cx + 34} ${by - 102}L${cx + 16} ${by - 102}Z`, { w: 3.4 })
    + [-1, 1].map(k => `<rect x="${cx + k * 22 - 5}" y="${by - 152}" width="10" height="9" rx="1.6" fill="${C.brass}" ${sw(2)}/>`).join('')
    + `<rect x="${cx - 12}" y="${by - 138}" width="24" height="16" rx="2" fill="${C.denS}" ${sw(2.4)}/><path d="M${cx - 30} ${by - 104}L${cx + 30} ${by - 104}" stroke="#5a3418" stroke-width="7"/><rect x="${cx - 6}" y="${by - 108}" width="12" height="8" fill="${C.brass}" ${sw(1.8)}/>`
    + arms
    + `<rect x="${cx - 9}" y="${hy + 28}" width="18" height="16" fill="${C.skinS}" ${sw(3)}/>`
    + noraHead(cx, hy, 1, { open: o.cheer || o.wave, joy: o.joy })
    + scarf(cx, hy + 42, 1, -1, 0.7)
    + helmet(cx, hy - 18, 0.9, { lit: 1 })
  );
}
// Grandpa Bolt: the old foreman, standing, his lantern held up in his left hand; a cap with the mine's badge, white hair
// and a great white beard, a brown waistcoat, the watch chain, the keys at his belt
function bolt(o = {}) {
  const cx = 96, by = 300, hy = 92;
  const coat = `M${cx - 50} ${by - 6}L${cx - 46} ${hy + 70}C${cx - 40} ${hy + 50} ${cx - 20} ${hy + 44} ${cx} ${hy + 44}C${cx + 20} ${hy + 44} ${cx + 40} ${hy + 50} ${cx + 46} ${hy + 70}L${cx + 50} ${by - 6}Z`;
  const vest = `M${cx - 30} ${by - 60}L${cx - 30} ${hy + 60}L${cx} ${hy + 90}L${cx + 30} ${hy + 60}L${cx + 30} ${by - 60}Z`;
  const beard = `M${cx - 30} ${hy + 8}C${cx - 34} ${hy + 40} ${cx - 24} ${hy + 70} ${cx} ${hy + 84}C${cx + 24} ${hy + 70} ${cx + 34} ${hy + 40} ${cx + 30} ${hy + 8}C${cx + 18} ${hy + 22} ${cx - 18} ${hy + 22} ${cx - 30} ${hy + 8}Z`;
  const head = `M${cx - 30} ${hy}C${cx - 32} ${hy - 34} ${cx + 32} ${hy - 34} ${cx + 30} ${hy}C${cx + 30} ${hy + 24} ${cx + 18} ${hy + 34} ${cx} ${hy + 34}C${cx - 18} ${hy + 34} ${cx - 30} ${hy + 24} ${cx - 30} ${hy}Z`;
  const [lg, lu] = rg([[0, '#fff6c8', 1], [0.3, '#ffd75a', 0.55], [1, '#ff9a2a', 0]]);
  const lx = cx + 72, ly = hy + 20;
  return svg(210, 310,
    `<ellipse cx="${cx}" cy="${by}" rx="64" ry="7" fill="${OL}" opacity=".3"/>`
    + `<circle cx="${lx}" cy="${ly + 18}" r="${o.lit === false ? 0 : 52}" fill="${lu}"/>`
    // boots and trousers
    + [-1, 1].map(k => shaded(`M${cx + k * 6} ${by - 30}L${cx + k * 34} ${by - 30}L${cx + k * 36} ${by - 6}C${cx + k * 36} ${by} ${cx + k * 30} ${by + 2} ${cx + k * 22} ${by + 2}L${cx + k * 6} ${by + 2}Z`, '#3a2a1c', '#24180c', '', { w: 3.4 })).join('')
    + shaded(coat, '#5a5f6c', '#3a3e48', `M${cx + 10} ${hy + 44}C${cx + 30} ${hy + 46} ${cx + 42} ${hy + 54} ${cx + 46} ${hy + 70}L${cx + 50} ${by - 6}L${cx + 60} ${by}L${cx + 60} ${hy + 40}Z`, { w: 3.8 })
    + shaded(vest, '#8a5228', '#5e3416', `M${cx} ${hy + 90}L${cx + 30} ${hy + 60}L${cx + 30} ${by - 60}L${cx} ${by - 60}Z`, { w: 3.4 })
    + [0, 1, 2].map(i => `<circle cx="${cx + 2}" cy="${hy + 104 + i * 22}" r="3.4" fill="${C.brass}" ${sw(1.6)}/>`).join('')
    // the watch chain from a buttonhole to the pocket
    + `<path d="M${cx + 2} ${hy + 104}Q${cx + 16} ${hy + 126} ${cx + 22} ${hy + 112}" stroke="${C.brass}" stroke-width="2.6" fill="none"/><circle cx="${cx + 22}" cy="${hy + 112}" r="4" fill="${C.brass}" ${sw(1.6)}/>`
    // the belt and the ring of keys
    + `<path d="M${cx - 48} ${by - 58}L${cx + 48} ${by - 58}" stroke="#3a2a1c" stroke-width="9"/><rect x="${cx - 7}" y="${by - 64}" width="14" height="12" fill="${C.brass}" ${sw(2)}/>`
    + `<circle cx="${cx - 30}" cy="${by - 46}" r="7" fill="none" stroke="#a8b2c2" stroke-width="2.6"/><path d="M${cx - 34} ${by - 40}L${cx - 38} ${by - 26}M${cx - 30} ${by - 39}L${cx - 30} ${by - 24}M${cx - 26} ${by - 40}L${cx - 22} ${by - 28}" stroke="#a8b2c2" stroke-width="3" stroke-linecap="round"/>`
    // his right arm at his side, the left up with the lantern
    + `<path d="M${cx - 42} ${hy + 64}Q${cx - 56} ${hy + 110} ${cx - 50} ${hy + 150}" stroke="${OL}" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M${cx - 42} ${hy + 64}Q${cx - 56} ${hy + 110} ${cx - 50} ${hy + 150}" stroke="#5a5f6c" stroke-width="17" fill="none" stroke-linecap="round"/><circle cx="${cx - 50}" cy="${hy + 156}" r="10" fill="${C.skin}" ${sw(3)}/>`
    + `<path d="M${cx + 42} ${hy + 64}Q${cx + 70} ${hy + 70} ${lx} ${ly - 14}" stroke="${OL}" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M${cx + 42} ${hy + 64}Q${cx + 70} ${hy + 70} ${lx} ${ly - 14}" stroke="#5a5f6c" stroke-width="17" fill="none" stroke-linecap="round"/><circle cx="${lx}" cy="${ly - 18}" r="10" fill="${C.skin}" ${sw(3)}/>`
    // the lantern: a brass cap, a glass, the flame
    + `<path d="M${lx} ${ly - 12}L${lx} ${ly - 2}" stroke="${OL}" stroke-width="3"/>`
    + shaded(`M${lx - 14} ${ly + 4}L${lx + 14} ${ly + 4}L${lx + 12} ${ly + 36}L${lx - 12} ${ly + 36}Z`, '#fff1a0', '#ffd75a', `M${lx} ${ly + 4}L${lx + 14} ${ly + 4}L${lx + 12} ${ly + 36}L${lx} ${ly + 36}Z`, { w: 3 })
    + `<path d="M${lx - 16} ${ly + 2}Q${lx} ${ly - 10} ${lx + 16} ${ly + 2}Z" fill="${C.brass}" ${sw(3)}/><rect x="${lx - 15}" y="${ly + 34}" width="30" height="7" rx="2" fill="${C.brass}" ${sw(3)}/><path d="M${lx - 10} ${ly + 6}L${lx - 10} ${ly + 34}M${lx + 10} ${ly + 6}L${lx + 10} ${ly + 34}" stroke="${C.brassS}" stroke-width="2"/>`
    + `<path d="M${lx} ${ly + 12}C${lx + 6} ${ly + 20} ${lx + 5} ${ly + 28} ${lx} ${ly + 30}C${lx - 5} ${ly + 28} ${lx - 6} ${ly + 20} ${lx} ${ly + 12}Z" fill="#ff8a1a"/><path d="M${lx} ${ly + 18}C${lx + 3} ${ly + 22} ${lx + 3} ${ly + 27} ${lx} ${ly + 28}C${lx - 3} ${ly + 27} ${lx - 3} ${ly + 22} ${lx} ${ly + 18}Z" fill="#fff6c8"/>`
    // the head: hair at the sides, the face, the cap
    + `<ellipse cx="${cx - 30}" cy="${hy + 2}" rx="12" ry="16" fill="#e8ecf2" ${sw(3.2)}/><ellipse cx="${cx + 30}" cy="${hy + 2}" rx="12" ry="16" fill="#e8ecf2" ${sw(3.2)}/>`
    + shaded(head, '#f0c09a', '#d0906a', `M${cx + 14} ${hy - 26}C${cx + 34} ${hy - 10} ${cx + 32} ${hy + 22} ${cx + 8} ${hy + 34}L${cx + 40} ${hy + 40}L${cx + 40} ${hy - 30}Z`, { w: 3.6 })
    + shaded(beard, '#f4f6fa', '#c4ccd8', `M${cx + 6} ${hy + 20}C${cx + 26} ${hy + 30} ${cx + 32} ${hy + 50} ${cx} ${hy + 84}L${cx + 40} ${hy + 84}L${cx + 40} ${hy + 10}Z`, { w: 3.6, extra: `<path d="M${cx - 16} ${hy + 36}Q${cx - 14} ${hy + 56} ${cx - 6} ${hy + 70}M${cx + 2} ${hy + 40}Q${cx + 4} ${hy + 60} ${cx + 2} ${hy + 76}M${cx + 16} ${hy + 34}Q${cx + 18} ${hy + 52} ${cx + 12} ${hy + 66}" stroke="#c4ccd8" stroke-width="2.4" fill="none"/>` })
    // the moustache, the round nose, the eyes under bushy brows
    + shaded(`M${cx} ${hy + 16}C${cx - 8} ${hy + 10} ${cx - 26} ${hy + 12} ${cx - 30} ${hy + 24}C${cx - 18} ${hy + 22} ${cx - 8} ${hy + 26} ${cx} ${hy + 22}C${cx + 8} ${hy + 26} ${cx + 18} ${hy + 22} ${cx + 30} ${hy + 24}C${cx + 26} ${hy + 12} ${cx + 8} ${hy + 10} ${cx} ${hy + 16}Z`, '#fff', '#c4ccd8', `M${cx} ${hy + 20}L${cx + 30} ${hy + 24}L${cx + 30} ${hy + 30}L${cx} ${hy + 30}Z`, { w: 3 })
    + `<ellipse cx="${cx}" cy="${hy + 10}" rx="8" ry="7" fill="#e88a6a" ${sw(3)}/><ellipse cx="${cx - 2}" cy="${hy + 7}" rx="3" ry="2" fill="#fff" opacity=".6"/>`
    + [-1, 1].map(k => (o.smile
      ? `<path d="M${cx + k * 13 - 6} ${hy - 2}Q${cx + k * 13} ${hy - 8} ${cx + k * 13 + 6} ${hy - 2}" stroke="${OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="${cx + k * 13}" cy="${hy - 3}" rx="4.4" ry="5.4" fill="${OL}"/><ellipse cx="${cx + k * 13}" cy="${hy - 3}" rx="3" ry="3.6" fill="#3a6ab8"/><circle cx="${cx + k * 13 + 1.4}" cy="${hy - 5}" r="1.4" fill="#fff"/>`)
      + `<path d="M${cx + k * 4} ${hy - 12}Q${cx + k * 14} ${hy - 18} ${cx + k * 24} ${hy - 12}" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M${cx + k * 4} ${hy - 12}Q${cx + k * 14} ${hy - 18} ${cx + k * 24} ${hy - 12}" stroke="${OL}" stroke-width="1.6" fill="none"/>`).join('')
    + blush(cx - 20, hy + 10, 5) + blush(cx + 20, hy + 10, 5)
    // the cap: dark, a short peak, the gold badge
    + shaded(`M${cx - 32} ${hy - 14}C${cx - 34} ${hy - 44} ${cx + 34} ${hy - 44} ${cx + 32} ${hy - 14}Z`, '#3a3e48', '#24262e', `M${cx + 10} ${hy - 38}C${cx + 30} ${hy - 34} ${cx + 34} ${hy - 22} ${cx + 32} ${hy - 14}L${cx + 40} ${hy - 14}L${cx + 40} ${hy - 40}Z`, { w: 3.6 })
    + `<path d="M${cx - 34} ${hy - 14}Q${cx} ${hy - 4} ${cx + 34} ${hy - 14}L${cx + 30} ${hy - 8}Q${cx} ${hy + 2} ${cx - 30} ${hy - 8}Z" fill="#24262e" ${sw(3)}/>`
    + `<rect x="${cx - 8}" y="${hy - 32}" width="16" height="12" rx="2" fill="${C.brass}" ${sw(2.2)}/><path d="M${cx - 4} ${hy - 22}L${cx + 4} ${hy - 30}M${cx + 4} ${hy - 22}L${cx - 4} ${hy - 30}" stroke="${C.brassS}" stroke-width="1.8"/>`
  );
}

/* ---------------- gems and things on the line ---------------- */
// a cut gem seen face on: kind 'rb' (a cushion ruby), 'em' (an emerald cut), 'cr' (an oval sapphire), 'dm' (a brilliant)
function gem(kind) {
  const P = {
    rb: ['#ff4a5a', '#c0142a', '#7a0a1c', '#ffb0b8'], em: ['#3ae08a', '#14a05a', '#0a5a30', '#b8ffd8'],
    cr: ['#4a8aff', '#1a4ad0', '#0a2478', '#b8d4ff'], dm: ['#ffffff', '#c8ecff', '#7ab8e0', '#ffffff'],
  }[kind];
  const [lt, md, dk, hi] = P;
  let body;
  if (kind === 'em') {
    const o = 'M26 10L62 10L74 22L74 58L62 70L26 70L14 58L14 22Z', i = 'M32 22L56 22L62 28L62 52L56 58L32 58L26 52L26 28Z';
    body = `<path d="${o}" fill="${md}" ${sw(4)}/><path d="M26 10L62 10L56 22L32 22Z" fill="${lt}"/><path d="M14 22L26 10L32 22L26 28Z" fill="${hi}" opacity=".8"/><path d="M74 22L74 58L62 52L62 28Z" fill="${dk}"/><path d="M26 70L62 70L56 58L32 58Z" fill="${dk}"/><path d="M14 22L26 28L26 52L14 58Z" fill="${lt}"/><path d="${i}" fill="${md}" stroke="${dk}" stroke-width="2"/><path d="M32 22L56 22L50 30L38 30Z" fill="${hi}" opacity=".6"/><path d="${o}" fill="none" ${sw(4)}/>`;
  } else if (kind === 'dm') {
    const o = 'M24 18L64 18L80 36L44 78L8 36Z';
    body = `<path d="${o}" fill="${md}" ${sw(4)}/><path d="M24 18L64 18L58 36L30 36Z" fill="${lt}"/><path d="M8 36L24 18L30 36Z" fill="${hi}"/><path d="M80 36L64 18L58 36Z" fill="${dk}"/><path d="M8 36L30 36L44 78Z" fill="${lt}"/><path d="M30 36L58 36L44 78Z" fill="${md}"/><path d="M58 36L80 36L44 78Z" fill="${dk}"/><path d="M30 36L44 18L58 36" stroke="${dk}" stroke-width="1.6" fill="none"/><path d="M8 36L80 36" stroke="${dk}" stroke-width="2"/><path d="${o}" fill="none" ${sw(4)}/>`;
  } else if (kind === 'cr') {
    body = `<ellipse cx="44" cy="40" rx="32" ry="30" fill="${md}" ${sw(4)}/><path d="M44 10L68 22L44 40Z" fill="${lt}"/><path d="M20 22L44 10L44 40Z" fill="${hi}" opacity=".7"/><path d="M76 40L68 22L44 40L68 58Z" fill="${dk}"/><path d="M44 70L68 58L44 40L20 58Z" fill="${dk}" opacity=".8"/><path d="M12 40L20 22L44 40L20 58Z" fill="${lt}"/><ellipse cx="44" cy="40" rx="14" ry="12" fill="${md}" stroke="${dk}" stroke-width="2"/><ellipse cx="44" cy="40" rx="32" ry="30" fill="none" ${sw(4)}/>`;
  } else {
    const o = 'M20 14C30 10 58 10 68 14C74 24 74 56 68 66C58 70 30 70 20 66C14 56 14 24 20 14Z';
    body = `<path d="${o}" fill="${md}" ${sw(4)}/><path d="M20 14C30 10 58 10 68 14L58 26L30 26Z" fill="${lt}"/><path d="M20 14L30 26L30 54L20 66C14 56 14 24 20 14Z" fill="${hi}" opacity=".6"/><path d="M68 14L58 26L58 54L68 66C74 56 74 24 68 14Z" fill="${dk}"/><path d="M20 66L30 54L58 54L68 66C58 70 30 70 20 66Z" fill="${dk}" opacity=".85"/><rect x="30" y="26" width="28" height="28" fill="${md}" stroke="${dk}" stroke-width="2"/><path d="M30 26L44 40L58 26M30 54L44 40L58 54" stroke="${dk}" stroke-width="1.4" fill="none" opacity=".6"/><path d="${o}" fill="none" ${sw(4)}/>`;
  }
  return svg(88, 88, body + twinkle(kind === 'dm' ? 26 : 30, kind === 'dm' ? 26 : 22, 9, '#fff') + twinkle(70, 64, 5, '#fff'));
}
// a gold nugget: three lumps
function nugget() {
  return svg(88, 72,
    `<ellipse cx="44" cy="64" rx="34" ry="5" fill="${OL}" opacity=".25"/>`
    + shaded('M10 50C6 34 18 22 32 24C36 12 54 10 62 20C76 18 84 34 78 46C76 58 58 62 44 60C30 62 14 60 10 50Z', '#f2c43a', '#b8801a', 'M78 46C76 58 58 62 44 60C30 62 14 60 10 50C24 54 44 54 60 48C68 44 74 40 78 46Z', { w: 4, hi: 'M22 30C28 26 34 28 36 34C30 32 26 32 22 34Z', hiC: '#fff6c0', hiA: 0.9, extra: '<circle cx="50" cy="26" r="4" fill="#fff6c0" opacity=".8"/><circle cx="64" cy="36" r="3" fill="#8a5a0a" opacity=".4"/><circle cx="34" cy="44" r="3.4" fill="#8a5a0a" opacity=".35"/>' })
    + twinkle(66, 18, 7, '#fff'));
}
// the pocket watch (+3 seconds): brass case, white face, the hands at a run, the chain
function watch() {
  return svg(88, 96,
    `<path d="M44 14C52 6 66 4 76 10" stroke="${C.brass}" stroke-width="4" fill="none"/><circle cx="78" cy="12" r="4" fill="none" stroke="${C.brass}" stroke-width="3"/>`
    + `<rect x="36" y="6" width="16" height="12" rx="3" fill="${C.brass}" ${sw(3)}/><circle cx="44" cy="6" r="5" fill="${C.brass}" ${sw(2.6)}/>`
    + `<circle cx="44" cy="54" r="36" fill="${C.brass}" ${sw(4.2)}/><circle cx="44" cy="54" r="28" fill="#fffaf0" stroke="${C.brassS}" stroke-width="3"/>`
    + Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, r0 = i % 3 ? 23 : 20; return `<path d="M${(44 + Math.sin(a) * r0).toFixed(1)} ${(54 - Math.cos(a) * r0).toFixed(1)}L${(44 + Math.sin(a) * 26).toFixed(1)} ${(54 - Math.cos(a) * 26).toFixed(1)}" stroke="${OL}" stroke-width="${i % 3 ? 1.6 : 3}"/>`; }).join('')
    + `<path d="M44 54L44 36" stroke="${OL}" stroke-width="3.4" stroke-linecap="round"/><path d="M44 54L58 60" stroke="${C.red}" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="54" r="3.4" fill="${OL}"/>`
    + `<path d="M24 34C30 28 36 26 42 26" stroke="#fff" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/>`
    + `<text x="44" y="75" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="11" fill="${C.red}">+3</text>`);
}
// a fall of rocks on the rails
function rock() {
  const r = (d, f = '#8a7a6a', s = '#5a4c40') => shaded(d, f, s, '', { w: 3.6 });
  return svg(120, 92,
    `<ellipse cx="60" cy="84" rx="54" ry="6" fill="${OL}" opacity=".3"/>`
    + shaded('M14 82C8 64 20 44 40 42C46 26 70 22 82 34C98 32 112 48 108 66C108 78 98 84 84 84L22 84Z', '#8a7a6a', '#5a4c40', 'M108 66C108 78 98 84 84 84L22 84C14 80 10 74 12 68C40 74 70 74 108 60Z', { w: 4, hi: 'M30 50C36 44 44 44 48 48C42 48 36 50 32 56Z', hiC: '#c8b8a8', hiA: 0.8, extra: '<path d="M60 36L64 54L56 64M84 44L80 60" stroke="#5a4c40" stroke-width="2.4" fill="none"/>' })
    + r('M4 84C2 74 10 68 18 70C24 70 28 76 26 84Z') + r('M90 86C88 76 96 70 104 72C112 72 116 80 114 86Z', '#7a6a5a', '#4a3c30')
    + `<circle cx="40" cy="20" r="4" fill="#8a7a6a" ${sw(2)}/><circle cx="76" cy="12" r="3" fill="#8a7a6a" ${sw(2)}/><circle cx="58" cy="6" r="2.4" fill="#8a7a6a" ${sw(1.6)}/>`);
}
// a low beam: a rough timber across the tunnel on two props, a lamp hung from it, a red danger band
function beam() {
  return svg(150, 110,
    `<rect x="12" y="34" width="16" height="74" fill="${C.wood}" ${sw(3.6)}/><rect x="122" y="34" width="16" height="74" fill="${C.wood}" ${sw(3.6)}/><path d="M22 36L22 106M132 36L132 106" stroke="${C.woodS}" stroke-width="4"/>`
    + shaded('M4 18L146 18L146 42L4 42Z', C.wood, C.woodS, 'M4 34L146 34L146 42L4 42Z', { w: 4, hi: 'M8 21L142 21L142 25L8 25Z', hiC: C.woodH, hiA: 0.8, extra: '<path d="M20 28Q40 26 60 30M80 27Q100 25 128 29" stroke="#6e4018" stroke-width="1.6" fill="none"/>' })
    + [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${46 + i * 9} 18L${40 + i * 9} 42L${44 + i * 9} 42L${50 + i * 9} 18Z" fill="${i % 2 ? '#1c0c06' : '#ffc21a'}"/>`).join('')
    + `<path d="M46 18L106 18L106 42L46 42Z" fill="none" ${sw(3)}/>`
    + `<circle cx="20" cy="30" r="3.4" fill="#a8b2c2" ${sw(1.4)}/><circle cx="130" cy="30" r="3.4" fill="#a8b2c2" ${sw(1.4)}/>`);
}
// broken track: the rails end in bent stubs over a black gap, a tie hanging down
function gap() {
  return svg(150, 90,
    `<path d="M2 40L148 40L148 88L2 88Z" fill="#2a1a10"/><path d="M40 44C60 50 92 50 112 44L116 88L36 88Z" fill="#0a0402"/>`
    + `<path d="M2 40L148 40" stroke="${OL}" stroke-width="3"/>`
    + [[6, 32], [118, 144]].map(([a, b]) => `<rect x="${a}" y="44" width="${b - a}" height="10" fill="${C.wood}" ${sw(3)}/>`).join('')
    + `<path d="M4 34L40 34Q46 34 50 44M4 26L44 26Q52 26 54 20" stroke="${OL}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M4 34L40 34Q46 34 50 44M4 26L44 26Q52 26 54 20" stroke="#a8b2c2" stroke-width="4" fill="none" stroke-linecap="round"/>`
    + `<path d="M146 34L110 34Q104 36 100 30M146 26L108 26Q100 28 98 38" stroke="${OL}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M146 34L110 34Q104 36 100 30M146 26L108 26Q100 28 98 38" stroke="#a8b2c2" stroke-width="4" fill="none" stroke-linecap="round"/>`
    + `<g transform="rotate(28 68 50)"><rect x="56" y="46" width="30" height="9" fill="${C.wood}" ${sw(3)}/></g>`
    + `<circle cx="80" cy="76" r="3" fill="#5a4c40"/><circle cx="64" cy="82" r="2" fill="#5a4c40"/>`);
}
// a cave bat, wings spread
function bat() {
  return svg(130, 80,
    shaded('M64 34C52 18 30 10 6 16C14 22 16 30 14 38C22 34 30 36 34 44C40 38 48 38 54 46C58 40 62 38 64 40C66 38 70 40 74 46C80 38 88 38 94 44C98 36 106 34 114 38C112 30 114 22 122 16C98 10 76 18 64 34Z', '#6a4a8a', '#3e2a5a', 'M64 40C66 38 70 40 74 46C80 38 88 38 94 44C98 36 106 34 114 38C112 30 114 22 122 16C110 26 96 30 64 40Z', { w: 3.6 })
    + shaded('M50 40C50 26 78 26 78 40C78 54 50 54 50 40Z', '#7a5a9a', '#4e3a6a', 'M64 52C72 52 78 48 78 40L80 56L60 56Z', { w: 3.4 })
    + `<path d="M54 30L52 20L60 28M74 30L76 20L68 28" fill="#7a5a9a" ${sw(3)}/>`
    + `<ellipse cx="58" cy="38" rx="4" ry="4.6" fill="#ffd23f" ${sw(1.4)}/><ellipse cx="70" cy="38" rx="4" ry="4.6" fill="#ffd23f" ${sw(1.4)}/><circle cx="58.6" cy="38.6" r="1.8" fill="${OL}"/><circle cx="70.6" cy="38.6" r="1.8" fill="${OL}"/>`
    + `<path d="M60 46L62 50L64 46L66 50L68 46" stroke="#fff" stroke-width="1.6" fill="none" stroke-linejoin="round"/>`);
}
// a fireball from the magma
function fire() {
  return svg(96, 100,
    shaded('M48 6C56 22 80 30 82 58C84 80 68 94 48 94C28 94 12 80 14 58C16 40 30 34 34 18C40 28 44 34 48 6Z', '#ff6a1a', '#c0280a', 'M82 58C84 80 68 94 48 94C60 86 72 74 72 58C72 46 66 36 60 28C72 36 80 46 82 58Z', { w: 4 })
    + `<path d="M48 36C54 48 68 54 66 70C64 82 56 86 48 86C38 86 30 80 30 68C30 56 42 52 48 36Z" fill="#ffc21a"/><path d="M48 56C52 64 58 66 56 74C54 80 50 80 46 80C42 80 38 76 40 70C42 64 46 62 48 56Z" fill="#fff6c8"/>`
    + `<circle cx="40" cy="68" r="3.6" fill="${OL}"/><circle cx="56" cy="68" r="3.6" fill="${OL}"/><circle cx="41" cy="67" r="1.2" fill="#fff"/><circle cx="57" cy="67" r="1.2" fill="#fff"/>`);
}
function icicle() {
  return svg(100, 120,
    shaded('M14 16L86 16L80 30L68 112L58 36L48 86L40 34L28 72L22 30Z', '#a2dff8', '#62b4e6', 'M56 16L86 16L80 30L68 112L62 40Z', { w: 3.6, hi: 'M30 22L36 24L32 50Z', hiC: '#fff', hiA: 0.9 })
    + shaded('M8 8C30 2 70 2 92 8C96 14 92 20 86 20C62 16 38 16 14 20C8 20 4 14 8 8Z', '#7a8a9a', '#4a5a6a', 'M8 16C30 12 70 12 92 16L92 22L8 22Z', { w: 3.6 })
  );
}
// the fork's signpost: two arrow boards, a gem on the left one (the long way, more gems) and a clock on the right
// (the short way); no words, so every language reads it
function sign() {
  const g1 = gem('rb').replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<defs><\/defs>/, '');
  return svg(170, 150,
    `<rect x="78" y="40" width="14" height="108" fill="${C.wood}" ${sw(3.6)}/><path d="M85 44L85 146" stroke="${C.woodS}" stroke-width="3"/>`
    + shaded('M84 14L22 14L4 34L22 54L84 54Z', '#d8302a', '#8e1a16', 'M4 34L22 54L84 54L84 46L22 46Z', { w: 3.6 })
    + shaded('M86 64L148 64L166 84L148 104L86 104Z', '#2a9a5a', '#14603a', 'M166 84L148 104L86 104L86 96L148 96Z', { w: 3.6 })
    + `<g transform="translate(34 16) scale(.42)">${g1}</g>`
    + `<circle cx="132" cy="84" r="14" fill="#fffaf0" ${sw(3)}/><path d="M132 84L132 74M132 84L139 88" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/>`
    + `<circle cx="78" cy="34" r="2.6" fill="#a8b2c2"/><circle cx="92" cy="84" r="2.6" fill="#a8b2c2"/>`);
}

/* ---------------- the lever, the buttons, the prize ---------------- */
function lever() {
  const [g1, u1] = rg([[0, '#fff0e0'], [0.4, '#e8562a'], [1, '#8e1a16']], 0.35, 0.3, 0.7);
  return svg(120, 180, `<ellipse cx="60" cy="160" rx="50" ry="14" fill="#141010"/><ellipse cx="60" cy="156" rx="46" ry="12" fill="#3c3430"/><path d="M60 156L60 60" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M60 156L60 60" stroke="#c8ccd4" stroke-width="8" stroke-linecap="round"/><circle cx="60" cy="48" r="34" fill="${u1}" ${sw(5)}/><ellipse cx="48" cy="36" rx="12" ry="8" fill="#fff" opacity=".6"/>`);
}
function button(top, side) {
  return svg(120, 90, `<ellipse cx="60" cy="56" rx="52" ry="26" fill="${side}" ${sw(5)}/><ellipse cx="60" cy="42" rx="52" ry="26" fill="${top}" ${sw(5)}/><ellipse cx="46" cy="34" rx="18" ry="8" fill="#fff" opacity=".5"/>`);
}
// the foreman's gold helmet (the ending's prize) on a little cushion of ore
function goldHelmet() {
  return svg(130, 110, `<ellipse cx="65" cy="98" rx="52" ry="8" fill="${OL}" opacity=".3"/>` + helmet(65, 84, 1.1, { gold: 1, lit: 1 }) + twinkle(104, 30, 9, '#fff') + twinkle(24, 50, 6, '#fff6c0'));
}
// a pickaxe on its own
function pickaxe() {
  return svg(120, 120, `<g transform="translate(60 112) rotate(-35)"><path d="M0 0L0 -96" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M0 0L0 -96" stroke="${C.wood}" stroke-width="6.4" stroke-linecap="round"/>${shaded('M-46 -88C-20 -106 20 -106 46 -88L40 -84C18 -96 -18 -96 -40 -84Z', '#b4bcc8', '#76808f', 'M-46 -88L-40 -84C-18 -96 18 -96 40 -84L46 -88L46 -80L-46 -80Z', { w: 3.4 })}<rect x="-7" y="-104" width="14" height="18" rx="2" fill="#76808f" ${sw(3)}/></g>`);
}

window.CART_ART = {
  cart: noraCart, stand: noraStand, bolt, pico, gem, nugget, watch, rock, beam, gap, bat, fire, icicle, sign, lever, button, goldHelmet, pickaxe, star,
  C,
};
})();
