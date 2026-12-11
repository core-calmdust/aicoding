/* =====================================================================
   ダイヤモンドゲーム (Chinese checkers) on the portal's 3D table.
   · The board card: AI strength Lv.1–20 (the game's engine levels), the rule and the number of players in one list (sizes):
       2 / 3 / 4 / 6 = the standard game for that many · 13 / 12 = the Japanese Diamond Game for 3 / 2 (15 pieces with a king) ·
       22 = two players with 15 each · 32 / 33 = super jumps for 2 / 3.
   · Table play: start(ctx) plays with ../board/diamond/engine.js on the page and ../board/diamond/worker.js for the AI. You are red (the bottom
     point); in みんなで (pvp) every seat takes its turn on this device. Tap a marble, then a glowing hole.
   · The move: the marble lifts, hops along its path in arcs (each landing a click that climbs in pitch along a chain, the last
     landing heavier, a ring of light where it lands), steps glide. A finished goal glints.
   · Puzzle mode (ctx.pz, atlas/puzzles.js 'dm'): the 2D page's puzzles.json on the 3D board — api.pz.
   Board and marbles: atlas/models/diamond.js (Table3D.BOARDS / PIECES.diamond).
   ===================================================================== */
(function () {
  'use strict';
  const BASE = '../board/diamond/', VER = '?v=4';
  const SIZES = [2, 3, 4, 6, 13, 12, 22, 32, 33];
  const ruleOf = z => z === 13 || z === 12 ? ['jp', z - 10] : z === 22 ? ['p15', 2] : z === 32 || z === 33 ? ['super', z - 30] : ['std', z];
  const I = () => window.DIA_I18N || {};
  const tr = (k, l, v) => { const o = I()[k]; let s = o ? (o[l] || o.en || o.ja) : k; if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => v[x] !== undefined ? v[x] : ''); return s; };
  const PL = { ja: 'ルールと人数', en: 'Rules & players', zh: '规则与人数', 'zh-TW': '規則與人數', ko: '규칙과 인원', es: 'Reglas y jugadores', fr: 'Règle et joueurs', pt: 'Regras e jogadores', de: 'Regeln & Spieler', ru: 'Правила и игроки', tr: 'Kural ve oyuncu', id: 'Aturan & pemain', hi: 'नियम और खिलाड़ी', ar: 'القواعد واللاعبون' };
  const SHORT = { std: ['国際', 'Standard', '国际', '國際', '국제', 'Estándar', 'Standard', 'Padrão', 'Standard', 'Стандарт', 'Standart', 'Standar', 'मानक', 'قياسي'], jp: ['日本式', 'Japanese', '日本式', '日式', '일본식', 'Japonés', 'Japonais', 'Japonês', 'Japanisch', 'Японский', 'Japon', 'Jepang', 'जापानी', 'ياباني'], p15: ['15個', '15 each', '15颗', '15顆', '15개', '15 cada uno', '15 chacun', '15 cada', 'je 15', 'по 15', '15’er', '15 per orang', '15-15', '15 لكل'], super: ['スーパー', 'Super', '超级跳', '超級跳', '슈퍼', 'Súper', 'Super', 'Super', 'Super', 'Супер', 'Süper', 'Super', 'सुपर', 'خارقة'] };
  const LL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  function sizeName(z, l) { const [r, n] = ruleOf(z), i = Math.max(0, LL.indexOf(l)); return SHORT[r][i] + ' · ' + tr('ng.pl', l, { n }); }
  const LVD = {
    ja: ['駒の動かし方を覚えるところから', '跳び石を探しはじめた人に', '道を作り、使えるようになったら', '強い人向け。先の先まで読む'],
    en: ['For learning how the marbles move', 'For players starting to spot hops', 'Once you build and use ladders', 'For strong players: it reads far ahead'],
    zh: ['从学习走法开始', '适合开始寻找跳板的人', '会搭梯子并利用它之后', '高手向，会深远计算'], 'zh-TW': ['從學習走法開始', '適合開始尋找跳板的人', '會搭梯子並利用它之後', '高手向，會深遠計算'],
    ko: ['말 움직임을 익히는 단계', '징검다리를 찾기 시작한 사람에게', '길을 만들고 쓸 수 있게 되면', '강한 사람용. 멀리까지 읽음'],
    es: ['Para aprender a mover', 'Para quien empieza a ver saltos', 'Cuando ya haces escaleras', 'Para jugadores fuertes: calcula lejos'],
    fr: ['Pour apprendre les déplacements', 'Pour qui commence à voir les sauts', 'Quand tu bâtis des échelles', 'Pour joueurs forts : calcule loin'],
    pt: ['Para aprender a mover', 'Para quem começa a ver saltos', 'Quando já monta escadas', 'Para jogadores fortes: calcula longe'],
    de: ['Zum Lernen der Züge', 'Für alle, die Sprünge entdecken', 'Wenn du Leitern baust und nutzt', 'Für Starke: rechnet weit voraus'],
    ru: ['Чтобы освоить ходы', 'Для тех, кто начал видеть прыжки', 'Когда строите лесенки', 'Для сильных: считает далеко'],
    tr: ['Hamleleri öğrenmek için', 'Atlayışları görmeye başlayanlara', 'Merdiven kurup kullanınca', 'Güçlüler için: uzağı hesaplar'],
    id: ['Untuk belajar cara jalan', 'Untuk yang mulai melihat lompatan', 'Saat sudah bisa membuat tangga', 'Untuk pemain kuat: menghitung jauh'],
    hi: ['चलना सीखने के लिए', 'छलाँग देखना शुरू करने वालों के लिए', 'जब सीढ़ी बनाना आ जाए', 'मज़बूत खिलाड़ियों के लिए: दूर तक सोचता है'],
    ar: ['لتعلّم التحريك', 'لمن بدأ يرى القفزات', 'حين تبني السلالم وتستخدمها', 'للأقوياء: يحسب بعيدًا'],
  };
  const RATING = [0, 520, 610, 700, 780, 860, 930, 1000, 1070, 1140, 1210, 1280, 1350, 1420, 1490, 1560, 1630, 1700, 1770, 1840, 1910, 1980, 2050];
  function levelInfo(n, lang) { const b = n <= 4 ? 0 : n <= 9 ? 1 : n <= 15 ? 2 : 3; return { name: 'Lv.' + n, desc: (LVD[lang] || LVD.en)[b], rating: RATING[n] }; }

  /* ---------- sound: glass / stone / metal clicks, a chain climbing in pitch ---------- */
  const SND = (() => {
    let C = null;
    const ac = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {} try { C = C || window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    const tone = (a, t0, f0, f1, dur, vol, type) => { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .003); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02); };
    const noise = (a, t0, dur, vol, f) => { const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * dur | 0, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4); n.buffer = b; const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.2; const g = a.createGain(); g.gain.value = vol; n.connect(bp).connect(g).connect(a.destination); n.start(t0); };
    const at = f => { const a = ac(); if (a) try { f(a, a.currentTime + .005); } catch (e) {} };
    const mat = () => { try { return (window.Table3D && Table3D.PIECES && Table3D.PIECES.diamond) ? Table3D.PIECES.diamond.get() : 'crystal'; } catch (e) { return 'crystal'; } };
    const BR = { blown: 2600, crystal: 3400, metal: 2100, stone: 1500, pearl: 1800, enamel: 2000 };
    return {
      pick: () => at((a, t) => { tone(a, t, 1300, 1600, .06, .03, 'triangle'); }),
      hop: k => at((a, t) => { const f = (BR[mat()] || 2400) * Math.pow(1.0595, k * 2); tone(a, t, f, f * .82, .07, .07); tone(a, t, f * 1.5, 0, .04, .025, 'triangle'); noise(a, t, .03, .05, f * .6); }),
      land: () => at((a, t) => { const f = (BR[mat()] || 2400) * .8; tone(a, t, f, f * .7, .09, .08); tone(a, t, 190, 80, .14, .2); noise(a, t, .06, .1, 700); }),
      step: () => at((a, t) => { noise(a, t, .14, .07, 1100); tone(a, t, (BR[mat()] || 2400) * .7, 0, .05, .04); }),
      goal: () => at((a, t) => { [1568, 2093, 2637].forEach((f, i) => tone(a, t + i * .06, f, 0, .5, .03, 'sine')); }),
      win: () => at((a, t) => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(a, t + i * .1, f, 0, .5, .06, 'triangle')); }),
      lose: () => at((a, t) => { [440, 370, 294].forEach((f, i) => tone(a, t + i * .18, f, 0, .5, .05, 'sine')); }),
    };
  })();

  let wk = null, wid = 0; const wcb = {};
  function worker() { if (wk) return wk; try { wk = new Worker(BASE + 'worker.js' + VER); wk.onmessage = e => { const f = wcb[e.data.id]; delete wcb[e.data.id]; if (f) f(e.data); }; } catch (e) { wk = null; } return wk; }
  function ask(q) { return new Promise(res => { const w = worker(), E = window.DiamondEngine; if (!w) { const s = E.fromJSON(q.s); if (q.cmd === 'solve') { const r = E.solveExact(s, q.si || 0, q.t, q.max || 10); return res({ n: r.n, line: r.line }); } const r = E.think(s, q.lv, q.ms ? { ms: q.ms } : {}); return res({ m: r && r.m }); } const id = ++wid; wcb[id] = res; w.postMessage(Object.assign({ id }, q)); }); }

  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true; const s = document.createElement('style');
    s.textContent = `.dms{display:inline-flex;align-items:center;gap:6px;padding:3px 9px 3px 5px;border-radius:99px;font-weight:700;font-size:13px;white-space:nowrap;opacity:.72;transition:opacity .2s,box-shadow .2s}
.dms.on{opacity:1;box-shadow:0 0 0 2px rgba(242,200,107,.85)}
.dms i{width:15px;height:15px;border-radius:50%;flex:none;box-shadow:inset -2px -3px 4px rgba(0,0,0,.35),inset 2px 2px 3px rgba(255,255,255,.45)}
.dms b{font-weight:600;opacity:.75;font-size:12px}
.dmm{font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40vw}
.dmtoast{position:fixed;left:50%;bottom:calc(var(--tbclear,18px) + 64px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:90;max-width:min(92vw,520px);padding:10px 18px;border-radius:99px;background:#1c2a4a;color:#fff;font-weight:700;font-size:14px;text-align:center;box-shadow:0 10px 24px -10px rgba(0,0,0,.5);pointer-events:none}`;
    document.head.appendChild(s);
  }
  const io = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  function start(ctx) {
    css();
    const T3 = ctx.Table3D, TH = window.THREE, E = window.DiamondEngine, D = T3.diamond, lang = ctx.lang;
    const t = (k, v) => tr(k, lang, v);
    const PZ = ctx.pz || null, pvp = ctx.mode === 'pvp', rated = ctx.mode === 'rated';
    const [rule, np] = PZ || rated ? ['std', 2] : ruleOf(SIZES.includes(+ctx.size) ? +ctx.size : 2);
    const level = Math.max(1, Math.min(E.LV_MAX, +ctx.level || 4));
    const board = D.board(); T3.show('diamond', board);
    const U = board.userData, Y = U.top;
    const tall = innerHeight > innerWidth * 1.1;
    if (T3.fit) T3.fit(tall ? { w: 15, d: 16.6, y: Y + .3, pitch: 1.05 } : { w: 14.6, d: 16.2, y: Y + .3, pitch: 1.0 });
    const RS = !PZ && !rated && ctx.resume && ctx.resume.s0 && Array.isArray(ctx.resume.hist) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the saved game
    let st = null, s0 = null, hist = [], stopped = false, busy = false, over = false, sel = -1, msg = '', ply = 0, toastEl = null, toastT = 0, tok = 0;
    const human = si => PZ ? si === 0 : pvp || si === 0;
    const timers = [], later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const kick = ms => { if (T3.kick) T3.kick(ms || 160); };
    const anim = (dur, f) => new Promise(res => { const t0 = performance.now(); (function s(n) { if (stopped) return res(); const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); kick(120); if (k < 1) requestAnimationFrame(s); else res(); })(t0); });
    const sleep = ms => new Promise(r => later(r, ms));

    /* ---------- marks ---------- */
    const mk = new TH.Group(); board.add(mk);
    const basic = (color, op) => new TH.MeshBasicMaterial({ color, transparent: true, opacity: op, toneMapped: false, depthWrite: false });
    const MAT = { sel: basic(0xffd66b, .95), dest: basic(0xffe08a, .85), destF: basic(0xffe08a, .28), last: basic(0xffffff, .5), hint: basic(0x7fe0ff, .95), ripple: basic(0xfff0c8, .8), glint: basic(0xffffff, .9) };
    const GEO = { ring: new TH.TorusGeometry(.4, .028, 6, 40), dot: new TH.CircleGeometry(.17, 28), dotR: new TH.RingGeometry(.17, .22, 28), rip: new TH.RingGeometry(.3, .36, 40), seg: new TH.PlaneGeometry(1, .05) };
    GEO.ring.rotateX(Math.PI / 2); GEO.dot.rotateX(-Math.PI / 2); GEO.dotR.rotateX(-Math.PI / 2); GEO.rip.rotateX(-Math.PI / 2); GEO.seg.rotateX(-Math.PI / 2);
    const P = i => D.pos(i);
    function addMark(geo, m, i, y = .02) { const o = new TH.Mesh(geo, m), [x, z] = P(i); o.position.set(x, Y + y, z); o.renderOrder = 3; mk.add(o); return o; }
    function clearMarks() { while (mk.children.length) mk.remove(mk.children[0]); kick(); }
    let hintM = null, pulse = 0, lsMk = null, pzLock = false;
    const LSM = { ok: basic(0x4fd18b, .95), ng: basic(0xff6b5e, .95), ring: MAT.hint };
    function pathOf(u) { const [f, t] = String(u).split('.').map(Number), m = st && E.moves(st, 0).find(x => x.f === f && x.t === t); return m ? m.path : [f, t]; }
    function segs(path, m, y) { for (let k = 0; k < path.length - 1; k++) { const [x0, z0] = P(path[k]), [x1, z1] = P(path[k + 1]), o = new TH.Mesh(GEO.seg, m); o.position.set((x0 + x1) / 2, Y + y, (z0 + z1) / 2); o.scale.set(Math.hypot(x1 - x0, z1 - z0), 1, 2.4); o.rotation.y = -Math.atan2(z1 - z0, x1 - x0); o.renderOrder = 3; mk.add(o); } }
    function marks() {
      clearMarks(); if (stopped || !st) return;
      const last = hist[hist.length - 1];
      if (last && !PZ) for (let k = 0; k < last.path.length - 1; k++) { const [x0, z0] = P(last.path[k]), [x1, z1] = P(last.path[k + 1]), o = new TH.Mesh(GEO.seg, MAT.last); o.position.set((x0 + x1) / 2, Y + .015, (z0 + z1) / 2); o.scale.x = Math.hypot(x1 - x0, z1 - z0); o.rotation.y = -Math.atan2(z1 - z0, x1 - x0); o.renderOrder = 2; mk.add(o); }
      if (PZ && pzT.length === 1) addMark(GEO.ring, MAT.dest, pzT[0], .03);
      if (sel >= 0) { addMark(GEO.ring, MAT.sel, sel, .03); E.moves(st).filter(m => m.f === sel).forEach(m => { addMark(GEO.dot, MAT.destF, m.t, .03); addMark(GEO.dotR, MAT.dest, m.t, .032); }); }
      if (lsMk) for (const [x, c] of lsMk) {   // the lessons (atlas/lessons3d.js): [hole, 'ring'] · [{ m: 'f.t' }, 'ok' | 'ng']
        if (typeof x === 'number') { addMark(GEO.ring, LSM.ring, x, .05); addMark(GEO.rip, LSM.ring, x, .045); continue; }
        const path = pathOf(x && x.m), m = LSM[c] || LSM.ok; segs(path, m, c === 'ng' ? .03 : .025); addMark(GEO.ring, m, path[0], .045); addMark(GEO.dot, m, path[path.length - 1], .04); addMark(GEO.ring, m, path[path.length - 1], .05);
      }
      if (hintM) { addMark(GEO.ring, MAT.hint, hintM.f, .04); if (hintM.t >= 0) { addMark(GEO.dot, MAT.destF, hintM.t, .03); addMark(GEO.dotR, MAT.hint, hintM.t, .034); } }
      kick(200);
    }
    // the selected marble breathes (lifted, turning slowly) — only while one is selected
    let breath = 0;
    function lift(on) { cancelAnimationFrame(breath); const g = pcs[sel]; Object.values(pcs).forEach(p => { if (p !== g) { p.position.y = Y; } });
      if (!on || !g) { kick(); return; } const t0 = performance.now(); (function s(n) { if (stopped || pcs[sel] !== g) return; const k = (n - t0) / 1000; g.position.y = Y + .12 + Math.sin(k * 3) * .03; g.rotation.y = k * .8; kick(60); breath = requestAnimationFrame(s); })(t0); }

    /* ---------- marbles ---------- */
    let pcs = {};
    const colOf = v => PZ ? (E.seatOf(v) === 0 ? 0 : -1) : st.pts[E.seatOf(v)];
    function mkPiece(v, i) {
      const k = colOf(v); let g;
      if (k < 0) { g = D.piece(5, false, 'stone'); g.traverse(o => { if (o.material && !o.userData.contact) { o.material = greyM(); } }); }   // the puzzles' fixed stones: grey stone
      else g = D.piece(k, E.isKing(v));
      const [x, z] = P(i); g.position.set(x, Y, z); board.add(g); return g;
    }
    let grey = null; const greyM = () => grey || (grey = new TH.MeshStandardMaterial({ color: 0x7d8087, roughness: .35, metalness: .2 }));
    function drop(g) { board.remove(g); }
    function rebuild() { Object.values(pcs).forEach(drop); pcs = {}; for (let i = 0; i < E.N; i++) if (st.b[i]) pcs[i] = mkPiece(st.b[i], i); kick(300); }
    function setupAnim() {   // the marbles drop into their holes, camp by camp, front to back
      Object.values(pcs).forEach(drop); pcs = {}; let n = 0; const order = [];
      for (let i = 0; i < E.N; i++) if (st.b[i]) order.push(i);
      order.sort((a, b) => E.seatOf(st.b[a]) - E.seatOf(st.b[b]) || P(b)[1] - P(a)[1]);
      order.forEach(i => { const g = mkPiece(st.b[i], i); pcs[i] = g; g.visible = false; const d = 60 + (n++) * 38;
        later(() => { g.visible = true; const x = g.position.x, z = g.position.z; anim(260, q => { g.position.y = Y + (1 - q) * (1 - q) * 1.6; }).then(() => { g.position.y = Y; squash(g); if (n < 40 || Math.random() < .3) SND.step(); }); }, d); });
      return 60 + n * 38 + 340;
    }
    function squash(g) { anim(160, k => { const s = 1 + Math.sin(k * Math.PI) * .07; g.scale.set(s, 1 / s, s); }).then(() => g.scale.set(1, 1, 1)); }
    function ripple(i, strong) { const o = new TH.Mesh(GEO.rip, MAT.ripple.clone()), [x, z] = P(i); o.position.set(x, Y + .02, z); o.renderOrder = 4; board.add(o); anim(strong ? 620 : 420, k => { const s = 1 + k * (strong ? 2.2 : 1.3); o.scale.set(s, 1, s); o.material.opacity = (1 - k) * .8; }).then(() => { board.remove(o); o.material.dispose(); }); }
    async function animMove(m) {
      const g = pcs[m.f]; if (!g) return; delete pcs[m.f]; cancelAnimationFrame(breath);
      const other = m.sw ? pcs[m.t] : null; pcs[m.t] = g; if (other) pcs[m.f] = other;
      g.position.y = Y; g.rotation.y = 0;
      const segs = m.path.length - 1, roll = new TH.Vector3();
      for (let k = 0; k < segs; k++) {
        const [x0, z0] = P(m.path[k]), [x1, z1] = P(m.path[k + 1]), d = Math.hypot(x1 - x0, z1 - z0), hop = !!m.j;
        const dur = hop ? 230 + d * 55 : 190, H = hop ? .55 + d * .2 : 0, ax = new TH.Vector3(z1 - z0, 0, -(x1 - x0)).normalize(), q0 = g.quaternion.clone();
        if (hop && k === 0) await anim(90, q => { g.position.y = Y + q * .08; });   // the lift-off
        await anim(dur, q => {
          const e = hop ? q : io(q); g.position.x = x0 + (x1 - x0) * e; g.position.z = z0 + (z1 - z0) * e;
          g.position.y = Y + (hop ? .08 * (1 - q) + 4 * H * q * (1 - q) : 0);
          g.quaternion.copy(q0); g.rotateOnWorldAxis(ax, -d / D.R * e * (hop ? .35 : 1) * .5);   // the marble rolls along (a little in the air)
          if (g.userData.sh) { const h = g.position.y - Y, s = 1 + h * .6; g.userData.sh.position.y = .004 - h; g.userData.sh.scale.set(s, s, s); g.userData.sh.material.opacity = .5 / (1 + h * 1.6); }
        });
        if (hop) { if (k < segs - 1) { SND.hop(k); ripple(m.path[k + 1], false); squash(g); } }
      }
      g.quaternion.identity(); if (g.userData.sh) { g.userData.sh.position.y = .004; g.userData.sh.scale.set(1, 1, 1); g.userData.sh.material.opacity = .5; }
      if (m.j) { SND.land(); ripple(m.t, segs > 2); } else SND.step();
      if (other) { const [x, z] = P(m.f); await anim(200, q => { other.position.x += (x - other.position.x) * q; other.position.z += (z - other.position.z) * q; other.position.y = Y + Math.sin(q * Math.PI) * .4; }); other.position.y = Y; }
      squash(g);
    }
    function glint(si) {   // a finished goal: a light runs over its marbles
      SND.goal(); const cells = E.campOf(st.o, st.goal[si]);
      cells.forEach((i, n) => later(() => { const o = addMark(GEO.ring, MAT.glint.clone(), i, .35); anim(380, k => { o.material.opacity = (1 - k) * .9; o.scale.setScalar(1 + k * .6); }); }, n * 45));
    }

    /* ---------- HUD ---------- */
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const seatName = si => PZ ? t('you') : pvp ? t('c.' + st.pts[si]) : si === 0 ? t('you') : 'AI';
    function hud() {
      if (stopped || !st || PZ) return;
      const pill = si => `<span class="dms ${st.turn === si && !over ? 'on' : ''}"><i style="background:${D.CSS[st.pts[si]]}"></i>${esc(seatName(si))}<b>${E.left(st, si)}</b></span>`;
      const half = Math.ceil(st.n / 2), seats = st.pts.map((_, i) => i);
      ctx.hud(seats.slice(0, half).map(pill).join('') + `<span class="dmm">${esc(msg)}</span>` + seats.slice(half).map(pill).join(''));
    }
    const say = m => { msg = m || ''; hud(); };
    function toast(m) { if (toastEl) toastEl.remove(); clearTimeout(toastT); if (!m || stopped) return; toastEl = document.createElement('div'); toastEl.className = 'dmtoast'; toastEl.textContent = m; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, 2200); }

    /* ---------- the flow ---------- */
    function onTurn() { ply++; if (ctx.onTurn) ctx.onTurn(over ? -1 : human(st.turn) ? 0 : 1, { human: human(st.turn), ply }); }
    async function commit(m) {
      busy = true; sel = -1; hintM = null; lift(false); marks();
      const before = st.n ? st.pts.map((_, si) => E.finished(st, si)) : [];
      await animMove(m); if (stopped) return;
      E.apply(st, m); hist.push(m);
      if (PZ) { st.turn = 0; st.done = null; marks(); const u = m.f + '.' + m.t, info = { over: pzDone(), used: hist.length }; if (pzRes) { const r = pzRes; pzRes = null; r(true); return; } busy = true; if (PZ.moved) PZ.moved(u, info); return; }
      busy = false; marks();
      if (st.done) return finish();
      if (st.pts.some((_, si) => !before[si] && E.finished(st, si))) glint(E.seatOf(st.b[m.t]));
      next();
    }
    function next() {
      if (stopped || over) return; onTurn();
      if (human(st.turn)) { say(pvp ? t('turn', { p: seatName(st.turn) }) : t('msg.pick')); return; }
      aiTurn();
    }
    async function aiTurn() {
      const my = ++tok; busy = true; say(t('think')); const t0 = Date.now();
      const r = await ask({ cmd: 'think', s: E.toJSON(st), lv: level });
      const w = 450 - (Date.now() - t0); if (w > 0) await sleep(w);
      if (stopped || my !== tok || over) return; busy = false;
      if (!r.m) { st.turn = (st.turn + 1) % st.n; return next(); }
      const m = E.moves(st).find(x => x.f === r.m.f && x.t === r.m.t) || r.m; commit(m);
    }
    function finish(resigned) {
      over = true; busy = false; sel = -1; lift(false); clearMarks(); if (ctx.onTurn) ctx.onTurn(-1);
      const d = st.done || {}, rk = resigned ? [1, 0] : E.ranking(st);
      const winner = d.draw ? -1 : resigned ? (st.n === 2 ? 1 : -1) : rk[0];
      const line = rk.map((si, i) => t('res.rank', { i: i + 1 }) + ' ' + seatName(si)).join(' · ');
      if (winner >= 0 && !resigned) { const cells = E.campOf(st.o, st.goal[winner]); cells.forEach((i, n) => later(() => { const g = pcs[i]; if (g) anim(420, k => { g.position.y = Y + Math.sin(k * Math.PI) * .45; }); }, n * 60)); }
      if (pvp) { const wt = winner >= 0 ? t('res.winner', { p: seatName(winner) }) : t('res.draw'); SND.win(); say(wt); return later(() => ctx.onEnd({ win: false, draw: !!d.draw, level, score: line, pvp: true, winnerText: wt }), 1400); }
      const won = winner === 0; if (won) SND.win(); else SND.lose();
      say(won ? t('res.win') : d.draw ? t('res.draw') : t('res.lose'));
      later(() => ctx.onEnd({ win: won, draw: !!d.draw, level, score: st.n > 2 ? line : t('why.' + (resigned ? 'resign' : d.why || 'goal')) }), 1400);
    }
    function onClick(ev) {
      if (stopped || over || busy || !st || !human(st.turn) || pzLock) return;
      const p = T3.pick(ev, Y); if (!p) return;
      let i = -1, bd = 1e9; for (let c = 0; c < E.N; c++) { const [x, z] = P(c), dd = Math.hypot(x - p.x, z - p.z); if (dd < bd) { bd = dd; i = c; } }
      if (bd > .6) { if (sel >= 0) { sel = -1; lift(false); marks(); } return; }
      const ms = E.moves(st);
      if (sel >= 0) { const m = ms.find(x => x.f === sel && x.t === i); if (m) { commit(m); return; } }
      if (st.b[i] && E.seatOf(st.b[i]) === st.turn && ms.some(m => m.f === i)) { sel = sel === i ? -1 : i; SND.pick(); lift(sel >= 0); marks(); say(sel >= 0 ? t('msg.dest') : t('msg.pick')); return; }
      if (sel >= 0) { sel = -1; lift(false); marks(); }
    }
    ctx.el.addEventListener('click', onClick);
    const onKey = e => { if (e.key === 'Escape' && sel >= 0) { sel = -1; lift(false); marks(); } };
    document.addEventListener('keydown', onKey);

    /* ---------- begin ---------- */
    // a puzzle's position: 'b:t' (board/diamond/puzzles.json: b = 121 chars 'a' yours / 'x' grey / '.', t = the goal holes)
    let pzT = [], pzRes = null;
    function pzState(cells) { const [b, t] = String(cells || '').split(':'); const s = E.newGame('std', 2); s.b.fill(0); s.o.cap = 0; for (let i = 0; i < E.N; i++) s.b[i] = b && b[i] === 'a' ? 1 : b && b[i] === 'x' ? 2 : 0; pzT = (t || '').split(',').filter(Boolean).map(Number); return s; }
    const pzDone = () => { const T = new Set(pzT); for (let i = 0; i < E.N; i++) if (st.b[i] && E.seatOf(st.b[i]) === 0 && !T.has(i)) return false; return true; };
    function pzLoad(cells, lock) { tok++; lsMk = null; pzLock = !!lock; st = pzState(cells); s0 = E.toJSON(st); hist = []; sel = -1; hintM = null; busy = true; lift(false); const d = setupAnim(); later(() => { busy = false; marks(); if (PZ.ready) PZ.ready(); }, Math.min(d, 900)); }
    function begin() {
      if (PZ) { pzLoad(PZ.cells || PZ.spec, PZ.lock); return; }
      st = E.newGame(rule, np, null); s0 = E.toJSON(st); hist = [];
      if (RS) { try { const s = E.fromJSON(RS.s0); const H = JSON.parse(JSON.stringify(RS.hist)); H.forEach(m => E.apply(s, m)); s0 = RS.s0; st = s; hist = H; ply = H.length; } catch (e) { console.warn('resume', e); } }   // 途中セーブ: the start and the moves
      const d = setupAnim(); say(''); later(() => next(), d);
    }
    function undo() {
      if (busy || over || !hist.length || PZ) return;
      if (pvp) hist.pop(); else { const s = E.fromJSON(s0); let k = hist.length - 1; while (k >= 0 && (s.turn + k) % s.n !== 0) k--; if (k < 0) return; hist.length = k; }
      tok++; const s = E.fromJSON(s0); hist.forEach(m => E.apply(s, m)); st = s; sel = -1; hintM = null; lift(false); rebuild(); marks(); next();
    }
    const api = {
      stop() { stopped = true; tok++; timers.forEach(clearTimeout); cancelAnimationFrame(breath); ctx.el.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); if (toastEl) toastEl.remove(); Object.values(GEO).forEach(g => g.dispose()); },
      get human() { return st ? human(st.turn) : true; },
      undo, canUndo: () => !busy && !over && !PZ && !rated && hist.length > 0,
      hint: async () => { if (!st || busy || over || !human(st.turn)) return; busy = true; const r = await ask({ cmd: 'think', s: E.toJSON(st), lv: 18, ms: 900 }); busy = false; if (stopped || !r.m) return; hintM = { f: r.m.f, t: r.m.t }; marks(); toast(t('msg.hint')); },
      canHint: () => !!st && !busy && !over && human(st.turn) && !PZ && !rated, noResign: !!PZ,
      resign: () => { if (over || !st) return; tok++; st.done = { win: -1, why: 'resign' }; finish(true); },
      canResign: () => !!st && !over && !PZ,
      canSave: () => !!st && !over && hist.length > 0,   // 途中セーブ: the start (E.toJSON) and the moves (the players / rule are the saved size)
      snap: () => !st || over || PZ || rated || !hist.length ? null : { s0, hist: JSON.parse(JSON.stringify(hist)), ply: hist.length },
      timeout: side => { if (over || !st) return; tok++; st.done = { win: -1, why: 'resign' }; finish(true); },
      // the puzzle hooks (atlas/puzzles.js)
      pz: PZ && {
        load: (cells, me, o) => pzLoad(cells, o && o.lock),
        wait: () => { busy = false; marks(); },
        play: u => new Promise(res => { const [f, t] = String(u).split('.').map(Number), m = E.moves(st, 0).find(x => x.f === f && x.t === t); if (!m) return res(false); pzRes = res; commit(m); }),
        moves: () => hist.map(m => m.f + '.' + m.t),
        undo(n = 1) { tok++; hist.splice(Math.max(0, hist.length - n)); const s = E.fromJSON(s0); hist.forEach(m => { E.apply(s, m); s.turn = 0; s.done = null; }); st = s; sel = -1; hintM = null; lsMk = null; lift(false); rebuild(); marks(); },
        mark(u) { if (Array.isArray(u)) { lsMk = u.length ? u : null; hintM = null; marks(); return; } if (!u) { hintM = null; lsMk = null; marks(); return; } const [f, t] = String(u).split('.').map(Number); hintM = { f, t: t >= 0 && !isNaN(t) ? t : -1 }; marks(); },
        best: () => ask({ cmd: 'solve', s: E.toJSON(st), si: 0, t: pzT, max: 10 }).then(r => r && r.line && r.line[0] ? r.line[0].f + '.' + r.line[0].t : null),
        state: () => ({ over: pzDone(), used: hist.length }),
      },
      _debug: { st: () => st, commit: m => commit(m), at: i => { const [x, z] = P(i); return T3.project ? T3.project(x, z, Y) : null; } },
    };
    window.__diamondTable = api;
    begin();
    return api;
  }

  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.diamond = { mx: true, levels: 20, sides: false, modes: ['ai', 'rated', 'pvp'], table: true, tableModes: ['ai', 'pvp'], sizes: SIZES, size0: 2, sizeLabel: l => PL[l] || PL.en, sizeName, levelInfo, start, SND, ruleOf };
})();
