/* FLARE DIVE — the cabinet's printed parts: the marquee, the two instruction cards beside the (portrait) screen,
   the side art and the control panel overlay. Illustrated (art.js), set in print fonts, in the player's language.
   app.js hands these to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the
   language changes. claude/bitbox-flare-spec.md §9. */
(function () {
'use strict';
const A = window.FLARE_ART, M = window.MOCHI_ART || {};
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { how: 'あそびかた', s1: '空中で B！フレアを真下に落として、下に何があるか照らしてから降りよう', s2: 'フレアの光は武器でありおとり。敵を焼き、コウモリは光に寄ってくる。ガには光を消されるぞ', s3: '岩に着地するとフレアが満タンに。ランタンを灯しながら、底のかがり台をめざせ', ctl: 'そうさ', mv: 'いどう', jp: 'ジャンプ', fl: 'フレア', dv: '空中で ↓ ＝ ダイブ（速く落ちる）', fk: '空中の B は真下へ。反動で落下がゆるむ', ter: '縦穴のしかけ', tR: '岩：乗るとフレア満タン', tL: '足場：↓＋A ですり抜け', tB: '崩れる岩：乗ると落ちる', tW: '巣：フレアで燃える', tS: 'とげ：さわると痛い', tA: '水：A で泳ぐ', tV: '溶岩：大ダメージ', tC: '水晶：光を浴びると光る', it: 'アイテム', iG: '宝石', iB: '大きな宝石', iH: 'ハート：ライフ+1', iP: 'ポーチ：フレア+1', cast: 'キャラクター', fnL: '崖の町の少年。消えたハートライトを取りもどしに、縦穴の底へ', glL: 'フリントのホタル。まわりを少しだけ照らす', foe: '闇の住人', bat: '光を追う', slug: '踏める', spine: '踏めない・焼け', moth: 'フレアを消す', spider: '糸で上下', eel: '池でかみつく', crab: '照らすと踏める', cinder: '溶岩から跳ぶ', shade: '光に弱い', sc: '得点表', cSt: '踏む（連続で増）', cBu: 'フレアで焼く', cBl: '暗闇で踏む', cGe: '宝石', cLa: 'ランタンを灯す', cAl: '全部灯す', cLe: '残ったフレア', boss: 'ボス', play: '1プレイ', tag: '闇を照らして、底まで降りろ！', md: 'モード', mS: 'いつもの縦穴（5面は毎回同じ）', mN: '遊ぶたびに新しい縦穴', mD: '今日の縦穴。みんな同じ面でスコアを競う' },
  en: { how: 'HOW TO PLAY', s1: 'B in the air drops a flare straight down. Light up what’s below before you fall into it!', s2: 'Light is a weapon and a lure: flares burn foes, bats chase the glow, and moths smother it', s3: 'Land on rock to refill your flares. Light the lanterns and reach the beacon at the bottom', ctl: 'CONTROLS', mv: 'Move', jp: 'Jump', fl: 'Flare', dv: '↓ in the air = DIVE (fall faster)', fk: 'B in the air drops it below you — the kick slows your fall', ter: 'THE SHAFT', tR: 'Rock: refills your flares', tL: 'Ledge: ↓+A drops through', tB: 'Crumbling rock: gives way', tW: 'Web: burns away', tS: 'Spikes: ouch', tA: 'Water: swim with A', tV: 'Lava: big damage', tC: 'Crystal: glows in the light', it: 'ITEMS', iG: 'Gem', iB: 'Big gem', iH: 'Heart: +1 life', iP: 'Pouch: +1 flare', cast: 'CHARACTERS', fnL: 'A boy from the cliff town, diving to bring back the lost Heartlight', glL: 'Flint’s firefly. Lights a little around him', foe: 'CREATURES OF THE DARK', bat: 'chases light', slug: 'stomp it', spine: 'burn it, don’t stomp', moth: 'smothers flares', spider: 'on a thread', eel: 'lurks in pools', crab: 'light it, then stomp', cinder: 'leaps from lava', shade: 'fears the light', sc: 'SCORE', cSt: 'Stomp chain', cBu: 'Burn with a flare', cBl: 'Stomp in the dark', cGe: 'Gems', cLa: 'Light a lantern', cAl: 'All lanterns lit', cLe: 'Flares left', boss: 'BOSSES', play: '1 PLAY', tag: 'Light the way down!', md: 'MODES', mS: 'The abyss as made: the same 5 stages', mN: 'A new shaft every game', mD: 'Today’s shaft: everyone dives the same one' },
  zh: { how: '玩法', s1: '空中按 B！把信号弹直直丢下去，先照亮下面再往下跳', s2: '光既是武器也是诱饵。信号弹能烧敌人，蝙蝠会追光，飞蛾会扑灭它', s3: '落在岩石上信号弹就补满。点亮灯笼，前往底部的烽火台', ctl: '操作', mv: '移动', jp: '跳跃', fl: '信号弹', dv: '空中按 ↓ ＝ 俯冲（落得更快）', fk: '空中按 B 向正下方丢，反冲让下落变慢', ter: '竖井机关', tR: '岩石：站上去补满信号弹', tL: '踏板：↓＋A 穿过', tB: '碎岩：站上去会塌', tW: '蛛网：信号弹能烧掉', tS: '尖刺：碰到会受伤', tA: '水：按 A 游泳', tV: '熔岩：大伤害', tC: '水晶：照到光会发亮', it: '道具', iG: '宝石', iB: '大宝石', iH: '心：生命+1', iP: '袋子：信号弹+1', cast: '角色', fnL: '悬崖小镇的少年，为了夺回消失的心灯潜入竖井深处', glL: '弗林特的萤火虫，能照亮身边一小圈', foe: '黑暗中的居民', bat: '追着光', slug: '可以踩', spine: '不能踩・用火烧', moth: '扑灭信号弹', spider: '吊在丝上', eel: '潜在水池', crab: '照亮后才能踩', cinder: '从熔岩跃出', shade: '怕光', sc: '得分表', cSt: '连续踩扁', cBu: '用信号弹烧', cBl: '在黑暗中踩扁', cGe: '宝石', cLa: '点亮灯笼', cAl: '全部点亮', cLe: '剩余信号弹', boss: '首领', play: '1局', tag: '照亮黑暗，一路潜到底！', md: '模式', mS: '固定的竖井（5关每次相同）', mN: '每次都是新的竖井', mD: '今天的竖井，大家同一关比分数' },
  'zh-TW': { how: '玩法', s1: '空中按 B！把信號彈直直丟下去，先照亮下面再往下跳', s2: '光既是武器也是誘餌。信號彈能燒敵人，蝙蝠會追光，飛蛾會撲滅它', s3: '落在岩石上信號彈就補滿。點亮燈籠，前往底部的烽火台', ctl: '操作', mv: '移動', jp: '跳躍', fl: '信號彈', dv: '空中按 ↓ ＝ 俯衝（落得更快）', fk: '空中按 B 向正下方丟，反衝讓下落變慢', ter: '豎井機關', tR: '岩石：站上去補滿信號彈', tL: '踏板：↓＋A 穿過', tB: '碎岩：站上去會塌', tW: '蛛網：信號彈能燒掉', tS: '尖刺：碰到會受傷', tA: '水：按 A 游泳', tV: '熔岩：大傷害', tC: '水晶：照到光會發亮', it: '道具', iG: '寶石', iB: '大寶石', iH: '心：生命+1', iP: '袋子：信號彈+1', cast: '角色', fnL: '懸崖小鎮的少年，為了奪回消失的心燈潛入豎井深處', glL: '弗林特的螢火蟲，能照亮身邊一小圈', foe: '黑暗中的居民', bat: '追著光', slug: '可以踩', spine: '不能踩・用火燒', moth: '撲滅信號彈', spider: '吊在絲上', eel: '潛在水池', crab: '照亮後才能踩', cinder: '從熔岩躍出', shade: '怕光', sc: '得分表', cSt: '連續踩扁', cBu: '用信號彈燒', cBl: '在黑暗中踩扁', cGe: '寶石', cLa: '點亮燈籠', cAl: '全部點亮', cLe: '剩餘信號彈', boss: '頭目', play: '1局', tag: '照亮黑暗，一路潛到底！', md: '模式', mS: '固定的豎井（5關每次相同）', mN: '每次都是新的豎井', mD: '今天的豎井，大家同一關比分數' },
  ko: { how: '플레이 방법', s1: '공중에서 B! 플레어를 바로 아래로 떨어뜨려 밑을 비춘 다음 내려가자', s2: '빛은 무기이자 미끼. 플레어로 적을 태우고, 박쥐는 빛을 쫓고, 나방은 빛을 꺼 버린다', s3: '바위에 착지하면 플레어가 가득 찬다. 랜턴을 밝히며 바닥의 봉화대로', ctl: '조작', mv: '이동', jp: '점프', fl: '플레어', dv: '공중에서 ↓ ＝ 다이브 (빨리 떨어진다)', fk: '공중의 B는 바로 아래로. 반동으로 낙하가 느려진다', ter: '수직굴의 장치', tR: '바위: 올라서면 플레어 가득', tL: '발판: ↓＋A 로 통과', tB: '무너지는 바위: 올라서면 떨어진다', tW: '거미줄: 플레어로 탄다', tS: '가시: 닿으면 아프다', tA: '물: A 로 헤엄', tV: '용암: 큰 피해', tC: '수정: 빛을 받으면 빛난다', it: '아이템', iG: '보석', iB: '큰 보석', iH: '하트: 라이프+1', iP: '주머니: 플레어+1', cast: '캐릭터', fnL: '절벽 마을의 소년. 사라진 하트라이트를 되찾으러 수직굴 바닥으로', glL: '플린트의 반딧불이. 주위를 조금 비춘다', foe: '어둠의 주민', bat: '빛을 쫓는다', slug: '밟을 수 있다', spine: '못 밟음・태워라', moth: '플레어를 끈다', spider: '실에 매달림', eel: '연못에 숨음', crab: '비추면 밟을 수 있다', cinder: '용암에서 튄다', shade: '빛에 약하다', sc: '점수표', cSt: '연속 밟기', cBu: '플레어로 태우기', cBl: '어둠 속에서 밟기', cGe: '보석', cLa: '랜턴 밝히기', cAl: '모두 밝힘', cLe: '남은 플레어', boss: '보스', play: '1플레이', tag: '어둠을 밝히며 바닥까지 내려가라!', md: '모드', mS: '정해진 수직굴 (5스테이지 항상 같음)', mN: '할 때마다 새로운 수직굴', mD: '오늘의 수직굴. 모두 같은 판으로 점수 경쟁' },
  es: { how: 'CÓMO JUGAR', s1: 'B en el aire suelta una bengala justo debajo. ¡Ilumina lo que hay abajo antes de caer!', s2: 'La luz es arma y cebo: las bengalas queman, los murciélagos persiguen el brillo y las polillas lo apagan', s3: 'Al pisar roca recargas las bengalas. Enciende los faroles y llega a la almenara del fondo', ctl: 'CONTROLES', mv: 'Mover', jp: 'Saltar', fl: 'Bengala', dv: '↓ en el aire = PICADO (caes más rápido)', fk: 'B en el aire la suelta abajo: el retroceso frena la caída', ter: 'EL POZO', tR: 'Roca: recarga bengalas', tL: 'Saliente: ↓+A para bajar', tB: 'Roca frágil: se desmorona', tW: 'Telaraña: se quema', tS: 'Pinchos: ¡ay!', tA: 'Agua: nada con A', tV: 'Lava: mucho daño', tC: 'Cristal: brilla con la luz', it: 'OBJETOS', iG: 'Gema', iB: 'Gema grande', iH: 'Corazón: +1 vida', iP: 'Bolsa: +1 bengala', cast: 'PERSONAJES', fnL: 'Un chico del pueblo del acantilado que baja a recuperar la Luz del Corazón', glL: 'La luciérnaga de Flint. Alumbra un poco a su alrededor', foe: 'CRIATURAS DE LA OSCURIDAD', bat: 'persigue la luz', slug: 'písala', spine: 'quémala, no la pises', moth: 'apaga bengalas', spider: 'cuelga de un hilo', eel: 'acecha en charcas', crab: 'ilumínalo y písalo', cinder: 'salta de la lava', shade: 'teme la luz', sc: 'PUNTOS', cSt: 'Pisotones seguidos', cBu: 'Quemar con bengala', cBl: 'Pisotón a oscuras', cGe: 'Gemas', cLa: 'Encender un farol', cAl: 'Todos encendidos', cLe: 'Bengalas sobrantes', boss: 'JEFES', play: '1 PARTIDA', tag: '¡Ilumina el camino hacia abajo!', md: 'MODOS', mS: 'El abismo tal cual: las mismas 5 fases', mN: 'Un pozo nuevo en cada partida', mD: 'El pozo de hoy: todos bajan el mismo' },
  fr: { how: 'COMMENT JOUER', s1: 'B en l’air lâche une fusée juste en dessous. Éclaire ce qui t’attend avant d’y tomber !', s2: 'La lumière est une arme et un appât : les fusées brûlent, les chauves-souris suivent la lueur, les papillons l’étouffent', s3: 'Pose-toi sur la roche pour recharger tes fusées. Allume les lanternes et rejoins le phare du fond', ctl: 'COMMANDES', mv: 'Bouger', jp: 'Sauter', fl: 'Fusée', dv: '↓ en l’air = PLONGÉE (chute rapide)', fk: 'B en l’air la lâche sous toi : le recul freine ta chute', ter: 'LE PUITS', tR: 'Roche : recharge les fusées', tL: 'Corniche : ↓+A pour passer', tB: 'Roche friable : s’effondre', tW: 'Toile : brûle', tS: 'Pointes : aïe !', tA: 'Eau : nage avec A', tV: 'Lave : gros dégâts', tC: 'Cristal : brille à la lumière', it: 'OBJETS', iG: 'Gemme', iB: 'Grosse gemme', iH: 'Cœur : +1 vie', iP: 'Sacoche : +1 fusée', cast: 'PERSONNAGES', fnL: 'Un garçon du village de la falaise, parti rapporter la Lumière-Cœur', glL: 'La luciole de Flint. Elle éclaire un peu autour de lui', foe: 'CRÉATURES DES TÉNÈBRES', bat: 'suit la lumière', slug: 'écrase-la', spine: 'brûle-la, ne saute pas dessus', moth: 'étouffe les fusées', spider: 'pend à un fil', eel: 'guette dans l’eau', crab: 'éclaire-le, puis écrase', cinder: 'jaillit de la lave', shade: 'craint la lumière', sc: 'POINTS', cSt: 'Écraser en chaîne', cBu: 'Brûler d’une fusée', cBl: 'Écraser dans le noir', cGe: 'Gemmes', cLa: 'Allumer une lanterne', cAl: 'Toutes allumées', cLe: 'Fusées restantes', boss: 'BOSS', play: '1 PARTIE', tag: 'Éclaire le chemin vers le fond !', md: 'MODES', mS: 'L’abîme tel quel : les 5 mêmes niveaux', mN: 'Un nouveau puits à chaque partie', mD: 'Le puits du jour : le même pour tous' },
  pt: { how: 'COMO JOGAR', s1: 'B no ar solta um sinalizador logo abaixo. Ilumine o que há embaixo antes de cair!', s2: 'A luz é arma e isca: sinalizadores queimam, morcegos seguem o brilho e mariposas o apagam', s3: 'Pouse na rocha para recarregar. Acenda as lanternas e chegue ao farol do fundo', ctl: 'CONTROLES', mv: 'Mover', jp: 'Pular', fl: 'Sinalizador', dv: '↓ no ar = MERGULHO (cai mais rápido)', fk: 'B no ar solta embaixo de você: o tranco freia a queda', ter: 'O POÇO', tR: 'Rocha: recarrega sinalizadores', tL: 'Ressalto: ↓+A atravessa', tB: 'Rocha frágil: desmorona', tW: 'Teia: queima', tS: 'Espinhos: ai!', tA: 'Água: nade com A', tV: 'Lava: muito dano', tC: 'Cristal: brilha com a luz', it: 'ITENS', iG: 'Gema', iB: 'Gema grande', iH: 'Coração: +1 vida', iP: 'Bolsa: +1 sinalizador', cast: 'PERSONAGENS', fnL: 'Um garoto da vila do penhasco que desce para trazer de volta a Luz do Coração', glL: 'O vaga-lume de Flint. Ilumina um pouco ao redor', foe: 'CRIATURAS DO ESCURO', bat: 'segue a luz', slug: 'pise nela', spine: 'queime, não pise', moth: 'apaga sinalizadores', spider: 'pende de um fio', eel: 'espreita na água', crab: 'ilumine e pise', cinder: 'salta da lava', shade: 'teme a luz', sc: 'PONTOS', cSt: 'Pisões seguidos', cBu: 'Queimar com sinalizador', cBl: 'Pisão no escuro', cGe: 'Gemas', cLa: 'Acender lanterna', cAl: 'Todas acesas', cLe: 'Sinalizadores restantes', boss: 'CHEFES', play: '1 JOGO', tag: 'Ilumine o caminho até o fundo!', md: 'MODOS', mS: 'O abismo como é: as mesmas 5 fases', mN: 'Um poço novo a cada jogo', mD: 'O poço de hoje: todos descem o mesmo' },
  de: { how: 'SPIELANLEITUNG', s1: 'B in der Luft lässt eine Fackel fallen. Leuchte aus, was unten ist, bevor du hineinfällst!', s2: 'Licht ist Waffe und Köder: Fackeln brennen, Fledermäuse jagen dem Schein nach, Motten löschen ihn', s3: 'Auf Fels landen füllt die Fackeln auf. Zünde die Laternen an und erreiche das Leuchtfeuer am Grund', ctl: 'STEUERUNG', mv: 'Laufen', jp: 'Springen', fl: 'Fackel', dv: '↓ in der Luft = STURZFLUG', fk: 'B in der Luft wirft nach unten, der Rückstoß bremst', ter: 'DER SCHACHT', tR: 'Fels: füllt Fackeln auf', tL: 'Sims: ↓+A fällt hindurch', tB: 'Bröckelfels: gibt nach', tW: 'Netz: verbrennt', tS: 'Stacheln: autsch', tA: 'Wasser: schwimmen mit A', tV: 'Lava: großer Schaden', tC: 'Kristall: leuchtet im Licht', it: 'ITEMS', iG: 'Edelstein', iB: 'Großer Edelstein', iH: 'Herz: +1 Leben', iP: 'Beutel: +1 Fackel', cast: 'FIGUREN', fnL: 'Ein Junge aus dem Klippendorf, der das verlorene Herzlicht zurückholen will', glL: 'Flints Glühwürmchen. Leuchtet ein wenig um ihn herum', foe: 'GESCHÖPFE DER DUNKELHEIT', bat: 'jagt Licht', slug: 'draufspringen', spine: 'verbrennen, nicht treten', moth: 'erstickt Fackeln', spider: 'hängt am Faden', eel: 'lauert im Wasser', crab: 'anleuchten, dann treten', cinder: 'springt aus der Lava', shade: 'fürchtet Licht', sc: 'PUNKTE', cSt: 'Treten in Folge', cBu: 'Mit Fackel verbrennen', cBl: 'Im Dunkeln treten', cGe: 'Edelsteine', cLa: 'Laterne anzünden', cAl: 'Alle angezündet', cLe: 'Übrige Fackeln', boss: 'BOSSE', play: '1 SPIEL', tag: 'Leuchte dir den Weg nach unten!', md: 'MODI', mS: 'Der Abgrund wie gebaut: immer 5 gleiche Stufen', mN: 'Jedes Spiel ein neuer Schacht', mD: 'Schacht des Tages: für alle derselbe' },
  ru: { how: 'КАК ИГРАТЬ', s1: 'B в воздухе бросает фальшфейер прямо вниз. Освети, что внизу, прежде чем туда упасть!', s2: 'Свет — и оружие, и приманка: огонь жжёт врагов, мыши летят на свет, а мотыльки его гасят', s3: 'Приземлись на камень — фальшфейеры пополнятся. Зажигай фонари и спускайся к маяку на дне', ctl: 'УПРАВЛЕНИЕ', mv: 'Ходьба', jp: 'Прыжок', fl: 'Огонь', dv: '↓ в воздухе = НЫРОК (падать быстрее)', fk: 'B в воздухе бросает вниз — отдача замедляет падение', ter: 'ШАХТА', tR: 'Камень: пополняет огни', tL: 'Уступ: ↓+A — спрыгнуть', tB: 'Хрупкий камень: осыпается', tW: 'Паутина: сгорает', tS: 'Шипы: больно', tA: 'Вода: плыви на A', tV: 'Лава: сильный урон', tC: 'Кристалл: светится от света', it: 'ПРЕДМЕТЫ', iG: 'Самоцвет', iB: 'Большой самоцвет', iH: 'Сердце: +1 жизнь', iP: 'Сумка: +1 огонь', cast: 'ПЕРСОНАЖИ', fnL: 'Мальчик из посёлка на утёсе. Спускается на дно, чтобы вернуть Свет Сердца', glL: 'Светлячок Флинта. Немного освещает всё вокруг', foe: 'ОБИТАТЕЛИ ТЬМЫ', bat: 'летит на свет', slug: 'топчи', spine: 'жги, не топчи', moth: 'гасит огни', spider: 'висит на нити', eel: 'таится в воде', crab: 'освети и топчи', cinder: 'прыгает из лавы', shade: 'боится света', sc: 'ОЧКИ', cSt: 'Топнуть подряд', cBu: 'Сжечь огнём', cBl: 'Топнуть в темноте', cGe: 'Самоцветы', cLa: 'Зажечь фонарь', cAl: 'Все зажжены', cLe: 'Оставшиеся огни', boss: 'БОССЫ', play: '1 ИГРА', tag: 'Освети путь до самого дна!', md: 'РЕЖИМЫ', mS: 'Бездна как есть: те же 5 уровней', mN: 'Новая шахта каждую игру', mD: 'Шахта дня: у всех одна и та же' },
  tr: { how: 'NASIL OYNANIR', s1: 'Havada B bir işaret fişeğini dümdüz aşağı bırakır. Düşmeden önce aşağıyı aydınlat!', s2: 'Işık hem silah hem yem: fişekler yakar, yarasalar ışığı kovalar, güveler onu söndürür', s3: 'Kayaya inince fişekler dolar. Fenerleri yak ve dipteki işaret ateşine ulaş', ctl: 'KONTROLLER', mv: 'Hareket', jp: 'Zıpla', fl: 'Fişek', dv: 'Havada ↓ = DALIŞ (daha hızlı düş)', fk: 'Havada B aşağı bırakır: tepme düşüşü yavaşlatır', ter: 'KUYU', tR: 'Kaya: fişekleri doldurur', tL: 'Çıkıntı: ↓+A ile geç', tB: 'Ufalanan kaya: çöker', tW: 'Ağ: yanar', tS: 'Diken: acıtır', tA: 'Su: A ile yüz', tV: 'Lav: büyük hasar', tC: 'Kristal: ışıkta parlar', it: 'EŞYALAR', iG: 'Mücevher', iB: 'Büyük mücevher', iH: 'Kalp: +1 can', iP: 'Kese: +1 fişek', cast: 'KARAKTERLER', fnL: 'Kayalık kasabasından bir çocuk; kaybolan Kalp Işığı’nı geri getirmek için dibe iniyor', glL: 'Flint’in ateş böceği. Etrafını biraz aydınlatır', foe: 'KARANLIĞIN YARATIKLARI', bat: 'ışığı kovalar', slug: 'üstüne bas', spine: 'yak, basma', moth: 'fişek söndürür', spider: 'ipte sallanır', eel: 'havuzda pusuda', crab: 'aydınlat, sonra bas', cinder: 'lavdan sıçrar', shade: 'ışıktan korkar', sc: 'PUANLAR', cSt: 'Art arda basma', cBu: 'Fişekle yakma', cBl: 'Karanlıkta basma', cGe: 'Mücevherler', cLa: 'Fener yakma', cAl: 'Hepsi yandı', cLe: 'Kalan fişekler', boss: 'BOSLAR', play: '1 OYUN', tag: 'Yolu aydınlat, dibe in!', md: 'MODLAR', mS: 'Kuyunun kendisi: hep aynı 5 bölüm', mN: 'Her oyunda yeni bir kuyu', mD: 'Günün kuyusu: herkes aynısına dalar' },
  id: { how: 'CARA MAIN', s1: 'B di udara menjatuhkan suar lurus ke bawah. Terangi yang di bawah sebelum kamu jatuh ke sana!', s2: 'Cahaya adalah senjata dan umpan: suar membakar musuh, kelelawar mengejar cahaya, ngengat memadamkannya', s3: 'Mendarat di batu mengisi penuh suar. Nyalakan lentera dan capai suar mercu di dasar', ctl: 'KONTROL', mv: 'Gerak', jp: 'Lompat', fl: 'Suar', dv: '↓ di udara = MENUKIK (jatuh lebih cepat)', fk: 'B di udara menjatuhkannya ke bawah: hentakan memperlambat jatuh', ter: 'SUMUR', tR: 'Batu: mengisi suar', tL: 'Pijakan: ↓+A untuk turun', tB: 'Batu rapuh: runtuh', tW: 'Jaring: bisa dibakar', tS: 'Duri: sakit', tA: 'Air: berenang dengan A', tV: 'Lava: luka besar', tC: 'Kristal: bersinar kena cahaya', it: 'ITEM', iG: 'Permata', iB: 'Permata besar', iH: 'Hati: +1 nyawa', iP: 'Kantong: +1 suar', cast: 'KARAKTER', fnL: 'Anak dari kota tebing yang turun untuk merebut kembali Cahaya Hati', glL: 'Kunang-kunang Flint. Menerangi sedikit di sekitarnya', foe: 'MAKHLUK KEGELAPAN', bat: 'mengejar cahaya', slug: 'injak', spine: 'bakar, jangan injak', moth: 'memadamkan suar', spider: 'bergantung di benang', eel: 'mengintai di kolam', crab: 'terangi, lalu injak', cinder: 'melompat dari lava', shade: 'takut cahaya', sc: 'SKOR', cSt: 'Injak beruntun', cBu: 'Bakar dengan suar', cBl: 'Injak dalam gelap', cGe: 'Permata', cLa: 'Menyalakan lentera', cAl: 'Semua menyala', cLe: 'Sisa suar', boss: 'BOS', play: '1 MAIN', tag: 'Terangi jalan sampai ke dasar!', md: 'MODE', mS: 'Jurang aslinya: 5 babak yang sama', mN: 'Sumur baru setiap main', mD: 'Sumur hari ini: semua menyelami yang sama' },
  hi: { how: 'कैसे खेलें', s1: 'हवा में B: फ़्लेयर सीधे नीचे गिराओ। गिरने से पहले नीचे रोशनी कर लो!', s2: 'रोशनी हथियार भी है और चारा भी: फ़्लेयर दुश्मन जलाता है, चमगादड़ रोशनी का पीछा करते हैं, पतंगे उसे बुझा देते हैं', s3: 'चट्टान पर उतरते ही फ़्लेयर भर जाते हैं। लालटेनें जलाओ और तल के अलाव तक पहुँचो', ctl: 'नियंत्रण', mv: 'चलना', jp: 'कूद', fl: 'फ़्लेयर', dv: 'हवा में ↓ = गोता (तेज़ गिरो)', fk: 'हवा में B नीचे गिराता है: झटका गिरना धीमा करता है', ter: 'कुआँ', tR: 'चट्टान: फ़्लेयर भरती है', tL: 'पट्टी: ↓+A से नीचे', tB: 'भुरभुरी चट्टान: ढह जाती है', tW: 'जाला: जल जाता है', tS: 'काँटे: चोट', tA: 'पानी: A से तैरो', tV: 'लावा: भारी चोट', tC: 'क्रिस्टल: रोशनी में चमकता है', it: 'चीज़ें', iG: 'रत्न', iB: 'बड़ा रत्न', iH: 'दिल: +1 जान', iP: 'थैली: +1 फ़्लेयर', cast: 'किरदार', fnL: 'चट्टानी कस्बे का लड़का, खोई हुई हार्टलाइट वापस लाने तल तक उतरता है', glL: 'फ़्लिंट का जुगनू। आसपास थोड़ी रोशनी करता है', foe: 'अँधेरे के जीव', bat: 'रोशनी का पीछा', slug: 'कुचलो', spine: 'जलाओ, मत कुचलो', moth: 'फ़्लेयर बुझाता है', spider: 'धागे से लटका', eel: 'तालाब में छिपा', crab: 'रोशनी करो, फिर कुचलो', cinder: 'लावा से उछलता', shade: 'रोशनी से डरता', sc: 'अंक', cSt: 'लगातार कुचलना', cBu: 'फ़्लेयर से जलाना', cBl: 'अँधेरे में कुचलना', cGe: 'रत्न', cLa: 'लालटेन जलाना', cAl: 'सब जलीं', cLe: 'बचे फ़्लेयर', boss: 'बॉस', play: '1 खेल', tag: 'रोशनी करो, तल तक उतरो!', md: 'मोड', mS: 'तय कुआँ: हर बार वही 5 स्टेज', mN: 'हर खेल में नया कुआँ', mD: 'आज का कुआँ: सब एक ही में उतरते हैं' },
  ar: { how: 'طريقة اللعب', s1: 'B في الهواء يُسقط شعلة إلى الأسفل مباشرة. أضئ ما تحتك قبل أن تسقط فيه!', s2: 'الضوء سلاح وطُعم: الشعلة تحرق الأعداء، والخفافيش تطارد الضوء، والعثّ يطفئه', s3: 'الهبوط على الصخر يملأ الشعلات. أشعل الفوانيس وابلغ المنارة في القاع', ctl: 'التحكم', mv: 'تحرّك', jp: 'قفز', fl: 'شعلة', dv: '↓ في الهواء = غطس (سقوط أسرع)', fk: 'B في الهواء يسقطها تحتك: الارتداد يبطئ سقوطك', ter: 'البئر', tR: 'صخر: يملأ الشعلات', tL: 'حافة: ↓+A للنزول', tB: 'صخر هشّ: ينهار', tW: 'شبكة: تحترق', tS: 'أشواك: مؤلمة', tA: 'ماء: اسبح بـ A', tV: 'حمم: ضرر كبير', tC: 'بلّور: يتوهج بالضوء', it: 'الأدوات', iG: 'جوهرة', iB: 'جوهرة كبيرة', iH: 'قلب: +1 حياة', iP: 'جراب: +1 شعلة', cast: 'الشخصيات', fnL: 'فتى من بلدة الجرف ينزل إلى القاع ليستعيد ضوء القلب المفقود', glL: 'يراعة فلينت. تضيء قليلًا من حوله', foe: 'مخلوقات الظلام', bat: 'يطارد الضوء', slug: 'ادهسها', spine: 'احرقها ولا تدهسها', moth: 'يطفئ الشعلات', spider: 'معلّق بخيط', eel: 'يكمن في البرك', crab: 'أضئه ثم ادهسه', cinder: 'يقفز من الحمم', shade: 'يخاف الضوء', sc: 'النقاط', cSt: 'دهس متتابع', cBu: 'حرق بالشعلة', cBl: 'دهس في الظلام', cGe: 'جواهر', cLa: 'إشعال فانوس', cAl: 'كلها مضاءة', cLe: 'الشعلات المتبقية', boss: 'الزعماء', play: 'لعبة واحدة', tag: 'أضئ الطريق إلى القاع!', md: 'الأنماط', mS: 'الهاوية كما هي: المراحل الخمس نفسها', mN: 'بئر جديد في كل لعبة', mD: 'بئر اليوم: الجميع ينزلون البئر نفسه' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … flare); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const CAB = { lang: 'ja', onReady: null, ready: false, img: {}, aspect: 'tate' };
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'FD Dela', " + SYS, FB = "'FD Round', " + SYS;
const FDL = "'FD Dela', sans-serif";   // the logo, names and numbers: always the print face (Latin/kana only)
const fontFix = f => own() || f === FDL ? f : SYS;
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['FD Dela', 'cabfont-dela.woff2', '400'], ['FD Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=2)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { dive: A.flintDive(), stand: A.flintStand(), glim: A.glim(), flare: A.flare(), lantern: A.lantern(), lanternOff: A.lanternOff(), gem: A.gem(), bigGem: A.bigGem(), heart: A.heart(), pouch: A.pouch(), bat: A.bat(), slug: A.slug(), spine: A.spine(), moth: A.moth(), spider: A.spider(), eel: A.eel(), crab: A.crab(), cinder: A.cinder(), shade: A.shade(), grimweb: A.grimweb(), gloom: A.gloom() };
  if (M.lever) { pics.lever = M.lever(); pics.btnA = M.button('#ffc81e', '#c99a00'); pics.btnB = M.button('#e8344e', '#a81e34'); }
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1a1226', FLAME = '#ffb020', HOT = '#ff6a1a', EMBER = '#e2361a', CREAM = '#fff3dc', GLIMC = '#c8f070';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
function text(g, s, x, y, size, o = {}) {   // text that fits: shrinks to o.max; outline (o.stroke) under the fill
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = sz * 0.5; }
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); g.shadowBlur = 0; }
  g.fillStyle = o.color || INK; g.fillText(s, x, y); g.restore(); return sz;
}
// a wrapped paragraph: CJK breaks anywhere (not before closing marks), others at spaces. Returns the height used.
function para(g, s, x, y, w, size, o = {}) {
  size *= CAB.k || 1;   // a long language's card sets its paragraphs a little smaller (fitted)
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = ['ja', 'zh', 'zh-TW'].includes(CAB.lang) && /[　-鿿]/.test(s);
  const lines = [];
  for (const part of s.split('\n')) {
    const units = cjk ? (part.match(/[A-Za-z0-9×+.]+|\s+|./gu) || []) : part.split(/( +)/); let cur = '';
    for (const u of units) {
      const t = cur + u;
      if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
      else cur = t;
    }
    if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.26);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  if (CAB.lang === 'ar' && o.align === 'left') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
const rnd = seed => { let s = seed * 9301 + 49297; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
// a warm pool of light (the flare's): soft radial falloff, additive-looking
function light(g, cx, cy, r, col = '255,176,32', a = 0.7) {
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
  gr.addColorStop(0, `rgba(255,247,192,${a})`); gr.addColorStop(0.25, `rgba(${col},${a * 0.75})`); gr.addColorStop(0.6, `rgba(${col},${a * 0.25})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
}
// a jagged rock wall along one side (side -1: the left edge, 1: the right), with strata and an ink rim; returns nothing
function wall(g, x0, y0, h, depth, side, seed, o = {}) {
  const r = rnd(seed), pts = []; const n = Math.max(6, Math.round(h / (depth * 0.7)));
  for (let i = 0; i <= n; i++) pts.push([depth * (0.45 + r() * 0.55) * (o.wide && i % 5 === 2 ? 1.6 : 1), y0 + h * i / n]);
  const X = d => side < 0 ? x0 + d : x0 - d;
  g.save(); g.beginPath(); g.moveTo(X(0), y0); pts.forEach(([d, y]) => g.lineTo(X(d), y)); g.lineTo(X(0), y0 + h); g.closePath();
  const gr = g.createLinearGradient(X(0), 0, X(depth * 1.2), 0); gr.addColorStop(0, o.dark || '#0e0818'); gr.addColorStop(1, o.rock || '#2f2148'); g.fillStyle = gr; g.fill();
  g.clip(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
  for (let y = y0 + 10; y < y0 + h; y += 14 + r() * 26) { g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(depth * 2), y + (r() - 0.5) * 12); g.stroke(); }
  if (o.lit) { const lg = g.createLinearGradient(X(depth * 1.3), 0, X(depth * 0.3), 0); lg.addColorStop(0, o.lit); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(Math.min(X(0), X(depth * 2)), y0, depth * 2, h); }
  g.restore();
  g.save(); g.strokeStyle = INK; g.lineWidth = o.lw || 4; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([d, y], i) => i ? g.lineTo(X(d), y) : g.moveTo(X(d), y)); g.stroke(); g.restore();
}
// the shaft: deep violet-black, both rock walls, a few cold crystals glinting in the walls
function shaft(g, x, y, w, h, seed, o = {}) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, o.top || '#120a22'); gr.addColorStop(1, o.bot || '#05030a'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const r = rnd(seed); g.save();
  for (let i = 0; i < w * h / 9000; i++) { g.fillStyle = `rgba(160,140,220,${0.05 + r() * 0.08})`; g.beginPath(); g.arc(x + r() * w, y + r() * h, 0.8 + r() * 1.6, 0, 7); g.fill(); }
  g.restore();
  const d = o.depth || w * 0.09;
  wall(g, x, y, h, d, -1, seed + 1, o); wall(g, x + w, y, h, d, 1, seed + 2, o);
}
// a little crystal cluster (cold light) at (x, y), pointing up (or down with flip)
function crystals(g, x, y, s, seed, flip) {
  const r = rnd(seed); g.save(); g.translate(x, y); if (flip) g.scale(1, -1);
  light(g, 0, -s * 0.4, s * 1.6, '126,232,255', 0.35);
  for (let i = 0; i < 4; i++) { const dx = (i - 1.5) * s * 0.32, hh = s * (0.5 + r() * 0.6), a = (i - 1.5) * 0.25;
    g.save(); g.translate(dx, 0); g.rotate(a); g.beginPath(); g.moveTo(-s * 0.13, 0); g.lineTo(0, -hh); g.lineTo(s * 0.13, 0); g.closePath();
    g.fillStyle = '#7ee8ff'; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(2, s * 0.05); g.stroke();
    g.beginPath(); g.moveTo(0, -hh); g.lineTo(s * 0.13, 0); g.lineTo(s * 0.02, 0); g.closePath(); g.fillStyle = '#2ec4e6'; g.fill(); g.restore(); }
  g.restore();
}
// sparks: tiny bright dots scattered round a point (a flare's spray)
function sparks(g, cx, cy, r0, n, seed, col = '#fff27a') {
  const R = rnd(seed); g.save(); g.fillStyle = col;
  for (let i = 0; i < n; i++) { const a = R() * 6.283, d = r0 * (0.3 + R()); g.globalAlpha = 0.5 + R() * 0.5; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + R() * r0 * 0.04, 0, 7); g.fill(); }
  g.restore();
}
// a falling flare's trail: a fading dotted streak from (x0, y0) to the flare at (x1, y1), then the flare itself
function falling(g, x0, y0, x1, y1, h, seed) {
  g.save(); for (let i = 0; i < 14; i++) { const t = i / 14; g.globalAlpha = t * 0.8; g.fillStyle = i % 2 ? '#ffd23f' : '#ff8a1c'; g.beginPath(); g.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, h * 0.03 + t * h * 0.03, 0, 7); g.fill(); } g.restore();
  light(g, x1, y1 - h * 0.25, h * 1.4, '255,176,32', 0.55); pic(g, 'flare', x1, y1, h, { rot: Math.atan2(x1 - x0, y0 - y1) * 0 + 0.15 }); sparks(g, x1, y1 - h * 0.35, h * 0.5, 14, seed);
}
// a lantern hanging on a chain from y0 down to (x, y)
function hang(g, k, x, y0, y, h) {
  g.save(); g.strokeStyle = '#5d6278'; g.lineWidth = Math.max(2, h * 0.04); g.setLineDash([h * 0.06, h * 0.04]); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y - h * 0.48); g.stroke(); g.restore();
  if (k === 'lantern') light(g, x, y, h * 1.6, '255,176,32', 0.45);
  pic(g, k, x, y, h);
}
function heading(g, s, x, y, w, col) {
  const h = 58; g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowOffsetY = 3; g.fillStyle = col; rr(g, x, y, w, h, 29); g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2.5; rr(g, x + 6, y + 6, w - 12, h - 12, 23); g.stroke();
  pic(g, 'flare', x + 34, y + h / 2 - 2, 44, { rot: -0.3 }); pic(g, 'flare', x + w - 34, y + h / 2 - 2, 44, { rot: 0.3 });
  text(g, s, x + w / 2, y + h / 2 - 2, 32, { font: FD, weight: 400, color: '#fff', max: w - 120 });
}
const num = (g, n, x, y, col) => { light(g, x, y, 34, '255,176,32', 0.6); g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: INK }); };
// the paper: a caver's field-guide page, warm cream lit from above, nailed at the corners
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#fbf2dc'); gr.addColorStop(1, '#efe0be'); g.fillStyle = gr; rr(g, x, y, w, h, 12); g.fill(); g.restore();
  g.strokeStyle = 'rgba(26,18,38,.18)'; g.lineWidth = 2; rr(g, x + 7, y + 7, w - 14, h - 14, 8); g.stroke();
  for (const [nx, ny] of [[x + 16, y + 16], [x + w - 16, y + 16], [x + 16, y + h - 16], [x + w - 16, y + h - 16]]) { g.fillStyle = '#8a7a6a'; g.beginPath(); g.arc(nx, ny, 5.5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(nx - 1.5, ny - 1.5, 2, 0, 7); g.fill(); }
}
let sheet = null;
function section(g, x, y, w, fn) {   // draw the content to a sheet first so the paper fits it
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // the printed border: flame bands top and bottom, a thin amber rule with corner studs
  for (const y of [0, h - 16]) { const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, y ? EMBER : FLAME); gr.addColorStop(1, y ? FLAME : EMBER); g.fillStyle = gr; g.fillRect(0, y, w, 16); }
  g.strokeStyle = 'rgba(255,176,32,.75)'; g.lineWidth = 3; g.strokeRect(10, 24, w - 20, h - 48);
  for (const [x, y] of [[10, 24], [w - 10, 24], [10, h - 24], [w - 10, h - 24]]) { g.fillStyle = FLAME; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
}

/* ---------------- the logo ---------------- */
// FLARE in flame (pale yellow to ember red, glowing) over a big cold-blue DIVE with speed streaks running down off it;
// a flare drops past the E trailing sparks. Returns the size used for DIVE.
function logo(g, cx, cy, maxW, size) {
  let sz = size; const fit = () => { g.font = `400 ${sz}px ${FDL}`; return g.measureText('DIVE').width * 1.22; };
  while (fit() > maxW && sz > 10) sz -= 2;
  let tsz = sz * 0.74; g.font = `400 ${tsz}px ${FDL}`; while (g.measureText('FLARE').width > maxW * 0.96 && tsz > 8) { tsz -= 1; g.font = `400 ${tsz}px ${FDL}`; }
  g.save(); g.translate(cx, cy); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const y1 = -sz * 0.5, y2 = sz * 0.3;
  // the glow behind FLARE
  { const gw = g.measureText('FLARE').width; const gr = g.createRadialGradient(0, y1, tsz * 0.2, 0, y1, gw * 0.7); gr.addColorStop(0, 'rgba(255,176,32,.55)'); gr.addColorStop(1, 'rgba(255,106,26,0)'); g.fillStyle = gr; g.fillRect(-gw, y1 - gw * 0.7, gw * 2, gw * 1.4); }
  // FLARE: dark rim, a deep drop, the flame gradient, a hot white core line
  g.font = `400 ${tsz}px ${FDL}`;
  if (g.letterSpacing !== undefined) g.letterSpacing = (tsz * 0.03) + 'px';
  g.strokeStyle = INK; g.lineWidth = tsz * 0.3; g.strokeText('FLARE', 0, y1 + tsz * 0.07); g.strokeText('FLARE', 0, y1);
  g.fillStyle = '#7a1a10'; g.fillText('FLARE', 0, y1 + tsz * 0.07);
  g.save(); g.shadowColor = 'rgba(255,150,40,.9)'; g.shadowBlur = tsz * 0.35;
  { const gr = g.createLinearGradient(0, y1 - tsz / 2, 0, y1 + tsz / 2); gr.addColorStop(0, '#fffbd0'); gr.addColorStop(0.35, '#ffd23f'); gr.addColorStop(0.7, HOT); gr.addColorStop(1, EMBER); g.fillStyle = gr; g.fillText('FLARE', 0, y1); }
  g.restore();
  { const gr = g.createLinearGradient(0, y1 - tsz / 2, 0, y1); gr.addColorStop(0, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.save(); g.beginPath(); g.rect(-maxW, y1 - tsz / 2, maxW * 2, tsz * 0.32); g.clip(); g.fillText('FLARE', 0, y1); g.restore(); }
  const fw = g.measureText('FLARE').width;
  if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
  // DIVE: speed streaks running down from the letters, then the letters in cold blue, white inner rim
  g.font = `400 ${sz}px ${FDL}`;
  const dw = g.measureText('DIVE').width;
  { const R = rnd(11); g.save(); g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const x = -dw * 0.45 + dw * 0.9 * i / 8 + (R() - 0.5) * sz * 0.05, L = sz * (0.25 + R() * 0.4);
      const gr = g.createLinearGradient(0, y2 + sz * 0.3, 0, y2 + sz * 0.3 + L); gr.addColorStop(0, 'rgba(138,180,255,.7)'); gr.addColorStop(1, 'rgba(138,180,255,0)');
      g.strokeStyle = gr; g.lineWidth = sz * (0.03 + R() * 0.03); g.beginPath(); g.moveTo(x, y2 + sz * 0.3); g.lineTo(x, y2 + sz * 0.3 + L); g.stroke(); }
    g.restore(); }
  g.save(); g.translate(sz * 0.03, sz * 0.08); g.strokeStyle = INK; g.lineWidth = sz * 0.2; g.strokeText('DIVE', 0, y2); g.fillStyle = INK; g.fillText('DIVE', 0, y2); g.restore();
  g.strokeStyle = INK; g.lineWidth = sz * 0.2; g.strokeText('DIVE', 0, y2);
  g.strokeStyle = '#e8f6ff'; g.lineWidth = sz * 0.07; g.strokeText('DIVE', 0, y2);
  { const gr = g.createLinearGradient(0, y2 - sz / 2, 0, y2 + sz / 2); gr.addColorStop(0, '#ffe2a8'); gr.addColorStop(0.18, '#c8dcff'); gr.addColorStop(0.5, '#6a8ae8'); gr.addColorStop(1, '#2b2a6e'); g.fillStyle = gr; g.fillText('DIVE', 0, y2); }
  // a flare tumbling past the right of the word, a spark trail behind it
  { const fx = Math.max(fw, dw) / 2 + sz * 0.22, fy = y2 + sz * 0.05, fh = sz * 0.62;
    g.save(); for (let i = 0; i < 10; i++) { const t = i / 10; g.globalAlpha = t * 0.85; g.fillStyle = i % 2 ? '#ffd23f' : HOT; g.beginPath(); g.arc(fx - sz * 0.1 * (1 - t), fy - sz * 0.9 * (1 - t) - fh * 0.3, sz * (0.015 + t * 0.03), 0, 7); g.fill(); } g.restore();
    light(g, fx, fy - fh * 0.3, fh * 1.2, '255,176,32', 0.6); pic(g, 'flare', fx, fy, fh, { rot: 0.25 }); }
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function swatch(g, x, y, w, h, k) {   // a strip of the shaft's ground, in the game's own look
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (k === 'R' || k === 'B' || k === 'S' || k === 'C') { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#6a5a8a'); gr.addColorStop(1, '#3a2c58'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; for (let i = x + 24; i < x + w; i += 26) { g.beginPath(); g.moveTo(i, y); g.lineTo(i - 4, y + h); g.stroke(); } }
  if (k === 'B') { g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + w * 0.3, y); g.lineTo(x + w * 0.36, y + h * 0.5); g.lineTo(x + w * 0.3, y + h); g.moveTo(x + w * 0.7, y); g.lineTo(x + w * 0.64, y + h * 0.6); g.lineTo(x + w * 0.72, y + h); g.stroke(); }
  if (k === 'L') { g.fillStyle = '#a86a3a'; g.fillRect(x, y + h * 0.15, w, h * 0.45); g.fillStyle = '#6b3a22'; g.fillRect(x, y + h * 0.48, w, h * 0.12); for (let i = x + 12; i < x + w; i += 30) { g.fillStyle = '#6b3a22'; g.fillRect(i, y + h * 0.6, 5, h * 0.4); } }
  if (k === 'W') { g.fillStyle = '#2a1f3a'; g.fillRect(x, y, w, h); g.strokeStyle = '#e8f6ff'; g.lineWidth = 1.6; g.beginPath(); for (let i = x - h; i < x + w; i += 14) { g.moveTo(i, y); g.lineTo(i + h, y + h); g.moveTo(i + h, y); g.lineTo(i, y + h); } g.stroke(); }
  if (k === 'A') { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#5ac8ff'); gr.addColorStop(1, '#1a5aa8'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.strokeStyle = '#e8f6ff'; g.lineWidth = 2.5; g.beginPath(); for (let i = x; i < x + w; i += 20) { g.moveTo(i, y + 5); g.quadraticCurveTo(i + 5, y + 1, i + 10, y + 5); } g.stroke(); }
  if (k === 'V') { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#fff27a'); gr.addColorStop(0.4, HOT); gr.addColorStop(1, '#a81e1a'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,200,.8)'; for (let i = x + 8; i < x + w; i += 22) { g.beginPath(); g.arc(i, y + 6 + (i % 3) * 2, 3, 0, 7); g.fill(); } }
  g.restore();
  if (k === 'S') { g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 2; for (let i = x + 4; i < x + w - 6; i += 14) { g.beginPath(); g.moveTo(i, y); g.lineTo(i + 6, y - 12); g.lineTo(i + 12, y); g.closePath(); g.fill(); g.stroke(); } }
  if (k === 'C') { light(g, x + w * 0.5, y, h * 2.6, '126,232,255', 0.5); for (const dx of [0.3, 0.55, 0.78]) crystals(g, x + w * dx, y + 2, h * 0.9, dx * 10); }
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x, y, w, h);
}
function cardHow0(g, w, h) {
  const m = 24, iw = w - m * 2;
  shaft(g, 0, 0, w, h, 3, { depth: 26 }); frame(g, w, h);
  light(g, w / 2, 70, 220, '255,176,32', 0.35);
  text(g, T('how'), w / 2, 84, 50, { font: FD, weight: 400, color: '#ffd23f', stroke: INK, sw: 12, max: iw - 10, glow: 'rgba(255,150,40,.8)' });
  let y = 130;
  y = section(g, m, y, iw, g => {
    y += 24;
    // 1: drop a flare and see what's below — a dark well, the flare lighting the spikes at the bottom
    { const ph = 170, bx = m + 18, bw = 150;
      g.save(); rr(g, bx, y, bw, ph, 14); g.clip(); g.fillStyle = '#0b0614'; g.fillRect(bx, y, bw, ph);
      light(g, bx + bw * 0.5, y + ph - 34, 90, '255,176,32', 0.85);
      swatch(g, bx - 4, y + ph - 22, bw + 8, 26, 'S');
      falling(g, bx + bw * 0.5, y + 70, bx + bw * 0.52, y + ph - 40, 46, 4);
      pic(g, 'dive', bx + bw * 0.42, y + 48, 88); pic(g, 'glim', bx + bw * 0.8, y + 34, 34);
      g.restore(); g.strokeStyle = INK; g.lineWidth = 3; rr(g, bx, y, bw, ph, 14); g.stroke();
      num(g, 1, m + 196, y + 26, FLAME);
      const th = para(g, T('s1'), m + 222, y + 6, iw - 236, 25, { align: 'left', measure: true });
      para(g, T('s1'), m + 222, y + 6, iw - 236, 25, { align: 'left' }); y += Math.max(ph, th + 20) + 14; }
    // 2: light as weapon and bait
    { const ph = 134, bx = m + 18, bw = iw - 36;
      num(g, 2, m + 30, y + 22, FLAME);
      const th = para(g, T('s2'), m + 56, y + 4, iw - 80, 25, { align: 'left' }); y += th + 14;
      g.save(); rr(g, bx, y, bw, ph, 14); g.clip(); g.fillStyle = '#0b0614'; g.fillRect(bx, y, bw, ph);
      light(g, bx + bw * 0.5, y + ph - 30, 120, '255,176,32', 0.8);
      g.fillStyle = '#3a2c58'; g.fillRect(bx, y + ph - 20, bw, 20);
      pic(g, 'flare', bx + bw * 0.5, y + ph - 44, 54, { rot: 0.1 }); sparks(g, bx + bw * 0.5, y + ph - 64, 30, 14, 5);
      pic(g, 'bat', bx + bw * 0.24, y + 46, 50, { rot: 0.2 }); pic(g, 'moth', bx + bw * 0.64, y + 54, 56, { rot: -0.15 });
      pic(g, 'spine', bx + bw * 0.84, y + ph - 34, 40, { flip: true, alpha: 0.9 });
      text(g, '200', bx + bw * 0.84, y + ph - 70, 22, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: 6 });
      g.save(); g.strokeStyle = 'rgba(255,240,180,.8)'; g.setLineDash([6, 6]); g.lineWidth = 2.5; for (const [x0, y0] of [[0.3, 64], [0.6, 76]]) { g.beginPath(); g.moveTo(bx + bw * x0, y + y0); g.quadraticCurveTo(bx + bw * 0.5, y + y0 + 10, bx + bw * 0.5, y + ph - 70); g.stroke(); } g.restore();
      g.restore(); g.strokeStyle = INK; g.lineWidth = 3; rr(g, bx, y, bw, ph, 14); g.stroke();
      y += ph + 18; }
    // 3: land on rock to refill; lanterns; the beacon
    { const ph = 126, bx = m + 18, bw = iw - 36;
      g.save(); rr(g, bx, y, bw, ph, 14); g.clip(); g.fillStyle = '#0b0614'; g.fillRect(bx, y, bw, ph);
      light(g, bx + bw * 0.2, y + 50, 90, '255,176,32', 0.6); light(g, bx + bw * 0.82, y + ph - 40, 110, '255,120,40', 0.85);
      swatch(g, bx, y + ph - 22, bw, 22, 'R');
      hang(g, 'lantern', bx + bw * 0.2, y, y + 56, 64); hang(g, 'lanternOff', bx + bw * 0.4, y, y + 46, 54);
      pic(g, 'stand', bx + bw * 0.6, y + ph - 64, 86);
      // the beacon: a stone bowl with a fire
      { const cx = bx + bw * 0.84, by = y + ph - 22; g.fillStyle = '#5d6278'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 34, by - 30); g.lineTo(cx + 34, by - 30); g.lineTo(cx + 22, by); g.lineTo(cx - 22, by); g.closePath(); g.fill(); g.stroke();
        for (const [dx, hh, c] of [[-14, 40, HOT], [12, 46, HOT], [0, 60, '#ffd23f'], [0, 34, '#fff7c0']]) { g.fillStyle = c; g.beginPath(); g.moveTo(cx + dx - 12, by - 30); g.quadraticCurveTo(cx + dx - 10, by - 30 - hh * 0.6, cx + dx, by - 30 - hh); g.quadraticCurveTo(cx + dx + 10, by - 30 - hh * 0.6, cx + dx + 12, by - 30); g.closePath(); g.fill(); }
        sparks(g, cx, by - 80, 30, 12, 9); }
      for (let i = 0; i < 4; i++) pic(g, 'flare', bx + bw * 0.6 - 30 + i * 20, y + 26, 30, { rot: -0.2 + i * 0.13 });
      g.restore(); g.strokeStyle = INK; g.lineWidth = 3; rr(g, bx, y, bw, ph, 14); g.stroke();
      y += ph + 12;
      num(g, 3, m + 30, y + 22, FLAME);
      y += para(g, T('s3'), m + 56, y + 4, iw - 80, 25, { align: 'left' }) + 22; }
    return y; });
  // controls
  y += 14;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('ctl'), m + 18, y, iw - 36, '#d2560e'); y += 84;
    const lx = m + 100; pic(g, 'lever', lx, y + 60, 130);
    g.fillStyle = INK; for (const [dx, r] of [[1, 1], [-1, 3]]) { g.save(); g.translate(lx + dx * 70, y + 52); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 262, bx = m + 380;
    pic(g, 'btnA', ax, y + 50, 62); text(g, 'A', ax, y + 44, 30, { font: FDL, weight: 400, color: INK });
    pic(g, 'btnB', bx, y + 50, 62); text(g, 'B', bx, y + 44, 30, { font: FDL, weight: 400, color: '#fff' });
    text(g, T('jp'), ax, y - 6, 25, { max: 116 }); text(g, T('fl'), bx, y - 6, 25, { max: 116 });
    y += 130; text(g, T('mv'), lx, y, 26, { max: 200 });
    y += 22;
    for (const [k, c, bg] of [['fk', '#a83a0e', '#ffe6c8'], ['dv', '#2b4a9a', '#e0eaff']]) {
      const th = para(g, T(k), 0, 0, iw - 80, 23, { measure: true }); g.fillStyle = bg; rr(g, m + 18, y, iw - 36, th + 26, 22); g.fill();
      para(g, T(k), w / 2, y + 13, iw - 80, 23, { color: c }); y += th + 36; }
    return y + 6; });
  // the shaft: what the ground is made of
  y += 14;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('ter'), m + 18, y, iw - 36, '#4a2a6e'); y += 84;
    for (const [k, key] of [['R', 'tR'], ['L', 'tL'], ['B', 'tB'], ['W', 'tW'], ['S', 'tS'], ['A', 'tA'], ['V', 'tV'], ['C', 'tC']]) {
      swatch(g, m + 30, y - 11, 92, 22, k); text(g, T(key), m + 140, y, 23, { align: 'left', max: iw - 136 }); y += 39; }
    return y + 4; });
  // items
  y += 14;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('it'), m + 18, y, iw - 36, '#2a7ab8'); y += 82;
    const X2 = i => m + 18 + (iw - 36) * (i + 0.5) / 2;
    const cell = (i, k, ih, key, yy) => { pic(g, k, X2(i) - 82, yy, ih); text(g, T(key), X2(i) - 50, yy, 22, { align: 'left', max: (iw - 36) / 2 - 56 }); };
    cell(0, 'gem', 40, 'iG', y); cell(1, 'bigGem', 46, 'iB', y); y += 54;
    cell(0, 'heart', 40, 'iH', y); cell(1, 'pouch', 50, 'iP', y);
    return y + 40; });
  // footer: the price plate
  y = Math.max(y + 24, h - 128);
  { const gr = g.createLinearGradient(0, y - 4, 0, y + 62); gr.addColorStop(0, FLAME); gr.addColorStop(1, EMBER); g.fillStyle = gr; rr(g, m + 26, y - 4, iw - 52, 66, 14); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
  g.fillStyle = '#120a22'; rr(g, m + 40, y + 6, iw - 80, 46, 8); g.fill();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 30, { font: FD, weight: 400, color: '#ffd23f', max: iw - 110 });
  text(g, '© 2026 CALMDUST', w / 2, y + 86, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
  return y + 118 - h;
}
function cardCast0(g, w, h) {
  const m = 24, iw = w - m * 2;
  shaft(g, 0, 0, w, h, 9, { depth: 26 }); frame(g, w, h);
  text(g, T('cast'), w / 2, 84, 50, { font: FD, weight: 400, color: '#ffd23f', stroke: INK, sw: 12, max: iw - 10, glow: 'rgba(255,150,40,.8)' });
  // Flint and GLIM in a flare's light
  light(g, w / 2 - 20, 290, 250, '255,176,32', 0.6);
  pic(g, 'stand', w / 2 - 40, 296, 290, { shadow: 'rgba(0,0,0,.5)' });
  light(g, w / 2 + 130, 210, 80, '200,240,112', 0.5); pic(g, 'glim', w / 2 + 130, 210, 90);
  g.fillStyle = INK; rr(g, m + 10, 456, iw - 20, 60, 30); g.fill(); g.strokeStyle = FLAME; g.lineWidth = 3; rr(g, m + 16, 462, iw - 32, 48, 24); g.stroke();
  text(g, 'FLINT', m + 40, 487, 32, { font: FDL, weight: 400, color: '#ffd23f', align: 'left' });
  text(g, '&  GLIM', w - m - 40, 487, 28, { font: FDL, weight: 400, color: GLIMC, align: 'right' });
  let y = 532 + para(g, T('fnL'), w / 2, 532, iw - 30, 24, { color: '#fff3dc' }) + 6;
  y += para(g, T('glL'), w / 2, y, iw - 30, 21, { color: GLIMC }) + 16;
  // the creatures: a 3 × 3 grid, English name in print face, a one-line note under it
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('foe'), m + 18, y, iw - 36, '#6b2a7a'); y += 76;
    const X3 = i => m + 18 + (iw - 36) * (i + 0.5) / 3, cw = (iw - 36) / 3 - 6;
    const rows = [[['bat', 44, 'BLINKER', 'bat'], ['slug', 42, 'GLOOP', 'slug'], ['spine', 44, 'SPINE', 'spine']],
      [['moth', 50, 'WICK MOTH', 'moth'], ['spider', 62, 'DANGLER', 'spider'], ['eel', 38, 'GULPER', 'eel']],
      [['crab', 50, 'GLASSBACK', 'crab'], ['cinder', 58, 'CINDERWORM', 'cinder'], ['shade', 56, 'SHADE', 'shade']]];
    for (const row of rows) {
      let nh = 0; row.forEach(([, , , key]) => { nh = Math.max(nh, para(g, T(key), 0, 0, cw, 18, { measure: true, lh: 1.15 })); });
      row.forEach(([k, ih, nm, key], i) => { pic(g, k, X3(i), y + 30, ih); text(g, nm, X3(i), y + 72, 19, { font: FDL, weight: 400, color: '#4a2a6e', max: cw });
        para(g, T(key), X3(i), y + 86, cw, 18, { color: '#7a5a8a', lh: 1.15 }); });
      y += 94 + nh;
    }
    return y + 4; });
  // score table
  y += 16;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('sc'), m + 18, y, iw - 36, '#d2560e'); y += 90;
    const row = (k, ih, label, pts) => {
      if (k) pic(g, k, m + 58, y, ih); g.font = `400 24px ${FDL}`;
      const lw = w - m - 28 - g.measureText(pts).width - 14 - (m + 98);
      text(g, label, m + 98, y, 23, { align: 'left', max: lw });
      text(g, pts, w - m - 28, y, 24, { align: 'right', font: FDL, weight: 400, color: EMBER });
      y += 45; };
    row('slug', 30, T('cSt'), '100〜800');
    row('flare', 46, T('cBu'), '200');
    row('shade', 40, T('cBl'), '×2');
    row('gem', 34, T('cGe'), '100 / 500');
    row('lantern', 44, T('cLa'), '500');
    row('lantern', 44, T('cAl'), '+3000');
    row('pouch', 40, T('cLe'), '×200');
    return y - 12; });
  // the modes (spec §12): STORY the stages as made, NORMAL a new layout each game, DAILY the day's layout for everyone
  y += 16;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('md'), m + 18, y, iw - 36, '#2a7ab8'); y += 76;
    for (const [nm, key, bg, fg] of [['STORY', 'mS', '#ffb020', INK], ['NORMAL', 'mN', '#8fd14f', INK], ['DAILY', 'mD', '#e2361a', '#fff']]) {
      const pw = 132, px = m + 22, th = para(g, T(key), 0, 0, iw - pw - 52, 21, { measure: true, lh: 1.15 }), rh = Math.max(40, th + 12);
      g.fillStyle = bg; rr(g, px, y, pw, 40, 20); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
      text(g, nm, px + pw / 2, y + 21, 22, { font: FDL, weight: 400, color: fg, max: pw - 16 });
      para(g, T(key), px + pw + 14, y + 20 - th / 2, iw - pw - 52, 21, { align: 'left', lh: 1.15 });
      y += rh + 6;
    }
    return y - 2; });
  // the bosses at the bottom: GRIMWEB on its web, THE GLOOM swallowing the Heartlight; they grow into the room left
  y += 16; const bs = Math.max(0.6, Math.min(1.45, (h - 40 - y) / 320));
  { const kg = g.createRadialGradient(w / 2, y + 190 * bs, 10, w / 2, y + 190 * bs, 300 * bs); kg.addColorStop(0, 'rgba(120,60,180,.45)'); kg.addColorStop(1, 'rgba(120,60,180,0)'); g.fillStyle = kg; g.fillRect(14, y - 20, w - 28, h - y); }
  text(g, T('boss'), w / 2, y + 24, 30, { font: FD, weight: 400, color: '#fff', stroke: '#6b2a7a', sw: 9, max: iw });
  { g.save(); g.strokeStyle = 'rgba(232,246,255,.35)'; g.lineWidth = 1.6; const cx = m + 118, cy = y + 140 * bs, R = 110 * bs; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); } for (let r = 24; r < R; r += 22) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * 6.283; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.stroke(); } g.restore(); }
  pic(g, 'grimweb', m + 118, y + 140 * bs, 150 * bs, { shadow: 'rgba(0,0,0,.5)' });
  light(g, w - m - 110, y + 175 * bs, 130 * bs, '255,200,60', 0.35);
  pic(g, 'gloom', w - m - 110, y + 175 * bs, 200 * bs, { shadow: 'rgba(0,0,0,.6)' });
  text(g, 'GRIMWEB', m + 118, y + 250 * bs, 24, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: 6 });
  text(g, 'THE GLOOM', w - m - 110, y + 300 * bs, 24, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: 6 });
  y += 320 * bs;
  return y - h;
}

// draw a card; when a language's words run it past the bottom, draw it again with the paragraphs a size smaller
function fitted(f, name) {
  return (g, w, h) => {
    let over = 0;
    for (const k of [1, 0.95, 0.9, 0.85, 0.8]) { CAB.k = k; over = f(g, w, h); if (over <= 0) break; }
    CAB.k = 1; if (over > 0) console.warn('flare cab: the ' + name + ' card runs over', CAB.lang, Math.round(over));
  };
}
const cardHow = fitted(cardHow0, 'how'), cardCast = fitted(cardCast0, 'cast');

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  shaft(g, 0, 0, w, h, 5, { depth: h * 0.16, top: '#1a0f2e', bot: '#07040e' });
  // left: Flint diving head-first, his flare falling ahead and lighting a ledge of crystals and a bat below
  light(g, w * 0.15, h * 0.62, h * 0.75, '255,176,32', 0.55);
  crystals(g, w * 0.07, h * 0.98, h * 0.2, 3);
  pic(g, 'bat', w * 0.22, h * 0.78, h * 0.2, { rot: 0.2 });
  pic(g, 'dive', w * 0.13, h * 0.38, h * 0.68, { shadow: 'rgba(0,0,0,.5)', rot: -0.1 });
  falling(g, w * 0.15, h * 0.4, w * 0.2, h * 0.62, h * 0.24, 7);
  pic(g, 'glim', w * 0.245, h * 0.24, h * 0.22);
  // right: lanterns hanging dark down the shaft, THE GLOOM's eyes in the black below
  hang(g, 'lanternOff', w * 0.74, 0, h * 0.3, h * 0.22); hang(g, 'lantern', w * 0.79, 0, h * 0.46, h * 0.26); hang(g, 'lanternOff', w * 0.94, 0, h * 0.24, h * 0.2);
  pic(g, 'gloom', w * 0.88, h * 0.74, h * 0.8, { alpha: 0.95 });
  pic(g, 'moth', w * 0.72, h * 0.72, h * 0.18, { rot: -0.2 });
  const sz = logo(g, w * 0.48, h * 0.5, w * 0.42, h * 0.42);
  if (CAB.lang !== 'en') text(g, T('tag'), w * 0.48, h * 0.92, h * 0.06, { color: CREAM, stroke: INK, sw: h * 0.016, max: w * 0.4 });
  else text(g, 'A DIVE INTO THE DARK', w * 0.48, h * 0.92, h * 0.058, { font: FDL, weight: 400, color: CREAM, stroke: INK, sw: h * 0.016, ls: 4, max: w * 0.4 });
  void sz;
  for (const y of [0, h - h * 0.04]) { const gr = g.createLinearGradient(0, y, 0, y + h * 0.04); gr.addColorStop(0, y ? EMBER : FLAME); gr.addColorStop(1, y ? FLAME : EMBER); g.fillStyle = gr; g.fillRect(0, y, w, h * 0.04); }
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.1, 'rgba(0,0,0,0)'); v.addColorStop(0.9, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side (the cabinet's front on the right; the upper right is cut away for the screen): the whole descent in one
// tall picture. The cliff town's dark lanterns against the night at the top, then the shaft: Flint diving with a
// flare falling ahead of him and the bats and moths drawn to it, the title fitted over the middle, crystals and an
// eel's pool further down, and at the foot the lava glow where THE GLOOM holds the Heartlight
function side(g, w, h, s, safe) {
  const K = window.BBArt; if (!K) return;
  // night sky and the cliff town
  K.vgrad(g, 0, 0, w, h * 0.16, [[0, '#0d0a24'], [1, '#2a1f5a']]);
  K.stars(g, 0, 0, w, h * 0.12, 60, 4, '#fff7d8');
  { const r = rnd(2); g.fillStyle = '#140d2c'; g.beginPath(); g.moveTo(0, h * 0.16); for (let x = 0; x <= w; x += w / 10) g.lineTo(x, h * (0.1 + r() * 0.03)); g.lineTo(w, h * 0.16); g.fill();
    for (let i = 0; i < 9; i++) { const x = w * (0.05 + r() * 0.9), y = h * (0.11 + r() * 0.04), s2 = w * (0.05 + r() * 0.04); g.fillStyle = '#1e1640'; g.fillRect(x - s2 / 2, y - s2, s2, s2); g.beginPath(); g.moveTo(x - s2 * 0.62, y - s2); g.lineTo(x, y - s2 * 1.5); g.lineTo(x + s2 * 0.62, y - s2); g.fill(); g.fillStyle = '#3a2c58'; g.fillRect(x - s2 * 0.15, y - s2 * 0.7, s2 * 0.3, s2 * 0.3); } }
  // the shaft
  const top = h * 0.155;
  { const gr = g.createLinearGradient(0, top, 0, h); gr.addColorStop(0, '#120a22'); gr.addColorStop(0.7, '#07040e'); gr.addColorStop(1, '#2a0c08'); g.fillStyle = gr; g.fillRect(0, top, w, h - top); }
  wall(g, 0, top, h - top, w * 0.14, -1, 21, { wide: true }); wall(g, w, top, h - top, w * 0.14, 1, 22, { wide: true });
  // hanging lanterns near the mouth, dark but one
  hang(g, 'lanternOff', w * 0.26, top, top + w * 0.22, w * 0.13); hang(g, 'lantern', w * 0.74, top, top + w * 0.34, w * 0.15);
  // Flint diving, a flare falling ahead of him, the creatures drawn to its light
  const fy = h * 0.3;
  light(g, w * 0.48, fy + w * 0.3, w * 0.7, '255,176,32', 0.5);
  pic(g, 'dive', w * 0.42, fy, w * 0.58, { shadow: 'rgba(0,0,0,.55)', rot: -0.06 });
  pic(g, 'glim', w * 0.74, fy - w * 0.2, w * 0.2);
  falling(g, w * 0.46, fy + w * 0.14, w * 0.54, fy + w * 0.5, w * 0.2, 3);
  pic(g, 'bat', w * 0.22, fy + w * 0.52, w * 0.26, { rot: 0.3 }); pic(g, 'moth', w * 0.8, fy + w * 0.56, w * 0.22, { rot: -0.25 });
  // the title (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.53, F = K.fit(safe, w, ly - w * 0.24, ly + w * 0.24);
  K.glow(g, F.cx, ly, F.w * 0.7, 'rgba(7,4,14,.8)', 0.9);
  logo(g, F.cx - F.w * 0.06, ly, Math.min(w * 0.82, F.w * 0.72), w * 0.2);
  // deeper: a crystal ledge glowing, a pool with an eel, a dangler on its thread
  crystals(g, w * 0.22, h * 0.7, w * 0.12, 5); crystals(g, w * 0.8, h * 0.66, w * 0.09, 8, true);
  { const sx = w * 0.62; g.strokeStyle = 'rgba(232,246,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, h * 0.6); g.lineTo(sx, h * 0.68); g.stroke(); pic(g, 'spider', sx, h * 0.705, w * 0.2); }
  pic(g, 'shade', w * 0.3, h * 0.635, w * 0.16, { alpha: 0.85 });
  { const py = h * 0.78; g.save(); const gr = g.createLinearGradient(0, py, 0, py + h * 0.04); gr.addColorStop(0, 'rgba(90,200,255,.75)'); gr.addColorStop(1, 'rgba(26,90,168,.85)'); g.fillStyle = gr; g.fillRect(w * 0.1, py, w * 0.8, h * 0.04); g.strokeStyle = '#e8f6ff'; g.lineWidth = 2; g.beginPath(); for (let x = w * 0.1; x < w * 0.9; x += 16) { g.moveTo(x, py + 3); g.quadraticCurveTo(x + 4, py, x + 8, py + 3); } g.stroke(); g.restore();
    pic(g, 'eel', w * 0.46, py + h * 0.02, w * 0.3, { alpha: 0.9 }); g.fillStyle = '#2f2148'; g.fillRect(w * 0.1, py + h * 0.04, w * 0.8, h * 0.012); }
  // the foot: lava glow, embers, THE GLOOM clutching the Heartlight
  { const gr = g.createLinearGradient(0, h * 0.86, 0, h); gr.addColorStop(0, 'rgba(255,106,26,0)'); gr.addColorStop(1, 'rgba(255,106,26,.75)'); g.fillStyle = gr; g.fillRect(0, h * 0.86, w, h * 0.14); }
  pic(g, 'gloom', w * 0.5, h * 0.9, w * 0.62, { shadow: 'rgba(0,0,0,.6)' });
  pic(g, 'cinder', w * 0.18, h * 0.94, w * 0.13, { rot: -0.3 });
  { const r = rnd(6); g.fillStyle = '#fff27a'; for (let i = 0; i < 30; i++) { g.globalAlpha = 0.3 + r() * 0.6; g.beginPath(); g.arc(w * r(), h * (0.86 + r() * 0.13), 1 + r() * 2.5, 0, 7); g.fill(); } g.globalAlpha = 1; }
  { const gr = g.createLinearGradient(0, h * 0.985, 0, h); gr.addColorStop(0, FLAME); gr.addColorStop(1, EMBER); g.fillStyle = gr; g.fillRect(0, h * 0.985, w, h * 0.015); }
  K.vignette(g, w, h, 0.35);
  K.grain(g, w, h, 5000, 0.06, 7);
}
function panel(g, w, h, L) {
  // dark basalt plate, a flame strip along the front edge
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a1f3e'); gr.addColorStop(1, '#120a1e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  { const r = rnd(4); g.save(); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '200,180,255' : '0,0,0'},${0.04 + r() * 0.06})`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); } g.restore(); }
  for (const [x, y] of [[30, 30], [w - 30, 30], [30, h - 70], [w - 30, h - 70]]) { g.fillStyle = '#8a7a6a'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.stroke(); }
  { const fg = g.createLinearGradient(0, h - 44, 0, h); fg.addColorStop(0, FLAME); fg.addColorStop(1, EMBER); g.fillStyle = fg; g.fillRect(0, h - 44, w, 44); }
  const X = x => (x / L.bw + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) { g.save(); g.translate(lx, ly); g.rotate(a); g.fillStyle = a === Math.PI ? 'rgba(138,180,255,.8)' : 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(0, -112); g.lineTo(12, -94); g.lineTo(-12, -94); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 132, 30, { color: '#fff', max: 300 });
  text(g, '↓ DIVE', lx + 150, ly + 92, 22, { font: FDL, weight: 400, color: 'rgba(138,180,255,.9)' });
  const lab = (xy, s, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + dy, 30, { color: col, max: 220 }); };
  lab(L.a, 'A  ' + T('jp'), '#ffd23f'); lab(L.b, 'B  ' + T('fl'), '#ff8a5a');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  light(g, w * 0.5, h * 0.3, 260, '255,176,32', 0.25);
  logo(g, w * 0.5, h * 0.3, w * 0.2, 90);
  pic(g, 'dive', w * 0.36, h * 0.36, 150, { rot: -0.1 });
}

window.FLARE_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) { (s === 'L' ? cardHow : cardCast)(g, w, h); },
  panel,
});
})();
