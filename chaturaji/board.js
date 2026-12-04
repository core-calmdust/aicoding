/* チャトラジ — the 2D board (SVG): an ashtapada of 8×8 squares in a carved frame, the four armies as lacquered discs with the
   silhouette of their kind (king's parasol, elephant, horse, boat, pawn), the long dice (pāśaka) on the tray beside the
   army whose turn it is. window.ChtBoard. Units: one square = U (100); the board's centre is (0, 0).
   Looks (html[data-bd] and the new-game dialog): sandal (sandalwood and ebony, the default) · cloth (a madder-red
   chaupar cloth with gold thread) · marble (Makrana marble with pietra dura) · teak (teak and brass). */
(function () {
'use strict';
const U = 100, M = 130, HALF = 4 * U + M;
const VB = [-HALF, -HALF, HALF * 2, HALF * 2];
// the armies (seat → colour): 0 black · 1 green · 2 yellow · 3 red (the reference picture)
const COL = ['#2a2623', '#2f7a43', '#e0ac22', '#c0301f'];
const COL_HI = ['#6b625a', '#7fc98a', '#ffe17a', '#ff7a5c'];
const COL_LO = ['#0c0a09', '#123b1f', '#8a5a07', '#5e0e07'];
const INK = ['#f1dfb8', '#fff3d6', '#3b2304', '#fff1dc'];
const LOOKS = ['sandal', 'cloth', 'marble', 'teak'];
const LOOK = {
  sandal: { sq: ['#e2bb84', '#c9995c'], line: '#3a2410', frame: ['#5a2f17', '#2c1409'], inlay: '#f3e3c0', mark: '#5a3414', rim: '#c79a4a' },
  cloth: { sq: ['#b2301f', '#8e2015'], line: '#f0c75a', frame: ['#e09a2c', '#a8611a'], inlay: '#ffe7a3', mark: '#f6d27a', rim: '#ffd98a' },
  marble: { sq: ['#f4f1ea', '#d9d4ca'], line: '#2b2a33', frame: ['#ebe6dc', '#b9b2a4'], inlay: '#2c4fa8', mark: '#b3331f', rim: '#c9a24c' },
  teak: { sq: ['#9a6434', '#7a4a22'], line: '#e8c46a', frame: ['#3c2414', '#1c0f06'], inlay: '#e8c46a', mark: '#e8c46a', rim: '#e8c46a' },
};
let idn = 0; const newId = () => 'cb' + (++idn).toString(36) + Math.random().toString(36).slice(2, 5);
const X = c => (c - 3.5) * U, Y = r => (3.5 - r) * U;

// the silhouettes (drawn in a 100×100 box round 0, 0)
const ICON = {
  1: 'M-22 2 C-22 -18 22 -18 22 2 Z M-3 -17 C-3 -23 3 -23 3 -17 C6 -19 9 -24 4 -29 C2 -31 -2 -31 -4 -29 C-9 -24 -6 -19 -3 -17 Z M-2.6 2 H2.6 V20 H-2.6 Z M-15 20 H15 C16 24 14 27 10 27 H-10 C-14 27 -16 24 -15 20 Z',
  2: 'M-30 18 V2 C-30 -13 -20 -22 -4 -23 C6 -24 14 -21 19 -15 C27 -15 32 -8 32 2 C32 12 29 19 26 26 C25 29 21 29 21 26 C22 20 24 15 24 9 C22 11 20 12 18 11 V22 H10 V9 H-6 V22 H-14 V9 H-22 V22 H-30 Z M6 -14 C-4 -14 -8 -4 -4 6 C4 6 10 -2 6 -14 Z',
  3: 'M-15 28 C-17 13 -13 2 -7 -6 C-11 -10 -13 -16 -11 -23 L-4 -17 C0 -27 11 -31 19 -25 C27 -19 31 -9 31 0 C31 6 27 8 23 6 C19 4 15 4 11 8 C15 15 19 21 21 28 Z',
  4: 'M-38 0 C-32 -2 -28 4 -22 6 H22 C28 4 32 -2 38 0 C36 14 24 24 0 24 C-24 24 -36 14 -38 0 Z M-4 4 V-27 H2 V4 Z M2 -25 C14 -20 20 -12 22 0 H2 Z M-38 0 C-40 -6 -36 -12 -30 -10 C-34 -7 -34 -3 -32 -1 Z M38 0 C40 -6 36 -12 30 -10 C34 -7 34 -3 32 -1 Z',
  5: 'M-13 24 C-13 12 -9 6 -6 3 C-14 -1 -13 -17 0 -17 C13 -17 14 -1 6 3 C9 6 13 12 13 24 Z',
};
function defs(id, look, opt) {
  const L = LOOK[look] || LOOK.sandal; opt = opt || {};
  let h = `<radialGradient id="${id}sq" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="${L.sq[0]}"/><stop offset="1" stop-color="${L.sq[1]}"/></radialGradient>`;
  h += `<linearGradient id="${id}fr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L.frame[0]}"/><stop offset=".55" stop-color="${L.frame[1]}"/><stop offset="1" stop-color="${L.frame[0]}"/></linearGradient>`;
  for (let k = 0; k < 4; k++) h += `<radialGradient id="${id}p${k}" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="${COL_HI[k]}"/><stop offset=".55" stop-color="${COL[k]}"/><stop offset="1" stop-color="${COL_LO[k]}"/></radialGradient>`;
  h += `<radialGradient id="${id}gold" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff2c2"/><stop offset=".45" stop-color="#d7a646"/><stop offset="1" stop-color="#7a5418"/></radialGradient>`;
  h += `<linearGradient id="${id}die" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#ecdcb8"/><stop offset="1" stop-color="#b99a66"/></linearGradient>`;
  h += `<filter id="${id}sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#000" flood-opacity=".45"/></filter>`;
  if (!opt.mini) {
    if (look === 'sandal' || look === 'teak') h += `<filter id="${id}grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .07" numOctaves="2" seed="${look === 'teak' ? 7 : 3}"/><feColorMatrix values="0 0 0 0 ${look === 'teak' ? .22 : .35}  0 0 0 0 ${look === 'teak' ? .12 : .2}  0 0 0 0 .05  0 0 0 .55 -.18"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
    if (look === 'marble') h += `<filter id="${id}grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency=".006" numOctaves="3" seed="11"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .44  0 0 0 0 .48  0 0 0 -1.6 .9"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
    if (look === 'cloth') h += `<pattern id="${id}weave" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 2H8M0 6H8" stroke="rgba(0,0,0,.12)" stroke-width="1.6"/><path d="M2 0V8M6 0V8" stroke="rgba(255,220,180,.07)" stroke-width="1.4"/></pattern>`;
  }
  return h;
}
// a small lotus / rosette (the thrones, the frame's corners)
function rosette(x, y, r, fill, stroke, n) {
  n = n || 8; let p = '';
  for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n, a1 = a - Math.PI / n * .55, a2 = a + Math.PI / n * .55; p += `M${x} ${y} Q${(x + Math.cos(a1) * r * 1.05).toFixed(1)} ${(y + Math.sin(a1) * r * 1.05).toFixed(1)} ${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)} Q${(x + Math.cos(a2) * r * 1.05).toFixed(1)} ${(y + Math.sin(a2) * r * 1.05).toFixed(1)} ${x} ${y}Z`; }
  return `<path d="${p}" fill="${fill}" stroke="${stroke}" stroke-width="${(r * .08).toFixed(1)}"/><circle cx="${x}" cy="${y}" r="${(r * .28).toFixed(1)}" fill="${stroke}"/>`;
}
// the board (drawn unrotated; the page turns the group). opt: { mini, thrones: [square→seat] }
function base(id, look, opt) {
  const L = LOOK[look] || LOOK.sandal; opt = opt || {};
  const B = 4 * U, F = M - 18;
  let h = `<rect x="${-B - F}" y="${-B - F}" width="${(B + F) * 2}" height="${(B + F) * 2}" rx="${opt.mini ? 18 : 26}" fill="url(#${id}fr)" ${opt.mini ? '' : `filter="url(#${id}sh)"`}/>`;
  if (!opt.mini && (look === 'sandal' || look === 'teak')) h += `<rect x="${-B - F}" y="${-B - F}" width="${(B + F) * 2}" height="${(B + F) * 2}" rx="26" fill="#000" filter="url(#${id}grain)" opacity=".8"/>`;
  // the frame's inlay: a double line and corner rosettes
  h += `<rect x="${-B - F + 16}" y="${-B - F + 16}" width="${(B + F - 16) * 2}" height="${(B + F - 16) * 2}" rx="14" fill="none" stroke="${L.inlay}" stroke-width="${opt.mini ? 6 : 4}" opacity=".9"/>`;
  if (!opt.mini) {
    h += `<rect x="${-B - F + 28}" y="${-B - F + 28}" width="${(B + F - 28) * 2}" height="${(B + F - 28) * 2}" rx="8" fill="none" stroke="${L.inlay}" stroke-width="1.6" opacity=".6"/>`;
    // a running border of small lozenges (the inlaid band)
    let lz = ''; const R = B + F - 22, n = 22;
    for (let side = 0; side < 4; side++) for (let i = 1; i < n; i++) { const t = -R + i * (R * 2 / n); const [x, y] = side === 0 ? [t, -R] : side === 1 ? [R, t] : side === 2 ? [t, R] : [-R, t]; lz += `M${x.toFixed(1)} ${(y - 5).toFixed(1)}l5 5l-5 5l-5 -5z`; }
    h += `<path d="${lz}" fill="${L.inlay}" opacity=".75"/>`;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) h += rosette(sx * (B + F - 22), sy * (B + F - 22), 16, L.rim, L.frame[1], 8);
    if (look === 'marble') { // pietra dura: small flowers of lapis, carnelian and malachite along the frame
      const cols = ['#2c4fa8', '#b3331f', '#2f7a4a', '#c9822a']; let fl = '';
      for (let side = 0; side < 4; side++) for (let i = 0; i < 3; i++) { const t = (i - 1) * B * .66, [x, y] = side === 0 ? [t, -B - F / 2] : side === 1 ? [B + F / 2, t] : side === 2 ? [t, B + F / 2] : [-B - F / 2, t]; fl += rosette(x, y, 15, cols[(side + i) % 4], '#c9a24c', 6); }
      h += fl;
    }
  }
  // the squares (uncheckered, as the ashtapada)
  h += `<rect x="${-B}" y="${-B}" width="${B * 2}" height="${B * 2}" fill="url(#${id}sq)"/>`;
  if (!opt.mini && look !== 'cloth') h += `<rect x="${-B}" y="${-B}" width="${B * 2}" height="${B * 2}" fill="#000" filter="url(#${id}grain)" opacity="${look === 'marble' ? .55 : .7}"/>`;
  if (!opt.mini && look === 'cloth') h += `<rect x="${-B}" y="${-B}" width="${B * 2}" height="${B * 2}" fill="url(#${id}weave)"/>`;
  let ln = ''; for (let i = -4; i <= 4; i++) ln += `M${-B} ${i * U}H${B}M${i * U} ${-B}V${B}`;
  h += `<path d="${ln}" stroke="${L.line}" stroke-width="${opt.mini ? 6 : look === 'cloth' ? 4 : 3.2}" fill="none" opacity="${look === 'cloth' ? .95 : .85}"/>`;
  h += `<rect x="${-B}" y="${-B}" width="${B * 2}" height="${B * 2}" fill="none" stroke="${L.line}" stroke-width="${opt.mini ? 9 : 7}"/>`;
  // the ashtapada's marked squares (the four corners and the four in the middle): a cross in a circle
  if (!opt.mini) for (const [c, r] of [[0, 0], [7, 0], [0, 7], [7, 7], [3, 3], [4, 3], [3, 4], [4, 4]]) { const x = X(c), y = Y(r); h += `<path d="M${x - 22} ${y - 22}L${x + 22} ${y + 22}M${x + 22} ${y - 22}L${x - 22} ${y + 22}" stroke="${L.mark}" stroke-width="3" opacity=".32"/>`; }
  // the four thrones: a lotus in the army's colour
  if (opt.thrones) opt.thrones.forEach((k, i) => { const c = i & 7, r = i >> 3; h += `<g opacity="${opt.mini ? .7 : .5}">${rosette(X(c), Y(r), 34, COL[k], L.line, 8)}</g>`; });
  return h;
}
// a piece: a lacquered disc, a gold rim, the silhouette
function piece(id, seat, type, opt) {
  opt = opt || {}; const r = opt.r || 40, s = r / 40;
  const ink = INK[seat];
  let h = `<g class="mb">`;
  h += `<ellipse cx="0" cy="${(6 * s).toFixed(1)}" rx="${(r * .98).toFixed(1)}" ry="${(r * .92).toFixed(1)}" fill="rgba(0,0,0,.42)"/>`;
  h += `<circle r="${r}" fill="url(#${id}gold)"/>`;
  h += `<circle r="${(r * .86).toFixed(1)}" fill="url(#${id}p${seat})"/>`;
  h += `<circle r="${(r * .86).toFixed(1)}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="${(1.5 * s).toFixed(1)}"/>`;
  h += `<path d="${ICON[type]}" transform="scale(${(s * .84).toFixed(3)})" fill="${ink}" stroke="rgba(0,0,0,.35)" stroke-width="${(2 / s).toFixed(1)}" stroke-linejoin="round"/>`;
  h += `<ellipse cx="${(-r * .28).toFixed(1)}" cy="${(-r * .38).toFixed(1)}" rx="${(r * .34).toFixed(1)}" ry="${(r * .16).toFixed(1)}" fill="rgba(255,255,255,.22)" transform="rotate(-28 ${(-r * .28).toFixed(1)} ${(-r * .38).toFixed(1)})"/>`;
  h += `</g>`;
  return h;
}
// a long die (pāśaka): a bar of bone with ring-dots for its value
function die(id, v, opt) {
  opt = opt || {}; const w = opt.w || 150, hh = w * .34;
  let h = `<g class="die${opt.cls ? ' ' + opt.cls : ''}">`;
  h += `<rect x="${-w / 2}" y="${-hh / 2 + 5}" width="${w}" height="${hh}" rx="${hh * .28}" fill="rgba(0,0,0,.35)"/>`;
  h += `<rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="${hh * .28}" fill="url(#${id}die)" stroke="#8a6a3a" stroke-width="2"/>`;
  h += `<path d="M${-w / 2 + 8} ${-hh / 2 + 6}H${w / 2 - 8}" stroke="rgba(255,255,255,.7)" stroke-width="3" stroke-linecap="round"/>`;
  if (v) { const n = v, gap = Math.min(26, (w - 30) / Math.max(1, n)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gap; h += `<circle cx="${x.toFixed(1)}" cy="0" r="${(hh * .2).toFixed(1)}" fill="none" stroke="#4a2a10" stroke-width="2.6"/><circle cx="${x.toFixed(1)}" cy="0" r="${(hh * .07).toFixed(1)}" fill="#4a2a10"/>`; } }
  h += `</g>`;
  return h;
}
// the whole board as one SVG string (thumbnails, minis): s = { b: [64] }, opt { look, mini, rot (deg), thrones, dice }
function svg(s, opt) {
  opt = opt || {}; const id = newId(), look = opt.look || 'sandal', rot = opt.rot || 0, E = window.ChaturajiEngine;
  let h = `<svg viewBox="${opt.crop || VB.join(' ')}" xmlns="http://www.w3.org/2000/svg"><defs>${defs(id, look, { mini: opt.mini })}</defs><g transform="rotate(${rot})">${base(id, look, { mini: opt.mini, thrones: opt.thrones ? throneMap(E) : null })}</g>`;
  const a = rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i < 64; i++) { const v = s.b[i]; if (!v) continue; const x0 = X(i & 7), y0 = Y(i >> 3), x = x0 * ca - y0 * sa, y = x0 * sa + y0 * ca; h += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${piece(id, v >> 3, v & 7, { r: 40 })}</g>`; }
  if (opt.marks) h += opt.marks;
  return h + '</svg>';
}
function throneMap(E) { const m = new Array(64); if (E) E.THRONE.forEach((i, k) => m[i] = k); return m.map(x => x === undefined ? undefined : x); }
function thronesOf(E) { const out = {}; E.THRONE.forEach((i, k) => out[i] = k); return out; }
// base() takes thrones as an array indexed by square (undefined = none)
function throneArr(E) { const a = []; E.THRONE.forEach((i, k) => a[i] = k); return a; }
window.ChtBoard = { U, M, HALF, VB, COL, COL_HI, COL_LO, INK, LOOKS, LOOK, ICON, newId, defs, base, piece, die, svg, rosette, X, Y, throneArr };
})();
