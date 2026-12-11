/* GHOST TRAIN — the printed art of the cabinet (instruction cards, marquee, side art): Stella, her cart and the ghosts of
   Moonlight Land drawn as flat cel illustrations, not pixels. Each entry returns an SVG string; cabinet.js turns them
   into images. All characters are originals of this game (claude/bitbox-spec.md §3.1). Outline OL, one shade, a highlight. */
(function () {
'use strict';
const OL = '#1e1030';                  // ink line
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
// fill a shape, then lay a shade (and a highlight) clipped to it
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 'g' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.7}"/>` : ''}${opt.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
const eye = (x, y, rx = 7, ry = 10.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x + rx * 0.32}" cy="${y - ry * 0.42}" rx="${rx * 0.44}" ry="${ry * 0.34}" fill="#fff"/><circle cx="${x - rx * 0.35}" cy="${y + ry * 0.42}" r="${rx * 0.2}" fill="#fff" opacity=".8"/>`;
const blush = (x, y, r = 9, c = '#ff7aa2') => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.58}" fill="${c}" opacity=".6"/>`;

/* ---------- Stella: orange cap, a big brown ponytail, yellow raincoat, the flashlight held out in front ----------
   Painted like the key art of a modern Japanese arcade game, not like flat vector clip art (こあ 2026-12-11「もっと
   ベクター感を減らしてイラストっぽく」「顔の質感…このレベルのイラストに」): inked lines that swell and taper (heavier
   on the lower right), airbrushed shading over colour gradients, strands and shine painted into the hair, folds in the
   coat, hands with fingers, and a slight hand-drawn wobble over the whole figure. The face: a big head turned
   three-quarters and tilted, tall glossy eyes set low and wide apart with lashes and a soft catch-light, thin brows,
   a laughing mouth with one little fang, hatched blush. */
const HAIR_D = '#6e3018', HAIR_L = '#ffc78f', SKIN = '#ffeee0', SKIN_D = '#f6b497';
// gradients, soft brushes and the paper wobble Stella is painted with (one set per picture)
const PAINT = `<linearGradient id="gHair" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#8c4424"/><stop offset=".55" stop-color="#b9683a"/><stop offset="1" stop-color="#d98a4c"/></linearGradient>
  <linearGradient id="gSkin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4ea"/><stop offset="1" stop-color="#ffe2cf"/></linearGradient>
  <linearGradient id="gCap" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#ffbe55"/><stop offset=".6" stop-color="#ff9a2e"/><stop offset="1" stop-color="#f07a1c"/></linearGradient>
  <linearGradient id="gBrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc060"/><stop offset="1" stop-color="#f58a22"/></linearGradient>
  <linearGradient id="gCoat" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="#ffe873"/><stop offset=".6" stop-color="#ffd445"/><stop offset="1" stop-color="#f9b52c"/></linearGradient>
  <linearGradient id="gEye" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#150d2c"/><stop offset=".42" stop-color="#2a2876"/><stop offset=".78" stop-color="#4a74e4"/><stop offset="1" stop-color="#a6e6ff"/></linearGradient>
  <linearGradient id="gMouth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c1630"/><stop offset="1" stop-color="#c23a56"/></linearGradient>
  <linearGradient id="gBoot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7d95"/><stop offset="1" stop-color="#e2334f"/></linearGradient>
  <linearGradient id="gSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e6f4"/><stop offset=".5" stop-color="#a9afc4"/><stop offset="1" stop-color="#787e98"/></linearGradient>
  <radialGradient id="gBlush"><stop offset="0" stop-color="#ff7d9c" stop-opacity=".8"/><stop offset=".6" stop-color="#ff8fa8" stop-opacity=".45"/><stop offset="1" stop-color="#ff9db0" stop-opacity="0"/></radialGradient>
  <filter id="sb1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.9"/></filter>
  <filter id="sb2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.2"/></filter>
  <filter id="sb3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4.5"/></filter>
  <filter id="wob" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.5" xChannelSelector="R" yChannelSelector="G"/></filter>`;
// an inked part: the line is heavier on the lower right; o.in is painted inside the shape (shades, lights)
function inked(d, fill, o = {}) {
  const id = 'p' + (++uid), w = (o.w || 3.4) * 1.22;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${OL}" stroke="${OL}" stroke-width="${w * 0.8}" stroke-linejoin="round" transform="translate(${o.dx == null ? 0.7 : o.dx} ${o.dy == null ? 0.9 : o.dy})"/>
  <path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${o.in || ''}</g>
  <path d="${d}" fill="none" stroke="${OL}" stroke-width="${w * 0.58}" stroke-linejoin="round" stroke-linecap="round"/>`;
}
const soft = (d, c, a = 1, f = 'sb2') => `<path d="${d}" fill="${c}" opacity="${a}" filter="url(#${f})"/>`;
// a brush stroke that swells in the middle and tapers to both ends (through a control point)
function brush(x1, y1, cx, cy, x2, y2, w = 1.5, c = OL, a = 1) {
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w;
  return `<path d="M${x1} ${y1}Q${cx + nx} ${cy + ny} ${x2} ${y2}Q${cx - nx} ${cy - ny} ${x1} ${y1}Z" fill="${c}" opacity="${a}"/>`;
}
// one tall glossy eye: k = 1 the near eye (outer corner to the left), -1 the far one
function aEye(x, y, rx, ry, k = 1) {
  const cl = 'ec' + (++uid), o = -k;   // o: the side of the outer corner
  const iris = `M${x - rx} ${y}C${x - rx} ${y - ry * 1.14} ${x + rx} ${y - ry * 1.14} ${x + rx} ${y}C${x + rx} ${y + ry * 1.14} ${x - rx} ${y + ry * 1.14} ${x - rx} ${y}Z`;
  const wr = rx + 2.4, white = `M${x - wr} ${y + 1}C${x - wr} ${y - ry * 1.05} ${x + wr} ${y - ry * 1.05} ${x + wr} ${y + 1}C${x + wr} ${y + ry * 1.02} ${x - wr} ${y + ry * 1.02} ${x - wr} ${y + 1}Z`;
  return `<clipPath id="${cl}"><path d="${iris}"/></clipPath>
    <clipPath id="${cl}w"><path d="${white}"/></clipPath><path d="${white}" fill="#fff"/><g clip-path="url(#${cl}w)">${soft(`M${x - wr} ${y - ry * 1.2}L${x + wr} ${y - ry * 1.2}L${x + wr} ${y - ry * 0.4}L${x - wr} ${y - ry * 0.4}Z`, '#b9a3c4', 0.6, 'sb1')}</g>
    <path d="${iris}" fill="url(#gEye)"/>
    <g clip-path="url(#${cl})">
      <ellipse cx="${x + k * 0.5}" cy="${y - ry * 0.08}" rx="${rx * 0.45}" ry="${ry * 0.48}" fill="#0b061c"/>
      ${soft(`M${x - rx} ${y - ry * 1.2}L${x + rx} ${y - ry * 1.2}L${x + rx} ${y - ry * 0.5}Q${x} ${y - ry * 0.8} ${x - rx} ${y - ry * 0.5}Z`, '#0b061c', 0.8, 'sb1')}
      <ellipse cx="${x + k * 0.5}" cy="${y + ry * 0.7}" rx="${rx * 0.7}" ry="${ry * 0.26}" fill="#c8f4ff" opacity=".85" filter="url(#sb1)"/>
    </g>
    <path d="${iris}" fill="none" stroke="#140c2a" stroke-width="1.5"/>
    <ellipse cx="${x - rx * 0.3}" cy="${y - ry * 0.44}" rx="${rx * 0.44}" ry="${ry * 0.3}" fill="#fff" transform="rotate(-20 ${x - rx * 0.3} ${y - ry * 0.44})"/>
    <circle cx="${x + rx * 0.42}" cy="${y + ry * 0.3}" r="${rx * 0.19}" fill="#fff"/><circle cx="${x - rx * 0.46}" cy="${y + ry * 0.5}" r="${rx * 0.1}" fill="#fff" opacity=".85"/>
    <path d="M${x - wr - 1.6} ${y - ry * 0.3}C${x - rx * 0.9} ${y - ry * 1.5} ${x + rx * 0.9} ${y - ry * 1.5} ${x + wr + 1.6} ${y - ry * 0.3}C${x + rx * 0.8} ${y - ry * 0.98} ${x - rx * 0.8} ${y - ry * 0.98} ${x - wr - 1.6} ${y - ry * 0.3}Z" fill="${OL}"/>
    ${brush(x + o * (wr - 1), y - ry * 0.62, x + o * (wr + 3), y - ry * 0.8, x + o * (wr + 6.4), y - ry * 1.02, 1.3)}${brush(x + o * (wr + 0.6), y - ry * 0.4, x + o * (wr + 4), y - ry * 0.46, x + o * (wr + 7), y - ry * 0.5, 1.2)}
    ${brush(x - rx * 0.8, y - ry * 1.42, x, y - ry * 1.66, x + rx * 0.8, y - ry * 1.42, 0.7, OL, 0.55)}
    ${brush(x + o * (wr + 0.6), y + ry * 0.5, x + o * (wr - 1.5), y + ry * 0.9, x + o * (rx * 0.3), y + ry * 1.04, 0.8, OL, 0.8)}`;
}
// a wink: a thick tapered arc with lashes
const aWink = (x, y, rx) => `<path d="M${x - rx - 4} ${y + 5}C${x - rx * 0.7} ${y - 11} ${x + rx * 0.7} ${y - 11} ${x + rx + 4} ${y + 5}C${x + rx * 0.6} ${y - 5.4} ${x - rx * 0.6} ${y - 5.4} ${x - rx - 4} ${y + 5}Z" fill="${OL}"/>
    ${brush(x - rx - 2.4, y + 2.4, x - rx - 6, y + 0.6, x - rx - 9, y - 1.6, 1.3)}${brush(x - rx, y - 2, x - rx - 3, y - 5, x - rx - 5, y - 8.4, 1.2)}`;
const aBlush = (x, y, rx = 9) => `<ellipse cx="${x}" cy="${y}" rx="${rx * 1.25}" ry="${rx * 0.78}" fill="url(#gBlush)"/>
    <path d="M${x - rx * 0.55} ${y + 1.8}l1.8 -3.8M${x - rx * 0.1} ${y + 1.8}l1.8 -3.8M${x + rx * 0.35} ${y + 1.8}l1.8 -3.8" stroke="#f0507c" stroke-width="0.9" stroke-linecap="round" opacity=".8"/>`;
// a raincoat sleeve along a path: ink, the shaded underside, the lit top
const sleeve = (d, w = 17) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 5.4}" stroke-linecap="round" stroke-linejoin="round" transform="translate(.7 .9)"/><path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#f2a326" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffd94c" stroke-width="${w - 5}" stroke-linecap="round" stroke-linejoin="round" transform="translate(-.9 -2)"/>
    <path d="${d}" fill="none" stroke="#fff3a6" stroke-width="2.2" stroke-linecap="round" opacity=".8" transform="translate(-2.4 -5)" stroke-dasharray="14 60" stroke-dashoffset="-8" filter="url(#sb1)"/>`;
// a fist (holding something): the thumb on side (tx, ty), knuckle lines across
function fist(x, y, tx, ty, r = 10.5) {
  const px = -ty, py = tx;
  return inked(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`, 'url(#gSkin)', { w: 3, in: soft(`M${x - r} ${y + r * 0.35}L${x + r} ${y + r * 0.35}L${x + r} ${y + r * 1.3}L${x - r} ${y + r * 1.3}Z`, SKIN_D, 0.7) })
    + `<circle cx="${x + tx * r * 0.8}" cy="${y + ty * r * 0.8}" r="${r * 0.46}" fill="${SKIN}" stroke="${OL}" stroke-width="1.9"/><circle cx="${x + tx * r * 0.5}" cy="${y + ty * r * 0.5}" r="${r * 0.44}" fill="${SKIN}"/>`
    + [-0.42, 0, 0.42].map(t => brush(x + px * r * t - tx * r * 0.1, y + py * r * t - ty * r * 0.1, x + px * r * t - tx * r * 0.5, y + py * r * t - ty * r * 0.5 + 0.6, x + px * r * t - tx * r * 0.86, y + py * r * t - ty * r * 0.86, 0.75, '#c97a5e')).join('');
}
// an open hand, fingers spread, pointing along angle a (degrees, 0 = right, -90 = up)
function openHand(x, y, a, r = 8.6) {
  const f = [[-44, 9.6], [-15, 11.6], [13, 11.4], [40, 9.4], [92, 8.4]].map(([da, l]) => { const t = (a + da) * Math.PI / 180; return [x + Math.cos(t) * (r * 0.5), y + Math.sin(t) * (r * 0.5), x + Math.cos(t) * (r * 0.55 + l), y + Math.sin(t) * (r * 0.55 + l)]; });
  const ln = (c, w, tr = '') => f.map(p => `<path d="M${p[0]} ${p[1]}L${p[2]} ${p[3]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${tr}/>`).join('');
  return ln(OL, 8.2, 'transform="translate(.5 .7)"') + ln(OL, 7.6) + `<circle cx="${x + 0.5}" cy="${y + 0.7}" r="${r + 1.5}" fill="${OL}"/>` + ln(SKIN, 4.8)
    + `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gSkin)"/>` + brush(x - r * 0.5, y + r * 0.1, x, y + r * 0.5, x + r * 0.5, y + r * 0.1, 0.8, '#d98a70');
}
const torch = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
    ${inked('M-2 -8.5L26 -8.5Q32 -8.5 32 -2.5L32 2.5Q32 8.5 26 8.5L-2 8.5Q-8 8.5 -8 2.5L-8 -2.5Q-8 -8.5 -2 -8.5Z', 'url(#gSteel)', { w: 3, in: `<rect x="8" y="-9" width="7" height="18" fill="#ff5c7a"/><path d="M8 -9V9M15 -9V9" stroke="${OL}" stroke-width="1.4"/><rect x="-4" y="-5.6" width="30" height="2.6" rx="1.3" fill="#fff" opacity=".8" filter="url(#sb1)"/>` })}
    ${inked('M32 -12L49 -17L49 17L32 12Z', '#c9ceff', { w: 3, in: `<path d="M44.5 -18L50 -18L50 18L44.5 18Z" fill="#fff27a"/>${soft('M30 2L50 6L50 20L30 14Z', '#7f86d8', 0.7, 'sb1')}<path d="M34 -9L42 -11.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>` })}</g>`;
// a tapered limb from (x1,y1) to (x2,y2): widths w1 → w2, bowed sideways by b
function limb(x1, y1, x2, y2, w1, w2, b = 0) {
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x1 + x2) / 2 + nx * b, my = (y1 + y2) / 2 + ny * b, r1 = w1 / 2, r2 = w2 / 2, wm = (r1 + r2) / 2;
  return `M${x1 + nx * r1} ${y1 + ny * r1}Q${mx + nx * wm} ${my + ny * wm} ${x2 + nx * r2} ${y2 + ny * r2}A${r2} ${r2} 0 0 0 ${x2 - nx * r2} ${y2 - ny * r2}Q${mx - nx * wm} ${my - ny * wm} ${x1 - nx * r1} ${y1 - ny * r1}A${r1} ${r1} 0 0 0 ${x1 + nx * r1} ${y1 + ny * r1}Z`;
}
const cel = (d, c, a = 1) => `<path d="${d}" fill="${c}" opacity="${a}"/>`;
const arm = (x1, y1, x2, y2, b = 0) => inked(limb(x1, y1, x2, y2, 15, 21, b), 'url(#gCoat)', { w: 4, in: cel(limb(x1 + 2, y1 + 7, x2 + 2, y2 + 8, 12, 14, b), '#f0a024', 0.9) + `<path d="${limb(x1 - 1, y1 - 4, (x1 + x2) / 2, (y1 + y2) / 2 - 4, 2, 3, b)}" fill="#fff6b8" opacity=".8"/>` });
const puff = (d, sh, hi) => inked(d, 'url(#gCoat)', { w: 4, in: cel(sh, '#f0a024', 0.9) + cel(hi, '#fff6b8', 0.85) });
const boot = (x, y, rot, flip) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -1 : 1} 1)">${inked('M-7 -6L7 -6L7 3C17 3 24 8 24 15L-7 15Z', 'url(#gBoot)', { w: 3.6, in: cel('M-8 10L26 10L26 17L-8 17Z', '#b01a36') + `<path d="M-3.4 -2L-3.4 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/><path d="M10 6.6Q16 6.6 19.4 9.4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/><path d="M-7 -2.6L7 -2.6" stroke="#ffd0d8" stroke-width="1.8" opacity=".8"/>` })}</g>`;
function lumiBody(pose) {
  const cheer = pose === 'cheer';
  // ----- the ponytail: one fat curl whipping out behind -----
  const tail = inked('M84 58C62 40 30 42 16 62C4 80 6 106 24 118C36 126 52 121 55 108C43 113 33 107 31 95C44 102 60 97 68 85C76 80 84 72 84 58Z', 'url(#gHair)', { w: 4.2, in:
      cel('M4 92C14 112 34 124 56 118L60 132L0 132Z', HAIR_D, 0.7) + cel('M56 78C64 82 70 82 78 76L84 96L58 100Z', HAIR_D, 0.45)
      + cel('M22 64C30 52 46 47 60 50C48 54 37 61 30 73Z', HAIR_L, 0.9) + cel('M12 90C11 82 13 75 17 69L21 72C18 78 17 84 18 91Z', HAIR_L, 0.8)
      + brush(78, 64, 50, 58, 26, 80, 1.3, HAIR_D, 0.9) + brush(74, 76, 52, 78, 38, 92, 1.2, HAIR_D, 0.9) + brush(20, 76, 12, 92, 22, 108, 1.1, HAIR_D, 0.8) });
  // ----- far arm (behind the body) -----
  const far = cheer ? puff('M114 138C102 134 92 124 86 112C82 104 70 106 69 115C72 132 88 150 108 156Z', 'M70 118C76 134 90 148 108 156L114 150C98 144 84 132 78 116Z', 'M96 126C92 122 89 118 87 113L84.6 114.6C87 120 90 124 94 128Z') + openHand(71, 103, -110, 10.5)
    : puff('M114 139C102 141 91 149 83 159C78 166 82 175 91 177C99 171 108 163 118 157Z', 'M82 166C84 174 90 177 91 177C99 171 108 163 118 157L116 151C106 157 96 165 88 171Z', 'M104 145C98 148 93 152 89 157L91.4 158.6C95 154 100 150 106 147.6Z') + openHand(74, 172, 165, 10.5);
  // ----- legs and boots: running through the air -----
  const legs = inked(limb(104, 190, 84, 208, 11, 10, 0), 'url(#gSkin)', { w: 3.4 }) + boot(80, 211, 42, true)
    + inked(limb(130, 190, 152, 204, 11, 10, -2), 'url(#gSkin)', { w: 3.4 }) + boot(155, 207, -12, false);
  // ----- the raincoat: a hood behind the neck, the skirt of the coat blown back -----
  const hood = inked('M100 124C92 142 104 154 124 154C142 154 154 142 150 126Z', '#f4a72a', { w: 4, in: cel('M92 142L156 142L156 158L92 158Z', '#d98a18') });
  const coat = inked('M108 134C96 146 84 164 72 184C70 190 75 195 82 194C86 201 94 203 100 198C106 205 116 207 123 200C131 205 142 203 148 194C150 176 148 154 142 134C132 128 118 128 108 134Z', 'url(#gCoat)', { w: 4.2, in:
      cel('M136 124L170 124L170 210L134 210C140 182 142 152 136 124Z', '#f0a024', 0.9) + cel('M70 186C84 190 92 192 96 196C104 192 112 196 118 198C126 194 136 196 150 190L150 210L70 210Z', '#f0a024', 0.8)
      + cel('M100 152C97 162 93 172 90 184L95 185C97 174 100 164 104 154Z', '#fffbe0', 0.9)
      + brush(112, 160, 106, 176, 104, 196, 1.1, '#c97a10', 0.7) + brush(140, 150, 143, 170, 141, 192, 1.1, '#c97a10', 0.6) })
    + brush(127, 152, 124, 176, 123, 199, 1.1, OL)
    + inked('M108 132L126 152L143 132L141 146L126 160L109 146Z', '#fff5ae', { w: 3, in: cel('M124 148L146 128L146 152L128 162Z', '#f3c34c', 0.8) })
    + [164, 180].map((y, i) => inked(`M${130 - i} ${y + 4}a4.4 4.4 0 0 1 8.8 0v4a4.4 4.4 0 0 1 -8.8 0Z`, '#ff8a3a', { w: 2.6, in: `<path d="M${132 - i} ${y + 3.6}v3" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>` })).join('')
    + `<g transform="translate(108 176) rotate(-6)">${inked('M-8 4C-8 -6 -5 -10 0 -10C5 -10 8 -6 8 4L5.3 2L2.6 4.4L0 2L-2.6 4.4L-5.3 2Z', '#fff', { w: 2.4, in: cel('M2 -12L10 -12L10 6L4 6Z', '#c3c8ff', 0.8) })}<circle cx="-2.8" cy="-3" r="1.6" fill="${OL}"/><circle cx="2.8" cy="-3" r="1.6" fill="${OL}"/></g>`;
  // ----- the head (tilted): skull hair, face, features, bangs, cap -----
  const skull = inked('M80 96C70 58 96 30 130 30C162 30 182 54 176 88C168 112 90 118 80 96Z', 'url(#gHair)', { w: 4.2 });
  const face = inked('M84 84C80 108 90 126 106 133C118 138 130 139 140 136C156 131 170 121 173 104C175 94 174 84 172 76C166 44 90 46 84 84Z', 'url(#gSkin)', { w: 3.8, in:
      cel('M80 50L180 50L180 80C166 78 150 80 135 96C124 86 108 80 82 96Z', '#f9bda2', 0.75) + cel('M88 120C102 134 122 138 138 135C154 131 168 122 174 108L182 150L80 150Z', '#fcc4aa', 0.7)
      + aBlush(99, 121, 9) + aBlush(167, 116, 6.4) });
  const eyes = cheer ? aWink(113, 101, 13) + aEye(154, 98, 10.2, 17.6, -1) : aEye(113, 99, 12.8, 18.6, 1) + aEye(154, 98, 10.2, 17.6, -1);
  const nose = brush(138.6, 111, 140.4, 113, 139, 115, 0.9, '#d27f66');
  const mouth = cheer
    ? inked('M124 119C131 123 143 123 152 117C153 131 147 138 139 138C130 138 124 131 124 119Z', 'url(#gMouth)', { w: 3, dx: 0.4, dy: 0.6, in: `<ellipse cx="139" cy="136" rx="9" ry="6" fill="#ff8fae"/><ellipse cx="137.4" cy="133.6" rx="3.2" ry="1.6" fill="#ffc2d2" opacity=".8"/>` })
      + `<path d="M129.6 121.6L133 126.8L136 122.6Z" fill="#fff" stroke="${OL}" stroke-width="1.1" stroke-linejoin="round"/>`
    : inked('M127 120C133 123.4 142 123.4 150 118.6C151 130 146 136 139 136C132 136 127 130 127 120Z', 'url(#gMouth)', { w: 3, dx: 0.4, dy: 0.6, in: `<ellipse cx="139" cy="134.6" rx="8" ry="5.4" fill="#ff8fae"/><ellipse cx="137.6" cy="132.4" rx="2.8" ry="1.4" fill="#ffc2d2" opacity=".8"/>` })
      + `<path d="M131.6 122.2L134.8 127L137.6 123Z" fill="#fff" stroke="${OL}" stroke-width="1.1" stroke-linejoin="round"/>`;
  const bd = 'M79 60C71 80 71 104 77 122C80 131 85 136 92 137C88 131 87 124 89 118C92 110 94 104 95 96C96 88 98 80 102 74C108 78 116 79 124 77C128 82 131 87 134 91C135 84 138 77 144 72C150 76 156 78 163 77C168 86 172 98 173 110C178 94 180 76 177 60C150 46 104 46 79 60Z';
  const bangs = inked(bd, 'url(#gHair)', { w: 3.8, in:
      cel('M70 44L184 44L184 60C150 50 106 52 72 68Z', HAIR_D, 0.8) + cel('M72 112C78 110 86 112 92 116L94 140L72 140Z', HAIR_D, 0.6)
      + cel('M86 70C92 66 99 64 106 63.6L104.6 67.6L109 63.4L115 63L113 70C106 70.4 96 72 88 75.6Z M121 63L127 63L125.6 67L130 63L137 63.6L135.6 67.6L140 64L146 65L143.6 71.4C136 70 128 69.6 122 70Z M151 66L157 67.6L155.6 70.6L160 69L166 72L163 76.6C159 74 155 72.6 151 72Z', HAIR_L, 0.95)
      + brush(84, 66, 78, 92, 82, 120, 1.1, HAIR_D, 0.85) + brush(118, 58, 124, 70, 132, 86, 1.1, HAIR_D, 0.85) + brush(104, 58, 104, 66, 108, 74, 0.9, HAIR_D, 0.8) + brush(150, 58, 152, 66, 158, 74, 0.9, HAIR_D, 0.8) + brush(173, 64, 175, 86, 173, 104, 0.9, HAIR_D, 0.7) });
  const brows = brush(103, 73, 112, 68.4, 123, 71.6, 1.4, HAIR_D) + brush(147, 69.6, 155, 66.6, 163, 70.4, 1.3, HAIR_D);
  const cap = inked('M76 62C68 28 96 6 130 6C164 6 186 30 178 58C150 46 104 48 76 62Z', 'url(#gCap)', { w: 4.4, in:
      cel('M138 0L192 0L192 66L150 54C154 36 150 16 138 0Z', '#e8690f', 0.75) + cel('M70 54C104 42 150 41 184 53L184 70L70 70Z', '#dc5d0c', 0.8)
      + cel('M88 38C94 22 110 13 124 12C111 19 101 29 96 43Z', '#fff6d6', 0.9)
      + brush(130, 6, 136, 24, 137, 45, 1, '#b84a08', 0.8) + brush(102, 13, 94, 30, 94, 50, 0.9, '#b84a08', 0.5) })
    + `<path d="M78.6 51.6C108 39.6 148 38.6 179 48.6" fill="none" stroke="#fff3bf" stroke-width="5.6"/><path d="M79 54.4C108 42.4 148 41.4 178.8 51.4" fill="none" stroke="#f0cf78" stroke-width="1.5" opacity=".9"/>
    ${inked('M125 6.5a5.4 2.8 0 1 0 10.8 0a5.4 2.8 0 1 0 -10.8 0Z', '#f07a1c', { w: 2.6 })}
    ${inked('M122 53C144 40 180 33 200 39C210 44 208 55 199 60C176 58 150 60 125 65Z', 'url(#gBrim)', { w: 4.4, in: cel('M118 60C150 55 182 54 210 52L210 70L118 70Z', '#dc5d0c', 0.85) + cel('M137 48C153 41 175 38 191 40.6C175 41.6 157 45 141 52.4Z', '#fff6d6', 0.9) })}
    <g transform="translate(152 27) rotate(8)">${inked('M-10.5 0a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0 -21 0Z', '#fff', { w: 3, in: cel('M0 -12L12 -12L12 12L4 12Z', '#d6d2ee', 0.8) })}<path d="M0 -6.8L2 -2.2L6.8 -2.2L2.9 1L4.3 6L0 3.1L-4.3 6L-2.9 1L-6.8 -2.2L-2 -2.2Z" fill="#ffd23f" ${sw(1.3)}/></g>`;
  const scrunchie = `<g transform="rotate(-30 79 72)">${inked('M72 72a7.4 11.4 0 1 0 14.8 0a7.4 11.4 0 1 0 -14.8 0Z', '#ff5c8d', { w: 3.4, in: cel('M79 60L90 60L90 86L81 86Z', '#d42f68', 0.8) + `<path d="M76 65q2.4 5 1 11" fill="none" stroke="#ffd0e0" stroke-width="2.2" stroke-linecap="round"/>` })}</g>`;
  const head = `<g transform="rotate(-4 128 100)">${skull}${face}${eyes}${nose}${mouth}${bangs}${brows}${cap}${scrunchie}</g>`;
  // ----- near arm and the flashlight -----
  const near = cheer
    ? puff('M131 141C143 133 155 121 163 105C167 96 180 98 182 107C180 127 166 147 148 157C139 160 131 153 131 141Z', 'M182 110C179 128 166 147 148 157C142 159 136 156 134 151C150 150 168 134 176 112Z', 'M146 134C153 127 159 119 163 110L160.6 108.6C156 117 150 125 143.6 131.6Z') + torch(182, 86, -62) + fist(183, 93, -0.9, -0.4, 12)
    : puff('M131 140C139 134 150 138 160 142C170 144 180 137 186 125C192 121 201 127 199 136C193 151 178 163 162 161C150 161 138 159 131 153Z', 'M199 138C192 152 178 163 162 161C150 161 138 159 132 154L134 149C146 153 162 154 174 148C184 143 190 136 193 130Z', 'M142 142C148 144 154 146 160 146L160 143.4C154 143 149 141.6 144 139.6Z') + torch(198, 128, -20) + fist(198, 130, -0.2, -1, 12);
  return tail + far + legs + hood + coat + head + near;
}
// a white sticker edge around a cut-out figure, as on printed key art
const STICKER = PAINT + `<filter id="stk" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.6" result="d"/><feFlood flood-color="#fffdf2"/><feComposite in2="d" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
function lumi(pose) { return svg(270, 250, `<g filter="url(#stk)"><g transform="translate(8 10)">${lumiBody(pose)}</g></g>`, STICKER); }

/* ---------- the cart: red coaster car, gold stripe, a star badge, the headlamp; Stella rides in it ---------- */
function cartG() {
  return `<g>
    ${shaded('M14 150L246 150C252 150 256 154 256 160L250 214C249 220 244 224 238 224L30 224C24 224 19 220 18 214L8 160C8 154 10 150 14 150Z', '#ff4d6d', '#c81e3a', 'M8 196L260 196L260 230L8 230Z', { w: 4.5, hi: 'M22 158L120 158L118 166L24 166Z', hiA: 0.45 })}
    <path d="M12 172L254 172L252 184L14 184Z" fill="#ffd23f" ${sw(3)}/><path d="M16 176L250 176" stroke="#fff27a" stroke-width="2"/>
    <path d="M6 146L254 146C260 146 262 150 260 154L8 154C2 154 2 146 6 146Z" fill="#7a0f2a" ${sw(3.5)}/>
    <g transform="translate(70 200)"><circle r="16" fill="#ffd23f" ${sw(3)}/><path d="M0 -10L3 -3L10 -3L4 2L6 9L0 5L-6 9L-4 2L-10 -3L-3 -3Z" fill="#ff4d6d" ${sw(1.8)}/></g>
    <rect x="234" y="156" width="20" height="22" rx="6" fill="#fff27a" ${sw(3)}/><rect x="238" y="160" width="7" height="7" rx="2" fill="#fff"/>
    <g>${[52, 208].map(x => `<circle cx="${x}" cy="230" r="17" fill="#3d3a7a" ${sw(4)}/><circle cx="${x}" cy="230" r="8" fill="#9aa0b5" ${sw(2.5)}/><circle cx="${x - 3}" cy="227" r="2.4" fill="#fff"/>`).join('')}</g>
  </g>`;
}
// Stella in the cart on a stretch of track, the flashlight out front. She is drawn big, head and shoulders well clear
// of the cart; the picture is 300 x 324, of which the cart and track fill the old 290 x 262 box at (5, 62) — rideBox
// tells cabinet.js so (u: the units a caller's height stands for, dy: the picture's centre above that box's centre).
const rideBox = { u: 262, dy: -31 };
function ride(pose = 'ride') {
  return svg(300, 324, `<g transform="translate(5 62)"><path d="M-5 250L295 250" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M-5 250L295 250" stroke="#c3c8ff" stroke-width="4" stroke-linecap="round"/></g>
    <g filter="url(#stk)"><g transform="translate(2 2) scale(1.15)">${lumiBody(pose)}</g><g transform="translate(5 62)">${cartG()}</g></g>`, STICKER);
}
function cart() { return svg(266, 252, cartG()); }

/* ---------- the ghosts ---------- */
// SHEETY: a round sheet ghost with a wavy hem, big eyes, tongue out
function sheety(lit) {
  const body = 'M70 12C104 12 124 38 124 72L124 118C118 128 110 128 104 118C98 128 88 128 82 118C76 128 66 128 60 118C54 128 44 128 38 118C32 128 22 128 16 118L16 72C16 38 36 12 70 12Z';
  return svg(140, 136, shaded(body, lit ? '#fff9c8' : '#ffffff', lit ? '#ffe27a' : '#c3c8ff', 'M96 0L150 0L150 140L100 140C108 100 108 50 96 0Z', { w: 4.5, hi: 'M32 52C34 36 46 24 60 22C50 30 42 40 40 54Z', hiA: 0.9 })
    + `${eye(54, 62, 8, 12)}${eye(86, 62, 8, 12)}${blush(40, 82, 9)}${blush(100, 82, 9)}
    <path d="M58 86C64 98 78 98 84 86Z" fill="${OL}"/><path d="M66 92C68 104 78 104 78 92Z" fill="#ff4d6d" ${sw(2.5)}/>`);
}
// POPCORN: a puff of popcorn with tiny eyes, all in a bunch
function popcorn() {
  const puff = 'M50 14C58 6 72 8 76 18C88 14 98 24 94 36C104 42 102 58 92 62C94 74 82 82 72 78C66 88 50 88 44 80C34 86 20 80 22 68C10 64 8 48 18 42C12 30 24 18 36 22C38 14 44 12 50 14Z';
  return svg(110, 96, shaded(puff, '#fff6dc', '#ffcf9e', 'M60 50C76 54 92 50 110 40L110 100L0 100L0 70C20 66 40 56 60 50Z', { w: 4, hi: 'M28 36C30 28 38 24 46 26C40 30 34 34 32 40Z', hiA: 1 })
    + `<path d="M40 28C44 34 50 34 54 30M70 24C72 30 78 32 82 28" fill="none" stroke="#ffcf9e" stroke-width="3" stroke-linecap="round"/>
    ${eye(44, 50, 5, 7.5)}${eye(64, 50, 5, 7.5)}${blush(34, 62, 6)}${blush(76, 62, 6)}<path d="M48 62q6 6 12 0" fill="none" ${sw(3)}/>`);
}
// BOLTON: a green iron gremlin. A big hex bolt screwed into the top of his head, a dark visor with two square LED eyes,
// bolts through his temples, riveted
// iron cheek plates, a steel jaw full of square teeth, a heavy spanner over his shoulder, stubby boots
function imp() {
  const rivet = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#d8d2b8" ${sw(1.8)}/><circle cx="${x - 0.8}" cy="${y - 0.8}" r="1" fill="#fff"/>`;
  const hex = (x, y, r, fill = '#c3c8ff', shade = '#8a91e0') => { const pts = [0, 1, 2, 3, 4, 5].map(i => [x + r * Math.cos(i * Math.PI / 3), y + r * 0.62 * Math.sin(i * Math.PI / 3)]); const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';
    return `<path d="M${x - r} ${y}L${x - r} ${y + 9}L${x - r / 2} ${y + 9 + r * 0.54}L${x + r / 2} ${y + 9 + r * 0.54}L${x + r} ${y + 9}L${x + r} ${y}Z" fill="${shade}" ${sw(3.5)}/><path d="M${x - r / 2} ${y + r * 0.54}L${x - r / 2} ${y + 9 + r * 0.54}M${x + r / 2} ${y + r * 0.54}L${x + r / 2} ${y + 9 + r * 0.54}" ${sw(2.5)}/><path d="${d}" fill="${fill}" ${sw(3.5)}/>`; };
  return svg(150, 150, `
    <path d="M100 60L126 22L134 28L110 66Z" fill="#9aa0b5" ${sw(3.5)}/><path d="M118 18C126 8 142 12 142 26L134 26L126 22Z" fill="#9aa0b5" ${sw(3.5)}/><path d="M104 58L126 26" stroke="#fff" stroke-width="2" opacity=".6"/>
    <path d="M44 120L36 140L58 140L60 124M88 124L90 140L112 140L104 120" fill="#164a2a" ${sw(4)}/><path d="M36 140L58 140L58 134L38 134Z M90 140L112 140L110 134L90 134Z" fill="#5d6278" ${sw(3)}/>
    <path d="M66 22L84 22L84 44L66 44Z" fill="#9aa0b5" ${sw(3.5)}/><path d="M66 28L84 30M66 35L84 37M66 42L84 44" stroke="${OL}" stroke-width="1.8" opacity=".6"/>
    ${hex(75, 16, 20)}<circle cx="75" cy="16" r="4.5" fill="#5d6278" ${sw(2)}/><path d="M62 12L70 8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
    ${shaded('M75 40C108 40 126 60 126 88C126 116 104 130 75 130C46 130 24 116 24 88C24 60 42 40 75 40Z', '#45d6a0', '#2f8a3a', 'M98 32L150 32L150 140L98 140C112 104 112 66 98 32Z', { w: 4.5, hi: 'M36 74C38 62 46 54 58 50C48 58 42 66 42 76Z', hiA: 0.7 })}
    <path d="M14 76L26 76L26 92L14 92Z M124 76L136 76L136 92L124 92Z" fill="#9aa0b5" ${sw(3)}/><path d="M8 72L16 72L16 96L8 96Z M134 72L142 72L142 96L134 96Z" fill="#c3c8ff" ${sw(3)}/>
    <path d="M30 86C30 80 40 78 44 84L44 104C38 106 32 102 30 96Z" fill="#9aa0b5" ${sw(3)}/><path d="M120 86C120 80 110 78 106 84L106 104C112 106 118 102 120 96Z" fill="#9aa0b5" ${sw(3)}/>
    ${rivet(37, 90)}${rivet(37, 99)}${rivet(113, 90)}${rivet(113, 99)}
    <path d="M36 64L114 64C118 64 120 68 119 72L116 88C115 92 112 94 108 94L42 94C38 94 35 92 34 88L31 72C30 68 32 64 36 64Z" fill="#1a1530" ${sw(4)}/>
    <path d="M40 68L110 68" stroke="#5d6278" stroke-width="2" stroke-linecap="round"/>
    <rect x="42" y="72" width="26" height="14" rx="2" fill="#7ee8ff" opacity=".35"/><rect x="82" y="72" width="26" height="14" rx="2" fill="#7ee8ff" opacity=".35"/>
    <rect x="47" y="74" width="16" height="10" rx="1.5" fill="#7ee8ff"/><rect x="87" y="74" width="16" height="10" rx="1.5" fill="#7ee8ff"/>
    <rect x="49" y="76" width="5" height="4" fill="#fff"/><rect x="89" y="76" width="5" height="4" fill="#fff"/>
    <path d="M47 81H63M87 81H103" stroke="#2ec4e6" stroke-width="1.4"/>
    <path d="M60 64L66 58L84 58L90 64" fill="#9aa0b5" ${sw(3)}/>
    ${shaded('M44 100L106 100C108 112 100 126 75 126C50 126 42 112 44 100Z', '#9aa0b5', '#5d6278', 'M40 116L110 116L110 130L40 130Z', { w: 4, hi: 'M50 103L100 103L99 106L51 106Z', hiA: 0.7 })}
    <path d="M52 104L98 104L96 116L54 116Z" fill="${OL}"/>
    ${[56, 64, 72, 80, 88].map(x => `<rect x="${x}" y="104" width="6" height="6" fill="#fff" stroke="${OL}" stroke-width="1"/>`).join('')}
    ${[60, 68, 76, 84].map(x => `<rect x="${x}" y="110" width="6" height="6" fill="#e6e3ff" stroke="${OL}" stroke-width="1"/>`).join('')}
    ${rivet(48, 120)}${rivet(102, 120)}`);
}
// PEEKABOO: a cyan ghost with one huge eye, seen only in the light
function peekaboo() {
  const body = 'M70 10C106 10 126 36 126 70L126 120C120 130 112 130 106 120C100 130 90 130 84 120C78 130 62 130 56 120C50 130 40 130 34 120C28 130 18 130 14 120L14 70C14 36 34 10 70 10Z';
  return svg(140, 136, shaded(body, '#7ee8ff', '#2ec4e6', 'M98 0L150 0L150 140L102 140C112 100 112 50 98 0Z', { w: 4.5, hi: 'M30 50C32 34 44 22 58 20C48 28 40 38 38 52Z', hiA: 0.85 })
    + `<ellipse cx="70" cy="66" rx="30" ry="27" fill="#fff" ${sw(4)}/><circle cx="74" cy="68" r="15" fill="${OL}"/><circle cx="74" cy="68" r="8" fill="#1a7fa8"/>
    <circle cx="80" cy="61" r="5" fill="#fff"/><circle cx="68" cy="74" r="2.4" fill="#fff" opacity=".8"/>
    <path d="M40 40L52 46M100 40L88 46" ${sw(4)}/><path d="M60 102q10 -6 20 0" fill="none" ${sw(3.5)}/>`);
}
// BALLOON: a white balloon ghost on a string, cheeks puffed
function balloon() {
  return svg(110, 160, `<path d="M55 104C50 120 62 130 54 146C50 152 56 158 58 156" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>
    ${shaded('M55 8C82 8 100 30 100 56C100 82 80 100 55 104C30 100 10 82 10 56C10 30 28 8 55 8Z', '#ffffff', '#c3c8ff', 'M78 0L120 0L120 120L60 120C88 90 92 40 78 0Z', { w: 4.5, hi: 'M24 44C26 30 36 20 48 18C38 26 32 34 30 46Z', hiA: 0.95 })}
    <path d="M47 104L63 104L58 112L52 112Z" fill="#ffffff" ${sw(3)}/>
    ${eye(42, 54, 6, 9)}${eye(68, 54, 6, 9)}${blush(30, 70, 8)}${blush(80, 70, 8)}<ellipse cx="55" cy="74" rx="7" ry="6" fill="${OL}"/>`);
}

/* ---------- the bosses ---------- */
// MR. MIDNIGHT: the showman of the dark. A towering ghost in a moon-banded top hat (raised: his face is open to the light),
// a high red collar, a tattered midnight cape, a purple waistcoat, sharp glowing eyes, a fanged grin, a long curled
// moustache and a pointed beard; a cane topped with a crescent moon in one glove, juggling balls in the other.
function midnight(raised = true) {
  const hy = raised ? 0 : 52, PURD = '#241640', PURK = '#120a22';
  const hem = (x0, x1, y0, n, d) => { let q = ''; for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, xm = x0 + (x1 - x0) * (t - 0.5 / n); q += `L${xm.toFixed(1)} ${y0 - d}L${x.toFixed(1)} ${y0 + (i % 2 ? 6 : 0)}`; } return q; };
  const cape = `M84 164L156 164C176 176 196 198 210 232L232 292${hem(232, 8, 292, 7, 26)}L30 232C44 198 64 176 84 164Z`;
  const lining = `M98 172L142 172C160 196 176 230 186 280${hem(186, 54, 280, 5, 20)}C64 230 80 196 98 172Z`;
  const glove = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-12 -2C-14 -14 -6 -20 0 -20C8 -20 14 -14 12 -2C12 8 6 14 0 14C-6 14 -12 8 -12 -2Z" fill="#fff" ${sw(3.5)}/><path d="M-6 -16L-6 -4M0 -18L0 -4M6 -16L6 -4" stroke="${OL}" stroke-width="1.6" stroke-linecap="round" opacity=".5"/><path d="M-13 10L13 10L11 20L-11 20Z" fill="#c81e3a" ${sw(3)}/></g>`;
  // a crescent opening to the upper right: the outer circle less a smaller one shifted that way
  const moon = (x, y, r, c = '#ffd23f') => {
    const ox = r * 0.5, oy = -r * 0.3, r2 = r * 0.8, d = Math.hypot(ox, oy), a = (r * r - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(r * r - a * a), ux = ox / d, uy = oy / d;
    const p1 = [x + a * ux - h * uy, y + a * uy + h * ux], p2 = [x + a * ux + h * uy, y + a * uy - h * ux], f = (p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2);
    return `<path d="M${f(p1)}A${r} ${r} 0 1 1 ${f(p2)}A${r2} ${r2} 0 1 0 ${f(p1)}Z" fill="${c}" ${sw(3)}/>`;
  };
  const eyeG = (x, y, k) => `<path d="M${x - k * 16} ${y - 10}C${x - k * 6} ${y - 6} ${x + k * 6} ${y - 2} ${x + k * 14} ${y + 2}C${x + k * 8} ${y + 12} ${x - k * 10} ${y + 10} ${x - k * 16} ${y - 10}Z" fill="#fff27a" ${sw(3.5)}/>
    <ellipse cx="${x + k * 1}" cy="${y + 2}" rx="3.2" ry="6.4" fill="#c81e3a"/><ellipse cx="${x + k * 1}" cy="${y + 2}" rx="1.4" ry="4.6" fill="${OL}"/><circle cx="${x - k * 6}" cy="${y - 3}" r="2" fill="#fff"/>`;
  const defs = `<radialGradient id="mmAura" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#b07ae0" stop-opacity=".55"/><stop offset=".6" stop-color="#6b2a7a" stop-opacity=".25"/><stop offset="1" stop-color="#6b2a7a" stop-opacity="0"/></radialGradient>
    <radialGradient id="mmEye" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient>`;
  return svg(240, 312, `<g transform="translate(0 12)"><ellipse cx="120" cy="170" rx="122" ry="138" fill="url(#mmAura)"/>
    ${shaded(cape, PURD, PURK, 'M120 150L250 150L250 300L150 300C168 250 150 200 120 150Z', { w: 4.5, hi: 'M60 206C48 230 40 254 36 276L46 270C50 250 56 228 66 210Z', hiC: '#6b2a7a', hiA: 0.9 })}
    ${shaded(lining, '#c81e3a', '#7a0f2a', 'M120 170L200 170L200 290L132 290C140 250 134 206 120 170Z', { w: 3.5 })}
    ${shaded('M108 236L132 236C140 254 132 270 140 286C130 296 120 288 116 296C112 280 100 268 108 236Z', '#e6e3ff', '#c3c8ff', 'M124 230L150 230L150 300L126 300C130 280 124 256 124 230Z', { w: 3.5 })}
    ${shaded('M92 164L148 164L142 238L120 258L98 238Z', '#6b2a7a', '#4a2a6e', 'M126 160L160 160L160 260L124 260C130 230 130 196 126 160Z', { w: 4, hi: 'M100 176L106 176L104 228L100 226Z', hiC: '#b07ae0', hiA: 0.7 })}
    <path d="M106 164L134 164L120 196Z" fill="#fff" ${sw(3)}/>
    ${[206, 222, 238].map(y => `<circle cx="120" cy="${y - 4}" r="4.2" fill="#ffd23f" ${sw(2.2)}/>`).join('')}
    <path d="M120 172L100 162L100 182Z" fill="#c81e3a" ${sw(3)}/><path d="M120 172L140 162L140 182Z" fill="#c81e3a" ${sw(3)}/><circle cx="120" cy="172" r="5" fill="#ff4d6d" ${sw(2.5)}/>
    ${shaded('M90 170L30 64L62 92L74 128Z', '#c81e3a', '#7a0f2a', 'M30 64L50 84L74 150L60 150Z', { w: 4 })}
    ${shaded('M150 170L210 64L178 92L166 128Z', '#c81e3a', '#7a0f2a', 'M210 64L190 84L166 150L180 150Z', { w: 4 })}
    <path d="M196 152L214 294" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M196 152L214 294" stroke="#d8d2b8" stroke-width="4.5" stroke-linecap="round"/><path d="M211 280L214 294" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>
    ${moon(194, 138, 17)}<circle cx="187" cy="130" r="3" fill="#fff" opacity=".8"/>
    <path d="M156 174C172 184 186 196 196 206" fill="none" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M156 174C172 184 186 196 196 206" fill="none" stroke="${PURD}" stroke-width="12" stroke-linecap="round"/>
    ${glove(198, 204, 125)}
    <path d="M84 176C66 176 54 168 44 152" fill="none" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M84 176C66 176 54 168 44 152" fill="none" stroke="${PURD}" stroke-width="12" stroke-linecap="round"/>
    ${glove(42, 146, -59)}
    <path d="M24 132C14 104 30 76 56 70" fill="none" stroke="#fff27a" stroke-width="2.4" stroke-dasharray="3 6" stroke-linecap="round" opacity=".8"/>
    <circle cx="24" cy="118" r="11" fill="#ff4d6d" ${sw(3.5)}/><circle cx="20" cy="114" r="3.4" fill="#fff" opacity=".75"/>
    <circle cx="36" cy="84" r="10" fill="#ffd23f" ${sw(3.5)}/><circle cx="32" cy="80" r="3" fill="#fff" opacity=".75"/>
    <circle cx="66" cy="62" r="9" fill="#7ee8ff" ${sw(3.5)}/><circle cx="63" cy="59" r="2.8" fill="#fff" opacity=".75"/>
    <path d="M110 160L130 160L120 186Z" fill="${OL}"/>
    ${shaded('M120 72C150 72 170 92 170 120C170 142 158 158 140 164C128 168 112 168 100 164C82 158 70 142 70 120C70 92 90 72 120 72Z', '#ffffff', '#c3c8ff', 'M150 64L184 64L184 172L136 172C156 140 160 100 150 64Z', { w: 4.5, hi: 'M86 104C88 90 98 80 110 78C100 86 94 94 92 106Z', hiA: 0.95 })}
    ${raised ? `<ellipse cx="96" cy="114" rx="22" ry="14" fill="url(#mmEye)"/><ellipse cx="144" cy="114" rx="22" ry="14" fill="url(#mmEye)"/>
      ${eyeG(98, 114, 1)}${eyeG(142, 114, -1)}
      <path d="M78 96L112 108M162 96L128 108" stroke="${OL}" stroke-width="7" stroke-linecap="round"/>
      <path d="M90 136C100 156 140 156 150 136C140 142 100 142 90 136Z" fill="${OL}" ${sw(3)}/>
      <path d="M94 138L98 146L102 140L106 149L110 141L114 150L118 141L122 150L126 141L130 150L134 141L138 149L142 140L146 146" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M108 150C114 154 126 154 132 150" fill="none" stroke="#c81e3a" stroke-width="3" stroke-linecap="round"/>`
    : `<path d="M74 110L166 110L166 124L74 124Z" fill="#8a91e0" opacity=".5"/><path d="M84 118L108 122M156 118L132 122" stroke="#fff27a" stroke-width="5" stroke-linecap="round"/>
      <path d="M90 136C100 156 140 156 150 136C140 142 100 142 90 136Z" fill="${OL}" ${sw(3)}/>
      <path d="M94 138L98 146L102 140L106 149L110 141L114 150L118 141L122 150L126 141L130 150L134 141L138 149L142 140L146 146" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>`}
    <path d="M120 132C108 126 94 128 84 136C78 138 70 134 68 126C66 120 72 116 76 120C72 124 76 130 82 128C92 120 108 118 120 126C132 118 148 120 158 128C164 130 168 124 164 120C168 116 174 120 172 126C170 134 162 138 156 136C146 128 132 126 120 132Z" fill="${OL}"/>
    <path d="M114 164L126 164L120 182Z" fill="${OL}"/>
    <g transform="translate(0 ${hy}) rotate(${raised ? -10 : 0} 120 66)">
      <path d="M66 58C66 52 174 52 174 58C174 66 66 66 66 58Z" fill="#2b2350" ${sw(4)}/><path d="M62 56L68 60M178 56L172 60" ${sw(4)}/>
      ${shaded('M90 -2C102 -6 138 -6 150 -2L144 58L96 58Z', '#2b2350', '#1a1028', 'M130 -10L160 -10L160 62L130 62Z', { w: 4, hi: 'M98 4L106 2L104 50L99 50Z', hiC: '#5b5fb5', hiA: 0.7 })}
      <path d="M94 36L146 36L145 52L95 52Z" fill="#6b2a7a" ${sw(3)}/><path d="M95 38L145 38" stroke="#b07ae0" stroke-width="2"/>
      ${moon(120, 44, 7)}
    </g>
    ${raised ? `<path d="M104 70C108 66 112 66 114 70M126 70C128 66 132 66 136 70" fill="none" stroke="#fff27a" stroke-width="2" stroke-linecap="round" opacity=".7"/>` : ''}</g>`, defs);
}
// THE MANOR: a crooked haunted house on wheels — three windows with ghost faces, the door a toothy mouth
function manor() {
  const win = (x, y, lit) => `<rect x="${x - 17}" y="${y - 17}" width="34" height="34" rx="3" fill="${lit ? '#fff27a' : '#241640'}" ${sw(4)}/>
    ${lit ? `<path d="M${x - 9} ${y + 12}C${x - 9} ${y - 10} ${x + 9} ${y - 10} ${x + 9} ${y + 12}Z" fill="#fff" ${sw(2.5)}/><circle cx="${x - 3}" cy="${y}" r="2.4" fill="${OL}"/><circle cx="${x + 4}" cy="${y}" r="2.4" fill="${OL}"/>`
      : `<path d="M${x} ${y - 16}V${y + 16}M${x - 16} ${y}H${x + 16}" ${sw(3)}/><rect x="${x - 14}" y="${y - 14}" width="12" height="12" fill="#ffd23f" opacity=".9"/>`}`;
  return svg(260, 270, `
    <path d="M196 30L196 88L216 88L216 30Z" fill="#6b2e1b" ${sw(4)}/><path d="M192 26L220 26L220 34L192 34Z" fill="#3a1a12" ${sw(3)}/>
    <path d="M204 22C200 10 212 4 208 -4" fill="none" stroke="#c3c8ff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    ${shaded('M30 100L230 100L224 236L36 236Z', '#6b2a7a', '#4a2a6e', 'M160 94L240 94L240 240L168 240Z', { w: 4.5 })}
    ${[118, 134, 150, 166, 182, 198, 214].map(y => `<path d="M34 ${y}L226 ${y}" stroke="#4a2a6e" stroke-width="2.4"/>`).join('')}
    ${shaded('M14 108L130 18L246 108L232 114L130 34L28 114Z', '#2b2350', '#1a1028', 'M130 10L260 10L260 120L130 120Z', { w: 4.5 })}
    <path d="M38 100L130 28L222 100Z" fill="#3d3a7a" ${sw(4)}/><path d="M70 82L130 36L190 82" fill="none" stroke="#2b2350" stroke-width="3"/>
    ${win(130, 66, true)}${win(76, 136, true)}${win(184, 136, false)}
    <path d="M104 160L156 160L156 236L104 236Z" fill="#1a1028" ${sw(4)}/>
    <path d="M108 186C116 176 144 176 152 186L152 212C144 220 116 220 108 212Z" fill="#7a0f2a" ${sw(3)}/>
    <path d="M108 186L114 196L120 186L126 196L132 186L138 196L144 186L150 196L152 186Z" fill="#fff" ${sw(2)}/><path d="M108 212L114 202L120 212L126 202L132 212L138 202L144 212L150 202L152 212Z" fill="#fff" ${sw(2)}/>
    <path d="M58 170C64 160 76 160 80 170M180 170C186 160 198 160 202 170" fill="none" ${sw(3)}/>
    ${[62, 198].map(x => `<circle cx="${x}" cy="244" r="22" fill="#2b2350" ${sw(4.5)}/><circle cx="${x}" cy="244" r="12" fill="#9aa0b5" ${sw(3)}/>${[0, 1, 2, 3].map(k => `<path d="M${x} 244L${x + Math.cos(k * 1.57 + 0.4) * 20} ${244 + Math.sin(k * 1.57 + 0.4) * 20}" stroke="${OL}" stroke-width="3"/>`).join('')}<circle cx="${x}" cy="244" r="4" fill="#ffd23f" ${sw(2)}/>`).join('')}
    <path d="M0 266L260 266" stroke="${OL}" stroke-width="7" stroke-linecap="round"/>`);
}

/* ---------- the items ---------- */
function battery() {
  return svg(70, 110, `<rect x="24" y="4" width="22" height="12" rx="3" fill="#9aa0b5" ${sw(3.5)}/>
    ${shaded('M14 14L56 14C60 14 62 16 62 20L62 98C62 102 60 104 56 104L14 104C10 104 8 102 8 98L8 20C8 16 10 14 14 14Z', '#ffd23f', '#f29b1d', 'M44 10L70 10L70 110L44 110Z', { w: 4, hi: 'M16 22L24 22L24 92L16 92Z', hiA: 0.5 })}
    <path d="M40 28L24 62L36 62L30 90L48 52L36 52Z" fill="#fff" ${sw(3)}/>`);
}
function candyApple() {
  return svg(90, 120, `<path d="M45 40L45 4" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M45 40L45 4" stroke="#e8c07a" stroke-width="4.5" stroke-linecap="round"/>
    ${shaded('M45 34C56 26 80 28 82 56C84 86 64 106 45 104C26 106 6 86 8 56C10 28 34 26 45 34Z', '#ff4d6d', '#c81e3a', 'M58 20L100 20L100 120L52 120C70 90 70 50 58 20Z', { w: 4.5, hi: 'M20 52C22 42 30 36 38 36C32 42 28 48 26 58Z', hiA: 0.95 })}
    <path d="M14 86C30 100 60 102 78 86L80 96C60 112 30 112 12 96Z" fill="#c81e3a" ${sw(3)} opacity=".9"/>`);
}
function cottonCandy() {
  const puff = 'M46 10C56 4 70 8 72 18C84 18 90 30 84 40C92 48 86 62 74 62C70 72 56 76 48 70C38 76 24 72 22 62C10 60 6 46 14 40C8 30 16 18 28 18C30 10 38 8 46 10Z';
  return svg(92, 120, `<path d="M46 66L46 114" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M46 66L46 114" stroke="#d8d2b8" stroke-width="4.5" stroke-linecap="round"/>
    ${shaded(puff, '#ffb3c7', '#ff7aa8', 'M60 30C76 36 88 34 100 26L100 90L0 90L0 60C26 60 46 46 60 30Z', { w: 4, hi: 'M24 32C26 24 34 18 42 18C36 22 30 28 28 36Z', hiA: 0.95 })}
    <path d="M30 40C38 34 46 36 52 42M50 24C58 22 64 26 66 32" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`);
}
function ticket() {
  return svg(120, 70, `<g transform="rotate(-8 60 35)">
    <path d="M10 14L110 14L110 26C104 26 104 44 110 44L110 56L10 56L10 44C16 44 16 26 10 26Z" fill="#ffb3c7" ${sw(3.5)}/>
    <path d="M30 18L30 52" stroke="${OL}" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M58 24L62 32L71 32L64 38L67 46L58 41L49 46L52 38L45 32L54 32Z" fill="#ff4d6d" ${sw(2)}/>
    <path d="M78 28L100 28M78 36L96 36M78 44L100 44" stroke="#b63a8c" stroke-width="3" stroke-linecap="round"/></g>`);
}
function flashlight() {
  return svg(130, 60, `<g transform="rotate(-14 65 30)"><rect x="8" y="20" width="70" height="24" rx="8" fill="#9aa0b5" ${sw(3.5)}/><rect x="16" y="24" width="52" height="5" rx="2" fill="#fff" opacity=".6"/>
    <rect x="30" y="20" width="10" height="24" fill="#ff4d6d" ${sw(2.5)}/><path d="M76 14L104 8L104 56L76 50Z" fill="#c3c8ff" ${sw(3.5)}/><path d="M100 10L100 54" stroke="#fff27a" stroke-width="7"/><path d="M104 8L104 56" stroke="${OL}" stroke-width="3.5"/></g>`);
}
// a broken rail with the gap (for "jump the gaps")
function gap() {
  const tie = x => `<rect x="${x}" y="58" width="10" height="16" fill="#6b2e1b" ${sw(2.5)}/>`;
  return svg(160, 90, `${[6, 30, 54, 96, 120, 144].map(tie).join('')}
    <path d="M0 56L62 56L70 66" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M0 56L62 56L70 66" fill="none" stroke="#c3c8ff" stroke-width="5" stroke-linecap="round"/>
    <path d="M160 56L98 56L90 64" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M160 56L98 56L90 64" fill="none" stroke="#c3c8ff" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 40C50 6 110 6 130 40" fill="none" stroke="#ff4d6d" stroke-width="5" stroke-dasharray="9 7" stroke-linecap="round"/><path d="M122 30L132 42L118 44Z" fill="#ff4d6d"/>
    <path d="M74 80L80 70L86 80" fill="#ffd23f" ${sw(2.5)}/>`);
}
// the fork: two tracks part, an arrow up and down
function fork() {
  return svg(160, 100, `<path d="M6 54L60 54C90 54 100 22 150 22M60 54C90 54 100 86 150 86" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/>
    <path d="M6 54L60 54C90 54 100 22 150 22M60 54C90 54 100 86 150 86" fill="none" stroke="#c3c8ff" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 22L40 6L50 22Z" fill="#ffd23f" ${sw(3)}/><path d="M30 80L40 96L50 80Z" fill="#ffd23f" ${sw(3)}/>`);
}

/* a lever (ball top) and a button, as drawn on the "how to play" diagram */
function lever() {
  return svg(100, 130, `<ellipse cx="50" cy="112" rx="40" ry="12" fill="#1a1530" ${sw(3)}/><ellipse cx="50" cy="108" rx="22" ry="7" fill="#3a3560" ${sw(2.5)}/>
    <rect x="45" y="52" width="10" height="56" fill="#c8ccdc" ${sw(3)}/><rect x="47" y="54" width="3" height="52" fill="#fff" opacity=".7"/>
    ${shaded('M50 12C66 12 76 24 76 38C76 52 66 62 50 62C34 62 24 52 24 38C24 24 34 12 50 12Z', '#ff3b5c', '#c81e3a', 'M56 0L90 0L90 70L40 70Z', { hi: 'M32 32C34 24 40 18 48 18C42 22 38 28 38 34Z', hiA: 0.9 })}`);
}
function button(c, c2) {
  return svg(100, 70, `<ellipse cx="50" cy="44" rx="44" ry="20" fill="#1a1530" ${sw(3)}/><path d="M14 36V42C14 52 30 60 50 60C70 60 86 52 86 42V36" fill="${c2}" ${sw(3)}/><ellipse cx="50" cy="34" rx="36" ry="16" fill="${c}" ${sw(3)}/><ellipse cx="42" cy="30" rx="16" ry="6" fill="#fff" opacity=".55"/>`);
}

window.GHOST_ART = { OL, lumi, ride, rideBox, cart, sheety, popcorn, imp, peekaboo, balloon, midnight, manor, battery, candyApple, cottonCandy, ticket, flashlight, gap, fork, lever, button };
})();
