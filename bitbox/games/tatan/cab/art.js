/* ぺったんたたん！ — the printed art of the cabinet: the returning cast is drawn by ぺったんたん！'s art
   (games/mochi/cab/art.js, window.MOCHI_ART, loaded before this file); this adds what the sequel brings: Tsukimi
   climbing between two vines, Burarin the spider on its thread, a hanging rope knot and the giant kine (pestle).
   Same print style: ink outline, one shade tone, a highlight. claude/bitbox-tatan-spec.md §8. */
(function () {
'use strict';
const M = window.MOCHI_ART || {};
const OL = '#2a1838';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 't' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.7}"/>` : ''}${opt.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
const eye = (x, y, rx = 7, ry = 10.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x + rx * 0.32}" cy="${y - ry * 0.42}" rx="${rx * 0.44}" ry="${ry * 0.34}" fill="#fff"/><circle cx="${x - rx * 0.35}" cy="${y + ry * 0.42}" r="${rx * 0.2}" fill="#fff" opacity=".8"/>`;
const blush = (x, y, r = 9) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.58}" fill="#ff7aa2" opacity=".55"/><path d="M${x - r * 0.5} ${y - 1}l3 -3M${x - 1} ${y - 1}l3 -3M${x + r * 0.45} ${y - 1}l3 -3" stroke="#ff4f86" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
// a limb: an ink stroke with a white stroke inside it (the chibi rabbit's arms and legs)
const limb = (d, w = 15) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 7}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ddd6f0" stroke-width="${w * 0.35}" stroke-linecap="round" transform="translate(2 3)" opacity=".8"/>`;

/* ---------- a vine strand (SVG piece): a wavy green stem, heart leaves, curling tendrils ---------- */
function vineD(x, y0, y1, amp, ph) {
  let d = `M${x + Math.sin(ph) * amp} ${y0}`;
  for (let y = y0 + 10; y <= y1; y += 10) d += `L${(x + Math.sin(ph + y * 0.045) * amp).toFixed(1)} ${y}`;
  return d;
}
function leaf(x, y, s, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 0C-4 -8 -16 -10 -18 -2C-20 6 -8 14 0 20C8 14 20 6 18 -2C16 -10 4 -8 0 0Z" fill="#5cc24a" ${sw(3 / s)}/><path d="M0 2C2 8 1 14 0 18" stroke="#2f7a2e" stroke-width="${2 / s}" fill="none"/><path d="M-12 -2C-10 -6 -6 -6 -4 -3" stroke="#a8ec7a" stroke-width="${2.4 / s}" fill="none" stroke-linecap="round"/></g>`;
}
function vineStrand(x, y0, y1, amp, ph, side) {
  const d = vineD(x, y0, y1, amp, ph), s = [];
  s.push(`<path d="${d}" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#3f9a44" stroke-width="6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#8fdc6a" stroke-width="2" stroke-linecap="round" transform="translate(-1.5 0)"/>`);
  for (let y = y0 + 22, i = 0; y < y1 - 10; y += 34, i++) {
    const vx = x + Math.sin(ph + y * 0.045) * amp, d2 = (i + side) % 2 ? 1 : -1;
    s.push(leaf(vx + d2 * 4, y, 0.8, d2 * 60 + 180));
    if (i % 3 === 1) s.push(`<path d="M${vx} ${y + 12}c${d2 * 10} 0 ${d2 * 16} 6 ${d2 * 14} 12c${-d2 * 2} 5 ${-d2 * 8} 4 ${-d2 * 7} 0" fill="none" stroke="#3f9a44" stroke-width="2.6" stroke-linecap="round"/>`);
  }
  return s.join('');
}

/* ---------- Tsukimi between two vines, one hand and one foot on each (two vines climb fast). The vines are at x 52 and
   208 of the 260-wide picture: cabinet.js draws them behind her at full length (or pass withVines for short ones) ---------- */
function pyonClimb(withVines) {
  const s = [];
  if (withVines) s.push(vineStrand(52, -10, 330, 4, 0, 0), vineStrand(208, -10, 330, 4, 2, 1));
  const r = [];
  // arms out to the vines, behind her head (only the paws and forearms show past her cheeks)
  r.push(limb('M88 172C60 170 40 140 34 108', 15), limb('M132 170C160 166 180 130 186 96', 15));
  // legs spread to the vines, feet braced on them
  r.push(limb('M98 204C82 220 60 222 46 214', 16), limb('M122 202C140 212 160 206 172 196', 16));
  r.push(shaded('M26 208C22 216 28 226 40 226C50 226 54 218 50 210C44 204 32 202 26 208Z', '#fff', '#ddd6f0', 'M22 218L62 218L62 236L22 236Z', { w: 3.5, extra: '<ellipse cx="36" cy="220" rx="5" ry="3" fill="#ffb7cb"/>' }));
  r.push(shaded('M170 186C178 180 190 184 192 194C194 204 184 208 176 204C168 200 164 192 170 186Z', '#fff', '#ddd6f0', 'M164 198L204 198L204 212L164 212Z', { w: 3.5, extra: '<ellipse cx="182" cy="198" rx="5" ry="3" fill="#ffb7cb"/>' }));
  // body
  r.push(shaded('M84 166C80 190 88 212 110 212C132 212 140 190 136 166Z', '#fff', '#ddd6f0', 'M122 160L150 160L150 220L110 220Z'));
  // ears: both up, the right one bending with the climb
  r.push(shaded('M80 72C66 48 64 18 76 8C88 0 98 18 98 42C98 56 96 66 92 76Z', '#fff', '#ddd6f0', 'M92 0L112 0L112 90L92 90Z', { extra: '<path d="M82 66C74 46 72 26 78 18C84 12 90 24 91 42C92 54 90 60 88 68Z" fill="#ffb7cb"/>' }));
  r.push(shaded('M126 76C126 54 134 26 150 18C164 12 170 28 160 48C152 62 142 72 136 80Z', '#fff', '#ddd6f0', 'M150 10L180 10L170 90L140 90Z', { extra: '<path d="M132 70C133 54 139 36 148 28C155 23 159 32 154 44C149 56 142 64 137 72Z" fill="#ffb7cb"/>' }));
  // scarf tail flying out behind (under the head)
  r.push(shaded('M78 176C64 184 46 190 28 186C38 198 58 202 76 192Z', '#e8344e', '#b61f3a', 'M28 192L80 192L80 206L28 206Z', { w: 3.5 }));
  // head and face: looking up the vine, game face on
  r.push(shaded('M110 64C150 64 178 88 178 122C178 156 148 174 110 174C72 174 42 156 42 122C42 88 70 64 110 64Z', '#fff', '#ddd6f0', 'M180 90C170 140 140 170 60 176L190 190Z', { hi: 'M62 96C70 80 88 72 104 72C86 78 74 88 66 104Z', hiA: 1 }));
  r.push(eye(90, 116), eye(130, 116));
  r.push(`<path d="M76 98l18 5M144 98l-18 5" fill="none" ${sw(3.2)}/>`);
  r.push(blush(70, 138), blush(150, 138));
  r.push(`<path d="M100 136q10 10 20 0q-10 4 -20 0z" fill="#ff8fb0" ${sw(2.6)}/>`);
  r.push(`<path d="M106 128l4 3l4 -3z" fill="#ff8fb0" ${sw(1.5)}/>`);
  // scarf, the bell
  r.push(shaded('M74 164C92 176 128 176 146 164L150 176C130 190 90 190 70 176Z', '#e8344e', '#b61f3a', 'M110 160L160 160L160 200L110 200Z', { w: 3.5 }));
  r.push(`<circle cx="110" cy="186" r="9" fill="#ffcf3a" ${sw(3)}/><path d="M104 186h12M110 186v6" stroke="${OL}" stroke-width="2.2" stroke-linecap="round"/><circle cx="107" cy="182" r="2.2" fill="#fff"/>`);
  // paws gripping the vines (over the stems)
  r.push(`<circle cx="32" cy="104" r="11" fill="#fff" ${sw(3.5)}/><path d="M23 100q9 -4 18 2" fill="none" ${sw(2.4)}/>`);
  r.push(`<circle cx="188" cy="92" r="11" fill="#fff" ${sw(3.5)}/><path d="M179 88q9 -4 18 2" fill="none" ${sw(2.4)}/>`);
  s.push(`<g transform="translate(20 30)">${r.join('')}</g>`);
  return svg(260, 300, s.join(''));
}

/* ---------- Burarin: a round plum-coloured spider swinging on its thread ---------- */
function spider() {
  const s = [];
  s.push(`<path d="M60 0V46" stroke="#e8e6ff" stroke-width="2.4"/><path d="M60 0V46" stroke="${OL}" stroke-width="0.8" opacity=".35"/>`);
  const legs = [];
  for (const d of [-1, 1]) for (let i = 0; i < 4; i++) {
    const y = 74 + i * 11, k = i - 1.5;
    const p = `M${60 + d * 22} ${y}C${60 + d * 40} ${y - 16 + k * 2} ${60 + d * 50} ${y - 6 + k * 6} ${60 + d * (48 + Math.abs(k) * 2)} ${y + 12 + k * 6}`;
    legs.push(`<path d="${p}" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="${p}" fill="none" stroke="#7a4fc8" stroke-width="4.5" stroke-linecap="round"/>`);
  }
  s.push(legs.join(''));
  s.push(shaded('M60 46C84 46 96 64 96 84C96 106 80 120 60 120C40 120 24 106 24 84C24 64 36 46 60 46Z', '#8a5ad8', '#6a3cb0', 'M70 40L110 40L110 130L56 130Z', { hi: 'M32 76C34 62 44 54 54 52C44 58 38 66 38 78Z', hiA: 0.7, extra: '<path d="M44 104C52 110 68 110 76 104" stroke="#b28af0" stroke-width="3" fill="none"/><circle cx="60" cy="58" r="5" fill="#ffcf3a" opacity=".9"/>' }));
  s.push(eye(48, 82, 6.5, 9.5), eye(72, 82, 6.5, 9.5), blush(36, 96, 6), blush(84, 96, 6));
  s.push(`<path d="M54 98q6 5 12 0" fill="none" ${sw(2.6)}/><path d="M55 100l-2 6M65 100l2 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`);
  return svg(120, 136, s.join(''));
}

/* ---------- a rope knot hung from a cord (the Mochi King's stage: pull it and the kine falls) ---------- */
function knot() {
  const s = [];
  s.push(`<path d="M40 0V30" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M40 0V30" stroke="#f2e2b8" stroke-width="4" stroke-linecap="round"/>`);
  s.push(shaded('M40 26C56 26 66 38 64 52C62 64 52 72 40 72C28 72 18 64 16 52C14 38 24 26 40 26Z', '#e8344e', '#b61f3a', 'M48 20L80 20L80 80L40 80Z', { w: 4, extra: '<path d="M20 44C30 52 50 52 60 44M18 56C30 66 50 66 62 56" stroke="#fff" stroke-width="4" fill="none"/><path d="M28 34C30 46 32 58 30 70M52 34C50 46 48 58 50 70" stroke="#8a1028" stroke-width="2.4" fill="none"/>' }));
  for (const d of [-1, 1]) { const p = `M${40 + d * 6} 70C${40 + d * 10} 86 ${40 + d * 6} 98 ${40 + d * 14} 112`; s.push(`<path d="${p}" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="${p}" fill="none" stroke="#e8344e" stroke-width="4.5" stroke-linecap="round"/>`); }
  s.push(`<path d="M30 112h20l-4 10h-12z" fill="#ffcf3a" ${sw(3)}/>`);
  return svg(80, 126, s.join(''));
}

/* ---------- the giant kine: a pestle-mallet with a barrel head, iron bands and a long handle ---------- */
function kine() {
  const s = [];
  s.push(shaded('M92 80L108 80L112 246C112 252 88 252 88 246Z', '#d9a35a', '#b07a3a', 'M100 70L130 70L130 260L100 260Z', { w: 4, hi: 'M92 90L96 90L96 240L93 240Z', hiA: 0.5 }));
  s.push(shaded('M18 20C18 10 30 4 100 4C170 4 182 10 182 20L182 76C182 86 170 92 100 92C30 92 18 86 18 76Z', '#e8b874', '#c08848', 'M120 0L200 0L200 100L120 100Z', { w: 4.5, hi: 'M28 22C30 16 60 12 100 12C60 16 36 20 34 28Z', hiA: 0.6, extra: '<path d="M44 6V90M156 6V90" stroke="#5a5070" stroke-width="10"/><path d="M41 6V90M153 6V90" stroke="#9a92b0" stroke-width="3"/><path d="M70 30q8 10 0 20M120 40q10 8 2 20" stroke="#a87030" stroke-width="2.4" fill="none"/>' }));
  s.push(`<ellipse cx="18" cy="48" rx="8" ry="40" fill="#c08848" ${sw(4)}/><ellipse cx="182" cy="48" rx="8" ry="40" fill="#f0c88a" ${sw(4)}/><path d="M178 20q4 28 0 56" stroke="#c08848" stroke-width="2.4" fill="none"/>`);
  return svg(200, 256, s.join(''));
}

/* ---------- a perch (Kurobane rests on one: the moment to drop the fruit) ---------- */
function perch() {
  return svg(160, 70, `${shaded('M6 22C6 16 12 12 80 12C148 12 154 16 154 22L154 30C154 36 148 40 80 40C12 40 6 36 6 30Z', '#a8743a', '#7a4a20', 'M0 28L160 28L160 50L0 50Z', { w: 4 })}
    <path d="M40 40L34 66M120 40L126 66" ${sw(9)}/><path d="M40 40L34 66M120 40L126 66" stroke="#a8743a" stroke-width="4" stroke-linecap="round"/>${leaf(150, 12, 0.7, -40)}${leaf(14, 14, 0.6, 30)}`);
}

window.TATAN_ART = Object.assign({}, M, { pyonClimb, spider, knot, kine, perch, vineStrand: (h) => svg(40, h, vineStrand(20, -10, h + 10, 4, 0, 0)) });
})();
