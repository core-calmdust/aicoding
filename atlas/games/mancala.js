/* =====================================================================
   Mancala on the portal.
   • The board card: 10 AI levels (names / descriptions from the full game,
     board/mancala/i18n.js 'lv' / 'lvd'), first / second, 4 or 6 seeds per pit,
     AI game or two players on one device. フル機能 opens board/mancala/?skin=atlas.
   • ちゃぶ台で遊ぶ (table: true): Kalah on the piano-black 3D board
     (atlas/models/mancala.js) with the game's own rules (../board/mancala/engine.js,
     loaded on demand: trace() gives the sowing events) and its AI worker (the
     same alpha-beta search / endgame solver and level 1..10 as the full game).
     Tap one of your pits: the gems are lifted into a "hand" above the pit and
     dropped one by one into the following pits / your store (the 2D game's
     「ふつう」 speed), captures fly into the store, an extra turn is announced.
     Gold engraved numbers beside every hollow show its count.
   Adapter contract: see atlas/games/reversi.js.
   ===================================================================== */
(function () {
  'use strict';
  const BASE = '../board/mancala/', EV = '20261114p1';   // same engine file (and cache key) as the full game
  let engLoad = null;
  function loadEngine() {   // the rules on the main thread (window.MancalaEngine: trace / legal)
    if (window.MancalaEngine) return Promise.resolve();
    return engLoad || (engLoad = new Promise((res, rej) => { const s = document.createElement('script'); s.src = BASE + 'engine.js?v=' + EV; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
  }
  const LV = {"ja":["","入門","初級","初級+","中級","中級+","上級","上級+","達人","名人","最強"],"en":["","Novice","Beginner","Beginner+","Casual","Casual+","Strong","Strong+","Expert","Master","Grandmaster"],"zh":["","入门","初级","初级+","中级","中级+","高级","高级+","达人","大师","最强"],"ko":["","입문","초급","초급+","중급","중급+","상급","상급+","달인","명인","최강"],"es":["","Novato","Principiante","Principiante+","Aficionado","Aficionado+","Fuerte","Fuerte+","Experto","Maestro","Gran maestro"],"fr":["","Novice","Débutant","Débutant+","Amateur","Amateur+","Fort","Fort+","Expert","Maître","Grand maître"],"pt":["","Novato","Iniciante","Iniciante+","Amador","Amador+","Forte","Forte+","Especialista","Mestre","Grão-mestre"],"de":["","Neuling","Anfänger","Anfänger+","Hobby","Hobby+","Stark","Stark+","Experte","Meister","Großmeister"],"hi":["","नौसिखिया","शुरुआती","शुरुआती+","सामान्य","सामान्य+","मज़बूत","मज़बूत+","विशेषज्ञ","उस्ताद","महाउस्ताद"],"ar":["","مستجد","مبتدئ","مبتدئ+","هاوٍ","هاوٍ+","قوي","قوي+","خبير","أستاذ","أستاذ كبير"], "ru": ['', 'Новичок', 'Начальный', 'Начальный+', 'Любитель', 'Любитель+', 'Сильный', 'Сильный+', 'Эксперт', 'Мастер', 'Гроссмейстер'], "zh-TW": ['', '初學', '入門', '入門+', '休閒', '休閒+', '高手', '高手+', '專家', '大師', '特級大師'], "id": ['', 'Pemula', 'Dasar', 'Dasar+', 'Santai', 'Santai+', 'Kuat', 'Kuat+', 'Ahli', 'Master', 'Grandmaster'], "tr": ['', 'Acemi', 'Başlangıç', 'Başlangıç+', 'Gündelik', 'Gündelik+', 'Güçlü', 'Güçlü+', 'Uzman', 'Usta', 'Büyük usta']};
  const LVD = {"ja":["","でたらめにまく","ときどき一番多く取る手","いつも一番多く取る手（連続手も）","2手読み","4手読み","6手読み","8手読み","約0.4秒の深読み","約1秒・終盤は読み切り","約2秒・深読み＋終盤は完全読み"],"en":["","sows at random","sometimes takes the most","always takes the most this turn (with chains)","looks 2 moves ahead","looks 4 moves ahead","looks 6 moves ahead","looks 8 moves ahead","deep search, ~0.4 s","~1 s, solves the endgame","~2 s, deep search + perfect endgame"],"zh":["","随便播","有时取最多的手","总是取本回合最多（含连续）","看2步","看4步","看6步","看8步","深度搜索约0.4秒","约1秒·残局算尽","约2秒·深度搜索＋残局完美"],"ko":["","무작위로 뿌림","가끔 가장 많이 얻는 수","항상 이번 차례 최대 (연속 포함)","2수 읽기","4수 읽기","6수 읽기","8수 읽기","약 0.4초 깊은 읽기","약 1초·종반은 완전 읽기","약 2초·깊은 읽기＋완벽한 종반"],"es":["","siembra al azar","a veces toma lo máximo","siempre toma lo máximo del turno (con cadenas)","ve 2 jugadas","ve 4 jugadas","ve 6 jugadas","ve 8 jugadas","búsqueda profunda, ~0,4 s","~1 s, resuelve el final","~2 s, búsqueda profunda + final perfecto"],"fr":["","sème au hasard","prend parfois le maximum","prend toujours le maximum du tour (enchaînements compris)","voit 2 coups","voit 4 coups","voit 6 coups","voit 8 coups","recherche profonde, ~0,4 s","~1 s, résout la fin","~2 s, recherche profonde + fin parfaite"],"pt":["","semeia ao acaso","às vezes pega o máximo","sempre pega o máximo da vez (com encadeamentos)","vê 2 lances","vê 4 lances","vê 6 lances","vê 8 lances","busca profunda, ~0,4 s","~1 s, resolve o final","~2 s, busca profunda + final perfeito"],"de":["","sät zufällig","nimmt manchmal das Maximum","nimmt immer das Maximum des Zugs (mit Ketten)","sieht 2 Züge","sieht 4 Züge","sieht 6 Züge","sieht 8 Züge","tiefe Suche, ~0,4 s","~1 s, löst das Endspiel","~2 s, tiefe Suche + perfektes Endspiel"],"hi":["","यादृच्छिक बोता है","कभी-कभी सबसे ज़्यादा लेता है","हमेशा इस बारी में सबसे ज़्यादा (कड़ियों सहित)","2 चाल आगे देखता है","4 चाल आगे देखता है","6 चाल आगे देखता है","8 चाल आगे देखता है","गहरी खोज, ~0.4 से.","~1 से., अंत का हल","~2 से., गहरी खोज + सटीक अंत"],"ar":["","يبذر عشوائيًا","يأخذ الأكثر أحيانًا","يأخذ دائمًا أكثر ما في الدور (مع السلاسل)","يرى نقلتين للأمام","يرى 4 نقلات","يرى 6 نقلات","يرى 8 نقلات","بحث عميق، ~0.4 ث","~1 ث، يحل النهاية","~2 ث، بحث عميق + نهاية مثالية"], "ru": ['', 'сеет наугад', 'иногда берёт больше всех', 'всегда берёт максимум за ход (с цепочками)', 'смотрит на 2 хода вперёд', 'смотрит на 4 хода вперёд', 'смотрит на 6 ходов вперёд', 'смотрит на 8 ходов вперёд', 'глубокий поиск, ~0,4 с', '~1 с, решает эндшпиль', '~2 с, глубокий поиск + идеальный эндшпиль'], "zh-TW": ['', '隨機播種', '有時會拿最多', '每回合必拿最多（含連續）', '看2步', '看4步', '看6步', '看8步', '深入搜尋，約0.4秒', '約1秒，解開殘局', '約2秒，深入搜尋＋完美殘局'], "id": ['', 'menabur acak', 'kadang mengambil terbanyak', 'selalu mengambil terbanyak giliran ini (dengan rantai)', 'melihat 2 langkah ke depan', 'melihat 4 langkah ke depan', 'melihat 6 langkah ke depan', 'melihat 8 langkah ke depan', 'pencarian mendalam, ~0,4 dtk', '~1 dtk, memecahkan akhir permainan', '~2 dtk, pencarian mendalam + akhir sempurna'], "tr": ['', 'rastgele eker', 'bazen en çoğunu alır', 'bu turda hep en çoğunu alır (zincirlerle)', '2 hamle ileriye bakar', '4 hamle ileriye bakar', '6 hamle ileriye bakar', '8 hamle ileriye bakar', 'derin arama, ~0,4 sn', '~1 sn, oyunsonunu çözer', '~2 sn, derin arama + kusursuz oyunsonu']};
  // who a level suits (the portal's shared wording, as in reversi): level 1..10 → group
  const WHO = {
    ja: ['はじめての人に', 'ルールを覚えた人に', '慣れてきた人に', '強い人に', '上級者でも手ごわい', '最強レベル'],
    en: ['for first-timers', 'once you know the rules', 'getting the hang of it', 'for strong players', 'tough even for experts', 'the very strongest'],
    zh: ['适合初次玩', '适合刚学会规则', '适合渐渐上手', '适合高手', '高手也觉得难缠', '最强等级'],
    ko: ['처음 하는 사람에게', '규칙을 익힌 사람에게', '익숙해진 사람에게', '강한 사람에게', '고수도 버거운', '최강 레벨'],
    es: ['para principiantes', 'si ya sabes las reglas', 'si ya le vas pillando el truco', 'para jugadores fuertes', 'difícil incluso para expertos', 'el más fuerte'],
    fr: ['pour débuter', 'si tu connais les règles', 'si tu prends le coup de main', 'pour les bons joueurs', 'coriace même pour les experts', 'le plus fort'],
    pt: ['para iniciantes', 'para quem já sabe as regras', 'para quem está pegando o jeito', 'para jogadores fortes', 'difícil até para experts', 'o mais forte'],
    de: ['für Einsteiger', 'wenn du die Regeln kennst', 'wenn du den Dreh raus hast', 'für starke Spieler', 'selbst für Profis knifflig', 'die stärkste Stufe'],
    hi: ['पहली बार खेलने वालों के लिए', 'नियम सीख चुके लोगों के लिए', 'जिन्हें आदत हो रही है उनके लिए', 'मज़बूत खिलाड़ियों के लिए', 'विशेषज्ञों के लिए भी कठिन', 'सबसे मज़बूत स्तर'],
    ar: ['لمن يلعب أول مرة', 'لمن تعلّم القواعد', 'لمن بدأ يعتاد اللعب', 'للاعبين الأقوياء', 'صعب حتى على الخبراء', 'أقوى مستوى'],
    ru: ['для первой игры', 'когда знаете правила', 'когда освоились', 'для сильных игроков', 'трудно даже экспертам', 'самый сильный'],
    'zh-TW': ['給第一次玩的人', '懂規則之後', '漸漸上手時', '給高手', '連專家都覺得難', '最強'],
    id: ['untuk pemula', 'setelah tahu aturannya', 'mulai terbiasa', 'untuk pemain kuat', 'sulit bahkan bagi ahli', 'yang terkuat'],
    tr: ['ilk kez oynayanlar için', 'kuralları bilince', 'alışmaya başlayınca', 'güçlü oyuncular için', 'uzmanlar için bile zor', 'en güçlüsü'],
  };
  const WG = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5];
  // table play: messages (capture / extra turn are the full game's banners) and two players on one device
  const TX = {
    ja: { cap: '横取り！', extra: 'もう一回！', tap: '自分の穴をタップ', turn: '{p}の番', win: '{p}の勝ち' },
    en: { cap: 'Capture!', extra: 'Extra Turn!', tap: 'Tap one of your pits', turn: '{p} to move', win: '{p} wins' },
    zh: { cap: '吃子！', extra: '再走一次！', tap: '点击自己的坑', turn: '轮到{p}', win: '{p}胜' },
    ko: { cap: '가져오기!', extra: '한 번 더!', tap: '내 구멍을 탭하세요', turn: '{p} 차례', win: '{p} 승리' },
    es: { cap: '¡Captura!', extra: '¡Turno extra!', tap: 'Toca uno de tus hoyos', turn: 'Turno: {p}', win: 'Gana {p}' },
    fr: { cap: 'Capture !', extra: 'Tour en plus !', tap: 'Touchez un de vos trous', turn: 'Trait : {p}', win: 'Victoire : {p}' },
    pt: { cap: 'Captura!', extra: 'Jogada extra!', tap: 'Toque numa das suas casas', turn: 'Vez: {p}', win: 'Vitória: {p}' },
    de: { cap: 'Gefangen!', extra: 'Extrazug!', tap: 'Tippe eine deiner Mulden an', turn: '{p} am Zug', win: '{p} gewinnt' },
    hi: { cap: 'पकड़!', extra: 'अतिरिक्त चाल!', tap: 'अपना कोई गड्ढा छुएँ', turn: '{p} की बारी', win: '{p} की जीत' },
    ar: { cap: 'أسر!', extra: 'دور إضافي!', tap: 'المس إحدى حفرك', turn: 'دور {p}', win: 'فوز {p}' },
    ru: { cap: 'Захват!', extra: 'Ещё ход!', tap: 'Нажмите на свою лунку', turn: 'Ход: {p}', win: 'Победа: {p}' },
    'zh-TW': { cap: '吃子！', extra: '再一回合！', tap: '點擊自己的洞', turn: '輪到{p}', win: '{p}獲勝' },
    id: { cap: 'Tangkap!', extra: 'Giliran lagi!', tap: 'Ketuk salah satu lubangmu', turn: 'Giliran {p}', win: '{p} menang' },
    tr: { cap: 'Alındı!', extra: 'Bir tur daha!', tap: 'Çukurlarından birine dokun', turn: 'Sıra: {p}', win: '{p} kazandı' },
  };
  const SEEDS_L = { ja: '種の数', en: 'Seeds', zh: '种子数', ko: '씨앗 수', es: 'Semillas', fr: 'Graines', pt: 'Sementes', de: 'Samen', hi: 'बीज', ar: 'البذور', ru: 'Камни', 'zh-TW': '種子', id: 'Biji', tr: 'Taşlar' };
  const SEEDS_N = { ja: '{n}粒', en: '{n} seeds', zh: '{n}颗', ko: '{n}개', es: '{n} semillas', fr: '{n} graines', pt: '{n} sementes', de: '{n} Samen', hi: '{n} बीज', ar: '{n} بذور', ru: '{n} камней', 'zh-TW': '{n}顆', id: '{n} biji', tr: '{n} taş' };

  /* ---------- small synthesized sounds (the portal's sound setting, its shared AudioContext) ---------- */
  const SND = (() => {
    const C = () => { try { if (window.Atlas && Atlas.sfxOn && !Atlas.sfxOn()) return null; const c = window.__atlasAC; return c && c.state === 'running' ? c : null; } catch (e) { return null; } };
    const tone = (c, t, f0, f1, dur, type, vol) => { const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * .8); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .05); };
    const at = f => { const c = C(); if (c) try { f(c, c.currentTime + .005); } catch (e) {} };
    return {
      drop: store => at((c, t) => { const f = (store ? 1250 : 1650) + Math.random() * 500; tone(c, t, f, f * .7, .09, 'sine', .05); tone(c, t, 240, 140, .07, 'triangle', .05); }),   // glass on lacquer
      pick: () => at((c, t) => { tone(c, t, 700, 1100, .12, 'sine', .035); }),
      cap: () => at((c, t) => [659, 880, 1175].forEach((f, i) => tone(c, t + i * .07, f, 0, .35, 'triangle', .06))),
      extra: () => at((c, t) => [659.25, 987.77].forEach((f, i) => tone(c, t + i * .09, f, 0, .5, 'triangle', .08))),
    };
  })();

  // the board, its gems, counts, rings and the sowing animation: shared by table play and the rules tour
  // (atlas/rules/mancala.js), so a demo move looks exactly like a move in a game. bottom = the player whose row is near.
  function kit(T3, bottom, o) {   // o.tall: force the upright-phone layout on / off
    const THREE = window.THREE, MC = T3.mancala, G = MC.G, TOP = G.TOP, K0 = { dead: false };
    const board = T3.MODELS.mancala(true);
    // phones held upright: the long board stands up the screen (camera rolled), your row on the right and your store at the top as in the 2D game
    const tall = o && o.tall != null ? !!o.tall : innerHeight > innerWidth * 1.15;
    if (tall) board.rotation.y = Math.PI;
    /* ---------- geometry: engine slot → hollow on the board ---------- */
    const isStore = i => i === 6 || i === 13, ownerOf = i => i <= 6 ? 0 : 1;
    function hollow(i) {   // [x, z, straight half length, radius, depth]
      const near = ownerOf(i) === bottom;
      if (isStore(i)) return [near ? G.SX : -G.SX, 0, G.SL, G.SR, G.SDEP];
      const k = i % 7, p = near ? MC.PITS[k * 2] : MC.PITS[(5 - k) * 2 + 1];
      return [p[0], p[1], 0, G.PR, G.PDEP];
    }
    let rs = 12345; const rnd = () => ((rs = (rs * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const slots = Array.from({ length: 14 }, () => []);   // the gem meshes in each hollow (userData.tp = its resting spot)
    function spot(i) {   // the lowest free spot among a few random candidates (on the bowl or on the gems already there)
      const [cx, cz, Ls, r, dep] = hollow(i), hs = G.SRAD * G.SFLAT, d2 = (G.SRAD * 1.92) ** 2;
      let best = null;
      for (let k = 0; k < 14; k++) {
        const a = rnd() * Math.PI * 2, rho = Math.sqrt(rnd()) * (r - G.SRAD * 1.15), lz = Ls ? (rnd() * 2 - 1) * Ls : 0;
        const x = cx + Math.cos(a) * rho, z = cz + lz + Math.sin(a) * rho;
        let y = MC.floorY(rho, r, dep) + hs * .92;
        for (const s of slots[i]) { const p = s.userData.tp, dd = (p.x - x) ** 2 + (p.z - z) ** 2; if (dd < d2) y = Math.max(y, p.y + Math.sqrt(d2 - dd) * .62); }
        if (!best || y < best.y) best = new THREE.Vector3(x, y, z);
      }
      return best;
    }
    let gemN = 0;
    function newGem() { const s = MC.stone((gemN++ * 5 + (rnd() * 8 | 0)) % MC.GEMS.length); s.rotation.set((rnd() - .5) * .5, rnd() * 6.3, (rnd() - .5) * .5); board.add(s); return s; }
    function rebuild(b) {   // the gems as `b` says, without animation
      slots.forEach(l => { l.forEach(s => board.remove(s)); l.length = 0; });
      for (let i = 0; i < 14; i++) for (let n = 0; n < b[i]; n++) { const s = newGem(), p = spot(i); s.position.copy(p); s.userData.tp = p; slots[i].push(s); }
      for (let i = 0; i < 14; i++) setCount(i, b[i]);
      if (T3.kick) T3.kick(300);
    }

    /* ---------- gold engraved counts beside every hollow ---------- */
    const labels = [];
    for (let i = 0; i < 14; i++) {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
      const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.84, .42), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
      m.rotation.set(-Math.PI / 2, 0, tall ? -Math.PI / 2 : 0); m.renderOrder = 2;   // (upright phone: the digits turn with the camera)
      const [x, z] = hollow(i), near = ownerOf(i) === bottom;
      m.position.set(x, TOP + .004, isStore(i) ? (near ? 1.76 : -1.76) : z + (near ? 1 : -1) * (G.PR + .3));
      board.add(m); labels.push({ m, cv, tex, n: -1 });
    }
    function setCount(i, n) {
      const l = labels[i]; if (l.n === n) return; l.n = n;
      const c = l.cv.getContext('2d'); c.clearRect(0, 0, 128, 64);
      c.font = '700 54px Fredoka, "Zen Maru Gothic", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(n, 64, 36);
      const g = c.createLinearGradient(0, 8, 0, 58); g.addColorStop(0, '#fff6d8'); g.addColorStop(.45, '#f0cf84'); g.addColorStop(1, '#b8873a');
      c.fillStyle = n ? g : 'rgba(226,191,114,.42)'; c.fillText(n, 64, 33);
      l.tex.needsUpdate = true; if (T3.kick) T3.kick(120);
    }

    /* ---------- glows: your playable pits, the hint ---------- */
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: .8, toneMapped: false, depthWrite: false });
    const glowG = new THREE.TorusGeometry(G.PR + .085, .032, 8, 44); glowG.rotateX(Math.PI / 2);
    const glows = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(glowG, glowM); m.visible = false; board.add(m); glows.push(m); }
    const hintRing = new THREE.Mesh(new THREE.TorusGeometry(G.PR + .16, .06, 10, 44), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: .95, toneMapped: false }));
    hintRing.rotation.x = Math.PI / 2; hintRing.visible = false; board.add(hintRing);
    const capM = new THREE.MeshBasicMaterial({ color: 0xff5d5d, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const capRings = [0, 1].map(() => { const m = new THREE.Mesh(glowG, capM); m.scale.setScalar(1.12); m.visible = false; board.add(m); return m; });
    /* ---------- animation helpers ---------- */
    const tweens = new Set(); let raf = 0;
    function loop() {
      raf = 0; const now = performance.now();
      tweens.forEach(w => { const k = Math.min(1, (now - w.t0) / w.dur); if (k < 0) return; w.f(k); if (k >= 1) { tweens.delete(w); if (w.done) w.done(); } });
      if (T3.kick) T3.kick(120);
      if (tweens.size && !K0.dead) raf = requestAnimationFrame(loop);
    }
    function anim(dur, f, done, delay = 0) { tweens.add({ t0: performance.now() + delay, dur, f, done }); if (!raf) raf = requestAnimationFrame(loop); }
    const nap = ms => new Promise(r => setTimeout(r, ms));
    const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    function fly(s, to, dur, h, delay = 0) {   // an arc from where the gem is to `to`, with a small bounce on landing
      return new Promise(res => {
        let p0 = null;
        anim(dur, k => {
          if (!p0) p0 = s.position.clone();
          const e = ease(k);
          s.position.set(p0.x + (to.x - p0.x) * e, p0.y + (to.y - p0.y) * k + h * 4 * k * (1 - k), p0.z + (to.z - p0.z) * e);
          if (k > .82) s.position.y = to.y + Math.sin((k - .82) / .18 * Math.PI) * .045;
        }, () => { s.position.copy(to); res(); }, delay);
      });
    }
    // the hand: the gems picked up from a pit float above it in a small ring and travel pit by pit
    const hand = new THREE.Group(); board.add(hand); const HY = TOP + 1.05;
    let inHand = [];
    function arrangeHand(dur) {
      inHand.forEach((s, j) => {
        const n = inHand.length, a = j / Math.max(1, n) * Math.PI * 2 + .4, r = n > 1 ? Math.min(.36, .12 + n * .025) : 0, lay = Math.floor(j / 12);
        const to = new THREE.Vector3(Math.cos(a) * r, lay * .2 + Math.sin(j * 1.7) * .03, Math.sin(a) * r);
        if (dur) { const p0 = s.position.clone(); anim(dur, k => { s.position.lerpVectors(p0, to, ease(k)); }); } else s.position.copy(to);
      });
    }
    function moveHand(i, dur) { const [x, z] = hollow(i), p0 = hand.position.clone(), to = new THREE.Vector3(x, HY, z); return new Promise(res => anim(dur, k => { hand.position.lerpVectors(p0, to, ease(k)); }, res)); }

    /* ---------- one move with the sowing animation (engine events) ---------- */
    async function animate(tr, b, alive, cb) {   // cb: { cap(n), extra() } (the banners); alive(): still wanted
      const counts = Int8Array.from(b), total = tr.events.filter(e => e.t === 'drop').length;
      const step = total <= 8 ? 400 : Math.max(200, 400 - (total - 8) * 10), dur = Math.round(step * 1.35);   // the full game's 「ふつう」 timing
      for (const ev of tr.events) {
        if (!alive()) return;
        if (ev.t === 'pick') {
          const [x, z] = hollow(ev.at); hand.position.set(x, HY, z);
          inHand = slots[ev.at].splice(0); counts[ev.at] = 0; setCount(ev.at, 0);
          inHand.forEach(s => { const w = s.position.clone(); board.remove(s); hand.add(s); s.position.copy(w.sub(hand.position)); });
          arrangeHand(Math.round(step * .9)); SND.pick();
          await nap(step * 1.1);
        } else if (ev.t === 'drop') {
          moveHand(ev.at, Math.round(step * .55));
          const s = inHand.shift() || newGem(), to = spot(ev.at);
          // back to the board where the gem is now, then down into the hollow
          const w = new THREE.Vector3(); s.getWorldPosition(w); board.worldToLocal(w); hand.remove(s); board.add(s); s.position.copy(w);
          s.userData.tp = to; slots[ev.at].push(s);
          const at = ev.at;
          fly(s, to, dur, .35, Math.round(step * .3)).then(() => { if (!alive()) return; counts[at]++; setCount(at, counts[at]); SND.drop(isStore(at)); });
          arrangeHand(Math.round(step * .5));
          await nap(step);
        } else if (ev.t === 'cap') {
          await nap(dur);
          if (!alive()) return;
          // both pits light up, then their gems fly together into the store
          const lit = [ev.from].concat(ev.own >= 0 ? [ev.own] : []);
          lit.forEach((i, j) => { const [x, z] = hollow(i), m = capRings[j]; m.position.set(x, TOP - .004, z); m.visible = true; });
          anim(600, k => { capM.opacity = Math.sin(k * Math.PI) * .95; });
          if (cb && cb.cap) cb.cap(ev.n + (ev.own >= 0 ? 1 : 0)); SND.cap();
          await nap(650);
          if (!alive()) return;
          capRings.forEach(m => { m.visible = false; });
          const got = slots[ev.from].splice(0).concat(ev.own >= 0 ? slots[ev.own].splice(0) : []);
          counts[ev.from] = 0; setCount(ev.from, 0); if (ev.own >= 0) { counts[ev.own] = 0; setCount(ev.own, 0); }
          got.forEach((s, j) => { const to = spot(ev.to); s.userData.tp = to; slots[ev.to].push(s); fly(s, to, 1100, 1.4, j * 110).then(() => { if (!alive()) return; counts[ev.to]++; setCount(ev.to, counts[ev.to]); SND.drop(true); }); });
          await nap(1150 + got.length * 110);
        } else if (ev.t === 'sweep') {
          await nap(dur);
          if (!alive()) return;
          const moving = [];
          for (let i = 0; i < 14; i++) if (!isStore(i) && slots[i].length) { const to = ownerOf(i) ? 13 : 6; slots[i].splice(0).forEach(s => moving.push([s, to])); counts[i] = 0; setCount(i, 0); }
          moving.forEach(([s, to], j) => { const p = spot(to); s.userData.tp = p; slots[to].push(s); fly(s, p, 800, .9, j * 40).then(() => { if (!alive()) return; counts[to]++; setCount(to, counts[to]); }); });
          await nap(850 + moving.length * 40);
        }
      }
      if (!alive()) return;
      if (tr.extra && !tr.over) { if (cb && cb.extra) cb.extra(); SND.extra(); await nap(900); }
      else await nap(dur);
    }

    function pitAt(e, side) {   // the pit of `side` under the pointer
      const p = T3.pick(e, TOP); if (!p) return -1;
      for (let k = 0; k < 6; k++) { const i = (side ? 7 : 0) + k, [x, z] = hollow(i); if (Math.hypot(p.x - x, p.z - z) < G.PR * 1.2) return i; }
      return -1;
    }
    return Object.assign(K0, { board, tall, isStore, ownerOf, hollow, slots, spot, newGem, rebuild, labels, setCount, glowM, glowG, glows, hintRing, capM, capRings,
      anim, nap, ease, fly, hand, animate, pitAt,
      stop() { K0.dead = true; tweens.clear(); if (raf) cancelAnimationFrame(raf); labels.forEach(l => { l.tex.dispose(); l.m.geometry.dispose(); l.m.material.dispose(); }); } });
  }

  /* ---------- 種目 (2026-11-15): the full game's eight rules (board/mancala/engine.js RULE_IDS) on the card's ルール pulldown; the size value
     says both the rule and the seeds per pit: 100 × (rule + 1) + seeds (Bohnenspiel: 6 seeds only, as its source). Old values 4 / 6 = Kalah. */
  const RIDS = ['easy', 'basic', 'kalah', 'sunka', 'oware', 'mangala', 'bohnen', 'ayo'];
  const RTX = {"ja": {"L": "ルール", "n": ["イージー", "ノーマル", "カラハ", "スンカ", "オワレ", "マンガラ", "ボーネンシュピール", "アヨアヨ"], "d": ["横取りなし。まき方と「もう一回」だけ。", "横取りは相手の種だけ（最後の1粒は残る）。", "相手の種と最後の1粒をまとめて横取り。", "フィリピン生まれ。種のある穴に止まると拾ってまき続けるリレーまき。", "ガーナ生まれ。ストアにまかず、相手の穴を2〜3粒にして取る。", "トルコ生まれ。最初の1粒は元の穴へ。相手の穴を偶数にして取る。", "ドイツ・バルトの豆遊び。1穴6粒。2・4・6粒にした穴を取る。", "ナイジェリア生まれ。リレーでまき、自分の空き穴で向かいを取る。"]}, "en": {"L": "Rule set", "n": ["Easy", "Normal", "Kalah", "Sunka", "Oware", "Mangala", "Bohnenspiel", "Ayoayo"], "d": ["No captures — just sowing and extra turns.", "Capture only the opponent's seeds; your last seed stays.", "Capture the opposite seeds plus your last seed.", "From the Philippines: land on a full pit, pick it up and keep sowing (relay).", "From Ghana: no sowing into stores; make opposing pits 2 or 3 to capture.", "From Turkey: the first seed goes back home; make opposing pits even to capture.", "The Baltic bean game: 6 per pit; make any pit 2, 4 or 6 to capture.", "From Nigeria: relay sowing; stop in your empty pit to take the seeds opposite."]}, "zh": {"L": "规则", "n": ["简单", "普通", "卡拉", "松卡", "奥瓦雷", "曼加拉", "豆子棋", "阿约阿约"], "d": ["不能吃子，只有播种和再走一次。", "只吃对手的种子（最后一颗留在坑里）。", "吃掉对面的种子和你的最后一颗。", "源自菲律宾：落在有种子的坑就拿起继续播（接力播种）。", "源自加纳：不往仓库播种，把对方的坑变成2〜3颗来吃。", "源自土耳其：第一颗放回原坑，把对方的坑变成偶数来吃。", "波罗的海的豆子游戏：每坑6颗，变成2、4、6颗就吃。", "源自尼日利亚：接力播种，停在自己空坑吃对面。"]}, "ko": {"L": "규칙", "n": ["이지", "노멀", "칼라", "숭카", "오와레", "망갈라", "보넨슈필", "아요아요"], "d": ["가져오기 없음. 뿌리기와 한 번 더만.", "상대 씨앗만 가져온다 (마지막 한 개는 남는다).", "맞은편 씨앗과 마지막 한 개를 함께 가져온다.", "필리핀 태생: 씨앗이 있는 구멍에 멈추면 집어서 계속 뿌리는 릴레이.", "가나 태생. 창고에 뿌리지 않고 상대 구멍을 2~3개로 만들어 가져온다.", "튀르키예 태생. 첫 한 개는 원래 구멍으로. 상대 구멍을 짝수로 만들어 가져온다.", "발트의 콩 놀이. 구멍마다 6개. 2・4・6개로 만든 구멍을 가져온다.", "나이지리아 태생. 릴레이로 뿌리고 내 빈 구멍에서 맞은편을 가져온다."]}, "es": {"L": "Reglas", "n": ["Fácil", "Normal", "Kalah", "Sunka", "Oware", "Mangala", "Bohnenspiel", "Ayoayo"], "d": ["Sin capturas: solo sembrar y turnos extra.", "Solo capturas las semillas rivales; la última se queda.", "Capturas las semillas de enfrente y tu última semilla.", "De Filipinas: si caes en un hoyo con semillas, las recoges y sigues sembrando (relevo).", "De Ghana: sin sembrar en almacenes; deja hoyos rivales con 2 o 3 para capturar.", "De Turquía: la primera semilla vuelve a casa; deja pares los hoyos rivales.", "El juego báltico de las judías: 6 por hoyo; captura al dejar 2, 4 o 6.", "De Nigeria: siembra en relevo; para en tu hoyo vacío y toma lo de enfrente."]}, "fr": {"L": "Règles", "n": ["Facile", "Normale", "Kalah", "Sunka", "Oware", "Mangala", "Bohnenspiel", "Ayoayo"], "d": ["Pas de capture : semis et tours en plus seulement.", "Seules les graines adverses sont capturées ; la dernière reste.", "Capturez les graines d'en face et votre dernière graine.", "Des Philippines : sur un trou plein, ramassez-le et continuez à semer (relais).", "Du Ghana (awalé) : pas de semis dans les greniers ; prenez les trous portés à 2 ou 3.", "De Turquie : la première graine retourne chez elle ; prenez les trous rendus pairs.", "Le jeu balte des fèves : 6 par trou ; prenez les trous portés à 2, 4 ou 6.", "Du Nigeria : semis en relais ; arrêtez-vous dans votre trou vide pour prendre en face."]}, "pt": {"L": "Regras", "n": ["Fácil", "Normal", "Kalah", "Sunka", "Oware", "Mangala", "Bohnenspiel", "Ayoayo"], "d": ["Sem capturas: só semear e jogadas extras.", "Captura só as sementes do adversário; a última fica.", "Captura as sementes da frente e a sua última semente.", "Das Filipinas: caiu numa casa com sementes, pegue-as e continue semeando (revezamento).", "De Gana: sem semear nos depósitos; deixe casas rivais com 2 ou 3 para capturar.", "Da Turquia: a primeira semente volta para casa; deixe pares as casas rivais.", "O jogo báltico do feijão: 6 por casa; capture ao deixar 2, 4 ou 6.", "Da Nigéria: semeadura em revezamento; pare na sua casa vazia e leve a da frente."]}, "de": {"L": "Regeln", "n": ["Einfach", "Normal", "Kalah", "Sunka", "Oware", "Mangala", "Bohnenspiel", "Ayoayo"], "d": ["Kein Fangen – nur Säen und Extrazüge.", "Nur gegnerische Samen werden gefangen; der letzte bleibt liegen.", "Fange die gegenüberliegenden Samen und deinen letzten Samen.", "Aus den Philippinen: Landest du in einer vollen Mulde, nimm sie auf und säe weiter (Staffel).", "Aus Ghana: nie in die Speicher säen; fange Mulden, die 2 oder 3 werden.", "Aus der Türkei: der erste Samen kehrt zurück; fange Mulden, die gerade werden.", "Das baltische Bohnenspiel: 6 je Mulde; fange Mulden, die 2, 4 oder 6 werden.", "Aus Nigeria: Staffel-Säen; halte in deiner leeren Mulde und nimm gegenüber."]}, "hi": {"L": "नियम", "n": ["आसान", "नॉर्मल", "कलाह", "सुंका", "ओवारे", "मंगाला", "बोनेनश्पील", "अयोअयो"], "d": ["पकड़ना नहीं — सिर्फ़ बोना और अतिरिक्त चाल।", "सिर्फ़ विरोधी के बीज पकड़ें; आखिरी बीज वहीं रहता है।", "सामने के बीज और आपका आखिरी बीज, दोनों पकड़ें।", "फ़िलीपींस से: भरे गड्ढे में रुकें तो उसे उठाकर बोते रहें (रिले)।", "घाना से: भंडार में नहीं बोते; विरोधी के गड्ढे 2 या 3 बनाकर पकड़ें।", "तुर्की से: पहला बीज वापस अपने गड्ढे में; विरोधी के गड्ढे सम बनाकर पकड़ें।", "बाल्टिक फलियों का खेल: हर गड्ढे में 6; 2, 4 या 6 बनाकर पकड़ें।", "नाइजीरिया से: रिले बुवाई; अपने खाली गड्ढे में रुककर सामने के बीज लें।"]}, "ar": {"L": "القواعد", "n": ["سهلة", "عادية", "كالاه", "سونكا", "أواري", "مانغالا", "بوننشبيل", "أيوأيو"], "d": ["لا أسر — فقط البذر والدور الإضافي.", "تأسر بذور الخصم فقط؛ تبقى بذرتك الأخيرة.", "تأسر البذور المقابلة وبذرتك الأخيرة معًا.", "من الفلبين: إذا توقفت في حفرة ممتلئة فالتقطها وتابع البذر (تتابع).", "من غانا: لا بذر في المخازن؛ اجعل حفر الخصم 2 أو 3 لتأسرها.", "من تركيا: تعود البذرة الأولى إلى حفرتها؛ اجعل حفر الخصم زوجية لتأسرها.", "لعبة الفول البلطيقية: 6 في كل حفرة؛ تأسر ما يصير 2 أو 4 أو 6.", "من نيجيريا: بذر بالتتابع؛ توقف في حفرتك الفارغة وخذ المقابل."]}, "ru": {"L": "Правила", "n": ["Лёгкие", "Обычные", "Калах", "Сунка", "Оваре", "Мангала", "Боненшпиль", "Айоайо"], "d": ["Без захватов — только посев и дополнительные ходы.", "Забираете только семена соперника; ваше последнее семя остаётся.", "Забираете семена напротив и своё последнее семя.", "С Филиппин: попав в полную лунку, берёте её семена и сеете дальше (эстафета).", "Из Ганы: в амбары не сеют; делайте лунки соперника 2 или 3, чтобы захватить.", "Из Турции: первое семя возвращается домой; делайте лунки соперника чётными, чтобы захватить.", "Прибалтийская игра в бобы: по 6 в лунке; делайте любую лунку 2, 4 или 6, чтобы захватить.", "Из Нигерии: эстафетный посев; остановитесь в своей пустой лунке, чтобы забрать семена напротив."]}, "zh-TW": {"L": "規則", "n": ["簡單", "普通", "卡拉", "松卡", "奧瓦雷", "曼加拉", "豆子棋", "阿約阿約"], "d": ["不能吃子，只有播種和再走一次。", "只吃對手的種子（最後一顆留在坑裡）。", "吃掉對面的種子和你的最後一顆。", "源自菲律賓：落在有種子的坑就拿起來繼續播（接力播種）。", "源自迦納：不播進倉；讓對手的坑變成2或3顆來吃子。", "源自土耳其：第一顆放回原坑；讓對手的坑變成偶數來吃子。", "波羅的海的豆子遊戲：每坑6顆；讓任一坑變成2、4或6顆來吃子。", "源自奈及利亞：接力播種；停在自己的空坑就拿走對面的種子。"]}, "id": {"L": "Aturan", "n": ["Mudah", "Normal", "Kalah", "Sunka", "Oware", "Mangala", "Bohnenspiel", "Ayoayo"], "d": ["Tanpa tangkapan — hanya menyebar biji dan jalan lagi.", "Tangkap biji lawan saja; biji terakhirmu tetap di lubang.", "Tangkap biji di seberang beserta biji terakhirmu.", "Dari Filipina: jatuh di lubang berisi, ambil semuanya dan terus sebar (estafet).", "Dari Ghana: tidak menyebar ke lumbung; buat lubang lawan berisi 2 atau 3 untuk menangkap.", "Dari Turki: biji pertama kembali ke rumah; buat lubang lawan genap untuk menangkap.", "Permainan kacang Baltik: 6 per lubang; buat lubang mana pun berisi 2, 4, atau 6 untuk menangkap.", "Dari Nigeria: sebaran estafet; berhenti di lubang kosongmu untuk mengambil biji di seberangnya."]}, "tr": {"L": "Kural seti", "n": ["Kolay", "Normal", "Kalah", "Sunka", "Oware", "Mangala", "Bohnenspiel", "Ayoayo"], "d": ["Taş alma yok — yalnızca dağıtma ve ekstra tur.", "Yalnızca rakibin taşlarını alırsınız; son taşınız kuyuda kalır.", "Karşıdaki taşları ve son taşınızı alırsınız.", "Filipinler'den: dolu bir kuyuya düşerseniz taşları alıp dağıtmaya devam edersiniz (bayrak).", "Gana'dan: hazinelere dağıtılmaz; almak için rakip kuyularını 2 veya 3 yapın.", "Türkiye'den: ilk taş evine döner; almak için rakip kuyularını çift yapın.", "Baltık fasulye oyunu: kuyu başına 6; almak için herhangi bir kuyuyu 2, 4 veya 6 yapın.", "Nijerya'dan: bayrak dağıtımı; karşıdaki taşları almak için kendi boş kuyunuzda durun."]}};
  const rtx = l => RTX[l] || RTX.en;
  const codeOf = (r, n) => 100 * (RIDS.indexOf(r) + 1) + n;
  const ruleOfSize = z => z >= 100 ? RIDS[Math.floor(z / 100) - 1] || 'kalah' : 'kalah', seedsOf = z => (z >= 100 ? z % 100 : z) === 6 ? 6 : 4;
  const RSZ = Object.fromEntries(RIDS.map(r => [r, r === 'bohnen' ? [codeOf(r, 6)] : [codeOf(r, 4), codeOf(r, 6)]]));
  // (the list: Kalah first — the default, as before)
  const rule = { label: l => rtx(l).L, list: ['kalah', 'basic', 'easy', 'sunka', 'oware', 'mangala', 'bohnen', 'ayo'], name: (v, l) => rtx(l).n[RIDS.indexOf(v)] || v, sizes: v => RSZ[v] || RSZ.kalah, size0: v => (RSZ[v] || RSZ.kalah)[0],
    of: z => z >= 100 ? RIDS[Math.floor(z / 100) - 1] || '' : '' };
  const optInfo = (sid, v, l) => sid === 'bvRuleSel' ? { sub: rtx(l).d[RIDS.indexOf(v)] || '' } : null;

  function start(ctx) {
    const T3 = ctx.Table3D, THREE = window.THREE, t = ctx.t, MC = T3.mancala, G = MC.G;
    const lang = ctx.lang, X = Object.assign({}, TX.en, TX[lang] || {});
    const L = { you: t('p.you'), ai: t('p.ai'), turn: t('p.turn'), think: t('p.think'), win: t('res.win'), lose: t('res.lose'), draw: t('res.draw') };
    const bottom0 = ctx.pz ? 0 : ctx.mode === 'pvp' ? 0 : ctx.side === 2 ? 1 : 0;   // the human's row (pvp: the first player's) is the near one, sowing counter-clockwise
    const K = kit(T3, bottom0), { board, tall, isStore, ownerOf, hollow, slots, labels, setCount, glows, hintRing, anim } = K;
    const rebuild = () => K.rebuild(b), pitAt = e => K.pitAt(e, side);
    T3.show('mancala', board);
    let pzOn = false, pzW = null, pzJ = 0;
    const PZ = ctx.pz || null;   // PZ: a puzzle / lesson position driven by atlas/puzzles.js · lessons3d.js (no AI: ctx.pz.moved decides; you sow the near row)
    const TOP = G.TOP, level = Math.max(1, Math.min(11, +ctx.level || 5)), SEEDS = seedsOf(+ctx.size || 4);
    let RULES = PZ && PZ.spec ? PZ.spec.rules || 'kalah' : ruleOfSize(+ctx.size || 4);
    const pvp = !PZ && ctx.mode === 'pvp', human = PZ ? 0 : pvp ? 0 : ctx.side === 2 ? 1 : 0, ai = 1 - human;
    const OL = ctx.online && ctx.online.board ? ctx.online : null, esc = x => String(x == null ? '' : x).replace(/[&<>\"']/g, c => '&#' + c.charCodeAt(0) + ';');   // online: the full game's record (atlas/olboard.js) — the opponent's moves come from it
    let olIn = false, olN = 0;
    const pname = s => s ? t('bv.second') : t('bv.first');

    /* ---------- the portal's phone-landscape layout (#bv.pland, app.js LAND 'bar'): the full game's landscape page —
       the board straight from above under the bar, the names (with 先手 / 後手) above the stores, both store counts below
       them, the turn / capture message on the board's middle line (board/mancala/index.html .slabel · .turnlbl.mincho) ---------- */
    const bvEl = ctx.el.parentNode, isPL = () => !!(bvEl && bvEl.classList.contains('pland'));
    const ov = document.createElement('div'); ov.className = 'mcl';
    ov.innerHTML = '<span class="mcl-n" data-s="0"></span><span class="mcl-n" data-s="1"></span><span class="mcl-m"></span>';
    if (bvEl) bvEl.appendChild(ov);
    let plOn = null;
    function frame() {
      if (stopped) return;
      const pl = isPL(), rot = tall && !pl;   // (an upright phone's turned board is turned back while the phone is held sideways)
      if (pl !== plOn) {
        plOn = pl; ov.classList.toggle('on', pl);
        board.rotation.y = rot ? Math.PI : 0;
        labels.forEach((l, i) => { l.m.rotation.z = rot ? -Math.PI / 2 : 0; if (isStore(i)) l.m.position.z = pl ? 1.76 : ownerOf(i) === bottom0 ? 1.76 : -1.76; });
        if (T3.kick) T3.kick(400);
      }
      if (T3.fit) T3.fit(pl ? { w: G.W + 1.3, d: G.D + .9, y: TOP, pitch: 1.53 } : rot ? { w: 6.4, d: 13.4, y: TOP, pitch: 1.5, roll: true } : { w: 12.2, d: 5.8, y: TOP, pitch: 1.05 });
      placeOv();
    }
    function placeOv() {
      if (stopped || !plOn) return;
      const hr = bvEl.getBoundingClientRect(), P = (x, z) => { const q = T3.project(x, z, TOP); return [q.x - hr.left, q.y - hr.top]; };
      const [l0] = P(-G.W / 2, 0), [r0] = P(G.W / 2, 0), u = (r0 - l0) / G.W;   // px per board unit
      ov.style.setProperty('--u', u.toFixed(2) + 'px');
      ov.querySelectorAll('.mcl-n').forEach(e => { const s = +e.dataset.s, [x] = hollow(s ? 13 : 6), [px, py] = P(x, -G.D / 2 + .36); e.style.left = px + 'px'; e.style.top = py + 'px'; });
      const m = ov.querySelector('.mcl-m'), [mx, my] = P(0, 0); m.style.left = mx + 'px'; m.style.top = my + 'px';
    }
    const plIv = setInterval(placeOv, 400);   // (the camera eases into its framing after every layout change)
    const onPL = () => { frame(); setTimeout(frame, 350); };
    addEventListener('atlasland', onPL); addEventListener('resize', onPL);
    let b = new Int8Array(14); for (let i = 0; i < 6; i++) { b[i] = SEEDS; b[i + 7] = SEEDS; }
    if (PZ && PZ.spec && PZ.spec.b) b = Int8Array.from(PZ.spec.b);
    let side = 0, over = false, stopped = false, busy = false, worker = null, hintW = null, ply = 0, hist = [], aiJ = 0, hintJ = 0, tok = 0, hintPit = -1, msg = '';
    // 途中セーブ (atlas/app.js): the saved game — the pits, whose turn, the 待った steps (the rule and seeds are the saved size)
    const RS = !PZ && !OL && ctx.resume && Array.isArray(ctx.resume.b) && ctx.resume.b.length === 14 ? ctx.resume : null;
    if (RS) { b = Int8Array.from(RS.b); side = RS.side ? 1 : 0; ply = +RS.k || 1; hist = (RS.hist || []).filter(h => h && Array.isArray(h.b) && h.b.length === 14).map(h => ({ b: Int8Array.from(h.b), side: h.side ? 1 : 0 })); }
    const ix = s => s;   // HUD pill / clock: first player left (0), second right (1)
    const onTurn = () => { if (ctx.onTurn) ctx.onTurn(ix(side), { human: pvp || side === human, ply }); };

    let hover = -1;
    const legalNow = () => { try { return Array.from(MancalaEngine.legal(b, side, RULES)); } catch (e) { const o = []; for (let k = 0; k < 6; k++) if (b[(side ? 7 : 0) + k] > 0) o.push(k); return o; } };
    function showGlows() {
      const mine = !over && !busy && (pvp || side === human) && (!PZ || pzOn) && window.MancalaEngine, ok = mine ? legalNow() : [];
      for (let k = 0; k < 6; k++) {
        const i = (side ? 7 : 0) + k, g = glows[k];
        g.visible = !!(mine && ok.includes(k));
        if (g.visible) { const [x, z] = hollow(i); g.position.set(x, TOP - .005, z); g.scale.setScalar(i === hover ? 1.07 : 1); }
      }
      if (T3.kick) T3.kick(150);
    }
    function hideHint() { hintPit = -1; if (hintRing.visible) { hintRing.visible = false; if (T3.kick) T3.kick(150); } hintJ++; }

    /* ---------- the game ---------- */
    function hud(m) {
      if (m !== undefined) msg = m;
      const pill = c => `<span class="hs ${side === c && !over ? 'on' : ''}"><i class="dk ${c ? 'w' : 'b'}"></i>${pvp ? pname(c) : c === human ? L.you : OL ? esc(OL.names[c - 1]) : L.ai}<b>${b[c ? 13 : 6]}</b></span>`;
      ctx.hud(`${pill(0)}<span class="hm">${msg || ''}</span>${pill(1)}`);
      // the landscape layout's names and message (the full game's store labels: "AI 中級+ · 後手", "あなた · 先手")
      ov.querySelectorAll('.mcl-n').forEach(e => {
        const c = +e.dataset.s, me = pvp ? side === c && !over : c === human;
        e.textContent = pvp ? pname(c) : (c === human ? L.you : OL ? OL.names[c] : `${L.ai} ${(LV[lang] || LV.en)[lvOld(level)]}`) + ' · ' + pname(c);
        e.classList.toggle('me', me);
      });
      ov.querySelector('.mcl-m').textContent = msg || '';
    }
    function turnMsg() { return pvp ? X.turn.replace('{p}', pname(side)) : side === human ? L.turn : L.think; }
    async function play(k, mover, after) {   // mover sows pit k (0..5 from its first pit); after: instead of the next turn (puzzles / lessons)
      if (OL && !olIn && mover === human) OL.send(olN, k); olIn = false; olN++;
      if (!PZ && (pvp || mover === human)) hist.push({ b: Int8Array.from(b), side });   // 待った: back to before this move
      hideHint(); busy = true; hover = -1; showGlows(); ply++;
      const tr = MancalaEngine.trace(b, mover, k, RULES);
      msg = ''; hud();
      const my = ++tok;
      await K.animate(tr, b, () => my === tok && !stopped, { cap: n => { msg = X.cap + ' +' + n; hud(); }, extra: () => { msg = X.extra; hud(); } });
      if (stopped) return;
      b = Int8Array.from(tr.board); for (let i = 0; i < 14; i++) setCount(i, b[i]);
      over = tr.over; side = tr.over ? side : tr.next; busy = false;
      if (after) return after(tr);
      if (over) return end();
      next();
    }
    function next() {
      if (stopped || over) return;
      msg = turnMsg(); hud(); showGlows(); onTurn();
      if (!pvp && side === ai) { if (OL) olWait(); else aiMove(); }
    }
    /* ---------- online: the opponent's sowing from the record; a game picked up again: its moves at once ---------- */
    function olWait() {
      busy = true; showGlows(); hud(t('p.oppTurn')); const n = olN;
      OL.next(n).then(k => {
        if (stopped || over || olN !== n || k == null) return;
        if (!legalNow().includes(k)) { if (OL.onResync) OL.onResync(); return; }
        olIn = true; play(k, ai);
      });
    }
    function olLoad() {
      for (const k of OL.moves()) { const tr = MancalaEngine.trace(b, side, k, RULES); b = Int8Array.from(tr.board); olN++; if (tr.over) break; side = tr.next; }
      rebuild(); for (let i = 0; i < 14; i++) setCount(i, b[i]);
    }
    function aiMove() {
      busy = true; showGlows();
      if (!worker) worker = new Worker(BASE + 'engine.js?v=' + EV);
      const t0 = Date.now(), j = ++aiJ;
      worker.onmessage = e => {
        const m = e.data; if (m.type !== 'move' || m.id !== j || stopped || j !== aiJ || over) return;
        setTimeout(() => { if (stopped || j !== aiJ || over) return; if (m.move >= 0) play(m.move, ai); }, 0 /* AIの着手は即時（前の手のアニメは終わっている） */);
      };
      worker.postMessage({ type: 'move', id: j, b: Array.from(b), side: ai, rules: RULES, level: engLv(level) });
    }
    function end() {
      over = true; busy = false; hideHint(); showGlows(); if (ctx.onTurn) ctx.onTurn(-1);
      const s0 = b[6], s1 = b[13];
      if (pvp) {
        const wt = s0 === s1 ? '' : X.win.replace('{p}', pname(s0 > s1 ? 0 : 1));
        hud(wt || L.draw);
        return ctx.onEnd({ win: false, draw: s0 === s1, level, score: s0 + ' - ' + s1, pvp: true, winnerText: wt });
      }
      const me = human ? s1 : s0, op = human ? s0 : s1;
      hud(me > op ? L.win : me < op ? L.lose : L.draw);
      ctx.onEnd({ win: me > op, draw: me === op, level, score: me + ' - ' + op });
    }
    const canTap = () => !over && !busy && (pvp || side === human) && (!PZ || pzOn) && !!window.MancalaEngine;
    function onClick(e) {
      if (!canTap() || T3.wasDrag()) return;
      const i = pitAt(e); if (i < 0 || !b[i] || !legalNow().includes(i % 7)) return;   // (オワレ・アヨアヨ: an empty opponent must be fed)
      if (PZ) { const before = Int8Array.from(b), k = i % 7; pzOn = false; pzMark(null); play(k, side, tr => { if (PZ.moved) PZ.moved(k, Object.assign({ before, tr }, pzState())); }); return; }
      play(i % 7, side);
    }
    function onMove(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const i = canTap() ? pitAt(e) : -1, h = i >= 0 && b[i] && legalNow().includes(i % 7) ? i : -1;
      if (h !== hover) { hover = h; ctx.el.style.cursor = h >= 0 ? 'pointer' : ''; showGlows(); }
    }
    ctx.el.addEventListener('click', onClick); ctx.el.addEventListener('pointermove', onMove);
    const onPcs = e => { if (!stopped && e.detail && e.detail.id === 'mancala' && !busy) { rebuild(); showGlows(); } };   // (the board view's 駒 row during a game: the seeds change set)
    addEventListener('atlas-pieces', onPcs);
    rebuild(); hud(''); frame();
    loadEngine().then(() => { if (stopped) return; if (PZ) return pzLoad(PZ.spec, 1, { lock: PZ.lock }); if (OL) olLoad(); else if (RS) { rebuild(); for (let i = 0; i < 14; i++) setCount(i, b[i]); } setTimeout(next, 500); }).catch(() => hud('—'));
    // test hooks (Playwright): a hollow's screen position, the state
    window.Atlas3D.mancala._dbg = { olLegal: () => legalNow(), olCommit: k => { if (OL && !busy && !over && side === human) play(k, human); }, at: i => { const [x, z] = hollow(i); return T3.project(x, z, TOP); }, state: () => ({ moves: olN, b: Array.from(b), side, over, busy, human, pvp, hint: hintPit, hist: hist.length, gems: slots.map(l => l.length), labels: labels.map(l => l.n) }) };

    /* ---------- puzzle / lesson mode (ctx.pz, 2026-11-16): a position from the puzzles / lessons; the caller judges each move
       (ctx.pz.moved(k, info)) and plays the replies (api.pz.play). Marks: rings round pits ({ at: slot, cls: ok · ng · hl · cap · target })
       and small value labels over pits ({ at, label, best }). The solver: the game's worker ({ type: 'solve' }, board/mancala/app.js solveReq). ---------- */
    const pzG = new THREE.Group(); board.add(pzG);
    const PZC = { ok: 0xffc928, ng: 0xff3b30, hl: 0xffc928, cap: 0xff7ad0, target: 0x4aa8ff, '': 0xffffff };   // (the full game's colours: the answer in gold)
    function pzState() { return { b: Array.from(b), side, over, store: [b[6], b[13]] }; }
    function pzMark(list) {
      while (pzG.children.length) { const m = pzG.children.pop(); m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); }
      if (list) for (let e of list) {
        if (Array.isArray(e)) e = { at: e[0], cls: e[1] === 'ring' ? 'hl' : e[1] };   // ([slot, cls] pairs too)
        if (!e || !(e.at >= 0)) continue;
        const [x, z] = hollow(e.at), st = isStore(e.at);
        if (e.label != null) {   // a value over the pit (on the player's side of it)
          const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const c = cv.getContext('2d');
          c.fillStyle = e.best ? 'rgba(255,200,40,.95)' : 'rgba(20,24,32,.82)'; c.beginPath(); c.roundRect(4, 8, 120, 48, 22); c.fill();
          c.fillStyle = e.best ? '#3a2600' : String(e.label).startsWith('-') ? '#ff9b9b' : '#fff'; c.font = '700 34px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(e.label), 64, 33);
          const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding;
          const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .31), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false }));
          m.rotation.x = -Math.PI / 2; if (board.rotation.y) m.rotation.z = Math.PI; m.position.set(x, TOP + .06, z + (ownerOf(e.at) === bottom0 ? 1 : -1) * (G.PR + .3) * (board.rotation.y ? -1 : 1)); m.renderOrder = 6; pzG.add(m); continue;
        }
        const g = new THREE.TorusGeometry((st ? G.PR * 1.5 : G.PR) + .14, .05, 8, 44); g.rotateX(Math.PI / 2);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: PZC[e.cls] != null ? PZC[e.cls] : PZC[''], transparent: true, opacity: .95, toneMapped: false, depthWrite: false }));
        m.position.set(x, TOP + .03, z); if (st) m.scale.z = 2.2; m.renderOrder = 5; pzG.add(m);
      }
      if (T3.kick) T3.kick(300);
    }
    function pzLoad(spec, me, o) {
      PZ.spec = spec || PZ.spec; PZ.lock = !!(o && o.lock); tok++; aiJ++; hideHint(); pzMark(null);
      RULES = (PZ.spec && PZ.spec.rules) || 'kalah'; b = Int8Array.from(PZ.spec.b); side = PZ.spec.side || 0; over = false; busy = false; pzOn = false;
      rebuild(); msg = ''; hud(); showGlows(); if (o && o.marks) pzMark(o.marks);
      setTimeout(() => { if (stopped) return; pzWait(); if (PZ.ready) PZ.ready(); }, 200);
    }
    function pzWait() { busy = false; pzOn = !PZ.lock && !over; showGlows(); hud(); }
    const pzSolve = (bb, sd) => new Promise(res => {
      if (!pzW) pzW = new Worker(BASE + 'engine.js?v=' + EV);
      const id = ++pzJ; pzW.onmessage = e => { const m = e.data; if (m.id !== id) return; res(stopped || m.type === 'error' ? null : m.list || null); };
      pzW.onerror = () => { pzW = null; res(null); };
      pzW.postMessage({ type: 'solve', id, b: Array.from(bb || b), side: sd == null ? side : sd, rules: RULES, ms: 9000 });
    });
    const pzApi = {
      load: pzLoad, wait: pzWait, mark: pzMark, state: pzState, solve: pzSolve, engine: () => window.MancalaEngine, rules: () => RULES, moves: () => [],
      play: k => new Promise(res => { if (over || busy || !legalNow().includes(k)) return res(false); pzOn = false; pzMark(null); play(k, side, () => res(true)); }),
      msg: m => { msg = m || ''; hud(); },
    };

    /* ---------- 待った · 投了 · ヒント · time-out ---------- */
    const myTurn = () => canTap();
    function finish(loser, why) {
      if (over) return;
      over = true; busy = false; aiJ++; tok++; hideHint(); showGlows(); if (ctx.onTurn) ctx.onTurn(-1);
      const r = t(why === 'time' ? 'act.timeout' : 'act.resigned');
      if (pvp) { const wt = X.win.replace('{p}', pname(1 - loser)); hud(wt); return ctx.onEnd({ win: false, draw: false, level, score: t('act.pvpEnd', { p: pname(loser), r, w: wt }), pvp: true, winnerText: wt }); }
      hud(L.lose); ctx.onEnd({ win: false, draw: false, level, score: r });
    }
    const api = {
      human: pvp ? 0 : human, pz: PZ ? pzApi : null,
      canUndo: () => myTurn() && hist.length > 0,
      undo() {
        if (!api.canUndo()) return;
        const h = hist.pop(); aiJ++; tok++; hideHint();
        b = h.b; side = h.side; ply++;
        rebuild(); next();
      },
      canHint: () => myTurn(),
      hint() {
        if (!myTurn()) return Promise.resolve(false);
        const j = ++hintJ, me = side;
        return new Promise(res => {
          if (!hintW) hintW = new Worker(BASE + 'engine.js?v=' + EV);
          hintW.onmessage = e => {
            const m = e.data; if (m.type !== 'move' || m.id !== j) return;
            if (stopped || j !== hintJ || side !== me || over || busy) return res(true);
            if (!(m.move >= 0)) return res(false);
            hintPit = (me ? 7 : 0) + m.move; const [x, z] = hollow(hintPit); hintRing.position.set(x, TOP + .02, z); hintRing.visible = true;
            anim(560, k => { const s = 1 + Math.sin(k * Math.PI * 2) * .16 * (1 - k); hintRing.scale.set(s, s, s); });
            res(true);
          };
          hintW.postMessage({ type: 'move', id: j, b: Array.from(b), side: me, rules: RULES, level: 9 });
        });
      },
      canResign: () => !over,
      canSave: () => !over && ply > 0,   // 途中セーブ: the pits, whose turn, the 待った steps
      snap: () => over || PZ || OL || !ply ? null : { b: Array.from(b), side, k: ply, hist: hist.map(h => ({ b: Array.from(h.b), side: h.side })) },
      resign() { if (!over) finish(pvp ? side : human, 'resign'); },
      timeout(s) { if (!over) finish(s, 'time'); },
      stopInput() { over = true; busy = false; tok++; hideHint(); showGlows(); hud(); },   // (online: the record ended the game — a resignation, time)
      stop() {
        stopped = true; tok++; K.stop(); ov.remove(); clearInterval(plIv); removeEventListener('atlasland', onPL); removeEventListener('resize', onPL);
        ctx.el.removeEventListener('click', onClick); ctx.el.removeEventListener('pointermove', onMove); ctx.el.style.cursor = ''; removeEventListener('atlas-pieces', onPcs);
        if (worker) worker.terminate(); if (hintW) hintW.terminate(); if (pzW) pzW.terminate(); pzMark(null);
      },
    };
    return api;
  }

  // 天上 (2026-11-17, common rule: claude/game-conventions-addendum.md「天上レベル」): Lv.1–10 are the levels people play (steps
  // added between the old ones), the levels above are 天上 — the old top levels, beyond what people beat (no rewards). LVX: each
  // level → the engine's own level(s): [a] = that level, [a, b, p] = between a and b (each move the AI plays as b with chance p).
  const LVX = [[1], [2], [3], [4], [5], [6], [7], [8], [8, 9, 0.5], [9], [10]], LV_HUMAN = 10, LV_MIG = [1, 2, 3, 4, 5, 6, 7, 8, 10, 11];   // LV_MIG: an old level → the new one (saved settings)
  const engLv = n => { const s = LVX[(n | 0) - 1]; return !s ? n : s.length === 1 ? s[0] : Math.random() < s[2] ? s[1] : s[0]; };
  const lvOld = n => { const s = LVX[(n | 0) - 1]; return s ? s[0] : n; };
  const TENJO_W = {"ja": "天上", "en": "Celestial", "zh": "天上", "zh-TW": "天上", "ko": "천상", "es": "Celestial", "fr": "Céleste", "pt": "Celestial", "de": "Himmlisch", "hi": "दिव्य", "ar": "سماوي", "ru": "Небесный", "id": "Surgawi", "tr": "Semavi"};
  const tenjoName = (n, l) => (TENJO_W[l] || TENJO_W.en) + (/^(ja|zh|zh-TW)$/.test(l) ? 'ⅠⅡⅢⅣⅤⅥⅦⅧ'[n - LV_HUMAN - 1] : ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][n - LV_HUMAN - 1]);
  function levelInfo0(n, lang) {
    const a = LV[lang] || LV.en, d = LVD[lang] || LVD.en, w = WHO[lang] || WHO.en;
    return { name: a[n], desc: d[n], rating: 0, who: w[WG[n]] };
  }  function levelInfo(n, lang) {   // the levels people see → the engine's (LVX); 天上 above LV_HUMAN
    const x = Object.assign({}, levelInfo0(lvOld(n), lang)), mix = (LVX[n - 1] || []).length > 1; x.rating = x.rating;
    if (n > LV_HUMAN) x.name = tenjoName(n, lang); else if (x.name && /^Lv\.\d+$/.test(x.name)) x.name = 'Lv.' + n; else if (x.name && mix) { const a = x.name, b = levelInfo0(LVX[n - 1][1], lang).name; x.name = /\+$/.test(a) && b ? b + '−' : a + '+'; }
    return x;
  }

  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.mancala = { online: { lazy: 'olboard', board: true }, kindFirst: true, kit, levels: 11, reward: 10, land: 'bar', sides: true, modes: ['ai', 'pvp'], table: true, tableModes: ['ai', 'pvp'], clock: 'bg', sizes: [].concat(...RIDS.map(r => RSZ[r])), size0: codeOf('kalah', 4), rule, optInfo,
    sizeLabel: l => SEEDS_L[l] || SEEDS_L.en, sizeName: (z, l) => (SEEDS_N[l] || SEEDS_N.en).replace('{n}', seedsOf(z)), levelInfo, start };   // table: start() plays on the chabudai itself
})();
