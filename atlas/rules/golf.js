/* =====================================================================
   Flick Links — rules tour on the 3D table, told by Greenmo, a living putting green.
   Pages: hello → the pull (a first flick) → shot and putter (a putt into the cup, helped a little) → heights (a ramp up to a
   raised green; a step is a wall) → water and OB (watch: one penalty stroke, back where it was played from) → items and
   skills (hit the capsule) → par and the scorecard → how to play. Each page lays a small hole of its own (golf/engine.js data).
   The flicks use the game's own pull (the same feel as atlas/games/golf.js), so the tour is the controls tutorial too.
   Contract: AtlasRules.golf = { start(ctx) → { stop(), panel } }. Opening the tour sets aicoding-golf-rules-seen.
   ===================================================================== */
(function () {
  'use strict';
  const GUIDE = '../images/atlas/av/greenmo-1.webp';
  const UI = {
    ja: { name: 'グリンモ', next: 'つぎへ', back: 'もどる', start: 'あそんでみる', again: 'もういちど', tapIt: '盤の上でやってみよう', watch: 'タップしてお手本', origin: 'オリジナル', players: '1〜2人', time: '1ホール 約2〜4分' },
    en: { name: 'Greenmo', next: 'Next', back: 'Back', start: "Let's play", again: 'Again', tapIt: 'Try it on the board', watch: 'Tap to watch', origin: 'Original', players: '1–2 players', time: 'about 2–4 min a hole' },
  };
  const HELLO = {
    ja: 'やっほー！ 頭にカップをのせた、生きてるグリーンの<b>グリンモ</b>だよ。<b>フリックリンクス</b>は六角タイルのコースで遊ぶおはじきゴルフ。<b>少ない打数</b>でカップイン！ ねらうのはボクの頭じゃなくて、旗のほうね。',
    en: 'Hiya! I’m <b>Greenmo</b>, a putting green who came to life, cup on my head and all. <b>Flick Links</b> is flick golf on a course of hexagon tiles. Hole out in <b>as few shots as you can</b>. Aim for the flag, please, not my head!',
  };
  const VOICE = {
    ja: {
      'pull.t': '引っぱって打つ', 'pull.b': 'ボールを押さえて、<b>打ちたい向きと反対へグイッと引っぱる</b>んだ。引くほど強くて、離すとポーン！ 点線が飛ぶ道、白い輪が落ちる所。パチンコみたいでしょ？', 'pull.k': '旗に向かって、ポーンと打ってみて', 'pull.ok': 'ナイスショット！ 向きも強さも、指1本で決まっちゃうんだ', 'pull.ng': 'あらら、芝がびっくりしてるよ。旗のほうへ、もっとしっかり引っぱってみて',
      'putt.t': 'クラブを選ぶ', 'putt.b': 'ボールのそばのボタンで<b>クラブ</b>を選べるよ。<b>ドライバー</b>は遠くへドーン、<b>アイアン</b>はふつう、<b>ウェッジ</b>は高く上がってピタッ。<b>パター</b>はコロコロ転がすだけ。ボクの上ではパターがいちばん！', 'putt.k': 'パターでカップへ、コロコロ入れてみて', 'putt.ok': 'カップイン！ いい音〜。強すぎると、ふちでクルンと弾かれるからね', 'putt.ng': 'おしい！ カップもくやしがってるよ。線を合わせて、そーっとね',
      'height.t': '高さとスロープ', 'height.b': 'タイルには<b>高さ</b>があるんだ。<b>スロープ</b>はコロコロ登れるけど、段差は<b>壁</b>だからコツンと跳ね返されちゃう。高い所へはショットで飛び乗ってもいいよ。ボクは平らが好きだけどね。', 'height.k': '上の段のグリーンへ、ボールを乗せてみて', 'height.ok': '登れた！ 上からのながめは最高でしょ。坂の上から転がすと、止まらなくなるから気をつけて', 'height.ng': 'コツン！ 段差は通してくれないんだ。スロープを通るか、ショットで飛び乗ろう',
      'hazard.t': '池とOB', 'hazard.b': '<b>池</b>にポチャン、コースの外や谷底（<b>OB</b>）にヒューンで<b>1打ペナルティ</b>。ボールは打った所に戻るよ。<b>バンカー</b>はウェッジじゃないとほとんど飛ばないんだ。砂はボクも苦手、ジャリジャリするもん。', 'hazard.k': 'どうなるか、お手本を見てみて', 'hazard.ok': 'ポチャン…で1打ペナルティ。ね、もったいないでしょ？ 木立に入っても止まっちゃうから、よけて通ろう',
      'item.t': 'アイテムとスキル', 'item.b': '「アイテムあり」だと、コースに<b>カプセル</b>がぷかぷか浮いてるよ。ボールを当てると<b>スキル</b>ゲット（2つまで）！ 遠くへ飛ぶ、ピタッと止まる、木をすり抜ける…ボクも1つほしいなあ。使う時はボールのそばのボタンでね。', 'item.k': 'カプセルにボールを当ててみて', 'item.ok': 'スキルゲット！ いいなあ〜。ここぞという1打まで、とっておこう', 'item.ng': 'おっと、すれちがっちゃった。カプセルの真上を通るように打ってみて',
      'par.t': 'パーとスコア', 'par.b': 'ホールごとに<b>パー</b>（めやすの打数）があるよ。1打少ないとバーディー、2打ならイーグル。鳥さんだらけだね！ <b>風</b>のあるコースでは、右下の矢印の向きに流されるんだ。狙いの線に風は入ってないから、旗のなびき方を見て自分で読もう。', 'par.k': '', 'par.ok': '',
      'end.t': 'あそびかた', 'end.b': '<b>対戦</b>はAIや友だちとのストロークプレー。合計の打数が少ないほうの勝ちで、コースは好きなのを選べるよ。<b>コース</b>のタブではパー以下で★集め。それじゃ、ナイスオン！ …あ、ボクに乗るってことね。',
    },
    en: {
      'pull.t': 'Pull and hit', 'pull.b': 'Press the ball and <b>pull back, away from where you want it to go</b>. The further you pull, the harder it flies. Let go and boing! The dots show its path, the white ring where it lands. Just like a slingshot, right?', 'pull.k': 'Send one sailing towards the flag', 'pull.ok': 'Nice shot! Direction and power, all with one finger', 'pull.ng': 'Whoops, you startled the grass. Pull a bit further, towards the flag',
      'putt.t': 'Pick a club', 'putt.b': 'The buttons by the ball pick your <b>club</b>. The <b>driver</b> goes miles, the <b>iron</b> is the everyday one, the <b>wedge</b> pops up high and sits down. The <b>putter</b> just rolls. On top of me, the putter is king!', 'putt.k': 'Roll it into the cup with the putter', 'putt.ok': 'In the cup! What a lovely sound. Too hard, though, and the rim spins it back out', 'putt.ng': 'So close! Even the cup is sighing. Line it up and go gently',
      'height.t': 'Heights and ramps', 'height.b': 'Tiles have <b>heights</b>. A <b>ramp</b> lets the ball roll up, but a step is a <b>wall</b> and bonks it right back. You can also fly a shot up to the high ground. Me, I like things flat.', 'height.k': 'Get the ball up onto the raised green', 'height.ok': 'You made it! Great view from up here, isn’t it? Careful rolling downhill, the ball may never stop', 'height.ng': 'Bonk! The step won’t let you through. Take the ramp, or fly it up there',
      'hazard.t': 'Water and OB', 'hazard.b': 'Plop into <b>water</b>, or whoosh off the course or down a chasm (<b>out of bounds</b>): <b>one penalty stroke</b>, and the ball goes back where you hit it. In a <b>bunker</b> only the wedge really works. I can’t stand sand either. So scratchy!', 'hazard.k': 'Watch what happens', 'hazard.ok': 'Plop… one penalty stroke. What a waste, eh? Trees stop the ball too, so steer around them',
      'item.t': 'Items and skills', 'item.b': 'With <b>items</b> on, <b>capsules</b> bob about over the course. Hit one with the ball and you get a <b>skill</b> (two at most): extra distance, a dead stop, a ghost ball through the trees… I’d love one myself. Use them with the buttons by the ball.', 'item.k': 'Hit the capsule with the ball', 'item.ok': 'Skill get! Lucky you. Save it for the shot that really counts', 'item.ng': 'Oops, just missed each other. Send the ball right over the capsule',
      'par.t': 'Par and the score', 'par.b': 'Every hole has a <b>par</b>, the number of shots it should take. One under is a birdie, two under an eagle. So many birds! On <b>windy</b> courses, shots drift the way the arrow at the bottom right points. The aiming line leaves the wind out, so watch the flag and read it yourself.', 'par.k': '', 'par.ok': '',
      'end.t': 'How to play', 'end.b': '<b>Match</b> is stroke play against the AI or a friend. Fewest shots wins, and you pick any course you like. In the <b>Courses</b> tab, shoot par or better to collect stars. Right then, see you on the green! …That’s me, by the way.',
    },
  };
  if (window.GOLF_RULES_TX) Object.keys(window.GOLF_RULES_TX).forEach(l => { const o = window.GOLF_RULES_TX[l]; if (o.ui) UI[l] = o.ui; if (o.hello) HELLO[l] = o.hello; if (o.voice) VOICE[l] = o.voice; });

  // the pages' little holes (flat-top axial q, r; [q, r, code, level, dir, ex])
  function mk(id, tiles, tee, cup, extra) { return Object.assign({ id: 'rules-' + id, th: 'hills', par: 3, g: 1, wind: [0, 0], t: tiles, tee, cup }, extra || {}); }
  function holes(E) {
    const P = {};
    // pull: a fairway corridor with a green at the far end
    { const t = []; for (let q = -2; q <= 2; q++) for (let r = -7; r <= 1; r++) { const [, y] = E.center(q, r); if (y > 8 || y < -86) continue; t.push([q, r, y < -62 ? 'G' : Math.abs(q) === 2 ? 'R' : 'F', 0]); } P.pull = mk('pull', t, [0, 0], [0, -72]); }
    // putt: a green
    { const t = []; for (let q = -2; q <= 2; q++) for (let r = -3; r <= 1; r++) { const [, y] = E.center(q, r); if (y > 8 || y < -40) continue; t.push([q, r, 'G', 0]); } P.putt = mk('putt', t, [0, 0], [3, -26]); }
    // height: a fairway, a ramp in the middle column up to a raised green, steps either side
    { const t = []; for (let q = -2; q <= 2; q++) for (let r = -6; r <= 1; r++) { const [, y] = E.center(q, r); if (y > 8 || y < -76) continue; const up = y < -36; const ramp = q === 0 && y < -24 && y >= -36; t.push(ramp ? [q, r, 'F', 0, 2, { u: 1 }] : [q, r, up ? (y < -52 ? 'G' : 'F') : 'F', up ? 1 : 0]); } P.height = mk('height', t, [0, 0], [0, -64]); }
    // hazard: a pond across the fairway
    { const t = []; for (let q = -2; q <= 2; q++) for (let r = -6; r <= 1; r++) { const [, y] = E.center(q, r); if (y > 8 || y < -76) continue; t.push([q, r, y < -20 && y > -46 ? 'W' : y < -52 ? 'G' : 'F', 0]); } P.hazard = mk('hazard', t, [0, 0], [0, -64]); }
    // item: a fairway with a capsule ahead
    P.item = mk('item', P.pull.t, [0, 0], P.pull.cup);
    P.par = mk('par', P.pull.t, [0, 0], P.pull.cup, { wind: [38, 0] });
    return P;
  }
  const PAGES = [{ id: 'intro' }, { id: 'pull', kind: 'pull' }, { id: 'putt', kind: 'putt' }, { id: 'height', kind: 'height' }, { id: 'hazard', kind: 'demo' }, { id: 'item', kind: 'item' }, { id: 'par', kind: 'text' }, { id: 'end', last: true }];

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, E = window.GolfEngine, MG = T3.golf;
    const L = Object.assign({}, UI.en, UI[ctx.lang] || {}), VO = Object.assign({}, VOICE.en, VOICE[ctx.lang] || {});
    const T = k => VO[k] == null ? '' : VO[k];
    try { localStorage.setItem('aicoding-golf-rules-seen', '1'); } catch (e) {}
    const SND = (window.Atlas3D && Atlas3D.golf && Atlas3D.golf.SND) || new Proxy({}, { get: () => () => {} });
    const HO = holes(E);
    const kick = ms => T3.kick && T3.kick(ms || 150);
    const board = new TH.Group(); let U = null, kids = [], h = null;
    function setHole(hh) {
      h = hh; delete h._m; E.prep(h); const nb = MG.build(h);
      kids.forEach(c => board.remove(c)); kids = [...nb.children]; kids.forEach(c => board.add(c)); board.userData = nb.userData; U = board.userData;
      if (gd.parent !== board) board.add(gd); if (ballG.parent !== board) board.add(ballG);
      ballG.scale.setScalar(U.K);
      const B = h._b, [cx, cz] = U.xz((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2), w = (B.x1 - B.x0) * U.K, d = (B.y1 - B.y0) * U.K;
      // (2026-12-07 ユーザー：本番と同じようなパースを) the lesson looks down the hole the way a round does: the same tilt and the same wide lens,
      // the near side given room (it looms large in perspective, and the ball and Greenmo's card sit there)
      const pitch = .74, dd = (d + .6) * 1.22;
      if (T3.fit) T3.fit({ w: (w + .6) * 1.04, d: dd * 1.04 * Math.sin(pitch) * 1.08, y: U.wy(2), cx, cz: cz + (d + .6) * .11, pitch, fov: 50 });
      kick(400);
    }
    const gd = new TH.Group(), ballG = MG.ball(0);
    setHole(HO.pull); T3.show('golf', board); if (T3.play) T3.play(true);
    let step = 0, played = false, busy = false, stopped = false, timers = [], bx = 0, by = 0, items = [], itemG = null;
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const W3 = (x, y, z) => { const [a, b] = U.xz(x, y); return [a, U.wy(z), b]; };
    function placeBall(x, y, z) { const w = W3(x, y, z == null ? E.ground(h, x, y) : z); ballG.position.set(w[0], w[1], w[2]); ballG.visible = true; kick(100); }
    const basic = (c, o) => new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false });
    const MAT = { dot: basic(0xffffff, .95), air: basic(0xfff3a8, .95), ring: basic(0xffd34d, .9), aim: basic(0xffffff, .95) };
    const GEO = { dot: new TH.SphereGeometry(1, 8, 6), ring: new TH.TorusGeometry(1, .07, 6, 40), bar: new TH.BoxGeometry(1, 1, 1), cone: new TH.ConeGeometry(1, 2, 12) };
    GEO.ring.rotateX(Math.PI / 2); GEO.cone.rotateX(Math.PI / 2);
    function clearGuides() { while (gd.children.length) gd.remove(gd.children[0]); kick(80); }
    const club = () => P().kind === 'putt' ? 'p' : 's';   // (the tour keeps to the iron and the putter)
    function guides(aim) {
      clearGuides(); if (!aims() || played || busy) return;
      const r = new TH.Mesh(GEO.ring, MAT.ring), w = W3(bx, by, E.ground(h, bx, by)); r.position.set(w[0], w[1] + .02 * U.K, w[2]); r.scale.setScalar(2.2 * U.K); gd.add(r);
      if (aim) {
        const sim = E.simulate(h, bx, by, { ang: aim.ang, pow: aim.pow, club: club() }, { frames: true, items }), F = sim.frames, n = F.length / 3;
        const stopAt = club() === 's' ? Math.min(n, Math.ceil(((sim.events.find(e => e.k !== 'item') || { t: 99 }).t) * 60) + 1) : Math.round(n * .6);
        let acc = 0, px = F[0], py = F[1];
        for (let i = 1; i < stopAt; i++) { const x = F[i * 3], y = F[i * 3 + 1], z = F[i * 3 + 2]; acc += Math.hypot(x - px, y - py); px = x; py = y; if (acc < 3.2) continue; acc = 0; const d = new TH.Mesh(GEO.dot, z > E.ground(h, x, y) + .3 ? MAT.air : MAT.dot), ww = W3(x, y, z); d.position.set(ww[0], ww[1] + E.BR * U.K, ww[2]); d.scale.setScalar(.4 * U.K); gd.add(d); }
        const L0 = 3 + aim.pow * 12, [a0, c0] = U.xz(bx + Math.cos(aim.ang) * 1.6, by + Math.sin(aim.ang) * 1.6), [a1, c1] = U.xz(bx + Math.cos(aim.ang) * L0, by + Math.sin(aim.ang) * L0);
        MAT.aim.color.setHSL(.33 - aim.pow * .33, .9, .55);
        const bar = new TH.Mesh(GEO.bar, MAT.aim); bar.position.set((a0 + a1) / 2, w[1] + .2 * U.K, (c0 + c1) / 2); bar.scale.set(Math.hypot(a1 - a0, c1 - c0), .12 * U.K, .9 * U.K); bar.rotation.y = -aim.ang; gd.add(bar);
        const cone = new TH.Mesh(GEO.cone, MAT.aim); cone.position.set(a1, w[1] + .2 * U.K, c1); cone.scale.setScalar(1.1 * U.K); cone.rotation.y = -aim.ang + Math.PI / 2; gd.add(cone);
      }
      kick(120);
    }
    function playback(sim) {
      return new Promise(done => {
        const F = sim.frames, N = F.length / 3, t0 = performance.now(); let ev = 0;
        (function stp() {
          if (stopped) return done();
          const el2 = (performance.now() - t0) / 1000, fi = Math.min(N - 1, Math.floor(el2 * 60));
          placeBall(F[fi * 3], F[fi * 3 + 1], Math.max(-8, F[fi * 3 + 2])); ballG.userData.mesh.rotation.x += .2;
          while (ev < sim.events.length && sim.events[ev].t <= el2) { const e = sim.events[ev++]; if (e.k === 'land') SND.land(e.v, e.s); else if (e.k === 'wall') SND.wall(e.v); else if (e.k === 'splash') SND.splash(); else if (e.k === 'item') { SND.item(); if (itemG) itemG.visible = false; } else if (e.k === 'lip') SND.lip(); }
          if (fi < N - 1) requestAnimationFrame(stp); else done();
        })();
      });
    }
    // the help: an aim within 9° of the page's line is set on it, the strength brought to one that works
    function assisted(shot) {
      const pg = P(); if (pg.kind !== 'putt' && pg.kind !== 'item') return shot;
      const tx = pg.kind === 'putt' ? h.cup : items[0]; if (!tx) return shot;
      const a = Math.atan2(tx[1] - by, tx[0] - bx); let d = Math.abs(a - shot.ang); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 9 * Math.PI / 180) return shot;
      const good = p => { const s = E.simulate(h, bx, by, { ang: a, pow: p, club: shot.club }, { items }); return pg.kind === 'putt' ? s.res === 'cup' : s.got.length > 0; };
      let best = null; for (let p = .05; p <= 1; p += .01) if (good(p) && (best == null || Math.abs(p - shot.pow) < Math.abs(best - shot.pow))) best = p;
      return best != null && shot.pow < best * 1.8 && shot.pow > best / 1.8 ? Object.assign({}, shot, { ang: a, pow: best }) : shot;
    }
    async function shoot(shot) {
      busy = true; clearGuides(); (shot.club === 'p' ? SND.putt : SND.swing)(shot.pow);
      const sim = E.simulate(h, bx, by, shot, { frames: true, items });
      await playback(sim); busy = false; return sim;
    }

    /* ---------- the panel ---------- */
    const el = document.createElement('div'); el.className = 'rgd';
    el.innerHTML = `<div class="rgd-in"><div class="pic"><img src="${GUIDE}" alt=""></div><div class="bub"><div class="urm" role="status" aria-live="polite"></div><div class="nm">${L.name}<span class="pg"></span></div><div class="tx"></div><div class="cnt"></div></div></div>
      <div class="rgd-act"><button type="button" class="btn ghost sm" data-a="back">◀ ${L.back}</button><span class="dots"></span><button type="button" class="btn big" data-a="next">${L.next} ▶</button></div>`;
    ctx.panel.appendChild(el);
    const $ = s => el.querySelector(s);
    $('.dots').innerHTML = PAGES.map(() => '<i></i>').join('');
    const css = document.createElement('style');
    css.textContent = '.rgd .urm{position:absolute;left:12px;right:12px;bottom:calc(100% + 8px);display:flex;justify-content:center;pointer-events:none;opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s}.rgd .urm.on{opacity:1;transform:none}.rgd .urm span{background:#fff0ee;color:#c23a2a;border:2px solid #f3c4bc;border-radius:14px;padding:6px 14px;font:800 14px/1.4 var(--round,inherit);text-align:center}.rgd .urh .tg{display:flex;gap:6px;flex-wrap:wrap}.rgd .urh .tg span{padding:2px 10px;border-radius:99px;background:#eef7e8;border:1.5px solid #cfe6c0;font-size:12.5px;font-weight:700}.rgd .urt{background:#fff3c4;color:#7a4a00;border:2px solid #f0c24a;font-weight:900;box-shadow:0 3px 0 #e6b43a}';
    document.head.appendChild(css);
    let ACx = null;
    const blip = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return; ACx = ACx || window.__atlasAC || new (window.AudioContext || window.webkitAudioContext)(); if (ACx.state === 'suspended') ACx.resume(); const f = 300 + Math.random() * 160, t = ACx.currentTime, o = ACx.createOscillator(), g = ACx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(.025, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(g).connect(ACx.destination); o.start(t); o.stop(t + .07); } catch (e) {} };
    let typeT = 0;
    function say(html) {
      const tx = $('.tx'); tx.innerHTML = window.TapWord ? TapWord.fix(html) : html; clearInterval(typeT);
      const nodes = []; (function walkN(nd) { nd.childNodes.forEach(c => { if (c.nodeType === 3) nodes.push([c, c.textContent]); else walkN(c); }); })(tx);
      nodes.forEach(([nd]) => { nd.textContent = ''; });
      let ni = 0, ci = 0, bc = 0;
      typeT = setInterval(() => { if (stopped) return clearInterval(typeT); for (let q = 0; q < 3; q++) { if (ni >= nodes.length) return clearInterval(typeT); const [nd, s] = nodes[ni]; const ch = s[ci]; nd.textContent = s.slice(0, ++ci); if (ch && !/[\s、。，．,.!?！？…—「」（）()]/.test(ch) && ++bc % 3 === 0) blip(); if (ci >= s.length) { ni++; ci = 0; } } }, 28);
      tx.onclick = () => { clearInterval(typeT); nodes.forEach(([nd, s]) => { nd.textContent = s; }); };
      const pic = $('.pic'); pic.classList.remove('talk'); void pic.offsetWidth; pic.classList.add('talk');
    }
    const cnt = html => { $('.cnt').innerHTML = html || ''; msg(''); };
    const tag = (html, bg, col) => `<span class="tag" style="white-space:normal;height:auto;line-height:1.35;display:inline-block${bg ? `;background:${bg};color:${col}` : ''}">${html}</span>`;
    const task = html => `<span class="tag urt" style="white-space:normal;height:auto;line-height:1.4;display:inline-block">${html}</span>`;
    const chips = () => `<div class="urh"><div class="tg"><span>📍 ${L.origin}</span><span>👥 ${L.players}</span><span>⏱ ${L.time}</span></div></div>`;
    let msgT = 0;
    function msg(html) { const m = $('.urm'); clearTimeout(msgT); m.innerHTML = html || ''; m.classList.toggle('on', !!html); if (html) msgT = setTimeout(() => m.classList.remove('on'), 3400); }
    function ng(key) { msg(`<span>${T(key)}</span>`); SND.bad(); }
    const P = () => PAGES[step];
    const aims = () => ['pull', 'putt', 'height', 'item'].includes(P().kind);
    const waiting = () => P().id !== 'intro' && !P().last && P().kind !== 'text' && !played;
    function buttons() {
      const pg = P(), wait = waiting();
      $('[data-a=back]').style.visibility = step ? '' : 'hidden';
      const nx = $('[data-a=next]');
      nx.textContent = (window.TapWord ? TapWord.fix : x => x)(pg.last ? L.start + ' ▶' : wait ? (pg.kind === 'demo' ? L.watch : L.tapIt) : L.next + ' ▶');
      const hold = wait && pg.kind !== 'demo'; nx.disabled = hold; nx.classList.toggle('wait', hold);
      $('.dots').querySelectorAll('i').forEach((d, i) => d.className = i === step ? 'on' : i < step ? 'done' : '');
      $('.pg').textContent = `${step + 1} / ${PAGES.length}`;
      let ag = el.querySelector('[data-a=again]');
      if (pg.last && !ag) { ag = document.createElement('button'); ag.type = 'button'; ag.className = 'btn ghost sm'; ag.dataset.a = 'again'; ag.textContent = '↻ ' + L.again; $('.rgd-act').insertBefore(ag, nx); ag.onclick = () => go(0); }
      if (!pg.last && ag) ag.remove();
    }
    function setItem(on) {
      if (itemG) { board.remove(itemG); itemG = null; }
      items = on ? [[2, -36, 'power']] : [];
      if (on) { itemG = MG.item('power'); itemG.scale.setScalar(U.K); const w = W3(2, -36, E.ground(h, 2, -36)); itemG.position.set(w[0], w[1], w[2]); board.add(itemG); }
    }
    function go(nn) {
      step = Math.max(0, Math.min(PAGES.length - 1, nn)); played = false; busy = false; drag = null;
      timers.forEach(clearTimeout); timers = [];
      const pg = P(); cnt('');
      const hh = HO[pg.id] || HO.pull; setHole(hh); setItem(pg.kind === 'item');
      [bx, by] = h._tee; by += 1.5; if (pg.kind === 'putt') { bx = -4; by = 2; }
      placeBall(bx, by);
      if (pg.id === 'intro') { say(HELLO[ctx.lang] || HELLO.en); cnt(chips()); guides(); buttons(); return; }
      say(`<b>${T(pg.id + '.t')}</b>　${T(pg.id + '.b')}`);
      if (aims() || pg.kind === 'demo') cnt(task(`👆 ${T(pg.id + '.k')}`));
      guides(); buttons();
    }
    function ok(key) {
      played = true; busy = false; clearGuides(); cnt(tag(`✓ ${T(key)}`, '#e8f8ee', '#16784a')); SND.good(); buttons();
      const s0 = step, ms = 1600 + Math.min(3200, T(key).replace(/<[^>]+>/g, '').length * 45);
      if (window.AtlasRgdTimer) AtlasRgdTimer($('[data-a=next]'), ms, () => step === s0);
      later(() => { if (step === s0 && played) go(step + 1); }, ms);
    }
    function judge(sim) {
      const pg = P(), [ex, ey] = sim.end;
      if (pg.kind === 'pull') { if (sim.res === 'rest' && ey < by - 25) return ok('pull.ok'); }
      else if (pg.kind === 'putt') { if (sim.res === 'cup') { SND.cup(); return ok('putt.ok'); } }
      else if (pg.kind === 'height') { const t = E.tileAt(h, ex, ey); if (sim.res !== 'ob' && t && t.lv >= 1) return ok('height.ok'); }
      else if (pg.kind === 'item') { if (sim.got.length) return ok('item.ok'); }
      ng(pg.id + '.ng'); later(() => go(step), 1500);
    }
    async function demo() {
      if (busy || played) return; cnt('');
      const sim = await shoot({ ang: -Math.PI / 2, pow: .55, club: 'p' }); if (stopped) return;
      if (sim.res === 'water') { SND.splash(); await new Promise(r => later(r, 600)); placeBall(bx, by); }
      ok('hazard.ok');
    }

    /* ---------- the pull ---------- */
    const mousey = () => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } };
    let drag = null, aim = null;
    const pickCm = e => { const q = T3.pick(e, U.wy(E.ground(h, bx, by))); return q ? [q.x / U.K + U.cx, q.z / U.K + U.cy] : null; };
    const span = () => Math.min(innerWidth, innerHeight) * (mousey() ? .32 : .4);
    const elG = ctx.el;
    // (2026-12-04 ユーザー：セリフにドラッグ範囲が被ると打てない・ショットはボールからだけ) a press on the ball starts the pull, even where
    // Greenmo's card lies over it (the card's buttons excepted) — listened to on the whole page
    function pd(e) { if (stopped || busy || played) return; if (P().kind === 'demo') demo(); }
    function pdBall(e) {
      if (stopped || busy || played || P().kind === 'demo' || !aims() || !T3.project) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('button,a,input,select,label')) return;
      const w = W3(bx, by, E.ground(h, bx, by)), p = T3.project(w[0], w[2], w[1]); if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > (mousey() ? 46 : 64)) return;
      e.stopPropagation();
      const q = pickCm(e); if (!q) return; drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, q0: q }; aim = null;
      document.documentElement.classList.add('hand-drag'); e.preventDefault();
    }
    function pm(e) {
      if (!drag || e.pointerId !== drag.id) return; const q = pickCm(e); if (!q) return;
      const px = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy), dead = mousey() ? 10 : 16;
      if (px < dead) { aim = null; guides(); return; }
      aim = { ang: Math.atan2(drag.q0[1] - q[1], drag.q0[0] - q[0]), pow: Math.max(.01, Math.min(1, (px - dead) / span())) }; guides(aim);
    }
    async function pu(e) {
      if (!drag || e.pointerId !== drag.id) return; drag = null; document.documentElement.classList.remove('hand-drag');
      if (!aim || aim.pow < .03) { aim = null; guides(); return; }
      const a = aim; aim = null; const sim = await shoot(assisted({ ang: a.ang, pow: a.pow, club: club() })); if (!stopped) judge(sim);
    }
    elG.addEventListener('pointerdown', pd); document.addEventListener('pointerdown', pdBall, true); addEventListener('pointermove', pm, true); addEventListener('pointerup', pu, true); addEventListener('pointercancel', pu, true);
    const prevTouch = elG.style.touchAction; elG.style.touchAction = 'none';
    $('[data-a=next]').onclick = () => { if (P().last) ctx.onStart(); else if (P().kind === 'demo' && !played) demo(); else go(step + 1); };
    $('[data-a=back]').onclick = () => { if ((!step || P().last) && ctx.onExit) ctx.onExit(); else if (step) go(step - 1); };
    const onKey = e => {
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === 'Enter' || e.key === 'ArrowRight') { e.stopPropagation(); e.preventDefault(); const nx = $('[data-a=next]'); if (!nx.disabled && !(e.key === 'ArrowRight' && P().last)) nx.click(); }
      else if (e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); if (step) go(step - 1); }
    };
    document.addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => el.classList.add('on'));
    say('…'); buttons();
    later(() => go(0), 300);
    const sess = {
      stop() { stopped = true; clearInterval(typeT); timers.forEach(clearTimeout); elG.removeEventListener('pointerdown', pd); document.removeEventListener('pointerdown', pdBall, true); removeEventListener('pointermove', pm, true); removeEventListener('pointerup', pu, true); removeEventListener('pointercancel', pu, true); elG.style.touchAction = prevTouch; document.removeEventListener('keydown', onKey, true); document.documentElement.classList.remove('hand-drag'); el.remove(); css.remove(); Object.values(MAT).forEach(m => m.dispose()); },
      panel: el,
      _debug: { ballPx: () => { const w = W3(bx, by, E.ground(h, bx, by)); return T3.project(w[0], w[2], w[1]); }, step: () => step, played: () => played, go, ball: () => [bx, by], h: () => h, shoot: async (ang, pow, c) => { const sim = await shoot(assisted({ ang, pow, club: c || club() })); judge(sim); return sim.res; } },
    };
    window.__rulesSess = sess;
    return sess;
  }
  window.AtlasRules = window.AtlasRules || {};
  window.AtlasRules.golf = { start };
})();
