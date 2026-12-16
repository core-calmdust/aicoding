/* BROOM EXPRESS — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art and
   the control panel overlay. Illustrated (cab/art.js), set in print fonts, in the player's language. app.js hands these
   to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the language changes.
   The print set is airmail: a night sky of the Lantern Festival, letter paper edged with red and blue stripes, postage
   stamps and postmarks. claude/bitbox-broom-spec.md §8. */
(function () {
'use strict';
const A = window.BROOM_ART;
/* ---------------- words (14 languages; the cast's names come from the game's i18n.js) ---------------- */
const TX = {
  ja: { tag: 'ランタンが上がる前に、町じゅうへ届けよう！', how: 'あそびかた', s1: 'CHECK POINT のゲートで時間がのびる。残った時間は次へ持ち越し。輪と魔法の星で魔法が戻る！', s2: '窓に手紙が光る家をさがそう。ねらいの輪が金色の NOW! で投げれば PERFECT！', s3: '地面すれすれは速くて得点も入る。カラス・鐘・洗濯ひもにぶつかると小包を落とす', ctl: 'そうさ', tip: 'Aを押す間だけダッシュ。\n輪と星で魔法が戻る', cast: 'キャラクター', pechT: '見習い配達魔女', pechQ: 'まかせて！ぜんぶ時間どおりに届けるから！', susuT: 'ペチカの相棒', susuL: 'うしろに乗って小包を見張る黒ねこ', owlT: '月あかり郵便局の局長', owlQ: 'ホーホー。お祭りは待ってくれんぞ', route: 'コースのもの', kRing: '輪', kGold: '金の輪', kBalloon: '風船', kCrow: 'カラス', kBell: '鐘', kFw: '花火', kWash: '洗濯ひも', kWin: '光る窓', dRing: '得点と魔法', dGold: '魔法がたっぷり', kStar: '魔法の星', dStar: '魔法が戻る', dBalloon: '割ろう！', dCrow: 'よけよう', dBell: 'よけよう', dFw: '破裂に注意', dWash: '上か下を', dWin: 'ここへ配達', sc: '得点表', ring: '輪（連続で最大×10）', low: '低空飛行', under: '橋の下・門をくぐる', bAll: 'ぜんぶ配達', bNo: 'ノーミス', bRings: '輪をぜんぶ', tLeft: '最後の残り時間 1秒ごとに', ext: '15万点ごとに＋10秒', play: '1プレイ' },
  en: { tag: 'Deliver the whole town before the lanterns go up!', how: 'HOW TO PLAY', s1: 'Reach each CHECK POINT gate before the clock runs out: it adds time, and what is left carries on. Rings and magic stars refill your magic!', s2: 'Find the house whose window glows with a letter. When the aiming ring turns gold (NOW!) throw the parcel for a PERFECT.', s3: 'Skim the ground to fly faster and score. Crows, bells and washing lines knock a parcel out of the bag.', ctl: 'CONTROLS', tip: 'Hold A to dash; it burns magic.\nRings and stars refill it.', cast: 'CHARACTERS', pechT: 'Apprentice delivery witch', pechQ: 'Leave it to me! Every parcel, on time!', susuT: 'Her cat', susuL: 'Rides at the back and keeps an eye on the parcels.', owlT: 'Head of the Moonlight Post', owlQ: 'Hoo! The festival waits for no one.', route: 'ON THE ROUTE', kRing: 'Ring', kGold: 'Gold ring', kBalloon: 'Balloon', kCrow: 'Crow', kBell: 'Bell', kFw: 'Firework', kWash: 'Washing line', kWin: 'Lit window', dRing: 'Points, magic', dGold: 'Lots of magic', kStar: 'Magic star', dStar: 'Magic back', dBalloon: 'Pop it!', dCrow: 'Dodge', dBell: 'Dodge', dFw: 'Mind the burst', dWash: 'Over or under', dWin: 'Deliver here', sc: 'SCORE', ring: 'Ring (chain up to ×10)', low: 'Low flight', under: 'Under a bridge, through a gate', bAll: 'Every house delivered', bNo: 'No hits', bRings: 'Every ring', tLeft: 'Time left at the end, per second', ext: '+10 sec every 150000 points', play: '1 PLAY' },
  zh: { tag: '在灯笼升起之前，把包裹送遍全城！', how: '玩法', s1: '通过 CHECK POINT 拱门就能延长时间，剩余时间会带到下一段。圆环和魔法星能恢复魔力！', s2: '寻找窗户里亮着信件的房子。瞄准圈变成金色的 NOW! 时投出，就是 PERFECT！', s3: '贴地飞行速度更快还能得分。撞上乌鸦、钟或晾衣绳会掉一个包裹', ctl: '操作', tip: '按住A冲刺，会消耗魔力。\n圆环和星星能恢复', cast: '角色', pechT: '见习送货魔女', pechQ: '交给我吧！每个包裹都准时送到！', susuT: '佩奇卡的搭档', susuL: '坐在后面看着包裹的黑猫', owlT: '月光邮局局长', owlQ: '呼呼。节日可不等人哦', route: '路线上的东西', kRing: '圆环', kGold: '金环', kBalloon: '气球', kCrow: '乌鸦', kBell: '钟', kFw: '烟花', kWash: '晾衣绳', kWin: '发光的窗户', dRing: '得分与魔力', dGold: '大量魔力', kStar: '魔法星', dStar: '恢复魔力', dBalloon: '戳破它！', dCrow: '躲开', dBell: '躲开', dFw: '小心爆炸', dWash: '从上或下穿过', dWin: '送到这里', sc: '得分表', ring: '圆环（连续最多×10）', low: '低空飞行', under: '穿过桥下・城门', bAll: '全部送达', bNo: '无失误', bRings: '全部圆环', tLeft: '最后剩余时间 每秒', ext: '每15万分 +10秒', play: '1局' },
  'zh-TW': { tag: '在燈籠升起之前，把包裹送遍全城！', how: '玩法', s1: '通過 CHECK POINT 拱門就能延長時間，剩餘時間會帶到下一段。圓環和魔法星能恢復魔力！', s2: '尋找窗戶裡亮著信件的房子。瞄準圈變成金色的 NOW! 時投出，就是 PERFECT！', s3: '貼地飛行速度更快還能得分。撞上烏鴉、鐘或曬衣繩會掉一個包裹', ctl: '操作', tip: '按住A衝刺，會消耗魔力。\n圓環和星星能恢復', cast: '角色', pechT: '見習送貨魔女', pechQ: '交給我吧！每個包裹都準時送到！', susuT: '佩奇卡的搭檔', susuL: '坐在後面看著包裹的黑貓', owlT: '月光郵局局長', owlQ: '呼呼。節日可不等人喔', route: '路線上的東西', kRing: '圓環', kGold: '金環', kBalloon: '氣球', kCrow: '烏鴉', kBell: '鐘', kFw: '煙火', kWash: '曬衣繩', kWin: '發光的窗戶', dRing: '得分與魔力', dGold: '大量魔力', kStar: '魔法星', dStar: '恢復魔力', dBalloon: '戳破它！', dCrow: '躲開', dBell: '躲開', dFw: '小心爆炸', dWash: '從上或下穿過', dWin: '送到這裡', sc: '得分表', ring: '圓環（連續最多×10）', low: '低空飛行', under: '穿過橋下・城門', bAll: '全部送達', bNo: '無失誤', bRings: '全部圓環', tLeft: '最後剩餘時間 每秒', ext: '每15萬分 +10秒', play: '1局' },
  ko: { tag: '등불이 오르기 전에 온 마을에 배달하자!', how: '플레이 방법', s1: 'CHECK POINT 게이트를 지나면 시간이 늘고, 남은 시간은 다음으로 이어진다. 고리와 마법 별로 마법이 돌아온다!', s2: '창문에 편지가 빛나는 집을 찾자. 조준 고리가 금색 NOW! 일 때 던지면 PERFECT!', s3: '땅에 바짝 붙어 날면 빨라지고 점수도 얻는다. 까마귀・종・빨랫줄에 부딪히면 소포를 떨어뜨린다', ctl: '조작', tip: 'A를 누르는 동안 대시, 마법 소모.\n고리와 별로 회복', cast: '캐릭터', pechT: '견습 배달 마녀', pechQ: '맡겨 줘! 전부 제시간에 배달할게!', susuT: '페치카의 단짝', susuL: '뒤에 타고 소포를 지키는 검은 고양이', owlT: '달빛 우체국 국장', owlQ: '부엉. 축제는 기다려 주지 않는다네', route: '코스의 것들', kRing: '고리', kGold: '금 고리', kBalloon: '풍선', kCrow: '까마귀', kBell: '종', kFw: '불꽃놀이', kWash: '빨랫줄', kWin: '빛나는 창문', dRing: '점수와 마법', dGold: '마법 듬뿍', kStar: '마법 별', dStar: '마법 회복', dBalloon: '터뜨리자!', dCrow: '피하자', dBell: '피하자', dFw: '폭발 주의', dWash: '위나 아래로', dWin: '여기로 배달', sc: '점수표', ring: '고리 (연속 최대 ×10)', low: '저공비행', under: '다리 아래・문 통과', bAll: '전부 배달', bNo: '노미스', bRings: '고리 전부', tLeft: '마지막 남은 시간 1초마다', ext: '15만 점마다 +10초', play: '1플레이' },
  es: { tag: '¡Reparte por toda la ciudad antes de que suban los farolillos!', how: 'CÓMO JUGAR', s1: 'Llega a cada arco CHECK POINT antes de que se acabe el tiempo: suma tiempo y lo que sobra se conserva. ¡Los aros y las estrellas mágicas recargan tu magia!', s2: 'Busca la casa con una carta brillando en la ventana. Cuando el aro de mira se vuelva dorado (NOW!) lanza el paquete: ¡PERFECT!', s3: 'Vuela a ras de suelo para ir más rápido y sumar puntos. Si chocas con cuervos, campanas o tendederos, pierdes un paquete.', ctl: 'CONTROLES', tip: 'Mantén A para acelerar; gasta magia.\nAros y estrellas la recargan.', cast: 'PERSONAJES', pechT: 'Bruja repartidora aprendiz', pechQ: '¡Déjamelo a mí! ¡Todo a tiempo!', susuT: 'Su gato', susuL: 'Va detrás vigilando los paquetes.', owlT: 'Jefe del Correo de la Luna', owlQ: '¡Uh! El festival no espera a nadie.', route: 'EN LA RUTA', kRing: 'Aro', kGold: 'Aro dorado', kBalloon: 'Globo', kCrow: 'Cuervo', kBell: 'Campana', kFw: 'Cohete', kWash: 'Tendedero', kWin: 'Ventana', dRing: 'Puntos y magia', dGold: 'Mucha magia', kStar: 'Estrella mágica', dStar: 'Recarga magia', dBalloon: '¡Reviéntalo!', dCrow: 'Esquívalo', dBell: 'Esquívala', dFw: 'Ojo al estallido', dWash: 'Por arriba o abajo', dWin: 'Entrega aquí', sc: 'PUNTOS', ring: 'Aro (cadena hasta ×10)', low: 'Vuelo rasante', under: 'Bajo un puente, por una puerta', bAll: 'Todas las entregas', bNo: 'Sin golpes', bRings: 'Todos los aros', tLeft: 'Tiempo restante al final, por segundo', ext: '+10 s cada 150000 puntos', play: '1 PARTIDA' },
  fr: { tag: 'Livre toute la ville avant l’envol des lanternes !', how: 'COMMENT JOUER', s1: 'Atteins chaque arche CHECK POINT avant la fin du temps : elle en ajoute, et le reste est conservé. Anneaux et étoiles magiques rechargent ta magie !', s2: 'Cherche la maison dont la fenêtre brille d’une lettre. Quand l’anneau de visée devient doré (NOW!), lance le colis : PERFECT !', s3: 'Vole au ras du sol pour aller plus vite et marquer. Corbeaux, cloches et cordes à linge te font perdre un colis.', ctl: 'COMMANDES', tip: 'Maintiens A pour foncer ; ça use la magie.\nAnneaux et étoiles la rendent.', cast: 'PERSONNAGES', pechT: 'Sorcière livreuse apprentie', pechQ: 'Compte sur moi ! Tout sera livré à l’heure !', susuT: 'Son chat', susuL: 'Assis à l’arrière, il surveille les colis.', owlT: 'Chef de la Poste au clair de lune', owlQ: 'Hou ! La fête n’attend personne.', route: 'SUR LA ROUTE', kRing: 'Anneau', kGold: 'Anneau d’or', kBalloon: 'Ballon', kCrow: 'Corbeau', kBell: 'Cloche', kFw: 'Feu d’artifice', kWash: 'Corde à linge', kWin: 'Fenêtre', dRing: 'Points et magie', dGold: 'Beaucoup de magie', kStar: 'Étoile magique', dStar: 'Rend la magie', dBalloon: 'Éclate-le !', dCrow: 'Évite-le', dBell: 'Évite-la', dFw: 'Gare au bouquet', dWash: 'Dessus ou dessous', dWin: 'Livre ici', sc: 'POINTS', ring: 'Anneau (chaîne jusqu’à ×10)', low: 'Vol en rase-mottes', under: 'Sous un pont, par une porte', bAll: 'Toutes les livraisons', bNo: 'Sans un choc', bRings: 'Tous les anneaux', tLeft: 'Temps restant à la fin, par seconde', ext: '+10 s tous les 150000 points', play: '1 PARTIE' },
  pt: { tag: 'Entregue na cidade toda antes de as lanternas subirem!', how: 'COMO JOGAR', s1: 'Chegue a cada arco CHECK POINT antes do tempo acabar: ele dá mais tempo e o que sobra continua. Anéis e estrelas mágicas recarregam sua magia!', s2: 'Procure a casa com uma carta brilhando na janela. Quando o anel de mira ficar dourado (NOW!), jogue o pacote: PERFECT!', s3: 'Voe rente ao chão para ir mais rápido e pontuar. Bater em corvos, sinos ou varais derruba um pacote.', ctl: 'CONTROLES', tip: 'Segure A para disparar; gasta magia.\nAnéis e estrelas a devolvem.', cast: 'PERSONAGENS', pechT: 'Bruxa entregadora aprendiz', pechQ: 'Deixa comigo! Tudo no horário!', susuT: 'O gato dela', susuL: 'Vai atrás, de olho nos pacotes.', owlT: 'Chefe do Correio do Luar', owlQ: 'Hu! A festa não espera ninguém.', route: 'NA ROTA', kRing: 'Anel', kGold: 'Anel dourado', kBalloon: 'Balão', kCrow: 'Corvo', kBell: 'Sino', kFw: 'Fogos', kWash: 'Varal', kWin: 'Janela acesa', dRing: 'Pontos e magia', dGold: 'Muita magia', kStar: 'Estrela mágica', dStar: 'Devolve magia', dBalloon: 'Estoure!', dCrow: 'Desvie', dBell: 'Desvie', dFw: 'Cuidado com a explosão', dWash: 'Por cima ou por baixo', dWin: 'Entregue aqui', sc: 'PONTOS', ring: 'Anel (sequência até ×10)', low: 'Voo rasante', under: 'Sob uma ponte, por um portão', bAll: 'Todas as entregas', bNo: 'Sem batidas', bRings: 'Todos os anéis', tLeft: 'Tempo restante no fim, por segundo', ext: '+10 s a cada 150000 pontos', play: '1 JOGO' },
  de: { tag: 'Beliefere die ganze Stadt, bevor die Laternen steigen!', how: 'SPIELANLEITUNG', s1: 'Erreiche jedes CHECK-POINT-Tor, bevor die Zeit abläuft: Es bringt Zeit, und der Rest wird mitgenommen. Ringe und Zaubersterne füllen die Magie auf!', s2: 'Such das Haus, in dessen Fenster ein Brief leuchtet. Wird der Zielring golden (NOW!), wirf das Paket: PERFECT!', s3: 'Im Tiefflug bist du schneller und sammelst Punkte. Krähen, Glocken und Wäscheleinen kosten ein Paket.', ctl: 'STEUERUNG', tip: 'A halten zum Sprinten; kostet Magie.\nRinge und Sterne füllen sie auf.', cast: 'FIGUREN', pechT: 'Hexe in der Lehre', pechQ: 'Verlass dich auf mich! Alles pünktlich!', susuT: 'Ihre Katze', susuL: 'Sitzt hinten und passt auf die Pakete auf.', owlT: 'Chef der Mondscheinpost', owlQ: 'Huhu! Das Fest wartet auf niemanden.', route: 'AUF DER ROUTE', kRing: 'Ring', kGold: 'Goldring', kBalloon: 'Ballon', kCrow: 'Krähe', kBell: 'Glocke', kFw: 'Feuerwerk', kWash: 'Wäscheleine', kWin: 'Helles Fenster', dRing: 'Punkte, Magie', dGold: 'Viel Magie', kStar: 'Zauberstern', dStar: 'Magie zurück', dBalloon: 'Zerplatzen!', dCrow: 'Ausweichen', dBell: 'Ausweichen', dFw: 'Vorsicht, Knall', dWash: 'Drüber oder drunter', dWin: 'Hier zustellen', sc: 'PUNKTE', ring: 'Ring (Kette bis ×10)', low: 'Tiefflug', under: 'Unter Brücke, durch Tor', bAll: 'Alles zugestellt', bNo: 'Ohne Treffer', bRings: 'Alle Ringe', tLeft: 'Restzeit am Ende, pro Sekunde', ext: '+10 s alle 150000 Punkte', play: '1 SPIEL' },
  ru: { tag: 'Доставь посылки по всему городу, пока не взлетели фонарики!', how: 'КАК ИГРАТЬ', s1: 'Долети до каждой арки CHECK POINT, пока не вышло время: она добавляет время, а остаток переходит дальше. Кольца и волшебные звёзды восполняют магию!', s2: 'Ищи дом, где в окне светится письмо. Когда прицельное кольцо станет золотым (NOW!), бросай посылку: PERFECT!', s3: 'Лети над самой землёй: быстрее и с очками. Вороны, колокола и бельевые верёвки выбивают посылку.', ctl: 'УПРАВЛЕНИЕ', tip: 'Держи A для рывка — тратит магию.\nКольца и звёзды её возвращают.', cast: 'ПЕРСОНАЖИ', pechT: 'Ведьма-почтальон, ученица', pechQ: 'Положитесь на меня! Всё доставлю вовремя!', susuT: 'Её кот', susuL: 'Сидит сзади и сторожит посылки.', owlT: 'Начальник Лунной почты', owlQ: 'Ух! Праздник никого не ждёт.', route: 'НА МАРШРУТЕ', kRing: 'Кольцо', kGold: 'Золотое кольцо', kBalloon: 'Шарик', kCrow: 'Ворона', kBell: 'Колокол', kFw: 'Фейерверк', kWash: 'Бельё', kWin: 'Окно', dRing: 'Очки и магия', dGold: 'Много магии', kStar: 'Волшебная звезда', dStar: 'Магия', dBalloon: 'Лопни его!', dCrow: 'Увернись', dBell: 'Увернись', dFw: 'Берегись взрыва', dWash: 'Сверху или снизу', dWin: 'Доставь сюда', sc: 'ОЧКИ', ring: 'Кольцо (цепочка до ×10)', low: 'Бреющий полёт', under: 'Под мостом, сквозь ворота', bAll: 'Всё доставлено', bNo: 'Без ударов', bRings: 'Все кольца', tLeft: 'Оставшееся в конце время, за секунду', ext: '+10 с каждые 150000 очков', play: '1 ИГРА' },
  tr: { tag: 'Fenerler yükselmeden bütün şehre dağıt!', how: 'NASIL OYNANIR', s1: 'Süre bitmeden her CHECK POINT kapısına ulaş: süre ekler, kalan süre devam eder. Halkalar ve büyü yıldızları büyünü doldurur!', s2: 'Penceresinde mektup parlayan evi bul. Nişan halkası altın olunca (NOW!) paketi at: PERFECT!', s3: 'Yere yakın uç: daha hızlı gidersin, puan da kazanırsın. Kargaya, çana ya da çamaşır ipine çarparsan bir paket düşer.', ctl: 'KONTROLLER', tip: 'Atılmak için A basılı tut; büyü harcar.\nHalkalar ve yıldızlar geri verir.', cast: 'KARAKTERLER', pechT: 'Çırak kurye cadı', pechQ: 'Bana bırakın! Hepsi zamanında!', susuT: 'Kedisi', susuL: 'Arkada oturup paketlere göz kulak olur.', owlT: 'Ay Işığı Postanesi şefi', owlQ: 'Hu! Festival kimseyi beklemez.', route: 'ROTADA', kRing: 'Halka', kGold: 'Altın halka', kBalloon: 'Balon', kCrow: 'Karga', kBell: 'Çan', kFw: 'Havai fişek', kWash: 'Çamaşır ipi', kWin: 'Işıklı pencere', dRing: 'Puan ve büyü', dGold: 'Bolca büyü', kStar: 'Büyü yıldızı', dStar: 'Büyü geri gelir', dBalloon: 'Patlat!', dCrow: 'Kaç', dBell: 'Kaç', dFw: 'Patlamaya dikkat', dWash: 'Üstten ya da alttan', dWin: 'Buraya teslim', sc: 'PUANLAR', ring: 'Halka (zincir en çok ×10)', low: 'Alçak uçuş', under: 'Köprü altı, kapıdan geçiş', bAll: 'Hepsi teslim', bNo: 'Hiç çarpmadan', bRings: 'Bütün halkalar', tLeft: 'Sonda kalan süre, saniye başına', ext: 'Her 150000 puanda +10 sn', play: '1 OYUN' },
  id: { tag: 'Antar ke seluruh kota sebelum lampion diterbangkan!', how: 'CARA MAIN', s1: 'Capai tiap gerbang CHECK POINT sebelum waktu habis: waktu bertambah dan sisanya terbawa. Cincin dan bintang sihir mengisi sihirmu!', s2: 'Cari rumah yang jendelanya bersinar dengan surat. Saat cincin bidik jadi emas (NOW!), lempar paketnya: PERFECT!', s3: 'Terbang rendah di atas tanah: lebih cepat dan dapat poin. Menabrak gagak, lonceng, atau tali jemuran menjatuhkan satu paket.', ctl: 'KONTROL', tip: 'Tahan A untuk melesat; memakai sihir.\nCincin dan bintang mengisinya.', cast: 'KARAKTER', pechT: 'Penyihir kurir magang', pechQ: 'Serahkan padaku! Semua tepat waktu!', susuT: 'Kucingnya', susuL: 'Duduk di belakang menjaga paket.', owlT: 'Kepala Pos Cahaya Bulan', owlQ: 'Hu! Festival tak menunggu siapa pun.', route: 'DI RUTE', kRing: 'Cincin', kGold: 'Cincin emas', kBalloon: 'Balon', kCrow: 'Gagak', kBell: 'Lonceng', kFw: 'Kembang api', kWash: 'Tali jemuran', kWin: 'Jendela terang', dRing: 'Poin dan sihir', dGold: 'Banyak sihir', kStar: 'Bintang sihir', dStar: 'Sihir kembali', dBalloon: 'Pecahkan!', dCrow: 'Hindari', dBell: 'Hindari', dFw: 'Awas ledakan', dWash: 'Lewat atas/bawah', dWin: 'Antar ke sini', sc: 'SKOR', ring: 'Cincin (rantai hingga ×10)', low: 'Terbang rendah', under: 'Bawah jembatan, lewat gerbang', bAll: 'Semua terantar', bNo: 'Tanpa tabrakan', bRings: 'Semua cincin', tLeft: 'Sisa waktu di akhir, per detik', ext: '+10 dtk tiap 150000 poin', play: '1 MAIN' },
  hi: { tag: 'लालटेनें उड़ने से पहले पूरे शहर में डिलीवरी करो!', how: 'कैसे खेलें', s1: 'समय खत्म होने से पहले हर CHECK POINT गेट तक पहुँचो: समय बढ़ता है और बचा समय आगे जाता है। छल्ले और जादुई तारे जादू भरते हैं!', s2: 'वह घर ढूँढो जिसकी खिड़की में चिट्ठी चमक रही है। निशाने का छल्ला सुनहरा हो (NOW!) तब पार्सल फेंको: PERFECT!', s3: 'ज़मीन के पास उड़ो: तेज़ भी, अंक भी। कौए, घंटी या कपड़ों की रस्सी से टकराए तो एक पार्सल गिर जाता है।', ctl: 'नियंत्रण', tip: 'डैश के लिए A दबाए रखो; जादू घटता है।\nछल्ले और तारे उसे लौटाते हैं।', cast: 'किरदार', pechT: 'नौसिखिया डाकिया चुड़ैल', pechQ: 'मुझ पर छोड़ दो! सब समय पर!', susuT: 'उसकी बिल्ली', susuL: 'पीछे बैठकर पार्सलों पर नज़र रखती है।', owlT: 'चाँदनी डाकघर के प्रमुख', owlQ: 'हू! त्योहार किसी का इंतज़ार नहीं करता।', route: 'रास्ते में', kRing: 'छल्ला', kGold: 'सुनहरा छल्ला', kBalloon: 'गुब्बारा', kCrow: 'कौआ', kBell: 'घंटी', kFw: 'आतिशबाज़ी', kWash: 'कपड़ों की रस्सी', kWin: 'रोशन खिड़की', dRing: 'अंक और जादू', dGold: 'ढेर सारा जादू', kStar: 'जादुई तारा', dStar: 'जादू वापस', dBalloon: 'फोड़ो!', dCrow: 'बचो', dBell: 'बचो', dFw: 'धमाके से बचो', dWash: 'ऊपर या नीचे से', dWin: 'यहाँ पहुँचाओ', sc: 'अंक', ring: 'छल्ला (लगातार ×10 तक)', low: 'नीची उड़ान', under: 'पुल के नीचे, दरवाज़े से', bAll: 'सारी डिलीवरी', bNo: 'बिना टक्कर', bRings: 'सारे छल्ले', tLeft: 'अंत में बचा समय, हर सेकंड', ext: 'हर 150000 अंक पर +10 सेकंड', play: '1 खेल' },
  ar: { tag: 'وزّع على المدينة كلها قبل أن تطير الفوانيس!', how: 'طريقة اللعب', s1: 'اِبلغ كل بوابة CHECK POINT قبل نفاد الوقت: تضيف وقتًا، ويُنقل ما تبقّى. الحلقات والنجوم السحرية تعيد السحر!', s2: 'ابحث عن البيت الذي تتوهج في نافذته رسالة. حين تصبح حلقة التصويب ذهبية (NOW!) ارمِ الطرد: PERFECT!', s3: 'طِر قرب الأرض لتسرع وتكسب نقاطًا. الاصطدام بالغربان أو الأجراس أو حبال الغسيل يُسقط طردًا.', ctl: 'التحكم', tip: 'اضغط مطوّلًا على A للاندفاع؛ يستهلك السحر.\nالحلقات والنجوم تعيده.', cast: 'الشخصيات', pechT: 'ساحرة توصيل متدربة', pechQ: 'اتركوا الأمر لي! كل شيء في موعده!', susuT: 'قطتها', susuL: 'تجلس في الخلف وتراقب الطرود.', owlT: 'مدير بريد ضوء القمر', owlQ: 'هوو! المهرجان لا ينتظر أحدًا.', route: 'على الطريق', kRing: 'حلقة', kGold: 'حلقة ذهبية', kBalloon: 'بالون', kCrow: 'غراب', kBell: 'جرس', kFw: 'ألعاب نارية', kWash: 'حبل غسيل', kWin: 'نافذة مضيئة', dRing: 'نقاط وسحر', dGold: 'سحر وفير', kStar: 'نجمة سحرية', dStar: 'يعيد السحر', dBalloon: 'فرقعه!', dCrow: 'تفادَه', dBell: 'تفادَه', dFw: 'احذر الانفجار', dWash: 'من فوق أو تحت', dWin: 'سلّم هنا', sc: 'النقاط', ring: 'حلقة (سلسلة حتى ×10)', low: 'طيران منخفض', under: 'تحت جسر، عبر بوابة', bAll: 'كل التوصيلات', bNo: 'بلا اصطدام', bRings: 'كل الحلقات', tLeft: 'الوقت المتبقي في النهاية، لكل ثانية', ext: '+10 ث كل 150000 نقطة', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … broom); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'BR Dela', " + SYS, FB = "'BR Round', " + SYS;
const FDL = "'BR Dela', sans-serif";   // the logo, the item names in Latin and the numbers: always the print face
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];
// the cast's names, as the game says them (i18n.js)
const N = k => { const I = window.BroomI18n || {}; return (I[CAB.lang] && I[CAB.lang][k]) || (I.en && I.en[k]) || k; };
const CJK = () => /^(ja|zh|zh-TW)$/.test(CAB.lang);
const quote = s => (CJK() ? '「' + s + '」' : '“' + s + '”');

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['BR Dela', 'cabfont-dela.woff2', '400'], ['BR Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=4)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { pech: A.pechka(), pechW: A.pechka({ wave: 1 }), pechS: A.pechka({ parcels: false, cat: false }), susu: A.susu(), susuH: A.susu({ happy: 1 }), owl: A.owl(), owlS: A.owl({ smile: 1, letter: false }), parcel: A.parcel(), letter: A.letter(), win: A.window(), winN: A.window({ ring: false }), ring: A.ring(), gold: A.ring(1), mstar: A.mstar(), cpgate: A.cpgate(), balloon: A.balloon(), balloonB: A.balloon('#5ac8f0', '#2a7ab0'), balloonY: A.balloon('#ffd23f', '#c89a10'), crow: A.crow(), bell: A.bell(), fw: A.firework(), wash: A.washing(), lantern: A.lantern(), lanternR: A.lantern('#e8283a'), lanternY: A.lantern('#ffb02a'), moon: A.moon(), lever: A.lever(), btnA: A.button('#ff5a8a', '#b02a5a'), btnB: A.button('#ffc83a', '#c8901a'), badge: A.badge() };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#22163a', GOLD = '#ffc83a', RED = '#d8283a', BLUE = '#2a4ab0', PAPER = '#fbf3e2';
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
// the night sky of the festival: deep indigo to violet, a warm glow low down (the town's lanterns)
function sky(g, x, y, w, h, stops) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  (stops || [[0, '#0c0a2a'], [0.45, '#22185a'], [0.78, '#4a2a7a'], [1, '#a8507a']]).forEach(([t, c]) => gr.addColorStop(t, c));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
// the moon with its halo
function moonAt(g, cx, cy, r) {
  K().glow(g, cx, cy, r * 3.2, 'rgba(255,230,160,.35)');
  K().glow(g, cx, cy, r * 1.7, 'rgba(255,240,200,.45)');
  pic(g, 'moon', cx, cy, r * 2.1);
}
// a town skyline: gabled houses of two depths, chimneys, a clock tower, lit windows. Drawn from x0 to x1, the ground
// at yb, houses about s tall
function town(g, x0, x1, yb, s, seed, o = {}) {
  const R = rnd(seed), layers = o.layers || [['#1a1440', 0.85, 1], ['#120e30', 1, 0]];
  for (const [col, k, back] of layers) {
    let x = x0 - s * 0.3;
    while (x < x1 + s * 0.3) {
      const w = s * (0.5 + R() * 0.45), h = s * k * (0.55 + R() * 0.5), roof = w * (0.35 + R() * 0.25), y = yb - h;
      g.fillStyle = col; g.beginPath(); g.moveTo(x, yb); g.lineTo(x, y); g.lineTo(x + w / 2, y - roof); g.lineTo(x + w, y); g.lineTo(x + w, yb); g.fill();
      if (R() < 0.5) { const cx = x + w * (0.2 + R() * 0.5); g.fillRect(cx, y - roof * 0.7, w * 0.1, roof * 0.8); }
      // windows: warm, some dark
      const ww = w * 0.13, wh = h * 0.16;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
        if (R() < (back ? 0.5 : 0.35)) continue;
        const wx = x + w * (0.22 + c * 0.42), wy = y + h * (0.15 + r * 0.28);
        if (wy + wh > yb - 4) continue;
        g.fillStyle = back ? 'rgba(255,190,90,.55)' : '#ffc860'; g.fillRect(wx, wy, ww, wh);
        if (!back) { g.fillStyle = 'rgba(255,200,100,.25)'; g.fillRect(wx - ww * 0.4, wy - wh * 0.3, ww * 1.8, wh * 1.6); }
      }
      x += w * (0.86 + R() * 0.2);
    }
  }
  // the clock tower of the Moonlight Post
  if (o.tower != null) {
    const tx = o.tower, tw = s * 0.55, th = s * 2.1, ty = yb - th;
    g.fillStyle = '#100c2a'; g.fillRect(tx - tw / 2, ty, tw, th);
    g.beginPath(); g.moveTo(tx - tw * 0.62, ty); g.lineTo(tx, ty - tw * 1.1); g.lineTo(tx + tw * 0.62, ty); g.fill();
    g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(tx, ty + tw * 0.55, tw * 0.3, 0, 7); g.fill();
    g.strokeStyle = '#100c2a'; g.lineWidth = tw * 0.05; g.beginPath(); g.moveTo(tx, ty + tw * 0.55); g.lineTo(tx, ty + tw * 0.36); g.moveTo(tx, ty + tw * 0.55); g.lineTo(tx + tw * 0.14, ty + tw * 0.6); g.stroke();
    K().glow(g, tx, ty + tw * 0.55, tw * 0.9, 'rgba(255,230,160,.35)');
    g.fillStyle = '#ffc860'; for (let i = 0; i < 3; i++) g.fillRect(tx - tw * 0.12, ty + tw * (1.2 + i * 0.7), tw * 0.24, tw * 0.36);
  }
}
// a string of festival lanterns hanging between (x0, y0) and (x1, y1), sagging by sag
function lanterns(g, x0, y0, x1, y1, sag, n, size, seed) {
  const R = rnd(seed), P = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag];
  g.strokeStyle = 'rgba(20,10,40,.9)'; g.lineWidth = Math.max(1.5, size * 0.05); g.beginPath();
  for (let i = 0; i <= 30; i++) { const [x, y] = P(i / 30); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  for (let i = 1; i < n; i++) { const [x, y] = P(i / n), k = ['lantern', 'lanternR', 'lanternY'][Math.floor(R() * 3)]; K().glow(g, x, y + size * 0.6, size * 1.1, 'rgba(255,150,60,.35)'); pic(g, k, x, y + size * 0.55, size); }
}
// the magic trail: a sweep of sparkles behind the broom
function trail(g, pts, w, seed) {
  const R = rnd(seed); g.save(); g.lineCap = 'round';
  for (const [c, lw, a] of [['rgba(124,240,255,.25)', w, 1], ['rgba(255,210,63,.45)', w * 0.45, 1]]) { g.strokeStyle = c; g.lineWidth = lw * a; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 4; k++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], t = R(), x = ax + (bx - ax) * t + (R() - 0.5) * w * 1.6, y = ay + (by - ay) * t + (R() - 0.5) * w * 1.6;
    K().twinkle(g, x, y, w * (0.12 + R() * 0.3), R() < 0.5 ? '#fff6c0' : '#bff6ff');
  }
  g.restore();
}
// airmail stripes (red, white, blue, white) along a rectangle's edge, cut at 45°, band b wide
function airmail(g, x, y, w, h, b, r = 0) {
  g.save(); rr(g, x, y, w, h, r); g.clip();
  const step = b * 1.4, cols = [RED, '#fff', BLUE, '#fff'];
  for (let i = -Math.ceil(h / step) - 2, k = 0; i * step < w + h; i++, k++) {
    g.fillStyle = cols[((k % 4) + 4) % 4]; g.beginPath(); const x0 = x + i * step;
    g.moveTo(x0, y + h); g.lineTo(x0 + h, y); g.lineTo(x0 + h + step, y); g.lineTo(x0 + step, y + h); g.fill();
  }
  g.restore();
}
// the letter-paper panels: cream paper, a border of airmail stripes, a faint ruled pattern
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = PAPER; rr(g, x, y, w, h, 10); g.fill(); g.restore();
  airmail(g, x, y, w, h, 10, 10);
  g.fillStyle = PAPER; rr(g, x + 10, y + 10, w - 20, h - 20, 6); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(200,160,110,.16)'); g.fillStyle = gr; rr(g, x + 10, y + 10, w - 20, h - 20, 6); g.fill();
}
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
// a postage stamp: perforated white edge, a coloured face (fn draws inside the face box)
function stamp(g, x, y, w, h, face, fn) {
  const p = Math.max(4, w * 0.035);
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; g.shadowOffsetY = 3;
  g.fillStyle = '#fffaf0'; g.beginPath(); g.rect(x, y, w, h); g.fill(); g.restore();
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let xx = x + p; xx < x + w - p / 2; xx += p * 2.2) { g.beginPath(); g.arc(xx, y, p * 0.6, 0, 7); g.arc(xx, y + h, p * 0.6, 0, 7); g.fill(); }
  for (let yy = y + p; yy < y + h - p / 2; yy += p * 2.2) { g.beginPath(); g.arc(x, yy, p * 0.6, 0, 7); g.arc(x + w, yy, p * 0.6, 0, 7); g.fill(); }
  g.restore();
  const m = p * 1.6; g.fillStyle = face; g.fillRect(x + m, y + m, w - m * 2, h - m * 2);
  if (fn) { g.save(); g.beginPath(); g.rect(x + m, y + m, w - m * 2, h - m * 2); g.clip(); fn(x + m, y + m, w - m * 2, h - m * 2); g.restore(); }
}
// a heading: a stamp-coloured tab with the title, a star either end
function heading(g, s, x, y, w, col) {
  const h = 58; g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, 29); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; rr(g, x, y, w, h, 26); g.fill();
  g.strokeStyle = 'rgba(255,240,200,.5)'; g.lineWidth = 2; g.setLineDash([6, 5]); rr(g, x + 6, y + 6, w - 12, h - 12, 20); g.stroke(); g.setLineDash([]);
  for (const xx of [x + 26, x + w - 26]) { g.fillStyle = GOLD; g.beginPath(); starPath(g, xx, y + h / 2, 11); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
  text(g, s, x + w / 2, y + h / 2 + 2, 34, { font: FD, weight: 400, color: '#fff8e8', max: w - 90, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
function starPath(g, cx, cy, r, k = 0.45) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr0 = i % 2 ? r * k : r; const x = cx + Math.cos(a) * rr0, y = cy + Math.sin(a) * rr0; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }
// a round postmark (two rings, words round the top, a date line across), in ink of col at alpha a
function postmark(g, cx, cy, r, top, mid, col, a = 0.8, rot = -0.2) {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = a; g.strokeStyle = col; g.fillStyle = col;
  g.lineWidth = r * 0.07; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = r * 0.04; g.beginPath(); g.arc(0, 0, r * 0.68, 0, 7); g.stroke();
  g.font = `400 ${r * 0.2}px ${FDL}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ch = Array.from(top), span = Math.min(Math.PI * 1.2, ch.length * 0.19);
  ch.forEach((c, i) => { const an = -Math.PI / 2 - span / 2 + span * (i + 0.5) / ch.length; g.save(); g.rotate(an + Math.PI / 2); g.fillText(c, 0, -r * 0.84); g.restore(); });
  g.font = `400 ${r * 0.24}px ${FDL}`; g.fillText(mid, 0, 0);
  g.lineWidth = r * 0.035; for (const yy of [-r * 0.22, r * 0.22]) { g.beginPath(); g.moveTo(-r * 0.6, yy); g.lineTo(r * 0.6, yy); g.stroke(); }
  // the wavy cancel lines trailing off to the right
  for (let i = 0; i < 4; i++) { g.beginPath(); for (let x = r * 1.1; x < r * 3; x += 2) { const y = -r * 0.45 + i * r * 0.3 + Math.sin(x / r * 4) * r * 0.08; x === r * 1.1 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  g.restore();
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };

// The logo as printed: "BROOM" in gold with a violet rim, slanted like the broom in flight, "EXPRESS" under it in
// festival magenta, a crescent moon hooked on the B, a sweep of magic under both and two stars off the last S
function logo(g, cx, cy, maxW, size) {
  let sz = size;
  const meas = () => { g.font = `400 ${sz}px ${FDL}`; return g.measureText('BROOM').width * 1.12; };
  while (meas() > maxW * 0.92 && sz > 10) sz -= 1;
  const esz = sz * 0.6, yB = cy - sz * 0.3, yE = cy + sz * 0.5, W = meas();
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  // the sweep of magic under the words
  { const x0 = cx - W * 0.56, x1 = cx + W * 0.56, y0 = yE + esz * 0.78;
    g.lineCap = 'round';
    const path = () => { g.beginPath(); g.moveTo(x0, y0 + esz * 0.05); g.quadraticCurveTo(cx - W * 0.05, y0 + esz * 0.42, x1, y0 - esz * 0.42); };
    for (const [c, lw] of [['rgba(124,240,255,.35)', esz * 0.26], ['rgba(255,210,63,.85)', esz * 0.09]]) { g.strokeStyle = c; g.lineWidth = lw; path(); g.stroke(); }
    const R = rnd(7); for (let i = 0; i < 12; i++) { const t = R(), u = 1 - t, x = u * u * x0 + 2 * u * t * (cx - W * 0.05) + t * t * x1, y = u * u * (y0 + esz * 0.05) + 2 * u * t * (y0 + esz * 0.42) + t * t * (y0 - esz * 0.42) + (R() - 0.5) * esz * 0.4; K().twinkle(g, x, y, esz * (0.05 + R() * 0.09), R() < 0.5 ? '#fff6c0' : '#bff6ff'); } }
  const word = (s, y, fs, fill, rim, slant) => {
    g.save(); g.translate(cx, y); g.transform(1, 0, -slant, 1, 0, 0);
    g.font = `400 ${fs}px ${FDL}`;
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = fs * 0.34; g.strokeText(s, fs * 0.04, fs * 0.08); g.fillText(s, fs * 0.04, fs * 0.08);   // the drop shadow
    g.strokeStyle = INK; g.lineWidth = fs * 0.3; g.strokeText(s, 0, 0);
    g.strokeStyle = rim; g.lineWidth = fs * 0.16; g.strokeText(s, 0, 0);
    const gr = g.createLinearGradient(0, -fs * 0.45, 0, fs * 0.45); fill.forEach((c, i) => gr.addColorStop(i / (fill.length - 1), c)); g.fillStyle = gr; g.fillText(s, 0, 0);
    // a shine across the top half
    g.save(); g.beginPath(); g.rect(-fs * 4, -fs * 0.5, fs * 8, fs * 0.3); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillText(s, 0, 0); g.restore();
    g.restore();
  };
  word('BROOM', yB, sz, ['#fff6c0', '#ffd23f', '#f09a1a', '#c8601a'], '#7a3ac8', 0.16);
  word('EXPRESS', yE, esz, ['#ffd0f0', '#ff6ac0', '#c82a8a'], '#4a2a9a', 0.14);
  // the crescent moon hooked on the B, two stars off the S
  { const mx = cx - W * 0.47, my = yB - sz * 0.42, mr = sz * 0.24, ow = sz * 0.045, ix = mx + mr * 0.42, iy = my - mr * 0.32, ir = mr * 0.8;
    const cres = (r, ri, col) => { g.save(); g.beginPath(); g.arc(mx, my, r, 0, 7); g.clip(); g.beginPath(); g.arc(mx, my, r, 0, 7); g.arc(ix, iy, ri, 0, 7, true); g.fillStyle = col; g.fill('evenodd'); g.restore(); };
    cres(mr + ow, ir - ow, INK); cres(mr, ir, '#fff2b0');
    for (const [sx, sy, sr] of [[cx + W * 0.56, yE - esz * 0.5, esz * 0.32], [cx + W * 0.66, yE - esz * 0.05, esz * 0.2]]) { g.beginPath(); starPath(g, sx, sy, sr); g.fillStyle = '#ffe27a'; g.fill(); g.strokeStyle = INK; g.lineWidth = sr * 0.18; g.stroke(); } }
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, [[0, '#0a0824'], [0.18, '#1e1650'], [0.3, '#4a2a7a'], [0.36, '#22185a'], [1, '#0e0a28']]);
  K().stars(g, 0, 0, w, 600, 90, 3, '#fff6d8');
  logo(g, w / 2, 98, iw - 10, 92);
  text(g, 'THE NIGHT POST', w / 2, 214, 22, { font: FDL, weight: 400, color: '#ffe27a', ls: 4, max: iw - 20 });
  // the scene: the full moon behind, the town, lanterns, Pechka on her broom through a ring
  g.save(); g.beginPath(); g.rect(14, 232, w - 28, 362); g.clip();
  moonAt(g, w * 0.66, 330, 78);
  lanterns(g, -10, 250, w + 10, 270, 40, 7, 30, 4);
  town(g, 0, w, 600, 118, 11, { tower: w * 0.18 });
  pic(g, 'ring', w * 0.82, 420, 110, { alpha: 0.95 });
  trail(g, [[-10, 520], [80, 494], [170, 470], [230, 450]], 24, 5);
  pic(g, 'pechW', w * 0.5, 432, 200, { shadow: 'rgba(10,0,30,.55)' });
  pic(g, 'balloonY', w * 0.1, 330, 70, { rot: -0.1 }); pic(g, 'balloon', w * 0.92, 300, 60, { rot: 0.12 });
  g.restore();
  // the catch line on an airmail ribbon
  let y = 588;
  g.fillStyle = INK; g.beginPath(); g.moveTo(m - 10, y - 4); g.lineTo(w - m + 10, y - 4); g.lineTo(w - m - 6, y + 36); g.lineTo(w - m + 10, y + 76); g.lineTo(m - 10, y + 76); g.lineTo(m + 6, y + 36); g.closePath(); g.fill();
  g.save(); g.beginPath(); g.moveTo(m - 4, y); g.lineTo(w - m + 4, y); g.lineTo(w - m - 12, y + 36); g.lineTo(w - m + 4, y + 72); g.lineTo(m - 4, y + 72); g.lineTo(m + 12, y + 36); g.closePath(); g.clip();
  airmail(g, m - 10, y, iw + 20, 72, 9); g.fillStyle = PAPER; g.fillRect(m - 10, y + 9, iw + 20, 54); g.restore();
  { const th = para(g, T('tag'), 0, 0, iw - 70, 25, { measure: true, lh: 1.15 }); para(g, T('tag'), w / 2, y + 36 - th / 2, iw - 70, 25, { color: '#7a1a3a', lh: 1.15 }); }
  // how to play: three numbered steps
  y = section(g, m, 682, iw, g => {
    y = 702; heading(g, T('how'), m + 22, y, iw - 44, ['#e8406a', '#a01a4a']); y += 80;
    const step = (n, k, draw, ih) => {
      const th = para(g, T(k), m + 72, y, iw - 196, 24, { align: 'left', measure: true }), bh = Math.max(ih + 8, th + 8);
      num(g, n, m + 44, y + 20, ['#2ab8c8', '#e8a020', '#8a4ad8'][n - 1]); para(g, T(k), m + 72, y, iw - 196, 24, { align: 'left' });
      draw(w - m - 62, y + bh / 2 - 2); y += bh + 14;
    };
    step(1, 's1', (cx, cy) => { pic(g, 'cpgate', cx, cy - 4, 92); pic(g, 'mstar', cx + 40, cy + 34, 40); }, 100);
    step(2, 's2', (cx, cy) => { pic(g, 'win', cx, cy, 110); text(g, 'NOW!', cx, cy + 56, 22, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: 6 }); }, 120);
    step(3, 's3', (cx, cy) => { pic(g, 'crow', cx - 4, cy - 20, 52); pic(g, 'bell', cx + 22, cy + 28, 56); }, 104);
    return y + 4; });
  // controls
  y += 18; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 20; heading(g, T('ctl'), m + 22, y, iw - 44, ['#4a6ad8', '#22348a']); y += 78;
    const lx = m + 100;
    pic(g, 'lever', lx, y + 72, 140);
    g.fillStyle = INK; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(lx + dx * 74, y + 62 + dy * 68); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 268, bx = m + 388;
    pic(g, 'btnA', ax, y + 56, 62); text(g, 'A', ax, y + 50, 30, { font: FDL, weight: 400, color: '#fff' });
    pic(g, 'btnB', bx, y + 56, 62); text(g, 'B', bx, y + 50, 30, { font: FDL, weight: 400, color: INK });
    text(g, N('brBoost'), ax, y + 104, 26, { max: 118 }); text(g, N('brThrow'), bx, y + 104, 26, { max: 118 });
    y += 160;
    text(g, N('brFly'), lx, y + 4, 26, { max: 200 }); y += 34;
    // the boost tip: magic and the ring that brings it back
    { const th = para(g, T('tip'), 0, 0, iw - 196, 24, { measure: true }), nh = Math.max(116, th + 30);
      g.fillStyle = '#e6f6fa'; rr(g, m + 20, y, iw - 40, nh, 12); g.fill(); g.strokeStyle = '#9ad6e6'; g.lineWidth = 2; rr(g, m + 20, y, iw - 40, nh, 12); g.stroke();
      pic(g, 'ring', m + 86, y + nh / 2, nh - 26);
      { const bw = 74, bx2 = m + 86 - bw / 2, by = y + nh - 20; g.fillStyle = INK; rr(g, bx2 - 2, by - 2, bw + 4, 14, 7); g.fill(); const gr = g.createLinearGradient(bx2, 0, bx2 + bw, 0); gr.addColorStop(0, '#7cf0ff'); gr.addColorStop(1, '#c87aff'); g.fillStyle = gr; rr(g, bx2, by, bw * 0.7, 10, 5); g.fill(); }
      para(g, T('tip'), m + 154, y + nh / 2 - th / 2, iw - 196, 24, { align: 'left', color: '#1a5a7a' });
      y += nh + 18; }
    return y; });
  // footer: the price as a postage stamp, cancelled with the post's mark; the town behind, the postmaster and Susu either side
  const fy = Math.max(y + 24, h - 170);
  if (fy - y > 120) {
    const top = Math.max(y + 14, fy - 230);
    g.save(); g.beginPath(); g.rect(14, top, w - 28, h - top - 14); g.clip();
    K().glow(g, w / 2, fy + 40, 260, 'rgba(255,170,90,.22)');
    town(g, 0, w, fy + 70, 80, 23, { tower: w * 0.5, layers: [['#1c1446', 0.85, 1], ['#140e34', 1, 0]] });
    g.restore();
    pic(g, 'owlS', m + 64, fy + 40, 150, { shadow: 'rgba(0,0,0,.5)' });
    pic(g, 'susuH', w - m - 56, fy + 66, 96, { flip: true, shadow: 'rgba(0,0,0,.5)' });
  }
  y = fy;
  stamp(g, w / 2 - 120, y, 240, 104, '#7a3ac8', (x, yy, ww, hh) => {
    const gr = g.createLinearGradient(0, yy, 0, yy + hh); gr.addColorStop(0, '#9a5ae0'); gr.addColorStop(1, '#4a2290'); g.fillStyle = gr; g.fillRect(x, yy, ww, hh);
    K().stars(g, x, yy, ww, hh, 18, 9, '#fff6d8');
    pic(g, 'moon', x + 40, yy + hh / 2, 54);
    text(g, T('play'), x + ww / 2 + 22, yy + hh * 0.34, 24, { font: FD, weight: 400, color: '#fff8e8', max: ww - 100 });
    text(g, '¥100', x + ww / 2 + 22, yy + hh * 0.7, 34, { font: FDL, weight: 400, color: '#ffe27a', stroke: INK, sw: 6 });
  });
  postmark(g, w / 2 + 104, y + 26, 30, 'MOONLIGHT POST', '★', 'rgba(20,10,40,1)', 0.55, 0.25);
  text(g, '© 2026 CALMDUST', w / 2, y + 136, 18, { font: FDL, weight: 400, color: 'rgba(255,240,210,.6)' });
  return y + 150 - h;
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, [[0, '#0c0a2a'], [0.22, '#2a1a62'], [0.3, '#5a2a7a'], [0.38, '#1e1650'], [1, '#0e0a28']]);
  K().stars(g, 0, 0, w, 640, 80, 29, '#fff6d8');
  text(g, T('cast'), w / 2, 70, 48, { font: FD, weight: 400, color: '#fff8e8', stroke: '#7a3ac8', sw: 12, max: iw - 20 });
  // Pechka: on her broom across the moon, the town under her
  { const cx = w / 2, cy = 300;
    g.save(); g.beginPath(); g.arc(cx, cy - 4, 184, 0, 7); g.clip();
    sky(g, cx - 190, cy - 190, 380, 380, [[0, '#2a1a62'], [0.7, '#6a3a9a'], [1, '#c8708a']]);
    K().rays(g, cx, cy - 4, 24, 260, 'rgba(255,230,160,.08)');
    moonAt(g, cx + 40, cy - 40, 92);
    town(g, cx - 190, cx + 190, cy + 190, 70, 17, { tower: cx - 110 });
    lanterns(g, cx - 200, cy + 60, cx + 200, cy + 40, 30, 6, 22, 8);
    g.restore();
    g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy - 4, 184, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy - 4, 194, 0, 7); g.stroke();
    pic(g, 'pechW', cx - 4, cy + 22, 280, { shadow: 'rgba(0,0,0,.45)' });
    // the name: a ribbon of letter paper over the bottom of the circle
    const py = 470; g.fillStyle = INK; rr(g, m + 14, py, iw - 28, 74, 12); g.fill();
    g.save(); rr(g, m + 18, py + 4, iw - 36, 66, 9); g.clip(); airmail(g, m + 18, py + 4, iw - 36, 66, 8); g.fillStyle = PAPER; g.fillRect(m + 26, py + 12, iw - 52, 50); g.restore();
    text(g, N('brNPechka'), w / 2, py + 30, 30, { font: FD, weight: 400, color: '#5a2a9a', max: iw - 90 });
    text(g, T('pechT'), w / 2, py + 54, 17, { color: '#8a5a7a', max: iw - 90 });
  }
  let y = 560;
  y += para(g, quote(T('pechQ')), w / 2, y, iw - 40, 25, { color: '#ffe0f0' }) + 16;
  // Susu and the postmaster
  y = section(g, m, y, iw, g => {
    y += 22;
    const row = (k, ih, name, title, line, col) => {
      const tw = iw - 176, th = para(g, line, 0, 0, tw, 22, { measure: true }), bh = Math.max(ih + 4, th + 62);
      pic(g, k, m + 80, y + bh / 2, ih);
      text(g, name, m + 150, y + 18, 28, { font: FD, weight: 400, color: col, align: 'left', max: tw });
      text(g, title, m + 150, y + 46, 17, { color: '#8a6a7a', align: 'left', max: tw });
      para(g, line, m + 150, y + 62, tw, 22, { align: 'left' });
      y += bh + 14;
    };
    row('susuH', 104, N('brNSusu'), T('susuT'), T('susuL'), '#2a2440');
    row('owlS', 126, N('brNOwl'), T('owlT'), quote(T('owlQ')), '#2a3a8a');
    return y + 4; });
  // on the route: eight across two rows
  y += 18; y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('route'), m + 22, y, iw - 44, ['#2ab8c8', '#1a6a8a']); y += 74;
    const X4 = i => m + 18 + (iw - 36) * (i + 0.5) / 4, cw = (iw - 36) / 4 - 4;
    const row = (L) => {
      L.forEach(([k, ih, name, desc, col], i) => {
        const x = X4(i); pic(g, k, x, y + 42, ih);
        text(g, T(name), x, y + 94, 19, { color: INK, max: cw });
        text(g, T(desc), x, y + 118, 16, { color: col, max: cw });
      });
      y += 144;
    };
    row([['ring', 70, 'kRing', 'dRing', '#1a8ab0'], ['gold', 70, 'kGold', 'dGold', '#c87a10'], ['win', 78, 'kWin', 'dWin', '#c8601a'], ['mstar', 62, 'kStar', 'dStar', '#1a8ab0']]);
    row([['crow', 44, 'kCrow', 'dCrow', RED], ['bell', 70, 'kBell', 'dBell', RED], ['wash', 46, 'kWash', 'dWash', RED], ['fw', 82, 'kFw', 'dFw', RED]]);
    return y + 6; });
  // score
  y += 18; y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('sc'), m + 22, y, iw - 44, ['#f0a020', '#b0600a']); y += 72 + 22;
    const row = (k, ih, label, pts, col = RED) => {
      if (k) pic(g, k, m + 56, y, ih);
      g.font = `400 24px ${FDL}`; const pw = g.measureText(pts).width, lx = k ? m + 96 : m + 34, lw = w - m - 30 - pw - 14 - lx;
      const th = para(g, label, 0, 0, lw, 21, { measure: true, lh: 1.15 });
      para(g, label, lx, y - th / 2, lw, 21, { align: 'left', lh: 1.15 });
      text(g, pts, w - m - 30, y, 24, { font: FDL, weight: 400, align: 'right', color: col });
      y += Math.max(38, th + 10);
    };
    // the deliveries: three grades
    for (const [wd, p, c] of [['PERFECT!', '3000', '#e8a010'], ['GOOD!', '1500', '#c82a8a'], ['OK', '700', '#3a7ab0']]) {
      text(g, wd, m + 34, y, 24, { font: FDL, weight: 400, align: 'left', color: c, stroke: INK, sw: 5 });
      text(g, p, w - m - 30, y, 24, { font: FDL, weight: 400, align: 'right', color: RED }); y += 34;
    }
    y += 6;
    row('ring', 34, T('ring'), '100');
    row('gold', 34, T('kGold'), '1000');
    row('balloon', 40, T('kBalloon'), '500');
    row(null, 0, T('low'), '+10');
    row(null, 0, T('under'), '1000');
    // the district's bonuses on a little ledger
    y += 2; g.strokeStyle = '#d8c4a0'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(m + 30, y - 18); g.lineTo(w - m - 30, y - 18); g.stroke(); g.setLineDash([]);
    row(null, 0, T('bAll'), '10000', '#5a2a9a'); row(null, 0, T('bNo'), '5000', '#5a2a9a'); row(null, 0, T('bRings'), '5000', '#5a2a9a'); row(null, 0, T('tLeft'), '100', '#5a2a9a');
    y += 4;
    g.fillStyle = '#fff0c4'; rr(g, m + 20, y - 8, iw - 40, 50, 25); g.fill();
    text(g, T('ext'), w / 2, y + 17, 22, { color: '#a85200', max: iw - 64 });
    return y + 58; });
  // a string of lanterns along the bottom
  y = Math.max(y + 10, h - 70);
  lanterns(g, -10, y, w + 10, y + 8, 22, 7, 24, 21);
  return y + 50 - h;
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  sky(g, 0, 0, w, h, [[0, '#0a0824'], [0.5, '#2a1a62'], [0.85, '#6a3a8a'], [1, '#c8708a']]);
  K().stars(g, 0, 0, w, h * 0.7, 140, 5, '#fff6d8');
  moonAt(g, w * 0.84, h * 0.4, h * 0.3);
  lanterns(g, -20, h * 0.1, w * 0.36, h * 0.18, h * 0.16, 6, h * 0.12, 3);
  lanterns(g, w * 0.64, h * 0.14, w + 20, h * 0.06, h * 0.14, 5, h * 0.11, 6);
  town(g, 0, w, h * 1.02, h * 0.3, 2, { tower: w * 0.075 });
  // Pechka on the left, a trail behind her, through a ring; balloons and a ring on the right
  trail(g, [[-20, h * 0.9], [w * 0.06, h * 0.78], [w * 0.12, h * 0.66]], h * 0.06, 2);
  pic(g, 'pech', w * 0.17, h * 0.55, h * 0.82, { shadow: 'rgba(10,0,30,.5)' });
  pic(g, 'gold', w * 0.31, h * 0.36, h * 0.3, { alpha: 0.9 });
  pic(g, 'ring', w * 0.74, h * 0.62, h * 0.36); pic(g, 'balloonB', w * 0.94, h * 0.62, h * 0.4, { rot: 0.1 }); pic(g, 'balloon', w * 0.97, h * 0.3, h * 0.3, { rot: 0.16 });
  logo(g, w / 2, h * 0.44, w * 0.36, h * 0.44);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (the front edge on the right; the upper right is cut away for the screen): a picture-book
// poster — the giant full moon, Pechka crossing it on her broom with Susu and the parcels, lanterns rising over the
// rooftops and the clock tower of the Moonlight Post, the title, and the postmaster at his window with a letter
function side(g, w, h, s, safe) {
  const B = K();
  sky(g, 0, 0, w, h, [[0, '#08061e'], [0.25, '#1a1450'], [0.5, '#3a2470'], [0.66, '#7a3a8a'], [0.72, '#2a1a5a'], [1, '#0a0820']]);
  B.stars(g, 0, 0, w, h * 0.55, 220, 5, '#fff6d8');
  // the moon, huge
  moonAt(g, w * 0.46, h * 0.215, w * 0.32);
  // lanterns rising (the festival has begun somewhere): little glowing ones drifting up
  { const R = rnd(31); for (let i = 0; i < 34; i++) { const x = R() * w, y = h * (0.04 + R() * 0.48), s2 = w * (0.018 + R() * 0.03); B.glow(g, x, y, s2 * 2.6, 'rgba(255,150,60,.4)'); pic(g, ['lantern', 'lanternY', 'lanternR'][i % 3], x, y, s2 * 2, { rot: (R() - 0.5) * 0.3, alpha: 0.85 }); } }
  // Pechka crossing the moon, her trail behind
  trail(g, [[-20, h * 0.4], [w * 0.15, h * 0.34], [w * 0.3, h * 0.29]], w * 0.05, 9);
  pic(g, 'pech', w * 0.52, h * 0.24, w * 0.5, { rot: -0.08, shadow: 'rgba(10,0,30,.55)' });
  pic(g, 'gold', w * 0.84, h * 0.36, w * 0.16, { rot: 0.1 }); pic(g, 'ring', w * 0.2, h * 0.43, w * 0.12, { rot: -0.1 });
  pic(g, 'balloonB', w * 0.12, h * 0.16, w * 0.1, { rot: -0.1 }); pic(g, 'balloon', w * 0.2, h * 0.2, w * 0.08, { rot: 0.1 });
  // the town at night below: two depths of roofs, the clock tower, lantern strings across the street
  lanterns(g, -20, h * 0.69, w + 20, h * 0.72, h * 0.035, 7, w * 0.04, 12);
  town(g, 0, w, h * 0.86, w * 0.15, 41, { layers: [['#241a52', 0.85, 1], ['#16103a', 1, 0]] });
  // the street: cobbles fading into the dark, puddles of window light
  { const gr = g.createLinearGradient(0, h * 0.86, 0, h); gr.addColorStop(0, '#2a1e4a'); gr.addColorStop(1, '#0c0820'); g.fillStyle = gr; g.fillRect(0, h * 0.86, w, h * 0.14);
    const R = rnd(44); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 260; i++) { const y = h * (0.865 + R() * 0.13), x = R() * w, s2 = w * 0.012 * (1 + (y / h - 0.86) * 4); g.beginPath(); g.ellipse(x, y, s2, s2 * 0.45, 0, 0, 7); g.fill(); }
    for (const x of [0.2, 0.5, 0.75]) B.glow(g, w * x, h * 0.9, w * 0.14, 'rgba(255,180,80,.18)'); }
  // the title (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.565, F = B.fit ? B.fit(safe, w, ly - w * 0.16, ly + w * 0.18) : { cx: w / 2, w };
  const sz = logo(g, F.cx, ly, Math.min(w * 0.86, F.w), w * 0.16);
  text(g, 'THE NIGHT POST', F.cx, ly + sz * 1.42, w * 0.038, { font: FDL, weight: 400, color: '#ffe9a8', stroke: INK, sw: w * 0.012, ls: 5, max: F.w * 0.9 });
  // the postmaster at the bottom left with his letter, Susu on the right
  B.glow(g, w * 0.2, h * 0.86, w * 0.26, 'rgba(255,200,110,.3)');
  pic(g, 'owl', w * 0.2, h * 0.88, w * 0.36, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'parcel', w * 0.44, h * 0.955, w * 0.1); pic(g, 'letter', w * 0.53, h * 0.965, w * 0.08, { rot: 0.2 });
  // an airmail plate: the post's name
  { const px = w * 0.74, py = h * 0.95, pw = w * 0.42, ph = w * 0.075;
    g.fillStyle = INK; rr(g, px - pw / 2 - 4, py - ph / 2 - 4, pw + 8, ph + 8, 10); g.fill();
    airmail(g, px - pw / 2, py - ph / 2, pw, ph, ph * 0.16, 8); g.fillStyle = PAPER; rr(g, px - pw / 2 + ph * 0.16, py - ph / 2 + ph * 0.16, pw - ph * 0.32, ph * 0.68, 4); g.fill();
    text(g, 'MOONLIGHT POST', px, py + 1, ph * 0.36, { font: FDL, weight: 400, color: '#2a3a8a', max: pw - ph * 0.6, ls: 2 }); }
  postmark(g, w * 0.86, h * 0.6, w * 0.06, 'LANTERN NIGHT', '★', '#ffe9a8', 0.4, -0.2);
  B.vignette(g, w, h, 0.4);
  B.grain(g, w, h, 5000, 0.05, 7);
}
function panel(g, w, h, L) {
  // a deep violet panel with a star field, airmail stripes along the front edge
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a1a5a'); gr.addColorStop(1, '#140e30'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  K().stars(g, 0, 0, w, h - 60, 160, 13, '#fff6d8');
  airmail(g, 0, h - 46, w, 46, 16); g.fillStyle = GOLD; g.fillRect(0, h - 52, w, 6);
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,200,58,.5)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = 'rgba(255,200,58,.75)'; g.beginPath(); g.moveTo(0, -112); g.lineTo(10, -96); g.lineTo(-10, -96); g.fill(); g.restore(); }
  text(g, N('brFly'), lx, ly + 134, 28, { color: '#ffe9a8', max: 320 });
  const lab = (xy, s, col) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + 106, 28, { color: col, max: 220 }); };
  lab(L.a, 'A  ' + N('brBoost'), '#ff7aa8'); lab(L.b, 'B  ' + N('brThrow'), '#ffd23f');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.53, h * 0.62, w * 0.24, 70);
  pic(g, 'pechS', w * 0.33, h * 0.62, 150);
}

window.BROOM_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) {
    const fn = s === 'L' ? cardHow : cardCast; let over = 0;
    for (FS = 1; FS > 0.7; FS -= 0.05) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.restore(); over = fn(g, w, h); if (over <= 0) break; }
    if (over > 0) console.warn('broom cab: card', s, 'runs over', CAB.lang, Math.round(over));
    FS = 1;
  },
  panel,
});
})();
