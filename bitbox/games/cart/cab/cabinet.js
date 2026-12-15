/* CART RUSH — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art
   and the control panel overlay. Illustrated (cab/art.js), set in print fonts, in the player's language. app.js hands
   these to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the language changes.
   The print set is a mine poster: a timbered tunnel lit by lanterns running down into the dark, the roof coming down
   behind, panels on riveted cart steel with a parchment face, brass name plates, and the price on a miner's brass pit
   tag. claude/bitbox-cart-spec.md §8. */
(function () {
'use strict';
const A = window.CART_ART;
/* ---------------- words (14 languages; the cast's names and the controls come from the game's i18n.js) ---------------- */
const TX = {
  ja: { tag: '鉱山が崩れる！\n夜明けまでに大鉱脈へ！', how: 'あそびかた', s1: '← → で体をかたむけて宝石をとろう。続けてとるとチェーンで得点アップ！', s2: '岩と線路の穴は A でジャンプ、低い梁は ↓ でかがんでくぐる。急カーブはかたむけて、B でブレーキ！', s3: '分かれ道は ← → で選ぶ。駅に着くと時間がふえる。時間切れに気をつけて！', ctl: '操作', tip: '宝石でラッシュメーターがたまる。満タンで ↑ を押せば、岩も梁もくだいて突っ走る！', play: '1プレイ', cast: 'ボルト鉱山の夜番', noraT: '14歳の見習い鉱夫', noraQ: '大鉱脈は、わたしが見つける！', boltT: '鉱山のもと現場監督', boltQ: '7号は古いが、いちばん速い。たのんだぞ、ノラ。', picoT: '見張り番のカナリア', picoQ: 'ピピッ！　岩が来るよ！', line: '線路にあるもの', kRb: 'ルビー', dRb: '100点', kDm: 'ダイヤ', dDm: '各坑に少しだけ', kTm: '懐中時計', dTm: '時間+3秒', kSign: '分かれ道', dSign: '宝石か近道か', kRock: '岩', dRock: 'A で跳ぶ', kBeam: '低い梁', dBeam: '↓ でくぐる', kGap: '線路の穴', dGap: 'A で跳ぶ', kBat: 'コウモリ', dBat: '↓ でくぐる', sc: '得点', kEm: 'エメラルド', kCr: 'サファイア', kNug: '金塊', chainS: '続けてとるとチェーン（最大×5）', smashS: 'ラッシュで岩・梁をくだく', trickS: '大ジャンプ・ドリフト', bAll: 'その坑のダイヤを全部とった', bNo: 'ノーミス', bTime: '最後の坑の残り時間（1秒ごと）', ext: '12万点ごとに時間が10秒ふえる！' },
  en: { tag: 'The mine is caving in! Reach the Mother Lode by dawn!', how: 'HOW TO PLAY', s1: 'Lean with ← → to grab the gems. Grab them in a row to build a chain!', s2: 'Jump rocks and broken track with A, and duck the low beams with ↓. Lean into sharp bends and brake with B!', s3: 'At a fork, pick your line with ← →. Stations add time — don’t let the clock run out!', ctl: 'CONTROLS', tip: 'Gems fill the RUSH meter. When it’s full, press ↑ and smash straight through rocks and beams!', play: '1 PLAY', cast: 'THE NIGHT SHIFT', noraT: 'Apprentice miner, age 14', noraQ: 'I’ll be the one who finds the Mother Lode!', boltT: 'The mine’s old foreman', boltQ: 'Old Seven’s the fastest cart there is. Go on, Nora.', picoT: 'The canary on lookout', picoQ: 'Peep peep! Rocks ahead!', line: 'ON THE LINE', kRb: 'Ruby', dRb: '100 points', kDm: 'Diamond', dDm: 'Only a few a shaft', kTm: 'Pocket watch', dTm: '+3 seconds', kSign: 'Fork', dSign: 'Gems or short cut', kRock: 'Rock', dRock: 'Jump with A', kBeam: 'Low beam', dBeam: 'Duck with ↓', kGap: 'Broken track', dGap: 'Jump with A', kBat: 'Bat', dBat: 'Duck with ↓', sc: 'SCORE', kEm: 'Emerald', kCr: 'Sapphire', kNug: 'Gold nugget', chainS: 'Gems in a row make a chain (up to ×5)', smashS: 'Smash a rock or beam in a RUSH', trickS: 'Big air / drift', bAll: 'Every diamond in the shaft', bNo: 'No misses', bTime: 'Time left on the last shaft (per second)', ext: '+10 seconds every 120,000 points!' },
  zh: { tag: '矿山要塌了！\n天亮前冲到大矿脉！', how: '玩法', s1: '用 ← → 倾身拿宝石。连续拿到就能连锁加分！', s2: '岩石和断轨按 A 跳过，低矮的横梁按 ↓ 低头钻过。急弯时倾身，按 B 刹车！', s3: '岔路口用 ← → 选择路线。到站会增加时间，别让时间耗尽！', ctl: '操作', tip: '宝石能积攒冲刺槽。槽满时按 ↑，撞碎岩石和横梁一路狂飙！', play: '1局', cast: '波特矿山的夜班', noraT: '14岁的见习矿工', noraQ: '大矿脉由我来找到！', boltT: '矿山的老工头', boltQ: '7号虽旧，却是最快的。拜托了，诺拉。', picoT: '负责放哨的金丝雀', picoQ: '啾啾！前面有岩石！', line: '轨道上的东西', kRb: '红宝石', dRb: '100分', kDm: '钻石', dDm: '每个矿坑只有几颗', kTm: '怀表', dTm: '时间+3秒', kSign: '岔路', dSign: '宝石或近路', kRock: '岩石', dRock: '按 A 跳过', kBeam: '低横梁', dBeam: '按 ↓ 钻过', kGap: '断轨', dGap: '按 A 跳过', kBat: '蝙蝠', dBat: '按 ↓ 钻过', sc: '得分', kEm: '祖母绿', kCr: '蓝宝石', kNug: '金块', chainS: '连续拿宝石形成连锁（最多×5）', smashS: '冲刺中撞碎岩石或横梁', trickS: '大跳跃・漂移', bAll: '拿到矿坑里所有钻石', bNo: '无失误', bTime: '最后矿坑的剩余时间（每秒）', ext: '每12万分时间增加10秒！' },
  'zh-TW': { tag: '礦山要塌了！\n天亮前衝到大礦脈！', how: '玩法', s1: '用 ← → 傾身拿寶石。連續拿到就能連鎖加分！', s2: '岩石和斷軌按 A 跳過，低矮的橫樑按 ↓ 低頭鑽過。急彎時傾身，按 B 煞車！', s3: '岔路口用 ← → 選擇路線。到站會增加時間，別讓時間耗盡！', ctl: '操作', tip: '寶石能累積衝刺量表。滿了按 ↑，撞碎岩石和橫樑一路狂飆！', play: '1局', cast: '波特礦山的夜班', noraT: '14歲的見習礦工', noraQ: '大礦脈由我來找到！', boltT: '礦山的老工頭', boltQ: '7號雖舊，卻是最快的。拜託了，諾拉。', picoT: '負責放哨的金絲雀', picoQ: '啾啾！前面有岩石！', line: '軌道上的東西', kRb: '紅寶石', dRb: '100分', kDm: '鑽石', dDm: '每個礦坑只有幾顆', kTm: '懷錶', dTm: '時間+3秒', kSign: '岔路', dSign: '寶石或近路', kRock: '岩石', dRock: '按 A 跳過', kBeam: '低橫樑', dBeam: '按 ↓ 鑽過', kGap: '斷軌', dGap: '按 A 跳過', kBat: '蝙蝠', dBat: '按 ↓ 鑽過', sc: '得分', kEm: '祖母綠', kCr: '藍寶石', kNug: '金塊', chainS: '連續拿寶石形成連鎖（最多×5）', smashS: '衝刺中撞碎岩石或橫樑', trickS: '大跳躍・甩尾', bAll: '拿到礦坑裡所有鑽石', bNo: '無失誤', bTime: '最後礦坑的剩餘時間（每秒）', ext: '每12萬分時間增加10秒！' },
  ko: { tag: '광산이 무너진다! 새벽까지 대광맥으로!', how: '플레이 방법', s1: '← → 로 몸을 기울여 보석을 잡자. 연속으로 잡으면 체인으로 점수 업!', s2: '바위와 끊긴 선로는 A 로 점프, 낮은 들보는 ↓ 로 숙여서 통과. 급커브는 기울이고 B 로 브레이크!', s3: '갈림길에서는 ← → 로 고르자. 역에 도착하면 시간이 늘어난다. 시간 초과 조심!', ctl: '조작', tip: '보석으로 러시 게이지가 찬다. 가득 차면 ↑ 를 눌러 바위도 들보도 부수며 질주!', play: '1플레이', cast: '볼트 광산의 야간조', noraT: '14살 견습 광부', noraQ: '대광맥은 내가 찾아낼 거야!', boltT: '광산의 전 현장 감독', boltQ: '7호는 낡았지만 제일 빠르지. 부탁한다, 노라.', picoT: '망보는 카나리아', picoQ: '삐삐! 앞에 바위야!', line: '선로에 있는 것', kRb: '루비', dRb: '100점', kDm: '다이아', dDm: '갱마다 몇 개뿐', kTm: '회중시계', dTm: '시간 +3초', kSign: '갈림길', dSign: '보석이냐 지름길이냐', kRock: '바위', dRock: 'A 로 점프', kBeam: '낮은 들보', dBeam: '↓ 로 숙이기', kGap: '끊긴 선로', dGap: 'A 로 점프', kBat: '박쥐', dBat: '↓ 로 숙이기', sc: '득점', kEm: '에메랄드', kCr: '사파이어', kNug: '금덩이', chainS: '연속으로 잡으면 체인 (최대 ×5)', smashS: '러시로 바위・들보 부수기', trickS: '큰 점프・드리프트', bAll: '갱의 다이아를 모두 잡음', bNo: '노미스', bTime: '마지막 갱의 남은 시간 (1초마다)', ext: '12만 점마다 시간 10초 추가!' },
  es: { tag: '¡La mina se derrumba! ¡Llega a la Gran Veta antes del alba!', how: 'CÓMO JUGAR', s1: 'Inclínate con ← → para coger las gemas. ¡Seguidas forman una cadena!', s2: 'Salta rocas y vías rotas con A y agáchate bajo las vigas con ↓. ¡Inclínate en las curvas y frena con B!', s3: 'En un cruce, elige la vía con ← →. Las estaciones dan tiempo: ¡que no se acabe el reloj!', ctl: 'CONTROLES', tip: 'Las gemas llenan el medidor RUSH. Lleno, pulsa ↑ y atraviesa rocas y vigas a toda marcha.', play: '1 PARTIDA', cast: 'EL TURNO DE NOCHE', noraT: 'Aprendiz de minera, 14 años', noraQ: '¡La Gran Veta la encuentro yo!', boltT: 'El viejo capataz de la mina', boltQ: 'La Siete es vieja, pero es la más rápida. Adelante, Nora.', picoT: 'El canario vigía', picoQ: '¡Pío pío! ¡Rocas delante!', line: 'EN LA VÍA', kRb: 'Rubí', dRb: '100 puntos', kDm: 'Diamante', dDm: 'Pocos por pozo', kTm: 'Reloj', dTm: '+3 segundos', kSign: 'Cruce', dSign: 'Gemas o atajo', kRock: 'Roca', dRock: 'Salta con A', kBeam: 'Viga baja', dBeam: 'Agáchate con ↓', kGap: 'Vía rota', dGap: 'Salta con A', kBat: 'Murciélago', dBat: 'Agáchate con ↓', sc: 'PUNTOS', kEm: 'Esmeralda', kCr: 'Zafiro', kNug: 'Pepita de oro', chainS: 'Gemas seguidas hacen cadena (hasta ×5)', smashS: 'Romper roca o viga en RUSH', trickS: 'Gran salto / derrape', bAll: 'Todos los diamantes del pozo', bNo: 'Sin fallos', bTime: 'Tiempo sobrante del último pozo (por segundo)', ext: '¡+10 segundos cada 120.000 puntos!' },
  fr: { tag: 'La mine s’effondre ! Atteins le Grand Filon avant l’aube !', how: 'COMMENT JOUER', s1: 'Penche-toi avec ← → pour attraper les gemmes. À la suite, elles font une chaîne !', s2: 'Saute rochers et rails brisés avec A, baisse-toi sous les poutres avec ↓. Penche-toi dans les virages, freine avec B !', s3: 'À un aiguillage, choisis ta voie avec ← →. Les gares donnent du temps : surveille le chrono !', ctl: 'COMMANDES', tip: 'Les gemmes remplissent la jauge RUSH. Pleine, appuie sur ↑ et fonce à travers rochers et poutres !', play: '1 PARTIE', cast: 'L’ÉQUIPE DE NUIT', noraT: 'Apprentie mineuse, 14 ans', noraQ: 'Le Grand Filon, c’est moi qui le trouverai !', boltT: 'L’ancien contremaître', boltQ: 'La Sept est vieille, mais c’est la plus rapide. Vas-y, Nora.', picoT: 'Le canari de guet', picoQ: 'Piou piou ! Des rochers !', line: 'SUR LA VOIE', kRb: 'Rubis', dRb: '100 points', kDm: 'Diamant', dDm: 'Rares dans chaque puits', kTm: 'Montre', dTm: '+3 secondes', kSign: 'Aiguillage', dSign: 'Gemmes ou raccourci', kRock: 'Rocher', dRock: 'Saute avec A', kBeam: 'Poutre basse', dBeam: 'Baisse-toi avec ↓', kGap: 'Rail brisé', dGap: 'Saute avec A', kBat: 'Chauve-souris', dBat: 'Baisse-toi avec ↓', sc: 'POINTS', kEm: 'Émeraude', kCr: 'Saphir', kNug: 'Pépite d’or', chainS: 'Gemmes à la suite : chaîne (jusqu’à ×5)', smashS: 'Briser rocher ou poutre en RUSH', trickS: 'Grand saut / dérapage', bAll: 'Tous les diamants du puits', bNo: 'Sans faute', bTime: 'Temps restant au dernier puits (par seconde)', ext: '+10 secondes tous les 120 000 points !' },
  pt: { tag: 'A mina está desabando! Chegue ao Grande Veio antes do amanhecer!', how: 'COMO JOGAR', s1: 'Incline-se com ← → para pegar as gemas. Em sequência, formam uma corrente!', s2: 'Pule pedras e trilhos quebrados com A e abaixe-se sob as vigas com ↓. Incline-se nas curvas e freie com B!', s3: 'Na bifurcação, escolha a linha com ← →. As estações dão tempo: não deixe o relógio zerar!', ctl: 'CONTROLES', tip: 'As gemas enchem o medidor RUSH. Cheio, aperte ↑ e atravesse pedras e vigas a toda!', play: '1 JOGADA', cast: 'O TURNO DA NOITE', noraT: 'Aprendiz de mineira, 14 anos', noraQ: 'O Grande Veio quem vai achar sou eu!', boltT: 'O velho capataz da mina', boltQ: 'A Sete é velha, mas é a mais rápida. Vai, Nora.', picoT: 'O canário vigia', picoQ: 'Piu piu! Pedras à frente!', line: 'NOS TRILHOS', kRb: 'Rubi', dRb: '100 pontos', kDm: 'Diamante', dDm: 'Poucos por poço', kTm: 'Relógio', dTm: '+3 segundos', kSign: 'Bifurcação', dSign: 'Gemas ou atalho', kRock: 'Pedra', dRock: 'Pule com A', kBeam: 'Viga baixa', dBeam: 'Abaixe com ↓', kGap: 'Trilho quebrado', dGap: 'Pule com A', kBat: 'Morcego', dBat: 'Abaixe com ↓', sc: 'PONTOS', kEm: 'Esmeralda', kCr: 'Safira', kNug: 'Pepita de ouro', chainS: 'Gemas em sequência: corrente (até ×5)', smashS: 'Quebrar pedra ou viga no RUSH', trickS: 'Pulo alto / derrapagem', bAll: 'Todos os diamantes do poço', bNo: 'Sem erros', bTime: 'Tempo restante no último poço (por segundo)', ext: '+10 segundos a cada 120.000 pontos!' },
  de: { tag: 'Die Mine stürzt ein! Erreiche die Hauptader vor Sonnenaufgang!', how: 'SPIELANLEITUNG', s1: 'Neig dich mit ← → und schnapp dir die Edelsteine. Hintereinander ergeben sie eine Kette!', s2: 'Spring mit A über Felsen und kaputte Gleise, duck dich mit ↓ unter niedrigen Balken. In Kurven neigen, mit B bremsen!', s3: 'An der Weiche wählst du mit ← → dein Gleis. Bahnhöfe bringen Zeit – lass die Uhr nicht ablaufen!', ctl: 'STEUERUNG', tip: 'Edelsteine füllen die RUSH-Anzeige. Ist sie voll, drück ↑ und brich durch Felsen und Balken!', play: '1 SPIEL', cast: 'DIE NACHTSCHICHT', noraT: 'Bergbau-Lehrling, 14 Jahre', noraQ: 'Die Hauptader finde ich!', boltT: 'Der alte Steiger der Mine', boltQ: 'Die Sieben ist alt, aber die schnellste. Los, Nora.', picoT: 'Der Kanarienvogel auf Wache', picoQ: 'Piep piep! Felsen voraus!', line: 'AUF DEN GLEISEN', kRb: 'Rubin', dRb: '100 Punkte', kDm: 'Diamant', dDm: 'Nur wenige je Schacht', kTm: 'Taschenuhr', dTm: '+3 Sekunden', kSign: 'Weiche', dSign: 'Steine oder Abkürzung', kRock: 'Felsen', dRock: 'Mit A springen', kBeam: 'Balken', dBeam: 'Mit ↓ ducken', kGap: 'Gleislücke', dGap: 'Mit A springen', kBat: 'Fledermaus', dBat: 'Mit ↓ ducken', sc: 'PUNKTE', kEm: 'Smaragd', kCr: 'Saphir', kNug: 'Goldnugget', chainS: 'Steine hintereinander: Kette (bis ×5)', smashS: 'Felsen oder Balken im RUSH brechen', trickS: 'Großer Sprung / Drift', bAll: 'Alle Diamanten im Schacht', bNo: 'Fehlerfrei', bTime: 'Restzeit im letzten Schacht (pro Sekunde)', ext: '+10 Sekunden alle 120.000 Punkte!' },
  ru: { tag: 'Шахта рушится! Доберись до Главной жилы к рассвету!', how: 'КАК ИГРАТЬ', s1: 'Наклоняйся ← → и собирай камни. Подряд — получится цепочка!', s2: 'Прыгай через валуны и разрывы рельсов на A, пригибайся под балками на ↓. В поворотах наклоняйся, тормози на B!', s3: 'На развилке выбирай путь ← →. Станции дают время — не дай часам дойти до нуля!', ctl: 'УПРАВЛЕНИЕ', tip: 'Камни заполняют шкалу РЫВКА. Полная — жми ↑ и неси сквозь валуны и балки!', play: '1 ИГРА', cast: 'НОЧНАЯ СМЕНА', noraT: 'Ученица шахтёра, 14 лет', noraQ: 'Главную жилу найду я!', boltT: 'Старый мастер шахты', boltQ: 'Седьмая стара, но быстрее неё нет. Вперёд, Нора.', picoT: 'Канарейка-дозорный', picoQ: 'Пи-пи! Впереди камни!', line: 'НА ПУТИ', kRb: 'Рубин', dRb: '100 очков', kDm: 'Алмаз', dDm: 'По несколько в забое', kTm: 'Часы', dTm: '+3 секунды', kSign: 'Развилка', dSign: 'Камни или короткий путь', kRock: 'Валун', dRock: 'Прыжок на A', kBeam: 'Низкая балка', dBeam: 'Пригнись ↓', kGap: 'Разрыв пути', dGap: 'Прыжок на A', kBat: 'Летучая мышь', dBat: 'Пригнись ↓', sc: 'ОЧКИ', kEm: 'Изумруд', kCr: 'Сапфир', kNug: 'Самородок', chainS: 'Камни подряд — цепочка (до ×5)', smashS: 'Разбить валун или балку в рывке', trickS: 'Большой прыжок / занос', bAll: 'Все алмазы забоя', bNo: 'Без ошибок', bTime: 'Остаток времени в последнем забое (за секунду)', ext: '+10 секунд каждые 120 000 очков!' },
  tr: { tag: 'Maden çöküyor! Şafaktan önce Ana Damara ulaş!', how: 'NASIL OYNANIR', s1: '← → ile eğil ve taşları kap. Art arda kaparsan zincir olur!', s2: 'Kayaları ve kırık rayları A ile atla, alçak kirişlerin altından ↓ ile geç. Virajlarda eğil, B ile fren yap!', s3: 'Ayrımda hattını ← → ile seç. İstasyonlar süre verir — saat sıfırlanmasın!', ctl: 'KONTROLLER', tip: 'Taşlar HÜCUM göstergesini doldurur. Dolunca ↑ bas, kayaları ve kirişleri yararak dal!', play: '1 OYUN', cast: 'GECE VARDİYASI', noraT: '14 yaşında çırak madenci', noraQ: 'Ana Damarı ben bulacağım!', boltT: 'Madenin eski ustabaşısı', boltQ: 'Yedi eskidir ama en hızlısıdır. Haydi Nora.', picoT: 'Gözcü kanarya', picoQ: 'Cik cik! Önde kaya var!', line: 'RAYDA NELER VAR', kRb: 'Yakut', dRb: '100 puan', kDm: 'Elmas', dDm: 'Her ocakta birkaç tane', kTm: 'Cep saati', dTm: '+3 saniye', kSign: 'Ayrım', dSign: 'Taş mı kestirme mi', kRock: 'Kaya', dRock: 'A ile atla', kBeam: 'Alçak kiriş', dBeam: '↓ ile eğil', kGap: 'Kırık ray', dGap: 'A ile atla', kBat: 'Yarasa', dBat: '↓ ile eğil', sc: 'PUAN', kEm: 'Zümrüt', kCr: 'Safir', kNug: 'Altın külçe', chainS: 'Art arda taşlar zincir yapar (en çok ×5)', smashS: 'Hücumda kaya ya da kiriş kır', trickS: 'Büyük atlayış / drift', bAll: 'Ocaktaki tüm elmaslar', bNo: 'Hatasız', bTime: 'Son ocakta kalan süre (saniye başına)', ext: 'Her 120.000 puanda +10 saniye!' },
  id: { tag: 'Tambangnya runtuh! Capai Urat Induk sebelum fajar!', how: 'CARA MAIN', s1: 'Condong dengan ← → untuk mengambil permata. Berturut-turut jadi rantai!', s2: 'Lompati batu dan rel putus dengan A, menunduk di bawah balok dengan ↓. Condong di tikungan, rem dengan B!', s3: 'Di persimpangan, pilih jalur dengan ← →. Stasiun menambah waktu — jangan sampai habis!', ctl: 'KONTROL', tip: 'Permata mengisi meteran RUSH. Saat penuh, tekan ↑ dan terobos batu dan balok!', play: '1 MAIN', cast: 'SIF MALAM', noraT: 'Penambang magang, 14 tahun', noraQ: 'Urat Induk akan kutemukan!', boltT: 'Mandor tua tambang', boltQ: 'Si Tujuh memang tua, tapi paling cepat. Ayo, Nora.', picoT: 'Kenari penjaga', picoQ: 'Cip cip! Ada batu di depan!', line: 'DI REL', kRb: 'Rubi', dRb: '100 poin', kDm: 'Berlian', dDm: 'Sedikit tiap lubang', kTm: 'Jam saku', dTm: '+3 detik', kSign: 'Simpang', dSign: 'Permata atau jalan pintas', kRock: 'Batu', dRock: 'Lompat dengan A', kBeam: 'Balok rendah', dBeam: 'Menunduk ↓', kGap: 'Rel putus', dGap: 'Lompat dengan A', kBat: 'Kelelawar', dBat: 'Menunduk ↓', sc: 'SKOR', kEm: 'Zamrud', kCr: 'Safir', kNug: 'Bongkah emas', chainS: 'Permata berturut-turut jadi rantai (s.d. ×5)', smashS: 'Hancurkan batu/balok saat RUSH', trickS: 'Lompatan besar / drift', bAll: 'Semua berlian di lubang', bNo: 'Tanpa salah', bTime: 'Sisa waktu lubang terakhir (per detik)', ext: '+10 detik tiap 120.000 poin!' },
  hi: { tag: 'खदान ढह रही है! सुबह से पहले मुख्य नस तक पहुँचो!', how: 'कैसे खेलें', s1: '← → से झुककर रत्न पकड़ो। लगातार पकड़ो तो चेन बनती है!', s2: 'पत्थर और टूटी पटरी पर A से कूदो, नीची शहतीर के नीचे ↓ से झुको। मोड़ पर झुको, B से ब्रेक!', s3: 'दोराहे पर ← → से रास्ता चुनो। स्टेशन समय बढ़ाते हैं — घड़ी शून्य न होने दो!', ctl: 'नियंत्रण', tip: 'रत्नों से रश मीटर भरता है। भरने पर ↑ दबाओ और पत्थर-शहतीर तोड़ते निकलो!', play: '1 खेल', cast: 'रात की पाली', noraT: '14 साल की प्रशिक्षु खनिक', noraQ: 'मुख्य नस मैं ही खोजूँगी!', boltT: 'खदान के पुराने फ़ोरमैन', boltQ: 'सात नंबर पुरानी है, पर सबसे तेज़। जाओ, नोरा।', picoT: 'पहरेदार कैनरी', picoQ: 'चीं चीं! आगे पत्थर!', line: 'पटरी पर', kRb: 'माणिक', dRb: '100 अंक', kDm: 'हीरा', dDm: 'हर खान में कुछ ही', kTm: 'जेब घड़ी', dTm: '+3 सेकंड', kSign: 'दोराहा', dSign: 'रत्न या छोटा रास्ता', kRock: 'पत्थर', dRock: 'A से कूदो', kBeam: 'नीची शहतीर', dBeam: '↓ से झुको', kGap: 'टूटी पटरी', dGap: 'A से कूदो', kBat: 'चमगादड़', dBat: '↓ से झुको', sc: 'अंक', kEm: 'पन्ना', kCr: 'नीलम', kNug: 'सोने का डला', chainS: 'लगातार रत्न से चेन (×5 तक)', smashS: 'रश में पत्थर/शहतीर तोड़ना', trickS: 'ऊँची छलांग / ड्रिफ़्ट', bAll: 'खान के सारे हीरे', bNo: 'बिना गलती', bTime: 'आख़िरी खान का बचा समय (प्रति सेकंड)', ext: 'हर 1,20,000 अंक पर +10 सेकंड!' },
  ar: { tag: 'المنجم ينهار! بلغي العِرق الأم قبل الفجر!', how: 'طريقة اللعب', s1: 'مِيلي بـ ← → لالتقاط الجواهر. التقاطها متتاليةً يصنع سلسلة!', s2: 'اقفزي فوق الصخور والسكة المكسورة بـ A، وانحني تحت العوارض بـ ↓. مِيلي في المنعطفات وافرملي بـ B!', s3: 'عند التفرّع اختاري الخط بـ ← →. المحطات تضيف وقتًا — لا تدعي الساعة تنفد!', ctl: 'التحكم', tip: 'الجواهر تملأ عدّاد الاندفاع. حين يمتلئ اضغطي ↑ واخترقي الصخور والعوارض!', play: 'لعبة واحدة', cast: 'الوردية الليلية', noraT: 'منقّبة متدرّبة، 14 عامًا', noraQ: 'أنا من سيجد العِرق الأم!', boltT: 'رئيس عمّال المنجم القديم', boltQ: 'السابعة قديمة لكنها الأسرع. هيا يا نورا.', picoT: 'الكناري الحارس', picoQ: 'زقزقة! صخور أمامنا!', line: 'على السكة', kRb: 'ياقوت أحمر', dRb: '100 نقطة', kDm: 'ألماس', dDm: 'قليل في كل منجم', kTm: 'ساعة جيب', dTm: '+3 ثوانٍ', kSign: 'تفرّع', dSign: 'جواهر أم طريق مختصر', kRock: 'صخرة', dRock: 'اقفزي بـ A', kBeam: 'عارضة منخفضة', dBeam: 'انحني بـ ↓', kGap: 'سكة مكسورة', dGap: 'اقفزي بـ A', kBat: 'خفاش', dBat: 'انحني بـ ↓', sc: 'النقاط', kEm: 'زمرد', kCr: 'ياقوت أزرق', kNug: 'كتلة ذهب', chainS: 'جواهر متتالية تصنع سلسلة (حتى ×5)', smashS: 'تحطيم صخرة أو عارضة بالاندفاع', trickS: 'قفزة كبيرة / انزلاق', bAll: 'كل ألماس المنجم', bNo: 'دون أخطاء', bTime: 'الوقت المتبقي في المنجم الأخير (لكل ثانية)', ext: '+10 ثوانٍ كل 120,000 نقطة!' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … cart); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'CR Dela', " + SYS, FB = "'CR Round', " + SYS;
const FDL = "'CR Dela', sans-serif";   // the logo, the item names in Latin and the numbers: always the print face
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];
// the cast's names and the controls, as the game says them (i18n.js)
const N = k => { const I = window.CartI18n || {}; return (I[CAB.lang] && I[CAB.lang][k]) || (I.en && I.en[k]) || k; };
const CJK = () => /^(ja|zh|zh-TW)$/.test(CAB.lang);
const quote = s => (CJK() ? '「' + s + '」' : '“' + s + '”');

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['CR Dela', 'cabfont-dela.woff2', '400'], ['CR Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = {
    cart: A.cart({ open: 1 }), cartL: A.cart({ lean: -0.6, open: 1 }), cartN: A.cart({ lean: 0.2, pico: false }),
    stand: A.stand(), cheer: A.stand({ cheer: 1 }), wave: A.stand({ wave: 1, joy: 1 }),
    bolt: A.bolt(), boltS: A.bolt({ smile: 1 }), pico: A.pico(), picoF: A.pico({ fly: 1, sing: 1 }),
    rb: A.gem('rb'), em: A.gem('em'), cr: A.gem('cr'), dm: A.gem('dm'), nug: A.nugget(), tm: A.watch(),
    rock: A.rock(), beam: A.beam(), gap: A.gap(), bat: A.bat(), fire: A.fire(), ice: A.icicle(), sign: A.sign(),
    lever: A.lever(), btnA: A.button('#ff5a4a', '#a0201a'), btnB: A.button('#ffd23f', '#b08a10'), gold: A.goldHelmet(), pick: A.pickaxe(),
  };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1c0c06', RED = '#d8302a', RED2 = '#8e1a16', PAPER = '#f6ead0', GOLD = '#f5c21b', BRASS = '#e8b83a', BRASS2 = '#a77a1e', STEEL = '#76808f', STEEL2 = '#4a525e';
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const K = () => window.BBArt || { stars() {}, glow() {}, rays() {}, vignette() {}, grain() {}, tint() {}, twinkle() {} };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
// text that fits: shrinks to max; outline (o.stroke) under the fill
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
// wrapped paragraph: CJK breaks anywhere (not before closing marks), others at spaces. Returns the height used.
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
// a warm light: a soft round glow (lamps and lanterns are drawn translucent: bitbox-spec §2)
function glow(g, x, y, r, c = '255,190,80', a = 0.55) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(0.4, `rgba(${c},${a * 0.4})`); gr.addColorStop(1, `rgba(${c},0)`);
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
// the bare rock of the mine: a dark brown ground, lumps of stone with a lit edge, seams of ore and gem glints
function rockFace(g, x, y, w, h, seed, o = {}) {
  const R = rnd(seed);
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, o.top || '#2a1810'); gr.addColorStop(1, o.bot || '#120804'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const n = Math.round(w * h / 2400);
  for (let i = 0; i < n; i++) {
    const cx = x + R() * w, cy = y + R() * h, r = 10 + R() * 34;
    g.fillStyle = `rgba(${90 + R() * 40},${60 + R() * 24},${40 + R() * 16},${0.18 + R() * 0.2})`;
    g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, rr0 = r * (0.7 + R() * 0.4); k ? g.lineTo(cx + Math.cos(a) * rr0, cy + Math.sin(a) * rr0 * 0.8) : g.moveTo(cx + Math.cos(a) * rr0, cy + Math.sin(a) * rr0 * 0.8); } g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,190,120,.08)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r * 0.8, 3.6, 5.2); g.stroke();
  }
  // seams of ore
  g.lineCap = 'round';
  for (let i = 0; i < Math.round(w / 260) + 1; i++) {
    let px = x + R() * w, py = y + R() * h; g.strokeStyle = `rgba(220,150,60,${0.18 + R() * 0.16})`; g.lineWidth = 2 + R() * 3; g.beginPath(); g.moveTo(px, py);
    for (let k = 0; k < 6; k++) { px += (R() - 0.3) * 60; py += (R() - 0.5) * 40; g.lineTo(px, py); } g.stroke();
  }
  // gem glints in the rock
  const cols = ['255,80,90', '60,230,140', '80,140,255', '220,240,255'];
  for (let i = 0; i < (o.gems == null ? Math.round(w * h / 30000) : o.gems); i++) {
    const gx = x + R() * w, gy = y + R() * h, s = 3 + R() * 5, c = cols[Math.floor(R() * 4)];
    glow(g, gx, gy, s * 4, c, 0.35);
    g.fillStyle = `rgb(${c})`; g.beginPath(); g.moveTo(gx, gy - s); g.lineTo(gx + s * 0.7, gy); g.lineTo(gx, gy + s); g.lineTo(gx - s * 0.7, gy); g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(gx - 1, gy - s * 0.6, 2, 2);
  }
}
// a timber frame of the tunnel at a distance: two posts, a cap beam, the wedges; the rectangle (x, y, w, h) is its
// opening, t its thickness. A lantern hangs on the left post when lamp is set
function frame(g, x, y, w, h, t, lamp) {
  const wood = (X, Y, W, H, vert) => {
    g.fillStyle = INK; g.fillRect(X - t * 0.12, Y - t * 0.12, W + t * 0.24, H + t * 0.24);
    const gr = vert ? g.createLinearGradient(X, 0, X + W, 0) : g.createLinearGradient(0, Y, 0, Y + H);
    gr.addColorStop(0, '#c88a4a'); gr.addColorStop(0.5, '#a86a34'); gr.addColorStop(1, '#5e3416'); g.fillStyle = gr; g.fillRect(X, Y, W, H);
    g.strokeStyle = 'rgba(60,30,10,.5)'; g.lineWidth = Math.max(1, t * 0.06);
    for (let i = 1; i < 3; i++) { g.beginPath(); if (vert) { g.moveTo(X + W * i / 3, Y); g.lineTo(X + W * i / 3 + t * 0.1, Y + H); } else { g.moveTo(X, Y + H * i / 3); g.lineTo(X + W, Y + H * i / 3 + t * 0.06); } g.stroke(); }
  };
  wood(x - t, y, t, h, true); wood(x + w, y, t, h, true); wood(x - t * 1.5, y - t, w + t * 3, t, false);
  // iron straps where the cap meets the posts
  g.fillStyle = '#3a3e48'; for (const xx of [x - t, x + w]) g.fillRect(xx - t * 0.1, y - t * 0.3, t * 1.2, t * 0.5);
  if (lamp) {
    const lx = x - t * 0.5, ly = y + h * 0.28;
    glow(g, lx, ly, t * 7, '255,190,80', 0.5);
    g.fillStyle = INK; g.fillRect(lx - t * 0.42, ly - t * 0.5, t * 0.84, t * 1.1); g.fillStyle = '#ffe9a0'; g.fillRect(lx - t * 0.3, ly - t * 0.38, t * 0.6, t * 0.86);
    g.fillStyle = '#ff9a2a'; g.beginPath(); g.ellipse(lx, ly + t * 0.08, t * 0.14, t * 0.26, 0, 0, 7); g.fill();
  }
}
// the tunnel running away from us to (vx, vy): frames shrinking towards it, the rails between. Near opening x0…x1 wide
// with its floor at yb; roof at yt
function tunnel(g, vx, vy, x0, x1, yt, yb, seed, o = {}) {
  const R = rnd(seed), n = o.n || 9, at = d => ({ x: vx + (x0 - vx) * d, X: vx + (x1 - vx) * d, y: vy + (yt - vy) * d, Y: vy + (yb - vy) * d });
  // the far end: a dark mouth with a faint warm light
  g.save();
  const far = at(0.06); g.fillStyle = '#050201'; g.fillRect(far.x, far.y, far.X - far.x, far.Y - far.y);
  glow(g, vx, vy, (x1 - x0) * 0.12, o.end || '255,150,60', 0.5);
  // the floor and the rails
  const f0 = at(0.06), f1 = at(1.25);
  const gf = g.createLinearGradient(0, f0.Y, 0, f1.Y); gf.addColorStop(0, '#1a0e06'); gf.addColorStop(1, '#4a2e18'); g.fillStyle = gf;
  g.beginPath(); g.moveTo(f0.x, f0.Y); g.lineTo(f0.X, f0.Y); g.lineTo(f1.X, f1.Y); g.lineTo(f1.x, f1.Y); g.closePath(); g.fill();
  // ties: from far to near, spaced in depth
  for (let i = 0; i < 40; i++) {
    const d = 0.06 * Math.pow(1.25 / 0.06, i / 40), p = at(d), half = (p.X - p.x) * 0.3, th = Math.max(1.5, (p.Y - vy) * 0.035);
    g.fillStyle = INK; g.fillRect(vx - half - th * 0.4, p.Y - th * 0.6, half * 2 + th * 0.8, th * 1.4);
    g.fillStyle = i % 2 ? '#7a4a22' : '#8a5a2a'; g.fillRect(vx - half, p.Y - th * 0.4, half * 2, th);
  }
  // the two rails, catching the lamp light
  for (const k of [-0.17, 0.17]) {
    const a = at(0.06), b = at(1.25), xa = vx + (a.X - a.x) * k, xb = vx + (b.X - b.x) * k;
    g.strokeStyle = INK; g.lineWidth = (b.Y - vy) * 0.03; g.beginPath(); g.moveTo(xa, a.Y); g.lineTo(xb, b.Y); g.stroke();
    const gr = g.createLinearGradient(0, a.Y, 0, b.Y); gr.addColorStop(0, 'rgba(200,210,230,.3)'); gr.addColorStop(1, 'rgba(240,245,255,.95)');
    g.strokeStyle = gr; g.lineWidth = (b.Y - vy) * 0.014; g.beginPath(); g.moveTo(xa, a.Y); g.lineTo(xb, b.Y); g.stroke();
  }
  // the frames, far to near
  for (let i = n - 1; i >= 0; i--) {
    const d = 0.1 * Math.pow(10, i / (n - 1) * 0.92) / 1.0, p = at(Math.min(1.05, d));
    const t = (p.X - p.x) * 0.06;
    frame(g, p.x, p.y, p.X - p.x, p.Y - p.y + t * 0.5, t, i % 2 === 1 && R() > 0.2);
  }
  g.restore();
}
// the roof coming down: rocks and dust falling between x0 and x1, from y0 over h
function collapse(g, x0, x1, y0, h, s, seed) {
  const R = rnd(seed);
  for (let i = 0; i < 6; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * h * 0.6; g.fillStyle = `rgba(150,110,80,${0.12 + R() * 0.12})`; g.beginPath(); g.ellipse(x, y, s * (2 + R() * 3), s * (1 + R()), 0, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) {
    const x = x0 + R() * (x1 - x0), y = y0 + R() * h, r = s * (0.2 + R() * 0.8), a = R() * 6;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = INK; g.beginPath(); for (let k = 0; k < 6; k++) { const an = k / 6 * 6.283, rr0 = r * (0.8 + (k % 2) * 0.3) + 2; k ? g.lineTo(Math.cos(an) * rr0, Math.sin(an) * rr0) : g.moveTo(Math.cos(an) * rr0, Math.sin(an) * rr0); } g.closePath(); g.fill();
    g.fillStyle = R() > 0.5 ? '#8a7a6a' : '#6a5a4a'; g.beginPath(); for (let k = 0; k < 6; k++) { const an = k / 6 * 6.283, rr0 = r * (0.8 + (k % 2) * 0.3); k ? g.lineTo(Math.cos(an) * rr0, Math.sin(an) * rr0) : g.moveTo(Math.cos(an) * rr0, Math.sin(an) * rr0); } g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,220,180,.35)'; g.beginPath(); g.arc(-r * 0.3, -r * 0.3, r * 0.3, 0, 7); g.fill();
    g.restore();
    // a dust trail above it
    g.strokeStyle = 'rgba(190,150,110,.18)'; g.lineWidth = r * 0.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.2, y - r * 4); g.stroke();
  }
}
// sparks: hot streaks fanning out from (x, y) towards angle a (radians) over spread, length l
function sparks(g, x, y, a, spread, l, n, seed) {
  const R = rnd(seed); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  glow(g, x, y, l * 0.5, '255,180,60', 0.7);
  for (let i = 0; i < n; i++) {
    const an = a + (R() - 0.5) * spread, L = l * (0.4 + R() * 0.6), x1 = x + Math.cos(an) * L, y1 = y + Math.sin(an) * L;
    const gr = g.createLinearGradient(x, y, x1, y1); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(1, 'rgba(255,140,30,0)');
    g.strokeStyle = gr; g.lineWidth = 1.5 + R() * 2.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x1) / 2, (y + y1) / 2 + L * 0.1, x1, y1); g.stroke();
  }
  g.restore();
}
// riveted steel (the cart's sides): a band b wide round (x, y, w, h)
function steel(g, x, y, w, h, b, r = 0) {
  g.save(); rr(g, x, y, w, h, r); g.clip();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#9aa4b2'); gr.addColorStop(0.5, STEEL); gr.addColorStop(1, STEEL2); g.fillStyle = gr; g.fillRect(x, y, w, h);
  // rust streaks
  const R = rnd(Math.round(x + y * 3));
  for (let i = 0; i < Math.round((w + h) / 120); i++) { const sx = x + R() * w, sy = y + R() * h * 0.6; const g2 = g.createLinearGradient(0, sy, 0, sy + b * 3); g2.addColorStop(0, 'rgba(164,85,42,.55)'); g2.addColorStop(1, 'rgba(164,85,42,0)'); g.fillStyle = g2; g.fillRect(sx, sy, b * 0.25, b * 3); }
  g.restore();
  // rivets every b * 1.6 along the band
  const step = b * 1.7, dot = (cx, cy) => { g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, b * 0.2, 0, 7); g.fill(); g.fillStyle = '#c8d0dc'; g.beginPath(); g.arc(cx - b * 0.04, cy - b * 0.04, b * 0.13, 0, 7); g.fill(); };
  for (let xx = x + b; xx < x + w - b * 0.5; xx += step) { dot(xx, y + b / 2); dot(xx, y + h - b / 2); }
  for (let yy = y + b + step; yy < y + h - b - step * 0.5; yy += step) { dot(x + b / 2, yy); dot(x + w - b / 2, yy); }
}
// the panels: a parchment face (the mine's survey paper, a faint grid and contour lines) set in riveted steel
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16; g.shadowOffsetY = 6; g.fillStyle = STEEL; rr(g, x, y, w, h, 10); g.fill(); g.restore();
  steel(g, x, y, w, h, 16, 10);
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, x + 14, y + 14, w - 28, h - 28, 6); g.stroke();
  g.fillStyle = PAPER; rr(g, x + 15, y + 15, w - 30, h - 30, 5); g.fill();
  g.save(); rr(g, x + 15, y + 15, w - 30, h - 30, 5); g.clip();
  const gr = g.createRadialGradient(x + w / 2, y + h / 2, 10, x + w / 2, y + h / 2, Math.max(w, h) * 0.7); gr.addColorStop(0, 'rgba(255,250,235,.5)'); gr.addColorStop(1, 'rgba(160,110,50,.22)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(140,100,50,.08)'; g.lineWidth = 1; for (let xx = x + 20; xx < x + w; xx += 24) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + h); g.stroke(); } for (let yy = y + 20; yy < y + h; yy += 24) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
  const R = rnd(Math.round(y)); g.strokeStyle = 'rgba(160,90,40,.1)'; g.lineWidth = 2;
  for (let i = 0; i < 3; i++) { const cx = x + R() * w, cy = y + R() * h; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(cx, cy, 30 * k + R() * 10, 18 * k, R(), 0, 7); g.stroke(); } }
  g.restore();
}
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
// a heading: a brass name plate with four screws and a gem either end
function heading(g, s, x, y, w, col) {
  const h = 58; g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, 10); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(0.5, col[1]); gr.addColorStop(1, col[2] || col[1]); g.fillStyle = gr; rr(g, x, y, w, h, 8); g.fill();
  g.fillStyle = 'rgba(255,255,255,.3)'; rr(g, x + 6, y + 4, w - 12, h * 0.3, 6); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; rr(g, x + 6, y + 6, w - 12, h - 12, 5); g.stroke();
  for (const [sx, sy] of [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]]) { g.fillStyle = INK; g.beginPath(); g.arc(sx, sy, 5, 0, 7); g.fill(); g.fillStyle = '#fff0a0'; g.beginPath(); g.arc(sx, sy, 3.4, 0, 7); g.fill(); g.strokeStyle = BRASS2; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx - 3, sy - 3); g.lineTo(sx + 3, sy + 3); g.stroke(); }
  pic(g, 'rb', x + 40, y + h / 2, 34); pic(g, 'rb', x + w - 40, y + h / 2, 34);
  text(g, s, x + w / 2, y + h / 2 + 2, 32, { font: FD, weight: 400, color: '#fff', max: w - 120, stroke: 'rgba(60,30,0,.55)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };
// a miner's brass pit tag on its nail: a round check with a hole and a stamped face (fn draws on the face)
function pitTag(g, cx, cy, r, fn) {
  g.strokeStyle = '#3a2a1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - r - 30); g.lineTo(cx - 10, cy - r + 6); g.moveTo(cx, cy - r - 30); g.lineTo(cx + 10, cy - r + 6); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(cx, cy - r - 32, 7, 0, 7); g.fill(); g.fillStyle = '#a8b2c2'; g.beginPath(); g.arc(cx - 1, cy - r - 33, 4, 0, 7); g.fill();
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, r + 4, 0, 7); g.fill(); g.restore();
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.45, BRASS); gr.addColorStop(1, BRASS2); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(90,60,10,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r * 0.86, 0, 7); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(cx, cy - r * 0.72, r * 0.09, 0, 7); g.fill();
  if (fn) fn(cx, cy, r);
}
// a round badge of the mine (rings, words round the top, crossed picks in the middle), in ink of col at alpha a
function emblem(g, cx, cy, r, top, col, a = 0.8, rot = -0.2) {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = a; g.strokeStyle = col; g.fillStyle = col;
  g.lineWidth = r * 0.07; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = r * 0.04; g.beginPath(); g.arc(0, 0, r * 0.66, 0, 7); g.stroke();
  g.font = `400 ${r * 0.2}px ${FDL}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ch = Array.from(top), span = Math.min(Math.PI * 1.5, ch.length * 0.2);
  ch.forEach((c, i) => { const an = -Math.PI / 2 - span / 2 + span * (i + 0.5) / ch.length; g.save(); g.rotate(an + Math.PI / 2); g.fillText(c, 0, -r * 0.83); g.restore(); });
  g.font = `400 ${r * 0.15}px ${FDL}`; g.fillText('EST. 1898', 0, r * 0.83);
  // crossed picks
  g.lineWidth = r * 0.07; g.lineCap = 'round';
  for (const k of [-1, 1]) { g.save(); g.rotate(k * 0.7); g.beginPath(); g.moveTo(0, r * 0.5); g.lineTo(0, -r * 0.42); g.stroke(); g.beginPath(); g.moveTo(-r * 0.32, -r * 0.34); g.quadraticCurveTo(0, -r * 0.52, r * 0.32, -r * 0.34); g.stroke(); g.restore(); }
  g.restore();
}

// The logo as printed (like the title screen's): "CART" in heavy gold, riveted, a dark rim; "RUSH!" under it red-hot
// with speed lines off the left; a length of rail curving under both, sparks off its end
function logo(g, cx, cy, maxW, size) {
  let sz = size;
  const meas = () => { g.font = `400 ${sz}px ${FDL}`; return g.measureText('CART').width * 1.12; };
  while (meas() > maxW * 0.86 && sz > 10) sz -= 1;
  const esz = sz * 0.84, yC = cy - sz * 0.38, yR = cy + sz * 0.5, W = meas();
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  // the rail under the words: a gentle arc with ties
  { const y0 = cy + sz * 1.02, half = W * 0.78, arc = x => y0 - Math.cos((x - cx) / half * 1.2) * sz * 0.16;
    for (let i = 0; i <= 18; i++) { const x = cx - half + i * half * 2 / 18, y = arc(x); g.fillStyle = INK; g.fillRect(x - sz * 0.05, y - sz * 0.02, sz * 0.1, sz * 0.12); g.fillStyle = '#8a5a2a'; g.fillRect(x - sz * 0.035, y, sz * 0.07, sz * 0.08); }
    for (const [c, lw] of [[INK, sz * 0.07], ['#c8d0dc', sz * 0.03]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let x = cx - half; x <= cx + half; x += 4) { const y = arc(x) - sz * 0.02; x === cx - half ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
    sparks(g, cx + half, arc(cx + half) - sz * 0.02, -0.3, 1.2, sz * 0.5, 14, 3);
  }
  // speed lines off the left of RUSH!
  for (let i = 0; i < 4; i++) { const yy = yR - esz * 0.3 + i * esz * 0.2, x1 = cx - W * 0.5 - (i % 2) * sz * 0.1, len = sz * (0.5 + (i % 3) * 0.25);
    g.strokeStyle = INK; g.lineWidth = sz * 0.09; g.beginPath(); g.moveTo(x1 - len, yy); g.lineTo(x1, yy); g.stroke();
    g.strokeStyle = i % 2 ? '#ffd75a' : '#ff8a2a'; g.lineWidth = sz * 0.045; g.beginPath(); g.moveTo(x1 - len, yy); g.lineTo(x1, yy); g.stroke(); }
  const word = (s, y, fs, fill, rim, rot, o = {}) => {
    g.save(); g.translate(cx, y); g.rotate(rot); g.transform(1, 0, -0.14, 1, 0, 0);
    g.font = `400 ${fs}px ${FDL}`;
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = fs * 0.34; g.strokeText(s, fs * 0.05, fs * 0.1); g.fillText(s, fs * 0.05, fs * 0.1);
    g.strokeStyle = INK; g.lineWidth = fs * 0.3; g.strokeText(s, 0, 0);
    g.strokeStyle = rim; g.lineWidth = fs * 0.15; g.strokeText(s, 0, 0);
    const gr = g.createLinearGradient(0, -fs * 0.45, 0, fs * 0.45); fill.forEach((c, i) => gr.addColorStop(i / (fill.length - 1), c)); g.fillStyle = gr; g.fillText(s, 0, 0);
    // a hard shine across the top half
    g.save(); g.beginPath(); g.rect(-fs * 5, -fs * 0.5, fs * 10, fs * 0.26); g.clip(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillText(s, 0, 0); g.restore();
    if (o.rivets) {   // a row of rivets along the middle of the gold letters
      const tw = g.measureText(s).width; g.save(); g.beginPath(); g.rect(-tw, -fs, tw * 2, fs * 2); g.clip();
      const c2 = document.createElement('canvas'); c2.width = Math.ceil(tw + fs); c2.height = Math.ceil(fs * 1.4); const h2 = c2.getContext('2d', { willReadFrequently: true }); h2.font = g.font; h2.textAlign = 'center'; h2.textBaseline = 'middle'; h2.fillText(s, c2.width / 2, c2.height / 2); const px2 = h2.getImageData(0, 0, c2.width, c2.height).data;
      for (let x = -tw / 2 + fs * 0.08; x < tw / 2; x += fs * 0.16) { const px = Math.round(x + c2.width / 2), py = Math.round(c2.height / 2 + fs * 0.14); if (px2[(py * c2.width + px) * 4 + 3] > 200) { g.fillStyle = '#8a5a0a'; g.beginPath(); g.arc(x, fs * 0.14, fs * 0.035, 0, 7); g.fill(); g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(x - fs * 0.01, fs * 0.13, fs * 0.018, 0, 7); g.fill(); } }
      g.restore();
    }
    g.restore();
  };
  word('RUSH!', yR, esz, ['#fff0a0', '#ff9a2a', '#e83a1a', '#9a1a0a'], '#ffe27a', -0.04);
  word('CART', yC, sz, ['#fffbe0', '#ffd84a', '#e8a010', '#a8600a'], '#6e3a10', -0.04, { rivets: 1 });
  // a gem tumbling off the top right, and a twinkle
  pic(g, 'dm', cx + W * 0.56, yC - sz * 0.5, sz * 0.42, { rot: 0.3 });
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  rockFace(g, 0, 0, w, h, 3);
  glow(g, w / 2, 120, 260, '255,170,60', 0.25);
  logo(g, w / 2, 98, iw - 10, 92);
  text(g, 'DOWN THE BOLT MINE', w / 2, 228, 22, { font: FDL, weight: 400, color: '#ffd98a', ls: 4, max: iw - 20, stroke: INK, sw: 5 });
  // the scene: down the tunnel, the roof falling behind, Nora's cart coming at us, gems ahead of her
  g.save(); g.beginPath(); g.rect(14, 248, w - 28, 352); g.clip();
  rockFace(g, 14, 248, w - 28, 352, 9, { top: '#3a2214', bot: '#1a0c06' });
  tunnel(g, w / 2, 352, -40, w + 40, 230, 640, 5, { n: 8 });
  collapse(g, w * 0.3, w * 0.7, 300, 70, 9, 4);
  pic(g, 'em', w * 0.2, 440, 40, { rot: -0.2 }); pic(g, 'dm', w * 0.8, 420, 44, { rot: 0.2 }); pic(g, 'rb', w * 0.84, 500, 36);
  pic(g, 'cart', w * 0.5, 498, 200, { shadow: 'rgba(0,0,0,.55)' });
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(14, 248, w - 28, 352);
  // the catch line on a striped hazard ribbon
  let y = 592;
  g.fillStyle = INK; g.beginPath(); g.moveTo(m - 10, y - 4); g.lineTo(w - m + 10, y - 4); g.lineTo(w - m - 6, y + 36); g.lineTo(w - m + 10, y + 76); g.lineTo(m - 10, y + 76); g.lineTo(m + 6, y + 36); g.closePath(); g.fill();
  g.save(); g.beginPath(); g.moveTo(m - 4, y); g.lineTo(w - m + 4, y); g.lineTo(w - m - 12, y + 36); g.lineTo(w - m + 4, y + 72); g.lineTo(m - 4, y + 72); g.lineTo(m + 12, y + 36); g.closePath(); g.clip();
  g.fillStyle = '#ffc21a'; g.fillRect(m - 10, y, iw + 20, 72); g.fillStyle = INK; for (let x = m - 80; x < w; x += 28) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y); g.lineTo(x + 14 + 72, y + 72); g.lineTo(x + 72, y + 72); g.fill(); }
  g.fillStyle = PAPER; g.fillRect(m - 10, y + 9, iw + 20, 54); g.restore();
  { let ts = 25 / FS, th; while ((th = para(g, T('tag'), 0, 0, iw - 70, ts, { measure: true, lh: 1.1 })) > 60 && ts > 12) ts -= 1;
    para(g, T('tag'), w / 2, y + 36 - th / 2, iw - 70, ts, { color: RED2, lh: 1.1 }); }
  // how to play: three numbered steps
  y = section(g, m, 686, iw, g => {
    y = 708; heading(g, T('how'), m + 22, y, iw - 44, ['#ffe27a', BRASS, BRASS2]); y += 80;
    const step = (n, k, draw, ih) => {
      const th = para(g, T(k), m + 72, y, iw - 196, 23, { align: 'left', measure: true }), bh = Math.max(ih + 8, th + 8);
      num(g, n, m + 44, y + 20, ['#2a9a5a', RED, '#3a6ad8'][n - 1]); para(g, T(k), m + 72, y, iw - 196, 23, { align: 'left' });
      draw(w - m - 62, y + bh / 2 - 2); y += bh + 14;
    };
    step(1, 's1', (cx, cy) => { pic(g, 'rb', cx - 18, cy + 18, 40, { rot: -0.15 }); pic(g, 'em', cx + 18, cy - 4, 40, { rot: 0.1 }); pic(g, 'cr', cx - 8, cy - 30, 34); }, 100);
    step(2, 's2', (cx, cy) => { pic(g, 'rock', cx, cy + 24, 50); pic(g, 'beam', cx, cy - 24, 50); }, 110);
    step(3, 's3', (cx, cy) => { pic(g, 'sign', cx, cy - 4, 80); pic(g, 'tm', cx + 30, cy + 30, 36); }, 100);
    return y + 4; });
  // controls
  y += 18; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 22; heading(g, T('ctl'), m + 22, y, iw - 44, ['#ffe27a', BRASS, BRASS2]); y += 78;
    const lx = m + 100;
    pic(g, 'lever', lx, y + 72, 140);
    g.fillStyle = INK; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(lx + dx * 74, y + 62 + dy * 68); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -14); g.lineTo(12, 6); g.lineTo(-12, 6); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 268, bx = m + 388;
    pic(g, 'btnA', ax, y + 56, 62); text(g, 'A', ax, y + 50, 30, { font: FDL, weight: 400, color: '#fff' });
    pic(g, 'btnB', bx, y + 56, 62); text(g, 'B', bx, y + 50, 30, { font: FDL, weight: 400, color: INK });
    text(g, N('caJump'), ax, y + 104, 23, { max: 118 }); text(g, N('caBrake'), bx, y + 104, 23, { max: 118 });
    y += 160;
    // the stick's three jobs in a row under it
    { const cw = (iw - 40) / 3; [['← → ' + N('caLean'), INK], ['↓ ' + N('caDuck'), INK], ['↑ ' + N('caRush'), RED]].forEach(([s, c], i) => text(g, s, m + 20 + cw * (i + 0.5), y + 2, 22, { max: cw - 8, color: c })); }
    y += 44;
    // the RUSH tip: the meter filled by gems
    { const th = para(g, T('tip'), 0, 0, iw - 196, 23, { measure: true }), nh = Math.max(116, th + 30);
      g.fillStyle = '#fbe6c0'; rr(g, m + 20, y, iw - 40, nh, 12); g.fill(); g.strokeStyle = '#d8a060'; g.lineWidth = 2; rr(g, m + 20, y, iw - 40, nh, 12); g.stroke();
      pic(g, 'dm', m + 86, y + nh / 2 - 14, 46);
      { const bw = 84, bx2 = m + 86 - bw / 2, by = y + nh / 2 + 24; g.fillStyle = INK; rr(g, bx2 - 3, by - 3, bw + 6, 18, 9); g.fill(); const gr = g.createLinearGradient(bx2, 0, bx2 + bw, 0); gr.addColorStop(0, '#ffd75a'); gr.addColorStop(1, '#ff3a1a'); g.fillStyle = gr; rr(g, bx2, by, bw, 12, 6); g.fill(); }
      para(g, T('tip'), m + 154, y + nh / 2 - th / 2, iw - 196, 23, { align: 'left', color: '#7a3a10' });
      y += nh + 18; }
    return y; });
  // footer: the price on a brass pit tag; Grandpa Bolt and Pico either side
  const fy = Math.max(y + 24, h - 180);
  pic(g, 'bolt', m + 62, fy + 84, 170, { shadow: 'rgba(0,0,0,.6)' });
  pic(g, 'picoF', w - m - 60, fy + 96, 64, { flip: 1 });
  y = fy;
  pitTag(g, w / 2, y + 70, 66, (cx, cy, r) => {
    text(g, T('play'), cx, cy - r * 0.18, 20, { font: FD, weight: 400, color: '#5a3a08', max: r * 1.5 });
    text(g, '¥100', cx, cy + r * 0.3, 32, { font: FDL, weight: 400, color: '#fff6c0', stroke: '#5a3a08', sw: 6 });
  });
  emblem(g, w - m - 60, y + 24, 30, 'BOLT MINE', '#ffd98a', 0.45, 0.25);
  text(g, '© 2026 CALMDUST', w / 2, y + 166, 18, { font: FDL, weight: 400, color: 'rgba(255,220,170,.55)' });
  return y + 180 - h;
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  rockFace(g, 0, 0, w, h, 17);
  glow(g, w / 2, 300, 300, '255,170,60', 0.22);
  text(g, T('cast'), w / 2, 70, 44, { font: FD, weight: 400, color: '#ffd84a', stroke: INK, sw: 12, max: iw - 20 });
  // Nora: cheering in a round window onto the tunnel, the lanterns behind her
  { const cx = w / 2, cy = 300;
    g.save(); g.beginPath(); g.arc(cx, cy - 4, 184, 0, 7); g.clip();
    rockFace(g, cx - 190, cy - 190, 380, 380, 21, { top: '#4a2c18', bot: '#1a0c06' });
    tunnel(g, cx, cy - 20, cx - 260, cx + 260, cy - 200, cy + 230, 7, { n: 6 });
    pic(g, 'nug', cx - 120, cy + 140, 50); pic(g, 'dm', cx + 130, cy + 130, 50, { rot: 0.2 });
    g.restore();
    g.fillStyle = INK; g.beginPath(); g.arc(cx, cy - 4, 196, 0, 7); g.arc(cx, cy - 4, 184, 0, 7, true); g.fill('evenodd');
    // a riveted steel ring
    g.strokeStyle = STEEL; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy - 4, 190, 0, 7); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.fillStyle = '#c8d0dc'; g.beginPath(); g.arc(cx + Math.cos(a) * 190, cy - 4 + Math.sin(a) * 190, 2.6, 0, 7); g.fill(); }
    pic(g, 'cheer', cx + 4, cy + 30, 290, { shadow: 'rgba(0,0,0,.5)' });
    // the name on a brass plate over the bottom of the circle
    const py = 470; g.fillStyle = INK; rr(g, m + 14, py, iw - 28, 74, 10); g.fill();
    { const gr = g.createLinearGradient(0, py, 0, py + 74); gr.addColorStop(0, '#fff0a0'); gr.addColorStop(0.5, BRASS); gr.addColorStop(1, BRASS2); g.fillStyle = gr; rr(g, m + 18, py + 4, iw - 36, 66, 8); g.fill(); }
    g.fillStyle = PAPER; rr(g, m + 28, py + 12, iw - 56, 50, 4); g.fill();
    text(g, N('caNNora'), w / 2, py + 30, 30, { font: FD, weight: 400, color: RED2, max: iw - 90 });
    text(g, T('noraT'), w / 2, py + 54, 17, { color: '#7a5a3a', max: iw - 90 });
  }
  let y = 562;
  y += para(g, quote(T('noraQ')), w / 2, y, iw - 40, 25, { color: '#ffe0a8' }) + 16;
  // Grandpa Bolt and Pico
  y = section(g, m, y, iw, g => {
    y += 24;
    const row = (k, ih, name, title, line, col) => {
      const tw = iw - 176, th = para(g, line, 0, 0, tw, 22, { measure: true }), bh = Math.max(ih + 4, th + 62);
      pic(g, k, m + 82, y + bh / 2, ih);
      text(g, name, m + 156, y + 18, 28, { font: FD, weight: 400, color: col, align: 'left', max: tw });
      text(g, title, m + 156, y + 46, 17, { color: '#7a5a3a', align: 'left', max: tw });
      para(g, line, m + 156, y + 62, tw, 22, { align: 'left' });
      y += bh + 14;
    };
    row('boltS', 150, N('caNBolt'), T('boltT'), quote(T('boltQ')), '#5a3418');
    row('pico', 70, N('caNPico'), T('picoT'), quote(T('picoQ')), '#b87a08');
    return y + 4; });
  // on the line: eight across two rows
  y += 18; y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('line'), m + 22, y, iw - 44, ['#ffe27a', BRASS, BRASS2]); y += 74;
    const X4 = i => m + 18 + (iw - 36) * (i + 0.5) / 4, cw = (iw - 36) / 4 - 4;
    const row = (L) => {
      L.forEach(([k, ih, name, desc, col], i) => {
        const x = X4(i); pic(g, k, x, y + 42, ih);
        text(g, T(name), x, y + 94, 19, { color: INK, max: cw });
        text(g, T(desc), x, y + 118, 15, { color: col, max: cw });
      });
      y += 144;
    };
    row([['rb', 50, 'kRb', 'dRb', '#2a7a4a'], ['dm', 52, 'kDm', 'dDm', '#2a7a4a'], ['tm', 58, 'kTm', 'dTm', '#2a7a4a'], ['sign', 70, 'kSign', 'dSign', '#2a7a4a']]);
    row([['rock', 52, 'kRock', 'dRock', RED], ['beam', 54, 'kBeam', 'dBeam', RED], ['gap', 44, 'kGap', 'dGap', RED], ['bat', 40, 'kBat', 'dBat', RED]]);
    return y + 6; });
  // score
  y += 18; y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('sc'), m + 22, y, iw - 44, ['#ff9a6a', RED, RED2]); y += 72 + 22;
    const row = (k, ih, label, pts, col = RED) => {
      if (k) pic(g, k, m + 58, y, ih);
      g.font = `400 24px ${FDL}`; const pw = g.measureText(pts).width, lx = k ? m + 100 : m + 36, lw = w - m - 30 - pw - 14 - lx;
      const th = para(g, label, 0, 0, lw, 21, { measure: true, lh: 1.15 });
      para(g, label, lx, y - th / 2, lw, 21, { align: 'left', lh: 1.15 });
      text(g, pts, w - m - 30, y, 24, { font: FDL, weight: 400, align: 'right', color: col });
      y += Math.max(40, th + 10);
    };
    row('rb', 30, T('kRb'), '100'); row('em', 30, T('kEm'), '200'); row('cr', 30, T('kCr'), '300'); row('dm', 32, T('kDm'), '1000'); row('nug', 26, T('kNug'), '50');
    row(null, 0, T('chainS'), '×5', '#c87a10');
    row(null, 0, T('smashS'), '300'); row(null, 0, T('trickS'), '300');
    y += 2; g.strokeStyle = '#c8a070'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(m + 30, y - 18); g.lineTo(w - m - 30, y - 18); g.stroke(); g.setLineDash([]);
    row(null, 0, T('bAll'), '10000', '#5a3418'); row(null, 0, T('bNo'), '5000', '#5a3418'); row(null, 0, T('bTime'), '100', '#5a3418');
    y += 4;
    g.fillStyle = '#fff0c4'; rr(g, m + 20, y - 8, iw - 40, 50, 25); g.fill();
    text(g, T('ext'), w / 2, y + 17, 21, { color: '#a85200', max: iw - 64 });
    return y + 58; });
  // the rails along the bottom
  y = Math.max(y + 10, h - 60);
  for (let x = -10; x < w + 20; x += 34) { g.fillStyle = INK; g.fillRect(x - 2, y + 14, 26, 16); g.fillStyle = '#8a5a2a'; g.fillRect(x, y + 16, 22, 12); }
  for (const yy of [y + 12, y + 28]) { g.fillStyle = INK; g.fillRect(0, yy - 4, w, 8); g.fillStyle = '#c8d0dc'; g.fillRect(0, yy - 2, w, 3); }
  return y + 50 - h;
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  rockFace(g, 0, 0, w, h, 5, { top: '#3a2214', bot: '#120804' });
  // a long tunnel across: timbers marching away on both sides of the logo
  tunnel(g, w * 0.5, h * 0.5, -w * 0.3, w * 1.3, -h * 0.9, h * 1.6, 2, { n: 7 });
  collapse(g, w * 0.04, w * 0.22, -10, h * 0.7, h * 0.05, 8);
  pic(g, 'cartL', w * 0.17, h * 0.6, h * 0.84, { shadow: 'rgba(0,0,0,.55)' });
  pic(g, 'dm', w * 0.79, h * 0.3, h * 0.24, { rot: 0.2 }); pic(g, 'em', w * 0.86, h * 0.62, h * 0.2, { rot: -0.15 }); pic(g, 'rb', w * 0.74, h * 0.7, h * 0.18);
  pic(g, 'bat', w * 0.92, h * 0.26, h * 0.22); pic(g, 'picoF', w * 0.3, h * 0.24, h * 0.22);
  glow(g, w / 2, h * 0.45, w * 0.24, '255,170,60', 0.3);
  logo(g, w / 2, h * 0.4, w * 0.36, h * 0.38);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.4)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (the front edge on the right; the upper right is cut away for the screen): a poster — the
// tunnel running up into the dark with the roof coming down, Nora's cart bursting out at us in a shower of sparks, gems
// flying, the title, and Grandpa Bolt and Pico on the platform at the bottom
function side(g, w, h, s, safe) {
  const B = K();
  rockFace(g, 0, 0, w, h, 31, { top: '#2a1810', bot: '#0c0402' });
  tunnel(g, w * 0.5, h * 0.3, -w * 0.4, w * 1.4, -h * 0.1, h * 0.86, 41, { n: 9 });
  collapse(g, w * 0.25, w * 0.75, h * 0.16, h * 0.16, w * 0.03, 7);
  pic(g, 'dm', w * 0.84, h * 0.46, w * 0.12, { rot: 0.25 }); pic(g, 'em', w * 0.14, h * 0.5, w * 0.1, { rot: -0.2 }); pic(g, 'rb', w * 0.26, h * 0.34, w * 0.08); pic(g, 'cr', w * 0.72, h * 0.3, w * 0.07);
  pic(g, 'bat', w * 0.2, h * 0.2, w * 0.14);
  pic(g, 'cart', w * 0.5, h * 0.37, w * 0.5, { shadow: 'rgba(0,0,0,.6)' });
  sparks(g, w * 0.3, h * 0.5, Math.PI * 0.85, 1, w * 0.16, 30, 5); sparks(g, w * 0.7, h * 0.5, Math.PI * 0.15, 1, w * 0.16, 30, 6);
  // the platform at the bottom: planks and a lamp post
  { const gr = g.createLinearGradient(0, h * 0.84, 0, h); gr.addColorStop(0, '#6e4018'); gr.addColorStop(1, '#2a1408'); g.fillStyle = gr; g.fillRect(0, h * 0.86, w, h * 0.14);
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 3; for (let x = 0; x < w; x += w / 9) { g.beginPath(); g.moveTo(x, h * 0.86); g.lineTo(x - w * 0.02, h); g.stroke(); }
    g.fillStyle = INK; g.fillRect(0, h * 0.855, w, h * 0.01); }
  // the title (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.69, F = B.fit ? B.fit(safe, w, ly - w * 0.16, ly + w * 0.2) : { cx: w / 2, w };
  glow(g, F.cx, ly, w * 0.4, '255,160,60', 0.3);
  const sz = logo(g, F.cx, ly, Math.min(w * 0.86, F.w), w * 0.14);
  text(g, 'DOWN THE BOLT MINE', F.cx, ly + sz * 1.42, w * 0.034, { font: FDL, weight: 400, color: '#ffe0a8', stroke: INK, sw: w * 0.012, ls: 5, max: F.w * 0.9 });
  pic(g, 'bolt', w * 0.15, h * 0.9, w * 0.3, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'wave', w * 0.86, h * 0.9, w * 0.3, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'pico', w * 0.38, h * 0.95, w * 0.08);
  pic(g, 'gold', w * 0.6, h * 0.95, w * 0.12);
  emblem(g, w * 0.86, h * 0.12, w * 0.06, 'BOLT MINE', '#ffd98a', 0.4, -0.2);
  B.vignette(g, w, h, 0.45);
  B.grain(g, w, h, 5000, 0.05, 7);
}
function panel(g, w, h, L) {
  // riveted cart steel with a hazard stripe along the front edge, a few gems glinting
  steel(g, 0, 0, w, h - 48, 22);
  g.fillStyle = 'rgba(20,10,4,.35)'; g.fillRect(0, 0, w, h - 48);
  g.fillStyle = '#ffc21a'; g.fillRect(0, h - 48, w, 48); g.fillStyle = INK; for (let x = -60; x < w; x += 40) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 20, h); g.lineTo(x + 68, h - 48); g.lineTo(x + 48, h - 48); g.fill(); }
  g.fillStyle = INK; g.fillRect(0, h - 52, w, 6);
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,217,138,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = i % 2 ? 'rgba(255,217,138,.35)' : 'rgba(255,217,138,.9)'; g.beginPath(); g.moveTo(0, -112); g.lineTo(10, -96); g.lineTo(-10, -96); g.fill(); g.restore(); }
  text(g, N('caLean') + ' ・ ' + N('caDuck') + ' ・ ' + N('caRush'), lx, ly + 134, 24, { color: '#fff0c4', max: 420, stroke: INK, sw: 5 });
  const lab = (xy, s, col) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + 106, 26, { color: col, max: 240, stroke: INK, sw: 5 }); };
  lab(L.a, 'A  ' + N('caJump'), '#ff8a6a'); lab(L.b, 'B  ' + N('caBrake'), '#ffd23f');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: 5 });
  logo(g, w * 0.53, h * 0.56, w * 0.22, 70);
  pic(g, 'cartN', w * 0.33, h * 0.6, 150);
}

window.CART_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) {
    const fn = s === 'L' ? cardHow : cardCast; let over = 0;
    for (FS = 1; FS > 0.7; FS -= 0.05) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.restore(); over = fn(g, w, h); if (over <= 0) break; }
    if (over > 0) console.warn('cart cab: card', s, 'runs over', CAB.lang, Math.round(over));
    FS = 1;
  },
  panel,
});
})();
