/* SKY PINBALL — the printed art of the cabinet (SVG): Lulu the pilot, Puff the cloud spirit, Captain Gusto, the
   airship POMPOM and the pirate blimp, a floating island with its windmill, and the parts of the table (ball, flipper,
   pop bumper, SKY target, saucer, rope bridge), the lever and buttons. Print style: an ink outline, a flat colour with
   one hard shade and a highlight, round picture-book shapes. cab/cabinet.js turns each into an image.
   claude/bitbox-sky-spec.md §8. */
(function () {
'use strict';
const OL = '#1c2440';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
const nid = p => 'sk' + p + (++uid);
// a shape filled, a shade (and a highlight) clipped inside it, then its ink outline
function shaded(d, fill, shade, shadeD, o = {}) {
  const id = nid('c');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${o.hi ? `<path d="${o.hi}" fill="${o.hiC || '#fff'}" opacity="${o.hiA || 0.6}"/>` : ''}${o.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(o.w || 4)}/>`;
}
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
const pts = P => P.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('') + 'Z';
function star(cx, cy, r, rot = 0, k = 0.45) {
  const P = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * k : r; P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts(P);
}
const eye = (x, y, rx, ry, iris = '#1a8a9a') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x}" cy="${y + ry * 0.22}" rx="${rx * 0.78}" ry="${ry * 0.62}" fill="${iris}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.4}" rx="${rx * 0.42}" ry="${ry * 0.32}" fill="#fff"/><circle cx="${x - rx * 0.36}" cy="${y + ry * 0.45}" r="${rx * 0.2}" fill="#fff" opacity=".85"/>`;
const blush = (x, y, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#ff7a9a" opacity=".55"/>`;
const twinkle = (x, y, r, c = '#fff6c0') => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;
// a puffy cloud outline: bumps along the top, flat-ish underneath
function cloudD(x, y, w, h, n = 5) {
  let d = `M${x} ${y + h}`;
  for (let i = 0; i < n; i++) {
    const x0 = x + w * i / n, x1 = x + w * (i + 1) / n, bh = h * (0.7 + 0.3 * Math.sin(i * 2.1 + 1));
    d += `C${x0} ${y + h - bh * 1.25} ${x1} ${y + h - bh * 1.25} ${x1} ${y + h - (i === n - 1 ? 0 : h * 0.25)}`;
  }
  return d + `Q${x + w / 2} ${y + h * 1.12} ${x} ${y + h}Z`;
}

/* ---------------- Puff, the cloud spirit ---------------- */
function puffG(cx, cy, s = 1, o = {}) {
  const w = 120 * s, h = 70 * s;
  // the cloud: a soft body and five round bumps, drawn as one shape (an ink pass a little larger, then the white)
  const C = [[-40, 8, 24], [-18, -10, 26], [10, -16, 28], [34, -4, 24], [46, 12, 18], [-48, 16, 16]].map(([x, y, r]) => [cx + x * s, cy + y * s, r * s]);
  const body = [cx - w * 0.46, cy + 4 * s, w * 0.92, h * 0.42, h * 0.21];
  const shapes = (e, fill) => C.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + e}" fill="${fill}"/>`).join('') + `<rect x="${body[0] - e}" y="${body[1] - e}" width="${body[2] + e * 2}" height="${body[3] + e * 2}" rx="${body[4] + e}" fill="${fill}"/>`;
  const id = nid('p');
  let out = shapes(4 * s, OL) + shapes(0, '#ffffff');
  out += `<clipPath id="${id}">${shapes(0, '#000')}</clipPath><g clip-path="url(#${id})"><ellipse cx="${cx + 8 * s}" cy="${cy + 40 * s}" rx="${w * 0.6}" ry="${h * 0.4}" fill="#d4e4fa"/><ellipse cx="${cx - 26 * s}" cy="${cy - 18 * s}" rx="${14 * s}" ry="${7 * s}" fill="#fff"/></g>`;
  // the inner curls of the bumps
  out += `<path d="M${cx - 30 * s} ${cy - 2 * s}q6 -8 14 -6M${cx + 18 * s} ${cy - 8 * s}q8 -4 14 2" fill="none" stroke="#b8cce8" stroke-width="${2.6 * s}" stroke-linecap="round"/>`;
  const ex = 16 * s, ey = cy + 8 * s;
  if (o.happy || o.shut) out += `<path d="M${cx - ex - 7 * s} ${ey}Q${cx - ex} ${ey - 8 * s} ${cx - ex + 7 * s} ${ey}M${cx + ex - 7 * s} ${ey}Q${cx + ex} ${ey - 8 * s} ${cx + ex + 7 * s} ${ey}" fill="none" ${sw(3.6 * s)}/>`;
  else out += eye(cx - ex, ey, 6 * s, 8 * s, '#3a5aa8') + eye(cx + ex, ey, 6 * s, 8 * s, '#3a5aa8');
  out += blush(cx - 30 * s, ey + 9 * s, 8 * s) + blush(cx + 30 * s, ey + 9 * s, 8 * s);
  out += `<path d="M${cx - 6 * s} ${ey + 10 * s}Q${cx} ${ey + (o.happy ? 18 : 15) * s} ${cx + 6 * s} ${ey + 10 * s}" fill="${o.happy ? '#ff7a8a' : 'none'}" ${sw(3 * s)}/>`;
  if (o.blow) out += `<path d="M${cx + w * 0.55} ${cy}q20 -6 34 2M${cx + w * 0.55} ${cy + 12 * s}q22 0 40 10M${cx + w * 0.52} ${cy - 12 * s}q16 -10 30 -10" fill="none" stroke="#bfe6ff" stroke-width="${5 * s}" stroke-linecap="round"/>`;
  return out;
}
function puff(o = {}) { return svg(o.blow ? 220 : 170, 120, puffG(85, 66, 1.1, o)); }

/* ---------------- Lulu, the young pilot (waving from POMPOM's gondola, or on her own) ---------------- */
function luluG(cx, cy, s = 1, o = {}) {
  const S = v => v * s, X = v => cx + v * s, Y = v => cy + v * s;
  let out = '';
  // the scarf's tail flying behind
  out += shaded(`M${X(-14)} ${Y(40)}C${X(-60)} ${Y(30)} ${X(-80)} ${Y(50)} ${X(-104)} ${Y(36)}C${X(-92)} ${Y(56)} ${X(-70)} ${Y(66)} ${X(-40)} ${Y(60)}C${X(-30)} ${Y(58)} ${X(-20)} ${Y(56)} ${X(-10)} ${Y(54)}Z`, '#e8283a', '#a8142a', `M${X(-110)} ${Y(50)}L${X(0)} ${Y(56)}L${X(0)} ${Y(80)}L${X(-110)} ${Y(80)}Z`, { w: S(3.6) });
  // body: the flight jacket
  out += shaded(`M${X(-40)} ${Y(116)}C${X(-44)} ${Y(70)} ${X(-30)} ${Y(48)} ${X(0)} ${Y(46)}C${X(30)} ${Y(48)} ${X(44)} ${Y(70)} ${X(40)} ${Y(116)}Z`, '#8a5a32', '#5e3a1e', `M${X(10)} ${Y(40)}L${X(50)} ${Y(40)}L${X(50)} ${Y(120)}L${X(14)} ${Y(120)}Z`, { w: S(4) });
  out += `<path d="M${X(-22)} ${Y(52)}L${X(0)} ${Y(80)}L${X(22)} ${Y(52)}" fill="#f4e0c0" ${sw(S(3))}/>`;
  out += `<path d="M${X(0)} ${Y(80)}L${X(0)} ${Y(116)}" ${sw(S(3))}/>` + [92, 104].map(v => `<circle cx="${X(-6)}" cy="${Y(v)}" r="${S(3)}" fill="#ffc83a" ${sw(S(1.5))}/>`).join('');
  // the scarf round the neck
  out += shaded(`M${X(-26)} ${Y(46)}Q${X(0)} ${Y(64)} ${X(26)} ${Y(46)}L${X(24)} ${Y(58)}Q${X(0)} ${Y(74)} ${X(-24)} ${Y(58)}Z`, '#e8283a', '#a8142a', `M${X(-30)} ${Y(60)}Q${X(0)} ${Y(70)} ${X(30)} ${Y(58)}L${X(30)} ${Y(80)}L${X(-30)} ${Y(80)}Z`, { w: S(3.4) });
  // arm waving
  if (o.wave) out += shaded(`M${X(30)} ${Y(64)}C${X(48)} ${Y(52)} ${X(56)} ${Y(30)} ${X(58)} ${Y(14)}L${X(72)} ${Y(16)}C${X(70)} ${Y(38)} ${X(60)} ${Y(66)} ${X(40)} ${Y(82)}Z`, '#8a5a32', '#5e3a1e', `M${X(56)} ${Y(10)}L${X(80)} ${Y(10)}L${X(80)} ${Y(90)}L${X(50)} ${Y(90)}Z`, { w: S(3.6) }) + shaded(ell(X(66), Y(8), S(10), S(11)), '#ffe0c8', '#f2b89a', ell(X(72), Y(14), S(8), S(8)), { w: S(3.2) });
  // head
  out += shaded(ell(X(0), Y(10), S(36), S(34)), '#ffe0c8', '#f2b89a', ell(X(22), Y(24), S(26), S(30)), { w: S(4) });
  // hair under the cap: a brown bob with bangs
  out += shaded(`M${X(-38)} ${Y(4)}C${X(-42)} ${Y(30)} ${X(-36)} ${Y(42)} ${X(-24)} ${Y(42)}C${X(-26)} ${Y(30)} ${X(-24)} ${Y(14)} ${X(-16)} ${Y(4)}C${X(-6)} ${Y(14)} ${X(8)} ${Y(14)} ${X(18)} ${Y(4)}C${X(24)} ${Y(14)} ${X(26)} ${Y(30)} ${X(24)} ${Y(42)}C${X(36)} ${Y(42)} ${X(42)} ${Y(30)} ${X(38)} ${Y(4)}Z`, '#8a4a22', '#5e2e12', `M${X(10)} ${Y(-10)}L${X(50)} ${Y(-10)}L${X(50)} ${Y(50)}L${X(20)} ${Y(50)}Z`, { w: S(3.6) });
  // the aviator cap with ear flaps
  out += shaded(`M${X(-40)} ${Y(4)}C${X(-42)} ${Y(-34)} ${X(-16)} ${Y(-44)} ${X(0)} ${Y(-44)}C${X(16)} ${Y(-44)} ${X(42)} ${Y(-34)} ${X(40)} ${Y(4)}C${X(26)} ${Y(-4)} ${X(-26)} ${Y(-4)} ${X(-40)} ${Y(4)}Z`, '#6a4226', '#4a2a14', `M${X(8)} ${Y(-50)}L${X(50)} ${Y(-50)}L${X(50)} ${Y(10)}L${X(14)} ${Y(10)}Z`, { w: S(4), hi: ell(X(-16), Y(-30), S(12), S(6)), hiA: 0.3 });
  out += shaded(`M${X(-40)} ${Y(0)}C${X(-48)} ${Y(14)} ${X(-48)} ${Y(30)} ${X(-40)} ${Y(36)}C${X(-34)} ${Y(30)} ${X(-34)} ${Y(12)} ${X(-34)} ${Y(2)}Z`, '#6a4226', '#4a2a14', '', { w: S(3.4) });
  out += shaded(`M${X(40)} ${Y(0)}C${X(48)} ${Y(14)} ${X(48)} ${Y(30)} ${X(40)} ${Y(36)}C${X(34)} ${Y(30)} ${X(34)} ${Y(12)} ${X(34)} ${Y(2)}Z`, '#6a4226', '#4a2a14', '', { w: S(3.4) });
  // the goggles on the cap
  out += `<path d="M${X(-36)} ${Y(-14)}Q${X(0)} ${Y(-22)} ${X(36)} ${Y(-14)}" fill="none" stroke="#3a2a1a" stroke-width="${S(7)}"/>`;
  for (const gx of [-15, 15]) out += `<circle cx="${X(gx)}" cy="${Y(-20)}" r="${S(13)}" fill="#c8a050" ${sw(S(3.6))}/><circle cx="${X(gx)}" cy="${Y(-20)}" r="${S(9)}" fill="#5ac8f0" ${sw(S(2))}/><path d="M${X(gx - 5)} ${Y(-24)}l${S(5)} ${S(-3)}" stroke="#fff" stroke-width="${S(3)}" stroke-linecap="round"/>`;
  // face
  if (o.joy) out += `<path d="M${X(-21)} ${Y(14)}Q${X(-14)} ${Y(6)} ${X(-7)} ${Y(14)}M${X(7)} ${Y(14)}Q${X(14)} ${Y(6)} ${X(21)} ${Y(14)}" fill="none" ${sw(S(3.4))}/>`;
  else out += eye(X(-14), Y(14), S(6.5), S(9)) + eye(X(14), Y(14), S(6.5), S(9));
  out += blush(X(-24), Y(26), S(6)) + blush(X(24), Y(26), S(6));
  out += `<path d="M${X(-7)} ${Y(30)}Q${X(0)} ${Y(38)} ${X(7)} ${Y(30)}Z" fill="#d84a5a" ${sw(S(2.6))}/>`;
  return out;
}
function lulu(o = {}) { return svg(200, 190, luluG(90, 66, 1, o)); }

/* ---------------- Captain Gusto, the sky pirate ---------------- */
function gustoG(cx, cy, s = 1, o = {}) {
  const S = v => v * s, X = v => cx + v * s, Y = v => cy + v * s;
  let out = '';
  // red coat with gold buttons and epaulettes
  out += shaded(`M${X(-62)} ${Y(140)}C${X(-66)} ${Y(86)} ${X(-44)} ${Y(56)} ${X(0)} ${Y(54)}C${X(44)} ${Y(56)} ${X(66)} ${Y(86)} ${X(62)} ${Y(140)}Z`, '#c8283a', '#8a1426', `M${X(14)} ${Y(50)}L${X(80)} ${Y(50)}L${X(80)} ${Y(150)}L${X(20)} ${Y(150)}Z`, { w: S(4.4) });
  out += `<path d="M${X(-16)} ${Y(60)}L${X(0)} ${Y(140)}L${X(16)} ${Y(60)}" fill="#f2e2c0" ${sw(S(3))}/>`;
  for (const v of [92, 110, 128]) for (const sx of [-1, 1]) out += `<circle cx="${X(sx * 22)}" cy="${Y(v)}" r="${S(4)}" fill="#ffc83a" ${sw(S(2))}/>`;
  for (const sx of [-1, 1]) out += shaded(`M${X(sx * 30)} ${Y(64)}Q${X(sx * 54)} ${Y(56)} ${X(sx * 62)} ${Y(76)}L${X(sx * 34)} ${Y(80)}Z`, '#ffc83a', '#c88a10', '', { w: S(3) }) + [0, 1, 2, 3].map(i => `<path d="M${X(sx * (38 + i * 6))} ${Y(78)}l0 ${S(10)}" stroke="#ffc83a" stroke-width="${S(3)}" stroke-linecap="round"/>`).join('');
  // head: round and rosy
  out += shaded(ell(X(0), Y(14), S(46), S(44)), '#ffd8b8', '#f0a890', ell(X(28), Y(30), S(30), S(36)), { w: S(4.4) });
  // the beard and the great curled moustache
  out += shaded(`M${X(-34)} ${Y(30)}C${X(-36)} ${Y(62)} ${X(-14)} ${Y(74)} ${X(0)} ${Y(74)}C${X(14)} ${Y(74)} ${X(36)} ${Y(62)} ${X(34)} ${Y(30)}C${X(20)} ${Y(44)} ${X(-20)} ${Y(44)} ${X(-34)} ${Y(30)}Z`, '#2a1e1a', '#140c0a', '', { w: S(3.6), hi: ell(X(-12), Y(54), S(8), S(4)), hiA: 0.2 });
  out += shaded(`M${X(0)} ${Y(30)}C${X(-10)} ${Y(22)} ${X(-30)} ${Y(22)} ${X(-40)} ${Y(32)}C${X(-50)} ${Y(42)} ${X(-60)} ${Y(30)} ${X(-54)} ${Y(22)}C${X(-60)} ${Y(38)} ${X(-36)} ${Y(46)} ${X(-24)} ${Y(38)}C${X(-14)} ${Y(42)} ${X(-4)} ${Y(40)} ${X(0)} ${Y(36)}C${X(4)} ${Y(40)} ${X(14)} ${Y(42)} ${X(24)} ${Y(38)}C${X(36)} ${Y(46)} ${X(60)} ${Y(38)} ${X(54)} ${Y(22)}C${X(60)} ${Y(30)} ${X(50)} ${Y(42)} ${X(40)} ${Y(32)}C${X(30)} ${Y(22)} ${X(10)} ${Y(22)} ${X(0)} ${Y(30)}Z`, '#2a1e1a', '#140c0a', '', { w: S(3.2) });
  // nose, eyes, brows
  out += shaded(ell(X(0), Y(18), S(10), S(8)), '#ffb898', '#e88a70', ell(X(4), Y(22), S(8), S(5)), { w: S(3) });
  if (o.laugh) out += `<path d="M${X(-26)} ${Y(4)}Q${X(-18)} ${Y(-4)} ${X(-10)} ${Y(4)}M${X(10)} ${Y(4)}Q${X(18)} ${Y(-4)} ${X(26)} ${Y(4)}" fill="none" ${sw(S(3.6))}/><path d="M${X(-14)} ${Y(48)}Q${X(0)} ${Y(66)} ${X(14)} ${Y(48)}Z" fill="#c8283a" ${sw(S(3))}/>`;
  else out += eye(X(-18), Y(2), S(6), S(7), '#5a2a1a') + eye(X(18), Y(2), S(6), S(7), '#5a2a1a');
  out += `<path d="M${X(-30)} ${Y(-12)}L${X(-8)} ${Y(-6)}M${X(30)} ${Y(-12)}L${X(8)} ${Y(-6)}" ${sw(S(5))}/>`;
  out += blush(X(-30), Y(16), S(7)) + blush(X(30), Y(16), S(7));
  // the bicorne, navy with gold trim and the yellow lightning bolt
  out += shaded(`M${X(-78)} ${Y(-14)}C${X(-60)} ${Y(-24)} ${X(-40)} ${Y(-70)} ${X(0)} ${Y(-74)}C${X(40)} ${Y(-70)} ${X(60)} ${Y(-24)} ${X(78)} ${Y(-14)}C${X(40)} ${Y(-30)} ${X(-40)} ${Y(-30)} ${X(-78)} ${Y(-14)}Z`, '#22284a', '#121630', `M${X(10)} ${Y(-80)}L${X(90)} ${Y(-80)}L${X(90)} ${Y(0)}L${X(20)} ${Y(0)}Z`, { w: S(4.4), hi: ell(X(-24), Y(-52), S(16), S(6)), hiA: 0.2 });
  out += `<path d="M${X(-74)} ${Y(-16)}C${X(-40)} ${Y(-31)} ${X(40)} ${Y(-31)} ${X(74)} ${Y(-16)}" fill="none" stroke="#ffc83a" stroke-width="${S(5)}" stroke-linecap="round"/>`;
  out += shaded(`M${X(4)} ${Y(-66)}L${X(-10)} ${Y(-44)}L${X(0)} ${Y(-44)}L${X(-6)} ${Y(-26)}L${X(12)} ${Y(-50)}L${X(2)} ${Y(-50)}L${X(10)} ${Y(-66)}Z`, '#ffe03a', '#e8a010', '', { w: S(2.6) });
  // a pistol of a pointing finger (the laugh pose)
  if (o.point) out += shaded(`M${X(52)} ${Y(96)}C${X(70)} ${Y(84)} ${X(88)} ${Y(80)} ${X(100)} ${Y(76)}L${X(104)} ${Y(86)}C${X(92)} ${Y(92)} ${X(76)} ${Y(104)} ${X(60)} ${Y(112)}Z`, '#c8283a', '#8a1426', '', { w: S(3.4) }) + shaded(ell(X(108), Y(80), S(10), S(9)), '#ffd8b8', '#f0a890', '', { w: S(3) });
  return out;
}
function gusto(o = {}) { return svg(240, 230, gustoG(110, 86, 1, o)); }

/* ---------------- POMPOM, the airship (red and white envelope, a wooden gondola, a propeller) ---------------- */
function pompomG(cx, cy, s = 1, o = {}) {
  const S = v => v * s, X = v => cx + v * s, Y = v => cy + v * s, rx = S(120), ry = S(50);
  let out = '';
  const env = ell(X(0), Y(0), rx, ry), id = nid('e');
  // the tail fins
  for (const [dy, k] of [[-1, 1], [1, 1]]) out += shaded(`M${X(-96)} ${Y(dy * 14)}L${X(-150)} ${Y(dy * 56)}L${X(-140)} ${Y(dy * 10)}Z`, '#e8283a', '#a8142a', '', { w: S(3.6) });
  out += shaded(`M${X(-100)} ${Y(-4)}L${X(-156)} ${Y(-6)}L${X(-156)} ${Y(6)}L${X(-100)} ${Y(4)}Z`, '#e8283a', '#a8142a', '', { w: S(3.2) });
  // the envelope: stripes clipped in, a hard shade underneath, a shine on top
  out += `<clipPath id="${id}"><path d="${env}"/></clipPath><path d="${env}" fill="#fff6ea"/><g clip-path="url(#${id})">`;
  for (let i = -6; i <= 6; i++) { const x = X(i * 20); out += `<path d="M${x - S(5)} ${Y(-60)}Q${x - S(5) + i * S(3)} ${Y(0)} ${x - S(5)} ${Y(60)}L${x + S(5)} ${Y(60)}Q${x + S(5) + i * S(3)} ${Y(0)} ${x + S(5)} ${Y(-60)}Z" fill="#e8283a"/>`; }
  out += `<path d="${ell(X(10), Y(34), S(140), S(30))}" fill="#1c2440" opacity=".22"/><path d="${ell(X(-30), Y(-26), S(60), S(12))}" fill="#fff" opacity=".55"/></g><path d="${env}" fill="none" ${sw(S(4.4))}/>`;
  // the nose cap and the name band
  out += `<path d="M${X(112)} ${Y(-20)}Q${X(126)} ${Y(0)} ${X(112)} ${Y(20)}" fill="#ffc83a" ${sw(S(3.4))}/>`;
  out += `<path d="M${X(-20)} ${Y(-48)}Q${X(-24)} ${Y(0)} ${X(-20)} ${Y(48)}" fill="none" stroke="#ffc83a" stroke-width="${S(6)}"/>`;
  // ropes down to the gondola
  out += `<path d="M${X(-50)} ${Y(42)}L${X(-36)} ${Y(66)}M${X(50)} ${Y(42)}L${X(36)} ${Y(66)}M${X(0)} ${Y(50)}L${X(0)} ${Y(66)}" ${sw(S(2.4))}/>`;
  // the gondola: planks, round windows, a rail
  out += shaded(`M${X(-48)} ${Y(64)}L${X(48)} ${Y(64)}L${X(40)} ${Y(92)}Q${X(0)} ${Y(100)} ${X(-40)} ${Y(92)}Z`, '#b0763a', '#7a4a22', `M${X(-60)} ${Y(82)}L${X(60)} ${Y(82)}L${X(60)} ${Y(110)}L${X(-60)} ${Y(110)}Z`, { w: S(3.6) });
  out += `<path d="M${X(-46)} ${Y(72)}L${X(46)} ${Y(72)}" stroke="#7a4a22" stroke-width="${S(2)}"/>` + [-24, 0, 24].map(x => `<circle cx="${X(x)}" cy="${Y(80)}" r="${S(5)}" fill="#ffe27a" ${sw(S(2))}/>`).join('');
  out += `<path d="M${X(-52)} ${Y(62)}L${X(52)} ${Y(62)}" ${sw(S(4))}/>`;
  // the propeller at the back of the gondola
  out += `<path d="M${X(-48)} ${Y(76)}L${X(-62)} ${Y(76)}" ${sw(S(3))}/>` + shaded(ell(X(-66), Y(76), S(5), S(22)), '#d8d4c8', '#a8a49a', '', { w: S(2.6) });
  if (o.lulu) out += luluG(X(8), Y(28), s * 0.36, { wave: 1 });
  return out;
}
function pompom(o = {}) { return svg(330, 220, pompomG(170, 84, 1, o) + (o.lulu ? '' : '')); }
function pompomLulu() {
  // Lulu leaning out of the gondola, waving (drawn before the gondola's front)
  const cx = 170, cy = 84;
  let body = '';
  body += pompomG(cx, cy, 1);
  body += luluG(cx + 6, cy + 30, 0.42, { wave: 1 });
  // the gondola's front edge again over her waist
  body += `<path d="M${cx - 48} ${cy + 64}L${cx + 48} ${cy + 64}L${cx + 46} ${cy + 72}L${cx - 46} ${cy + 72}Z" fill="#b0763a" ${sw(3.4)}/><path d="M${cx - 52} ${cy + 62}L${cx + 52} ${cy + 62}" ${sw(4)}/>`;
  return svg(330, 220, body);
}

/* ---------------- the pirate blimp: purple, a storm-cloud patch with a bolt, a black longboat ---------------- */
function blimp() {
  const cx = 160, cy = 76, env = ell(cx, cy, 120, 46), id = nid('b');
  let out = '';
  for (const dy of [-1, 1]) out += shaded(`M${cx - 96} ${cy + dy * 12}L${cx - 156} ${cy + dy * 60}L${cx - 140} ${cy + dy * 10}Z`, '#5a2a7a', '#3a164e', '', { w: 3.6 });
  out += `<clipPath id="${id}"><path d="${env}"/></clipPath><path d="${env}" fill="#8a4ab0"/><g clip-path="url(#${id})">`;
  for (let i = -6; i <= 6; i++) out += `<path d="M${cx + i * 20} ${cy - 60}Q${cx + i * 23} ${cy} ${cx + i * 20} ${cy + 60}" fill="none" stroke="#6a2e8a" stroke-width="3"/>`;
  out += `<path d="${ell(cx + 10, cy + 32, 140, 28)}" fill="#1c1030" opacity=".35"/><path d="${ell(cx - 30, cy - 24, 60, 10)}" fill="#fff" opacity=".3"/></g><path d="${env}" fill="none" ${sw(4.4)}/>`;
  // ragged patches
  out += `<path d="M${cx - 70} ${cy - 10}l18 -4l2 14l-18 4z" fill="#6a2e8a" ${sw(2)}/><path d="M${cx - 64} ${cy - 10}l4 10M${cx - 58} ${cy - 12}l4 10" ${sw(1.6)}/>`;
  // the storm-cloud mark with its bolt
  out += shaded(cloudD(cx + 6, cy - 22, 66, 30, 4), '#22263a', '#121626', '', { w: 3 });
  out += shaded(`M${cx + 42} ${cy - 22}L${cx + 30} ${cy}L${cx + 40} ${cy}L${cx + 32} ${cy + 22}L${cx + 54} ${cy - 6}L${cx + 44} ${cy - 6}L${cx + 52} ${cy - 22}Z`, '#ffe03a', '#e8a010', '', { w: 2.6 });
  // the longboat
  out += `<path d="M${cx - 40} ${cy + 40}L${cx - 30} ${cy + 62}M${cx + 40} ${cy + 40}L${cx + 30} ${cy + 62}" ${sw(2.4)}/>`;
  out += shaded(`M${cx - 70} ${cy + 60}L${cx + 70} ${cy + 60}Q${cx + 60} ${cy + 88} ${cx} ${cy + 90}Q${cx - 60} ${cy + 88} ${cx - 70} ${cy + 60}Z`, '#2a2430', '#16121c', '', { w: 3.6 });
  out += `<path d="M${cx + 70} ${cy + 60}l12 -12" ${sw(3)}/><path d="M${cx - 50} ${cy + 66}h100" stroke="#ffc83a" stroke-width="2.4"/>`;
  // the skull-and-cloud flag
  out += `<path d="M${cx - 60} ${cy + 60}L${cx - 60} ${cy + 22}" ${sw(3)}/><path d="M${cx - 60} ${cy + 22}l-30 6l8 8l-8 8l30 -4z" fill="#1c1c24" ${sw(2.4)}/><circle cx="${cx - 74}" cy="${cy + 32}" r="5" fill="#fff"/>`;
  // propellers
  out += [-110, 110].map(dx => `<path d="M${cx + dx * 0.8} ${cy + 20}L${cx + dx} ${cy + 26}" ${sw(3)}/><ellipse cx="${cx + dx}" cy="${cy + 26}" rx="4" ry="18" fill="#d8d4c8" ${sw(2.4)}/>`).join('');
  return svg(320, 180, out);
}

/* ---------------- a floating island: grass on top, a rocky underside with roots, a windmill, a cottage ---------------- */
function islandG(cx, cy, w, o = {}) {
  const h = w * 0.62, top = `M${cx - w / 2} ${cy}Q${cx - w * 0.3} ${cy - w * 0.08} ${cx} ${cy - w * 0.06}Q${cx + w * 0.3} ${cy - w * 0.08} ${cx + w / 2} ${cy}`;
  let out = '';
  // the rock underneath, coming to a point
  out += shaded(`${top}L${cx + w * 0.36} ${cy + h * 0.3}L${cx + w * 0.12} ${cy + h * 0.62}L${cx} ${cy + h}L${cx - w * 0.14} ${cy + h * 0.6}L${cx - w * 0.38} ${cy + h * 0.32}Z`, '#a8784a', '#6e4a2a', `M${cx + w * 0.02} ${cy - 10}L${cx + w} ${cy - 10}L${cx + w} ${cy + h + 10}L${cx} ${cy + h + 10}Z`, { w: 4, extra: [0.2, 0.42, 0.62].map((k, i) => `<path d="M${cx - w * 0.4 + w * k * 0.4} ${cy + h * k}l${w * 0.3} ${h * 0.04}" stroke="#5a3a1e" stroke-width="3" opacity=".6"/>`).join('') });
  // roots dangling
  out += [[-0.2, 0.42], [0.18, 0.5], [0.04, 0.84]].map(([dx, dy]) => `<path d="M${cx + w * dx} ${cy + h * dy}q-6 ${h * 0.12} 4 ${h * 0.2}" fill="none" stroke="#5a7a2a" stroke-width="3" stroke-linecap="round"/>`).join('');
  // the grass cap
  out += shaded(`${top}Q${cx + w * 0.5} ${cy + w * 0.06} ${cx + w * 0.36} ${cy + w * 0.08}Q${cx + w * 0.2} ${cy + w * 0.03} ${cx} ${cy + w * 0.1}Q${cx - w * 0.22} ${cy + w * 0.04} ${cx - w * 0.38} ${cy + w * 0.09}Q${cx - w * 0.52} ${cy + w * 0.06} ${cx - w / 2} ${cy}Z`, '#6ac83a', '#3a9a2a', `M${cx - w} ${cy + w * 0.02}L${cx + w} ${cy + w * 0.02}L${cx + w} ${cy + w}L${cx - w} ${cy + w}Z`, { w: 4, hi: ell(cx - w * 0.2, cy - w * 0.05, w * 0.16, w * 0.02), hiA: 0.4 });
  if (o.mill !== false) {   // the windmill
    const mx = cx - w * 0.18, my = cy - w * 0.06, mh = w * 0.34;
    out += shaded(`M${mx - mh * 0.2} ${my}L${mx - mh * 0.13} ${my - mh}L${mx + mh * 0.13} ${my - mh}L${mx + mh * 0.2} ${my}Z`, '#f4ead8', '#d0c0a0', `M${mx} ${my - mh - 4}L${mx + mh} ${my - mh - 4}L${mx + mh} ${my + 4}L${mx + 2} ${my + 4}Z`, { w: 3.4 });
    out += shaded(`M${mx - mh * 0.17} ${my - mh}Q${mx} ${my - mh * 1.32} ${mx + mh * 0.17} ${my - mh}Z`, '#c84a3a', '#8a2a1e', '', { w: 3.2 });
    out += `<path d="M${mx - 5} ${my}v-${mh * 0.22}h10v${mh * 0.22}" fill="#7a4a22" ${sw(2.4)}/>`;
    const hx = mx, hy = my - mh * 0.92;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (o.turn || 0.35), c = Math.cos(a), s2 = Math.sin(a), L = mh * 0.85, W = mh * 0.12; const p = (u, v) => `${(hx + c * u - s2 * v).toFixed(1)} ${(hy + s2 * u + c * v).toFixed(1)}`; out += `<path d="M${p(mh * 0.08, -W * 0.15)}L${p(L, -W)}L${p(L, W * 0.6)}L${p(mh * 0.08, W * 0.15)}Z" fill="#f4e4b8" ${sw(2.6)}/><path d="M${p(mh * 0.2, -W * 0.3)}L${p(L, -W * 0.25)}" stroke="#b09060" stroke-width="1.6"/>`; }
    out += `<circle cx="${hx}" cy="${hy}" r="${mh * 0.06}" fill="#7a4a22" ${sw(2.4)}/>`;
  }
  if (o.house !== false) {   // a cottage with a red roof and a tree
    const x = cx + w * 0.18, y = cy - w * 0.04, s2 = w * 0.1;
    out += shaded(`M${x - s2} ${y}L${x - s2} ${y - s2 * 0.9}L${x + s2} ${y - s2 * 0.9}L${x + s2} ${y}Z`, '#fff2d8', '#e0cca8', '', { w: 3 }) + shaded(`M${x - s2 * 1.25} ${y - s2 * 0.8}L${x} ${y - s2 * 1.9}L${x + s2 * 1.25} ${y - s2 * 0.8}Z`, '#e8483a', '#a82a1e', '', { w: 3 }) + `<rect x="${x - s2 * 0.3}" y="${y - s2 * 0.6}" width="${s2 * 0.4}" height="${s2 * 0.4}" fill="#ffd23f" ${sw(2)}/>`;
    const tx = cx + w * 0.38, ty = cy - w * 0.03;
    out += `<path d="M${tx} ${ty}v-${w * 0.08}" ${sw(4)}/>` + shaded(ell(tx, ty - w * 0.13, w * 0.07, w * 0.08), '#4ab83a', '#2a7a2a', ell(tx + w * 0.04, ty - w * 0.09, w * 0.06, w * 0.06), { w: 3 });
  }
  return out;
}
function island(o = {}) { return svg(260, 200, islandG(130, 60, 230, o)); }

/* ---------------- the table's parts ---------------- */
function ball() {
  return svg(60, 60, shaded(ell(30, 30, 24, 24), '#c8d0dc', '#7a8496', ell(40, 42, 24, 22), { w: 3.6, hi: ell(22, 20, 8, 6), hiA: 0.95 }) + `<path d="M14 34q6 10 18 12" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>`);
}
function flipper() {
  const d = 'M22 30C10 30 6 18 14 12C20 7 30 9 34 12L150 34C156 36 156 44 150 46L34 48C28 50 22 44 22 30Z';
  return svg(170, 70, shaded(d, '#fff6ea', '#d8ccb8', 'M0 40L170 40L170 70L0 70Z', { w: 3.6, hi: 'M30 16L140 34L140 36L30 22Z', hiA: 0.7 }) + `<path d="M26 26L148 40" stroke="#e8283a" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="28" r="7" fill="#ffc83a" ${sw(2.6)}/>`);
}
function bumper(top = '#ffd23f', ring = '#e8283a') {
  let out = '';
  out += shaded('M14 70L14 54L106 54L106 70Q60 86 14 70Z', '#2a3a6a', '#1a2448', '', { w: 3.4 });
  out += shaded(ell(60, 56, 46, 14), ring, '#a8142a', ell(70, 64, 40, 10), { w: 3.4 });
  out += shaded('M20 52L26 26L94 26L100 52Q60 64 20 52Z', '#fff6ea', '#d8ccb8', 'M70 20L110 20L110 70L72 70Z', { w: 3.4 });
  out += shaded(ell(60, 24, 38, 12), top, '#c89a10', ell(66, 30, 30, 8), { w: 3.6, hi: ell(46, 20, 12, 4), hiA: 0.8 });
  out += `<path d="${star(60, 24, 9, 0, 0.45)}" fill="#fff" opacity=".9"/>`;
  return svg(120, 90, out);
}
function target() {   // the SKY drop targets: three red plates with a letter each
  let out = '';
  ['S', 'K', 'Y'].forEach((ch, i) => {
    const x = 10 + i * 46;
    out += shaded(`M${x} 14L${x + 40} 14L${x + 40} 70L${x} 70Z`, '#e8283a', '#a8142a', `M${x + 26} 10L${x + 44} 10L${x + 44} 74L${x + 28} 74Z`, { w: 3.4, hi: `M${x + 5} 18L${x + 14} 18L${x + 14} 46L${x + 5} 46Z`, hiA: 0.35 });
    out += `<text x="${x + 20}" y="54" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="34" fill="#fff6ea" stroke="${OL}" stroke-width="2">${ch}</text>`;
  });
  out += shaded('M4 70L150 70L150 82L4 82Z', '#3a4a7a', '#22305a', '', { w: 3 });
  return svg(156, 90, out);
}
function bridge() {   // the rope bridge: planks climbing to the right
  let out = '';
  for (let i = 0; i < 9; i++) { const x = 14 + i * 16, y = 100 - i * 10; out += shaded(`M${x} ${y}L${x + 14} ${y - 4}L${x + 14} ${y + 8}L${x} ${y + 12}Z`, '#c8904a', '#8a5a2a', '', { w: 2.4 }); }
  out += `<path d="M10 92Q80 70 158 2M10 116Q80 94 158 26" fill="none" stroke="#a87a3a" stroke-width="4" stroke-linecap="round"/>`;
  for (let i = 0; i < 9; i++) { const x = 18 + i * 16; out += `<path d="M${x} ${90 - i * 10}L${x} ${104 - i * 10}" stroke="#a87a3a" stroke-width="2"/>`; }
  return svg(170, 124, out);
}
function saucer() {
  return svg(90, 60, shaded(ell(45, 34, 38, 18), '#4a2a7a', '#2a144a', '', { w: 3.6 }) + shaded(ell(45, 32, 24, 10), '#1a0c30', '#0c0618', '', { w: 3 }) + `<path d="${ell(45, 34, 38, 18)}" fill="none" stroke="#c87aff" stroke-width="2" stroke-dasharray="5 5"/>`);
}
function lens() {   // the Star Lens: a gold-rimmed crystal with a star inside
  return svg(100, 100, shaded(ell(50, 50, 40, 40), '#ffc83a', '#c88a10', '', { w: 4 }) + shaded(ell(50, 50, 30, 30), '#bff6ff', '#7ad0f0', ell(60, 62, 26, 24), { w: 3, hi: ell(40, 38, 10, 7), hiA: 0.9 }) + `<path d="${star(50, 52, 16)}" fill="#fff6c0" ${sw(2.4)}/>` + twinkle(82, 18, 10) + twinkle(16, 80, 7));
}
function lighthouse() {
  let out = '';
  out += shaded('M34 150L42 50L78 50L86 150Z', '#fff6ea', '#d8ccb8', 'M62 40L100 40L100 160L66 160Z', { w: 3.6, extra: [70, 100, 130].map(y => `<path d="M${30 + (150 - y) * 0.08} ${y}L${90 - (150 - y) * 0.08} ${y}L${90 - (150 - y + 14) * 0.08} ${y + 14}L${30 + (150 - y + 14) * 0.08} ${y + 14}Z" fill="#e8283a"/>`).join('') });
  out += shaded('M36 50L84 50L84 42L36 42Z', '#2a3a6a', '#1a2448', '', { w: 3 }) + shaded('M44 42L44 22L76 22L76 42Z', '#ffe27a', '#e8b030', '', { w: 3 }) + shaded('M40 22L60 6L80 22Z', '#e8283a', '#a8142a', '', { w: 3 });
  out += `<path d="${star(60, 32, 7)}" fill="#fff" />`;
  return svg(120, 160, out);
}
// the cabinet's controls, drawn as on the panel
function lever() {
  return svg(100, 130, shaded(ell(50, 112, 40, 12), '#2a2a3a', '#1a1a26', '', { w: 3.6 }) + `<path d="M50 112L50 40" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M50 112L50 40" stroke="#b8bcc8" stroke-width="6" stroke-linecap="round"/>` + shaded(ell(50, 34, 24, 24), '#e8283a', '#a8142a', ell(58, 44, 20, 18), { w: 3.6, hi: ell(42, 24, 8, 6), hiA: 0.8 }));
}
function button(top, side) {
  return svg(100, 80, shaded('M10 40L10 54Q50 72 90 54L90 40Z', side, side, '', { w: 3.4 }) + shaded(ell(50, 40, 40, 16), top, side, ell(58, 48, 34, 12), { w: 3.6, hi: ell(38, 34, 14, 5), hiA: 0.7 }));
}

window.SKY_ART = {
  puff, lulu, gusto, pompom, pompomLulu, blimp, island, ball, flipper, bumper, target, bridge, saucer, lens, lighthouse, lever, button,
};
})();
