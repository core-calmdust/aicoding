/* SNOWBALL FRONT — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art and
   the control panel overlay (a gun cabinet: the blaster lies in its holster on the left, the big DUCK button on the
   right). Illustrated (art.js), set in print fonts, in the player's language. A bright winter valley: a cold blue sky,
   snowy hills and firs, the village's snow wall, Mitten in front and the Snowman Army coming over the hill; the logo in
   packed snow over a red banner. app.js hands these to Cab (js/cabinet3d.js) as game.cab and calls Cab.redraw() when the
   fonts and pictures have arrived or the language changes. claude/bitbox-spec.md §3.1, claude/bitbox-snow-spec.md §8. */
(function () {
'use strict';
const A = window.SNOW_ART;
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { tag: '雪だるま軍団から村を守れ！', how: 'あそびかた', s1: '攻めてくる雪だるま兵を雪玉でやっつけろ！', s2: '雪玉が飛んできたら壁の陰にかがんでよけろ', s3: '長押しで投げると大玉！盾も壁もふっとばす', ctl: 'そうさ', aim: 'ねらう', aimN: '銃口を画面に向けると照準が動く。ミトンは照準の下へ走る', thr: '投げる', thrN: '引き金を長押し：大玉', duck: 'かがむ', duckN: 'かがんでいる間に雪玉をにぎる（8個まで）。手がいっぱいなら壁を直す', mitten: 'ミトン', mittenL: '谷いちばんの雪合戦名人', army: '雪だるま軍団', nP: '兵士', nG: '盾兵', gN: '投げる瞬間をねらえ。大玉なら盾ごと', nS: 'ソリ兵', sN: '壁に着く前に止めろ', nM: '迫撃班', mN: '赤い輪が閉じたらかがめ', nA: 'かさ降下兵', aN: 'かさを割れ', nR: '大玉ころがし', rN: '6発で割れる。壁をこわす！', nN: 'つらら狙撃兵', nNn: 'キラッと光ったらかがめ', nB: 'ゆきうさぎ', bN: '撃っちゃダメ！', boss: 'ブリザード将軍', bossQ: '冬よ永遠に！春など来させぬ！', sc: '得点表', shot: '雪玉を撃ち落とす', chain: '外さず当て続けると CHAIN ×2〜×5', item: 'アイテム（風船を割ると出る）', iCocoa: 'ココア：ハート1つ回復', iIce: '氷の玉：盾をつらぬく', iTri: 'トリプル：3つ同時に投げる', iBkt: 'バケツ：1回守る', iCan: '雪大砲：連射', iAva: '雪崩：敵が全滅', play: '1プレイ' },
  en: { tag: 'Hold the village against the Snowman Army!', how: 'HOW TO PLAY', s1: 'Knock out the snowman troops with snowballs!', s2: 'Snowball coming? Duck behind the wall', s3: 'Hold the trigger for a big one: it blasts shields and walls', ctl: 'CONTROLS', aim: 'Aim', aimN: 'Point the gun at the screen to move the sight. Mitten runs to stay under it', thr: 'Throw', thrN: 'Hold the trigger: big snowball', duck: 'Duck', duckN: 'While ducked she packs snowballs (up to 8). Hands full? She mends the wall', mitten: 'MITTEN', mittenL: 'The best snowball thrower in the valley', army: 'THE SNOWMAN ARMY', nP: 'Private', nG: 'Shield guard', gN: 'Hit him as he throws, or blast the shield with a big one', nS: 'Sledder', sN: 'Stop him before the wall', nM: 'Mortar team', mN: 'Duck when the red ring closes', nA: 'Umbrella drop', aN: 'Pop the umbrella', nR: 'Roller', rN: 'Six hits to break. It smashes walls!', nN: 'Icicle sniper', nNn: 'Duck at the glint', nB: 'Snow bunny', bN: "Don't hit it!", boss: 'GENERAL BLIZZARD', bossQ: 'Winter forever! Spring shall never come!', sc: 'SCORE', shot: 'Shoot down a snowball in the air', chain: 'Hit without a miss: CHAIN ×2–×5', item: 'ITEMS (pop the balloons)', iCocoa: 'Cocoa: one heart back', iIce: 'Ice balls: go through shields', iTri: 'Triple: three at a time', iBkt: 'Bucket: blocks one hit', iCan: 'Snow cannon: rapid fire', iAva: 'Avalanche: clears the field', play: '1 PLAY' },
  zh: { tag: '从雪人军团手中守住村庄！', how: '玩法', s1: '用雪球打倒进攻的雪人士兵！', s2: '雪球飞来时，躲到墙后蹲下', s3: '长按投掷就是大雪球！盾牌和墙壁都能打飞', ctl: '操作', aim: '瞄准', aimN: '用枪口对准画面即可移动准星，米顿会跑到准星下方', thr: '投掷', thrN: '长按扳机：大雪球', duck: '蹲下', duckN: '蹲下时会捏雪球（最多8个）。拿满时就修补墙壁', mitten: '米顿', mittenL: '山谷里最厉害的雪仗高手', army: '雪人军团', nP: '士兵', nG: '盾兵', gN: '趁他投掷时打，或用大雪球连盾打飞', nS: '雪橇兵', sN: '在撞到墙前拦住他', nM: '迫击炮班', mN: '红圈收紧时蹲下', nA: '伞降兵', aN: '打破雨伞', nR: '滚雪球兵', rN: '打6下才碎，会撞坏墙壁！', nN: '冰柱狙击手', nNn: '一闪光就蹲下', nB: '雪兔', bN: '不要打它！', boss: '暴雪将军', bossQ: '冬天永存！春天休想到来！', sc: '得分表', shot: '击落飞来的雪球', chain: '连续命中：CHAIN ×2〜×5', item: '道具（打破气球获得）', iCocoa: '可可：恢复一颗心', iIce: '冰球：穿透盾牌', iTri: '三连发：一次投三个', iBkt: '水桶：挡住一次攻击', iCan: '雪炮：连射', iAva: '雪崩：敌人全灭', play: '1局' },
  'zh-TW': { tag: '從雪人軍團手中守住村莊！', how: '玩法', s1: '用雪球打倒進攻的雪人士兵！', s2: '雪球飛來時，躲到牆後蹲下', s3: '長按投擲就是大雪球！盾牌和牆壁都能打飛', ctl: '操作', aim: '瞄準', aimN: '用槍口對準畫面即可移動準星，米頓會跑到準星下方', thr: '投擲', thrN: '長按扳機：大雪球', duck: '蹲下', duckN: '蹲下時會捏雪球（最多8個）。拿滿時就修補牆壁', mitten: '米頓', mittenL: '山谷裡最厲害的雪仗高手', army: '雪人軍團', nP: '士兵', nG: '盾兵', gN: '趁他投擲時打，或用大雪球連盾打飛', nS: '雪橇兵', sN: '在撞到牆前攔住他', nM: '迫擊砲班', mN: '紅圈收緊時蹲下', nA: '傘降兵', aN: '打破雨傘', nR: '滾雪球兵', rN: '打6下才碎，會撞壞牆壁！', nN: '冰柱狙擊手', nNn: '一閃光就蹲下', nB: '雪兔', bN: '不要打牠！', boss: '暴雪將軍', bossQ: '冬天永存！春天休想到來！', sc: '得分表', shot: '擊落飛來的雪球', chain: '連續命中：CHAIN ×2〜×5', item: '道具（打破氣球獲得）', iCocoa: '可可：恢復一顆心', iIce: '冰球：穿透盾牌', iTri: '三連發：一次投三個', iBkt: '水桶：擋住一次攻擊', iCan: '雪砲：連射', iAva: '雪崩：敵人全滅', play: '1局' },
  ko: { tag: '눈사람 군단으로부터 마을을 지켜라!', how: '플레이 방법', s1: '쳐들어오는 눈사람 병사를 눈덩이로 쓰러뜨려라!', s2: '눈덩이가 날아오면 벽 뒤로 숙여 피하라', s3: '길게 눌러 던지면 큰 눈덩이! 방패도 벽도 날려 버린다', ctl: '조작', aim: '조준', aimN: '총구를 화면에 향하면 조준이 움직인다. 미튼은 조준 아래로 달려간다', thr: '던지기', thrN: '방아쇠를 길게: 큰 눈덩이', duck: '숙이기', duckN: '숙인 동안 눈덩이를 만든다(최대 8개). 손이 가득하면 벽을 고친다', mitten: '미튼', mittenL: '골짜기 최고의 눈싸움 명수', army: '눈사람 군단', nP: '병사', nG: '방패병', gN: '던지는 순간을 노려라. 큰 눈덩이면 방패째', nS: '썰매병', sN: '벽에 닿기 전에 막아라', nM: '박격포반', mN: '빨간 원이 좁혀지면 숙여라', nA: '우산 강하병', aN: '우산을 터뜨려라', nR: '눈덩이 굴리기', rN: '6발에 깨진다. 벽을 부순다!', nN: '고드름 저격병', nNn: '반짝이면 숙여라', nB: '눈토끼', bN: '맞히면 안 돼!', boss: '블리자드 장군', bossQ: '겨울이여 영원하라! 봄은 오지 못한다!', sc: '점수표', shot: '날아오는 눈덩이 격추', chain: '빗나가지 않고 맞히면 CHAIN ×2〜×5', item: '아이템(풍선을 터뜨리면 나온다)', iCocoa: '코코아: 하트 1개 회복', iIce: '얼음 눈덩이: 방패를 꿰뚫는다', iTri: '트리플: 3개 동시에', iBkt: '양동이: 1번 막는다', iCan: '눈 대포: 연사', iAva: '눈사태: 적 전멸', play: '1플레이' },
  es: { tag: '¡Defiende el pueblo del Ejército de Nieve!', how: 'CÓMO JUGAR', s1: '¡Derriba a las tropas de muñecos de nieve a bolazos!', s2: '¿Viene una bola? Agáchate tras el muro', s3: 'Mantén el gatillo para una bola gigante: rompe escudos y muros', ctl: 'CONTROLES', aim: 'Apuntar', aimN: 'Apunta la pistola a la pantalla para mover la mira. Mitten corre a ponerse debajo', thr: 'Lanzar', thrN: 'Mantén el gatillo: bola gigante', duck: 'Agacharse', duckN: 'Agachada hace bolas (hasta 8). Con las manos llenas, repara el muro', mitten: 'MITTEN', mittenL: 'La mejor lanzadora de bolas del valle', army: 'EL EJÉRCITO DE NIEVE', nP: 'Soldado', nG: 'Escudero', gN: 'Dale cuando lanza, o rompe el escudo con una gigante', nS: 'Trineo', sN: 'Páralo antes del muro', nM: 'Mortero', mN: 'Agáchate cuando se cierre el aro rojo', nA: 'Paraguas', aN: 'Revienta el paraguas', nR: 'Bola rodante', rN: 'Seis golpes para romperla. ¡Destroza muros!', nN: 'Francotirador', nNn: 'Agáchate al ver el destello', nB: 'Conejito', bN: '¡No le des!', boss: 'GENERAL VENTISCA', bossQ: '¡Invierno eterno! ¡La primavera nunca llegará!', sc: 'PUNTOS', shot: 'Derribar una bola en el aire', chain: 'Acierta sin fallar: CHAIN ×2–×5', item: 'OBJETOS (revienta los globos)', iCocoa: 'Cacao: recupera un corazón', iIce: 'Bolas de hielo: atraviesan escudos', iTri: 'Triple: tres a la vez', iBkt: 'Cubo: para un golpe', iCan: 'Cañón de nieve: ráfaga', iAva: 'Alud: barre el campo', play: '1 PARTIDA' },
  fr: { tag: 'Défends le village contre l’Armée des Neiges !', how: 'COMMENT JOUER', s1: 'Renverse les bonshommes de neige à coups de boules !', s2: 'Une boule arrive ? Baisse-toi derrière le mur', s3: 'Maintiens la gâchette pour une grosse boule : boucliers et murs volent', ctl: 'COMMANDES', aim: 'Viser', aimN: 'Pointe le pistolet vers l’écran pour bouger le viseur. Mitten court se placer dessous', thr: 'Lancer', thrN: 'Gâchette maintenue : grosse boule', duck: 'Se baisser', duckN: 'Baissée, elle fait des boules (8 max). Mains pleines ? Elle répare le mur', mitten: 'MITTEN', mittenL: 'La meilleure lanceuse de la vallée', army: 'L’ARMÉE DES NEIGES', nP: 'Soldat', nG: 'Garde au bouclier', gN: 'Vise-le quand il lance, ou fais sauter le bouclier', nS: 'Luge', sN: 'Arrête-le avant le mur', nM: 'Mortier', mN: 'Baisse-toi quand l’anneau rouge se ferme', nA: 'Parapluie', aN: 'Crève le parapluie', nR: 'Rouleur', rN: 'Six coups pour la briser. Elle casse les murs !', nN: 'Tireur de glaçons', nNn: 'Baisse-toi à l’éclat', nB: 'Lapin des neiges', bN: 'Ne le touche pas !', boss: 'GÉNÉRAL BLIZZARD', bossQ: 'L’hiver à jamais ! Le printemps ne viendra pas !', sc: 'POINTS', shot: 'Abattre une boule en vol', chain: 'Touche sans rater : CHAIN ×2–×5', item: 'OBJETS (crève les ballons)', iCocoa: 'Cacao : un cœur en plus', iIce: 'Boules de glace : percent les boucliers', iTri: 'Triple : trois à la fois', iBkt: 'Seau : bloque un coup', iCan: 'Canon à neige : rafale', iAva: 'Avalanche : nettoie le terrain', play: '1 PARTIE' },
  pt: { tag: 'Defenda a vila do Exército de Neve!', how: 'COMO JOGAR', s1: 'Derrube as tropas de bonecos de neve com bolas!', s2: 'Vem bola? Abaixe-se atrás do muro', s3: 'Segure o gatilho para uma bola gigante: derruba escudos e muros', ctl: 'CONTROLES', aim: 'Mirar', aimN: 'Aponte a pistola para a tela para mover a mira. Mitten corre para ficar embaixo', thr: 'Lançar', thrN: 'Segure o gatilho: bola gigante', duck: 'Abaixar', duckN: 'Abaixada, ela faz bolas (até 8). Mãos cheias? Ela conserta o muro', mitten: 'MITTEN', mittenL: 'A melhor lançadora de bolas do vale', army: 'O EXÉRCITO DE NEVE', nP: 'Soldado', nG: 'Guarda de escudo', gN: 'Acerte quando ele lança, ou estoure o escudo com uma gigante', nS: 'Trenó', sN: 'Pare-o antes do muro', nM: 'Morteiro', mN: 'Abaixe-se quando o anel vermelho fechar', nA: 'Guarda-chuva', aN: 'Estoure o guarda-chuva', nR: 'Rolador', rN: 'Seis acertos para quebrar. Destrói muros!', nN: 'Atirador de gelo', nNn: 'Abaixe-se no brilho', nB: 'Coelho da neve', bN: 'Não acerte!', boss: 'GENERAL NEVASCA', bossQ: 'Inverno para sempre! A primavera nunca virá!', sc: 'PONTOS', shot: 'Derrubar uma bola no ar', chain: 'Acerte sem errar: CHAIN ×2–×5', item: 'ITENS (estoure os balões)', iCocoa: 'Chocolate: recupera um coração', iIce: 'Bolas de gelo: atravessam escudos', iTri: 'Tripla: três de uma vez', iBkt: 'Balde: bloqueia um golpe', iCan: 'Canhão de neve: rajada', iAva: 'Avalanche: limpa o campo', play: '1 JOGO' },
  de: { tag: 'Verteidige das Dorf gegen die Schneemann-Armee!', how: 'SPIELANLEITUNG', s1: 'Wirf die Schneemann-Soldaten mit Schneebällen um!', s2: 'Kommt ein Ball? Duck dich hinter die Mauer', s3: 'Abzug halten für einen Riesenball: Er sprengt Schilde und Mauern', ctl: 'STEUERUNG', aim: 'Zielen', aimN: 'Richte die Pistole auf den Bildschirm, um das Visier zu bewegen. Mitten läuft darunter mit', thr: 'Werfen', thrN: 'Abzug halten: Riesenball', duck: 'Ducken', duckN: 'Geduckt formt sie Schneebälle (bis 8). Hände voll? Dann flickt sie die Mauer', mitten: 'MITTEN', mittenL: 'Die beste Werferin im ganzen Tal', army: 'DIE SCHNEEMANN-ARMEE', nP: 'Soldat', nG: 'Schildwache', gN: 'Triff ihn beim Wurf oder spreng den Schild mit einem Riesenball', nS: 'Schlittler', sN: 'Halt ihn vor der Mauer auf', nM: 'Mörsertrupp', mN: 'Ducken, wenn sich der rote Ring schließt', nA: 'Schirmspringer', aN: 'Schirm zerplatzen lassen', nR: 'Roller', rN: 'Sechs Treffer zum Zerbrechen. Er reißt Mauern ein!', nN: 'Eiszapfen-Schütze', nNn: 'Beim Funkeln ducken', nB: 'Schneehase', bN: 'Nicht treffen!', boss: 'GENERAL BLIZZARD', bossQ: 'Ewiger Winter! Der Frühling kommt nie!', sc: 'PUNKTE', shot: 'Einen Ball in der Luft abschießen', chain: 'Ohne Fehlwurf treffen: CHAIN ×2–×5', item: 'ITEMS (Ballons zerplatzen lassen)', iCocoa: 'Kakao: ein Herz zurück', iIce: 'Eisbälle: durchschlagen Schilde', iTri: 'Dreifach: drei auf einmal', iBkt: 'Eimer: hält einen Treffer ab', iCan: 'Schneekanone: Dauerfeuer', iAva: 'Lawine: räumt das Feld', play: '1 SPIEL' },
  ru: { tag: 'Защити деревню от Армии Снеговиков!', how: 'КАК ИГРАТЬ', s1: 'Сбивай снеговиков-солдат снежками!', s2: 'Летит снежок? Пригнись за стеной', s3: 'Держи спуск — выйдет большой ком: сносит щиты и стены', ctl: 'УПРАВЛЕНИЕ', aim: 'Прицел', aimN: 'Наведи пистолет на экран — прицел двинется. Миттен бежит под него', thr: 'Бросок', thrN: 'Держи спуск: большой ком', duck: 'Пригнуться', duckN: 'Пригнувшись, лепит снежки (до 8). Руки полны — чинит стену', mitten: 'МИТТЕН', mittenL: 'Лучший метатель снежков в долине', army: 'АРМИЯ СНЕГОВИКОВ', nP: 'Рядовой', nG: 'Щитоносец', gN: 'Бей, когда он бросает, или снеси щит большим комом', nS: 'Саночник', sN: 'Останови до стены', nM: 'Миномётчики', mN: 'Пригнись, когда красное кольцо сожмётся', nA: 'Зонтик-десант', aN: 'Лопни зонтик', nR: 'Катун', rN: 'Шесть попаданий. Ломает стены!', nN: 'Снайпер-сосулька', nNn: 'Блеснуло — пригнись', nB: 'Снежный зайчик', bN: 'Не попади!', boss: 'ГЕНЕРАЛ БУРАН', bossQ: 'Вечная зима! Весне не бывать!', sc: 'ОЧКИ', shot: 'Сбить снежок в воздухе', chain: 'Попадай без промахов: CHAIN ×2–×5', item: 'ПРЕДМЕТЫ (лопай шарики)', iCocoa: 'Какао: одно сердце', iIce: 'Ледяные: пробивают щиты', iTri: 'Тройной: три сразу', iBkt: 'Ведро: держит один удар', iCan: 'Снежная пушка: очередь', iAva: 'Лавина: сметает всех', play: '1 ИГРА' },
  tr: { tag: 'Köyü Kardan Adam Ordusu’na karşı koru!', how: 'NASIL OYNANIR', s1: 'Kardan adam askerlerini kartopuyla devir!', s2: 'Kartopu mu geliyor? Duvarın ardına eğil', s3: 'Tetiği basılı tut, dev kartopu: kalkanları ve duvarları uçurur', ctl: 'KONTROLLER', aim: 'Nişan', aimN: 'Tabancayı ekrana doğrult, nişangâh hareket eder. Mitten onun altına koşar', thr: 'Fırlat', thrN: 'Tetiği basılı tut: dev kartopu', duck: 'Eğil', duckN: 'Eğilince kartopu yapar (en çok 8). Eli doluysa duvarı onarır', mitten: 'MITTEN', mittenL: 'Vadinin en iyi kartopu atıcısı', army: 'KARDAN ADAM ORDUSU', nP: 'Er', nG: 'Kalkanlı muhafız', gN: 'Atarken vur ya da kalkanı dev topla uçur', nS: 'Kızakçı', sN: 'Duvara varmadan durdur', nM: 'Havan ekibi', mN: 'Kırmızı halka kapanınca eğil', nA: 'Şemsiyeli', aN: 'Şemsiyeyi patlat', nR: 'Yuvarlayıcı', rN: 'Altı vuruşta kırılır. Duvar yıkar!', nN: 'Buz keskin nişancısı', nNn: 'Parıltıda eğil', nB: 'Kar tavşanı', bN: 'Vurma!', boss: 'TİPİ GENERAL', bossQ: 'Sonsuz kış! Bahar asla gelmeyecek!', sc: 'PUANLAR', shot: 'Havada kartopu düşür', chain: 'Iskalamadan vur: CHAIN ×2–×5', item: 'EŞYALAR (balonları patlat)', iCocoa: 'Kakao: bir kalp', iIce: 'Buz toplar: kalkanı deler', iTri: 'Üçlü: aynı anda üç', iBkt: 'Kova: bir darbeyi önler', iCan: 'Kar topu: seri atış', iAva: 'Çığ: alanı temizler', play: '1 OYUN' },
  id: { tag: 'Lindungi desa dari Pasukan Manusia Salju!', how: 'CARA MAIN', s1: 'Robohkan prajurit manusia salju dengan bola salju!', s2: 'Ada bola datang? Merunduk di balik tembok', s3: 'Tahan pelatuk untuk bola raksasa: perisai dan tembok hancur', ctl: 'KONTROL', aim: 'Bidik', aimN: 'Arahkan pistol ke layar untuk menggerakkan bidikan. Mitten berlari ke bawahnya', thr: 'Lempar', thrN: 'Tahan pelatuk: bola raksasa', duck: 'Merunduk', duckN: 'Saat merunduk ia membuat bola (maks. 8). Tangan penuh? Ia memperbaiki tembok', mitten: 'MITTEN', mittenL: 'Pelempar bola salju terbaik di lembah', army: 'PASUKAN MANUSIA SALJU', nP: 'Prajurit', nG: 'Penjaga perisai', gN: 'Kenai saat ia melempar, atau hancurkan perisainya', nS: 'Penyeret kereta', sN: 'Hentikan sebelum tembok', nM: 'Regu mortir', mN: 'Merunduk saat cincin merah menutup', nA: 'Penerjun payung', aN: 'Pecahkan payungnya', nR: 'Penggelinding', rN: 'Enam kali kena baru pecah. Merusak tembok!', nN: 'Penembak es', nNn: 'Merunduk saat berkilat', nB: 'Kelinci salju', bN: 'Jangan dikenai!', boss: 'JENDERAL BADAI', bossQ: 'Musim dingin selamanya! Musim semi takkan datang!', sc: 'SKOR', shot: 'Menembak jatuh bola di udara', chain: 'Kena tanpa meleset: CHAIN ×2–×5', item: 'ITEM (pecahkan balon)', iCocoa: 'Kakao: pulihkan satu hati', iIce: 'Bola es: menembus perisai', iTri: 'Tripel: tiga sekaligus', iBkt: 'Ember: menahan satu serangan', iCan: 'Meriam salju: tembak beruntun', iAva: 'Longsor: musuh lenyap', play: '1 MAIN' },
  hi: { tag: 'स्नोमैन सेना से गाँव को बचाओ!', how: 'कैसे खेलें', s1: 'बर्फ़ के गोलों से स्नोमैन सैनिकों को गिराओ!', s2: 'गोला आ रहा है? दीवार के पीछे झुक जाओ', s3: 'ट्रिगर दबाए रखो तो बड़ा गोला: ढाल और दीवार उड़ा दे', ctl: 'नियंत्रण', aim: 'निशाना', aimN: 'बंदूक़ स्क्रीन की ओर करो, निशाना हिलेगा। मिटन उसके नीचे दौड़ती है', thr: 'फेंको', thrN: 'ट्रिगर दबाए रखो: बड़ा गोला', duck: 'झुको', duckN: 'झुककर गोले बनाती है (8 तक)। हाथ भरे हों तो दीवार ठीक करती है', mitten: 'मिटन', mittenL: 'घाटी की सबसे बढ़िया गोला फेंकने वाली', army: 'स्नोमैन सेना', nP: 'सिपाही', nG: 'ढाल वाला', gN: 'फेंकते समय मारो, या बड़े गोले से ढाल उड़ाओ', nS: 'स्लेज वाला', sN: 'दीवार से पहले रोको', nM: 'मोर्टार दल', mN: 'लाल घेरा सिकुड़े तो झुको', nA: 'छतरी वाला', aN: 'छतरी फोड़ो', nR: 'लुढ़काने वाला', rN: 'छह वार में टूटे। दीवार तोड़ता है!', nN: 'हिमलंब निशानेबाज़', nNn: 'चमक दिखे तो झुको', nB: 'बर्फ़ीला ख़रगोश', bN: 'इसे मत मारो!', boss: 'जनरल बर्फ़ानी', bossQ: 'सदा सर्दी! बसंत कभी नहीं आएगा!', sc: 'अंक', shot: 'हवा में गोला गिराओ', chain: 'बिना चूके मारो: CHAIN ×2–×5', item: 'चीज़ें (ग़ुब्बारे फोड़ो)', iCocoa: 'कोको: एक दिल वापस', iIce: 'बर्फ़ के गोले: ढाल भेदें', iTri: 'तिहरा: एक साथ तीन', iBkt: 'बाल्टी: एक वार रोके', iCan: 'बर्फ़ तोप: लगातार', iAva: 'हिमस्खलन: सब साफ़', play: '1 खेल' },
  ar: { tag: 'احمِ القرية من جيش رجال الثلج!', how: 'طريقة اللعب', s1: 'أسقط جنود رجال الثلج بكرات الثلج!', s2: 'كرة قادمة؟ انحنِ خلف الجدار', s3: 'اضغط الزناد مطولًا لكرة عملاقة تطيح بالدروع والجدران', ctl: 'التحكم', aim: 'التصويب', aimN: 'وجّه المسدس نحو الشاشة ليتحرك المؤشر، وتركض ميتن تحته', thr: 'رمي', thrN: 'اضغط الزناد مطولًا: كرة عملاقة', duck: 'انحناء', duckN: 'وهي منحنية تصنع الكرات (حتى 8). إن امتلأت يداها ترمّم الجدار', mitten: 'ميتن', mittenL: 'أمهر رامية كرات ثلج في الوادي', army: 'جيش رجال الثلج', nP: 'جندي', nG: 'حامل الدرع', gN: 'أصبه وهو يرمي، أو حطّم الدرع بكرة عملاقة', nS: 'صاحب الزلاجة', sN: 'أوقفه قبل الجدار', nM: 'فرقة الهاون', mN: 'انحنِ حين تنغلق الحلقة الحمراء', nA: 'المظلي', aN: 'افقأ المظلة', nR: 'الدحراج', rN: 'ست إصابات لكسرها. تهدم الجدران!', nN: 'قناص الجليد', nNn: 'انحنِ عند اللمعة', nB: 'أرنب الثلج', bN: 'لا تصبه!', boss: 'الجنرال عاصفة', bossQ: 'شتاء إلى الأبد! لن يأتي الربيع!', sc: 'النقاط', shot: 'إسقاط كرة في الهواء', chain: 'أصب دون أن تخطئ: CHAIN ×2–×5', item: 'العناصر (افقأ البالونات)', iCocoa: 'كاكاو: قلب واحد', iIce: 'كرات جليد: تخترق الدروع', iTri: 'ثلاثية: ثلاث معًا', iBkt: 'دلو: يصدّ ضربة', iCan: 'مدفع الثلج: رمي متتابع', iAva: 'انهيار ثلجي: يمسح الميدان', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py snow); Chinese, Korean, Hindi and Arabic
// are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'SF Dela', " + SYS, FB = "'SF Round', " + SYS;
const FDL = "'SF Dela', sans-serif";   // the logo and numbers: always the print face
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {}, gun: true };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['SF Dela', 'cabfont-dela.woff2', '400'], ['SF Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { mThrow: A.mitten('throw'), mCheer: A.mitten('cheer'), mWave: A.mitten('wave'),
    trooper: A.trooper(), officer: A.trooper({ helm: '#e2343f', helm2: '#a8182a' }), armsUp: A.trooper({ arms: 'up' }),
    guard: A.guard(), sled: A.sled(), mortar: A.mortar(), para: A.para(), roller: A.roller(), sniper: A.sniper(), bunny: A.bunny(),
    balloon: A.balloon(), cocoa: A.cocoa(), bucket: A.bucket(), cannon: A.cannon(), heart: A.heart(), ball: A.ball(),
    general: A.general(), bigman: A.bigman(), gun: A.gun(), btnB: A.button('#3b6fe0', '#2448a8'), wall: A.wall() };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#151a3a', RED = '#e2343f', RED2 = '#a8182a', YEL = '#ffc42e', BLUE = '#3b6fe0', ICE = '#bfe4ff';
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
// text that fits: shrinks to o.max; outline (o.stroke) under the fill
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.rot) { g.translate(x, y); g.rotate(o.rot); x = 0; y = 0; }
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
      if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー：]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
      else cur = t;
    }
    if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.28);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  if (o.align === 'left' && CAB.lang === 'ar') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}

/* ---------------- the winter valley: sky, far peaks, snowy hills, firs, falling snow ---------------- */
function sky(g, x, y, w, h, o = {}) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  (o.dusk ? [[0, '#1c2a6a'], [0.45, '#5a5aa8'], [0.8, '#f0a0b8'], [1, '#ffd8a8']] : [[0, '#2a6ad8'], [0.5, '#6aa8f0'], [0.85, '#bfe0ff'], [1, '#eaf6ff']]).forEach(([t, c]) => gr.addColorStop(t, c));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function cloud(g, cx, cy, r, a = 0.9) {
  g.save(); g.globalAlpha = a; g.fillStyle = '#fff';
  for (const [dx, dy, k] of [[-1.3, 0.2, 0.6], [-0.6, -0.25, 0.85], [0.2, -0.4, 1], [1, -0.1, 0.75], [1.6, 0.25, 0.5]]) { g.beginPath(); g.arc(cx + dx * r, cy + dy * r, r * k, 0, 7); g.fill(); }
  g.fillRect(cx - 1.6 * r, cy + 0.2 * r, 3.4 * r, 0.55 * r);
  g.globalAlpha = a * 0.35; g.fillStyle = '#9ab8e8'; g.fillRect(cx - 1.6 * r, cy + 0.55 * r, 3.4 * r, 0.2 * r);
  g.restore();
}
// a jagged range of peaks with snow caps and a shaded side
function peaks(g, x, w, base, hMax, seed, col, shade) {
  const R = rnd(seed); let px = x - 40;
  while (px < x + w + 40) {
    const pw = 120 + R() * 160, ph = hMax * (0.55 + R() * 0.45), cx = px + pw / 2, top = base - ph;
    g.fillStyle = col; g.beginPath(); g.moveTo(px, base); g.lineTo(cx, top); g.lineTo(px + pw, base); g.fill();
    g.fillStyle = shade; g.beginPath(); g.moveTo(cx, top); g.lineTo(px + pw, base); g.lineTo(cx + pw * 0.08, base); g.fill();
    g.fillStyle = '#fbfdff'; g.beginPath(); g.moveTo(cx, top); g.lineTo(cx - pw * 0.16, top + ph * 0.3); g.lineTo(cx - pw * 0.06, top + ph * 0.24); g.lineTo(cx + pw * 0.02, top + ph * 0.34); g.lineTo(cx + pw * 0.1, top + ph * 0.25); g.lineTo(cx + pw * 0.16, top + ph * 0.3); g.closePath(); g.fill();
    px += pw * (0.55 + R() * 0.3);
  }
}
// a rolling snowfield: a wavy top edge, white with a blue shade at the bottom
function hill(g, x, w, y, amp, h, seed, c0, c1) {
  const R = rnd(seed), ph = R() * 6, fr = 0.004 + R() * 0.004;
  g.beginPath(); g.moveTo(x, y + h);
  for (let xx = x; xx <= x + w + 8; xx += 8) g.lineTo(xx, y + Math.sin(ph + xx * fr) * amp + Math.sin(ph * 2 + xx * fr * 2.7) * amp * 0.35);
  g.lineTo(x + w, y + h); g.closePath();
  const gr = g.createLinearGradient(0, y - amp, 0, y + h); gr.addColorStop(0, c0 || '#ffffff'); gr.addColorStop(1, c1 || '#c6d8f4'); g.fillStyle = gr; g.fill();
}
// a fir tree with snow on its boughs
function fir(g, x, base, h, col = '#1f5a4a', snow = true) {
  const w = h * 0.42;
  g.fillStyle = '#5a3a22'; g.fillRect(x - h * 0.03, base - h * 0.1, h * 0.06, h * 0.1);
  for (let i = 0; i < 4; i++) {
    const t = i / 4, ty = base - h * (1 - t * 0.78), by = base - h * (0.08 + (3 - i) * 0.2) + h * 0.06, bw = w * (0.4 + t * 0.6) / 2;
    g.fillStyle = col; g.beginPath(); g.moveTo(x, ty); g.lineTo(x + bw, by); g.lineTo(x - bw, by); g.closePath(); g.fill();
    if (snow) { g.fillStyle = '#fbfdff'; g.beginPath(); g.moveTo(x, ty); g.lineTo(x + bw * 0.62, ty + (by - ty) * 0.62); g.quadraticCurveTo(x, ty + (by - ty) * 0.48, x - bw * 0.7, ty + (by - ty) * 0.7); g.closePath(); g.fill(); }
  }
}
function flakes(g, x, y, w, h, n, seed, r0 = 1.2, a = 0.85) {
  const R = rnd(seed); g.save(); g.fillStyle = '#fff';
  for (let i = 0; i < n; i++) { const r = r0 + R() * r0 * 2; g.globalAlpha = a * (0.4 + R() * 0.6); g.beginPath(); g.arc(x + R() * w, y + R() * h, r, 0, 7); g.fill(); }
  g.restore();
}
// a snowflake star (six arms with barbs) — on headings and the marquee
function crystal(g, cx, cy, r, col = '#fff', lw) {
  g.save(); g.translate(cx, cy); g.strokeStyle = col; g.lineWidth = lw || r * 0.14; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.24, -r * 0.78); g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.24, -r * 0.78); g.stroke(); }
  g.restore();
}
// the village's snow wall along the bottom of a scene, its blocks drawn in
function snowWall(g, x, w, y, h) {
  g.save();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#e4eefc'); gr.addColorStop(1, '#b8cbec'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(x, y + h); const R = rnd(31);
  for (let xx = x; xx <= x + w + 20; xx += 20) g.lineTo(xx, y + (R() - 0.5) * h * 0.12);
  g.lineTo(x + w, y + h); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(120,150,210,.55)'; g.lineWidth = Math.max(1.5, h * 0.03);
  const rows = 3, rh = h / rows;
  for (let r = 1; r < rows; r++) { g.beginPath(); g.moveTo(x, y + r * rh); g.lineTo(x + w, y + r * rh); g.stroke(); }
  for (let r = 0; r < rows; r++) for (let xx = x + (r % 2 ? rh * 0.9 : 0); xx < x + w; xx += rh * 1.8) { g.beginPath(); g.moveTo(xx, y + r * rh + (r ? 0 : rh * 0.25)); g.lineTo(xx, y + (r + 1) * rh); g.stroke(); }
  g.restore();
}
// one whole winter scene in a box; the horizon of the snowfield at y + h * hz
function scene(g, x, y, w, h, o = {}) {
  const hz = y + h * (o.hz || 0.62);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  sky(g, x, y, w, hz - y + 4, o);
  if (o.dusk) flakes(g, x, y, w, (hz - y) * 0.5, 80, 5, 0.8, 0.7);
  if (o.clouds !== false) { cloud(g, x + w * 0.2, y + (hz - y) * 0.28, h * 0.05); cloud(g, x + w * 0.78, y + (hz - y) * 0.18, h * 0.04, 0.8); }
  peaks(g, x, w, hz - h * 0.04, h * 0.3, (o.seed || 3) + 1, '#7f9ed6', '#6283c0');
  peaks(g, x, w, hz, h * 0.18, (o.seed || 3) + 5, '#9cb6e4', '#809ad0');
  hill(g, x, w, hz - h * 0.03, h * 0.02, h, (o.seed || 3) + 7, '#f4f9ff', '#c8daf4');
  const R = rnd((o.seed || 3) + 11);
  for (let i = 0; i < (o.firs || 14); i++) { const fx = x + R() * w, fh = h * (0.05 + R() * 0.05); fir(g, fx, hz - h * 0.01 + R() * h * 0.03, fh, '#2a6a5a'); }
  hill(g, x, w, hz + h * 0.08, h * 0.025, h, (o.seed || 3) + 9, '#ffffff', '#d2e2f8');
  g.restore();
  return hz;
}

/* ---------------- the logo: SNOWBALL in packed snow with icicles, FRONT on a red banner ---------------- */
function snowFill(g, y, sz) {
  const gr = g.createLinearGradient(0, y - sz * 0.5, 0, y + sz * 0.5);
  [[0, '#ffffff'], [0.45, '#f2f8ff'], [0.62, '#cfe2fb'], [1, '#8fb2ea']].forEach(([t, c]) => gr.addColorStop(t, c));
  return gr;
}
function logo(g, cx, cy, maxW, size) {
  let sz = size; g.save();
  const fit = () => { g.font = `400 ${sz}px ${FDL}`; return g.measureText('SNOWBALL').width + sz * 0.5; };
  while (fit() > maxW && sz > 8) sz -= 2;
  const y1 = cy - sz * 0.28, s2 = sz * 0.62, y2 = cy + sz * 0.6;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  // SNOWBALL: each letter on its own, bobbing a little, the snow piled on top
  g.font = `400 ${sz}px ${FDL}`;
  const word = 'SNOWBALL', ws = Array.from(word).map(c => g.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0) * 0.96;
  let x = cx - tw / 2;
  const pos = ws.map((wd, i) => { const p = { c: word[i], x: x + wd * 0.48, y: y1 + Math.sin(i * 1.7) * sz * 0.035, r: Math.sin(i * 2.3) * 0.04 }; x += wd * 0.96; return p; });
  const each = fn => pos.forEach(p => { g.save(); g.translate(p.x, p.y); g.rotate(p.r); fn(p); g.restore(); });
  each(p => { g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.strokeText(p.c, sz * 0.04, sz * 0.09); g.fillText(p.c, sz * 0.04, sz * 0.09); });
  each(p => { g.strokeStyle = INK; g.lineWidth = sz * 0.24; g.strokeText(p.c, 0, 0); });
  each(p => { g.strokeStyle = '#7fb0ff'; g.lineWidth = sz * 0.11; g.strokeText(p.c, 0, 0); g.fillStyle = snowFill(g, 0, sz); g.fillText(p.c, 0, 0); });
  // icicles hanging under the word, and a cap of snow along its top
  g.save(); const R = rnd(9);
  for (let i = 0; i < 16; i++) {
    const ix = cx - tw * 0.46 + (i + R() * 0.6) * tw * 0.92 / 16, iy = y1 + sz * 0.36, ih = sz * (0.1 + R() * 0.18), iw = sz * 0.05;
    g.fillStyle = INK; g.beginPath(); g.moveTo(ix - iw - 3, iy - 4); g.lineTo(ix + iw + 3, iy - 4); g.lineTo(ix, iy + ih + 5); g.fill();
    g.fillStyle = ICE; g.beginPath(); g.moveTo(ix - iw, iy - 2); g.lineTo(ix + iw, iy - 2); g.lineTo(ix, iy + ih); g.fill();
    g.fillStyle = '#fff'; g.fillRect(ix - iw * 0.5, iy, iw * 0.35, ih * 0.5);
  }
  for (let i = 0; i < 7; i++) {
    const p = pos[i + (i > 2 ? 1 : 0)] || pos[i], bx = p.x + (R() - 0.5) * sz * 0.1, by = p.y - sz * 0.42, br = sz * (0.12 + R() * 0.06);
    g.fillStyle = INK; g.beginPath(); g.ellipse(bx, by + 2, br * 1.5 + 4, br * 0.8 + 4, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(bx, by + 2, br * 1.5, br * 0.8, 0, Math.PI, 0); g.fill();
  }
  g.restore();
  // FRONT: white on a red banner with folded tails, a star either side
  g.font = `400 ${s2}px ${FDL}`;
  const fw = g.measureText('FRONT').width * 1.18 + s2 * 1.2, bh = s2 * 1.12;
  const band = (dx, dy, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx - fw / 2 + dx, y2 - bh / 2 + dy); g.lineTo(cx + fw / 2 + dx, y2 - bh / 2 + dy); g.lineTo(cx + fw / 2 - s2 * 0.18 + dx, y2 + bh / 2 + dy); g.lineTo(cx - fw / 2 + s2 * 0.18 + dx, y2 + bh / 2 + dy); g.closePath(); g.fill(); };
  for (const s of [-1, 1]) {   // the tails behind
    const ex = cx + s * (fw / 2 + s2 * 0.55), ix = cx + s * fw / 2 - s * s2 * 0.25;
    g.fillStyle = INK; g.beginPath(); g.moveTo(ix, y2 - bh * 0.3 + 6); g.lineTo(ex + s * 6, y2 - bh * 0.3 + 6); g.lineTo(ex - s * s2 * 0.25, y2 + bh * 0.1); g.lineTo(ex + s * 6, y2 + bh * 0.62); g.lineTo(ix, y2 + bh * 0.62); g.fill();
    g.fillStyle = RED2; g.beginPath(); g.moveTo(ix, y2 - bh * 0.3); g.lineTo(ex, y2 - bh * 0.3); g.lineTo(ex - s * s2 * 0.25, y2 + bh * 0.12); g.lineTo(ex, y2 + bh * 0.55); g.lineTo(ix, y2 + bh * 0.55); g.fill();
  }
  band(s2 * 0.06, s2 * 0.1, INK); band(0, 0, RED);
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(cx - fw / 2 + s2 * 0.1, y2 - bh / 2 + s2 * 0.08, fw - s2 * 0.2, s2 * 0.12);
  g.save(); g.translate(cx, y2 + s2 * 0.04); g.font = `400 ${s2}px ${FDL}`; if (g.letterSpacing !== undefined) g.letterSpacing = s2 * 0.18 + 'px';
  g.fillStyle = RED2; g.fillText('FRONT', s2 * 0.04 + s2 * 0.09, s2 * 0.06); g.fillStyle = '#fff'; g.fillText('FRONT', s2 * 0.09, 0); g.restore();
  for (const s of [-1, 1]) star(g, cx + s * (fw / 2 - s2 * 0.38), y2, s2 * 0.22, YEL);
  g.restore();
  return sz;
}
function star(g, cx, cy, r, col) {
  g.save(); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); } g.closePath();
  g.lineJoin = 'round'; g.lineWidth = r * 0.3; g.strokeStyle = INK; g.stroke(); g.fillStyle = col; g.fill(); g.restore();
}

/* ---------------- the cards' furniture ---------------- */
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(10,20,60,.4)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#fbfdff'; rr(g, x, y, w, h, 20); g.fill(); g.restore();
  g.strokeStyle = '#cfe0f6'; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 14); g.stroke();
  // a little snow on its top edge
  g.fillStyle = '#fff'; const R = rnd(Math.round(y)); for (let xx = x + 26; xx < x + w - 26; xx += 22 + R() * 30) { g.beginPath(); g.ellipse(xx, y + 1, 14 + R() * 10, 6, 0, Math.PI, 0); g.fill(); }
}
let sheet = null;
// a paper panel sized to what is printed on it: the content goes on a sheet first, then the paper, then the sheet
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
// a heading: a knitted-scarf band (the colour, a ribbed edge, a crystal at the start)
function heading(g, s, x, y, w, col) {
  const h = 58;
  g.fillStyle = INK; rr(g, x + 4, y + 4, w, h, 14); g.fill();
  g.fillStyle = col; rr(g, x, y, w, h, 14); g.fill();
  g.save(); rr(g, x, y, w, h, 14); g.clip(); g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 2;
  for (let xx = x + 6; xx < x + w; xx += 10) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx + 5, y + 6); g.moveTo(xx, y + h); g.lineTo(xx + 5, y + h - 6); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y + 6, w, 7); g.restore();
  crystal(g, x + 34, y + h / 2, 17, '#fff', 3.4);
  text(g, s, x + w / 2 + 14, y + h / 2 + 2, 34, { font: FD, weight: 400, color: '#fff', max: w - 100, stroke: 'rgba(0,0,0,.28)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x + 2, y + 3, 21, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };
function plate(g, w, y, iw, m) {   // the price plate and the maker's line
  g.fillStyle = INK; rr(g, m + 34, y + 4, iw - 60, 58, 29); g.fill();
  g.fillStyle = YEL; rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 84, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.75)' });
}
// the cards' ground: a deep winter-night blue with a knitted pattern band and snow
function ground(g, w, h, seed) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d3a8a'); gr.addColorStop(0.5, '#1a2f72'); gr.addColorStop(1, '#101c4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // a Nordic knit of crosses and diamonds, faint
  g.save(); g.globalAlpha = 0.09; g.fillStyle = '#fff';
  for (let y = 0; y < h; y += 48) for (let x = (y / 48) % 2 * 24; x < w; x += 48) { g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 10, y); g.lineTo(x, y + 10); g.lineTo(x - 10, y); g.fill(); }
  g.restore();
  flakes(g, 0, 0, w, h, 160, seed, 1.4, 0.55);
  // the hem: a red-and-white knit band
  for (const y of [h - 30]) { g.fillStyle = RED; g.fillRect(0, y, w, 30); g.fillStyle = '#fff'; for (let x = 0; x < w; x += 20) { g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + 10, y + 15); g.lineTo(x, y + 22); g.lineTo(x - 10, y + 15); g.fill(); } }
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  ground(g, w, h, 11);
  // the logo over the valley, Mitten winding up behind her wall
  const hz = scene(g, 0, 0, w, 600, { hz: 0.66, seed: 4, firs: 9 });
  flakes(g, 0, 0, w, 600, 70, 41, 1.6, 0.9);
  logo(g, w / 2, 112, iw - 16, 96);
  pic(g, 'trooper', w * 0.82, hz + 6, 70); pic(g, 'trooper', w * 0.16, hz + 14, 56, { flip: true });
  pic(g, 'mThrow', w / 2 + 6, 392, 300, { shadow: 'rgba(10,20,60,.35)' });
  snowWall(g, 0, w, 486, 60);
  // name plate: her name, and who she is under it
  g.fillStyle = INK; rr(g, m + 30, 520, iw - 60, 82, 22); g.fill(); g.strokeStyle = YEL; g.lineWidth = 3; rr(g, m + 36, 526, iw - 72, 70, 17); g.stroke();
  text(g, T('mitten'), w / 2, 549, 30, { font: FD, weight: 400, color: '#ff7a8a', max: iw - 100 });
  text(g, T('mittenL'), w / 2, 579, 21, { color: '#fff', max: iw - 96 });
  // the catch line on a scarf-red ribbon
  let y = 616;
  g.fillStyle = INK; rr(g, m - 6, y + 4, iw + 20, 64, 10); g.fill();
  g.fillStyle = RED; rr(g, m - 10, y, iw + 20, 64, 10); g.fill();
  g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(m, y + 7, iw, 6);
  text(g, T('tag'), w / 2, y + 33, 30, { color: '#fff', max: iw - 30, stroke: RED2, sw: 6 });
  const F = n => own() && CAB.lang !== 'ja' ? Math.round(n * 0.88) : n;   // Latin and Cyrillic run longer
  // how to play: three numbered steps
  y = section(g, m, 698, iw, g => {
    y = 716; heading(g, T('how'), m + 18, y, iw - 36, RED); y += 84;
    const step = (n, k, img, ih, draw) => {
      const th = para(g, T(k), m + 70, y, iw - 176, F(26), { align: 'left', measure: true });
      const bh = Math.max(ih + 10, th + 8);
      num(g, n, m + 44, y + 18, RED); para(g, T(k), m + 70, y, iw - 176, F(26), { align: 'left' });
      if (img) pic(g, img, w - m - 62, y + bh / 2 - 4, ih); else draw(w - m - 62, y + bh / 2);
      y += bh + 18;
    };
    step(1, 's1', 'trooper', 100);
    step(2, 's2', null, 70, (cx, cy) => { pic(g, 'wall', cx, cy + 14, 44); pic(g, 'ball', cx + 30, cy - 22, 26); g.strokeStyle = 'rgba(21,26,58,.5)'; g.lineWidth = 3; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(cx + 58, cy - 40); g.lineTo(cx + 44, cy - 28); g.stroke(); g.setLineDash([]); });
    step(3, 's3', null, 80, (cx, cy) => { g.save(); g.globalAlpha = 0.35; g.fillStyle = '#7fb0ff'; g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.fill(); g.restore(); pic(g, 'ball', cx, cy, 70); });
    return y; });
  // controls: the gun and the DUCK button
  y += 22; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 20; heading(g, T('ctl'), m + 18, y, iw - 36, BLUE); y += 84;
    pic(g, 'gun', m + 108, y + 58, 118, { rot: -0.08 });
    text(g, T('aim'), m + 226, y + 24, 28, { align: 'left', color: BLUE, max: iw - 236 });
    text(g, '◎ ' + T('thr'), m + 226, y + 64, 28, { align: 'left', color: RED, max: iw - 236 });
    text(g, T('thrN'), m + 226, y + 100, 21, { align: 'left', color: '#5a6a8a', max: iw - 236 });
    y += 140;
    y += para(g, T('aimN'), w / 2, y, iw - 60, F(22), { color: '#3a4a7a' }) + 18;
    // the big button
    pic(g, 'btnB', m + 100, y + 44, 84);
    text(g, T('duck'), m + 196, y + 38, 34, { align: 'left', color: BLUE, max: iw - 210 });
    y += 98;
    const nh = Math.max(128, para(g, T('duckN'), 0, 0, iw - 170, F(23), { measure: true }) + 30);
    g.fillStyle = '#e6f0ff'; rr(g, m + 18, y, iw - 36, nh, 16); g.fill();
    pic(g, 'wall', m + 76, y + nh / 2 + 10, 50); pic(g, 'ball', m + 64, y + nh / 2 - 22, 26); pic(g, 'ball', m + 92, y + nh / 2 - 18, 22);
    para(g, T('duckN'), m + 138, y + 15, iw - 170, F(23), { align: 'left', color: '#24306a' });
    y += nh + 16;
    return y + 10; });
  // what is left above the price plate: the wall with a bunny hopping by and a balloon over it
  if (h - 122 - y > 170) { const fy = y + (h - 122 - y) / 2; snowWall(g, m + 30, iw - 60, fy + 20, 46); pic(g, 'bunny', w * 0.32, fy, 70); pic(g, 'balloon', w * 0.7, fy - 26, 96); }
  plate(g, w, Math.max(y + 20, h - 122), iw, m);
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  ground(g, w, h, 29);
  text(g, T('army'), w / 2, 78, 40, { font: FD, weight: 400, color: '#fff', stroke: BLUE, sw: 12, max: iw - 10 });
  crystal(g, m + 14, 78, 14, ICE, 3); crystal(g, w - m - 14, 78, 14, ICE, 3);
  let y = 118;
  y = section(g, m, y, iw, g => {
    y += 22;
    // who they are, two to a row: the picture, the name, what to do about them
    const cell = (k, ih, name, note, cx, col) => {
      pic(g, k, cx, y + 58, ih);
      text(g, T(name), cx, y + 128, 24, { color: '#1d2c6a', max: iw / 2 - 16 });
      if (note) para(g, T(note), cx, y + 145, iw / 2 - 14, 18, { color: col || '#5a6a8a', lh: 1.16 });
    };
    const c1 = m + iw * 0.26, c2 = m + iw * 0.74, rowH = n => 146 + Math.max(...n.map(k => k ? para(g, T(k), 0, 0, iw / 2 - 14, 18, { measure: true, lh: 1.16 }) : 0)) + 14;
    const rows = [[['trooper', 104, 'nP', null], ['guard', 108, 'nG', 'gN']], [['sled', 84, 'nS', 'sN'], ['mortar', 92, 'nM', 'mN', '#c81e3a']],
      [['para', 112, 'nA', 'aN'], ['roller', 96, 'nR', 'rN', '#c81e3a']], [['sniper', 108, 'nN', 'nNn', '#c81e3a'], ['bunny', 82, 'nB', 'bN', '#1f8a4a']]];
    for (const [a, b] of rows) { cell(a[0], a[1], a[2], a[3], c1, a[4]); cell(b[0], b[1], b[2], b[3], c2, b[4]); y += rowH([a[3], b[3]]); }
    return y + 4; });
  // score table
  y += 18; y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('sc'), m + 18, y, iw - 36, '#f08a1a'); y += 92;
    const row = (k, ih, label, pts) => { pic(g, k, m + 66, y, ih); text(g, T(label), m + 118, y, 25, { align: 'left', max: iw - 200 }); text(g, pts, w - m - 26, y, 28, { font: FDL, weight: 400, align: 'right', color: RED, max: 130 }); y += Math.max(ih * 0.5 + 26, 56); };
    row('trooper', 58, 'nP', '100'); row('guard', 60, 'nG', '300'); row('mortar', 50, 'nM', '500'); row('roller', 52, 'nR', '800'); row('ball', 34, 'shot', '50');
    g.fillStyle = '#fff2c4'; rr(g, m + 18, y - 24, iw - 36, 50, 25); g.fill();
    text(g, '★ ' + T('chain'), w / 2, y + 1, 23, { color: '#a85200', max: iw - 64 });
    y += 52;
    text(g, T('item'), w / 2, y + 6, 23, { color: '#5a6a8a', max: iw - 40 }); y += 52;
    // the six prizes in two columns, the balloon over them
    const items = [['cocoa', 'iCocoa'], ['ball', 'iIce'], ['ball', 'iTri'], ['bucket', 'iBkt'], ['cannon', 'iCan'], ['ball', 'iAva']];
    items.forEach(([k, t], i) => {
      const yy = y + i * 46;
      if (t === 'iTri') { pic(g, 'ball', m + 54, yy, 22); pic(g, 'ball', m + 72, yy - 8, 22); pic(g, 'ball', m + 90, yy, 22); }
      else if (t === 'iIce') { g.save(); g.filter = 'hue-rotate(10deg) saturate(2.2) brightness(0.95)'; pic(g, 'ball', m + 72, yy, 34); g.restore(); crystal(g, m + 72, yy, 10, '#5aa0ff', 2.2); }
      else if (t === 'iAva') { for (let j = 0; j < 4; j++) pic(g, 'ball', m + 50 + j * 15, yy + 6 - (j % 2) * 10, 22 + j * 3); }
      else pic(g, k, m + 72, yy, 40);
      text(g, T(t), m + 124, yy, 20, { align: 'left', color: '#24306a', max: iw - 140 });
    });
    y += items.length * 46;
    return y + 10; });
  // GENERAL BLIZZARD at the bottom, in his storm
  y = Math.max(y + 12, h - 344);
  const kg = g.createRadialGradient(w / 2 - 60, y + 170, 10, w / 2 - 60, y + 170, 250); kg.addColorStop(0, 'rgba(160,210,255,.5)'); kg.addColorStop(1, 'rgba(160,210,255,0)'); g.fillStyle = kg; g.fillRect(14, y - 20, w - 28, 330);
  flakes(g, 14, y - 10, w - 28, 300, 50, 77, 2, 0.8);
  pic(g, 'general', w / 2 - 70, y + 156, 280, { shadow: 'rgba(0,0,40,.5)' });
  const bh = para(g, T('boss'), 0, 0, 214, 28, { font: FD, weight: 400, measure: true, lh: 1.1 });
  g.save(); g.shadowColor = INK; g.shadowOffsetY = 3; g.shadowBlur = 0; para(g, T('boss'), w - m - 100, y + 40, 214, 28, { font: FD, weight: 400, color: '#bfe4ff', lh: 1.1 }); g.restore();
  const q = /^(ja|zh|zh-TW)$/.test(CAB.lang) ? ['「', '」'] : ['“', '”'];
  para(g, q[0] + T('bossQ') + q[1], w - m - 96, y + 52 + bh, 186, 23, { color: '#e4f0ff' });
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  const hz = scene(g, 0, 0, w, h, { hz: 0.74, seed: 5, firs: 22 });
  // the army over the brow of the hill on the right, Mitten behind her wall on the left
  [[0.7, 0.03, 0.3], [0.76, 0.0, 0.34], [0.83, 0.04, 0.3], [0.62, 0.05, 0.24], [0.9, 0.06, 0.26]].forEach(([x, dy, k]) => pic(g, 'trooper', w * x, hz + h * dy, h * k));
  pic(g, 'general', w * 0.9, h * 0.46, h * 0.86, { shadow: 'rgba(0,0,40,.4)' });
  snowWall(g, 0, w * 0.3, h * 0.82, h * 0.2);
  pic(g, 'mThrow', w * 0.11, h * 0.5, h * 0.92, { shadow: 'rgba(10,20,60,.35)' });
  pic(g, 'ball', w * 0.25, h * 0.22, h * 0.12); pic(g, 'ball', w * 0.29, h * 0.12, h * 0.08);
  flakes(g, 0, 0, w, h, 140, 17, h * 0.006, 0.9);
  const sz = logo(g, w / 2, h * 0.42, w * 0.42, h * 0.36);
  if (CAB.lang !== 'en') text(g, T('tag'), w / 2, h * 0.9, h * 0.07, { color: '#fff', max: w * 0.44, stroke: INK, sw: h * 0.022 });
  else text(g, 'HOLD THE FRONT AGAINST THE SNOWMAN ARMY!', w / 2, h * 0.9, h * 0.07, { font: FDL, weight: 400, color: '#fff', max: w * 0.44, stroke: INK, sw: h * 0.022 });
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,10,40,.3)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,10,40,.3)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  return sz;
}
// the side of the cabinet (the canvas has the cabinet's front on the right): a poster of the battle seen from the
// village — dusk over the peaks, the General's ice castle glinting far off, his army pouring down the slope, and in front
// Mitten leaping over the wall mid-throw, a big snowball streaking past; the title on a knitted band below
function side(g, w, h, s, safe) {
  const K = window.BBArt; if (!K) return;
  const hz = h * 0.4;
  sky(g, 0, 0, w, hz + 4, { dusk: true });
  flakes(g, 0, 0, w, hz * 0.6, 120, 5, w * 0.003, 0.7);
  // the aurora over the peaks
  { g.save(); g.globalCompositeOperation = 'lighter';
    for (const [y0, c, a] of [[0.1, '90,255,190', 0.35], [0.16, '120,170,255', 0.3], [0.07, '255,140,220', 0.18]]) {
      const gr = g.createLinearGradient(0, h * y0 - h * 0.05, 0, h * y0 + h * 0.08); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.5, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, h * y0); for (let x = 0; x <= w; x += w / 30) g.lineTo(x, h * y0 + Math.sin(x / w * 7 + y0 * 40) * h * 0.025); g.lineTo(w, h * y0 + h * 0.1); g.lineTo(0, h * y0 + h * 0.1); g.closePath(); g.fill();
    } g.restore(); }
  peaks(g, 0, w, hz - h * 0.03, h * 0.17, 11, '#5a64a8', '#464e90');
  // the ice castle on the far ridge
  { const cx = w * 0.62, by = hz - h * 0.09, u = w * 0.035; g.save();
    K.glow(g, cx, by - u * 2, u * 8, 'rgba(170,220,255,.5)');
    g.fillStyle = '#cfe8ff'; g.strokeStyle = '#3a4a8a'; g.lineWidth = 2;
    for (const [dx, tw, th] of [[-3.2, 1.2, 3.2], [-1.4, 1.4, 4.6], [0.4, 1.8, 6.2], [2.4, 1.3, 4], [3.8, 1, 2.8]]) {
      g.beginPath(); g.rect(cx + dx * u, by - th * u, tw * u, th * u); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx + dx * u - u * 0.2, by - th * u); g.lineTo(cx + (dx + tw / 2) * u, by - (th + 1.8) * u); g.lineTo(cx + (dx + tw) * u + u * 0.2, by - th * u); g.closePath(); g.fillStyle = '#8fc4ff'; g.fill(); g.stroke(); g.fillStyle = '#cfe8ff';
    }
    g.fillStyle = '#3a4a8a'; g.fillRect(cx + 0.4 * u + 0.6 * u, by - 1.6 * u, 0.6 * u, 1.6 * u);
    g.restore(); }
  peaks(g, 0, w, hz, h * 0.1, 23, '#7a86c4', '#626eb0');
  hill(g, 0, w, hz - h * 0.01, h * 0.012, h, 31, '#e8eefc', '#b8c6ec');
  { const R = rnd(7); for (let i = 0; i < 26; i++) fir(g, R() * w, hz + R() * h * 0.03, h * (0.025 + R() * 0.03), '#2a5a5a'); }
  // the army pouring down the slope toward us, smaller the farther
  { const R = rnd(13); const arr = [];
    for (let i = 0; i < 28; i++) { const t = R(), x = w * (0.08 + R() * 0.84), y = hz + h * (0.03 + t * t * 0.16); arr.push([x, y, w * (0.05 + t * t * 0.13)]); }
    arr.sort((a, b) => a[1] - b[1]).forEach(([x, y, s2]) => pic(g, 'trooper', x, y, s2));
    pic(g, 'sled', w * 0.2, hz + h * 0.17, w * 0.2); pic(g, 'guard', w * 0.82, hz + h * 0.16, w * 0.2); pic(g, 'mortar', w * 0.62, hz + h * 0.1, w * 0.14); }
  hill(g, 0, w, hz + h * 0.2, h * 0.01, h, 37, '#ffffff', '#d4e2f8');
  // Mitten leaping over the wall, a big snowball streaking from her hand
  const mx = w * 0.42, my = h * 0.5;
  K.speed(g, mx, my, 40, w * 0.34, w * 0.7, '#ffffff', 0.18, 17);
  K.glow(g, mx, my, w * 0.5, 'rgba(255,220,160,.35)');
  { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(mx + w * 0.12, my - h * 0.04, w * 0.86, h * 0.36); gr.addColorStop(0, 'rgba(190,230,255,.7)'); gr.addColorStop(1, 'rgba(190,230,255,0)'); g.strokeStyle = gr; g.lineWidth = w * 0.06; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx + w * 0.12, my - h * 0.04); g.quadraticCurveTo(w * 0.7, h * 0.34, w * 0.86, h * 0.36); g.stroke(); g.restore(); }
  pic(g, 'ball', w * 0.86, h * 0.36, w * 0.13);
  snowWall(g, 0, w, h * 0.585, h * 0.05);
  pic(g, 'mThrow', mx, my, w * 0.7, { rot: -0.06, shadow: 'rgba(10,20,60,.45)' });
  for (const [x, y, r] of [[0.16, 0.44, 0.045], [0.8, 0.52, 0.035], [0.3, 0.58, 0.03]]) K.twinkle(g, w * x, h * y, w * r, '#fff');
  // the lower half: deep snow-night with a halftone of flakes, the title on a knitted band, the General glowering over his bigman
  K.vgrad(g, 0, h * 0.64, w, h * 0.36, [[0, '#1d3a8a'], [1, '#0a1230']]);
  K.halftone(g, 0, h * 0.64, w, h * 0.36, w * 0.03, 'rgba(160,210,255,.2)', (x, y) => 1 - (y - h * 0.64) / (h * 0.36));
  { g.fillStyle = RED; g.fillRect(0, h * 0.64, w, h * 0.012); g.fillStyle = '#fff'; for (let x = 0; x < w; x += h * 0.012) { g.beginPath(); g.moveTo(x, h * 0.643); g.lineTo(x + h * 0.003, h * 0.646); g.lineTo(x, h * 0.649); g.lineTo(x - h * 0.003, h * 0.646); g.fill(); } }
  { const F = K.fit(safe, w, h * 0.71 - w * 0.2, h * 0.71 + w * 0.2); logo(g, F.cx, h * 0.705, Math.min(w * 0.9, F.w), w * 0.17); }
  K.glow(g, w * 0.36, h * 0.88, w * 0.5, 'rgba(160,210,255,.3)');
  pic(g, 'bigman', w * 0.72, h * 0.905, w * 0.3, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'general', w * 0.32, h * 0.9, w * 0.34, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'bunny', w * 0.1, h * 0.96, w * 0.1); pic(g, 'balloon', w * 0.9, h * 0.8, w * 0.1);
  flakes(g, 0, h * 0.64, w, h * 0.36, 160, 51, w * 0.003, 0.8);
  K.vignette(g, w, h, 0.32);
  K.grain(g, w, h, 5000, 0.04, 15);
}
// the control panel of the gun cabinet: the blaster's holster on the left, the big DUCK button on the right, START between
function panel(g, w, h, L) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d3a8a'); gr.addColorStop(1, '#0e1a48'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  flakes(g, 0, 0, w, h, 90, 17, 2, 0.35);
  g.save(); g.globalAlpha = 0.08; for (let i = 0; i < 5; i++) crystal(g, w * (0.1 + i * 0.2), h * (0.2 + (i % 2) * 0.5), 60, '#fff', 8); g.restore();
  // the knitted hem along the front edge
  g.fillStyle = RED; g.fillRect(0, h - 40, w, 26); g.fillStyle = '#fff'; for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, h - 34); g.lineTo(x + 8, h - 27); g.lineTo(x, h - 20); g.lineTo(x - 8, h - 27); g.fill(); }
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  // what the gun in its holster does, beside it
  const gx = X(L.stick[0]), gy = Y(L.stick[1]), U = w / L.bw, hw = U * 0.7;
  text(g, '◎ ' + T('aim') + ' / ' + T('thr'), gx + hw + 30, gy, 30, { align: 'left', color: '#ffd863', max: U * 1.1 });
  if (L.b) { const bx = X(L.b[0]), by = Y(L.b[1]);
    const br = U * 0.36; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.strokeStyle = '#7fb0ff'; g.lineWidth = 6; g.beginPath(); g.arc(bx, by, br, 0, 7); g.stroke();
    text(g, T('duck'), bx, by + br + 44, 36, { color: '#bfe4ff', max: 280 }); }
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: YEL });
  logo(g, w * 0.5, h * 0.66, w * 0.2, 70);
  pic(g, 'ball', w * 0.38, h * 0.7, 50); pic(g, 'bunny', w * 0.62, h * 0.7, 60);
}

window.SNOW_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side, logo,
  card(g, w, h, s) { (s === 'L' ? cardHow : cardCast)(g, w, h); },
  panel,
});
})();
