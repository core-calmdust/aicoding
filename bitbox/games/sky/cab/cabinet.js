/* SKY PINBALL — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art and
   the control panel overlay. Illustrated (cab/art.js), set in print fonts, in the player's language. app.js hands these
   to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the language changes.
   The print set is a morning flight: a bright sky over a sea of clouds, sky-chart paper (a faint grid, a compass rose)
   edged with the airship's red-and-white stripes, brass rivets and boarding-pass tickets. claude/bitbox-sky-spec.md §8. */
(function () {
'use strict';
const A = window.SKY_ART;
/* ---------------- words (14 languages; the cast's names and the controls come from the game's i18n.js) ---------------- */
const TX = {
  ja: { tag: '5つの浮島をめぐって、星のレンズを取り返せ！', how: 'あそびかた', s1: '島はぜんぶピンボール台。SKY ターゲット・風車・つり橋の3つの目標をクリアしよう', s2: 'クリアしたら、もう一度つり橋へ。ボールが飛行船に乗りこんで、次の島へ出航！', s3: 'SKY ターゲットを3つ倒すと LOCK。飛行船に3球ためてマルチボール！ 3島目と5島目には空賊がおそってくる', ctl: 'そうさ', tip: '↑で台をゆらしてボールを救え。\nでも続けてゆらしすぎると TILT！', cast: 'キャラクター', luluT: '飛行船ポムポム号のパイロット', luluQ: '空ならまかせて！ レンズはぜったい取り返すよ！', puffT: '雲の精', puffL: 'フリッパーのあいだに浮かんで、落ちるボールをはね返してくれる', gustoT: '空賊', gustoQ: 'ガハハ！ 星のレンズはいただいた！', table: '台のしかけ', kBump: 'バンパー', dBump: '光ると×3', kSky: 'SKY', dSky: 'LOCK 点灯', kMill: '風車', dMill: '左の軌道', kBridge: 'つり橋', dBridge: '飛行船へ', kSaucer: 'ふしぎ穴', dSaucer: '何かが起こる', kBlimp: '空賊船', dBlimp: '橋と軌道で攻撃', sc: '得点表', pBump: 'バンパー', pDrop: 'SKY ターゲット', pBank: '3つぜんぶ（島での回数ごとに）', pRamp: 'つり橋', pOrbit: '軌道', pLock: 'ボールロック', pJack: 'ジャックポット', pBoss: '空賊をやっつける', pSail: '出航（×島の番号）', ext: '150万点ごとにボール＋1', play: '1プレイ' },
  en: { tag: 'Fly the five islands and win back the Star Lens!', how: 'HOW TO PLAY', s1: 'Every island is a pinball table. Meet its three goals: knock down the SKY targets, spin the windmill, shoot the rope bridge.', s2: 'Then shoot the rope bridge once more: the ball boards the airship and you SET SAIL for the next island!', s3: 'Drop all three SKY targets to light LOCK. Lock 3 balls in the airship for MULTIBALL! On islands 3 and 5 the sky pirate attacks.', ctl: 'CONTROLS', tip: 'Nudge with ↑ to save a ball,\nbut nudge too often and it TILTS!', cast: 'CHARACTERS', luluT: 'Pilot of the airship POMPOM', luluQ: 'Leave the sky to me! We’ll get that lens back!', puffT: 'Cloud spirit', puffL: 'Floats between the flippers and bounces falling balls back up.', gustoT: 'The sky pirate', gustoQ: 'Ga-ha-ha! The Star Lens is mine!', table: 'ON THE TABLE', kBump: 'Bumper', dBump: 'Lit: ×3', kSky: 'SKY', dSky: 'Lights LOCK', kMill: 'Windmill', dMill: 'Left orbit', kBridge: 'Rope bridge', dBridge: 'To the airship', kSaucer: 'Saucer', dSaucer: 'Mystery award', kBlimp: 'Pirate blimp', dBlimp: 'Bridge and orbits hit it', sc: 'SCORE', pBump: 'Bumper', pDrop: 'SKY target', pBank: 'All three (more each time on an island)', pRamp: 'Rope bridge', pOrbit: 'Orbit', pLock: 'Ball lock', pJack: 'Jackpot', pBoss: 'Pirate defeated', pSail: 'SET SAIL (× island number)', ext: 'Extra ball every 1,500,000 points', play: '1 PLAY' },
  zh: { tag: '飞越五座浮岛，夺回星之透镜！', how: '玩法', s1: '每座岛都是一张弹球台。完成三个目标：打倒 SKY 靶、转动风车、射上吊桥。', s2: '完成后再射一次吊桥：弹珠登上飞艇，启航前往下一座岛！', s3: '打倒全部三个 SKY 靶点亮 LOCK。在飞艇里锁住 3 颗球就是多球！第 3 和第 5 座岛会遭到空贼袭击。', ctl: '操作', tip: '用 ↑ 摇动球台救球，\n但摇得太频繁就会 TILT！', cast: '角色', luluT: '飞艇波姆波姆号的驾驶员', luluQ: '天空就交给我吧！一定要把透镜夺回来！', puffT: '云之精灵', puffL: '漂浮在挡板之间，把落下的球弹回去。', gustoT: '空贼', gustoQ: '嘎哈哈！星之透镜归我啦！', table: '球台机关', kBump: '弹跳柱', dBump: '亮起时×3', kSky: 'SKY', dSky: '点亮 LOCK', kMill: '风车', dMill: '左侧轨道', kBridge: '吊桥', dBridge: '通往飞艇', kSaucer: '神秘洞', dSaucer: '神秘奖励', kBlimp: '空贼飞艇', dBlimp: '用吊桥和轨道攻击', sc: '得分表', pBump: '弹跳柱', pDrop: 'SKY 靶', pBank: '三个全倒（每岛次数越多越高）', pRamp: '吊桥', pOrbit: '轨道', pLock: '锁球', pJack: '头奖', pBoss: '击败空贼', pSail: '启航（×岛的编号）', ext: '每 150 万分奖励一球', play: '1局' },
  'zh-TW': { tag: '飛越五座浮島，奪回星之透鏡！', how: '玩法', s1: '每座島都是一張彈珠台。完成三個目標：打倒 SKY 靶、轉動風車、射上吊橋。', s2: '完成後再射一次吊橋：彈珠登上飛艇，啟航前往下一座島！', s3: '打倒全部三個 SKY 靶點亮 LOCK。在飛艇裡鎖住 3 顆球就是多球！第 3 和第 5 座島會遭到空賊襲擊。', ctl: '操作', tip: '用 ↑ 搖動球台救球，\n但搖得太頻繁就會 TILT！', cast: '角色', luluT: '飛艇波姆波姆號的駕駛員', luluQ: '天空就交給我吧！一定要把透鏡奪回來！', puffT: '雲之精靈', puffL: '漂浮在擋板之間，把落下的球彈回去。', gustoT: '空賊', gustoQ: '嘎哈哈！星之透鏡歸我啦！', table: '球台機關', kBump: '彈跳柱', dBump: '亮起時×3', kSky: 'SKY', dSky: '點亮 LOCK', kMill: '風車', dMill: '左側軌道', kBridge: '吊橋', dBridge: '通往飛艇', kSaucer: '神秘洞', dSaucer: '神秘獎勵', kBlimp: '空賊飛艇', dBlimp: '用吊橋和軌道攻擊', sc: '得分表', pBump: '彈跳柱', pDrop: 'SKY 靶', pBank: '三個全倒（每島次數越多越高）', pRamp: '吊橋', pOrbit: '軌道', pLock: '鎖球', pJack: '頭獎', pBoss: '擊敗空賊', pSail: '啟航（×島的編號）', ext: '每 150 萬分獎勵一球', play: '1局' },
  ko: { tag: '다섯 개의 떠 있는 섬을 날아 별의 렌즈를 되찾아라!', how: '플레이 방법', s1: '섬은 모두 핀볼대. SKY 타깃 쓰러뜨리기・풍차 돌리기・구름다리 쏘기, 세 가지 목표를 달성하자.', s2: '달성하면 구름다리를 한 번 더! 공이 비행선에 올라타 다음 섬으로 출항!', s3: 'SKY 타깃 3개를 모두 쓰러뜨리면 LOCK. 비행선에 공 3개를 모으면 멀티볼! 3번째와 5번째 섬에는 하늘 해적이 습격한다.', ctl: '조작', tip: '↑로 대를 흔들어 공을 구하자.\n하지만 너무 자주 흔들면 TILT!', cast: '캐릭터', luluT: '비행선 폼폼호의 파일럿', luluQ: '하늘은 나한테 맡겨! 렌즈는 꼭 되찾을 거야!', puffT: '구름의 정령', puffL: '플리퍼 사이에 떠서 떨어지는 공을 튕겨 준다.', gustoT: '하늘 해적', gustoQ: '가하하! 별의 렌즈는 내 거다!', table: '대의 장치', kBump: '범퍼', dBump: '빛나면 ×3', kSky: 'SKY', dSky: 'LOCK 점등', kMill: '풍차', dMill: '왼쪽 궤도', kBridge: '구름다리', dBridge: '비행선으로', kSaucer: '신비한 구멍', dSaucer: '무언가 일어난다', kBlimp: '해적 비행선', dBlimp: '다리와 궤도로 공격', sc: '점수표', pBump: '범퍼', pDrop: 'SKY 타깃', pBank: '3개 전부 (섬에서 횟수마다 증가)', pRamp: '구름다리', pOrbit: '궤도', pLock: '볼 록', pJack: '잭팟', pBoss: '하늘 해적 격파', pSail: '출항 (×섬 번호)', ext: '150만 점마다 공 +1', play: '1플레이' },
  es: { tag: '¡Vuela por las cinco islas y recupera la Lente Estelar!', how: 'CÓMO JUGAR', s1: 'Cada isla es una mesa de pinball. Cumple sus tres metas: derriba las dianas SKY, haz girar el molino y sube por el puente colgante.', s2: 'Luego tira otra vez al puente: la bola sube al dirigible y ZARPAS hacia la siguiente isla.', s3: 'Derriba las tres dianas SKY para encender LOCK. ¡Guarda 3 bolas en el dirigible para el MULTIBALL! En las islas 3 y 5 ataca el pirata del cielo.', ctl: 'CONTROLES', tip: 'Sacude con ↑ para salvar la bola,\n¡pero si sacudes demasiado, TILT!', cast: 'PERSONAJES', luluT: 'Piloto del dirigible POMPOM', luluQ: '¡Déjame el cielo a mí! ¡Recuperaremos esa lente!', puffT: 'Espíritu de las nubes', puffL: 'Flota entre los flippers y devuelve hacia arriba las bolas que caen.', gustoT: 'El pirata del cielo', gustoQ: '¡Ja, ja, ja! ¡La Lente Estelar es mía!', table: 'EN LA MESA', kBump: 'Bumper', dBump: 'Encendido: ×3', kSky: 'SKY', dSky: 'Enciende LOCK', kMill: 'Molino', dMill: 'Órbita izquierda', kBridge: 'Puente', dBridge: 'Al dirigible', kSaucer: 'Agujero', dSaucer: 'Premio sorpresa', kBlimp: 'Dirigible pirata', dBlimp: 'Atácalo con puente y órbitas', sc: 'PUNTOS', pBump: 'Bumper', pDrop: 'Diana SKY', pBank: 'Las tres (más cada vez en una isla)', pRamp: 'Puente colgante', pOrbit: 'Órbita', pLock: 'Bola guardada', pJack: 'Jackpot', pBoss: 'Pirata derrotado', pSail: 'ZARPAR (× número de isla)', ext: 'Bola extra cada 1.500.000 puntos', play: '1 PARTIDA' },
  fr: { tag: 'Survole les cinq îles et reprends la Lentille Étoile !', how: 'COMMENT JOUER', s1: 'Chaque île est un flipper. Remplis ses trois objectifs : abattre les cibles SKY, faire tourner le moulin, monter sur le pont de corde.', s2: 'Puis vise encore le pont : la bille monte à bord du dirigeable et tu METS LES VOILES vers l’île suivante !', s3: 'Abats les trois cibles SKY pour allumer LOCK. Bloque 3 billes dans le dirigeable pour le MULTIBALL ! Aux îles 3 et 5, le pirate du ciel attaque.', ctl: 'COMMANDES', tip: 'Secoue avec ↑ pour sauver la bille,\nmais trop de secousses et c’est TILT !', cast: 'PERSONNAGES', luluT: 'Pilote du dirigeable POMPOM', luluQ: 'Le ciel, c’est mon affaire ! On va la récupérer, cette lentille !', puffT: 'Esprit des nuages', puffL: 'Flotte entre les flippers et renvoie les billes qui tombent.', gustoT: 'Le pirate du ciel', gustoQ: 'Ha ha ha ! La Lentille Étoile est à moi !', table: 'SUR LE PLATEAU', kBump: 'Bumper', dBump: 'Allumé : ×3', kSky: 'SKY', dSky: 'Allume LOCK', kMill: 'Moulin', dMill: 'Orbite gauche', kBridge: 'Pont de corde', dBridge: 'Vers le dirigeable', kSaucer: 'Trou', dSaucer: 'Prix mystère', kBlimp: 'Dirigeable pirate', dBlimp: 'Touche-le par le pont et les orbites', sc: 'POINTS', pBump: 'Bumper', pDrop: 'Cible SKY', pBank: 'Les trois (plus à chaque fois sur une île)', pRamp: 'Pont de corde', pOrbit: 'Orbite', pLock: 'Bille bloquée', pJack: 'Jackpot', pBoss: 'Pirate vaincu', pSail: 'EN ROUTE (× numéro de l’île)', ext: 'Bille extra tous les 1 500 000 points', play: '1 PARTIE' },
  pt: { tag: 'Voe pelas cinco ilhas e recupere a Lente Estelar!', how: 'COMO JOGAR', s1: 'Cada ilha é uma mesa de pinball. Cumpra três metas: derrube os alvos SKY, gire o moinho e acerte a ponte de corda.', s2: 'Depois acerte a ponte mais uma vez: a bola embarca no dirigível e você ZARPA para a próxima ilha!', s3: 'Derrube os três alvos SKY para acender LOCK. Prenda 3 bolas no dirigível para o MULTIBALL! Nas ilhas 3 e 5 o pirata do céu ataca.', ctl: 'CONTROLES', tip: 'Sacuda com ↑ para salvar a bola,\nmas sacuda demais e dá TILT!', cast: 'PERSONAGENS', luluT: 'Piloto do dirigível POMPOM', luluQ: 'Deixa o céu comigo! Vamos recuperar essa lente!', puffT: 'Espírito das nuvens', puffL: 'Flutua entre os flippers e rebate as bolas que caem.', gustoT: 'O pirata do céu', gustoQ: 'Ha-ha-ha! A Lente Estelar é minha!', table: 'NA MESA', kBump: 'Bumper', dBump: 'Aceso: ×3', kSky: 'SKY', dSky: 'Acende LOCK', kMill: 'Moinho', dMill: 'Órbita esquerda', kBridge: 'Ponte', dBridge: 'Até o dirigível', kSaucer: 'Buraco', dSaucer: 'Prêmio surpresa', kBlimp: 'Dirigível pirata', dBlimp: 'Acerte pela ponte e órbitas', sc: 'PONTOS', pBump: 'Bumper', pDrop: 'Alvo SKY', pBank: 'Os três (mais a cada vez na ilha)', pRamp: 'Ponte de corda', pOrbit: 'Órbita', pLock: 'Bola presa', pJack: 'Jackpot', pBoss: 'Pirata derrotado', pSail: 'ZARPAR (× número da ilha)', ext: 'Bola extra a cada 1.500.000 pontos', play: '1 JOGO' },
  de: { tag: 'Fliege über die fünf Inseln und hol die Sternenlinse zurück!', how: 'SPIELANLEITUNG', s1: 'Jede Insel ist ein Flipper. Erfülle drei Ziele: SKY-Ziele umwerfen, die Windmühle drehen, die Hängebrücke treffen.', s2: 'Dann noch einmal die Brücke: Die Kugel steigt ins Luftschiff und du STICHST IN SEE zur nächsten Insel!', s3: 'Wirf alle drei SKY-Ziele um, dann leuchtet LOCK. Sperre 3 Kugeln im Luftschiff ein: MULTIBALL! Auf Insel 3 und 5 greift der Himmelspirat an.', ctl: 'STEUERUNG', tip: 'Mit ↑ rütteln rettet die Kugel,\naber zu oft gerüttelt heißt TILT!', cast: 'FIGUREN', luluT: 'Pilotin des Luftschiffs POMPOM', luluQ: 'Den Himmel überlass mir! Wir holen die Linse zurück!', puffT: 'Wolkengeist', puffL: 'Schwebt zwischen den Flippern und stößt fallende Kugeln zurück.', gustoT: 'Der Himmelspirat', gustoQ: 'Ha-ha-ha! Die Sternenlinse gehört mir!', table: 'AUF DEM TISCH', kBump: 'Bumper', dBump: 'Leuchtet: ×3', kSky: 'SKY', dSky: 'LOCK an', kMill: 'Windmühle', dMill: 'Linker Orbit', kBridge: 'Hängebrücke', dBridge: 'Zum Luftschiff', kSaucer: 'Loch', dSaucer: 'Überraschung', kBlimp: 'Piraten-Zeppelin', dBlimp: 'Treffer über Brücke und Orbits', sc: 'PUNKTE', pBump: 'Bumper', pDrop: 'SKY-Ziel', pBank: 'Alle drei (jedes Mal mehr pro Insel)', pRamp: 'Hängebrücke', pOrbit: 'Orbit', pLock: 'Kugel gesperrt', pJack: 'Jackpot', pBoss: 'Pirat besiegt', pSail: 'IN SEE STECHEN (× Inselnummer)', ext: 'Extrakugel alle 1.500.000 Punkte', play: '1 SPIEL' },
  ru: { tag: 'Облети пять парящих островов и верни Звёздную линзу!', how: 'КАК ИГРАТЬ', s1: 'Каждый остров — пинбольный стол. Выполни три цели: сбей мишени SKY, раскрути мельницу, попади на верёвочный мост.', s2: 'Потом ещё раз в мост: шарик садится на дирижабль, и ты ОТПРАВЛЯЕШЬСЯ к следующему острову!', s3: 'Сбей все три мишени SKY — загорится LOCK. Запри 3 шарика в дирижабле — МУЛЬТИБОЛ! На 3-м и 5-м островах нападает небесный пират.', ctl: 'УПРАВЛЕНИЕ', tip: 'Толкни стол ↑, чтобы спасти шарик,\nно толкнёшь слишком часто — TILT!', cast: 'ПЕРСОНАЖИ', luluT: 'Пилот дирижабля «ПОМПОМ»', luluQ: 'Небо — это ко мне! Мы вернём линзу!', puffT: 'Дух облаков', puffL: 'Парит между флипперами и отбивает падающие шарики.', gustoT: 'Небесный пират', gustoQ: 'Га-ха-ха! Звёздная линза моя!', table: 'НА СТОЛЕ', kBump: 'Бампер', dBump: 'Горит: ×3', kSky: 'SKY', dSky: 'Зажигает LOCK', kMill: 'Мельница', dMill: 'Левая орбита', kBridge: 'Мост', dBridge: 'К дирижаблю', kSaucer: 'Лунка', dSaucer: 'Сюрприз', kBlimp: 'Дирижабль пиратов', dBlimp: 'Бей с моста и орбит', sc: 'ОЧКИ', pBump: 'Бампер', pDrop: 'Мишень SKY', pBank: 'Все три (каждый раз больше на острове)', pRamp: 'Верёвочный мост', pOrbit: 'Орбита', pLock: 'Захват шарика', pJack: 'Джекпот', pBoss: 'Пират побеждён', pSail: 'В ПУТЬ (× номер острова)', ext: 'Доп. шарик каждые 1 500 000 очков', play: '1 ИГРА' },
  tr: { tag: 'Beş uçan adayı dolaş, Yıldız Merceği’ni geri al!', how: 'NASIL OYNANIR', s1: 'Her ada bir langırt masası. Üç hedefi tamamla: SKY hedeflerini devir, yel değirmenini döndür, ip köprüye at.', s2: 'Sonra köprüye bir kez daha: top hava gemisine biner ve sıradaki adaya YELKEN AÇARSIN!', s3: 'Üç SKY hedefini de devir, LOCK yansın. Hava gemisinde 3 top kilitle: MULTIBALL! 3. ve 5. adada gökyüzü korsanı saldırır.', ctl: 'KONTROLLER', tip: 'Topu kurtarmak için ↑ ile masayı salla,\nama çok sallarsan TILT!', cast: 'KARAKTERLER', luluT: 'POMPOM hava gemisinin pilotu', luluQ: 'Gökyüzünü bana bırak! O merceği geri alacağız!', puffT: 'Bulut ruhu', puffL: 'Paletlerin arasında süzülür, düşen topları geri sektirir.', gustoT: 'Gökyüzü korsanı', gustoQ: 'Ha-ha-ha! Yıldız Merceği artık benim!', table: 'MASADA', kBump: 'Tampon', dBump: 'Yanınca ×3', kSky: 'SKY', dSky: 'LOCK yakar', kMill: 'Yel değirmeni', dMill: 'Sol yörünge', kBridge: 'İp köprü', dBridge: 'Hava gemisine', kSaucer: 'Çukur', dSaucer: 'Sürpriz ödül', kBlimp: 'Korsan zeplini', dBlimp: 'Köprü ve yörüngelerle vur', sc: 'PUANLAR', pBump: 'Tampon', pDrop: 'SKY hedefi', pBank: 'Üçü birden (adada her seferinde artar)', pRamp: 'İp köprü', pOrbit: 'Yörünge', pLock: 'Top kilidi', pJack: 'Büyük ikramiye', pBoss: 'Korsan yenildi', pSail: 'YELKEN AÇ (× ada numarası)', ext: 'Her 1.500.000 puanda ekstra top', play: '1 OYUN' },
  id: { tag: 'Terbangi lima pulau melayang dan rebut kembali Lensa Bintang!', how: 'CARA MAIN', s1: 'Setiap pulau adalah meja pinball. Penuhi tiga target: jatuhkan target SKY, putar kincir angin, tembak jembatan tali.', s2: 'Lalu tembak jembatan sekali lagi: bola naik ke kapal udara dan kamu BERLAYAR ke pulau berikutnya!', s3: 'Jatuhkan ketiga target SKY untuk menyalakan LOCK. Kunci 3 bola di kapal udara untuk MULTIBALL! Di pulau 3 dan 5 bajak laut langit menyerang.', ctl: 'KONTROL', tip: 'Goyang meja dengan ↑ untuk menyelamatkan bola,\ntapi terlalu sering bisa TILT!', cast: 'KARAKTER', luluT: 'Pilot kapal udara POMPOM', luluQ: 'Serahkan langit padaku! Kita rebut lensanya!', puffT: 'Roh awan', puffL: 'Melayang di antara flipper dan memantulkan bola yang jatuh.', gustoT: 'Bajak laut langit', gustoQ: 'Ha-ha-ha! Lensa Bintang milikku!', table: 'DI MEJA', kBump: 'Bumper', dBump: 'Menyala: ×3', kSky: 'SKY', dSky: 'Nyalakan LOCK', kMill: 'Kincir', dMill: 'Orbit kiri', kBridge: 'Jembatan tali', dBridge: 'Ke kapal udara', kSaucer: 'Lubang', dSaucer: 'Hadiah misteri', kBlimp: 'Kapal bajak laut', dBlimp: 'Serang lewat jembatan dan orbit', sc: 'SKOR', pBump: 'Bumper', pDrop: 'Target SKY', pBank: 'Ketiganya (makin besar tiap kali di pulau)', pRamp: 'Jembatan tali', pOrbit: 'Orbit', pLock: 'Kunci bola', pJack: 'Jackpot', pBoss: 'Bajak laut kalah', pSail: 'BERLAYAR (× nomor pulau)', ext: 'Bola ekstra tiap 1.500.000 poin', play: '1 MAIN' },
  hi: { tag: 'पाँच उड़ते द्वीपों पर उड़ो और सितारा लेंस वापस लाओ!', how: 'कैसे खेलें', s1: 'हर द्वीप एक पिनबॉल टेबल है। तीन लक्ष्य पूरे करो: SKY टारगेट गिराओ, पवनचक्की घुमाओ, रस्सी के पुल पर गेंद मारो।', s2: 'फिर एक बार और पुल पर: गेंद हवाई जहाज़ में चढ़ती है और तुम अगले द्वीप की ओर रवाना!', s3: 'तीनों SKY टारगेट गिराने पर LOCK जलता है। हवाई जहाज़ में 3 गेंदें लॉक करो: मल्टीबॉल! तीसरे और पाँचवें द्वीप पर आसमानी समुद्री डाकू हमला करता है।', ctl: 'नियंत्रण', tip: 'गेंद बचाने के लिए ↑ से टेबल हिलाओ,\nपर बहुत हिलाया तो TILT!', cast: 'किरदार', luluT: 'हवाई जहाज़ पॉमपॉम की पायलट', luluQ: 'आसमान मुझ पर छोड़ दो! लेंस वापस लाकर रहेंगे!', puffT: 'बादल की आत्मा', puffL: 'फ्लिपरों के बीच तैरता है और गिरती गेंदें वापस उछालता है।', gustoT: 'आसमानी डाकू', gustoQ: 'हा-हा-हा! सितारा लेंस अब मेरा है!', table: 'टेबल पर', kBump: 'बंपर', dBump: 'जलने पर ×3', kSky: 'SKY', dSky: 'LOCK जलाओ', kMill: 'पवनचक्की', dMill: 'बायाँ ऑर्बिट', kBridge: 'रस्सी पुल', dBridge: 'हवाई जहाज़ तक', kSaucer: 'छेद', dSaucer: 'रहस्य इनाम', kBlimp: 'डाकू का जहाज़', dBlimp: 'पुल और ऑर्बिट से वार', sc: 'अंक', pBump: 'बंपर', pDrop: 'SKY टारगेट', pBank: 'तीनों (द्वीप पर हर बार ज़्यादा)', pRamp: 'रस्सी पुल', pOrbit: 'ऑर्बिट', pLock: 'बॉल लॉक', pJack: 'जैकपॉट', pBoss: 'डाकू हारा', pSail: 'रवाना (× द्वीप संख्या)', ext: 'हर 15,00,000 अंक पर एक गेंद', play: '1 खेल' },
  ar: { tag: 'حلّق فوق الجزر الخمس الطائرة واستعد عدسة النجمة!', how: 'طريقة اللعب', s1: 'كل جزيرة طاولة بينبول. أنجز أهدافها الثلاثة: أسقط أهداف SKY، أدر الطاحونة، صوّب نحو جسر الحبال.', s2: 'ثم صوّب نحو الجسر مرة أخرى: تصعد الكرة إلى المنطاد وتُبحر نحو الجزيرة التالية!', s3: 'أسقط أهداف SKY الثلاثة ليضيء LOCK. احبس 3 كرات في المنطاد لتحصل على MULTIBALL! في الجزيرتين 3 و5 يهاجم قرصان السماء.', ctl: 'التحكم', tip: 'هزّ الطاولة بـ ↑ لتنقذ الكرة،\nلكن الهزّ الكثير يعني TILT!', cast: 'الشخصيات', luluT: 'قائدة المنطاد بومبوم', luluQ: 'اتركوا السماء لي! سنستعيد العدسة!', puffT: 'روح السحاب', puffL: 'يطفو بين المضارب ويرد الكرات الساقطة إلى الأعلى.', gustoT: 'قرصان السماء', gustoQ: 'ها ها ها! عدسة النجمة صارت لي!', table: 'على الطاولة', kBump: 'المصدّ', dBump: 'مضاء: ×3', kSky: 'SKY', dSky: 'يضيء LOCK', kMill: 'الطاحونة', dMill: 'المدار الأيسر', kBridge: 'جسر الحبال', dBridge: 'إلى المنطاد', kSaucer: 'الحفرة', dSaucer: 'جائزة غامضة', kBlimp: 'منطاد القراصنة', dBlimp: 'اضربه من الجسر والمدارات', sc: 'النقاط', pBump: 'المصدّ', pDrop: 'هدف SKY', pBank: 'الثلاثة معًا (أكثر كل مرة في الجزيرة)', pRamp: 'جسر الحبال', pOrbit: 'المدار', pLock: 'حبس كرة', pJack: 'الجائزة الكبرى', pBoss: 'هزيمة القرصان', pSail: 'الإبحار (× رقم الجزيرة)', ext: 'كرة إضافية كل 1,500,000 نقطة', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … sky); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'SK Dela', " + SYS, FB = "'SK Round', " + SYS;
const FDL = "'SK Dela', sans-serif";   // the logo, the numbers: always the print face
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];
// the cast's names and the controls, as the game says them (i18n.js)
const N = k => { const I = window.SkyI18n || {}; return (I[CAB.lang] && I[CAB.lang][k]) || (I.en && I.en[k]) || k; };
const CJK = () => /^(ja|zh|zh-TW)$/.test(CAB.lang);
const quote = s => (CJK() ? '「' + s + '」' : '“' + s + '”');

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['SK Dela', 'cabfont-dela.woff2', '400'], ['SK Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { lulu: A.lulu(), luluW: A.lulu({ wave: 1 }), luluJ: A.lulu({ joy: 1, wave: 1 }), puff: A.puff(), puffH: A.puff({ happy: 1 }), puffB: A.puff({ happy: 1, blow: 1 }), gusto: A.gusto(), gustoL: A.gusto({ laugh: 1, point: 1 }), ship: A.pompom(), shipL: A.pompomLulu(), blimp: A.blimp(), isle: A.island(), isleN: A.island({ mill: false }), isleH: A.island({ house: false }), ball: A.ball(), flip: A.flipper(), bump: A.bumper(), bumpB: A.bumper('#7cf0ff', '#2a6ad8'), tgt: A.target(), bridge: A.bridge(), saucer: A.saucer(), lens: A.lens(), light: A.lighthouse(), lever: A.lever(), btnA: A.button('#ff5a6a', '#b02a3a'), btnB: A.button('#5ac8ff', '#2a7ab0') };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1c2440', GOLD = '#ffc83a', RED = '#e8283a', NAVY = '#22306a', PAPER = '#fbf6e8';
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const K = () => window.BBArt || { stars() {}, glow() {}, rays() {}, vignette() {}, grain() {}, cloud() {}, twinkle() {} };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); }
  if (o.grad) { const gr = g.createLinearGradient(0, y - sz / 2, 0, y + sz / 2); o.grad.forEach((c, i) => gr.addColorStop(i / (o.grad.length - 1), c)); g.fillStyle = gr; } else g.fillStyle = o.color || INK;
  g.fillText(s, x, y); g.restore(); return sz;
}
let FS = 1;   // the cards' body text scale: shrunk a step at a time until a long language fits the card
function para(g, s, x, y, w, size, o = {}) {
  size *= FS;
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = CJK() && /[　-鿿]/.test(s);
  const lines = [];
  for (const part of s.split('\n')) {
    const units = cjk ? Array.from(part) : part.split(/( +)/); let cur = '';
    for (const u of units) {
      const t = cur + u;
      if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー：]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
      else cur = t;
    }
    if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.3);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  if (CAB.lang === 'ar' && g.textAlign === 'left') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
// the morning sky: deep blue at the top to pale near the clouds
function sky(g, x, y, w, h, stops) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  (stops || [[0, '#2a6ad8'], [0.5, '#5aa8f0'], [0.85, '#a8dcff'], [1, '#e8f6ff']]).forEach(([t, c]) => gr.addColorStop(t, c));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
// a sea of clouds: rows of puffs, the far ones bluer, from y down
function cloudSea(g, x0, x1, y, s, seed, rows = 3) {
  const R = rnd(seed);
  for (let r = 0; r < rows; r++) {
    const k = r / Math.max(1, rows - 1), ch = s * (0.6 + k * 0.5), col = r < rows - 1 ? ['#cfe6ff', '#eef8ff'] : ['#ffffff', '#e4f0ff'];
    for (let x = x0 - ch; x < x1 + ch; x += ch * (1.3 + R() * 0.6)) K().cloud(g, x, y + r * s * 0.42 + R() * s * 0.1, ch * (1.6 + R() * 0.8), ch, col, r === rows - 1 ? 'rgba(90,130,200,.35)' : null, Math.floor(R() * 999));
  }
}
function sun(g, cx, cy, r) {
  K().rays(g, cx, cy, 16, r * 4, 'rgba(255,250,210,.16)');
  K().glow(g, cx, cy, r * 3, 'rgba(255,245,200,.5)');
  g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
}
// the airship's red-and-white stripes along a rectangle, band b wide
function stripes(g, x, y, w, h, b, r = 0) {
  g.save(); rr(g, x, y, w, h, r); g.clip();
  for (let i = 0, xx = x; xx < x + w; i++, xx += b) { g.fillStyle = i & 1 ? '#fff6ea' : RED; g.fillRect(xx, y, b + 1, h); }
  g.restore();
}
// the sky-chart paper: cream, a faint grid, red-and-white edges, brass rivets in the corners
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(10,30,80,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = PAPER; rr(g, x, y, w, h, 12); g.fill(); g.restore();
  g.save(); rr(g, x, y, w, h, 12); g.clip();
  g.strokeStyle = 'rgba(60,110,190,.12)'; g.lineWidth = 1; for (let xx = x + 20; xx < x + w; xx += 24) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + h); g.stroke(); } for (let yy = y + 20; yy < y + h; yy += 24) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
  g.restore();
  g.strokeStyle = NAVY; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 8); g.stroke();
  for (const [cx, cy] of [[x + 16, y + 16], [x + w - 16, y + 16], [x + 16, y + h - 16], [x + w - 16, y + h - 16]]) rivet(g, cx, cy, 5);
}
function rivet(g, cx, cy, r) { const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0, cx, cy, r); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.5, '#d8a030'); gr.addColorStop(1, '#8a5a10'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); }
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
// a heading: a banner ribbon with swallow-tail ends, the title on it
function heading(g, s, x, y, w, col) {
  const h = 54;
  for (const sx of [-1, 1]) { const ex = sx < 0 ? x : x + w; g.fillStyle = col[1]; g.beginPath(); g.moveTo(ex, y + 10); g.lineTo(ex + sx * 26, y + 10); g.lineTo(ex + sx * 14, y + 10 + h / 2); g.lineTo(ex + sx * 26, y + 10 + h); g.lineTo(ex, y + 10 + h); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
  g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, 8); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; rr(g, x, y, w, h, 6); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 4, y + 4, w - 8, h * 0.3);
  text(g, s, x + w / 2, y + h / 2 + 2, 32, { font: FD, weight: 400, color: '#fffaf0', max: w - 40, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
function starPath(g, cx, cy, r, k = 0.45) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr0 = i % 2 ? r * k : r; const x = cx + Math.cos(a) * rr0, y = cy + Math.sin(a) * rr0; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }
// a compass rose (the sky chart's), faint
function compass(g, cx, cy, r, col, a = 0.25) {
  g.save(); g.globalAlpha = a; g.fillStyle = col; g.strokeStyle = col; g.lineWidth = r * 0.03;
  g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, r * 0.8, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { const a2 = i * Math.PI / 4, L = i % 2 ? r * 0.55 : r * 0.95, W2 = r * 0.1; g.beginPath(); g.moveTo(cx + Math.cos(a2) * L, cy + Math.sin(a2) * L); g.lineTo(cx + Math.cos(a2 + Math.PI / 2) * W2, cy + Math.sin(a2 + Math.PI / 2) * W2); g.lineTo(cx + Math.cos(a2 - Math.PI / 2) * W2, cy + Math.sin(a2 - Math.PI / 2) * W2); g.closePath(); g.fill(); }
  g.font = `400 ${r * 0.22}px ${FDL}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', cx, cy - r * 1.18);
  g.restore();
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };
// a dotted flight route
function route(g, P, col, lw) { g.save(); g.strokeStyle = col; g.lineWidth = lw; g.setLineDash([lw * 1.6, lw * 1.8]); g.lineCap = 'round'; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); }

// The logo as printed: "SKY" big in sky blue with a white rim, "PINBALL" in gold under it, a pinball for the dot of a
// star after it, a little cloud under the words and a swoosh of flight
function logo(g, cx, cy, maxW, size) {
  let sz = size;
  const meas = () => { g.font = `400 ${sz}px ${FDL}`; return Math.max(g.measureText('SKY').width * 1.25, g.measureText('PINBALL').width * 0.62); };
  while (meas() > maxW * 0.9 && sz > 10) sz -= 1;
  const psz = sz * 0.56, yS = cy - sz * 0.26, yP = cy + sz * 0.5, W = meas();
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  // the cloud under the words
  K().cloud(g, cx - W * 0.62, yP - psz * 0.1, W * 1.24, psz * 1.2, ['#ffffff', '#d8ecff'], INK, 5, psz * 0.08);
  // the swoosh of flight behind SKY
  { g.lineCap = 'round'; const p = () => { g.beginPath(); g.moveTo(cx - W * 0.52, yS + sz * 0.4); g.quadraticCurveTo(cx, yS - sz * 0.05, cx + W * 0.66, yS - sz * 0.62); };
    for (const [c, lw] of [[INK, sz * 0.2], ['#ffffff', sz * 0.12], ['#ffd23f', sz * 0.05]]) { g.strokeStyle = c; g.lineWidth = lw; p(); g.stroke(); } }
  const word = (s, y, fs, fill, rim, slant) => {
    g.save(); g.translate(cx, y); g.transform(1, 0, -slant, 1, 0, 0);
    g.font = `400 ${fs}px ${FDL}`;
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = fs * 0.34; g.strokeText(s, fs * 0.04, fs * 0.08); g.fillText(s, fs * 0.04, fs * 0.08);
    g.strokeStyle = INK; g.lineWidth = fs * 0.3; g.strokeText(s, 0, 0);
    g.strokeStyle = rim; g.lineWidth = fs * 0.16; g.strokeText(s, 0, 0);
    const gr = g.createLinearGradient(0, -fs * 0.45, 0, fs * 0.45); fill.forEach((c, i) => gr.addColorStop(i / (fill.length - 1), c)); g.fillStyle = gr; g.fillText(s, 0, 0);
    g.save(); g.beginPath(); g.rect(-fs * 6, -fs * 0.5, fs * 12, fs * 0.3); g.clip(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillText(s, 0, 0); g.restore();
    g.restore();
  };
  word('SKY', yS, sz, ['#e8fbff', '#7cf0ff', '#2ab0f0', '#1a6ad8'], '#ffffff', 0.12);
  word('PINBALL', yP, psz, ['#fff6c0', '#ffd23f', '#f09a1a', '#c8601a'], '#e8283a', 0.12);
  // the pinball after SKY, flying on the swoosh
  { const bx = cx + W * 0.56, by = yS - sz * 0.46, br = sz * 0.17; const gr = g.createRadialGradient(bx - br * 0.4, by - br * 0.4, br * 0.1, bx, by, br); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#c8d0dc'); gr.addColorStop(1, '#5a6478'); g.fillStyle = INK; g.beginPath(); g.arc(bx, by, br + sz * 0.035, 0, 7); g.fill(); g.fillStyle = gr; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); }
  for (const [sx, sy, sr] of [[cx - W * 0.6, yS - sz * 0.4, sz * 0.13], [cx - W * 0.7, yS - sz * 0.08, sz * 0.08]]) { g.beginPath(); starPath(g, sx, sy, sr); g.fillStyle = '#ffe27a'; g.fill(); g.strokeStyle = INK; g.lineWidth = sr * 0.18; g.stroke(); }
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, [[0, '#1a4ab8'], [0.16, '#3a8ae8'], [0.3, '#8acaff'], [0.34, '#d8f0ff'], [0.36, '#3a8ae8'], [1, '#1a3a8a']]);
  logo(g, w / 2, 104, iw - 10, 96);
  text(g, 'ISLANDS IN THE SKY', w / 2, 222, 22, { font: FDL, weight: 400, color: '#fff6c0', ls: 4, max: iw - 20, stroke: INK, sw: 5 });
  // the scene: the sun, the sea of clouds, an island with its windmill, POMPOM flying with Lulu waving
  g.save(); g.beginPath(); g.rect(14, 240, w - 28, 352); g.clip();
  sky(g, 0, 240, w, 352, [[0, '#4a9af0'], [0.7, '#bfe4ff'], [1, '#eef8ff']]);
  sun(g, w * 0.8, 300, 34);
  pic(g, 'blimp', w * 0.16, 286, 44, { alpha: 0.7 });
  pic(g, 'isle', w * 0.3, 470, 160);
  cloudSea(g, 0, w, 520, 60, 3, 2);
  pic(g, 'shipL', w * 0.62, 390, 150, { shadow: 'rgba(20,50,120,.4)' });
  g.restore();
  // the catch line on a striped ribbon
  let y = 586;
  g.fillStyle = INK; g.beginPath(); g.moveTo(m - 10, y - 4); g.lineTo(w - m + 10, y - 4); g.lineTo(w - m - 6, y + 36); g.lineTo(w - m + 10, y + 76); g.lineTo(m - 10, y + 76); g.lineTo(m + 6, y + 36); g.closePath(); g.fill();
  g.save(); g.beginPath(); g.moveTo(m - 4, y); g.lineTo(w - m + 4, y); g.lineTo(w - m - 12, y + 36); g.lineTo(w - m + 4, y + 72); g.lineTo(m - 4, y + 72); g.lineTo(m + 12, y + 36); g.closePath(); g.clip();
  stripes(g, m - 10, y, iw + 20, 72, 18); g.fillStyle = PAPER; g.fillRect(m + 10, y + 8, iw - 20, 56); g.restore();
  { const th = para(g, T('tag'), 0, 0, iw - 70, 25, { measure: true, lh: 1.15 }); para(g, T('tag'), w / 2, y + 36 - th / 2, iw - 70, 25, { color: '#a8142a', lh: 1.15 }); }
  // how to play: three numbered steps
  y = section(g, m, 682, iw, g => {
    y = 704; heading(g, T('how'), m + 40, y, iw - 80, ['#e8483a', '#a8142a']); y += 78;
    const step = (n, k, draw, ih) => {
      const th = para(g, T(k), m + 72, y, iw - 196, 23, { align: 'left', measure: true }), bh = Math.max(ih + 8, th + 8);
      num(g, n, m + 44, y + 20, ['#2a8ae8', '#e8a020', '#c83a8a'][n - 1]); para(g, T(k), m + 72, y, iw - 196, 23, { align: 'left' });
      draw(w - m - 62, y + bh / 2 - 2); y += bh + 14;
    };
    step(1, 's1', (cx, cy) => { pic(g, 'tgt', cx, cy - 30, 40); pic(g, 'bridge', cx + 6, cy + 24, 62); }, 110);
    step(2, 's2', (cx, cy) => { pic(g, 'ship', cx, cy, 64); text(g, 'SET SAIL!', cx - 6, cy + 46, 16, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: 5 }); }, 104);
    step(3, 's3', (cx, cy) => { pic(g, 'ball', cx - 22, cy - 26, 26); pic(g, 'ball', cx, cy - 34, 26); pic(g, 'ball', cx + 22, cy - 26, 26); pic(g, 'blimp', cx, cy + 22, 52); }, 110);
    return y + 4; });
  // controls
  y += 18; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 22; heading(g, T('ctl'), m + 40, y, iw - 80, ['#3a7ae8', NAVY]); y += 76;
    const lx = m + 104;
    pic(g, 'lever', lx, y + 58, 118);
    const arrow = (dx, dy, r, col) => { g.fillStyle = col; g.save(); g.translate(lx + dx * 76, y + 64 + dy * 68); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); };
    arrow(0, -1, 0, '#8a4ad8'); arrow(1, 0, 1, RED); arrow(0, 1, 2, '#2a8a3a'); arrow(-1, 0, 3, '#2a7ab0');
    const bx = m + 268, ax = m + 388;
    pic(g, 'btnB', bx, y + 56, 62); text(g, 'B', bx, y + 50, 30, { font: FDL, weight: 400, color: '#fff' });
    pic(g, 'btnA', ax, y + 56, 62); text(g, 'A', ax, y + 50, 30, { font: FDL, weight: 400, color: '#fff' });
    text(g, 'L', bx, y + 100, 22, { font: FDL, weight: 400, color: '#2a7ab0' }); text(g, 'R', ax, y + 100, 22, { font: FDL, weight: 400, color: RED });
    y += 150;
    // the lever's four ways
    const ways = [['← B', N('skLeft'), '#2a7ab0'], ['→ A', N('skRight'), RED], ['↓', N('skPlunge'), '#2a8a3a'], ['↑', N('skNudge'), '#8a4ad8']];
    ways.forEach(([a, s, c], i) => { const x = m + 30 + (i % 2) * (iw / 2 - 10), yy = y + Math.floor(i / 2) * 36; text(g, a, x + 18, yy, 20, { font: FDL, weight: 400, color: c }); text(g, s, x + 46, yy, 20, { align: 'left', color: INK, max: iw / 2 - 70 }); });
    y += 86;
    // the nudge tip, with Puff
    { const th = para(g, T('tip'), 0, 0, iw - 176, 23, { measure: true }), nh = Math.max(110, th + 30);
      g.fillStyle = '#e6f2ff'; rr(g, m + 20, y, iw - 40, nh, 12); g.fill(); g.strokeStyle = '#9ac6f0'; g.lineWidth = 2; rr(g, m + 20, y, iw - 40, nh, 12); g.stroke();
      pic(g, 'puffH', m + 86, y + nh / 2, 64);
      text(g, 'TILT', m + 86, y + nh - 18, 18, { font: FDL, weight: 400, color: RED });
      para(g, T('tip'), m + 144, y + nh / 2 - th / 2, iw - 176, 23, { align: 'left', color: '#1a4a8a' });
      y += nh + 18; }
    return y; });
  // footer: the price on a boarding pass; the lighthouse and the lens either side
  const fy = Math.max(y + 24, h - 170);
  if (fy - y > 120) {
    const top = Math.max(y + 14, fy - 230);
    g.save(); g.beginPath(); g.rect(14, top, w - 28, h - top - 14); g.clip();
    cloudSea(g, 0, w, fy + 10, 52, 9, 2);
    g.restore();
    pic(g, 'light', m + 60, fy + 30, 150, { shadow: 'rgba(0,0,0,.35)' });
    pic(g, 'lens', w - m - 56, fy + 40, 80, { shadow: 'rgba(0,0,0,.35)' });
  }
  y = fy;
  ticket(g, w / 2 - 120, y, 240, 104);
  text(g, '© 2026 CALMDUST', w / 2, y + 136, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.7)' });
  return y + 150 - h;
}
// a boarding pass: cream card with a perforated stub, the price
function ticket(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.fillStyle = PAPER; rr(g, x, y, w, h, 10); g.fill(); g.restore();
  g.save(); rr(g, x, y, w, h, 10); g.clip(); stripes(g, x, y, w, 16, 12); g.restore();
  const sx = x + w * 0.3; g.strokeStyle = 'rgba(28,36,64,.5)'; g.setLineDash([4, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(sx, y + 20); g.lineTo(sx, y + h - 6); g.stroke(); g.setLineDash([]);
  pic(g, 'ball', x + w * 0.15, y + h * 0.58, 40);
  text(g, T('play'), x + w * 0.65, y + h * 0.4, 24, { font: FD, weight: 400, color: NAVY, max: w * 0.6 });
  text(g, '¥100', x + w * 0.65, y + h * 0.74, 34, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: 6 });
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, [[0, '#1a4ab8'], [0.22, '#4a9af0'], [0.3, '#a8dcff'], [0.36, '#3a8ae8'], [1, '#1a3a8a']]);
  text(g, T('cast'), w / 2, 70, 48, { font: FD, weight: 400, color: '#fffaf0', stroke: NAVY, sw: 12, max: iw - 20 });
  // Lulu in a round porthole, the sky and POMPOM behind
  { const cx = w / 2, cy = 300;
    g.save(); g.beginPath(); g.arc(cx, cy - 4, 184, 0, 7); g.clip();
    sky(g, cx - 190, cy - 190, 380, 380, [[0, '#3a8ae8'], [0.75, '#bfe4ff'], [1, '#ffffff']]);
    sun(g, cx + 100, cy - 110, 30);
    pic(g, 'ship', cx - 90, cy - 100, 90, { alpha: 0.9 });
    cloudSea(g, cx - 190, cx + 190, cy + 90, 54, 17, 2);
    g.restore();
    g.strokeStyle = '#d8a030'; g.lineWidth = 14; g.beginPath(); g.arc(cx, cy - 4, 188, 0, 7); g.stroke(); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy - 4, 181, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy - 4, 195, 0, 7); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rivet(g, cx + Math.cos(a) * 188, cy - 4 + Math.sin(a) * 188, 4); }
    pic(g, 'luluW', cx + 6, cy + 30, 280, { shadow: 'rgba(0,0,0,.35)' });
    const py = 470; g.fillStyle = INK; rr(g, m + 14, py, iw - 28, 74, 12); g.fill();
    g.save(); rr(g, m + 18, py + 4, iw - 36, 66, 9); g.clip(); stripes(g, m + 18, py + 4, iw - 36, 66, 16); g.fillStyle = PAPER; g.fillRect(m + 30, py + 12, iw - 60, 50); g.restore();
    text(g, N('skNLulu'), w / 2, py + 30, 30, { font: FD, weight: 400, color: NAVY, max: iw - 90 });
    text(g, T('luluT'), w / 2, py + 54, 17, { color: '#6a5a7a', max: iw - 90 });
  }
  let y = 560;
  y += para(g, quote(T('luluQ')), w / 2, y, iw - 40, 25, { color: '#fffaf0' }) + 16;
  // Puff and Captain Gusto
  y = section(g, m, y, iw, g => {
    y += 22;
    const row = (k, ih, name, title, line, col) => {
      const tw = iw - 176, th = para(g, line, 0, 0, tw, 22, { measure: true }), bh = Math.max(ih + 4, th + 62);
      pic(g, k, m + 80, y + bh / 2, ih);
      text(g, name, m + 150, y + 18, 28, { font: FD, weight: 400, color: col, align: 'left', max: tw });
      text(g, title, m + 150, y + 46, 17, { color: '#6a6a8a', align: 'left', max: tw });
      para(g, line, m + 150, y + 62, tw, 22, { align: 'left' });
      y += bh + 14;
    };
    row('puffH', 74, N('skNPuff'), T('puffT'), T('puffL'), '#2a7ab0');
    row('gustoL', 130, N('skNGusto'), T('gustoT'), quote(T('gustoQ')), '#a8142a');
    return y + 4; });
  // on the table: six across two rows
  y += 18; y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('table'), m + 40, y, iw - 80, ['#2ab0c8', '#1a6a8a']); y += 74;
    const X3 = i => m + 18 + (iw - 36) * (i + 0.5) / 3, cw = (iw - 36) / 3 - 6;
    const row = (L) => {
      L.forEach(([k, ih, name, desc, col], i) => {
        const x = X3(i); pic(g, k, x, y + 40, ih);
        text(g, T(name), x, y + 92, 20, { color: INK, max: cw });
        para(g, T(desc), x, y + 106, cw, 16, { color: col, lh: 1.05 });
      });
      y += 150;
    };
    row([['bump', 62, 'kBump', 'dBump', '#c87a10'], ['tgt', 46, 'kSky', 'dSky', RED], ['isle', 78, 'kMill', 'dMill', '#2a8a3a']]);
    row([['bridge', 70, 'kBridge', 'dBridge', '#8a5a2a'], ['saucer', 40, 'kSaucer', 'dSaucer', '#6a3ab0'], ['blimp', 52, 'kBlimp', 'dBlimp', RED]]);
    return y + 6; });
  // score
  y += 18; y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('sc'), m + 40, y, iw - 80, ['#f0a020', '#b0600a']); y += 72 + 22;
    const row = (label, pts, col = RED) => {
      g.font = `400 24px ${FDL}`; const pw = g.measureText(pts).width, lx = m + 34, lw = w - m - 30 - pw - 14 - lx;
      const th = para(g, label, 0, 0, lw, 21, { measure: true, lh: 1.15 }), c = y + Math.max(0, th - 26) / 2;
      para(g, label, lx, c - th / 2, lw, 21, { align: 'left', lh: 1.15 });
      text(g, pts, w - m - 30, c, 24, { font: FDL, weight: 400, align: 'right', color: col });
      y += Math.max(36, th + 10);
    };
    row(T('pBump'), '100'); row(T('pDrop'), '500'); row(T('pBank'), '3000+'); row(T('pRamp'), '2500'); row(T('pOrbit'), '1500'); row(T('pLock'), '5000');
    y += 2; g.strokeStyle = '#c8d4e8'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(m + 30, y - 18); g.lineTo(w - m - 30, y - 18); g.stroke(); g.setLineDash([]);
    row(T('pJack'), '25000+', NAVY); row(T('pBoss'), '100000', NAVY); row(T('pSail'), '50000', NAVY);
    y += 4;
    g.fillStyle = '#fff0c4'; rr(g, m + 20, y - 8, iw - 40, 50, 25); g.fill();
    text(g, T('ext'), w / 2, y + 17, 22, { color: '#a85200', max: iw - 64 });
    return y + 58; });
  y = Math.max(y + 10, h - 90);
  cloudSea(g, 0, w, y, 44, 21, 2);
  return y + 40 - h;
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  sky(g, 0, 0, w, h, [[0, '#1a5ad8'], [0.55, '#5aaaf0'], [0.85, '#bfe4ff'], [1, '#ffffff']]);
  sun(g, w * 0.86, h * 0.3, h * 0.14);
  cloudSea(g, 0, w, h * 0.66, h * 0.22, 2, 2);
  // the island with its windmill on the left, POMPOM with Lulu, the pirate blimp on the right
  pic(g, 'isle', w * 0.08, h * 0.62, h * 0.8, { shadow: 'rgba(20,50,120,.35)' });
  pic(g, 'shipL', w * 0.235, h * 0.4, h * 0.64, { shadow: 'rgba(20,50,120,.4)' });
  pic(g, 'blimp', w * 0.78, h * 0.42, h * 0.5, { shadow: 'rgba(20,50,120,.4)' });
  pic(g, 'puffB', w * 0.92, h * 0.7, h * 0.3);
  logo(g, w / 2, h * 0.44, w * 0.34, h * 0.44);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,20,60,.3)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,20,60,.3)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (the front edge on the right; the upper right is cut away for the screen): a travel poster —
// the sky over a sea of clouds, the five islands strung along a dotted route, POMPOM sailing between them, the pirate
// blimp in the clouds, the title, and Lulu with Puff at the bottom
function side(g, w, h, s, safe) {
  const B = K();
  sky(g, 0, 0, w, h, [[0, '#1440a8'], [0.3, '#3a8ae8'], [0.55, '#8acaff'], [0.7, '#dcf2ff'], [1, '#ffffff']]);
  sun(g, w * 0.7, h * 0.12, w * 0.07);
  compass(g, w * 0.2, h * 0.1, w * 0.1, '#ffffff', 0.25);
  // the islands along the route, far ones small
  const isles = [[0.2, 0.44, 0.22], [0.66, 0.38, 0.2], [0.34, 0.28, 0.14], [0.78, 0.22, 0.12], [0.5, 0.16, 0.1]];
  route(g, isles.slice().reverse().map(([x, y]) => [w * x, h * y]), 'rgba(255,255,255,.75)', w * 0.008);
  isles.slice().reverse().forEach(([x, y, k], i) => pic(g, ['isle', 'isleH', 'isle', 'isleN', 'isle'][i], w * x, h * y, w * k * 0.78, { alpha: 0.75 + k }));
  pic(g, 'blimp', w * 0.84, h * 0.17, w * 0.16, { shadow: 'rgba(20,50,120,.35)' });
  pic(g, 'shipL', w * 0.44, h * 0.36, w * 0.42, { rot: -0.05, shadow: 'rgba(20,50,120,.45)' });
  cloudSea(g, 0, w, h * 0.5, w * 0.12, 41, 3);
  // the title (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.6, F = B.fit ? B.fit(safe, w, ly - w * 0.16, ly + w * 0.2) : { cx: w / 2, w };
  const sz = logo(g, F.cx, ly, Math.min(w * 0.86, F.w), w * 0.17);
  text(g, 'ISLANDS IN THE SKY', F.cx, ly + sz * 1.3, w * 0.038, { font: FDL, weight: 400, color: '#ffffff', stroke: NAVY, sw: w * 0.012, ls: 5, max: F.w * 0.9 });
  // Lulu and Puff at the bottom, the Star Lens shining between them
  B.glow(g, w * 0.5, h * 0.9, w * 0.3, 'rgba(255,240,180,.4)');
  pic(g, 'lens', w * 0.52, h * 0.88, w * 0.12);
  pic(g, 'luluJ', w * 0.22, h * 0.905, w * 0.34, { shadow: 'rgba(20,40,100,.4)' });
  pic(g, 'puffH', w * 0.8, h * 0.915, w * 0.22, { shadow: 'rgba(20,40,100,.3)' });
  B.vignette(g, w, h, 0.25);
  B.grain(g, w, h, 5000, 0.04, 7);
}
function panel(g, w, h, L) {
  // a sky-blue panel with faint chart lines, red-and-white stripes along the front edge
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a6ad8'); gr.addColorStop(1, '#16408a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; for (let x = 0; x < w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  stripes(g, 0, h - 46, w, 46, 40); g.fillStyle = GOLD; g.fillRect(0, h - 52, w, 6);
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,200,58,.5)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  const way = (r, s, col) => { g.save(); g.translate(lx, ly); g.rotate(r * Math.PI / 2); g.fillStyle = col; g.beginPath(); g.moveTo(0, -116); g.lineTo(13, -98); g.lineTo(-13, -98); g.fill(); g.restore(); const c = [[0, -136, 'center'], [124, 0, 'left'], [0, 140, 'center'], [-124, 0, 'right']][r]; text(g, s, lx + c[0], ly + c[1], 22, { color: col, max: 200, align: c[2] }); };
  way(3, N('skLeft'), '#9ad6ff'); way(1, N('skRight'), '#ffb0b8'); way(2, N('skPlunge'), '#b8f0a8'); way(0, N('skNudge'), '#e0c8ff');
  const lab = (xy, s, col) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + 106, 26, { color: col, max: 240 }); };
  lab(L.a, 'A  ' + N('skRight'), '#ffb0b8'); lab(L.b, 'B  ' + N('skLeft'), '#9ad6ff');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.53, h * 0.6, w * 0.22, 70);
  pic(g, 'puffH', w * 0.36, h * 0.62, 90);
}

window.SKY_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) {
    const fn = s === 'L' ? cardHow : cardCast; let over = 0;
    for (FS = 1; FS > 0.7; FS -= 0.05) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.restore(); over = fn(g, w, h); if (over <= 0) break; }
    if (over > 0) console.warn('sky cab: card', s, 'runs over', CAB.lang, Math.round(over));
    FS = 1;
  },
  panel,
});
})();
