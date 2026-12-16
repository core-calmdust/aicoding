/* BITBOX — the mode select (EASY / NORMAL / ARCADE / TRAINING …), shared parts. claude/bitbox-spec.md §2.
   window.BBSel. Each game draws its own select screen in its own world (games/<id>/select.js), loaded after its game.js:
     BBSel.install(game, { rec, rows(game) → [{ key, name, l1, l2, lv, board }], pick(game, i), draw(game, st), goLen, sfx, back(game) })
   install() replaces game.stepSelect / game.drawSelect. This file keeps the bookkeeping the same in every game:
   up/down (and left/right) move with a short slide of the cursor, A/START starts a confirm animation of goLen frames
   (A again skips it) and only then pick() starts the game, so every select screen can play a little "off we go" scene.
   draw(game, st) gets st = { t, n, sel, rows, cur (the cursor's row as a float, sliding), pop (0→1 since the choice
   changed), old (the row chosen before), since (frames since the choice changed), enter(i) (0→1, the rows coming in one by one), go (0 = not chosen yet, else 0→1 over the confirm), gf (its
   frames), best(i) (top score of row i's board or 0), done (training finished once) }.
   Helpers for the pictures: stars (difficulty), icons, a sheen across the chosen card, the blinking hint line.
   Only palette colours, letters in the 7×7 font, cheap drawing (no per-pixel loops each frame: bitbox-spec §3). */
(function () {
'use strict';
const { D, IN } = BB;
const K = () => window.BBCard;

const ICONS = {
  // 7×7: '#' = colour, '+' = the second colour
  heart: ['.##.##.', '#+#####', '#+#####', '#######', '.#####.', '..###..', '...#...'],
  skull: ['.#####.', '#######', '#..#..#', '#..#..#', '###.###', '.#####.', '.#.#.#.'],
  book: ['.......', '###.###', '#++#++#', '#++#++#', '#++#++#', '###.###', '.......'],
  crown: ['.......', '#..#..#', '##.#.##', '#######', '#+#+#+#', '#######', '.......'],
  star: ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'],
  coin: ['..###..', '.#+++#.', '#+#+++#', '#+#+++#', '#+#+++#', '.#+++#.', '..###..'],
  check: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....', '.......'],
};
const ICC = new Map();
function iconCv(name, c, c2) {
  const key = name + c + (c2 || ''); let cv = ICC.get(key); if (cv) return cv;
  const rows = ICONS[name]; cv = document.createElement('canvas'); cv.width = 7; cv.height = 7; const x = cv.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = BB.PAL[ch === '+' ? (c2 || c) : c]; x.fillRect(i, y, 1, 1); }));
  ICC.set(key, cv); return cv;
}

const SEL = {
  install(G, o) {
    const goLen = o.goLen || 44;
    G.selOpts = o;
    // GAME MODE (SW2) set to one mode: the select is not shown at all (こあ2 2026-12-15「アーケードオンリーとかにした場合は難易度選択画面をスキップ」),
    // START goes straight into that mode's run. Called by the front end right after selectMode(); false when the select is to be shown
    G.skipSelect = function () {
      const d = BB.dip ? BB.dip(this.id) : {}, rows = o.rows(this);
      const k = d.mode ? rows.findIndex(r => r.key === d.mode && r.board) : -1;
      if (k < 0) return false;
      this.S.sel = k; this.S.selFixed = 1; o.pick(this, k); return true;
    };
    G.stepSelect = function () {
      const S = this.S, n = o.rows(this).length;
      if (S.sel >= n) S.sel = n - 1;
      if (S.go) {
        S.go++;
        if (S.go > goLen || ((IN.p('a') || IN.p('st')) && S.go > 10)) { const i = S.sel; S.go = 0; o.pick(this, i); }
        return;
      }
      // the time to choose (こあ2 2026-12-15「難易度選択に時限を設けて規定時間内に選択しないと強制的に選択している難易度になる」):
      // as on a real cabinet the clock runs down from 20, ticking over the last 5, and at 0 the row the cursor is on is taken
      if (!S.selClk) {
        const d = BB.dip ? BB.dip(this.id) : {};
        S.selLim = (BB.DIP_TIME ? BB.DIP_TIME[d.time || 0] : 20) * 60;
        // GAME MODE (SW2) fixed: normally skipped before this (skipSelect); a select reached another way picks it at once
        if (this.skipSelect()) return;
      }
      S.selClk = (S.selClk || 0) + 1;
      const left = S.selLim ? S.selLim - S.selClk : 1;
      if (left > 0 && left <= 300 && left % 60 === 0) Chip.sfx('tick');
      if (left <= 0) { S.go = 1; S.selForced = 1; Chip.sfx(o.sfx || 'select'); return; }
      const old = S.sel;
      if (IN.p('u') || IN.p('l')) S.sel = (S.sel + n - 1) % n;
      if (IN.p('d') || IN.p('r')) S.sel = (S.sel + 1) % n;
      if (old !== S.sel) { S.selFrom = SEL.cur(S); S.selOld = old; S.selT = S.t; Chip.sfx('move'); }
      if ((IN.p('a') || IN.p('st')) && S.t > 6) { S.go = 1; Chip.sfx(o.sfx || 'select'); }
      else if (o.back && IN.p('b')) o.back(this);
    };
    G.drawSelect = function () {
      const S = this.S, rows = o.rows(this), gm = this;
      const st = {
        t: S.t, n: rows.length, sel: S.sel, rows, cur: SEL.cur(S), pop: S.selT == null ? 1 : K().k(S.t - S.selT, 0, 14),
        enter: i => K().out(K().k(S.t, 4 + i * 5, 20 + i * 5)), go: S.go ? Math.min(1, S.go / goLen) : 0, gf: S.go || 0, old: S.selOld == null ? S.sel : S.selOld, since: S.selT == null ? 999 : S.t - S.selT,
        best: i => { const r = rows[i]; if (!r || !r.board || !gm.scores) return 0; const b = gm.scores(r.board); return (b && b[0] && b[0].s) || 0; },
        done: !!(o.rec && (BB.load().tut || {})[o.rec]),
      };
      o.draw(this, st);
      SEL.clock(this.w, S, o);
    };
  },
  // the cursor's row as a float: it slides (eased) from where it was to the new choice over 8 frames
  cur(S) {
    if (S.selT == null || S.selFrom == null) return S.sel;
    const k = K().out(K().k(S.t - S.selT, 0, 8)); return S.selFrom + (S.sel - S.selFrom) * k;
  },
  // difficulty: n of max little stars (filled in c, empty in c0), each 7 px + 1
  stars(x, y, n, max, c, c0, c2) { for (let i = 0; i < max; i++) D.g.drawImage(iconCv('star', i < n ? c : c0), x + i * 8, y); },
  icon(name, x, y, c, c2) { D.g.drawImage(iconCv(name, c, c2), Math.round(x), Math.round(y)); },
  // a bright diagonal band that sweeps across a box every per frames (the chosen card)
  shine(x, y, w, h, t, c, per, wd) {
    per = per || 90; wd = wd || 6; const ph = (t % per) / per * (w + h + wd * 2) - h - wd, g = D.g;
    if (ph > w + wd) return;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let yy = 0; yy < h; yy++) { const sx = Math.round(x + ph + (h - yy)); D.rect(sx, y + yy, wd, 1, c); D.rect(sx + wd + 2, y + yy, 1, 1, c); }
    g.restore();
  },
  // "◀ ▶ CHOOSE   A START" style hint, the arrows nudging
  hint(cx, y, c, t, txt, c2) {
    const s = txt || 'A / START = GO', w = D.tw(s), nud = (t >> 4) & 1;
    D.text(s, cx, y, c, { a: 'c', sh: c2 || '1' });
    const ax = Math.round(cx - w / 2 - 12 - nud), bx = Math.round(cx + w / 2 + 6 + nud);
    for (let i = 0; i < 4; i++) { D.rect(ax + i, y + 3 - i, 1, 1 + i * 2, c); D.rect(bx + 3 - i, y + 3 - i, 1, 1 + i * 2, c); }
  },
  // a 9-slice-ish bevelled box: body b, light edge hi (top/left), dark edge lo (bottom/right), outline ol
  box(x, y, w, h, b, hi, lo, ol) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (ol) { D.rect(x - 1, y, w + 2, h, ol); D.rect(x, y - 1, w, h + 2, ol); }
    D.rect(x, y, w, h, b);
    if (hi) { D.rect(x, y, w, 1, hi); D.rect(x, y, 1, h, hi); }
    if (lo) { D.rect(x, y + h - 1, w, 1, lo); D.rect(x + w - 1, y, 1, h, lo); }
  },
  // the whole screen flashes (k: 1 → 0) in a dither of colour c
  flash(w, h, k, c) { if (k > 0) K().dim(w, h, c || '7', 16 * k); },
  // how many lessons the game's tutorial has (asks its tutInfo() with a stand-in state)
  tutCount(G) { const s = G.S; try { G.S = { tut: { i: 0 }, mode: 'play' }; const r = G.tutInfo && G.tutInfo(); return r ? r.of : 0; } catch (e) { return 0; } finally { G.S = s; } },
  // the clock in the top right corner: TIME and the seconds left, red and shaking over the last 5; it stays at 0 while
  // the confirm plays after the time ran out. A TATE screen (and a game asking for it: o.clockSmall) has the small one, the
  // number alone, clear of the title; o.clockAt 'l' puts it in the top left (FLARE DIVE's title reaches the right edge)
  clock(W, S, o) {
    if ((S.go && !S.selForced) || S.selFixed || !S.selLim) return;
    const f = Math.max(0, S.selLim - (S.selClk || 0)), sec = Math.ceil(f / 60), last = sec <= 5, small = W < 300 || (o && o.clockSmall);
    const bw = small ? 26 : 37, bh = small ? 20 : 30, x = o && o.clockAt === 'l' ? 3 : W - bw - 4, y = small ? 3 : 4, cx = x + Math.floor(bw / 2) + 1;
    const sh = last && f > 0 && f % 60 > 50 ? 1 : 0;
    SEL.box(x, y, bw, bh, '0', '3', '1', '1');
    if (!small) D.text('TIME', cx, y + 3, last ? 'p' : '6', { a: 'c', sh: false });
    D.text(String(sec).padStart(2, '0'), cx + sh, y + (small ? 2 : 12), last ? 'p' : 'm', { a: 'c', s: 2, sh: '1' });
    if (f > 0) D.rect(x + 3, y + bh - 3, Math.round((bw - 6) * f / S.selLim), 1, last ? 'q' : 'n');
  },
  // the name entry's time (こあ 2026-12-16「名前のクレジットを入れるのも20秒の時限制に」): 20 s on the same clock as the
  // select, ticking over the last 5; at 0 the name is taken as it stands. Every game's entry starts with S.t = 0 and its
  // step() counts S.t up before stepEntry(): stepEntry ends with `if (BBSel.entryTick(S)) this.commitEntry();`, drawEntry
  // with `BBSel.entryClock(this);` (where the select's clock goes: G.selOpts clockSmall / clockAt, or o; a 640×480 board's
  // clock is drawn at 320×240 and doubled, as its select's is)
  ENTRY: 20 * 60,
  entryTick(S) { return SEL.limTick(S.t, SEL.ENTRY); },
  entryClock(G, o) { SEL.limClock(G, G.S.t, SEL.ENTRY, o); },
  // any other timed choice on the same clock (こあ 2026-12-16 ぺったんたん！の契約書「10秒の時限制に」): `used` frames of
  // `lim` gone; limTick ticks over the last 5 s and says when the time is up, limClock draws it where the entry's goes
  limTick(used, lim) { const left = lim - used; if (left > 0 && left <= 300 && left % 60 === 0) Chip.sfx('tick'); return left <= 0; },
  limClock(G, used, lim, o) {
    const st = { selLim: lim, selClk: Math.max(0, Math.min(used, lim)) }, opt = o || G.selOpts || {}, k = BB.u(G);
    if (k > 1) BB.lowUI(D.g, k, w => SEL.clock(w, st, opt), true); else SEL.clock(G.w, st, opt);
  },
  // number with leading zeros
  num(n, d) { return D.num(n, d || 6); },
};
window.BBSel = SEL;
})();
