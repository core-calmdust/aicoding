/* 国標麻将（card/gbmj/、2026-11-28）— the Atlas' adapter for the game card, the same make as 麻雀 riichi（atlas/games/riichi-card.js）:
   the portal draws the card as for every game — 対戦 · レート戦, 相手 (Lv.1–20), 対局 (4 / 8 / 16 局), 📖 ルール, the cup for the record —
   and adapter.ext opens the game page straight onto the table (card/gbmj/?go=…). The rules course's list (the portal's own list sheet)
   holds the game's two ways in: the tutorial (one hand played at a real table) and the fan list (番種図鑑, all 81 fan).
   The choice is the game's own (gbmj-v1 .set: lv, len), so the card and the game always agree. */
(function () {
  'use strict';
  const KEY = 'gbmj-v1';
  const N = (ja, en, zh, ko, es, fr, pt, de, hi, ar, ru, zhTW, id, tr) => ({ ja, en, zh, ko, es, fr, pt, de, hi, ar, ru, 'zh-TW': zhTW, id, tr });
  const TX = {
    len: N('対局', 'Length', '局数', '대국', 'Duración', 'Durée', 'Duração', 'Länge', 'अवधि', 'المدة', 'Длина', '局數', 'Panjang', 'Süre'),
    hands: N('{n}局', '{n} hands', '{n}局', '{n}국', '{n} manos', '{n} donnes', '{n} mãos', '{n} Hände', '{n} हाथ', '{n} أيدٍ', '{n} раздач', '{n}局', '{n} ronde', '{n} el'),
    start: N('対局開始', 'Start', '开始对局', '대국 시작', 'Empezar', 'Commencer', 'Começar', 'Starten', 'शुरू करें', 'ابدأ', 'Начать', '開始對局', 'Mulai', 'Başla'),
    cont: N('続きから', 'Continue', '继续', '이어서', 'Continuar', 'Continuer', 'Continuar', 'Weiter', 'जारी रखें', 'متابعة', 'Продолжить', '繼續', 'Lanjut', 'Devam'),   // (the レッスン tab's main button — 2026-12-05: it showed the key 「cont」)
    rulesC: N('ルールコース', 'Rules course', '规则课程', '규칙 코스', 'Curso de reglas', 'Cours des règles', 'Curso de regras', 'Regelkurs', 'नियम कोर्स', 'دورة القواعد', 'Курс правил', '規則課程', 'Kursus aturan', 'Kural kursu'),
    lessons: N('レッスン', 'Lessons', '课程', '레슨', 'Lecciones', 'Leçons', 'Lições', 'Lektionen', 'पाठ', 'الدروس', 'Уроки', '課程', 'Pelajaran', 'Dersler'),
    rate: N('レート', 'Rating', '等级分', '레이팅', 'Puntuación', 'Classement', 'Rating', 'Wertung', 'रेटिंग', 'التصنيف', 'Рейтинг', '等級分', 'Rating', 'Puan'),
    place: N('予備戦', 'Placement', '定级赛', '배치전', 'Clasificación', 'Placement', 'Classificação', 'Einstufung', 'प्लेसमेंट', 'التصنيف الأولي', 'Квалификация', '定級賽', 'Penempatan', 'Yerleştirme'),
    tut: N('チュートリアル', 'Tutorial', '教程', '튜토리얼', 'Tutorial', 'Tutoriel', 'Tutorial', 'Tutorial', 'ट्यूटोरियल', 'درس تعليمي', 'Обучение', '教學', 'Tutorial', 'Eğitim'),
    tutS: N('決まった配牌の1局を本物の卓で打って、8点縛りと花牌と番を覚える', 'Play one set hand at a real table: the 8-point minimum, flowers and fan', '在真正的牌桌上打一局固定配牌，学会8番起和、花牌与番种', '정해진 배패로 실제 탁에서 한 판 치며 8점 제한·꽃패·번을 익힌다', 'Juega una mano preparada en una mesa real: el mínimo de 8 puntos, las flores y los fan', 'Jouez une donne préparée à une vraie table : minimum de 8 points, fleurs et fan', 'Jogue uma mão pronta numa mesa real: o mínimo de 8 pontos, as flores e os fan', 'Spiel eine vorbereitete Hand am echten Tisch: 8-Punkte-Minimum, Blumen und Fan', 'असली मेज़ पर एक तय हाथ खेलें: 8 अंक की न्यूनतम सीमा, फूल और फ़ैन', 'العب يدًا مُعدّة على طاولة حقيقية: حد الثماني نقاط والزهور والفان', 'Сыграйте заданную раздачу за настоящим столом: минимум 8 очков, цветы и фаны', '在真正的牌桌上打一局固定配牌，學會8番起和、花牌與番種', 'Mainkan satu tangan yang disiapkan di meja sungguhan: minimal 8 poin, bunga, dan fan', 'Gerçek masada hazır bir el oyna: 8 puan alt sınırı, çiçekler ve fan'),
    dex: N('番種図鑑', 'Fan list', '番种图鉴', '번종 도감', 'Lista de fan', 'Liste des fan', 'Lista de fan', 'Fan-Liste', 'फ़ैन सूची', 'قائمة الفان', 'Список фанов', '番種圖鑑', 'Daftar fan', 'Fan listesi'),
    dexS: N('81の番を点数ごとに、手の例と説明つきで', 'All 81 fan by points, each with an example hand', '81种番按分数排列，附牌例与说明', '81가지 번을 점수별로, 패 예시와 설명과 함께', 'Los 81 fan por puntos, con una mano de ejemplo', 'Les 81 fan par points, chacun avec une main d’exemple', 'Os 81 fan por pontos, cada um com uma mão de exemplo', 'Alle 81 Fan nach Punkten, jeweils mit Beispielhand', 'अंकों के क्रम में सभी 81 फ़ैन, हर एक का उदाहरण हाथ', 'الفان الـ81 حسب النقاط، لكل منها يد مثال', 'Все 81 фан по очкам, у каждого пример руки', '81種番按分數排列，附牌例與說明', 'Ke-81 fan menurut poin, masing-masing dengan contoh tangan', 'Puana göre 81 fan, her biri örnek elle'),
    cat: N('はじめに', 'Getting started', '入门', '시작하기', 'Primeros pasos', 'Premiers pas', 'Primeiros passos', 'Erste Schritte', 'शुरुआत', 'البداية', 'Начало', '入門', 'Memulai', 'Başlarken'),
  };
  const LVD = N(
    ['ルールを覚えたての人向け。うっかりした捨て牌も多い', '受け入れ枚数と待ちの点を見て手を進める', '守りを覚えた。危ない牌を止める', '番の狙いを絞り、攻めと守りの釣り合いがよい', '次のツモまで読む最強クラス'],
    ['For newcomers — often lets a careless tile go', 'Counts its outs and the points of each wait', 'Has learnt defence — holds back dangerous tiles', 'Sharp fan plans, balanced attack and defence', 'Looks ahead at the next draw — the strongest'],
    ['适合刚学会规则的人，常有随手的打牌', '看进张数和听牌的分数推进手牌', '学会了防守，会扣住危险牌', '番种目标明确，攻守平衡', '会预读下一张摸牌的最强等级'],
    ['규칙을 막 익힌 사람용. 무심코 버리는 패도 많다', '받는 패 수와 대기의 점수를 보고 패를 진행한다', '수비를 익혀 위험한 패를 멈춘다', '번의 목표가 분명하고 공수 균형이 좋다', '다음 쯔모까지 읽는 최강 클래스'],
    ['Para quien acaba de aprender: a menudo descarta sin pensar', 'Cuenta sus fichas útiles y los puntos de cada espera', 'Ya defiende: retiene las fichas peligrosas', 'Planes de fan claros, ataque y defensa equilibrados', 'Prevé el siguiente robo: el más fuerte'],
    ['Pour les débutants — laisse souvent filer une tuile', 'Compte ses tuiles utiles et les points de chaque attente', 'Sait défendre : garde les tuiles dangereuses', 'Plans de fan nets, attaque et défense équilibrées', 'Anticipe la pioche suivante — le plus fort'],
    ['Para iniciantes — muitas vezes descarta sem pensar', 'Conta as peças úteis e os pontos de cada espera', 'Já defende: segura as peças perigosas', 'Planos de fan claros, ataque e defesa equilibrados', 'Prevê a próxima compra — o mais forte'],
    ['Für Einsteiger – wirft oft unbedacht ab', 'Zählt nützliche Steine und die Punkte jeder Wartung', 'Kann verteidigen – hält gefährliche Steine zurück', 'Klare Fan-Pläne, Angriff und Abwehr im Gleichgewicht', 'Denkt bis zum nächsten Zug voraus – die stärkste Stufe'],
    ['नए खिलाड़ियों के लिए — अक्सर बिना सोचे टाइल फेंकता है', 'उपयोगी टाइलें और हर इंतज़ार के अंक गिनता है', 'बचाव सीख चुका — ख़तरनाक टाइलें रोकता है', 'साफ़ फ़ैन योजना, आक्रमण और बचाव में संतुलन', 'अगली टाइल तक आगे देखता है — सबसे मज़बूत'],
    ['للمبتدئين — كثيرًا ما يرمي حجرًا دون انتباه', 'يحسب الأحجار المفيدة ونقاط كل انتظار', 'تعلّم الدفاع — يمسك الأحجار الخطرة', 'خطط فان واضحة وتوازن بين الهجوم والدفاع', 'يقرأ السحبة التالية — الأقوى'],
    ['Для новичков — часто сбрасывает не глядя', 'Считает полезные кости и очки каждого ожидания', 'Умеет защищаться — придерживает опасные кости', 'Чёткие планы фанов, баланс атаки и защиты', 'Просчитывает следующий набор — сильнейший'],
    ['適合剛學會規則的人，常有隨手的打牌', '看進張數和聽牌的分數推進手牌', '學會了防守，會扣住危險牌', '番種目標明確，攻守平衡', '會預讀下一張摸牌的最強等級'],
    ['Untuk pemula — sering membuang ubin tanpa pikir', 'Menghitung ubin berguna dan poin tiap tunggu', 'Sudah bisa bertahan — menahan ubin berbahaya', 'Rencana fan jelas, serang dan bertahan seimbang', 'Membaca hingga tarikan berikutnya — terkuat'],
    ['Yeni başlayanlar için — sık sık dikkatsiz taş atar', 'Faydalı taşları ve her beklemenin puanını sayar', 'Savunmayı öğrendi — tehlikeli taşları tutar', 'Net fan planları, dengeli hücum ve savunma', 'Bir sonraki çekişe kadar okur — en güçlüsü']);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tx = (k, l, v) => { let s = (TX[k] && (TX[k][l] || TX[k].en)) || k; if (v) for (const x in v) s = s.replace('{' + x + '}', v[x]); return s; };
  function save() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  const go = q => { if (window.AtlasLoading) AtlasLoading.show(document.documentElement.lang); setTimeout(() => { location.href = '../card/gbmj/?go=' + q; }, 300); };   // (the curtain first, as a full game opens: the game page shows the same one until its table is up)
  const LENS = [4, 8, 16];
  // the rules course's list: the tutorial and the fan list (each card a small fan of tiles drawn with the game's faces, card/mahjong/tiles.js)
  function fan(ids) {
    const U = window.MJTiles; if (!U) return '';
    const m = (ids.length - 1) / 2;
    return `<span class="gbfan">${ids.map((x, i) => `<img src="${U.url(x)}" alt="" style="--r:${((i - m) * 7).toFixed(1)}deg;--y:${(Math.abs(i - m) * 3).toFixed(1)}px">`).join('')}</span>`;
  }
  { const st = document.createElement('style'); st.textContent = '.gbfan{position:relative;display:flex;justify-content:center;align-items:center;height:100%;width:100%}.gbfan img{width:13%;margin:0 -1%;transform:translateY(var(--y)) rotate(var(--r));filter:drop-shadow(0 2px 2px rgba(0,0,0,.25));border-radius:3px}'; document.head.appendChild(st); }
  // lessons: the rules course (g1–g14 with the tutorial and the fan list in among them) and the drills — card/gbmj/lesson-data.js, lesson-drills.js
  let lsP = null;
  const lsLoad = () => lsP || (lsP = ['lesson-data.js?v=16', 'lesson-drills.js?v=20'].reduce((p, f) => p.then(() => new Promise((ok, ng) => { const sc = document.createElement('script'); sc.src = '../card/gbmj/' + f; sc.onload = ok; sc.onerror = ng; document.head.appendChild(sc); })), Promise.resolve()).catch(() => { lsP = null; }));
  const ZI = { E: 27, S: 28, W: 29, N: 30, P: 31, F: 32, C: 33 };
  function parse(str) { const out = []; let b = []; for (const ch of String(str || '').replace(/\s+/g, '')) { if (/\d/.test(ch)) b.push(+ch); else if ('mps'.includes(ch)) { const B = { m: 0, p: 9, s: 18 }[ch]; for (const n of b) out.push(B + n - 1); b = []; } else if (ZI[ch] != null) out.push(ZI[ch]); } return out; }
  const lsFan = ls => { const ty = parse(ls.stages && ls.stages[0] && ls.stages[0].pos.me); const pick = ty.filter((x, i) => i % 2 === 0).slice(0, 7); return pick.length ? fan(pick) : fan([0, 1, 2, 12, 13, 14, 24]); };
  function lsList(kind, l) {
    const d = save(), U = window.MJTiles, T = o => (o && (o[l] || (l === 'zh-TW' && o.zh) || o.en || o.ja)) || '';
    const ready = U && U.ready ? U.ready() : Promise.resolve();
    return Promise.all([ready, lsLoad()]).then(() => window.GBLessonData && GBLessonData.l10n ? GBLessonData.l10n(l) : null).then(() => {   // (ほかの12言語：gbmj/lesson-l10n/ の訳を重ねてから)
      const X = window.GBLessonData, rec = d.ls || {};
      const st = id => rec[id] && rec[id].pass ? 'pass' : rec[id] ? 'try' : 'new';
      const tut = { key: 'tut', cat: '', title: tx('tut', l), sub: tx('tutS', l), st: d.tut && d.tut.done ? 'pass' : 'new', svg: fan([0, 1, 2, 12, 13, 14, 24, 34]) };
      const dex = { key: 'dex', cat: '', title: tx('dex', l), sub: tx('dexS', l), st: 'new', svg: fan([31, 31, 32, 32, 33, 33, 38]) };
      if (!X) return kind === 'rules' ? [tut, dex].map((x, i) => Object.assign(x, { tag: String(i + 1) })) : [];
      if (kind === 'rules') {
        const R = X.RULES.map(r => ({ key: r.id, cat: '', title: T(r.title), sub: T(r.point), st: st(r.id), svg: lsFan(r) }));
        return [R[0], tut].concat(R.slice(1), [dex]).map((x, i) => Object.assign(x, { tag: String(i + 1) }));
      }
      return X.lessons().map(r => { const c = X.CATS.find(y => y.id === r.cat); return { key: r.id, cat: r.cat, catName: c ? T(c.name) : '', title: T(r.title), sub: T(r.point), st: st(r.id), svg: lsFan(r) }; });
    });
  }
  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.gbmj = {
    table: true, mx: true, noPvp: true, levels: 20,   // (noPvp: four seats, no hot-seat game)
    modes: ['ai', 'rated'],
    sizes: LENS, size0: (() => { const s = save().set || {}; return LENS.includes(+s.len) ? +s.len : 16; })(),
    sizeLabel: l => tx('len', l), sizeName: (z, l) => tx('hands', l, { n: z }),
    levelInfo: (n, l) => ({ name: 'Lv.' + n, desc: (LVD[l] || LVD.en)[Math.min(4, Math.floor((n - 1) / 4))], who: '' }),
    ext(m, o) {
      if (m === 'stats') return go('stats');
      if (m === 'lesson') { const id = o && o.id; if (id) return go(id === 'tut' ? 'tut' : id === 'dex' ? 'dex' : 'lesson&id=' + encodeURIComponent(id)); return lsList('lesson', 'ja').then(L => { const x = L.find(y => y.st !== 'pass') || L[0]; go(x ? 'lesson&id=' + x.key : 'lessons'); }); }
      if (m === 'rules') return go('tut');
      if (m === 'rated') return go('rated');
      go('free&len=' + (LENS.includes(+(o && o.size)) ? +o.size : 16) + '&lv=' + Math.max(1, Math.min(20, (o && o.lv) || 6)));
    },
    lsList: (k, l) => lsList(k, l), lsTitle: (k, l) => tx(k === 'rules' ? 'rulesC' : 'lessons', l),
    lsHead: { guide: '../images/atlas/av/chun-0.webp', name: N('国標麻将', 'Chinese Official Mahjong', '国标麻将', '국표마작', 'Mahjong oficial chino', 'Mahjong officiel chinois', 'Mahjong oficial chinês', 'Chinesisches Wettkampf-Mahjong', 'चीनी आधिकारिक माहजोंग', 'ماهجونغ الصيني الرسمي', 'Китайский спортивный маджонг', '國標麻將', 'Mahjong resmi Tiongkok', 'Çin resmî mahjongu') },
    extLabel: (m, l) => m === 'lesson' ? tx('cont', l) : tx('start', l),
    rtNow(opp, l) {   // レート戦: the game's own rating (gbmj-v1 .rate; until the placement games are done, the placement mark)
      const R = save().rate; if (!R) return null;
      if (window.Placement && Placement.on && Placement.on(R)) return [tx('rate', l), tx('place', l)];
      return [tx('rate', l), 'R ' + (R.r | 0)];
    },
  };
})();
