// GHOST TRAIN (SFC): capture the browser game's STAGE CLEAR tally (game.js drawClear) for tools/tally.js.
// What the ROM draws itself from tables (positions, bobs, sparks) is computed here from the game's own formulas; what it
// shows as pictures is drawn by the game's own functions:
//   sign   the bulb sign (bulbSign), at rest, every frame (its bulbs and letters change), without its chains
//   ticket the ticket's paper at rest for 7 lines (ticketCard, ADMIT ONE, the stub's tickets, the rule) — no other text
//   sprites the sheet ghost, the conductor's cap and punch, sparks, the chain links, the punch's torn ring, the stamp
// The ticket is 254 wide here (the browser's is 268 of a 320 screen; the SFC shows 256), its text on whole tiles.
//   capture(page, { head }) → plain data (images as { x, y, w, h, b64 RGBA })
const fs = require('fs'), path = require('path');
const GAME = path.join(__dirname, '../../../bitbox/games/ghost/game.js');
const TW = 254;

function lines() {
  const L = fs.readFileSync(GAME, 'utf8').split('\n'), find = (re, from) => { for (let i = from || 0; i < L.length; i++) if (re.test(L[i])) return i + 1; throw new Error('not found ' + re); };
  const sign = find(/^  bulbSign\(txt, py, t, o\) \{/), chain = find(/if \(o\.chains !== false\)/, sign), signEnd = find(/^  \},$/, sign);
  return { sign, chain, signEnd };
}

async function capture(page, o) {
  const ln = lines();
  return page.evaluate(([o, ln, TW]) => {
    const G = BBX.game, K = BBCard, D = BB.D;
    G.newGame('normal'); const S = G.S; S.stage = 0; G.loadStage(true);
    const W = 320, H = 240, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const grab = (x, y, w, h) => { const d = g.getImageData(x, y, w, h).data; let s = ''; for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode.apply(null, d.subarray(i, i + 0x8000)); return { x, y, w, h, b64: btoa(s) }; };
    const bbox = () => { const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; };
    const old = D.use(g); const res = { T: o.T };
    try {
      // ---- the sign, at rest (py 26), frame by frame: a Proxy context that drops the chains' line
      const lineOf = () => { const st = new Error().stack.split('\n'); for (const s of st) { const m = s.match(/games\/ghost\/game\.js[^:]*:(\d+):/); if (m) return +m[1]; } return 0; };
      const fake = new Proxy({}, { get(_, k) { const v = g[k]; if (typeof v !== 'function') return v; return (...a) => { if (k === 'fillRect' && lineOf() === ln.chain) return; return g[k](...a); }; }, set(_, k, v) { g[k] = v; return true; } });
      D.use(fake);
      const sgs = []; let box = null;
      for (let t = 24; t < o.T; t++) { g.clearRect(0, 0, W, H); const sg = G.bulbSign(o.head, 26, t, { s: 2, on0: 44, padX: 32 }); res.sg = sg; sgs.push(null);
        const b = bbox(); if (b) box = box ? { x: Math.min(box.x, b.x), y: Math.min(box.y, b.y), x1: Math.max(box.x1, b.x + b.w), y1: Math.max(box.y1, b.y + b.h) } : { x: b.x, y: b.y, x1: b.x + b.w, y1: b.y + b.h }; }
      res.signBox = box;
      res.sign = [];
      for (let t = 24; t < o.T; t++) { g.clearRect(0, 0, W, H); G.bulbSign(o.head, 26, t, { s: 2, on0: 44, padX: 32 }); res.sign.push(grab(box.x, box.y, box.x1 - box.x, box.y1 - box.y).b64); }
      D.use(g);
      // the sign's motion and what moves with it (game.js drawClear's formulas)
      res.sy = []; res.sheetX = []; res.sheetY = []; res.sheetF = []; res.sparks = []; res.rise = []; res.condK = [];
      const sg = res.sg;   // at rest (py 26)
      for (let t = 0; t < o.T; t++) {
        const drop = K.out(K.k(t, 30, 48)); res.sy.push(Math.round(26 - (1 - drop) * 90 + (drop < 1 ? 0 : K.swing(t - 48, 40, 30) * 1.5)));
        const k = K.out(K.k(t, 46, 60)); res.sheetX.push(-14 + Math.round((1 - k) * 18)); res.sheetY.push(6 + Math.round(Math.sin(t / 9) * 2)); res.sheetF.push((t >> 4) & 1);
        const sp = []; if (t > 52) for (let i = 0; i < 6; i++) { const ph = (t + i * 17) % 50; if (ph < 14) { const r = K.rnd(i * 31 + ((t + i * 17) / 50 | 0)); sp.push([Math.round(r() * sg.pw), Math.round(-4 + r() * (sg.ph + 8)), ph < 7 ? 2 : 1]); } }
        res.sparks.push(sp);
        res.rise.push(Math.round((1 - K.out(K.k(t, 70, 88))) * 160));
        const kc = K.out(K.k(t, 80, 92)); res.condK.push([Math.round((1 - kc) * 60), Math.round((1 - kc) * 40)]);
      }
      // the ghosts' bobs: ghostAt(i = 3) for the conductor, its cap
      res.bob = []; res.capBob = [];
      for (let t = 0; t < o.T; t++) { res.bob.push(Math.round(Math.sin(t / 9 + 3 * 1.7) * 2)); res.capBob.push(Math.round(Math.sin(t / 9 + 5.1) * 2)); }
      // ---- the ticket's paper at rest for 7 lines, ty = sign bottom + 12. The SFC's layout (256 wide): the ticket from x 0
      // (browser 32) 254 wide, the stub 48, the lines' text on whole tiles from x 56 to 247 (tools/tally.js)
      const n = 7, th = 44 + n * 12 + 10, tx = 32, tw = TW, ty = sg.py + sg.ph + 12, lx = tx + 56, rx = tx + 247;
      const drawTicket = () => { G.ticketCard(tx, ty, tw, th, 48);
        for (let i = 0; i < 2; i++) D.text(['ADMIT', 'ONE'][i], tx + 26, ty + 9 + i * 9, 'q', { a: 'c', sh: false });
        for (let i = 0; i < 3; i++) D.spr(i === 1 ? 'ticket1' : 'ticket', tx + 18, ty + 30 + i * 11);
        D.rect(lx, ty + 30, rx + 1 - lx, 1, 'E'); };
      g.clearRect(0, 0, W, H); drawTicket();
      res.ticket = grab(tx - 4, ty - 4, tw + 8, th + 8); res.tk = { tx, ty, th, tw, lx, rx, n };
      // "No.N" on the stub, per stage (and the parade's No.7)
      res.no = [];
      for (let s = 1; s <= 16; s++) { g.clearRect(0, 0, W, H); drawTicket(); D.text('No.' + s, tx + 26, ty + th - 14, 'F', { a: 'c', sh: false }); res.no.push(grab(tx - 4, ty - 4, tw + 8, th + 8).b64); }
      // the rubber stamp at rest on the paper (game.js drawClear: alpha 0.9, askew), NO MISS and PERFECT!
      res.stampRest = [];
      for (const st of ['NO MISS', 'PERFECT!']) { g.clearRect(0, 0, W, H); drawTicket(); const w = D.tw(st) + 14;
        g.save(); g.translate(tx + tw - 60, ty + th - 11); g.rotate(-0.1); g.globalAlpha = 0.9; D.frame(-w / 2, -8, w, 16, 'q'); D.frame(-w / 2 + 2, -6, w - 4, 12, 'q'); D.text(st, 0, -3, 'q', { a: 'c', sh: false }); g.restore();
        res.stampRest.push(grab(tx - 4, ty - 4, tw + 8, th + 8).b64); }
      // ---- small pictures for sprites
      const pic = (fn) => { g.clearRect(0, 0, W, H); fn(); const b = bbox(); return b ? Object.assign(grab(b.x, b.y, b.w, b.h), { ox: b.x - 100, oy: b.y - 100 }) : null; };
      res.pics = {
        sheet0: pic(() => D.spr('sheet0', 100, 100)), sheet1: pic(() => D.spr('sheet1', 100, 100)),
        spark1: pic(() => K.spark(100, 100, 1, 'l', 'm')), spark2: pic(() => K.spark(100, 100, 2, 'l', 'm')),
        link: pic(() => { const x = 100; for (let y = 100; y < 108; y += 4) { D.rect(x - 1, y - 3, 3, 3, '9'); D.px(x, y - 2, '1'); } }),
        ring3: pic(() => K.ring(100, 100, 3, 'E')), ring4: pic(() => K.ring(100, 100, 4, 'E')), ring5: pic(() => K.ring(100, 100, 5, 'E')),
        hole: pic(() => K.disc(100, 100, 2, '1')), ring2: pic(() => K.ring(100, 100, 2, 'E')),
      };
      // the conductor's cap and punch: conductor() drawn with no ghost, at a frame whose cap bob is 0
      const ga = G.ghostAt; G.ghostAt = () => {};
      let t0 = 0; while (Math.round(Math.sin(t0 / 9 + 5.1) * 2) !== 0) t0++;
      res.pics.cap = pic(() => G.conductor(100, 100, t0, false, true));
      // the punch alone: the difference of the two hands (closed: drawn 3 lower)
      res.pics.cond0 = res.pics.cap; res.pics.cond1 = pic(() => G.conductor(100, 100, t0, true, true));
      G.ghostAt = ga;
      // the stamp: each slam frame and the last (alpha over the paper)
      res.stamp = [];
      for (const st of ['NO MISS', 'PERFECT!']) { const fr = [];
        for (let i = 0; i <= 6; i++) { const k = i / 6, sc = 1 + (1 - k) * 1.4, w = D.tw(st) + 14;
          fr.push(pic(() => { g.save(); g.translate(100, 100); g.rotate(-0.1); g.scale(sc, sc); g.globalAlpha = k < 1 ? 0.6 : 0.9; D.frame(-w / 2, -8, w, 16, 'q'); D.frame(-w / 2 + 2, -6, w - 4, 12, 'q'); D.text(st, 0, -3, 'q', { a: 'c', sh: false }); g.restore(); })); }
        res.stamp.push(fr); }
    } finally { D.use(old); }
    return res;
  }, [o, ln, TW]);
}
module.exports = { capture, TW };
