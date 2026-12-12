/* FIZZ FORCE — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art and
   the control panel overlay. Illustrated (art.js), set in print fonts, in the player's language: like the cards an
   arcade operator slides behind the bezel glass. app.js hands these to Cab (js/cabinet3d.js) and calls Cab.redraw()
   when the fonts and pictures have arrived or the language changes. claude/bitbox-spec.md §3.1, bitbox-fizz-spec.md. */
(function () {
'use strict';
const A = window.FIZZ_ART;
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { tag: '振って、ためて、ぶっぱなせ！', how: 'あそびかた', s1: '走る・跳ぶ・踏む\nだけで缶がしゅわっと\nFIZZがたまる！\n振ればもっと早い', s2: 'Bを押しっぱなしで\n缶を開けて噴射！\n反動で空も飛べる', s3: '炭酸を浴びた敵は\n風船に！割って\n連鎖破裂させろ！', over: '満タンからさらに振ると赤い缶！\nBで大噴火、遅れるとドカン！', ctl: 'そうさ', mv: 'いどう・左右に振る', jp: 'ジャンプ', jet: '空中でも\n缶は振れる', sh: 'ショット', pop: '押しっぱなし\n＝噴射', rush: '↓＋B長押し　下に噴射して飛ぶ', aim: '↑＋B　上へ撃つ・上へ噴射', drop: '↓＋A　足場から下りる', cast: 'キャラクター', pip: 'ピップ', pipL: '町に残った最後の1本を\n持っている少年', bots: 'フラットボット', d1: '歩いてくる', d2: '跳びかかる', d3: '急降下する', d4: '目が光ったら\n撃ってくる', d5: '正面は盾！\n上か後ろ\nから炭酸！', bosses: 'ボス', sc: '得点表', cap: 'キャップ', gold: '金のキャップ', can: '缶　FIZZ 1段', chain: '風船はまわりも巻きこんで割れる！連鎖で', ext: '30000点で1UP\n以後50000点ごと', baron: 'バロン・フラット', baronQ: '泡など、\nぜんぶ抜いて\nくれるわ！', play: '1プレイ' },
  en: { tag: 'Shake it. Fill it. Blow them away!', how: 'HOW TO PLAY', s1: 'Run, jump and stomp: the can fizzes up by itself! Waggle the lever to fill it faster.', s2: 'Hold B to open the can and spray! The recoil even lets you fly!', s3: 'Fizzed Flatbots turn into balloons. Pop them in chains!', over: 'Shake past full for a HOT CAN! B = GEYSER. Too late and it goes BOOM!', ctl: 'CONTROLS', mv: 'Move · waggle to shake', jp: 'Jump', jet: 'Shake in the air too', sh: 'Shot', pop: 'Hold: SPRAY', rush: '↓ + hold B: spray down and fly', aim: '↑ + B: shoot or spray up', drop: '↓ + A: drop down', cast: 'CHARACTERS', pip: 'Pip', pipL: 'The kid with the last can of fizz in town', bots: 'FLATBOTS', d1: 'Walks into you', d2: 'Jumps at you', d3: 'Swoops down', d4: 'Fires when its eye glows', d5: 'Shield in front! Fizz it from above or behind', bosses: 'BOSSES', sc: 'SCORE', cap: 'Bottle cap', gold: 'Gold cap', can: 'Can: +1 FIZZ', chain: 'Balloons pop their neighbours! Chains:', ext: 'Extra life at 30000, then every 50000', baron: 'Baron Flat', baronQ: 'Bubbles are a nuisance. Flatten them all!', play: '1 PLAY' },
  zh: { tag: '摇一摇，攒满气，一口气轰飞！', how: '玩法', s1: '奔跑、跳跃、踩踏，罐子就会自己冒泡积攒FIZZ！左右摇杆攒得更快。', s2: '按住B打开罐子喷射！反冲还能让你飞起来！', s3: '被汽水喷到的敌人会变成气球，戳破它们连锁爆裂！', over: '满格后继续摇就是红色热罐！B＝大喷发，太晚就会爆炸！', ctl: '操作', mv: '移动・左右摇', jp: '跳跃', jet: '空中也能摇罐子', sh: '射击', pop: '按住：喷射', rush: '↓＋按住B　向下喷射飞上天', aim: '↑＋B　向上射击・喷射', drop: '↓＋A　从踏板下来', cast: '角色', pip: '皮普', pipL: '拿着镇上最后一罐汽水的少年', bots: '扁平机器人', d1: '走过来撞你', d2: '扑跳过来', d3: '俯冲下来', d4: '眼睛一亮就开火', d5: '正面有盾！从上方或背后喷汽水', bosses: '头目', sc: '得分表', cap: '瓶盖', gold: '金瓶盖', can: '罐子：FIZZ +1格', chain: '气球会连带周围一起爆！连锁时', ext: '30000分奖命，之后每50000分', baron: '扁平男爵', baronQ: '气泡真碍事，全部放掉！', play: '1局' },
  'zh-TW': { tag: '搖一搖，攢滿氣，一口氣轟飛！', how: '玩法', s1: '奔跑、跳躍、踩踏，罐子就會自己冒泡累積FIZZ！左右搖桿攢得更快。', s2: '按住B打開罐子噴射！反衝還能讓你飛起來！', s3: '被汽水噴到的敵人會變成氣球，戳破它們連鎖爆裂！', over: '滿格後繼續搖就是紅色熱罐！B＝大噴發，太晚就會爆炸！', ctl: '操作', mv: '移動・左右搖', jp: '跳躍', jet: '空中也能搖罐子', sh: '射擊', pop: '按住：噴射', rush: '↓＋按住B　向下噴射飛上天', aim: '↑＋B　向上射擊・噴射', drop: '↓＋A　從踏板下來', cast: '角色', pip: '皮普', pipL: '拿著鎮上最後一罐汽水的少年', bots: '扁平機器人', d1: '走過來撞你', d2: '撲跳過來', d3: '俯衝下來', d4: '眼睛一亮就開火', d5: '正面有盾！從上方或背後噴汽水', bosses: '頭目', sc: '得分表', cap: '瓶蓋', gold: '金瓶蓋', can: '罐子：FIZZ +1格', chain: '氣球會連帶周圍一起爆！連鎖時', ext: '30000分獎命，之後每50000分', baron: '扁平男爵', baronQ: '氣泡真礙事，全部放掉！', play: '1局' },
  ko: { tag: '흔들고, 모으고, 날려 버려!', how: '플레이 방법', s1: '달리고 뛰고 밟기만 해도 캔에 FIZZ가 찬다! 레버를 흔들면 더 빨리!', s2: 'B를 누르고 있으면 캔을 따서 분사! 반동으로 날 수도 있다!', s3: '탄산을 맞은 적은 풍선이 된다. 터뜨려서 연쇄 폭발!', over: '가득 찬 뒤에도 흔들면 빨간 캔! B = 대분출, 늦으면 펑!', ctl: '조작', mv: '이동・좌우로 흔들기', jp: '점프', jet: '공중에서도 흔들 수 있다', sh: '샷', pop: '누르고 있기: 분사', rush: '↓＋B 누르기: 아래로 분사해 날기', aim: '↑＋B: 위로 쏘기・분사', drop: '↓＋A: 발판에서 내려가기', cast: '캐릭터', pip: '핍', pipL: '마을에 남은 마지막 캔을 가진 소년', bots: '플랫봇', d1: '걸어와서 부딪친다', d2: '덮쳐 온다', d3: '급강하한다', d4: '눈이 빛나면 쏜다', d5: '정면은 방패! 위나 뒤에서 탄산을', bosses: '보스', sc: '점수표', cap: '병뚜껑', gold: '금 병뚜껑', can: '캔: FIZZ +1칸', chain: '풍선은 주변까지 함께 터진다! 연쇄로', ext: '30000점에 1UP, 이후 50000점마다', baron: '바론 플랫', baronQ: '거품 따위, 전부 빼 주마!', play: '1플레이' },
  es: { tag: '¡Agítala, cárgala y revienta a todos!', how: 'CÓMO JUGAR', s1: '¡Corre, salta y pisa: la lata se llena de FIZZ sola! Agita la palanca para llenarla antes.', s2: '¡Mantén B para abrir la lata y rociar! ¡El retroceso hasta te hace volar!', s3: 'Los Flatbots rociados se vuelven globos. ¡Revientalos en cadena!', over: '¡Sigue agitando con el FIZZ lleno: LATA AL ROJO! B = GÉISER. ¡Si tardas, BUM!', ctl: 'CONTROLES', mv: 'Mover · agitar', jp: 'Saltar', jet: 'También se agita en el aire', sh: 'Disparo', pop: 'Mantén: ROCIAR', rush: '↓ + mantén B: rocía abajo y vuela', aim: '↑ + B: dispara o rocía arriba', drop: '↓ + A: bajar de la pasarela', cast: 'PERSONAJES', pip: 'Pip', pipL: 'El chico con la última lata con gas del pueblo', bots: 'FLATBOTS', d1: 'Camina hacia ti', d2: 'Salta sobre ti', d3: 'Se lanza en picado', d4: 'Dispara cuando brilla su ojo', d5: '¡Escudo al frente! Rocíalo desde arriba o por detrás', bosses: 'JEFES', sc: 'PUNTOS', cap: 'Chapa', gold: 'Chapa de oro', can: 'Lata: +1 FIZZ', chain: '¡Los globos revientan a sus vecinos! En cadena:', ext: 'Vida extra a 30000 y cada 50000', baron: 'Barón Flat', baronQ: 'Las burbujas molestan. ¡A desinflarlo todo!', play: '1 PARTIDA' },
  fr: { tag: 'Secoue, charge et fais tout sauter !', how: 'COMMENT JOUER', s1: 'Cours, saute, écrase : la canette se remplit de FIZZ toute seule ! Secoue le levier pour aller plus vite.', s2: 'Maintiens B pour ouvrir la canette et asperger ! Le recul te fait même voler !', s3: 'Les Flatbots aspergés deviennent des ballons. Fais-les éclater en chaîne !', over: 'Secoue encore une fois plein : CANETTE BRÛLANTE ! B = GEYSER. Trop tard : BOUM !', ctl: 'COMMANDES', mv: 'Bouger · secouer', jp: 'Sauter', jet: 'On secoue aussi en l’air', sh: 'Tir', pop: 'Maintenir : ASPERGER', rush: '↓ + B maintenu : asperger vers le bas et voler', aim: '↑ + B : tirer ou asperger vers le haut', drop: '↓ + A : descendre de la passerelle', cast: 'PERSONNAGES', pip: 'Pip', pipL: 'Le gamin qui a la dernière canette pétillante de la ville', bots: 'FLATBOTS', d1: 'Fonce sur toi', d2: 'Te saute dessus', d3: 'Pique vers le bas', d4: 'Tire quand son œil s’allume', d5: 'Bouclier devant ! Asperge-le d’en haut ou de dos', bosses: 'BOSS', sc: 'POINTS', cap: 'Capsule', gold: 'Capsule d’or', can: 'Canette : +1 FIZZ', chain: 'Un ballon fait éclater ses voisins ! En chaîne :', ext: 'Vie en plus à 30000, puis tous les 50000', baron: 'Baron Flat', baronQ: 'Les bulles, quelle plaie. Tout à plat !', play: '1 PARTIE' },
  pt: { tag: 'Agite, carregue e mande todos pelos ares!', how: 'COMO JOGAR', s1: 'Corra, pule e pise: a lata enche de FIZZ sozinha! Balance a alavanca para encher mais rápido.', s2: 'Segure B para abrir a lata e borrifar! O recuo até faz você voar!', s3: 'Flatbots borrifados viram balões. Estoure-os em cadeia!', over: 'Agite com o FIZZ cheio: LATA QUENTE! B = GÊISER. Se demorar, BUM!', ctl: 'CONTROLES', mv: 'Mover · agitar', jp: 'Pular', jet: 'Dá para agitar no ar também', sh: 'Tiro', pop: 'Segure: BORRIFAR', rush: '↓ + segure B: borrife para baixo e voe', aim: '↑ + B: atire ou borrife para cima', drop: '↓ + A: descer da passarela', cast: 'PERSONAGENS', pip: 'Pip', pipL: 'O garoto com a última lata com gás da cidade', bots: 'FLATBOTS', d1: 'Anda até você', d2: 'Pula em você', d3: 'Mergulha', d4: 'Atira quando o olho brilha', d5: 'Escudo na frente! Borrife de cima ou por trás', bosses: 'CHEFES', sc: 'PONTOS', cap: 'Tampinha', gold: 'Tampinha de ouro', can: 'Lata: +1 FIZZ', chain: 'Balões estouram os vizinhos! Em cadeia:', ext: 'Vida extra em 30000 e a cada 50000', baron: 'Barão Flat', baronQ: 'Bolhas são um incômodo. Achatem tudo!', play: '1 JOGO' },
  de: { tag: 'Schütteln, aufladen, alles wegpusten!', how: 'SPIELANLEITUNG', s1: 'Laufen, springen, draufhüpfen: Die Dose füllt sich von selbst mit FIZZ! Hebel rütteln geht schneller.', s2: 'Halte B: Dose auf und sprühen! Der Rückstoß lässt dich sogar fliegen!', s3: 'Besprühte Flatbots werden zu Ballons. Lass sie in Ketten platzen!', over: 'Voll und weiter schütteln: HEISSE DOSE! B = GEYSIR. Zu spät: BUMM!', ctl: 'STEUERUNG', mv: 'Laufen · rütteln', jp: 'Springen', jet: 'Auch in der Luft schütteln', sh: 'Schuss', pop: 'Halten: SPRÜHEN', rush: '↓ + B halten: nach unten sprühen und fliegen', aim: '↑ + B: nach oben schießen oder sprühen', drop: '↓ + A: vom Steg runter', cast: 'FIGUREN', pip: 'Pip', pipL: 'Der Junge mit der letzten sprudelnden Dose der Stadt', bots: 'FLATBOTS', d1: 'Läuft dich um', d2: 'Springt dich an', d3: 'Stürzt herab', d4: 'Schießt, wenn sein Auge glüht', d5: 'Schild vorne! Von oben oder hinten besprühen', bosses: 'BOSSE', sc: 'PUNKTE', cap: 'Kronkorken', gold: 'Goldkorken', can: 'Dose: +1 FIZZ', chain: 'Ballons reißen ihre Nachbarn mit! In Kette:', ext: 'Extraleben bei 30000, dann alle 50000', baron: 'Baron Flat', baronQ: 'Blasen sind lästig. Alles platt machen!', play: '1 SPIEL' },
  ru: { tag: 'Тряси, копи и сноси всех!', how: 'КАК ИГРАТЬ', s1: 'Беги, прыгай, топчи — банка сама копит FIZZ! Качай рычаг, чтобы быстрее.', s2: 'Держи B — банка открыта, брызгай! Отдача даже поднимает в воздух!', s3: 'Облитые флэтботы становятся шариками. Лопай их цепочкой!', over: 'Тряси дальше при полном FIZZ: ГОРЯЧАЯ БАНКА! B = ГЕЙЗЕР. Опоздаешь — БАХ!', ctl: 'УПРАВЛЕНИЕ', mv: 'Ходьба · трясти', jp: 'Прыжок', jet: 'Трясти можно и в воздухе', sh: 'Выстрел', pop: 'Держать: СТРУЯ', rush: '↓ + держать B: струя вниз — полёт', aim: '↑ + B: выстрел или струя вверх', drop: '↓ + A: спрыгнуть с мостика', cast: 'ПЕРСОНАЖИ', pip: 'Пип', pipL: 'Мальчишка с последней банкой газировки в городе', bots: 'ФЛЭТБОТЫ', d1: 'Идёт на тебя', d2: 'Прыгает на тебя', d3: 'Пикирует', d4: 'Стреляет, когда горит глаз', d5: 'Спереди щит! Облей сверху или со спины', bosses: 'БОССЫ', sc: 'ОЧКИ', cap: 'Крышка', gold: 'Золотая крышка', can: 'Банка: +1 FIZZ', chain: 'Шарик лопает соседей! Цепочкой:', ext: 'Жизнь за 30000, потом каждые 50000', baron: 'Барон Флэт', baronQ: 'Пузыри — сплошная морока. Выпустить всё!', play: '1 ИГРА' },
  tr: { tag: 'Salla, doldur, hepsini uçur!', how: 'NASIL OYNANIR', s1: 'Koş, zıpla, ez: kutu kendiliğinden FIZZ dolar! Kolu sallarsan daha hızlı.', s2: 'B’yi basılı tut: kutuyu aç ve püskürt! Geri tepmeyle uçabilirsin bile!', s3: 'Püskürtülen Flatbot’lar balon olur. Zincirleme patlat!', over: 'Doluyken sallamaya devam: KIZGIN KUTU! B = GAYZER. Geç kalırsan BUM!', ctl: 'KONTROLLER', mv: 'Yürü · salla', jp: 'Zıpla', jet: 'Havada da sallanır', sh: 'Atış', pop: 'Basılı tut: PÜSKÜRT', rush: '↓ + B basılı: aşağı püskürt ve uç', aim: '↑ + B: yukarı ateş veya püskürt', drop: '↓ + A: platformdan in', cast: 'KARAKTERLER', pip: 'Pip', pipL: 'Kasabadaki son gazlı kutu elinde olan çocuk', bots: 'FLATBOTLAR', d1: 'Üstüne yürür', d2: 'Üstüne atlar', d3: 'Dalış yapar', d4: 'Gözü parlayınca ateş eder', d5: 'Önü kalkanlı! Üstten ya da arkadan püskürt', bosses: 'PATRONLAR', sc: 'PUANLAR', cap: 'Kapak', gold: 'Altın kapak', can: 'Kutu: +1 FIZZ', chain: 'Balonlar komşularını da patlatır! Zincir:', ext: '30000’de ekstra can, sonra her 50000', baron: 'Baron Flat', baronQ: 'Kabarcıklar baş belası. Hepsini söndürün!', play: '1 OYUN' },
  id: { tag: 'Kocok, isi, hajar semuanya!', how: 'CARA MAIN', s1: 'Lari, lompat, injak: kaleng terisi FIZZ sendiri! Goyang tuas agar lebih cepat.', s2: 'Tahan B untuk membuka kaleng dan menyemprot! Hentakannya bahkan bikin terbang!', s3: 'Flatbot yang tersemprot jadi balon. Letuskan berantai!', over: 'Terus kocok saat penuh: KALENG PANAS! B = GEISER. Terlambat: BUM!', ctl: 'KONTROL', mv: 'Gerak · kocok', jp: 'Lompat', jet: 'Bisa dikocok di udara juga', sh: 'Tembak', pop: 'Tahan: SEMPROT', rush: '↓ + tahan B: semprot ke bawah dan terbang', aim: '↑ + B: tembak atau semprot ke atas', drop: '↓ + A: turun dari titian', cast: 'KARAKTER', pip: 'Pip', pipL: 'Anak yang memegang kaleng soda terakhir di kota', bots: 'FLATBOT', d1: 'Berjalan menabrakmu', d2: 'Melompat ke arahmu', d3: 'Menukik', d4: 'Menembak saat matanya menyala', d5: 'Perisai di depan! Semprot dari atas atau belakang', bosses: 'BOS', sc: 'SKOR', cap: 'Tutup botol', gold: 'Tutup emas', can: 'Kaleng: +1 FIZZ', chain: 'Balon ikut meletuskan tetangganya! Berantai:', ext: 'Nyawa ekstra di 30000, lalu tiap 50000', baron: 'Baron Flat', baronQ: 'Gelembung itu mengganggu. Kempeskan semuanya!', play: '1 MAIN' },
  hi: { tag: 'हिलाओ, भरो, सबको उड़ा दो!', how: 'कैसे खेलें', s1: 'दौड़ो, कूदो, कुचलो: कैन अपने-आप FIZZ से भरता है! लीवर हिलाओ तो और जल्दी।', s2: 'B दबाए रखो: कैन खोलकर फुहार! झटके से उड़ भी सकते हो!', s3: 'फुहार लगे फ़्लैटबॉट गुब्बारे बनते हैं। एक के बाद एक फोड़ो!', over: 'भरने के बाद भी हिलाओ: गरम कैन! B = गीज़र। देर की तो धड़ाम!', ctl: 'नियंत्रण', mv: 'चलना · हिलाना', jp: 'कूद', jet: 'हवा में भी हिला सकते हो', sh: 'शॉट', pop: 'दबाए रखो: फुहार', rush: '↓ + B दबाए रखो: नीचे फुहार, ऊपर उड़ान', aim: '↑ + B: ऊपर गोली या फुहार', drop: '↓ + A: पुल से नीचे उतरो', cast: 'किरदार', pip: 'पिप', pipL: 'शहर के आख़िरी सोडा कैन वाला लड़का', bots: 'फ़्लैटबॉट', d1: 'चलकर टकराता है', d2: 'तुम पर कूदता है', d3: 'झपट्टा मारता है', d4: 'आँख चमके तो गोली चलाता है', d5: 'आगे ढाल! ऊपर या पीछे से फुहार मारो', bosses: 'बॉस', sc: 'अंक', cap: 'ढक्कन', gold: 'सुनहरा ढक्कन', can: 'कैन: +1 FIZZ', chain: 'गुब्बारे पड़ोसियों को भी फोड़ते हैं! सिलसिले में:', ext: '30000 पर एक जान, फिर हर 50000 पर', baron: 'बैरन फ़्लैट', baronQ: 'बुलबुले बड़े झंझट हैं। सब निकाल दो!', play: '1 खेल' },
  ar: { tag: 'رجّها، املأها، واطِح بهم جميعًا!', how: 'طريقة اللعب', s1: 'اركض واقفز ودُس: العلبة تمتلئ بـ FIZZ وحدها! هزّ الذراع لتمتلئ أسرع.', s2: 'اضغط B مطولًا لتفتح العلبة وترُشّ! والارتداد يجعلك تطير!', s3: 'الفلات بوت المرشوش يصير بالونًا. فجّرها بالتسلسل!', over: 'واصل الرجّ بعد الامتلاء: علبة ساخنة! B = نافورة. وإن تأخرت: بوم!', ctl: 'التحكم', mv: 'تحرّك · رجّ', jp: 'قفز', jet: 'يمكن الرجّ في الهواء أيضًا', sh: 'إطلاق', pop: 'اضغط مطولًا: رشّ', rush: '↓ + اضغط B مطولًا: رُشّ للأسفل وطِر', aim: '↑ + B: أطلق أو رُشّ للأعلى', drop: '↓ + A: انزل عن الممر', cast: 'الشخصيات', pip: 'بيب', pipL: 'الفتى الذي يحمل آخر علبة صودا في المدينة', bots: 'فلات بوت', d1: 'يمشي نحوك', d2: 'يقفز عليك', d3: 'ينقضّ من الأعلى', d4: 'يطلق حين تضيء عينه', d5: 'درع في الأمام! رُشّه من الأعلى أو من الخلف', bosses: 'الزعماء', sc: 'النقاط', cap: 'غطاء', gold: 'غطاء ذهبي', can: 'علبة: +1 FIZZ', chain: 'البالون يفجّر جيرانه! بالتسلسل:', ext: 'حياة عند 30000 ثم كل 50000', baron: 'البارون فلات', baronQ: 'الفقاعات مزعجة. فرّغوها كلها!', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py fizz); Chinese, Korean, Hindi and Arabic are
// set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'FZ Dela', " + SYS, FB = "'FZ Round', " + SYS;
const FDL = "'FZ Dela', sans-serif";   // the logo and numbers: always the print face (Latin only)
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['FZ Dela', 'cabfont-dela.woff2', '400'], ['FZ Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=3)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { pipS: A.pip('shake'), pipJ: A.pip('jet'), can: A.can(), canH: A.can(true), plonk: A.plonk(), boing: A.boing(), whirr: A.whirr(), spout: A.spout(), bulk: A.bulk(),
    vendo: A.vendo(), chiller: A.chiller(), grinder: A.grinder(), baron: A.baron(), cap: A.cap(), gold: A.gold(), heart: A.heart(), spray: A.spray(), balloon: A.balloon(),
    lever: A.lever(), btnA: A.button('#ffc81e', '#c99a00'), btnB: A.button('#22b8e8', '#127e98') };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1e1430';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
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
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); }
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
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
// rising bubbles (the town's fizz) scattered over a band
function bubbles(g, x, y, w, h, n, seed, a = 1) {
  let sd = seed; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const r = 2 + rnd() * rnd() * 16, cx = x + rnd() * w, cy = y + rnd() * h;
    g.globalAlpha = a * (0.25 + rnd() * 0.55);
    g.strokeStyle = '#9ff0ff'; g.lineWidth = Math.max(1.2, r * 0.18); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    g.fillStyle = 'rgba(126,232,255,.18)'; g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - r * 0.35, cy - r * 0.35, Math.max(0.8, r * 0.22), 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
function rays(g, cx, cy, n, len, col, a) {
  g.save(); g.globalAlpha = a; g.fillStyle = col;
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(t) * len, cy + Math.sin(t) * len); g.lineTo(cx + Math.cos(t + Math.PI / n) * len, cy + Math.sin(t + Math.PI / n) * len); g.fill(); }
  g.restore();
}
// the game's logo as printed: a fat, bouncing FIZZ (lime-to-mint soda, white rim, ink outline, gloss, bubbles fizzing
// off the last Z), and FORCE in gold on a red ribbon under it. Returns the letter size.
function logo(g, cx, cy, maxW, size) {
  const ch = ['F', 'I', 'Z', 'Z'], n = 4, SC = [1.08, 0.9, 1.02, 1.14], RO = [-0.14, 0.08, -0.05, 0.13], DY = [0.04, -0.1, 0.03, -0.08];
  const lay = sz => { g.font = `400 ${sz}px ${FDL}`; const ws = ch.map((c, i) => g.measureText(c).width * SC[i]); const ov = -sz * 0.03; return { ws, W: ws.reduce((a, b) => a + b, 0) - ov * (n - 1), ov }; };
  let sz = size, L = lay(sz); while (L.W > maxW * 0.92 && sz > 10) { sz -= 2; L = lay(sz); }
  g.save(); g.translate(cx, cy - sz * 0.22); g.rotate(-0.05); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const at = []; let x = -L.W / 2; ch.forEach((c, i) => { at.push([x + L.ws[i] / 2, DY[i] * sz, RO[i], SC[i]]); x += L.ws[i] - L.ov; });
  const each = f => ch.forEach((c, i) => { const [px, py, r, k] = at[i]; g.save(); g.translate(px, py); g.rotate(r); g.font = `400 ${sz * k}px ${FDL}`; f(c, sz * k, i); g.restore(); });
  // bubbles fizzing up off the last Z (behind the letters)
  { const [px, py] = at[n - 1]; [[0.3, -0.62, 0.12], [0.55, -0.82, 0.08], [0.18, -0.95, 0.06], [0.62, -0.5, 0.05], [0.42, -1.12, 0.05]].forEach(([dx, dy, r]) => {
    const bx = px + dx * sz, by = py + dy * sz, R = r * sz; g.fillStyle = INK; g.beginPath(); g.arc(bx, by, R + sz * 0.025, 0, 7); g.fill(); g.fillStyle = '#9ff0ff'; g.beginPath(); g.arc(bx, by, R, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx - R * 0.35, by - R * 0.35, R * 0.3, 0, 7); g.fill(); }); }
  g.save(); g.translate(sz * 0.03, sz * 0.1); each((c, s) => { g.strokeStyle = INK; g.lineWidth = s * 0.34; g.strokeText(c, 0, 0); g.fillStyle = INK; g.fillText(c, 0, 0); }); g.restore();
  each((c, s) => { g.strokeStyle = INK; g.lineWidth = s * 0.34; g.strokeText(c, 0, 0); });
  each((c, s) => { g.strokeStyle = '#fff'; g.lineWidth = s * 0.19; g.strokeText(c, 0, 0); });
  each((c, s) => { const gr = g.createLinearGradient(0, -s / 2, 0, s / 2); gr.addColorStop(0, '#f2ff9a'); gr.addColorStop(0.45, '#6ef0a8'); gr.addColorStop(1, '#14a873'); g.fillStyle = gr; g.fillText(c, 0, 0); });
  // tiny bubbles inside the letters, then a gloss band on the top half
  const t = document.createElement('canvas'), m = Math.ceil(L.W + sz * 2), mh = Math.ceil(sz * 2.4); t.width = m; t.height = mh; const q = t.getContext('2d');
  q.translate(m / 2, mh / 2); q.textAlign = 'center'; q.textBaseline = 'middle';
  ch.forEach((c, i) => { const [px, py, r, k] = at[i]; q.save(); q.translate(px, py); q.rotate(r); q.font = `400 ${sz * k}px ${FDL}`; q.fillStyle = '#fff'; q.fillText(c, 0, 0);
    q.globalCompositeOperation = 'destination-out'; q.fillRect(-sz, -sz * k * 0.06, sz * 2, sz * 2); q.globalCompositeOperation = 'source-over'; q.restore(); });
  g.globalAlpha = 0.42; g.drawImage(t, -m / 2, -mh / 2); g.globalAlpha = 1;
  q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, m, mh); q.translate(m / 2, mh / 2);
  ch.forEach((c, i) => { const [px, py, r, k] = at[i]; q.save(); q.translate(px, py); q.rotate(r); q.font = `400 ${sz * k}px ${FDL}`; q.fillStyle = '#fff'; q.fillText(c, 0, 0); q.restore(); });
  q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(255,255,255,.75)';
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  q.beginPath(); for (let i = 0; i < 40; i++) { const bx = -L.W / 2 + rnd() * L.W, by = sz * (0.05 + rnd() * 0.4), r = sz * (0.015 + rnd() * 0.03); q.moveTo(bx + r, by); q.arc(bx, by, r, 0, 7); } q.fill();
  g.drawImage(t, -m / 2, -mh / 2);
  g.restore();
  // FORCE on a red ribbon
  const fs = sz * 0.4, rw = Math.min(maxW, L.W * 0.98), ry = cy + sz * 0.5;
  g.save(); g.translate(cx, ry); g.rotate(-0.05); g.lineJoin = 'round';
  const band = (dx, dy) => { g.beginPath(); g.moveTo(-rw / 2 + dx, -fs * 0.62 + dy); g.lineTo(rw / 2 + dx, -fs * 0.62 + dy); g.lineTo(rw / 2 - fs * 0.32 + dx, dy); g.lineTo(rw / 2 + dx, fs * 0.62 + dy); g.lineTo(-rw / 2 + dx, fs * 0.62 + dy); g.lineTo(-rw / 2 + fs * 0.32 + dx, dy); g.closePath(); };
  band(sz * 0.03, sz * 0.07); g.fillStyle = INK; g.fill();
  band(0, 0); g.fillStyle = '#e8344e'; g.fill(); g.lineWidth = fs * 0.12; g.strokeStyle = INK; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-rw / 2 + fs * 0.3, -fs * 0.5, rw - fs * 0.6, fs * 0.18);
  g.font = `400 ${fs}px ${FDL}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (g.letterSpacing !== undefined) g.letterSpacing = (fs * 0.35) + 'px';
  g.strokeStyle = INK; g.lineWidth = fs * 0.26; g.strokeText('FORCE', fs * 0.17, fs * 0.04);
  const gr = g.createLinearGradient(0, -fs / 2, 0, fs / 2); gr.addColorStop(0, '#fff6b0'); gr.addColorStop(0.5, '#ffd23f'); gr.addColorStop(1, '#f29b1d'); g.fillStyle = gr; g.fillText('FORCE', fs * 0.17, fs * 0.04);
  // stars at the ribbon's ends
  for (const sx of [-rw / 2 + fs * 0.75, rw / 2 - fs * 0.75]) { g.save(); g.translate(sx, 0); g.fillStyle = '#fff6c8'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? fs * 0.12 : fs * 0.28, a = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore(); }
  g.restore();
  return sz;
}
const LOGO_H = 1.25;   // logo height / letter size (FIZZ + ribbon)
function heading(g, s, x, y, w, col) {
  const h = 62; g.fillStyle = col; rr(g, x, y, w, h, 14); g.fill();
  g.fillStyle = 'rgba(255,255,255,.2)'; rr(g, x + 5, y + 5, w - 10, h / 2 - 5, 10); g.fill();
  text(g, s, x + w / 2, y + h / 2 + 2, 38, { font: FD, weight: 400, color: '#fff', max: w - 28, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); text(g, String(n), x, y + 1, 28, { font: FDL, weight: 400, color: '#fff' }); };

/* ---------------- the cards ---------------- */
// the backdrop: the night factory district, purple into deep teal, bubbles drifting up
function night(g, w, y0, y1, seed) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#1b0f42'); gr.addColorStop(0.5, '#2a1a66'); gr.addColorStop(1, '#0c2a44'); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0);
  bubbles(g, 0, y0, w, y1 - y0, 70, seed);
}
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#fffaf0'; rr(g, x, y, w, h, 20); g.fill(); g.restore();
  g.strokeStyle = '#d7ecd9'; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 14); g.stroke();
}
// a paper panel sized to what is printed on it: draw the content on a sheet first, then the paper, then the sheet
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // the printed border with corner studs: mint and gold
  g.strokeStyle = '#45d6a0'; g.lineWidth = 7; rr(g, 9, 9, w - 18, h - 18, 24); g.stroke();
  g.strokeStyle = 'rgba(255,210,63,.55)'; g.lineWidth = 2; rr(g, 19, 19, w - 38, h - 38, 18); g.stroke();
}
// the FIZZ gauge as on screen: four segments, the first three full
function gauge(g, x, y, w, h) {
  const sw = (w - 3 * 6) / 4;
  text(g, 'FIZZ', x - 8, y + h / 2 + 1, h * 0.9, { font: FDL, weight: 400, color: '#14a873', align: 'right' });
  for (let i = 0; i < 4; i++) {
    const sx = x + i * (sw + 6); g.fillStyle = INK; rr(g, sx, y, sw, h, 5); g.fill();
    const k = i < 2 ? 1 : i === 2 ? 0.55 : 0; if (k) { g.fillStyle = i < 2 ? '#45d6a0' : '#2f8a3a'; rr(g, sx + 3, y + 3, (sw - 6) * k, h - 6, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(sx + 5, y + 4, (sw - 10) * k, 3); }
  }
}
// k < 1: the long languages squeeze the type (and Pip) until everything fits above the price plate
function cardHow(g, w, h, k = 1) {
  const m = 26, iw = w - m * 2, up = (1 - k) * 520;
  night(g, w, 0, h, 11); frame(g, w, h);
  // logo, Pip rocketing up on the can, a burst behind him
  const lz = logo(g, w / 2, 132, iw - 40, 100);
  text(g, 'SHAKE IT, PIP!', w / 2, 132 + lz * 1.02, 24, { font: FDL, weight: 400, color: '#ffd23f', ls: 3, max: iw });
  rays(g, w / 2, 420 - up / 2, 22, 260, '#7ee8ff', 0.1);
  { const gl = g.createRadialGradient(w / 2, 420, 10, w / 2, 420, 200); gl.addColorStop(0, 'rgba(126,232,255,.35)'); gl.addColorStop(1, 'rgba(126,232,255,0)'); g.fillStyle = gl; g.fillRect(0, 220, w, 400); }
  pic(g, 'pipJ', w / 2 + 4, 444 - up / 2, 390 - up * 0.75, { shadow: 'rgba(0,0,0,.35)' });
  pic(g, 'plonk', 82, 566 - up, 74, { rot: 0.25 }); pic(g, 'cap', w - 80, 300, 54, { rot: 0.3 });
  // the catch line on a ribbon
  let y = 648 - up;
  g.fillStyle = '#e8344e'; g.beginPath(); g.moveTo(m - 6, y); g.lineTo(w - m + 6, y); g.lineTo(w - m - 8, y + 34); g.lineTo(w - m + 6, y + 68); g.lineTo(m - 6, y + 68); g.lineTo(m + 8, y + 34); g.closePath(); g.fill();
  text(g, T('tag'), w / 2, y + 35, 30, { color: '#fff', max: iw - 50, stroke: '#8a1028', sw: 6 });
  // how to play: three numbered steps, the gauge and the over-shake warning
  y = section(g, m, 738 - up, iw, g => {
    y = 758 - up; heading(g, T('how'), m + 18, y, iw - 36, '#14a873'); y += 86;
    const K = k, step = (n, k, img, ih) => {
      const th = para(g, T(k), m + 70, y, iw - 196, 29 * K, { align: 'left', measure: true });
      const bh = Math.max(ih + 6, th + 8);
      num(g, n, m + 44, y + 20, '#14a873'); para(g, T(k), m + 70, y, iw - 196, 29 * K, { align: 'left' });
      pic(g, img, w - m - 70, y + bh / 2 - 4, ih);
      y += bh + 16;
    };
    step(1, 's1', 'pipS', 150 * k);
    gauge(g, m + 130, y, iw - 170, 26); y += 46;
    const oh = para(g, T('over'), 0, 0, iw - 120, 24 * k, { measure: true }) + 24;
    g.fillStyle = '#ffe6eb'; rr(g, m + 18, y, iw - 36, oh, 16); g.fill();
    pic(g, 'canH', m + 50, y + oh / 2, Math.min(60, oh - 8), { rot: 0.3 });
    para(g, T('over'), m + 86, y + 12, iw - 120, 24 * k, { align: 'left', color: '#d81b52' }); y += oh + 22;
    step(2, 's2', 'spray', 120 * k); step(3, 's3', 'balloon', 118 * k);
    return y; });
  // controls
  y += 20;
  y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('ctl'), m + 18, y, iw - 36, '#2f6fd8'); y += 84;
    const lx = m + 100;
    pic(g, 'lever', lx, y + 72, 140);
    // the waggle: two fat arrows left and right
    g.fillStyle = '#e8344e'; for (const d of [-1, 1]) { g.save(); g.translate(lx + d * 70, y + 50); g.scale(d, 1); g.beginPath(); g.moveTo(22, 0); g.lineTo(2, -18); g.lineTo(2, -8); g.lineTo(-16, -8); g.lineTo(-16, 8); g.lineTo(2, 8); g.lineTo(2, 18); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 262, bx = m + 380;
    pic(g, 'btnA', ax, y + 58, 62); text(g, 'A', ax, y + 52, 30, { font: FDL, weight: 400, color: INK });
    pic(g, 'btnB', bx, y + 58, 62); text(g, 'B', bx, y + 52, 30, { font: FDL, weight: 400, color: '#fff' });
    text(g, T('jp'), ax, y + 6, 28, { max: 116 }); text(g, T('sh'), bx, y + 6, 28, { max: 116 });
    y += 116;
    const ns = 20 * k, nh = Math.max(para(g, T('jet'), 0, 0, 114, ns, { measure: true }), para(g, T('pop'), 0, 0, 114, ns, { measure: true }));
    para(g, T('jet'), ax, y, 114, ns, { color: '#14a873' }); para(g, T('pop'), bx, y, 114, ns, { color: '#14a873' });
    text(g, T('mv'), lx, y + 30, 24, { max: 190 });
    y += Math.max(nh, 50) + 18;
    const rs = 25 * k, row = (key, col, bg) => { const hh = para(g, T(key), 0, 0, iw - 70, rs, { measure: true }) + 22; g.fillStyle = bg; rr(g, m + 18, y, iw - 36, hh, hh / 2 > 26 ? 18 : hh / 2); g.fill(); para(g, T(key), w / 2, y + 11, iw - 70, rs, { color: col }); y += hh + 10; };
    row('rush', '#c81e3a', '#ffe6eb'); row('aim', '#2f6fd8', '#e9f0ff'); row('drop', '#2f6fd8', '#e9f0ff');
    return y + 14; });
  if (y + 24 > h - 120 && k > 0.7) return false;
  // footer: the price plate
  y = Math.max(y + 24, h - 120); g.fillStyle = '#ffc22e'; rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 82, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
  return true;
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  night(g, w, 0, h, 29); frame(g, w, h);
  text(g, T('cast'), w / 2, 86, 52, { font: FD, weight: 400, color: '#fff', stroke: '#14a873', sw: 13, max: iw - 10 });
  // Pip
  const rg = g.createRadialGradient(w / 2, 300, 20, w / 2, 300, 220); rg.addColorStop(0, 'rgba(255,210,63,.4)'); rg.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = rg; g.fillRect(0, 110, w, 400);
  pic(g, 'pipS', w / 2 + 8, 290, 300, { shadow: 'rgba(0,0,0,.4)' });
  g.fillStyle = INK; rr(g, m + 10, 448, iw - 20, 62, 31); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; rr(g, m + 16, 454, iw - 32, 50, 25); g.stroke();
  text(g, T('pip'), w / 2, 480, 34, { color: '#ffd23f', max: iw - 70 });
  let y = 524 + para(g, T('pipL'), w / 2, 524, iw - 30, 26, { color: '#e8fff4' }) + 16;
  // the Flatbots
  y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('bots'), m + 18, y, iw - 36, '#5d6278'); y += 78;
    const cw = iw / 3;
    const cell = (k, cx, ih, name, d) => { pic(g, k, cx, y + 44, ih); text(g, name, cx, y + 102, 24, { font: FDL, weight: 400, color: '#3d3a7a', max: cw - 8 });
      return para(g, T(d), cx, y + 120, cw - 10, 20, { color: '#6a6a8a', lh: 1.2 }); };
    const r1 = Math.max(cell('plonk', m + cw / 2, 76, 'PLONK', 'd1'), cell('boing', m + cw * 1.5, 82, 'BOING', 'd2'), cell('whirr', m + cw * 2.5, 72, 'WHIRR', 'd3'));
    y += 130 + r1;
    const r2 = cell('spout', m + cw / 2 + 10, 78, 'SPOUT', 'd4');
    // BULK gets the room: the shield is the lesson
    const bx = m + cw + 14, bw = iw - cw - 32;
    pic(g, 'bulk', bx + bw * 0.32, y + 46, 88); text(g, 'BULK', bx + bw * 0.32, y + 102, 24, { font: FDL, weight: 400, color: '#3d3a7a' });
    const nh = para(g, T('d5'), 0, 0, bw * 0.46, 20, { measure: true });
    g.fillStyle = '#ffe6eb'; rr(g, bx + bw * 0.6, y + 4, bw * 0.42, nh + 20, 14); g.fill();
    para(g, T('d5'), bx + bw * 0.81, y + 14, bw * 0.38, 20, { color: '#d81b52', lh: 1.2 });
    y += Math.max(130 + r2, nh + 30, 120) + 14;
    return y; });
  // score table
  y += 18; y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('sc'), m + 18, y, iw - 36, '#e0700a'); y += 98;
    const row = (k, ih, label, pts) => { pic(g, k, m + 66, y, ih); text(g, label, m + 116, y, 27, { align: 'left', max: iw - 270 }); if (pts) text(g, pts, w - m - 30, y, 30, { font: FDL, weight: 400, align: 'right', color: '#d81b52' }); y += ih * 0.5 + 40; };
    row('cap', 56, T('cap'), '100'); row('gold', 56, T('gold'), '1000'); row('can', 68, T('can'), '');
    const ch = para(g, T('chain'), 0, 0, iw - 60, 24, { measure: true });
    para(g, T('chain'), w / 2, y - 12, iw - 60, 24, { color: '#7a6a8a' }); y += ch + 4;
    text(g, '×2   ×4   ×8', w / 2, y + 10, 36, { font: FDL, weight: 400, color: '#e8344e' }); y += 46;
    g.fillStyle = '#fff0c4'; const eh = para(g, T('ext'), 0, 0, iw - 70, 25, { measure: true }) + 24; rr(g, m + 18, y, iw - 36, eh, 18); g.fill();
    para(g, T('ext'), w / 2, y + 12, iw - 70, 25, { color: '#a85200' });
    return y + eh + 20; });
  // the bosses, the Baron last and largest
  y += 14;
  text(g, T('bosses'), w / 2, y + 24, 36, { font: FD, weight: 400, color: '#fff', stroke: '#e8344e', sw: 10, max: iw });
  y += 56;
  [['vendo', 'VENDO', 86], ['chiller', 'CHILLER', 78], ['grinder', 'GRINDER', 90]].forEach(([k, nm, ih], i) => { const cx = m + iw / 6 + i * iw / 3; pic(g, k, cx, y + 48, ih, { shadow: 'rgba(0,0,0,.4)' }); text(g, nm, cx, y + 104, 20, { font: FDL, weight: 400, color: '#ffd23f', max: iw / 3 - 8 }); });
  y = Math.max(y + 124, h - 250);
  const kg = g.createRadialGradient(m + 120, y + 110, 10, m + 120, y + 110, 210); kg.addColorStop(0, 'rgba(232,52,78,.55)'); kg.addColorStop(1, 'rgba(232,52,78,0)'); g.fillStyle = kg; g.fillRect(14, y - 100, w - 28, h - 14 - (y - 100));
  pic(g, 'baron', m + 118, y + 110, 214, { shadow: 'rgba(0,0,0,.5)' });
  text(g, T('baron'), w - m - 112, y + 52, 32, { color: '#ffd23f', max: 210, stroke: INK, sw: 8 });
  const q = /^(ja|zh|zh-TW)$/.test(CAB.lang);
  para(g, (q ? '「' : '“') + T('baronQ') + (q ? '」' : '”'), w - m - 112, y + 84, 200, 25, { color: '#ffd5dc' });
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#16093a'); gr.addColorStop(0.6, '#2f1670'); gr.addColorStop(1, '#0f3a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  rays(g, w / 2, h * 0.5, 18, w, '#7ee8ff', 0.09);
  { const gl = g.createRadialGradient(w / 2, h * 0.5, 0, w / 2, h * 0.5, h * 0.9); gl.addColorStop(0, 'rgba(126,232,255,.32)'); gl.addColorStop(1, 'rgba(126,232,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h); }
  bubbles(g, 0, 0, w, h, 160, 5);
  // the cast at the ends: Pip blasting up on the left, the Baron and a Flatbot on the right
  pic(g, 'spray', w * 0.215, h * 0.62, h * 0.7, { rot: -0.3 });
  pic(g, 'pipJ', w * 0.11, h * 0.5, h * 1.02, { shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'baron', w * 0.885, h * 0.52, h * 0.88, { shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'plonk', w * 0.775, h * 0.74, h * 0.34, { shadow: 'rgba(0,0,0,.3)' });
  const sz = logo(g, w / 2, h * 0.44, w * 0.42, h * 0.44);
  if (CAB.lang !== 'en') text(g, T('tag'), w / 2, h * 0.9, h * 0.075, { color: '#f2ecff', max: w * 0.42 });
  else text(g, 'SHAKE IT, PIP!', w / 2, h * 0.9, h * 0.08, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: h * 0.025, ls: 6 });
  void sz;
  // edge vignette: lightbox falloff
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (canvas has the cabinet's front on the right)
function side(g, w, h, s, safe) {
  // a pop-art comic page (こあ 2026-12-11「アート性の高い側面」): a red sunburst, a giant can blowing its top, Pip riding
  // the geyser, POP! and FIZZ! bursts, then a comic-panel cut down to the grey town getting its colour back, the
  // Flatbots fizzed into balloons, and a sea of soda at the foot
  const K = window.BBArt; if (!K) return;
  const INKC = '#1e1430', cut = h * 0.56;
  // panel one: the burst
  g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, cut - h * 0.04); g.lineTo(0, cut + h * 0.02); g.closePath(); g.clip();
  K.vgrad(g, 0, 0, w, cut, [[0, '#ff4b3a'], [1, '#ff8a2a']]);
  K.rays(g, w * 0.44, h * 0.2, 22, h * 0.6, '#ffc93a', 0.9, 0.1);
  K.halftone(g, 0, 0, w, cut, w * 0.034, 'rgba(255,240,140,.55)', (x, y) => 0.25 + 0.75 * Math.min(1, Math.hypot(x - w * 0.44, y - h * 0.2) / (h * 0.3)));
  // the geyser: a column of foam blobs out of the can, Pip on top
  { const r = K.rnd(5); const pts = []; for (let i = 0; i < 26; i++) { const t = i / 25; pts.push([w * (0.42 + Math.sin(t * 5) * 0.06 + (r() - 0.5) * 0.08), h * (0.21 - t * 0.14), w * (0.07 + r() * 0.06) * (1 - t * 0.3)]); }
    g.fillStyle = INKC; for (const [x, y, rr] of pts) { g.beginPath(); g.arc(x, y, rr + w * 0.012, 0, 7); g.fill(); }
    for (const [x, y, rr] of pts) { g.fillStyle = '#f4fdff'; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    for (const [x, y, rr] of pts) { g.fillStyle = '#bdeeff'; g.beginPath(); g.arc(x + rr * 0.25, y + rr * 0.3, rr * 0.55, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - rr * 0.35, y - rr * 0.35, rr * 0.18, 0, 7); g.fill(); } }
  pic(g, 'canH', w * 0.4, h * 0.27, w * 0.6, { rot: -0.32, shadow: 'rgba(60,0,0,.5)' });
  pic(g, 'pipJ', w * 0.5, h * 0.065, w * 0.42, { rot: 0.1, shadow: 'rgba(60,0,0,.5)' });
  bubbles(g, 0, 0, w, cut, 120, 9);
  // comic bursts
  const burst = (x, y, r, word, rot, fill, txt) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = i % 2 ? r * 0.72 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.8); } g.closePath();
    g.fillStyle = INKC; g.save(); g.translate(r * 0.06, r * 0.08); g.fill(); g.restore(); g.fillStyle = fill; g.fill(); g.lineWidth = r * 0.06; g.strokeStyle = INKC; g.stroke();
    text(g, word, 0, r * 0.04, r * 0.52, { font: FDL, weight: 400, color: txt, stroke: INKC, sw: r * 0.1, max: r * 1.5 }); g.restore(); };
  burst(w * 0.2, h * 0.43, w * 0.2, 'POP!', -0.2, '#fff27a', '#e8344e');
  burst(w * 0.64, h * 0.4, w * 0.16, 'FIZZ!', 0.15, '#7ee8ff', '#ffffff');
  g.restore();
  // the panel cut: a white gutter with an ink rim
  g.save(); g.lineCap = 'butt'; g.strokeStyle = INKC; g.lineWidth = w * 0.05; g.beginPath(); g.moveTo(0, cut + h * 0.02); g.lineTo(w, cut - h * 0.04); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = w * 0.03; g.stroke(); g.restore();
  // panel two: the town at night, greys coming back to colour where the soda has splashed
  g.save(); g.beginPath(); g.moveTo(0, cut + h * 0.035); g.lineTo(w, cut - h * 0.025); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.clip();
  K.vgrad(g, 0, cut - h * 0.05, w, h - cut + h * 0.05, [[0, '#1d1258'], [0.6, '#2a1768'], [1, '#08283c']]);
  { const r = K.rnd(19); let x = -10; const base = h * 0.72; while (x < w) { const bw = w * (0.08 + r() * 0.1), bh = h * (0.03 + r() * 0.07), col = x < w * 0.45 ? '#5a5870' : ['#ff6a5a', '#ffc93a', '#45d6a0', '#7ee8ff'][Math.floor(r() * 4)];
      g.fillStyle = col; g.fillRect(x, base - bh, bw, bh); g.fillStyle = x < w * 0.45 ? '#7a7890' : 'rgba(255,255,255,.75)'; for (let yy = base - bh + 6; yy < base - 6; yy += 10) for (let xx = x + 4; xx < x + bw - 5; xx += 8) if (r() < 0.4) g.fillRect(xx, yy, 3, 4); x += bw + 1; } }
  { const F = K.fit(safe, w, h * 0.64 - w * 0.2, h * 0.64 + w * 0.14); logo(g, F.cx, h * 0.64, Math.min(w * 0.9, F.w), w * 0.2); }   // inside what the cabinet shows (BBArt.fit)
  // the Flatbots, fizzed up into balloons, drifting away on their strings
  const flo = (k, x, y, s, rot) => { g.save(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + s * 0.45); g.quadraticCurveTo(x + s * 0.2, y + s * 0.8, x - s * 0.05, y + s * 1.1); g.stroke(); g.restore(); pic(g, k, x, y, s, { rot }); };
  flo('balloon', w * 0.22, h * 0.79, w * 0.26, -0.15); flo('balloon', w * 0.8, h * 0.77, w * 0.2, 0.2);
  pic(g, 'vendo', w * 0.55, h * 0.83, w * 0.36, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'plonk', w * 0.16, h * 0.9, w * 0.14); pic(g, 'boing', w * 0.86, h * 0.88, w * 0.13); pic(g, 'whirr', w * 0.4, h * 0.74, w * 0.12);
  // a sea of soda at the foot, foam on its crest
  { const y0 = h * 0.9; g.fillStyle = '#19a9d6'; g.beginPath(); g.moveTo(0, y0); for (let i = 0; i <= 20; i++) g.lineTo(i / 20 * w, y0 + Math.sin(i * 1.3) * h * 0.006); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    const r = K.rnd(33); for (let i = 0; i < 30; i++) { const x = r() * w, rr = w * (0.02 + r() * 0.03); g.fillStyle = '#f4fdff'; g.beginPath(); g.arc(x, y0 + Math.sin(x / w * 26) * h * 0.006, rr, 0, 7); g.fill(); }
    bubbles(g, 0, y0, w, h - y0, 60, 21); }
  pic(g, 'cap', w * 0.3, h * 0.965, w * 0.08, { rot: 0.4 }); pic(g, 'gold', w * 0.7, h * 0.97, w * 0.08, { rot: -0.3 });
  K.halftone(g, 0, cut, w, h - cut, w * 0.03, 'rgba(126,232,255,.12)', (x, y) => (y - cut) / (h - cut));
  g.restore();
  K.vignette(g, w, h, 0.3);
  K.grain(g, w, h, 5000, 0.05, 25);
}
function panel(g, w, h, L) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a1050'); gr.addColorStop(1, '#0a1a2c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  bubbles(g, 0, 0, w, h, 90, 17, 0.8);
  const cols = ['#45d6a0', '#ffc22e', '#e8344e']; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, h - 26 - i * 9, w, 6); });
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  // lever plate: the waggle arrows left and right are the big ones
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { const big = i === 2 || i === 6; g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = big ? '#ff6b7f' : 'rgba(255,255,255,.55)'; const s = big ? 1.8 : 1; g.beginPath(); g.moveTo(0, -110 - (s - 1) * 14); g.lineTo(10 * s, -94); g.lineTo(-10 * s, -94); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 132, 30, { color: '#fff', max: 280 });
  const lab = (xy, s, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + dy, 30, { color: col, max: 200 }); };
  lab(L.a, 'A  ' + T('jp'), '#ffd23f'); lab(L.b, 'B  ' + T('sh'), '#5fd6ff');
  pic(g, 'can', X(L.b[0]) + 120, Y(L.b[1]) - 30, 90, { rot: 0.3, alpha: 0.9 });
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.5, h * 0.7, w * 0.17, 64);
  pic(g, 'pipS', w * 0.37, h * 0.7, 110);
}

window.FIZZ_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) { if (s !== 'L') return cardCast(g, w, h); for (let k = 1; !cardHow(g, w, h, k); k -= 0.05); },
  panel,
});
})();
