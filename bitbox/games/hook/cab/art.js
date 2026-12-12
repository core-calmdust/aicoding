/* HOOK & LADDER — the printed art of the cabinet (marquee, instruction cards, side, control panel): Ruby of LADDER 9,
   the chief, the people at the windows, the truck, the FIREBUGs, BLAZE BEAST, INFERNO and MATCHSTICK. Drawn as SVG in
   the series' print style (ink outline, one shade tone, a highlight), turned into images by cabinet.js.
   claude/bitbox-hook-spec.md §11. */
(function () {
'use strict';
const M = window.MOCHI_ART || {};
const OL = '#1e1220';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
// w × h from (x0, y0): some pictures reach above or left of their own origin (a flame, a raised ladder)
const svg = (w, h, body, defs = '', x0 = 0, y0 = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 'h' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.7}"/>` : ''}${opt.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
const eye = (x, y, rx = 7, ry = 10.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x + rx * 0.32}" cy="${y - ry * 0.42}" rx="${rx * 0.44}" ry="${ry * 0.34}" fill="#fff"/><circle cx="${x - rx * 0.35}" cy="${y + ry * 0.42}" r="${rx * 0.2}" fill="#fff" opacity=".8"/>`;
const blush = (x, y, r = 9) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.58}" fill="#ff7a8a" opacity=".5"/>`;
const limb = (d, w, c, c2) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>${c2 ? `<path d="${d}" fill="none" stroke="${c2}" stroke-width="${w * 0.35}" stroke-linecap="round" transform="translate(2 3)" opacity=".8"/>` : ''}`;
// a flame tongue: base (x, y), height h, width w, leaning by lean; layered red → orange → yellow
function flame(x, y, w, h, lean = 0, o = {}) {
  const t = (k, c, s) => { const W = w * k, H = h * k, L = lean * k; return `<path d="M${x - W / 2} ${y}C${x - W * 0.7} ${y - H * 0.4} ${x - W * 0.1 + L * 0.4} ${y - H * 0.55} ${x + L * 0.6} ${y - H * 0.75}C${x + L * 0.5 + W * 0.05} ${y - H * 0.85} ${x + L} ${y - H * 0.95} ${x + L} ${y - H}C${x + W * 0.55 + L * 0.3} ${y - H * 0.7} ${x + W * 0.7} ${y - H * 0.35} ${x + W / 2} ${y}Z" fill="${c}" ${s ? sw(s) : ''}/>`; };
  return t(1, o.c0 || '#e8341e', 4) + t(0.74, o.c1 || '#ff8a1a') + t(0.48, o.c2 || '#ffd23f') + t(0.24, '#fff6c0');
}

/* ---------- RUBY: LADDER 9's rookie — red helmet with the gold front shield, orange bob and ponytail, turnout coat
   with reflective bands; pose 'spray' (the brass nozzle in both hands), 'wave', 'hook' (the hook in hand, up a ladder) ---------- */
function ruby(pose = 'spray') {
  const s = [];
  const SK = '#ffd8b8', SKS = '#f2b48e', COAT = '#e6b04a', COATS = '#b98226', BAND = '#f6f4ea', BANDY = '#ffd23f';
  // the ponytail behind
  s.push(shaded('M58 70C34 72 22 92 26 112C30 128 44 132 50 120C42 112 42 96 60 88Z', '#ff8a2a', '#d9561c', 'M20 100L60 100L60 140L20 140Z'));
  // legs and boots
  s.push(limb('M88 196L84 232', 20, '#2a2a3c'), limb('M114 196L120 232', 20, '#2a2a3c'));
  s.push(`<path d="M68 228H98V246H64C62 238 64 232 68 228Z" fill="#141018" ${sw(4)}/><path d="M108 228H138C142 232 144 238 142 246H108Z" fill="#141018" ${sw(4)}/><path d="M68 236H98M108 236H140" stroke="${BANDY}" stroke-width="4"/>`);
  // the coat: flared, reflective bands round the hem
  s.push(shaded('M72 130C64 150 60 182 62 204L142 204C144 182 140 150 132 130C118 120 86 120 72 130Z', COAT, COATS, 'M104 118L150 118L150 210L104 210Z', {
    extra: `<path d="M60 186H146" stroke="${BAND}" stroke-width="9"/><path d="M60 181H146M60 191H146" stroke="${BANDY}" stroke-width="2.5"/><path d="M102 128V204" stroke="${OL}" stroke-width="3"/><rect x="88" y="140" width="10" height="6" rx="2" fill="#2a2a3c"/><rect x="88" y="158" width="10" height="6" rx="2" fill="#2a2a3c"/>` }));
  // arms by pose
  if (pose === 'spray') {
    s.push(limb('M78 140C84 160 104 164 124 158', 17, COAT, COATS), limb('M128 140C138 150 146 156 156 152', 17, COAT, COATS));
    s.push(`<path d="M150 160L196 136" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M150 160L196 136" stroke="#d8a23a" stroke-width="12" stroke-linecap="round"/><path d="M152 156L194 134" stroke="#ffe08a" stroke-width="4" stroke-linecap="round"/><rect x="186" y="124" width="14" height="18" rx="3" transform="rotate(-28 193 133)" fill="#8a8ea0" ${sw(3.5)}/>`);
    s.push(`<path d="M118 152C108 168 140 176 152 162" fill="none" stroke="#2a2a3c" stroke-width="16" stroke-linecap="round"/>`);
    s.push(`<circle cx="124" cy="158" r="9" fill="${SK}" ${sw(3.5)}/><circle cx="158" cy="152" r="9" fill="${SK}" ${sw(3.5)}/>`);
  } else if (pose === 'wave') {
    s.push(limb('M78 140C72 160 74 176 82 186', 17, COAT, COATS), limb('M130 138C144 126 150 108 150 92', 17, COAT, COATS));
    s.push(`<circle cx="84" cy="190" r="9" fill="${SK}" ${sw(3.5)}/><path d="M142 90C140 76 146 70 152 72C156 64 166 68 164 78C170 80 168 92 160 94C154 100 144 98 142 90Z" fill="${SK}" ${sw(3.5)}/>`);
    s.push(`<path d="M168 62l10 -8M172 76l12 -2M164 50l4 -12" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/>`);
  } else {
    // the hook: a pike pole held across, the steel hook up by her shoulder
    s.push(limb('M78 140C80 154 92 160 104 160', 17, COAT, COATS), limb('M130 140C138 148 142 156 140 164', 17, COAT, COATS));
    s.push(`<path d="M60 200L178 52" stroke="${OL}" stroke-width="13" stroke-linecap="round"/><path d="M60 200L178 52" stroke="#c0884a" stroke-width="7" stroke-linecap="round"/><path d="M172 58L186 36C190 30 198 32 196 40L190 50" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M172 58L186 36C190 30 198 32 196 40L190 50" fill="none" stroke="#c8ccdc" stroke-width="5" stroke-linecap="round"/>`);
    s.push(`<circle cx="106" cy="160" r="9" fill="${SK}" ${sw(3.5)}/><circle cx="140" cy="166" r="9" fill="${SK}" ${sw(3.5)}/>`);
  }
  // the collar and the head
  s.push(`<path d="M80 126C90 134 114 134 124 126L120 118H84Z" fill="${COATS}" ${sw(3.5)}/>`);
  s.push(shaded('M102 28C138 28 156 52 156 80C156 108 134 124 102 124C70 124 48 108 48 80C48 52 66 28 102 28Z', SK, SKS, 'M128 20L170 20L170 130L120 130C140 110 144 80 128 60Z', { hi: 'M66 88C66 78 72 72 78 74C74 78 72 84 72 90Z', hiA: 0.6 }));
  // the bob under the helmet
  s.push(shaded('M52 64C50 84 54 100 62 110C60 94 66 82 74 76C90 80 116 80 132 74C140 82 146 94 144 110C152 100 156 84 154 64Z', '#ff8a2a', '#d9561c', 'M120 60L160 60L160 120L120 120Z'));
  // face
  s.push(eye(86, 92, 7.5, 11), eye(120, 92, 7.5, 11), blush(74, 106), blush(132, 106));
  s.push(`<path d="M96 110C100 116 108 116 112 110" fill="#c81e3a" ${sw(3)}/><path d="M78 76l12 3M128 76l-12 3" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="136" cy="112" rx="6" ry="3" fill="#6a5a60" opacity=".45"/>`);
  // the helmet: dome, the long rear brim, the ribs, the gold front shield with 9
  s.push(shaded('M40 70C40 34 68 14 102 14C136 14 162 34 162 70C176 72 186 80 184 86C150 82 54 82 18 86C16 78 28 72 40 70Z', '#e8241e', '#a81612', 'M110 0L200 0L200 90L130 90C150 60 140 30 110 14Z', {
    hi: 'M56 50C60 34 74 24 90 22C78 30 68 40 64 56Z', hiA: 0.55, extra: '<path d="M102 14V70M78 18L74 70M126 18L130 70" stroke="#a81612" stroke-width="3"/>' }));
  s.push(shaded('M88 30H116L122 40L116 66L102 72L88 66L82 40Z', '#ffd23f', '#d9a01a', 'M102 26L130 26L130 76L102 76Z', { w: 3.5, extra: '<path d="M88 38H116" stroke="#b07a10" stroke-width="2"/>' }));
  s.push(`<text x="102" y="62" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="22" fill="#a81612">9</text>`);
  return svg(210, 252, s.join(''));
}

/* ---------- THE CHIEF: white helmet, grey moustache, a speaking trumpet ---------- */
function chief() {
  const s = [];
  s.push(limb('M82 190L80 226', 22, '#20203a'), limb('M114 190L118 226', 22, '#20203a'));
  s.push(`<path d="M62 222H96V242H58C58 232 60 226 62 222Z" fill="#141018" ${sw(4)}/><path d="M106 222H140C142 226 144 234 144 242H106Z" fill="#141018" ${sw(4)}/>`);
  s.push(shaded('M64 120C56 144 54 176 58 198L142 198C146 176 144 144 136 120C120 110 80 110 64 120Z', '#262650', '#18183a', 'M102 110L150 110L150 200L102 200Z', {
    extra: '<path d="M100 118V198" stroke="#ffd23f" stroke-width="3"/>' + [132, 150, 168].map(y => `<circle cx="92" cy="${y}" r="3.5" fill="#ffd23f"/><circle cx="110" cy="${y}" r="3.5" fill="#ffd23f"/>`).join('') }));
  s.push(limb('M70 132C60 152 62 172 70 184', 17, '#262650'), limb('M132 132C148 140 156 128 160 116', 17, '#262650'));
  // the speaking trumpet
  s.push(`<path d="M158 112L196 74L204 98Z" fill="#e0b24a" ${sw(3.5)}/><path d="M196 74C204 76 208 92 204 98" fill="#b88a22" ${sw(3)}/><circle cx="160" cy="114" r="9" fill="#f2c8a4" ${sw(3.5)}/><circle cx="70" cy="186" r="9" fill="#f2c8a4" ${sw(3.5)}/>`);
  s.push(shaded('M100 24C134 24 150 46 150 72C150 98 130 114 100 114C70 114 50 98 50 72C50 46 66 24 100 24Z', '#f2c8a4', '#d89e7c', 'M124 18L160 18L160 120L118 120C136 100 140 74 124 54Z'));
  s.push(eye(84, 76, 5.5, 7.5), eye(116, 76, 5.5, 7.5));
  s.push(`<path d="M74 66l14 -3M126 66l-14 -3" stroke="#e8e8f0" stroke-width="6" stroke-linecap="round"/><path d="M74 66l14 -3M126 66l-14 -3" stroke="${OL}" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>`);
  s.push(`<path d="M100 88C90 84 72 86 66 98C78 96 88 98 100 94C112 98 122 96 134 98C128 86 110 84 100 88Z" fill="#e8e8f0" ${sw(3)}/><ellipse cx="100" cy="84" rx="7" ry="5" fill="#e89a7a" ${sw(2.5)}/>`);
  s.push(shaded('M38 60C38 30 66 10 100 10C134 10 162 30 162 60C176 62 186 70 184 76C150 72 50 72 16 76C14 68 26 62 38 60Z', '#f6f4f0', '#c8c4d0', 'M110 0L200 0L200 80L130 80C150 50 140 24 110 10Z', { extra: '<path d="M100 10V60M76 14L72 60M124 14L128 60" stroke="#c8c4d0" stroke-width="3"/>' }));
  s.push(shaded('M86 22H114L120 32L114 56L100 62L86 56L80 32Z', '#ffd23f', '#d9a01a', 'M100 18L130 18L130 66L100 66Z', { w: 3.5 }));
  s.push(`<text x="100" y="52" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="10.5" fill="#a81612">CHIEF</text>`);
  return svg(210, 246, s.join(''));
}

/* ---------- a resident at a window: waving a towel, smoke curling past ---------- */
function resident(k = 0) {
  const C = [['#5cc0ff', '#2a86c8', '#7a4a2a'], ['#ff8ab0', '#d8507a', '#2a1a10'], ['#9adf5a', '#5aa02a', '#f2d060']][k % 3];
  const s = [];
  s.push(`<rect x="10" y="10" width="140" height="150" fill="#3a2418" ${sw(5)}/><rect x="22" y="22" width="116" height="126" fill="#ffb84a"/><rect x="22" y="22" width="116" height="40" fill="#ff8a2a"/>`);
  s.push(flame(46, 148, 40, 70, 6) + flame(120, 148, 34, 56, -4));
  s.push(shaded('M44 160C40 128 54 110 80 110C106 110 120 128 116 160Z', C[0], C[1], 'M80 104L130 104L130 164L80 164Z'));
  s.push(limb('M100 124C112 106 118 86 116 66', 13, C[0]), `<path d="M108 66C112 40 132 30 150 36C146 48 136 54 124 56C132 60 136 70 130 78C120 74 112 74 108 66Z" fill="#fff" ${sw(3.5)}/>`);
  s.push(shaded('M80 40C100 40 110 54 110 70C110 88 98 100 80 100C62 100 50 88 50 70C50 54 60 40 80 40Z', '#ffd8b8', '#f2b48e', 'M94 36L120 36L120 104L92 104C104 90 106 70 94 54Z'));
  s.push(`<path d="M50 66C48 46 62 34 80 34C98 34 112 46 110 62C100 52 86 50 74 52C64 54 56 58 50 66Z" fill="${C[2]}" ${sw(3.5)}/>`);
  s.push(eye(70, 72, 5, 7), eye(90, 72, 5, 7), `<ellipse cx="80" cy="90" rx="6" ry="7" fill="#7a1a2a" ${sw(3)}/>`);
  s.push(`<rect x="4" y="156" width="152" height="14" fill="#c8b8a0" ${sw(4)}/>`);
  s.push(`<path d="M30 6C24 -6 40 -12 44 -2C50 -12 66 -6 60 6" fill="#8a8aa0" opacity=".85" ${sw(3)}/>`);
  return svg(160, 176, s.join(''));
}

/* ---------- a FIREBUG: a beetle with a lit match for a feeler, a cheeky grin ---------- */
function firebug() {
  const s = [];
  for (const [x0, x1] of [[40, 22], [56, 46], [72, 74]]) s.push(`<path d="M${x0} 74L${x1} 94" stroke="${OL}" stroke-width="6" stroke-linecap="round"/><path d="M${x0 + 50} 74L${x1 + 68} 94" stroke="${OL}" stroke-width="6" stroke-linecap="round"/>`);
  s.push(shaded('M30 66C30 40 52 26 76 26C100 26 122 40 122 66C122 82 102 90 76 90C50 90 30 82 30 66Z', '#e8341e', '#a8160e', 'M76 20L130 20L130 96L76 96Z', { hi: 'M44 52C48 40 58 34 68 34C58 40 52 46 50 56Z' }));
  s.push(`<path d="M76 28V88" stroke="${OL}" stroke-width="3"/><circle cx="58" cy="54" r="7" fill="#1e1220"/><circle cx="94" cy="62" r="6" fill="#1e1220"/><circle cx="60" cy="74" r="4" fill="#1e1220"/>`);
  s.push(shaded('M110 50C110 32 124 22 138 22C152 22 162 34 160 50C158 64 148 72 136 72C122 72 110 64 110 50Z', '#2a2240', '#1a1430', 'M140 16L170 16L170 80L140 80Z'));
  s.push(`<ellipse cx="128" cy="44" rx="7" ry="9" fill="#fff" ${sw(2.5)}/><ellipse cx="148" cy="44" rx="7" ry="9" fill="#fff" ${sw(2.5)}/><circle cx="131" cy="46" r="4" fill="${OL}"/><circle cx="151" cy="46" r="4" fill="${OL}"/><path d="M124 34l10 4M154 34l-10 4" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/><path d="M126 58C134 66 146 66 152 58" fill="#fff" ${sw(3)}/>`);
  s.push(`<path d="M130 24L118 2" stroke="${OL}" stroke-width="3.5"/><path d="M146 24L162 4" stroke="#f2e0b0" stroke-width="6" stroke-linecap="round"/><path d="M146 24L162 4" stroke="${OL}" stroke-width="1.5" fill="none" opacity=".4"/><circle cx="163" cy="2" r="5" fill="#c81e3a" ${sw(2.5)}/>`);
  s.push(flame(164, 0, 16, 26, 2));
  return svg(180, 130, s.join(''), '', 0, -30);
}

/* ---------- BLAZE BEAST: a hulking body of fire with coal claws and molten eyes, rising out of the ballroom ---------- */
function beast() {
  const s = [];
  s.push(flame(160, 250, 300, 260, -10, { c0: '#c81e3a' }));
  s.push(flame(70, 250, 120, 200, -30) + flame(250, 250, 120, 210, 26));
  // the body's dark core with cracks of lava
  s.push(shaded('M90 250C80 190 100 130 160 120C220 130 240 190 230 250Z', '#3a1418', '#24090c', 'M160 110L250 110L250 260L160 260Z', { extra: '<path d="M120 170L140 190L130 220M200 160L184 196L196 230M150 236L160 210L172 236" fill="none" stroke="#ff8a1a" stroke-width="5" stroke-linecap="round"/>' }));
  // claws
  for (const sx of [-1, 1]) {
    const x = 160 + sx * 118, y = 178;
    s.push(`<g transform="translate(${x} ${y}) scale(${sx} 1)">` + shaded('M-30 30C-40 0 -20 -30 10 -30C34 -30 40 -6 30 20C20 34 -10 40 -30 30Z', '#2a1012', '#1a080a', 'M0 -40L50 -40L50 40L0 40Z', { extra: '<path d="M-10 0L4 10L-4 24" stroke="#ff8a1a" stroke-width="4" fill="none"/>' }) +
      [[-20, -28], [0, -36], [20, -30]].map(([cx, cy]) => `<path d="M${cx - 7} ${cy + 6}L${cx + 2} ${cy - 22}L${cx + 8} ${cy + 4}Z" fill="#f2e6c8" ${sw(3)}/>`).join('') + '</g>');
  }
  // the head: horns of flame, molten eyes, a grinning maw
  s.push(shaded('M110 120C104 80 128 50 160 50C192 50 216 80 210 120C200 140 120 140 110 120Z', '#5a1a1a', '#3a0e10', 'M160 40L230 40L230 150L160 150Z'));
  s.push(flame(118, 70, 30, 60, -18) + flame(202, 70, 30, 60, 18));
  s.push(`<path d="M126 92L150 100L128 108Z" fill="#ffd23f" ${sw(3)}/><path d="M194 92L170 100L192 108Z" fill="#ffd23f" ${sw(3)}/><circle cx="136" cy="100" r="3" fill="#fff"/><circle cx="184" cy="100" r="3" fill="#fff"/>`);
  s.push(`<path d="M128 118C140 136 180 136 192 118C180 124 140 124 128 118Z" fill="#ff6a1a" ${sw(3.5)}/><path d="M138 122l6 8l6 -8l6 8l6 -8l6 8l6 -8l6 8" fill="#fff6c0" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/>`);
  return svg(320, 260, s.join(''));
}

/* ---------- INFERNO: the serpent of fire that coils round the spire, a crown of flame ---------- */
function inferno() {
  const s = [], P = [];
  for (let i = 0; i < 9; i++) { const t = i / 8; P.push([40 + t * 220 + Math.sin(t * 6) * 20, 250 - t * 170 + Math.cos(t * 7) * 30]); }
  for (let i = 0; i < P.length - 1; i++) {
    const [x, y] = P[i], r = 18 + i * 3.2;
    s.push(flame(x, y + r * 0.2, r * 1.6, r * 1.8, (i % 2 ? 8 : -8), { c0: '#c81e3a' }));
    s.push(shaded(`M${x - r} ${y}A${r} ${r * 0.9} 0 1 1 ${x + r} ${y}A${r} ${r * 0.9} 0 1 1 ${x - r} ${y}Z`, '#ff6a1a', '#d9361a', `M${x} ${y - r}L${x + r * 2} ${y - r}L${x + r * 2} ${y + r}L${x} ${y + r}Z`, { hi: `M${x - r * 0.6} ${y - r * 0.2}C${x - r * 0.5} ${y - r * 0.6} ${x - r * 0.1} ${y - r * 0.75} ${x + r * 0.2} ${y - r * 0.7}C${x - r * 0.1} ${y - r * 0.5} ${x - r * 0.4} ${y - r * 0.3} ${x - r * 0.45} ${y - r * 0.05}Z`, hiC: '#ffe08a', hiA: 0.9 }));
    s.push(`<path d="M${x - r * 0.5} ${y + r * 0.2}Q${x} ${y + r * 0.55} ${x + r * 0.5} ${y + r * 0.2}" fill="none" stroke="#a81612" stroke-width="3"/>`);
  }
  const [hx, hy] = P[P.length - 1];
  s.push(flame(hx - 10, hy - 30, 90, 110, -12) + flame(hx + 30, hy - 24, 60, 80, 18));
  s.push(shaded(`M${hx - 50} ${hy}C${hx - 50} ${hy - 40} ${hx - 20} ${hy - 56} ${hx + 10} ${hy - 56}C${hx + 44} ${hy - 56} ${hx + 70} ${hy - 30} ${hx + 66} ${hy}C${hx + 60} ${hy + 26} ${hx + 30} ${hy + 40} ${hx} ${hy + 40}C${hx - 30} ${hy + 40} ${hx - 50} ${hy + 24} ${hx - 50} ${hy}Z`, '#ff8a1a', '#d9461a', `M${hx + 10} ${hy - 70}L${hx + 90} ${hy - 70}L${hx + 90} ${hy + 50}L${hx + 10} ${hy + 50}Z`));
  s.push(`<path d="M${hx - 30} ${hy - 12}L${hx - 6} ${hy - 4}L${hx - 30} ${hy + 4}Z" fill="#fff6c0" ${sw(3)}/><path d="M${hx + 46} ${hy - 12}L${hx + 22} ${hy - 4}L${hx + 46} ${hy + 4}Z" fill="#fff6c0" ${sw(3)}/>`);
  s.push(`<path d="M${hx - 30} ${hy + 18}C${hx - 10} ${hy + 34} ${hx + 26} ${hy + 34} ${hx + 46} ${hy + 18}L${hx + 36} ${hy + 30}L${hx + 26} ${hy + 22}L${hx + 16} ${hy + 32}L${hx + 6} ${hy + 22}L${hx - 4} ${hy + 32}L${hx - 14} ${hy + 22}L${hx - 22} ${hy + 30}Z" fill="#7a0f1a" ${sw(3)}/>`);
  return svg(330, 310, s.join(''), '', 0, -20);
}

/* ---------- MATCHSTICK: the arsonist behind it all — a lanky match in a top hat and gloves, his head a lit flame ---------- */
function matchstick() {
  const s = [];
  s.push(limb('M90 200L78 252', 9, '#f2e0b0'), limb('M110 200L124 252', 9, '#f2e0b0'));
  s.push(`<path d="M62 248H86V260H58Z" fill="#141018" ${sw(3)}/><path d="M118 248H142L146 260H118Z" fill="#141018" ${sw(3)}/>`);
  // tailcoat on a stick body
  s.push(shaded('M84 96H116L124 200L136 232L110 206H90L64 232L76 200Z', '#2a1838', '#1a0e26', 'M100 90L140 90L140 240L100 240Z', { extra: '<path d="M100 100V200" stroke="#f2e0b0" stroke-width="8"/><path d="M96 104L100 112L104 104" fill="#c81e3a"/>' }));
  s.push(limb('M86 110C66 124 58 146 62 162', 9, '#2a1838'), limb('M114 110C140 104 158 88 164 70', 9, '#2a1838'));
  s.push(`<circle cx="62" cy="166" r="10" fill="#fff" ${sw(3)}/><circle cx="166" cy="66" r="10" fill="#fff" ${sw(3)}/>`);
  // a struck match twirled in the raised hand
  s.push(`<path d="M166 64L184 30" stroke="#f2e0b0" stroke-width="5" stroke-linecap="round"/><circle cx="185" cy="28" r="4" fill="#c81e3a"/>` + flame(186, 26, 14, 24, 3));
  // the head: a fat red match head, its flame for hair
  s.push(flame(100, 60, 70, 70, 8));
  s.push(shaded('M74 76C74 54 86 44 100 44C114 44 126 54 126 76C126 92 114 100 100 100C86 100 74 92 74 76Z', '#e8341e', '#a8160e', 'M104 40L140 40L140 104L104 104Z', { hi: 'M82 66C84 56 90 50 96 50C90 56 86 62 86 70Z' }));
  s.push(`<path d="M84 72l10 3M116 72l-10 3" stroke="${OL}" stroke-width="3" stroke-linecap="round"/><ellipse cx="90" cy="78" rx="4" ry="5" fill="#ffd23f" ${sw(2)}/><ellipse cx="110" cy="78" rx="4" ry="5" fill="#ffd23f" ${sw(2)}/><path d="M86 88C94 96 108 96 116 86C108 90 94 90 86 88Z" fill="#fff6c0" ${sw(2.5)}/>`);
  // the top hat, tipped
  s.push(`<g transform="rotate(-12 100 40)"><rect x="80" y="4" width="40" height="34" fill="#1a1020" ${sw(3.5)}/><rect x="80" y="28" width="40" height="6" fill="#c81e3a"/><rect x="66" y="36" width="68" height="8" rx="4" fill="#1a1020" ${sw(3.5)}/></g>`);
  return svg(200, 264, s.join(''));
}

/* ---------- LADDER 9: the truck, side view, its aerial ladder raised ---------- */
function truck(withLadder = true) {
  const s = [];
  // the ladder
  if (withLadder) s.push(`<g transform="translate(150 96) rotate(-34)"><rect x="0" y="-10" width="300" height="20" fill="#c8ccdc" ${sw(4)}/><rect x="0" y="-10" width="300" height="5" fill="#fff" opacity=".7"/>${Array.from({ length: 14 }, (_, i) => `<rect x="${12 + i * 21}" y="-8" width="5" height="16" fill="#8a8ea0"/>`).join('')}<rect x="290" y="-22" width="36" height="30" rx="4" fill="#e8241e" ${sw(4)}/><rect x="294" y="-30" width="28" height="8" fill="#c8ccdc" ${sw(3)}/></g>`);
  s.push(`<rect x="126" y="86" width="44" height="22" rx="6" fill="#8a8ea0" ${sw(4)}/>`);
  // body and cab
  s.push(shaded('M20 110H250V160H20Z', '#e8241e', '#a81612', 'M20 140H250V170H20Z', { extra: '<path d="M20 124H250" stroke="#fff" stroke-width="6"/><path d="M20 121H250M20 127H250" stroke="#ffd23f" stroke-width="1.5"/>' }));
  s.push(shaded('M250 160V96C250 86 256 80 266 80H300C312 80 320 90 324 104L332 126V160Z', '#e8241e', '#a81612', 'M250 140H340V170H250Z', { extra: '<path d="M266 88H298C306 88 312 96 314 108H266Z" fill="#9ee4ff" stroke="#1e1220" stroke-width="3"/><path d="M272 92L280 92L270 104L266 104Z" fill="#fff" opacity=".8"/><path d="M250 124H332" stroke="#fff" stroke-width="6"/>' }));
  s.push(`<rect x="262" y="70" width="40" height="10" rx="3" fill="#ff4a4a" ${sw(3)}/><rect x="266" y="72" width="12" height="5" fill="#fff" opacity=".8"/>`);
  s.push(`<text x="132" y="150" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="18" fill="#ffd23f" stroke="${OL}" stroke-width="1">LADDER 9</text>`);
  s.push(`<rect x="320" y="134" width="22" height="16" rx="3" fill="#c8ccdc" ${sw(3)}/><rect x="28" y="100" width="90" height="8" rx="3" fill="#c8ccdc" ${sw(3)}/>${[40, 56, 72, 88, 104].map(x => `<rect x="${x}" y="98" width="4" height="12" fill="#8a8ea0"/>`).join('')}`);
  for (const x of [70, 200, 290]) s.push(`<circle cx="${x}" cy="164" r="22" fill="#1a1420" ${sw(4)}/><circle cx="${x}" cy="164" r="10" fill="#c8ccdc" ${sw(3)}/><circle cx="${x - 3}" cy="161" r="3" fill="#fff"/>`);
  return withLadder ? svg(460, 330, s.join(''), '', 0, -140) : svg(350, 190, s.join(''));
}

/* ---------- small things: the fire helmet badge, a hydrant, a brass nozzle, a flame ---------- */
function badge() {
  const s = [];
  s.push(shaded('M100 6L124 30L156 26L150 58L176 80L150 102L156 134L124 130L100 154L76 130L44 134L50 102L24 80L50 58L44 26L76 30Z', '#ffd23f', '#d9a01a', 'M100 0L190 0L190 160L100 160Z', { w: 5 }));
  s.push(`<circle cx="100" cy="80" r="40" fill="#e8241e" ${sw(4)}/><circle cx="100" cy="80" r="32" fill="none" stroke="#ffd23f" stroke-width="3"/>`);
  s.push(`<text x="100" y="98" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="50" fill="#fff" stroke="${OL}" stroke-width="2">9</text>`);
  return svg(200, 160, s.join(''));
}
function hydrant() {
  const s = [];
  s.push(shaded('M30 50C30 30 40 20 50 20C60 20 70 30 70 50V120H30Z', '#e8241e', '#a81612', 'M52 10L90 10L90 130L52 130Z', { hi: 'M36 50C36 40 40 32 46 30C42 38 40 46 40 56Z' }));
  s.push(`<rect x="20" y="118" width="60" height="14" rx="3" fill="#c81e3a" ${sw(4)}/><rect x="40" y="8" width="20" height="14" rx="3" fill="#c81e3a" ${sw(3.5)}/><rect x="12" y="58" width="20" height="22" rx="4" fill="#ffd23f" ${sw(3.5)}/><rect x="68" y="58" width="20" height="22" rx="4" fill="#ffd23f" ${sw(3.5)}/><rect x="26" y="44" width="48" height="6" fill="#ffd23f" ${sw(3)}/>`);
  return svg(100, 136, s.join(''));
}
function nozzle() {
  return svg(160, 60, `<path d="M6 30H40" stroke="${OL}" stroke-width="22" stroke-linecap="round"/><path d="M6 30H40" stroke="#5a5a72" stroke-width="14" stroke-linecap="round"/>
    ${shaded('M40 16H110L150 24V36L110 44H40Z', '#e0b24a', '#b88a22', 'M40 32H160V50H40Z', { hi: 'M46 20H106L110 24H46Z', hiA: 0.8 })}<rect x="70" y="8" width="14" height="44" rx="4" fill="#8a8ea0" ${sw(3.5)}/>`);
}
function flameArt() { return svg(100, 140, flame(50, 136, 80, 130, 4)); }

window.HOOK_ART = { OL, ruby, chief, resident, firebug, beast, inferno, matchstick, truck, badge, hydrant, nozzle, flame: flameArt, lever: M.lever, button: M.button, flameD: flame };
})();
