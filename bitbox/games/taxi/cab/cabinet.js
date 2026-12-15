/* GHOST TAXI — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art and
   the control panel overlay. Illustrated (cab/art.js), set in print fonts, in the player's language. app.js hands these
   to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the language changes.
   The print set is a night cab company: a festival night of lanterns over old rooftops, receipt paper from the
   taxi meter edged with the cab's chequer band, roof-sign headings and a dispatch stamp. claude/bitbox-taxi-spec.md §8. */
(function () {
'use strict';
const A = window.TAXI_ART;
/* ---------------- words (14 languages; the cast's names and the controls come from the game's i18n.js) ---------------- */
const TX = {
  ja: { tag: '夜明けの鐘が鳴る前に、お客さんをみんな家まで！', how: 'あそびかた', s1: 'ヒノコについて緑の光へ。光の中で止まると、幽霊のお客さんが乗ってくる', s2: '行き先は金の光。ろうそくが燃えつきる前に着けば、早いほどチップが増える。光のまん中で止まれば PERFECT STOP！', s3: '地区のノルマを時間内に届けよう。届けるたびに時間がのびる。車や障害物はスピリットダッシュですり抜けられる', ctl: 'そうさ', tip: 'ダッシュ1回で、スピリットを3分の1使う。ドリフトでたまる', cast: 'キャラクター', tomT: '新米の幽霊タクシー運転手', tomQ: 'おじいちゃんのタクシー、まだ走れるよ！', hinT: '道案内のひとだま', hinL: '次に行く光へ、先に飛んで教えてくれる', moiT: '幽霊タクシー営業所の配車係', moiQ: '夜明けの鐘までに、みんなを家へ送ってあげて', fares: '今夜のお客さん', hz: '道のじゃまもの', dGranny: '昔の家へ', dBones: 'ちょっとカタカタ', dChochin: '舌の出た提灯', dKnight: 'かぶとを抱えて', dBride: '結婚式に遅刻', dKasa: '一本足のかさ', dNeko: 'チップをはずむ', kCat: '黒ねこ', dCat: '道を横切る', kLion: '獅子舞', dLion: '道いっぱい', kWorks: '工事中', dWorks: '道の半分', kPump: 'かぼちゃ', dPump: '坂を転がる', kPuddle: '水たまり', dPuddle: 'くるっと回る', kSkel: 'がいこつ', dSkel: '横断中', sc: '得点表', base: '運賃（遠いほど高い）', tipL: 'チップ（運賃×）', perf: 'PERFECT STOP', thru: 'ダッシュですり抜け', bSafe: 'ぶつけずにクリア', bPerf: 'PERFECT STOP 1回ごと', tLeft: '残り時間 1秒ごとに', ext: '10万点ごとに＋10秒', play: '1プレイ' },
  en: { tag: 'Get every ghost home before the dawn bell rings!', how: 'HOW TO PLAY', s1: 'Follow Hinoko to the green light. Stop inside it and a ghostly fare gets in.', s2: 'Drive to the gold light before the candle burns out: the sooner, the bigger the tip. Stop dead in the middle for a PERFECT STOP!', s3: 'Bring the district’s souls home in time: every ride adds time. Spirit Dash goes right through cars and anything in the way.', ctl: 'CONTROLS', tip: 'One dash uses a third\nof the spirit. Drifts fill it.', cast: 'CHARACTERS', tomT: 'Rookie ghost cab driver', tomQ: 'Grandpa’s cab still runs!', hinT: 'The guide wisp', hinL: 'Flies ahead to the next light to show the way.', moiT: 'Dispatcher of the Ghost Cab Co.', moiQ: 'Take them all home before the dawn bell, dear.', fares: 'TONIGHT’S FARES', hz: 'IN THE WAY', dGranny: 'To her old house', dBones: 'A bit rattly', dChochin: 'Lantern, tongue out', dKnight: 'Holds his helmet', dBride: 'Late to her wedding', dKasa: 'One leg, one eye', dNeko: 'Tips well', kCat: 'Black cat', dCat: 'Crosses the road', kLion: 'Lion dance', dLion: 'Takes the road', kWorks: 'Road works', dWorks: 'Half the street', kPump: 'Pumpkin', dPump: 'Rolls downhill', kPuddle: 'Puddle', dPuddle: 'Spins you round', kSkel: 'Skeleton', dSkel: 'Walks across', sc: 'SCORE', base: 'Fare (further pays more)', tipL: 'Tip (× fare)', perf: 'PERFECT STOP', thru: 'Dash through', bSafe: 'Cleared without a bump', bPerf: 'Each PERFECT STOP', tLeft: 'Time left, per second', ext: '+10 sec every 100000 points', play: '1 PLAY' },
  zh: { tag: '在黎明钟声响起前，把每位乘客送回家！', how: '玩法', s1: '跟着火之子去绿色光柱。在光里停下，幽灵乘客就会上车', s2: '目的地是金色光柱。蜡烛燃尽前送到，越快小费越多。正好停在中央就是 PERFECT STOP！', s3: '在时限内送完本区的灵魂，每送一位都会加时。灵魂冲刺能穿过车辆和障碍物', ctl: '操作', tip: '每次冲刺消耗三分之一灵力。\n漂移可以积攒', cast: '角色', tomT: '新手幽灵出租车司机', tomQ: '爷爷的出租车还能跑！', hinT: '引路的鬼火', hinL: '先飞到下一道光那里为你带路', moiT: '幽灵出租车行的调度员', moiQ: '在黎明钟声前，把大家都送回家吧', fares: '今晚的乘客', hz: '路上的障碍', dGranny: '回老家', dBones: '有点咔嗒响', dChochin: '吐舌头的灯笼', dKnight: '抱着头盔', dBride: '婚礼要迟到了', dKasa: '独脚伞妖', dNeko: '小费给得多', kCat: '黑猫', dCat: '横穿马路', kLion: '舞狮', dLion: '占满整条路', kWorks: '施工中', dWorks: '占半条路', kPump: '南瓜', dPump: '滚下坡', kPuddle: '水坑', dPuddle: '会打转', kSkel: '骷髅', dSkel: '正在过马路', sc: '得分表', base: '车费（越远越高）', tipL: '小费（车费×）', perf: 'PERFECT STOP', thru: '冲刺穿过', bSafe: '无碰撞通关', bPerf: '每次 PERFECT STOP', tLeft: '剩余时间 每秒', ext: '每10万分 +10秒', play: '1局' },
  'zh-TW': { tag: '在黎明鐘聲響起前，把每位乘客送回家！', how: '玩法', s1: '跟著火之子去綠色光柱。在光裡停下，幽靈乘客就會上車', s2: '目的地是金色光柱。蠟燭燃盡前送到，越快小費越多。正好停在中央就是 PERFECT STOP！', s3: '在時限內送完本區的靈魂，每送一位都會加時。靈魂衝刺能穿過車輛和障礙物', ctl: '操作', tip: '每次衝刺消耗三分之一靈力。\n甩尾可以累積', cast: '角色', tomT: '新手幽靈計程車司機', tomQ: '爺爺的計程車還能跑！', hinT: '引路的鬼火', hinL: '先飛到下一道光那裡為你帶路', moiT: '幽靈計程車行的調度員', moiQ: '在黎明鐘聲前，把大家都送回家吧', fares: '今晚的乘客', hz: '路上的障礙', dGranny: '回老家', dBones: '有點喀噠響', dChochin: '吐舌頭的燈籠', dKnight: '抱著頭盔', dBride: '婚禮要遲到了', dKasa: '獨腳傘妖', dNeko: '小費給得多', kCat: '黑貓', dCat: '橫越馬路', kLion: '舞獅', dLion: '占滿整條路', kWorks: '施工中', dWorks: '占半條路', kPump: '南瓜', dPump: '滾下坡', kPuddle: '水坑', dPuddle: '會打轉', kSkel: '骷髏', dSkel: '正在過馬路', sc: '得分表', base: '車資（越遠越高）', tipL: '小費（車資×）', perf: 'PERFECT STOP', thru: '衝刺穿過', bSafe: '無碰撞過關', bPerf: '每次 PERFECT STOP', tLeft: '剩餘時間 每秒', ext: '每10萬分 +10秒', play: '1局' },
  ko: { tag: '새벽 종이 울리기 전에 손님을 모두 집으로!', how: '플레이 방법', s1: '히노코를 따라 초록 빛으로. 빛 안에서 멈추면 유령 손님이 탄다', s2: '목적지는 금빛. 촛불이 다 타기 전에 도착하면 빠를수록 팁이 많다. 빛 한가운데 멈추면 PERFECT STOP!', s3: '시간 안에 구역의 영혼을 모두 데려다주자. 태울 때마다 시간이 는다. 스피릿 대시는 차와 장애물을 통과한다', ctl: '조작', tip: '대시 한 번에 스피릿 3분의 1.\n드리프트로 채운다', cast: '캐릭터', tomT: '신참 유령 택시 기사', tomQ: '할아버지 택시, 아직 달릴 수 있어!', hinT: '길 안내 도깨비불', hinL: '다음 빛으로 먼저 날아가 길을 알려 준다', moiT: '유령 택시 영업소 배차 담당', moiQ: '새벽 종 전에 모두 집에 데려다주렴', fares: '오늘 밤 손님', hz: '길의 방해물', dGranny: '옛집으로', dBones: '좀 달그락', dChochin: '혀 내민 등롱', dKnight: '투구를 안고', dBride: '결혼식에 지각', dKasa: '외다리 우산', dNeko: '팁이 후하다', kCat: '검은 고양이', dCat: '길을 건넌다', kLion: '사자춤', dLion: '길을 꽉 채운다', kWorks: '공사 중', dWorks: '길의 절반', kPump: '호박', dPump: '언덕을 구른다', kPuddle: '물웅덩이', dPuddle: '빙글 돈다', kSkel: '해골', dSkel: '횡단 중', sc: '점수표', base: '요금 (멀수록 비싸다)', tipL: '팁 (요금×)', perf: 'PERFECT STOP', thru: '대시로 통과', bSafe: '무사고 클리어', bPerf: 'PERFECT STOP 1회마다', tLeft: '남은 시간 1초마다', ext: '10만 점마다 +10초', play: '1플레이' },
  es: { tag: '¡Lleva a cada fantasma a casa antes de la campana del alba!', how: 'CÓMO JUGAR', s1: 'Sigue a Hinoko hasta la luz verde. Para dentro y sube un pasajero fantasma.', s2: 'Ve a la luz dorada antes de que se apague la vela: cuanto antes, más propina. ¡Para justo en el centro para un PERFECT STOP!', s3: 'Lleva a casa las almas del distrito a tiempo: cada viaje suma tiempo. El turbo espiritual atraviesa coches y obstáculos.', ctl: 'CONTROLES', tip: 'Cada turbo gasta un tercio\ndel espíritu. Los derrapes lo recargan.', cast: 'PERSONAJES', tomT: 'Taxista fantasma novata', tomQ: '¡El taxi del abuelo aún funciona!', hinT: 'El fuego guía', hinL: 'Vuela a la siguiente luz para mostrar el camino.', moiT: 'Operadora de la Cía. de Taxis Fantasma', moiQ: 'Llévalos a todos a casa antes del alba, querida.', fares: 'PASAJEROS DE HOY', hz: 'EN EL CAMINO', dGranny: 'A su antigua casa', dBones: 'Algo traqueteante', dChochin: 'Farol con lengua', dKnight: 'Lleva su yelmo', dBride: 'Tarde a su boda', dKasa: 'Una pata, un ojo', dNeko: 'Da buena propina', kCat: 'Gato negro', dCat: 'Cruza la calle', kLion: 'Danza del león', dLion: 'Ocupa la calle', kWorks: 'Obras', dWorks: 'Media calle', kPump: 'Calabaza', dPump: 'Rueda cuesta abajo', kPuddle: 'Charco', dPuddle: 'Te hace girar', kSkel: 'Esqueleto', dSkel: 'Cruzando', sc: 'PUNTOS', base: 'Tarifa (más lejos, más)', tipL: 'Propina (× tarifa)', perf: 'PERFECT STOP', thru: 'Atravesar con turbo', bSafe: 'Sin un choque', bPerf: 'Cada PERFECT STOP', tLeft: 'Tiempo restante, por segundo', ext: '+10 s cada 100000 puntos', play: '1 PARTIDA' },
  fr: { tag: 'Ramène chaque fantôme chez lui avant la cloche de l’aube !', how: 'COMMENT JOUER', s1: 'Suis Hinoko jusqu’à la lumière verte. Arrête-toi dedans : un client fantôme monte.', s2: 'Va à la lumière dorée avant que la bougie s’éteigne : plus tôt, plus gros pourboire. Arrête-toi pile au centre pour un PERFECT STOP !', s3: 'Ramène les âmes du quartier à temps : chaque course ajoute du temps. L’élan spectral traverse voitures et obstacles.', ctl: 'COMMANDES', tip: 'Chaque élan coûte un tiers\ndu esprit. Les dérapages le remplissent.', cast: 'PERSONNAGES', tomT: 'Chauffeuse de taxi fantôme débutante', tomQ: 'Le taxi de grand-père roule encore !', hinT: 'Le feu follet guide', hinL: 'Vole vers la lumière suivante pour montrer le chemin.', moiT: 'Standardiste de la Cie des Taxis Fantômes', moiQ: 'Ramène-les tous avant la cloche de l’aube, ma chère.', fares: 'CLIENTS DE LA NUIT', hz: 'SUR LA ROUTE', dGranny: 'Vers sa vieille maison', dBones: 'Un peu cliquetant', dChochin: 'Lanterne qui tire la langue', dKnight: 'Tient son casque', dBride: 'En retard au mariage', dKasa: 'Une jambe, un œil', dNeko: 'Gros pourboire', kCat: 'Chat noir', dCat: 'Traverse', kLion: 'Danse du lion', dLion: 'Prend toute la rue', kWorks: 'Travaux', dWorks: 'Demi-chaussée', kPump: 'Citrouille', dPump: 'Dévale la pente', kPuddle: 'Flaque', dPuddle: 'Fait tourner', kSkel: 'Squelette', dSkel: 'Traverse', sc: 'POINTS', base: 'Course (plus loin, plus cher)', tipL: 'Pourboire (× course)', perf: 'PERFECT STOP', thru: 'Traverser en élan', bSafe: 'Sans un choc', bPerf: 'Chaque PERFECT STOP', tLeft: 'Temps restant, par seconde', ext: '+10 s tous les 100000 points', play: '1 PARTIE' },
  pt: { tag: 'Leve cada fantasma para casa antes do sino da aurora!', how: 'COMO JOGAR', s1: 'Siga Hinoko até a luz verde. Pare dentro dela e um passageiro fantasma entra.', s2: 'Vá até a luz dourada antes de a vela apagar: quanto antes, maior a gorjeta. Pare bem no centro para um PERFECT STOP!', s3: 'Leve as almas do distrito para casa a tempo: cada corrida dá mais tempo. O turbo espiritual atravessa carros e obstáculos.', ctl: 'CONTROLES', tip: 'Cada turbo gasta um terço\ndo espírito. Derrapagens o enchem.', cast: 'PERSONAGENS', tomT: 'Taxista fantasma novata', tomQ: 'O táxi do vovô ainda anda!', hinT: 'A chama guia', hinL: 'Voa até a próxima luz para mostrar o caminho.', moiT: 'Atendente da Cia. de Táxis Fantasma', moiQ: 'Leve todos para casa antes do sino, querida.', fares: 'PASSAGEIROS DA NOITE', hz: 'NO CAMINHO', dGranny: 'Para a casa antiga', dBones: 'Meio chacoalhante', dChochin: 'Lanterna de língua', dKnight: 'Segura o elmo', dBride: 'Atrasada pro casamento', dKasa: 'Uma perna, um olho', dNeko: 'Dá boa gorjeta', kCat: 'Gato preto', dCat: 'Cruza a rua', kLion: 'Dança do leão', dLion: 'Ocupa a rua', kWorks: 'Obras', dWorks: 'Meia rua', kPump: 'Abóbora', dPump: 'Rola ladeira', kPuddle: 'Poça', dPuddle: 'Faz girar', kSkel: 'Esqueleto', dSkel: 'Atravessando', sc: 'PONTOS', base: 'Tarifa (mais longe, mais)', tipL: 'Gorjeta (× tarifa)', perf: 'PERFECT STOP', thru: 'Atravessar no turbo', bSafe: 'Sem batidas', bPerf: 'Cada PERFECT STOP', tLeft: 'Tempo restante, por segundo', ext: '+10 s a cada 100000 pontos', play: '1 JOGO' },
  de: { tag: 'Bring jeden Geist nach Hause, bevor die Morgenglocke läutet!', how: 'SPIELANLEITUNG', s1: 'Folge Hinoko zum grünen Licht. Halte darin an, und ein Geistergast steigt ein.', s2: 'Fahr zum goldenen Licht, bevor die Kerze erlischt: je schneller, desto mehr Trinkgeld. Halte genau in der Mitte für einen PERFECT STOP!', s3: 'Bring die Seelen des Viertels rechtzeitig heim: Jede Fahrt bringt Zeit. Der Geistersprint fährt durch Autos und Hindernisse.', ctl: 'STEUERUNG', tip: 'Jeder Sprint kostet ein Drittel\nder Geisterkraft. Drifts füllen sie.', cast: 'FIGUREN', tomT: 'Neue Geistertaxi-Fahrerin', tomQ: 'Opas Taxi fährt noch!', hinT: 'Das Irrlicht als Lotse', hinL: 'Fliegt zum nächsten Licht voraus und zeigt den Weg.', moiT: 'Funkzentrale der Geistertaxi AG', moiQ: 'Bring sie alle vor der Morgenglocke heim, Liebes.', fares: 'FAHRGÄSTE HEUTE', hz: 'IM WEG', dGranny: 'Zu ihrem alten Haus', dBones: 'Etwas klapprig', dChochin: 'Laterne mit Zunge', dKnight: 'Trägt seinen Helm', dBride: 'Spät zur Hochzeit', dKasa: 'Ein Bein, ein Auge', dNeko: 'Gibt gut Trinkgeld', kCat: 'Schwarze Katze', dCat: 'Kreuzt die Straße', kLion: 'Löwentanz', dLion: 'Füllt die Straße', kWorks: 'Baustelle', dWorks: 'Halbe Straße', kPump: 'Kürbis', dPump: 'Rollt bergab', kPuddle: 'Pfütze', dPuddle: 'Dreht dich', kSkel: 'Skelett', dSkel: 'Geht hinüber', sc: 'PUNKTE', base: 'Fahrpreis (weiter = mehr)', tipL: 'Trinkgeld (× Preis)', perf: 'PERFECT STOP', thru: 'Durchsprinten', bSafe: 'Ohne Rempler', bPerf: 'Jeder PERFECT STOP', tLeft: 'Restzeit, pro Sekunde', ext: '+10 s alle 100000 Punkte', play: '1 SPIEL' },
  ru: { tag: 'Развези всех призраков по домам до рассветного колокола!', how: 'КАК ИГРАТЬ', s1: 'Следуй за Хиноко к зелёному свету. Остановись в нём — и сядет призрачный пассажир.', s2: 'Вези к золотому свету, пока не догорела свеча: чем быстрее, тем больше чаевые. Встань точно в центре — PERFECT STOP!', s3: 'Развези души района вовремя: каждая поездка добавляет время. Рывок духа проходит сквозь машины и препятствия.', ctl: 'УПРАВЛЕНИЕ', tip: 'Рывок тратит треть духа.\nЗаносы его наполняют.', cast: 'ПЕРСОНАЖИ', tomT: 'Новенькая водитель призрачного такси', tomQ: 'Дедушкино такси ещё на ходу!', hinT: 'Огонёк-проводник', hinL: 'Летит к следующему свету и показывает путь.', moiT: 'Диспетчер призрачного таксопарка', moiQ: 'Развези всех до рассветного колокола, милая.', fares: 'ПАССАЖИРЫ НОЧИ', hz: 'НА ДОРОГЕ', dGranny: 'В свой старый дом', dBones: 'Слегка гремит', dChochin: 'Фонарь с языком', dKnight: 'Держит шлем', dBride: 'Опаздывает на свадьбу', dKasa: 'Одна нога, один глаз', dNeko: 'Щедрые чаевые', kCat: 'Чёрный кот', dCat: 'Перебегает', kLion: 'Танец льва', dLion: 'Во всю улицу', kWorks: 'Ремонт', dWorks: 'Пол-улицы', kPump: 'Тыква', dPump: 'Катится с горки', kPuddle: 'Лужа', dPuddle: 'Закручивает', kSkel: 'Скелет', dSkel: 'Переходит', sc: 'ОЧКИ', base: 'Плата (дальше — больше)', tipL: 'Чаевые (× плата)', perf: 'PERFECT STOP', thru: 'Сквозь рывком', bSafe: 'Без столкновений', bPerf: 'Каждый PERFECT STOP', tLeft: 'Оставшееся время, за секунду', ext: '+10 с каждые 100000 очков', play: '1 ИГРА' },
  tr: { tag: 'Şafak çanı çalmadan her hayaleti evine ulaştır!', how: 'NASIL OYNANIR', s1: 'Hinoko’yu yeşil ışığa kadar izle. İçinde dur, hayalet bir yolcu biner.', s2: 'Mum sönmeden altın ışığa git: ne kadar erken, o kadar çok bahşiş. Tam ortada durursan PERFECT STOP!', s3: 'Bölgenin ruhlarını vaktinde eve götür: her yolculuk süre ekler. Ruh atılışı arabaların ve engellerin içinden geçer.', ctl: 'KONTROLLER', tip: 'Her atılış ruhun üçte birini\nharcar. Driftler doldurur.', cast: 'KARAKTERLER', tomT: 'Acemi hayalet taksi şoförü', tomQ: 'Dedemin taksisi hâlâ çalışıyor!', hinT: 'Yol gösteren alev', hinL: 'Yolu göstermek için sonraki ışığa uçar.', moiT: 'Hayalet Taksi Şirketi’nin santralcisi', moiQ: 'Şafak çanından önce hepsini evine götür, canım.', fares: 'BU GECENİN YOLCULARI', hz: 'YOLDAKİLER', dGranny: 'Eski evine', dBones: 'Biraz takırdar', dChochin: 'Dilli fener', dKnight: 'Miğferini taşır', dBride: 'Düğününe geç kaldı', dKasa: 'Tek bacak, tek göz', dNeko: 'Bol bahşiş', kCat: 'Kara kedi', dCat: 'Yolu geçer', kLion: 'Aslan dansı', dLion: 'Bütün yolu kaplar', kWorks: 'Yol çalışması', dWorks: 'Yolun yarısı', kPump: 'Balkabağı', dPump: 'Yokuştan yuvarlanır', kPuddle: 'Su birikintisi', dPuddle: 'Döndürür', kSkel: 'İskelet', dSkel: 'Karşıya geçer', sc: 'PUANLAR', base: 'Ücret (uzak = fazla)', tipL: 'Bahşiş (× ücret)', perf: 'PERFECT STOP', thru: 'Atılışla geçiş', bSafe: 'Hiç çarpmadan', bPerf: 'Her PERFECT STOP', tLeft: 'Kalan süre, saniye başına', ext: 'Her 100000 puanda +10 sn', play: '1 OYUN' },
  id: { tag: 'Antar setiap hantu pulang sebelum lonceng fajar berbunyi!', how: 'CARA MAIN', s1: 'Ikuti Hinoko ke cahaya hijau. Berhenti di dalamnya, penumpang hantu pun naik.', s2: 'Pergi ke cahaya emas sebelum lilin padam: makin cepat, makin besar tipnya. Berhenti tepat di tengah untuk PERFECT STOP!', s3: 'Antar jiwa-jiwa distrik tepat waktu: tiap perjalanan menambah waktu. Lesatan roh menembus mobil dan rintangan.', ctl: 'KONTROL', tip: 'Tiap lesatan memakai sepertiga\nroh. Drift mengisinya.', cast: 'KARAKTER', tomT: 'Sopir taksi hantu pemula', tomQ: 'Taksi Kakek masih bisa jalan!', hinT: 'Api penunjuk jalan', hinL: 'Terbang ke cahaya berikutnya untuk menunjukkan jalan.', moiT: 'Petugas dispatch Taksi Hantu', moiQ: 'Antar mereka semua pulang sebelum lonceng fajar, Sayang.', fares: 'PENUMPANG MALAM INI', hz: 'DI JALAN', dGranny: 'Ke rumah lamanya', dBones: 'Agak berderak', dChochin: 'Lampion berlidah', dKnight: 'Membawa helmnya', dBride: 'Telat ke pernikahan', dKasa: 'Satu kaki, satu mata', dNeko: 'Tipnya besar', kCat: 'Kucing hitam', dCat: 'Menyeberang', kLion: 'Barongsai', dLion: 'Memenuhi jalan', kWorks: 'Perbaikan jalan', dWorks: 'Setengah jalan', kPump: 'Labu', dPump: 'Menggelinding', kPuddle: 'Genangan', dPuddle: 'Membuatmu berputar', kSkel: 'Tengkorak', dSkel: 'Menyeberang', sc: 'SKOR', base: 'Ongkos (makin jauh makin besar)', tipL: 'Tip (× ongkos)', perf: 'PERFECT STOP', thru: 'Tembus dengan lesatan', bSafe: 'Tanpa tabrakan', bPerf: 'Tiap PERFECT STOP', tLeft: 'Sisa waktu, per detik', ext: '+10 dtk tiap 100000 poin', play: '1 MAIN' },
  hi: { tag: 'भोर की घंटी से पहले हर भूत को घर पहुँचाओ!', how: 'कैसे खेलें', s1: 'हिनोको के पीछे हरी रोशनी तक जाओ। उसके अंदर रुको, भूत सवारी बैठ जाएगी।', s2: 'मोमबत्ती बुझने से पहले सुनहरी रोशनी तक पहुँचो: जितनी जल्दी, उतनी बड़ी टिप। ठीक बीच में रुको तो PERFECT STOP!', s3: 'इलाके की आत्माओं को समय पर घर पहुँचाओ: हर सवारी समय बढ़ाती है। स्पिरिट डैश गाड़ियों और रुकावटों के आर-पार जाता है।', ctl: 'नियंत्रण', tip: 'हर डैश एक-तिहाई स्पिरिट लेता है।\nड्रिफ्ट से भरता है।', cast: 'किरदार', tomT: 'नई भूत टैक्सी ड्राइवर', tomQ: 'दादाजी की टैक्सी अभी भी चलती है!', hinT: 'रास्ता दिखाने वाली लौ', hinL: 'अगली रोशनी तक आगे उड़कर रास्ता दिखाती है।', moiT: 'भूत टैक्सी कंपनी की डिस्पैचर', moiQ: 'भोर की घंटी से पहले सबको घर पहुँचा दो, प्यारी।', fares: 'आज रात की सवारियाँ', hz: 'रास्ते की रुकावटें', dGranny: 'अपने पुराने घर', dBones: 'थोड़ा खड़खड़', dChochin: 'जीभ वाली लालटेन', dKnight: 'हेलमेट थामे', dBride: 'शादी में देर', dKasa: 'एक पैर, एक आँख', dNeko: 'अच्छी टिप', kCat: 'काली बिल्ली', dCat: 'सड़क पार करती', kLion: 'शेर नृत्य', dLion: 'पूरी सड़क घेरे', kWorks: 'सड़क का काम', dWorks: 'आधी सड़क', kPump: 'कद्दू', dPump: 'ढलान पर लुढ़के', kPuddle: 'पानी का गड्ढा', dPuddle: 'घुमा देता है', kSkel: 'कंकाल', dSkel: 'सड़क पार', sc: 'अंक', base: 'किराया (दूर = ज़्यादा)', tipL: 'टिप (किराया ×)', perf: 'PERFECT STOP', thru: 'डैश से आर-पार', bSafe: 'बिना टक्कर', bPerf: 'हर PERFECT STOP', tLeft: 'बचा समय, हर सेकंड', ext: 'हर 100000 अंक पर +10 सेकंड', play: '1 खेल' },
  ar: { tag: 'أوصل كل شبح إلى بيته قبل أن يدقّ جرس الفجر!', how: 'طريقة اللعب', s1: 'اتبع هينوكو إلى الضوء الأخضر. توقّف داخله فيركب راكب شبح.', s2: 'اذهب إلى الضوء الذهبي قبل أن تنطفئ الشمعة: كلما أسرعت زاد البقشيش. توقّف في المنتصف تمامًا لتحصل على PERFECT STOP!', s3: 'أوصل أرواح الحي في الوقت: كل رحلة تضيف وقتًا. اندفاعة الروح تعبر السيارات والعوائق.', ctl: 'التحكم', tip: 'كل اندفاعة تستهلك ثلث الروح.\nالانزلاق يملؤها.', cast: 'الشخصيات', tomT: 'سائقة تاكسي أشباح مبتدئة', tomQ: 'تاكسي جدي ما زال يعمل!', hinT: 'الشعلة المرشدة', hinL: 'تطير إلى الضوء التالي لتدلّك على الطريق.', moiT: 'موزّعة شركة تاكسي الأشباح', moiQ: 'أوصليهم جميعًا قبل جرس الفجر يا عزيزتي.', fares: 'ركاب الليلة', hz: 'على الطريق', dGranny: 'إلى بيتها القديم', dBones: 'يقرقع قليلًا', dChochin: 'فانوس بلسان', dKnight: 'يحمل خوذته', dBride: 'متأخرة عن عرسها', dKasa: 'ساق واحدة، عين واحدة', dNeko: 'بقشيش سخي', kCat: 'قطة سوداء', dCat: 'تعبر الطريق', kLion: 'رقصة الأسد', dLion: 'تملأ الطريق', kWorks: 'أشغال', dWorks: 'نصف الشارع', kPump: 'يقطينة', dPump: 'تتدحرج', kPuddle: 'بركة ماء', dPuddle: 'تدوّرك', kSkel: 'هيكل عظمي', dSkel: 'يعبر', sc: 'النقاط', base: 'الأجرة (الأبعد أغلى)', tipL: 'بقشيش (× الأجرة)', perf: 'PERFECT STOP', thru: 'العبور بالاندفاعة', bSafe: 'بلا اصطدام', bPerf: 'كل PERFECT STOP', tLeft: 'الوقت المتبقي، لكل ثانية', ext: '+10 ث كل 100000 نقطة', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … taxi); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'TX Dela', " + SYS, FB = "'TX Round', " + SYS;
const FDL = "'TX Dela', sans-serif";   // the logo, the fares' names and the numbers: always the print face
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];
// the cast's names and the controls, as the game says them (i18n.js)
const N = k => { const I = window.TaxiI18n || {}; return (I[CAB.lang] && I[CAB.lang][k]) || (I.en && I.en[k]) || k; };
const CJK = () => /^(ja|zh|zh-TW)$/.test(CAB.lang);
const quote = s => (CJK() ? '「' + s + '」' : '“' + s + '”');

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['TX Dela', 'cabfont-dela.woff2', '400'], ['TX Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { tom: A.tomori(), tomS: A.tomori({ wave: false }), cab: A.cab(), cabF: A.cab({ fare: 1 }), hin: A.hinoko(), hinH: A.hinoko({ happy: 1 }), moi: A.moira(), moiS: A.moira({ smile: 1 }),
    granny: A.fare('granny'), bones: A.fare('bones'), chochin: A.fare('chochin'), knight: A.fare('knight'), bride: A.fare('bride'), kasa: A.fare('kasa'), neko: A.fare('neko'),
    cat: A.blackcat(), lion: A.lion(), works: A.barrier(), pump: A.pumpkin(), puddle: A.puddle(), skel: A.skeleton(), pG: A.pillar(0), pY: A.pillar(1),
    lanR: A.lantern('#e8283a', '霊'), lanY: A.lantern('#ffb02a', '祭'), lanW: A.lantern('#f4ead8', '灯'), moon: A.moon(), candle: A.candle(), lever: A.lever(), btnA: A.button('#8af5cf', '#2a9a7a'), btnB: A.button('#ffd25a', '#c8901a'), meter: A.meter() };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1c1530', GOLD = '#ffd25a', TEAL = '#2ac8a8', RED = '#e8283a', PAPER = '#fbf6ea';
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const K = () => window.BBArt || { stars() {}, glow() {}, rays() {}, vignette() {}, grain() {}, tint() {}, twinkle() {} };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  if (o.add) g.globalCompositeOperation = 'lighter';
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
// the night sky: deep indigo to violet, a warm glow low down (the festival's lanterns)
function sky(g, x, y, w, h, stops) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  (stops || [[0, '#0a0820'], [0.45, '#1e1650'], [0.78, '#4a2470'], [1, '#a84a6a']]).forEach(([t, c]) => gr.addColorStop(t, c));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function moonAt(g, cx, cy, r) {
  K().glow(g, cx, cy, r * 3.2, 'rgba(255,230,160,.32)');
  K().glow(g, cx, cy, r * 1.7, 'rgba(255,240,200,.42)');
  pic(g, 'moon', cx, cy, r * 2.1);
}
// an old town skyline: tiled roofs with deep eaves (some two-storey), a fire-watch tower, lit paper windows.
// Drawn from x0 to x1, the ground at yb, houses about s tall
function town(g, x0, x1, yb, s, seed, o = {}) {
  const R = rnd(seed), layers = o.layers || [['#1a1238', 0.85, 1], ['#100c26', 1, 0]];
  for (const [col, k, back] of layers) {
    let x = x0 - s * 0.3;
    while (x < x1 + s * 0.3) {
      const w = s * (0.6 + R() * 0.5), h = s * k * (0.45 + R() * 0.45), y = yb - h, two = R() < 0.4;
      g.fillStyle = col;
      // the house, its roof: a low wide gable with the eaves out past the walls, a ridge line
      g.fillRect(x, y, w, h);
      const ov = w * 0.12, rh = w * 0.22;
      g.beginPath(); g.moveTo(x - ov, y + rh * 0.15); g.quadraticCurveTo(x + w * 0.2, y - rh * 0.2, x + w / 2, y - rh); g.quadraticCurveTo(x + w * 0.8, y - rh * 0.2, x + w + ov, y + rh * 0.15); g.lineTo(x + w + ov, y + rh * 0.3); g.lineTo(x - ov, y + rh * 0.3); g.fill();
      if (two) { const y2 = y + h * 0.45; g.fillRect(x - ov * 0.8, y2, w + ov * 1.6, rh * 0.25); }
      // paper windows: warm, latticed
      const ww = w * 0.3, wh = h * 0.22;
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
        if (R() < (back ? 0.55 : 0.4)) continue;
        const wx = x + w * (0.12 + c * 0.46), wy = y + h * (0.18 + r * 0.42);
        if (wy + wh > yb - 4) continue;
        g.fillStyle = back ? 'rgba(255,180,90,.5)' : '#ffc070'; g.fillRect(wx, wy, ww, wh);
        if (!back) { g.fillStyle = col; g.fillRect(wx + ww / 2 - 1, wy, 2, wh); g.fillRect(wx, wy + wh / 2 - 1, ww, 2); g.fillStyle = 'rgba(255,190,100,.22)'; g.fillRect(wx - ww * 0.3, wy - wh * 0.3, ww * 1.6, wh * 1.6); }
      }
      x += w * (0.95 + R() * 0.15);
    }
  }
  // the fire-watch tower with its bell, where the dawn bell will ring
  if (o.tower != null) {
    const tx = o.tower, tw = s * 0.5, th = s * 2.2, ty = yb - th;
    g.fillStyle = '#0c0920';
    g.beginPath(); g.moveTo(tx - tw * 0.6, yb); g.lineTo(tx - tw * 0.3, ty + tw * 0.6); g.lineTo(tx + tw * 0.3, ty + tw * 0.6); g.lineTo(tx + tw * 0.6, yb); g.closePath(); g.fill();
    g.strokeStyle = '#0c0920'; g.lineWidth = tw * 0.06;
    for (let i = 1; i < 5; i++) { const yy = ty + tw * 0.6 + (yb - ty - tw * 0.6) * i / 5, ww = tw * (0.3 + 0.3 * i / 5); g.beginPath(); g.moveTo(tx - ww, yy); g.lineTo(tx + ww, yy - (yb - ty) * 0.08); g.moveTo(tx + ww, yy); g.lineTo(tx - ww, yy - (yb - ty) * 0.08); g.stroke(); }
    g.fillRect(tx - tw * 0.45, ty + tw * 0.2, tw * 0.9, tw * 0.45);
    g.beginPath(); g.moveTo(tx - tw * 0.62, ty + tw * 0.2); g.lineTo(tx, ty - tw * 0.4); g.lineTo(tx + tw * 0.62, ty + tw * 0.2); g.fill();
    g.fillStyle = '#ffc860'; g.beginPath(); g.arc(tx, ty + tw * 0.44, tw * 0.13, 0, 7); g.fill();
    K().glow(g, tx, ty + tw * 0.44, tw * 0.8, 'rgba(255,200,110,.35)');
  }
}
// a string of paper lanterns hanging between (x0, y0) and (x1, y1), sagging by sag
function lanterns(g, x0, y0, x1, y1, sag, n, size, seed) {
  const R = rnd(seed), P = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag];
  g.strokeStyle = 'rgba(16,10,30,.9)'; g.lineWidth = Math.max(1.5, size * 0.05); g.beginPath();
  for (let i = 0; i <= 30; i++) { const [x, y] = P(i / 30); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  for (let i = 1; i < n; i++) { const [x, y] = P(i / n), k = ['lanR', 'lanY', 'lanW'][Math.floor(R() * 3)]; K().glow(g, x, y + size * 0.6, size * 1.1, 'rgba(255,150,60,.35)'); pic(g, k, x, y + size * 0.55, size); }
}
// the cab's chequer band: two rows of black and cream squares of size c across x0…x1
function chequer(g, x0, y, x1, c, a = INK, b = '#fff4d8') {
  g.fillStyle = b; g.fillRect(x0, y, x1 - x0, c * 2);
  g.fillStyle = a; for (let x = x0, k = 0; x < x1; x += c, k++) g.fillRect(x, y + (k & 1) * c, Math.min(c, x1 - x), c);
}
// receipt paper from the meter: cream, a chequer band top and bottom, a torn (zigzag) lower edge
function paper(g, x, y, w, h) {
  const zz = 8, cut = () => { g.beginPath(); g.moveTo(x, y + 6); g.arcTo(x, y, x + 6, y, 6); g.lineTo(x + w - 6, y); g.arcTo(x + w, y, x + w, y + 6, 6); g.lineTo(x + w, y + h - zz); for (let xx = x + w, k = 0; xx > x; xx -= zz, k++) g.lineTo(xx - zz / 2, y + h - (k & 1 ? zz : 0)); g.lineTo(x, y + h - zz); g.closePath(); };
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = PAPER; cut(); g.fill(); g.restore();
  g.save(); cut(); g.clip();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#fffdf6'); gr.addColorStop(1, '#f2e6cc'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  chequer(g, x, y, x + w, 9);
  g.fillStyle = 'rgba(160,130,90,.12)'; for (let yy = y + 30; yy < y + h - 12; yy += 4) g.fillRect(x, yy, w, 1);
  g.restore();
}
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y + 10); g.drawImage(sheet, 0, 0); return end + 10;
}
// a heading: a lit roof sign (the taxi's lamp box) with the title, a little ghost at either end
function heading(g, s, x, y, w, col) {
  const h = 56;
  g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, 12); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; rr(g, x, y, w, h - 10, 10); g.fill();
  g.save(); rr(g, x, y, w, h, 10); g.clip(); chequer(g, x, y + h - 10, x + w, 5); g.restore();
  g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, x + 8, y + 5, w - 16, 7, 4); g.fill();
  for (const xx of [x + 24, x + w - 24]) ghostIcon(g, xx, y + 23, 11);
  text(g, s, x + w / 2, y + 24, 30, { font: FD, weight: 400, color: '#fff8e8', max: w - 86, stroke: 'rgba(0,0,0,.35)', sw: 6 });
  return h;
}
function ghostIcon(g, cx, cy, r, col = '#c6ffe6') {
  g.save(); g.translate(cx, cy); g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = r * 0.22;
  g.beginPath(); g.arc(0, -r * 0.2, r * 0.8, Math.PI, 0); g.lineTo(r * 0.8, r * 0.9); for (let k = 0; k < 4; k++) g.lineTo(r * 0.8 - (k + 0.5) * r * 0.4, r * (k & 1 ? 0.9 : 0.55)); g.lineTo(-r * 0.8, r * 0.9); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(-r * 0.3, -r * 0.15, r * 0.14, 0, 7); g.arc(r * 0.3, -r * 0.15, r * 0.14, 0, 7); g.fill(); g.restore();
}
// a round rubber stamp in ink of col (the dispatch office's): two rings, words round the top, a word across
function rstamp(g, cx, cy, r, top, mid, col, a = 0.8, rot = -0.2) {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = a; g.strokeStyle = col; g.fillStyle = col;
  g.lineWidth = r * 0.08; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = r * 0.04; g.beginPath(); g.arc(0, 0, r * 0.7, 0, 7); g.stroke();
  g.font = `400 ${r * 0.2}px ${FDL}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ch = Array.from(top), span = Math.min(Math.PI * 1.3, ch.length * 0.2);
  ch.forEach((c, i) => { const an = -Math.PI / 2 - span / 2 + span * (i + 0.5) / ch.length; g.save(); g.rotate(an + Math.PI / 2); g.fillText(c, 0, -r * 0.85); g.restore(); });
  g.font = `400 ${r * 0.3}px ${FDL}`; g.fillText(mid, 0, r * 0.05);
  g.restore();
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };
// a pillar of light standing on the road (additive)
const beam = (g, k, x, y, h) => pic(g, k, x, y - h * 0.42, h, { add: true });

// The logo as printed: "GHOST" in spectral teal with a violet rim and a wavy ghost hem under it, the cab's chequer band,
// "TAXI" in roof-lamp gold, a little roof sign over the I, Hinoko off the T
function logo(g, cx, cy, maxW, size) {
  let sz = size;
  const meas = () => { g.font = `400 ${sz}px ${FDL}`; return g.measureText('GHOST').width * 1.1; };
  while (meas() > maxW * 0.92 && sz > 10) sz -= 1;
  const tsz = sz * 0.92, yG = cy - sz * 0.42, yT = cy + sz * 0.66, W = meas();
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const word = (s, y, fs, fill, rim, slant) => {
    g.save(); g.translate(cx, y); g.transform(1, 0, -slant, 1, 0, 0);
    g.font = `400 ${fs}px ${FDL}`;
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = fs * 0.34; g.strokeText(s, fs * 0.05, fs * 0.09); g.fillText(s, fs * 0.05, fs * 0.09);
    g.strokeStyle = INK; g.lineWidth = fs * 0.3; g.strokeText(s, 0, 0);
    g.strokeStyle = rim; g.lineWidth = fs * 0.15; g.strokeText(s, 0, 0);
    const gr = g.createLinearGradient(0, -fs * 0.45, 0, fs * 0.45); fill.forEach((c, i) => gr.addColorStop(i / (fill.length - 1), c)); g.fillStyle = gr; g.fillText(s, 0, 0);
    g.save(); g.beginPath(); g.rect(-fs * 4, -fs * 0.5, fs * 8, fs * 0.28); g.clip(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillText(s, 0, 0); g.restore();
    g.restore();
  };
  word('GHOST', yG, sz, ['#f2fff8', '#8af5cf', '#2ac8a8', '#13665a'], '#6a3ac8', 0.1);
  // the chequer band between the words
  { const bw = W * 1.02, bh = sz * 0.13, by = cy + sz * 0.1; g.fillStyle = INK; g.fillRect(cx - bw / 2 - 4, by - 4, bw + 8, bh * 2 + 8); chequer(g, cx - bw / 2, by, cx + bw / 2, bh); }
  word('TAXI', yT, tsz, ['#fff6c0', '#ffd25a', '#f0a020', '#b8600a'], '#c8301a', 0.1);
  // Hinoko off the end of GHOST
  pic(g, 'hinH', cx + W * 0.56, yG - sz * 0.34, sz * 0.62, { rot: 0.15 });
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, [[0, '#08061c'], [0.16, '#1e1650'], [0.28, '#4a2470'], [0.34, '#1a1240'], [1, '#0c0a22']]);
  K().stars(g, 0, 0, w, 600, 90, 3, '#fff6d8');
  logo(g, w / 2, 112, iw - 30, 92);
  text(g, 'NIGHT OF LANTERNS', w / 2, 236, 22, { font: FDL, weight: 400, color: '#ffe27a', ls: 4, max: iw - 20 });
  // the scene: the moon over the rooftops, a string of lanterns, Old Moth stopping in a green pillar with a ghost waiting
  g.save(); g.beginPath(); g.rect(14, 256, w - 28, 340); g.clip();
  moonAt(g, w * 0.72, 340, 70);
  lanterns(g, -10, 272, w + 10, 290, 38, 7, 30, 4);
  town(g, 0, w, 520, 120, 11, { tower: w * 0.16 });
  { const gr = g.createLinearGradient(0, 520, 0, 600); gr.addColorStop(0, '#2a1e48'); gr.addColorStop(1, '#120c26'); g.fillStyle = gr; g.fillRect(0, 520, w, 80); }
  beam(g, 'pG', w * 0.8, 590, 210);
  pic(g, 'granny', w * 0.8, 520, 78);
  pic(g, 'cab', w * 0.42, 540, 132, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'hin', w * 0.66, 410, 52);
  g.restore();
  // the catch line on a strip of receipt
  let y = 600;
  { const th = para(g, T('tag'), 0, 0, iw - 60, 25, { measure: true, lh: 1.15 }), bh = Math.max(64, th + 26);
    g.fillStyle = INK; rr(g, m - 8, y - 4, iw + 16, bh + 8, 10); g.fill(); g.fillStyle = GOLD; rr(g, m - 4, y, iw + 8, bh, 8); g.fill();
    g.save(); rr(g, m - 4, y, iw + 8, bh, 8); g.clip(); chequer(g, m - 4, y, m + iw + 4, 5); chequer(g, m - 4, y + bh - 10, m + iw + 4, 5); g.restore();
    para(g, T('tag'), w / 2, y + bh / 2 - th / 2, iw - 60, 25, { color: '#5a1a1a', lh: 1.15 }); y += bh + 18; }
  // how to play: three numbered steps
  y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('how'), m + 22, y, iw - 44, ['#2ac8a8', '#13665a']); y += 76;
    const step = (n, k, draw, ih) => {
      const th = para(g, T(k), m + 72, y, iw - 196, 23, { align: 'left', measure: true }), bh = Math.max(ih + 8, th + 8);
      num(g, n, m + 44, y + 20, ['#2ac8a8', '#e8a020', '#8a4ad8'][n - 1]); para(g, T(k), m + 72, y, iw - 196, 23, { align: 'left' });
      draw(w - m - 62, y + bh / 2 - 2); y += bh + 14;
    };
    step(1, 's1', (cx, cy) => { pic(g, 'pG', cx, cy - 6, 112); pic(g, 'bones', cx, cy + 14, 56); pic(g, 'hin', cx - 34, cy - 30, 34); }, 110);
    step(2, 's2', (cx, cy) => { pic(g, 'pY', cx, cy - 6, 112); pic(g, 'candle', cx + 34, cy + 22, 46); text(g, 'PERFECT', cx - 4, cy + 50, 17, { font: FDL, weight: 400, color: GOLD, stroke: INK, sw: 5 }); }, 120);
    step(3, 's3', (cx, cy) => { pic(g, 'meter', cx, cy - 18, 60); pic(g, 'lion', cx, cy + 34, 56, { alpha: 0.55 }); }, 110);
    return y; });
  // controls
  y += 16;
  y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('ctl'), m + 22, y, iw - 44, ['#ffb02a', '#c8601a']); y += 76;
    const lx = m + 100;
    pic(g, 'lever', lx, y + 72, 140);
    g.fillStyle = INK; for (const [dx, r] of [[1, 1], [-1, 3]]) { g.save(); g.translate(lx + dx * 76, y + 62); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
    { g.save(); g.translate(lx, y + 62 + 70); g.rotate(Math.PI); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 268, bx = m + 388;
    pic(g, 'btnA', ax, y + 56, 62); text(g, 'A', ax, y + 50, 30, { font: FDL, weight: 400, color: INK });
    pic(g, 'btnB', bx, y + 56, 62); text(g, 'B', bx, y + 50, 30, { font: FDL, weight: 400, color: INK });
    text(g, N('txDash'), ax, y + 104, 24, { max: 118 }); text(g, N('txBrake'), bx, y + 104, 24, { max: 118 });
    y += 160;
    text(g, '← → ' + N('txSteer') + '   ↓ ' + N('txBrake'), w / 2, y + 4, 24, { max: iw - 40 }); y += 34;
    { const th = para(g, T('tip'), 0, 0, iw - 196, 22, { measure: true }), nh = Math.max(110, th + 30);
      g.fillStyle = '#e4fbf2'; rr(g, m + 20, y, iw - 40, nh, 12); g.fill(); g.strokeStyle = '#8ad6c0'; g.lineWidth = 2; rr(g, m + 20, y, iw - 40, nh, 12); g.stroke();
      pic(g, 'hin', m + 86, y + nh / 2 - 8, nh - 40);
      { const bw = 74, bx2 = m + 86 - bw / 2, by = y + nh - 22; g.fillStyle = INK; rr(g, bx2 - 2, by - 2, bw + 4, 14, 7); g.fill(); const gr = g.createLinearGradient(bx2, 0, bx2 + bw, 0); gr.addColorStop(0, '#2ac8a8'); gr.addColorStop(1, '#c6ffe6'); g.fillStyle = gr; rr(g, bx2, by, bw, 10, 5); g.fill(); g.fillStyle = INK; for (const f of [1 / 3, 2 / 3]) g.fillRect(bx2 + bw * f - 1, by, 2, 10); }
      para(g, T('tip'), m + 154, y + nh / 2 - th / 2, iw - 196, 22, { align: 'left', color: '#13665a' });
      y += nh + 18; }
    return y; });
  // footer: the price on a fare ticket, the dispatcher's stamp; the town behind, Moira and Hinoko either side
  const fy = Math.max(y + 24, h - 170);
  if (fy - y > 120) {
    const top = Math.max(y + 14, fy - 230);
    g.save(); g.beginPath(); g.rect(14, top, w - 28, h - top - 14); g.clip();
    K().glow(g, w / 2, fy + 40, 260, 'rgba(255,170,90,.22)');
    town(g, 0, w, fy + 70, 80, 23, { tower: w * 0.5, layers: [['#1c1446', 0.85, 1], ['#140e34', 1, 0]] });
    g.restore();
    pic(g, 'moiS', m + 60, fy + 20, 170, { shadow: 'rgba(0,0,0,.5)' });
    pic(g, 'hinH', w - m - 50, fy + 50, 70);
  }
  y = fy;
  { const x = w / 2 - 120, tw = 240, th = 104;
    g.fillStyle = INK; rr(g, x - 3, y - 3, tw + 6, th + 6, 10); g.fill(); g.fillStyle = '#fff4d8'; rr(g, x, y, tw, th, 8); g.fill();
    g.save(); rr(g, x, y, tw, th, 8); g.clip(); chequer(g, x, y, x + tw, 8); chequer(g, x, y + th - 16, x + tw, 8); g.restore();
    pic(g, 'cab', x + 52, y + th / 2, 40);
    text(g, T('play'), x + tw / 2 + 36, y + th * 0.38, 22, { font: FD, weight: 400, color: '#5a1a1a', max: tw - 110 });
    text(g, '¥100', x + tw / 2 + 36, y + th * 0.66, 32, { font: FDL, weight: 400, color: RED, stroke: '#fff', sw: 4 }); }
  rstamp(g, w / 2 + 112, y + 18, 30, 'GHOST CAB CO.', 'OK', 'rgba(200,30,40,1)', 0.6, 0.25);
  text(g, '© 2026 CALMDUST', w / 2, y + 136, 18, { font: FDL, weight: 400, color: 'rgba(255,240,210,.6)' });
  return y + 150 - h;
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, [[0, '#0a0822'], [0.2, '#24165a'], [0.28, '#5a2a6a'], [0.36, '#1a1244'], [1, '#0c0a22']]);
  K().stars(g, 0, 0, w, 640, 80, 29, '#fff6d8');
  text(g, T('cast'), w / 2, 70, 46, { font: FD, weight: 400, color: '#fff8e8', stroke: '#13665a', sw: 12, max: iw - 20 });
  // Tomori beside Old Moth under the moon, framed in a round window
  { const cx = w / 2, cy = 272, R0 = 162;
    g.save(); g.beginPath(); g.arc(cx, cy - 4, R0, 0, 7); g.clip();
    sky(g, cx - 190, cy - 190, 380, 380, [[0, '#24165a'], [0.7, '#6a3a8a'], [1, '#c86a6a']]);
    K().rays(g, cx, cy - 4, 24, 260, 'rgba(255,230,160,.08)');
    moonAt(g, cx + 70, cy - 90, 60);
    lanterns(g, cx - 200, cy - 120, cx + 200, cy - 140, 30, 6, 22, 8);
    town(g, cx - 190, cx + 190, cy + 110, 74, 17, { tower: cx - 120 });
    g.fillStyle = '#1e1640'; g.fillRect(cx - 190, cy + 110, 380, 90);
    pic(g, 'cab', cx + 60, cy + 120, 150, { shadow: 'rgba(0,0,0,.45)' });
    g.restore();
    g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy - 4, R0, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy - 4, R0 + 10, 0, 7); g.stroke();
    pic(g, 'tom', cx - 84, cy + 34, 224, { shadow: 'rgba(0,0,0,.45)' });
    pic(g, 'hinH', cx + 120, cy - 40, 66);
    const py = 420; g.fillStyle = INK; rr(g, m + 14, py, iw - 28, 74, 12); g.fill();
    g.save(); rr(g, m + 18, py + 4, iw - 36, 66, 9); g.clip(); chequer(g, m + 18, py + 4, m + iw - 18, 8); g.fillStyle = PAPER; g.fillRect(m + 18, py + 20, iw - 36, 50); g.restore();
    text(g, N('txNTomori'), w / 2, py + 38, 28, { font: FD, weight: 400, color: '#2a3a7a', max: iw - 90 });
    text(g, T('tomT'), w / 2, py + 60, 16, { color: '#7a6a7a', max: iw - 90 });
  }
  let y = 506;
  y += para(g, quote(T('tomQ')), w / 2, y, iw - 40, 25, { color: '#fff0c0' }) + 16;
  // Hinoko and Madam Moira
  y = section(g, m, y, iw, g => {
    y += 26;
    const row = (k, ih, name, title, line, col) => {
      const tw = iw - 176, th = para(g, line, 0, 0, tw, 21, { measure: true }), bh = Math.max(ih + 4, th + 62);
      pic(g, k, m + 80, y + bh / 2, ih);
      text(g, name, m + 150, y + 18, 26, { font: FD, weight: 400, color: col, align: 'left', max: tw });
      text(g, title, m + 150, y + 44, 16, { color: '#8a6a7a', align: 'left', max: tw });
      para(g, line, m + 150, y + 60, tw, 21, { align: 'left' });
      y += bh + 14;
    };
    row('hinH', 96, N('txNHinoko'), T('hinT'), T('hinL'), '#c8601a');
    row('moi', 126, N('txNMoira'), T('moiT'), quote(T('moiQ')), '#5a2a9a');
    return y; });
  // tonight's fares: seven, names as the game prints them
  y += 16; y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('fares'), m + 22, y, iw - 44, ['#2ac8a8', '#13665a']); y += 66;
    const F = [['granny', 'GRANNY UME', 'dGranny'], ['bones', 'MR. BONES', 'dBones'], ['chochin', 'CHOCHIN', 'dChochin'], ['knight', 'SIR NOHEAD', 'dKnight'], ['bride', 'THE BRIDE', 'dBride'], ['kasa', 'KASA', 'dKasa'], ['neko', 'NEKOMATA', 'dNeko']];
    const row = (L, n) => {
      const cw = (iw - 36) / n;
      L.forEach(([k, name, d], i) => { const x = m + 18 + cw * (i + 0.5); pic(g, k, x, y + 34, 64); text(g, name, x, y + 76, 15, { font: FDL, weight: 400, color: '#13665a', max: cw - 4 }); text(g, T(d), x, y + 95, 14, { color: '#6a5a6a', max: cw - 4 }); });
      y += 112;
    };
    row(F.slice(0, 4), 4); row(F.slice(4), 3);
    return y; });
  // in the way
  y += 16; y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('hz'), m + 22, y, iw - 44, ['#e8283a', '#8a1020']); y += 66;
    const H = [['cat', 'kCat', 'dCat', 46], ['lion', 'kLion', 'dLion', 50], ['works', 'kWorks', 'dWorks', 46], ['pump', 'kPump', 'dPump', 52], ['puddle', 'kPuddle', 'dPuddle', 30], ['skel', 'kSkel', 'dSkel', 66]];
    const cw = (iw - 36) / 3;
    for (let r = 0; r < 2; r++) { H.slice(r * 3, r * 3 + 3).forEach(([k, n, d, ih], i) => { const x = m + 18 + cw * (i + 0.5); pic(g, k, x, y + 30, ih); text(g, T(n), x, y + 68, 18, { max: cw - 6 }); text(g, T(d), x, y + 89, 15, { color: RED, max: cw - 6 }); }); y += 106; }
    return y; });
  // score
  y += 16; y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('sc'), m + 22, y, iw - 44, ['#f0a020', '#b0600a']); y += 66 + 20;
    const row = (label, pts, col = RED, sz = 20) => {
      g.font = `400 22px ${FDL}`; const pw = g.measureText(pts).width, lx = m + 34, lw = w - m - 30 - pw - 14 - lx;
      const th = para(g, label, 0, 0, lw, sz, { measure: true, lh: 1.15 });
      para(g, label, lx, y - th / 2, lw, sz, { align: 'left', lh: 1.15 });
      text(g, pts, w - m - 30, y, 22, { font: FDL, weight: 400, align: 'right', color: col });
      y += Math.max(30, th + 8);
    };
    row(T('base'), '1000+');
    row(T('tipL'), '');
    for (const [wd, p, c] of [['SPOOKY FAST!', '×1.0', '#e8a010'], ['NICE RIDE!', '×0.5', TEAL], ['THANKS…', '×0.15', '#8a84b0']]) {
      text(g, wd, m + 50, y - 4, 19, { font: FDL, weight: 400, align: 'left', color: c, stroke: INK, sw: 4 });
      text(g, p, w - m - 30, y - 4, 20, { font: FDL, weight: 400, align: 'right', color: RED }); y += 28;
    }
    y += 6;
    row(T('perf'), '500');
    row(T('thru'), '200');
    y += 2; g.strokeStyle = '#d8c4a0'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(m + 30, y - 18); g.lineTo(w - m - 30, y - 18); g.stroke(); g.setLineDash([]);
    row(T('bSafe'), '5000', '#5a2a9a'); row(T('bPerf'), '1000', '#5a2a9a'); row(T('tLeft'), '100', '#5a2a9a');
    y += 4;
    g.fillStyle = '#e4fbf2'; rr(g, m + 20, y - 8, iw - 40, 48, 24); g.fill();
    text(g, T('ext'), w / 2, y + 16, 21, { color: '#13665a', max: iw - 64 });
    return y + 52; });
  y = Math.max(y + 10, h - 70);
  lanterns(g, -10, y, w + 10, y + 8, 22, 7, 24, 21);
  CAB.overR = y + 50 - h;
  return y + 50 - h;
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  sky(g, 0, 0, w, h, [[0, '#08061c'], [0.5, '#24165a'], [0.85, '#6a2a6a'], [1, '#c8605a']]);
  K().stars(g, 0, 0, w, h * 0.7, 140, 5, '#fff6d8');
  moonAt(g, w * 0.86, h * 0.36, h * 0.26);
  lanterns(g, -20, h * 0.08, w * 0.34, h * 0.16, h * 0.14, 6, h * 0.12, 3);
  lanterns(g, w * 0.66, h * 0.12, w + 20, h * 0.05, h * 0.12, 5, h * 0.11, 6);
  town(g, 0, w, h * 1.02, h * 0.32, 2, { tower: w * 0.07 });
  beam(g, 'pG', w * 0.32, h * 1.04, h * 0.9);
  pic(g, 'cabF', w * 0.19, h * 0.7, h * 0.52, { shadow: 'rgba(10,0,30,.5)' });
  pic(g, 'tom', w * 0.07, h * 0.6, h * 0.7, { shadow: 'rgba(10,0,30,.5)' });
  pic(g, 'kasa', w * 0.74, h * 0.66, h * 0.4, { rot: -0.1 }); pic(g, 'chochin', w * 0.83, h * 0.72, h * 0.36); pic(g, 'neko', w * 0.93, h * 0.7, h * 0.42);
  logo(g, w / 2, h * 0.43, w * 0.3, h * 0.36);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (the front edge on the right; the upper right is cut away for the screen): a festival street
// at night seen down its length — the big moon over the fire-watch tower, strings of lanterns, the fares floating down,
// the title, and Old Moth coming up the street with Tomori waving at the bottom
function side(g, w, h, s, safe) {
  const B = K();
  sky(g, 0, 0, w, h, [[0, '#06051a'], [0.25, '#1a1448'], [0.5, '#3a2268'], [0.64, '#8a3a6a'], [0.7, '#2a1a50'], [1, '#0a081c']]);
  B.stars(g, 0, 0, w, h * 0.55, 220, 5, '#fff6d8');
  moonAt(g, w * 0.42, h * 0.2, w * 0.3);
  // wisps and fares drifting over the roofs
  { const R = rnd(31); for (let i = 0, n = 0; i < 80 && n < 12; i++) { const x = R() * w, y = h * (0.05 + R() * 0.45), s2 = w * (0.012 + R() * 0.02); if (Math.hypot(x - w * 0.42, y - h * 0.2) < w * 0.36) continue; n++; B.glow(g, x, y, s2 * 3, 'rgba(140,245,210,.35)'); pic(g, 'hin', x, y, s2 * 2.4, { alpha: 0.85 }); } }
  pic(g, 'bride', w * 0.18, h * 0.12, w * 0.16, { rot: -0.1, alpha: 0.95 }); pic(g, 'kasa', w * 0.82, h * 0.1, w * 0.16, { rot: 0.12 });
  pic(g, 'bones', w * 0.12, h * 0.36, w * 0.14, { rot: 0.08 }); pic(g, 'chochin', w * 0.86, h * 0.34, w * 0.13);
  pic(g, 'knight', w * 0.68, h * 0.42, w * 0.13, { rot: -0.08, alpha: 0.9 }); pic(g, 'granny', w * 0.3, h * 0.44, w * 0.12, { alpha: 0.9 });
  // the street: lantern strings across, two rows of houses, the road narrowing into the distance
  lanterns(g, -20, h * 0.6, w + 20, h * 0.63, h * 0.03, 7, w * 0.05, 12);
  lanterns(g, -20, h * 0.68, w + 20, h * 0.66, h * 0.025, 6, w * 0.06, 13);
  town(g, 0, w, h * 0.8, w * 0.17, 41, { tower: w * 0.78, layers: [['#22184e', 0.85, 1], ['#140f34', 1, 0]] });
  { const gr = g.createLinearGradient(0, h * 0.8, 0, h); gr.addColorStop(0, '#2a1e48'); gr.addColorStop(1, '#0c0820'); g.fillStyle = gr; g.fillRect(0, h * 0.8, w, h * 0.2);
    const R = rnd(44); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 260; i++) { const y = h * (0.805 + R() * 0.19), x = R() * w, s2 = w * 0.012 * (1 + (y / h - 0.8) * 4); g.beginPath(); g.ellipse(x, y, s2, s2 * 0.45, 0, 0, 7); g.fill(); }
    for (const x of [0.2, 0.5, 0.8]) B.glow(g, w * x, h * 0.84, w * 0.14, 'rgba(255,180,80,.18)'); }
  // the title (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.53, F = B.fit ? B.fit(safe, w, ly - w * 0.2, ly + w * 0.2) : { cx: w / 2, w };
  const sz = logo(g, F.cx, ly, Math.min(w * 0.8, F.w), w * 0.15);
  text(g, 'NIGHT OF LANTERNS', F.cx, ly + sz * 1.55, w * 0.036, { font: FDL, weight: 400, color: '#ffe9a8', stroke: INK, sw: w * 0.012, ls: 5, max: F.w * 0.9 });
  // Old Moth in a gold pillar, Tomori waving, a black cat crossing
  beam(g, 'pY', w * 0.7, h * 0.97, h * 0.3);
  pic(g, 'cabF', w * 0.6, h * 0.88, w * 0.44, { shadow: 'rgba(0,0,0,.5)' });
  B.glow(g, w * 0.18, h * 0.86, w * 0.24, 'rgba(255,200,110,.28)');
  pic(g, 'tom', w * 0.18, h * 0.875, w * 0.36, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'cat', w * 0.9, h * 0.97, w * 0.12, { flip: true });
  // a plate: the company's name, chequer edged
  { const px = w * 0.62, py = h * 0.975, pw = w * 0.42, ph = w * 0.06;
    g.fillStyle = INK; rr(g, px - pw / 2 - 4, py - ph / 2 - 4, pw + 8, ph + 8, 8); g.fill();
    g.save(); rr(g, px - pw / 2, py - ph / 2, pw, ph, 6); g.clip(); g.fillStyle = GOLD; g.fillRect(px - pw / 2, py - ph / 2, pw, ph); chequer(g, px - pw / 2, py - ph / 2, px + pw / 2, ph * 0.1); chequer(g, px - pw / 2, py + ph / 2 - ph * 0.2, px + pw / 2, ph * 0.1); g.restore();
    text(g, 'GHOST CAB CO.', px, py + 1, ph * 0.42, { font: FDL, weight: 400, color: INK, max: pw - ph * 0.6, ls: 2 }); }
  rstamp(g, w * 0.86, h * 0.58, w * 0.06, 'NIGHT SHIFT', 'OK', '#ffe9a8', 0.35, -0.2);
  B.vignette(g, w, h, 0.4);
  B.grain(g, w, h, 5000, 0.05, 7);
}
function panel(g, w, h, L) {
  // a deep night panel with stars, the cab's chequer band along the front edge
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#24185a'); gr.addColorStop(1, '#120c2c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  K().stars(g, 0, 0, w, h - 60, 160, 13, '#fff6d8');
  g.fillStyle = INK; g.fillRect(0, h - 52, w, 52); chequer(g, 0, h - 44, w, 18); g.fillStyle = GOLD; g.fillRect(0, h - 52, w, 6);
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,210,90,.5)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (const r of [1, 2, 3]) { g.save(); g.translate(lx, ly); g.rotate(r * Math.PI / 2); g.fillStyle = 'rgba(255,210,90,.8)'; g.beginPath(); g.moveTo(0, -116); g.lineTo(12, -98); g.lineTo(-12, -98); g.fill(); g.restore(); }
  text(g, N('txSteer') + ' / ↓ ' + N('txBrake'), lx, ly + 134, 26, { color: '#ffe9a8', max: 340 });
  const lab = (xy, s, col) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + 106, 26, { color: '#fff', max: 260 }); };
  lab(L.a, 'A  ' + N('txDash'), '#8af5cf'); lab(L.b, 'B  ' + N('txBrake'), GOLD);
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: GOLD });
  logo(g, w * 0.53, h * 0.6, w * 0.2, 64);
  pic(g, 'tomS', w * 0.34, h * 0.6, 150);
}

window.TAXI_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) {
    const fn = s === 'L' ? cardHow : cardCast; let over = 0;
    for (FS = 1; FS > 0.7; FS -= 0.05) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.restore(); over = fn(g, w, h); if (over <= 0) break; }
    if (over > 0) console.warn('taxi cab: card', s, 'runs over', CAB.lang, Math.round(over));
    FS = 1;
  },
  panel,
});
})();
