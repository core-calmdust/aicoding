/* SNOWBALL FRONT — the mode select and the training (BITBOX, YOKO 640×480). claude/bitbox-snow-spec.md §8.
   The select: the village square from behind Mitten's wall, four signposts stuck in the snow (EASY / NORMAL / ARCADE /
   TRAINING). Mitten walks along the trench to the sign the cursor is on; choosing, she throws — the snowball splats on
   the sign, the sign spins, and off we go. The board for the chosen mode at the top. (Shared bookkeeping: js/modesel.js,
   whose clock is drawn at 320×240 and doubled.)
   The training: six lessons played on the village front with the army held back: throw, duck, pack, the big one, the
   bunny and the balloon, the wall. Each line in the screen's own letters (14 languages: BB.TF where the arcade font
   cannot spell them). */
(function () {
'use strict';
const { D, IN } = BB, P = window.SnowPix, SC = window.SnowScene, V = SC.V, G = window.SNOW_G, K = window.SNOW_K, SL = window.BBSel, SS = window.SnowScreens;
if (!G || !SL) return;
const { W, H, T2, T1, clamp, lerp, ease, SEG, WALL_HP, AMMO } = K;
const T3 = (s, x, y, c, o) => D.text(s, x, y, c, Object.assign({ s: 3 }, o));
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const RECKEY = 'snow';

/* ================= the select ================= */
let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', l1: 'A GENTLE ARMY', l2: 'TWO MORE HEARTS', lv: 1, cont: 3, col: '#5fbf4a', dk: '#2f7a2a' },
  { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'THE WHOLE WAR', l2: 'FIVE FRONTS', lv: 2, cont: g.contStock(), col: '#4a86e8', dk: '#22468c' },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'NO CONTINUES', l2: 'FOR SHARPSHOOTERS', lv: 3, cont: 0, col: '#e8485f', dk: '#8c1e36' },
  { key: 'tut', name: 'TRAINING', l1: (TUTN || (TUTN = 6)) + ' LESSONS', l2: 'LEARN BY PLAYING', lv: 0, col: '#f2b632', dk: '#9a6a12' },
];
const SX = [104, 248, 392, 536], SY = 300;
// a signpost: a post in a snow heap, a board with the mode's name, a cap of snow; spin 0..1 turns it about its post
function sign(g, i, r, on, t, spin, hit) {
  const x = SX[i], y = SY + (on ? -6 + Math.sin(t / 8) * 2 : 0), w = 124, h = 58, ink = '#151a3a';
  // the post and the heap
  g.fillStyle = ink; g.fillRect(x - 6, y, 12, 104); g.fillStyle = '#8a5a34'; g.fillRect(x - 4, y, 8, 102); g.fillStyle = '#b07a48'; g.fillRect(x - 4, y, 3, 102);
  g.fillStyle = ink; g.beginPath(); g.ellipse(x, SY + 104, 46, 14, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#eef3ff'; g.beginPath(); g.ellipse(x, SY + 105, 43, 12, 0, Math.PI, 0); g.fill();
  g.save(); g.translate(x, y - h / 2); g.scale(Math.cos(spin * Math.PI * 4) || 0.02, 1);
  g.fillStyle = ink; g.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6);
  g.fillStyle = on ? r.col : '#7d6a58'; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 1; k < 3; k++) g.fillRect(-w / 2, -h / 2 + k * h / 3, w, 2);
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-w / 2, -h / 2, w, 3);
  g.fillStyle = on ? r.dk : '#5a4a3c'; g.fillRect(-w / 2, h / 2 - 4, w, 4);
  // nails
  g.fillStyle = ink; g.fillRect(-w / 2 + 6, -h / 2 + 6, 3, 3); g.fillRect(w / 2 - 9, -h / 2 + 6, 3, 3); g.fillRect(-w / 2 + 6, h / 2 - 10, 3, 3); g.fillRect(w / 2 - 9, h / 2 - 10, 3, 3);
  D.text(r.name, 0, -9, on ? '7' : 'E', { a: 'c', s: r.name.length > 6 ? 1 : 2, sh: '1' });
  if (r.name.length > 6) D.text(r.name, 0, -4, on ? '7' : 'E', { a: 'c', sh: '1' });
  // the snow cap
  g.fillStyle = '#ffffff'; for (let k = 0; k < w + 4; k += 5) { const hh = 4 + ((k * 7) % 11) % 5; g.fillRect(-w / 2 - 2 + k, -h / 2 - 3 - hh, 5, hh + 2); }
  g.fillStyle = '#c8d6f2'; g.fillRect(-w / 2 - 2, -h / 2 - 1, w + 4, 1);
  // a splat where Mitten's snowball hit it
  if (hit) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(8, 2, 16, 0, 7); g.fill(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; g.beginPath(); g.arc(8 + Math.cos(a) * 20, 2 + Math.sin(a) * 14, 5, 0, 7); g.fill(); } g.fillStyle = '#d4e0f6'; g.beginPath(); g.arc(12, 6, 8, 0, 7); g.fill(); }
  g.restore();
}
function drawSel(gm, st) {
  const S = gm.S, g = D.g, t = st.t, ft = (gm.tt = (gm.tt || 0) + 1), rows = st.rows, cur = st.cur;
  const T = SS.backdrop(g, 'village', 0, (cur - 1.5) * 0.5, 0, ft);
  SC.snowfall(g, T, ft, 0.2);
  // the board at the top: the chosen mode's words, stars, best score
  const r = rows[st.sel], pk = ease(st.pop);
  SS.panel(g, 40, 30, 560, 118, 0.8);
  T1('CHOOSE YOUR WAR', 60, 42, '6', { sh: '1' });
  g.save(); g.translate(60, 0); g.globalAlpha = pk;
  T3(r.name, 0, 60, '7', { sh: '1' });
  T2(r.l1, 0, 98, 'x', { sh: '1' }); T2(r.l2, 0, 120, '6', { sh: '1' });
  g.restore(); g.globalAlpha = 1;
  if (r.lv) { for (let i = 0; i < 3; i++) { const on = i < r.lv; D.text('★', 470 + i * 34, 62, on ? 'm' : '3', { s: 3, sh: '1' }); } }
  if (r.board) { const b = st.best(st.sel); T1('BEST', 470, 100, '6', { sh: '1' }); T2(String(b).padStart(7, '0'), 470, 114, 'm', { sh: '1' }); }
  else { T1(st.done ? 'CLEARED!' : 'NEW!', 470, 100, st.done ? 'h' : 'p', { sh: '1' }); }
  // the signs, coming in one by one; the chosen one spins when it is hit
  const go = st.gf, hitF = 28;
  rows.forEach((rw, i) => { const k = st.enter(i); if (k <= 0) return; g.save(); g.translate(0, (1 - k) * 260); sign(g, i, rw, i === st.sel, t, i === st.sel && go > hitF ? k01(go, hitF, hitF + 24) : 0, i === st.sel && go > hitF); g.restore(); });
  // Mitten in the trench, from behind, under the cursor; the wall in front of her
  const mx = lerp(SX[0], SX[3], cur / 3) + 0;
  const walking = st.since < 14;
  const f = go ? (go < 12 ? 8 : go < 20 ? 1 : 5) : walking ? 6 + ((t >> 2) & 1) : 0;
  for (let i = 0; i < SEG; i++) g.drawImage(G.wallSegCv(WALL_HP, i), i * 80 - 4, 392 - 18);
  P.draw(g, 'mitten', f, mx, 500, 176);
  if (go >= 12 && go <= hitF) { const u = (go - 12) / (hitF - 12), bx = lerp(mx + 34, SX[st.sel], u), by = lerp(370, SY - 30, u) - Math.sin(u * Math.PI) * 90; P.draw(g, 'ball', 0, bx, by, lerp(20, 10, u)); }
  if ((t >> 4) & 1 && !go) T1('← → CHOOSE    A / START = GO', 320, 462, '7', { a: 'c', sh: '1' });
  if (go) { const k = k01(go, 40, 56); if (k > 0) { g.fillStyle = `rgba(255,255,255,${k.toFixed(3)})`; g.fillRect(0, 0, W, H); } }
}
SL.install(G, {
  rec: RECKEY, goLen: 56, sfx: 'select',
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw: drawSel,
});
// the clock (js/modesel.js) is laid out for 320×240: the scene is drawn straight onto the 640×480 screen, the clock
// through BB.lowUI (doubled) after it
const ds = G.drawSelect, clk = SL.clock; let clockOff = false;
SL.clock = function () { if (clockOff) return; return clk.apply(this, arguments); };
G.drawSelect = function () {
  const big = D.g; clockOff = true;
  try { ds.call(this); } finally { clockOff = false; }
  BB.lowUI(big, 2, () => clk.call(SL, 320, this.S, this.selOpts), true);
};

/* ================= the training ================= */
// goal: what counts (n of it); key: the line (tutStr), keyT: the line on a touch screen
const TUT = [
  { key: 'snT1', keyT: 'snT1t', goal: 'kill', n: 3 },
  { key: 'snT2', goal: 'block', n: 3 },
  { key: 'snT3', goal: 'pack', n: 1 },
  { key: 'snT4', keyT: 'snT4t', goal: 'big', n: 2 },
  { key: 'snT5', goal: 'item', n: 1 },
  { key: 'snT6', goal: 'mend', n: 1 },
];
const EN = {
  snT1: 'Aim and press {J} to throw. Hit 3 snowmen!',
  snT1t: 'Tap where you want to throw. Hit 3 snowmen!',
  snT2: 'A snowball is coming: hold {F} to duck behind the wall. Block 3!',
  snT3: 'Out of snowballs? Duck ({F}) to pack new ones. Fill up to 8!',
  snT4: 'Hold {J} to pack a big one, let go to throw. It breaks shields: hit 2!',
  snT4t: 'Hold your finger down to pack a big one, lift to throw. It breaks shields: hit 2!',
  snT5: "Don't hit the bunny! Pop the balloon for a prize.",
  snT6: 'The wall wears away. Duck with a full load of snowballs to mend it!',
};
const touchNow = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
Object.assign(G, {
  startTutorial() {
    this.S = { mode: 'intro', t: 0, stage: 0, score: 0, lives: 9, hearts: 9, nextLife: 1e12, seed: 7, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, frame: 0, lv0: 3 };
    this.loadStage(true); this.S.mode = 'intro'; this.S.t = 0; this.S.tut = { i: 0, cnt: 0, ok: 0, okT: 0, w: 0 };
    this.lesson(0); Chip.stop(); Chip.hold('train', () => this.S.tut);
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut; Object.assign(tu, { i, cnt: 0, ok: 0, okT: 0, w: 0 });
    S.acts = []; S.eshots = []; S.shots = []; S.items = {}; S.wall = Array(SEG).fill(WALL_HP); S.ammo = AMMO; S.hearts = 9;
    const L = TUT[i];
    if (L.goal === 'pack') S.ammo = 0;
    if (L.goal === 'mend') { S.wall = [4, 4, 1, 4, 4, 2, 4, 4]; S.ammo = AMMO; }
    if (this.onTut) this.onTut();
  },
  stepTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i];
    tu.w++;
    const live = S.acts.filter(a => !a.dead && a.st !== 'die');
    // the training's actors, a few at a time (held back from the wall: they stop far)
    const put = (k, x, z, o) => { this.spawn([0, k, x, z, o || {}]); const a = S.acts[S.acts.length - 1]; if (a.zStop != null) a.zStop = Math.max(a.zStop, 9); return a; };
    if (L.goal === 'kill' && live.length < 2 && tu.w % 70 === 20) put('P', ((tu.w / 70) % 3 - 1) * 4, 22).calm = 1;
    if (L.goal === 'block' && live.length < 1 && tu.w % 60 === 10) { const a = put('P', 0, 16); a.zStop = 12; a.wait = 10; }
    if (L.goal === 'big' && live.length < 1 && tu.w % 80 === 20) { const a = put('G', ((tu.w / 80) % 2 ? -3 : 3), 18); a.zStop = 11; a.calm = 1; }
    if (L.goal === 'item' && live.length < 2 && tu.w % 90 === 30) { put('B', -1, 9); put('I', 1, 14, { item: 2 }); }
    // what counts
    for (const a of S.acts) if (a.st === 'die' && !a.tc) {
      a.tc = 1;
      if (L.goal === 'kill' && a.k === 'P') tu.cnt++;
      if (L.goal === 'big' && a.k === 'G' && a.bigHit) tu.cnt++;
      if (L.goal === 'item' && a.k === 'I') tu.cnt++;
    }
    if (L.goal === 'block') tu.cnt = tu.blk || 0;
    if (L.goal === 'pack' && S.ammo >= AMMO) tu.cnt = 1;
    if (L.goal === 'mend' && S.wall.every(h => h >= WALL_HP)) tu.cnt = 1;
    // the eshots of the block lesson come only at the middle of the wall: Mitten is put there
    if (!tu.ok && tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; Chip.sfx('oneup'); if (this.onTut) this.onTut(); }
    if (tu.ok) { tu.okT++; S.inv = Math.max(S.inv, 2); if (tu.okT > 80) { tu.blk = 0; if (tu.i + 1 >= TUT.length) return this.endTutorial(true); this.lesson(tu.i + 1); } }
  },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    Chip.release(); this.selectMode(); this.S.tutDone = 120; Chip.play('clear');
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutLines() {
    const S = this.S; if (!S || !S.tut) return null;
    const keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' }, tw = keys.touch || touchNow(), L = TUT[S.tut.i];
    const k = tw && L.keyT || L.key, raw = ((this.tutStr ? this.tutStr(k) : null) || EN[k]).replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F);
    const up = BB.TF && BB.TF.g7 ? BB.TF.g7(raw) : raw.toUpperCase();
    if (up && !(BB.TF && ['ja', 'zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(BB.TF.lang))) {
      const out = []; let cur = '';
      for (const w of up.split(' ')) { const t = cur ? cur + ' ' + w : w; if (t.length > 34 && cur) { out.push(cur); cur = w; } else cur = t; }
      if (cur) out.push(cur); return { big: out };
    }
    return { tf: BB.TF.lines(raw, 540).l };
  },
  drawTut(g) {
    const S = this.S, tu = S.tut; if (!tu) return;
    const L = TUT[tu.i], T = this.tutLines(), rows = T.big || T.tf, lh = T.big ? 22 : 22, h = rows.length * lh + 34, y = 52;
    SS.panel(g, 40, y, 560, h, 0.78);
    T1('LESSON ' + (tu.i + 1) + '/' + TUT.length, 54, y + 8, 'm', { sh: '1' });
    if (L.n > 1) T1(Math.min(tu.cnt, L.n) + '/' + L.n, 586, y + 8, tu.cnt ? 'h' : '6', { a: 'r', sh: '1' });
    rows.forEach((r, i) => { if (T.big) T2(r, 320, y + 24 + i * lh, '7', { a: 'c', sh: '1' }); else BB.TF.text(r, 320, y + 24 + i * lh, '7', { a: 'c' }); });
    if (tu.ok) { const k = Math.min(1, tu.okT / 10); g.save(); g.translate(320, 250); g.scale(k * 1.2, k * 1.2); D.text('GOOD!', 0, -20, (tu.okT >> 2) & 1 ? 'm' : 'l', { a: 'c', s: 5, sh: '1' }); g.restore(); }
  },
});
// the block lesson: count snowballs stopped by the wall while she is ducked
const se = G.stepEShots;
G.stepEShots = function () {
  const S = this.S;
  if (S.tut) for (const e of S.eshots) if (!e.dead && e.t + 1 >= e.T && S.duck) { const p = this.eshotScr(e), sg = this.seg(p.x); if (S.wall[sg] > 0 && Math.abs(p.x - S.px) < 40) S.tut.blk = (S.tut.blk || 0) + 1; }
  return se.call(this);
};
// the waves wait while the training plays
const sb = G.stepBeat;
G.stepBeat = function () { if (this.S.tut) return; return sb.call(this); };
window.SnowTut = { EN };
})();
