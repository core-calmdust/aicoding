/* METEOR SURF — the printed illustrations of the cabinet (SVG strings, turned into pictures by cabinet.js): Nova the
   meteor-wave surfer and her board, Tsubu the little star, Pururu the space jelly, Gorogoro the grumpy rock, Don
   Glutton the black-hole whale, the star shards and the hoop. One print style with the other BITBOX cabinets: an ink
   outline, one shade tone clipped inside each shape, a highlight. claude/bitbox-meteor-spec.md §8. */
(function () {
'use strict';
const OL = '#1a1030';
const sw = w => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
// a shape with its shade (shadeD, clipped inside) and a highlight, outlined in ink
function sh(d, fill, shade, shadeD, o = {}) {
  const id = 'm' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${o.hi ? `<path d="${o.hi}" fill="${o.hiC || '#fff'}" opacity="${o.hiA || 0.55}"/>` : ''}${o.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(o.w || 4)}/>`;
}
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;
const limb = (d, w, col, shd) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>${shd ? `<path d="${d}" fill="none" stroke="${shd}" stroke-width="${w * 0.35}" stroke-linecap="round" transform="translate(2 2)" opacity=".8"/>` : ''}`;
// an anime eye: dark rim, a cyan iris going deep at the bottom, two catch-lights, lashes on top (s: size)
const eye = (x, y, s = 1, col = '#3fd6e6', deep = '#1a6a9a') => `<ellipse cx="${x}" cy="${y}" rx="${6.5 * s}" ry="${9.5 * s}" fill="${OL}"/><ellipse cx="${x}" cy="${y + 1.5 * s}" rx="${5 * s}" ry="${7.5 * s}" fill="${col}"/><ellipse cx="${x}" cy="${y + 4 * s}" rx="${4 * s}" ry="${4 * s}" fill="${deep}" opacity=".7"/><ellipse cx="${x}" cy="${y + 2 * s}" rx="${2.4 * s}" ry="${3.4 * s}" fill="${OL}" opacity=".8"/><ellipse cx="${x + 2 * s}" cy="${y - 3.4 * s}" rx="${2.6 * s}" ry="${3.2 * s}" fill="#fff"/><circle cx="${x - 2.4 * s}" cy="${y + 4.6 * s}" r="${1.3 * s}" fill="#fff"/><path d="M${x - 8 * s} ${y - 7 * s}q${8 * s} ${-7 * s} ${17 * s} ${-1 * s}" fill="none" ${sw(3.2 * s)}/>`;
const star = (cx, cy, r1, r0, n = 5, rot = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const a = rot + i * Math.PI / n, r = i % 2 ? r0 : r1; return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`; }).join('') + 'z';
// a soft rounded star (Tsubu's body): the corners bulge
const softStar = (cx, cy, r1, r0) => { let d = ''; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5, b = a + Math.PI / 5, c = a + Math.PI * 2 / 5; const p = (aa, r) => `${(cx + Math.cos(aa) * r).toFixed(1)} ${(cy + Math.sin(aa) * r).toFixed(1)}`; d += (i ? 'Q' : 'M' + p(a - 0.18, r1 * 0.92) + 'Q') + `${p(a, r1 * 1.08)} ${p(a + 0.18, r1 * 0.92)}Q${p(b, r0 * 0.92)} ${p(c - 0.18, r1 * 0.92)}`; } return d + 'z'; };
const twinkle = (x, y, r, col = '#fff') => `<path d="M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}z" fill="${col}"/>`;
const SKIN = '#ffdcc8', SKINS = '#f0a898', HAIR = '#ff6fb5', HAIRS = '#c03a8c', HAIRL = '#ffc0e0', SUIT = '#2a3478', SUITS = '#161c48', PINK = '#ff4d8d', PINKS = '#c0205a', CYAN = '#36e0ff', WH = '#ffffff', WHS = '#b8c0e8';

/* ---------- Nova's comet hair: a long tail from the back of her head, pink to violet to cyan, with sparkles ---------- */
function tail(x0, y0, pts, w0, id) {
  // pts: the tail's spine, from the head outwards; it tapers to a point
  const P = [[x0, y0], ...pts], n = P.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = w0 * (1 - i / (n - 1)) ** 0.8 * (i ? 1 : 0.9);
    L.push([P[i][0] - dy / l * w, P[i][1] + dx / l * w]); R.push([P[i][0] + dy / l * w, P[i][1] - dx / l * w]);
  }
  const line = A => A.map((p, i) => (i ? 'L' : '') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const d = 'M' + line(L) + 'L' + line(R.slice().reverse()) + 'z';
  const e = P[n - 1];
  const defs = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x0}" y1="${y0}" x2="${e[0]}" y2="${e[1]}"><stop offset="0" stop-color="${HAIR}"/><stop offset=".45" stop-color="#b98cff"/><stop offset=".8" stop-color="#7ef6ff"/><stop offset="1" stop-color="#ffffff"/></linearGradient>`;
  const mid = P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const body = `<path d="${d}" fill="url(#${id})" ${sw(4)}/><path d="${mid}" fill="none" stroke="#fff" stroke-width="${w0 * 0.35}" stroke-linecap="round" opacity=".35"/>`
    + P.slice(2).map((p, i) => i % 2 ? '' : twinkle(p[0] + (i % 4 ? 10 : -12), p[1] + (i % 4 ? -12 : 14), 5 + (i % 3) * 2)).join('');
  return { defs, body };
}

/* ---------- Nova: pink hair with a comet tail, a navy suit with pink panels, white gloves and boots lit cyan ----------
   pose 'surf': riding the board to the right, knees bent, arms out; 'grab': in the air, crouched, a hand on the rail */
function nova(pose) {
  const grab = pose === 'grab';
  const T = grab ? tail(124, 60, [[100, 44], [76, 40], [54, 50], [32, 58], [10, 54], [-14, 60]], 26, 'nvT' + pose)
    : tail(120, 56, [[96, 38], [72, 30], [50, 36], [28, 44], [6, 40], [-16, 44]], 26, 'nvT' + pose);
  // the board
  const board = grab
    ? `<g transform="rotate(-20 150 210)">${boardSvg(150, 214, 1)}</g>`
    : `<g transform="rotate(-6 150 222)">${boardSvg(150, 226, 1)}</g>`;
  // legs (navy, a pink knee pad) and the white boots on the board
  const legs = grab
    ? limb('M126 150q-22 14 -10 40', 17, SUIT, SUITS) + limb('M140 150q26 4 22 36', 17, SUIT, SUITS)
    : limb('M118 152q-22 18 -18 50', 17, SUIT, SUITS) + limb('M136 150q30 10 32 46', 17, SUIT, SUITS);
  const pads = grab ? `<circle cx="113" cy="166" r="7" fill="${PINK}" ${sw(3)}/><circle cx="160" cy="158" r="7" fill="${PINK}" ${sw(3)}/>`
    : `<circle cx="104" cy="172" r="7" fill="${PINK}" ${sw(3)}/><circle cx="164" cy="166" r="7" fill="${PINK}" ${sw(3)}/>`;
  const boot = (x, y, r) => `<g transform="rotate(${r} ${x} ${y})">${sh(`M${x - 14} ${y - 12}q12 -6 22 2l8 12q-16 8 -34 2z`, WH, WHS, `M${x - 20} ${y + 2}h40v10h-40z`)}<path d="M${x - 12} ${y + 3}h24" stroke="${CYAN}" stroke-width="4" stroke-linecap="round"/></g>`;
  const boots = grab ? boot(118, 194, -20) + boot(162, 188, -20) : boot(100, 206, -6) + boot(170, 200, -6);
  // the torso, leaning forward, a pink side panel and a white collar
  const torso = grab
    ? sh('M112 150q-6 -30 14 -52q22 -8 34 8q6 26 -10 48q-20 10 -38 -4z', SUIT, SUITS, 'M140 90h40v80h-40z', { extra: `<path d="M118 112q14 6 22 34l10 -2q-6 -28 -18 -40z" fill="${PINK}"/><path d="M128 96q-8 30 2 58" fill="none" stroke="${CYAN}" stroke-width="3"/>`, hi: 'M122 108q8 -10 18 -10q-10 6 -14 18z' })
    : sh('M110 152q-4 -34 18 -56q22 -6 32 12q2 26 -12 46q-20 10 -38 -2z', SUIT, SUITS, 'M142 90h40v80h-40z', { extra: `<path d="M116 116q14 4 24 32l10 -2q-6 -28 -18 -42z" fill="${PINK}"/><path d="M128 94q-10 30 -2 60" fill="none" stroke="${CYAN}" stroke-width="3"/>`, hi: 'M122 108q8 -12 20 -12q-12 6 -16 20z' });
  const belt = grab ? `<path d="M114 146q20 8 38 0" fill="none" stroke="${PINK}" stroke-width="7" stroke-linecap="round"/>` : `<path d="M112 146q20 8 38 0" fill="none" stroke="${PINK}" stroke-width="7" stroke-linecap="round"/>`;
  // arms: white gloves
  const arms = grab
    ? limb('M150 104q22 8 20 36q0 22 2 46', 13, SUIT, SUITS) + `<circle cx="172" cy="190" r="10" fill="${WH}" ${sw(4)}/>` + limb('M128 104q-26 -6 -44 -30', 13, SUIT, SUITS) + `<circle cx="82" cy="72" r="10" fill="${WH}" ${sw(4)}/><path d="M76 66l-8 -8M84 62l-2 -10" ${sw(3)}/>`
    : limb('M150 106q26 2 46 -8', 13, SUIT, SUITS) + `<circle cx="198" cy="96" r="10" fill="${WH}" ${sw(4)}/>` + limb('M126 108q-26 6 -50 -4', 13, SUIT, SUITS) + `<circle cx="74" cy="104" r="10" fill="${WH}" ${sw(4)}/>`;
  const cuffs = grab ? `<path d="M164 176h16M90 80l-10 -8" stroke="${CYAN}" stroke-width="4" stroke-linecap="round"/>` : `<path d="M186 94l2 10M84 100l-2 10" stroke="${CYAN}" stroke-width="4" stroke-linecap="round"/>`;
  // the head: hx, hy its middle; looking right
  const hx = grab ? 150 : 152, hy = grab ? 72 : 66;
  const head = `
    ${sh(`M${hx - 34} ${hy + 6}q-10 -30 10 -44q-8 26 6 40q-4 14 -16 4z`, HAIR, HAIRS, `M${hx - 40} ${hy}h14v30h-14z`)}
    ${sh(`M${hx - 30} ${hy - 4}q-2 -34 32 -36q34 2 32 34q2 24 -16 34q-16 6 -32 -2q-18 -10 -16 -30z`, HAIR, HAIRS, `M${hx - 40} ${hy - 2}q20 20 40 46h-50z`)}
    ${sh(`M${hx - 18} ${hy + 2}q0 -22 24 -24q24 2 24 24q0 24 -24 26q-24 -2 -24 -26z`, SKIN, SKINS, `M${hx - 30} ${hy + 14}q30 16 60 0v30h-60z`)}
    ${eye(hx + 14, hy + 6, 1.05)}${eye(hx - 5, hy + 7, 0.86)}
    
    <ellipse cx="${hx + 22}" cy="${hy + 20}" rx="6" ry="3.4" fill="#ff8aa8" opacity=".8"/><ellipse cx="${hx - 9}" cy="${hy + 20}" rx="5" ry="3" fill="#ff8aa8" opacity=".7"/>
    <path d="M${hx + 2} ${hy + 24}q7 7 14 -1" fill="#c03050" ${sw(2.5)}/>
    ${sh(`M${hx - 26} ${hy + 4}q-2 -36 36 -34q32 2 32 32l-7 -5l-3 11l-9 -14l-7 12l-7 -15l-9 13l-6 -13l-10 12l-5 -9z`, HAIR, HAIRS, `M${hx - 30} ${hy - 6}h70v14h-70z`, { hi: `M${hx - 8} ${hy - 24}q14 -6 30 -2q-16 2 -28 8z`, hiC: HAIRL, hiA: 0.9 })}
    ${sh(`M${hx - 28} ${hy - 2}q-6 22 6 38q6 -10 4 -20q4 -10 -10 -18z`, HAIR, HAIRS, `M${hx - 30} ${hy + 14}h20v30h-20z`)}
    <g transform="translate(${hx + 18} ${hy - 26}) rotate(18)">${sh(star(0, 0, 11, 5), '#ffe14d', '#f0a020', 'M0 0h14v14h-14z', { w: 3 })}</g>
    <path d="M${hx - 24} ${hy - 10}q-10 -2 -16 -10" fill="none" stroke="${CYAN}" stroke-width="3" stroke-linecap="round"/>`;
  return svg(300, 260, `<g transform="translate(34 6)">${T.body}${board}${legs}${pads}${boots}${torso}${belt}${arms}${cuffs}${head}</g>`, T.defs);
}
// the board: white, a glowing cyan core stripe, a pink nose, a thruster lamp on the tail. (x, y): its middle; k: size
function boardSvg(x, y, k = 1) {
  const L = 92 * k, H = 12 * k, f = n => n.toFixed(1);
  const d = `M${f(x - L)} ${f(y)}Q${f(x - L)} ${f(y - H)} ${f(x - L + 20 * k)} ${f(y - H)}L${f(x + L * 0.55)} ${f(y - H)}Q${f(x + L)} ${f(y - H)} ${f(x + L + 12 * k)} ${f(y)}Q${f(x + L * 0.9)} ${f(y + H)} ${f(x + L * 0.5)} ${f(y + H)}L${f(x - L + 20 * k)} ${f(y + H)}Q${f(x - L)} ${f(y + H)} ${f(x - L)} ${f(y)}z`;
  return `<ellipse cx="${f(x)}" cy="${f(y + H * 2.2)}" rx="${f(L * 0.85)}" ry="${f(H * 0.45)}" fill="#7ef6ff" opacity=".35"/>` + sh(d, WH, WHS, `M${f(x - L - 20)} ${f(y + H * 0.3)}h${f(L * 2.5)}v${f(H * 2)}h${f(-L * 2.5)}z`, {
    extra: `<path d="M${f(x + L * 0.8)} ${f(y - H - 4)}h${f(L)}v${f(H * 2 + 8)}h${f(-L)}z" fill="${PINK}"/><path d="M${f(x + L * 0.8)} ${f(y - H - 4)}q${f(-6 * k)} ${f(H + 4)} 0 ${f(H * 2 + 8)}" fill="none" ${sw(2.5)}/>`
      + `<path d="M${f(x - L * 0.78)} ${f(y - H * 0.15)}H${f(x + L * 0.5)}" stroke="${CYAN}" stroke-width="${f(5 * k)}" stroke-linecap="round"/><path d="M${f(x - L * 0.78)} ${f(y - H * 0.15)}H${f(x + L * 0.5)}" stroke="#fff" stroke-width="${f(1.6 * k)}" stroke-linecap="round"/>`,
    hi: `M${f(x - L * 0.7)} ${f(y - H * 0.85)}h${f(L * 1.2)}v${f(2.5 * k)}h${f(-L * 1.2)}z`, hiA: 0.9 })
    + `<circle cx="${f(x - L + 1)}" cy="${f(y)}" r="${f(5.5 * k)}" fill="#ffb347" ${sw(3)}/><circle cx="${f(x - L + 1)}" cy="${f(y)}" r="${f(2.2 * k)}" fill="#fff"/>`;
}
function board() { return svg(220, 56, boardSvg(104, 22, 1)); }

/* ---------- Tsubu: a chubby yellow star with a happy face ---------- */
function tsubu(wink) {
  const d = softStar(60, 62, 52, 26);
  return svg(120, 120, `${sh(d, '#ffe14d', '#f0a020', 'M60 62l80 0v80h-80z', { hi: softStar(54, 54, 28, 14), hiC: '#fff6b0', hiA: 0.7 })}
    ${wink ? `<path d="M44 60q6 -6 12 0" fill="none" ${sw(4)}/>` : `<ellipse cx="50" cy="60" rx="4.5" ry="6.5" fill="#3a2010"/><circle cx="51.5" cy="57.5" r="1.8" fill="#fff"/>`}
    <ellipse cx="70" cy="60" rx="4.5" ry="6.5" fill="#3a2010"/><circle cx="71.5" cy="57.5" r="1.8" fill="#fff"/>
    <ellipse cx="42" cy="72" rx="6" ry="3.5" fill="#ff8a70" opacity=".85"/><ellipse cx="78" cy="72" rx="6" ry="3.5" fill="#ff8a70" opacity=".85"/>
    <path d="M54 70q6 7 12 0" fill="#c03050" ${sw(3)}/>`);
}

/* ---------- Pururu: a violet space jelly, a frilled rim glowing cyan, tentacles waving ---------- */
function jelly() {
  const tent = [[44, 0.0], [60, 1.2], [76, 2.1], [92, 0.6], [108, 1.7]].map(([x, p], i) => { const d = `M${x} 92q${Math.sin(p) * 14} 22 0 40q${-Math.sin(p + 1) * 14} 18 ${(i - 2) * 4} 34`; return `<path d="${d}" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#7ef6ff" stroke-width="5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`; }).join('');
  let frill = 'M18 84'; for (let i = 0; i < 6; i++) frill += `q9.7 24 19.3 0`; frill += 'q-58 -12 -116 0z';
  return svg(152, 178, `<ellipse cx="76" cy="80" rx="72" ry="58" fill="#b47cff" opacity=".18"/>${tent}
    ${sh('M20 88q-2 -70 56 -72q58 2 56 72q-56 10 -112 0z', '#b47cff', '#6a3ad0', 'M20 70q56 30 116 0v30h-116z', { hi: 'M38 46q16 -22 40 -22q-22 8 -32 30z', hiC: '#e6d0ff', hiA: 0.9, extra: '<circle cx="104" cy="38" r="6" fill="#e6d0ff" opacity=".7"/><circle cx="116" cy="54" r="3.5" fill="#e6d0ff" opacity=".7"/>' })}
    <ellipse cx="62" cy="62" rx="5" ry="7" fill="#3a2010"/><circle cx="63.6" cy="59.4" r="2" fill="#fff"/><ellipse cx="90" cy="62" rx="5" ry="7" fill="#3a2010"/><circle cx="91.6" cy="59.4" r="2" fill="#fff"/>
    <ellipse cx="52" cy="74" rx="7" ry="3.6" fill="#ff7ad0" opacity=".85"/><ellipse cx="100" cy="74" rx="7" ry="3.6" fill="#ff7ad0" opacity=".85"/>
    <path d="M70 72q6 6 12 0" fill="none" ${sw(3)}/>
    ${sh(frill, '#7ef6ff', '#2aa8d0', 'M10 92h140v20h-140z', { hi: 'M18 84q58 -10 116 0v3q-58 -8 -116 0z', hiA: 0.9 })}`);
}

/* ---------- Gorogoro: a grumpy space rock, craters, a heavy brow, a crack of embers ---------- */
function rock() {
  const d = 'M18 74q-6 -38 26 -56q30 -14 58 -4q30 12 34 44q4 34 -22 50q-30 16 -62 6q-30 -10 -34 -40z';
  return svg(150, 140, `${sh(d, '#a07a68', '#5a3a40', 'M10 80q60 40 140 -10v80h-140z', { hi: 'M40 30q20 -14 44 -12q-22 6 -38 22z', hiC: '#d8b49a', hiA: 0.9,
    extra: `<ellipse cx="40" cy="50" rx="10" ry="7" fill="#6a4a4a"/><ellipse cx="41" cy="48" rx="7" ry="4" fill="#8a6050"/><ellipse cx="112" cy="94" rx="12" ry="8" fill="#6a4a4a"/><ellipse cx="113" cy="92" rx="9" ry="5" fill="#8a6050"/><ellipse cx="104" cy="34" rx="6" ry="4" fill="#6a4a4a"/>` })}
    <path d="M30 98l14 -6l6 8l12 -4" fill="none" stroke="#601a00" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 98l14 -6l6 8l12 -4" fill="none" stroke="#ff8a3a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 98l14 -6l6 8l12 -4" fill="none" stroke="#ffd27a" stroke-width="1.5" stroke-linecap="round"/>
    <ellipse cx="62" cy="66" rx="9" ry="10" fill="#fff" ${sw(3)}/><ellipse cx="94" cy="66" rx="9" ry="10" fill="#fff" ${sw(3)}/>
    <circle cx="64" cy="69" r="4.5" fill="${OL}"/><circle cx="92" cy="69" r="4.5" fill="${OL}"/><circle cx="65.4" cy="67.4" r="1.4" fill="#fff"/><circle cx="93.4" cy="67.4" r="1.4" fill="#fff"/>
    <path d="M48 52q14 -2 24 10M108 52q-14 -2 -24 10" fill="none" stroke="#3a2028" stroke-width="8" stroke-linecap="round"/>
    <path d="M70 92q8 -6 16 0" fill="none" ${sw(3.5)}/>`);
}

/* ---------- Don Glutton: a round black-hole whale, a sky of stars for a body, a mouth that is a whirlpool, gold eyes,
   buck teeth and a polka-dot bib — he eats the wishing stars ---------- */
function glutton(happy) {
  const body = 'M30 150q-14 -90 76 -122q84 -24 128 40q30 52 2 108q-30 50 -110 44q-76 -8 -96 -70z';
  let stars = ''; let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const x = 30 + r() * 220, y = 24 + r() * 200, k = r(); stars += k > 0.85 ? twinkle(x, y, 4 + r() * 3, '#fff6c0') : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8 + k * 1.6).toFixed(1)}" fill="#fff6c0" opacity="${(0.5 + k * 0.5).toFixed(2)}"/>`; }
  const defs = `<radialGradient id="glSw" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#05010a"/><stop offset=".35" stop-color="#3a0a6a"/><stop offset=".7" stop-color="#c05aff"/><stop offset="1" stop-color="#ffb0ff"/></radialGradient>`;
  let swirl = ''; for (let k = 0; k < 4; k++) { let d = ''; for (let a = 0; a < 7; a += 0.25) { const rr = 4 + a * 5.2, x = 186 + Math.cos(a + k * 1.57) * rr, y = 150 + Math.sin(a + k * 1.57) * rr * 0.7; d += (a ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } swirl += `<path d="${d}" fill="none" stroke="#ffd0ff" stroke-width="2.2" opacity=".75"/>`; }
  return svg(290, 260, `
    ${sh('M40 160q-30 -6 -36 -40q20 6 34 -8q-4 30 10 40z', '#2c1466', '#140838', 'M0 130h40v40h-40z')}
    ${sh(body, '#2c1466', '#140838', 'M20 150q120 90 260 -20v140h-260z', { extra: stars + '<path d="M60 70q40 -40 100 -44" fill="none" stroke="#5a3aa8" stroke-width="10" stroke-linecap="round" opacity=".8"/>', w: 5 })}
    ${sh('M70 196q50 30 120 20q-30 30 -80 18q-30 -10 -40 -38z', '#6a4ab8', '#3a2478', 'M60 220h140v30h-140z')}
    ${sh('M130 54q-10 -26 6 -40q10 20 -6 40z', '#6a4ab8', '#3a2478', 'M134 30h10v30h-10z')}
    <ellipse cx="186" cy="150" rx="${happy ? 50 : 44}" ry="${happy ? 40 : 34}" fill="#ff5ad8" ${sw(5)}/>
    <ellipse cx="186" cy="150" rx="${happy ? 40 : 35}" ry="${happy ? 31 : 26}" fill="url(#glSw)"/>${swirl}
    <circle cx="186" cy="150" r="7" fill="#05010a"/>
    ${sh('M170 116h12v16q-6 4 -12 0z', '#fff', '#c8d0f0', 'M176 116h8v20h-8z', { w: 3 })}${sh('M184 116h12v16q-6 4 -12 0z', '#fff', '#c8d0f0', 'M190 116h8v20h-8z', { w: 3 })}
    ${sh('M106 210q40 18 64 4l10 22q-40 18 -82 -4z', '#ffffff', '#c0c8f0', 'M100 228h90v20h-90z', { extra: '<circle cx="118" cy="222" r="4" fill="#ff6fb5"/><circle cx="138" cy="230" r="4" fill="#ff6fb5"/><circle cx="158" cy="226" r="4" fill="#ff6fb5"/><circle cx="128" cy="236" r="3" fill="#ff6fb5"/>', w: 3.5 })}
    ${sh(ell(150, 92, 22, 24), '#fff', '#d0d8ff', 'M130 104h50v20h-50z')}${sh(ell(206, 84, 20, 22), '#fff', '#d0d8ff', 'M186 96h50v20h-50z')}
    <circle cx="156" cy="96" r="12" fill="#ffcf3a" ${sw(3)}/><circle cx="210" cy="88" r="11" fill="#ffcf3a" ${sw(3)}/><circle cx="157" cy="97" r="6" fill="#1a0830"/><circle cx="211" cy="89" r="5.5" fill="#1a0830"/>
    <circle cx="160" cy="92" r="3" fill="#fff"/><circle cx="214" cy="84" r="2.6" fill="#fff"/>
    <path d="M126 62q16 -12 40 4M188 58q18 -10 38 6" fill="none" stroke="#05010f" stroke-width="9" stroke-linecap="round"/>
    ${sh('M244 120q24 -6 36 -26q4 24 -14 44z', '#2c1466', '#140838', 'M260 110h30v40h-30z')}`, defs);
}

/* ---------- the pick-ups: a star shard (three colours), the hoop of light, a wishing star ---------- */
function shard(col, dk) { return svg(64, 80, `${sh('M32 4l22 30l-22 42l-22 -42z', col, dk, 'M32 0h30v80h-30z', { hi: 'M32 10l10 22h-18z', hiA: 0.8 })}<path d="M10 34h44M32 4v72" fill="none" ${sw(2)} opacity=".5"/>`); }
function hoop() {
  return svg(140, 140, `<circle cx="70" cy="70" r="58" fill="none" stroke="${OL}" stroke-width="18"/><circle cx="70" cy="70" r="58" fill="none" stroke="#7ef6ff" stroke-width="11"/><circle cx="70" cy="70" r="58" fill="none" stroke="#fff" stroke-width="3.5"/>
    ${[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * Math.PI * 2; return twinkle(70 + Math.cos(a) * 58, 70 + Math.sin(a) * 58, 8); }).join('')}`);
}
function wish() { return svg(60, 60, `${sh(star(30, 30, 26, 11), '#fff6a8', '#f0c040', 'M30 30h30v30h-30z', { w: 3.5, hi: star(26, 24, 10, 4), hiA: 0.9 })}`); }
// a ringed planet (the side art, the cards' corners)
function planet(c1, c2, ring) {
  return svg(200, 140, `<path d="M8 86q92 -40 184 -32" fill="none" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M8 86q92 -40 184 -32" fill="none" stroke="${ring}" stroke-width="7" stroke-linecap="round"/>
    ${sh(ell(100, 70, 52, 52), c1, c2, 'M40 80q60 40 120 -20v80h-120z', { hi: 'M66 40q18 -16 40 -14q-20 6 -32 22z', hiA: 0.5, extra: `<path d="M50 60q50 10 100 -6M52 86q50 8 96 -6" fill="none" stroke="${c2}" stroke-width="5" opacity=".5"/>` })}
    <path d="M30 96q70 2 152 -38" fill="none" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M30 96q70 2 152 -38" fill="none" stroke="${ring}" stroke-width="7" stroke-linecap="round"/>`);
}

window.METEOR_ART = { OL, nova, board, tsubu, jelly, rock, glutton, shard, hoop, wish, planet };
})();
