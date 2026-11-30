/* ドミノ — the tiles drawn in SVG (domino/tiles2d.js), for the 2D page, its rules tour, lessons and the lists.
   The six sets are the 3D table's (atlas/models/domino.js): ivory · ebony · cafe · acrylic · bakelite · marble.
   DominoTiles.svg(a, b, o) → an <svg> string of one tile, long axis horizontal (a on the left), or vertical (o.v: a on top);
     o = { set, w (px of the long side), v, back (face down), cls, glow, id }
   DominoTiles.defs(set) → the shared <defs> for a whole layout (one per page is enough; ids are per set) */
(function (root) {
  'use strict';
  const PIP = { 0: [], 1: [[.5, .5]], 2: [[.25, .25], [.75, .75]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.25, .25], [.75, .25], [.25, .75], [.75, .75]],
    5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.25, .22], [.75, .22], [.25, .5], [.75, .5], [.25, .78], [.75, .78]] };
  const CAFE = ['#000', '#2b6fd6', '#e8452c', '#1e9a55', '#e0a21b', '#8a3fc2', '#13a3a8'];
  // face: the gradient stops of the face · edge: the tile's side · ink: the pips · line: the divider · back: the back's colours
  const SETS = {
    ivory: { face: ['#fbf3df', '#efe0bf'], edge: '#cdb98d', ink: '#1a140d', line: '#5a4528', back: ['#f1e4c4', '#d9c59a'], pin: '#c9a24e' },
    ebony: { face: ['#2a1f1a', '#120c0a'], edge: '#060403', ink: '#efe9e2', pearl: true, line: '#c9a24e', back: ['#2a1f1a', '#0e0908'], pin: '#d6b062' },
    cafe: { face: ['#ffffff', '#f2f0ea'], edge: '#cbc6ba', ink: '#222', color: true, line: '#b9b3a6', back: ['#f4f1ea', '#dcd6c8'], pin: '#b9b3a6' },
    acrylic: { face: ['#ffffff', '#eef2ef'], edge: '#1f9c7c', ink: '#0f5a4b', line: '#7fb8a8', back: ['#2bb08e', '#167a61'], pin: '#7fb8a8' },
    bakelite: { face: ['#f0b04a', '#d88a26'], edge: '#9a5a12', ink: '#1a0f06', line: '#5a3008', back: ['#e9a03a', '#b8701c'], pin: '#5a3008' },
    marble: { face: ['#f7f6f3', '#e4e2dd'], edge: '#b9b6ae', ink: '#b8872a', gold: true, line: '#c79a3e', back: ['#efeeea', '#d6d3cc'], pin: '#c79a3e' },
  };
  const LIST = ['ivory', 'ebony', 'cafe', 'acrylic', 'bakelite', 'marble'];
  let uid = 0;
  function defs(set) {
    const S = SETS[set] || SETS.ivory, k = 'dt' + set;
    return `<linearGradient id="${k}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${S.face[0]}"/><stop offset="1" stop-color="${S.face[1]}"/></linearGradient>` +
      `<linearGradient id="${k}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${S.back[0]}"/><stop offset="1" stop-color="${S.back[1]}"/></linearGradient>` +
      `<radialGradient id="${k}p" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${S.pearl ? '#ffffff' : S.gold ? '#fff0b5' : '#5a5a5a'}"/><stop offset=".6" stop-color="${S.pearl ? '#dfe7ee' : S.gold ? '#d9a640' : S.ink}"/><stop offset="1" stop-color="${S.pearl ? '#b9c9cf' : S.gold ? '#8a5e14' : S.ink}"/></radialGradient>`;
  }
  // one tile in a 200 × 100 box (long axis x); the caller places / rotates it
  function inner(a, b, set, back) {
    const S = SETS[set] || SETS.ivory, k = 'dt' + set;
    let s = `<rect x="3" y="5" width="194" height="94" rx="15" fill="${S.edge}"/>`;   // (the edge seen below the face: depth)
    if (back) return s + `<rect x="3" y="2" width="194" height="92" rx="15" fill="url(#${k}b)"/><rect x="12" y="11" width="176" height="74" rx="10" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2"/>`;
    s += `<rect x="3" y="2" width="194" height="92" rx="15" fill="url(#${k}f)"/><rect x="3.5" y="2.5" width="193" height="91" rx="14.5" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/>`;
    s += `<line x1="100" y1="12" x2="100" y2="84" stroke="${S.line}" stroke-width="2.6" stroke-linecap="round"/><circle cx="100" cy="48" r="4.6" fill="${S.pin}"/><circle cx="99" cy="47" r="1.8" fill="rgba(255,255,255,.55)"/>`;
    const pip = (x, y, v) => { const col = S.color ? CAFE[v] : null; return `<circle cx="${x + .8}" cy="${y + 1}" r="9.2" fill="rgba(0,0,0,.28)"/><circle cx="${x}" cy="${y}" r="8.3" fill="${col || `url(#${k}p)`}"/><circle cx="${x + 2.4}" cy="${y + 2.6}" r="2.6" fill="rgba(255,255,255,.22)"/>`; };
    [[a, 0], [b, 100]].forEach(([v, x0]) => (PIP[v] || []).forEach(([u, w]) => { s += pip(x0 + 16 + w * 68, 14 + u * 68, v); }));
    return s;
  }
  function svg(a, b, o) {
    o = o || {}; const set = SETS[o.set] ? o.set : 'ivory', w = o.w || 80, v = !!o.v, W = v ? w / 2 : w, H = v ? w : w / 2;
    const tf = v ? 'translate(100 0) rotate(90)' : '';
    const g = o.glow ? `<rect x="-6" y="-6" width="212" height="112" rx="20" fill="none" stroke="${o.glow}" stroke-width="7" opacity=".95"/>` : '';
    return `<svg class="dmt${o.cls ? ' ' + o.cls : ''}" ${o.id != null ? `data-id="${o.id}"` : ''} width="${W}" height="${H}" viewBox="${v ? '-6 -6 112 212' : '-6 -6 212 112'}" aria-label="${o.back ? '' : a + '|' + b}"><defs>${defs(set)}</defs><g transform="${tf}">${inner(a, b, set, o.back)}${g}</g></svg>`;
  }
  const api = { svg, inner, defs, SETS, LIST, PIP, CAFE };
  root.DominoTiles = api;
  void uid;
})(typeof window !== 'undefined' ? window : globalThis);
