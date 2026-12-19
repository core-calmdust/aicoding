/* GHOST TRAIN — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art and
   the control panel overlay. Illustrated (art.js), set in print fonts, in the player's language: like the cards an
   arcade operator slides behind the bezel glass. app.js hands these to Cab (js/cabinet3d.js) and calls Cab.redraw()
   when the fonts and pictures have arrived or the language changes. claude/bitbox-spec.md §3.1, bitbox-ghost-spec.md. */
(function () {
'use strict';
const A = window.GHOST_ART;
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { tag: '真夜中の遊園地で おばけをつかまえろ！', how: 'あそびかた', s1: 'Bでライト。\nおばけを照らすと\nつかまえられる', s2: '切れたレールは\nAでジャンプ！', s3: '電池が減ると\n光が短くなる。\n電池を拾って回復', ctl: 'そうさ', spd: '←→ ブレーキ・加速', aim: '↑↓ ライトの向き', jp: 'ジャンプ', lt: 'ライト', ltN: '1本の光で\nまとめて照らすと\n得点が倍々に！', fork: '分かれ道は↑↓で選べる', cast: 'キャラクター', ring: 'ミスター・ミッドナイト', ringL: '帽子を上げた時だけ\n顔を照らせる', gh: 'おばけたち', nS: 'フワリン', nP: 'ポップコーン', nI: 'ボルトン', nK: 'ピーカブー', nB: 'バルーン', peekL: '光の中でしか\n見えない', touch: 'おばけにさわるとミス！', sc: '得点表', chain: '1本の光で×2ずつ', item: 'ボーナスアイテム', gb: '面のおばけを2割つかまえるごとに 駅で段階ボーナス。全部で★5', ext: '20000・100000点、以後100000点ごとに1UP', manor: 'おばけ屋敷', manorQ: 'まだ帰りたくなーい！', more: '他にもまだ見ぬおばけが…！？', play: '1プレイ' },
  en: { tag: 'Catch the ghosts of the midnight park!', how: 'HOW TO PLAY', s1: 'Hold B to shine the light. Keep a ghost in the beam to catch it', s2: 'Jump the broken rails with A!', s3: 'A low battery means a short beam. Grab batteries to recharge', ctl: 'CONTROLS', spd: '←→ Brake · speed up', aim: '↑↓ Aim the light', jp: 'Jump', lt: 'Light', ltN: 'Catch several in one beam: the points double each time!', fork: 'At a fork, ↑↓ picks the track', cast: 'CHARACTERS', ring: 'Mr. Midnight', ringL: 'Light his face only while his hat is raised', gh: 'GHOSTS', nS: 'Fuwarin', nP: 'Popcorn', nI: 'Bolton', nK: 'Peekaboo', nB: 'Balloon', peekL: 'Only visible in the light', touch: 'Touch a ghost and you lose a life!', sc: 'SCORE', chain: '×2 for each in one beam', item: 'Bonus items', gb: 'Every fifth of a stage’s ghosts: a bigger bonus at the station. Catch them all for ★5', ext: 'Extra life at 20000, 100000, then every 100000', manor: 'The Haunted Manor', manorQ: 'We don’t want to go home yet!', more: 'And more ghosts yet unseen…!?', play: '1 PLAY' },
  zh: { tag: '在午夜的游乐园里抓住幽灵！', how: '玩法', s1: '按住B打开手电筒，持续照住幽灵就能抓住它', s2: '断掉的轨道用A跳过去！', s3: '电池越少光越短，捡电池来充电', ctl: '操作', spd: '←→ 刹车・加速', aim: '↑↓ 手电筒方向', jp: '跳跃', lt: '手电筒', ltN: '一道光同时照住好几只，分数一路翻倍！', fork: '岔路口用↑↓选择路线', cast: '角色', ring: '午夜先生', ringL: '只有他举起帽子时才能照到脸', gh: '幽灵们', nS: '芙瓦琳', nP: '爆米花', nI: '波尔顿', nK: '躲猫猫', nB: '气球', peekL: '只有在光里才看得见', touch: '碰到幽灵就会失误！', sc: '得分表', chain: '一道光每多一只×2', item: '奖励道具', gb: '每抓到本关两成幽灵，到站奖励就升一级。全部抓到得★5', ext: '20000・100000分奖命，之后每100000分', manor: '鬼屋', manorQ: '我们还不想回去！', more: '还有更多没见过的幽灵…！？', play: '1局' },
  'zh-TW': { tag: '在午夜的遊樂園裡抓住幽靈！', how: '玩法', s1: '按住B打開手電筒，持續照住幽靈就能抓住它', s2: '斷掉的軌道用A跳過去！', s3: '電池越少光越短，撿電池來充電', ctl: '操作', spd: '←→ 煞車・加速', aim: '↑↓ 手電筒方向', jp: '跳躍', lt: '手電筒', ltN: '一道光同時照住好幾隻，分數一路翻倍！', fork: '岔路口用↑↓選擇路線', cast: '角色', ring: '午夜先生', ringL: '只有他舉起帽子時才能照到臉', gh: '幽靈們', nS: '芙瓦琳', nP: '爆米花', nI: '波爾頓', nK: '躲貓貓', nB: '氣球', peekL: '只有在光裡才看得見', touch: '碰到幽靈就會失誤！', sc: '得分表', chain: '一道光每多一隻×2', item: '獎勵道具', gb: '每抓到本關兩成幽靈，到站獎勵就升一級。全部抓到得★5', ext: '20000・100000分獎命，之後每100000分', manor: '鬼屋', manorQ: '我們還不想回去！', more: '還有更多沒見過的幽靈…！？', play: '1局' },
  ko: { tag: '한밤의 놀이공원에서 유령을 잡아라!', how: '플레이 방법', s1: 'B를 누르면 손전등. 유령을 계속 비추면 잡을 수 있다', s2: '끊어진 레일은 A로 점프!', s3: '건전지가 줄면 빛이 짧아진다. 건전지를 주워 충전', ctl: '조작', spd: '←→ 브레이크・가속', aim: '↑↓ 손전등 방향', jp: '점프', lt: '라이트', ltN: '빛 하나로 여럿을 비추면 점수가 두 배씩!', fork: '갈림길은 ↑↓로 선택', cast: '캐릭터', ring: '미스터 미드나이트', ringL: '모자를 들어 올렸을 때만 얼굴을 비출 수 있다', gh: '유령들', nS: '후와린', nP: '팝콘', nI: '볼턴', nK: '까꿍이', nB: '벌룬', peekL: '빛 속에서만 보인다', touch: '유령에 닿으면 미스!', sc: '점수표', chain: '빛 하나에 ×2씩', item: '보너스 아이템', gb: '스테이지 유령의 20%를 잡을 때마다 역에서 단계 보너스. 전부 잡으면 ★5', ext: '20000・100000점에 1UP, 이후 100000점마다', manor: '유령의 집', manorQ: '아직 돌아가기 싫어!', more: '아직 못 본 유령이 더 있다…!?', play: '1플레이' },
  es: { tag: '¡Atrapa a los fantasmas del parque a medianoche!', how: 'CÓMO JUGAR', s1: 'Mantén B para encender la linterna. Ilumina a un fantasma hasta atraparlo', s2: '¡Salta los rieles rotos con A!', s3: 'Con poca batería el haz es corto. Recoge pilas para recargar', ctl: 'CONTROLES', spd: '←→ Frenar · acelerar', aim: '↑↓ Apuntar la luz', jp: 'Saltar', lt: 'Luz', ltN: 'Atrapa varios en un solo haz: ¡los puntos se duplican cada vez!', fork: 'En un desvío, ↑↓ elige la vía', cast: 'PERSONAJES', ring: 'Mr. Midnight', ringL: 'Su cara solo se ilumina cuando alza el sombrero', gh: 'FANTASMAS', nS: 'Fuwarin', nP: 'Palomita', nI: 'Bolton', nK: 'Cucú', nB: 'Balloon', peekL: 'Solo se ve con la luz', touch: '¡Si tocas un fantasma, pierdes una vida!', sc: 'PUNTOS', chain: '×2 por cada uno en el haz', item: 'Objetos extra', gb: 'Cada 20% de los fantasmas de la fase: más bonus en la estación. Todos = ★5', ext: 'Vida extra a 20000, 100000 y cada 100000', manor: 'La Mansión Encantada', manorQ: '¡Todavía no queremos irnos!', more: '¡¿Y más fantasmas aún por ver…?!', play: '1 PARTIDA' },
  fr: { tag: 'Attrape les fantômes du parc à minuit !', how: 'COMMENT JOUER', s1: 'Maintiens B pour allumer la lampe. Garde un fantôme dans le faisceau pour l’attraper', s2: 'Saute les rails cassés avec A !', s3: 'Pile faible, faisceau court. Ramasse des piles pour recharger', ctl: 'COMMANDES', spd: '←→ Freiner · accélérer', aim: '↑↓ Viser la lampe', jp: 'Sauter', lt: 'Lampe', ltN: 'Plusieurs dans un même faisceau : les points doublent à chaque fois !', fork: 'À un aiguillage, ↑↓ choisit la voie', cast: 'PERSONNAGES', ring: 'Mr. Midnight', ringL: 'Son visage ne s’éclaire que chapeau levé', gh: 'FANTÔMES', nS: 'Fuwarin', nP: 'Pop-corn', nI: 'Bolton', nK: 'Coucou', nB: 'Balloon', peekL: 'Visible seulement dans la lumière', touch: 'Toucher un fantôme fait perdre une vie !', sc: 'POINTS', chain: '×2 par fantôme dans le faisceau', item: 'Bonus', gb: 'Chaque 20 % des fantômes du niveau : un bonus croissant à la gare. Tous = ★5', ext: 'Vie en plus à 20000, 100000, puis tous les 100000', manor: 'Le Manoir Hanté', manorQ: 'On ne veut pas encore rentrer !', more: 'Et d’autres fantômes jamais vus… !?', play: '1 PARTIE' },
  pt: { tag: 'Pegue os fantasmas do parque à meia-noite!', how: 'COMO JOGAR', s1: 'Segure B para acender a lanterna. Mantenha o fantasma na luz para pegá-lo', s2: 'Pule os trilhos quebrados com A!', s3: 'Bateria fraca, luz curta. Pegue pilhas para recarregar', ctl: 'CONTROLES', spd: '←→ Frear · acelerar', aim: '↑↓ Mirar a luz', jp: 'Pular', lt: 'Luz', ltN: 'Pegue vários num só feixe: os pontos dobram a cada um!', fork: 'Na bifurcação, ↑↓ escolhe o trilho', cast: 'PERSONAGENS', ring: 'Mr. Midnight', ringL: 'O rosto só pode ser iluminado com o chapéu erguido', gh: 'FANTASMAS', nS: 'Fuwarin', nP: 'Pipoca', nI: 'Bolton', nK: 'Achou', nB: 'Balloon', peekL: 'Só aparece na luz', touch: 'Tocar um fantasma custa uma vida!', sc: 'PONTOS', chain: '×2 por fantasma no feixe', item: 'Itens bônus', gb: 'A cada 20% dos fantasmas da fase: bônus maior na estação. Todos = ★5', ext: 'Vida extra em 20000, 100000 e a cada 100000', manor: 'A Mansão Assombrada', manorQ: 'Ainda não queremos ir embora!', more: 'E mais fantasmas nunca vistos…!?', play: '1 JOGO' },
  de: { tag: 'Fang die Geister im Freizeitpark um Mitternacht!', how: 'SPIELANLEITUNG', s1: 'B halten: Lampe an. Halte einen Geist im Lichtkegel, um ihn zu fangen', s2: 'Spring mit A über kaputte Schienen!', s3: 'Schwache Batterie, kurzer Lichtkegel. Sammle Batterien zum Aufladen', ctl: 'STEUERUNG', spd: '←→ Bremsen · beschleunigen', aim: '↑↓ Lampe richten', jp: 'Springen', lt: 'Lampe', ltN: 'Mehrere in einem Lichtkegel: die Punkte verdoppeln sich jedes Mal!', fork: 'An der Weiche wählt ↑↓ das Gleis', cast: 'FIGUREN', ring: 'Mr. Midnight', ringL: 'Sein Gesicht lässt sich nur bei gehobenem Hut anleuchten', gh: 'GEISTER', nS: 'Fuwarin', nP: 'Popcorn', nI: 'Bolton', nK: 'Kuckuck', nB: 'Balloon', peekL: 'Nur im Licht zu sehen', touch: 'Ein Geist berühren kostet ein Leben!', sc: 'PUNKTE', chain: '×2 für jeden im Lichtkegel', item: 'Bonus-Items', gb: 'Je 20 % der Geister eines Levels: ein steigender Bonus am Bahnhof. Alle = ★5', ext: 'Extraleben bei 20000, 100000, dann alle 100000', manor: 'Das Spukhaus', manorQ: 'Wir wollen noch nicht nach Hause!', more: 'Und noch mehr ungesehene Geister …!?', play: '1 SPIEL' },
  ru: { tag: 'Лови привидений в полночном парке!', how: 'КАК ИГРАТЬ', s1: 'Держи B — фонарик горит. Держи призрака в луче, чтобы поймать', s2: 'Перепрыгивай сломанные рельсы кнопкой A!', s3: 'Батарейка садится — луч короче. Собирай батарейки', ctl: 'УПРАВЛЕНИЕ', spd: '←→ Тормоз · разгон', aim: '↑↓ Направить свет', jp: 'Прыжок', lt: 'Фонарь', ltN: 'Поймай несколько одним лучом — очки удваиваются за каждого!', fork: 'На развилке ↑↓ выбирает путь', cast: 'ПЕРСОНАЖИ', ring: 'Мистер Миднайт', ringL: 'Лицо можно осветить, только когда он поднял шляпу', gh: 'ПРИЗРАКИ', nS: 'Фуварин', nP: 'Попкорн', nI: 'Болтон', nK: 'Ку-ку', nB: 'Балун', peekL: 'Видно только в свете', touch: 'Коснёшься призрака — потеряешь жизнь!', sc: 'ОЧКИ', chain: '×2 за каждого в луче', item: 'Бонусы', gb: 'Каждые 20% призраков уровня — растущий бонус на станции. Все = ★5', ext: 'Жизнь за 20000, 100000, затем каждые 100000', manor: 'Дом с привидениями', manorQ: 'Мы ещё не хотим домой!', more: 'И другие, ещё не виданные призраки…!?', play: '1 ИГРА' },
  tr: { tag: 'Gece yarısı lunaparkın hayaletlerini yakala!', how: 'NASIL OYNANIR', s1: 'B’ye basılı tut, fener yansın. Hayaleti ışıkta tutarak yakala', s2: 'Kırık rayların üstünden A ile zıpla!', s3: 'Pil azaldıkça ışık kısalır. Pilleri toplayıp şarj et', ctl: 'KONTROLLER', spd: '←→ Fren · hızlan', aim: '↑↓ Işığı yönelt', jp: 'Zıpla', lt: 'Işık', ltN: 'Tek ışıkta birkaç tane yakala: puan her seferinde ikiye katlanır!', fork: 'Ayrımda ↑↓ ile hattı seç', cast: 'KARAKTERLER', ring: 'Mr. Midnight', ringL: 'Yüzü yalnızca şapkasını kaldırınca aydınlatılır', gh: 'HAYALETLER', nS: 'Fuwarin', nP: 'Patlamış Mısır', nI: 'Bolton', nK: 'Ce-ee', nB: 'Balloon', peekL: 'Yalnızca ışıkta görünür', touch: 'Bir hayalete değersen can kaybedersin!', sc: 'PUANLAR', chain: 'Işıktaki her biri için ×2', item: 'Bonus eşyalar', gb: 'Bölümdeki hayaletlerin her %20’sine istasyonda artan bonus. Hepsi = ★5', ext: '20000, 100000 ve her 100000’de ekstra can', manor: 'Perili Köşk', manorQ: 'Daha eve gitmek istemiyoruz!', more: 'Ve henüz görülmemiş başka hayaletler…!?', play: '1 OYUN' },
  id: { tag: 'Tangkap hantu taman bermain tengah malam!', how: 'CARA MAIN', s1: 'Tahan B untuk menyalakan senter. Sorot hantu terus untuk menangkapnya', s2: 'Lompati rel yang putus dengan A!', s3: 'Baterai lemah, sinar pendek. Ambil baterai untuk mengisi', ctl: 'KONTROL', spd: '←→ Rem · ngebut', aim: '↑↓ Arahkan senter', jp: 'Lompat', lt: 'Senter', ltN: 'Tangkap beberapa dalam satu sinar: poin berlipat dua tiap kali!', fork: 'Di persimpangan, ↑↓ memilih jalur', cast: 'KARAKTER', ring: 'Mr. Midnight', ringL: 'Wajahnya hanya bisa disorot saat topinya terangkat', gh: 'HANTU', nS: 'Fuwarin', nP: 'Popcorn', nI: 'Bolton', nK: 'Cilukba', nB: 'Balloon', peekL: 'Hanya terlihat dalam cahaya', touch: 'Menyentuh hantu berarti kehilangan nyawa!', sc: 'SKOR', chain: '×2 tiap hantu dalam sinar', item: 'Item bonus', gb: 'Tiap 20% hantu dalam babak: bonus makin besar di stasiun. Semua = ★5', ext: 'Nyawa ekstra di 20000, 100000, lalu tiap 100000', manor: 'Rumah Hantu', manorQ: 'Kami belum mau pulang!', more: 'Dan masih ada hantu yang belum terlihat…!?', play: '1 MAIN' },
  hi: { tag: 'आधी रात के मेले में भूतों को पकड़ो!', how: 'कैसे खेलें', s1: 'B दबाए रखो, टॉर्च जलेगी। भूत को रोशनी में रखो और पकड़ो', s2: 'टूटी पटरी को A से कूदकर पार करो!', s3: 'बैटरी कम तो रोशनी छोटी। बैटरी उठाकर चार्ज करो', ctl: 'नियंत्रण', spd: '←→ ब्रेक · तेज़', aim: '↑↓ टॉर्च की दिशा', jp: 'कूद', lt: 'टॉर्च', ltN: 'एक ही रोशनी में कई भूत: हर बार अंक दोगुने!', fork: 'दोराहे पर ↑↓ से रास्ता चुनो', cast: 'किरदार', ring: 'मिस्टर मिडनाइट', ringL: 'टोपी उठाए तभी चेहरे पर रोशनी डाल सकते हो', gh: 'भूत', nS: 'फ़ुवारिन', nP: 'पॉपकॉर्न', nI: 'बोल्टन', nK: 'झाँकू', nB: 'बैलून', peekL: 'सिर्फ़ रोशनी में दिखता है', touch: 'भूत को छूते ही एक जान गई!', sc: 'अंक', chain: 'रोशनी में हर एक पर ×2', item: 'बोनस चीज़ें', gb: 'स्तर के हर 20% भूतों पर स्टेशन पर बढ़ता बोनस। सब पकड़ो तो ★5', ext: '20000, 100000 और फिर हर 100000 पर एक जान', manor: 'भूतिया हवेली', manorQ: 'हमें अभी घर नहीं जाना!', more: 'और भी अनदेखे भूत…!?', play: '1 खेल' },
  ar: { tag: 'اصطد أشباح مدينة الملاهي في منتصف الليل!', how: 'طريقة اللعب', s1: 'اضغط B باستمرار لتضيء المصباح. أبقِ الشبح في الضوء لتصطاده', s2: 'اقفز فوق القضبان المكسورة بـ A!', s3: 'كلما ضعفت البطارية قصر الضوء. التقط البطاريات لتشحن', ctl: 'التحكم', spd: '←→ فرملة · تسريع', aim: '↑↓ اتجاه الضوء', jp: 'قفز', lt: 'مصباح', ltN: 'اصطد عدة أشباح بضوء واحد: تتضاعف النقاط كل مرة!', fork: 'عند التفرع، ↑↓ يختار المسار', cast: 'الشخصيات', ring: 'مستر ميدنايت', ringL: 'لا يمكن إضاءة وجهه إلا حين يرفع قبعته', gh: 'الأشباح', nS: 'فوارين', nP: 'فشار', nI: 'بولتون', nK: 'بيكابو', nB: 'بالون', peekL: 'لا يُرى إلا في الضوء', touch: 'لمس الشبح يُفقدك حياة!', sc: 'النقاط', chain: '×2 لكل شبح في الضوء', item: 'عناصر إضافية', gb: 'كل 20% من أشباح المرحلة: مكافأة أكبر في المحطة. كلها = ★5', ext: 'حياة عند 20000 و100000 ثم كل 100000', manor: 'القصر المسكون', manorQ: 'لا نريد العودة بعد!', more: 'وأشباح أخرى لم تُرَ بعد…!؟', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py ghost); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'GT Dela', " + SYS, FB = "'GT Round', " + SYS;
const FDL = "'GT Dela', sans-serif";   // the logo and numbers: always the print face (Latin only)
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['GT Dela', 'cabfont-dela.woff2', '400'], ['GT Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=2)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { ride: A.ride(), cart: A.cart(), sheety: A.sheety(), sheetyL: A.sheety(true), pop: A.popcorn(), imp: A.imp(), peek: A.peekaboo(), bal: A.balloon(),
    ring: A.midnight(true), manor: A.manor(), battery: A.battery(), apple: A.candyApple(), candy: A.cottonCandy(), ticket: A.ticket(), torch: A.flashlight(), gap: A.gap(), fork: A.fork(),
    lever: A.lever(), btnA: A.button('#ffc81e', '#c99a00'), btnB: A.button('#22b8e8', '#127e98') };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  // Stella herself is a painted picture (stella.webp); composeRide sets her into the drawn cart. Without it the drawn Stella stays
  jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img.stella = i; res(); }; i.onerror = () => res(); i.src = base + 'stella.webp?v=1'; }));
  Promise.all(jobs).then(() => { if (CAB.img.stella && CAB.img.cart) CAB.img.ride = composeRide(CAB.img.stella, CAB.img.cart); CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- Stella in her cart ---------------- */
// The painted Stella (こあ 2026-12-11: an illustration made outside, 768 x 818, cut out with a white edge) riding the
// drawn cart, in the same 300 x 324 box as art.js ride() (the cart and track at (5, 62), see rideBox): her legs go down
// into the cart, and one white sticker edge runs round girl and cart together. Returns a canvas (units: its height in
// picture units, for pic()).
function composeRide(st, cartImg) {
  const K = 3, W = 300, H = 324, R = 2.6;
  const mk = () => { const c = document.createElement('canvas'); c.width = W * K; c.height = H * K; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return [c, g]; };
  const [fig, fg] = mk(), [sil, sg] = mk(), [out, g] = mk();
  fg.save(); fg.scale(K, K);
  fg.save(); fg.beginPath(); fg.rect(0, 0, W, 62 + 216); fg.clip();   // nothing of her below the floor of the cart
  const s = 0.29 / 0.8; fg.drawImage(st, 19.6, 22, st.width * s, st.height * s); fg.restore();
  fg.drawImage(cartImg, 5, 62, 266, 252); fg.restore();
  sg.drawImage(fig, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#fffdf2'; sg.fillRect(0, 0, W * K, H * K);
  g.save(); g.scale(K, K); g.lineCap = 'round';
  g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(5, 312); g.lineTo(295, 312); g.stroke();
  g.strokeStyle = '#c3c8ff'; g.lineWidth = 4; g.stroke(); g.restore();
  for (let i = 0; i < 20; i++) g.drawImage(sil, Math.cos(i * Math.PI / 10) * R * K, Math.sin(i * Math.PI / 10) * R * K);
  g.drawImage(fig, 0, 0); out.units = H; return out;
}

/* ---------------- drawing helpers ---------------- */
const INK = '#1e1030';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0;
  // Stella's cart picture is taller than the box its callers place (art.js rideBox): h is the cart-and-track box
  const rb = (k === 'ride' || k === 'cheer') && window.GHOST_ART.rideBox, u = rb ? h / rb.u : 0;
  if (rb) h = u * (i.units || i.height / 4);
  const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (rb) g.translate(0, rb.dy * u); if (o.rot) g.rotate(-o.rot); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = h * 0.25; }
  if (o.dark) g.filter = 'brightness(0.22) saturate(0.5)';   // (a shadow of itself: the faces not met yet)
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
// text that fits: shrinks to maxW; outline (o.stroke) under the fill
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = sz * 0.6; }
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); g.shadowBlur = 0; }
  if (o.grad) { const gr = g.createLinearGradient(0, y - sz / 2, 0, y + sz / 2); o.grad.forEach((c, i) => gr.addColorStop(i / (o.grad.length - 1), c)); g.fillStyle = gr; } else g.fillStyle = o.color || INK;
  g.fillText(s, x, y); g.restore(); return sz;
}
// wrapped paragraph: CJK breaks anywhere (not before closing marks), others at spaces. Returns the height used.
function para(g, s, x, y, w, size, o = {}) {
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = /[　-鿿가-힯]/.test(s) && !/ /.test(s.replace(/　/g, ''));
  const lines = [];
  for (const part of s.split('\n')) {
    const units = cjk ? Array.from(part) : part.split(/( +)/); let cur = '';
    for (const u of units) {
      const t = cur + u;
      if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
      else cur = t;
    }
    if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.28);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  if (g.direction === 'rtl' && o.align === 'left') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
function rnd0(seed) { let sd = seed; return () => (sd = (sd * 16807) % 2147483647) / 2147483647; }
function stars(g, x, y, w, h, n, seed) {
  const rnd = rnd0(seed);
  for (let i = 0; i < n; i++) { const r = rnd() * 1.8 + 0.6; g.fillStyle = `rgba(230,240,255,${0.3 + rnd() * 0.6})`; g.beginPath(); g.arc(x + rnd() * w, y + rnd() * h, r, 0, 7); g.fill(); }
  for (let i = 0; i < n / 14; i++) { const cx = x + rnd() * w, cy = y + rnd() * h, s = 4 + rnd() * 6; g.fillStyle = '#e8fff4'; g.beginPath(); g.moveTo(cx, cy - s); g.quadraticCurveTo(cx, cy, cx + s, cy); g.quadraticCurveTo(cx, cy, cx, cy + s); g.quadraticCurveTo(cx, cy, cx - s, cy); g.quadraticCurveTo(cx, cy, cx, cy - s); g.fill(); }
}
// the moon: pale green-white, a soft halo
function moonDisc(g, cx, cy, r) {
  const gl = g.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.8); gl.addColorStop(0, 'rgba(200,255,230,.32)'); gl.addColorStop(1, 'rgba(200,255,230,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, r * 1.8, 0, 7); g.fill();
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r); gr.addColorStop(0, '#fbfff2'); gr.addColorStop(1, '#cfe8c8'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.fillStyle = 'rgba(150,190,150,.35)'; for (const [a, b, c] of [[-0.3, -0.2, 0.18], [0.25, 0.1, 0.12], [-0.05, 0.38, 0.1], [0.35, -0.35, 0.07]]) { g.beginPath(); g.arc(cx + a * r, cy + b * r, c * r, 0, 7); g.fill(); }
}
// the park's skyline in silhouette: a Ferris wheel, tents, a roller-coaster lift hill
function skyline(g, x0, y0, w, h, col, seed) {
  const rnd = rnd0(seed); g.save(); g.fillStyle = col; g.strokeStyle = col;
  // Ferris wheel
  const fx = x0 + w * 0.22, fy = y0 + h * 0.42, fr = h * 0.38; g.lineWidth = Math.max(2, h * 0.025);
  g.beginPath(); g.arc(fx, fy, fr, 0, 7); g.stroke(); g.beginPath(); g.arc(fx, fy, fr * 0.92, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr); g.stroke(); g.beginPath(); g.arc(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr + h * 0.03, h * 0.035, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(fx - fr * 0.5, y0 + h); g.lineTo(fx, fy); g.lineTo(fx + fr * 0.5, y0 + h); g.lineWidth = Math.max(3, h * 0.04); g.stroke();
  // tents
  for (const [tx, tw, th] of [[0.45, 0.12, 0.34], [0.56, 0.08, 0.24], [0.04, 0.08, 0.22]]) { const cx = x0 + w * tx, bw = w * tw; g.beginPath(); g.moveTo(cx - bw / 2, y0 + h); g.lineTo(cx - bw / 2, y0 + h * (1 - th * 0.45)); g.quadraticCurveTo(cx - bw * 0.1, y0 + h * (1 - th * 0.7), cx, y0 + h * (1 - th)); g.quadraticCurveTo(cx + bw * 0.1, y0 + h * (1 - th * 0.7), cx + bw / 2, y0 + h * (1 - th * 0.45)); g.lineTo(cx + bw / 2, y0 + h); g.fill(); g.fillRect(cx - 1.5, y0 + h * (1 - th) - h * 0.06, 3, h * 0.06); }
  // the coaster: lift hill, drop and a loop on trestles
  g.lineWidth = Math.max(2, h * 0.025); const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60, x = x0 + w * (0.62 + t * 0.38); const y = y0 + h * (0.9 - 0.65 * Math.max(0, Math.sin(Math.min(1, t * 1.6) * Math.PI)) * (t < 0.62 ? 1 : 0.5) - (t > 0.62 ? 0.25 * Math.sin((t - 0.62) / 0.38 * Math.PI) : 0)); pts.push([x, y]); }
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
  pts.forEach(([x, y], i) => { if (i % 4 === 0) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y0 + h); g.lineWidth = Math.max(1, h * 0.012); g.stroke(); } });
  g.fillRect(x0, y0 + h - 2, w, 2);
  g.restore();
}
// the logo as printed: chunky letters that wobble, a slime-green GHOST that drips (its O is a ghost's face),
// a candy-orange TRAIN riding a strip of track. two: stacked (cards); else one line (marquee).
function logo(g, cx, cy, maxW, size, two, o) {
  const W1 = [...'GHOST'], W2 = [...'TRAIN'];
  const RO = [-0.12, 0.08, -0.06, 0.1, -0.08], DY = [0.04, -0.06, 0.06, -0.04, 0.05], SC = [1.08, 0.94, 1.06, 0.96, 1.04];
  const lay = (sz, word) => { g.font = `400 ${sz}px ${FDL}`; const ws = word.map((c, i) => g.measureText(c).width * SC[i] * 0.94); return { ws, W: ws.reduce((a, b) => a + b, 0) }; };
  let sz = size, gap = 0.36, L1, L2, W;
  const fit = () => { L1 = lay(sz, W1); L2 = lay(sz, W2); W = two ? Math.max(L1.W, L2.W) : L1.W + L2.W + sz * gap; };
  fit(); while (W > maxW && sz > 10) { sz -= 2; fit(); }
  g.save(); g.translate(cx, cy); g.rotate(-0.03); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const at = [];
  const place = (word, Lw, ox, oy, line) => { let x = ox - Lw.W / 2; word.forEach((c, i) => { at.push({ c, x: x + Lw.ws[i] / 2, y: oy + DY[i] * sz, r: RO[(i + line * 2) % 5] * (line ? -1 : 1), k: SC[i], line }); x += Lw.ws[i]; }); };
  if (two) { place(W1, L1, 0, -sz * 0.6, 0); place(W2, L2, 0, sz * 0.6, 1); }
  else { const tot = L1.W + L2.W + sz * gap; place(W1, L1, -tot / 2 + L1.W / 2, 0, 0); place(W2, L2, tot / 2 - L2.W / 2, 0, 1); }
  const each = (f, only) => at.forEach((a, i) => { if (only != null && a.line !== only) return; g.save(); g.translate(a.x, a.y); g.rotate(a.r); g.font = `400 ${sz * a.k}px ${FDL}`; f(a.c, sz * a.k, a, i); g.restore(); });
  // the track under TRAIN, seen a little from above: two steel rails on wooden ties, the letters riding on it
  // (こあ2 2026-12-19「線路になってるのはなんと無くわかるのですが白い部分は不要」「線路っぽくしてください」: no white strip)
  // o.noTrack leaves it out: the screen's dot copy lays its own, dot by dot, from logo.track (game.js dotTrack)
  const tl = at.filter(a => a.line === 1), x0 = tl[0].x - sz * 0.62, x1 = tl[tl.length - 1].x + sz * 0.62, rf = (two ? sz * 0.6 : 0) + sz * 0.46, rn = rf + sz * 0.24, ties = [];   // far rail, near rail (wider: nearer)
  for (let x = x0 + sz * 0.14; x < x1 - sz * 0.08; x += sz * 0.32) ties.push(x);
  logo.track = { x0, x1, rf, rn, ties, a: -0.03, sz };
  const track = () => {
    const tie = (x, d) => { g.beginPath(); g.moveTo(x - sz * 0.075 - d, rf - sz * 0.05 - d); g.lineTo(x + sz * 0.075 + d, rf - sz * 0.05 - d); g.lineTo(x + sz * 0.105 + d, rn + sz * 0.05); g.lineTo(x + sz * 0.105 + d, rn + sz * 0.1 + d); g.lineTo(x - sz * 0.105 - d, rn + sz * 0.1 + d); g.lineTo(x - sz * 0.105 - d, rn + sz * 0.05); g.closePath(); };
    const rail = (ry, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, ry); g.lineTo(x1, ry); g.stroke(); };
    g.save(); g.lineCap = 'butt'; g.lineJoin = 'round';
    // the ink drop shadow and rim, as the letters have
    g.fillStyle = INK; g.save(); g.translate(sz * 0.03, sz * 0.08); ties.forEach(x => { tie(x, sz * 0.035); g.fill(); }); rail(rf, sz * 0.1, INK); rail(rn, sz * 0.13, INK); g.restore();
    ties.forEach(x => { tie(x, sz * 0.035); g.fill(); });
    // the ties: a lit top and a dark front edge
    ties.forEach(x => { g.fillStyle = '#a8532e'; tie(x, 0); g.fill();
      g.fillStyle = '#6b2e1b'; g.fillRect(x - sz * 0.105, rn + sz * 0.05, sz * 0.21, sz * 0.05); });
    // the rails: ink rim, steel, a dark foot and a cool shine along the head
    rail(rf, sz * 0.1, INK); rail(rn, sz * 0.13, INK);
    for (const [ry, w] of [[rf, sz * 0.05], [rn, sz * 0.07]]) { rail(ry, w, '#9aa0b5'); rail(ry + w * 0.3, w * 0.4, '#5d6278'); rail(ry - w * 0.22, w * 0.35, '#c3c8ff'); }
    g.restore(); };
  // slime drips under GHOST (drawn as part of the letters' outline passes)
  const drips = []; at.forEach((a, i) => { if (a.line === 0 && [0, 2, 4].includes(i)) drips.push({ x: a.x + (i === 2 ? -sz * 0.12 : sz * 0.1), y: a.y + sz * 0.34, l: sz * (i === 2 ? 0.42 : 0.28) }); });
  const dripPath = (d, grow) => { g.beginPath(); g.moveTo(d.x - sz * 0.07 - grow, d.y - sz * 0.06); g.lineTo(d.x - sz * 0.05 - grow, d.y + d.l); g.arc(d.x, d.y + d.l, sz * 0.06 + grow, Math.PI, 0, true); g.lineTo(d.x + sz * 0.07 + grow, d.y - sz * 0.06); g.closePath(); };
  // ink drop shadow, then the ink rim, white rim, fill, gloss: each pass over every letter so the outlines merge
  g.save(); g.translate(sz * 0.03, sz * 0.1); g.fillStyle = INK; drips.forEach(d => { dripPath(d, sz * 0.09); g.fill(); }); each((c, s) => { g.strokeStyle = INK; g.lineWidth = s * 0.34; g.strokeText(c, 0, 0); g.fillStyle = INK; g.fillText(c, 0, 0); }); g.restore();
  if (!(o && o.noTrack)) track();   // over the letters' shadow, under their rims: TRAIN stands on the rails
  g.fillStyle = INK; drips.forEach(d => { dripPath(d, sz * 0.09); g.fill(); });
  each((c, s) => { g.strokeStyle = INK; g.lineWidth = s * 0.34; g.strokeText(c, 0, 0); });
  each((c, s) => { g.strokeStyle = '#fff'; g.lineWidth = s * 0.18; g.strokeText(c, 0, 0); });
  g.fillStyle = '#fff'; drips.forEach(d => { dripPath(d, sz * 0.045); g.fill(); });
  const cols = [['#eaffb8', '#7ef0a0', '#1fae8a'], ['#fff27a', '#ffa62e', '#e0521c']];
  each((c, s, a) => { const C = cols[a.line], gr = g.createLinearGradient(0, -s / 2, 0, s / 2); C.forEach((v, j) => gr.addColorStop(j / 2, v)); g.fillStyle = gr; g.fillText(c, 0, 0); });
  drips.forEach(d => { const gr = g.createLinearGradient(0, d.y, 0, d.y + d.l); gr.addColorStop(0, '#1fae8a'); gr.addColorStop(1, '#7ef0a0'); g.fillStyle = gr; dripPath(d, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(d.x - sz * 0.02, d.y + d.l - sz * 0.01, sz * 0.02, 0, 7); g.fill(); });
  // gloss: a soft white band across the top of each letter, clipped to the letter by drawing it on a sheet
  { const t = document.createElement('canvas'), m = Math.ceil((two ? Math.max(L1.W, L2.W) : W) + sz * 2), mh = Math.ceil(sz * (two ? 3.6 : 2.4)); t.width = m; t.height = mh; const q = t.getContext('2d');
    q.translate(m / 2, mh / 2); q.textAlign = 'center'; q.textBaseline = 'middle';
    at.forEach(a => { q.save(); q.translate(a.x, a.y); q.rotate(a.r); q.font = `400 ${sz * a.k}px ${FDL}`; q.fillStyle = '#fff'; q.fillText(a.c, 0, 0);
      q.globalCompositeOperation = 'destination-out'; q.fillRect(-sz, -sz * a.k * 0.06, sz * 2, sz * 2); q.globalCompositeOperation = 'source-over'; q.restore(); });
    g.globalAlpha = 0.42; g.drawImage(t, -m / 2, -mh / 2); g.globalAlpha = 1; }
  // the O of GHOST is a ghost's face: two eyes and an "o" mouth in the counter
  { const a = at[2], s = sz * a.k; g.save(); g.translate(a.x, a.y); g.rotate(a.r);
    // eyes on the ring's brow, the counter becomes the round "oo" mouth, blush on the cheeks
    for (const dx of [-0.12, 0.12]) { g.fillStyle = INK; g.beginPath(); g.ellipse(dx * s, -s * 0.2, s * 0.042, s * 0.062, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(dx * s + s * 0.014, -s * 0.222, s * 0.015, 0, 7); g.fill(); }
    g.fillStyle = INK; g.beginPath(); g.ellipse(0, s * 0.02, s * 0.075, s * 0.12, 0, 0, 7); g.fill(); g.fillStyle = '#ff4d6d'; g.beginPath(); g.ellipse(0, s * 0.08, s * 0.045, s * 0.04, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,122,162,.75)'; for (const dx of [-0.2, 0.2]) { g.beginPath(); g.ellipse(dx * s, -s * 0.06, s * 0.04, s * 0.024, 0, 0, 7); g.fill(); }
    g.restore(); }
  g.restore();
  return sz;
}
function heading(g, s, x, y, w, col) {
  const h = 62; g.fillStyle = col; rr(g, x, y, w, h, 14); g.fill();
  g.fillStyle = 'rgba(255,255,255,.2)'; rr(g, x + 5, y + 5, w - 10, h / 2 - 5, 10); g.fill();
  text(g, s, x + w / 2, y + h / 2 + 2, 38, { font: FD, weight: 400, color: '#fff', max: w - 28, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); text(g, String(n), x, y + 1, 28, { font: FDL, weight: 400, color: '#fff' }); };
// a cone of torchlight from (x, y) toward angle a
function beam(g, x, y, a, len, half, alpha = 1) {
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha;
  const gr = g.createRadialGradient(x, y, 0, x, y, len); gr.addColorStop(0, 'rgba(255,250,190,.75)'); gr.addColorStop(0.6, 'rgba(255,240,150,.32)'); gr.addColorStop(1, 'rgba(255,240,150,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.arc(x, y, len, a - half, a + half); g.closePath(); g.fill(); g.restore();
}

/* ---------------- the cards (512 × 2048) ---------------- */
function nightBand(g, w, y0, y1, seed) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#0c0a2a'); gr.addColorStop(0.5, '#22104a'); gr.addColorStop(1, '#120a30'); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0);
  stars(g, 0, y0, w, y1 - y0, 80, seed);
}
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#fbf8ef'; rr(g, x, y, w, h, 20); g.fill(); g.restore();
  g.strokeStyle = '#dcd6f0'; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 14); g.stroke();
}
// a paper panel sized to what is printed on it: draw the content on a sheet first, then the paper, then the sheet
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // the printed mint border with corner bolts
  g.strokeStyle = '#7ef0a0'; g.lineWidth = 7; rr(g, 9, 9, w - 18, h - 18, 24); g.stroke();
  g.strokeStyle = 'rgba(126,240,160,.4)'; g.lineWidth = 2; rr(g, 19, 19, w - 38, h - 38, 18); g.stroke();
  for (const [x, y] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]) { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
}
let F = 1;   // paragraph scale on the left card (card() picks it)
const C_RED = '#e8344e', C_BLUE = '#2f6fd8', C_PUR = '#7a3fd0', C_ORG = '#e0700a', C_TEAL = '#14967a';
function cardHow(g, w, h, dry) {
  const m = 26, iw = w - m * 2;
  nightBand(g, w, 0, h, 13); frame(g, w, h);
  const sz = logo(g, w / 2, 132, iw - 64, 92, true);
  text(g, 'MIDNIGHT COASTER', w / 2, 132 + sz * 1.8, 24, { font: FDL, weight: 400, color: '#ffd23f', ls: 4, max: iw });
  // the picture: the moon over the park, Lumi's beam catching a ghost
  moonDisc(g, w - 120, 396, 64);
  skyline(g, 20, 330, w - 40, 170, 'rgba(70,40,130,.85)', 3);
  beam(g, w / 2 + 108, 437, -0.72, 230, 0.3);
  pic(g, 'sheetyL', w - 84, 392, 104, { rot: 0.12, glow: 'rgba(255,240,150,.9)' });
  pic(g, 'pop', 70, 336, 52, { rot: -0.2, alpha: 0.85 });
  pic(g, 'ride', w / 2 - 20, 520, 260, { shadow: 'rgba(0,0,0,.45)' });
  // the catch line on a ribbon
  let y = 670;
  g.fillStyle = C_RED; g.beginPath(); g.moveTo(m - 6, y); g.lineTo(w - m + 6, y); g.lineTo(w - m - 8, y + 34); g.lineTo(w - m + 6, y + 68); g.lineTo(m - 6, y + 68); g.lineTo(m + 8, y + 34); g.closePath(); g.fill();
  text(g, T('tag'), w / 2, y + 35, 30, { color: '#fff', max: iw - 50, stroke: '#8a1028', sw: 6 });
  // how to play: three numbered steps
  y = section(g, m, 762, iw, g => {
    y = 782; heading(g, T('how'), m + 18, y, iw - 36, C_RED); y += 86;
    const step = (n, k, img, ih) => {
      const th = para(g, T(k), m + 70, y, iw - 196, 29 * F, { align: 'left', measure: true });
      const bh = Math.max(ih + 10, th + 8);
      num(g, n, m + 44, y + 20, C_RED); para(g, T(k), m + 70, y, iw - 196, 29 * F, { align: 'left' });
      pic(g, img, w - m - 68, y + bh / 2 - 4, ih);
      y += bh + 20 * F;
    };
    step(1, 's1', 'sheetyL', 104); step(2, 's2', 'gap', 74); step(3, 's3', 'battery', 100);
    return y;
  });
  // controls
  y += 22; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 20; heading(g, T('ctl'), m + 18, y, iw - 36, C_BLUE); y += 84;
    const lx = m + 104;
    pic(g, 'lever', lx, y + 72, 140);
    g.fillStyle = INK; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(lx + dx * 76, y + 60 + dy * 68); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 268, bx = m + 386;
    pic(g, 'btnA', ax, y + 58, 62); text(g, 'A', ax, y + 52, 30, { font: FDL, weight: 400, color: INK });
    pic(g, 'btnB', bx, y + 58, 62); text(g, 'B', bx, y + 52, 30, { font: FDL, weight: 400, color: '#fff' });
    text(g, T('jp'), ax, y + 104, 28, { max: 116 }); text(g, T('lt'), bx, y + 104, 28, { max: 116 });
    y += 168;
    text(g, T('spd'), m + 30, y, 27, { align: 'left', max: iw - 60 }); y += 38;
    text(g, T('aim'), m + 30, y, 27, { align: 'left', max: iw - 60 }); y += 34;
    const nh = Math.max(120, para(g, T('ltN'), 0, 0, iw - 186, 26 * F, { measure: true }) + 32);
    g.fillStyle = '#fff6d0'; rr(g, m + 18, y, iw - 36, nh, 16); g.fill();
    pic(g, 'torch', m + 80, y + nh / 2, 56, { rot: -0.1 });
    para(g, T('ltN'), m + 146, y + 16, iw - 186, 26 * F, { align: 'left', lh: 1.25, color: '#8a4a00' });
    y += nh + 16;
    pic(g, 'fork', m + 60, y + 30, 56);
    text(g, T('fork'), w / 2 + 34, y + 30, 27, { max: iw - 140, color: C_BLUE });
    return y + 74;
  });
  if (dry) return y;
  // footer: the price plate
  y = Math.max(y + 24, h - 120); g.fillStyle = '#7ef0a0'; rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 82, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  nightBand(g, w, 0, h, 31); frame(g, w, h);
  text(g, T('cast'), w / 2, 90, 52, { font: FD, weight: 400, color: '#fff', stroke: C_PUR, sw: 13, max: iw - 44 });
  // Mr. Midnight under a spotlight
  g.save(); g.globalCompositeOperation = 'lighter'; const sp = g.createLinearGradient(0, 120, 0, 520); sp.addColorStop(0, 'rgba(255,240,170,.05)'); sp.addColorStop(1, 'rgba(255,240,170,.3)');
  g.fillStyle = sp; g.beginPath(); g.moveTo(w / 2 - 40, 120); g.lineTo(w / 2 + 40, 120); g.lineTo(w / 2 + 190, 500); g.lineTo(w / 2 - 190, 500); g.closePath(); g.fill(); g.restore();
  g.fillStyle = 'rgba(255,240,170,.18)'; g.beginPath(); g.ellipse(w / 2, 496, 190, 26, 0, 0, 7); g.fill();
  pic(g, 'ring', w / 2, 318, 360, { shadow: 'rgba(0,0,0,.45)' });
  g.fillStyle = INK; rr(g, m + 10, 506, iw - 20, 66, 33); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; rr(g, m + 16, 512, iw - 32, 54, 27); g.stroke();
  text(g, T('ring'), w / 2, 540, 32, { color: '#ffd23f', max: iw - 70 });
  let y = 588 + para(g, T('ringL'), w / 2, 588, iw - 30, 27, { color: '#f2ecff' }) + 18;
  // the ghosts
  const yy0 = y; y = section(g, m, yy0, iw, g => {
    y += 20; heading(g, T('gh'), m + 18, y, iw - 36, C_PUR); y += 82;
    const cell = (k, cx, ih, nm, pts) => { pic(g, k, cx, y + 50, ih); text(g, T(nm), cx, y + 112, 22, { color: '#3a2a6a', max: iw / 3 - 10 }); text(g, String(pts), cx, y + 138, 22, { font: FDL, weight: 400, color: '#d81b52' }); };
    cell('sheety', m + iw / 6 + 4, 92, 'nS', 200); cell('imp', m + iw / 2, 92, 'nI', 300); cell('bal', m + iw * 5 / 6 - 4, 98, 'nB', 300);
    y += 166;
    cell('pop', m + iw / 6 + 4, 62, 'nP', 100);
    // Peekaboo, in a lit box: seen only in the light
    { const bx = m + iw / 3 + 4, bw = iw - iw / 3 - 22, px = bx + 62; g.fillStyle = '#e4f6ff'; rr(g, bx, y - 8, bw, 160, 16); g.fill();
      pic(g, 'peek', px, y + 50, 92); text(g, T('nK'), px, y + 112, 22, { color: '#3a2a6a', max: 118 }); text(g, '500', px, y + 138, 22, { font: FDL, weight: 400, color: '#d81b52' });
      const tw = bw - 136, th = para(g, T('peekL'), 0, 0, tw, 23, { measure: true }); para(g, T('peekL'), bx + 124 + tw / 2, y + 66 - th / 2, tw, 23, { color: '#1a7fa8' }); }
    y += 166;
    // the faces still to come, as shadows (こあ 2026-12-15「他にもまだみぬ敵が！？みたいな感じで省略しても良い」)
    g.fillStyle = '#ece6fa'; rr(g, m + 18, y - 4, iw - 36, 58, 29); g.fill();
    for (let i = 0; i < 3; i++) pic(g, ['sheety', 'imp', 'peek'][i], m + 46 + i * 28, y + 27, 34, { alpha: 0.85, dark: 1 });
    text(g, '?', m + 60, y + 8, 20, { font: FDL, weight: 400, color: '#7a5ac8' }); text(g, '?', m + 116, y + 6, 18, { font: FDL, weight: 400, color: '#7a5ac8' });
    { const tw = iw - 150, th = para(g, T('more'), 0, 0, tw, 21, { measure: true }); para(g, T('more'), m + 128 + tw / 2, y + 25 - th / 2, tw, 21, { color: '#5a3aa0' }); }
    y += 72;
    g.fillStyle = '#ffe6eb'; rr(g, m + 18, y, iw - 36, 54, 27); g.fill();
    text(g, '×  ' + T('touch'), w / 2, y + 28, 27, { color: '#d81b52', max: iw - 60 });
    return y + 74;
  });
  // score table
  y += 20; const sy0 = y; y = section(g, m, sy0, iw, g => {
    y += 20; heading(g, T('sc'), m + 18, y, iw - 36, C_ORG); y += 92;
    pic(g, 'sheety', m + 56, y, 50); pic(g, 'sheety', m + 92, y + 6, 44, { alpha: 0.9 }); pic(g, 'sheety', m + 124, y + 12, 38, { alpha: 0.8 });
    text(g, T('chain'), m + 156, y + 4, 26, { align: 'left', max: iw - 180 });
    y += 70;
    text(g, T('item'), w / 2, y, 26, { color: '#7a6a8a', max: iw - 40 }); y += 58;
    [['ticket', 100, 40], ['candy', 500, 74], ['apple', 1000, 72]].forEach(([k, p, ih], i) => { const cx = m + iw / 2 + (i - 1) * (iw - 120) / 2; pic(g, k, cx, y, ih); text(g, String(p), cx, y + 54, 22, { font: FDL, weight: 400, color: '#d81b52' }); });
    y += 96;
    // ghost-count tiers: 20, 40 … 100% of a stage's ghosts, each tier adds more at the station
    para(g, T('gb'), w / 2, y, iw - 40, 24, { color: '#3a8a5a' }); y += para(g, T('gb'), 0, 0, iw - 40, 24, { measure: true }) + 14;
    [20, 40, 60, 80, 100].forEach((n, i) => { const cx = m + 58 + i * (iw - 116) / 4; g.fillStyle = '#e8f8ee'; rr(g, cx - 38, y - 6, 76, 64, 14); g.fill(); for (let k = 0; k <= i; k++) text(g, '★', cx + (k - i / 2) * 12, y + 4, 12, { color: '#f0a020' }); text(g, n + '%', cx, y + 22, 17, { font: FDL, weight: 400, color: '#3a8a5a' }); text(g, String(n * 50), cx, y + 44, 18, { font: FDL, weight: 400, color: '#d81b52' }); });
    y += 76;
    g.fillStyle = '#fff0c4'; rr(g, m + 18, y, iw - 36, 54, 27); g.fill();
    text(g, T('ext'), w / 2, y + 28, 26, { color: '#a85200', max: iw - 64 });
    return y + 74;
  });
  // the Manor looms at the bottom
  y = Math.max(y + 10, h - 270);
  const kg = g.createRadialGradient(w / 2 - 80, y + 130, 10, w / 2 - 80, y + 130, 220); kg.addColorStop(0, 'rgba(126,240,160,.35)'); kg.addColorStop(1, 'rgba(126,240,160,0)'); g.fillStyle = kg; g.fillRect(14, y - 30, w - 28, 290);
  pic(g, 'manor', w / 2 - 100, y + 124, 224, { shadow: 'rgba(0,0,0,.5)' });
  text(g, T('manor'), w / 2 + 112, y + 72, 34, { color: '#7ef0a0', max: 210, stroke: INK, sw: 8 });
  const q = /^(ja|zh|zh-TW)$/.test(CAB.lang);
  para(g, (q ? '「' : '“') + T('manorQ') + (q ? '」' : '”'), w / 2 + 112, y + 108, 210, 27, { color: '#e2ffe8' });
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c0a2e'); gr.addColorStop(1, '#3a1868'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  stars(g, 0, 0, w, h * 0.8, 150, 7);
  moonDisc(g, w / 2, h * 0.46, h * 0.4);
  skyline(g, 0, h * 0.48, w * 0.5, h * 0.52, 'rgba(60,30,110,.9)', 1);
  g.save(); g.translate(w, 0); g.scale(-1, 1); skyline(g, 0, h * 0.5, w * 0.5, h * 0.5, 'rgba(60,30,110,.9)', 2); g.restore();
  // the cast at the ends: Lumi's beam reaching for a ghost, the Manor rolling in
  beam(g, w * 0.1 + h * 0.363, h * 0.383, -0.2, h * 0.8, 0.22, 0.9);
  pic(g, 'ride', w * 0.1, h * 0.62, h * 0.74, { shadow: 'rgba(0,0,0,.45)' });
  pic(g, 'sheetyL', w * 0.235, h * 0.36, h * 0.36, { rot: 0.15, glow: 'rgba(255,240,150,.9)' });
  pic(g, 'manor', w * 0.89, h * 0.54, h * 0.9, { shadow: 'rgba(0,0,0,.45)' });
  pic(g, 'bal', w * 0.77, h * 0.36, h * 0.44, { rot: -0.15 }); pic(g, 'pop', w * 0.735, h * 0.74, h * 0.24);
  const sz = logo(g, w / 2, h * 0.4, w * 0.46, h * 0.46);
  text(g, 'MIDNIGHT COASTER', w / 2, h * 0.4 + sz * 1.0, h * 0.1, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: h * 0.03, ls: 6 });
  if (CAB.lang !== 'en') text(g, T('tag'), w / 2, h * 0.92, h * 0.07, { color: '#e8fff0', max: w * 0.42 });
  // edge vignette: lightbox falloff
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (canvas has the cabinet's front on the right)
function side(g, w, h, s, safe, o = {}) {
  // a midnight funfair poster (こあ 2026-12-11「アート性の高い側面」): the moon over a giant lit Ferris wheel, the coaster
  // track swooping down through a loop, Stella's cart throwing its torch beam into the ghosts, Mr. Midnight in a spotlight,
  // bunting, halftone, and the tents at the foot
  const K = window.BBArt; if (!K) return;
  const I = CAB.img;
  K.vgrad(g, 0, 0, w, h, [[0, '#05030e'], [0.35, '#1a0b3c'], [0.7, '#2a0f4a'], [1, '#08201f']]);
  K.stars(g, 0, 0, w, h * 0.5, 140, 13, '#e8fff4');
  // the moon, a ghost flitting across it
  const mx = w * 0.52, my = h * 0.12, mr = w * 0.3;
  K.glow(g, mx, my, mr * 2.4, 'rgba(160,255,200,.4)', 0.8);
  moonDisc(g, mx, my, mr);
  K.tint(g, I.sheetyL, mx + mr * 0.25, my - mr * 0.1, mr * 0.55, 'rgba(20,10,40,.85)', { rot: -0.2 });
  // the Ferris wheel: a dark ring of spokes hung with warm bulbs
  { const fx = w * 0.18, fy = h * 0.3, fr = w * 0.62, col = 'rgba(14,6,34,.92)';
    g.save(); g.strokeStyle = col; g.lineWidth = w * 0.014; for (const k of [1, 0.94, 0.4]) { g.beginPath(); g.arc(fx, fy, fr * k, 0, 7); g.stroke(); }
    for (let i = 0; i < 16; i++) { const an = i / 16 * Math.PI * 2; g.lineWidth = w * 0.006; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(an) * fr, fy + Math.sin(an) * fr); g.stroke();
      g.fillStyle = col; g.beginPath(); g.arc(fx + Math.cos(an) * fr, fy + Math.sin(an) * fr + w * 0.04, w * 0.035, 0, 7); g.fill(); g.fillRect(fx + Math.cos(an) * fr - w * 0.003, fy + Math.sin(an) * fr, w * 0.006, w * 0.04); }
    g.lineWidth = w * 0.03; g.beginPath(); g.moveTo(fx - fr * 0.45, h * 0.62); g.lineTo(fx, fy); g.lineTo(fx + fr * 0.45, h * 0.62); g.stroke();
    for (let i = 0; i < 64; i++) { const an = i / 64 * Math.PI * 2, x = fx + Math.cos(an) * fr * 0.97, y = fy + Math.sin(an) * fr * 0.97; K.glow(g, x, y, w * 0.022, i % 2 ? 'rgba(255,200,90,.9)' : 'rgba(150,255,200,.9)'); g.fillStyle = i % 2 ? '#ffe7a8' : '#d8ffe8'; g.beginPath(); g.arc(x, y, w * 0.005, 0, 7); g.fill(); }
    g.restore(); }
  // the coaster: twin rails on ties, dropping from the top right, round a loop and away to the front
  const P = [];
  { const seg = (x0, y0, x1, y1, x2, y2, x3, y3, n) => { for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]); } };
    seg(w * 1.05, h * 0.3, w * 0.8, h * 0.31, w * 0.75, h * 0.52, w * 0.52, h * 0.56, 30);
    const lx = w * 0.42, ly = h * 0.5, lr = w * 0.2;   // the loop
    for (let i = 1; i <= 40; i++) { const an = Math.PI / 2 + i / 40 * Math.PI * 2; P.push([lx + Math.cos(an) * lr * (1 - i / 160) - i / 40 * w * 0.06, ly + lr * 0.3 + Math.sin(an) * lr]); }
    seg(P[P.length - 1][0], P[P.length - 1][1], w * 0.2, h * 0.6, w * 0.55, h * 0.64, w * 1.05, h * 0.6, 30); }
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  // trestles down to the ground
  g.strokeStyle = 'rgba(20,8,40,.9)'; g.lineWidth = w * 0.008; P.forEach(([x, y], i) => { if (i % 6 === 0 && y > h * 0.33) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (i % 12 ? 1 : -1) * w * 0.03, h * 0.72); g.stroke(); } });
  const path = () => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  g.strokeStyle = '#1a0c30'; g.lineWidth = w * 0.06; path(); g.stroke();
  g.strokeStyle = '#3a2468'; g.lineWidth = w * 0.045; path(); g.stroke();
  g.strokeStyle = '#a8f0c8'; g.lineWidth = w * 0.008; g.setLineDash([w * 0.012, w * 0.024]); path(); g.stroke(); g.setLineDash([]);
  P.forEach(([x, y], i) => { if (i % 3 === 0) { g.fillStyle = i % 2 ? '#ffd86a' : '#ff6aa8'; K.glow(g, x, y, w * 0.02, i % 2 ? 'rgba(255,210,90,.8)' : 'rgba(255,110,170,.8)'); g.beginPath(); g.arc(x, y, w * 0.006, 0, 7); g.fill(); } });
  g.restore();
  // the ghosts in the torch beam, and others hanging back in the dark
  // Lumi's cart rides the drop: sat on the track, tipped to its slope
  let ck = 1; for (let i = 1; i < 29; i++) if (Math.abs(P[i][0] - w * 0.56) < Math.abs(P[ck][0] - w * 0.56)) ck = i;
  const ca = Math.max(-0.45, Math.atan2(P[ck - 1][1] - P[ck + 1][1], P[ck - 1][0] - P[ck + 1][0])), cs = w * 0.42;
  const cx = P[ck][0] + Math.sin(ca) * cs * 0.3, cy = P[ck][1] - Math.cos(ca) * cs * 0.3;
  pic(g, 'peek', w * 0.2, h * 0.4, w * 0.16, { alpha: 0.45 }); pic(g, 'sheetyL', w * 0.86, h * 0.2, w * 0.13, { alpha: 0.5 });
  const bx = cx + (Math.cos(ca) * 0.491 + Math.sin(ca) * 0.321) * cs, by = cy + (Math.sin(ca) * 0.491 - Math.cos(ca) * 0.321) * cs;   // the flashlight's lens in the tipped picture
  beam(g, bx, by, Math.atan2(h * 0.37 - by, w * 0.2 - bx), w * 0.85, 0.2, 1);
  pic(g, 'sheety', w * 0.24, h * 0.36, w * 0.2, { rot: -0.2 }); pic(g, 'bal', w * 0.08, h * 0.43, w * 0.14); pic(g, 'imp', w * 0.4, h * 0.42, w * 0.13, { rot: 0.2 });
  // Lumi's cart on the drop
  pic(g, 'ride', cx, cy, cs, { rot: ca, shadow: 'rgba(0,0,0,.6)' });
  // bunting across the sky over the fair
  { g.save(); g.strokeStyle = 'rgba(255,240,220,.5)'; g.lineWidth = 1.5; const y0 = h * 0.6, n = 9; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; g.lineTo(t * w, y0 + Math.sin(t * Math.PI) * h * 0.018); } g.stroke();
    const cols = ['#ff6aa8', '#ffd86a', '#7cf0a8', '#9a8cff'];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = t * w, y = y0 + Math.sin(t * Math.PI) * h * 0.018; g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(x - w * 0.04, y); g.lineTo(x + w * 0.04, y); g.lineTo(x, y + w * 0.08); g.closePath(); g.fill(); }
    g.restore(); }
  // the title
  // (kept inside what the cabinet shows of the side: BBArt.fit). o.noTitle leaves it out: the console boxes cut the
  // poster above it and lay their own logo (tools/retro-boxart-ghost.html, こあ 2026-12-19「トロッコの下に大きいロゴの見切れ」)
  const ly = h * 0.7, F = K.fit(safe, w, ly - w * 0.26, ly + w * 0.32);
  if (!o.noTitle) { const sz = logo(g, F.cx, ly, Math.min(w * 0.86, F.w), w * 0.17, true);
  text(g, 'MIDNIGHT COASTER', F.cx, ly + sz * 1.55, w * 0.05, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: w * 0.012, ls: 3, max: F.w * 0.88 }); }
  // Mr. Midnight in a spotlight, the tents behind him
  { g.save(); const sx = w * 0.32; const gr = g.createLinearGradient(0, h * 0.6, 0, h); gr.addColorStop(0, 'rgba(255,240,190,0)'); gr.addColorStop(1, 'rgba(255,240,190,.28)'); g.fillStyle = gr; g.globalCompositeOperation = 'lighter';
    g.beginPath(); g.moveTo(sx - w * 0.04, h * 0.6); g.lineTo(sx + w * 0.04, h * 0.6); g.lineTo(sx + w * 0.3, h * 0.98); g.lineTo(sx - w * 0.3, h * 0.98); g.closePath(); g.fill(); g.restore(); }
  { const tent = (x, y, tw, th, c1, c2) => { g.save(); g.beginPath(); g.moveTo(x - tw / 2, y); g.quadraticCurveTo(x - tw * 0.2, y - th * 0.4, x, y - th); g.quadraticCurveTo(x + tw * 0.2, y - th * 0.4, x + tw / 2, y); g.closePath(); g.clip();
      for (let i = -6; i < 6; i++) { g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.moveTo(x, y - th); g.lineTo(x + i * tw * 0.12, y + 2); g.lineTo(x + (i + 1) * tw * 0.12, y + 2); g.closePath(); g.fill(); } g.restore(); };
    tent(w * 0.8, h * 0.93, w * 0.5, h * 0.12, '#5a1a4a', '#2a0f3a'); tent(w * 0.98, h * 0.95, w * 0.34, h * 0.08, '#2a4a3a', '#123026'); }
  K.glow(g, w * 0.32, h * 0.86, w * 0.35, 'rgba(255,220,150,.25)');
  pic(g, 'ring', w * 0.32, h * 0.85, w * 0.5, { shadow: 'rgba(0,0,0,.6)' });
  pic(g, 'pop', w * 0.72, h * 0.95, w * 0.11); pic(g, 'candy', w * 0.88, h * 0.82, w * 0.12, { rot: 0.2 }); pic(g, 'ticket', w * 0.62, h * 0.82, w * 0.12, { rot: -0.3 });
  // halftone mist rising from the ground
  K.halftone(g, 0, h * 0.72, w, h * 0.28, w * 0.03, 'rgba(124,240,168,.16)', (x, y) => (y - h * 0.72) / (h * 0.28));
  K.vignette(g, w, h, 0.4);
  K.grain(g, w, h, 5000, 0.06, 9);
}
function panel(g, w, h, L) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a1048'); gr.addColorStop(1, '#0b0820'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  stars(g, 0, 0, w, h, 90, 19);
  // a strip of track along the front edge
  { const y = h - 30; g.fillStyle = '#6b2e1b'; for (let x = 6; x < w; x += 28) g.fillRect(x, y - 6, 12, 20); g.fillStyle = '#c3c8ff'; g.fillRect(0, y - 2, w, 6); }
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  // lever plate
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(0, -110); g.lineTo(10, -94); g.lineTo(-10, -94); g.fill(); g.restore(); }
  text(g, T('spd'), lx, ly + 128, 26, { color: '#fff', max: 300 }); text(g, T('aim'), lx, ly + 160, 26, { color: '#fff', max: 300 });
  const lab = (xy, s, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + dy, 30, { color: col, max: 200 }); };
  lab(L.a, 'A  ' + T('jp'), '#ffd23f'); lab(L.b, 'B  ' + T('lt'), '#5fd6ff');
  pic(g, 'torch', X(L.b[0]) + 130, Y(L.b[1]) - 34, 52, { rot: -0.3, alpha: 0.95 });
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.5, h * 0.7, w * 0.22, 64);
  pic(g, 'sheety', w * 0.37, h * 0.7, 70, { rot: -0.15 }); pic(g, 'pop', w * 0.625, h * 0.71, 50, { rot: 0.2 });
}

window.GHOST_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) {
    if (s !== 'L') return cardCast(g, w, h);
    // long languages: set the card's paragraphs a little smaller until everything fits above the price plate
    const t = document.createElement('canvas'); t.width = w; t.height = h; const tg = t.getContext('2d');
    for (F = 1; F > 0.72; F -= 0.04) if (cardHow(tg, w, h, true) <= h - 132) break;
    cardHow(g, w, h); F = 1;
  },
  panel,
});
})();
