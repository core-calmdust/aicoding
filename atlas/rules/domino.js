/* =====================================================================
   ドミノ rules — a guided tour on the 3D table (the game's own insert and tiles, atlas/models/domino.js), told by Pipphin
   (ピプルカ, the dolphin of the Caribbean café — av/boss-domino-0-0 when drawn, the guide's picture GUIDE).
   Ten pages, each with the real engine (../domino/engine.js) under it: the tiles · doubles (tap one) · matching an end (play
   one) · a tile that fits both ends (choose the end) · doubles lie across · nothing fits: draw (Draw) / pass (Block) · going out
   and the points · a blocked hand · All Fives (make a multiple of 5) · the spinner and the partnership game · ready.
   Contract: AtlasRules.domino = { start(ctx) → { stop(), panel } }   ctx = { el, Table3D, lang, panel, onStart(), onExit() }
   ===================================================================== */
(function () {
  'use strict';
  const GUIDE = '../images/atlas/av/boss-domino-0-0.webp';
  const T = (a, b) => window.DominoEngine.tid(a, b);
  /* pages: hands [you, rival], the tiles already played (in order: [seat, a, b, arm]), bone, rule, act (what to do):
     dbl (tap a double) · play (play any tile) · end (play a given tile on a given number) · draw (draw until you can, then play)
     · fives (score) — mark: what glows */
  const PAGES = [
    { rule: 'block', you: [[6, 6], [3, 4], [0, 2], [1, 5], [2, 6]], rv: 5, seq: [], show: true },
    { rule: 'block', you: [[2, 5], [4, 4], [0, 3], [1, 1], [3, 6]], rv: 5, seq: [], act: 'dbl' },
    { rule: 'block', you: [[2, 5], [4, 6], [0, 3], [1, 2]], rv: 5, seq: [[1, 3, 4, -1]], act: 'play' },
    { rule: 'block', you: [[4, 5], [0, 6], [2, 2]], rv: 4, seq: [[1, 3, 4, -1], [0, 3, 5, 0]], act: 'end', tile: [4, 5], mark: 'both' },
    { rule: 'block', you: [[1, 1], [2, 6], [0, 2]], rv: 4, seq: [[1, 3, 4, -1], [0, 3, 5, 0], [1, 1, 4, 1]], act: 'end', tile: [1, 1], endV: 1 },
    { rule: 'draw', you: [[0, 0], [2, 6]], rv: 4, seq: [[1, 3, 4, -1], [0, 3, 5, 0], [1, 4, 5, 1]], bone: [[1, 6], [0, 2], [5, 6], [1, 2], [3, 6]], act: 'draw' },
    { rule: 'block', you: [[0, 5]], rvHand: [[6, 6], [2, 4]], seq: [[0, 5, 5, -1], [1, 3, 5, 0], [0, 3, 3, 0], [1, 3, 1, 0]], act: 'play', out: true },
    { rule: 'block', you: [[0, 2]], rvHand: [[6, 6], [1, 4]], seq: [[1, 5, 5, -1], [0, 3, 5, 0]], blocked: true },
    { rule: 'fives', you: [[2, 4], [1, 5], [0, 0]], rv: 4, seq: [[1, 3, 6, -1], [0, 2, 3, 0]], act: 'fives', tile: [2, 4], endV: 2 },
    { rule: 'partner', four: true, seq: [[0, 6, 6, -1], [1, 6, 3, 0], [2, 6, 1, 1], [3, 3, 3, 0], [0, 1, 1, 1]], last: true },
  ];
  // (14 languages: name, ui, and each page's say / done)
  const TXT = {
    ja: { name: 'ピプルカ', next: 'つぎへ', back: 'もどる', start: '遊んでみる', again: 'もういちど', tapDbl: 'ダブルの牌をタップ', tapPlay: '牌をタップして置いてみて', tapEnd: '光っている牌を置こう', tapDraw: '山をタップして引こう', notDbl: 'それは2つの目がちがう牌だよ', noFit: 'その牌はどっちの端にも合わないね', wrongEnd: 'こっちじゃなくて、光っている端につなげてみて',
      s: [
        { say: 'やあ、カフェの看板イルカ<b>ピプルカ</b>だよ！ ドミノの牌は<b>28枚</b>。1枚に<b>0〜6の目が2つ</b>。同じ組み合わせは1枚ずつだけ。ぼくのヒレでも持てる大きさ！' },
        { say: '2つの目が同じ牌は<b>ダブル</b>。<b>[4|4]</b>みたいなやつ。きみの手から<b>ダブルを1枚タップ</b>してみて！', done: 'それ！ ダブルは7枚だけ。置くときはちょっと特別なんだ、あとで見せるね。' },
        { say: '場の牌の<b>両端の数字</b>に、同じ数字の牌を<b>つなげて</b>置くよ。いま端は<b>3と4</b>。<b>光っている牌</b>をタップして置いてみよう！', done: 'ぴったり！ 合った目どうしがくっついて、列がのびていくよ。' },
        { say: '<b>[4|5]</b>は端の<b>4</b>にも<b>5</b>にも合う！ 牌をタップすると<b>緑の牌</b>が置ける場所に出るから、<b>どちらか選んで</b>タップしてね。', done: 'それでOK！ どっちの端に置くかで、相手が出せる数字が変わるんだ。' },
        { say: 'ダブルは列に<b>横向き</b>に置くのがきまり。光っている<b>[1|1]</b>を端の<b>1</b>につなげてみて。', done: '横向きになった！ 端の数字は1のまま。目がそろって見えるでしょ？' },
        { say: '合う牌がない！ <b>ドロー</b>では<b>山から引く</b>よ。出せる牌が来るまで1枚ずつ。<b>山をタップ</b>して、来た牌を置こう。<b>ブロック</b>なら引かずに<b>パス</b>だよ。', done: 'やったね！ 山は最後の2枚だけ残すきまり。尾びれでつつきたくなるけどガマン。' },
        { say: '最後の1枚！ 出し切ったら<b>上がり</b>で、そのハンドの勝ち。<b>相手に残った牌の目の合計</b>がきみの点になるよ。置いてみて！', done: '上がり！ 相手の残りは [6|6] と [2|4]＝<b>18点</b>。重い牌は早めに出すのがコツ。' },
        { say: '端は<b>3と5</b>。きみも相手も<b>合う牌がない</b>！ 全員パスで<b>行き詰まり（ブロック）</b>。手を開いて、<b>残りの目が少ない人の勝ち</b>だよ。', done: 'きみの残りは<b>2</b>、相手は<b>17</b>。少ないきみの勝ちで、差の<b>15点</b>！' },
        { say: '<b>オールファイブ</b>では、置いたあと<b>両端の合計が5の倍数</b>なら、その数が点になる！ 端は<b>6と2</b>。光っている<b>[2|4]</b>を<b>2</b>の端へ。', done: '端は6と4、<b>6＋4＝10</b>で<b>10点</b>ゲット！ ヒレで数えると指が足りないけどね。' },
        { say: '最初のダブルは<b>スピナー</b>で<b>4方向</b>にのびる（オールファイブ）。<b>ペア戦</b>は4人で向かいが味方、28枚を全部配るよ。ルールは覚えたね、さあ<b>遊んでみよう</b>！' },
      ] },
    en: { name: 'Pipphin', next: 'Next', back: 'Back', start: 'Play', again: 'Again', tapDbl: 'Tap a double', tapPlay: 'Tap a tile to play it', tapEnd: 'Play the glowing tile', tapDraw: 'Tap the boneyard to draw', notDbl: 'Its two numbers differ — not a double', noFit: 'That one fits neither end', wrongEnd: 'Not there — join it to the glowing end',
      s: [
        { say: 'Hi, I’m <b>Pipphin</b>, the dolphin of the café! A domino set has <b>28 tiles</b>. Each shows <b>two numbers, 0 to 6</b>, and every pair appears once. Just the right size for a flipper!' },
        { say: 'A tile with the same number twice is a <b>double</b>, like <b>[4|4]</b>. <b>Tap a double</b> in your hand!', done: 'That’s it! There are only seven doubles, and they go down a special way — you’ll see.' },
        { say: 'You play a tile <b>onto an end</b> of the line, <b>matching its number</b>. The ends are <b>3 and 4</b>. Tap the <b>glowing tile</b> to play it!', done: 'A perfect match! The same numbers touch and the line grows.' },
        { say: '<b>[4|5]</b> fits the <b>4</b> and the <b>5</b>! Tap it and <b>green tiles</b> show where it can go — <b>pick one</b>.', done: 'Good! Which end you choose changes what your rival can play.' },
        { say: 'Doubles go <b>across</b> the line. Join the glowing <b>[1|1]</b> to the <b>1</b>.', done: 'Across it goes! The end still shows 1 — neat and tidy.' },
        { say: 'Nothing fits! In the <b>Draw</b> game you <b>draw from the boneyard</b>, one tile at a time until one fits. <b>Tap the boneyard</b>, then play it. In <b>Block</b> you just <b>pass</b>.', done: 'Nice! The last two tiles always stay in the boneyard. I keep wanting to flip them with my tail.' },
        { say: 'Your last tile! Play it and you <b>domino</b> — you win the hand and score the <b>pips left in your rival’s hand</b>. Go on!', done: 'Domino! Your rival kept [6|6] and [2|4]: <b>18 points</b>. Shed the heavy tiles early.' },
        { say: 'The ends are <b>3 and 5</b>, and <b>neither of you can play</b>! Everyone passes: the hand is <b>blocked</b>. The hands are shown and <b>the fewest pips left</b> wins.', done: 'You hold <b>2</b>, your rival <b>17</b>. Fewer pips: you win the difference, <b>15 points</b>!' },
        { say: 'In <b>All Fives</b>, if <b>the open ends add up to a multiple of 5</b> after your play, you score that much! The ends are <b>6 and 2</b>. Play the glowing <b>[2|4]</b> on the <b>2</b>.', done: 'The ends are 6 and 4: <b>6 + 4 = 10</b>, so <b>10 points</b>! Counting on flippers is hard, I ran out of fingers.' },
        { say: 'In All Fives the first double is a <b>spinner</b>: it grows <b>four ways</b>. In <b>Partners</b>, four play, partners sit opposite and all 28 tiles are dealt. You know the rules — <b>let’s play</b>!' },
      ] },
  };
  const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];

  const SFX = (() => {
    let on = true; try { on = localStorage.getItem('atlas-sfx') !== '0'; } catch (e) {}
    const ac = () => { try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    function tone(f0, f1, dur, vol, type, d = 0) { const C = on && ac(); if (!C) return; const t = C.currentTime + d, o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(C.destination); o.start(t); o.stop(t + dur + .02); }
    function noise(dur, vol, f, d = 0) { const C = on && ac(); if (!C) return; const n = Math.max(1, C.sampleRate * dur | 0), b = C.createBuffer(1, n, C.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5); const s = C.createBufferSource(); s.buffer = b; const fl = C.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 2.4; const g = C.createGain(); g.gain.value = vol; s.connect(fl).connect(g).connect(C.destination); s.start(C.currentTime + d); }
    return {
      click: () => { noise(.018, .5, 3600); tone(220, 120, .07, .08, 'triangle'); noise(.012, .16, 4200, .045); },
      lift: () => noise(.03, .1, 2600), draw: () => { noise(.09, .14, 1100); noise(.015, .3, 3600, .1); },
      knock: () => { tone(120, 70, .09, .2); tone(120, 70, .09, .2, 'sine', .13); },
      nope: () => tone(300, 220, .09, .05, 'triangle'), chime: () => [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 0, .45, .07, 'triangle', i * .07)),
      score: () => [659.25, 830.6, 987.8].forEach((f, i) => tone(f, 0, .45, .06, 'triangle', i * .08)),
      blip: () => { const f = 620 + Math.random() * 260; tone(f, f * (Math.random() < .5 ? 1.25 : .82), .06, .06, 'triangle'); },
      get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('atlas-sfx', on ? '1' : '0'); } catch (e) {} if (on) ac(); return on; },
    };
  })();

  function start(ctx, LS) {
    const T3 = ctx.Table3D, TH = window.THREE, D = window.DominoEngine, LY = window.DominoLayout, X = T3.domino;
    const L = TXT[ctx.lang] || TXT.en, LJ = TXT.ja;
    // a lesson (LS = the lesson script, atlas/games/domino.js lessons): its own pages and words; the same table and guide
    const P = LS ? LS.pages : PAGES;
    const sayOf = i => LS ? LS.say(i) : (L.s && L.s[i]) || TXT.en.s[i];
    const board = T3.MODELS.domino(true); T3.show('domino', board); T3.play(true);
    const U = board.userData, Y = U.top;
    const frame = () => { if (T3.fit) T3.fit(innerHeight > innerWidth * 1.15 ? { w: X.MW - 1.6, d: X.MD + 1.2, y: Y + .2, pitch: 1.12 } : { w: X.MW - .4, d: X.MD + .2, y: Y + .2, pitch: 1.06 }); };
    frame();
    let step = 0, stopped = false, busy = false, played = false, timers = [], G = null, sel = -1, ghosts = [], rings = [];
    const meshes = {};
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };
    const anim = (dur, f, done) => { const t0 = performance.now(); (function s(n) { if (stopped) return; const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); kick(120); if (k < 1) requestAnimationFrame(s); else if (done) done(); })(t0); };
    const ez = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const tmp = new TH.Object3D();
    const pg = () => P[step];
    const SIDES = () => pg().four ? ['S', 'E', 'N', 'W'] : ['S', 'N'];
    function mesh(id) { if (meshes[id]) return meshes[id]; const g = X.tile(id); const s = T3.contact(X.TL * .62, .32); s.position.y = .003; g.userData.sh = s; board.add(g); board.add(s); meshes[id] = g; return g; }
    function dropMesh(id) { const g = meshes[id]; if (!g) return; board.remove(g); if (g.userData.sh) board.remove(g.userData.sh); delete meshes[id]; }
    function target(id, w) {
      tmp.position.set(0, 0, 0); tmp.quaternion.identity(); tmp.rotation.set(0, 0, 0);
      if (w.kind === 'lay') X.pose(tmp, w.p); else if (w.kind === 'hand') X.handPose(tmp, w.side, w.i, w.m, w.up !== false); else if (w.kind === 'shown') X.shownPose(tmp, w.side, w.i, w.m); else X.bonePose(tmp, w.i, w.m, SIDES());
      return { p: tmp.position.clone(), q: tmp.quaternion.clone() };
    }
    function where(reveal) {
      const W = {}; LY.place(G, X.AREA).forEach(p => { W[p.id] = { kind: 'lay', p }; });
      G.hands.forEach((h, s) => h.forEach((id, i) => { W[id] = reveal || (s > 0 && (pg().four || pg().open)) ? { kind: 'shown', side: SIDES()[s], i, m: h.length } : { kind: 'hand', side: SIDES()[s], i, m: h.length, up: s === 0 }; }));
      G.bone.forEach((id, i) => { W[id] = { kind: 'bone', i, m: G.bone.length }; });
      return W;
    }
    function shadows() { for (const id in meshes) { const g = meshes[id]; g.userData.sh.position.set(g.position.x, Y + .002, g.position.z); g.userData.sh.visible = g.position.y < Y + .25; } }
    // diffed: tiles already in the right place stay, new ones drop in from above, gone ones are lifted away
    function layOut(reveal, dur) {
      const W = where(reveal), mv = [];
      for (const id in meshes) if (!W[id]) dropMesh(+id);
      for (const id in W) { const fresh = !meshes[id], g = mesh(+id), P2 = target(+id, W[id]); if (fresh) { g.position.copy(P2.p); g.position.y += 1.2; g.quaternion.copy(P2.q); } if (g.position.distanceTo(P2.p) > .002 || g.quaternion.angleTo(P2.q) > .002) mv.push([g, g.position.clone(), g.quaternion.clone(), P2, fresh]); }
      if (!mv.length) { shadows(); return; }
      anim(dur || 380, k => { const e = ez(k); mv.forEach(([g, p0, q0, P2]) => { g.position.lerpVectors(p0, P2.p, e); g.quaternion.slerpQuaternions(q0, P2.q, e); }); shadows(); }, () => { mv.forEach(([g, , , P2]) => { g.position.copy(P2.p); g.quaternion.copy(P2.q); }); shadows(); if (mv.some(x => x[4])) SFX.click(); });
    }
    function build() {
      if (pg().G) { G = pg().G(); return; }   // (a lesson's position)
      const p = pg(), n = p.four ? 4 : 2, M = D.newMatch({ rule: p.rule, players: n }); M.hand = 1;
      let hands, bone = (p.bone || []).map(([a, b]) => T(a, b));
      if (p.four) hands = [[[1, 2], [0, 0], [2, 5]], [[3, 5], [2, 2], [4, 6]], [[5, 5], [0, 4], [1, 4]], [[2, 4], [0, 1], [4, 4]]].map(h => h.map(([a, b]) => T(a, b)));
      else {
        const used = new Set(); p.you.forEach(([a, b]) => used.add(T(a, b))); p.seq.forEach(([, a, b]) => used.add(T(a, b))); bone.forEach(id => used.add(id));
        let rv = (p.rvHand || []).map(([a, b]) => T(a, b)); rv.forEach(id => used.add(id));
        for (let id = 27; rv.length < (p.rv || rv.length) && id >= 0; id--) if (!used.has(id) && !(p.seq.length && D.has(id, 3) && D.has(id, 4)) && !(p.blocked && D.has(id, 5))) { rv.push(id); used.add(id); }
        hands = [p.you.map(([a, b]) => T(a, b)), rv];
      }
      // the played tiles go into the hands of who played them, then are played in order
      p.seq.forEach(([s, a, b]) => { const id = T(a, b); if (!hands[s].includes(id)) hands[s].push(id); });
      G = D.newHand(M, Math.random, { hands, bone, lead: p.seq.length ? p.seq[0][0] : 0 });
      for (const [s, a, b, k] of p.seq) { G.turn = s; D.apply(G, { t: 'play', id: T(a, b), k }); }
      G.turn = 0; G.over = false; G.res = null;
    }
    /* ---------- marks ---------- */
    const glowM = new TH.MeshBasicMaterial({ color: 0x3df59a, transparent: true, opacity: .7, depthWrite: false, toneMapped: false });
    const goldM = new TH.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: .85, depthWrite: false, toneMapped: false });
    const ringGeo = (() => { const s = new TH.Shape(), w = X.TL / 2 + .06, d = X.TW / 2 + .06, r = .1; s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d); const h = new TH.Path(), iw = X.TL / 2 + .012, id = X.TW / 2 + .012; h.moveTo(-iw, -id); h.lineTo(-iw, id); h.lineTo(iw, id); h.lineTo(iw, -id); h.closePath(); s.holes.push(h); const g = new TH.ShapeGeometry(s, 6); g.rotateX(-Math.PI / 2); return g; })();
    function ring(id, m) { const g = meshes[id]; if (!g) return; const r = new TH.Mesh(ringGeo, m); r.position.y = X.TH + .004; r.renderOrder = 4; g.add(r); rings.push(r); }
    function clearMarks() { rings.splice(0).forEach(r => r.parent && r.parent.remove(r)); ghosts.forEach(g => board.remove(g)); ghosts = []; kick(100); }
    let pulseOn = false;
    function pulse() { if (stopped || !pulseOn) return; const k = .45 + .35 * Math.sin(performance.now() / 260); glowM.opacity = k; goldM.opacity = k + .1; kick(80); setTimeout(() => requestAnimationFrame(pulse), 70); }
    function ghostFor(m) {
      const G2 = D.clone(G); G2.hands = G2.hands.map(h => h.slice()); D.apply(G2, m);
      const P2 = LY.place(G2, X.AREA).find(p => p.id === m.id); if (!P2) return;
      const g = new TH.Group(), b = new TH.Mesh(new TH.BoxGeometry(X.TL, X.TH * .5, X.TW), glowM); b.position.y = X.TH * .25; g.add(b); X.pose(g, P2); g.userData.move = m; board.add(g); ghosts.push(g);
    }
    function showTask() {
      clearMarks(); const p = pg(); if (played) return;
      if (p.act === 'dbl') G.hands[0].forEach(id => { if (D.isDbl(id)) ring(id, glowM); });
      else if (p.act === 'play') D.legal(G).filter(m => m.t === 'play').forEach(m => ring(m.id, glowM));
      else if (p.act === 'end' || p.act === 'fives') { const id = T(...p.tile); ring(id, glowM); if (p.mark === 'both' || sel === id) D.legal(G).filter(m => m.id === id).forEach(ghostFor); else if (p.act === 'end' || p.act === 'fives') { /* the end it should go on glows */ const e = D.ends(G); const want = p.endV != null ? p.endV : TILE1(p.tile); const k = e.find(x => x.v === want); const A = k && (G.arms[k.k].length ? G.arms[k.k][G.arms[k.k].length - 1].id : G.root.id); if (A != null) ring(A, goldM); } }
      else if (p.act === 'draw') G.bone.forEach(id => ring(id, glowM));
      else if (p.act === 'lesson') { D.legal(G).filter(m => m.t === 'play').forEach(m => ring(m.id, (p.hintId === m.id) ? goldM : glowM)); if (sel >= 0) D.legal(G).filter(m => m.id === sel).forEach(ghostFor); }
      if (p.blocked || p.show) { /* nothing to do: just look */ }
      if (rings.length || ghosts.length) { pulseOn = true; pulse(); }
    }
    const TILE1 = tl => tl[0] === tl[1] ? tl[0] : tl[0];
    /* ---------- the moves ---------- */
    function fly(m, done) {
      const s = G.turn, id = m.id; D.apply(G, m); G.turn = 0;
      const W = where(false), g = mesh(id), P2 = target(id, W[id]), p0 = g.position.clone(), q0 = g.quaternion.clone(), d = p0.distanceTo(P2.p);
      SFX.lift(); busy = true; clearMarks();
      anim(Math.min(600, 340 + d * 26), k => { const e = ez(k), h = Math.sin(Math.PI * k) * (.55 + d * .06); g.position.lerpVectors(p0, P2.p, e); g.position.y += h; g.quaternion.slerpQuaternions(q0, P2.q, Math.min(1, e * 1.25)); shadows(); },
        () => { g.position.copy(P2.p); g.quaternion.copy(P2.q); SFX.click(); layOut(false, 260); later(() => { busy = false; done && done(); }, 280); });
      void s;
    }
    function hitTile(e, ids, rad) { let best = null; for (const id of ids) { const g = meshes[id]; if (!g) continue; const q = T3.project(g.position.x, g.position.z, g.position.y), d = Math.hypot(q.x - e.clientX, q.y - e.clientY); if (d < rad && (!best || d < best.d)) best = { id, d }; } return best && best.id; }
    const px = () => { const a = T3.project(0, 0, Y), b = T3.project(X.TL, 0, Y); return Math.max(26, Math.hypot(a.x - b.x, a.y - b.y)); };
    function onClick(e) {
      if ((T3.wasDrag && T3.wasDrag()) || e.target.closest('.rgd') || busy || played || !G) return;
      const p = pg();
      if (p.act === 'draw') { const any = hitTile(e, G.bone, px() * 1.2); if (any == null) return; drawOne(); return; }
      if (ghosts.length) { let best = null; ghosts.forEach(g => { const q = T3.project(g.position.x, g.position.z, g.position.y), d = Math.hypot(q.x - e.clientX, q.y - e.clientY); if (d < px() * .8 && (!best || d < best.d)) best = { g, d }; }); if (best) { const m = best.g.userData.move; if (p.act === 'lesson') lessonPlay(m); else fly(m, finish); return; } }
      const id = hitTile(e, G.hands[0], px() * .6); if (id == null) return;
      if (p.act === 'lesson') { const Lg2 = D.legal(G).filter(m => m.t === 'play' && m.id === id); if (!Lg2.length) { SFX.nope(); flash(L.noFit); return; } if (Lg2.length > 1) { sel = id; showTask(); return; } lessonPlay(Lg2[0]); return; }
      if (p.act === 'dbl') { if (D.isDbl(id)) { const g = meshes[id]; SFX.click(); anim(500, k => { g.position.y += Math.sin(k * Math.PI) * .02; }); finish(); } else { SFX.nope(); flash(L.notDbl); } return; }
      const Lg = D.legal(G).filter(m => m.t === 'play' && m.id === id);
      if (!Lg.length) { SFX.nope(); flash(L.noFit); return; }
      if (p.act === 'end' || p.act === 'fives') {
        if (id !== T(...p.tile)) { SFX.nope(); flash(L.tapEnd); return; }
        if (p.act === 'fives') { const m = Lg.find(x => { const W = D.clone(G); W.hands = W.hands.map(h => h.slice()); D.apply(W, x); return D.count(W) % 5 === 0 && D.count(W) > 0; }) || Lg[0]; fly(m, () => { SFX.score(); finish(); }); return; }
        if (Lg.length > 1) { sel = id; showTask(); return; }
        fly(Lg[0], finish); return;
      }
      if (Lg.length > 1) { sel = id; clearMarks(); Lg.forEach(ghostFor); pulseOn = true; pulse(); return; }
      fly(Lg[0], () => { if (p.out) { G.over = true; layOut(true, 420); } finish(); });
    }
    // a lesson's answer: the right play goes down (and the reason is said); a wrong one stays in the hand, the answer glows gold
    function lessonPlay(m) {
      const r = LS.judge(step, G, m); sel = -1;
      if (r.ok) { fly(m, () => { played = true; clearMarks(); say(r.say); SFX.chime(); buttons(); autoNext(); }); }
      else { played = true; clearMarks(); SFX.nope(); say(r.say); const a = r.ans; if (a != null) ring(a, goldM); pulseOn = true; pulse(); buttons(); }
    }
    function drawOne() {
      const L2 = D.legal(G); if (L2[0].t === 'play') return;
      SFX.draw(); const r = D.apply(G, { t: 'draw' }); void r; G.turn = 0; layOut(false, 300); clearMarks();
      if (D.legal(G)[0].t === 'play') { later(() => { D.legal(G).filter(m => m.t === 'play').forEach(m => ring(m.id, glowM)); pulseOn = true; pulse(); pg().act = 'play2'; }, 320); }
      else later(showTask, 320);
    }
    /* ---------- the guide panel ---------- */
    const el = document.createElement('div'); el.className = 'rgd';
    el.innerHTML = `<div class="rgd-in"><div class="pic"><img src="${GUIDE}" alt="" onerror="this.src='../images/atlas/av/otter-1.webp'"></div><div class="bub"><div class="nm">${LS && LS.name ? LS.name : L.name}<span class="pg"></span></div><div class="tx"></div><div class="cnt"></div></div></div>
      <div class="rgd-act"><button type="button" class="btn ghost sm" data-a="back">◀ ${L.back}</button><button type="button" class="sfx" data-a="sfx" aria-label="Sound"></button><span class="dots"></span><button type="button" class="btn big" data-a="next">${L.next} ▶</button></div>`;
    ctx.panel.appendChild(el);
    const $ = s => el.querySelector(s);
    $('.dots').innerHTML = P.map(() => '<i></i>').join('');
    let typeT = 0;
    function say(html) {
      const tx = $('.tx'); tx.innerHTML = window.TapWord ? TapWord.fix(html, ctx.lang) : html; clearInterval(typeT);
      const nodes = []; (function walk(n) { n.childNodes.forEach(c => { if (c.nodeType === 3) nodes.push([c, c.textContent]); else walk(c); }); })(tx);
      nodes.forEach(([n]) => { n.textContent = ''; });
      let ni = 0, ci = 0, said = 0;
      typeT = setInterval(() => { if (stopped) return clearInterval(typeT); for (let k = 0; k < 2; k++) { if (ni >= nodes.length) return clearInterval(typeT); const [n, s] = nodes[ni]; n.textContent = s.slice(0, ++ci); const ch = s[ci - 1]; if (ch && !/[\s、。！？,.!?…・「」]/.test(ch) && ++said % 3 === 1) SFX.blip(); if (ci >= s.length) { ni++; ci = 0; } } }, 28);
      tx.onclick = () => { clearInterval(typeT); nodes.forEach(([n, s]) => { n.textContent = s; }); };
      const pic = $('.pic'); pic.classList.remove('talk'); void pic.offsetWidth; pic.classList.add('talk');
    }
    let flashT = 0, toastEl = null;
    function flash(msg) { if (toastEl) toastEl.remove(); clearTimeout(flashT); toastEl = document.createElement('div'); toastEl.className = 'hbtoast'; toastEl.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(var(--sat,env(safe-area-inset-top)) + 70px);z-index:95;padding:9px 18px;border-radius:99px;background:#fffdf6;color:#2b3044;font-weight:900;box-shadow:0 6px 18px rgba(0,0,0,.18);white-space:nowrap'; toastEl.textContent = msg; document.body.appendChild(toastEl); const t = toastEl; flashT = setTimeout(() => { t.remove(); if (toastEl === t) toastEl = null; }, 1900); }
    const taskTxt = () => { const p = pg(); if (p.act === 'lesson') return LS.task(); return p.act === 'dbl' ? L.tapDbl : p.act === 'play' || p.act === 'play2' ? L.tapPlay : p.act === 'end' || p.act === 'fives' ? L.tapEnd : p.act === 'draw' ? L.tapDraw : ''; };
    function buttons() {
      const p = pg(), wait = !!p.act && !played;
      $('[data-a=back]').style.visibility = step ? '' : 'hidden';
      const nx = $('[data-a=next]'); nx.textContent = p.last ? L.start + ' ▶' : wait ? taskTxt() : L.next + ' ▶'; nx.disabled = wait; nx.classList.toggle('wait', wait);
      $('.dots').querySelectorAll('i').forEach((d, i) => d.className = i === step ? 'on' : i < step ? 'done' : '');
      $('.pg').textContent = `${step + 1} / ${P.length}`;
      let ag = el.querySelector('[data-a=again]');
      if (p.last && LS) nx.textContent = LS.endLabel() + ' ▶';
      if (p.act === 'lesson' && !played && LS.hint) { let hb = el.querySelector('[data-a=hint]'); if (!hb) { hb = document.createElement('button'); hb.type = 'button'; hb.className = 'btn ghost sm'; hb.dataset.a = 'hint'; $('.rgd-act').insertBefore(hb, nx); } hb.textContent = '💡 ' + LS.hintLabel(); hb.onclick = () => { const h = LS.hint(step, G); if (h.say) say(h.say); if (h.id != null) { pg().hintId = h.id; showTask(); } }; } else { const hb = el.querySelector('[data-a=hint]'); if (hb) hb.remove(); }
      if (p.last && !ag) { ag = document.createElement('button'); ag.type = 'button'; ag.className = 'btn ghost sm'; ag.dataset.a = 'again'; ag.textContent = '↻ ' + L.again; $('.rgd-act').insertBefore(ag, nx); ag.onclick = () => { if (LS && LS.again) LS.again(); go(0); }; }
      if (!p.last && ag) ag.remove();
    }
    function autoNext() { const s0 = step, n = ((sayOf(step) && sayOf(step).done) || '').replace(/<[^>]+>/g, '').length; const ms = Math.min(4800, 1600 + n * 45); if (window.AtlasRgdTimer) AtlasRgdTimer(el.querySelector('[data-a="next"]'), ms, () => step === s0); else later(() => { if (step === s0 && played) go(step + 1); }, ms); }
    function finish() { played = true; busy = false; clearMarks(); pulseOn = false; const d = sayOf(step).done; if (d) say(d); SFX.chime(); buttons(); if (!pg().last) autoNext(); }
    function go(n) {
      step = Math.max(0, Math.min(P.length - 1, n)); played = false; busy = false; sel = -1; timers.forEach(clearTimeout); timers = [];
      if (P[step].act === 'play2') P[step].act = 'draw';
      if (P[step].hintId != null) P[step].hintId = null;
      clearMarks(); pulseOn = false; build(); layOut(!!P[step].blocked || !!P[step].four && false, 420);
      say(sayOf(step).say); buttons();
      if (P[step].blocked) later(() => { SFX.knock(); layOut(true, 420); later(() => { if (sayOf(step).done) say(sayOf(step).done); played = true; buttons(); }, 1400); }, 2600);
      later(showTask, 460);
    }
    $('[data-a=next]').onclick = () => { if (pg().last) { if (LS && LS.end) LS.end(); else ctx.onStart(); } else go(step + 1); };
    $('[data-a=back]').onclick = () => { if (pg().last && ctx.onExit) ctx.onExit(); else go(step - 1); };
    const sfxBtn = $('[data-a=sfx]'), paintSfx = () => { sfxBtn.classList.toggle('off', !SFX.on); sfxBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/>${SFX.on ? '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>' : '<path d="M16 9l6 6M22 9l-6 6"/>'}</svg>`; };
    sfxBtn.onclick = () => { SFX.toggle(); paintSfx(); }; paintSfx();
    ctx.el.addEventListener('click', onClick);
    const onKey = e => { if (e.target.closest && e.target.closest('input,textarea,select')) return; if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.stopPropagation(); e.preventDefault(); const nx = $('[data-a=next]'); if (nx.disabled || (e.key === 'ArrowRight' && pg().last)) return; nx.click(); } else if (e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); if (step) go(step - 1); } };
    document.addEventListener('keydown', onKey, true);
    const onResize = () => frame(); addEventListener('resize', onResize);
    requestAnimationFrame(() => el.classList.add('on'));
    if (!LS) try { localStorage.setItem('aicoding-domino-rules-seen', '1'); } catch (e) {}
    later(() => go(0), 300);
    const dbg = { step: () => step, played: () => played, G: () => G, proj: id => { const g = meshes[id]; return g && T3.project(g.position.x, g.position.z, g.position.y); }, ghosts: () => ghosts.map(g => T3.project(g.position.x, g.position.z, g.position.y)), go };
    window.__dmRules = dbg;
    return {
      stop() { stopped = true; pulseOn = false; clearInterval(typeT); clearTimeout(flashT); if (toastEl) toastEl.remove(); timers.forEach(clearTimeout); ctx.el.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey, true); removeEventListener('resize', onResize); el.remove(); glowM.dispose(); goldM.dispose(); ringGeo.dispose(); if (window.__dmRules === dbg) delete window.__dmRules; },
      panel: el, _debug: dbg,
    };
  }
  window.AtlasRules = window.AtlasRules || {};
  window.AtlasRules.domino = { start, TXT, LANGS, GUIDE };
})();
