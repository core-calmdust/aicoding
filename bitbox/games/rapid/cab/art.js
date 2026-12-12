/* RAPID RAFTERS — the printed illustrations of the cabinet (SVG strings, turned into pictures by cabinet.js): Rio the
   river guide, Kiki her parrot, the raft, the river's creatures, the two bosses and the golden idol. One print style
   with the other BITBOX cabinets: an ink outline, one shade tone clipped inside each shape, a highlight.
   claude/bitbox-rapid-spec.md §9. */
(function () {
'use strict';
const OL = '#1e1a2e';
const sw = w => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}">${body}</svg>`;
let uid = 0;
// a shape with its shade (shadeD, clipped inside) and a highlight, outlined in ink
function sh(d, fill, shade, shadeD, o = {}) {
  const id = 'r' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${o.hi ? `<path d="${o.hi}" fill="${o.hiC || '#fff'}" opacity="${o.hiA || 0.55}"/>` : ''}${o.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(o.w || 4)}/>`;
}
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;
// an anime eye: dark iris, two catch-lights, lashes on top
const eye = (x, y, s = 1, col = '#2a6fd0') => `<ellipse cx="${x}" cy="${y}" rx="${6.5 * s}" ry="${9 * s}" fill="${OL}"/><ellipse cx="${x}" cy="${y + 1.5 * s}" rx="${5 * s}" ry="${7 * s}" fill="${col}"/><ellipse cx="${x}" cy="${y + 3 * s}" rx="${3.4 * s}" ry="${4 * s}" fill="${OL}" opacity=".55"/><ellipse cx="${x + 2 * s}" cy="${y - 3 * s}" rx="${2.4 * s}" ry="${3 * s}" fill="#fff"/><circle cx="${x - 2.2 * s}" cy="${y + 4 * s}" r="${1.2 * s}" fill="#fff"/><path d="M${x - 8 * s} ${y - 7 * s}q${8 * s} ${-6 * s} ${16 * s} ${-1 * s}" fill="none" ${sw(3 * s)}/>`;
const limb = (d, w, col, shd) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>${shd ? `<path d="${d}" fill="none" stroke="${shd}" stroke-width="${w * 0.35}" stroke-linecap="round" transform="translate(2 2)" opacity=".8"/>` : ''}`;
const SKIN = '#ffd9b8', SKINS = '#f0aa84', HAIR = '#8a4a22', HAIRS = '#5e2f14', HAT = '#f1e6c4', HATS = '#cbb98a', SHIRT = '#e8344e', SHIRTS = '#a81c36';

/* ---------- Rio: pith helmet with a red band, auburn ponytail, red shirt, khaki shorts, a wooden oar ---------- */
function rio(pose) {
  const cheer = pose === 'cheer';
  // the oar (behind her when paddling, raised high when cheering)
  const oar = cheer
    ? `<g transform="rotate(-14 150 60) translate(-10 0)">${limb('M150 230L150 40', 9, '#c98a4a', '#8a5426')}${sh('M134 12q16 -10 32 0l4 52q-20 12 -40 0z', '#e0a868', '#a86a34', 'M150 0h30v80h-30z', { w: 4 })}</g>`
    : `<g transform="rotate(32 120 160)">${limb('M120 40L120 290', 9, '#c98a4a', '#8a5426')}${sh('M104 270q16 -10 32 0l4 56q-20 12 -40 0z', '#e0a868', '#a86a34', 'M120 260h30v80h-30z', { w: 4 })}</g>`;
  const legs = cheer
    ? limb('M92 214q-8 30 -20 48', 15, SKIN, SKINS) + limb('M118 214q10 30 24 46', 15, SKIN, SKINS)
    : limb('M94 216q-4 34 -6 52', 15, SKIN, SKINS) + limb('M118 216q6 32 10 52', 15, SKIN, SKINS);
  const boots = cheer
    ? `<path d="M58 258q4 -10 18 -6l8 12q-12 8 -28 4z" fill="#6b3a1e" ${sw(4)}/><path d="M138 256q14 -6 20 4l-2 10q-14 4 -24 -4z" fill="#6b3a1e" ${sw(4)}/>`
    : `<path d="M74 262q6 -8 20 -4l6 14q-14 6 -30 2z" fill="#6b3a1e" ${sw(4)}/><path d="M118 262q14 -6 20 4l0 10q-16 4 -26 -2z" fill="#6b3a1e" ${sw(4)}/>`;
  const arms = cheer
    ? limb('M80 150q-30 -20 -36 -58', 14, SKIN, SKINS) + limb('M130 148q16 -26 20 -60', 14, SKIN, SKINS) + `<circle cx="44" cy="88" r="10" fill="${SKIN}" ${sw(4)}/><circle cx="150" cy="86" r="10" fill="${SKIN}" ${sw(4)}/>`
    : limb('M82 152q-14 26 18 40', 14, SKIN, SKINS) + limb('M130 150q20 18 6 42', 14, SKIN, SKINS) + `<circle cx="104" cy="192" r="10" fill="${SKIN}" ${sw(4)}/><circle cx="134" cy="192" r="10" fill="${SKIN}" ${sw(4)}/>`;
  const body = `${legs}${boots}
    ${sh('M74 196q30 -10 64 0l6 30q-38 10 -76 0z', '#c9a86a', '#9a7a42', 'M110 190h40v50h-40z')}
    ${sh('M78 138q28 -14 56 0l6 64q-34 10 -68 0z', SHIRT, SHIRTS, 'M112 130h40v80h-40z', { hi: 'M84 146q10 -6 18 -4l-2 30q-10 2 -16 -4z' })}
    <path d="M98 140l8 18l8 -18" fill="none" ${sw(3)}/><path d="M78 196q34 8 66 0" fill="none" stroke="#6b3a1e" stroke-width="7"/><rect x="104" y="192" width="10" height="9" fill="#ffd23f" ${sw(2.5)}/>`;
  const head = `
    ${sh('M150 70q34 26 18 86q-8 20 -26 22q14 -40 -2 -84z', HAIR, HAIRS, 'M150 60h40v140h-40z')}
    ${sh(ell(106, 92, 44, 42), SKIN, SKINS, 'M70 100q40 40 80 0v50h-80z')}
    <path d="M64 86q10 -40 46 -40q36 0 44 42q-16 -14 -28 -16q-6 10 -22 12q-4 -10 -2 -16q-14 10 -38 18z" fill="${HAIR}" ${sw(4)}/>
    ${eye(92, 96, 1)}${eye(124, 96, 1)}
    <ellipse cx="80" cy="112" rx="7" ry="4" fill="#ff7a8a" opacity=".55"/><ellipse cx="136" cy="112" rx="7" ry="4" fill="#ff7a8a" opacity=".55"/>
    <path d="${cheer ? 'M98 116q10 14 20 0z' : 'M102 118q6 5 12 0'}" fill="${cheer ? '#c83a4a' : 'none'}" ${sw(3)}/>
    ${sh('M54 62q2 -40 52 -42q50 2 54 42q6 2 10 8q-58 10 -124 0q2 -6 8 -8z', HAT, HATS, 'M40 60h140v20h-140z', { hi: 'M74 34q14 -10 30 -8q-12 8 -16 20q-10 -2 -14 -12z' })}
    <path d="M56 56q50 8 104 0" fill="none" stroke="${SHIRT}" stroke-width="8"/><path d="M56 56q50 8 104 0" fill="none" ${sw(2)} opacity=".5"/>`;
  return svg(200, 300, `${cheer ? oar : ''}${body}${arms}${head}${cheer ? '' : oar}`);
}

/* ---------- Kiki: a green parrot with a red head, yellow beak, blue tail; flapping or perched ---------- */
function kiki(fly) {
  const wing = fly
    ? sh('M70 70q-40 -50 -64 -40q14 10 10 20q-14 0 -14 10q20 4 26 16q-12 4 -10 12q30 4 56 -8z', '#3fbf4a', '#1f8a3a', 'M0 50h80v40h-80z', { hi: 'M20 38q20 0 34 16q-14 -4 -30 -6z' })
    : sh('M66 72q-26 10 -26 44q14 6 30 -6q10 -18 4 -38z', '#3fbf4a', '#1f8a3a', 'M40 100h40v30h-40z');
  return svg(140, 160, `
    ${sh('M58 112q-10 30 -4 46l14 -6q-2 18 14 0l-4 -40z', '#2f7ae0', '#1a4ea8', 'M60 130h30v40h-30z')}
    ${sh('M86 40q34 10 30 52q-4 30 -34 30q-30 -2 -32 -34q0 -42 36 -48z', '#4fd056', '#2a9a3a', 'M60 90q30 30 60 0v40h-60z', { hi: 'M74 58q8 -8 18 -6q-8 8 -10 18q-8 -4 -8 -12z' })}
    ${sh('M70 22q24 -22 46 0q10 16 -2 34q-18 10 -40 2q-12 -16 -4 -36z', '#f0384a', '#b81c30', 'M60 44h70v20h-70z')}
    <path d="M78 14q-4 -14 6 -12q2 8 -2 12zM90 10q0 -14 10 -10q-2 8 -6 12z" fill="#f0384a" ${sw(3)}/>
    ${sh('M112 30q20 2 18 22q-8 6 -16 -2q-4 -10 -2 -20z', '#ffd23f', '#d89a10', 'M112 44h20v20h-20z')}
    <path d="M114 46q6 4 12 2" fill="none" ${sw(2.5)}/>
    <circle cx="100" cy="32" r="9" fill="#fff" ${sw(3)}/><circle cx="102" cy="32" r="5" fill="${OL}"/><circle cx="104" cy="30" r="1.8" fill="#fff"/>
    ${wing}
    <path d="M72 120l-4 14M84 122l2 14" fill="none" stroke="#8a8a9a" stroke-width="5" stroke-linecap="round"/>`);
}

/* ---------- the raft from three-quarter view: six logs, two rope bands, a little flag ---------- */
function raft() {
  let logs = '';
  for (let i = 5; i >= 0; i--) { const x = 20 + i * 30; logs += sh(`M${x} 20q14 -8 28 0v130q-14 8 -28 0z`, i % 2 ? '#c98a4a' : '#b87a3e', '#8a5426', `M${x + 18} 0h20v170h-20z`, { hi: `M${x + 4} 30h4v100h-4z` }) + `<ellipse cx="${x + 14}" cy="${150}" rx="14" ry="7" fill="#f0c890" ${sw(3)}/><ellipse cx="${x + 14}" cy="150" rx="6" ry="3" fill="none" stroke="#c98a4a" stroke-width="2"/>`; }
  const band = y => `<path d="M14 ${y}q100 10 200 0" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M14 ${y}q100 10 200 0" fill="none" stroke="#e8d8a8" stroke-width="6" stroke-linecap="round" stroke-dasharray="6 4"/>`;
  return svg(230, 170, `${logs}${band(52)}${band(118)}<path d="M200 30v-28" ${sw(4)}/><path d="M200 2l24 8l-24 8z" fill="#e8344e" ${sw(3)}/>`);
}

/* ---------- the creatures ---------- */
function croc() {   // a crocodile swimming, side view, jaws a little open
  return svg(260, 110, `
    ${sh('M10 70q40 -10 70 -6l20 18q-50 6 -90 -12z', '#3f9a44', '#2a6a30', 'M0 76h110v20h-110z')}
    ${sh('M70 56q40 -26 100 -22q40 2 60 16l28 10q-6 8 -30 8l-60 8q-60 10 -100 -6z', '#4fb04a', '#2f7a34', 'M60 66h200v30h-200z', { hi: 'M100 44q40 -10 70 -6q-30 4 -66 12z' })}
    ${[90, 112, 134, 156, 178].map(x => `<path d="M${x} 42l8 -10l8 10z" fill="#2f7a34" ${sw(3)}/>`).join('')}
    <path d="M196 62l60 -2M200 70l52 4" fill="none" ${sw(3)}/>
    ${[206, 220, 234, 248].map(x => `<path d="M${x} 61l4 6l4 -6z" fill="#fff" ${sw(2)}/>`).join('')}
    <circle cx="196" cy="40" r="10" fill="#ffd23f" ${sw(3)}/><path d="M196 32v16" stroke="${OL}" stroke-width="4"/>
    <path d="M110 80q-6 14 -16 18M160 80q0 14 -8 18" fill="none" stroke="#2f7a34" stroke-width="10" stroke-linecap="round"/>
    <path d="M0 84q60 10 130 0q70 -10 130 0" fill="none" stroke="#7ee8ff" stroke-width="5" stroke-linecap="round"/>`);
}
function piranha() {
  return svg(120, 90, `
    ${sh('M14 46q20 -36 30 -6q30 -34 64 0q10 10 0 22q-34 30 -64 0q-10 30 -30 -6z', '#e8344e', '#a81c36', 'M10 56h110v40h-110z', { hi: 'M54 30q20 -10 36 0q-18 0 -34 8z' })}
    <path d="M90 58l20 -4l-20 8l18 4z" fill="#fff" ${sw(2.5)}/><circle cx="92" cy="40" r="7" fill="#fff" ${sw(3)}/><circle cx="94" cy="40" r="3.5" fill="${OL}"/>
    <path d="M60 22l6 -14l8 14z" fill="#a81c36" ${sw(3)}/>`);
}
function monkey() {   // a little monkey with a coconut, about to throw
  return svg(150, 160, `
    <path d="M40 120q-36 10 -30 -30q4 -14 14 -8" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M40 120q-36 10 -30 -30q4 -14 14 -8" fill="none" stroke="#a8643a" stroke-width="6" stroke-linecap="round"/>
    ${sh('M44 76q30 -12 50 6q6 40 -24 50q-34 -6 -26 -56z', '#a8643a', '#764022', 'M70 70h40v70h-40z')}
    ${limb('M84 86q30 -24 34 -54', 11, '#a8643a', '#764022')}
    ${sh(ell(120, 26, 18, 18), '#6b4a2a', '#3a2614', 'M100 30h40v20h-40z', { hi: 'M110 14q6 -4 12 0q-6 2 -8 8z' })}
    ${sh(ell(64, 50, 32, 30), '#a8643a', '#764022', 'M30 60h70v30h-70z')}
    ${sh(ell(64, 58, 22, 18), '#f0c8a0', '#d8a07a', 'M40 66h50v20h-50z')}
    <circle cx="34" cy="46" r="11" fill="#f0c8a0" ${sw(4)}/><circle cx="94" cy="46" r="11" fill="#f0c8a0" ${sw(4)}/>
    <circle cx="56" cy="52" r="5" fill="${OL}"/><circle cx="74" cy="52" r="5" fill="${OL}"/><circle cx="57" cy="50" r="1.8" fill="#fff"/><circle cx="75" cy="50" r="1.8" fill="#fff"/>
    <path d="M56 68q9 8 18 0" fill="none" ${sw(3)}/>
    ${limb('M56 128l-6 22M80 128l6 22', 10, '#a8643a')}`);
}
function hippo() {   // a hippo's head out of the water, eyes and ears up: a springboard
  return svg(180, 120, `
    ${sh('M20 80q0 -50 70 -52q70 2 70 52q0 20 -70 24q-70 -4 -70 -24z', '#9a8aa8', '#6e5e80', 'M10 80h160v40h-160z', { hi: 'M40 50q30 -16 60 -12q-30 6 -54 20z' })}
    <circle cx="56" cy="30" r="12" fill="#9a8aa8" ${sw(4)}/><circle cx="124" cy="30" r="12" fill="#9a8aa8" ${sw(4)}/>
    <circle cx="68" cy="44" r="9" fill="#fff" ${sw(3)}/><circle cx="112" cy="44" r="9" fill="#fff" ${sw(3)}/><circle cx="70" cy="45" r="4" fill="${OL}"/><circle cx="110" cy="45" r="4" fill="${OL}"/>
    ${sh(ell(90, 82, 46, 22), '#b8a8c4', '#8a7a9a', 'M40 92h100v20h-100z')}
    <circle cx="76" cy="76" r="4" fill="${OL}"/><circle cx="104" cy="76" r="4" fill="${OL}"/>
    <path d="M6 100q84 14 168 0" fill="none" stroke="#7ee8ff" stroke-width="6" stroke-linecap="round"/>`);
}
function bat() {
  return svg(160, 90, `
    ${sh('M80 40q-30 -30 -74 -20q14 8 12 18q-14 2 -12 14q20 -4 30 6q6 -10 20 -4q10 -10 24 -14z', '#6b3a8a', '#4a2266', 'M0 40h80v30h-80z')}
    ${sh('M80 40q30 -30 74 -20q-14 8 -12 18q14 2 12 14q-20 -4 -30 6q-6 -10 -20 -4q-10 -10 -24 -14z', '#6b3a8a', '#4a2266', 'M80 40h80v30h-80z')}
    ${sh(ell(80, 46, 16, 20), '#8a5aaa', '#5a2a7a', 'M60 54h40v20h-40z')}
    <path d="M68 30l-2 -14l10 10zM92 30l2 -14l-10 10z" fill="#8a5aaa" ${sw(3)}/>
    <circle cx="73" cy="42" r="4" fill="#ffd23f"/><circle cx="87" cy="42" r="4" fill="#ffd23f"/><path d="M74 56l3 5l3 -5M80 56l3 5l3 -5" fill="#fff" ${sw(1.5)}/>`);
}
function barrel() {
  return svg(100, 110, `${sh('M18 14q32 -10 64 0q12 40 0 82q-32 10 -64 0q-12 -42 0 -82z', '#c98a4a', '#8a5426', 'M60 0h40v110h-40z', { hi: 'M28 20q4 30 0 70h6q4 -36 0 -70z' })}
    <path d="M14 34q36 8 72 0M12 76q38 8 76 0" fill="none" stroke="#5a5a6a" stroke-width="7"/><path d="M14 34q36 8 72 0M12 76q38 8 76 0" fill="none" ${sw(2)} opacity=".6"/>`);
}
function coin() {
  const st = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 5 : 11; return `${i ? 'L' : 'M'}${(30 + Math.cos(a) * r).toFixed(1)} ${(31 + Math.sin(a) * r).toFixed(1)}`; }).join('') + 'z';
  return svg(60, 60, `${sh(ell(30, 30, 24, 24), '#ffd23f', '#e09a10', 'M30 30h30v30h-30z', { hi: 'M16 20q8 -10 18 -8q-10 6 -12 16z' })}<circle cx="30" cy="30" r="17" fill="none" stroke="#d89a10" stroke-width="3"/><path d="${st}" fill="#fff27a" ${sw(2.5)}/>`);
}
function gem(col, dk) { return svg(70, 64, `${sh('M14 22l12 -14h18l12 14l-21 34z', col, dk, 'M35 22h30v40h-30z', { hi: 'M26 10h10l-4 12h-12z', hiA: 0.7 })}<path d="M14 22h42M26 8l9 14l9 -14M35 22v34" fill="none" ${sw(2.5)} opacity=".7"/>`); }
// the golden idol: a seated little god with a feathered crown and ruby eyes
function idol(dim) {
  const G = dim ? '#5a5070' : '#ffd23f', GS = dim ? '#3a3050' : '#d89a10', R = dim ? '#2a2040' : '#e8344e';
  return svg(120, 160, `
    ${sh('M14 136h92l6 18h-104z', G, GS, 'M60 130h60v30h-60z')}
    ${sh('M30 82q30 -14 60 0l8 56h-76z', G, GS, 'M70 70h40v80h-40z', { hi: 'M38 90q8 -4 14 -2v40h-12z' })}
    ${sh('M24 88q-14 20 2 40l10 -6q-8 -14 2 -26zM96 88q14 20 -2 40l-10 -6q8 -14 -2 -26z', G, GS, 'M60 100h60v40h-60z')}
    <circle cx="60" cy="112" r="6" fill="${R}" ${sw(3)}/>
    ${sh('M28 28q32 -14 64 0q8 24 -4 48q-28 12 -56 0q-12 -24 -4 -48z', G, GS, 'M70 40h40v50h-40z', { hi: 'M38 34q10 -6 20 -6q-10 8 -12 22z' })}
    ${[18, 34, 50, 66, 82, 98].map((x, i) => `<path d="M${x} 28q${i < 3 ? -4 : 4} -22 ${i < 3 ? 6 : 10} -24q2 14 -2 26z" fill="${i % 2 ? '#e8344e' : '#2fb0a0'}" ${sw(3)}/>`).join('')}
    <path d="M28 28q32 -12 64 0" fill="none" ${sw(4)}/>
    <rect x="40" y="44" width="12" height="9" rx="3" fill="${R}" ${sw(3)}/><rect x="68" y="44" width="12" height="9" rx="3" fill="${R}" ${sw(3)}/>
    <path d="M48 64h24" ${sw(4)}/><path d="M52 64v4M60 64v4M68 64v4" ${sw(2)}/>`);
}
/* ---------- the bosses ---------- */
function snapper() {   // KING SNAPPER: a great crocodile, jaws wide, coming up out of the water at you
  const teeth = (y0, dir) => Array.from({ length: 9 }, (_, i) => { const x = 66 + i * 20; return `<path d="M${x} ${y0}l7 ${dir * 16}l7 ${-dir * 16}z" fill="#fff8e0" ${sw(2.5)}/>`; }).join('');
  return svg(280, 240, `
    ${sh('M20 220q-10 -60 40 -100q40 -20 60 0q-20 40 -30 100z', '#3f9a44', '#2a6a30', 'M0 180h140v60h-140z')}
    ${sh('M40 120q40 -110 220 -100q16 6 10 22q-120 10 -190 100z', '#4fb04a', '#2f7a34', 'M40 60h240v40h-240z', { hi: 'M90 60q60 -40 150 -36q-90 10 -144 46z' })}
    <path d="M70 132q60 -60 196 -70q-20 70 -60 100q-80 30 -136 -30z" fill="#c83a4a" ${sw(4)}/>
    <path d="M90 140q60 -40 150 -56" fill="none" stroke="#ff7aa8" stroke-width="10" stroke-linecap="round" opacity=".7"/>
    ${sh('M44 136q60 70 150 40q40 -16 64 -50q8 30 -20 70q-60 50 -150 20q-40 -20 -44 -80z', '#4fb04a', '#2f7a34', 'M40 190h240v50h-240z')}
    ${Array.from({ length: 8 }, (_, i) => { const x = 80 + i * 22, y = 44 + i * -2.5; return `<path d="M${x} ${y + 34}l8 16l8 -16z" fill="#fff8e0" ${sw(2.5)}/>`; }).join('')}
    ${Array.from({ length: 7 }, (_, i) => { const x = 86 + i * 22, y = 180 - i * 6; return `<path d="M${x} ${y}l8 -18l8 18z" fill="#fff8e0" ${sw(2.5)}/>`; }).join('')}
    ${[100, 140, 180, 220].map(x => `<path d="M${x} ${46 - (x - 100) * 0.1}l10 -18l10 16z" fill="#2f7a34" ${sw(3)}/>`).join('')}
    <circle cx="118" cy="44" r="16" fill="#ffd23f" ${sw(4)}/><path d="M118 32v24" stroke="${OL}" stroke-width="6" stroke-linecap="round"/><circle cx="114" cy="38" r="3" fill="#fff"/>
    <path d="M98 30l36 10" ${sw(6)}/>
    <path d="M0 226q70 -16 140 0q70 16 140 0" fill="none" stroke="#7ee8ff" stroke-width="7" stroke-linecap="round"/>`);
  void teeth;
}
function catfish() {   // WHISKERJAW: the great catfish rising out of the whirlpool, mouth gaping, barbels curling
  return svg(300, 220, `
    ${[[-1, 40], [1, 260]].map(([d, x]) => `<path d="M${150 + d * 70} 120q${d * 60} 0 ${d * 90} -50q${d * 10} -30 ${d * -14} -40" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M${150 + d * 70} 120q${d * 60} 0 ${d * 90} -50q${d * 10} -30 ${d * -14} -40" fill="none" stroke="#5b5fb5" stroke-width="6" stroke-linecap="round"/>`).join('')}
    ${[[-1], [1]].map(([d]) => `<path d="M${150 + d * 50} 150q${d * 50} 20 ${d * 70} 60" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M${150 + d * 50} 150q${d * 50} 20 ${d * 70} 60" fill="none" stroke="#5b5fb5" stroke-width="5" stroke-linecap="round"/>`).join('')}
    ${sh('M40 150q0 -120 110 -126q110 6 110 126q-30 40 -110 40q-80 0 -110 -40z', '#3d3a7a', '#2b2350', 'M30 140h240v80h-240z', { hi: 'M80 60q40 -30 90 -24q-56 10 -84 44z' })}
    ${[[100, 70], [180, 56], [210, 96], [80, 108], [140, 92]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#2b2350"/>`).join('')}
    <path d="M70 132q80 -20 160 0q-10 60 -80 60q-70 0 -80 -60z" fill="#1a1028" ${sw(4)}/>
    <path d="M100 170q50 20 100 0q-20 22 -50 22q-30 0 -50 -22z" fill="#c83a4a"/>
    <circle cx="96" cy="110" r="9" fill="#ffd23f" ${sw(3)}/><circle cx="204" cy="110" r="9" fill="#ffd23f" ${sw(3)}/><circle cx="96" cy="110" r="4" fill="${OL}"/><circle cx="204" cy="110" r="4" fill="${OL}"/>
    <path d="M10 196q70 -20 140 0q70 20 140 0" fill="none" stroke="#c3c8ff" stroke-width="7" stroke-linecap="round"/>
    <path d="M30 210q60 -12 120 0q60 12 120 0" fill="none" stroke="#8a91e0" stroke-width="5" stroke-linecap="round"/>`);
}
function palm() {   // a palm frond cluster for framing
  return svg(200, 160, `${[[-0.9, 90], [-0.4, 96], [0.1, 92], [0.6, 88], [1.1, 84]].map(([a, l]) => { const x = 100 + Math.sin(a) * l, y = 80 - Math.cos(a) * l * 0.6; return `<path d="M100 80Q${(100 + x) / 2} ${y - 30} ${x} ${y + 20}Q${(100 + x) / 2 + 6} ${y} 100 84z" fill="#3fa04a" ${sw(4)}/><path d="M100 82Q${(100 + x) / 2} ${y - 20} ${x} ${y + 18}" fill="none" stroke="#2a6a30" stroke-width="2"/>`; }).join('')}<circle cx="100" cy="82" r="8" fill="#6b3a1e" ${sw(3)}/>`);
}

window.RAPID_ART = { OL, rio, kiki, raft, croc, piranha, monkey, hippo, bat, barrel, coin, gem, idol, snapper, catfish, palm };
})();
