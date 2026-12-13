/* IRON ZEPPELIN — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art and
   the control panel overlay. Illustrated (cab/art.js), set in print fonts, in the player's language. app.js hands these
   to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the language changes.
   claude/bitbox-zeppelin-spec.md §8. */
(function () {
'use strict';
const A = window.ZEP_ART;
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { tag: '空の航路を取り戻せ！', how: 'あそびかた', s1: '砲塔は自動で撃つ。\n船を動かして\n敵機を落とせ！', s2: 'メーター満タンで\nブロードサイド！\n舷側の砲が一斉射撃', s3: '撃たれた持ち場は\n乗組員が走って直す。\n直るまで守り抜け！', ctl: 'そうさ', mv: '移動（重い飛行船）', bs: '一斉射撃', aim: '照準', tip: 'B を押したままレバー：\n船が止まり、砲塔が\nその向きへ回る', twin: 'マウス・右スティック・画面をなぞる：\n動きながら狙える', save: '脱出した飛行士に\n触れて救助。\n乗組員が1人増える', cast: 'キャラクター', capt: '艦長 ヴェラ・ヘイル', captQ: '全砲門、\n撃ち方はじめ！', crew: '乗組員', crewL: '故障を直し、\n船体をつくろう。\n撃たれると落下傘で\n落ちていく', foe: '敵艦隊 ブラックスコール', kGnat: '複葉機', kHornet: '急降下爆撃機', kGyro: 'オートジャイロ', kKite: '機雷気球', kRock: 'ロケット兵', kFlak: '高射砲', kCorv: '装甲飛行船', kCarr: '補給気球', sc: '得点表', rescue: '飛行士の救助', chain: 'ブロードサイドで続けて落とす', clear: '面クリア', ext: '10万・30万・50万点で1UP（最大5機）', dropP: '砲が強くなる', dropR: '船体を修理', flag: '旗艦', flagQ: '嵐の王冠が、\n空を覆う。', play: '1プレイ' },
  en: { tag: 'Take back the sky routes!', how: 'HOW TO PLAY', s1: 'The guns fire on their own. Steer the ship and shoot the planes down!', s2: 'Gauge full: BROADSIDE! Every gun on the side fires at once', s3: 'A hit stops a gun or the engine. The crew runs out to fix it: keep the fire off them!', ctl: 'CONTROLS', mv: 'Move (a heavy airship)', bs: 'Broadside', aim: 'Aim', tip: 'Hold B and push the lever: the ship stops and the guns swing that way', twin: 'Mouse · right stick · drag on the screen: aim on the move', save: 'Touch bailed-out airmen to take them aboard: one more crew', cast: 'CHARACTERS', capt: 'Captain Vera Hale', captQ: 'All guns, fire at will!', crew: 'THE CREW', crewL: 'They fix what breaks and patch the hull. Hit them and they go over the side by parachute', foe: 'THE BLACK SQUALL', kGnat: 'Biplane', kHornet: 'Dive bomber', kGyro: 'Autogyro', kKite: 'Mine balloon', kRock: 'Jet trooper', kFlak: 'Flak gun', kCorv: 'Armoured airship', kCarr: 'Supply balloon', sc: 'SCORE', rescue: 'Airman rescued', chain: 'Kills in one broadside', clear: 'Stage clear', ext: 'Extra ship at 100000, 300000 and 500000 (max 5)', dropP: 'More guns', dropR: 'Hull repair', flag: 'The flagship', flagQ: 'The storm wears a crown.', play: '1 PLAY' },
  zh: { tag: '夺回天空航路！', how: '玩法', s1: '炮塔一直自动开火。驾驶飞艇，击落敌机！', s2: '计量槽满了就舷炮齐射！侧舷火炮一齐开火', s3: '被击中的岗位会由船员跑去修理。别让子弹打到那里！', ctl: '操作', mv: '移动（沉重的飞艇）', bs: '齐射', aim: '瞄准', tip: '按住 B 推摇杆：飞艇停下，炮塔转向那个方向', twin: '鼠标・右摇杆・在画面上滑动：边移动边瞄准', save: '碰到跳伞的飞行员就能救起：船员+1', cast: '角色', capt: '舰长 薇拉・黑尔', captQ: '全炮门，自由开火！', crew: '船员', crewL: '修理故障、修补船体。被击中会挂着降落伞掉下去', foe: '敌舰队 BLACK SQUALL', kGnat: '双翼机', kHornet: '俯冲轰炸机', kGyro: '旋翼机', kKite: '水雷气球', kRock: '火箭兵', kFlak: '高射炮', kCorv: '装甲飞艇', kCarr: '补给气球', sc: '得分表', rescue: '救起飞行员', chain: '一次齐射连续击落', clear: '过关', ext: '100000、300000、500000分奖命（最多5架）', dropP: '火力增强', dropR: '修理船体', flag: '旗舰', flagQ: '风暴戴上了王冠。', play: '1局' },
  'zh-TW': { tag: '奪回天空航路！', how: '玩法', s1: '砲塔一直自動開火。駕駛飛艇，擊落敵機！', s2: '計量槽滿了就舷砲齊射！側舷火砲一齊開火', s3: '被擊中的崗位會由船員跑去修理。別讓子彈打到那裡！', ctl: '操作', mv: '移動（沉重的飛艇）', bs: '齊射', aim: '瞄準', tip: '按住 B 推搖桿：飛艇停下，砲塔轉向那個方向', twin: '滑鼠・右搖桿・在畫面上滑動：邊移動邊瞄準', save: '碰到跳傘的飛行員就能救起：船員+1', cast: '角色', capt: '艦長 薇拉・黑爾', captQ: '全砲門，自由開火！', crew: '船員', crewL: '修理故障、修補船體。被擊中會掛著降落傘掉下去', foe: '敵艦隊 BLACK SQUALL', kGnat: '雙翼機', kHornet: '俯衝轟炸機', kGyro: '旋翼機', kKite: '水雷氣球', kRock: '火箭兵', kFlak: '高射砲', kCorv: '裝甲飛艇', kCarr: '補給氣球', sc: '得分表', rescue: '救起飛行員', chain: '一次齊射連續擊落', clear: '過關', ext: '100000、300000、500000分獎命（最多5架）', dropP: '火力增強', dropR: '修理船體', flag: '旗艦', flagQ: '風暴戴上了王冠。', play: '1局' },
  ko: { tag: '하늘 항로를 되찾아라!', how: '플레이 방법', s1: '포탑은 항상 자동으로 쏜다. 배를 움직여 적기를 떨어뜨려라!', s2: '게이지가 가득 차면 브로드사이드! 측면 포가 일제히 불을 뿜는다', s3: '맞은 자리는 승무원이 달려가 고친다. 거기에 탄을 맞게 하지 마라!', ctl: '조작', mv: '이동 (무거운 비행선)', bs: '일제 사격', aim: '조준', tip: 'B를 누른 채 레버: 배가 멈추고 포탑이 그 방향으로 돈다', twin: '마우스・오른쪽 스틱・화면 드래그: 움직이면서 조준', save: '탈출한 비행사에게 닿으면 구조: 승무원 +1', cast: '캐릭터', capt: '함장 베라 헤일', captQ: '전 포문, 사격 개시!', crew: '승무원', crewL: '고장을 고치고 선체를 수리한다. 맞으면 낙하산으로 떨어진다', foe: '적 함대 BLACK SQUALL', kGnat: '복엽기', kHornet: '급강하 폭격기', kGyro: '오토자이로', kKite: '기뢰 기구', kRock: '로켓병', kFlak: '고사포', kCorv: '장갑 비행선', kCarr: '보급 기구', sc: '점수표', rescue: '비행사 구조', chain: '브로드사이드 한 번에 연속 격추', clear: '스테이지 클리어', ext: '100000, 300000, 500000점에 1UP (최대 5기)', dropP: '화력 강화', dropR: '선체 수리', flag: '기함', flagQ: '폭풍이 왕관을 썼다.', play: '1플레이' },
  es: { tag: '¡Recupera las rutas del cielo!', how: 'CÓMO JUGAR', s1: 'Los cañones disparan solos. ¡Pilota la nave y derriba los aviones!', s2: 'Medidor lleno: ¡ANDANADA! Todos los cañones del costado a la vez', s3: 'Un impacto detiene un cañón o el motor. La tripulación corre a repararlo: ¡que no les den!', ctl: 'CONTROLES', mv: 'Mover (un dirigible pesado)', bs: 'Andanada', aim: 'Apuntar', tip: 'Mantén B y mueve la palanca: la nave se para y los cañones giran hacia allí', twin: 'Ratón · stick derecho · arrastrar en la pantalla: apunta en marcha', save: 'Toca a los aviadores en paracaídas para rescatarlos: un tripulante más', cast: 'PERSONAJES', capt: 'Capitana Vera Hale', captQ: '¡Todos los cañones, fuego a discreción!', crew: 'LA TRIPULACIÓN', crewL: 'Reparan averías y parchean el casco. Si les dan, caen en paracaídas', foe: 'LA BLACK SQUALL', kGnat: 'Biplano', kHornet: 'Bombardero en picado', kGyro: 'Autogiro', kKite: 'Globo mina', kRock: 'Soldado cohete', kFlak: 'Antiaéreo', kCorv: 'Dirigible blindado', kCarr: 'Globo de suministros', sc: 'PUNTOS', rescue: 'Aviador rescatado', chain: 'Derribos en una andanada', clear: 'Fase superada', ext: 'Nave extra a 100000, 300000 y 500000 (máx. 5)', dropP: 'Más cañones', dropR: 'Reparar casco', flag: 'El buque insignia', flagQ: 'La tormenta lleva corona.', play: '1 PARTIDA' },
  fr: { tag: 'Reprends les routes du ciel !', how: 'COMMENT JOUER', s1: 'Les canons tirent tout seuls. Pilote le navire et abats les avions !', s2: 'Jauge pleine : BORDÉE ! Tous les canons du flanc à la fois', s3: 'Un tir arrête un canon ou le moteur. L’équipage court réparer : protège-le !', ctl: 'COMMANDES', mv: 'Bouger (un dirigeable lourd)', bs: 'Bordée', aim: 'Viser', tip: 'Maintiens B et pousse le levier : le navire s’arrête et les canons pivotent', twin: 'Souris · stick droit · glisser sur l’écran : vise en avançant', save: 'Touche les aviateurs en parachute pour les recueillir : un équipier de plus', cast: 'PERSONNAGES', capt: 'Capitaine Vera Hale', captQ: 'Toutes les pièces, feu à volonté !', crew: 'L’ÉQUIPAGE', crewL: 'Ils réparent les pannes et rapiècent la coque. Touchés, ils tombent en parachute', foe: 'LA BLACK SQUALL', kGnat: 'Biplan', kHornet: 'Bombardier en piqué', kGyro: 'Autogire', kKite: 'Ballon-mine', kRock: 'Soldat-fusée', kFlak: 'Canon antiaérien', kCorv: 'Dirigeable blindé', kCarr: 'Ballon de ravitaillement', sc: 'POINTS', rescue: 'Aviateur sauvé', chain: 'Abattus d’une bordée', clear: 'Niveau terminé', ext: 'Navire en plus à 100000, 300000 et 500000 (max. 5)', dropP: 'Plus de canons', dropR: 'Réparer la coque', flag: 'Le vaisseau amiral', flagQ: 'La tempête porte une couronne.', play: '1 PARTIE' },
  pt: { tag: 'Retome as rotas do céu!', how: 'COMO JOGAR', s1: 'Os canhões atiram sozinhos. Pilote a nave e derrube os aviões!', s2: 'Medidor cheio: BORDADA! Todos os canhões do costado de uma vez', s3: 'Um tiro para um canhão ou o motor. A tripulação corre para consertar: proteja-a!', ctl: 'CONTROLES', mv: 'Mover (um dirigível pesado)', bs: 'Bordada', aim: 'Mirar', tip: 'Segure B e mova a alavanca: a nave para e os canhões giram para lá', twin: 'Mouse · analógico direito · arrastar na tela: mire em movimento', save: 'Toque nos aviadores de paraquedas para resgatá-los: mais um tripulante', cast: 'PERSONAGENS', capt: 'Capitã Vera Hale', captQ: 'Todos os canhões, fogo à vontade!', crew: 'A TRIPULAÇÃO', crewL: 'Consertam avarias e remendam o casco. Atingidos, caem de paraquedas', foe: 'A BLACK SQUALL', kGnat: 'Biplano', kHornet: 'Bombardeiro de mergulho', kGyro: 'Autogiro', kKite: 'Balão-mina', kRock: 'Soldado-foguete', kFlak: 'Antiaéreo', kCorv: 'Dirigível blindado', kCarr: 'Balão de suprimentos', sc: 'PONTOS', rescue: 'Aviador resgatado', chain: 'Abates numa bordada', clear: 'Fase concluída', ext: 'Nave extra aos 100000, 300000 e 500000 (máx. 5)', dropP: 'Mais canhões', dropR: 'Reparar o casco', flag: 'A nau capitânia', flagQ: 'A tempestade usa coroa.', play: '1 JOGO' },
  de: { tag: 'Holt euch die Himmelsrouten zurück!', how: 'SPIELANLEITUNG', s1: 'Die Geschütze feuern von selbst. Steuer das Schiff und hol die Flieger runter!', s2: 'Anzeige voll: BREITSEITE! Alle Geschütze der Flanke auf einmal', s3: 'Ein Treffer legt ein Geschütz oder den Motor lahm. Die Crew rennt hin und repariert – halt das Feuer von ihr fern!', ctl: 'STEUERUNG', mv: 'Bewegen (ein schweres Luftschiff)', bs: 'Breitseite', aim: 'Zielen', tip: 'B halten und Hebel drücken: Das Schiff stoppt, die Geschütze schwenken dorthin', twin: 'Maus · rechter Stick · über den Bildschirm ziehen: zielen in voller Fahrt', save: 'Berühr abgesprungene Flieger, um sie an Bord zu holen: ein Crewmitglied mehr', cast: 'FIGUREN', capt: 'Kapitänin Vera Hale', captQ: 'Alle Geschütze – Feuer frei!', crew: 'DIE CREW', crewL: 'Sie reparieren Schäden und flicken den Rumpf. Getroffen gehen sie am Fallschirm über Bord', foe: 'DIE BLACK SQUALL', kGnat: 'Doppeldecker', kHornet: 'Sturzbomber', kGyro: 'Tragschrauber', kKite: 'Minenballon', kRock: 'Raketensoldat', kFlak: 'Flak', kCorv: 'Panzerluftschiff', kCarr: 'Versorgungsballon', sc: 'PUNKTE', rescue: 'Flieger gerettet', chain: 'Abschüsse in einer Breitseite', clear: 'Level geschafft', ext: 'Extraschiff bei 100000, 300000 und 500000 (max. 5)', dropP: 'Mehr Geschütze', dropR: 'Rumpf reparieren', flag: 'Das Flaggschiff', flagQ: 'Der Sturm trägt eine Krone.', play: '1 SPIEL' },
  ru: { tag: 'Верни небесные пути!', how: 'КАК ИГРАТЬ', s1: 'Орудия стреляют сами. Веди корабль и сбивай самолёты!', s2: 'Шкала полна — БОРТОВОЙ ЗАЛП! Все пушки борта разом', s3: 'Попадание выводит из строя орудие или мотор. Экипаж бежит чинить — не дай по ним попасть!', ctl: 'УПРАВЛЕНИЕ', mv: 'Движение (тяжёлый дирижабль)', bs: 'Залп', aim: 'Прицел', tip: 'Держи B и жми рычаг: корабль встаёт, орудия поворачиваются туда', twin: 'Мышь · правый стик · провести по экрану: целься на ходу', save: 'Коснись лётчиков на парашютах, чтобы подобрать: +1 к экипажу', cast: 'ПЕРСОНАЖИ', capt: 'Капитан Вера Хейл', captQ: 'Все орудия — огонь!', crew: 'ЭКИПАЖ', crewL: 'Чинят поломки и латают корпус. Под огнём падают за борт на парашюте', foe: 'BLACK SQUALL', kGnat: 'Биплан', kHornet: 'Пикировщик', kGyro: 'Автожир', kKite: 'Аэростат-мина', kRock: 'Ракетчик', kFlak: 'Зенитка', kCorv: 'Бронедирижабль', kCarr: 'Аэростат снабжения', sc: 'ОЧКИ', rescue: 'Спасён лётчик', chain: 'Сбитые одним залпом', clear: 'Уровень пройден', ext: 'Доп. корабль за 100000, 300000 и 500000 (макс. 5)', dropP: 'Больше орудий', dropR: 'Ремонт корпуса', flag: 'Флагман', flagQ: 'Буря надела корону.', play: '1 ИГРА' },
  tr: { tag: 'Gök yollarını geri al!', how: 'NASIL OYNANIR', s1: 'Toplar kendiliğinden ateş eder. Gemiyi yönet, uçakları düşür!', s2: 'Gösterge dolunca BORDA ATEŞİ! Yandaki tüm toplar aynı anda', s3: 'İsabet bir topu ya da motoru durdurur. Mürettebat koşup onarır: ateşi onlardan uzak tut!', ctl: 'KONTROLLER', mv: 'Hareket (ağır bir zeplin)', bs: 'Borda ateşi', aim: 'Nişan', tip: 'B’yi basılı tut ve kolu it: gemi durur, toplar o yöne döner', twin: 'Fare · sağ çubuk · ekranda sürükle: giderken nişan al', save: 'Paraşütle atlayan pilotlara dokun ve kurtar: +1 mürettebat', cast: 'KARAKTERLER', capt: 'Kaptan Vera Hale', captQ: 'Tüm toplar, serbest atış!', crew: 'MÜRETTEBAT', crewL: 'Arızaları onarır, gövdeyi yamarlar. Vurulunca paraşütle düşerler', foe: 'BLACK SQUALL', kGnat: 'Çift kanatlı', kHornet: 'Pike bombardıman', kGyro: 'Otojiro', kKite: 'Mayın balonu', kRock: 'Roket askeri', kFlak: 'Uçaksavar', kCorv: 'Zırhlı zeplin', kCarr: 'İkmal balonu', sc: 'PUANLAR', rescue: 'Pilot kurtarma', chain: 'Tek bordada düşürülen', clear: 'Bölüm sonu', ext: '100000, 300000 ve 500000’de ekstra gemi (en çok 5)', dropP: 'Daha çok top', dropR: 'Gövde onarımı', flag: 'Amiral gemisi', flagQ: 'Fırtına taç giydi.', play: '1 OYUN' },
  id: { tag: 'Rebut kembali jalur langit!', how: 'CARA MAIN', s1: 'Meriam menembak sendiri. Kemudikan kapal dan jatuhkan pesawat musuh!', s2: 'Meteran penuh: BROADSIDE! Semua meriam di lambung menembak serentak', s3: 'Tembakan menghentikan meriam atau mesin. Kru berlari memperbaiki: jangan biarkan mereka kena!', ctl: 'KONTROL', mv: 'Gerak (kapal udara berat)', bs: 'Broadside', aim: 'Bidik', tip: 'Tahan B dan dorong tuas: kapal berhenti, meriam berputar ke arah itu', twin: 'Mouse · stik kanan · geser di layar: bidik sambil bergerak', save: 'Sentuh penerbang berparasut untuk menyelamatkan: kru +1', cast: 'KARAKTER', capt: 'Kapten Vera Hale', captQ: 'Semua meriam, tembak sesuka hati!', crew: 'KRU', crewL: 'Memperbaiki kerusakan dan menambal lambung. Jika tertembak, jatuh dengan parasut', foe: 'BLACK SQUALL', kGnat: 'Pesawat sayap ganda', kHornet: 'Pengebom tukik', kGyro: 'Autogiro', kKite: 'Balon ranjau', kRock: 'Prajurit roket', kFlak: 'Meriam antiudara', kCorv: 'Kapal udara baja', kCarr: 'Balon pasokan', sc: 'SKOR', rescue: 'Penerbang diselamatkan', chain: 'Jatuh dalam satu broadside', clear: 'Tahap selesai', ext: 'Kapal ekstra di 100000, 300000, dan 500000 (maks. 5)', dropP: 'Meriam bertambah', dropR: 'Perbaiki lambung', flag: 'Kapal bendera', flagQ: 'Badai bermahkota.', play: '1 MAIN' },
  hi: { tag: 'आसमान के रास्ते वापस लो!', how: 'कैसे खेलें', s1: 'तोपें अपने-आप चलती हैं। पोत चलाओ और विमान गिराओ!', s2: 'मीटर भरा: ब्रॉडसाइड! बगल की सारी तोपें एक साथ', s3: 'गोली लगने से तोप या इंजन रुक जाता है। दल दौड़कर ठीक करता है: उन पर गोली न लगने दो!', ctl: 'नियंत्रण', mv: 'चलना (भारी हवाई पोत)', bs: 'ब्रॉडसाइड', aim: 'निशाना', tip: 'B दबाए रखकर लीवर: पोत रुकता है, तोपें उस ओर घूमती हैं', twin: 'माउस · दायाँ स्टिक · स्क्रीन पर खींचो: चलते-चलते निशाना', save: 'पैराशूट वाले पायलटों को छूकर बचाओ: दल +1', cast: 'किरदार', capt: 'कप्तान वेरा हेल', captQ: 'सारी तोपें, गोलाबारी शुरू!', crew: 'दल', crewL: 'खराबी ठीक करते हैं और ढाँचा जोड़ते हैं। गोली लगे तो पैराशूट से गिर जाते हैं', foe: 'BLACK SQUALL', kGnat: 'द्विपंखी विमान', kHornet: 'गोता बमवर्षक', kGyro: 'ऑटोजाइरो', kKite: 'बारूदी गुब्बारा', kRock: 'रॉकेट सैनिक', kFlak: 'विमानभेदी तोप', kCorv: 'बख़्तरबंद पोत', kCarr: 'रसद गुब्बारा', sc: 'अंक', rescue: 'पायलट बचाया', chain: 'एक ब्रॉडसाइड में गिराए', clear: 'स्टेज पार', ext: '100000, 300000 और 500000 पर एक पोत (अधिकतम 5)', dropP: 'ज़्यादा तोपें', dropR: 'ढाँचे की मरम्मत', flag: 'प्रमुख पोत', flagQ: 'तूफ़ान ने ताज पहना है।', play: '1 खेल' },
  ar: { tag: 'استعِد طرق السماء!', how: 'طريقة اللعب', s1: 'المدافع تطلق وحدها. وجّه السفينة وأسقط الطائرات!', s2: 'امتلأ العدّاد: رشقة جانبية! كل مدافع الجانب دفعة واحدة', s3: 'الإصابة توقف مدفعًا أو المحرك. يركض الطاقم لإصلاحه: أبعد النيران عنهم!', ctl: 'التحكم', mv: 'تحرّك (منطاد ثقيل)', bs: 'رشقة جانبية', aim: 'تصويب', tip: 'اضغط B مع الذراع: تتوقف السفينة وتدور المدافع إلى تلك الجهة', twin: 'الفأرة · العصا اليمنى · السحب على الشاشة: صوّب وأنت تتحرك', save: 'المس الطيارين بالمظلات لإنقاذهم: فرد طاقم إضافي', cast: 'الشخصيات', capt: 'القبطانة فيرا هيل', captQ: 'كل المدافع، أطلقوا النار!', crew: 'الطاقم', crewL: 'يصلحون الأعطال ويرقعون الهيكل. إن أصيبوا سقطوا بالمظلة', foe: 'BLACK SQUALL', kGnat: 'طائرة ثنائية', kHornet: 'قاذفة انقضاضية', kGyro: 'أوتوجيرو', kKite: 'منطاد ألغام', kRock: 'جندي صاروخي', kFlak: 'مدفع مضاد', kCorv: 'منطاد مدرع', kCarr: 'منطاد إمداد', sc: 'النقاط', rescue: 'إنقاذ طيار', chain: 'إسقاط برشقة واحدة', clear: 'اجتياز المرحلة', ext: 'سفينة إضافية عند 100000 و300000 و500000 (بحد أقصى 5)', dropP: 'مدافع أكثر', dropR: 'إصلاح الهيكل', flag: 'السفينة القائدة', flagQ: 'العاصفة تلبس تاجًا.', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … zeppelin); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'ZP Dela', " + SYS, FB = "'ZP Round', " + SYS;
const FDL = "'ZP Dela', sans-serif";   // the logo, codenames and numbers: always the print face (Latin only)
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['ZP Dela', 'cabfont-dela.woff2', '400'], ['ZP Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { ship: A.albatross({ fire: 1, aim: -0.3 }), shipC: A.albatross({ aim: -0.5 }), gnat: A.gnat(), hornet: A.hornet(), gyro: A.gyro(), kite: A.kite(), corv: A.corvette(), carr: A.carrier('P'), flak: A.flak(), crown: A.crown(), lever: A.lever(), btnA: A.button('#ff5a3a', '#b02a14'), btnB: A.button('#ffc81e', '#c99a00'), burst: A.burst(), crP: A.crate('P'), crR: A.crate('R') };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  // the cast, painted (こあ 2026-12-12): Vera full length and in a bust, the crewman, the crewman under his parachute, the Rocketeer
  for (const [k, f] of [['vera', 'vera.webp'], ['veraB', 'vera-bust.webp'], ['crew', 'crew.webp'], ['chute', 'chute.webp'], ['rock', 'rocketeer.webp']])
    jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = `${base}${f}?v=1`; }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1b1424', BRASS = '#e8b448', RED = '#c8283a';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
const picW = (k, h) => { const i = CAB.img[k]; return i ? h * i.width / i.height : 0; };
// text that fits: shrinks to maxW; outline (o.stroke) under the fill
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
  const cjk = /^(ja|zh|zh-TW)$/.test(CAB.lang) && /[　-鿿]/.test(s);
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
  const lh = size * (o.lh || 1.28);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  // Arabic reads from the right: a left-set paragraph is set flush right in the same box
  if (CAB.lang === 'ar' && g.textAlign === 'left') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
// a rivet: a dark disc with a lit top-left
function rivet(g, x, y, r, col = '#f0dca0') { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.25, r * 0.55, 0, 7); g.fill(); }
// the dusk sky the whole print set lives in: indigo above, a magenta band, gold at the horizon
function sky(g, x, y, w, h, o = {}) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  (o.stops || [[0, '#140e2e'], [0.38, '#3a1e5a'], [0.62, '#a8306a'], [0.8, '#f07a3a'], [1, '#ffd26a']]).forEach(([t, c]) => gr.addColorStop(t, c));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
// a soft painted cumulus bank: overlapping discs, lit from the sun below-right, a darker belly
function cloudBank(g, x0, x1, y, s, cols, seed) {
  const r = rnd(seed);
  for (let pass = 0; pass < cols.length; pass++) {
    g.fillStyle = cols[pass];
    g.beginPath();
    for (let x = x0; x < x1 + s; x += s * (0.45 + r() * 0.3)) { const rad = s * (0.5 + r() * 0.45) * (1 - pass * 0.16); g.moveTo(x + rad, y - pass * s * 0.12); g.arc(x, y - pass * s * 0.12 + r() * s * 0.1, rad, 0, 7); }
    g.rect(x0 - s, y - pass * s * 0.12, x1 - x0 + s * 2, s * 3);
    g.fill();
  }
}
// sun rays and the low sun
function sun(g, cx, cy, r, o = {}) {
  const gl = g.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 3.2); gl.addColorStop(0, 'rgba(255,220,140,.7)'); gl.addColorStop(1, 'rgba(255,140,80,0)'); g.fillStyle = gl; g.fillRect(cx - r * 3.2, cy - r * 3.2, r * 6.4, r * 6.4);
  if (o.rays) { g.save(); g.globalAlpha = 0.14; g.fillStyle = '#ffe9a8'; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + 0.1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * o.rays, cy + Math.sin(a) * o.rays); g.lineTo(cx + Math.cos(a + 0.11) * o.rays, cy + Math.sin(a + 0.11) * o.rays); g.fill(); } g.restore(); }
  const gr = g.createLinearGradient(0, cy - r, 0, cy + r); gr.addColorStop(0, '#fff4c8'); gr.addColorStop(1, '#ffb04a'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  // the banded sun of a sunset poster: a few cut stripes across the lower half
  g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 4; i++) { const yy = cy + r * (0.2 + i * 0.22); g.fillRect(cx - r, yy, r * 2, r * (0.04 + i * 0.03)); } g.restore();
}
// a flak burst painted on the sheet: black puff, orange heart
function flakPuff(g, x, y, r, seed) {
  const R = rnd(seed); g.save();
  g.fillStyle = 'rgba(20,14,30,.85)'; g.beginPath(); for (let i = 0; i < 7; i++) { const a = R() * 7, d = r * R() * 0.6; g.moveTo(x + Math.cos(a) * d + r * 0.6, y + Math.sin(a) * d); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.45 + R() * 0.3), 0, 7); } g.fill();
  const gl = g.createRadialGradient(x, y, 0, x, y, r * 0.7); gl.addColorStop(0, 'rgba(255,240,180,1)'); gl.addColorStop(0.4, 'rgba(255,140,40,.9)'); gl.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 0.7, 0, 7); g.fill();
  g.restore();
}
// tracer lines (bright streaks) from a point along an angle
function tracers(g, x, y, a, n, len, col, seed) {
  const R = rnd(seed); g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const aa = a + (R() - 0.5) * 0.5, d0 = R() * len * 0.6, l = len * (0.12 + R() * 0.15); g.strokeStyle = col; g.globalAlpha = 0.5 + R() * 0.5; g.lineWidth = 2 + R() * 2.5; g.beginPath(); g.moveTo(x + Math.cos(aa) * d0, y + Math.sin(aa) * d0); g.lineTo(x + Math.cos(aa) * (d0 + l), y + Math.sin(aa) * (d0 + l)); g.stroke(); }
  g.restore();
}

// The logo as printed: "IRON" in crimson enamel with a brass rim between two swept gold wings (the ALBATROSS's roundel
// wings), "ZEPPELIN" below in riveted steel plate letters, a brass rule with rivets under it
function logo(g, cx, cy, maxW, size) {
  const word = 'ZEPPELIN', top = 'IRON';
  let sz = size; const ls = () => sz * 0.02;
  const meas = () => { g.font = `400 ${sz}px ${FDL}`; if (g.letterSpacing !== undefined) g.letterSpacing = ls() + 'px'; return g.measureText(word).width; };
  let W = meas(); while (W > maxW * 0.94 && sz > 10) { sz -= 1; W = meas(); }
  const isz = sz * 0.56, yZ = cy + sz * 0.26, yI = cy - sz * 0.6;
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  // swept wings either side of IRON
  g.font = `400 ${isz}px ${FDL}`; const iw = g.measureText(top).width + isz * 0.5;
  for (const d of [-1, 1]) {
    const x0 = cx + d * iw * 0.56, y0 = yI + isz * 0.04;
    const wing = () => { g.beginPath(); g.moveTo(x0, y0 - isz * 0.26); g.bezierCurveTo(x0 + d * isz * 0.9, y0 - isz * 0.5, x0 + d * isz * 1.6, y0 - isz * 0.42, x0 + d * isz * 2.3, y0 - isz * 0.66);
      g.bezierCurveTo(x0 + d * isz * 2.0, y0 - isz * 0.24, x0 + d * isz * 1.6, y0 - isz * 0.08, x0 + d * isz * 1.8, y0 + isz * 0.06);
      g.bezierCurveTo(x0 + d * isz * 1.3, y0 + isz * 0.08, x0 + d * isz * 0.9, y0 + isz * 0.2, x0, y0 + isz * 0.24); g.closePath(); };
    wing(); g.fillStyle = INK; g.save(); g.translate(sz * 0.03, sz * 0.06); g.fill(); g.restore();
    g.lineWidth = sz * 0.07; g.strokeStyle = INK; g.stroke();
    const gr = g.createLinearGradient(0, y0 - isz * 0.6, 0, y0 + isz * 0.3); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.45, '#e8b448'); gr.addColorStop(1, '#9a6418'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(122,74,16,.8)'; g.lineWidth = sz * 0.022;
    for (const [a, b] of [[0.3, 0.12], [0.9, 0.0], [1.5, -0.12]]) { g.beginPath(); g.moveTo(x0 + d * isz * a, y0 + isz * b); g.lineTo(x0 + d * isz * (a + 0.6), y0 + isz * (b - 0.26)); g.stroke(); }
  }
  // IRON: ink shadow, ink rim, brass rim, crimson enamel, a gloss
  g.font = `400 ${isz}px ${FDL}`; if (g.letterSpacing !== undefined) g.letterSpacing = isz * 0.08 + 'px';
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = isz * 0.42; g.strokeText(top, cx + sz * 0.03, yI + sz * 0.06); g.strokeText(top, cx, yI);
  g.strokeStyle = BRASS; g.lineWidth = isz * 0.2; g.strokeText(top, cx, yI);
  { const gr = g.createLinearGradient(0, yI - isz / 2, 0, yI + isz / 2); gr.addColorStop(0, '#ff8a7a'); gr.addColorStop(0.45, '#e0303c'); gr.addColorStop(1, '#7a0e1e'); g.fillStyle = gr; g.fillText(top, cx, yI); }
  // ZEPPELIN: drop shadow, ink rim, a thin brass rim, steel plate with a horizon line, rivets, a gloss streak
  g.font = `400 ${sz}px ${FDL}`; if (g.letterSpacing !== undefined) g.letterSpacing = ls() + 'px';
  g.save(); g.translate(sz * 0.04, sz * 0.09); g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.strokeText(word, cx, yZ); g.fillStyle = INK; g.fillText(word, cx, yZ); g.restore();
  g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.strokeText(word, cx, yZ);
  g.strokeStyle = '#c8933a'; g.lineWidth = sz * 0.13; g.strokeText(word, cx, yZ);
  g.strokeStyle = INK; g.lineWidth = sz * 0.04; g.strokeText(word, cx, yZ);
  { const gr = g.createLinearGradient(0, yZ - sz * 0.5, 0, yZ + sz * 0.5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#d8dfec'); gr.addColorStop(0.5, '#8a94ae'); gr.addColorStop(0.52, '#4a526e'); gr.addColorStop(0.75, '#7a86a4'); gr.addColorStop(1, '#c8d2e6'); g.fillStyle = gr; g.fillText(word, cx, yZ); }
  // rivets and a gloss streak, kept inside the letters by drawing them on a sheet masked by the word
  { const t = document.createElement('canvas'), m = Math.ceil(W + sz * 2), mh = Math.ceil(sz * 2); t.width = m; t.height = mh; const q = t.getContext('2d');
    q.font = `400 ${sz}px ${FDL}`; if (q.letterSpacing !== undefined) q.letterSpacing = ls() + 'px'; q.textAlign = 'center'; q.textBaseline = 'middle';
    q.fillStyle = '#000'; q.fillText(word, m / 2, mh / 2); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(0,0,0,0)'; q.clearRect(0, 0, m, mh);
    q.globalCompositeOperation = 'source-over';
    // draw the details, then keep only what is inside the letters
    q.save(); q.lineCap = 'round';
    q.strokeStyle = 'rgba(255,255,255,.85)'; q.lineWidth = sz * 0.05; q.beginPath(); q.moveTo(m / 2 - W / 2, mh / 2 - sz * 0.22); q.lineTo(m / 2 + W / 2, mh / 2 - sz * 0.26); q.stroke();
    for (let x = m / 2 - W / 2 + sz * 0.06; x < m / 2 + W / 2; x += sz * 0.17) for (const yy of [-0.33, 0.33]) { q.fillStyle = 'rgba(20,14,30,.85)'; q.beginPath(); q.arc(x, mh / 2 + yy * sz, sz * 0.034, 0, 7); q.fill(); q.fillStyle = 'rgba(255,255,255,.9)'; q.beginPath(); q.arc(x - sz * 0.008, mh / 2 + yy * sz - sz * 0.008, sz * 0.016, 0, 7); q.fill(); }
    q.restore();
    q.globalCompositeOperation = 'destination-in'; q.fillStyle = '#000'; q.fillText(word, m / 2, mh / 2);
    g.drawImage(t, cx - m / 2, yZ - mh / 2); }
  // the brass rule under the word, riveted, with a small roundel in the middle
  { const y = yZ + sz * 0.62, hw = W * 0.5, h = sz * 0.1;
    g.fillStyle = INK; rr(g, cx - hw - sz * 0.04, y - h / 2 - sz * 0.03, hw * 2 + sz * 0.08, h + sz * 0.06, h * 0.5); g.fill();
    const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.5, '#e8b448'); gr.addColorStop(1, '#9a6418'); g.fillStyle = gr; rr(g, cx - hw, y - h / 2, hw * 2, h, h * 0.4); g.fill();
    for (let x = cx - hw + sz * 0.1; x < cx + hw - sz * 0.05; x += sz * 0.22) if (Math.abs(x - cx) > sz * 0.24) rivet(g, x, y, sz * 0.025, '#fff8d8');
    g.fillStyle = INK; g.beginPath(); g.arc(cx, y, sz * 0.2, 0, 7); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(cx, y, sz * 0.16, 0, 7); g.fill(); g.fillStyle = '#fff6ea'; g.beginPath(); g.arc(cx, y, sz * 0.1, 0, 7); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(cx, y, sz * 0.05, 0, 7); g.fill(); }
  g.restore();
  return sz;
}
function heading(g, s, x, y, w, col) {
  const h = 60; g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, 10); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; rr(g, x, y, w, h, 8); g.fill();
  g.strokeStyle = 'rgba(255,240,190,.55)'; g.lineWidth = 2; rr(g, x + 5, y + 5, w - 10, h - 10, 5); g.stroke();
  for (const xx of [x + 14, x + w - 14]) for (const yy of [y + 14, y + h - 14]) rivet(g, xx, yy, 4);
  text(g, s, x + w / 2, y + h / 2 + 2, 36, { font: FD, weight: 400, color: '#fff6e0', max: w - 50, stroke: 'rgba(0,0,0,.35)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };
// the paper panels: an aged chart paper with a brass-riveted edge
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = '#f7efdc'; rr(g, x, y, w, h, 14); g.fill(); g.restore();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(200,160,100,.18)'); g.fillStyle = gr; rr(g, x, y, w, h, 14); g.fill();
  g.strokeStyle = '#d8c49a'; g.lineWidth = 3; rr(g, x + 8, y + 8, w - 16, h - 16, 9); g.stroke();
  for (const xx of [x + 16, x + w - 16]) for (const yy of [y + 16, y + h - 16]) rivet(g, xx, yy, 4.5, '#ffe9a8');
}
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // the printed brass border with corner rivets
  g.strokeStyle = INK; g.lineWidth = 12; rr(g, 9, 9, w - 18, h - 18, 22); g.stroke();
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.3, '#e8b448'); gr.addColorStop(0.6, '#9a6418'); gr.addColorStop(1, '#e8b448'); g.strokeStyle = gr; g.lineWidth = 7; rr(g, 9, 9, w - 18, h - 18, 22); g.stroke();
  g.strokeStyle = 'rgba(232,180,72,.4)'; g.lineWidth = 2; rr(g, 20, 20, w - 40, h - 40, 16); g.stroke();
  for (const [x, y] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) rivet(g, x, y, 6, '#fff0b0');
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, { stops: [[0, '#0e0a24'], [0.12, '#2a1650'], [0.24, '#8a2a66'], [0.33, '#f07a3a'], [0.4, '#3a1e5a'], [1, '#120c26']] });
  // the logo over the night top
  K().stars(g, 0, 0, w, 170, 50, 3, '#fff6d8');
  logo(g, w / 2, 96, iw - 20, 74);
  text(g, 'ARMOURED AIRSHIP SHOOTER', w / 2, 178, 22, { font: FDL, weight: 400, color: '#ffd23f', ls: 2, max: iw - 20 });
  // the sunset scene: the sun low behind, cloud banks, the ALBATROSS firing her broadside at a squadron, flak around
  g.save(); g.beginPath(); g.rect(14, 196, w - 28, 404); g.clip();
  sun(g, w * 0.7, 480, 66, { rays: 480 });
  cloudBank(g, 0, w, 520, 44, ['#7a2a5a', '#c84a5a', '#ff8a5a'], 5);
  flakPuff(g, w * 0.86, 268, 26, 3); flakPuff(g, w * 0.18, 250, 20, 4); flakPuff(g, w * 0.62, 236, 18, 5);
  pic(g, 'gnat', w * 0.86, 300, 62, { rot: -0.1 }); pic(g, 'gnat', w * 0.74, 262, 46, { rot: -0.15 }); pic(g, 'gnat', w * 0.92, 372, 52, { rot: 0.05 });
  pic(g, 'burst', w * 0.8, 352, 66);
  tracers(g, w * 0.62, 340, -0.25, 14, 220, '#ffe46a', 7);
  pic(g, 'ship', w * 0.44, 396, 236, { shadow: 'rgba(20,0,30,.5)' });
  cloudBank(g, -20, w + 20, 590, 38, ['#3a1e5a', '#6a2a6a', '#c8607a'], 9);
  g.restore();
  // the catch line on a ribbon
  let y = 582;
  g.fillStyle = INK; g.beginPath(); g.moveTo(m - 10, y - 4); g.lineTo(w - m + 10, y - 4); g.lineTo(w - m - 6, y + 34); g.lineTo(w - m + 10, y + 72); g.lineTo(m - 10, y + 72); g.lineTo(m + 6, y + 34); g.closePath(); g.fill();
  { const gr = g.createLinearGradient(0, y, 0, y + 68); gr.addColorStop(0, '#e8404a'); gr.addColorStop(1, '#8e1626'); g.fillStyle = gr; }
  g.beginPath(); g.moveTo(m - 4, y); g.lineTo(w - m + 4, y); g.lineTo(w - m - 12, y + 34); g.lineTo(w - m + 4, y + 68); g.lineTo(m - 4, y + 68); g.lineTo(m + 12, y + 34); g.closePath(); g.fill();
  g.strokeStyle = BRASS; g.lineWidth = 2.5; g.beginPath(); g.moveTo(m + 14, y + 7); g.lineTo(w - m - 14, y + 7); g.moveTo(m + 14, y + 61); g.lineTo(w - m - 14, y + 61); g.stroke();
  text(g, T('tag'), w / 2, y + 35, 31, { color: '#fff6e0', max: iw - 60, stroke: '#5a0a16', sw: 6 });
  // how to play: three numbered steps
  y = section(g, m, 672, iw, g => {
    y = 692; heading(g, T('how'), m + 22, y, iw - 44, ['#c8283a', '#7a1222']); y += 82;
    const step = (n, k, draw, ih) => {
      const th = para(g, T(k), m + 72, y, iw - 196, 26, { align: 'left', measure: true }), bh = Math.max(ih + 8, th + 8);
      num(g, n, m + 44, y + 20, '#c8283a'); para(g, T(k), m + 72, y, iw - 196, 26, { align: 'left' });
      draw(w - m - 60, y + bh / 2 - 2); y += bh + 14;
    };
    step(1, 's1', (cx, cy) => { pic(g, 'gnat', cx + 18, cy - 30, 40, { rot: 0.2 }); pic(g, 'shipC', cx - 6, cy + 18, 64); g.save(); g.strokeStyle = '#e0303c'; g.lineWidth = 3; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(cx + 2, cy + 2); g.lineTo(cx + 14, cy - 20); g.stroke(); g.restore(); }, 104);
    step(2, 's2', (cx, cy) => { pic(g, 'burst', cx, cy, 104); text(g, 'A', cx, cy + 2, 34, { font: FDL, weight: 400, color: '#fff', stroke: INK, sw: 8 }); }, 104);
    step(3, 's3', (cx, cy) => { pic(g, 'crew', cx, cy, 112); }, 112);
    return y + 4; });
  // controls
  y += 20; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 22; heading(g, T('ctl'), m + 22, y, iw - 44, ['#2f5ab8', '#1a2e6a']); y += 82;
    const lx = m + 100;
    pic(g, 'lever', lx, y + 72, 140);
    g.fillStyle = INK; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(lx + dx * 74, y + 62 + dy * 68); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 266, bx = m + 388;
    pic(g, 'btnA', ax, y + 56, 62); text(g, 'A', ax, y + 50, 30, { font: FDL, weight: 400, color: '#fff' });
    pic(g, 'btnB', bx, y + 56, 62); text(g, 'B', bx, y + 50, 30, { font: FDL, weight: 400, color: INK });
    text(g, T('bs'), ax, y + 104, 26, { max: 118 }); text(g, T('aim'), bx, y + 104, 26, { max: 118 });
    y += 162;
    { const th = para(g, T('mv'), 0, 0, 220, 22, { measure: true, lh: 1.1 }); para(g, T('mv'), lx + 10, y - 12, 220, 22, { lh: 1.1 }); y += th + 6; }
    // the B tip: the ship at anchor, its guns swung round behind
    { const th = para(g, T('tip'), 0, 0, iw - 196, 25, { measure: true }), nh = Math.max(130, th + 30);
      g.fillStyle = '#efe2c4'; rr(g, m + 20, y, iw - 40, nh, 12); g.fill(); g.strokeStyle = '#c8ae7a'; g.lineWidth = 2; rr(g, m + 20, y, iw - 40, nh, 12); g.stroke();
      const sx = m + 92, sy = y + nh / 2;
      g.save(); g.translate(sx, sy); g.scale(-1, 1); pic(g, 'shipC', 0, 0, 62); g.restore();
      g.save(); g.strokeStyle = '#2f5ab8'; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.arc(sx, sy, 50, -2.6, -0.6); g.stroke(); g.setLineDash([]); g.fillStyle = '#2f5ab8'; g.translate(sx + Math.cos(-0.6) * 50, sy + Math.sin(-0.6) * 50); g.rotate(0.9); g.beginPath(); g.moveTo(0, -8); g.lineTo(9, 6); g.lineTo(-9, 6); g.fill(); g.restore();
      pic(g, 'btnB', sx - 46, sy + nh / 2 - 26, 34); text(g, 'B', sx - 46, sy + nh / 2 - 30, 18, { font: FDL, weight: 400, color: INK });
      para(g, T('tip'), m + 162, y + nh / 2 - th / 2, iw - 196, 25, { align: 'left', color: '#1a2e6a' });
      y += nh + 14; }
    { const th = para(g, T('twin'), 0, 0, iw - 60, 22, { measure: true });
      para(g, T('twin'), w / 2, y, iw - 60, 22, { color: '#2f5ab8' }); y += th + 14; }
    // the rescue tip with a crewman under his parachute
    { const th = para(g, T('save'), 0, 0, iw - 170, 24, { measure: true }), nh = Math.max(120, th + 24);
      g.fillStyle = '#e2efe0'; rr(g, m + 20, y, iw - 40, nh, 12); g.fill();
      pic(g, 'chute', m + 80, y + nh / 2, nh - 10);
      para(g, T('save'), m + 138, y + nh / 2 - th / 2, iw - 170, 24, { align: 'left', color: '#1f6a3a' });
      y += nh + 18; }
    return y; });
  // footer: the price plate
  y = Math.max(y + 22, h - 124);
  g.fillStyle = INK; rr(g, m + 24, y - 4, iw - 48, 66, 33); g.fill();
  { const gr = g.createLinearGradient(0, y, 0, y + 58); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.5, '#e8b448'); gr.addColorStop(1, '#9a6418'); g.fillStyle = gr; } rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  rivet(g, m + 56, y + 29, 5); rivet(g, w - m - 56, y + 29, 5);
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 130 });
  text(g, '© 2026 CALMDUST', w / 2, y + 84, 18, { font: FDL, weight: 400, color: 'rgba(255,240,210,.6)' });
  return y + 100 - h;
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, { stops: [[0, '#120c26'], [0.2, '#3a1e5a'], [0.32, '#7a2a5a'], [0.4, '#2a1a4a'], [0.85, '#1a1232'], [1, '#3a0a1a']] });
  K().stars(g, 0, 0, w, 600, 70, 29, '#fff6d8');
  text(g, T('cast'), w / 2, 76, 50, { font: FD, weight: 400, color: '#fff6e0', stroke: RED, sw: 12, max: iw - 20 });
  // Vera Hale: her portrait against a gold sunburst, the ALBATROSS's roundel behind her shoulder
  { const cx = w / 2, cy = 300;
    K().glow(g, cx, cy, 240, 'rgba(255,170,90,.55)');
    g.save(); g.beginPath(); g.arc(cx, cy - 10, 186, 0, 7); g.clip(); K().rays(g, cx, cy - 10, 24, 260, 'rgba(255,220,140,.16)'); g.restore();
    g.strokeStyle = 'rgba(232,180,72,.7)'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy - 10, 186, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy - 10, 196, 0, 7); g.stroke();
    pic(g, 'veraB', cx + 6, cy + 22, 356, { shadow: 'rgba(0,0,0,.45)' });
    // the name plate over the bottom of the portrait
    const py = 476; g.fillStyle = INK; rr(g, m + 8, py, iw - 16, 60, 12); g.fill();
    { const gr = g.createLinearGradient(0, py, 0, py + 60); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.5, '#e8b448'); gr.addColorStop(1, '#9a6418'); g.strokeStyle = gr; g.lineWidth = 4; rr(g, m + 14, py + 6, iw - 28, 48, 9); g.stroke(); }
    rivet(g, m + 26, py + 30, 4); rivet(g, w - m - 26, py + 30, 4);
    text(g, T('capt'), w / 2, py + 31, 30, { color: '#ffd23f', max: iw - 80 });
  }
  let y = 548;
  y += para(g, (/^(ja|zh|zh-TW)$/.test(CAB.lang) ? '「' : '“') + T('captQ') + (/^(ja|zh|zh-TW)$/.test(CAB.lang) ? '」' : '”'), w / 2, y, iw - 40, 27, { color: '#ffe0d0' }) + 14;
  // the crew
  y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('crew'), m + 22, y, iw - 44, ['#2f5ab8', '#1a2e6a']); y += 74;
    const th = para(g, T('crewL'), 0, 0, iw - 210, 23, { measure: true }), bh = Math.max(130, th + 10);
    pic(g, 'crew', m + 68, y + bh / 2 - 4, 120); pic(g, 'chute', w - m - 60, y + bh / 2 - 6, 136, { rot: 0.08 });
    para(g, T('crewL'), w / 2 - 2, y + bh / 2 - th / 2, iw - 210, 23, { color: '#1a2e6a' });
    return y + bh + 10; });
  // the Black Squall: eight across two rows, the codename, what it is, the points
  y += 18; y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('foe'), m + 22, y, iw - 44, ['#3a3448', '#16121e']); y += 76;
    const X4 = i => m + 18 + (iw - 36) * (i + 0.5) / 4, cw = (iw - 36) / 4 - 4;
    const row = (L) => {
      L.forEach(([k, ih, name, kind, pts], i) => {
        const x = X4(i); pic(g, k, x, y + 44, ih);
        text(g, name, x, y + 98, 19, { font: FDL, weight: 400, color: '#7a1222', max: cw });
        text(g, T(kind), x, y + 118, 16, { color: '#5a4a62', max: cw - 2 });
        text(g, pts, x, y + 142, 20, { font: FDL, weight: 400, color: '#c8283a' });
      });
      y += 162;
    };
    row([['gnat', 46, 'GNAT', 'kGnat', '100'], ['hornet', 56, 'HORNET', 'kHornet', '200'], ['gyro', 70, 'WHIRLIGIG', 'kGyro', '300'], ['rock', 84, 'ROCKETEER', 'kRock', '250']]);
    row([['kite', 84, 'KITE MINE', 'kKite', '150'], ['flak', 56, 'FLAK GUN', 'kFlak', '400'], ['corv', 46, 'CORVETTE', 'kCorv', '1500'], ['carr', 84, 'CARRIER', 'kCarr', '800']]);
    // what the carrier drops
    g.fillStyle = '#efe2c4'; rr(g, m + 20, y - 4, iw - 40, 54, 27); g.fill();
    pic(g, 'crP', m + 56, y + 23, 38); text(g, T('dropP'), m + 82, y + 23, 22, { align: 'left', max: iw / 2 - 84, color: '#a85200' });
    pic(g, 'crR', w / 2 + 26, y + 23, 38); text(g, T('dropR'), w / 2 + 52, y + 23, 22, { align: 'left', max: iw / 2 - 74, color: '#1f6a3a' });
    return y + 66; });
  // score: the bonus rows
  y += 18; y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('sc'), m + 22, y, iw - 44, ['#e07a1a', '#9a4a10']); y += 74 + 26;   // rows are centred on y: the first one clear of the heading
    const row = (k, ih, label, pts) => {
      if (k) pic(g, k, m + 60, y, ih);
      g.font = `400 26px ${FDL}`; const pw = g.measureText(pts).width, lw = w - m - 30 - pw - 14 - (m + 102);
      const th = para(g, label, 0, 0, lw, 23, { measure: true, lh: 1.15 });
      para(g, label, m + 102, y - th / 2, lw, 23, { align: 'left', lh: 1.15 });
      text(g, pts, w - m - 30, y, 26, { font: FDL, weight: 400, align: 'right', color: '#c8283a' });
      y += Math.max(50, th + 14);
    };
    row('chute', 62, T('rescue'), '500');
    row('burst', 50, T('chain'), '×2〜×8');
    row('shipC', 30, T('clear'), '');
    text(g, 'HULL ×100  +  CREW ×1000', w / 2 + 30, y - 22, 22, { font: FDL, weight: 400, color: '#c8283a', max: iw - 100 });
    y += 16;
    g.fillStyle = '#fff0c4'; rr(g, m + 20, y, iw - 40, 52, 26); g.fill();
    text(g, T('ext'), w / 2, y + 27, 23, { color: '#a85200', max: iw - 64 });
    return y + 68; });
  // the flagship STORMCROWN at the bottom, red light under it
  // (the whole flagship, its beacon too, well inside the card: こあ2 2026-12-13「右側のインストがハミ出てます」)
  y = Math.max(y + 10, h - 282);
  { const kg = g.createRadialGradient(w / 2, y + 186, 10, w / 2, y + 186, 240); kg.addColorStop(0, 'rgba(232,52,58,.55)'); kg.addColorStop(1, 'rgba(232,52,58,0)'); g.fillStyle = kg; g.fillRect(14, y - 20, w - 28, h - y); }
  flakPuff(g, w * 0.18, y + 64, 22, 11); flakPuff(g, w * 0.84, y + 46, 18, 12);
  text(g, T('flag'), w / 2, y + 22, 24, { color: '#ffb0a0', max: iw - 40 });
  text(g, 'STORMCROWN', w / 2, y + 56, 42, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: 10, max: iw - 20 });
  para(g, T('flagQ'), w / 2, y + 84, iw - 60, 21, { color: '#ffd5d0' });
  pic(g, 'crown', w / 2 - 4, y + 190, 140, { shadow: 'rgba(0,0,0,.6)' });
  return y + 282 - h;
}
const K = () => window.BBArt || { stars() {}, glow() {}, rays() {}, vignette() {}, grain() {}, tint() {}, vgrad() {} };

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  sky(g, 0, 0, w, h, { stops: [[0, '#1a0f36'], [0.35, '#5a2060'], [0.6, '#c8406a'], [0.82, '#ff8a4a'], [1, '#ffd06a']] });
  K().stars(g, 0, 0, w, h * 0.35, 80, 5, '#fff6d8');
  sun(g, w / 2, h * 0.78, h * 0.3, { rays: w * 0.6 });
  cloudBank(g, 0, w, h * 0.86, h * 0.14, ['#6a2050', '#b8405a', '#ff8a5a'], 3);
  // the ALBATROSS on the left firing her broadside, the squadron and a corvette on the right under flak
  flakPuff(g, w * 0.83, h * 0.22, h * 0.09, 1); flakPuff(g, w * 0.7, h * 0.16, h * 0.06, 2); flakPuff(g, w * 0.95, h * 0.55, h * 0.07, 3); flakPuff(g, w * 0.32, h * 0.12, h * 0.06, 4);
  K().tint(g, CAB.img.corv, w * 0.86, h * 0.48, h * 0.38, 'rgba(40,16,50,.85)');
  pic(g, 'gnat', w * 0.78, h * 0.56, h * 0.22, { rot: -0.08 }); pic(g, 'gnat', w * 0.86, h * 0.76, h * 0.18, { rot: -0.04 }); pic(g, 'hornet', w * 0.93, h * 0.28, h * 0.26);
  tracers(g, w * 0.26, h * 0.56, -0.08, 16, w * 0.4, '#ffe46a', 4);
  pic(g, 'ship', w * 0.15, h * 0.55, h * 0.82, { shadow: 'rgba(30,0,30,.5)' });
  cloudBank(g, -40, w + 40, h * 1.02, h * 0.12, ['#3a1240', '#7a2a5a'], 8);
  const sz = logo(g, w / 2, h * 0.42, w * 0.42, h * 0.38);
  text(g, 'ARMOURED AIRSHIP SHOOTER', w / 2, h * 0.42 + sz * 1.2, h * 0.075, { font: FDL, weight: 400, color: '#ffe9a8', stroke: INK, sw: h * 0.03, ls: 5 });
  if (CAB.lang !== 'en') text(g, T('tag'), w / 2, h * 0.93, h * 0.065, { color: '#fff6e0', max: w * 0.4, stroke: 'rgba(60,10,30,.6)', sw: h * 0.02 });
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (the front edge on the right; the upper right is cut away for the screen): a war poster —
// a storm sky torn open by the sunset, the STORMCROWN looming dark in the clouds with its crown lit red, searchlights
// and flak, the ALBATROSS climbing across it guns blazing, Vera Hale's portrait below, the squadron diving in
function side(g, w, h, s, safe) {
  const B = K();
  sky(g, 0, 0, w, h, { stops: [[0, '#0a0818'], [0.2, '#24164a'], [0.36, '#6a2058'], [0.46, '#d0505a'], [0.53, '#ff9a50'], [0.6, '#5a1c48'], [0.75, '#2a1238'], [1, '#0e0a1a']] });
  B.stars(g, 0, 0, w, h * 0.3, 140, 5, '#fff6d8');
  // the sun behind the clouds, low, its rays up through the gap
  sun(g, w * 0.42, h * 0.52, w * 0.11, { rays: w * 1.1 });
  // the STORMCROWN: a dark mass in the upper sky, the crown lit, red light under it
  B.glow(g, w * 0.36, h * 0.2, w * 0.5, 'rgba(255,60,60,.25)');
  B.tint(g, CAB.img.crown, w * 0.36, h * 0.19, w * 0.5, 'rgba(18,10,30,.92)');
  { const R = rnd(13); for (let i = 0; i < 5; i++) { g.fillStyle = '#ff4a4a'; g.globalAlpha = 0.9; g.beginPath(); g.arc(w * (0.18 + i * 0.075), h * (0.1 + R() * 0.01) - [0, 0.02, 0.035, 0.02, 0][i] * h, w * 0.006, 0, 7); g.fill(); } g.globalAlpha = 1; }
  // searchlights sweeping from the flagship
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [x, a] of [[0.3, 0.9], [0.44, 1.3]]) { const gr = g.createLinearGradient(w * x, h * 0.24, w * x + Math.cos(a) * h * 0.6, h * 0.24 + Math.sin(a) * h * 0.6); gr.addColorStop(0, 'rgba(255,250,220,.35)'); gr.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w * x, h * 0.24); g.lineTo(w * x + Math.cos(a - 0.08) * h * 0.6, h * 0.24 + Math.sin(a - 0.08) * h * 0.6); g.lineTo(w * x + Math.cos(a + 0.08) * h * 0.6, h * 0.24 + Math.sin(a + 0.08) * h * 0.6); g.fill(); }
  g.restore();
  // cloud banks across the middle, lit from below
  cloudBank(g, -40, w + 40, h * 0.56, w * 0.07, ['#5a1a4a', '#a8405a', '#ff8a5a'], 21);
  cloudBank(g, -40, w + 40, h * 0.8, w * 0.09, ['#1e0c28', '#3a1640', '#6a2a5a'], 22);
  // flak everywhere, tracers
  [[0.12, 0.3, 0.05], [0.62, 0.24, 0.04], [0.8, 0.36, 0.055], [0.22, 0.46, 0.035], [0.9, 0.5, 0.04]].forEach(([x, y, r], i) => flakPuff(g, w * x, h * y, w * r, i + 30));
  tracers(g, w * 0.56, h * 0.3, -1.0, 20, h * 0.22, '#ffe46a', 9);
  // the squadron diving in from the right, Hornet over the flagship
  pic(g, 'gnat', w * 0.84, h * 0.43, w * 0.16, { rot: -0.25 }); pic(g, 'gnat', w * 0.7, h * 0.47, w * 0.11, { rot: -0.15 }); pic(g, 'hornet', w * 0.14, h * 0.4, w * 0.17, { flip: true, rot: 0.2 });
  // the ALBATROSS climbing across, guns blazing
  pic(g, 'ship', w * 0.48, h * 0.335, w * 0.44, { rot: -0.12, shadow: 'rgba(20,0,30,.55)' });
  // the title
  // (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.585, F = B.fit ? B.fit(safe, w, ly - w * 0.14, ly + w * 0.2) : { cx: w / 2, w };
  const sz = logo(g, F.cx, ly, Math.min(w * 0.88, F.w), w * 0.13);
  text(g, 'ARMOURED AIRSHIP SHOOTER', F.cx, ly + sz * 1.2, w * 0.036, { font: FDL, weight: 400, color: '#ffe9a8', stroke: INK, sw: w * 0.012, ls: 3, max: F.w * 0.9 });
  // Vera Hale below, framed by the dark clouds, a rescued crewman drifting by
  B.glow(g, w * 0.28, h * 0.84, w * 0.42, 'rgba(255,150,80,.35)');
  pic(g, 'vera', w * 0.26, h * 0.852, h * 0.28, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'chute', w * 0.72, h * 0.79, w * 0.22, { rot: 0.1 });
  pic(g, 'crew', w * 0.89, h * 0.87, w * 0.17, { flip: true });
  // a brass plate: the ship's name, riveted
  { const px = w * 0.75, py = h * 0.955, pw = w * 0.4, ph = w * 0.07;
    g.fillStyle = INK; rr(g, px - pw / 2 - 4, py - ph / 2 - 4, pw + 8, ph + 8, 10); g.fill();
    const gr = g.createLinearGradient(0, py - ph / 2, 0, py + ph / 2); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.5, '#e8b448'); gr.addColorStop(1, '#9a6418'); g.fillStyle = gr; rr(g, px - pw / 2, py - ph / 2, pw, ph, 8); g.fill();
    for (const xx of [px - pw / 2 + ph * 0.3, px + pw / 2 - ph * 0.3]) rivet(g, xx, py, ph * 0.09);
    text(g, 'H.M.A. ALBATROSS', px, py + 1, ph * 0.42, { font: FDL, weight: 400, color: INK, max: pw - ph * 0.9, ls: 2 }); }
  B.vignette(g, w, h, 0.4);
  B.grain(g, w, h, 5000, 0.06, 7);
}
function panel(g, w, h, L) {
  // a dark steel deck plate, riveted, a brass strip and hazard stripes along the front edge
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2438'); gr.addColorStop(1, '#120e1a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  { const R = rnd(5); g.save(); g.strokeStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 300; i++) { const x = R() * w, y = R() * h; g.lineWidth = 1 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + R() * 80, y + (R() - 0.5) * 4); g.stroke(); } g.restore(); }
  for (let x = 30; x < w; x += 120) { rivet(g, x, 24, 6, '#8a90a8'); rivet(g, x, h - 70, 6, '#8a90a8'); }
  g.save(); g.beginPath(); g.rect(0, h - 46, w, 46); g.clip(); g.fillStyle = '#ffc81e'; g.fillRect(0, h - 46, w, 46); g.fillStyle = INK; for (let x = -60; x < w + 60; x += 60) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 30, h - 46); g.lineTo(x + 60, h - 46); g.lineTo(x + 30, h); g.fill(); } g.restore();
  g.fillStyle = BRASS; g.fillRect(0, h - 52, w, 6);
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(232,180,72,.5)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = 'rgba(232,180,72,.75)'; g.beginPath(); g.moveTo(0, -112); g.lineTo(10, -96); g.lineTo(-10, -96); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 134, 28, { color: '#ffe9a8', max: 320 });
  const lab = (xy, s, col) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + 106, 28, { color: col, max: 220 }); };
  lab(L.a, 'A  ' + T('bs'), '#ff7a5a'); lab(L.b, 'B  ' + T('aim'), '#ffd23f');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.5, h * 0.66, w * 0.24, 62);
  pic(g, 'shipC', w * 0.31, h * 0.66, 70);
}

window.ZEP_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) {
    const fn = s === 'L' ? cardHow : cardCast; let over = 0;
    for (FS = 1; FS > 0.7; FS -= 0.05) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.restore(); over = fn(g, w, h); if (over <= 0) break; }
    if (over > 0) console.warn('zeppelin cab: card', s, 'runs over', CAB.lang, Math.round(over));
    FS = 1;
  },
  panel,
});
})();
