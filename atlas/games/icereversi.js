/* =====================================================================
   カーリングリバーシ (Curling Reversi) on the portal — table play (3D only: the 2D page icereversi/ is the lab version).
   · Rules, physics and AI: ../icereversi/engine.js (window.ICE); the AI thinks in ../icereversi/worker.js; the words of the
     2D page (../icereversi/i18n.js, window.IR_I18N) are used for the messages, a few of the table's own below (TXT).
   · Board and discs: Table3D.MODELS.icereversi (atlas/models/icereversi.js), the boards of the 盤 row. The size select is the
     extra rule: 0 none, 1 the wall (a kerb round the board, the corner cells holes).
   · You: black (先手) or white (後手). Two players on one device: both flick from wherever they like (no turning the board).
   · Controls (as the 2D page): press anywhere — on the ice or round it — pull back away from where the disc should go and let
     go; the disc starts from the rim behind the press, along the line of the pull. Pressed on the water just round the ice:
     the disc is put there on the rim, slides along it, and a pull back from it flicks it. The pull's length is the strength.
   ===================================================================== */
(function () {
  'use strict';
  const TXT = {
    ja: { none: 'なし', how: 'はじき方', s1: '盤のどこかを押して、飛ばしたい向きと逆へ引っぱる', s2: '離すと、うしろのふちから石が滑り出す（長く引くほど強い）', s3: '止まったマスで相手の石を挟めば裏返る。水に落ちた石は消える', ok: 'はじめる', never: '次から表示しない', note: 'くわしいルールは「{r}」で', skip: 'タップで早送り', hint: 'おすすめ：この向きで、強さ {p}% くらい', pts: '{n}点', flick: '{n}手目' },
    en: { none: 'None', how: 'How to flick', s1: 'Press anywhere on the board and pull back, away from where the disc should go', s2: 'Let go: the disc slides out from the rim behind (the longer the pull, the harder)', s3: 'Where it stops it flips what it sandwiches. Discs in the water are gone', ok: 'Start', never: "Don't show again", note: 'Full rules: “{r}”', skip: 'Tap to speed up', hint: 'Try this line, about {p}% power', pts: '{n} pts', flick: 'Flick {n}' },
    zh: { none: '无', how: '弹法', s1: '按住棋盘任意处，朝想弹去的反方向拉', s2: '松开后，棋子从后方的边缘滑出（拉得越长越有力）', s3: '停下的格子若夹住对方棋子就翻面。掉进水里的棋子消失', ok: '开始', never: '下次不再显示', note: '详细规则见“{r}”', skip: '点击快进', hint: '建议：这个方向，力度约{p}%', pts: '{n}分', flick: '第{n}手' },
    'zh-TW': { none: '無', how: '彈法', s1: '按住棋盤任意處，朝想彈去的反方向拉', s2: '放開後，棋子從後方的邊緣滑出（拉得越長越有力）', s3: '停下的格子若夾住對方棋子就翻面。掉進水裡的棋子消失', ok: '開始', never: '下次不再顯示', note: '詳細規則見「{r}」', skip: '點一下快轉', hint: '建議：這個方向，力道約{p}%', pts: '{n}分', flick: '第{n}手' },
    ko: { none: '없음', how: '튕기는 법', s1: '판 아무 곳이나 누르고, 보내고 싶은 쪽의 반대로 당긴다', s2: '놓으면 뒤쪽 가장자리에서 돌이 미끄러져 나간다 (길게 당길수록 세게)', s3: '멈춘 칸에서 상대 돌을 끼우면 뒤집힌다. 물에 빠진 돌은 사라진다', ok: '시작', never: '다음부터 표시 안 함', note: '자세한 규칙은 「{r}」에서', skip: '탭하면 빨리 감기', hint: '추천: 이 방향, 세기 {p}% 정도', pts: '{n}점', flick: '{n}수째' },
    es: { none: 'Ninguna', how: 'Cómo lanzar', s1: 'Pulsa en cualquier parte del tablero y tira hacia atrás, al lado contrario de tu objetivo', s2: 'Suelta: la ficha sale desde el borde de detrás (cuanto más tiras, más fuerte)', s3: 'Donde se para voltea lo que encierra. Las fichas que caen al agua desaparecen', ok: 'Empezar', never: 'No volver a mostrar', note: 'Reglas completas: «{r}»', skip: 'Toca para acelerar', hint: 'Prueba esta línea, con un {p}% de fuerza', pts: '{n} pts', flick: 'Lanzamiento {n}' },
    fr: { none: 'Aucune', how: 'Comment pichenetter', s1: 'Appuie n’importe où sur le plateau et tire en arrière, à l’opposé de ta cible', s2: 'Lâche : le pion part du bord derrière (plus tu tires, plus c’est fort)', s3: 'Là où il s’arrête, il retourne ce qu’il encadre. Les pions tombés à l’eau disparaissent', ok: 'Commencer', never: 'Ne plus afficher', note: 'Règles complètes : « {r} »', skip: 'Touche pour accélérer', hint: 'Essaie cette ligne, environ {p} % de puissance', pts: '{n} pts', flick: 'Tir {n}' },
    pt: { none: 'Nenhuma', how: 'Como lançar', s1: 'Pressione em qualquer lugar do tabuleiro e puxe para trás, ao contrário do alvo', s2: 'Solte: a peça sai da borda de trás (quanto mais puxar, mais forte)', s3: 'Onde ela para, vira o que cercar. Peças que caem na água somem', ok: 'Começar', never: 'Não mostrar de novo', note: 'Regras completas: “{r}”', skip: 'Toque para acelerar', hint: 'Tente esta linha, com uns {p}% de força', pts: '{n} pts', flick: 'Lance {n}' },
    de: { none: 'Keine', how: 'So schnippst du', s1: 'Drück irgendwo aufs Brett und zieh zurück, weg vom Ziel', s2: 'Loslassen: der Stein gleitet vom Rand dahinter los (je länger der Zug, desto stärker)', s3: 'Wo er stoppt, dreht er Eingeschlossenes um. Steine im Wasser sind weg', ok: 'Los', never: 'Nicht mehr zeigen', note: 'Alle Regeln: „{r}“', skip: 'Tippen zum Vorspulen', hint: 'Versuch diese Linie, etwa {p} % Kraft', pts: '{n} P.', flick: 'Schnipp {n}' },
    ru: { none: 'Нет', how: 'Как щёлкать', s1: 'Нажми в любом месте доски и оттяни назад, прочь от цели', s2: 'Отпусти: фишка выскользнет с края позади (чем длиннее оттяжка, тем сильнее)', s3: 'Где она остановится, там переворачивает зажатые фишки. Упавшие в воду исчезают', ok: 'Начать', never: 'Больше не показывать', note: 'Все правила: «{r}»', skip: 'Нажми, чтобы ускорить', hint: 'Попробуй так, сила около {p}%', pts: '{n} оч.', flick: 'Щелчок {n}' },
    tr: { none: 'Yok', how: 'Nasıl fiskelenir', s1: 'Tahtada herhangi bir yere bas ve hedefin tersine doğru geri çek', s2: 'Bırak: taş arkadaki kenardan kayarak çıkar (ne kadar çekersen o kadar güçlü)', s3: 'Durduğu yerde sıkıştırdığını çevirir. Suya düşen taşlar yok olur', ok: 'Başla', never: 'Bir daha gösterme', note: 'Tüm kurallar: “{r}”', skip: 'Hızlandırmak için dokun', hint: 'Bu çizgiyi dene, yaklaşık %{p} güç', pts: '{n} puan', flick: '{n}. atış' },
    id: { none: 'Tidak ada', how: 'Cara menyentil', s1: 'Tekan di mana saja di papan lalu tarik ke belakang, berlawanan dengan sasaran', s2: 'Lepaskan: keping meluncur dari tepi di belakang (makin panjang tarikan, makin kuat)', s3: 'Di tempat berhenti, ia membalik yang diapitnya. Keping yang jatuh ke air hilang', ok: 'Mulai', never: 'Jangan tampilkan lagi', note: 'Aturan lengkap: “{r}”', skip: 'Ketuk untuk mempercepat', hint: 'Coba garis ini, tenaga sekitar {p}%', pts: '{n} poin', flick: 'Sentilan {n}' },
    hi: { none: 'कोई नहीं', how: 'कैसे मारें', s1: 'बोर्ड पर कहीं भी दबाओ और लक्ष्य से उलटी ओर पीछे खींचो', s2: 'छोड़ो: गोटी पीछे के किनारे से फिसलकर निकलेगी (जितना लंबा खींचो, उतना ज़ोर)', s3: 'जहाँ रुके, वहाँ घेरी गई गोटियाँ पलटती हैं। पानी में गिरी गोटियाँ खो जाती हैं', ok: 'शुरू करें', never: 'फिर न दिखाएँ', note: 'पूरे नियम: “{r}”', skip: 'तेज़ करने के लिए छुओ', hint: 'यह रेखा आज़माओ, लगभग {p}% ताक़त', pts: '{n} अंक', flick: 'चाल {n}' },
    ar: { none: 'لا شيء', how: 'كيف تنقر', s1: 'اضغط في أي مكان على اللوح واسحب للخلف عكس الهدف', s2: 'أفلت: ينزلق القرص من الحافة خلفك (كلما طال السحب زادت القوة)', s3: 'حيث يتوقف يقلب ما يحاصره. الأقراص التي تسقط في الماء تختفي', ok: 'ابدأ', never: 'لا تعرض مرة أخرى', note: 'القواعد كاملة: «{r}»', skip: 'المس للتسريع', hint: 'جرّب هذا الخط بقوة نحو {p}%', pts: '{n} نقطة', flick: 'النقرة {n}' },
  };
  const LVD = {
    ja: ['入門：狙いが大きくぶれる', '初級：空いたマスに止めて挟む', '中級：相手の石を落とし、中心を取る', '上級：力加減が正確で、守りも考える'],
    en: ['Beginner: a shaky aim', 'Novice: stops on a free cell to sandwich', 'Intermediate: knocks discs off, takes the middle', 'Expert: precise strength, thinks of defence'],
    zh: ['入门：瞄得很飘', '初级：停在空格夹子', '中级：把对方棋子撞下水，抢中心', '高级：力度精准，也会防守'], 'zh-TW': ['入門：瞄得很飄', '初級：停在空格夾子', '中級：把對方棋子撞下水，搶中心', '高級：力道精準，也會防守'],
    ko: ['입문: 조준이 크게 흔들린다', '초급: 빈칸에 멈춰 끼운다', '중급: 상대 돌을 떨어뜨리고 중앙을 잡는다', '상급: 힘 조절이 정확하고 수비도 생각한다'],
    es: ['Inicial: puntería temblorosa', 'Principiante: para en una casilla libre para encerrar', 'Intermedio: tira fichas al agua, toma el centro', 'Experto: fuerza precisa, piensa en defender'],
    fr: ['Débutant : visée hésitante', 'Novice : s’arrête sur une case libre pour encadrer', 'Intermédiaire : fait tomber des pions, prend le centre', 'Expert : force précise, pense à défendre'],
    pt: ['Iniciante: mira trêmula', 'Básico: para numa casa livre para cercar', 'Intermediário: derruba peças, toma o centro', 'Especialista: força precisa, pensa na defesa'],
    de: ['Einsteiger: zielt wackelig', 'Anfänger: stoppt auf freiem Feld zum Einschließen', 'Mittel: stößt Steine ins Wasser, nimmt die Mitte', 'Experte: genaue Kraft, denkt an Deckung'],
    ru: ['Начальный: дрожащий прицел', 'Новичок: останавливается на свободной клетке, чтобы зажать', 'Средний: сбивает фишки в воду, занимает центр', 'Эксперт: точная сила, думает о защите'],
    tr: ['Başlangıç: titrek nişan', 'Acemi: boş kareye durup sıkıştırır', 'Orta: taşları suya düşürür, ortayı alır', 'Uzman: güç ayarı kesin, savunmayı düşünür'],
    id: ['Pemula: bidikan goyah', 'Dasar: berhenti di petak kosong untuk mengapit', 'Menengah: menjatuhkan keping, merebut tengah', 'Ahli: tenaga tepat, memikirkan pertahanan'],
    hi: ['शुरुआती: निशाना डगमग', 'नौसिखिया: खाली खाने पर रुककर घेरता है', 'मध्यम: गोटियाँ पानी में गिराता है, बीच लेता है', 'विशेषज्ञ: सटीक ताक़त, बचाव भी सोचता है'],
    ar: ['مبتدئ: تصويب مرتجف', 'مبتدئ: يتوقف في خانة فارغة ليحاصر', 'متوسط: يُسقط الأقراص في الماء ويأخذ الوسط', 'خبير: قوة دقيقة ويفكر في الدفاع'],
  };
  const WHO = {
    ja: ['はじめて', 'ルールを覚えた人', '慣れた人', '強い人'], en: ['First game', 'Knows the rules', 'Regular player', 'Strong player'], zh: ['第一次玩', '刚学会规则', '熟练玩家', '强手'], 'zh-TW': ['第一次玩', '懂規則', '常玩的人', '高手'],
    ko: ['처음', '규칙을 익힌 사람', '익숙한 사람', '강한 사람'], es: ['Primera partida', 'Conoce las reglas', 'Jugador habitual', 'Jugador fuerte'], fr: ['Première partie', 'Connaît les règles', 'Joueur régulier', 'Joueur fort'],
    pt: ['Primeira partida', 'Conhece as regras', 'Jogador habitual', 'Jogador forte'], de: ['Erste Partie', 'Kennt die Regeln', 'Geübter Spieler', 'Starker Spieler'], ru: ['Первая игра', 'Знает правила', 'Постоянный игрок', 'Сильный игрок'],
    tr: ['İlk oyun', 'Kuralları biliyor', 'Düzenli oyuncu', 'Güçlü oyuncu'], id: ['Permainan pertama', 'Tahu aturannya', 'Pemain rutin', 'Pemain kuat'], hi: ['पहला खेल', 'नियम जानता है', 'नियमित खिलाड़ी', 'मज़बूत खिलाड़ी'], ar: ['أول مباراة', 'يعرف القواعد', 'لاعب معتاد', 'لاعب قوي'],
  };
  const IR = l => (window.IR_I18N && (IR_I18N[l] || IR_I18N.en)) || {};
  const irt = (l, k, o) => { let s = IR(l)[k]; if (s == null) s = (window.IR_I18N && IR_I18N.en[k]) || k; if (Array.isArray(s)) return s; if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };
  function levelInfo(n, lang) { const b = n <= 2 ? 0 : n <= 5 ? 1 : n <= 8 ? 2 : 3; return { name: 'Lv.' + n, desc: (LVD[lang] || LVD.en)[b], who: (WHO[lang] || WHO.en)[b] }; }
  const SIZES = [0, 1];
  const sizeName = (z, l) => z === 1 ? irt(l, 'ru.wall') : (TXT[l] || TXT.en).none;
  const sizeLabel = l => irt(l, 'ng.rules');
  const mousey = () => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } };

  /* ---------- the sounds (the 2D page's, on the portal's audio context; off with the portal's 効果音 switch) ---------- */
  const SND = (() => {
    let noise = null, sl = null;
    const ac = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {} try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); if (!noise) { const n = C.sampleRate; noise = C.createBuffer(1, n, n); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } return C; } catch (e) { return null; } };
    function burst(f, q, g, dur, type) { const c = ac(); if (!c) return; const s = c.createBufferSource(); s.buffer = noise; const bp = c.createBiquadFilter(); bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const gn = c.createGain(), t0 = c.currentTime; gn.gain.setValueAtTime(g, t0); gn.gain.exponentialRampToValueAtTime(.0001, t0 + dur); s.connect(bp); bp.connect(gn); gn.connect(c.destination); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .02); }
    function tone(f, g, dur, type, f2) { const c = ac(); if (!c) return; const o = c.createOscillator(); o.type = type || 'sine'; const t0 = c.currentTime; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur); const gn = c.createGain(); gn.gain.setValueAtTime(.0001, t0); gn.gain.exponentialRampToValueAtTime(g, t0 + .008); gn.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(gn); gn.connect(c.destination); o.start(t0); o.stop(t0 + dur + .02); }
    return {
      slide(v) {   // the hiss of the disc on the ice, with its speed (cells / s)
        const c = v > .05 ? ac() : (sl ? window.__atlasAC : null); if (!c) return;
        if (!sl) { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = .7; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; const g = c.createGain(); g.gain.value = 0; s.connect(bp); bp.connect(lp); lp.connect(g); g.connect(c.destination); s.start(); sl = { s, g, bp }; }
        const k = Math.min(1, v / 30); sl.g.gain.setTargetAtTime(v > .05 ? .02 + .07 * k : 0, c.currentTime, .03); sl.bp.frequency.setTargetAtTime(1600 + 2400 * k, c.currentTime, .05);
      },
      stop() { if (sl) { try { sl.s.stop(); } catch (e) {} sl = null; } },
      flick() { burst(2400, 1.2, .25, .04); tone(900, .05, .05, 'triangle', 300); },
      wall(v) { const k = Math.min(1, v / 30); burst(900, 2, .3 * k + .05, .09); tone(330, .12 * k + .02, .09, 'triangle', 240); },
      disc(v) { const k = Math.min(1, v / 30); burst(3200, 3, .35 * k + .05, .07); tone(1250, .1 * k + .02, .06, 'triangle'); },
      fall() { tone(260, .16, .22, 'sine', 90); setTimeout(() => burst(1400, .9, .14, .22, 'lowpass'), 60); },
      place() { burst(1900, 2.5, .22, .06); tone(520, .1, .09, 'sine', 380); },
      flip(d, w) { burst(2600 + (d % 3) * 300 + Math.min(4, w || 0) * 260, 4, .12, .045); if (w) tone(880 * 2 ** (Math.min(5, w) / 6), .035, .09, 'triangle'); },
      good() { [659.25, 987.77].forEach((f, i) => setTimeout(() => tone(f, .07, .4, 'triangle'), i * 90)); },
      bad() { tone(220, .09, .3, 'triangle', 160); },
      end(win) { const n = win ? [523, 659, 784, 1046] : [392, 330, 262]; n.forEach((f, i) => setTimeout(() => tone(f, .09, .35, 'triangle'), i * 120)); },
    };
  })();

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, t = ctx.t, E = window.ICE, lang = ctx.lang, L = TXT[lang] || TXT.en;
    const tx = (k, o) => { let s = L[k] != null ? L[k] : (TXT.en[k] != null ? TXT.en[k] : k); if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };
    const it = (k, o) => irt(lang, k, o), plain = s => String(s).replace(/<[^>]*>/g, '');
    const pvp = ctx.mode === 'pvp', level = Math.max(1, Math.min(E.LV_MAX, +ctx.level || 3));
    const wall = +ctx.size === 1, rules = { house: true, wall, chain: false };
    const youC = (+ctx.side || 1) === 2 ? 2 : 1;   // your colour (1 black flicks first)
    const tour = ctx.tour || null;   // the rules course (atlas/rules/icereversi.js) drives the board: see api.tour
    let look = T3.BOARDS && T3.BOARDS.icereversi ? T3.BOARDS.icereversi.get() : 'rink';
    const board = T3.MODELS.icereversi(true, look, { wall }); T3.show('icereversi', board);
    const U = board.userData, Y = U.top, K = U.K, S = U.S, N = E.N;
    const VK = 'atlas-icereversi-view';
    let topView = false; try { topView = localStorage.getItem(VK) === 'top'; } catch (e) {}
    const baseFit = () => { const port = innerHeight > innerWidth * 1.1, pitch = topView ? 1.5 : 1.02; return port ? { w: S + 1.1, d: S + 1.1, y: Y, pitch } : { w: S + 2.4, d: S + 2.2, y: Y, pitch }; };
    if (T3.fit) T3.fit(baseFit());
    const onResize = () => { if (T3.fit) T3.fit(baseFit()); };
    addEventListener('resize', onResize);
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };

    /* ---------- the game ---------- */
    let acts = [], G = E.replay(acts, rules), over = false, stopped = false, busy = false, tok = 0, msg = '', speedUp = 1, phase = 'wait', told = false;
    const hist = [], timers = [];
    const later = (f, ms) => { const my = tok; timers.push(setTimeout(() => { if (!stopped && my === tok) f(); }, ms)); };
    const human = p => pvp || p === youC;
    const cname = c => it(c === 1 ? 'black' : 'white');
    const nameOf = p => pvp ? cname(p) : p === youC ? t('p.you') : t('p.ai');

    /* ---------- the discs: one group per cell (pcs[cell]), the one in hand ---------- */
    let pcs = new Array(64).fill(null), hand = null;
    const wx = (x, y) => U.xz(x, y);
    function put(g, x, y, h) { const [a, b] = wx(x, y); g.position.set(a, Y + (h || 0), b); }
    function setColour(g, c) { g.userData.c = c; g.userData.disc.rotation.x = c === 1 ? Math.PI : 0; }
    function mk(c) { const g = U.piece(c); board.add(g); return g; }
    function drop(g) { if (g) board.remove(g); }
    function syncAll() {
      const b = G.board;
      for (let q = 0; q < 64; q++) {
        let g = pcs[q];
        if (!b[q]) { if (g) { drop(g); pcs[q] = null; } continue; }
        if (!g) g = pcs[q] = mk(b[q]);
        setColour(g, b[q]); g.rotation.set(0, 0, 0); g.userData.shadow.visible = true; put(g, E.cellX(q), E.cellY(q));
      }
      kick(200);
    }
    function newHand(p) { drop(hand); hand = mk(p); hand.visible = false; return hand; }
    // the height of a disc at (x, y) in cells: on the kerb (the wall rule) while its centre is outside the ice
    const hAt = (x, y) => { if (!wall) return 0; const out = Math.max(-x, x - N, -y, y - N); if (out <= 0) return 0; const k = Math.min(1, out / E.R); return U.KH * k * k * (3 - 2 * k); };

    /* ---------- the guides ---------- */
    const gd = new TH.Group(); board.add(gd);
    const basic = (c, o) => new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false });
    const MAT = { arrow: basic(0xffffff, .95), shade: basic(0x001428, .35), path: basic(0xffffff, .8), hint: basic(0xffd65c, .95), band: basic(0xffffff, .9), knob: basic(0xffffff, .95), target: basic(0xffd84a, .9), ghost: basic(0xffffff, .3), splash: basic(0xffffff, .7), rimLit: basic(0x9fe3ff, .22) };
    const GEO = { bar: new TH.BoxGeometry(1, .004, 1), head: (() => { const s = new TH.Shape(); s.moveTo(0, 0); s.lineTo(-1, .62); s.lineTo(-1, -.62); s.closePath(); const q = new TH.ShapeGeometry(s); q.rotateX(-Math.PI / 2); return q; })(),
      dot: (() => { const q = new TH.CircleGeometry(1, 20); q.rotateX(-Math.PI / 2); return q; })(), ring: (() => { const q = new TH.RingGeometry(.82, 1, 32); q.rotateX(-Math.PI / 2); return q; })() };
    const own = new Set();
    function clearGuides() { while (gd.children.length) { const c = gd.children[0]; gd.remove(c); if (own.has(c.material)) { c.material.dispose(); own.delete(c.material); } } kick(100); }
    function bar(x0, y0, x1, y1, wid, mat, lift) {
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy); if (len < .02) return null;
      const m = new TH.Mesh(GEO.bar, mat), [a, b] = wx((x0 + x1) / 2, (y0 + y1) / 2);
      m.position.set(a, Y + (lift || .02) + Math.max(hAt(x0, y0), hAt(x1, y1)), b); m.scale.set(len * K, 1, wid * K); m.rotation.y = -Math.atan2(dy, dx); m.renderOrder = 6; gd.add(m); return m;
    }
    function dots(x0, y0, x1, y1, mat) { const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.floor(len / .26)); for (let i = 0; i < n; i++) { const a = (i + .1) / n, b = (i + .55) / n; bar(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, .055, mat, .015); } }
    function disc(geo, x, y, r, mat, lift) { const m = new TH.Mesh(geo, mat), [a, b] = wx(x, y); m.position.set(a, Y + (lift || .012) + hAt(x, y), b); m.scale.setScalar(r * K); m.renderOrder = 6; gd.add(m); return m; }
    const heat = p => { const c = new TH.Color(); c.setHSL(.55 - .55 * Math.max(0, Math.min(1, p)), .95, .56); return c; };
    // distance along (dx, dy) from (x0, y0) to the first edge / wall or disc it would touch (the 2D page's ray)
    function ray(b, x0, y0, dx, dy) {
      const R = E.R, w = wall ? R : 0; let best = 30;
      const edge = (p, d) => d > 1e-9 ? (N - w - p) / d : d < -1e-9 ? (w - p) / d : Infinity;
      best = Math.min(best, edge(x0, dx), edge(y0, dy));
      for (let i = 0; i < 64; i++) { if (!b[i]) continue; const ex = E.cellX(i) - x0, ey = E.cellY(i) - y0, pr = ex * dx + ey * dy; if (pr <= 0) continue; const d2 = ex * ex + ey * ey - pr * pr, rr = 4 * R * R; if (d2 >= rr) continue; const s = pr - Math.sqrt(rr - d2); if (s > 0 && s < best) best = s; }
      return Math.max(R, best);
    }
    let aim = null;   // { s, t, a, p, from:[x,y], to:[x,y], hint, ai }
    let targets = !tour, tourHl = [];
    function showGuides() {
      clearGuides();
      if (stopped || over) return;
      const myTurn = phase === 'place' && G.turn && human(G.turn);
      // where your disc would flip something: small gold dots (as the 2D page's)
      if (myTurn && targets && !aim) for (let q = 0; q < 64; q++) if (!G.board[q] && !(wall && E.HOLE[q]) && E.flipsAt(G.board, q, G.turn).length) disc(GEO.dot, E.cellX(q), E.cellY(q), tour ? .17 : .1, MAT.target, .006);
      if (tourHl.length && !aim) tourHl.forEach(q => { disc(GEO.ring, E.cellX(q), E.cellY(q), .5, MAT.target, .02); });
      if (hover && myTurn && !aim) { const [sx, sy] = E.startOf(hover, rules); disc(GEO.dot, sx, sy, E.R, MAT.ghost, .02); }
      if (aim) {
        const [x0, y0] = E.startOf(aim, rules), [dx, dy] = E.dirOf(aim), p = Math.max(0, Math.min(1, aim.p));
        if (aim.guide !== false) { const Lr = ray(G.board, x0, y0, dx, dy); dots(x0 + dx * E.R, y0 + dy * E.R, x0 + dx * Lr, y0 + dy * Lr, aim.hint ? MAT.hint : MAT.path); disc(GEO.ring, x0 + dx * Lr, y0 + dy * Lr, .16, aim.hint ? MAT.hint : MAT.path, .016); }
        if (aim.from && aim.to) {   // the pull: a band from where it started to the pointer, a knob at the pointer
          const [ax, ay] = aim.from, [bx, by] = aim.to; MAT.band.color.copy(heat(p)); MAT.knob.color.copy(heat(p));
          bar(ax, ay, bx, by, .06, MAT.band, .03); disc(GEO.dot, bx, by, .13, MAT.knob, .032); disc(GEO.dot, ax, ay, .06, MAT.knob, .032);
        }
        // the arrow from the disc: 0.7 … 3.4 cells long with the strength, cool → hot
        const len = .7 + 2.7 * p, hx = x0 + dx * (E.R + len), hy = y0 + dy * (E.R + len), col = aim.hint ? new TH.Color(0xffd65c) : heat(p);
        MAT.arrow.color.copy(col);
        const hs = .34 + .1 * p, w = .13 + .06 * p;
        bar(x0 + dx * E.R * 1.05, y0 + dy * E.R * 1.05, hx - dx * hs * .8, hy - dy * hs * .8, w + .06, MAT.shade, .036);
        bar(x0 + dx * E.R * 1.05, y0 + dy * E.R * 1.05, hx - dx * hs * .8, hy - dy * hs * .8, w, MAT.arrow, .04);
        const hd = new TH.Mesh(GEO.head, MAT.arrow), [a, b] = wx(hx, hy); hd.position.set(a, Y + .042 + hAt(hx, hy), b); hd.scale.setScalar(hs * K); hd.rotation.y = -Math.atan2(dy, dx); hd.renderOrder = 7; gd.add(hd);
      }
      kick(120);
    }

    /* ---------- HUD (the crokinole look: pills, a toast, the how-to card) ---------- */
    const css = document.createElement('style');
    css.textContent = '.hud .irp{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;font-weight:800;font-size:13px;opacity:.62;white-space:nowrap}.hud .irp.on{opacity:1;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.15)}.hud .irp i{width:15px;height:15px;border-radius:50%;display:inline-block;flex:none;box-shadow:inset 0 0 0 1.5px rgba(0,0,0,.35)}.hud .irp b{font-size:15px}.hud .irp small{font-weight:700;opacity:.75}.hud .irm{display:flex;flex-direction:column;align-items:center;min-width:0;font-weight:800;font-size:13px;line-height:1.25;max-width:44vw;text-align:center}.hud .irm small{font-size:11px;font-weight:700;opacity:.7;white-space:nowrap}.hud .irm span{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.hud .irm .pend{color:#c8891a}.hud .irp.nr{gap:5px;padding:3px 8px}.hud .irp.nr .pc{display:flex;flex-direction:column;align-items:flex-start;line-height:1.1}.hud .irp.nr .pc b{font-size:14px}.hud .irp.nr .pc small{font-size:10px}.hud .irp.nr .nm{max-width:4.5em;overflow:hidden;text-overflow:ellipsis}'
      + '.irtoast{position:fixed;left:50%;top:calc(76px + var(--sat,env(safe-area-inset-top)));transform:translateX(-50%);z-index:90;width:max-content;max-width:min(92vw,560px);padding:11px 22px;border-radius:22px;background:#fff;color:#1d2133;font-weight:900;font-size:16px;box-shadow:0 0 0 3px #2f86c8,0 10px 26px rgba(0,0,0,.4);pointer-events:none;text-align:center;line-height:1.45;white-space:pre-line}.irtoast.good{color:#12684a;box-shadow:0 0 0 3px #1f7a55,0 10px 26px rgba(0,0,0,.4)}.irtoast.bad{color:#a8323a;box-shadow:0 0 0 3px #a8323a,0 10px 26px rgba(0,0,0,.4)}'
      + '.irpow{position:fixed;z-index:6;pointer-events:none;padding:4px 10px;border-radius:99px;background:rgba(20,22,34,.82);color:#fff;font-weight:900;font-size:14px;transform:translate(-50%,-160%);white-space:nowrap}'
      + '.irhow{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;background:rgba(10,12,22,.55);padding:16px}.irhow-c{background:#fff;color:#1d2133;border-radius:24px;box-shadow:0 0 0 4px #2f86c8,0 18px 50px rgba(0,0,0,.45);padding:22px 22px 18px;width:min(440px,100%);max-height:100%;overflow:auto}.irhow h2{margin:0 0 14px;font-size:24px;font-weight:900;text-align:center;color:#2f86c8}.irhow ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}.irhow li{display:flex;align-items:center;gap:12px;font-size:17px;font-weight:800;line-height:1.35}.irhow li i{flex:none;width:30px;height:30px;border-radius:50%;background:#2f86c8;color:#fff;font-style:normal;display:flex;align-items:center;justify-content:center;font-size:16px}.irhow li svg{flex:none;width:64px;height:64px;border-radius:14px;background:#e9f4fb}.irhow label{display:flex;align-items:center;gap:8px;margin:16px 0 4px;font-size:14px;font-weight:700;color:#556}.irhow p.n{margin:4px 0 12px;font-size:13px;color:#667}.irhow button{display:block;width:100%;padding:13px;border:0;border-radius:99px;background:#2f86c8;color:#fff;font-size:18px;font-weight:900;cursor:pointer}'
      + '.irflip{position:fixed;right:calc(12px + var(--sar,env(safe-area-inset-right)));bottom:calc(150px + var(--sab,env(safe-area-inset-bottom)));z-index:20;width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.94);color:#1d2133;box-shadow:0 3px 10px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}.irflip svg{width:24px;height:24px}.irflip.irview{bottom:calc(204px + var(--sab,env(safe-area-inset-bottom)))}';
    document.head.appendChild(css);
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const HK = 'atlas-icereversi-howto';
    const howtoOn = () => { try { return localStorage.getItem(HK) !== 'off'; } catch (e) { return true; } };
    let cardEl = null;
    // the three pictures: the pull, the slide from the rim, the sandwich
    const PICS = [
      '<svg viewBox="0 0 64 64"><rect x="10" y="10" width="44" height="44" rx="3" fill="#fff" stroke="#9cc6e0" stroke-width="2"/><circle cx="32" cy="30" r="4" fill="#2f86c8"/><path d="M32 30 L44 50" stroke="#e8553a" stroke-width="3.5" stroke-linecap="round"/><circle cx="44" cy="50" r="5" fill="#e8553a"/><path d="M32 30 L22 13" stroke="#2f86c8" stroke-width="2.5" stroke-dasharray="3 3"/></svg>',
      '<svg viewBox="0 0 64 64"><rect x="10" y="6" width="44" height="40" rx="3" fill="#fff" stroke="#9cc6e0" stroke-width="2"/><circle cx="32" cy="50" r="6" fill="#1b1c1f"/><path d="M32 42 L32 16" stroke="#2f86c8" stroke-width="4" stroke-linecap="round"/><path d="M25 22 L32 13 L39 22" fill="none" stroke="#2f86c8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      '<svg viewBox="0 0 64 64"><rect x="4" y="22" width="56" height="20" rx="3" fill="#fff" stroke="#9cc6e0" stroke-width="2"/><circle cx="14" cy="32" r="7" fill="#1b1c1f"/><circle cx="32" cy="32" r="7" fill="#1b1c1f" stroke="#ffd84a" stroke-width="2.5"/><circle cx="50" cy="32" r="7" fill="#1b1c1f"/><path d="M28 14 q4-6 8 0" fill="none" stroke="#e8553a" stroke-width="2.5"/><path d="M36 14 l-1.5 4 l4-1" fill="none" stroke="#e8553a" stroke-width="2.5"/></svg>',
    ];
    function howtoCard(done) {
      const d = document.createElement('div'); d.className = 'irhow'; d.dir = lang === 'ar' ? 'rtl' : 'ltr';
      d.innerHTML = `<div class="irhow-c" role="dialog" aria-modal="true"><h2>${esc(tx('how'))}</h2><ol>${['s1', 's2', 's3'].map((k, i) => `<li><i>${i + 1}</i>${PICS[i]}<span>${esc(tx(k))}</span></li>`).join('')}</ol><label><input type="checkbox"> ${esc(tx('never'))}</label><p class="n">${esc(tx('note', { r: t('bv.rules') }))}</p><button type="button">${esc(tx('ok'))}</button></div>`;
      const close = () => { if (d.querySelector('input').checked) { try { localStorage.setItem(HK, 'off'); } catch (e) {} } d.remove(); cardEl = null; done && done(); };
      d.querySelector('button').onclick = close;
      ['pointerdown', 'pointermove', 'pointerup'].forEach(k => d.addEventListener(k, e => e.stopPropagation()));
      document.body.appendChild(d); cardEl = d;
    }
    let toastEl = null, toastT = 0;
    function toast(m, kind, ms) { if (toastEl) toastEl.remove(); clearTimeout(toastT); if (!m || stopped) return; toastEl = document.createElement('div'); toastEl.className = 'irtoast' + (kind ? ' ' + kind : ''); toastEl.dir = lang === 'ar' ? 'rtl' : 'ltr'; toastEl.textContent = m; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, ms || Math.max(1700, m.length * 70)); }
    const powEl = document.createElement('div'); powEl.className = 'irpow'; powEl.hidden = true; document.body.appendChild(powEl);
    function hud() {
      if (stopped || !ctx.hud) return;
      const pt = E.points(G.board, rules), turn = over ? 0 : G.turn;
      const narrow = innerWidth <= 560;   // (phones: the stock under the points, the pills narrower — the middle line keeps room)
      const pill = p => `<span class="irp ${turn === p ? 'on' : ''}${narrow ? ' nr' : ''}"><i style="background:${U.dot(p)}" title="${esc(nameOf(p))}"></i>${narrow ? '' : `<span class="nm">${esc(nameOf(p))}</span>`}${narrow ? `<span class="pc"><b>${esc(tx('pts', { n: pt[p - 1] }))}</b><small>${esc(it('stock', { n: G.left[p] }))}</small></span>` : `<b>${esc(tx('pts', { n: pt[p - 1] }))}</b><small>${esc(it('stock', { n: G.left[p] }))}</small>`}</span>`;
      const pend = !over && G.turn && E.pendingOf(G.board, G.n);
      const sub = `<small>${esc(tx('flick', { n: Math.min(2 * E.STOCK, G.n + (over ? 0 : 1)) }))} / ${2 * E.STOCK}${wall ? ' · ' + esc(it('ru.wall')) : ''}</small>`;
      const line = pend ? `<span class="pend">${esc(plain(it('pr.pend', { c: cname(pend), o: cname(3 - pend) })))}</span>` : `<span>${esc(msg)}</span>`;
      const Lp = pvp ? 1 : 3 - youC, Rp = 3 - Lp;   // (vs the AI: the AI left, you right — as crokinole)
      ctx.hud(pill(Lp) + `<span class="irm">${sub}${line}</span>` + pill(Rp));
    }
    const say = m => { msg = m || ''; hud(); };

    /* ---------- the AI ---------- */
    let worker = null, wid = 0; const pend = {};
    if (!tour) try { worker = new Worker('../icereversi/worker.js?v=6'); worker.onmessage = e => { const d = e.data || {}, f = pend[d.id]; if (f) { delete pend[d.id]; f(d.res || null); } }; worker.onerror = () => { worker = null; Object.keys(pend).forEach(k => { const f = pend[k]; delete pend[k]; f(null); }); }; } catch (e) { worker = null; }
    function think(b, p, lv) {
      const seed = (Math.random() * 2 ** 31) | 0, left = G.left[p];
      return new Promise(res => {
        const local = () => setTimeout(() => res(E.think(b, p, lv, seed, left, rules)), 30);
        if (!worker) return local();
        const id = ++wid; pend[id] = r => r ? res(r) : local();
        worker.postMessage({ id, b: Array.from(b), p, lv, seed, left, rules });
        setTimeout(() => { if (pend[id]) { delete pend[id]; local(); } }, 12000);
      });
    }

    /* ---------- playing a flick back ---------- */
    // a disc over the edge (or into a corner hole): it tips over, drops into the water with a splash and sinks
    const fx = new Set();   // running effects (splashes, sinking discs): each a step(now) → false when done
    let fxRaf = 0;
    function fxRun() { if (fxRaf) return; const step = () => { fxRaf = 0; if (stopped) return; const now = performance.now(); fx.forEach(f => { if (!f(now)) fx.delete(f); }); kick(80); if (fx.size) fxRaf = requestAnimationFrame(step); }; fxRaf = requestAnimationFrame(step); }
    function splash(x, y, big) {
      const [a, b] = wx(x, y), m = MAT.splash.clone(), r = new TH.Mesh(GEO.ring, m); own.add(m);
      r.position.set(a, U.WY + .012, b); r.renderOrder = 5; board.add(r);
      const drops = []; for (let i = 0; i < (big ? 7 : 5); i++) { const d = new TH.Mesh(GEO.dot, m); d.rotation.x = Math.PI / 2 * 0; const an = Math.random() * Math.PI * 2, sp = .8 + Math.random() * 1.2; d.userData = { vx: Math.cos(an) * sp, vz: Math.sin(an) * sp, vy: 1.6 + Math.random() * 1.4 }; d.position.set(a, U.WY + .02, b); d.scale.setScalar(.035 + Math.random() * .03); board.add(d); drops.push(d); }
      const t0 = performance.now();
      fx.add(now => {
        const k = Math.min(1, (now - t0) / 650), e = 1 - (1 - k) * (1 - k), dt = Math.min(.05, (now - (r.userData.last || t0)) / 1000); r.userData.last = now;
        r.scale.setScalar(E.R * K * (.6 + 2.4 * e)); m.opacity = .75 * (1 - k);
        drops.forEach(d => { const u = d.userData; u.vy -= 9 * dt; d.position.x += u.vx * dt; d.position.z += u.vz * dt; d.position.y = Math.max(U.WY, d.position.y + u.vy * dt); });
        if (k >= 1) { board.remove(r); drops.forEach(d => board.remove(d)); m.dispose(); own.delete(m); return false; }
        return true;
      });
      fxRun(); SND.fall();
    }
    function sink(g, x, y, vx, vy, hole) {
      g.userData.shadow.visible = false; g.userData.gone = true;
      const t0 = performance.now(), sp = Math.min(4, Math.hypot(vx, vy)), ux = sp ? vx / Math.hypot(vx, vy) : 0, uy = sp ? vy / Math.hypot(vx, vy) : 0;
      const ax = new TH.Vector3(uy, 0, -ux);   // tip forward over the edge (axis across the motion)
      const h0 = g.position.y - Y; let wet = false;
      fx.add(now => {
        const s = (now - t0) / 1000 * speedUp, f = Math.min(1, s / .9);
        const mv = hole ? Math.min(.35, sp * s * .3) : Math.min(.9, sp * s * (1 - s * .6) + s * .35);
        const px = x + ux * mv, py = y + uy * mv, fall = Math.min(1, s / .22);
        const yy = Y + h0 - (Y + h0 - U.WY) * fall * fall - (s > .22 ? (s - .22) * .55 : 0);
        put(g, hole ? x : px, hole ? y : py, yy - Y);
        g.quaternion.setFromAxisAngle(ax.lengthSq() ? ax : new TH.Vector3(1, 0, 0), Math.min(1.25, s * 4.5) * (hole ? .4 : 1));
        if (!wet && fall >= 1) { wet = true; splash(hole ? x : px, hole ? y : py); }
        if (f >= 1) { board.remove(g); return false; }
        return true;
      });
      fxRun();
    }
    function throwAnim(r, p, b0) {
      return new Promise(done => {
        const fr = r.frames, n = r.ids.length, evs = (r.events || []).slice(), was = new Uint8Array(n).fill(1);
        const gs = r.ids.map(q => q < 0 ? hand : pcs[q]);
        hand.visible = true;
        const t0 = performance.now(); let el = 0, last = t0;
        (function step() {
          if (stopped) { SND.slide(0); return done(); }
          const now = performance.now(); el += Math.max(0, now - last) / 1000 * speedUp; last = now;
          const f = Math.min(fr.length - 1, el * 60), i = Math.floor(f), a = f - i, A = fr[i], B = fr[Math.min(fr.length - 1, i + 1)];
          let vS = 0;
          for (let m = 0; m < n; m++) {
            const g = gs[m]; if (!g || !was[m]) continue;
            const on = A[m * 3 + 2] && B[m * 3 + 2], x = A[m * 3] + (B[m * 3] - A[m * 3]) * a, y = A[m * 3 + 1] + (B[m * 3 + 1] - A[m * 3 + 1]) * a;
            const vx = (B[m * 3] - A[m * 3]) * 60, vy = (B[m * 3 + 1] - A[m * 3 + 1]) * 60;
            if (!on) { was[m] = 0; const pr = fr[Math.max(0, i - 1)], qx = A[m * 3] - pr[m * 3], qy = A[m * 3 + 1] - pr[m * 3 + 1]; sink(g, A[m * 3], A[m * 3 + 1], qx * 60, qy * 60, wall); if (g === hand) hand = null; else pcs[r.ids[m]] = null; continue; }
            put(g, x, y, hAt(x, y));
            if (m === n - 1) vS = Math.hypot(vx, vy);
          }
          while (evs.length && evs[0].f <= f) { const e = evs.shift(); if (e.k === 'hit') SND.disc(e.v); else if (e.k === 'wall') SND.wall(e.v); }
          SND.slide(vS);
          kick(120);
          if (f < fr.length - 1) requestAnimationFrame(step); else { SND.slide(0); done(); }
        })();
      });
    }
    // the discs that moved slide into their cells; a disc with no cell left (the wall: 60 cells) goes into the water
    function settle(r) {
      return new Promise(done => {
        const mv = [], gs = r.ids.map(q => q < 0 ? hand : pcs[q]);
        for (const m of r.moves) { const g = gs[m.slot]; if (g && g.parent && !g.userData.gone) mv.push({ g, x0: g.position.x / K + N / 2, y0: g.position.z / K + N / 2, q: m.to }); }
        for (const f of r.fell) if (f.full) { const g = gs[f.slot]; if (g && g.parent && !g.userData.gone) sink(g, g.position.x / K + N / 2, g.position.z / K + N / 2, 0, 0, true); }
        const t0 = performance.now(), D = 260 / speedUp;
        (function step() {
          if (stopped) return done();
          const k = Math.min(1, (performance.now() - t0) / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          mv.forEach(o => { const x = o.x0 + (E.cellX(o.q) - o.x0) * e, y = o.y0 + (E.cellY(o.q) - o.y0) * e; put(o.g, x, y, hAt(x, y)); });
          kick(100);
          if (k < 1) requestAnimationFrame(step); else done();
        })();
      });
    }
    // the flips: each step spreads out from its source, ring by ring (the 2D page's timing); the flicked disc's first, then the
    // knocked discs' with a pulse
    function flips(r) {
      return new Promise(done => {
        const FL = 380 / speedUp, GAP = 90 / speedUp, ringD = (a, b) => Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7)));
        const list = []; let w0 = 0, end = 0;
        for (const st of r.steps) if (st.wave === 0) for (const q of st.flips) w0 = Math.max(w0, 120 / speedUp + (ringD(st.src, q) - 1) * GAP + FL);
        for (const st of r.steps) {
          const s0 = st.wave === 0 ? 120 / speedUp : Math.max(w0, r.cell >= 0 ? 260 / speedUp : 0) + 140 / speedUp;
          if (st.wave >= 1 && pcs[st.src]) list.push({ pulse: pcs[st.src], at: s0 - 120 / speedUp });
          for (const q of st.flips) { const d = ringD(st.src, q), at = s0 + (d - 1) * GAP; if (pcs[q]) list.push({ g: pcs[q], at, to: st.c, d, w: st.wave }); end = Math.max(end, at + FL); }
        }
        if (!list.length) return done();
        const t0 = performance.now(); list.forEach(o => { if (o.g) { o.r0 = o.g.userData.disc.rotation.x; o.r1 = o.to === 1 ? Math.PI : 0; if (Math.abs(o.r1 - o.r0) < .01) o.r1 = o.r0 + Math.PI; else o.r1 = o.r0 + (o.r1 > o.r0 ? Math.PI : -Math.PI); } });
        (function step() {
          if (stopped) return done();
          const el = performance.now() - t0;
          list.forEach(o => {
            const k = Math.max(0, Math.min(1, (el - o.at) / FL));
            if (o.pulse) { const q = Math.max(0, Math.min(1, (el - o.at) / 520)); o.pulse.scale.setScalar(1 + .12 * Math.sin(q * Math.PI)); return; }
            if (k > 0 && !o.snd) { o.snd = true; SND.flip(o.d, o.w); }
            const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            o.g.userData.disc.rotation.x = o.r0 + (o.r1 - o.r0) * e;
            o.g.position.y = Y + Math.sin(k * Math.PI) * .42 * K;
            o.g.userData.shadow.scale.setScalar(1 + Math.sin(k * Math.PI) * .25);
          });
          kick(100);
          if (el < end + 40) requestAnimationFrame(step);
          else { list.forEach(o => { if (o.g) { setColour(o.g, o.to); o.g.position.y = Y; o.g.userData.shadow.scale.setScalar(1); } if (o.pulse) o.pulse.scale.setScalar(1); }); done(); }
        })();
      });
    }

    /* ---------- the flow ---------- */
    async function play(th) {
      if (over || stopped || busy) return;
      busy = true; phase = 'anim'; aim = null; hover = null; clearGuides(); powEl.hidden = true; if (!tour) say(mousey() ? '' : tx('skip'));
      const my = tok, p = G.turn, b0 = G.board;
      if (!hand) newHand(p);
      setColour(hand, p);
      SND.flick();
      const r = E.simulate(b0, p, th, { frames: true, rules });
      speedUp = 1;
      await throwAnim(r, p, b0); if (stopped || my !== tok) return;
      await settle(r); if (stopped || my !== tok) return;
      // the board as settled: the cells of the moved discs, the flicked disc in its cell
      const gs = r.ids.map(q => q < 0 ? hand : pcs[q]), npcs = new Array(64).fill(null);
      const live = g => g && g.parent && !g.userData.gone;   // (a disc in the water: its sink() takes it away)
      for (let k = 0; k < r.ids.length - 1; k++) { const q = r.ids[k], g = gs[k]; if (q >= 0 && live(g) && !r.moves.some(m => m.slot === k)) npcs[q] = g; }
      for (const m of r.moves) { const g = gs[m.slot]; if (live(g)) npcs[m.to] = g; }
      pcs = npcs; hand = null;
      if (r.cell >= 0) SND.place();
      await flips(r); if (stopped || my !== tok) return;
      if (tour) { G = { board: r.board, turn: p, n: G.n, left: G.left, hist: [] }; tourHl = []; targets = false; syncAll(); busy = false; phase = 'wait'; const f = tourDone; tourDone = null; if (f) f(r); else if (tour.onShot) tour.onShot(r); return; }
      acts.push({ s: th.s, t: th.t, a: th.a, p: th.p });
      G = E.replay(acts, rules);
      syncAll(); busy = false;
      // what happened (the 2D page's words): discs knocked into the water, the flicked disc lost, flips; the sweep on a line of its own
      const theirs = r.fell.filter(f => f.c !== p && f.sq >= 0).length, mine = r.fell.filter(f => f.c === p && f.sq >= 0).length, parts = [];
      if (r.cell < 0) parts.push(it('msg.lost'));
      if (theirs) parts.push(it('msg.knock', { n: theirs }));
      if (mine) parts.push(it('msg.own', { n: mine }));
      const got = r.by[p], lost = r.by[3 - p];
      if (got) parts.push(it('msg.ok', { n: got }));
      if (lost) parts.push(it('msg.back', { n: lost }));
      const sw = !G.turn && E.sweepOf(G.board, G.n), pd = G.turn && E.pendingOf(G.board, G.n);
      const head = sw ? it('msg.sweep', { c: cname(sw) }) : pd ? it('msg.sweepP', { c: cname(pd), o: cname(3 - pd) }) : '';
      if (head || parts.length) toast([head, parts.join('　')].filter(Boolean).join('\n'), (theirs || got > lost) ? (pvp || p === youC ? 'good' : 'bad') : (r.cell < 0 || mine || lost) ? (pvp || p === youC ? 'bad' : 'good') : '', head ? 2800 : 1900);
      if (theirs && (pvp || p === youC)) SND.good();
      if (!G.turn) return later(finish, 700);
      later(next, 650);
    }
    function onTurn() { if (ctx.onTurn) ctx.onTurn(G.turn === youC || pvp ? 0 : 1, { human: human(G.turn), ply: G.n }); }
    async function next() {
      if (over || stopped) return;
      onTurn();
      const p = G.turn;
      if (human(p)) {
        if (!pvp) hist.push(acts.length);
        phase = 'place'; say(pvp ? it('turn', { c: cname(p) }) : t('p.turn'));
        if (!told && howtoOn()) { told = true; howtoCard(() => {}); } told = true;
        showGuides(); return;
      }
      phase = 'ai'; say(t('p.think') || it('think'));
      const my = tok;
      const [res] = await Promise.all([think(G.board, p, level), new Promise(r => setTimeout(r, 500))]);
      if (stopped || my !== tok) return;
      const th = (res && res.shot) || { s: 2, t: 4, a: 0, p: .2 };
      await showAim(th, p, 650); if (stopped || my !== tok) return;
      await new Promise(r => later(r, 140)); if (stopped || my !== tok) return;
      play(th);
    }
    // the AI shows its flick: its disc on the rim, the arrow growing to its strength
    function showAim(th, p, ms, hint) {
      return new Promise(done => {
        newHand(p); setColour(hand, p); const [sx, sy] = E.startOf(th, rules); put(hand, sx, sy, hAt(sx, sy)); hand.visible = true;
        const t0 = performance.now();
        (function step() {
          if (stopped) return done();
          const k = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - Math.min(1, k * 1.25), 3);
          aim = { s: th.s, t: th.t, a: th.a * Math.min(1, e * 1.4), p: th.p * e, guide: !!hint, hint: !!hint, ai: !hint };
          showGuides();
          if (k < 1) requestAnimationFrame(step); else done();
        })();
      });
    }
    function finish(why) {
      if (over) return;
      tok++; over = true; phase = 'over'; busy = false; aim = null; clearGuides(); if (ctx.onTurn) ctx.onTurn(-1);
      flipBtn.hidden = viewBtn.hidden = true;
      if (why) { const r = t(why === 'time' ? 'act.timeout' : 'act.resigned'); say(t('res.lose')); return setTimeout(() => { if (!stopped) ctx.onEnd(pvp ? { win: false, draw: false, level, score: r, pvp: true, winnerText: r } : { win: false, draw: false, level, score: r }); }, 200); }
      const sc = E.score(G.board, rules, G.n), w = sc.winner;
      const score = plain(it('res.score0', { b: sc.b, w: sc.w })) + (sc.sweep ? ' · ' + it('res.sweep', { c: cname(sc.sweep) }) : '');
      hud();
      SND.end(pvp || w === youC);
      if (pvp) { const wt = w ? it('res.win', { c: cname(w) }) : it('res.draw'); say(wt); return later(() => ctx.onEnd({ win: false, draw: !w, level, score, pvp: true, winnerText: wt + ' · ' + score }), 1300); }
      say(w === youC ? t('res.win') : !w ? t('res.draw') : t('res.lose'));
      toast((sc.sweep ? it('res.sweep', { c: cname(sc.sweep) }) + '\n' : '') + score, w === youC ? 'good' : w ? 'bad' : '', 2400);
      later(() => ctx.onEnd({ win: w === youC, draw: !w, level, score }), 1500);
    }

    /* ---------- your hand: press, pull back, let go (the 2D page's ThrowInput) ---------- */
    const MAXP = 3.6, DEAD = .35, BAND = 1.45;
    const inward = s => [[0, 1], [-1, 0], [0, -1], [1, 0]][s];
    const tMin = () => wall ? 1 + E.R : E.R, clampT = v => Math.max(tMin(), Math.min(N - tMin(), v));
    const toCell = e => { const q = T3.pick(e, Y); return q ? [q.x / K + N / 2, q.z / K + N / 2] : null; };
    // the rim nearest a point outside the ice: { s, t, out (how far outside, cells) }, null inside
    function rimAt(x, y) { const o = [-y, x - N, y - N, -x], s = o.indexOf(Math.max(...o)); if (o[s] <= 0) return null; return { s, t: s === 0 || s === 2 ? x : y, out: o[s] }; }
    function aimFrom(g, ax, ay, x, y) {
      const vx = ax - x, vy = ay - y, d = Math.hypot(vx, vy); if (d < DEAD) return null;
      const [ix, iy] = inward(g.s); if (ix * vx + iy * vy <= 0) return null;
      let a = Math.atan2(ix * vy - iy * vx, ix * vx + iy * vy), lim = false;
      if (Math.abs(a) > E.DIM.ANG_MAX) { a = Math.sign(a) * E.DIM.ANG_MAX; lim = true; }
      return { s: g.s, t: g.t, a, p: Math.min(1, (d - DEAD) / MAXP), lim };
    }
    function rimBehind(an, x, y) {
      const vx = an[0] - x, vy = an[1] - y, d = Math.hypot(vx, vy); if (d < DEAD) return null;
      const ux = vx / d, uy = vy / d, R = E.R, m = tMin(); let best = null;
      const tryS = (s, k, tt) => { if (k > -1e-9 && (!best || k < best.k)) best = { s, k, t: Math.max(m, Math.min(N - m, tt)) }; };
      if (ux > 1e-6) { const k = (an[0] + R) / ux; tryS(3, k, an[1] - uy * k); }
      if (ux < -1e-6) { const k = (an[0] - N - R) / ux; tryS(1, k, an[1] - uy * k); }
      if (uy > 1e-6) { const k = (an[1] + R) / uy; tryS(0, k, an[0] - ux * k); }
      if (uy < -1e-6) { const k = (an[1] - N - R) / uy; tryS(2, k, an[0] - ux * k); }
      return best;
    }
    let drag = null, hover = null, ghost = null;
    const canAim = () => !cardEl && !stopped && !over && !busy && phase === 'place' && G.turn && human(G.turn);
    function setGhost(g) {
      ghost = g;
      if (!g) { if (hand) hand.visible = false; return; }
      if (!hand) newHand(G.turn); setColour(hand, G.turn); const [sx, sy] = E.startOf(g, rules); put(hand, sx, sy, hAt(sx, sy)); hand.visible = true;
    }
    function showPow(e, A) { if (!A) { powEl.hidden = true; return; } powEl.hidden = false; powEl.textContent = it('pr.power') + ' ' + Math.round(A.p * 100) + '%'; powEl.style.left = e.clientX + 'px'; powEl.style.top = e.clientY + 'px'; }
    function down(e) {
      if (phase === 'anim' && !stopped) { speedUp = 3; return; }
      if (tour && tour.tap && phase !== 'place' && !stopped && !busy) { const c = toCell(e); if (c) tour.tap(c[0], c[1]); return; }
      if (!canAim() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const c = toCell(e); if (!c) return;
      const [x, y] = c; let mode, anchor = null;
      const rim = rimAt(x, y);
      if (rim && rim.out <= BAND) { setGhost({ s: rim.s, t: clampT(rim.t) }); mode = 'slide'; }
      else { mode = 'free'; anchor = [x, y]; setGhost(null); }
      e.preventDefault(); e.stopPropagation();
      try { ctx.el.setPointerCapture(e.pointerId); } catch (_) {}
      drag = { id: e.pointerId, mode, anchor }; hover = null; aim = null; showGuides();
    }
    function move(e) {
      if (!drag) {
        if (e.pointerType === 'mouse' && canAim()) { const c = toCell(e), rim = c && rimAt(c[0], c[1]); const h = rim && rim.out <= BAND ? { s: rim.s, t: clampT(rim.t) } : null; if (JSON.stringify(h) !== JSON.stringify(hover)) { hover = h; showGuides(); } }
        return;
      }
      if (e.pointerId !== drag.id) return;
      const c = toCell(e); if (!c) return; const [x, y] = c;
      if (drag.mode === 'free') {
        const s0 = rimBehind(drag.anchor, x, y), g = s0 ? { s: s0.s, t: s0.t } : null;
        const A = g ? aimFrom(g, drag.anchor[0], drag.anchor[1], x, y) : null;
        setGhost(A ? g : null);
        aim = A ? Object.assign(A, { from: drag.anchor, to: [x, y] }) : null;
        showPow(e, A); say(A ? it('pr.pull') : plain(it('pr.place'))); showGuides(); return;
      }
      const g = ghost; if (!g) return;
      const [ix, iy] = inward(g.s), [gx, gy] = E.startOf(g, rules);
      if (drag.mode === 'slide') {
        const back = -((x - gx) * ix + (y - gy) * iy);
        if (back < DEAD + .1) { g.t = clampT(g.s === 0 || g.s === 2 ? x : y); setGhost(g); aim = null; showPow(e, null); showGuides(); return; }
        drag.mode = 'aim'; drag.anchor = E.startOf(g, rules);
      }
      const A = aimFrom(g, drag.anchor[0], drag.anchor[1], x, y);
      aim = A ? Object.assign(A, { from: drag.anchor, to: [x, y] }) : null;
      showPow(e, A); showGuides();
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const A = aim, free = drag.mode === 'free'; drag = null; powEl.hidden = true;
      if (A && A.p >= 0 && canAim()) { aim = null; const th = { s: A.s, t: A.t, a: A.a, p: A.p }; play(tour && tour.assist ? tour.assist(th, G.board) || th : th); return; }
      aim = null; if (free) setGhost(null); if (!tour) say(pvp ? it('turn', { c: cname(G.turn) }) : t('p.turn')); showGuides();
    }
    function cancel(e) { if (drag && e.pointerId === drag.id) { drag = null; aim = null; powEl.hidden = true; setGhost(null); showGuides(); } }
    const onDown = e => { const tg = e.target; if (tg && tg.closest && tg.closest('button,a,input,select,textarea,label,.irhow')) return; down(e); };
    ctx.el.addEventListener('pointerdown', onDown);
    addEventListener('pointermove', move, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', cancel, true);
    const prevTouch = ctx.el.style.touchAction; ctx.el.style.touchAction = 'none';

    /* ---------- 盤面反転 and the view switch (as crokinole) ---------- */
    const FK = 'atlas-flip-icereversi';
    let flipped = false; try { flipped = localStorage.getItem(FK) === '1'; } catch (e) {}
    let viewA = 0, viewRaf = 0;
    function viewTo(now) {
      let to = flipped ? Math.PI : 0; if (!T3.turn) return;
      cancelAnimationFrame(viewRaf);
      let from = viewA; if (to - from > Math.PI + 1e-6) from += 2 * Math.PI; else if (from - to > Math.PI + 1e-6) from -= 2 * Math.PI;
      const Dm = now || Math.abs(to - from) < 1e-3 ? 0 : 750, t0 = performance.now(), ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const set = (a, sc) => { viewA = a; const m = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); if (Math.abs(m) < 1e-4 && sc === 1) T3.turn(null); else T3.turn(a, sc); };
      if (!Dm) { set(to, 1); return; }
      const step = () => { if (stopped) return; const k = Math.min(1, (performance.now() - t0) / Dm), e = ease(k); set(from + (to - from) * e, 1 - .16 * Math.sin(Math.PI * e)); if (k < 1) viewRaf = requestAnimationFrame(step); else set(to, 1); };
      viewRaf = requestAnimationFrame(step);
    }
    const FLIPT = { ja: '盤面を反転', en: 'Flip the board', zh: '翻转棋盘', ko: '판 뒤집기', es: 'Girar el tablero', fr: 'Retourner le plateau', pt: 'Girar o tabuleiro', de: 'Brett drehen', hi: 'बोर्ड पलटें', ar: 'قلب اللوحة', ru: 'Перевернуть доску', 'zh-TW': '翻轉棋盤', id: 'Balik papan', tr: 'Tahtayı çevir' };
    const VIEWT = { ja: ['上から見る', '斜めから見る'], en: ['View from above', 'View at an angle'], zh: ['从上方看', '斜着看'], 'zh-TW': ['從上方看', '斜著看'], ko: ['위에서 보기', '비스듬히 보기'], es: ['Vista desde arriba', 'Vista en ángulo'], fr: ['Vue de dessus', 'Vue en biais'], pt: ['Ver de cima', 'Ver em ângulo'], de: ['Von oben', 'Schräg von oben'], ru: ['Вид сверху', 'Вид под углом'], tr: ['Üstten bak', 'Açılı bak'], id: ['Lihat dari atas', 'Lihat miring'], hi: ['ऊपर से देखें', 'तिरछा देखें'], ar: ['عرض من الأعلى', 'عرض بزاوية'] };
    const mkBtn = (cls, html, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', e => { e.preventDefault(); fn(); }); ['pointerdown', 'pointermove', 'pointerup'].forEach(k => b.addEventListener(k, e => e.stopPropagation())); return b; };
    const flipBtn = mkBtn('irflip', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9a8 8 0 0 1 14.3-3.3"/><path d="M18.6 2.6v3.3h-3.3"/><path d="M20 15a8 8 0 0 1-14.3 3.3"/><path d="M5.4 21.4v-3.3h3.3"/><circle cx="12" cy="12" r="3"/></svg>', FLIPT[lang] || FLIPT.en, () => { flipped = !flipped; try { localStorage.setItem(FK, flipped ? '1' : '0'); } catch (e) {} viewTo(); });
    const ICO_TOP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 12h16M12 4v16"/></svg>';
    const ICO_ANG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 8h12l3 9H3z"/><path d="M12 8v9"/></svg>';
    const viewBtn = mkBtn('irflip irview', '', '', () => { topView = !topView; try { localStorage.setItem(VK, topView ? 'top' : 'angle'); } catch (e) {} viewSync(); if (T3.fit) T3.fit(baseFit()); kick(800); });
    const viewSync = () => { const Lv = VIEWT[lang] || VIEWT.en, lab = topView ? Lv[1] : Lv[0]; viewBtn.innerHTML = topView ? ICO_ANG : ICO_TOP; viewBtn.title = lab; viewBtn.setAttribute('aria-label', lab); };
    const layer = document.getElementById('bv') || document.body;
    viewSync(); if (!tour) { layer.appendChild(flipBtn); layer.appendChild(viewBtn); } viewTo(true);
    const onFlipKey = e => { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) { e.preventDefault(); flipBtn.click(); } };
    document.addEventListener('keydown', onFlipKey);

    /* ---------- go ---------- */
    const goNow = () => { G = E.replay(acts, rules); syncAll(); hud(); later(next, 650); };
    let tourDone = null;
    if (tour) { told = true; syncAll(); }
    else if (howtoOn() && !pvp) { told = true; howtoCard(goNow); } else { told = true; goNow(); }

    const myTurn = () => !stopped && !over && !busy && G.turn && human(G.turn) && phase === 'place';
    const npcPlace = () => innerWidth <= 600 ? { cx: innerWidth / 2, w: innerWidth - 24, bot: 70 } : null;
    if (!pvp) window.__npcPlace = npcPlace;
    const api = {
      human: 0, noBar: true, noUndo: true, noHint: true, noResign: true, inset: () => !pvp ? (innerWidth >= 820 ? 76 : 96) : 0,
      canUndo: () => !pvp && myTurn() && hist.length > 1,
      undo() {
        if (!api.canUndo()) return;
        tok++; hist.pop(); const n = hist.pop(); acts = acts.slice(0, n); G = E.replay(acts, rules); busy = false; drag = null; aim = null;
        setGhost(null); syncAll(); next();
      },
      canHint: () => myTurn(),
      hint() {
        if (!api.canHint()) return Promise.resolve(false);
        const my = tok; say('💡…');
        return think(G.board, G.turn, E.LV_MAX).then(res => {
          if (stopped || my !== tok || phase !== 'place' || !res) return false;
          const th = res.th; showAim(th, G.turn, 500, true).then(() => { toast(tx('hint', { p: Math.round(th.p * 100) })); say(t('p.turn')); });
          return true;
        });
      },
      canResign: () => !stopped && !over,
      resign() { finish('resign'); },
      timeout() { finish('time'); },
      stop() {
        if (window.__npcPlace === npcPlace) window.__npcPlace = null;
        stopped = true; tok++; timers.forEach(clearTimeout); SND.slide(0); SND.stop();
        ctx.el.removeEventListener('pointerdown', onDown); removeEventListener('pointermove', move, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', cancel, true);
        removeEventListener('resize', onResize); ctx.el.style.touchAction = prevTouch; document.removeEventListener('keydown', onFlipKey);
        css.remove(); powEl.remove(); if (toastEl) toastEl.remove(); if (cardEl) cardEl.remove(); if (worker) worker.terminate();
        cancelAnimationFrame(viewRaf); cancelAnimationFrame(fxRaf); flipBtn.remove(); viewBtn.remove(); if (T3.turn) T3.turn(null);
        Object.values(MAT).forEach(m => m.dispose()); own.forEach(m => m.dispose()); Object.values(GEO).forEach(g => g.dispose());
      },
      _debug: { G: () => G, phase: () => phase, acts: () => acts, play: th => { if (phase !== 'place') return false; play(th); return true; }, cell: (x, y) => { const [a, b] = wx(x, y); return T3.project ? T3.project(a, b, Y) : null; }, speed: k => { speedUp = k; } },
    };
    // the rules course's hold on the board: set a position (new discs drop in), let the player flick, play a flick itself
    if (tour) api.tour = {
      set(b, o) {
        o = o || {}; tok++; busy = false; drag = null; aim = null; hover = null; drop(hand); hand = null; powEl.hidden = true;
        const nb = Int8Array.from(b), fresh = [];
        for (let q = 0; q < 64; q++) {
          const g = pcs[q];
          if (g && g.userData.c !== nb[q]) { drop(g); pcs[q] = null; }
          if (nb[q] && !pcs[q]) { const ng = pcs[q] = mk(nb[q]); setColour(ng, nb[q]); fresh.push(q); }
        }
        G = { board: nb, turn: 1, n: o.n || 0, left: [0, E.STOCK, E.STOCK], hist: [] };
        targets = !!o.targets; tourHl = o.hl || []; phase = o.play ? 'place' : 'wait';
        for (let q = 0; q < 64; q++) if (pcs[q] && !fresh.includes(q)) { const g = pcs[q]; g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.userData.shadow.visible = true; put(g, E.cellX(q), E.cellY(q)); }
        if (fresh.length) {
          const t0 = performance.now(), my = tok;
          (function s() { if (stopped || my !== tok) { fresh.forEach(q => { if (pcs[q]) put(pcs[q], E.cellX(q), E.cellY(q)); }); return; } const k = Math.min(1, (performance.now() - t0) / 420), e = 1 - Math.pow(1 - k, 3); fresh.forEach(q => { if (pcs[q]) put(pcs[q], E.cellX(q), E.cellY(q), (1 - e) * 1.4); }); kick(120); if (k < 1) requestAnimationFrame(s); else SND.place(); })();
        }
        showGuides(); kick(300);
      },
      allow(on) { if (stopped || busy) return; phase = on ? 'place' : 'wait'; if (!on) { drag = null; aim = null; setGhost(null); } showGuides(); },
      // a flick played for the player to watch: the disc on the rim, the arrow growing, then the flick → the result
      show(th) { return new Promise(done => { if (stopped) return done(null); phase = 'wait'; const my = tok; showAim(th, 1, 750).then(() => { if (stopped || my !== tok) return done(null); later(() => { tourDone = done; phase = 'place'; play(th); }, 160); }); }); },
      busy: () => busy, phase: () => phase, G: () => G, dims: { S, Y, K }, rules,
      cell: (x, y) => { const [a, b] = wx(x, y); return T3.project ? T3.project(a, b, Y) : null; },
    };
    window.__icereversiTable = api;
    return api;
  }

  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.icereversi = { levels: 10, sides: true, modes: ['ai', 'pvp'], table: true, mx: true, tableModes: ['ai', 'pvp'], sizes: SIZES, size0: 0, sizeLabel, sizeName, levelInfo, start, TXT };
})();
