/* CONVOY KING — the printed art of the cabinet (SVG): the THUNDER MULE (Buck Brannigan's long-nose rig) and its three
   trailers, Buck himself, the HYENAS' bikes and cars, KING JACKAL's black war rig. Print style: an ink outline, painted
   metal (a gradient and one hard shade), a highlight; chrome is a sky-to-sand gradient (the desert in the chrome).
   Every vehicle faces right. cab/cabinet.js turns each into an image. claude/bitbox-convoy-spec.md. */
(function () {
'use strict';
const OL = '#1c1212';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
const nid = p => 'cv' + p + (++uid);
// a shape filled, a shade clipped inside it, then its ink outline
function shaded(d, fill, shade, shadeD, o = {}) {
  const id = nid('c');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>` +
    `<g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${o.hi ? `<path d="${o.hi}" fill="${o.hiC || '#fff'}" opacity="${o.hiA || 0.55}"/>` : ''}${o.extra || ''}</g>` +
    `<path d="${d}" fill="none" ${sw(o.w || 4)}/>`;
}
function vg(stops, x2 = 0, y2 = 1) {
  const id = nid('g');
  return [`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([t, c]) => `<stop offset="${t}" stop-color="${c}"/>`).join('')}</linearGradient>`, `url(#${id})`];
}
const R = (x, y, w, h, r = 0) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
// chrome: the sky over the horizon over the sand, as on a polished bumper
const CHROME = [[0, '#ffffff'], [0.35, '#b8d4f0'], [0.5, '#5a6a8a'], [0.56, '#f0c890'], [1, '#8a5a3a']];
// a big tyre with a chrome hub (cx, cy, r); o.spin: motion lines
function wheel(cx, cy, r, o = {}) {
  const [gh, uh] = vg(CHROME); return { d: gh, b: `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#1e1a1e" ${sw(4)}/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r * 0.8}" fill="none" stroke="#3a343a" stroke-width="${r * 0.12}" stroke-dasharray="${r * 0.18} ${r * 0.14}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r * 0.5}" fill="${uh}" ${sw(3)}/><circle cx="${cx}" cy="${cy}" r="${r * 0.16}" fill="#3a343a"/>` +
    [0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2; return `<circle cx="${(cx + Math.cos(a) * r * 0.32).toFixed(1)}" cy="${(cy + Math.sin(a) * r * 0.32).toFixed(1)}" r="${r * 0.05}" fill="${OL}"/>`; }).join('') +
    (o.spin ? `<path d="M${cx - r * 1.5} ${cy - r * 0.4}H${cx - r * 1.1}M${cx - r * 1.7} ${cy + r * 0.1}H${cx - r * 1.15}M${cx - r * 1.45} ${cy + r * 0.55}H${cx - r * 1.05}" ${sw(3)} fill="none"/>` : '') };
}
const wheels = (L) => { const ds = [], bs = []; for (const w of L) { ds.push(w.d); bs.push(w.b); } return [ds.join(''), bs.join('')]; };
// dust kicked up behind a wheel
const dust = (x, y, s, seed) => { let o = '', a = seed; for (let i = 0; i < 7; i++) { a = (a * 16807) % 2147483647; const r = s * (0.35 + (a % 100) / 160); o += `<circle cx="${x - i * s * 0.55}" cy="${y - (a % 7) - i * 2}" r="${r}" fill="${i < 3 ? '#e8c890' : '#d8a870'}" opacity="${0.9 - i * 0.1}"/>`; } return o; };

/* ---------------- THE THUNDER MULE: a long-nose conventional — fire-red cab and hood, a chrome grille as tall as a man,
   a sleeper box, two chrome stacks, the polished fuel tank, a bull-bar, the gold crown on the door. o.cargo: '' (bobtail)
   ---------------- */
function rig(o = {}) {
  const W = 440, H = 220, defs = [], b = [];
  const [gR, uR] = vg([[0, '#ff6a5a'], [0.45, '#e02a2a'], [1, '#8a1018']]); defs.push(gR);
  const [gC, uC] = vg(CHROME); defs.push(gC);
  const [gCh, uCh] = vg([[0, '#fff'], [0.4, '#c8d0e0'], [0.7, '#7a8296'], [1, '#e0e4ee']], 1, 0); defs.push(gCh);
  const [gG, uG] = vg([[0, '#9ad8ff'], [0.5, '#3a7ab8'], [0.55, '#f0b070'], [1, '#6a3a3a']]); defs.push(gG);
  // the frame rails and the fifth wheel
  b.push(`<path d="M20 160H392" ${sw(12)}/><path d="M20 160H392" stroke="#3a3238" stroke-width="6"/>`);
  b.push(shaded(R(18, 140, 70, 14, 4), '#4a4248', '#2a242a', R(18, 148, 70, 10)));
  // the stacks (behind the cab): chrome pipes with a bend at the top and a puff of smoke
  for (const x of [176, 192]) { b.push(shaded(`M${x} 156V20Q${x} 8 ${x + 10} 6H${x + 14}V16H${x + 10}V156Z`, uCh, '#7a8296', `M${x + 6} 0H${x + 20}V160H${x + 6}Z`, { w: 3.5 })); }
  b.push(`<circle cx="208" cy="0" r="8" fill="#5a5258" opacity=".5"/><circle cx="198" cy="-6" r="6" fill="#5a5258" opacity=".4"/>`);
  // the sleeper box
  b.push(shaded(R(96, 46, 96, 112, 10), uR, '#a01820', `M96 120H200V170H96Z`, { hi: `M104 52H186V58H104Z`, w: 4.5 }));
  b.push(`<path d="M108 70H180M108 84H180" stroke="#8a1018" stroke-width="3"/>`);
  // the cab: the door with the crown, the windscreen raked back
  b.push(shaded(`M192 36H262Q272 36 276 46L292 96V158H192Z`, uR, '#a01820', `M192 124H300V170H192Z`, { hi: `M198 42H258V48H198Z`, w: 4.5 }));
  b.push(shaded(`M214 48H258L276 92H214Z`, uG, '#2a4a7a', `M214 76H280V96H214Z`, { w: 3.5 }));
  b.push(`<path d="M226 52L234 52L224 88L216 88Z" fill="#fff" opacity=".55"/>`);
  b.push(`<path d="M206 102H286V150H206Z" fill="none" stroke="#8a1018" stroke-width="3"/>`);
  // the crown on the door
  b.push(`<path d="M228 126L232 112L240 120L246 108L252 120L260 112L264 126Z" fill="#ffd23f" ${sw(2.5)}/><path d="M228 126H264V132H228Z" fill="#ffd23f" ${sw(2.5)}/>`);
  b.push(`<path d="M270 104H280V112H270Z" fill="${uC}" ${sw(2)}/>`);   // door mirror arm
  b.push(shaded(R(262, 54, 12, 34, 3), '#2a2a30', '#111', R(268, 54, 6, 34), { w: 3 }));   // the mirror
  // the long hood with louvres, then the chrome grille and the headlights
  b.push(shaded(`M288 86H390Q404 86 406 100V156H288Z`, uR, '#a01820', `M288 132H410V160H288Z`, { hi: `M296 90H384V95H296Z`, w: 4.5 }));
  for (let i = 0; i < 5; i++) b.push(`<path d="M${302 + i * 12} 104V124" stroke="#8a1018" stroke-width="3.5" stroke-linecap="round"/>`);
  b.push(shaded(R(398, 84, 22, 78, 4), uCh, '#7a8296', R(410, 84, 12, 80), { w: 4 }));
  for (let y = 92; y < 156; y += 7) b.push(`<path d="M402 ${y}H416" stroke="#5a6070" stroke-width="2.5"/>`);
  b.push(`<circle cx="396" cy="104" r="7" fill="#fff6c0" ${sw(3)}/><circle cx="394" cy="102" r="2.5" fill="#fff"/>`);
  // the bull-bar and bumper
  b.push(shaded(R(404, 150, 32, 16, 4), uC, '#8a5a3a', R(404, 160, 32, 8), { w: 4 }));
  b.push(`<path d="M424 92V150M432 100V150" ${sw(6)}/><path d="M424 92V150M432 100V150" stroke="#d8dce8" stroke-width="2.5"/>`);
  // the fuel tank under the door
  b.push(shaded(R(204, 146, 66, 22, 10), uCh, '#7a8296', R(204, 160, 66, 10), { w: 4 }));
  b.push(`<path d="M218 146V168M256 146V168" stroke="#5a6070" stroke-width="2"/>`);
  // the step and the mud flap
  b.push(shaded(R(150, 162, 26, 26, 3), '#2a2428', '#111', R(150, 178, 26, 10), { w: 3 }));
  const [wd, wb] = wheels([wheel(56, 172, 28, o), wheel(122, 172, 28, o), wheel(356, 172, 28, o)]); defs.push(wd);
  // fenders over the wheels
  b.push(`<path d="M320 166Q320 132 356 132Q392 132 392 166" fill="none" ${sw(10)}/><path d="M320 166Q320 132 356 132Q392 132 392 166" fill="none" stroke="#e02a2a" stroke-width="5"/>`);
  if (o.dust) b.unshift(dust(30, 190, 16, 7));
  b.push(wb);
  return svg(W, H + 20, `<g transform="translate(0 20)">${b.join('')}</g>`, defs.join(''));
}

/* ---------------- the trailers (k: water / magnet / tnt), facing right, the kingpin at the right end ---------------- */
function trailer(k, o = {}) {
  const W = 360, H = 200, defs = [], b = [];
  b.push(`<path d="M10 150H352" ${sw(12)}/><path d="M10 150H352" stroke="#3a3238" stroke-width="6"/>`);
  b.push(`<path d="M300 150V176M308 150V176" ${sw(5)}/>`);   // the landing legs
  if (k === 'water') {
    const [g, u] = vg([[0, '#e8f8ff'], [0.3, '#7cd4f8'], [0.7, '#2a8ac8'], [1, '#1a4a7a']]); defs.push(g);
    b.push(shaded(R(14, 52, 334, 92, 46), u, '#1a5a9a', R(0, 112, 360, 40), { hi: `M60 62H300V70H60Z`, w: 5 }));
    for (const x of [90, 180, 270]) b.push(`<path d="M${x} 54V142" stroke="#1a4a7a" stroke-width="3"/>`);
    b.push(`<path d="M34 46H330" ${sw(5)}/><path d="M34 46H330" stroke="#d8dce8" stroke-width="2"/>`);   // the catwalk rail
    b.push(`<rect x="110" y="80" width="140" height="34" rx="6" fill="#fff6e0" ${sw(3)}/><text x="180" y="105" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="24" font-weight="900" fill="#1a5a9a">H2O</text>`);
    b.push(`<circle cx="26" cy="98" r="10" fill="#d8dce8" ${sw(3)}/>`);
  } else if (k === 'magnet') {
    const [g, u] = vg([[0, '#ffe46a'], [0.5, '#f0b81e'], [1, '#9a6a10']]); defs.push(g);
    const [gm, um] = vg([[0, '#ff6a5a'], [0.5, '#d82a2a'], [1, '#7a1018']]); defs.push(gm);
    b.push(shaded(R(12, 120, 338, 26, 4), u, '#9a6a10', R(0, 136, 360, 12), { w: 4.5 }));
    for (let x = 24; x < 340; x += 40) b.push(`<path d="M${x} 124L${x + 20} 142" stroke="${OL}" stroke-width="7"/>`);
    // the big horseshoe electromagnet, poles down, the coil wound round its crown
    b.push(shaded(`M70 120V70Q70 22 180 22Q290 22 290 70V120H240V74Q240 62 180 62Q120 62 120 74V120Z`, um, '#8a1018', `M70 60H290V130H70Z`, { hi: `M90 44Q180 30 270 44L268 50Q180 38 92 50Z`, w: 5 }));
    b.push(`<path d="M70 104H120V120H70ZM240 104H290V120H240Z" fill="#d8dce8" ${sw(4)}/>`);
    for (let x = 136; x <= 224; x += 8) b.push(`<path d="M${x} 24Q${x + 4} 40 ${x} 62" stroke="#c87a28" stroke-width="5" fill="none"/>`);
    b.push(`<path d="M180 22V10M172 10H188" ${sw(4)}/>`);
    // the field lines
    b.push(`<path d="M95 130Q180 176 265 130" fill="none" stroke="#7cf0ff" stroke-width="3" stroke-dasharray="6 6"/>`);
  } else {
    const [g, u] = vg([[0, '#ff5a4a'], [0.5, '#c81e2a'], [1, '#6a0a14']]); defs.push(g);
    b.push(shaded(R(12, 36, 338, 110, 6), u, '#8a1018', R(0, 116, 360, 40), { hi: `M20 42H340V48H20Z`, w: 5 }));
    // the hazard band, the stencilled TNT, a skull-free diamond (EXPLOSIVES 1)
    const id = nid('h'); defs.push(`<pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="24" fill="#ffd23f"/><rect x="12" width="12" height="24" fill="${OL}"/></pattern>`);
    b.push(`<rect x="12" y="124" width="338" height="16" fill="url(#${id})" ${sw(3)}/>`);
    b.push(`<text x="140" y="104" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="56" font-weight="900" fill="#fff6e0" stroke="${OL}" stroke-width="3">TNT</text>`);
    b.push(`<path d="M276 58L302 84L276 110L250 84Z" fill="#ff8a2a" ${sw(3)}/><text x="276" y="92" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="20" font-weight="900" fill="${OL}">1</text>`);
    for (const x of [30, 60]) b.push(`<path d="M${x} 40V120" stroke="#6a0a14" stroke-width="3"/>`);
  }
  const [wd, wb] = wheels([wheel(52, 168, 26, o), wheel(110, 168, 26, o)]); defs.push(wd);
  if (o.dust) b.unshift(dust(26, 186, 14, 3));
  b.push(wb);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- BUCK BRANNIGAN, the Convoy King: a bust — a red trucker cap with the gold crown, mirrored aviators
   (the highway in them), a big copper beard, a denim jacket with a sheepskin collar, a grin ---------------- */
function buck() {
  const W = 240, H = 260, defs = [], b = [];
  const [gS, uS] = vg([[0, '#f8c8a0'], [1, '#c8865a']]); defs.push(gS);
  const [gB, uB] = vg([[0, '#e07a3a'], [0.6, '#b8502a'], [1, '#7a2a14']]); defs.push(gB);
  const [gD, uD] = vg([[0, '#5a8ad8'], [0.6, '#2a5aa8'], [1, '#1a3a6a']]); defs.push(gD);
  const [gL, uL] = vg([[0, '#9ad8ff'], [0.48, '#3a6ab8'], [0.52, '#f0a860'], [1, '#5a2a2a']]); defs.push(gL);
  const [gC, uC] = vg([[0, '#ff5a4a'], [1, '#a01820']]); defs.push(gC);
  // shoulders: denim, the sheepskin collar
  b.push(shaded(`M20 260Q24 196 76 184L120 200L164 184Q216 196 220 260Z`, uD, '#1a3a6a', `M120 180L230 180L230 260L120 260Z`, { w: 5 }));
  b.push(`<path d="M66 188Q90 224 120 232Q150 224 174 188L160 182Q140 206 120 210Q100 206 80 182Z" fill="#f4ead0" ${sw(4)}/>`);
  b.push(`<path d="M86 236L90 260M154 236L150 260" stroke="#d8b040" stroke-width="4"/>`);
  // the neck and the face
  b.push(shaded(`M92 150Q92 186 120 190Q148 186 148 150Z`, uS, '#b8764a', `M120 150H150V190H120Z`));
  b.push(shaded(`M72 96Q72 56 120 54Q168 56 168 96V128Q168 168 120 172Q72 168 72 128Z`, uS, '#c88058', `M130 54H170V170H130Z`, { w: 4.5 }));
  b.push(`<path d="M68 110Q62 112 64 124Q66 134 74 132M172 110Q178 112 176 124Q174 134 166 132" fill="${uS}" ${sw(3.5)}/>`);
  // the beard and moustache
  b.push(shaded(`M72 118Q74 150 92 170Q106 192 120 194Q134 192 148 170Q166 150 168 118Q160 140 146 138Q134 130 120 132Q106 130 94 138Q80 140 72 118Z`, uB, '#8a3a1a', `M120 120H170V200H120Z`, { w: 4 }));
  b.push(`<path d="M96 138Q108 128 120 134Q132 128 144 138Q134 146 120 142Q106 146 96 138Z" fill="#c8602a" ${sw(3)}/>`);
  b.push(`<path d="M106 152Q120 162 134 152Q128 158 120 158Q112 158 106 152Z" fill="#fff" ${sw(2.5)}/>`);   // the grin
  // the aviators: mirrored, the road in them
  for (const x of [98, 142]) b.push(shaded(`M${x - 20} 100Q${x - 20} 94 ${x - 14} 94H${x + 14}Q${x + 20} 94 ${x + 18} 102L${x + 14} 118Q${x + 10} 124 ${x} 124Q${x - 14} 124 ${x - 18} 116Z`, uL, '#2a4a8a', `M${x - 22} 110H${x + 22}V126H${x - 22}Z`, { hi: `M${x - 12} 98L${x - 4} 98L${x - 12} 112Z`, hiA: 0.8, w: 3.5 }));
  b.push(`<path d="M114 100H126" ${sw(3.5)}/>`);
  // the cap: red crown with the gold crown badge, a dark peak
  b.push(shaded(`M68 92Q66 40 120 34Q174 40 172 92Z`, uC, '#8a1018', `M130 30H180V96H130Z`, { hi: `M86 52Q120 40 154 52L152 58Q120 48 88 58Z`, w: 4.5 }));
  b.push(`<path d="M60 92Q120 76 186 92Q190 100 182 102Q120 90 62 102Q54 100 60 92Z" fill="#2a1a1a" ${sw(4)}/>`);
  b.push(`<path d="M104 70L108 56L116 64L120 50L124 64L132 56L136 70Z" fill="#ffd23f" ${sw(2.5)}/><path d="M104 70H136V76H104Z" fill="#ffd23f" ${sw(2.5)}/>`);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- the HYENAS: a rider in a spiked leather jacket and a hyena-eared helmet on a chopper.
   k: spike (a chain swung overhead), torch (a firebomb), gun (a sidecar with a gunner) ---------------- */
function bike(k) {
  const W = k === 'gun' ? 220 : 180, H = 150, defs = [], b = [];
  const [gT, uT] = vg([[0, '#b05ad8'], [1, '#4a1a6a']]); defs.push(gT);
  const [gC, uC] = vg(CHROME); defs.push(gC);
  const [gJ, uJ] = vg([[0, '#4a3a48'], [1, '#1a141c']]); defs.push(gJ);
  if (k === 'gun') {
    // the sidecar pod on the far side (drawn first, behind) with the gunner and his gun
    b.push(shaded(`M96 104Q96 78 140 76H200Q214 78 214 96L206 116H104Z`, uT, '#3a1050', `M96 100H220V120H96Z`, { w: 4 }));
    b.push(`<circle cx="160" cy="58" r="13" fill="#2a1a22" ${sw(3.5)}/><path d="M150 50L146 38L156 46ZM170 50L174 38L164 46Z" fill="#c88a3a" ${sw(2.5)}/>`);
    b.push(`<path d="M168 62H214" ${sw(8)}/><path d="M168 62H214" stroke="#5a5a62" stroke-width="4"/><path d="M214 56L226 62L214 68Z" fill="#ffd23f" ${sw(2)}/>`);
    const [wd, wb] = wheels([wheel(186, 118, 16)]); defs.push(wd); b.push(wb);
  }
  // the chopper: long forks, teardrop tank, the exhausts
  b.push(`<path d="M40 112L74 78H118L150 112" fill="none" ${sw(9)}/><path d="M40 112L74 78H118L150 112" fill="none" stroke="${uC}" stroke-width="4"/>`);
  b.push(`<path d="M118 78L156 112M128 60L118 78" ${sw(6)} fill="none"/><path d="M128 60L118 78" stroke="#d8dce8" stroke-width="2.5"/>`);
  b.push(shaded(`M76 78Q78 62 100 62Q122 64 120 80Z`, uT, '#3a1050', `M76 72H124V84H76Z`, { hi: `M84 66H108V70H84Z`, w: 3.5 }));
  b.push(`<path d="M44 106H96" ${sw(7)}/><path d="M44 106H96" stroke="#d8dce8" stroke-width="3"/>`);
  const [wd, wb] = wheels([wheel(40, 116, 22), wheel(150, 116, 22)]); defs.push(wd); b.push(wb);
  // the rider: hunched, the studded jacket, the helmet with hyena ears and a mohawk crest
  b.push(shaded(`M58 74Q56 44 80 36Q100 34 104 54L98 80Z`, uJ, '#0a080c', `M80 30H110V84H80Z`, { w: 4 }));
  for (const [x, y] of [[66, 50], [74, 42], [84, 38], [94, 40]]) b.push(`<path d="M${x} ${y}l-4 -7l8 3Z" fill="#d8dce8" ${sw(1.5)}/>`);
  b.push(`<path d="M98 50L124 60" ${sw(8)}/><path d="M98 50L124 60" stroke="#4a3a48" stroke-width="4"/>`);   // the arm on the bars
  b.push(`<circle cx="92" cy="26" r="15" fill="#2a1a22" ${sw(3.5)}/><path d="M80 18L76 2L88 14ZM98 14L104 0L106 18Z" fill="#c88a3a" ${sw(2.5)}/>`);
  b.push(`<path d="M80 14Q92 4 106 14" stroke="#ff3a8a" stroke-width="5" fill="none"/>`);
  b.push(`<path d="M96 24H108L106 32H96Z" fill="#ff5a3a" ${sw(2)}/>`);   // the goggles
  if (k === 'spike') {
    // the chain whirled overhead
    let d = 'M82 40'; for (let i = 0; i < 9; i++) { const a = -2.4 + i * 0.36; d += `L${(70 + Math.cos(a) * 40).toFixed(1)} ${(30 + Math.sin(a) * 34).toFixed(1)}`; }
    b.push(`<path d="${d}" fill="none" stroke="#d8dce8" stroke-width="5" stroke-dasharray="5 3" ${''}/><circle cx="${(70 + Math.cos(0.48) * 40).toFixed(1)}" cy="${(30 + Math.sin(0.48) * 34).toFixed(1)}" r="6" fill="#8a8a92" ${sw(2.5)}/>`);
  }
  if (k === 'torch') {
    b.push(`<path d="M70 44L48 18" ${sw(7)}/><path d="M70 44L48 18" stroke="#4a3a48" stroke-width="3.5"/>`);
    b.push(`<path d="M40 22L50 8L56 22Z" fill="#7ad86a" ${sw(3)}/><path d="M46 6Q40 -6 50 -14Q48 -4 56 -2Q60 4 50 8Z" fill="#ffb02a" ${sw(2.5)}/><path d="M49 2Q47 -4 51 -8Q52 -2 54 0Z" fill="#fff46a"/>`);
  }
  return svg(W, H + 14, `<g transform="translate(0 14)">${b.join('')}</g>`, defs.join(''));
}

/* ---------------- HOT ROD: a chopped green coupe, a blower through the hood, flames down the side ---------------- */
function rod() {
  const W = 240, H = 120, defs = [], b = [];
  const [g, u] = vg([[0, '#9aff6a'], [0.5, '#3ac84a'], [1, '#14601e']]); defs.push(g);
  const [gC, uC] = vg(CHROME); defs.push(gC);
  b.push(shaded(`M14 86Q14 60 40 58L80 56L96 30H150L170 56H218Q232 58 232 76V92H14Z`, u, '#14601e', `M0 76H240V100H0Z`, { hi: `M100 36H146V40H100Z`, w: 4.5 }));
  b.push(`<path d="M104 36H144L156 54H104Z" fill="#2a2a38" ${sw(3)}/>`);
  b.push(`<path d="M150 78Q170 60 196 70Q182 72 176 80Q200 74 222 84H150Z" fill="#ff8a2a" ${sw(2.5)}/><path d="M160 80Q174 70 190 76Q180 78 176 82Z" fill="#ffe46a"/>`);
  b.push(shaded(R(180, 34, 30, 24, 3), uC, '#7a8296', R(196, 34, 14, 24), { w: 3.5 }));
  b.push(`<path d="M186 34V22M196 34V18M204 34V22" ${sw(5)}/>`);
  b.push(shaded(R(222, 76, 16, 14, 3), uC, '#8a5a3a', R(222, 84, 16, 8), { w: 3.5 }));
  const [wd, wb] = wheels([wheel(54, 92, 26), wheel(196, 96, 18)]); defs.push(wd); b.push(wb);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- HARPOONER: a dune buggy — a roll cage, fat sand tyres, a harpoon gun on a post ---------------- */
function buggy() {
  const W = 220, H = 130, defs = [], b = [];
  const [g, u] = vg([[0, '#ffc85a'], [1, '#c8701e']]); defs.push(g);
  b.push(`<path d="M50 84L70 30H140L170 84M96 30V84M70 30L56 84" fill="none" ${sw(7)}/><path d="M50 84L70 30H140L170 84M96 30V84" fill="none" stroke="#5a5a62" stroke-width="3"/>`);
  b.push(shaded(`M24 92Q30 74 56 74H170Q196 74 204 92Z`, u, '#9a4a10', `M24 86H210V100H24Z`, { w: 4 }));
  b.push(`<path d="M120 30V12" ${sw(6)}/><path d="M104 12H170" ${sw(8)}/><path d="M104 12H170" stroke="#8a8a92" stroke-width="4"/><path d="M170 6L190 12L170 18Z" fill="#d8dce8" ${sw(2.5)}/>`);
  b.push(`<circle cx="110" cy="56" r="12" fill="#2a1a22" ${sw(3)}/><path d="M100 48L96 36L106 44Z" fill="#c88a3a" ${sw(2)}/>`);
  const [wd, wb] = wheels([wheel(46, 100, 24), wheel(180, 100, 24)]); defs.push(wd); b.push(wb);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- BULWARK: an armoured van — riveted plates, slit windows, a battering ram ---------------- */
function van() {
  const W = 250, H = 150, defs = [], b = [];
  const [g, u] = vg([[0, '#6a6478'], [0.5, '#3a3448'], [1, '#1a1622']]); defs.push(g);
  b.push(shaded(`M10 120V34Q10 22 22 22H168Q184 22 194 40L222 74Q228 82 228 94V120Z`, u, '#1a1622', `M0 98H240V130H0Z`, { hi: `M20 28H160V33H20Z`, w: 5 }));
  for (let x = 24; x < 200; x += 22) for (const y of [40, 104]) b.push(`<circle cx="${x}" cy="${y}" r="2.8" fill="#9a94a8" ${sw(1.2)}/>`);
  b.push(`<path d="M40 60H120M176 52H200L212 70H176Z" ${sw(6)} fill="#ff3a3a"/>`);
  b.push(`<path d="M222 92H246M222 104H246" ${sw(9)}/><path d="M222 92H246M222 104H246" stroke="#8a8a92" stroke-width="4"/><path d="M240 84V112" ${sw(8)}/>`);
  b.push(`<path d="M60 76L96 76" stroke="#ffd23f" stroke-width="5"/><text x="140" y="90" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="20" font-weight="900" fill="#ffd23f" stroke="${OL}" stroke-width="1.5">HYENAS</text>`);
  const [wd, wb] = wheels([wheel(56, 124, 22), wheel(184, 124, 22)]); defs.push(wd); b.push(wb);
  return svg(W, H, b.join(''), defs.join(''));
}

/* ---------------- KING JACKAL: Baron Vex's war rig — a black long-nose with a skull-and-spikes grille, purple flame
   paint, a jackal's head on the door, red lamps ---------------- */
function jackal() {
  const W = 440, H = 220, defs = [], b = [];
  const [g, u] = vg([[0, '#4a3a5a'], [0.5, '#24182e'], [1, '#0c0812']]); defs.push(g);
  const [gF, uF] = vg([[0, '#ff6ad8'], [1, '#8a2aa8']], 1, 0); defs.push(gF);
  b.push(`<path d="M20 160H392" ${sw(12)}/>`);
  for (const x of [176, 192]) b.push(shaded(`M${x} 156V12H${x + 14}V156Z`, '#3a3440', '#1a161e', `M${x + 8} 0H${x + 20}V160H${x + 8}Z`, { w: 3.5 }));
  b.push(`<circle cx="186" cy="2" r="9" fill="#ff5a2a" opacity=".8"/><circle cx="200" cy="-4" r="7" fill="#ffb02a" opacity=".8"/>`);
  b.push(shaded(R(96, 46, 96, 112, 10), u, '#0c0812', `M96 120H200V170H96Z`, { w: 4.5 }));
  b.push(shaded(`M192 36H262Q272 36 276 46L292 96V158H192Z`, u, '#0c0812', `M192 124H300V170H192Z`, { w: 4.5 }));
  b.push(`<path d="M214 48H258L276 92H214Z" fill="#ff2a3a" opacity=".85" ${sw(3.5)}/>`);
  b.push(shaded(`M288 86H390Q404 86 406 100V156H288Z`, u, '#0c0812', `M288 132H410V160H288Z`, { w: 4.5 }));
  b.push(`<path d="M290 150Q320 110 360 124Q336 126 330 138Q366 124 404 140V154H290Z" fill="${uF}" ${sw(2.5)}/>`);
  // the jackal on the door
  b.push(`<path d="M222 140L230 112L236 124L248 124L254 112L262 140L242 152Z" fill="#ffd23f" ${sw(2.5)}/><circle cx="236" cy="132" r="2.5" fill="${OL}"/><circle cx="248" cy="132" r="2.5" fill="${OL}"/>`);
  // the grille: a skull with spikes out front
  b.push(shaded(R(398, 84, 22, 78, 4), '#d8d0c0', '#8a8070', R(410, 84, 12, 80), { w: 4 }));
  b.push(`<circle cx="405" cy="108" r="4" fill="${OL}"/><circle cx="405" cy="124" r="4" fill="${OL}"/><path d="M400 140H414M402 146V138M408 146V138" ${sw(2)}/>`);
  for (let y = 92; y <= 156; y += 16) b.push(`<path d="M420 ${y - 5}L440 ${y}L420 ${y + 5}Z" fill="#d8dce8" ${sw(2.5)}/>`);
  b.push(`<circle cx="396" cy="100" r="6" fill="#ff2a3a" ${sw(3)}/>`);
  const [wd, wb] = wheels([wheel(56, 172, 28), wheel(122, 172, 28), wheel(356, 172, 28)]); defs.push(wd); b.push(wb);
  return svg(W, H + 20, `<g transform="translate(0 20)">${b.join('')}</g>`, defs.join(''));
}

/* ---------------- the cargo badges (round, for the cards): water drop, magnet, a stick of dynamite ---------------- */
function badge(k) {
  const W = 100, H = 100, b = [];
  const col = { water: ['#7cd4f8', '#1a5a9a'], magnet: ['#ffe46a', '#9a6a10'], tnt: ['#ff6a5a', '#8a1018'] }[k];
  b.push(`<circle cx="50" cy="50" r="44" fill="${col[0]}" ${sw(5)}/><circle cx="50" cy="50" r="36" fill="none" stroke="${col[1]}" stroke-width="3"/>`);
  if (k === 'water') b.push(`<path d="M50 20Q70 48 70 60Q70 78 50 78Q30 78 30 60Q30 48 50 20Z" fill="#fff" ${sw(4)}/><path d="M40 58Q40 68 48 70" stroke="#7cd4f8" stroke-width="4" fill="none"/>`);
  if (k === 'magnet') b.push(`<path d="M28 66V44Q28 24 50 24Q72 24 72 44V66H60V46Q60 36 50 36Q40 36 40 46V66Z" fill="#d82a2a" ${sw(4)}/><path d="M28 58H40V66H28ZM60 58H72V66H60Z" fill="#fff" ${sw(3)}/>`);
  if (k === 'tnt') b.push(`<rect x="32" y="34" width="36" height="44" rx="5" fill="#d82a2a" ${sw(4)}/><path d="M32 46H68M32 66H68" stroke="${OL}" stroke-width="3"/><path d="M50 34Q52 22 62 18" stroke="${OL}" stroke-width="3" fill="none"/><path d="M62 18l6 -6M62 18l8 2M62 18l2 -8" stroke="#ffb02a" stroke-width="3"/>`);
  return svg(W, H, b.join(''));
}

window.CONVOY_ART = { rig, trailer, buck, bike, rod, buggy, van, jackal, badge };
})();
