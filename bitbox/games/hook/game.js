/* HOOK & LADDER — a rescue on a burning tower, on a TATE screen. claude/bitbox-hook-spec.md.
   RUBY rides the bucket at the top of LADDER 9's ladder. Up / down runs the ladder out and in (the screen follows her up
   the building), left / right swings it — the longer the ladder, the more it sways and the longer the sway rings on.
   A twin-stick game (こあ2 2026-12-18「ツインスティック向けのゲームに統一」): the second stick (a pad's right stick, the
   arrow keys or the mouse, the right half of a phone's screen) sprays water the way it is pushed while the lever keeps
   moving the ladder; a button (B, or any: A, the shoulders) throws the hook onto the wall and holds the ladder still (and,
   beside a standpipe, fills the tank). People at the windows climb aboard when the bucket stops in front of them and slide
   down the chute along the ladder; one who panics jumps, and must be caught in the bucket.
   The bosses live in bosses.js, the scenery (sky, city, facades, flames) in scenery.js. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const STAGES = window.HookStages, TRAIN = window.HookTrain, SC = window.HookScenery;
const SW = 240, SH = 320, PT = 16, PB = 304, PH = PB - PT;
const RECKEY = 'hook';

/* ---------------- the building ---------------- */
const STREET = 40, FH = 32, FAC = 56;                 // street level (world y), floor height, the facade's left edge
const WX = c => 66 + c * 36, WW = 22, WY0 = 7, WH = 19;  // window c: x, width; its sill sits WY0 above the floor line
const PVX = 30, PVY = 30;                              // the turntable on the truck (world)

/* ---------------- tuning ---------------- */
const LIVES_MAX = 5;
// the building's hold (stages.js struct, seconds at the base rate) times this (+0.004 a stage) (こあ2 2026-12-18「時間制限は現状あってないような
// 感じなので厳しい方がいい」): a stage now has to be climbed with purpose
const STRUCT_K = 0.5;
const EXT_UP = 1, EXT_DN = 2;                           // the ladder runs out / in (px a frame): whole dots, so the tower scrolls
                                                       // one dot every frame (koa2 2026-12-12: 0.75 scrolled 1,1,1,0 and looked like a low frame rate)
const SWING_ACC = 0.11, SWING_MAX = 1.35;              // the bucket's left / right command
const SPRAY_N = 2, SPRAY_V = 4.1, GRAV = 0.1;          // droplets a frame, their speed, gravity
const WATER_USE = 0.42, PUMP = 0.1, PIPE = 1.25;       // the tank: per frame of spraying, the truck's pump, a standpipe
const DRY_OK = 20;                                       // a tank run dry sprays again from this much water
const DOUSE = 0.028;                                   // fire one droplet takes off a window
// heat (こあ2 2026-12-18「ヒートも序盤あまり機能してない」): the flames reach past their window (HEAT_REACH, more when they roar), it
// builds faster, and it only starts to cool off a little while after the bucket has left the flames (COOL_WAIT)
const HEAT_ROAR = 1.05, HEAT_BURN = 0.5, COOL = 0.26, COOL_WAIT = 40, HEAT_REACH = 7;
const BOARD_T = 26, SLIDE_T = 96;
const WASD = { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS' };
const WOB = 84;                                          // frames a loose thing shakes before it comes away
const DEB_W = { glass: 6, pot: 6, block: 7, rail: 11, ac: 10 };   // half widths of what falls
const BARS_HP = 50, GOND_H = 16, WIRE_T = 260;           // frames of hooking to pry the bars, the gondola's height, the wires' cycle

/* ---------------- pixel helpers ---------------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function ell(cx, cy, rx, ry, c) { cx = Math.round(cx); cy = Math.round(cy); for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5))))); D.rect(cx - w, cy + dy, w * 2 + 1, 1, c); } }
const disc = (x, y, r, c) => ell(x, y, r, r, c);
function line(x0, y0, x1, y1, c, w) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; w = w || 1; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / (n || 1), y = y0 + (y1 - y0) * i / (n || 1); D.rect(Math.round(x - (w - 1) / 2), Math.round(y - (w - 1) / 2), w, w, c); } }

/* ---------------- the people's colours ---------------- */
const TINTS = [{ X: 'x', Y: 'y', Z: 'e' }, { X: 's', Y: 't', Z: 'n' }, { X: 'g', Y: 'h', Z: 'f' }, { X: 'w', Y: 'u', Z: '1' }, { X: 'l', Y: 'm', Z: 'd' }, { X: '7', Y: '8', Z: '9' }, { X: 'C', Y: 'i', Z: 'e' }, { X: 'D', Y: 'E', Z: 'F' }];

/* ---------------- texts ---------------- */
const OPENING = [
  { sc: 'city', l: ['MIDNIGHT. THE CITY SLEEPS...', 'BUT SOMEONE IS AWAKE.'] },
  { sc: 'match', l: ['MATCHSTICK AND HIS FIREBUGS', 'STRIKE A CURSED MATCH -', 'AND THE FLAMES COME ALIVE.'] },
  { sc: 'station', l: ['ALARM! ALARM! ALL COMPANIES!', 'LADDER 9 ROLLS OUT.', 'ROOKIE RUBY TAKES THE BUCKET.'] },
];
const ENDING = [
  { sc: 'dawn', l: ['THE LAST FLAME GOES OUT.', 'THE SPIRE STANDS IN THE DAWN.'] },
  { sc: 'heli', l: ['MATCHSTICK IS IN HANDCUFFS.', 'EVERY ONE OF THEM IS SAFE.'] },
  { sc: 'home', l: ['LADDER 9 RETURNS TO QUARTERS.', 'WELL DONE, FIREFIGHTER RUBY.', 'THANK YOU FOR PLAYING!'] },
];
const BOSSNAME = { beast: 'BLAZE BEAST', inferno: 'INFERNO' };

/* ---------------- TRAINING (the lessons are played on the academy's practice tower) ---------------- */
const TUT = [
  // key: a keyboard and mouse, keyP: a pad, keyT: a touch screen (the twin stick is a different thing on each)
  { key: 'hTut1', keyP: 'hTut1P', keyT: 'hTut1T', goal: 'climb', n: 1 },    // run the ladder up to the marked floor
  { key: 'hTut2', keyP: 'hTut2P', keyT: 'hTut2T', goal: 'douse', n: 3 },    // spray with the second stick while the ladder moves: three windows on three floors
  { key: 'hTut3', goal: 'save', n: 2 },     // stop in front of the people
  { key: 'hTut4', goal: 'catch', n: 2 },    // catch the jumpers
  { key: 'hTut5', keyP: 'hTut5P', keyT: 'hTut5T', goal: 'hook', n: 1 },     // hook beside the standpipe and fill the tank
  { key: 'hTut6', goal: 'bug', n: 2 },      // knock the firebugs off their ropes
];

/* the stage card's NEW! plate: what the stage brings (stages.js nw) */
const NW = {
  bal: ['BALCONIES', 'LEDGES AND AIR CONDITIONERS', 'STICK OUT. GO AROUND THEM.'],
  cat: ['CATS', 'STOP AT THE WINDOW TO TAKE', 'ONE ALONG: A BIG BONUS.'],
  neon: ['NEON SIGNS', 'TWO FLOORS TALL.', 'SWING AROUND THEM.'],
  bug: ['FIREBUG', 'HE SETS FIRES FROM A ROPE.', 'HOSE HIM OFF IT!'],
  deb: ['LOOSE THINGS FALL', 'IF IT SHAKES, IT DROPS!', 'A HIT COSTS A LIFE!'],
  heavy: ['HEAVY DEBRIS', 'AIR CONDITIONERS SHAKE LOOSE.', 'A BALCONY ABOVE YOU STOPS IT.'],
  wind: ['HIGH WIND', 'THE LADDER SWAYS MORE.', 'HOOK ON TO HOLD STILL.'],
  bd: ['BACKDRAFT', 'GLOWING ROOMS BLOW OUT.', 'COOL THEM WITH WATER.'],
  bars: ['IRON BARS', 'STOP AT THE WINDOW AND', 'HOOK ON TO PRY THEM OFF.'],
  gond: ['GONDOLA', 'A WINDOW WASHER IS STUCK.', 'STOP BESIDE IT TO SAVE HIM.'],
  bomb: ['FIREBOMBS', 'THE FIREBUGS THROW THEM', 'AT THE BUCKET NOW.'],
  sprk: ['SPRINKLERS', 'HOOK ON BESIDE THE VALVE:', 'THE FLOORS AROUND GET SOAKED.'],
  wire: ['LIVE WIRES', 'THEY SPARK ON AND OFF.', 'HOOK THE BREAKER TO CUT THEM.'],
  gas: ['GAS CYLINDERS', 'FIRE NEARBY SETS THEM OFF.', 'COOL THEM WITH WATER.'],
  dark: ['THICK SMOKE', 'ONLY THE FIRE AND YOUR LAMP', 'LIGHT THE WAY.'],
  smoke: ['BLACK SMOKE', 'TOO HOT TO PASS THROUGH.', 'PUT OUT THE FIRE BELOW IT.'],
  lift: ['GLASS ELEVATOR', 'IT RIDES UP AND DOWN OUTSIDE.', 'SLIP PAST WHEN IT IS AWAY.'],
};

/* JA */
const JA = {
  nw: {
    bal: ['ベランダや室外機は', 'よけて進もう'],
    cat: ['窓の前で止まると乗る', '連れ帰ればボーナス'],
    neon: ['2階分の高さがある', '回りこんでよけよう'],
    bug: ['ロープで火をつけに来る', '水を当てて落とせ！'],
    deb: ['グラグラしたら落ちてくる', '当たるとミス！よけろ'],
    heavy: ['室外機もグラグラ落ちる', 'ベランダの下は安全'],
    wind: ['はしごが大きくゆれる', 'フックで止められる'],
    bd: ['光る窓は爆発する', '水で冷やそう'],
    bars: ['窓の前でフックを掛け', 'こじ開けよう'],
    gond: ['窓ふきの人を助けよう', '横に止まれば乗り移る'],
    bomb: ['放火魔が火炎びんを', '投げてくる よけよう'],
    sprk: ['バルブの横でフック', 'まわりの階に水がふる'],
    wire: ['ときどき火花が走る', 'ブレーカーにフック！'],
    gas: ['近くの火で爆発する', '水で冷やそう'],
    dark: ['炎とライトのまわり', 'しか見えない'],
    smoke: ['熱くて通れない', '下の火を消そう'],
    lift: ['外壁を上り下りする', 'すきを見て通りぬけよう'],
  },
  // { k: keyboard and mouse, p: pad, t: touch } or one pair for all
  tut: [
    { k: ['WASDで はしごを操作', 'Wで伸ばして 光る階へ'], p: ['左スティックで はしご操作', '上で伸ばして 光る階へ'], t: ['左半分で はしごを操作', '上へなぞって 光る階へ'] },
    { k: ['矢印キーかマウスで放水！', '動きながら 火を3つ消そう'], p: ['右スティックの向きに放水！', '動きながら 火を3つ消そう'], t: ['右半分をなぞった向きに放水', '動きながら 火を3つ消そう'] },
    ['人のいる窓の前で止まると', '乗り移って 下へ降りる。2人'],
    ['飛び降りた人を', 'バスケットで受け止めて！2人'],
    { k: ['赤いバルブの横で{F}', 'フックを掛けて 水を補給'], p: ['赤いバルブの横でLBかRB', 'フックを掛けて 水を補給'], t: ['赤いバルブの横でBボタン', 'フックを掛けて 水を補給'] },
    ['ロープの放火魔に水を当てて', '落とそう！2人'],
  ],
  op: [
    ['真夜中の街は 眠っている…', 'だが 起きている者がいた。'],
    ['放火魔マッチスティックが', '呪いのマッチをすった——', '炎が生き物になって暴れだす！'],
    ['出動！出動！全隊出動！', 'はしご車ラダー9、出場。', '新人ルビーが バスケットへ。'],
  ],
  ed: [
    ['最後の炎が消えた。', '夜明けの空に塔が立つ。'],
    ['マッチスティックは逮捕。', '一人残らず助かった。'],
    ['ラダー9は消防署へ帰る。', 'よくやった、消防士ルビー。', '遊んでくれてありがとう！'],
  ],
};
/* /JA */

/* ---------------- the mouse as the second stick (a PC) ----------------
   Held down over the screen, it sprays toward the pointer; the game draws a sight where it points while it is over the
   screen (and hides the system pointer there). Read outside the seeded state, like the keys. */
const PTR = { x: 0, y: 0, down: false, t: -1e9, live: 0, on() { return performance.now() - this.t < 3000 && performance.now() - this.live < 200; } };
(function () {
  const el = () => document.getElementById('disp');
  const at = e => {
    const d = el(); if (!d || document.body.classList.contains('rot')) return false;
    const r = d.getBoundingClientRect(); if (!r.width) return false;
    PTR.x = (e.clientX - r.left) / r.width * SW; PTR.y = (e.clientY - r.top) / r.height * SH;
    return PTR.x > -8 && PTR.x < SW + 8 && PTR.y > -8 && PTR.y < SH + 8;
  };
  const live = () => performance.now() - PTR.live < 200;
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !live()) return; if (at(e)) { PTR.t = performance.now(); IN.last = 'key'; } });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0 || !live()) return; const d = el(); if (d && d.contains(e.target) && at(e)) { PTR.down = true; PTR.t = performance.now(); } });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerType === 'mouse') PTR.down = false; });
  addEventListener('blur', () => { PTR.down = false; });
  setInterval(() => { const d = el(); if (!d) return; const h = live() && PTR.on(); if ((d.style.cursor === 'none') !== h) d.style.cursor = h ? 'none' : ''; }, 100);
})();

const G = {
  id: RECKEY, name: 'HOOK & LADDER', screen: 'tate', w: SW * 2, h: SH * 2, color: '#ff4d6d',
  S: null, music: window.HookMusic,
  _h: { WOB, BARS_HP, GOND_H, WIRE_T, ell, disc, line, clamp, hsh, SW, SH, PT, PB, PH, STREET, FH, FAC, WX, WW, WY0, WH, PVX, PVY },

  /* ---------------- app.js contract ---------------- */
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0, frame: 0 }; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'howplay'].includes(m); },
  canSave() { const S = this.S; return !!S && !S.tut && !S.boss && (S.mode === 'play' || S.mode === 'ready'); },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; S.mode = 'ready'; S.t = 0; },
  resumeSong(S) { return this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + ' / ' + this.floorOf(S.P.y) + 'F'; },
  padLabels: { a: 'hHook', b: 'hHook', aim: 'hSpray' },
  // twin stick on a phone (app.js twinCheck): the left half moves the ladder, the right half sprays, B (twinB) hooks
  twinTouch() { const m = this.S && this.S.mode; return m === 'play' || m === 'ready' || m === 'dying' || m === 'intro' || m === 'clear'; },
  twinB: true,
  padR: 'a', padL: 'b',   // the shoulders hook too (LB / LT, RB / RT, R3): the right thumb is on the stick
  howKeys(touch) {
    return touch ? [['☝ L', 'hMoveT'], ['☝ R', 'hSprayT'], ['B', 'hHookL']]
      : [['W A S D / L-STICK', 'hMoveL'], ['← → ↑ ↓ / 🖱 / R-STICK', 'hSprayL'], ['X / Z / Space / LB RB', 'hHookL'], ['Enter / P / Esc', 'kPause'], ['F', 'kFull']];
  },
  tutNote: 'hTutNote',
  logoAt: [120, 84],
  get cab() { return window.HOOK_CAB || null; },

  /* ---------------- records ---------------- */
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'RBY', s: 60000 }, { n: 'GUS', s: 50000 }, { n: 'LDR', s: 40000 }, { n: 'HOK', s: 30000 }, { n: 'SPR', s: 25000 }, { n: 'AXE', s: 20000 }, { n: 'HOS', s: 15000 }, { n: 'SIR', s: 10000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },

  /* ---------------- game flow ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, frame: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; Chip.play('title'); },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any building, any round; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9, hold: { lives: 'lives', time: 'P.water' }, timeWord: 'INFINITE WATER',
    jump(i, o) { const S = this.S; S.tut = null; S.stage = i; if (o.round) S.round = o.round; this.loadStage(); },
    extra: [{ l: 'PUT OUT ALL FIRES', run() { for (const w of this.S.win || []) if (w.fire > 0) { w.fire = 0; w.done = 1; } } },
      { l: 'SAVE EVERYONE', run() { const S = this.S; for (const w of S.win || []) if (w.vic && w.vic.st === 'wait') { w.vic.st = 'gone'; S.saved++; } for (const g of S.gonds || []) if (g.vic && g.vic.st === 'wait') { g.vic.st = 'gone'; S.saved++; } } },
      { l: 'TO THE ROOF', run() { const S = this.S; if (S.P) { S.P.y = this.roofY() - 40; S.P.hook = 0; } } },
      { l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 100000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'arcade' ? 0 : gm === 'easy' ? 2 : this.contStock(), conts: 0, frame: 0, savedAll: 0 }; BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    Chip.stop(); Chip.play('story');
  },
  def() { return this.S.tut ? TRAIN : STAGES[this.S.stage]; },
  floors() { return this.def().rows.length + 1; },
  roofY() { return STREET + this.floors() * FH; },
  floorOf(y) { return clamp(Math.floor((y - STREET) / FH) + 1, 1, this.floors()); },
  // the pace of the fire: the mode, the round, the stage
  rate() { const S = this.S; return S.tut ? 0 : this.def().rate * (S.gm === 'easy' ? 0.7 : S.gm === 'arcade' ? 1.2 : 1) * (1 + 0.25 * ((S.round || 1) - 1)) * BB.rk(S, 0.08); },   // (× the DIP rank, core.js BB.rk)
  // build the stage from its rows (stages.js)
  loadStage() {
    const S = this.S, def = this.def(), rows = def.rows, N = rows.length + 1;
    S.win = []; S.obs = []; S.pipes = []; S.gonds = []; S.sprk = []; S.wires = []; S.brk = []; S.smoke = []; S.cats = 0; S.catRide = 0; S.junk = []; S.power = 1; S.trig = []; S.wind = []; S.drops = []; S.riders = []; S.fall = []; S.bugs = []; S.deb = []; S.bombs = []; S.fx = []; S.pops = []; S.steam = [];
    S.boss = null; S.bossDone = 0; S.strikes = 0; S.flash = 0; S.shake = 0; S.board = null; S.miss = 0; S.out = 0; S.saved = 0; S.lost = 0; S.debT = 240; S.windNow = 0;
    let vi = 0, windFrom = null, windDir = 0;
    for (let i = rows.length - 1; i >= 0; i--) {
      const f = rows.length - i, [cells, ...tok] = rows[i].split(' '), base = STREET + f * FH;
      for (let c = 0; c < 5; c++) {
        const ch = cells[c], w = { f, c, fire: 0, wet: 0, k: '.', vic: null, bd: null, gas: null };
        if (ch === 'x') w.k = 'x'; else if (ch === 'o') w.k = 'o';
        else if (ch === 'f') w.fire = 0.45; else if (ch === 'F') w.fire = 0.9; else if (ch === '~') w.fire = 0.15;
        else if (ch === 'h' || ch === 'l') { w.vic = { p: 0, t: 0, tint: (vi * 5 + S.stage * 3) % TINTS.length, st: 'wait' }; vi++; if (ch === 'l') w.bars = { hp: BARS_HP }; }
        else if (ch === 'c') w.cat = { st: 'wait', t: Math.floor(hsh(f, c) * 99) };
        else if (ch === 'b') w.bd = { st: 'armed', t: 0, cool: 0, at: 300 + Math.floor(hsh(f, c) * 600) };
        else if (ch === 'g') w.gas = { st: 'ok', t: 0, cool: 0 };
        S.win.push(w);
      }
      for (const tk of tok) {
        const k = tk[0], a = tk.slice(1);
        if (k === 'B') { const [c0, c1] = a.split('-').map(Number); S.obs.push({ k: 'bal', x0: WX(c0) - 7, x1: WX(c1) + WW + 7, y0: base - 3, y1: base + 3 }); }
        else if (k === 'A') { const c = +a; S.obs.push({ k: 'ac', x0: WX(c) + 2, x1: WX(c) + 20, y0: base - 9, y1: base + 1 }); }
        else if (k === 'N') { const c = +a, x = WX(c) + WW + 3; S.obs.push({ k: 'neon', x0: x, x1: x + 9, y0: base + 2, y1: base + FH * 2 - 4, hue: (f + c) % 3 }); }
        else if (k === 'P') { const c = +a; S.pipes.push({ x: WX(c) + WW + 7, y: base + 12, f }); }
        else if (k === 'G') S.trig.push({ k: 'bug', f, done: 0 });
        else if (k === 'C') { const c = +a; S.gonds.push({ c, x0: WX(c) - 5, x1: WX(c) + WW + 5, lo: base + 4, hi: base + 2 * FH + 4, y: base + 4 + Math.floor(hsh(f, c + 7) * FH), v: 0.25, dir: hsh(c, f) < 0.5 ? 1 : -1, wait: 0, vic: { st: 'wait', t: 0, tint: (vi++ * 5 + S.stage * 3) % TINTS.length } }); }
        else if (k === 'L') { const [c, n] = a.split('-').map(Number); S.gonds.push({ lift: 1, c, x0: WX(c) - 4, x1: WX(c) + WW + 4, lo: base + 4, hi: base + n * FH + 4, y: base + 4 + Math.floor(hsh(f, c + 5) * n * FH), v: 0.7, dir: 1, wait: 0, vic: null }); }
        else if (k === 'S') { const c = +a; S.sprk.push({ x: WX(c) + WW + 7, y: base + 12, f, used: 0, t: 0 }); }
        else if (k === 'K') { const c = +a; S.brk.push({ x: WX(c) + WW + 7, y: base + 12, f }); }
        else if (k === 'E') { const [c0, c1] = a.split('-').map(Number); S.wires.push({ x0: WX(c0) - 4, x1: WX(c1) + WW + 4, y: base + WY0 + WH + 3, ph: Math.floor(hsh(f, c0 + 3) * WIRE_T) }); }
        else if (k === 'M') { const c = +a; S.smoke.push({ f, c, k: 1 }); }
        else if (k === 'D') S.trig.push({ k: 'deb', f, done: 0 });
        else if (k === 'W') { if (windFrom != null) S.wind.push({ y0: STREET + windFrom * FH, y1: base, dir: windDir }); windFrom = f; windDir = a === '<' ? -1 : 1; }
        else if (k === 'w') { if (windFrom != null) S.wind.push({ y0: STREET + windFrom * FH, y1: base, dir: windDir }); windFrom = null; }
      }
    }
    if (windFrom != null) S.wind.push({ y0: STREET + windFrom * FH, y1: STREET + N * FH + 200, dir: windDir });
    if (!S.tut) S.trig.push({ k: 'deb', f: 3, done: 0 });   // things fall from the third floor on, every stage
    this.buildLoose();
    S.wins = S.win.length; S.roofN = def.roof || 0; S.roofSaved = 0;
    S.struct = 100; S.drain = def.struct ? 100 / (def.struct * (STRUCT_K + 0.004 * (S.stage || 0)) * 60) * (S.gm === 'easy' ? 0.75 : 1) : 0;   // (the tall late towers a little more; EASY lasts longer)
    S.P = { x: 120, sx: 0, vx: 0, u: 0, y: STREET + 8, hook: 0, hookT: 0, aim: [0.6, -0.8], spray: 0, heat: 0, water: 100, inv: 0, emptyT: 0, coolT: 0 };
    S.cam = 0; S.camT = 0;
    S.frame = S.frame || 0; S.mode = 'intro'; S.t = 0;
    if (!S.tut) { Chip.stop(); Chip.play('start'); }
  },
  introLen() { return this.def().nw && !this.S.tut ? 250 : 170; },
  winAt(f, c) { return f >= 1 && f < this.floors() && c >= 0 && c < 5 ? this.S.win[(f - 1) * 5 + c] : null; },
  winBase(w) { return STREET + w.f * FH; },
  tune() { const S = this.S, B = S.boss; return !B || S.bossDone ? this.def().music : B.k === 'inferno' ? 'final' : 'boss'; },
  addScore(n, x, y, c) {
    const S = this.S; if (S.tut) return; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife * BB.ext(S) && (S.exts || 0) < 3) { S.exts = (S.exts || 0) + 1; S.nextLife = S.exts < 3 ? S.nextLife + 200000 : Infinity; if (S.lives >= LIVES_MAX) return; S.lives++; Chip.sfx('oneup'); S.pops.push({ x: 120, y: S.P.y + 40, t: 80, n: '1UP!', c: 'm' }); }
  },
  pop(n, x, y, c, t) { this.S.pops.push({ x, y, t: t || 60, n, c: c || '7' }); },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'howplay') { S.frame++; return this.stepAttract(); }
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') { S.frame++; return this.stepSelect(); }
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 300) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'opening' || S.mode === 'ending') { S.frame++; return this.stepStory(); }
    S.frame++;
    if (S.mode === 'intro') { if (S.t > this.introLen()) { S.mode = 'ready'; S.t = 0; } this.stepWorld(false); return; }
    if (S.mode === 'ready') { if (S.t === 1) Chip.play(this.tune()); if (S.t > 50) { S.mode = 'play'; S.t = 0; } this.stepWorld(false); return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    this.stepWorld(true);
  },
  stepWorld(live) {
    const S = this.S;
    if (live) this.stepPlayer(); else this.stepSway(0);
    this.stepCam();
    this.stepFire(live);
    this.stepPeople(live);
    this.stepDrops();
    if (live) { this.stepTriggers(); this.stepBugs(); this.stepDebris(); this.stepHazards(); if (this.stepGimmicks) this.stepGimmicks(); }
    if (S.boss && this.stepBoss) this.stepBoss(live);
    this.stepFx();
    if (S.tut) { if (live) this.stepTut(); return; }
    if (!live) return;
    // the building gives way, faster the more of it burns
    if (!S.boss) { S.struct -= S.drain * (0.75 + 1.9 * this.burnFrac()); if (S.struct <= 0) { S.struct = 0; return this.die('struct'); } }
    if (S.roofNag && S.P.y < this.roofY() - 40) S.roofNag = 0;
    if (S.P.heat >= 100) return this.die('heat');
    if (S.strikes >= 3) return this.die('strike');
    // the roof: the stage is won (or the boss comes)
    if (!S.boss && S.P.y >= this.roofY() - 6) {
      // everyone at the windows first: the roof waits until nobody is left inside
      // and every fire out (こあ2 2026-12-18「全部鎮火した方がいいかも」): the fires left are pointed at from the screen's edges (drawWorld)
      const wt = this.waiting(), bn = this.burning();
      if (wt || bn) { if (!S.roofNag) { S.roofNag = 1; Chip.sfx('warn'); this.pop(wt ? 'SAVE EVERYONE FIRST!' : 'PUT OUT EVERY FIRE!', 120, S.P.y + 50, 'p', 110); } return; }
      if (this.def().boss && !S.bossDone && this.startBoss) return this.startBoss();
      return this.clear();
    }
  },
  burningNear(f) { let n = 0; for (const w of this.S.win) if (w.fire > 0.3 && Math.abs(w.f - f) <= 1) n++; return n; },
  waiting() { let n = 0; for (const w of this.S.win) if (w.vic && w.vic.st === 'wait') n++; for (const g of this.S.gonds || []) if (g.vic && g.vic.st === 'wait') n++; return n; },
  // the windows still burning (the roof waits for them all to be out)
  burning() { let n = 0; for (const w of this.S.win) if (w.fire > 0) n++; return n; },
  burnFrac() { const S = this.S; let n = 0; for (const w of S.win) if (w.fire > 0.3) n++; return n / Math.max(1, S.wins); },

  /* ---------------- the ladder and the bucket ---------------- */
  height() { return Math.max(0, this.S.P.y - PVY); },
  // how much the ladder answers late: 0 near the truck, near 1 at the top of a tall tower
  limp() { const h = this.height(); return h / (h + 260); },
  bucketBox(x, y) { const P = this.S.P; x = x == null ? P.x + P.sx : x; y = y == null ? P.y : y; return { x0: x - 12, x1: x + 12, y0: y - 2, y1: y + 22 }; },
  hitObs(b) {
    const S = this.S;
    for (const o of S.obs) if (b.x1 > o.x0 && b.x0 < o.x1 && b.y1 > o.y0 && b.y0 < o.y1) return o;
    if (S.gonds) for (const g of S.gonds) if (b.x1 > g.x0 && b.x0 < g.x1 && b.y1 > g.y && b.y0 < g.y + GOND_H) return g;
    return null;
  },
  // the second stick (twin stick, こあ2 2026-12-18「ツインスティック向けに統一」): where the water goes, null when it is let go.
  // A phone's right half (IN.aim2, app.js), a pad's right stick (any angle), the arrow keys (8 ways) or the mouse held
  // down over the screen (toward the pointer, from the nozzle). The arrows never move the ladder (WASD does)
  twinAim() {
    if (IN.aim2 != null) return [Math.cos(IN.aim2), Math.sin(IN.aim2)];
    const st = IN.stick2; if (st) { const n = Math.hypot(st[0], st[1]); return [st[0] / n, st[1] / n]; }
    const c = IN.codes, ax = (c.ArrowRight ? 1 : 0) - (c.ArrowLeft ? 1 : 0), ay = (c.ArrowDown ? 1 : 0) - (c.ArrowUp ? 1 : 0);
    if (ax || ay) { const n = Math.hypot(ax, ay); return [ax / n, ay / n]; }
    if (PTR.down && PTR.on()) { const P = this.S.P, dx = PTR.x - (P.x + P.sx), dy = PTR.y - this.sy(P.y + 15); if (dx * dx + dy * dy > 16) { const n = Math.hypot(dx, dy); return [dx / n, dy / n]; } return P.aim.slice(); }
    return null;
  },
  // the lever: the pad's (left stick, d-pad), the touch screen's left half, and the keys other than the arrows (WASD,
  // or what the key config gave the lever)
  lever(d) { if (this.S.lockMove) return false; if (IN.held[d] & ~1) return true; const c = IN.codes; for (const k in c) if (c[k] === d && k.indexOf('Arrow') !== 0) return true; return false; },
  // the bucket already caught in something (a gondola that came down on it, a respawn): any way out is allowed
  // stuck: what overlaps now; a move is let through only if it overlaps less (never deeper through a balcony)
  stuck(b) { const o = this.hitObs(this.bucketBox()); if (!o) return false; const ov = (bb) => { const x = Math.min(bb.x1, o.x1) - Math.max(bb.x0, o.x0), y = Math.min(bb.y1, o.y1 != null ? o.y1 : o.y + GOND_H) - Math.max(bb.y0, o.y0 != null ? o.y0 : o.y); return x > 0 && y > 0 ? x * y : 0; }; return ov(b) < ov(this.bucketBox()); },
  topY() { const S = this.S; return S.boss ? S.boss.ceil : this.roofY() + 10; },
  stepPlayer() {
    const S = this.S, P = S.P;
    if (P.inv > 0) P.inv--;
    PTR.live = performance.now();
    // the twin stick: the lever moves the ladder, the second stick sprays (twinAim). The ladder still moves while spraying
    const tw = this.twinAim(), mv = d => this.lever(d);
    const sprayHeld = !!tw && !S.lockSpray;
    const now = (mv('l') ? 1 : 0) | (mv('r') ? 2 : 0) | (mv('u') ? 4 : 0) | (mv('d') ? 8 : 0), fresh = now & ~(P.mv || 0); P.mv = now;
    // the hook: B — or any button (A, the shoulders: the right thumb is on the stick) — throws it onto the wall (only in front
    // of the building); a button again or a fresh push of the lever lets go. A on a phone is the aim half's double tap
    // (app.js), which is not the hook: there B is the button
    if (IN.p('b') || (IN.p('a') && !(IN.held.a & 4))) {
      if (P.hook) { P.hook = 0; Chip.sfx('unhook'); }
      else if (P.x + P.sx > FAC + 10) {
        // the bucket stays where it hangs: the swing folds into its position (koa2 2026-12-12: hooking on with the bucket swung
        // out pulled it back into the neon sign beside it, and it could not move again)
        P.x = clamp(P.x + P.sx, 16, 226); P.sx = 0; P.vx = 0;
        P.hook = 1; P.hookT = 0; P.hx = P.x; Chip.sfx('hook'); if (S.tut && S.tut.i === 4) S.tut.hooked = 1; }
      else { Chip.sfx('clink'); this.pop('NO WALL', P.x + P.sx, P.y + 30, '8', 30); }
    } else if (P.hook && fresh) { P.hook = 0; Chip.sfx('unhook'); }
    if (P.hook) P.hookT++;
    if (tw) P.aim = tw;
    if (!P.hook) {
      // cats aboard make the bucket heavier (こあ2 2026-12-18「猫を抱えると少し重くなるとかいいかも」): it answers the lever slower,
      // swings a little less far, and sways longer (stepSway)
      const cat = S.catRide || 0, want = ((mv('r') ? 1 : 0) - (mv('l') ? 1 : 0)) * SWING_MAX * (1 - 0.14 * cat);
      P.u += clamp(want - P.u, -SWING_ACC * (1 - 0.28 * cat), SWING_ACC * (1 - 0.28 * cat));
      if (mv('u')) this.extend(EXT_UP); else if (mv('d')) this.extend(-EXT_DN);
    } else P.u = 0;
    // the commanded position moves; the tip lags behind it on a long ladder (and swings past when it stops)
    const du = P.u;
    if (du) {
      const nx = clamp(P.x + du, 16, 226), b = this.bucketBox(nx + P.sx, P.y);
      if (this.hitObs(b) && !this.stuck(b)) { P.u = 0; P.vx -= du * 0.3; } else { const a = nx - P.x - (P.lastDu || 0); P.x = nx; P.vx -= a * 1.7 * this.limp(); }
    }
    P.lastDu = du;
    // spraying
    P.spray = 0;
    // a dry tank stays dry until the pump or a standpipe has put back a usable head of water (koa2 2026-12-12: the pump's
    // trickle used to let a frame of spray out every other frame while EMPTY! was showing)
    if (P.water <= 0) P.dry = 1; else if (P.water >= DRY_OK) P.dry = 0;
    if (sprayHeld) {
      if (P.water > 0 && !P.dry) {
        P.spray = 1; P.water = Math.max(0, P.water - WATER_USE * (S.tut ? 0.5 : 1));
        const nx = P.x + P.sx + P.aim[0] * 9, ny = P.y + 15 - P.aim[1] * 7;
        for (let i = 0; i < SPRAY_N; i++) {
          const a = Math.atan2(-P.aim[1], P.aim[0]) + (rng(S) - 0.5) * 0.12, v = SPRAY_V * (0.94 + rng(S) * 0.1);
          S.drops.push({ x: nx, y: ny, vx: Math.cos(a) * v + P.vx * 0.5, vy: Math.sin(a) * v, t: 0 });
        }
        if (S.frame % 8 === 0) Chip.sfx('spray');
        if (!P.hook) P.vx -= P.aim[0] * 0.05 * this.limp();   // the kick of the jet
        if (S.tut && S.tut.i === 1) S.tut.sprayed = 1;
      } else { P.emptyT++; if (P.emptyT % 30 === 1) { Chip.sfx('empty'); this.pop('EMPTY!', P.x + P.sx, P.y + 34, 'p', 28); } }
    } else P.emptyT = 0;
    // the tank: the truck's pump (weaker the higher the bucket), a standpipe with the hook on
    const pipe = P.hook ? this.pipeNear() : null;
    if (pipe) { if (P.water < 100) { P.water = Math.min(100, P.water + PIPE); if (S.frame % 10 === 0) Chip.sfx('fill'); } pipe.on = 8; if (S.tut && S.tut.i === 4 && P.water >= 90) S.tut.filled = 1; }
    else if (!P.spray && !(S.tut && S.tut.i === 4)) P.water = Math.min(100, P.water + PUMP * (1.4 - this.limp()));   // (the hook lesson: the pump is off)
    this.stepSway(1);
    // heat: the flames near the bucket; it cools away from them
    const hot = this.heatAt(P.x + P.sx, P.y);
    if (hot > 0 && P.inv <= 0) { P.heat = Math.min(100, P.heat + hot * (S.gm === 'easy' ? 0.7 : 1) * (S.tut ? 0.4 : 1)); P.coolT = 0; if (S.frame % 12 === 0) Chip.sfx('sizzle'); }
    else if (++P.coolT > COOL_WAIT || (P.spray && P.aim[1] < -0.5)) P.heat = Math.max(0, P.heat - COOL - (P.spray && P.aim[1] < -0.5 ? 0.35 : 0));   // (spraying overhead cools at once)
  },
  // the bucket runs up / down the building, unless something overhangs it
  extend(d) {
    const S = this.S, P = S.P;
    const ny = clamp(P.y + d, S.boss ? S.boss.cam + 24 : STREET + 4, this.topY());
    if (ny === P.y) return;
    const b = this.bucketBox(P.x + P.sx, ny);
    if (this.hitObs(b) && !this.stuck(b)) { if (d > 0 && S.frame % 20 === 0) Chip.sfx('bump'); return; }
    P.y = ny;
  },
  stepSway(live) {
    const S = this.S, P = S.P, m = this.limp();
    if (P.hook) { P.sx *= 0.75; P.vx *= 0.5; if (Math.abs(P.sx) < 0.2) P.sx = 0; return; }
    // a spring that weakens with the ladder's length; little damping high up, so the sway rings on
    const cat = S.catRide || 0, k = 0.05 * (1 - m * 0.82) * (1 - 0.16 * cat), c = 0.14 * (1 - m * 0.75) * (1 - 0.2 * cat);
    let f = -k * P.sx - c * P.vx;
    const wnd = this.windAt(P.y);
    if (wnd) f += wnd * (0.012 + 0.01 * Math.sin(S.frame / 50)) * (0.4 + m);
    P.vx += f; const nsx = clamp(P.sx + P.vx, -34, 34);
    // the bucket swings against what overhangs: it bounces off
    const b = this.bucketBox(P.x + nsx, P.y);
    if (this.hitObs(b)) { P.vx = -P.vx * 0.4; } else P.sx = nsx;
    const tx = P.x + P.sx; if (tx < 12 || tx > 230) { P.vx = -P.vx * 0.5; P.sx = clamp(tx, 12, 230) - P.x; }
  },
  windAt(y) { for (const w of this.S.wind) if (y >= w.y0 && y < w.y1) return w.dir; return 0; },
  pipeNear() { const S = this.S, P = S.P, x = P.x + P.sx; for (const p of S.pipes) if (Math.abs(p.x - x) < 20 && Math.abs(p.y - (P.y + 10)) < 18) return p; return null; },
  // how hot the flames make it here (per frame)
  heatAt(x, y) {
    const S = this.S, b = this.bucketBox(x, y); let h = 0;
    for (const w of S.win) {
      if (w.fire < 0.3) continue;
      const base = this.winBase(w), wx = WX(w.c), roar = w.fire > 0.7;
      const e = HEAT_REACH, r = roar ? { x0: wx - 9 - e, x1: wx + WW + 9 + e, y0: base + WY0 - 2 - e, y1: base + WY0 + WH + 12 + e } : { x0: wx - 2 - e, x1: wx + WW + 2 + e, y0: base + WY0 - e, y1: base + WY0 + WH + e };
      if (b.x1 > r.x0 && b.x0 < r.x1 && b.y1 > r.y0 && b.y0 < r.y1) h += roar ? HEAT_ROAR * w.fire : HEAT_BURN;
    }
    return h;
  },
  stepCam() {
    const S = this.S, P = S.P;
    let want = P.y - 96;
    if (S.boss) want = S.boss.cam;
    want = clamp(want, 0, Math.max(0, this.roofY() + 120 - PH));
    S.cam += (want - S.cam) * 0.12; if (Math.abs(want - S.cam) < 0.3) S.cam = want;
  },
  sy(wy) { return PB - (wy - Math.round(this.S.cam)); },   // the camera in whole dots: everything on the screen steps together
  onScreen(wy, m) { const S = this.S; m = m || 0; return wy > S.cam - m && wy < S.cam + PH + m; },

  /* ---------------- fire ---------------- */
  stepFire(live) {
    const S = this.S, r = this.rate(), N = this.floors();
    for (const w of S.win) {
      if (w.wet > 0) w.wet--;
      if (w.fire > 0) {
        if (live) w.fire = Math.min(1, w.fire + (0.00025 + 0.0006 * w.fire) * r);
        // it spreads: upward most, sideways, rarely down; only near the bucket's floors (what is far away waits)
        if (live && w.fire > 0.55 && !w.done && Math.abs(this.winBase(w) - S.P.y) < FH * 9 && rng(S) < 0.0011 * w.fire * r) {
          const d = rng(S), [df, dc] = d < 0.45 ? [1, 0] : d < 0.7 ? [0, -1] : d < 0.95 ? [0, 1] : [-1, 0];
          const n = this.winAt(w.f + df, w.c + dc);
          // never a wall of fire: a floor and its neighbours hold at most five burning windows between them
          if (n && n.k !== 'x' && n.fire === 0 && !n.done && n.wet <= 0 && !n.vic && !n.bd && this.burningNear(n.f) < 5) n.fire = 0.2;
        }
      }
      if (w.vic && w.fire > 0) w.fire = Math.max(0, w.fire - 0.002);   // a trapped room never goes up itself: the flames come from beside it
    }
  },
  douse(w, n) {
    const S = this.S, was = w.fire;
    w.fire = Math.max(0, w.fire - n); if (w.fire < 0.06) w.fire = 0;   // the last embers go with the steam
    if (was > 0 && S.frame % 3 === 0) S.steam.push({ x: WX(w.c) + 4 + rng(S) * 14, y: this.winBase(w) + WY0 + 10 + rng(S) * 8, t: 0, r: 2 });
    if (was > 0 && w.fire === 0) {
      // a room put out stays out: it never catches again, from a neighbour or a firebug (こあ2 2026-12-18「延焼は消えたところからは
      // 起こらないように」) — so putting every fire out (the roof wants it) is a job that gets done
      w.wet = 900; w.done = 1; S.out++;
      const pts = was > 0.7 ? 200 : 100; this.addScore(pts, WX(w.c) + 11, this.winBase(w) + 30, 'x');
      Chip.sfx('douse'); for (let i = 0; i < 6; i++) S.steam.push({ x: WX(w.c) + 2 + i * 3, y: this.winBase(w) + WY0 + 4 + rng(S) * 12, t: -i * 3, r: 3 });
      if (S.tut && S.tut.i === 1) S.tut.cnt++;
    }
  },
  stepDrops() {
    const S = this.S, P = S.P, b = this.bucketBox();
    for (let i = S.drops.length - 1; i >= 0; i--) {
      const d = S.drops[i]; d.t++; d.vy -= GRAV; d.x += d.vx; d.y += d.vy;
      let gone = d.t > 90 || d.y < S.cam - 20 || d.x < -4 || d.x > SW + 4;
      if (!gone && d.x > FAC) {
        // on a window: the flames (or the backdraft's seals, or a gas cylinder) take it
        const f = Math.floor((d.y - STREET) / FH), w = f >= 1 ? this.winAt(f, Math.round((d.x - 66 - 11) / 36)) : null;
        if (w) {
          const base = this.winBase(w), wx = WX(w.c);
          if (d.x >= wx - 3 && d.x <= wx + WW + 3 && d.y >= base + WY0 - 2 && d.y <= base + WY0 + WH + (w.fire > 0.7 ? 10 : 2)) {
            if (w.fire > 0) { this.douse(w, DOUSE * (S.gm === 'easy' ? 1.25 : 1)); gone = true; }
            else if (w.bd && w.bd.st !== 'gone') { this.coolBd(w); gone = true; }
            else if (w.gas && w.gas.st === 'arm') { w.gas.cool++; if (w.gas.cool > 20) { w.gas.st = 'ok'; w.gas.t = 0; w.gas.cool = 0; this.addScore(300, wx + 11, base + 30, 'x'); this.pop('COOLED', wx + 11, base + 40, 'x'); Chip.sfx('douse'); } gone = true; }
            else if (w.wet < 200 && d.t > 6) { w.wet = Math.max(w.wet, 200); }
          }
        }
        if (!gone) for (const g of S.bugs) if (g.st === 'rope' && Math.abs(d.x - g.x) < 7 && d.y > g.y - 2 && d.y < g.y + 16) { this.hitBug(g); gone = true; break; }
      }
      if (!gone && this.hitBossDrop && this.hitBossDrop(d)) gone = true;
      // a droplet falling back onto the bucket cools it
      if (!gone && d.vy < 0 && d.t > 8 && d.x > b.x0 && d.x < b.x1 && d.y > b.y0 && d.y < b.y0 + 14) { P.heat = Math.max(0, P.heat - 0.4); gone = true; }
      if (gone) S.drops.splice(i, 1);
    }
  },

  /* ---------------- people ---------------- */
  stepPeople(live) {
    const S = this.S, P = S.P, bx = P.x + P.sx;
    // someone climbing into the bucket
    if (S.board) { S.board.t++; if (S.board.t >= BOARD_T) { S.riders.push({ s: 0, tint: S.board.tint }); S.board = null; } }
    for (const w of S.win) {
      const v = w.vic; if (!v || v.st !== 'wait') continue;
      v.t++;
      const base = this.winBase(w), cx = WX(w.c) + 11;
      // into the bucket: the bucket stopped at the sill
      if (live && !S.board && !v.jumper && !(w.bars && w.bars.hp > 0) && Math.abs(bx - cx) < 13 && Math.abs(P.y - (base + WY0 - 4)) < 10 && Math.abs(P.vx) < 1.6) {
        v.st = 'gone'; S.board = { t: 0, tint: v.tint, x: cx, y: base + WY0 };
        S.saved++; this.addScore(500, cx, base + 34, 'm'); this.pop('SAVED!', cx, base + 44, 'C', 50); Chip.sfx('board');
        if (S.tut && S.tut.i === 2) S.tut.cnt++;
        continue;
      }
      // panic: the flames beside the room; only while on the screen (nobody jumps where it cannot be seen)
      if (!live || !this.onScreen(base + 20, -8)) continue;
      let heat = 0; for (const [df, dc] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const n = this.winAt(w.f + df, w.c + dc); if (n) heat += n.fire * (df === -1 ? 1.3 : 1); }
      const pace = S.tut ? (S.tut.i === 3 ? 0.006 : 0) : (0.00012 + 0.0011 * heat) * this.rate();
      v.p = Math.min(w.bars && w.bars.hp > 0 ? 0.95 : 1, v.p + pace);
      if (v.p >= 1) { v.st = 'jump'; S.fall.push({ x: cx - 6, y: base + WY0 + 2, vx: (rng(S) - 0.5) * 0.6, vy: 1.6, t: 0, tint: v.tint, w }); Chip.sfx('scream'); }
    }
    // the jumpers
    const b = this.bucketBox();
    for (let i = S.fall.length - 1; i >= 0; i--) {
      const f = S.fall[i]; f.t++; f.vy = Math.max(-3.2, f.vy - 0.11); f.x += f.vx; f.y += f.vy;
      if (f.vy < 0 && f.x + 10 > b.x0 && f.x + 2 < b.x1 && f.y > b.y0 + 4 && f.y < b.y0 + 24) {
        S.fall.splice(i, 1); S.riders.push({ s: 0, tint: f.tint }); S.saved++;
        this.addScore(1000, f.x + 6, f.y + 20, 'm'); this.pop('NICE CATCH!', f.x + 6, f.y + 32, 'l', 70); Chip.sfx('catch');
        P.vx += f.vx * 0.5 - 0.4 * Math.sign(P.vx || 1); S.shake = 6;
        if (S.tut && S.tut.i === 3) S.tut.cnt++;
        continue;
      }
      if (f.y < S.cam - 30) {
        S.fall.splice(i, 1);
        if (S.tut) { if (f.w && f.w.vic) { f.w.vic.st = 'wait'; f.w.vic.p = 0; } continue; }
        S.strikes++; S.lost++; Chip.sfx('strike'); this.pop('MISS!', 120, S.cam + 30, 'p', 80); S.flash = 10;
      }
    }
    // down the chute
    for (let i = S.riders.length - 1; i >= 0; i--) { const r = S.riders[i]; r.s += 1 / SLIDE_T; if (r.s >= 1) S.riders.splice(i, 1); }
  },

  /* ---------------- firebugs, debris, the dangerous windows ---------------- */
  stepTriggers() {
    const S = this.S, P = S.P;
    for (const tr of S.trig) {
      const y = STREET + tr.f * FH;
      if (tr.k === 'bug' && !tr.done && P.y > y - FH * 3) {
        tr.done = 1;
        // he comes down a rope from three floors above, on the side away from the bucket
        const x = P.x + P.sx < 140 ? 196 : 92;
        S.bugs.push({ x, rx: x, y: y + FH * 3 + 10, vy: -0.32, st: 'rope', hp: 0, t: 0, sw: 0, bomb: 140 });
        Chip.sfx('laugh');
      }
      if (tr.k === 'deb' && P.y > y) tr.on = 1;
    }
  },
  hitBug(g) {
    const S = this.S; g.hp++; g.hit = 6; Chip.sfx('pssh');
    if (g.hp >= 5) { g.st = 'fall'; g.vy = 1.5; g.vx = (g.x > 150 ? 0.6 : -0.6); this.addScore(500, g.x, g.y + 20, 'm'); this.pop('BUSTED!', g.x, g.y + 30, 'l', 60); Chip.sfx('bust'); if (S.tut && S.tut.i === 5) S.tut.cnt++; }
  },
  stepBugs() {
    const S = this.S, P = S.P;
    for (let i = S.bugs.length - 1; i >= 0; i--) {
      const g = S.bugs[i]; g.t++; if (g.hit) g.hit--;
      if (g.st === 'rope') {
        // he swings out from the wall and lets himself down, lighting the windows he passes
        g.y += g.vy * (S.tut ? 0.6 : 1); g.x = g.rx + Math.sin(g.t / 40) * 30;
        const f = Math.floor((g.y - STREET) / FH), w = this.winAt(f, Math.round((g.x - 77) / 36));
        if (w && w.k !== 'x' && !w.vic && !w.bd && !w.done && w.fire === 0 && w.wet <= 0 && g.t % 30 === 0 && rng(S) < 0.6) { w.fire = 0.35; Chip.sfx('ignite'); }
        // later stages: a firebomb at the bucket
        if (this.def().bombs && !S.tut && --g.bomb <= 0) { g.bomb = 180; const dx = P.x + P.sx - g.x, dy = P.y + 12 - g.y; S.bombs.push({ x: g.x, y: g.y + 6, vx: clamp(dx / 60, -2, 2), vy: dy / 60 + 1.8, t: 0 }); Chip.sfx('throw'); }
        if (g.y < STREET + FH + 4) { g.st = 'away'; }
      } else if (g.st === 'away') { g.x += g.x > 120 ? 1.2 : -1.2; if (g.x < -12 || g.x > SW + 12) S.bugs.splice(i, 1); }
      else { g.vy -= 0.12; g.y += g.vy; g.x += g.vx; if (g.y < S.cam - 30) S.bugs.splice(i, 1); }
    }
    // firebombs
    const b = this.bucketBox();
    for (let i = S.bombs.length - 1; i >= 0; i--) {
      const m = S.bombs[i]; m.t++; m.vy -= 0.06; m.x += m.vx; m.y += m.vy;
      if (m.x > b.x0 && m.x < b.x1 && m.y > b.y0 && m.y < b.y1 && S.P.inv <= 0) { S.P.heat += 20; this.burst(m.x, m.y, 1); S.bombs.splice(i, 1); Chip.sfx('boom'); continue; }
      if (m.y < S.cam - 20 || m.t > 200) S.bombs.splice(i, 1);
    }
  },
  // what falls (koa2 2026-12-12: from stage 1 a hit costs a life; then "what falls should be seen on the screen first: a balcony
  // shaking loose"). The loose things are on the wall from the start: flower pots on the sills, balcony railings, air
  // conditioners (from stage 7), and the glass of a roaring window. Above the bucket, on the screen, one of them starts to
  // shake (dust trickles, it creaks) for WOB frames, then it comes away and falls. Nothing falls from off the screen.
  // Balconies, signs and air conditioners further down stop what falls past them: they are cover.
  // the pots still on the sills of windows where someone now waits come away (the lessons put people in later)
  clearSill() { const S = this.S; if (S.loose) S.loose = S.loose.filter(L => L.k !== 'pot' || L.st !== 'set' || !(L.w.vic || L.w.cat)); },
  buildLoose() {
    const S = this.S, N = this.floors(); S.loose = [];
    // no pot on the sill of a window where someone (or the cat) is waiting: it would hide them (こあ2 2026-12-18「人物が
    // 花瓶に隠れてわかりづらいのが理不尽」)
    for (const w of S.win) if (w.f >= 3 && w.k !== 'x' && !w.bd && !w.vic && !w.cat && hsh(w.f * 7 + S.stage, w.c + 11) < 0.22)
      S.loose.push({ k: 'pot', x: WX(w.c) + 11, y: this.winBase(w) + WY0 + 4, w, st: 'set', t: 0, col: Math.floor(hsh(w.c, w.f) * 3) });
    // from stage 7: window air conditioners on brackets under the sills (in nobody's way until they come down)
    else if (S.stage >= 6 && w.f >= 3 && w.k !== 'x' && hsh(w.f * 5 + S.stage, w.c + 29) < 0.1) S.loose.push({ k: 'ac', x: WX(w.c) + 11, y: this.winBase(w) + WY0 - 5, w, st: 'set', t: 0 });
    for (const o of S.obs) {
      if (o.k === 'bal' && o.y0 > STREET + FH * 2) o.loose = S.loose[S.loose.push({ k: 'rail', x: (o.x0 + o.x1) / 2, y: o.y1 + 5, o, st: 'set', t: 0 }) - 1];
      if (o.k === 'ac' && S.stage >= 6 && o.y0 > STREET + FH * 2) o.loose = S.loose[S.loose.push({ k: 'ac', x: (o.x0 + o.x1) / 2, y: (o.y0 + o.y1) / 2, o, st: 'set', t: 0 }) - 1];
    }
  },
  stepDebris() {
    const S = this.S, P = S.P, bx = P.x + P.sx;
    if (!S.loose) return;
    const on = S.trig.some(t => t.k === 'deb' && t.on), heavy = S.stage >= 6;
    if (on && !S.boss && !S.board && --S.debT <= 0) {
      // one that hangs over the bucket, between a floor and a half above it and the top of the screen
      const lo = P.y + FH * 1.5, hi = S.cam + PH - 28, near = (x, hw) => Math.abs(x - bx) < hw + 22;
      let pick = null;
      for (const L of S.loose) if (L.st === 'set' && L.y > lo && L.y < hi && near(L.x, DEB_W[L.k]) && (!pick || L.y < pick.y)) pick = L;
      // or the glass of a roaring window up there
      if (!pick) for (const w of S.win) { const y = this.winBase(w) + WY0 + WH / 2, x = WX(w.c) + 11; if (w.fire > 0.7 && !w.glass && y > lo && y < hi && near(x, DEB_W.glass) && (!pick || y < pick.y)) pick = { k: 'glass', x, y, w, st: 'set', t: 0 }; }
      if (pick) {
        if (pick.k === 'glass') { pick.w.glass = pick; S.loose.push(pick); }
        pick.st = 'wob'; pick.t = 0;
        S.deb.push({ x: pick.x, y: pick.y, y0: pick.y, vy: 0, warn: WOB, k: pick.k, hw: DEB_W[pick.k], r: 0, L: pick });
        S.debT = Math.round((280 + rng(S) * 240) / Math.max(0.6, this.rate()) * (heavy ? 0.8 : 1));
      } else S.debT = 30;
    }
    const b = this.bucketBox();
    for (let i = S.deb.length - 1; i >= 0; i--) {
      const d = S.deb[i], L = d.L;
      if (d.warn > 0) {
        d.warn--; L.t++; if (L.t % 14 === 1) Chip.sfx('creak');
        if (L.t % 6 === 0) S.fx.push({ k: 'spark', x: d.x - d.hw + rng(S) * d.hw * 2, y: d.y - 4, vx: 0, vy: -0.4, t: 12, l: 30, dust: 1 });
        if (d.warn === 0) {
          L.st = 'gone'; Chip.sfx('crack');
          if (L.k === 'ac') S.obs.splice(S.obs.indexOf(L.o), 1);   // only ever opens the way
        }
        continue;
      }
      d.vy -= d.k === 'ac' ? 0.11 : d.k === 'pot' ? 0.07 : 0.09; d.vy = Math.max(d.vy, d.k === 'pot' ? -2.6 : -3.0); d.y += d.vy; d.r += d.k === 'rail' ? 0.06 : 0.2;   // everything falls slowly enough to see coming (こあ2 2026-12-18「ものの落下速度（人物以外）はもう少し遅くても」), a pot slowest
      const box = { x0: d.x - d.hw, x1: d.x + d.hw, y0: d.y - 5, y1: d.y + 5 };
      const hit = d.y < d.y0 - 14 && this.hitObs(box);
      if (hit && hit !== (L && L.o)) { this.burst(d.x, d.y, 0); Chip.sfx('bump'); S.deb.splice(i, 1); continue; }
      if (box.x1 > b.x0 && box.x0 < b.x1 && box.y0 < b.y1 && box.y1 > b.y0 && P.inv <= 0) {
        S.shake = 16; S.flash = 8; this.burst(d.x, d.y, 1); Chip.sfx('clang'); S.deb.splice(i, 1);
        return this.die('crush');
      }
      if (d.y < S.cam - 30) S.deb.splice(i, 1);
    }
  },
  coolBd(w) {
    const bd = w.bd; bd.cool++;
    if (bd.cool >= 26) { bd.st = 'gone'; w.wet = 900; this.addScore(300, WX(w.c) + 11, this.winBase(w) + 30, 'x'); this.pop('COOLED', WX(w.c) + 11, this.winBase(w) + 40, 'x'); Chip.sfx('douse'); if (bd.st === 'blow') bd.st = 'gone'; }
  },
  stepHazards() {
    const S = this.S, P = S.P, bx = P.x + P.sx;
    for (const w of S.win) {
      const base = this.winBase(w), cx = WX(w.c) + 11, cy = base + WY0 + 10;
      if (w.bd && w.bd.st !== 'gone') {
        const bd = w.bd;
        if (bd.st === 'armed' && this.onScreen(cy, -20)) { bd.t++; if (bd.t > bd.at || (Math.abs(bx - cx) < 40 && Math.abs(P.y + 10 - cy) < 44)) { bd.st = 'swell'; bd.t = 0; Chip.sfx('rumble'); } }
        else if (bd.st === 'swell') { bd.t++; if (bd.t > 70) { bd.st = 'blow'; bd.t = 0; Chip.sfx('boom'); S.shake = 14; } }
        else if (bd.st === 'blow') {
          bd.t++;
          const r = Math.min(60, bd.t * 4);
          if (P.inv <= 0 && !bd.hit && Math.abs(bx - cx) < r + 8 && Math.abs(P.y + 10 - cy) < 22) { bd.hit = 1; P.heat += 45; P.vx += Math.sign(bx - cx || 1) * 2; S.flash = 8; }
          if (bd.t > 40) { bd.st = 'gone'; w.fire = 1; }
        }
      }
      if (w.gas && w.gas.st !== 'gone') {
        const g = w.gas;
        let near = w.fire; for (const [df, dc] of [[0, -1], [0, 1], [-1, 0]]) { const n = this.winAt(w.f + df, w.c + dc); if (n) near = Math.max(near, n.fire); }
        if (g.st === 'ok' && near > 0.6 && this.onScreen(cy, -10)) { g.st = 'arm'; g.t = 0; g.cool = 0; Chip.sfx('hiss'); }
        else if (g.st === 'arm') { g.t++; if (g.t > 170) { g.st = 'gone'; this.burst(cx, cy, 2); Chip.sfx('boom'); S.shake = 16; if (P.inv <= 0 && Math.hypot(bx - cx, P.y + 10 - cy) < 48) { P.heat += 40; P.vx += Math.sign(bx - cx || 1) * 2.2; S.flash = 8; } for (const [df, dc] of [[0, -1], [0, 1], [1, 0], [0, 0]]) { const n = this.winAt(w.f + df, w.c + dc); if (n && n.k !== 'x' && !n.vic && !n.done) n.fire = Math.max(n.fire, 0.65); } } }
      }
    }
  },
  burst(x, y, big) { const S = this.S; S.fx.push({ k: 'boom', x, y, t: 0, big }); for (let i = 0; i < 10 + big * 8; i++) { const a = rng(S) * 6.28, v = 0.6 + rng(S) * (1.5 + big); S.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.8, t: 0, l: 24 + (rng(S) * 20 | 0) }); } },
  stepFx() {
    const S = this.S;
    for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t++; if (f.k === 'spark') { f.vy -= 0.05; f.x += f.vx; f.y += f.vy; if (f.t > f.l) S.fx.splice(i, 1); } else if (f.t > 30) S.fx.splice(i, 1); }
    for (let i = S.steam.length - 1; i >= 0; i--) { const s = S.steam[i]; s.t++; if (s.t > 0) s.y += 0.35; if (s.t > 40) S.steam.splice(i, 1); }
    for (let i = S.pops.length - 1; i >= 0; i--) { const p = S.pops[i]; p.t--; p.y += 0.3; if (p.t <= 0) S.pops.splice(i, 1); }
    if (S.shake) S.shake--; if (S.flash) S.flash--;
    for (const p of S.pipes) if (p.on) p.on--;
  },

  /* ---------------- miss, continue, clear ---------------- */
  die(why) {
    const S = this.S; S.mode = 'dying'; S.t = 0; S.why = why; S.miss++;
    Chip.stop(); Chip.sfx('die'); S.P.spray = 0; S.P.hook = 0;
  },
  stepDying() {
    const S = this.S, P = S.P; S.frame++;
    this.stepFire(false); this.stepDrops(); this.stepFx(); this.stepPeople(false); this.stepCam();
    P.sx += P.vx; P.vx *= 0.96;
    if (S.t % 9 === 0) S.steam.push({ x: P.x + P.sx - 6 + (S.t % 18) * 0.6, y: P.y + 18, t: 0, r: 3 });
    if (S.t === 40) Chip.play('miss');
    if (S.t === 170) {
      if (S.tut) { this.respawn(); S.mode = 'ready'; S.t = 30; return; }
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0 && S.round === 1) { S.mode = 'continue'; S.t = 0; Chip.play('cont'); return; }
        S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
      }
      this.respawn(); S.mode = 'ready'; S.t = 0;
    }
  },
  respawn() {
    const S = this.S, P = S.P;
    // back down two floors (out of what got her), cooled, the tank full; the building gets a breather
    if (!S.boss) P.y = Math.max(STREET + 8, P.y - FH * 2); else P.y = S.boss.home;
    while (this.hitObs(this.bucketBox(P.x, P.y)) && P.y > STREET + 8) P.y -= 4;
    Object.assign(P, { sx: 0, vx: 0, u: 0, hook: 0, heat: 0, water: 100, inv: 150 });
    S.strikes = 0; S.struct = Math.max(S.struct, 50); for (const L of S.loose || []) if (L.st === 'wob') L.st = 'set'; S.deb = []; S.debT = Math.max(S.debT, 200); S.bombs = []; S.fall = [];
    for (const w of S.win) if (w.vic && w.vic.st === 'wait') w.vic.p = Math.min(w.vic.p, 0.4);
    // the flames right around her are knocked back by the crews inside
    for (const w of S.win) if (Math.abs(this.winBase(w) - P.y) < FH * 2) w.fire = Math.min(w.fire, 0.4);
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = (S.exts || 0) < 3 ? 100000 + 200000 * (S.exts || 0) : Infinity; S.cs = null; Chip.sfx('coin'); this.respawn(); S.mode = 'ready'; S.t = 0; return; }
      S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  clear() {
    const S = this.S; S.mode = 'clear'; S.t = 0; S.P.spray = 0; S.P.hook = 0; S.deb = []; S.bombs = [];
    Chip.stop(); Chip.play('clear');
  },
  stepClear() {
    const S = this.S, P = S.P; S.frame++;
    this.stepFx(); this.stepDrops(); this.stepPeople(false); this.stepCam(); this.stepSway(0);
    // the fire dies down everywhere (the crews inside have it now); the people on the roof come down the chute
    for (const w of S.win) if (w.fire > 0) w.fire = Math.max(0, w.fire - 0.004);
    if (S.t > 30 && S.roofSaved < S.roofN && S.t % 34 === 0) { S.roofSaved++; S.riders.push({ s: 0, tint: (S.roofSaved * 3 + 1) % TINTS.length }); Chip.sfx('board'); }
    if (S.t === 220) {
      const left = S.win.filter(w => w.vic && w.vic.st === 'wait').length;
      S.allSaved = !left && !S.lost;
      S.tb = { saved: (S.saved + S.roofN) * 500, out: S.out * 50, water: Math.round(P.water) * 10, struct: Math.round(S.struct) * 50, nomiss: !S.miss ? 10000 : 0, all: S.allSaved ? 5000 : 0 };
      this.addScore(S.tb.saved + S.tb.out + S.tb.water + S.tb.struct + S.tb.nomiss + S.tb.all); Chip.sfx('tally');
    }
    if (S.t > 220 && S.t < 320 && S.t % 16 === 0) Chip.sfx('tally');
    if (S.t > 560 || (S.t > 330 && IN.p('a'))) {
      S.tb = null;
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.play('ending'); return; }
      S.stage++; this.loadStage();
    }
  },
  stepStory() {
    const S = this.S, pages = S.mode === 'opening' ? OPENING : ENDING;
    if (IN.p('st') || (S.t > 30 && IN.p('a'))) { if (IN.p('st')) S.sp = pages.length; else S.sp++; S.t = 0; Chip.sfx('move'); }
    else if (S.t > 420) { S.sp++; S.t = 0; }
    if (S.sp >= pages.length) {
      if (S.mode === 'opening') { this.loadStage(); return; }
      if (S.gm === 'easy') { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; }
      S.round++; S.stage = 0; this.loadStage();
    }
  },
  /* ---- the attract loop, the mode select, the name entry ---- */
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 600 : S.mode === 'howplay' ? 660 : 420;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'howplay' : S.mode === 'howplay' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 3) % 4; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 4; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); if (S.sel === 3) { this.startTutorial(); return; } this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
  },
  afterGame() {
    const S = this.S, sc = this.scores();
    if (S.score > sc[sc.length - 1].s) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
    else { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
  },
  stepEntry() {
    const S = this.S, AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-♥★';
    let k = AL.indexOf(S.name[S.ni]); if (k < 0) k = 0;
    if (IN.p('u') || IN.p('r')) { k = (k + 1) % AL.length; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('l')) { k = (k + AL.length - 1) % AL.length; Chip.sfx('move'); }
    S.name[S.ni] = AL[k];
    if (IN.p('st')) { Chip.sfx('select'); return this.commitEntry(); }
    if (IN.p('a')) { Chip.sfx('select'); S.ni++; if (S.ni >= 3) return this.commitEntry(); }
    if (IN.p('b') && S.ni > 0) { S.ni--; Chip.sfx('move'); }
    if (BBSel.entryTick(S)) this.commitEntry();   // 20 s, then the name as it stands (js/modesel.js)
  },
  commitEntry() {
    const S = this.S, r = BB.load(); r.scores = r.scores || {};
    const sc = this.scores().concat([{ n: S.name.join(''), s: S.score }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },

  /* ================= TRAINING ================= */
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, round: 1, score: 0, lives: 99, nextLife: 1e12, seed: 7, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, frame: 0, tut: { i: 0, cnt: 0, ok: 0, okT: 0 } };
    this.loadStage(); this.S.mode = 'ready'; this.S.t = 0; this.lesson(0); Chip.hold('train', () => this.S.tut);
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut; tu.i = i; tu.cnt = 0; tu.ok = 0; tu.okT = 0; tu.wave = 0; tu.hooked = 0; tu.filled = 0;
    S.fall = []; S.bugs = []; S.drops = []; S.pipes = []; S.P.heat = 0; S.P.water = 100; S.P.hook = 0;
    for (const w of S.win) { w.fire = 0; w.vic = null; w.wet = 0; }
    const L = TUT[i];
    // each lesson starts the bucket low on the practice tower, below what the lesson is about
    Object.assign(S.P, { x: L.goal === 'hook' ? 90 : 110, sx: 0, vx: 0, u: 0, y: L.goal === 'climb' ? STREET + 8 : STREET + (L.goal === 'save' ? 2 : 3) * FH, inv: 0 });
    if (L.goal === 'climb') tu.mark = 4;
    if (L.goal === 'douse') { for (const [f, c] of [[4, 1], [6, 3], [8, 2]]) this.winAt(f, c).fire = 0.5; }   // on three floors: spray while the ladder climbs
    if (L.goal === 'save') { this.winAt(4, 0).vic = { p: 0, t: 0, tint: 1, st: 'wait' }; this.winAt(5, 3).vic = { p: 0, t: 0, tint: 4, st: 'wait' }; this.clearSill(); }
    if (L.goal === 'catch') { this.winAt(6, 2).vic = { p: 0.3, t: 0, tint: 2, st: 'wait', jumper: 1 }; this.clearSill(); tu.next = [[6, 4], [6, 0]]; }
    if (L.goal === 'hook') { S.P.water = 15; S.pipes.push({ x: WX(2) + WW + 7, y: STREET + 4 * FH + 12, f: 4 }); }
    if (L.goal === 'bug') { tu.bugs = 0; }
    if (this.onTut) this.onTut();
  },
  stepTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], P = S.P;
    tu.wave++;
    if (L.goal === 'climb' && P.y >= STREET + tu.mark * FH && !tu.cnt) tu.cnt = 1;
    if (L.goal === 'catch' && !S.fall.length && !this.S.win.some(w => w.vic && w.vic.st === 'wait') && tu.next && tu.next.length && tu.cnt < 2) { const [f, c] = tu.next.shift(); this.winAt(f, c).vic = { p: 0.2, t: 0, tint: 5, st: 'wait', jumper: 1 }; this.clearSill(); }
    if (L.goal === 'hook' && tu.filled && !tu.cnt) tu.cnt = 1;
    if (L.goal === 'bug' && S.bugs.filter(g => g.st === 'rope').length < 1 && tu.cnt + S.bugs.filter(g => g.st === 'rope').length < 2 && tu.wave % 60 === 0) { const x = tu.bugs++ % 2 ? 100 : 180; S.bugs.push({ x, rx: x, y: STREET + 7 * FH, vy: -0.3, st: 'rope', hp: 0, t: 0, bomb: 1e9 }); }
    if (!tu.ok && tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; Chip.sfx('ok'); if (this.onTut) this.onTut(); }
    if (tu.ok) { tu.okT++; P.inv = Math.max(P.inv, 2); if (tu.okT > 80) { if (tu.i + 1 >= TUT.length) return this.endTutorial(true); this.lesson(tu.i + 1); } }
  },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.S = { mode: 'select', t: 0, frame: 0, sel: 1 }; Chip.play('clear'); this.S.tutDone = 120;
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutLines() {
    const S = this.S; if (!S || !S.tut || !this.tutStr) return null;
    const keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' };
    const dev = keys.touch ? 't' : IN.last === 'pad' ? 'p' : 'k', L = TUT[S.tut.i];
    if (this.ja()) { const j = JA.tut[S.tut.i]; return { ja: 1, l: (Array.isArray(j) ? j : j[dev]).map(l => l.replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F)) }; }
    const raw = this.tutStr(dev === 't' && L.keyT || dev === 'p' && L.keyP || L.key).replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F), s = raw.toUpperCase();
    // letters the arcade font lacks (hangul, hanzi, devanagari, arabic): the hall's dot letters (js/tutfont.js, { u: 1, l })
    for (const ch of s) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(raw, 216);
    const out = []; let cur = '';
    for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > 27) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) out.push(cur); return out;
  },
  ja() { return this.lang === 'ja' && window.HookJP; },
  jw(str) { let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16; return w; },
  jtext(str, x, y, c, o) {
    o = o || {}; const w = this.jw(str), g = D.g; let x0 = Math.round(o.a === 'c' ? x - w / 2 : x);
    for (const ch of str) {
      const hx = window.HookJP.g[ch], half = ch.charCodeAt(0) < 128;   // digits and key letters: half-width glyphs at the kana's height
      if (half && !hx) { D.text(ch, x0, y + 4, c); x0 += 8; continue; }
      if (hx) for (const [col, dx, dy] of [['0', 1, 1], [c, 0, 0]]) {
        g.fillStyle = BB.PAL[col];
        for (let r = 0; r < 16; r++) { const bits = parseInt(hx.substr(r * 4, 4), 16); if (bits) for (let b = 0; b < 16; b++) if (bits & (0x8000 >> b)) g.fillRect(x0 + b + dx, y + r + dy, 1, 1); }
      }
      x0 += half ? 8 : 16;
    }
  },
};
G.TINTS = TINTS; G.PTR = PTR; G.OPENING = OPENING; G.ENDING = ENDING; G.JA = JA; G.TUT = TUT; G.BOSSNAME = BOSSNAME; G.NW = NW; G.STAGES = STAGES; G.TRAIN = TRAIN;
BB.add(G);
window.HookGame = G;
})();
