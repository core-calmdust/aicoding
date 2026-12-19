/* World Board Game Atlas — ヒストリア (Historia): an animated encyclopedia of each game, opened from the board view.
   The live 3D board stays on stage (above the page on phones, beside it on wide screens), the game's guide character
   narrates each chapter in a speech bubble, and the chapters animate in like a motion-graphics explainer.
   Content is lazy-loaded per game: historia/s/<id>.json (language-neutral visuals: map pins, board diagrams)
   and historia/<lang>/<id>.json (text). The world dot map (historia/map.js) loads on the first open.
   app.js calls Historia.sync(game, lang) when a board opens, and defers its stage framing to Historia.fit() while open. */
(function () {
  'use strict';
  const V = 43;                     // data version (bump when historia/*.json change)
  const BGM_SRC = 'historia/bgm.mp3', BGM_VOL = .28;
  const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];   // (a game without text in a language falls back to English)
  const UI = {
    ja: { btn: 'ヒストリア', sub: 'このゲームの歴史', close: '閉じる', prev: '前へ', next: '次へ', load: '頁をひらいています…', fail: '読み込めませんでした', bgm: 'BGM', back: '盤にもどる', again: 'はじめから', tap: 'タップでめくる', src: '年代には諸説あります' },
    en: { btn: 'Historia', sub: 'The story of this game', close: 'Close', prev: 'Previous', next: 'Next', load: 'Opening the pages…', fail: 'Could not load', bgm: 'Music', back: 'Back to the board', again: 'From the start', tap: 'Tap to flip', src: 'Some dates are disputed' },
    zh: { btn: '历史', sub: '这款游戏的故事', close: '关闭', prev: '上一页', next: '下一页', load: '正在翻开书页…', fail: '无法加载', bgm: '音乐', back: '回到棋盘', again: '从头开始', tap: '点击翻面', src: '部分年代存在争议' },
    ko: { btn: '히스토리아', sub: '이 게임의 역사', close: '닫기', prev: '이전', next: '다음', load: '페이지를 펼치는 중…', fail: '불러오지 못했습니다', bgm: '음악', back: '판으로 돌아가기', again: '처음부터', tap: '탭해서 뒤집기', src: '연대에는 여러 설이 있습니다' },
    es: { btn: 'Historia', sub: 'La historia de este juego', close: 'Cerrar', prev: 'Anterior', next: 'Siguiente', load: 'Abriendo las páginas…', fail: 'No se pudo cargar', bgm: 'Música', back: 'Volver al tablero', again: 'Desde el inicio', tap: 'Toca para girar', src: 'Algunas fechas son discutidas' },
    fr: { btn: 'Historia', sub: "L'histoire de ce jeu", close: 'Fermer', prev: 'Précédent', next: 'Suivant', load: 'Ouverture des pages…', fail: 'Chargement impossible', bgm: 'Musique', back: 'Retour au plateau', again: 'Depuis le début', tap: 'Touchez pour retourner', src: 'Certaines dates sont discutées' },
    pt: { btn: 'Historia', sub: 'A história deste jogo', close: 'Fechar', prev: 'Anterior', next: 'Próximo', load: 'Abrindo as páginas…', fail: 'Não foi possível carregar', bgm: 'Música', back: 'Voltar ao tabuleiro', again: 'Do início', tap: 'Toque para virar', src: 'Algumas datas são discutidas' },
    de: { btn: 'Historia', sub: 'Die Geschichte des Spiels', close: 'Schließen', prev: 'Zurück', next: 'Weiter', load: 'Seiten werden aufgeschlagen…', fail: 'Konnte nicht geladen werden', bgm: 'Musik', back: 'Zurück zum Brett', again: 'Von vorn', tap: 'Zum Umdrehen tippen', src: 'Manche Daten sind umstritten' },
    hi: { btn: 'हिस्टोरिया', sub: 'इस खेल की कहानी', close: 'बंद करें', prev: 'पिछला', next: 'अगला', load: 'पन्ने खुल रहे हैं…', fail: 'लोड नहीं हो सका', bgm: 'संगीत', back: 'बोर्ड पर लौटें', again: 'शुरू से', tap: 'पलटने के लिए टैप करें', src: 'कुछ तिथियों पर मतभेद है' },
    ar: { btn: 'هيستوريا', sub: 'حكاية هذه اللعبة', close: 'إغلاق', prev: 'السابق', next: 'التالي', load: 'جارٍ فتح الصفحات…', fail: 'تعذّر التحميل', bgm: 'الموسيقى', back: 'العودة إلى اللوحة', again: 'من البداية', tap: 'المس للقلب', src: 'بعض التواريخ مختلف عليها' },
    ru: { btn: 'Хистория', sub: 'История этой игры', close: 'Закрыть', prev: 'Назад', next: 'Далее', load: 'Открываем страницы…', fail: 'Не удалось загрузить', bgm: 'Музыка', back: 'К доске', again: 'Сначала', tap: 'Нажмите, чтобы перевернуть', src: 'Датировки спорны' },
    'zh-TW': { btn: '歷史', sub: '這款遊戲的故事', close: '關閉', prev: '上一頁', next: '下一頁', load: '正在翻開書頁…', fail: '無法載入', bgm: '音樂', back: '回到棋盤', again: '從頭開始', tap: '點擊翻面', src: '年代眾說紛紜' },
    id: { btn: 'Historia', sub: 'Kisah permainan ini', close: 'Tutup', prev: 'Sebelumnya', next: 'Berikutnya', load: 'Membuka halaman…', fail: 'Gagal memuat', bgm: 'Musik', back: 'Kembali ke papan', again: 'Dari awal', tap: 'Ketuk untuk membalik', src: 'Penanggalan masih diperdebatkan' },
    tr: { btn: 'Historia', sub: 'Bu oyunun hikâyesi', close: 'Kapat', prev: 'Önceki', next: 'Sonraki', load: 'Sayfalar açılıyor…', fail: 'Yüklenemedi', bgm: 'Müzik', back: 'Tahtaya dön', again: 'Baştan', tap: 'Çevirmek için dokun', src: 'Tarihler tartışmalıdır' },
  };
  // (C9 2026-12-01) the quick quiz before the last page, and the last page's play button
  const UIQ = {
    ja: { qt: "ちょこっとクイズ", qsay: "読んだお話から3問。全問正解でコインをどうぞ！", qwhen: "これはいつのこと？", qok: "正解！", qng: "ざんねん", qscore: "{n} / 3 問正解", qget: "全問正解のごほうび", qpaid: "このゲームのごほうびは受け取り済み", qhint: "全問正解で ¢{n}（ゲームごとに1回）", qretry: "もう一度", play: "このゲームで遊ぶ" },
    en: { qt: "Quick quiz", qsay: "Three questions from the story. Get all three right for coins!", qwhen: "When was this?", qok: "Correct!", qng: "Not quite", qscore: "{n} of 3 correct", qget: "All correct: your reward", qpaid: "Reward for this game already collected", qhint: "All three right: ¢{n} (once per game)", qretry: "Try again", play: "Play this game" },
    zh: { qt: "小测验", qsay: "根据刚才的故事出3道题，全对就送金币！", qwhen: "这是什么时候的事？", qok: "答对了！", qng: "可惜", qscore: "答对 {n} / 3 题", qget: "全对奖励", qpaid: "本游戏的奖励已领取", qhint: "全对得 ¢{n}（每个游戏一次）", qretry: "再来一次", play: "玩这款游戏" },
    "zh-TW": { qt: "小測驗", qsay: "根據剛才的故事出3道題，全對就送金幣！", qwhen: "這是什麼時候的事？", qok: "答對了！", qng: "可惜", qscore: "答對 {n} / 3 題", qget: "全對獎勵", qpaid: "本遊戲的獎勵已領取", qhint: "全對得 ¢{n}（每個遊戲一次）", qretry: "再來一次", play: "玩這款遊戲" },
    ko: { qt: "미니 퀴즈", qsay: "방금 읽은 이야기에서 3문제. 모두 맞히면 코인을 드려요!", qwhen: "언제 일어난 일일까요?", qok: "정답!", qng: "아쉬워요", qscore: "3문제 중 {n}문제 정답", qget: "전부 정답 보상", qpaid: "이 게임의 보상은 이미 받았어요", qhint: "모두 맞히면 ¢{n} (게임마다 1회)", qretry: "다시 하기", play: "이 게임 플레이" },
    es: { qt: "Minitest", qsay: "Tres preguntas sobre la historia. ¡Acierta las tres y gana monedas!", qwhen: "¿Cuándo fue?", qok: "¡Correcto!", qng: "Casi", qscore: "{n} de 3 correctas", qget: "Premio por acertarlas todas", qpaid: "Ya cobraste el premio de este juego", qhint: "Las tres bien: ¢{n} (una vez por juego)", qretry: "Otra vez", play: "Jugar a este juego" },
    fr: { qt: "Petit quiz", qsay: "Trois questions sur l’histoire. Trois bonnes réponses rapportent des pièces !", qwhen: "C’était quand ?", qok: "Bravo !", qng: "Raté", qscore: "{n} sur 3", qget: "Récompense : tout juste", qpaid: "Récompense déjà reçue pour ce jeu", qhint: "Tout juste : ¢{n} (une fois par jeu)", qretry: "Réessayer", play: "Jouer à ce jeu" },
    pt: { qt: "Quiz rápido", qsay: "Três perguntas sobre a história. Acerte as três e ganhe moedas!", qwhen: "Quando foi?", qok: "Certo!", qng: "Quase", qscore: "{n} de 3 certas", qget: "Prêmio por acertar todas", qpaid: "Prêmio deste jogo já recebido", qhint: "Todas certas: ¢{n} (uma vez por jogo)", qretry: "De novo", play: "Jogar este jogo" },
    de: { qt: "Kleines Quiz", qsay: "Drei Fragen zur Geschichte. Alle richtig gibt Münzen!", qwhen: "Wann war das?", qok: "Richtig!", qng: "Leider nein", qscore: "{n} von 3 richtig", qget: "Belohnung für alles richtig", qpaid: "Belohnung für dieses Spiel schon erhalten", qhint: "Alles richtig: ¢{n} (einmal pro Spiel)", qretry: "Nochmal", play: "Dieses Spiel spielen" },
    hi: { qt: "छोटी क्विज़", qsay: "कहानी से तीन सवाल। तीनों सही तो सिक्के मिलेंगे!", qwhen: "यह कब हुआ?", qok: "सही!", qng: "ओह, गलत", qscore: "3 में से {n} सही", qget: "सब सही का इनाम", qpaid: "इस खेल का इनाम मिल चुका है", qhint: "तीनों सही: ¢{n} (हर खेल में एक बार)", qretry: "फिर से", play: "यह खेल खेलें" },
    ar: { qt: "اختبار قصير", qsay: "ثلاثة أسئلة من الحكاية. أجب عنها كلها لتربح عملات!", qwhen: "متى كان هذا؟", qok: "صحيح!", qng: "ليس تماماً", qscore: "{n} من 3 صحيحة", qget: "مكافأة الإجابات الصحيحة", qpaid: "استلمت مكافأة هذه اللعبة", qhint: "كلها صحيحة: ¢{n} (مرة لكل لعبة)", qretry: "مرة أخرى", play: "العب هذه اللعبة" },
    ru: { qt: "Мини-викторина", qsay: "Три вопроса по истории. Ответьте на все — получите монеты!", qwhen: "Когда это было?", qok: "Верно!", qng: "Не совсем", qscore: "{n} из 3 верно", qget: "Награда за все ответы", qpaid: "Награда за эту игру уже получена", qhint: "Все верно: ¢{n} (раз за игру)", qretry: "Ещё раз", play: "Сыграть" },
    id: { qt: "Kuis singkat", qsay: "Tiga pertanyaan dari kisahnya. Jawab semua dengan benar untuk koin!", qwhen: "Kapan ini terjadi?", qok: "Benar!", qng: "Belum tepat", qscore: "{n} dari 3 benar", qget: "Hadiah semua benar", qpaid: "Hadiah game ini sudah diambil", qhint: "Semua benar: ¢{n} (sekali per game)", qretry: "Coba lagi", play: "Mainkan game ini" },
    tr: { qt: "Mini test", qsay: "Hikâyeden üç soru. Hepsini bil, jeton kazan!", qwhen: "Bu ne zaman oldu?", qok: "Doğru!", qng: "Olmadı", qscore: "3 sorudan {n} doğru", qget: "Hepsi doğru ödülü", qpaid: "Bu oyunun ödülü alındı", qhint: "Hepsi doğru: ¢{n} (oyun başına bir kez)", qretry: "Tekrar", play: "Bu oyunu oyna" },
  };
  Object.keys(UIQ).forEach(l => { UI[l] = Object.assign(UI[l] || {}, UIQ[l]); });
  // the guide who narrates each game: the game's own Atlas Mon where it has one, else a plush avatar that suits it
  const GUIDE = { molereversi: 'av/pikomogu-1', icereversi: 'av/hauzarashi-1', blackhole: 'av/hoshippi-0', neonmirror: 'av/buriki-0', vanished: 'av/loupenguin-0', hearts: 'av/joker-3', bridge: 'av/owl-0', mines: 'av/bee-2', hashi: 'av/otter-0', gallery: 'av/musowl-0', hotaru: 'av/dragonfly-0', sumcross: 'av/hamster-0', quilt: 'av/teddy-0', zeroone: 'av/buriki-1', pearl: 'av/jelly-0', mathcross: 'av/tile-1', liarsdice: 'av/rashamo-1', uttt: 'av/slaton-1', golf: 'av/greenmo-1', hitofude: 'av/snail-0', slither: 'av/ringsnake-0', nobiru: 'av/ringsnake-0', shogi: 'm-shogi', chess: 'm-knight', reversi: 'm-disc', sudoku: 'm-tile', speedsudoku: 'av/tile-2', samegame: 'av/hippo-0', jailbreak: 'av/mole-0',
    poker: 'av/joker-0', baccarat: 'av/joker-1', blackjack: 'av/joker-2', solitaire: 'av/ghost-0', checkers: 'm-crab', ugolki: 'av/gzhelin-1', agon: 'av/hexthrone-1', fanorona: 'av/akashiamo-1',
    alquerque: 'av/linemo-1', xiangqi: 'av/ryuou-0', tafl: 'av/seal-0', go: 'av/goke-0', gomoku: 'm-stone', dots: 'm-dot', connect4: 'm-plop', mancala: 'm-gem',
    cube4: 'av/postmo-1', backgammon: 'm-dice', morris: 'm-owl', hex: 'av/bee-0', ur: 'av/rosetton-1', konane: 'av/papamoo-1', senet: 'av/senetta-1', janggi: 'av/jangpanda-1', ludo: 'av/yadorin-1', carrom: 'av/mannakame-1', crokinole: 'av/nijuppo-1', hockey: 'av/fuwarink-1', botao: 'av/tampinha-1', amazons: 'av/kerodan-1', peg: 'av/anapoko-1', shanghai: 'av/peacock-0', latrunculi: 'av/tabula-1', foxgeese: 'av/jujika-1', guandan: 'av/redpanda-0', hanafuda: 'av/momiji-0', diamond: 'av/starhole-1', breakthrough: 'av/goaltan-1', domino: 'av/hariyama-1', patolli: 'av/petaten-1', hitblow: 'av/boss-hitblow-1-0', riichi: 'av/peacock-0', gbmj: 'av/chun-0', chaturaji: 'av/mayuran-1' };
  const guideSrc = id => '../images/atlas/' + (GUIDE[id] || 'm-tile') + '.webp';
  const BOOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5.7 1.5 1.5z"/><path d="M7 8h2M15 8h2M7 11h2M15 11h2"/></svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = id => document.getElementById(id);
  // (a media query, not innerWidth: reading innerWidth right after a class change forced a whole style + layout pass)
  const PHONE_Q = matchMedia('(max-width: 819.98px)'), phone = () => PHONE_Q.matches;
  let lang = 'ja', game = null, ctx = null, root = null, on = false, data = null, idx = 0, busy = 0, tok = 0;
  const u = k => (UI[lang] || UI.en)[k] || UI.en[k];
  const rtl = () => lang === 'ar';
  // light game colours (poker's silver…) are deepened so white text on them stays readable
  function deep(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return hex;
    const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255], L = (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255;
    if (L < .62) return hex;
    const k = Math.min(.45, (L - .5) * 1.4);
    return '#' + c.map(v => Math.round(v * (1 - k) + 60 * k).toString(16).padStart(2, '0')).join('');
  }

  /* ---------- entry button (in the board view, top-left of the 3D scene) ---------- */
  // the games that have a history (historia/s/<id>.json); a newer game without one shows no ヒストリア button
  // (keep atlas/index.html's light Historia IDS the same — the home's buttons read that one before this file is loaded; CI: tools/check-lite.js)
  const IDS = new Set('molereversi icereversi blackhole neonmirror golf hitofude slither nobiru cube4 agon alquerque baccarat backgammon blackjack checkers chess connect4 dots fanorona go gomoku hex jailbreak konane mancala morris poker reversi samegame shogi solitaire speedsudoku sudoku tafl ugolki ur xiangqi senet janggi ludo carrom crokinole hockey botao amazons peg shanghai latrunculi foxgeese patolli hitblow riichi gbmj guandan hanafuda diamond breakthrough domino chaturaji hearts liarsdice uttt bridge mines hashi mathcross vanished sumcross quilt zeroone pearl gallery hotaru'.split(' ')), has = id => IDS.has(id);
  function sync(g, l, c) {
    game = g; lang = LANGS.includes(l) ? l : 'en'; if (c) ctx = c;
    const b = $('bvHist'); if (!b) return;
    const ok = has(g.id); b.style.display = ok ? '' : 'none'; if (!ok) { const t = document.querySelector('#bvi .L .tags .hstag'); if (t) t.remove(); return; }
    b.innerHTML = `<span class="hb-ic">${BOOK}</span><span class="hb-tx"><b>${esc(u('btn'))}</b><small>${esc(u('sub'))}</small></span>`;
    b.setAttribute('aria-label', u('btn') + ' — ' + u('sub'));
    b.style.setProperty('--gc', g.color || '#c48a4a');
    b.onclick = () => open();   // (the board on the table is this game: Historia frames it)
    // PC: the entry sits in the board card, leading the feature-tag row (the top-left pill is hidden there in CSS)
    const tags = document.querySelector('#bvi .L .tags');
    if (tags && matchMedia(PC_Q).matches && !tags.querySelector('.hstag')) {
      const t = document.createElement('button'); t.type = 'button'; t.className = 'hstag';
      t.style.setProperty('--gc', g.color || '#c48a4a');
      t.innerHTML = `<span class="hb-ic">${BOOK}</span><b>${esc(u('btn'))}</b><small>${esc(u('sub'))}</small><i class="hs-arw" aria-hidden="true"></i>`;
      t.setAttribute('aria-label', u('btn') + ' — ' + u('sub'));
      t.onclick = () => open();
      tags.prepend(t);
    }
  }
  const PC_Q = '(hover: hover) and (pointer: fine) and (min-width: 820px)';

  /* ---------- loading ---------- */
  const cache = {};
  function getJSON(url) { if (!cache[url]) cache[url] = fetch(url + '?v=' + V).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete cache[url]; throw e; }); return cache[url]; }
  function loadText(id) { return getJSON(`historia/${lang}/${id}.json`).catch(() => getJSON(`historia/en/${id}.json`)).catch(() => getJSON(`historia/ja/${id}.json`)); }
  let mapP = null;
  function loadMap() { if (window.HISTORIA_MAP) return Promise.resolve(); if (!mapP) mapP = new Promise(res => { const s = document.createElement('script'); s.src = 'historia/map.js?v=' + V; s.onload = res; s.onerror = res; document.head.appendChild(s); }); return mapP; }
  /* ---------- BGM (lazy; the portal's sound switch + our own mute) ---------- */
  let bgm = null, bgmFade = 0;
  const muted = () => { try { return localStorage.getItem('atlas-hist-bgm') === '0'; } catch (e) { return false; } };
  const soundOn = () => !(window.Atlas && Atlas.sfxOn && !Atlas.sfxOn());
  function fadeTo(v, ms, done) {
    if (!bgm) return; cancelAnimationFrame(bgmFade);
    const a = bgm, v0 = a.volume, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms); try { a.volume = Math.max(0, Math.min(1, v0 + (v - v0) * k)); } catch (e) {} if (k < 1) bgmFade = requestAnimationFrame(step); else if (done) done(); };
    bgmFade = requestAnimationFrame(step);
  }
  // phones: follow the ringer/silent switch (iOS Safari 16.4+ Audio Session API: 'ambient' = silenced by the mute switch, mixes with other audio)
  function quietSession() { try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (e) {} }
  quietSession();
  function bgmStart() {
    quietSession();
    if (!soundOn() || muted()) return;
    if (document.hidden || !document.hasFocus()) { away = true; if (!bgm) { try { bgm = new Audio(); bgm.loop = true; bgm.preload = 'auto'; bgm.volume = 0; bgm.src = BGM_SRC; } catch (e) { bgm = null; } } return; }   // (opened in the background: starts when the page comes into view)
    try {
      if (!bgm) { bgm = new Audio(); bgm.loop = true; bgm.preload = 'auto'; bgm.volume = 0; bgm.addEventListener('error', () => { bgm = null; }); bgm.src = BGM_SRC; }
      bgm.volume = Math.min(bgm.volume, BGM_VOL);
      const p = bgm.play(); if (p && p.catch) p.catch(() => {});
      fadeTo(BGM_VOL, 1500);
    } catch (e) { bgm = null; }
  }
  function bgmStop(ms = 1000) { away = false; if (!bgm) return; const a = bgm; fadeTo(0, ms, () => { try { a.pause(); } catch (e) {} }); }
  // the page out of view or out of focus (the same events that stop the 3D renderer: visibilitychange / blur, and pagehide):
  // the music fades out and pauses where it is; it comes back from there when the page does, if Historia is still open
  let away = false;
  function bgmAway(hidden) {
    if (!bgm) return;
    if (hidden || document.hidden) {   // hidden: no animation frames to fade with, so stop at once (even if a blur fade had begun: tab switches fire blur first)
      if (bgm.paused && !away) return;
      away = true; cancelAnimationFrame(bgmFade); try { bgm.volume = 0; bgm.pause(); } catch (e) {} return;
    }
    if (bgm.paused || away) return; away = true; const a = bgm;
    fadeTo(0, 300, () => { if (away) try { a.pause(); } catch (e) {} });
  }
  function bgmBack() {
    if (!away) return;
    if (!on || !bgm || muted() || !soundOn()) { away = false; if (bgm) { cancelAnimationFrame(bgmFade); try { bgm.pause(); } catch (e) {} } return; }
    if (document.hidden || !document.hasFocus()) return;   // not back yet (visible again but focus still elsewhere): stay away, the focus event resumes
    away = false; cancelAnimationFrame(bgmFade);
    try { const p = bgm.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    fadeTo(BGM_VOL, 500);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) bgmAway(true); else bgmBack(); });
  addEventListener('pagehide', () => bgmAway(true));
  addEventListener('blur', () => bgmAway(false));
  addEventListener('focus', bgmBack);
  addEventListener('pageshow', bgmBack);
  function paintMute() { const b = root && root.querySelector('.hs-mute'); if (!b) return; const off = muted() || !soundOn(); b.classList.toggle('off', off); b.setAttribute('aria-pressed', off ? 'false' : 'true'); b.title = u('bgm'); }

  /* ---------- open / close ---------- */
  function build() {
    root = document.createElement('div'); root.className = 'hs'; root.id = 'hist'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.innerHTML = `<div class="hs-stage"><div class="hs-hero" aria-hidden="true"><img alt=""></div><div class="hs-guide"><img alt="" decoding="async"><div class="hs-bub" aria-live="polite"><span></span><i class="ghost" aria-hidden="true"></i></div></div></div>
      <div class="hs-top"><button type="button" class="hs-mute" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17V6l11-2v11"/><circle cx="6.5" cy="17" r="2.5"/><circle cx="17.5" cy="15" r="2.5"/><path class="sl" d="M3 3l18 18"/></svg></button><button type="button" class="hs-x"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
      <section class="hs-panel"><header class="hs-hd"><span class="hs-gi"></span><span class="hs-gn"></span><span class="hs-no"></span></header><div class="hs-pages"></div>
      <nav class="hs-nav"><button type="button" class="hs-pv"><svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7"/></svg></button><div class="hs-dots"></div><button type="button" class="hs-nx"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></nav></section>`;
    document.body.appendChild(root);
    root.querySelector('.hs-x').onclick = close;
    root.querySelector('.hs-pv').onclick = () => go(idx - 1);
    root.querySelector('.hs-nx').onclick = () => go(idx + 1);
    root.querySelector('.hs-dots').onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); };
    root.querySelector('.hs-mute').onclick = () => { const m = !muted(); try { localStorage.setItem('atlas-hist-bgm', m ? '0' : '1'); } catch (e) {} if (m) bgmStop(400); else bgmStart(); paintMute(); };
    root.querySelector('.hs-guide').onclick = () => { const g = root.querySelector('.hs-guide'); g.classList.remove('hop'); void g.offsetWidth; g.classList.add('hop'); };
    // swipe between chapters (horizontal flicks; vertical drags still scroll the page)
    let s0 = null; const pn = root.querySelector('.hs-panel');
    root.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) return; s0 = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
    root.addEventListener('pointerup', e => { if (!s0 || e.pointerId !== s0.id) return; const dx = e.clientX - s0.x, dy = e.clientY - s0.y, dt = performance.now() - s0.t; s0 = null;
      if (dt < 700 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6) go(idx + ((dx < 0) !== rtl() ? 1 : -1)); });
    root.addEventListener('pointercancel', () => { s0 = null; });
    pn.addEventListener('click', e => { const f = e.target.closest('.hs-flip'); if (f) f.classList.toggle('on'); const qa = e.target.closest('[data-qa]'); if (qa) { answer(+qa.dataset.qa); return; }
      const a = e.target.closest('[data-act]'); if (!a) return; const A = a.dataset.act;
      if (A === 'back') close(); else if (A === 'play') playNow();
      else if (A === 'qretry') { const c = data && data.ch[idx]; if (c && c.k === 'quiz') { const qs = quizQs(data.ch); if (qs) c.qs = qs; c.qi = 0; c.res = []; c.got = false; quizPaint(); say(u('qsay')); } }
      else go(0); });
  }
  // open() from the board view's button, or open('ugolki') from anywhere (the game list): when that game is not the board
  // on the table, Historia runs "solo" over its own backdrop with the game's icon on stage (no 3D needed)
  const artOf = g => ctx && ctx.art ? ctx.art(g) : '../images/atlas/' + g.id + '.webp?v=32';   // (?v: the same number as app.js artSrc — bump both when the icons are re-exported)
  const nameOf = g => ctx && ctx.name && game === g ? ctx.name(g) : (g.name && (g.name[lang] || g.name.en)) || g.id;
  let solo = false, bodyOv = '', fromList = false, swapT = 0;
  // the loading bar over the page (atlas/progress.js, 2026-12-08 ユーザー「ヒストリアを読み込む際に時間がかかる際は読み込みバーを出して欲しい」)
  let bar = null, ltok = 0;
  function barStart(g) { if (bar && bar.alive) bar.cancel(); bar = window.AtlasProgress ? AtlasProgress.start({ icon: artOf(g), fit: true, at: barAt }) : null; return bar; }
  // (centred on the reading panel once it is open — the board stays clear —; on the screen while the 3D board's files come first)
  const barAt = () => { const p = on && root && root.querySelector('.hs-pages'); return p ? p.getBoundingClientRect() : null; };
  function open(id) {
    if (on) { if (typeof id !== 'string' || (game && game.id === id)) return; close(true); }
    if (typeof id === 'string') {
      const G = window.Atlas && Atlas.GAMES && Atlas.GAMES.find(x => x.id === id); if (!G || !has(id)) return;
      // (its 3D board loads first: atlas/lazy.js — with the loading bar (atlas/progress.js), which goes on through the history's own files)
      if (window.AtlasLazy && !AtlasLazy.loaded(id) && AtlasLazy.has3D(id)) { const b = barStart(G), pt = b && b.part(.7), my = ++ltok;
        AtlasLazy.need(id, f => { if (pt) pt.set(f); }).then(() => { if (my !== ltok) { if (b) b.cancel(); return; } open(id); }); return; }
      const bv = $('bv'), onBoard = bv && bv.classList.contains('on') && !bv.classList.contains('playing') && game && game.id === id;
      if (!onBoard) { let l = lang; try { l = localStorage.getItem('aicoding-lang') || (l => /^zh-(tw|hk|mo|hant)/i.test(l) ? 'zh-TW' : String(l).slice(0, 2))(navigator.language || 'ja'); } catch (e) {} lang = LANGS.includes(l) ? l : 'en'; game = G; }
      solo = !onBoard; fromList = false;
      // a game with a 3D board: open its board view first (the same path as tapping it), then Historia over it
      if (!onBoard && window.AtlasBoard && window.Table3D && Table3D.MODELS && Table3D.MODELS[id]) {
        try { AtlasBoard.open(id); } catch (e) {}
        if (game && game.id === id && $('bv') && $('bv').classList.contains('on') && Table3D.ok && Table3D.ok()) { solo = false; fromList = true; }
        else if ($('bv') && $('bv').classList.contains('on')) { fromList = true; }
      }
    } else { solo = false; fromList = false; }
    if (!game) return;
    if (!root) build();
    const g = game, my = ++tok; on = true; data = null; idx = 0;
    root.classList.toggle('solo', solo);
    if (solo) { bodyOv = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
    root.dir = rtl() ? 'rtl' : 'ltr'; root.lang = lang;
    root.style.setProperty('--gc', deep(g.color || '#c48a4a'));
    // games without a 3D board on the table (cards, puzzles): their icon floats over the empty table instead
    has3D = !solo && !!(window.Table3D && Table3D.MODELS && Table3D.MODELS[g.id] && (!Table3D.ok || Table3D.ok()));
    root.classList.toggle('no3d', !has3D);
    root.querySelector('.hs-hero img').src = !has3D ? artOf(g) : '';
    root.querySelector('.hs-x').setAttribute('aria-label', u('close')); root.querySelector('.hs-pv').setAttribute('aria-label', u('prev')); root.querySelector('.hs-nx').setAttribute('aria-label', u('next'));
    root.querySelector('.hs-mute').setAttribute('aria-label', u('bgm'));
    root.querySelector('.hs-gi').innerHTML = `<img src="${esc(artOf(g))}" alt="">`;
    root.querySelector('.hs-gn').textContent = nameOf(g);
    root.querySelector('.hs-no').textContent = '';
    root.querySelector('.hs-guide img').src = guideSrc(g.id);
    root.querySelector('.hs-dots').innerHTML = '';
    root.querySelector('.hs-pages').innerHTML = window.AtlasProgress ? '' : `<div class="hs-load"><i></i><i></i><i></i><span>${esc(u('load'))}</span></div>`;   // (the loading bar instead, when the wait is long enough to see)
    say('');
    root.classList.remove('out'); root.classList.add('on');
    setTimeout(() => { if (on) document.documentElement.classList.add('hs-open'); }, 600);   // (once the overlay covers it: the page underneath stops painting)
    if (!solo) { const bv = $('bv'); if (bv) bv.classList.add('hist'); shift(); requestAnimationFrame(() => { fit(); }); gallery(true, g); }
    if (fromList && has3D) loading3d(g.id);
    paintMute(); bgmStart();
    // the loading bar: the one the 3D board's files started, or a new one (it shows only when the wait is longer than a moment)
    const b = bar && bar.alive ? bar : barStart(g), pt = b && b.part(1), L = [getJSON(`historia/s/${g.id}.json`), loadText(g.id), loadMap(), loadFine()];
    let nd = 0; L.forEach(p => p.then(() => { if (pt && my === tok) pt.set(++nd / L.length); }, () => {}));
    Promise.all(L).then(([s, t]) => {   // (the fine land mask too: the first zoom never swaps coarse → fine mid-move)
      if (my !== tok || !on) { if (b && my === tok) b.cancel(); return; }
      const seen = !!(b && b.shown); if (b) b.done(); bar = null;
      const show = () => { if (my !== tok || !on) return;
        data = { s, t, ch: chapters(s, t) };
        root.querySelector('.hs-dots').innerHTML = data.ch.map((c, i) => `<button type="button" data-i="${i}" aria-label="${i + 1}"><i></i></button>`).join('');
        root.querySelector('.hs-pages').innerHTML = '';
        go(0, true); };
      // (a bar on screen fills to 100 % first; the first page comes in as it fades — not under it)
      if (seen) setTimeout(show, 300); else show();
    }).catch(() => { if (my !== tok) return; if (b) b.cancel(); bar = null; root.querySelector('.hs-pages').innerHTML = `<div class="hs-load err"><span>${esc(u('fail'))}</span></div>`; });
  }
  function close(swap) {
    if (!on) return; on = false; tok++; ltok++; if (bar) { bar.cancel(); bar = null; }
    if (window.Table3D && Table3D.quiet) Table3D.quiet(false);
    root.classList.remove('on'); if (!swap) root.classList.add('out');
    document.documentElement.classList.remove('hs-open');
    bgmStop(swap ? 200 : 1000);
    clearTimers();
    if (solo) { document.body.style.overflow = bodyOv; if (fromList && window.AtlasBoard) { fromList = false; setTimeout(() => AtlasBoard.close(), 0); } }
    else if (fromList) {   // opened from the game list: the whole board view (museum and all) fades straight back to the list —
      // the room is never shown; it is put back silently once the board view is gone, ready for the next board
      fromList = false; const bv = $('bv'); clearTimeout(swapT);
      if (bv) { bv.style.transition = 'opacity .32s ease'; bv.style.opacity = '0'; }
      setTimeout(() => {
        if (on) { if (bv) { bv.style.opacity = ''; bv.style.transition = ''; } return; }
        if (window.AtlasBoard) AtlasBoard.close();
        if (bv) bv.classList.remove('hist', 'hsdim');
        if (window.Table3D && Table3D.setShift) Table3D.setShift(0);
        cam(false); gallery(false, null, true);
        requestAnimationFrame(() => { if (bv) { bv.style.opacity = ''; bv.style.transition = ''; } });
      }, 340);
    }
    else {
      gallery(false);
      const bv = $('bv'); if (bv) bv.classList.remove('hist');
      if (window.Table3D && Table3D.setShift) Table3D.setShift(0);
      cam(false);
      if (ctx && ctx.fit) ctx.fit(); else if (window.Table3D && Table3D.setInset) Table3D.setInset(0);
      const b = $('bvHist'); if (b && !swap) try { b.focus({ preventScroll: true }); } catch (e) {}
    }
    setTimeout(() => { if (!on && root) { root.classList.remove('out'); root.querySelector('.hs-pages').innerHTML = ''; } }, 420);
  }
  // the 3D room becomes a museum gallery while Historia is open (Table3D.museum), swapped behind a quick fade through dark
  function gallery(onG, g, instant) {
    if (!window.Table3D || !Table3D.museum || (Table3D.ok && !Table3D.ok())) return;
    const bv = $('bv'); clearTimeout(swapT);
    const t = { title: g ? nameOf(g) : '', sub: g ? (g.name && g.name.en && lang !== 'en' ? g.name.en.toUpperCase() : 'WORLD BOARD GAME ATLAS') : '' };
    if (instant || !bv) { Table3D.museum(onG, t); if (bv) bv.classList.remove('hsdim'); return; }
    bv.classList.add('hsdim');
    swapT = setTimeout(() => { try { Table3D.museum(onG, t); } catch (e) {} requestAnimationFrame(() => bv.classList.remove('hsdim')); }, 260);
  }
  // opened from the game list: a shimmer on the stage while the board's textures are generated
  function loading3d(id) {
    const st = root.querySelector('.hs-stage'); st.classList.add('ld3d');
    const done = () => st.classList.remove('ld3d');
    const TG = window.AtlasTexGen; let p = null;
    try { p = TG && TG.idle ? TG.idle([id]) : null; } catch (e) {}
    Promise.race([p || new Promise(r => setTimeout(r, 1200)), new Promise(r => setTimeout(r, 5000))]).then(() => setTimeout(done, 450));
  }
  // the board's framing while open: phones frame it in the stage above the page; wide screens keep it full height (the canvas is shifted right in CSS)
  // the stage's final geometry for the layout the chapter is going to (phones): measured with transitions off, then the layout
  // goes back and animates there as usual — so the camera can head for its final framing from the first frame
  let finalPgH = 0;   // the page area's height in the chapter's final layout (phones), measured with the stage
  function finalRects(rd, top) {
    const st = root.querySelector('.hs-stage'), g = root.querySelector('.hs-guide'), was = [root.classList.contains('read'), root.classList.contains('top')];
    root.classList.add('snap'); root.classList.toggle('read', rd); root.classList.toggle('top', top);
    const r = st.getBoundingClientRect(), gt = g ? g.getBoundingClientRect().top : r.bottom, pgs = root.querySelector('.hs-pages'); finalPgH = pgs ? pgs.clientHeight : 0;
    root.classList.toggle('read', was[0]); root.classList.toggle('top', was[1]); void root.offsetHeight; root.classList.remove('snap'); void root.offsetHeight;
    root.classList.toggle('read', rd); root.classList.toggle('top', top);
    return { r, gt };
  }
  function fit(pre) {
    if (!on || solo || !root || !window.Table3D || !Table3D.setInset) return;
    if (phone()) {
      const st = root.querySelector('.hs-stage'), g = root.querySelector('.hs-guide'), r = pre ? pre.r : st.getBoundingClientRect(), gt = pre ? pre.gt : g ? g.getBoundingClientRect().top : r.bottom;
      // the top-down board view: the guide and its bubble sit in a strip at the bottom of the stage, and the board is framed above it
      const keep = camTop && g ? Math.max(0, Math.min(r.height * .4, r.bottom - gt + 4)) : 0;
      Table3D.setInset(Math.max(0, innerHeight - r.bottom + keep));
    }
    else Table3D.setInset(0);
  }
  // wide screens: the canvas slides away from the page so the board sits in the free part of the screen
  function shift() {   // (a shift lens in Table3D: the canvas stays put and fills the screen, the picture moves into the free part)
    if (!window.Table3D || !Table3D.setShift) return;
    const pn = root && root.querySelector('.hs-panel'); if (phone() || !pn) { Table3D.setShift(0); return; }
    const L = pn.offsetLeft, R = L + pn.offsetWidth; Table3D.setShift(rtl() ? -(innerWidth - L) / 2 : R / 2);   // (layout box: the panel's slide-in transform is ignored)
  }
  addEventListener('resize', () => { if (on) { shift(); fit(); } });
  // the 3D camera per chapter: the showcase turntable, or straight down onto the board for the board chapter
  let camTop = false, has3D = true;
  // the camera move: the final layout (stage size, the guide's strip) is settled first and the framing computed from it, so the
  // camera goes in one move straight to where it ends — nothing is re-fitted after it lands
  function cam(top, rd) {
    if (!has3D) top = false;
    const lay = root && rd !== undefined && phone() ? finalRects(rd, !!top) : null;
    if (!lay && root && rd !== undefined) root.classList.toggle('read', rd);
    if (!window.Table3D || !Table3D.play || (Table3D.ok && !Table3D.ok()) || solo) { if (root) root.classList.toggle('top', !!top); return; }
    if (top === camTop) { if (lay) fit(lay); return; }
    camTop = top;
    if (root) root.classList.toggle('top', !!top);
    fit(lay);
    try { Table3D.play(!!top, { glide: 800, ortho: true }); } catch (e) {}
  }

  /* ---------- keyboard ---------- */
  addEventListener('keydown', e => {
    if (!on) return;
    const k = e.key;
    if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'PageDown' || k === 'PageUp' || k === ' ') {
      e.preventDefault(); e.stopImmediatePropagation();
      const f = k === 'PageDown' || k === ' ' || (k === 'ArrowRight') !== rtl() && k.startsWith('Arrow');
      go(idx + (f ? 1 : -1)); return;
    }
    if (k === 'Home') { e.preventDefault(); e.stopImmediatePropagation(); go(0); }
    if (k === 'End' && data) { e.preventDefault(); e.stopImmediatePropagation(); go(data.ch.length - 1); }
  }, true);

  /* ---------- the guide's speech bubble (typed in) ---------- */
  let sayT = 0;
  function say(s) {
    const b = root.querySelector('.hs-bub'), sp = b.querySelector('span'), gh = b.querySelector('.ghost'); clearInterval(sayT);
    gh.textContent = s || '';   // (an invisible copy of the whole line: the bubble takes its final size at once while the text types in)
    if (!s) { b.classList.remove('on'); sp.textContent = ''; return; }
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    const g = root.querySelector('.hs-guide'); g.classList.remove('hop'); void g.offsetWidth; g.classList.add('hop');
    // scripts that join letters (Arabic, Devanagari) fade in whole; others are typed
    if (lang === 'ar' || lang === 'hi') { sp.textContent = s; sp.classList.remove('typing'); return; }
    const chars = [...s]; let n = 0; sp.textContent = ''; sp.classList.add('typing');
    sayT = setInterval(() => { n += lang === 'ja' || lang === 'zh' || lang === 'zh-TW' || lang === 'ko' ? 1 : 2; sp.textContent = chars.slice(0, n).join(''); if (n >= chars.length) { clearInterval(sayT); sp.classList.remove('typing'); } }, 34);
  }

  /* ---------- chapters ---------- */
  /* ---------- the quick quiz (C9, 2026-12-01): three questions from this game's own pages — a date from the timeline, a trivia
     card, a date from the legends — so every language asks from its own text. All three right: ¢50 once per game (app.js keeps W.hq) */
  const QUIZ_COINS = 50;
  let hk = null;   // app.js: { paid(id), pay(id, n), sfx(ok) }
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.random() * a.length | 0];
  const opts = (right, pool, n) => shuf([right, ...shuf([...new Set(pool.filter(x => x && x !== right))]).slice(0, n - 1)]);
  function quizQs(ch) {
    const of = (k, f) => ch.filter(c => c.k === k).flatMap(c => c[f] || []).filter(x => x && x[0] && x[1]);
    const tl = of('tl', 'tl'), tv = of('trivia', 'cards'), lg = of('legend', 'items');
    const yr = x => (String(x[0]).match(/\d{3,4}/) || [''])[0];
    const Q = [], used = new Set();
    const when = (L, pool, n) => { const c = L.filter(x => !used.has(x[1])); if (!c.length || new Set(pool).size < 3) return false; const e = pick(c); used.add(e[1]);
      Q.push({ k: 'when', lead: e[1], sub: e.length > 2 ? e[2] : '', a: e[0], o: opts(e[0], pool, n) }); return true; };
    when(tl, tl.map(x => x[0]), 4);
    // a trivia card: from the shorter answers (three of them stacked stay short on a phone), the others as the choices
    const tvs = tv.slice().sort((x, y) => x[1].length - y[1].length).slice(0, Math.max(3, Math.ceil(tv.length * .6)));
    if (tvs.length >= 3) { const e = pick(tvs); Q.push({ k: 'tv', lead: e[0], a: e[1], o: opts(e[1], tvs.map(x => x[1]), 3) }); }
    // a legend whose own text does not give its year away; its choices are the other legends' years only (a timeline date
    // can name the same find in other words — 「11世紀」 beside 「1058年」 — and would be a second right answer)
    // (only legends dated with a year: some games label theirs with a count — cube4's 「16」 — which is no date to ask)
    const lgY = lg.filter(x => yr(x)), lgOk = lgY.filter(x => !String(x[1] + x[2]).includes(yr(x)));
    if (!when(lgOk, lgY.map(x => x[0]), 4)) when(tl, tl.map(x => x[0]), 4);
    while (Q.length < 3 && when(tl, tl.map(x => x[0]), 4)) {}
    return Q.length === 3 ? Q : null;
  }
  function quizBody(c) {
    const id = game && game.id, paid = !!(hk && id && hk.paid(id));
    if (c.qi >= c.qs.length) {
      const n = c.res.filter(Boolean).length, all = n === c.qs.length;
      return `<div class="hq-res"><div class="hq-pips">${c.res.map(r => `<i class="${r ? 'ok' : 'ng'}"></i>`).join('')}</div><b class="hq-sc">${esc(u('qscore').replace('{n}', n))}</b>
        ${all && c.got ? `<div class="hq-coin"><span>¢</span>+${QUIZ_COINS}</div><small class="hq-hint">${esc(u('qget'))}</small>` : all && paid ? `<small class="hq-hint">${esc(u('qpaid'))}</small>` : ''}
        <div class="hs-acts">${all ? '' : `<button type="button" class="hs-btn" data-act="qretry">${esc(u('qretry'))}</button>`}<button type="button" class="hs-btn pri" data-act="play">${esc(u('play'))} ▶</button></div></div>`;
    }
    const q = c.qs[c.qi];
    return `<div class="hq-top"><span class="hq-n">Q${c.qi + 1}<small>/${c.qs.length}</small></span><span class="hq-pips">${c.qs.map((_, j) => `<i class="${j < c.qi ? (c.res[j] ? 'ok' : 'ng') : j === c.qi ? 'on' : ''}"></i>`).join('')}</span></div>
      <div class="hq-q"><b>${esc(q.lead)}</b>${q.sub ? `<small>${esc(q.sub)}</small>` : ''}${q.k === 'when' ? `<span class="hq-ask">${esc(u('qwhen'))}</span>` : ''}</div>
      <div class="hq-os${q.k === 'tv' ? ' long' : ''}">${q.o.map((o, j) => `<button type="button" class="hq-o" data-qa="${j}">${esc(o)}</button>`).join('')}</div>
      <p class="hq-hint">${esc(paid ? u('qpaid') : u('qhint').replace('{n}', QUIZ_COINS))}</p>`;
  }
  function quizPaint() { const c = data && data.ch[idx], box = c && c.k === 'quiz' && root.querySelector('.hs-pg:not(.leave) .hs-quiz'); if (box) { box.innerHTML = quizBody(c); box.classList.remove('nx'); void box.offsetWidth; box.classList.add('nx'); } }
  function answer(j) {
    const c = data && data.ch[idx]; if (!c || c.k !== 'quiz' || c.lock || c.qi >= c.qs.length) return;
    const q = c.qs[c.qi], ok = q.o[j] === q.a, box = root.querySelector('.hs-pg:not(.leave) .hs-quiz'); c.lock = 1; c.res[c.qi] = ok;
    if (box) box.querySelectorAll('.hq-o').forEach((b, k) => { b.disabled = true; if (q.o[k] === q.a) b.classList.add('ok'); else if (k === j) b.classList.add('ng'); });
    try { if (hk && hk.sfx) hk.sfx(ok); } catch (e) {}
    say(u(ok ? 'qok' : 'qng'));
    later(() => { c.lock = 0; c.qi++;
      if (c.qi >= c.qs.length && c.res.every(Boolean) && hk && game && !hk.paid(game.id)) c.got = hk.pay(game.id, QUIZ_COINS);
      quizPaint(); }, ok ? 850 : 1500);
  }
  // 「このゲームで遊ぶ」: Historia closes onto the game's board card (opened first when Historia ran on its own), and its play button is pressed
  function playNow() {
    const id = game && game.id; if (!id) return; fromList = false; close();
    setTimeout(() => { const bv = $('bv'); if (!(bv && bv.classList.contains('on')) && window.AtlasBoard) try { AtlasBoard.open(id); } catch (e) {}
      setTimeout(() => { const vis = x => x && x.offsetParent && !x.disabled && !x.hidden;   // (a 2D-only game — poker, the card games: the card's own Play link to its page)
        const b = ['bvGo', 'bvFull', 'bvStart'].map($).find(vis) || [...document.querySelectorAll('#bvi .R .act > a.btn')].find(vis); if (b) b.click(); }, 500); }, 420);
  }
  function chapters(s, t) {
    const L = [Object.assign({ k: 'hook' }, t.hook)];
    (t.ch || []).forEach(c => L.push(c));
    const qs = quizQs(L);   // (C9) the quick quiz just before the last page
    if (qs) { const e = L.findIndex(c => c.k === 'end'); L.splice(e < 0 ? L.length : e, 0, { k: 'quiz', t: u('qt'), say: u('qsay'), qs, qi: 0, res: [] }); }
    return L;
  }
  const timers = [];
  let pageAC = null;
  function later(f, ms) { timers.push(setTimeout(f, ms)); }
  function clearTimers() { while (timers.length) clearTimeout(timers.pop()); }
  function go(i, first) {
    if (!data) return;
    const n = data.ch.length; i = Math.max(0, Math.min(n - 1, i));
    if (i === idx && !first) return;
    const dir = first ? 1 : i > idx ? 1 : -1; idx = i; clearTimers();
    if (pageAC) pageAC.abort(); pageAC = new AbortController();   // (the outgoing page's window listeners go with it)
    const P = root.querySelector('.hs-pages'), old = P.querySelector('.hs-pg:not(.leave)');
    if (old) { old.classList.add('leave', dir > 0 ? 'l' : 'r'); setTimeout(() => old.remove(), 420); }
    const c = data.ch[i], pg = document.createElement('article'); pg.className = 'hs-pg k-' + c.k + (dir > 0 ? ' fr' : ' fl');
    pg.innerHTML = page(c, i) + (c.tip ? tipBox(c.tip) : '');
    P.appendChild(pg); P.scrollTop = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => { pg.classList.add('in'); run(pg, c); }));
    root.querySelectorAll('.hs-dots button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); });
    root.querySelector('.hs-no').textContent = String(i + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
    root.querySelector('.hs-pv').disabled = i === 0; root.querySelector('.hs-nx').disabled = i === n - 1;
    later(() => say(c.say || ''), 380);
    // the bubble takes the size of its coming line now (an invisible copy), so the layout below is already the final one
    { const gh = root.querySelector('.hs-bub .ghost'); if (gh) gh.textContent = c.say || ''; }
    // phones: the reading chapters give the page more of the screen (the 3D stage shrinks), the visual ones give it back
    const rd = !['hook', 'board', 'end'].includes(c.k);
    finalPgH = 0; cam(c.k === 'board', rd);
    // a map page is laid out and its dots drawn before it shows (final height, final framing): nothing changes until the first zoom
    if (c.k === 'origin' && pg.querySelector('.hs-st')) stepper(pg);
    mapInit(pg);
    if (window.Table3D && Table3D.quiet) Table3D.quiet(phone() && (rd || c.k === 'board') && !solo);   // (the top-down board view is still too: drawn when it moves)
  }
  // splits a title into letters (or words, for joined scripts) that rise in one after another
  function kin(s, d0 = 0) {
    const joined = lang === 'ar' || lang === 'hi';
    const parts = joined ? String(s).split(/(\s+)/) : [...String(s)];
    const html = parts.map((p, i) => /^\s+$/.test(p) ? p : `<span class="ki" style="--d:${d0 + i * (joined ? 70 : 28)}ms">${esc(p)}</span>`).join('');
    // spaced scripts: keep each word's letters together (a line could otherwise break mid-word, e.g. "hi|gher"); CJK may still wrap anywhere
    return joined ? html : html.replace(/(?:<span class="ki"[^>]*>[^<]*<\/span>)+/g, w => /[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(w) ? w : `<span style="white-space:nowrap">${w}</span>`);
  }
  const st = (i, base = 0, gap = 90) => `style="--d:${base + i * gap}ms"`;
  // a page's highlighted note (c.tip: [title, text]) — a coloured box under the page, more noticeable than a trivia card
  // (2026-11-19: foxgeese's "swap the roles and play twice" — a house rule many players use because one side has the edge)
  const tipBox = x => `<div class="hs-tip rv" style="--d:900ms"><span class="ic">★</span><div class="tx"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div></div>`;
  function page(c, i) {
    const head = `<div class="hs-kick"><span>${String(i + 1).padStart(2, '0')}</span><i></i></div><h2 class="hs-h">${kin(c.t || '')}</h2>`;
    const P = (c.p || []).map((x, j) => `<p class="rv" ${st(j, 380)}>${esc(x)}</p>`).join('');
    switch (c.k) {
      case 'hook': return `<div class="hk-art rv" ${st(0, 0)}><img src="${esc(artOf(game))}" alt=""></div><h2 class="hs-h hk-h">${kin(c.title || nameOf(game), 100)}</h2>
        <div class="hk-num rv" ${st(0, 420)}>${c.pre ? `<span class="pre">${esc(c.pre)}</span>` : ''}<b class="cnt" data-n="${esc(c.n)}">0</b>${c.unit ? `<span class="unit">${esc(c.unit)}</span>` : ''}</div>
        <p class="hk-line rv" ${st(0, 700)}>${esc(c.line || '')}</p>${(c.p || []).map((x, j) => `<p class="rv" ${st(j, 900)}>${esc(x)}</p>`).join('')}${hkFacts()}`;
      case 'origin': { const S = c.st && data.s.map && data.s.map.st ? c.st : null;
        return head + `<figure class="hs-map rv${S ? ' steps' : ''}" ${st(0, 200)}>${mapSvg(data.s.map, c.pins || [], !!S)}</figure>` + (S ? `<ol class="hs-st">${S.map((x, j) => `<li class="rv" data-i="${j}" ${st(j, 500, 110)}><button type="button"><b>${esc(x[0])}</b><small>${esc(x[1])}</small><span>${esc(x[2])}</span></button></li>`).join('')}</ol>` : P); }
      case 'tl': return head + `<ol class="hs-tl">${(c.tl || []).map((x, j) => `<li class="rv" ${st(j, 350, 170)}><b>${esc(x[0])}</b><span>${esc(x[1])}</span></li>`).join('')}</ol><p class="hs-note rv" ${st(0, 400 + (c.tl || []).length * 170)}>${esc(u('src'))}</p>`;
      case 'board': return head + `<figure class="hs-dg rv" ${st(0, 200)}>${diag(data.s.board, 1)}${c.cap ? `<figcaption>${esc(c.cap)}</figcaption>` : ''}</figure>` + P;
      case 'vars': return head + P + `<div class="hs-cards">${(c.cards || []).map((x0, j) => { let x = x0; const a = (x.length > 3 ? data.s.vars2 || [] : data.s.vars || [])[j], x4 = x.length > 3 ? [x[0], x[1] + (x[2] ? ' · ' + x[2] : ''), x[3]] : x; x = x4; return `<div class="hs-card rv" ${st(j, 420, 130)}><div class="art">${a && a.t ? diag(a, 0) : `<span class="emb">${esc(a && a.e || '')}</span>`}</div><div class="tx"><b>${esc(x[0])}</b>${x[1] ? `<small>${esc(x[1])}</small>` : ''}<span>${esc(x[2] || '')}</span></div></div>`; }).join('')}</div>`;
      case 'legend': if (c.items) return head + P + `<div class="hs-lgs">${c.items.map((x, j) => `<div class="hs-lg rv" ${st(j, 300, 110)}><b class="yr">${esc(x[0])}</b><div class="tx"><b>${esc(x[1])}</b><span>${esc(x[2])}</span></div>${x[3] ? `<div class="v"><b class="cnt" data-n="${esc(x[3])}">0</b><small>${esc(x[4] || '')}</small></div>` : ''}</div>`).join('')}</div>`;
        return head + `<div class="hs-stats">${(c.stats || []).map((x, j) => `<div class="hs-stat rv" ${st(j, 300, 140)}><div class="v"><b class="cnt" data-n="${esc(x[0])}">0</b><span>${esc(x[1] || '')}</span></div><small>${esc(x[2] || '')}</small></div>`).join('')}</div>` + P +
        `<div class="hs-cards ls">${(c.cards || []).map((x, j) => `<div class="hs-card nb rv" ${st(j, 600, 140)}><div class="tx"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div></div>`).join('')}</div>`;
      case 'trivia': return head + P + `<div class="hs-flips">${(c.cards || []).map((x, j) => `<button type="button" class="hs-flip rv" ${st(j, 350, 140)}><span class="f"><i>?</i><b>${esc(x[0])}</b><small>${esc(u('tap'))}</small></span><span class="b"><b>${esc(x[1])}</b></span></button>`).join('')}</div>`;
      case 'quiz': return head + `<div class="hs-quiz" aria-live="polite">${quizBody(c)}</div>`;
      case 'end': return `<div class="hs-end"><img class="rv" ${st(0, 0)} src="${guideSrc(game.id)}" alt=""><h2 class="hs-h">${kin(c.t || '')}</h2>${P}<div class="hs-acts rv" ${st(0, 700)}><button type="button" class="hs-btn" data-act="again">${esc(u('again'))}</button><button type="button" class="hs-btn" data-act="back">${esc(u('back'))}</button><button type="button" class="hs-btn pri" data-act="play">${esc(u('play'))} ▶</button></div></div>`;
      default: return head + P;
    }
  }
  // tall PC windows: three key dates from the timeline under the hook (first, middle, last)
  function hkFacts() {
    const tc = data && data.ch.find(c => c.k === 'tl'), T = tc && tc.tl || []; if (T.length < 3) return '';
    const pick = [T[0], T[Math.floor((T.length - 1) / 2)], T[T.length - 1]];
    return `<div class="hk-facts">${pick.map((x, j) => `<div class="rv" style="--d:${1100 + j * 140}ms"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div>`;
  }
  // per-page motion once it is on screen: count-ups, map routes, the timeline's line, pieces landing
  function run(pg, c) {
    pg.querySelectorAll('.cnt').forEach((el, j) => later(() => countUp(el), 450 + j * 160));
    if (pg.querySelector('.hs-dg svg')) { fitDg(pg); later(() => fitDg(pg), 600); }
    if (c.k === 'trivia') pg.querySelectorAll('.hs-flip').forEach((el, j) => later(() => el.classList.add('peek'), 1400 + j * 200));
  }
  function mapInit(pg) {
    const zm = pg.querySelector('.zm'); if (zm) { const mp = zm.closest('.hs-map'); zmSet(mp, zm.dataset.z, 'none'); paintDots(mp);   /* the route framing from the first frame: dots and pins share it — no separate opening zoom */ addEventListener('resize', () => { mp._F = null; zmSet(mp); }, { signal: pageAC.signal });
      // the map's measured box (fitOf) is dropped whenever the svg changes size (a late font, a scrollbar coming or going)
      if (window.ResizeObserver) { const ro = new ResizeObserver(() => { mp._F = null; }), sig = pageAC.signal; ro.observe(mp.querySelector('svg')); sig.addEventListener('abort', () => ro.disconnect(), { once: true }); } }
  }
  // a page with a board diagram: on a short window the diagram gives up height so the text never ends up under the nav bar
  function fitDg(pg) {
    const sv = pg.querySelector('.hs-dg svg'); if (!sv || !pg.isConnected) return;
    sv.style.maxWidth = '';
    const over = pg.scrollHeight - pg.clientHeight; if (over <= 1) return;
    const w = sv.getBoundingClientRect().width, h = sv.getBoundingClientRect().height; if (!h) return;
    sv.style.maxWidth = Math.max(200, Math.floor(w * (h - over - 4) / h)) + 'px';
  }
  addEventListener('resize', () => { const pg = root && root.querySelector('.hs-pg.in'); if (on && pg && pg.querySelector('.hs-dg svg')) fitDg(pg); });
  // origin chapter: the stages step through one by one (or on tap) — each lights its pin and draws the route that leads there
  function stepper(pg) {
    const L = [...pg.querySelectorAll('.hs-st li')], map = pg.querySelector('.hs-map'), pins = data.s.map.st || [], R = data.s.map.route || [];
    const P = [...map.querySelectorAll('[data-p]')], RT = [...map.querySelectorAll('.rt')];
    let k = -1, auto = true, hold = 0;
    // the map stays pinned at the top of the page (sticky, capped at ~40% of the page height); the list scrolls under it,
    // and each stage is brought up just below the map with a bit of the previous card still showing
    // the map's height: ~1/3 of the page on phones (~40% on PC), cropped around the pins rather than squashed; it is pinned only
    // when at least two or three stage cards still fit under it — otherwise it simply scrolls away with the page
    const sv = map.querySelector('svg');
    const cap = () => {
      if (!pg.isConnected) return;
      const H = finalPgH || pg.clientHeight, nat = map.clientWidth / 1.6, card = (L[0] && L[0].offsetHeight) || 70;
      // short pages (small phones, browser bars): the map gets slimmer (down to ~72 px, still cropped around the pins) rather than
      // scrolling away — it only stops being pinned when even that would leave less than ~2 cards of text
      const h = Math.round(Math.max(72, Math.min(nat, H * (phone() ? .33 : .4), H - card * 2.1)));
      map.classList.toggle('stick', H - h >= card * 1.6);
      sv.style.height = h + 'px'; sv.setAttribute('preserveAspectRatio', h < nat - 1 ? 'xMidYMid slice' : 'xMidYMid meet'); map._F = null;
      zmSet(map);
    };
    cap(); later(() => { finalPgH = 0; cap(); }, 520); addEventListener('resize', () => { map._F = null; cap(); if (k >= 0) follow(k); }, { signal: pageAC.signal });
    const y0 = map.offsetTop, stuck = () => map.classList.toggle('stuck', map.classList.contains('stick') && pg.scrollTop > y0 - 2);   // (y0: where the map sits before any scrolling)
    let sq = 0; pg.addEventListener('scroll', () => { if (!sq) sq = requestAnimationFrame(() => { sq = 0; stuck(); }); }, { passive: true });
    // the reader scrolling by hand pauses the automatic scrolling for a few seconds (it never fights them)
    const mine = () => { hold = performance.now() + 4000; if (gl) { cancelAnimationFrame(gl); gl = 0; } };
    ['wheel', 'touchmove'].forEach(e => pg.addEventListener(e, mine, { passive: true }));
    pg.addEventListener('keydown', e => { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key)) mine(); });
    const bring = (n, force) => {
      if (!force && performance.now() < hold) return;
      const li = L[n]; if (!li || pg.scrollHeight <= pg.clientHeight + 2) return;
      const prev = L[n - 1], peek = prev ? Math.min(prev.offsetHeight * .45, 44) : 0;
      const top = Math.max(0, li.offsetTop - (map.classList.contains('stick') ? map.offsetHeight : 0) - 12 - peek);
      if (Math.abs(top - pg.scrollTop) > 2) glide(top);
    };
    // a quick eased glide of our own (~0.4 s) — the native smooth scroll jumps on some phones (iOS) when the sticky map changes state
    let gl = 0;
    const glide = top => {
      if (gl) cancelAnimationFrame(gl), gl = 0;
      // (no reduced-motion shortcut: a short glide keeps the reader's place better than a jump — the user asked for it on every phone)
      const y0 = pg.scrollTop, d = top - y0, T = Math.min(560, 300 + Math.abs(d) * .4), t0 = performance.now();
      const st = now => { if (!pg.isConnected) { gl = 0; return; }
        const k = Math.min(1, (now - t0) / T), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        pg.scrollTop = y0 + d * e; gl = k < 1 ? requestAnimationFrame(st) : 0; };
      gl = requestAnimationFrame(st);
    };
    // (all the reading — the scroll target, the map's box — happens before the classes are written: one style / layout pass per
    // stage instead of one after each write)
    const set = (n, force) => { k = n; bring(n, force); const V = vis();
      L.forEach((li, j) => { li.classList.toggle('on', j === n); li.classList.toggle('past', j < n); });
      const seen = new Set(pins.slice(0, n + 1)), cur = pins[n];
      P.forEach(p => { const i = +p.dataset.p; p.classList.toggle('hot', i === cur); p.classList.toggle('seen', seen.has(i));
        if (i === cur) ping(p); });   // a ring pulses out of the stage's pin
      map.querySelectorAll('[data-l]').forEach(l => l.classList.toggle('seen', seen.has(+l.dataset.l)));
      RT.forEach((r, j) => { const [a, b] = R[j] || []; r.classList.toggle('on', seen.has(a) && seen.has(b)); });
      follow(n, V); };
    // the ring: the pin's halo stops its idle pulse (.ping) and plays one ring out (Web Animations: restarts without a reflow)
    const ping = p => { p.classList.add('ping'); const pl = p.querySelector('.pl'); if (!pl || !pl.animate) return;
      if (pl._ring) pl._ring.cancel();
      pl._ring = pl.animate([{ transform: 'scale(.8)', opacity: .6 }, { transform: 'scale(3.2)', opacity: 0 }], { duration: 900, easing: 'ease-out' }); };
    // the map follows the stages: when it is cropped (phones, short pages) it pans/zooms so the active pin — and the previous
    // one, when both fit — sit in the visible part; uncropped, the whole route stays in view. A drag or pinch on the map wins
    // until the next stage.
    const zm = map.querySelector('.zm'), zb = (zm.dataset.z.match(/-?[\d.]+/g) || [0, 0, 1]).map(Number);   // [tx, ty, z] of the route framing
    const PM = []; P.forEach(p => { const m = (p.parentNode.getAttribute('transform') || '').match(/-?[\d.]+/g); if (m) PM[+p.dataset.p] = [+m[0], +m[1]]; });
    let view = null;
    const vis = () => {   // the part of the 360×225 viewBox that is on screen (from the map's measured box: no layout read of its own)
      const F = fitOf(map); if (!F) return { x: 0, y: 0, w: 360, h: 225, crop: false };
      const w = Math.min(360, F.W / F.sc), h = Math.min(225, F.H / F.sc); return { x: (360 - w) / 2, y: (225 - h) / 2, w, h, crop: F.sl };
    };
    // pins, labels and route lines keep their on-screen size whatever the zoom: they are scaled back by (route framing ÷ zoom)
    const LB = [...map.querySelectorAll('[data-l]')], RS = RT.map(r => parseFloat(r.style.strokeWidth) || 0);
    const keepSize = (z, ms) => {
      const k = zb[2] / z, tn = `transform ${ms}ms cubic-bezier(.4,0,.2,1)`;
      P.forEach(p => { const q = PM[+p.dataset.p], o = p.parentNode; if (!q) return; o.style.transition = tn; o.style.transform = `translate(${q[0]}px,${q[1]}px) scale(${k.toFixed(4)})`; });
      LB.forEach(l => { const q = PM[+l.dataset.l]; if (!q) return; l.style.transition = tn + ',opacity .4s'; l.style.transform = `translate(${q[0]}px,${q[1]}px) scale(${k.toFixed(4)}) translate(${-q[0]}px,${-q[1]}px)`; });
      RT.forEach((r, j) => { r.style.transition = `stroke-width ${ms}ms, stroke-dashoffset 1s cubic-bezier(.5,0,.3,1)`; r.style.strokeWidth = (RS[j] * k).toFixed(4); });
    };
    const apply = (v, ms) => { view = v; keepSize(v[2], ms); zmSet(map, `translate(${v[0].toFixed(2)}px,${v[1].toFixed(2)}px) scale(${v[2].toFixed(4)})`, `transform ${ms}ms cubic-bezier(.4,0,.2,1)`); };
    // every stage frames its own neighbourhood — the active pin with the previous one (and the next, when it is close) filling
    // ~2/3 of the visible box — whatever the box's size: a small panel gets the same close focus as a big one. The whole route
    // shows only as the opening overview, before the first stage.
    const follow = (n, V0) => {
      const V = V0 || vis(), cur = pins[n]; if (!PM[cur]) return;
      const near = (a, b) => PM[a] && PM[b] && Math.hypot(PM[a][0] - PM[b][0], PM[a][1] - PM[b][1]) < 45;
      let ids = [cur]; if (PM[pins[n - 1]] && pins[n - 1] !== cur) ids.push(pins[n - 1]); if (near(cur, pins[n + 1]) && pins[n + 1] !== cur) ids.push(pins[n + 1]);
      const fitIn = list => { const xs = list.map(i => PM[i][0]), ys = list.map(i => PM[i][1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        // the pins fill the box less a margin for their labels (labels keep their screen size: ~14 units tall, up to ~90 wide)
        const aw = Math.max(V.w * .3, Math.min(V.w * .62, V.w - 170)), ah = Math.max(V.h * .25, Math.min(V.h * .58, V.h - 72));
        return { z: Math.min(aw / Math.max(1, x1 - x0), ah / Math.max(1, y1 - y0)), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
      const zMax = Math.max(V.w / 42, zb[2] * 2.2), zMin = V.w / 360;   // at most ~42° of the world across the box (or a little closer than the opening framing) (some coastline around); at least the whole width
      let f = fitIn(ids); if (ids.length > 1 && f.z < zMax * .3) f = fitIn([cur]);   // the neighbours are far apart: the active pin alone
      const z = Math.max(zMin, Math.min(zMax, f.z));
      let tx = V.x + V.w / 2 - f.cx * z, ty = V.y + V.h / 2 - f.cy * z;
      // keep the labels of the framed pins inside the box (the active one first): they keep their screen size around their pin
      const k = zb[2] / z, box = list => { let b = null; list.forEach(i => { const rc = map.querySelector(`[data-l="${i}"] rect`), q = PM[i]; if (!rc || !q) return;
        const x = +rc.getAttribute('x'), y = +rc.getAttribute('y'), w = +rc.getAttribute('width'), h = +rc.getAttribute('height');
        const xs = [q[0] + k * (x - q[0]), q[0] + k * (x + w - q[0]), q[0]], ys = [q[1] + k * (y - q[1]), q[1] + k * (y + h - q[1]), q[1]];
        const r = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; b = b ? [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])] : r; }); return b; };
      [ids, [cur]].forEach(list => { const b = box(list); if (!b) return; const m = 4;
        const L = tx + z * b[0], R = tx + z * b[2], T = ty + z * b[1], B = ty + z * b[3];
        if (R - L < V.w - 2 * m) { if (L < V.x + m) tx += V.x + m - L; else if (R > V.x + V.w - m) tx -= R - (V.x + V.w - m); }
        if (B - T < V.h - 2 * m) { if (T < V.y + m) ty += V.y + m - T; else if (B > V.y + V.h - m) ty -= B - (V.y + V.h - m); } });
      apply([tx, ty, z], 560);
    };
    // drag / pinch on the map (horizontal drags only: vertical swipes still scroll the page)
    { const pts = new Map(); let st = null;
      map.addEventListener('pointerdown', e => { if (!view) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const a = [...pts.values()];
        st = { v: view.slice(), a: a.map(x => x.slice()), d: a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0 }; });
      map.addEventListener('pointermove', e => { if (!st || !pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
        const a = [...pts.values()], F = fitOf(map), k2 = 360 / Math.max(1, F ? F.W : sv.clientWidth) * (vis().w / 360);
        if (a.length > 1 && st.d) { const d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), r = Math.max(.5, Math.min(2.5, d / st.d)), z = st.v[2] * r;
          const V = vis(), cx = V.x + V.w / 2, cy = V.y + V.h / 2; apply([cx - (cx - st.v[0]) * r, cy - (cy - st.v[1]) * r, z], 0); }
        else { const dx = (a[0][0] - st.a[0][0]) * k2, dy = (a[0][1] - st.a[0][1]) * k2; if (Math.abs(dx) > 3 || Math.abs(dy) > 3) apply([st.v[0] + dx, st.v[1] + dy, st.v[2]], 0); } });
      const up = e => { pts.delete(e.pointerId); if (!pts.size) st = null; else { const a = [...pts.values()]; st = { v: view.slice(), a, d: 0 }; } };
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => map.addEventListener(t, up)); }
    const tick = () => { if (!auto || !on || !pg.isConnected) return; if (k < L.length - 1) { set(k + 1); later(tick, 2300); } };
    // pins and labels start with CSS transforms equal to where they stand (their SVG attributes): the first stage's move then
    // animates them from there, not from the map's corner
    keepSize(zb[2], 0);
    later(tick, 1000);   // (from when the page is put in: ~0.5 s after its slide-in ends)
    L.forEach((li, j) => li.querySelector('button').onclick = () => { auto = false; set(j, true); });
  }
  function fmt(v) { try { return Math.round(v).toLocaleString(lang === 'ar' ? 'en' : lang); } catch (e) { return String(Math.round(v)); } }
  function countUp(el) {
    const raw = String(el.dataset.n || '');
    const m = raw.match(/^10\^(\d+)$/);   // 10^120: the exponent counts up
    if (m) { const N = +m[1]; el.innerHTML = '10<sup>0</sup>'; const sup = el.querySelector('sup'); tween(1300, k => { sup.textContent = fmt(N * k); }); return; }
    const N = parseFloat(raw.replace(/,/g, '')); if (!isFinite(N)) { el.textContent = raw; return; }
    const dec = (raw.split('.')[1] || '').length, yr = /^\d{4}$/.test(raw);   // 4-digit numbers (years) are not grouped
    // (2026-11-18 ユーザー：カウントアップで下の文字がブレまくる・スマホ) the number keeps the width of its final value while it
    // counts (the line around it and the text below stay put): measured once with the final text, digits all of one width
    const fin = dec ? N.toFixed(dec) : yr ? String(N) : fmt(N);
    el.style.fontVariantNumeric = 'tabular-nums'; el.style.display = 'inline-block'; el.style.textAlign = 'end'; el.textContent = fin;
    const w = el.getBoundingClientRect().width; if (w) el.style.minWidth = Math.ceil(w) + 'px';
    tween(1300, k => { el.textContent = dec ? (N * k).toFixed(dec) : yr ? String(Math.round(N * k)) : fmt(N * k); });
  }
  function tween(ms, f) { const t0 = performance.now(); const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 4); f(k >= 1 ? 1 : e); if (k < 1 && on) requestAnimationFrame(step); }; requestAnimationFrame(step); }

  /* ---------- world map (dots) with pins and routes ---------- */
  let mctx = null;
  function textW(str, fs) {   // label width in the page font (falls back to a per-character estimate)
    try { if (!mctx) mctx = document.createElement('canvas').getContext('2d'); mctx.font = `900 ${fs}px 'Zen Maru Gothic','Noto Sans Devanagari','Noto Sans Arabic',sans-serif`; const w = mctx.measureText(str).width; if (w > 0) return w; } catch (e) {}
    return [...str].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e80 ? fs : fs * .6), 0);
  }
  // the dot map: drawn into a <canvas> under the SVG in screen space — a fixed dot pitch (~8 px) whatever the zoom, so a close-up
  // shows more, finer dots and the coastlines stay recognisable instead of a few huge blobs. The land is sampled from a fine
  // mask (0.2°, loaded lazily; the coarse 1.25° one meanwhile). One render per view; during a pan/zoom the old picture moves with
  // the map and the new one (already drawn for where the map is going) fades in over it.
  const masks = {};
  function mask(M, key) {
    if (!M) return null; if (masks[key]) return masks[key];
    const rows = M.rows.split('|'), nc = Math.round(360 / M.step), g = new Uint8Array(nc * rows.length);
    rows.forEach((row, y) => { let x = 0; row.split('.').forEach((v, i) => { const n = parseInt(v, 36); if (i & 1) g.fill(1, y * nc + x, y * nc + x + n); x += n; }); });
    return masks[key] = { g, nc, nr: rows.length, step: M.step, lat0: M.lat0 };
  }
  let fineP = null;
  function loadFine() {
    if (window.HISTORIA_MAP_FINE) return Promise.resolve();
    if (!fineP) fineP = new Promise(res => { const sc = document.createElement('script'); sc.src = 'historia/map-fine.js?v=' + V; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
    return fineP;
  }
  const landAt = (m, lon, lat) => { const r = Math.floor((m.lat0 - lat) / m.step), c = Math.floor((lon + 180) / m.step); return r >= 0 && r < m.nr && c >= 0 && c < m.nc && m.g[r * m.nc + c] === 1; };
  // where the map's viewBox (360 × 225) sits in the svg box (CSS px, relative to the svg's own corner)
  // (measured once and kept on the map until its box changes — stepper's cap() and a resize clear map._F — : a stage's move writes
  // the pins' styles first, and a fresh measurement then forced a whole style + layout pass in the middle of it)
  function fitOf(map) {
    if (map._F && map.isConnected) return map._F;
    // (layout sizes, not the on-screen rects: right even while the page or the map is still sliding / scaling in)
    const sv = map.querySelector('svg'), rs = sv.getBoundingClientRect(), rm = map.getBoundingClientRect(), W = sv.clientWidth, H = sv.clientHeight;
    if (!W || !H) return null; const ks = rs.width / W || 1; const sl = (sv.getAttribute('preserveAspectRatio') || '').includes('slice'), sc = sl ? Math.max(W / 360, H / 225) : Math.min(W / 360, H / 225);
    return map._F = { W, H, sc, sl, ox: (W - 360 * sc) / 2, oy: (H - 225 * sc) / 2, left: (rs.left - rm.left) / ks, top: (rs.top - rm.top) / ks };
  }
  function drawDots(map, v, F) {
    const M = mask(window.HISTORIA_MAP_FINE, 'f') || mask(window.HISTORIA_MAP, 'c'); if (!M) return null;
    const dpr = Math.min(2, window.devicePixelRatio || 1), cv = document.createElement('canvas'); cv.className = 'dots'; cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(F.W * dpr); cv.height = Math.round(F.H * dpr); Object.assign(cv.style, { left: F.left + 'px', top: F.top + 'px', width: F.W + 'px', height: F.H + 'px' });
    const g = cv.getContext('2d'), P = F.W < 500 ? 7 : 8, r = P * .31, lat0 = (window.HISTORIA_MAP || M).lat0;
    g.scale(dpr, dpr); g.fillStyle = 'rgba(201,180,138,.9)'; g.beginPath();
    for (let y = P / 2; y < F.H; y += P) for (let x = P / 2; x < F.W; x += P) {
      const mx = ((x - F.ox) / F.sc - v[0]) / v[2], my = ((y - F.oy) / F.sc - v[1]) / v[2];
      if (landAt(M, mx - 180, lat0 - my)) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); }
    }
    g.fill(); cv._v = v.slice(); cv._fine = M === masks.f; return cv;
  }
  // the CSS transform that carries a picture drawn for view a onto view b (both [tx, ty, z] in viewBox units)
  const relT = (a, b, F) => { const k = b[2] / a[2], tx = F.ox + F.sc * b[0] - k * (F.ox + F.sc * a[0]), ty = F.oy + F.sc * b[1] - k * (F.oy + F.sc * a[1]);
    return `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${k.toFixed(5)})`; };
  function paintDots(map) { if (window.HISTORIA_MAP_FINE) return; loadFine().then(() => { if (map.isConnected) zmSet(map, null, null, true); }); }
  // sets the map group's transform (translate(tx,ty) scale(z), viewBox units) and moves / redraws the dots to match
  function zmSet(map, tr, tn, redraw) {
    const zm = map.querySelector('.zm');
    if (tr != null) { if (tn != null) zm.style.transition = tn; zm.style.transform = tr; }
    const v = ((zm.style.transform || 'translate(0px,0px) scale(1)').match(/-?[\d.]+/g) || [0, 0, 1]).map(Number); const to = [v[0] || 0, v[1] || 0, v[2] || 1];
    const F = fitOf(map); if (!F) return;
    // a redraw while the map is still moving waits for the move to end (a swap mid-move would jump the dots ahead of the pins)
    if (tr == null && map._busy && performance.now() < map._busy) { clearTimeout(map._rd); map._rd = setTimeout(() => map.isConnected && zmSet(map, null, null, redraw), map._busy - performance.now() + 20); return; }
    const old = [...map.querySelectorAll('canvas.dots')], last = old[old.length - 1];
    let ms = 0; { const d = (tn != null ? tn : getComputedStyle(zm).transition || '').match(/([\d.]+)(ms|s)/); if (d) ms = +d[1] * (d[2] === 's' ? 1000 : 1); }
    if (tr == null) ms = 0;
    const same = last && Math.abs(last._v[0] - to[0]) < .01 && Math.abs(last._v[1] - to[1]) < .01 && Math.abs(last._v[2] - to[2]) < 1e-4;
    if (same && !redraw && last._fine === !!masks.f && last.width === Math.round(F.W * Math.min(2, window.devicePixelRatio || 1)) && last.height === Math.round(F.H * Math.min(2, window.devicePixelRatio || 1))) return;
    const cv = drawDots(map, to, F); if (!cv) return;
    const sv = map.querySelector('svg'); map.insertBefore(cv, sv);
    map._busy = performance.now() + ms;
    if (!last || ms < 30) { old.forEach(c => c.remove()); return; }
    // the move: the old picture rides along with the map and fades; the new one starts where the old one is and settles
    old.slice(0, -1).forEach(c => c.remove());
    const ease = (tn || zm.style.transition || '').match(/cubic-bezier\([^)]*\)/), e = ease ? ease[0] : 'ease';
    // (the new one by Web Animations — its start needs no reflow —, the old one by its transition: it may still be mid-move)
    if (cv.animate) cv.animate([{ transform: relT(to, last._v, F), opacity: 0, easing: e }, { transform: 'none', opacity: 1 }], { duration: ms });
    // (a move started before the last one's fade-in ended — rare, quick taps — : that picture leaves from where it is now)
    const run = last.getAnimations ? last.getAnimations() : []; if (run.length) { run.forEach(a => { try { a.commitStyles(); } catch (x) {} a.cancel(); }); void last.offsetWidth; }
    last.style.transition = `transform ${ms}ms ${e}, opacity ${ms}ms ease`;
    last.style.transform = relT(last._v, to, F); last.style.opacity = '0';
    setTimeout(() => last.remove(), ms + 60);
  }
  function mapSvg(m, labels, steps) {
    if (!m || !m.pts) return '';
    const M = window.HISTORIA_MAP || { step: 1.25, lat0: 72.5 }, lat0 = M.lat0;
    const P = m.pts.map(([lon, lat]) => [lon + 180, lat0 - lat]);
    // zoom to the pins (with a margin), keeping the frame 16:10
    let x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
    const W0 = 360, H0 = 128.5;   // full map 180°W–180°E × 72.5°N–56°S
    let w = Math.max(16, (x1 - x0) * 1.35 + 8), h = Math.max(10, (y1 - y0) * 1.35 + 8);   // (a small route, e.g. one island chain: closer, 2026-11-06) if (w / h > 1.6) h = w / 1.6; else w = h * 1.6;
    w = Math.min(w, W0); h = w / 1.6;   // the frame stays 16:10, even when it is taller than the map itself
    let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; cx = Math.max(w / 2, Math.min(W0 - w / 2, cx));
    if (h >= H0) cy = (cy + H0 / 2) / 2;   // taller than the map: lean towards the pins instead of leaving them at the edge
    else cy = Math.max(h / 2, Math.min(H0 - h / 2, cy));
    cy = Math.max(y1 + 16 - h / 2, Math.min(y0 - 16 + h / 2, cy));   // keep room for labels above/below the outermost pins
    const z = W0 / w;   // scale applied to the map group
    const tx = -(cx - w / 2) * z, ty = -(cy - h / 2) * z;
    const r = 2.4 / z, fs = 10.5 / z;
    const routes = (m.route || []).map(([a, b], j) => {
      const A = P[a], B = P[b], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
      const k = .22 * L, qx = mx - dy / L * k, qy = my + dx / L * k - .1 * L;
      return `<path class="rt" pathLength="1" style="--d:${900 + j * 520}ms;stroke-width:${(1.5 / z).toFixed(3)}" d="M${A[0].toFixed(2)} ${A[1].toFixed(2)}Q${qx.toFixed(2)} ${qy.toFixed(2)} ${B[0].toFixed(2)} ${B[1].toFixed(2)}" marker-end="url(#hsArr)"/>`;
    }).join('');
    const order = m.order || P.map((_, i) => i);
    // label placement, worked out in the zoomed frame (360 × 225 units, what is finally on screen):
    // every label tries spots around its pin (sides, above/below, diagonals, then farther out with a leader line)
    // and takes the one that overlaps nothing — other labels, pins, the arcs, the frame edge
    const ox = cx - w / 2, oy = cy - h / 2, FW = W0, FH = W0 / 1.6, Z = q => [(q[0] - ox) * z, (q[1] - oy) * z];
    const PZ = P.map(Z), RZ = 2.4, FS = 10.5, PADX = 3.2, BH = FS * 1.32;
    const arcs = []; (m.route || []).forEach(([a, b]) => { const A = P[a], B = P[b], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, k = .22 * L, Q = [mx - dy / L * k, my + dx / L * k - .1 * L];
      for (let t = 0; t <= 1.0001; t += 1 / 28) { const u = 1 - t; arcs.push(Z([u * u * A[0] + 2 * u * t * Q[0] + t * t * B[0], u * u * A[1] + 2 * u * t * Q[1] + t * t * B[1]])); } });
    const tw = s => textW(s, FS) + PADX * 2;
    const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const placed = [], L = [];
    const prio = P.map((_, i) => i).sort((a, b) => order.indexOf(a) - order.indexOf(b));
    prio.forEach(i => {
      const lb = labels[i]; if (!lb) return;
      const [px, py] = PZ[i], bw = tw(lb), g = RZ + 2.5;
      let best = null;
      [0, 1, 2].forEach(ring => {
        const e = ring * 13;   // farther rings need a leader line
        [[g + e, -BH / 2], [-g - e - bw, -BH / 2], [-bw / 2, -g - e - BH], [-bw / 2, g + e], [g * .7 + e * .7, -g * .7 - e * .7 - BH], [g * .7 + e * .7, g * .7 + e * .7], [-g * .7 - e * .7 - bw, -g * .7 - e * .7 - BH], [-g * .7 - e * .7 - bw, g * .7 + e * .7]].forEach(([dx, dy], k) => {
          const b = { x: px + dx, y: py + dy, w: bw, h: BH };
          let sc = ring * 40 + k * 1.5;
          placed.forEach(o => { sc += ov(b, o) * 30; });
          PZ.forEach(([qx, qy]) => { sc += ov(b, { x: qx - RZ * 2.2, y: qy - RZ * 2.2, w: RZ * 4.4, h: RZ * 4.4 }) * 25;   /* a pin grows 1.7× while its stage is on */ });
          const inside = ov(b, { x: 2, y: 2, w: FW - 4, h: FH - 4 }); sc += (b.w * b.h - inside) * 40;
          arcs.forEach(([ax, ay]) => { if (ax > b.x - 1 && ax < b.x + b.w + 1 && ay > b.y - 1 && ay < b.y + b.h + 1) sc += 12; });
          if (!best || sc < best.sc) best = { sc, b, ring };
        });
      });
      placed.push(best.b); L[i] = best;
    });
    const U = v => (v / z).toFixed(3);   // zoomed units → map units (inside the scaled group)
    const pins = P.map((p, i) => { const o = order.indexOf(i), d = 700 + Math.max(0, o) * 520;
      return `<g transform="translate(${p[0].toFixed(2)} ${p[1].toFixed(2)})"><g class="pin" data-p="${i}" style="--d:${steps ? 600 : d}ms"><circle class="pl" r="${(r * 2.6).toFixed(3)}"/><circle class="pd" r="${r.toFixed(3)}"/></g></g>`; }).join('');
    const lbls = P.map((p, i) => { const B = L[i]; if (!B) return ''; const o = order.indexOf(i), d = 820 + Math.max(0, o) * 520, b = B.b;
      const x = b.x / z + ox, y = b.y / z + oy;
      let lead = '';
      if (B.ring) { const [px, py] = PZ[i], qx = Math.max(b.x, Math.min(b.x + b.w, px)), qy = Math.max(b.y, Math.min(b.y + b.h, py)); lead = `<path class="ld" d="M${(px / z + ox).toFixed(2)} ${(py / z + oy).toFixed(2)}L${(qx / z + ox).toFixed(2)} ${(qy / z + oy).toFixed(2)}" style="stroke-width:${U(1)}"/>`; }
      return `<g class="lbg" data-l="${i}" style="--d:${d}ms">${lead}<g class="lb"><rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${U(b.w)}" height="${U(b.h)}" rx="${U(BH / 2)}" style="stroke-width:${U(.8)}"/><text x="${(x + b.w / z / 2).toFixed(2)}" y="${(y + b.h / z / 2 + FS * .36 / z).toFixed(2)}" font-size="${U(FS)}" text-anchor="middle">${esc(labels[i])}</text></g></g>`; }).join('');
    return `<svg viewBox="0 0 ${W0} ${(W0 / 1.6).toFixed(1)}" dir="ltr" aria-hidden="true"><defs><marker id="hsArr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 1 9 5 0 9z" fill="var(--gc)"/></marker></defs>
      <g class="zm" data-z="translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${z.toFixed(3)})">${routes}${pins}${lbls}</g></svg>`;
  }

  /* ---------- board diagrams (SVG, drawn from a small spec; pieces drop in one after another) ---------- */
  const COL = { b: ['#2b2b30', '#55555c'], w: ['#fbf7ee', '#cfc6b2'], r: ['#d8423a', '#9e2a24'], y: ['#f5c23c', '#c48d13'], u: ['#3a78d8', '#23519e'], g: ['#3caf6e', '#237a4a'], p: ['#8d6bff', '#5d40c4'], o: ['#f08a2c', '#b8611a'], c: ['#13705c', '#0d4f40'], k: ['#d9b07a', '#a87b45'] };
  function piece(x, y, c, gl, R, shape, d) {
    const [f, s] = COL[c] || COL.b, sty = `style="--d:${d}ms"`;
    const W_ = (inner, rot = '') => `<g transform="translate(${x} ${y})${rot}"><g class="pc" ${sty}>${inner}</g></g>`;
    if (shape === 'sh') return W_(`<path d="M0 ${-R * .95} ${R * .72} ${-R * .6} ${R * .85} ${R * .9} ${-R * .85} ${R * .9} ${-R * .72} ${-R * .6}z" fill="#f2d79b" stroke="#a57a3a" stroke-width="${R * .08}"/>${gl ? `<text y="${R * .32}" font-size="${R * .9}" text-anchor="middle" fill="#2b2b30">${esc(gl)}</text>` : ''}`, c === 'r' ? ' rotate(180)' : '');
    if (shape === 'ch') return W_(`<text y="${R * .55}" font-size="${R * 1.75}" text-anchor="middle" fill="${c === 'w' ? '#fbf7ee' : '#2b2b30'}" stroke="${c === 'w' ? '#2b2b30' : '#fbf7ee'}" stroke-width="${R * .07}" paint-order="stroke" style="font-family:'Segoe UI Symbol','DejaVu Sans','Noto Sans Symbols2',serif">${esc(gl)}&#xFE0E;</text>`);
    if (shape === 'xq') return W_(`<circle r="${R * .92}" fill="#f6e6c2" stroke="${f}" stroke-width="${R * .12}"/><circle r="${R * .7}" fill="none" stroke="${f}" stroke-width="${R * .05}"/>${gl ? `<text y="${R * .34}" font-size="${R * .9}" text-anchor="middle" fill="${f}">${esc(gl)}</text>` : ''}`);
    if (shape === 'jg') { const o = k => { const t = Math.PI / 8 + k * Math.PI / 4, q = R * 1.02; return `${(Math.cos(t) * q).toFixed(2)},${(Math.sin(t) * q).toFixed(2)}`; }; return W_(`<polygon points="${[0, 1, 2, 3, 4, 5, 6, 7].map(o).join(' ')}" fill="#f6e6c2" stroke="${f}" stroke-width="${R * .12}"/>${gl ? `<text y="${R * .34}" font-size="${R * .9}" text-anchor="middle" fill="${f}">${esc(gl)}</text>` : ''}`); }   // janggi: octagonal pieces
    if (shape === 'tile') return W_(`<rect x="${-R * .9}" y="${-R * .9}" width="${R * 1.8}" height="${R * 1.8}" rx="${R * .25}" fill="${c === 'w' ? '#fffdf7' : f}" stroke="${c === 'w' ? '#d8c9a6' : s}" stroke-width="${R * .08}"/>${gl ? `<text y="${R * .4}" font-size="${R * 1.05}" text-anchor="middle" fill="${c === 'w' ? '#2b3044' : '#fff'}" font-weight="700">${esc(gl)}</text>` : ''}`);
    if (shape === 'sq') return W_(`<rect x="${-R}" y="${-R}" width="${R * 2}" height="${R * 2}" rx="${R * .35}" fill="${f}" stroke="${s}" stroke-width="${R * .1}"/><circle cx="${-R * .35}" cy="${-R * .35}" r="${R * .22}" fill="#fff" opacity=".45"/>`);
    return W_(`<circle r="${R}" fill="${f}" stroke="${s}" stroke-width="${R * .12}"/><circle cx="${-R * .3}" cy="${-R * .32}" r="${R * .3}" fill="#fff" opacity="${c === 'w' ? .7 : .22}"/>${gl ? `<text y="${R * .36}" font-size="${R * .95}" text-anchor="middle" fill="${c === 'w' || c === 'y' ? '#2b2b30' : '#fff'}" font-weight="700">${esc(gl)}</text>` : ''}`);
  }
  const pcs = a => (a || []).map(p => typeof p === 'string' ? p.split(',') : p).map(([x, y, c, g]) => [+x, +y, c || 'b', g]);
  const ln = (x1, y1, x2, y2, cls = 'gl', d = 0) => `<path class="${cls}" pathLength="1" style="--d:${d}ms" d="M${x1} ${y1}L${x2} ${y2}"/>`;
  function diag(s, bigOne) {
    if (!s || !s.t) return '';
    const T = s.t, PD = 26, out = [];
    let W, H, body = '', dd = 260, step = Math.max(16, Math.min(70, 1500 / Math.max(1, (s.pcs || []).length)));
    const wood = s.bg || '#e9c98f', line = s.ln || '#6b4a24';
    if (T === 'grid') {
      const n = s.w, m = s.h, cell = 30, pt = s.at !== 'cell', cols = pt ? n - 1 : n, rows = pt ? m - 1 : m;
      W = cols * cell + PD * 2; H = rows * cell + PD * 2;
      const X = i => PD + i * cell + (pt ? 0 : cell / 2), Y = j => PD + j * cell + (pt ? 0 : cell / 2);
      const mask = new Set((s.mask || []).map(a => a.join(',')));
      out.push(`<rect class="bd" x="${PD - 14}" y="${PD - 14}" width="${cols * cell + 28}" height="${rows * cell + 28}" rx="10" fill="${wood}"/>`);
      if (!pt) {
        const ends = new Map((s.ends || []).map(([i, j, k]) => [i + ',' + j, k]));
        for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (mask.has(i + ',' + j) || ends.has(i + ',' + j)) continue; const dark = s.check && (i + j) % 2 === 1;
          out.push(`<rect class="cl" style="--d:${(i + j) * 18}ms" x="${PD + i * cell}" y="${PD + j * cell}" width="${cell}" height="${cell}" fill="${dark ? (s.dark || '#8a5a32') : (s.light || 'rgba(255,255,255,.18)')}" stroke="${line}" stroke-width="${s.check ? 0 : 1.1}"/>`); }
        (s.marks || []).forEach(([i, j]) => out.push(`<rect class="cl" x="${PD + i * cell + 3}" y="${PD + j * cell + 3}" width="${cell - 6}" height="${cell - 6}" rx="4" fill="none" stroke="${line}" stroke-width="1.6" stroke-dasharray="3 2"/>`));
        /* patolli (2026-11-16): ends = the rounded squares at the arm ends ([i, j, corner] — tl / tr / br / bl, the outer corner that is
           rounded; a ring inside), tris = the squares marked with a black triangle (its point towards the centre of the board) */
        ends.forEach((k, key) => { const [i, j] = key.split(',').map(Number), x = PD + i * cell, y = PD + j * cell, c = cell, r = c * .92;
          const d = k === 'tl' ? `M${x + r} ${y}L${x + c} ${y}L${x + c} ${y + c}L${x} ${y + c}L${x} ${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
            : k === 'tr' ? `M${x} ${y}L${x + c - r} ${y}A${r} ${r} 0 0 1 ${x + c} ${y + r}L${x + c} ${y + c}L${x} ${y + c}Z`
            : k === 'br' ? `M${x} ${y}L${x + c} ${y}L${x + c} ${y + c - r}A${r} ${r} 0 0 1 ${x + c - r} ${y + c}L${x} ${y + c}Z`
            : `M${x} ${y}L${x + c} ${y}L${x + c} ${y + c}L${x + r} ${y + c}A${r} ${r} 0 0 1 ${x} ${y + c - r}Z`;
          out.push(`<path class="cl" style="--d:${(i + j) * 18}ms" d="${d}" fill="${s.light || 'rgba(255,255,255,.18)'}" stroke="${line}" stroke-width="1.1"/><circle class="cl" cx="${x + c / 2}" cy="${y + c / 2}" r="${c * .28}" fill="none" stroke="${line}" stroke-width="1" opacity=".55"/>`); });
        (s.tris || []).forEach(([i, j]) => { const cx = PD + i * cell + cell / 2, cy = PD + j * cell + cell / 2, h = cell * .36, ctr = PD + n * cell / 2, cty = PD + m * cell / 2;
          const v = Math.abs(cx - ctr) < cell * 1.1, sx = v ? 0 : Math.sign(ctr - cx), sy = v ? Math.sign(cty - cy) : 0;   // (point towards the centre along the arm)
          const pts = v ? [[cx, cy + sy * h], [cx - h, cy - sy * h], [cx + h, cy - sy * h]] : [[cx + sx * h, cy], [cx - sx * h, cy - h], [cx - sx * h, cy + h]];
          out.push(`<polygon class="cl" style="--d:${(i + j) * 18 + 200}ms" points="${pts.map(p => p.map(q => q.toFixed(1)).join(',')).join(' ')}" fill="#1b120d"/>`); });
        (s.burn || []).forEach(([i, j]) => out.push(`<g class="cl" transform="translate(${PD + i * cell + cell / 2} ${PD + j * cell + cell / 2})"><rect x="${-cell / 2 + 2}" y="${-cell / 2 + 2}" width="${cell - 4}" height="${cell - 4}" rx="4" fill="#3a2a1c"/><path d="M${-cell * .26} ${cell * .26}L${cell * .2} ${-cell * .2}M${cell * .2} ${-cell * .2}l-7 1.5M${cell * .2} ${-cell * .2}l-1.5 7" stroke="#f0c46a" stroke-width="2.2" stroke-linecap="round" fill="none"/></g>`));   // amazons: a burnt square with its arrow
        (s.ros || []).forEach(([i, j]) => out.push(`<g class="cl" transform="translate(${X(i)} ${Y(j)})">${[0, 45, 90, 135].map(a => `<ellipse rx="11" ry="3.6" transform="rotate(${a})" fill="#d8423a" opacity=".75"/>`).join('')}<circle r="3" fill="#f5c23c"/></g>`));
        if (s.box) { const [bw, bh] = s.box; for (let i = 0; i <= n; i += bw) out.push(ln(PD + i * cell, PD, PD + i * cell, PD + m * cell, 'gl th')); for (let j = 0; j <= m; j += bh) out.push(ln(PD, PD + j * cell, PD + n * cell, PD + j * cell, 'gl th')); }
      } else if (s.cross) {   // fox and geese (2026-11-16): the cross of 33 points — lines only between its points, diagonals where (i + j) is even
        const on = (i, j) => (i >= 2 && i <= 4) || (j >= 2 && j <= 4);
        for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (!on(i, j)) continue;
          if (i < n - 1 && on(i + 1, j)) out.push(ln(X(i), Y(j), X(i + 1), Y(j), 'gl', (i + j) * 20)); if (j < m - 1 && on(i, j + 1)) out.push(ln(X(i), Y(j), X(i), Y(j + 1), 'gl', (i + j) * 20));
          if ((i + j) % 2 === 0) { if (i < n - 1 && j < m - 1 && on(i + 1, j + 1)) out.push(ln(X(i), Y(j), X(i + 1), Y(j + 1), 'gl', 300)); if (i > 0 && j < m - 1 && on(i - 1, j + 1)) out.push(ln(X(i), Y(j), X(i - 1), Y(j + 1), 'gl', 300)); } }
      } else {
        for (let i = 0; i < n; i++) out.push(s.river ? ln(X(i), Y(0), X(i), Y(i === 0 || i === n - 1 ? m - 1 : 4), 'gl', i * 30) + (i === 0 || i === n - 1 ? '' : ln(X(i), Y(5), X(i), Y(m - 1), 'gl', i * 30)) : ln(X(i), Y(0), X(i), Y(m - 1), 'gl', i * 30));
        for (let j = 0; j < m; j++) out.push(ln(X(0), Y(j), X(n - 1), Y(j), 'gl', j * 30));
        if (s.diag === 'alq') { for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) if ((i + j) % 2 === 0) out.push(ln(X(i), Y(j), X(i + 1), Y(j + 1), 'gl', 300)); else out.push(ln(X(i + 1), Y(j), X(i), Y(j + 1), 'gl', 300)); }
        if (s.palace) [[3, 0], [3, 7]].forEach(([i, j]) => { out.push(ln(X(i), Y(j), X(i + 2), Y(j + 2), 'gl', 400)); out.push(ln(X(i + 2), Y(j), X(i), Y(j + 2), 'gl', 400)); });
        (s.stars || []).forEach(([i, j]) => out.push(`<circle class="cl" cx="${X(i)}" cy="${Y(j)}" r="3" fill="${line}"/>`));
        (s.marks || []).forEach(([i, j]) => out.push(`<rect class="cl" x="${X(i) - 10}" y="${Y(j) - 10}" width="20" height="20" rx="3" fill="none" stroke="${line}" stroke-width="1.6"/>`));
      }
      const R = pt ? cell * .4 : cell * .38;
      pcs(s.pcs).forEach(([i, j, c, g], k) => { body += piece(X(i), Y(j), c, g, R, s.ps, dd + k * step); });
      (s.arrows || []).forEach(([a, b, c2, d2], k) => { body += `<path class="ar" pathLength="1" style="--d:${dd + (s.pcs || []).length * step + 200 + k * 300}ms" d="M${X(a)} ${Y(b)}L${X(c2)} ${Y(d2)}" marker-end="url(#hsArr2)"/>`; });
    } else if (T === 'ludo') {   // ludo (15 × 15: four yards, the cross of track, the coloured home runs) or pachisi (19 × 19 cross, castles)
      const pach = s.rule === 'pachisi', n = pach ? 19 : 15, cell = pach ? 15 : 19, C4 = pach ? ['#f5c23c', '#d8423a', '#2b2b30', '#3caf6e'] : ['#d8423a', '#3caf6e', '#f5c23c', '#3a78d8'];
      W = H = n * cell + PD * 2; const X = i => PD + i * cell, cl = (i, j, f, d) => `<rect class="cl" style="--d:${d}ms" x="${X(i)}" y="${X(j)}" width="${cell}" height="${cell}" fill="${f}" stroke="${line}" stroke-width=".8"/>`;
      out.push(`<rect class="bd" x="${PD - 8}" y="${PD - 8}" width="${n * cell + 16}" height="${n * cell + 16}" rx="10" fill="${pach ? 'transparent' : wood}"/>`);
      if (!pach) {
        [[0, 9], [0, 0], [9, 0], [9, 9]].forEach(([x, y], k) => { out.push(`<rect class="cl" x="${X(x)}" y="${X(y)}" width="${6 * cell}" height="${6 * cell}" fill="${C4[k]}"/><rect class="cl" x="${X(x + 1)}" y="${X(y + 1)}" width="${4 * cell}" height="${4 * cell}" rx="6" fill="#fffdf6"/>`); });
        for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) { const inX = i >= 6 && i <= 8, inY = j >= 6 && j <= 8; if (!(inX || inY) || (inX && inY)) continue;
          const hc = (i === 7 && j >= 9 && j <= 13) || (i === 6 && j === 13) ? 0 : (j === 7 && i >= 1 && i <= 5) || (i === 1 && j === 6) ? 1 : (i === 7 && j >= 1 && j <= 5) || (i === 8 && j === 1) ? 2 : (j === 7 && i >= 9 && i <= 13) || (i === 13 && j === 8) ? 3 : -1;
          const f = hc < 0 ? '#fffdf6' : C4[hc]; out.push(cl(i, j, f, (i + j) * 12)); }
        const c = X(7.5); [[6, 9, 9, 9], [6, 6, 6, 9], [6, 6, 9, 6], [9, 6, 9, 9]].forEach(([a, b, e, f], k) => out.push(`<path class="cl" d="M${X(a)} ${X(b)}L${X(e)} ${X(f)}L${c} ${c}Z" fill="${C4[k]}" stroke="${line}" stroke-width=".8"/>`));
      } else {
        for (let j = 0; j < 19; j++) for (let i = 0; i < 19; i++) { const inX = i >= 8 && i <= 10, inY = j >= 8 && j <= 10; if (!(inX || inY) || (inX && inY)) continue;
          const d8 = inX ? Math.abs(j - 9) : Math.abs(i - 9), side = inX ? i - 9 : j - 9;
          out.push(cl(i, j, (d8 === 9 && side === 0) || (d8 === 6 && side !== 0) ? '#b8341f' : '#d8423a', (i + j) * 10));
          if ((d8 === 9 && side === 0) || (d8 === 6 && side !== 0)) out.push(`<path class="cl" d="M${X(i) + 2} ${X(j) + 2}L${X(i + 1) - 2} ${X(j + 1) - 2}M${X(i + 1) - 2} ${X(j) + 2}L${X(i) + 2} ${X(j + 1) - 2}" stroke="#f5d48a" stroke-width="1.2"/>`); }
        out.push(`<circle class="cl" cx="${X(9.5)}" cy="${X(9.5)}" r="${cell * 1.4}" fill="#f5d48a" stroke="${line}" stroke-width="1"/>`);
      }
      pcs(s.pcs).forEach(([i, j, c], k) => { body += piece(X(i + .5), X(j + .5), c, null, cell * .36, null, dd + k * step); });
    } else if (T === 'morris') {
      const S = 36; W = H = 6 * S + PD * 2;
      const pos = (r, k) => { const o = r * S, L = 6 * S - 2 * o, P0 = PD + o; const C = [[0, 0], [.5, 0], [1, 0], [1, .5], [1, 1], [.5, 1], [0, 1], [0, .5]][k]; return [P0 + C[0] * L, P0 + C[1] * L]; };
      out.push(`<rect class="bd" x="${PD - 16}" y="${PD - 16}" width="${6 * S + 32}" height="${6 * S + 32}" rx="10" fill="${wood}"/>`);
      const rings = s.rings || 3;
      for (let r = 0; r < rings; r++) { const o = r * S, L = 6 * S - 2 * o; out.push(`<rect class="gl" pathLength="1" style="--d:${r * 120}ms" x="${PD + o}" y="${PD + o}" width="${L}" height="${L}" fill="none"/>`); }
      if (rings > 1) [1, 3, 5, 7].forEach(k => { const a = pos(0, k), b = pos(rings - 1, k); out.push(ln(a[0], a[1], b[0], b[1], 'gl', 400)); });
      if (s.diag) [0, 2, 4, 6].forEach(k => { const a = pos(0, k), b = pos(rings - 1, k); out.push(ln(a[0], a[1], b[0], b[1], 'gl', 450)); });
      for (let r = 0; r < rings; r++) for (let k = 0; k < 8; k++) { const p = pos(r, k); out.push(`<circle class="cl" cx="${p[0]}" cy="${p[1]}" r="4" fill="${line}"/>`); }
      pcs(s.pcs).forEach(([r, k, c], j) => { const p = pos(r, k); body += piece(p[0], p[1], c, null, 12, null, dd + j * step); });
    } else if (T === 'peg') {   // peg solitaire: the round English board (33 holes in a cross), marbles, a jump arrow and the ◎ goal hole
      const cell = 30, n = 7; W = H = n * cell + PD * 2; const c0 = W / 2, X = i => PD + i * cell + cell / 2, rad = n * cell / 2 + 6;
      out.push(`<circle class="bd" cx="${c0}" cy="${c0}" r="${rad + 12}" fill="${wood}"/><circle class="cl" cx="${c0}" cy="${c0}" r="${rad + 3}" fill="none" stroke="${line}" stroke-width="5" opacity=".35"/>`);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if ((i >= 2 && i <= 4) || (j >= 2 && j <= 4)) out.push(`<circle class="cl" style="--d:${(i + j) * 18}ms" cx="${X(i)}" cy="${X(j)}" r="6.5" fill="${line}"/>`);
      if (s.goal) out.push(`<circle class="cl" cx="${X(s.goal[0])}" cy="${X(s.goal[1])}" r="13" fill="none" stroke="#e0a83a" stroke-width="2" stroke-dasharray="3 2.5"/>`);
      pcs(s.pcs).forEach(([i, j, c, g], k) => { body += piece(X(i), X(j), c, g, cell * .36, s.ps, dd + k * step); });
      (s.arrows || []).forEach(([a, b, c2, d2], k) => { body += `<path class="ar" pathLength="1" style="--d:${dd + (s.pcs || []).length * step + 200 + k * 300}ms" d="M${X(a)} ${X(b)}Q${(X(a) + X(c2)) / 2} ${Math.min(X(b), X(d2)) - 26} ${X(c2)} ${X(d2)}" marker-end="url(#hsArr2)"/>`; });
    } else if (T === 'shanghai') {   // shanghai: tiles stacked on a green mat, seen from above — each layer a little up-left, "x2,y2,z,glyph,colour"; glow = the open pair
      const tw = 26, td = 34, up = 5, TL = (s.tiles || []).map(t => t.split(',')), xs = TL.map(t => +t[0]), ys = TL.map(t => +t[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), cols = (Math.max(...xs) - x0) / 2 + 1, rows = (Math.max(...ys) - y0) / 2 + 1;
      W = cols * tw + PD * 2 + 8; H = rows * td + PD * 2 + 8;
      out.push(`<rect class="bd" x="${PD - 12}" y="${PD - 10}" width="${cols * tw + 28}" height="${rows * td + 26}" rx="8" fill="${wood}" stroke="${line}" stroke-width="2.5"/>`);
      const INK = { k: '#1d2433', r: '#c8202c', g: '#1a7a44', b: '#22489a' }, glow = new Set(s.glow || []);
      TL.map((t, i) => ({ t, i })).sort((a, b) => a.t[2] - b.t[2] || a.t[1] - b.t[1] || a.t[0] - b.t[0]).forEach(({ t, i }, k) => {
        const z = +t[2], x = PD + 4 + (t[0] - x0) / 2 * tw - z * up, y = PD + 2 + (t[1] - y0) / 2 * td - z * up, d = dd + k * step, gl = glow.has(i);
        body += `<g class="cl" style="--d:${d}ms"><rect x="${x + 3}" y="${y + 4}" width="${tw - 1}" height="${td - 1}" rx="4" fill="rgba(0,0,0,.28)"/><rect x="${x + 1.5}" y="${y + 2.5}" width="${tw - 1}" height="${td - 1}" rx="4" fill="#d9d3c0"/>` +
          `<rect x="${x}" y="${y}" width="${tw - 1}" height="${td - 1}" rx="4" fill="#fbfaf5" stroke="${gl ? '#f2b63a' : '#c9c2ad'}" stroke-width="${gl ? 2.6 : 1}"/>` +
          `<text x="${x + (tw - 1) / 2}" y="${y + td * .62}" text-anchor="middle" font-size="17" font-weight="700" fill="${INK[t[4]] || INK.k}" font-family="'Noto Serif JP','Yu Mincho',serif">${esc(t[3])}</text></g>`;
      });
    } else if (T === 'hex') {
      const n = s.n || 5, a = 13, dx = a * Math.sqrt(3), dy = a * 1.5;
      const C = (i, j) => [PD + 10 + i * dx + j * dx / 2, PD + 10 + j * dy];
      W = C(n - 1, n - 1)[0] + PD + 10; H = C(0, n - 1)[1] + PD + 10;
      const hx = (x, y, f, d) => `<path class="cl" style="--d:${d}ms" d="${[0, 1, 2, 3, 4, 5].map(k => { const t = Math.PI / 3 * k + Math.PI / 6; return (k ? 'L' : 'M') + (x + a * Math.cos(t)).toFixed(1) + ' ' + (y + a * Math.sin(t)).toFixed(1); }).join('')}z" fill="${f}" stroke="${line}" stroke-width="1.1"/>`;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [x, y] = C(i, j); out.push(hx(x, y, wood, (i + j) * 20)); }
      const e1 = C(0, 0), e2 = C(n - 1, 0), e3 = C(n - 1, n - 1), e4 = C(0, n - 1);
      out.push(`<path class="gl" pathLength="1" style="--d:200ms;stroke:#d8423a;stroke-width:4" d="M${e1[0]} ${e1[1] - a * 1.2}L${e2[0]} ${e2[1] - a * 1.2}"/><path class="gl" pathLength="1" style="--d:200ms;stroke:#d8423a;stroke-width:4" d="M${e4[0]} ${e4[1] + a * 1.2}L${e3[0]} ${e3[1] + a * 1.2}"/>`);
      out.push(`<path class="gl" pathLength="1" style="--d:300ms;stroke:#3a78d8;stroke-width:4" d="M${e1[0] - a * 1.1} ${e1[1]}L${e4[0] - a * 1.1} ${e4[1]}"/><path class="gl" pathLength="1" style="--d:300ms;stroke:#3a78d8;stroke-width:4" d="M${e2[0] + a * 1.1} ${e2[1]}L${e3[0] + a * 1.1} ${e3[1]}"/>`);
      pcs(s.pcs).forEach(([i, j, c], k) => { const [x, y] = C(i, j); body += piece(x, y, c, null, a * .62, null, dd + k * step); });
    } else if (T === 'agon') {
      const n = s.n || 5, a = 13, sq3 = Math.sqrt(3), cx = PD + 12 + a * sq3 * n + a, cy = PD + 12 + a * 1.5 * n + a;
      const C = (q, r) => [cx + a * sq3 * (q + r / 2), cy + a * 1.5 * r];
      W = cx * 2; H = cy * 2;
      const RO = a * (sq3 * n + 1.35);
      out.push(`<path class="bd" d="${[0, 1, 2, 3, 4, 5].map(k => { const t = Math.PI / 3 * k; return (k ? 'L' : 'M') + (cx + RO * Math.cos(t)).toFixed(1) + ' ' + (cy + RO * Math.sin(t)).toFixed(1); }).join('')}z" fill="${wood}" stroke="${line}" stroke-width="2"/>`);
      for (let q = -n; q <= n; q++) for (let r = -n; r <= n; r++) {
        const g = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); if (g > n) continue;
        const [x, y] = C(q, r), f = g === 0 ? (s.th || '#1e3a2c') : (g % 2 ? (s.ra || '#6c1a1c') : (s.rb || '#e7dcc0'));
        out.push(`<path class="cl" style="--d:${(n - g) * 70}ms" d="${[0, 1, 2, 3, 4, 5].map(k => { const t = Math.PI / 3 * k + Math.PI / 6; return (k ? 'L' : 'M') + (x + a * Math.cos(t)).toFixed(1) + ' ' + (y + a * Math.sin(t)).toFixed(1); }).join('')}z" fill="${f}" stroke="${line}" stroke-width="1"/>`);
      }
      pcs(s.pcs).forEach(([q, r, c, g], k) => { const [x, y] = C(q, r); body += piece(x, y, c, g ? '♛' : null, a * .66, null, dd + k * step); });
      (s.arrows || []).forEach(([q1, r1, q2, r2], k) => { const [x1, y1] = C(q1, r1), [x2, y2] = C(q2, r2); body += `<path class="ar" pathLength="1" style="--d:${dd + (s.pcs || []).length * step + 200 + k * 300}ms" d="M${x1} ${y1 + a * .7}L${x2} ${y2 - a * .2}" marker-end="url(#hsArr2)"/>`; });
    } else if (T === 'mancala') {
      const n = s.pits || 6, rows = s.rows || 2, P = 34, st0 = s.stores === false ? 0 : 1;
      W = (n + st0 * 2) * P + PD * 2; H = rows * P + PD * 2 + 6;
      out.push(`<rect class="bd" x="${PD - 8}" y="${PD - 8}" width="${(n + st0 * 2) * P + 16}" height="${rows * P + 22}" rx="${P * .6}" fill="${wood}"/>`);
      const seeds = s.seeds || [];
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
        const x = PD + (i + st0 + .5) * P, y = PD + 3 + (r + .5) * P, d = (r * n + i) * 40;
        out.push(`<circle class="cl" style="--d:${d}ms" cx="${x}" cy="${y}" r="${P * .4}" fill="rgba(80,45,15,.28)" stroke="${line}" stroke-width="1"/>`);
        const cnt = seeds[r * n + i] != null ? seeds[r * n + i] : (s.each || 4);
        for (let q = 0; q < cnt; q++) { const t = q * 2.4, rr = q ? 3 + 2.2 * Math.sqrt(q) : 0; body += `<circle class="pc sd" style="--d:${dd + (r * n + i) * 40 + q * 30}ms" cx="${(x + Math.cos(t) * Math.min(rr, 9)).toFixed(1)}" cy="${(y + Math.sin(t) * Math.min(rr, 9)).toFixed(1)}" r="3.6" fill="${['#e9eef2', '#9cd0e8', '#e6b35a', '#c9e6b0'][q % 4]}" stroke="rgba(0,0,0,.25)" stroke-width=".6"/>`; }
      }
      if (st0) [PD + P * .5, PD + (n + 1.5) * P].forEach(x => out.push(`<rect class="cl" x="${x - P * .38}" y="${PD + 6}" width="${P * .76}" height="${rows * P - 6}" rx="${P * .38}" fill="rgba(80,45,15,.28)" stroke="${line}" stroke-width="1"/>`));
    } else if (T === 'bg') {
      const P = 20, w2 = 6 * P; W = 12 * P + 16 + PD * 2; H = 200 + PD;
      out.push(`<rect class="bd" x="${PD - 10}" y="${PD - 10}" width="${12 * P + 36}" height="${H - PD + 4}" rx="8" fill="#6b3f22"/><rect x="${PD}" y="${PD}" width="${w2}" height="${H - PD * 2 + 4}" fill="#e9d2a6"/><rect x="${PD + w2 + 16}" y="${PD}" width="${w2}" height="${H - PD * 2 + 4}" fill="#e9d2a6"/>`);
      const H2 = H - PD + 4;
      const px = k => { const i = k < 12 ? 11 - k : k - 12; return PD + (i >= 6 ? 16 : 0) + i * P + P / 2; };   // point k (0-23): 0-11 bottom right→left, 12-23 top left→right
      for (let k = 0; k < 24; k++) { const x = px(k), top = k >= 12, y0 = top ? PD : H2, y1 = top ? PD + 78 : H2 - 78; out.push(`<path class="cl" style="--d:${k * 18}ms" d="M${x - P / 2} ${y0}L${x} ${y1}L${x + P / 2} ${y0}z" fill="${k % 2 ? '#a3402c' : '#2f3f55'}"/>`); }
      let j = 0; (s.pcs || []).forEach(([k, n, c]) => { for (let q = 0; q < n; q++) { const top = k >= 12, y = top ? PD + 9 + q * 16 : H2 - 9 - q * 16; body += piece(px(k), y, c, null, 8, null, dd + (j++) * 45); } });
    } else if (T === 'diamond') {   // diamond game (2026-11-30): the six-pointed star of 121 holes, three camps of marbles (Japan's three-player game) and one hop
      const dx = 17, dy = dx * .866, ROWS = [1, 2, 3, 4, 13, 12, 11, 10, 9, 10, 11, 12, 13, 4, 3, 2, 1];
      W = 12 * dx + PD * 2 + 16; H = 16 * dy + PD * 2 + 16; const cx = W / 2, cy = H / 2;
      const P = (r, k) => [cx + (k - (ROWS[r] - 1) / 2) * dx, cy + (r - 8) * dy];
      const R0 = 8.6 * dy + 10, tri = a => [0, 1, 2].map(i => { const t = a + i * 2 * Math.PI / 3; return `${(cx + Math.cos(t) * R0).toFixed(1)},${(cy + Math.sin(t) * R0).toFixed(1)}`; }).join(' ');
      out.push(`<g class="bd"><polygon points="${tri(-Math.PI / 2)}" fill="${wood}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/><polygon points="${tri(Math.PI / 2)}" fill="${wood}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/></g>`);
      const camp = (r, k) => { const n = ROWS[r]; if (r <= 3) return 'r'; if (r >= 9 && r <= 12) { const m = r - 8; if (k < m) return 'u'; if (k >= n - m) return 'g'; } return null; };
      const hop = [[9, 0], [8, 0], [7, 1]], moved = new Set(['9,0']), d0 = dd; let k2 = 0;
      ROWS.forEach((n, r) => { for (let k = 0; k < n; k++) { const [x, y] = P(r, k); out.push(`<circle class="cl" style="--d:${(r * 2 + k) * 10}ms" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="rgba(0,0,0,.38)"/>`); } });
      ROWS.forEach((n, r) => { for (let k = 0; k < n; k++) { const c = camp(r, k); if (!c || moved.has(r + ',' + k)) continue; const [x, y] = P(r, k); body += piece(x, y, c, '', 6.4, '', d0 + (k2++) * 28); } });
      const [a, b, e] = hop.map(([r, k]) => P(r, k));
      body += piece(b[0], b[1], 'r', '', 6.4, '', d0 + k2++ * 28) + piece(a[0], a[1], 'u', '', 6.4, '', d0 + k2++ * 28);
      body += `<circle class="cl" cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="9" fill="none" stroke="#f5c23c" stroke-width="1.8" stroke-dasharray="3 2.4"/>`;
      body += `<path class="ar" pathLength="1" style="--d:${d0 + k2 * 28 + 250}ms" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${(b[0] - 16).toFixed(1)} ${(b[1] - 4).toFixed(1)} ${e[0].toFixed(1)} ${e[1].toFixed(1)}" marker-end="url(#hsArr2)"/>`;
    } else if (T === 'hanafuda') {   // hanafuda (2026-11-30): the five Brights (gokō) as small cards — month 1 crane, 3 curtain, 8 moon, 11 rain, 12 phoenix
      const cs = s.cs || [1, 3, 8, 11, 12], n = cs.length, cw = 44, ch = 70, gap = 5, M = 10; W = n * cw + (n - 1) * gap + M * 2; H = ch + M * 2 + 6;
      const ART = {
        1: `<rect x="3" y="3" width="38" height="64" fill="#f3ead3"/><circle cx="29" cy="22" r="9" fill="#d23a2c"/><path d="M6 60q8-14 18-10t16 4v10H6z" fill="#2f6a3c"/><path d="M10 46q6-6 14-2M8 40q7-4 12 0" stroke="#2f6a3c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14 36q2-12 9-14 3 4-1 9l6 6q-6 4-14-1z" fill="#fff" stroke="#2b2b30" stroke-width="1"/><circle cx="22" cy="23" r="1.6" fill="#d23a2c"/>`,
        3: `<rect x="3" y="3" width="38" height="64" fill="#f3ead3"/>${[[10, 12], [22, 9], [33, 14], [15, 22], [29, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#f2a6b8"/><circle cx="${x}" cy="${y}" r="1.6" fill="#d23a2c"/>`).join('')}<path d="M3 34h38v26q-19 6-38 0z" fill="#c8323a"/><path d="M3 34h38v5H3z" fill="#7a1d22"/><path d="M12 42v16M22 42v18M32 42v16" stroke="#f3d27a" stroke-width="1.6"/>`,
        8: `<rect x="3" y="3" width="38" height="64" fill="#c8323a"/><circle cx="22" cy="24" r="13" fill="#f7f1df"/><path d="M3 44q19-14 38 0v23H3z" fill="#2b2b30"/><path d="M8 66l4-20M16 66l2-18M26 66l-1-19M34 66l-3-17" stroke="#6f6a5a" stroke-width="1.2"/>`,
        11: `<rect x="3" y="3" width="38" height="64" fill="#3a3f4c"/><path d="M28 3q-4 20 4 34M34 3q-2 16 5 28M22 3q2 12-2 20" stroke="#4c9a4a" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M6 34q8-10 18 0z" fill="#e7b232"/><path d="M15 34v18" stroke="#2b2b30" stroke-width="1.4"/><circle cx="12" cy="44" r="3.2" fill="#f2e3c5"/><path d="M8 66l3-18h4l3 18z" fill="#c8323a"/><path d="M28 60q6-6 10 0" stroke="#4c7ab8" stroke-width="2.2" fill="none"/>`,
        12: `<rect x="3" y="3" width="38" height="64" fill="#f3ead3"/>${[[12, 10], [22, 8], [32, 10]].map(([x, y]) => `<path d="M${x} ${y + 9}l-5-6 5-6 5 6z" fill="#8a5bb5"/>`).join('')}<path d="M6 30q10-4 16 4 8-10 16-6-4 10-14 12 2 8 12 14-12 2-18-8-8 4-12-2 6-2 8-8-4-2-8-6z" fill="#d23a2c"/><path d="M14 40q6-2 10 4M24 36q6 0 10 4" stroke="#f3c43a" stroke-width="1.6" fill="none"/><path d="M3 60h38v7H3z" fill="#3f7a3e"/>`
      };
      cs.forEach((m, k) => { const x = M + k * (cw + gap), y = M + 1 + (k % 2) * 3;
        body += `<g transform="translate(${x} ${y})"><g class="pc cd" style="--d:${dd + k * 170}ms"><rect width="${cw}" height="${ch}" rx="3.5" fill="#1c1a1a"/><svg x="0" y="0" width="${cw}" height="${ch}" viewBox="0 0 44 70"><clipPath id="hf${m}"><rect x="3" y="3" width="38" height="64" rx="1.5"/></clipPath><g clip-path="url(#hf${m})">${ART[m] || ART[1]}</g></svg><rect x="3" y="3" width="38" height="64" rx="1.5" fill="none" stroke="rgba(0,0,0,.25)" stroke-width=".8"/></g></g>`; });
    } else if (T === 'domino') {   // dominoes (2026-11-30): a line of double-six tiles joined end to end, doubles placed crosswise
      const ts = s.ts || [], L = 22, PIP = { 0: [], 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] };
      let len = 0; ts.forEach(([a, b]) => { len += a === b ? L + 4 : L * 2 + 4; }); W = len + 20; H = L * 2 + 20; const cy = H / 2;
      const half = (x0, y0, v, rot) => (PIP[v] || []).map(([i, j]) => { const [u, w] = rot ? [j, 2 - i] : [i, j]; return `<circle cx="${(x0 + 4.5 + u * 6.5).toFixed(1)}" cy="${(y0 + 4.5 + w * 6.5).toFixed(1)}" r="2.1" fill="#24201c"/>`; }).join('');
      let x = (W - len) / 2;
      ts.forEach(([a, b], k) => { const dbl = a === b, w = dbl ? L : L * 2, h = dbl ? L * 2 : L, x0 = x + 2, y0 = cy - h / 2;
        const pips = dbl ? half(x0 + 2, y0 + 2, a, 1) + half(x0 + 2, y0 + L, b, 1) : half(x0 + 2, y0 + 2, a, 0) + half(x0 + L, y0 + 2, b, 0);
        const div = dbl ? `<path d="M${x0 + 4} ${y0 + L} h${L - 8}" stroke="#8c7d64" stroke-width="1.2"/>` : `<path d="M${x0 + L} ${y0 + 4} v${L - 8}" stroke="#8c7d64" stroke-width="1.2"/>`;
        body += `<g class="pc" style="--d:${dd + k * 170}ms"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="3.5" fill="#fbf6ea" stroke="#b9a988" stroke-width="1.1"/>${div}${pips}</g>`; x += w + 4; });
    } else if (T === 'cards') {
      const cs = s.cs || [], n = cs.length, cw = 46, chh = 66; W = Math.max(200, n * 34 + 70); H = 130;
      cs.forEach((cd, k) => { const red = /[♥♦]/.test(cd), rk = cd.slice(0, -1), su = cd.slice(-1), ang = s.fan === false ? 0 : (k - (n - 1) / 2) * 9, x = W / 2 + (k - (n - 1) / 2) * 32, y = 70 + Math.abs(k - (n - 1) / 2) * 3;
        body += `<g transform="translate(${x} ${y}) rotate(${ang})"><g class="pc cd" style="--d:${dd + k * 160}ms"><rect x="${-cw / 2}" y="${-chh / 2}" width="${cw}" height="${chh}" rx="5" fill="#fffdf7" stroke="#cbbf9e" stroke-width="1"/><text x="${-cw / 2 + 5}" y="${-chh / 2 + 15}" font-size="13" font-weight="700" fill="${red ? '#d03a32' : '#2b2b30'}">${esc(rk)}</text><text y="12" font-size="26" text-anchor="middle" fill="${red ? '#d03a32' : '#2b2b30'}">${esc(su)}</text></g></g>`; });
    } else if (T === 'dots') {
      const n = s.w || 4, m = s.h || 4, S = 34; W = (n - 1) * S + PD * 2; H = (m - 1) * S + PD * 2;
      const X = i => PD + i * S, Y = j => PD + j * S;
      out.push(`<rect class="bd" x="${PD - 14}" y="${PD - 14}" width="${(n - 1) * S + 28}" height="${(m - 1) * S + 28}" rx="10" fill="#fffdf7" stroke="#e8dcc0"/>`);
      (s.boxes || []).forEach(([i, j, c], k) => out.push(`<rect class="pc" style="--d:${dd + 600 + k * 200}ms" x="${X(i) + 3}" y="${Y(j) + 3}" width="${S - 6}" height="${S - 6}" rx="4" fill="${(COL[c] || COL.r)[0]}" opacity=".55"/>`));
      (s.lines || []).forEach(([a, b, c2, d2, c], k) => out.push(`<path class="ar dl" pathLength="1" style="--d:${dd + k * 110}ms;stroke:${(COL[c] || COL.u)[0]}" d="M${X(a)} ${Y(b)}L${X(c2)} ${Y(d2)}"/>`));
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) out.push(`<circle cx="${X(i)}" cy="${Y(j)}" r="3.6" fill="#2b3044"/>`);
    } else if (T === 'carrom') {   // carrom: the 74 cm board (ICF markings), men at cm positions "x,y,c" (c: w | b | q red queen | s striker)
      const k = 3, F = 7 * k, B = 74 * k; W = H = B + F * 2 + PD * 2 - 20; const o = PD - 10 + F, X = v => o + (v + 37) * k;
      body += `<rect x="${PD - 10}" y="${PD - 10}" width="${B + F * 2}" height="${B + F * 2}" rx="8" fill="${s.frame || '#6a2c1a'}"/><rect x="${o}" y="${o}" width="${B}" height="${B}" rx="6" fill="${s.bg || '#ecd29c'}"/>`;
      const ink = s.ln || '#1d140e', red = s.red || '#c3271f';
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { body += `<circle cx="${X(a * 34.775)}" cy="${X(b * 34.775)}" r="${2.4 * k}" fill="#141210"/>`; });
      for (let r = 0; r < 4; r++) {
        const g = [];
        g.push(ln(X(-21.9), X(26.85), X(21.9), X(26.85), 'gl', r * 80), ln(X(-21.9), X(23.67), X(21.9), X(23.67), 'gl', r * 80));
        [-21.9, 21.9].forEach(x => g.push(`<circle cx="${X(x)}" cy="${X(25.26)}" r="${1.59 * k}" fill="${red}" stroke="${ink}" stroke-width="1"/>`));
        g.push(ln(X(9.2), X(9.2), X(28.5), X(28.5), 'gl', 300 + r * 80));
        body += `<g transform="rotate(${r * 90} ${X(0)} ${X(0)})">${g.join('')}</g>`;
      }
      body += `<circle cx="${X(0)}" cy="${X(0)}" r="${8.5 * k}" fill="none" stroke="${ink}" stroke-width="1.2"/><circle cx="${X(0)}" cy="${X(0)}" r="${1.59 * k}" fill="${red}"/>`;
      const PC = { w: ['#f2e6c8', '#a8885a'], b: ['#2a1f19', '#000'], q: ['#c3271f', '#7a1210'], s: ['#f7f4ec', '#9a9a9a'] };
      pcs(s.pcs).forEach(([x, y, c], i) => { const [f, st2] = PC[c] || PC.w, R = (c === 's' ? 2.065 : 1.59) * k; body += `<g class="pc" style="--d:${dd + i * 70}ms"><circle cx="${X(x)}" cy="${X(y)}" r="${R}" fill="${f}" stroke="${st2}" stroke-width="1.2"/><circle cx="${X(x)}" cy="${X(y)}" r="${R * .55}" fill="none" stroke="${st2}" stroke-width=".7" opacity=".6"/></g>`; });
      (s.arrows || []).forEach(([a, b, c2, d2], i) => { body += `<path class="ar" pathLength="1" style="--d:${dd + (s.pcs || []).length * 70 + 200 + i * 300}ms" d="M${X(a)} ${X(b)}L${X(c2)} ${X(d2)}" marker-end="url(#hsArr2)"/>`; });
    } else if (T === 'crokinole') {   // crokinole: the round 26-inch board (5 / 10 / 15 circles, eight pegs, the 20 hole), discs at cm "x,y,c" (c: a natural | b black | s the disc to shoot)
      const k = 3.4, RB = 33.02, RR = 38.1, RO = 40.3, B = 2 * RO * k; W = H = B + PD * 2 - 20; const o = PD - 10 + RO * k, X = v => o + v * k;
      const ink = s.ln || '#1d140e';
      body += `<circle cx="${o}" cy="${o}" r="${RO * k}" fill="${s.frame || '#5a3a1e'}"/><circle cx="${o}" cy="${o}" r="${RR * k}" fill="${s.ditch || '#24533b'}"/><circle cx="${o}" cy="${o}" r="${RB * k}" fill="${s.bg || '#ecd2a0'}"/>`;
      [30.48, 20.32, 10.16].forEach((r, i) => { body += `<circle class="dl" pathLength="1" style="--d:${dd + i * 120}ms" cx="${o}" cy="${o}" r="${r * k}" fill="none" stroke="${ink}" stroke-width="${i ? 1.1 : 1.4}"/>`; });
      for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2; body += ln(X(Math.cos(a) * 20.32), X(Math.sin(a) * 20.32), X(Math.cos(a) * 30.48), X(Math.sin(a) * 30.48), 'gl', 380 + q * 60); }
      for (let q = 0; q < 8; q++) { const a = (q + .5) * Math.PI / 4; body += `<circle cx="${X(Math.cos(a) * 10.16)}" cy="${X(Math.sin(a) * 10.16)}" r="${.75 * k}" fill="#2b2420"/>`; }
      body += `<circle cx="${o}" cy="${o}" r="${2.65 * k}" fill="${s.red || '#b8241c'}"/><circle cx="${o}" cy="${o}" r="${1.75 * k}" fill="#141210"/>`;
      const PC = { a: ['#b3312a', '#6a1410'], b: ['#221d1a', '#000'], s: ['#b3312a', '#ffd34d'] };
      pcs(s.pcs).forEach(([x, y, c], i) => { const [f, st2] = PC[c] || PC.a, R = 1.5875 * k; body += `<g class="pc" style="--d:${dd + 500 + i * 90}ms"><circle cx="${X(x)}" cy="${X(y)}" r="${R}" fill="${f}" stroke="${st2}" stroke-width="${c === 's' ? 2 : 1.2}"/><circle cx="${X(x)}" cy="${X(y)}" r="${R * .55}" fill="none" stroke="${st2}" stroke-width=".7" opacity=".6"/></g>`; });
      (s.arrows || []).forEach(([a, b, c2, d2], i) => { body += `<path class="ar" pathLength="1" style="--d:${dd + (s.pcs || []).length * 90 + 700 + i * 300}ms" d="M${X(a)} ${X(b)}L${X(c2)} ${X(d2)}" marker-end="url(#hsArr2)"/>`; });
    } else if (T === 'icereversi') {   // カーリングリバーシ (2026-12-09): the 8 × 8 slab of ice floating in its water — the house (the 3-point red
      // ring, the 2-point blue one), discs at cells "x,y,c" (cell centres x + .5; c: b black | w white | f a falling disc, faded),
      // arrows [[x0, y0, x1, y1]] in cells (a flick from outside the edge: −0.4 / 8.4)
      const S = 28, M = 1.4, B = (8 + 2 * M) * S; W = H = B + PD * 2 - 20; const o = PD - 10 + M * S, X = v => o + v * S;
      body += `<rect x="${PD - 10}" y="${PD - 10}" width="${B}" height="${B}" rx="22" fill="#0e3a57"/><rect x="${PD - 10 + 6}" y="${PD - 10 + 6}" width="${B - 12}" height="${B - 12}" rx="18" fill="none" stroke="#5fc3e8" stroke-opacity=".28" stroke-width="2"/>`;
      body += `<rect x="${X(-.12)}" y="${X(-.12)}" width="${8.24 * S}" height="${8.24 * S}" rx="4" fill="#7fd1ef" opacity=".35"/><rect x="${X(0)}" y="${X(0)}" width="${8 * S}" height="${8 * S}" rx="2" fill="#f2f8fc"/>`;
      body += `<circle class="dl" pathLength="1" style="--d:${dd}ms" cx="${X(4)}" cy="${X(4)}" r="${2.2 * S}" fill="rgba(90,150,230,.16)" stroke="#4f86d6" stroke-width="1.4"/><circle class="dl" pathLength="1" style="--d:${dd + 150}ms" cx="${X(4)}" cy="${X(4)}" r="${S}" fill="rgba(230,90,90,.18)" stroke="#d95454" stroke-width="1.4"/>`;
      for (let i = 1; i < 8; i++) body += ln(X(i), X(0), X(i), X(8), 'gl', dd + 200 + i * 20) + ln(X(0), X(i), X(8), X(i), 'gl', dd + 200 + i * 20);
      const R = .4 * S;
      pcs(s.pcs).forEach(([x, y, c], i) => { const f = c === 'f', fill = c === 'b' ? '#1d1f24' : '#f4f2ec', st2 = c === 'b' ? '#000' : '#a9adb4';
        body += `<g class="pc" style="--d:${dd + 500 + i * 90}ms"${f ? ' opacity=".45"' : ''}><circle cx="${X(+x + .5)}" cy="${X(+y + .5)}" r="${R}" fill="${f ? '#f4f2ec' : fill}" stroke="${st2}" stroke-width="1.2"/>${f ? `<circle cx="${X(+x + .5)}" cy="${X(+y + .5)}" r="${R * 1.6}" fill="none" stroke="#bfe9ff" stroke-width="1.2" stroke-dasharray="3 3"/>` : ''}</g>`; });
      (s.arrows || []).forEach(([a, b, c2, d2], i) => { body += `<path class="ar" pathLength="1" style="--d:${dd + (s.pcs || []).length * 90 + 700 + i * 300}ms" d="M${X(a)} ${X(b)}L${X(c2)} ${X(d2)}" marker-end="url(#hsArr2)"/>`; });
    } else if (T === 'molereversi') {   // モグラたたきリバーシ (2026-12-10): the 8 × 8 lawn with a hole in every square — discs "x,y,c"
      // (b | w), moles in the holes "x,y,k" (k: b black helmet | w white | h half and half), ham: "x,y" the squeaky hammer over that mole
      const S = 28, M = .7, B = (8 + 2 * M) * S; W = H = B + PD * 2 - 20; const o = PD - 10 + M * S, X = v => o + v * S;
      body += `<rect x="${PD - 10}" y="${PD - 10}" width="${B}" height="${B}" rx="16" fill="#b97a44"/><rect x="${PD - 4}" y="${PD - 4}" width="${B - 12}" height="${B - 12}" rx="12" fill="none" stroke="#8a5530" stroke-width="2"/>`;
      for (let i = 0; i < 8; i++) body += `<rect x="${X(0)}" y="${X(i)}" width="${8 * S}" height="${S}" fill="${i % 2 ? '#4aab36' : '#55b83f'}"/>`;
      for (let i = 1; i < 8; i++) body += ln(X(i), X(0), X(i), X(8), 'gl', dd + i * 20) + ln(X(0), X(i), X(8), X(i), 'gl', dd + i * 20);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) body += `<circle cx="${X(x + .5)}" cy="${X(y + .5)}" r="${S * .32}" fill="#2a190e" stroke="#9a6a40" stroke-width="2"/>`;
      const R = .4 * S;
      pcs(s.pcs).forEach(([x, y, c], i) => { body += `<g class="pc" style="--d:${dd + 300 + i * 80}ms"><circle cx="${X(+x + .5)}" cy="${X(+y + .5)}" r="${R}" fill="${c === 'b' ? '#1d1f24' : '#f4f2ec'}" stroke="${c === 'b' ? '#000' : '#a9adb4'}" stroke-width="1.2"/></g>`; });
      (s.moles || []).map(m => m.split(',')).forEach(([x, y, k], i) => {
        const cx = X(+x + .5), cy = X(+y + .5), hb = k === 'w' ? '#f4f2ec' : '#1d1f24', hw = k === 'b' ? '#1d1f24' : '#f4f2ec';
        body += `<g class="pc" style="--d:${dd + 900 + i * 140}ms"><ellipse cx="${cx}" cy="${cy + 1}" rx="${S * .3}" ry="${S * .34}" fill="#9a6a44"/><ellipse cx="${cx}" cy="${cy + 5}" rx="${S * .13}" ry="${S * .09}" fill="#f1d9b8"/><circle cx="${cx}" cy="${cy + 4}" r="2" fill="#f28aa0"/><circle cx="${cx - 4}" cy="${cy - 1}" r="1.6" fill="#1a1414"/><circle cx="${cx + 4}" cy="${cy - 1}" r="1.6" fill="#1a1414"/>`
          + `<path d="M${cx - S * .32} ${cy - 4}A${S * .32} ${S * .3} 0 0 1 ${cx} ${cy - 4 - S * .3}V${cy - 4}Z" fill="${hb}" stroke="#555" stroke-width=".8"/><path d="M${cx} ${cy - 4 - S * .3}A${S * .32} ${S * .3} 0 0 1 ${cx + S * .32} ${cy - 4}H${cx}Z" fill="${hw}" stroke="#555" stroke-width=".8"/></g>`; });
      if (s.ham) { const [hx, hy] = s.ham.split(',').map(Number), cx = X(hx + .5), cy = X(hy + .5) - S * .55;
        body += `<g class="pc" style="--d:${dd + 1700}ms" transform="rotate(-30 ${cx} ${cy})"><rect x="${cx - 2}" y="${cy - S * 1.5}" width="4" height="${S * 1.5}" rx="2" fill="#ffd23a"/><rect x="${cx - S * .45}" y="${cy - S * .2}" width="${S * .9}" height="${S * .4}" rx="${S * .12}" fill="#f0483c"/><rect x="${cx - S * .52}" y="${cy - S * .18}" width="${S * .1}" height="${S * .36}" rx="2" fill="#fff6e0"/><rect x="${cx + S * .42}" y="${cy - S * .18}" width="${S * .1}" height="${S * .36}" rx="2" fill="#fff6e0"/></g>`; }
    } else if (T === 'hockey') {   // table hockey: the rink upright (40 × 62 cm), goal slots at the ends, mallets / pucks at cm "x,y,c" (c: r red mallet | y yellow | p puck)
      const k = 4.2, FW = 40, FL = 62, FR = 2.4; W = (FW + 2 * FR) * k + PD * 2 - 20; H = (FL + 2 * FR) * k + PD * 2 - 20; const ox = W / 2, oy = H / 2, X = v => ox + v * k, Yy = v => oy + v * k;
      const ink = s.ln || '#ffffff';
      body += `<rect x="${X(-FW / 2 - FR)}" y="${Yy(-FL / 2 - FR)}" width="${(FW + 2 * FR) * k}" height="${(FL + 2 * FR) * k}" rx="6" fill="${s.frame || '#e3cfa6'}"/><rect x="${X(-FW / 2)}" y="${Yy(-FL / 2)}" width="${FW * k}" height="${FL * k}" fill="${s.bg || '#2a5aa0'}"/>`;
      for (const sg of [1, -1]) body += `<rect x="${X(-6.5)}" y="${sg > 0 ? Yy(FL / 2) : Yy(-FL / 2 - FR)}" width="${13 * k}" height="${FR * k}" fill="#101014"/>`;
      body += ln(X(-FW / 2), Yy(0), X(FW / 2), Yy(0), 'gl', dd + 100) + `<circle class="dl" pathLength="1" style="--d:${dd + 200}ms" cx="${ox}" cy="${oy}" r="${6 * k}" fill="none" stroke="${ink}" stroke-width="1.3"/>`;
      for (const sg of [1, -1]) body += `<path class="dl" pathLength="1" style="--d:${dd + 300}ms" d="M${X(-8.5)} ${Yy(sg * FL / 2)}A${8.5 * k} ${8.5 * k} 0 0 ${sg > 0 ? 1 : 0} ${X(8.5)} ${Yy(sg * FL / 2)}" fill="none" stroke="${ink}" stroke-width="1.3"/>`;
      const PC = { r: ['#e2402f', 3.1], y: ['#f2c230', 3.1], p: ['#f6f4ee', 2] };
      pcs(s.pcs).forEach(([x, y, c], i) => { const [f, r] = PC[c] || PC.p; body += `<g class="pc" style="--d:${dd + 500 + i * 90}ms"><circle cx="${X(x)}" cy="${Yy(y)}" r="${r * k}" fill="${c === 'p' ? f : '#18181c'}" stroke="${c === 'p' ? '#9aa0aa' : f}" stroke-width="${c === 'p' ? 1.2 : 3}"/>${c !== 'p' ? `<circle cx="${X(x)}" cy="${Yy(y)}" r="${1.1 * k}" fill="${f}"/>` : ''}</g>`; });
      (s.arrows || []).forEach(([a, b, c2, d2], i) => { body += `<path class="ar" pathLength="1" style="--d:${dd + (s.pcs || []).length * 90 + 700 + i * 300}ms" d="M${X(a)} ${Yy(b)}L${X(c2)} ${Yy(d2)}" marker-end="url(#hsArr2)"/>`; });
    } else if (T === 'botao') {   // futebol de botão: the field upright (104 × 167 cm), goals at the ends; pieces "x,y,c" (c: r red button | b blue | o the ball | k / K the near / far keeper)
      const k = 1.55, FW = 104, FL = 167, PS = 8, PE = 10; W = (FW + 2 * PS) * k + PD * 2 - 20; H = (FL + 2 * PE) * k + PD * 2 - 20; const ox = W / 2, oy = H / 2, X = v => ox + v * k, Yy = v => oy + v * k;
      const ink = s.ln || 'rgba(255,255,255,.92)';
      body += `<rect x="${X(-FW / 2 - PS)}" y="${Yy(-FL / 2 - PE)}" width="${(FW + 2 * PS) * k}" height="${(FL + 2 * PE) * k}" rx="6" fill="${s.frame || '#2a6a36'}"/><rect x="${X(-FW / 2)}" y="${Yy(-FL / 2)}" width="${FW * k}" height="${FL * k}" fill="${s.bg || '#2e7a3a'}" stroke="${ink}" stroke-width="1.2"/>`;
      body += ln(X(-FW / 2), Yy(0), X(FW / 2), Yy(0), 'gl', dd + 100) + `<circle class="dl" pathLength="1" style="--d:${dd + 200}ms" cx="${ox}" cy="${oy}" r="${16 * k}" fill="none" stroke="${ink}" stroke-width="1.2"/>`;
      for (const sg of [1, -1]) {
        const gy = sg * FL / 2;
        body += `<path class="dl" pathLength="1" style="--d:${dd + 300}ms" d="M${X(-30)} ${Yy(gy)}L${X(-30)} ${Yy(gy - sg * 30)}L${X(30)} ${Yy(gy - sg * 30)}L${X(30)} ${Yy(gy)}M${X(-15)} ${Yy(gy)}L${X(-15)} ${Yy(gy - sg * 11)}L${X(15)} ${Yy(gy - sg * 11)}L${X(15)} ${Yy(gy)}" fill="none" stroke="${ink}" stroke-width="1.2"/>`;
        body += `<rect x="${X(-6.25)}" y="${sg > 0 ? Yy(gy) : Yy(gy - 5)}" width="${12.5 * k}" height="${5 * k}" fill="#f4f4f0" opacity=".85"/>`;
      }
      pcs(s.pcs).forEach(([x, y, c], i) => {
        let g;
        if (c === 'o') g = `<circle cx="${X(x)}" cy="${Yy(y)}" r="${1.6 * k}" fill="#fffdf4" stroke="#7a7a70" stroke-width="1"/>`;
        else if (c === 'k' || c === 'K') g = `<rect x="${X(x - 4)}" y="${Yy(y - 1.75)}" width="${8 * k}" height="${3.5 * k}" rx="2" fill="${c === 'k' ? '#d4352a' : '#1d3b78'}"/>`;
        else g = `<circle cx="${X(x)}" cy="${Yy(y)}" r="${2.6 * k}" fill="${c === 'r' ? '#d4352a' : '#f3f1ea'}" stroke="${c === 'r' ? '#ffffff' : '#1d3b78'}" stroke-width="1.6"/>`;
        body += `<g class="pc" style="--d:${dd + 500 + i * 90}ms">${g}</g>`;
      });
      (s.arrows || []).forEach(([a, b, c2, d2], i) => { body += `<path class="ar" pathLength="1" style="--d:${dd + (s.pcs || []).length * 90 + 700 + i * 300}ms" d="M${X(a)} ${Yy(b)}L${X(c2)} ${Yy(d2)}" marker-end="url(#hsArr2)"/>`; });
    } else if (T === 'uttt') {   // ultimate tic-tac-toe (2026-12-05): the school slate in chalk — 9 small boards (b: 81 chars '.xo', board × 9 + cell),
      // w: the small boards won ('x' / 'o' / '.'), f: the board to play (framed), ln: [a, c] the big line struck through (board indices)
      const b = String(s.b || ''), w = String(s.w || ''), S3 = 66, G = 6, M = 12, c3 = S3 / 3; W = H = S3 * 3 + G * 2 + M * 2 + PD * 2 - 20;
      const BX = k => PD - 10 + M + (k % 3) * (S3 + G), BY = k => PD - 10 + M + Math.floor(k / 3) * (S3 + G), ch = '#f4f1e6', pk = '#f2a7c0';
      out.push(`<rect class="bd" x="${PD - 10}" y="${PD - 10}" width="${W - PD * 2 + 20}" height="${H - PD * 2 + 20}" rx="10" fill="#2c3a33" stroke="#9a7442" stroke-width="5"/>`);
      for (let k = 1; k < 3; k++) { const v = PD - 10 + M + k * (S3 + G) - G / 2; out.push(`<path d="M${v} ${PD - 2}V${H - PD + 2}M${PD - 2} ${v}H${W - PD + 2}" stroke="${ch}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>`); }
      for (let k = 0; k < 9; k++) { const x = BX(k), y = BY(k);
        if (+s.f === k) out.push(`<rect x="${x - 2}" y="${y - 2}" width="${S3 + 4}" height="${S3 + 4}" rx="5" fill="rgba(244,241,230,.1)" stroke="${ch}" stroke-width="1.6"/>`);
        for (let t = 1; t < 3; t++) out.push(`<path d="M${x + t * c3} ${y + 4}V${y + S3 - 4}M${x + 4} ${y + t * c3}H${x + S3 - 4}" stroke="${ch}" stroke-width="1.1" opacity=".55"/>`);
        const ow = w[k], dim = ow === 'x' || ow === 'o';
        for (let q = 0; q < 9; q++) { const c = b[k * 9 + q]; if (c !== 'x' && c !== 'o') continue; const cx = x + (q % 3 + .5) * c3, cy = y + (Math.floor(q / 3) + .5) * c3, r = c3 * .28;
          body += `<g class="pc" style="--d:${dd + (k * 9 + q) * 14}ms" opacity="${dim ? .35 : 1}">${c === 'x' ? `<path d="M${cx - r} ${cy - r}L${cx + r} ${cy + r}M${cx + r} ${cy - r}L${cx - r} ${cy + r}" stroke="${ch}" stroke-width="2" stroke-linecap="round"/>` : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${pk}" stroke-width="2"/>`}</g>`; }
        const cx = x + S3 / 2, cy = y + S3 / 2, R = S3 * .36;
        if (dim) body += `<g class="pc" style="--d:${dd + 1300 + k * 120}ms">${ow === 'x' ? `<path d="M${cx - R} ${cy - R}L${cx + R} ${cy + R}M${cx + R} ${cy - R}L${cx - R} ${cy + R}" stroke="${ch}" stroke-width="5.5" stroke-linecap="round"/>` : `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${pk}" stroke-width="5.5"/>`}</g>`;
      }
      if (s.ln) { const [a1, a2] = s.ln, x1 = BX(a1) + S3 / 2, y1 = BY(a1) + S3 / 2, x2 = BX(a2) + S3 / 2, y2 = BY(a2) + S3 / 2, dx = (x2 - x1) * .14, dy = (y2 - y1) * .14;
        body += `<path class="ar dl" pathLength="1" style="--d:${dd + 2600}ms;stroke:#ffd36a" d="M${x1 - dx} ${y1 - dy}L${x2 + dx} ${y2 + dy}" stroke-width="5" stroke-linecap="round" fill="none"/>`; }
    } else if (T === 'dice') {   // liar's dice (2026-12-05): a leather cup lifted aside and the dice of the hands (ds: [[faces…], …] one row per player),
      // hi: the face that counts (and the ones: wild) — those dice are lit; q: the bid "q × hi" shown on a felt plaque
      const ds = s.ds || [[3, 3, 5, 1, 6]], D = 30, gap = 8, rowsN = ds.length, maxN = Math.max(...ds.map(r => r.length)), hi = +s.hi || 0;
      W = Math.max(260, maxN * (D + gap) + 150); H = rowsN * (D + 14) + 70;
      const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
      out.push(`<rect class="bd" x="6" y="6" width="${W - 12}" height="${H - 12}" rx="14" fill="#1f5a3c" stroke="#5a3820" stroke-width="7"/>`);
      const cx0 = 50, cy0 = H / 2;   // the cup, turned on its side
      out.push(`<g transform="translate(${cx0} ${cy0}) rotate(-75)"><path d="M-22 -26L22 -26L28 26L-28 26Z" fill="#6b3a1e" stroke="#3a1e0c" stroke-width="2"/><ellipse cx="0" cy="26" rx="28" ry="7" fill="#1a0d06"/><path d="M-24 -10H24M-25 4H25" stroke="#e8d2a0" stroke-width="1.2" stroke-dasharray="3 2" opacity=".7"/></g>`);
      ds.forEach((row, r) => row.forEach((f, i) => {
        const x = 95 + i * (D + gap), y = 30 + r * (D + 14), lit = hi && (f === hi || (f === 1 && hi !== 1 && s.wild !== false)), d = dd + (r * 6 + i) * 130;
        body += `<g class="pc" style="--d:${d}ms"><rect x="${x}" y="${y}" width="${D}" height="${D}" rx="6" fill="${lit ? '#fff6d8' : '#ece3cf'}" stroke="${lit ? '#f0b830' : '#a08a62'}" stroke-width="${lit ? 2.6 : 1.2}"/>${(PIP[f] || []).map(([u, v]) => `<circle cx="${x + D / 2 + u * D * .26}" cy="${y + D / 2 + v * D * .26}" r="${f === 1 ? 4.2 : 2.9}" fill="${f === 1 ? '#b3322a' : '#1a120c'}"/>`).join('')}</g>`;
      }));
      if (s.q) body += `<g class="pc" style="--d:${dd + 1800}ms"><rect x="${W - 74}" y="${H / 2 - 18}" width="58" height="36" rx="10" fill="#fffdf6"/><text x="${W - 45}" y="${H / 2 + 7}" text-anchor="middle" font-size="18" font-weight="800" fill="#2b3044">${esc(String(s.q))}×${hi}</text></g>`;
    } else if (T === 'hitblow') {   // hit & blow (2026-11-16): the midnight board — the answer case at the top ("?", or the answer when s.open), rows of jewel pegs
      // (each row a string of symbol indices 0-7 in the game's colours), and each row's 2×2 pins worked out from s.ans: hits (pink) first, then blows (white).
      // The light left of a row alternates mint / pink: the two players take turns on the one board.
      const HC = ['#ff4f5e', '#ffcc33', '#3fd97a', '#3ea0ff', '#a97cff', '#ff76c4', '#ff9940', '#38e0e6'];
      const ans = String(s.ans || '0123'), n = ans.length, rows = s.rows || [], cell = 32, lw = 14, pw = 34, cH = 40;
      const bw = lw + n * cell + pw + 16, bh = cH + 16 + rows.length * cell + 10; W = bw + PD * 2; H = bh + PD * 2;
      const X = i => PD + lw + 8 + i * cell + cell / 2, Yr = r => PD + cH + 18 + r * cell + cell / 2, R = cell * .36;
      const gem = (x, y, c, d) => { const f = HC[+c] || HC[0]; return `<g class="pc" style="--d:${d}ms"><circle cx="${x}" cy="${y}" r="${R}" fill="${f}" stroke="rgba(255,255,255,.55)" stroke-width="1.4"/><circle cx="${x - R * .32}" cy="${y - R * .34}" r="${R * .3}" fill="#fff" opacity=".45"/></g>`; };
      out.push(`<rect class="bd" x="${PD}" y="${PD}" width="${bw}" height="${bh}" rx="12" fill="${s.bg || '#141d4c'}" stroke="#7fa2ff" stroke-width="2"/>`);
      // the answer case
      const cx0 = X(0) - cell / 2 + 2, cw = n * cell - 4;
      out.push(`<rect class="cl" x="${cx0}" y="${PD + 8}" width="${cw}" height="${cH - 4}" rx="8" fill="#2a3478" stroke="#c38bff" stroke-width="1.6"/>`);
      if (s.open) [...ans].forEach((c, i) => { body += gem(X(i), PD + 8 + (cH - 4) / 2, c, dd + rows.length * (n + 1) * 70 + 300 + i * 120); });
      else body += `<text class="cl" x="${cx0 + cw / 2}" y="${PD + 8 + (cH - 4) / 2 + 8}" text-anchor="middle" font-size="22" fill="#e8dcff">${Array(n).fill('?').join(' ')}</text>`;
      rows.forEach((row, r) => {
        const y = Yr(r), g = String(row), d0 = dd + r * (n + 1) * 70;
        out.push(`<circle class="cl" style="--d:${r * 40}ms" cx="${PD + lw / 2 + 4}" cy="${y}" r="3.6" fill="${r % 2 ? '#ff7ac8' : '#7df3d2'}"/>`);
        for (let i = 0; i < n; i++) out.push(`<circle class="cl" style="--d:${r * 40}ms" cx="${X(i)}" cy="${y}" r="${R * .8}" fill="#060a22" stroke="rgba(120,150,255,.45)" stroke-width="1"/>`);
        let hit = 0, blow = 0; const ca = {}, cg = {};
        for (let i = 0; i < n; i++) { if (g[i] === ans[i]) hit++; else { ca[ans[i]] = (ca[ans[i]] || 0) + 1; cg[g[i]] = (cg[g[i]] || 0) + 1; } }
        for (const k in cg) blow += Math.min(cg[k], ca[k] || 0);
        const pins = Array(hit).fill(HC.length).concat(Array(blow).fill(-1)), px = PD + lw + 8 + n * cell + 8;
        for (let q = 0; q < 4; q++) { const x = px + (q % 2) * 13 + 4, yy = y - 6.5 + Math.floor(q / 2) * 13, p = pins[q];
          out.push(`<circle class="cl" style="--d:${r * 40}ms" cx="${x}" cy="${yy}" r="3" fill="#000" opacity=".55"/>`);
          if (p !== undefined) body += `<circle class="cl" style="--d:${d0 + n * 70 + 120 + q * 60}ms" cx="${x}" cy="${yy}" r="4.4" fill="${p === -1 ? '#f4f7ff' : '#ff5aa8'}" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>`; }
        for (let i = 0; i < n; i++) body += gem(X(i), y, g[i], d0 + i * 70);
      });
    } else if (T === 'cube4') {   // 立体四目並べ (the game of the 16 posts, 2026-11-30): the four levels side by side (level 1 = the bottom, at the left), the beads of s.m
      // in turn (black first, white), the won line's cells s.win ringed in gold — the same view as the game's mini map
      const n = s.n || 4, cs = 24, gp = 16, lw = n * cs; W = PD * 2 + n * lw + (n - 1) * gp; H = PD * 2 + lw + 22;
      const ox = z => PD + z * (lw + gp), cx = c => ox(Math.floor(c / (n * n))) + (c % n) * cs + cs / 2, cy = c => PD + (Math.floor(c / n) % n) * cs + cs / 2;
      for (let z = 0; z < n; z++) {
        out.push(`<rect class="bd" x="${ox(z)}" y="${PD}" width="${lw}" height="${lw}" rx="7" fill="rgba(214,170,110,.35)" stroke="#b08a5a" stroke-width="1.6"/>`);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out.push(`<circle class="cl" style="--d:${z * 60}ms" cx="${ox(z) + i * cs + cs / 2}" cy="${PD + j * cs + cs / 2}" r="${cs * .3}" fill="none" stroke="rgba(110,120,150,.45)" stroke-width="1.1"/>`);
        out.push(`<text class="cl" x="${ox(z) + lw / 2}" y="${PD + lw + 17}" text-anchor="middle" font-size="12" font-weight="800" fill="#6a2c91">${z + 1}</text>`);
      }
      (s.m || []).forEach((c, i) => { body += `<g class="pc" style="--d:${dd + 300 + i * 110}ms"><circle cx="${cx(c)}" cy="${cy(c)}" r="${cs * .34}" fill="${i % 2 ? '#f8f0e0' : '#1d1b1a'}" stroke="#7a5a3a" stroke-width="1.2"/></g>`; });
      (s.win || []).forEach((c, i) => { body += `<circle class="pc" style="--d:${dd + 300 + (s.m || []).length * 110 + 200 + i * 140}ms" cx="${cx(c)}" cy="${cy(c)}" r="${cs * .46}" fill="none" stroke="#f5b400" stroke-width="2.6"/>`; });
    } else if (T === 'graph') {   // ひとふでライン (2026-12-01): points and lines on white; s.ink = the lines in the order the stroke draws them
      // ([edge, from]); they ink themselves one after another in green getting deeper, the pen's ring on the last point (s.n 0–100, s.e [a, b])
      const S = 2.2; W = H = 100 * S + PD * 2; const X = v => PD + v * S;
      out.push(`<rect class="bd" x="${PD - 16}" y="${PD - 16}" width="${100 * S + 32}" height="${100 * S + 32}" rx="16" fill="${s.bg || '#ffffff'}"/>`);
      s.e.forEach(([a, b]) => out.push(`<line x1="${X(s.n[a][0])}" y1="${X(s.n[a][1])}" x2="${X(s.n[b][0])}" y2="${X(s.n[b][1])}" stroke="#e2e6e3" stroke-width="6" stroke-linecap="round"/>`));
      const ink = s.ink || [], c0 = [59, 207, 110], c1 = [15, 148, 72];
      ink.forEach(([k, f], j) => { const [a, b] = s.e[k], A = f === b ? s.n[b] : s.n[a], B = f === b ? s.n[a] : s.n[b], t = ink.length > 1 ? j / (ink.length - 1) : 0, col = `rgb(${c0.map((v, i) => Math.round(v + (c1[i] - v) * t)).join(',')})`;
        body += `<path class="gl" pathLength="1" style="--d:${dd + j * 260}ms;stroke:${col};stroke-width:8.5" d="M${X(A[0])} ${X(A[1])}L${X(B[0])} ${X(B[1])}"/>`; });
      s.n.forEach(p => out.push(`<circle class="cl" cx="${X(p[0])}" cy="${X(p[1])}" r="7.5" fill="#2fbf63"/>`));
      if (s.head != null) body += `<circle class="cl" style="--d:${dd + ink.length * 260}ms" cx="${X(s.n[s.head][0])}" cy="${X(s.n[s.head][1])}" r="17" fill="rgba(47,191,99,.14)" stroke="rgba(47,191,99,.55)" stroke-width="2.5"/>`;
    } else if (T === 'golf') {   // table golf (2026-12-04): one hole of flat-top hex tiles, s.rows top (the green) → bottom (the tee), columns offset (odd ones half a tile down);
      // tiles T tee | F fairway | R rough | G green | B bunker | W water | X trees; s.cup / s.ball = [col, row], s.arrows = [[c1, r1, c2, r2]] the planned shots
      const rows = s.rows || [], nr = rows.length, nc = Math.max(0, ...rows.map(x => x.length)), a = 17, q3 = Math.sqrt(3), dep = 4;
      W = PD * 2 + a * (1.5 * (nc - 1) + 2); H = PD * 2 + q3 * a * (nr + .5) + dep;
      const C = (c, r) => [PD + a + 1.5 * a * c, PD + q3 * a / 2 + q3 * a * r + (c % 2 ? q3 * a / 2 : 0)];
      const hp = (x, y, k = 1) => [0, 1, 2, 3, 4, 5].map(i => { const t = Math.PI / 3 * i; return (i ? 'L' : 'M') + (x + a * k * Math.cos(t)).toFixed(1) + ' ' + (y + a * k * Math.sin(t)).toFixed(1); }).join('') + 'z';
      const TC = { T: ['#8fd96d', '#4d8a35'], F: ['#6cc24a', '#3f7a2c'], R: ['#4f9a3c', '#2f5f24'], G: ['#a6ea86', '#4d8a35'], B: ['#efd9a0', '#b39352'], W: ['#4aa8e0', '#2b6e9c'], X: ['#4f9a3c', '#2f5f24'] };
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
        const k = rows[r][c]; if (!TC[k]) continue;
        const [x, y] = C(c, r), [f, e] = TC[k], d = (nr - 1 - r) * 70 + c * 12;
        let deco = '';
        if (k === 'W') deco = [-1, 1].map(o => `<path d="M${(x - a * .42).toFixed(1)} ${(y + o * a * .22).toFixed(1)}q${(a * .21).toFixed(1)} ${(-a * .16).toFixed(1)} ${(a * .42).toFixed(1)} 0t${(a * .42).toFixed(1)} 0" fill="none" stroke="#d6f0ff" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>`).join('');
        else if (k === 'X') deco = [[-.3, .12, .34], [.28, -.1, .4], [.05, -.42, .28]].map(([u, v, rr]) => `<circle cx="${(x + u * a).toFixed(1)}" cy="${(y + v * a + 2).toFixed(1)}" r="${(rr * a).toFixed(1)}" fill="#1d4a1b" opacity=".35"/><circle cx="${(x + u * a).toFixed(1)}" cy="${(y + v * a).toFixed(1)}" r="${(rr * a).toFixed(1)}" fill="#2e7a2a"/>`).join('');
        else if (k === 'T') deco = [-1, 1].map(o => `<circle cx="${(x + o * a * .32).toFixed(1)}" cy="${(y - a * .1).toFixed(1)}" r="2.2" fill="#ffffff" stroke="#3a6a2a" stroke-width=".8"/>`).join('');
        else if (k === 'B') deco = `<path d="${hp(x, y, .62)}" fill="none" stroke="#d2b778" stroke-width="1" stroke-dasharray="2 2.5"/>`;
        out.push(`<g class="cl" style="--d:${d}ms"><path d="${hp(x, y + dep)}" fill="${e}"/><path d="${hp(x, y)}" fill="${f}" stroke="${e}" stroke-width="1.1"/>${deco}</g>`);
      }
      if (s.cup) { const [x, y] = C(s.cup[0], s.cup[1]);
        body += `<g class="pc" style="--d:${dd + 500}ms"><ellipse cx="${x}" cy="${y + 2}" rx="4.2" ry="2.8" fill="#16201a"/><path d="M${x} ${y + 2}V${y - a * 1.35}" stroke="#f4f1e8" stroke-width="1.8" stroke-linecap="round"/><path d="M${x + 1} ${y - a * 1.35}l${a * .9} ${a * .24}l${-a * .9} ${a * .24}z" fill="#e8304a"/></g>`; }
      if (s.ball) { const [x, y] = C(s.ball[0], s.ball[1]); body += piece(x, y + 3, 'w', null, 4.6, null, dd + 700); }
      (s.arrows || []).forEach(([c1, r1, c2, r2], i) => { const [x1, y1] = C(c1, r1), [x2, y2] = C(c2, r2);
        body += `<path class="ar" pathLength="1" style="--d:${dd + 1000 + i * 350}ms" d="M${x1.toFixed(1)} ${(y1 - 6).toFixed(1)}Q${((x1 + x2) / 2 + 14).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)} ${x2.toFixed(1)} ${(y2 + 8).toFixed(1)}" marker-end="url(#hsArr2)"/>`; });
    } else if (T === 'hive') {   // はちみつスイーパー (2026-12-07): a honeycomb of pointed-top cells (odd rows half a cell right) on a honey-wood tray —
      // s.c = ["x,y,v"]: v a number 0–6 (opened, in the order given), b a hidden bee (a wax cap; s.bee = the one that wakes), f a flower on a cap, c a closed cap
      const r = 15, hw = r * Math.sqrt(3), n = s.w || 7, m = s.h || 6; W = n * hw + hw / 2 + PD * 2; H = (m - 1) * r * 1.5 + r * 2 + PD * 2;
      const cx = (i, j) => PD + hw / 2 + i * hw + (j % 2 ? hw / 2 : 0), cy = j => PD + r + j * r * 1.5;
      const hexP = (x, y, k) => [0, 1, 2, 3, 4, 5].map(q => { const a = Math.PI / 3 * q - Math.PI / 2; return (x + Math.cos(a) * k).toFixed(1) + ',' + (y + Math.sin(a) * k).toFixed(1); }).join(' ');
      const NUM = ['#b59a63', '#3a78d8', '#2f9e55', '#d8423a', '#6a3fb8', '#a3461f', '#1f7f86'];
      out.push(`<rect class="bd" x="${PD - 12}" y="${PD - 12}" width="${W - PD * 2 + 24}" height="${H - PD * 2 + 24}" rx="14" fill="#c99a4c" stroke="#8a5e22" stroke-width="2"/>`);
      let k = 0;
      (s.c || []).forEach(t => { const [i, j, v] = t.split(','), x = cx(+i, +j), y = cy(+j);
        out.push(`<polygon points="${hexP(x, y, r - .8)}" fill="#f2b632" stroke="#b8801c" stroke-width="1.2"/><polygon points="${hexP(x, y - 1.5, r - 5)}" fill="#ffd36b" opacity=".75"/>`);
        if (/^\d$/.test(v)) { const d = dd + k++ * 120; body += `<g class="pc" style="--d:${d}ms"><polygon points="${hexP(x, y, r - .8)}" fill="#fff4d2" stroke="#e1c27e" stroke-width="1.2"/>${v !== '0' ? `<text x="${x}" y="${y + 5.5}" font-size="15" text-anchor="middle" fill="${NUM[+v]}">${v}</text>` : ''}</g>`; }
        else if (v === 'f') body += `<g class="pc" style="--d:${dd + 1400}ms">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${y - 5}" rx="3.4" ry="5.2" transform="rotate(${a} ${x} ${y})" fill="#ff8fb3"/>`).join('')}<circle cx="${x}" cy="${y}" r="3.2" fill="#ffd23f"/></g>`;
      });
      if (s.bee) { const [i, j] = s.bee, x = cx(i, j), y = cy(j);
        body += `<g class="pc" style="--d:${dd + 1700}ms"><ellipse cx="${x - 6}" cy="${y - 9}" rx="6" ry="4" fill="#fff" opacity=".85" transform="rotate(-25 ${x - 6} ${y - 9})"/><ellipse cx="${x + 6}" cy="${y - 9}" rx="6" ry="4" fill="#fff" opacity=".85" transform="rotate(25 ${x + 6} ${y - 9})"/><ellipse cx="${x}" cy="${y}" rx="10" ry="8.5" fill="#ffcf3a" stroke="#6b4a24" stroke-width="1.3"/><path d="M${x - 3} ${y - 8}v16M${x + 3} ${y - 8}v16" stroke="#5a3a1a" stroke-width="2.6"/><circle cx="${x - 3.4}" cy="${y - 1.5}" r="1.3" fill="#2b2b30"/><circle cx="${x + 3.4}" cy="${y - 1.5}" r="1.3" fill="#2b2b30"/></g>`; }
    } else if (T === 'blackhole') {   // ヴォイドスコープ (2026-12-08): the night box at the end of a game — s.w × s.h cells, s.a the holes (cells numbered
      // across), s.L the lamps' results in port order (top L→R, right T→B, bottom R→L, left B→T: 'H', 'R' or the pair's number), s.r rays
      // drawn in the order given (points in cell units, a lamp at −1 or w / h), then the holes appear
      const S = 30, n = s.w || 6, m = s.h || 6, PAIR = ['#f2b36b', '#8fc7f2', '#a8dc8f', '#f2a0b6', '#c6a8f0', '#f0d873', '#7fd6cc', '#f0a787'];
      W = (n + 2) * S + PD * 2 - 20; H = (m + 2) * S + PD * 2 - 20;
      const X = i => PD - 10 + (i + 1.5) * S, Y = j => PD - 10 + (j + 1.5) * S;
      out.push(`<rect class="bd" x="${PD - 14}" y="${PD - 14}" width="${(n + 2) * S + 8}" height="${(m + 2) * S + 8}" rx="14" fill="#1b1838" stroke="#c99a4e" stroke-width="2.4"/>`);
      out.push(`<rect x="${X(0) - S / 2}" y="${Y(0) - S / 2}" width="${n * S}" height="${m * S}" fill="#2a2556" stroke="#8f86d8" stroke-opacity=".45"/>`);
      for (let i = 1; i < n; i++) out.push(`<line x1="${X(i) - S / 2}" x2="${X(i) - S / 2}" y1="${Y(0) - S / 2}" y2="${Y(m - 1) + S / 2}" stroke="#8f86d8" stroke-opacity=".3"/>`);
      for (let j = 1; j < m; j++) out.push(`<line y1="${Y(j) - S / 2}" y2="${Y(j) - S / 2}" x1="${X(0) - S / 2}" x2="${X(n - 1) + S / 2}" stroke="#8f86d8" stroke-opacity=".3"/>`);
      const port = p => p < n ? [p, -1] : p < n + m ? [n, p - n] : p < 2 * n + m ? [n - 1 - (p - n - m), m] : [-1, m - 1 - (p - 2 * n - m)];
      (s.L || []).forEach((v, p) => { const [i, j] = port(p), x = X(i), y = Y(j);
        let face = `<circle cx="${x}" cy="${y}" r="9.5" fill="#2a2650"/>`;
        if (v === 'H') face = `<circle cx="${x}" cy="${y}" r="9.5" fill="#f6d6e6"/><circle cx="${x}" cy="${y}" r="5" fill="#0a0814"/>`;
        else if (v === 'R') face = `<circle cx="${x}" cy="${y}" r="9.5" fill="#fff2cf"/><path d="M${x - 3.5} ${y + 5}V${y - 1}a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="#3a2d10" stroke-width="1.9" stroke-linecap="round"/><path d="M${x + .8} ${y + .8}h5.4l-2.7 3.6z" fill="#3a2d10"/>`;
        else if (v !== '' && v != null) face = `<circle cx="${x}" cy="${y}" r="9.5" fill="${PAIR[(+v - 1) % PAIR.length]}"/><text x="${x}" y="${y + 4.2}" font-size="12" text-anchor="middle" fill="#1b1630">${esc(v)}</text>`;
        out.push(`<g class="cl" style="--d:${p * 25}ms"><circle cx="${x}" cy="${y}" r="12" fill="#d3aa5e"/>${face}</g>`); });
      (s.r || []).forEach((pts, q) => { const d = 'M' + pts.map(([i, j]) => `${X(i)} ${Y(j)}`).join('L');
        body += `<path class="gl" pathLength="1" style="--d:${dd + q * 700}ms;stroke:#ffd88a;stroke-width:3.4;stroke-linejoin:round;filter:drop-shadow(0 0 3px #ffb04a)" d="${d}"/>`; });
      const t0 = dd + (s.r || []).length * 700 + 200;
      (s.a || []).forEach((c, q) => { const x = X(c % n), y = Y(Math.floor(c / n));
        body += `<g class="pc" style="--d:${t0 + q * 160}ms"><circle cx="${x}" cy="${y}" r="12.5" fill="none" stroke="#ff9a5c" stroke-width="3" opacity=".75"/><circle cx="${x}" cy="${y}" r="9" fill="#050409"/><circle cx="${x - 3}" cy="${y - 3}" r="2.2" fill="#fff" opacity=".35"/></g>`; });
    } else if (T === 'neonmirror') {   // プリズマティカ (2026-12-08): the neon box at the end of a game — s.w × s.h cells, s.a the pieces [[cell, code]]
      // (cells numbered across; code & 7: 1 ／ · 2 ＼ · 3 block · 4 half ／ · 5 half ＼, code >> 3: 0 white · 1 pink · 2 cyan · 3 yellow), s.L the
      // emitters in port order (top L→R, right T→B, bottom R→L, left B→T): 0 unused, [n, -1] where shot n went in, [n, c] where it came out
      // in colour c; s.r the beams [[c, [[x, y] …]]] in cell units (an emitter at −1 or w / h) drawn in the order given, then the pieces appear
      const S = 30, n = s.w || 6, m = s.h || 6, COL = ['#f2f7ff', '#ff4fc8', '#36e3ff', '#ffe23a'];
      W = (n + 2) * S + PD * 2 - 20; H = (m + 2) * S + PD * 2 - 20;
      const X = i => PD - 10 + (i + 1.5) * S, Y = j => PD - 10 + (j + 1.5) * S;
      out.push(`<rect class="bd" x="${PD - 14}" y="${PD - 14}" width="${(n + 2) * S + 8}" height="${(m + 2) * S + 8}" rx="14" fill="#120a22" stroke="#ff4fc8" stroke-width="2.4" style="filter:drop-shadow(0 0 4px #ff4fc8aa)"/>`);
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) out.push(`<rect x="${X(i) - S / 2 + 2.5}" y="${Y(j) - S / 2 + 2.5}" width="${S - 5}" height="${S - 5}" rx="5" fill="#2c2147"/>`);
      const port = p => p < n ? [p, -1] : p < n + m ? [n, p - n] : p < 2 * n + m ? [n - 1 - (p - n - m), m] : [-1, m - 1 - (p - 2 * n - m)];
      const inV = p => p < n ? [0, 1] : p < n + m ? [-1, 0] : p < 2 * n + m ? [0, -1] : [1, 0];
      (s.L || []).forEach((v, p) => { const [i, j] = port(p), x = X(i), y = Y(j); let face;
        if (!v) { const [a, b] = inV(p); face = `<circle cx="${x}" cy="${y}" r="9.5" fill="#1a1030" stroke="#5a3f86" stroke-width="1.6"/><path d="M${x - 3.2 * b - 2.2 * a} ${y + 3.2 * a - 2.2 * b}L${x + 2.2 * a} ${y + 2.2 * b}L${x + 3.2 * b - 2.2 * a} ${y - 3.2 * a - 2.2 * b}" fill="none" stroke="#8a6ac0" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`; }
        else if (v[1] < 0) face = `<circle cx="${x}" cy="${y}" r="9.5" fill="#0b0d1c" stroke="#f2f7ff" stroke-width="2"/><text x="${x}" y="${y + 4.2}" font-size="12" font-weight="700" text-anchor="middle" fill="#f2f7ff">${esc(v[0])}</text>`;
        else face = `<circle cx="${x}" cy="${y}" r="9.5" fill="${COL[v[1]] || COL[0]}" style="filter:drop-shadow(0 0 3px ${COL[v[1]] || COL[0]})"/><text x="${x}" y="${y + 4.2}" font-size="12" font-weight="700" text-anchor="middle" fill="#0b0d1c">${esc(v[0])}</text>`;
        out.push(`<g class="cl" style="--d:${p * 25}ms">${face}</g>`); });
      (s.r || []).forEach(([c, pts], q) => { const d = 'M' + pts.map(([i, j]) => `${X(i)} ${Y(j)}`).join('L'), k = COL[c] || COL[0];
        body += `<path class="gl" pathLength="1" style="--d:${dd + q * 420}ms;stroke:${k};stroke-width:3;stroke-linejoin:round;filter:drop-shadow(0 0 3px ${k})" d="${d}"/>`; });
      const t0 = dd + (s.r || []).length * 420 + 200;
      (s.a || []).forEach(([c, v], q) => { const x = X(c % n), y = Y(Math.floor(c / n)), ty = v & 7, k = COL[v >> 3] || COL[0], h = S * .36;
        let g = '';
        if (ty === 3) g = `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" rx="4" fill="#0b0712" stroke="#ff6a5c" stroke-width="2.4" style="filter:drop-shadow(0 0 3px #ff6a5c)"/>`;
        else { const sl = ty === 1 || ty === 4, half = ty >= 4, kk = half ? '#9ff4ff' : k;
          g = `<line x1="${x - h}" y1="${sl ? y + h : y - h}" x2="${x + h}" y2="${sl ? y - h : y + h}" stroke="${kk}" stroke-width="${half ? 3 : 4.2}" stroke-linecap="round"${half ? ' stroke-dasharray="4 3.2"' : ''} style="filter:drop-shadow(0 0 3px ${kk})"/>`; }
        body += `<g class="pc" style="--d:${t0 + q * 160}ms">${g}</g>`; });
    } else if (T === 'vanished') {   // 消えた所蔵品 (2026-12-09): the museum floor seen from above — 3 × 3 rooms (library · maps · office / cafe · hall ·
      // garden / vault · workshop · shop), doors between neighbours, the two secret passages (corner to opposite corner: trapdoors in the pair's colour);
      // s.det = the other detectives' colours waiting in the hall, s.mv = the walk of your detective (room numbers, a corner → opposite corner step is a
      // passage, drawn as a dashed arc), then your token and its "?" (the suggestion) in the last room, and the case file: three cards face down
      const S = 62, G = 6, F = 8, B = F * 2 + S * 3 + G * 2, bx = PD, by = PD, cfW = 86;
      W = PD * 2 + B + 16 + cfW; H = PD * 2 + B;
      const RX = k => bx + F + (k % 3) * (S + G), RY = k => by + F + Math.floor(k / 3) * (S + G), CX = k => RX(k) + S / 2, CY = k => RY(k) + S / 2;
      out.push(`<rect class="bd" x="${bx}" y="${by}" width="${B}" height="${B}" rx="10" fill="#8c7b66" stroke="#5d4f40" stroke-width="2"/>`);
      const room = k => { const x = RX(k), y = RY(k), c = (dx, dy, w, h, f, ex = '') => `<rect x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" width="${w}" height="${h}" fill="${f}"${ex}/>`;
        let g = '';
        if (k === 0) { g = c(0, 0, S, S, '#8a5a34') + c(12, 16, 38, 30, '#2f6b4a', ' rx="2"') + c(17, 21, 28, 20, '#3f8560', ' rx="1"') + c(22, 25, 18, 10, '#a3703f');
          ['#c0463c', '#e0b347', '#4b7fc0', '#6aa356', '#e8e0cc', '#9a5cc0', '#c0463c', '#4b7fc0', '#e0b347'].forEach((f, i) => { g += c(4 + i * 6, 3, 5, 8, f); }); }
        else if (k === 1) g = c(0, 0, S, S, '#1f2f6b') + `<circle cx="${CX(k)}" cy="${CY(k) - 4}" r="20" fill="none" stroke="#d8b25a" stroke-width="1.6"/><circle cx="${CX(k)}" cy="${CY(k) - 4}" r="9" fill="#e8e4d4"/><path d="M${CX(k)} ${CY(k) - 26}L${CX(k) + 4} ${CY(k) - 4}L${CX(k)} ${CY(k) + 18}L${CX(k) - 4} ${CY(k) - 4}Z" fill="#d8b25a"/>` + c(14, 50, 34, 7, '#efe6cc', ' rx="1.5"');
        else if (k === 2) g = c(0, 0, S, S, '#7a4a2c') + c(9, 9, 44, 42, '#a8323a', ' rx="2"') + c(15, 18, 32, 14, '#3f7a52', ' rx="2"') + c(20, 21, 7, 6, '#f4efe2') + c(32, 22, 7, 6, '#f4efe2');
        else if (k === 3) { g = c(0, 0, S, S, '#f4f1ea'); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if ((i + j) % 2) g += c(i * S / 6, j * S / 6, S / 6, S / 6, '#22232a');
          [[20, 22], [42, 36], [22, 46]].forEach(([u, v]) => { g += `<circle cx="${x + u}" cy="${y + v}" r="7" fill="#ffffff" stroke="#c9c4b8"/>`; }); }
        else if (k === 4) { g = c(0, 0, S, S, '#eceae4') + `<circle cx="${CX(k)}" cy="${CY(k)}" r="23" fill="none" stroke="#4a4f66" stroke-width="2.2"/>`;
          const st = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 7 : (i % 4 ? 15 : 21); st.push(`${(CX(k) + Math.sin(a) * r).toFixed(1)},${(CY(k) - Math.cos(a) * r).toFixed(1)}`); }
          g += `<polygon points="${st.join(' ')}" fill="#9a8a6a" opacity=".8"/><rect x="${CX(k) - 5}" y="${CY(k) - 5}" width="10" height="10" fill="#b8323a"/>`; }
        else if (k === 5) g = c(0, 0, S, S, '#5fa548') + c(S / 2 - 5, 0, 10, S, '#ece3c8') + c(0, S / 2 - 5, S, 10, '#ece3c8') + `<circle cx="${CX(k)}" cy="${CY(k)}" r="13" fill="#ece3c8"/><circle cx="${CX(k)}" cy="${CY(k)}" r="9.5" fill="#8fd0e8"/>` + [[10, 10], [52, 12], [11, 50], [50, 51]].map(([u, v]) => `<circle cx="${x + u}" cy="${y + v}" r="6.5" fill="#3f8a3a"/>`).join('');
        else if (k === 6) g = c(0, 0, S, S, '#9aa1a8') + c(30, 0, 3, S, '#e0c33a') + [[8, 30, -12], [20, 44, 8], [40, 14, 18]].map(([u, v, a]) => `<rect x="${x + u}" y="${y + v}" width="14" height="11" fill="#c9a46a" stroke="#8a6a3a" transform="rotate(${a} ${x + u + 7} ${y + v + 5.5})"/>`).join('');
        else if (k === 7) g = c(0, 0, S, S, '#e6c995') + c(10, 8, 42, 9, '#b98a52', ' rx="1.5"') + c(22, 32, 18, 14, '#b98a52', ' rx="1.5"') + `<circle cx="${x + 31}" cy="${y + 39}" r="3" fill="#4a5a7a"/>`;
        else { g = c(0, 0, S, S, '#e8e2d8'); for (let i = 0; i < 26; i++) g += `<circle cx="${(x + 3 + (i * 37) % 56).toFixed(1)}" cy="${(y + 3 + (i * 23) % 56).toFixed(1)}" r=".9" fill="${['#b8a48a', '#8a9ab0', '#c08a8a'][i % 3]}"/>`;
          g += `<circle cx="${CX(k)}" cy="${CY(k)}" r="14" fill="#8a5a3a"/>` + ['#e8c84a', '#5ab0a0', '#d0607a', '#6a8ad0'].map((f, i) => c(S / 2 - 9 + (i % 2) * 10, S / 2 - 9 + Math.floor(i / 2) * 10, 7, 7, f)).join('') + ['#e8c84a', '#5ab0a0', '#d0607a', '#6a8ad0', '#9a6ad0'].map((f, i) => c(8 + i * 9, S - 8, 7, 5, f)).join(''); }
        return `<g class="cl" style="--d:${k * 45}ms"><clipPath id="vnR${k}"><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="3"/></clipPath><g clip-path="url(#vnR${k})">${g}</g><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="3" fill="none" stroke="#3d342a" stroke-opacity=".5"/></g>`; };
      for (let k = 0; k < 9; k++) out.push(room(k));
      for (let k = 0; k < 9; k++) { const i = k % 3, j = Math.floor(k / 3);   // doors: a gold sill in the wall to the right and below
        if (i < 2) out.push(`<rect class="cl" style="--d:${420 + k * 20}ms" x="${RX(k) + S - 1}" y="${CY(k) - 8}" width="${G + 2}" height="16" rx="1.5" fill="#e0b84a"/>`);
        if (j < 2) out.push(`<rect class="cl" style="--d:${420 + k * 20}ms" x="${CX(k) - 8}" y="${RY(k) + S - 1}" width="16" height="${G + 2}" rx="1.5" fill="#e0b84a"/>`); }
      const PAIR = { 0: '#ffd166', 8: '#ffd166', 2: '#7fe0d4', 6: '#7fe0d4' }, corner = k => [RX(k) + (k % 3 === 2 ? S - 12 : 12), RY(k) + (k < 3 ? 12 : S - 12)];
      [0, 2, 6, 8].forEach(k => { const [x, y] = corner(k); out.push(`<g class="cl" style="--d:600ms"><rect x="${x - 8}" y="${y - 8}" width="16" height="16" rx="3" fill="#2a2220" stroke="${PAIR[k]}" stroke-width="2.2"/><path d="M${x - 4} ${y - 2}H${x + 4}M${x - 4} ${y + 2}H${x + 4}" stroke="${PAIR[k]}" stroke-width="1.2" opacity=".8"/></g>`); });
      const det = s.det || ['#e0605a', '#5a9ae0', '#6ac07a'], tok = (x, y, f, r = 7) => `<circle cx="${x}" cy="${y + 1.5}" r="${r}" fill="rgba(0,0,0,.28)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="#ffffff" stroke-width="1.8"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .3}" fill="#fff" opacity=".45"/>`;
      det.forEach((f, q) => { const a = -Math.PI / 2 + (q + .5) * 2 * Math.PI / Math.max(3, det.length + 1); body += `<g class="pc" style="--d:${dd + q * 90}ms">${tok(CX(4) + Math.cos(a) * 15, CY(4) + Math.sin(a) * 15, f)}</g>`; });
      const mv = s.mv || [4, 1, 2, 6], me = s.me || '#f0b030', t1 = dd + det.length * 90 + 200;
      for (let q = 1; q < mv.length; q++) { const a = mv[q - 1], b = mv[q], x1 = CX(a), y1 = CY(a), x2 = CX(b), y2 = CY(b);
        const pas = PAIR[a] && PAIR[b] && a + b === 8 && a !== b, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, nx = -(y2 - y1), ny = x2 - x1, L = Math.hypot(nx, ny) || 1, bend = pas ? 100 : 0;
        const d = pas ? `M${x1} ${y1}Q${(mx + nx / L * bend).toFixed(1)} ${(my + ny / L * bend).toFixed(1)} ${x2} ${y2}` : `M${x1} ${y1}L${x2} ${y2}`;
        body += `<path class="gl" pathLength="1" style="--d:${t1 + (q - 1) * 520}ms;stroke:${pas ? PAIR[a] : me};stroke-width:${pas ? 3 : 3.6};stroke-linejoin:round;filter:drop-shadow(0 0 2px rgba(0,0,0,.55))" d="${d}"/>`; }
      const end = mv[mv.length - 1], t2 = t1 + (mv.length - 1) * 520 + 150, ex = CX(end), ey = CY(end) + 6;
      body += `<g class="pc" style="--d:${t2}ms">${tok(ex, ey, me, 8.5)}</g>`;
      body += `<g class="pc" style="--d:${t2 + 260}ms"><path d="M${ex + 4} ${ey - 30}h22a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5h-14l-6 6v-6h-2a5 5 0 0 1-5-5v-12a5 5 0 0 1 5-5z" fill="#fffdf6" stroke="#3d342a" stroke-width="1.4"/><text x="${ex + 17}" y="${ey - 14.5}" text-anchor="middle" font-size="14" font-weight="800" fill="#b8323a">?</text></g>`;
      // the case file: a manila folder, a red seal, three cards face down (suspect · exhibit · room)
      const fx = bx + B + 16, fy = by + 18, fh = B - 36, t3 = t2 + 600;
      out.push(`<g class="cl" style="--d:300ms"><path d="M${fx} ${fy + 10}a6 6 0 0 1 6-6h22l6 6h46a6 6 0 0 1 6 6v${fh - 16}a6 6 0 0 1-6 6h-74a6 6 0 0 1-6-6z" fill="#d9b36a" stroke="#9a7838" stroke-width="1.4"/><circle cx="${fx + cfW - 14}" cy="${fy + 22}" r="7" fill="#b8323a"/><circle cx="${fx + cfW - 14}" cy="${fy + 22}" r="3.5" fill="none" stroke="#f0c0b0" stroke-width="1.2"/></g>`);
      const ic = [(x, y) => `<circle cx="${x}" cy="${y - 5}" r="5" fill="#e9dfc8"/><path d="M${x - 9} ${y + 8}a9 8 0 0 1 18 0z" fill="#e9dfc8"/>`,
        (x, y) => `<rect x="${x - 9}" y="${y - 8}" width="18" height="16" rx="2" fill="none" stroke="#e9dfc8" stroke-width="1.6"/><path d="M${x - 3} ${y - 8}V${y + 8}M${x + 3} ${y - 8}V${y + 8}M${x - 9} ${y - 2.7}H${x + 9}M${x - 9} ${y + 2.7}H${x + 9}" stroke="#e9dfc8" stroke-width="1"/>`,
        (x, y) => `<path d="M${x - 8} ${y + 9}V${y - 6}a8 7 0 0 1 16 0V${y + 9}z" fill="none" stroke="#e9dfc8" stroke-width="1.6"/><circle cx="${x + 3.5}" cy="${y + 2}" r="1.4" fill="#e9dfc8"/>`];
      const cw = 52, ch = (fh - 36) / 3 - 6;
      ic.forEach((f, q) => { const x = fx + (cfW - cw) / 2, y = fy + 34 + q * (ch + 6);
        body += `<g class="pc" style="--d:${t3 + q * 220}ms"><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="5" fill="#2b3142" stroke="#c9a85a" stroke-width="1.6"/><rect x="${x + 3}" y="${y + 3}" width="${cw - 6}" height="${ch - 6}" rx="3" fill="none" stroke="#c9a85a" stroke-opacity=".45"/>${f(x + cw / 2 - 8, y + ch / 2)}<text x="${x + cw - 12}" y="${y + ch / 2 + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="#f0c860">?</text></g>`; });
    } else if (T === 'hashi') {   // 橋をかけろ (2026-12-07): islands on a shallow sea — s.i = [[x, y, n]], s.b = [[a, b, k]] bridges (k 1 or 2) drawn in the order given
      const S = 38, n = s.w || 7, m = s.h || 7; W = (n - 1) * S + PD * 2 + 16; H = (m - 1) * S + PD * 2 + 16;
      const X = i => PD + 8 + i * S, Y = j => PD + 8 + j * S;
      out.push(`<rect class="bd" x="${PD - 10}" y="${PD - 10}" width="${(n - 1) * S + 36}" height="${(m - 1) * S + 36}" rx="16" fill="#7fcfd0" stroke="#3d9ea3" stroke-width="2"/>`);
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) out.push(`<circle cx="${X(i)}" cy="${Y(j)}" r="1.4" fill="#ffffff" opacity=".45"/>`);
      (s.b || []).forEach(([a, b, k], q) => { const A = s.i[a], B = s.i[b], hz = A[1] === B[1], off = k === 2 ? [-4, 4] : [0];
        off.forEach((o, z) => { const x1 = X(A[0]) + (hz ? 0 : o), y1 = Y(A[1]) + (hz ? o : 0), x2 = X(B[0]) + (hz ? 0 : o), y2 = Y(B[1]) + (hz ? o : 0);
          body += `<path class="gl" pathLength="1" style="--d:${dd + q * 230 + z * 90}ms;stroke:#9a6a35;stroke-width:4.2" d="M${x1} ${y1}L${x2} ${y2}"/>`; }); });
      // (the islands go after the bridges, so a bridge ends under the island instead of crossing its number)
      s.i.forEach(([i, j, v], q) => { body += `<g class="cl" style="--d:${q * 40}ms"><circle cx="${X(i)}" cy="${Y(j) + 1.5}" r="14.5" fill="rgba(30,90,95,.28)"/><circle cx="${X(i)}" cy="${Y(j)}" r="14.5" fill="#f3dfae" stroke="#c79a4e" stroke-width="1.6"/><circle cx="${X(i)}" cy="${Y(j)}" r="11" fill="#8ccf6e"/><text x="${X(i)}" y="${Y(j) + 5.4}" font-size="15.5" font-weight="800" text-anchor="middle" fill="#ffffff" stroke="#3b6b2a" stroke-width="2.8" paint-order="stroke">${v}</text></g>`; });
    } else if (T === 'mathx') {   // さんすうクロス (2026-12-07): crossing sums on a notebook page — s.c = ["x,y,ch"] (ch: a digit or number, + − × ÷ =; a leading ? = a blank
      // that fills itself in red pencil, in the order given)
      const S = 30, n = s.w || 5, m = s.h || 5; W = n * S + PD * 2; H = m * S + PD * 2;
      out.push(`<rect class="bd" x="${PD - 12}" y="${PD - 12}" width="${n * S + 24}" height="${m * S + 24}" rx="10" fill="#fffaf0" stroke="#d9cfb6"/>`);
      for (let j = 1; j < m * 2; j++) out.push(`<line x1="${PD - 12}" x2="${PD + n * S + 12}" y1="${PD + j * S / 2}" y2="${PD + j * S / 2}" stroke="#c9d6ee" stroke-width=".6"/>`);
      let k = 0;
      (s.c || []).forEach(t => { const [i, j, ch0] = t.split(','), x = PD + +i * S, y = PD + +j * S, blank = ch0[0] === '?', ch = blank ? ch0.slice(1) : ch0, op = /^[+−×÷=]$/.test(ch);
        out.push(`<rect x="${x + 1.5}" y="${y + 1.5}" width="${S - 3}" height="${S - 3}" rx="4" fill="${op ? '#e8ebf8' : '#ffffff'}" stroke="#5b6abf" stroke-width="${op ? .8 : 1.3}"/>`);
        if (blank) body += `<text class="pc" style="--d:${dd + k++ * 260}ms" x="${x + S / 2}" y="${y + S / 2 + 6}" font-size="${ch.length > 1 ? 14 : 17}" text-anchor="middle" fill="#d0543d">${esc(ch)}</text>`;
        else out.push(`<text x="${x + S / 2}" y="${y + S / 2 + 6}" font-size="${op ? 16 : ch.length > 1 ? 14 : 17}" text-anchor="middle" fill="${op ? '#5b6abf' : '#2b3044'}">${esc(ch)}</text>`);
      });
    } else if (T === 'sumx') {   // サムクロス (2026-12-11): a cross-sums grid — s.a as the game's boards ('#' a block, 1–9 the answer, row by row);
      // a block before a run shows its sum (across upper right, down lower left) on a slash; the digits fill themselves in red pencil
      const S = 32, n = s.w || 6, m = s.h || 6, A = s.a || ''; W = n * S + PD * 2; H = m * S + PD * 2;
      const wh = (x, y) => x >= 0 && y >= 0 && x < n && y < m && A[y * n + x] !== '#', run = (x, y, dx, dy) => { let t = 0; for (let i = x + dx, j = y + dy; wh(i, j); i += dx, j += dy) t += +A[j * n + i]; return t; };
      out.push(`<rect class="bd" x="${PD - 8}" y="${PD - 8}" width="${n * S + 16}" height="${m * S + 16}" rx="10" fill="#3a4a5e" stroke="#26313f" stroke-width="2"/>`);
      let k = 0;
      for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const X = PD + x * S, Y = PD + y * S;
        if (wh(x, y)) { out.push(`<rect x="${X + 1}" y="${Y + 1}" width="${S - 2}" height="${S - 2}" rx="3" fill="#fffdf6"/>`);
          body += `<text class="pc" style="--d:${dd + k++ * 160}ms" x="${X + S / 2}" y="${Y + S / 2 + 6.5}" font-size="18" text-anchor="middle" fill="#d0543d">${esc(A[y * n + x])}</text>`; continue; }
        const ac = wh(x + 1, y) ? run(x, y, 1, 0) : 0, dn = wh(x, y + 1) ? run(x, y, 0, 1) : 0;
        if (!ac && !dn) continue;
        out.push(`<rect x="${X + 1}" y="${Y + 1}" width="${S - 2}" height="${S - 2}" rx="3" fill="#cfd8e3"/><line x1="${X + 2}" y1="${Y + 2}" x2="${X + S - 2}" y2="${Y + S - 2}" stroke="#8796a8" stroke-width="1"/>`);
        if (ac) out.push(`<text x="${X + S - 4}" y="${Y + 12}" font-size="10.5" font-weight="700" text-anchor="end" fill="#2b3044">${ac}</text>`);
        if (dn) out.push(`<text x="${X + 4}" y="${Y + S - 4}" font-size="10.5" font-weight="700" fill="#2b3044">${dn}</text>`); }
    } else if (T === 'gallery') {   // ともしびギャラリー (2026-12-11): a gallery floor at night — s.b = the game's packed board row by row ('.' floor,
      // 'x' a wall, 0–4 a wall with its number plate), s.L = [[x, y]] lamps set down in the order given; each lamp's light runs along its row and
      // column to the walls, and the parquet it reaches warms up
      const S = 34, n = s.w || 7, m = s.h || n, B = s.b || ''; W = n * S + PD * 2; H = m * S + PD * 2;
      const fl = (x, y) => x >= 0 && y >= 0 && x < n && y < m && B[y * n + x] === '.', lit = {}, glow = [];
      out.push(`<rect class="bd" x="${PD - 9}" y="${PD - 9}" width="${n * S + 18}" height="${m * S + 18}" rx="10" fill="#4a3020" stroke="#2e1c10" stroke-width="2"/>`);
      for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const X = PD + x * S, Y = PD + y * S, c = B[y * n + x];
        if (c === '.') { out.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="${(x + y) % 2 ? '#5e4636' : '#66503f'}"/>`
          + ((x + y) % 2 ? [1, 2].map(k => `<line x1="${X + k * S / 3}" y1="${Y}" x2="${X + k * S / 3}" y2="${Y + S}" stroke="#3e2c20" stroke-width=".8" opacity=".6"/>`).join('')
            : [1, 2].map(k => `<line x1="${X}" y1="${Y + k * S / 3}" x2="${X + S}" y2="${Y + k * S / 3}" stroke="#3e2c20" stroke-width=".8" opacity=".6"/>`).join(''))); continue; }
        out.push(`<rect x="${X + 1}" y="${Y + 1}" width="${S - 2}" height="${S - 2}" rx="3" fill="#e9dfcd" stroke="#b9a888" stroke-width="1"/><rect x="${X + 1}" y="${Y + S - 7}" width="${S - 2}" height="6" rx="2" fill="#cdbd9e"/>`);
        if (/\d/.test(c)) out.push(`<rect x="${X + 8}" y="${Y + 7}" width="${S - 16}" height="${S - 16}" rx="3" fill="#d6a648" stroke="#8a5f1a" stroke-width="1.2"/><text x="${X + S / 2}" y="${Y + S / 2 + 5}" font-size="14" text-anchor="middle" fill="#3a2410">${esc(c)}</text>`); }
      (s.L || []).forEach(([lx, ly], q) => { const d0 = dd + q * 420, cx = PD + lx * S + S / 2, cy = PD + ly * S + S / 2;
        if (!(lx + ',' + ly in lit)) lit[lx + ',' + ly] = d0;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { let k = 1, x = lx + dx, y = ly + dy;
          for (; fl(x, y); x += dx, y += dy, k++) { const kk = x + ',' + y; if (!(kk in lit)) lit[kk] = d0 + 90 + k * 55; }
          if (k > 1) glow.push(`<path class="gl" pathLength="1" style="--d:${d0 + 90}ms;stroke:#ffe3a0;stroke-width:3;opacity:.7" d="M${cx} ${cy}L${cx + dx * ((k - 1) * S + S * .3)} ${cy + dy * ((k - 1) * S + S * .3)}"/>`); });
        glow.push(`<g class="pc" style="--d:${d0}ms"><circle cx="${cx}" cy="${cy}" r="${S * .46}" fill="#ffcf6a" opacity=".35"/><path d="M${cx - 7} ${cy + 11}h14l-2-4h-10Z" fill="#8a5f1a"/><path d="M${cx - 4.6} ${cy + 7}c-2.6-3-2.6-9 0-12h9.2c2.6 3 2.6 9 0 12Z" fill="#fff3d0" stroke="#b5832a" stroke-width="1.4"/><path d="M${cx} ${cy + 4.6}c-2-1.6-2.2-4.2 0-7 2.2 2.8 2 5.4 0 7Z" fill="#ff9c1e"/></g>`); });
      Object.keys(lit).forEach(kk => { const [x, y] = kk.split(',').map(Number); body += `<rect class="cl" style="--d:${lit[kk]}ms" x="${PD + x * S}" y="${PD + y * S}" width="${S}" height="${S}" fill="#ffd98a" fill-opacity=".55"/>`; });
      body += glow.join('');
    } else if (T === 'hotaru') {   // ほたるのよる (2026-12-20): a lights-out board as a night meadow — s.n the size, s.b = the lit leaves row by row
      // ('1' a firefly glowing on it, 'x' a pond), s.T = [[x, y]] the taps in order; each tap swaps the light of the leaf and its four neighbours,
      // so the glows fade in and out with each tap until the whole meadow sleeps (.ff: --a when it lights, --b when it goes out)
      const S = 34, n = s.n || 5, B = s.b || '', TP = s.T || []; W = n * S + PD * 2; H = n * S + PD * 2;
      const ok = (x, y) => x >= 0 && y >= 0 && x < n && y < n && B[y * n + x] !== 'x', on = {}, ev = {};
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { on[x + ',' + y] = B[y * n + x] === '1'; ev[x + ',' + y] = on[x + ',' + y] ? [0] : []; }
      TP.forEach(([tx, ty], q) => { const t = dd + 500 + q * 650; [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const x = tx + dx, y = ty + dy; if (ok(x, y)) ev[x + ',' + y].push(t + (dx || dy ? 90 : 0)); }); });
      out.push(`<rect class="bd" x="${PD - 10}" y="${PD - 10}" width="${n * S + 20}" height="${n * S + 20}" rx="11" fill="#6b4a2e" stroke="#3e2a18" stroke-width="2"/><rect x="${PD - 3}" y="${PD - 3}" width="${n * S + 6}" height="${n * S + 6}" rx="6" fill="#1c2a22"/>`);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = PD + x * S + S / 2, Y = PD + y * S + S / 2, a = (x * 37 + y * 53) % 50 - 25;
        if (B[y * n + x] === 'x') { out.push(`<ellipse cx="${X}" cy="${Y}" rx="${S * .44}" ry="${S * .36}" fill="#2a4a5e"/><circle cx="${X + 5}" cy="${Y - 3}" r="3" fill="#f4ecc2" opacity=".8"/>`); continue; }
        out.push(`<g transform="translate(${X} ${Y}) rotate(${a})"><path d="M-14 0C-8-10 8-10 14 0C8 10-8 10-14 0Z" fill="#3f6a3a" stroke="#294a26" stroke-width="1.2"/><path d="M-12 0H12" stroke="#294a26" stroke-width="1" opacity=".7"/></g>`);
        const e = ev[x + ',' + y];   // times the leaf swaps: even entries light it, odd ones put it out
        for (let k = 0; k < e.length; k += 2) body += `<g class="ff" style="--a:${e[k]}ms${e[k + 1] != null ? `;--b:${e[k + 1]}ms` : ''}"><circle cx="${X}" cy="${Y}" r="${S * .46}" fill="#f2f07a" opacity=".28"/><circle cx="${X}" cy="${Y}" r="${S * .26}" fill="#f7f39a" opacity=".55"/><ellipse cx="${X}" cy="${Y + 1}" rx="3.4" ry="4.6" fill="#fffbd0"/><path d="M${X - 3} ${Y - 2}c-5-4-7 0-6 2M${X + 3} ${Y - 2}c5-4 7 0 6 2" fill="none" stroke="#e8e2b0" stroke-width="1.1" opacity=".8"/></g>`; }
      TP.forEach(([tx, ty], q) => { const cx = PD + tx * S + S / 2, cy = PD + ty * S + S / 2;
        body += `<g class="pc" style="--d:${dd + 500 + q * 650}ms"><circle cx="${cx}" cy="${cy}" r="${S * .4}" fill="none" stroke="#fff6c8" stroke-width="1.6" stroke-dasharray="3 2.4"/><text x="${cx + S * .32}" y="${cy - S * .22}" font-size="10" font-weight="700" fill="#fff6c8" text-anchor="middle">${q + 1}</text></g>`; });
    } else if (T === 'quilt') {   // ほしぞらパッチワーク (2026-12-11): a star-battle board sewn as patchwork — s.r = rows of region letters (one fabric
      // each), s.s = [[x, y]] stars, sewn on in the order given; seams run where two fabrics meet, the binding goes round the edge
      const S = 34, n = s.w || 6, m = s.h || 6, R = s.r || []; W = n * S + PD * 2; H = m * S + PD * 2;
      const FAB = { A: ['#f6cdd3', 'fl'], B: ['#cfe0f2', 'gi'], C: ['#f6e2a8', 'dt'], D: ['#cfe4c3', 'st'], E: ['#ddd1f1', 'sm'], F: ['#c3e7da', 'ck'] };
      const at = (x, y) => (R[y] || '')[x];
      out.push(`<rect class="bd" x="${PD - 11}" y="${PD - 11}" width="${n * S + 22}" height="${m * S + 22}" rx="12" fill="#c9875a" stroke="#9a5f3a" stroke-width="1.5"/>`);
      out.push(`<rect x="${PD - 6}" y="${PD - 6}" width="${n * S + 12}" height="${m * S + 12}" rx="9" fill="none" stroke="#fff3e2" stroke-width="1.3" stroke-dasharray="4 3.5" opacity=".85"/>`);
      for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const X = PD + x * S, Y = PD + y * S, [c, k] = FAB[at(x, y)] || ['#eee', ''];
        let g = `<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="${c}"/>`;
        if (k === 'fl') [[9, 10], [25, 24]].forEach(([a, b]) => { g += [0, 72, 144, 216, 288].map(r => `<circle cx="${X + a + 3 * Math.cos(r * Math.PI / 180)}" cy="${Y + b + 3 * Math.sin(r * Math.PI / 180)}" r="2" fill="#fff" opacity=".75"/>`).join('') + `<circle cx="${X + a}" cy="${Y + b}" r="1.3" fill="#e98a9a"/>`; });
        else if (k === 'gi') for (let q = 4; q < S; q += 9) g += `<rect x="${X + q}" y="${Y}" width="4" height="${S}" fill="#7fa6d6" opacity=".25"/><rect x="${X}" y="${Y + q}" width="${S}" height="4" fill="#7fa6d6" opacity=".25"/>`;
        else if (k === 'dt') for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) g += `<circle cx="${X + 6 + a * 11 + (b % 2) * 5}" cy="${Y + 6 + b * 11}" r="1.8" fill="#fff" opacity=".8"/>`;
        else if (k === 'st') for (let q = 3; q < S; q += 8) g += `<rect x="${X + q}" y="${Y}" width="3" height="${S}" fill="#8fbf7a" opacity=".45"/>`;
        else if (k === 'sm') [[8, 9], [24, 13], [14, 25]].forEach(([a, b]) => { g += `<path d="M${X + a} ${Y + b - 3}l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="#fff" opacity=".85"/>`; });
        else if (k === 'ck') for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) g += `<rect x="${X + a * S / 4}" y="${Y + b * S / 4}" width="${S / 4}" height="${S / 4}" fill="#7cc8ad" opacity=".3"/>`;
        out.push(g + `<rect x="${X + 1}" y="${Y + 1}" width="${S - 2}" height="${S - 2}" rx="3" fill="none" stroke="#fff" stroke-opacity=".35"/>`); }
      // seams: a soft fold where two fabrics meet, with a running stitch along it; inside one fabric only a faint crease
      for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const X = PD + x * S, Y = PD + y * S;
        [[1, 0], [0, 1]].forEach(([dx, dy]) => { const u = x + dx, v = y + dy; if (u >= n || v >= m) return;
          const x1 = dx ? X + S : X, y1 = dy ? Y + S : Y, x2 = dx ? X + S : X + S, y2 = dy ? Y + S : Y + S;
          if (at(x, y) === at(u, v)) { out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#6b4a33" stroke-opacity=".13" stroke-width="1"/>`); return; }
          out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#6b4a33" stroke-opacity=".4" stroke-width="1.8"/><line x1="${x1 + dx * 2.6}" y1="${y1 + dy * 2.6}" x2="${x2 + dx * 2.6}" y2="${y2 + dy * 2.6}" stroke="#fffaf0" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="3.4 3" opacity=".9"/>`); }); }
      const star = (x, y, r) => { let d = ''; for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? r * .45 : r; d += (q ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); } return d + 'z'; };
      (s.s || []).forEach(([x, y], q) => { const cx = PD + x * S + S / 2, cy = PD + y * S + S / 2;
        body += `<g class="pc" style="--d:${dd + q * 300}ms"><path d="${star(cx, cy + 1.5, 12)}" fill="rgba(90,60,30,.25)"/><path d="${star(cx, cy, 12)}" fill="#f4c64f" stroke="#b9852a" stroke-width="1.3" stroke-linejoin="round"/><path d="${star(cx, cy, 7.6)}" fill="none" stroke="#fff6d6" stroke-width="1" stroke-dasharray="1.8 1.6"/></g>`; });
    } else if (T === 'pearl') {   // パールめぐり (2026-12-11): a Masyu-type loop on a velvet jewellery tray — s.n the size, s.p = the cells row by row
      // ('.' empty, 'w' white pearl, 'b' black pearl), s.o = [[x, y]] the loop's cells in order; the gold silk cord is laid along it a step at a time
      // (the last step closes the loop), the pearls sit on the cord. Dusty-rose velvet in a mitred wooden frame, stitched seams between the cells.
      const S = 34, n = s.n || 6, P = s.p || '', O = s.o || []; W = n * S + PD * 2; H = n * S + PD * 2;
      const X = x => PD + x * S + S / 2, Y = y => PD + y * S + S / 2, F = 13, a0 = PD - F, a1 = PD + n * S + F, g0 = PD - 3, gw = n * S + 6;
      out.push(`<defs><linearGradient id="hsPlWd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c38a55"/><stop offset=".55" stop-color="#a26a3c"/><stop offset="1" stop-color="#83522c"/></linearGradient>`
        + `<radialGradient id="hsPlVv" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#d9a3a8"/><stop offset=".7" stop-color="#c58890"/><stop offset="1" stop-color="#a96a74"/></radialGradient>`
        + `<radialGradient id="hsPlW" cx=".36" cy=".32" r=".72"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#f7efe1"/><stop offset=".85" stop-color="#e2d3b9"/><stop offset="1" stop-color="#cdbb9b"/></radialGradient>`
        + `<radialGradient id="hsPlB" cx=".36" cy=".32" r=".72"><stop offset="0" stop-color="#9aa8bf"/><stop offset=".4" stop-color="#4d586e"/><stop offset=".85" stop-color="#262d3d"/><stop offset="1" stop-color="#1a1f2b"/></radialGradient></defs>`);
      // the frame: four mitred boards with a little grain, a lighter lip where it meets the velvet
      out.push(`<rect class="bd" x="${a0}" y="${a0}" width="${a1 - a0}" height="${a1 - a0}" rx="6" fill="url(#hsPlWd)" stroke="#6b4124" stroke-width="1.4"/>`);
      [[a0, a0, g0, g0], [a1, a0, g0 + gw, g0], [a0, a1, g0, g0 + gw], [a1, a1, g0 + gw, g0 + gw]].forEach(([x1, y1, x2, y2]) => out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#5e381d" stroke-opacity=".45" stroke-width="1"/>`));
      for (let q = 0; q < 3; q++) { const o = 3.2 + q * 3.3, w = 1.2 + (q % 2) * .8, L = a0 + 10 + q * 7, R = a1 - 10 - q * 5;
        out.push(`<path d="M${L} ${a0 + o}q${(R - L) / 3} ${w} ${(R - L) / 2} 0t${(R - L) / 2} 0M${L + 4} ${a1 - o}q${(R - L) / 3} ${-w} ${(R - L) / 2} 0t${(R - L) / 2 - 4} 0M${a0 + o} ${L + 3}q${w} ${(R - L) / 3} 0 ${(R - L) / 2}t0 ${(R - L) / 2}M${a1 - o} ${L}q${-w} ${(R - L) / 3} 0 ${(R - L) / 2}t0 ${(R - L) / 2}" fill="none" stroke="#5e381d" stroke-opacity=".22" stroke-width=".8"/>`); }
      out.push(`<rect x="${a0 + 1.5}" y="${a0 + 1.5}" width="${a1 - a0 - 3}" height="${a1 - a0 - 3}" rx="5" fill="none" stroke="#e7b883" stroke-opacity=".45" stroke-width="1"/>`);
      // the velvet: a soft rose with a nap of tiny specks, shaded in towards the frame
      out.push(`<rect x="${g0}" y="${g0}" width="${gw}" height="${gw}" rx="3" fill="url(#hsPlVv)"/>`);
      let nap = ''; for (let q = 0; q < 140; q++) { const h1 = (q * 9301 + 49297) % 233280 / 233280, h2 = (q * 4271 + 12345) % 99991 / 99991;
        nap += `<circle cx="${(g0 + 2 + h1 * (gw - 4)).toFixed(1)}" cy="${(g0 + 2 + h2 * (gw - 4)).toFixed(1)}" r=".7" fill="${q % 3 ? '#fff' : '#7c3b47'}" opacity="${q % 3 ? .13 : .16}"/>`; }
      out.push(nap);
      out.push(`<rect x="${g0 + 2}" y="${g0 + 2}" width="${gw - 4}" height="${gw - 4}" rx="2" fill="none" stroke="#6e2f3a" stroke-opacity=".28" stroke-width="4"/><rect x="${g0 + 4}" y="${g0 + 4}" width="${gw - 8}" height="${gw - 8}" rx="2" fill="none" stroke="#6e2f3a" stroke-opacity=".1" stroke-width="5"/>`);
      out.push(`<rect x="${g0 - .6}" y="${g0 - .6}" width="${gw + 1.2}" height="${gw + 1.2}" rx="3.5" fill="none" stroke="#f0c896" stroke-opacity=".55" stroke-width="1"/>`);
      // the stitched seams between the cells, and a row of stitching round the edge of the velvet
      for (let q = 1; q < n; q++) out.push(`<line x1="${PD + q * S}" y1="${PD + 2}" x2="${PD + q * S}" y2="${PD + n * S - 2}" stroke="#f6dcdc" stroke-opacity=".55" stroke-width="1" stroke-linecap="round" stroke-dasharray="3.2 2.8"/><line x1="${PD + 2}" y1="${PD + q * S}" x2="${PD + n * S - 2}" y2="${PD + q * S}" stroke="#f6dcdc" stroke-opacity=".55" stroke-width="1" stroke-linecap="round" stroke-dasharray="3.2 2.8"/>`);
      out.push(`<rect x="${PD + 1}" y="${PD + 1}" width="${n * S - 2}" height="${n * S - 2}" rx="2" fill="none" stroke="#f6dcdc" stroke-opacity=".5" stroke-width="1" stroke-dasharray="3.2 2.8"/>`);
      // the cord: one step of it a cell to the next, each with its shadow, the gold silk and a twist of light along it
      O.forEach(([x, y], q) => { const [u, v] = O[(q + 1) % O.length], d = `M${X(x)} ${Y(y)}L${X(u)} ${Y(v)}`;
        body += `<g class="pc" style="--d:${dd + q * 85}ms" fill="none"><path d="M${X(x)} ${Y(y) + 1.6}L${X(u)} ${Y(v) + 1.6}" stroke="rgba(80,25,35,.32)" stroke-width="5" stroke-linecap="round"/><path d="${d}" stroke="#b5862e" stroke-width="4.6" stroke-linecap="round"/>`
          + `<path d="${d}" stroke="#e3bd5e" stroke-width="3" stroke-linecap="round"/><path d="${d}" stroke="#fff0c0" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="1.6 3" opacity=".85"/></g>`; });
      // the pearls, strung on the cord: a soft shadow, the nacre and a gleam (white = creamy with a pink rim, black = deep grey-blue)
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = P[y * n + x]; if (c !== 'w' && c !== 'b') continue;
        const cx = X(x), cy = Y(y), r = 11.5, wt = c === 'w';
        body += `<g class="cl" style="--d:${(x + y) * 35}ms"><ellipse cx="${cx + 1}" cy="${cy + 3.2}" rx="${r}" ry="${r * .82}" fill="rgba(70,20,30,.3)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${wt ? 'hsPlW' : 'hsPlB'})" stroke="${wt ? '#b7a17c' : '#141923'}" stroke-width=".8"/>`
          + `<circle cx="${cx}" cy="${cy}" r="${r - 1.4}" fill="none" stroke="${wt ? '#f3c7cf' : '#7fa4b8'}" stroke-opacity="${wt ? .45 : .35}" stroke-width="1.2"/><ellipse cx="${cx - 3.6}" cy="${cy - 4.2}" rx="3.6" ry="2.4" transform="rotate(-30 ${cx - 3.6} ${cy - 4.2})" fill="#fff" opacity="${wt ? .95 : .7}"/><circle cx="${cx + 4.2}" cy="${cy + 4.6}" r="1.1" fill="#fff" opacity="${wt ? .5 : .3}"/></g>`; }
    } else if (T === 'zeroone') {   // ゼロイチならべ (2026-12-11): a binary puzzle on a mint card — s.p = rows of the givens ('0' '1', '.' an empty
      // cell), s.f = [[x, y, d]] the digits that drop in, in the order given; s.m = [[x, y, 'r'|'d', '='|'x']] the variants' marks between a cell and
      // its right / lower neighbour. Teal 0 tiles and coral 1 tiles as in the game, each set a hair askew like a tile put down by hand.
      const S = 34, n = s.w || 6, m = s.h || 6, P = s.p || []; W = n * S + PD * 2; H = m * S + PD * 2;
      const TL = { 0: ['#2f9c8a', '#23786a'], 1: ['#e8805c', '#c05a33'] };
      const tile = (x, y, d) => { const X = PD + x * S, Y = PD + y * S, [c, e] = TL[d] || TL[0], tw = ((x * 7 + y * 3) % 5 - 2) * .9;
        return `<g transform="rotate(${tw.toFixed(1)} ${X + S / 2} ${Y + S / 2})"><rect x="${X + 3}" y="${Y + 4.6}" width="${S - 6}" height="${S - 6}" rx="7" fill="rgba(35,70,60,.22)"/>`
          + `<rect x="${X + 3}" y="${Y + 3}" width="${S - 6}" height="${S - 6}" rx="7" fill="${c}" stroke="${e}" stroke-width="1.2"/><rect x="${X + 6}" y="${Y + 5}" width="${S - 12}" height="10" rx="4" fill="#fff" opacity=".17"/>`
          + `<text x="${X + S / 2}" y="${Y + S / 2 + 6.5}" font-size="19" font-weight="700" text-anchor="middle" fill="#fffdf6">${d}</text></g>`; };
      out.push(`<rect class="bd" x="${PD - 11}" y="${PD - 11}" width="${n * S + 22}" height="${m * S + 22}" rx="12" fill="#e9f4f0" stroke="#9fcfc2" stroke-width="1.5"/>`);
      out.push(`<rect x="${PD - 6}" y="${PD - 6}" width="${n * S + 12}" height="${m * S + 12}" rx="9" fill="none" stroke="#7fbcab" stroke-width="1.2" stroke-dasharray="4 3.5" opacity=".7"/>`);
      for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) out.push(`<rect x="${PD + x * S + 2.5}" y="${PD + y * S + 2.5}" width="${S - 5}" height="${S - 5}" rx="7" fill="#fffdf7" stroke="#cfe3dc"/>`);
      for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const d = (P[y] || '')[x]; if (d === '0' || d === '1') out.push(tile(x, y, d)); }
      (s.f || []).forEach(([x, y, d], q) => { body += `<g class="pc" style="--d:${dd + q * 150}ms">${tile(x, y, String(d))}</g>`; });
      (s.m || []).forEach(([x, y, dir, k]) => { const cx = PD + x * S + (dir === 'd' ? S / 2 : S), cy = PD + y * S + (dir === 'd' ? S : S / 2);
        body += `<circle cx="${cx}" cy="${cy}" r="7" fill="#fffaf0" stroke="#a08a62" stroke-width="1.1"/><text x="${cx}" y="${cy + 4}" font-size="11.5" font-weight="700" text-anchor="middle" fill="#5a4630">${k === '=' ? '=' : '×'}</text>`; });
    } else if (T === 'bridge') {   // contract bridge (2026-12-07): the square table seen from above — N E S W, one trick (s.tr = 4 cards from North
      // clockwise, played in the order s.ord), the contract (s.ct) on its bid card
      const D = 220; W = H = D + PD * 2; const C = PD + D / 2, cw = 34, chh = 48;
      out.push(`<rect class="bd" x="${PD}" y="${PD}" width="${D}" height="${D}" rx="18" fill="#56357f" stroke="#2a1640" stroke-width="5"/><rect x="${PD + 10}" y="${PD + 10}" width="${D - 20}" height="${D - 20}" rx="12" fill="none" stroke="rgba(255,255,255,.16)"/>`);
      [['N', C, PD + 20], ['E', PD + D - 18, C + 5], ['S', C, PD + D - 12], ['W', PD + 18, C + 5]].forEach(([t, x, y]) => out.push(`<text x="${x}" y="${y}" font-size="14" text-anchor="middle" fill="rgba(255,255,255,.55)">${t}</text>`));
      const pos = [[C, C - 30, 0], [C + 34, C, 90], [C, C + 30, 0], [C - 34, C, 90]];
      (s.tr || []).forEach((cd, q) => { const red = /[♥♦]/.test(cd), rk = cd.slice(0, -1), su = cd.slice(-1), [x, y, a] = pos[q], o = (s.ord || [0, 1, 2, 3]).indexOf(q), col = red ? '#d03a32' : '#2b2b30';
        body += `<g transform="translate(${x} ${y}) rotate(${a})"><g class="pc" style="--d:${dd + o * 320}ms"><rect x="${-cw / 2}" y="${-chh / 2}" width="${cw}" height="${chh}" rx="4" fill="#fffdf7" stroke="#cbbf9e"/><text x="${-cw / 2 + 4}" y="${-chh / 2 + 12}" font-size="11" fill="${col}">${esc(rk)}</text><text y="9" font-size="20" text-anchor="middle" fill="${col}">${esc(su)}</text></g></g>`; });
      if (s.ct) { const red = /[♥♦]/.test(s.ct); out.push(`<g transform="translate(${PD + D - 44} ${PD + D - 44})"><rect x="-16" y="-22" width="32" height="44" rx="4" fill="#fbfaf6" stroke="#1f2a6b" stroke-width="2"/><text y="7" font-size="15" text-anchor="middle" fill="${red ? '#d03a32' : '#1f1f26'}">${esc(s.ct)}</text></g>`); }
    } else if (T === 'c4') {
      const n = s.w || 7, m = s.h || 6, S = 30; W = n * S + PD * 2; H = m * S + PD * 2;
      body += `<rect x="${PD - 6}" y="${PD - 6}" width="${n * S + 12}" height="${m * S + 12}" rx="10" fill="#2f6fd8"/>`;
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) body += `<circle cx="${PD + i * S + S / 2}" cy="${PD + j * S + S / 2}" r="${S * .38}" fill="#fffaf0"/>`;
      pcs(s.pcs).forEach(([i, j, c], k) => { body += `<g class="pc c4" style="--d:${dd + k * 140}ms"><circle cx="${PD + i * S + S / 2}" cy="${PD + j * S + S / 2}" r="${S * .38}" fill="${(COL[c] || COL.r)[0]}" stroke="${(COL[c] || COL.r)[1]}" stroke-width="2"/></g>`; });
    }
    return `<svg class="dg${bigOne ? ' big' : ''}" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" dir="ltr" aria-hidden="true" style="--ln:${line}"><defs><marker id="hsArr2" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 1 9 5 0 9z" fill="#d8423a"/></marker></defs>${out.join('')}${body}</svg>`;
  }

  const api = { sync, open, has, hooks: h => { hk = h; }, close: () => close(), go, fit, get on() { return on; }, _diag: diag, get _bgm() { return bgm; } };
  // (2026-12-09) the portal page holds a light Historia (atlas/index.html) that loads this file when it is first wanted: hand it the real one
  if (window.Historia && Historia._attach) Historia._attach(api); else window.Historia = api;
})();
