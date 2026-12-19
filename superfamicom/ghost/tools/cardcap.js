// GHOST TRAIN (SFC): capture the browser game's overlay cards (the stage card first) frame by frame, for tools/cards.js.
// The card is drawn by the game's own code (game.js drawIntro and what it calls) into a context that sends each
// drawing call to the canvas of its group — chosen by the line of drawIntro the call comes from (board, ticket,
// caption, plate) — while BBCard.k / swing hold the groups' motions at rest. So each group is a picture that keeps its
// place, its insides (letters, bulbs, the ghosts, the punched hole) changing frame by frame; the SFC moves the
// groups as sprites (tools/cards.js gives each frame's offsets, from the same formulas).
//   capture(page, opts) → { groups: { name: { x, y, w, h, frames: [Buffer RGBA] } }, T }
const fs = require('fs'), path = require('path');
const GAME = path.join(__dirname, '../../../bitbox/games/ghost/game.js');

// the lines of drawIntro where its groups start
function introLines() {
  const L = fs.readFileSync(GAME, 'utf8').split('\n'), find = (re, from) => { for (let i = from || 0; i < L.length; i++) if (re.test(L[i])) return i + 1; throw new Error('not found ' + re); };
  const start = find(/^  drawIntro\(\) \{/), chain = find(/\/\/ chains up to the top/, start) + 1, peek = find(/\/\/ a ghost peeks/, start) + 1,
    ticket = find(/\/\/ the ticket$/, start), caption = find(/\/\/ the line under it/, start), nw = find(/this\.nwPlate\(def\.nw/, start), end = find(/^  nwPlate\(/, start),
    cond = find(/^  conductor\(x, y, t, punch, right\) \{/), condEnd = find(/^  \},$/, cond);
  return { start, chain, peek, ticket, caption, nw, end, cond, condEnd };
}

async function captureIntro(page, o) {
  const lines = introLines();
  return page.evaluate(([o, lines]) => {
    const G = BBX.game, K = BBCard, D = BB.D;
    G.newGame('normal'); const S = G.S; const bonus = o.stage >= window.GhostStages.DEFS.length;
    S.stage = bonus ? 0 : o.stage; if (bonus) { S.bonusRun = 1; S.caught0 = 0; } G.loadStage(true);
    S.miss = o.again ? 1 : 0; S.t0 = 0; S.round = o.round || 1;
    const E = G.nwE(), T = 111 + E;
    const NAMES = ['chain', 'board', 'peek', 'ticket', 'cond', 'caption', 'plate'];
    const cv = {}, cx = {};
    for (const n of NAMES) { cv[n] = document.createElement('canvas'); cv[n].width = 320; cv[n].height = 240; cx[n] = cv[n].getContext('2d'); cx[n].imageSmoothingEnabled = false; }
    const all = NAMES.map(n => cx[n]);
    const groupOf = () => {
      const st = new Error().stack.split('\n');
      for (const s of st) { const m = s.match(/games\/ghost\/game\.js[^:]*:(\d+):/); if (!m) continue; const l = +m[1];
        if (l >= lines.cond && l <= lines.condEnd) return 'cond';
        if (l < lines.start || l >= lines.end) continue;
        return l >= lines.nw ? 'plate' : l >= lines.caption ? 'caption' : l >= lines.ticket ? 'ticket' : l === lines.peek ? 'peek' : l === lines.chain ? 'chain' : 'board'; }
      return null;
    };
    const ROUTE = new Set(['fillRect', 'drawImage', 'putImageData', 'fill', 'strokeRect', 'fillText', 'stroke']);
    const fake = new Proxy({}, {
      get(_, k) {
        if (k === 'canvas') return cv.board;
        const v = cx.board[k];
        if (typeof v !== 'function') return v;
        if (ROUTE.has(k)) return (...a) => { const gname = groupOf(); if (!gname) throw new Error('drawing outside drawIntro'); return cx[gname][k](...a); };
        return (...a) => { let r; for (const c of all) { const q = c[k](...a); if (c === cx.board) r = q; } return r; };
      },
      set(_, k, v) { for (const c of all) c[k] = v; return true; },
    });
    // the groups at rest
    const k0 = K.k, sw0 = K.swing;
    K.k = (t, a, b) => (a === 0 && b === 18) || (a === 26 && b === 42) ? 1 : (a === 94 + E && b === 110 + E) ? 0 : (o.plate && a === 0 && b === 16) ? 1 : k0(t, a, b);
    K.swing = () => 0;
    // (the bonus stage's BONUS STAGE is 301 px wide at the browser's size 3: on the SFC's 256 it is drawn at size 2,
    // the board sized to it and the letters lowered to its middle)
    const w0 = K.w, big0 = K.big, sm = st => st && st.s === 3 ? Object.assign({}, st, { s: 2, bulb: st.bulb ? st.bulb * 2 / 3 : st.bulb }, st.kern != null ? { kern: st.kern * 2 / 3, kernSp: st.kernSp * 2 / 3 } : null) : st;
    if (bonus) { K.w = (str, st) => w0.call(K, str, str === 'BONUS STAGE' ? sm(st) : st);
      K.big = function (str, x, y, st) { if (str !== 'BONUS STAGE') return big0.apply(this, arguments); const f = st.fx; return big0.call(this, str, x, y + 4, Object.assign(sm(st), { fx: f && ((i, n, ch) => { const r = f(i, n, ch); return r && r.c ? Object.assign({}, r, { c: sm(r.c) }) : r; }) })); }; }
    const frames = {}; for (const n of NAMES) frames[n] = [];
    // the NEW ghost plate as the SFC draws it (tools/cards.js prepPlate): a box the screen's width less 2 each side,
    // 50 high, its window at the left, no words (the ROM writes them, in English or Japanese: tools/cards.js PL_*),
    // the NEW! tag pinned over its top-left corner (inside the screen); its place recorded (res.plateAt)
    const nw0 = G.nwPlate; let plateAt = null;
    G.nwPlate = function (k, t, y0, out) {
      const g = D.g, P = (c) => BB.PAL[c], pw = 252, ph = 50, px = 34, py = Math.round(y0 + (1 - K.back(K.k(t, 0, 16))) * 120 + out * 140);
      plateAt = { px, py, pw, ph, k };
      D.rect(px + 3, py + 3, pw, ph, '1'); D.rect(px, py, pw, ph, 'n'); D.rect(px + 1, py + 1, pw - 2, 1, 'l'); D.rect(px + 1, py + ph - 2, pw - 2, 1, 'F');
      D.rect(px + 2, py + 2, pw - 4, ph - 4, '1'); D.rect(px + 3, py + 3, pw - 6, ph - 6, 'I'); g.fillStyle = P('H'); for (let y = py + 4; y < py + ph - 4; y++) for (let x = px + 4 + ((y * 3) % 6); x < px + pw - 4; x += 6) g.fillRect(x, y, 1, 1);
      for (const [cx, cy] of [[px + 4, py + 4], [px + pw - 5, py + 4], [px + 4, py + ph - 5], [px + pw - 5, py + ph - 5]]) { D.rect(cx - 1, cy - 1, 3, 3, 'F'); D.rect(cx, cy, 1, 1, 'l'); }
      const wx = px + 6, wy = py + 5, ww = 46, wh = ph - 10;
      D.rect(wx - 1, wy - 1, ww + 2, wh + 2, 'F'); D.rect(wx, wy, ww, wh, '0');
      g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); this.nwActor(k, t, wx, wy, ww, wh); g.restore();
      D.rect(wx, wy, ww, 1, '2');
      const nx = px, ny = py - 3, on = t < 20 ? (t >> 1) & 1 : (t >> 4) % 4 !== 3;
      g.save(); g.translate(nx + 18, ny + 7); g.rotate(-0.16); for (const [x, y, w, h, c] of [[-18, -7, 36, 14, '1'], [-17, -6, 34, 12, on ? 'q' : 'r'], [-17, -6, 34, 1, 's'], [-17, 5, 34, 1, 'r']]) { g.fillStyle = P(c); g.fillRect(x, y, w, h); }
      g.restore(); D.text('NEW!', nx + 18, ny + 2, on ? 'D' : 'E', { a: 'c', sh: '1' });
    };
    let q = null; const text0 = D.text; D.text = function (str) { if (groupOf() === 'caption') q = String(str); return text0.apply(this, arguments); };
    const box = {}; for (const n of NAMES) box[n] = [1e9, 1e9, -1, -1];
    const raw = [];
    try {
      for (let t = 0; t < T; t++) {
        S.t = t; S.frame = t;
        for (const c of all) c.clearRect(0, 0, 320, 240);
        const old = D.use(fake); try { G.drawIntro(); } finally { D.use(old); }
        const fr = {};
        for (const n of NAMES) { const d = cx[n].getImageData(0, 0, 320, 240).data; fr[n] = d;
          for (let y = 0; y < 240; y++) for (let x = 0; x < 320; x++) if (d[(y * 320 + x) * 4 + 3]) { const b = box[n]; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } }
        raw.push(fr);
      }
    } finally { K.k = k0; K.swing = sw0; D.text = text0; K.w = w0; K.big = big0; G.nwPlate = nw0; }
    // the motions: py (board), tx (ticket) at each t, and their rest values
    const def = G.def(), lit = { s: 3, bulb: 2.8 };
    const head = 'STAGE ' + K.num(S), tw = K.w(head, lit), pw = tw + 40, ph = 44;
    const tw2 = Math.max(D.tw('MOONLIGHT LAND'), D.tw(def.name)) + 74;
    const mot = [];
    for (let t = 0; t < T; t++) {
      const out = K.inn(K.k(t, 94 + E, 110 + E)), drop = K.out(K.k(t, 0, 18));
      const py = Math.round(62 - (1 - drop) * 110 - out * 120 + (drop < 1 ? 0 : K.swing(t - 18, 40, 30) * 1.5));
      const k = K.back(K.k(t, 26, 42)), tx = Math.round(160 - (tw2 >> 1) + (1 - k) * 260 - out * 300);
      mot.push([py - 62, tx - Math.round(160 - (tw2 >> 1))]);
    }
    const res = { T, E, mot, q, plateAt, groups: {} };
    for (const n of NAMES) {
      const b = box[n]; if (b[2] < 0) continue;
      const x0 = b[0], y0 = b[1], w = b[2] - b[0] + 1, h = b[3] - b[1] + 1;
      const fs = raw.map(fr => { const d = fr[n], o2 = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) o2.set(d.subarray(((y0 + y) * 320 + x0) * 4, ((y0 + y) * 320 + x0 + w) * 4), y * w * 4);
        let s = ''; for (let i = 0; i < o2.length; i += 0x8000) s += String.fromCharCode.apply(null, o2.subarray(i, i + 0x8000)); return btoa(s); });
      res.groups[n] = { x: x0, y: y0, w, h, frames: fs };
    }
    return res;
  }, [o, lines]).then(r => { for (const n in r.groups) r.groups[n].frames = r.groups[n].frames.map(b => Buffer.from(b, 'base64')); return r; });
}
module.exports = { captureIntro, introLines };
