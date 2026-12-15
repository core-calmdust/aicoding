/* PANCAKE TOWER — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art and
   the control panel overlay. Illustrated (cab/art.js), set in print fonts, in the player's language. app.js hands these
   to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the language changes.
   The print set is a diner menu: mint and pink checkerboard, menu cards with scalloped edges, order slips, a price
   tag, syrup running down the logo. claude/bitbox-pancake-spec.md §8. */
(function () {
'use strict';
const A = window.PANCAKE_ART;
/* ---------------- words (14 languages; the cast's names and the controls come from the game's i18n.js) ---------------- */
const TX = {
  ja: { tag: 'お皿で受けて、高く積んで、すべって運ぶ！', how: 'あそびかた', s1: '飛んでくるパンケーキの影の下へすべりこみ、お皿で受けて積み上げよう。まん中で受ければ PERFECT！', s2: '塔は高いほどかたむく。かたむいた方へすべると立て直せる。ぐらぐらしたらシロップで固めよう', s3: '注文の高さまで積んだら B でお出しする！ 焦げパンケーキとガラクタは受けずによけよう', ctl: 'そうさ', tip: 'シロップ1回でびんの半分。\nバターやシロップの差し入れで戻る', cast: 'キャラクター', pomT: 'ローラースケートのウェイトレス', pomQ: 'ご注文の塔、おまちどおさま！', bruT: 'カフェ・フラッフィーのシェフ', bruL: 'フライパンひとふりで、パンケーキを店じゅうに飛ばすクマ', cocT: 'トッピング係', cocL: 'ベリーやクリームを投げてくれるリス。バナナはすべるので要注意', barT: 'となりの焦げ菓子店の主', barQ: 'ふん、塔など崩してくれるわ！', kinT: '王さま・大のパンケーキ好き', kinQ: 'いちばん高い塔をもってまいれ！', menu: 'メニュー', kCake: 'パンケーキ', dCake: '受けて積む', kGold: '金のパンケーキ', dGold: '+5000・お客さんの機嫌が戻る', kBerry: 'ベリー', dBerry: 'トッピング +300', kBanana: 'バナナ', dBanana: '次の1枚がすべる', kCream: 'クリーム', dCream: '次の1枚がぴたっと乗る', kButter: 'バター', dButter: 'シロップが戻る', kSyrup: 'シロップびん', dSyrup: 'シロップ満タン', kBurnt: '焦げパンケーキ', dBurnt: '受けると上が落ちる', kJunk: 'ガラクタ', dJunk: '男爵が投げてくる', sc: '得点表', cat: '受ける', perf: 'まん中で受ける', top: 'トッピング', srv: 'お出しすると', layer: '1枚ごとに', extra: '注文より高い1枚ごとに', topS: 'のったトッピング1つ', perfS: 'PERFECT の1枚', sec: '残りのがまん 1秒ごとに', bNo: 'ノーミス', bPerf: 'PERFECT 率 10% ごとに', bSky: '10段以上', ext: '5万点・以後10万点ごとにハート＋1', play: '1プレイ' },
  en: { tag: 'Catch it on the plate, stack it high, skate it over!', how: 'HOW TO PLAY', s1: 'Skate under the shadow of a flying pancake and catch it on the plate to stack it. Dead centre is a PERFECT!', s2: 'The taller the tower, the more it leans. Skate the way it leans to stand it back up. Wobbly? Glue it with syrup.', s3: 'When it is as tall as the order, press B to serve! Don’t catch burnt pancakes or junk: dodge them.', ctl: 'CONTROLS', tip: 'One pour uses half the bottle.\nButter and syrup bottles refill it.', cast: 'CHARACTERS', pomT: 'Waitress on roller skates', pomQ: 'One tower, as ordered!', bruT: 'Chef of Café Fluffy', bruL: 'A bear who sends pancakes flying across the room with one flick of his pan.', cocT: 'In charge of toppings', cocL: 'A squirrel who tosses berries and cream. Bananas are slippery!', barT: 'Owner of the charcoal bakery next door', barQ: 'Hmph! I’ll knock your tower down!', kinT: 'The King, a pancake devotee', kinQ: 'Bring me the tallest tower in the land!', menu: 'ON THE MENU', kCake: 'Pancake', dCake: 'Catch and stack', kGold: 'Golden pancake', dGold: '+5000, the customer cheers up', kBerry: 'Berry', dBerry: 'Topping +300', kBanana: 'Banana', dBanana: 'The next one slides', kCream: 'Cream', dCream: 'The next one sits snug', kButter: 'Butter', dButter: 'Some syrup back', kSyrup: 'Syrup bottle', dSyrup: 'Syrup full', kBurnt: 'Burnt pancake', dBurnt: 'Knocks the top off', kJunk: 'Junk', dJunk: 'The Baron throws it', sc: 'SCORE', cat: 'Catch', perf: 'Catch dead centre', top: 'Topping', srv: 'SERVING A TOWER', layer: 'Each layer', extra: 'Each layer over the order', topS: 'Each topping on it', perfS: 'Each PERFECT layer', sec: 'Patience left, per second', bNo: 'No miss', bPerf: 'Every 10% of PERFECTs', bSky: '10 or more high', ext: 'Extra heart at 50000, then every 100000', play: '1 PLAY' },
  zh: { tag: '用盘子接住，高高叠起，滑着送过去！', how: '玩法', s1: '滑到飞来的松饼影子下面，用盘子接住叠起来。接在正中间就是 PERFECT！', s2: '塔越高越容易倾斜。朝倾斜的方向滑就能扶正。摇摇晃晃时用糖浆固定', s3: '叠到订单的高度就按 B 上菜！烤焦的松饼和破烂别去接，躲开', ctl: '操作', tip: '每次浇糖浆用掉半瓶。\n接住黄油或糖浆瓶就能补充', cast: '角色', pomT: '穿溜冰鞋的女服务员', pomQ: '您点的松饼塔来啦！', bruT: '蓬松咖啡馆的主厨', bruL: '一甩平底锅就把松饼抛满全店的熊', cocT: '负责配料', cocL: '会丢来莓果和奶油的松鼠。香蕉很滑要小心', barT: '隔壁焦炭点心店的老板', barQ: '哼，我要把你的塔推倒！', kinT: '国王，超爱松饼', kinQ: '把最高的塔给朕端来！', menu: '菜单', kCake: '松饼', dCake: '接住叠起', kGold: '金色松饼', dGold: '+5000・客人心情恢复', kBerry: '莓果', dBerry: '配料 +300', kBanana: '香蕉', dBanana: '下一片会滑', kCream: '奶油', dCream: '下一片稳稳贴住', kButter: '黄油', dButter: '恢复一些糖浆', kSyrup: '糖浆瓶', dSyrup: '糖浆加满', kBurnt: '烤焦的松饼', dBurnt: '接到会掉落上层', kJunk: '破烂', dJunk: '男爵丢来的', sc: '得分表', cat: '接住', perf: '接在正中间', top: '配料', srv: '上菜时', layer: '每一层', extra: '超出订单的每一层', topS: '上面的每个配料', perfS: '每片 PERFECT', sec: '剩余耐心 每秒', bNo: '无失误', bPerf: 'PERFECT 率每 10%', bSky: '10层以上', ext: '5万分、之后每10万分 心+1', play: '1局' },
  'zh-TW': { tag: '用盤子接住，高高疊起，滑著送過去！', how: '玩法', s1: '滑到飛來的鬆餅影子下面，用盤子接住疊起來。接在正中間就是 PERFECT！', s2: '塔越高越容易傾斜。朝傾斜的方向滑就能扶正。搖搖晃晃時用糖漿固定', s3: '疊到訂單的高度就按 B 上菜！烤焦的鬆餅和破爛別去接，躲開', ctl: '操作', tip: '每次淋糖漿用掉半瓶。\n接住奶油或糖漿瓶就能補充', cast: '角色', pomT: '穿溜冰鞋的女服務生', pomQ: '您點的鬆餅塔來囉！', bruT: '蓬鬆咖啡館的主廚', bruL: '一甩平底鍋就把鬆餅拋滿全店的熊', cocT: '負責配料', cocL: '會丟來莓果和鮮奶油的松鼠。香蕉很滑要小心', barT: '隔壁焦炭點心店的老闆', barQ: '哼，我要把你的塔推倒！', kinT: '國王，超愛鬆餅', kinQ: '把最高的塔給朕端來！', menu: '菜單', kCake: '鬆餅', dCake: '接住疊起', kGold: '金色鬆餅', dGold: '+5000・客人心情恢復', kBerry: '莓果', dBerry: '配料 +300', kBanana: '香蕉', dBanana: '下一片會滑', kCream: '鮮奶油', dCream: '下一片穩穩貼住', kButter: '奶油', dButter: '恢復一些糖漿', kSyrup: '糖漿瓶', dSyrup: '糖漿加滿', kBurnt: '烤焦的鬆餅', dBurnt: '接到會掉落上層', kJunk: '破爛', dJunk: '男爵丟來的', sc: '得分表', cat: '接住', perf: '接在正中間', top: '配料', srv: '上菜時', layer: '每一層', extra: '超出訂單的每一層', topS: '上面的每個配料', perfS: '每片 PERFECT', sec: '剩餘耐心 每秒', bNo: '無失誤', bPerf: 'PERFECT 率每 10%', bSky: '10層以上', ext: '5萬分、之後每10萬分 心+1', play: '1局' },
  ko: { tag: '접시로 받고, 높이 쌓고, 미끄러져 배달!', how: '플레이 방법', s1: '날아오는 팬케이크의 그림자 아래로 미끄러져 접시로 받아 쌓자. 한가운데로 받으면 PERFECT!', s2: '탑은 높을수록 기운다. 기운 쪽으로 미끄러지면 바로 세울 수 있다. 흔들리면 시럽으로 굳히자', s3: '주문한 높이까지 쌓으면 B로 서빙! 탄 팬케이크와 잡동사니는 받지 말고 피하자', ctl: '조작', tip: '시럽 한 번에 병의 절반.\n버터나 시럽 병을 받으면 채워진다', cast: '캐릭터', pomT: '롤러스케이트 웨이트리스', pomQ: '주문하신 탑 나왔습니다!', bruT: '카페 플러피의 셰프', bruL: '프라이팬 한 번에 팬케이크를 가게 가득 날리는 곰', cocT: '토핑 담당', cocL: '베리와 크림을 던져 주는 다람쥐. 바나나는 미끄러우니 조심', barT: '옆집 숯 과자점 주인', barQ: '흥, 탑 따위 무너뜨려 주마!', kinT: '팬케이크를 사랑하는 왕', kinQ: '가장 높은 탑을 가져오너라!', menu: '메뉴', kCake: '팬케이크', dCake: '받아서 쌓기', kGold: '황금 팬케이크', dGold: '+5000・손님 기분 회복', kBerry: '베리', dBerry: '토핑 +300', kBanana: '바나나', dBanana: '다음 한 장이 미끄러진다', kCream: '크림', dCream: '다음 한 장이 딱 붙는다', kButter: '버터', dButter: '시럽 조금 회복', kSyrup: '시럽 병', dSyrup: '시럽 가득', kBurnt: '탄 팬케이크', dBurnt: '받으면 위가 떨어진다', kJunk: '잡동사니', dJunk: '남작이 던진다', sc: '점수표', cat: '받기', perf: '한가운데로 받기', top: '토핑', srv: '서빙하면', layer: '한 장마다', extra: '주문보다 높은 한 장마다', topS: '올라간 토핑 하나', perfS: 'PERFECT 한 장', sec: '남은 인내심 1초마다', bNo: '노미스', bPerf: 'PERFECT 비율 10%마다', bSky: '10단 이상', ext: '5만 점, 이후 10만 점마다 하트 +1', play: '1플레이' },
  es: { tag: '¡Atrápalas en el plato, apílalas alto y llévalas patinando!', how: 'CÓMO JUGAR', s1: 'Patina bajo la sombra de un panqueque volador y atrápalo en el plato para apilarlo. ¡Justo en el centro es PERFECT!', s2: 'Cuanto más alta la torre, más se inclina. Patina hacia donde se inclina para enderezarla. ¿Se tambalea? Pégala con sirope.', s3: 'Cuando llegue a la altura del pedido, pulsa B para servir. No atrapes panqueques quemados ni chatarra: esquívalos.', ctl: 'CONTROLES', tip: 'Cada chorro gasta media botella.\nLa mantequilla y el sirope la rellenan.', cast: 'PERSONAJES', pomT: 'Camarera en patines', pomQ: '¡Una torre, como pidió!', bruT: 'Chef del Café Fluffy', bruL: 'Un oso que lanza panqueques por todo el local con un giro de sartén.', cocT: 'Encargada de los toppings', cocL: 'Una ardilla que lanza bayas y nata. ¡Los plátanos resbalan!', barT: 'Dueño de la pastelería carbonizada de al lado', barQ: '¡Bah! ¡Derribaré tu torre!', kinT: 'El Rey, fanático de los panqueques', kinQ: '¡Traedme la torre más alta del reino!', menu: 'EN EL MENÚ', kCake: 'Panqueque', dCake: 'Atrapa y apila', kGold: 'Panqueque dorado', dGold: '+5000, el cliente se alegra', kBerry: 'Baya', dBerry: 'Topping +300', kBanana: 'Plátano', dBanana: 'El siguiente resbala', kCream: 'Nata', dCream: 'El siguiente encaja', kButter: 'Mantequilla', dButter: 'Algo de sirope', kSyrup: 'Botella de sirope', dSyrup: 'Sirope lleno', kBurnt: 'Panqueque quemado', dBurnt: 'Tira la parte de arriba', kJunk: 'Chatarra', dJunk: 'La lanza el Barón', sc: 'PUNTOS', cat: 'Atrapar', perf: 'Atrapar en el centro', top: 'Topping', srv: 'AL SERVIR', layer: 'Cada capa', extra: 'Cada capa de más', topS: 'Cada topping', perfS: 'Cada capa PERFECT', sec: 'Paciencia restante, por segundo', bNo: 'Sin fallos', bPerf: 'Cada 10% de PERFECT', bSky: '10 o más de alto', ext: 'Corazón extra a 50000 y cada 100000', play: '1 PARTIDA' },
  fr: { tag: 'Attrape-les sur l’assiette, empile-les haut, file en patins !', how: 'COMMENT JOUER', s1: 'Glisse sous l’ombre d’une crêpe volante et attrape-la sur l’assiette pour l’empiler. Pile au centre : PERFECT !', s2: 'Plus la tour est haute, plus elle penche. Patine du côté où elle penche pour la redresser. Elle vacille ? Colle-la au sirop.', s3: 'Quand elle atteint la hauteur commandée, appuie sur B pour servir ! N’attrape pas les crêpes brûlées ni la ferraille : esquive-les.', ctl: 'COMMANDES', tip: 'Chaque nappage vide la moitié du flacon.\nLe beurre et le sirop le remplissent.', cast: 'PERSONNAGES', pomT: 'Serveuse en patins à roulettes', pomQ: 'Une tour, comme commandé !', bruT: 'Chef du Café Fluffy', bruL: 'Un ours qui fait voler les crêpes à travers la salle d’un coup de poêle.', cocT: 'Chargée des garnitures', cocL: 'Un écureuil qui lance baies et crème. Les bananes glissent !', barT: 'Patron de la pâtisserie carbonisée d’à côté', barQ: 'Peuh ! Je vais faire tomber ta tour !', kinT: 'Le Roi, fou de crêpes', kinQ: 'Qu’on m’apporte la plus haute tour du royaume !', menu: 'AU MENU', kCake: 'Crêpe', dCake: 'Attrape et empile', kGold: 'Crêpe dorée', dGold: '+5000, le client se déride', kBerry: 'Baie', dBerry: 'Garniture +300', kBanana: 'Banane', dBanana: 'La suivante glisse', kCream: 'Crème', dCream: 'La suivante tient bien', kButter: 'Beurre', dButter: 'Un peu de sirop', kSyrup: 'Flacon de sirop', dSyrup: 'Sirop plein', kBurnt: 'Crêpe brûlée', dBurnt: 'Fait tomber le haut', kJunk: 'Ferraille', dJunk: 'Lancée par le Baron', sc: 'POINTS', cat: 'Attraper', perf: 'Attraper pile au centre', top: 'Garniture', srv: 'EN SERVANT', layer: 'Chaque étage', extra: 'Chaque étage en plus', topS: 'Chaque garniture', perfS: 'Chaque étage PERFECT', sec: 'Patience restante, par seconde', bNo: 'Sans faute', bPerf: 'Chaque 10 % de PERFECT', bSky: '10 étages ou plus', ext: 'Cœur en plus à 50000 puis tous les 100000', play: '1 PARTIE' },
  pt: { tag: 'Pegue no prato, empilhe bem alto, leve patinando!', how: 'COMO JOGAR', s1: 'Patine sob a sombra da panqueca voadora e pegue-a no prato para empilhar. Bem no centro é PERFECT!', s2: 'Quanto mais alta a torre, mais ela inclina. Patine para o lado que ela inclina para endireitá-la. Bambeando? Cole com calda.', s3: 'Quando chegar à altura do pedido, aperte B para servir! Não pegue panquecas queimadas nem tralha: desvie.', ctl: 'CONTROLES', tip: 'Cada despejo gasta meia garrafa.\nManteiga e garrafas de calda repõem.', cast: 'PERSONAGENS', pomT: 'Garçonete de patins', pomQ: 'Uma torre, como pedido!', bruT: 'Chef do Café Fluffy', bruL: 'Um urso que faz panquecas voarem pelo salão com um giro da frigideira.', cocT: 'Cuida das coberturas', cocL: 'Um esquilo que joga frutas e creme. Bananas escorregam!', barT: 'Dono da confeitaria carbonizada ao lado', barQ: 'Hmpf! Vou derrubar sua torre!', kinT: 'O Rei, louco por panquecas', kinQ: 'Tragam-me a torre mais alta do reino!', menu: 'NO CARDÁPIO', kCake: 'Panqueca', dCake: 'Pegue e empilhe', kGold: 'Panqueca dourada', dGold: '+5000, o cliente se anima', kBerry: 'Fruta vermelha', dBerry: 'Cobertura +300', kBanana: 'Banana', dBanana: 'A próxima escorrega', kCream: 'Creme', dCream: 'A próxima gruda', kButter: 'Manteiga', dButter: 'Um pouco de calda', kSyrup: 'Garrafa de calda', dSyrup: 'Calda cheia', kBurnt: 'Panqueca queimada', dBurnt: 'Derruba o topo', kJunk: 'Tralha', dJunk: 'O Barão joga', sc: 'PONTOS', cat: 'Pegar', perf: 'Pegar bem no centro', top: 'Cobertura', srv: 'AO SERVIR', layer: 'Cada camada', extra: 'Cada camada a mais', topS: 'Cada cobertura', perfS: 'Cada camada PERFECT', sec: 'Paciência restante, por segundo', bNo: 'Sem erros', bPerf: 'Cada 10% de PERFECT', bSky: '10 ou mais de altura', ext: 'Coração extra em 50000 e a cada 100000', play: '1 JOGO' },
  de: { tag: 'Auffangen, hoch stapeln, hinrollen!', how: 'SPIELANLEITUNG', s1: 'Roll unter den Schatten eines fliegenden Pfannkuchens und fang ihn mit dem Teller, um ihn zu stapeln. Genau mittig ist PERFECT!', s2: 'Je höher der Turm, desto mehr neigt er sich. Roll in die Richtung, in die er kippt, um ihn aufzurichten. Wackelt er? Kleb ihn mit Sirup.', s3: 'Ist er so hoch wie die Bestellung, drück B zum Servieren! Verbrannte Pfannkuchen und Schrott nicht fangen: ausweichen.', ctl: 'STEUERUNG', tip: 'Ein Guss kostet die halbe Flasche.\nButter und Sirupflaschen füllen auf.', cast: 'FIGUREN', pomT: 'Kellnerin auf Rollschuhen', pomQ: 'Ein Turm, wie bestellt!', bruT: 'Koch im Café Fluffy', bruL: 'Ein Bär, der mit einem Pfannenschwung Pfannkuchen durchs Lokal fliegen lässt.', cocT: 'Zuständig für Toppings', cocL: 'Ein Eichhörnchen, das Beeren und Sahne wirft. Bananen sind rutschig!', barT: 'Besitzer der verkohlten Konditorei nebenan', barQ: 'Pah! Ich werfe deinen Turm um!', kinT: 'Der König, ein Pfannkuchen-Fan', kinQ: 'Bringt mir den höchsten Turm im Land!', menu: 'AUF DER KARTE', kCake: 'Pfannkuchen', dCake: 'Fangen und stapeln', kGold: 'Goldpfannkuchen', dGold: '+5000, der Gast strahlt', kBerry: 'Beere', dBerry: 'Topping +300', kBanana: 'Banane', dBanana: 'Der nächste rutscht', kCream: 'Sahne', dCream: 'Der nächste sitzt fest', kButter: 'Butter', dButter: 'Etwas Sirup zurück', kSyrup: 'Sirupflasche', dSyrup: 'Sirup voll', kBurnt: 'Verbrannter Pfannkuchen', dBurnt: 'Wirft die Spitze ab', kJunk: 'Schrott', dJunk: 'Wirft der Baron', sc: 'PUNKTE', cat: 'Fangen', perf: 'Genau mittig fangen', top: 'Topping', srv: 'BEIM SERVIEREN', layer: 'Jede Lage', extra: 'Jede Lage über der Bestellung', topS: 'Jedes Topping darauf', perfS: 'Jede PERFECT-Lage', sec: 'Restgeduld, pro Sekunde', bNo: 'Fehlerfrei', bPerf: 'Je 10 % PERFECT', bSky: '10 oder höher', ext: 'Extraherz bei 50000, dann alle 100000', play: '1 SPIEL' },
  ru: { tag: 'Лови на тарелку, складывай повыше, вези на роликах!', how: 'КАК ИГРАТЬ', s1: 'Подъезжай под тень летящего блина и лови его тарелкой, чтобы сложить башню. Точно в центр — PERFECT!', s2: 'Чем выше башня, тем сильнее она кренится. Катись в сторону крена, чтобы её выпрямить. Шатается? Склей сиропом.', s3: 'Когда башня достигнет высоты заказа, жми B, чтобы подать! Горелые блины и хлам не лови — уворачивайся.', ctl: 'УПРАВЛЕНИЕ', tip: 'Одна порция — полбутылки.\nМасло и бутылки сиропа пополняют её.', cast: 'ПЕРСОНАЖИ', pomT: 'Официантка на роликах', pomQ: 'Ваша башня, как заказывали!', bruT: 'Шеф кафе «Пушистик»', bruL: 'Медведь, который одним взмахом сковороды отправляет блины через весь зал.', cocT: 'Отвечает за топпинги', cocL: 'Белка, бросающая ягоды и сливки. Бананы скользкие!', barT: 'Хозяин горелой кондитерской по соседству', barQ: 'Хм! Я обрушу твою башню!', kinT: 'Король, обожатель блинов', kinQ: 'Подать мне самую высокую башню в королевстве!', menu: 'В МЕНЮ', kCake: 'Блин', dCake: 'Лови и складывай', kGold: 'Золотой блин', dGold: '+5000, гость доволен', kBerry: 'Ягода', dBerry: 'Топпинг +300', kBanana: 'Банан', dBanana: 'Следующий скользит', kCream: 'Сливки', dCream: 'Следующий ляжет ровно', kButter: 'Масло', dButter: 'Немного сиропа', kSyrup: 'Бутылка сиропа', dSyrup: 'Сироп полон', kBurnt: 'Горелый блин', dBurnt: 'Сбивает верх', kJunk: 'Хлам', dJunk: 'Бросает Барон', sc: 'ОЧКИ', cat: 'Поймать', perf: 'Поймать в центр', top: 'Топпинг', srv: 'ПРИ ПОДАЧЕ', layer: 'Каждый слой', extra: 'Каждый слой сверх заказа', topS: 'Каждый топпинг', perfS: 'Каждый слой PERFECT', sec: 'Оставшееся терпение, за секунду', bNo: 'Без промахов', bPerf: 'Каждые 10% PERFECT', bSky: '10 слоёв и выше', ext: 'Сердце при 50000, затем каждые 100000', play: '1 ИГРА' },
  tr: { tag: 'Tabakla yakala, yükseğe diz, patenle götür!', how: 'NASIL OYNANIR', s1: 'Uçan krepin gölgesinin altına kay ve tabakla yakalayıp üst üste diz. Tam ortadan yakalarsan PERFECT!', s2: 'Kule yükseldikçe daha çok eğilir. Eğildiği yöne kayarak doğrult. Sallanıyor mu? Şurupla yapıştır.', s3: 'Sipariş yüksekliğine gelince B ile servis et! Yanık krepleri ve hurdaları yakalama: kaç.', ctl: 'KONTROLLER', tip: 'Her döküş şişenin yarısı.\nTereyağı ve şurup şişeleri doldurur.', cast: 'KARAKTERLER', pomT: 'Patenli garson', pomQ: 'Siparişiniz, bir kule!', bruT: 'Café Fluffy’nin şefi', bruL: 'Tavasını bir savurup krepleri salonun öbür ucuna uçuran ayı.', cocT: 'Süslemelerden sorumlu', cocL: 'Böğürtlen ve krema atan sincap. Muzlar kaygandır!', barT: 'Yandaki kömür pastanesinin sahibi', barQ: 'Hıh! Kuleni yıkacağım!', kinT: 'Kral, krep hayranı', kinQ: 'Bana diyarın en yüksek kulesini getirin!', menu: 'MENÜDE', kCake: 'Krep', dCake: 'Yakala ve diz', kGold: 'Altın krep', dGold: '+5000, müşteri neşelenir', kBerry: 'Böğürtlen', dBerry: 'Süsleme +300', kBanana: 'Muz', dBanana: 'Sonraki kayar', kCream: 'Krema', dCream: 'Sonraki tam oturur', kButter: 'Tereyağı', dButter: 'Biraz şurup', kSyrup: 'Şurup şişesi', dSyrup: 'Şurup dolu', kBurnt: 'Yanık krep', dBurnt: 'Tepeyi düşürür', kJunk: 'Hurda', dJunk: 'Baron atar', sc: 'PUANLAR', cat: 'Yakala', perf: 'Tam ortadan yakala', top: 'Süsleme', srv: 'SERVİS EDİNCE', layer: 'Her kat', extra: 'Siparişten fazla her kat', topS: 'Üstteki her süsleme', perfS: 'Her PERFECT kat', sec: 'Kalan sabır, saniye başına', bNo: 'Hatasız', bPerf: 'Her %10 PERFECT', bSky: '10 kat ve üstü', ext: '50000’de, sonra her 100000’de +1 kalp', play: '1 OYUN' },
  id: { tag: 'Tangkap di piring, tumpuk tinggi, antar sambil meluncur!', how: 'CARA MAIN', s1: 'Meluncur ke bawah bayangan panekuk yang terbang dan tangkap dengan piring untuk menumpuknya. Tepat di tengah: PERFECT!', s2: 'Makin tinggi menara, makin miring. Meluncur ke arah miringnya untuk menegakkannya. Goyah? Rekatkan dengan sirup.', s3: 'Kalau sudah setinggi pesanan, tekan B untuk menyajikan! Jangan tangkap panekuk gosong atau rongsokan: hindari.', ctl: 'KONTROL', tip: 'Sekali tuang memakai setengah botol.\nMentega dan botol sirup mengisinya.', cast: 'KARAKTER', pomT: 'Pelayan bersepatu roda', pomQ: 'Satu menara, sesuai pesanan!', bruT: 'Koki Café Fluffy', bruL: 'Beruang yang menerbangkan panekuk ke seluruh ruangan dengan sekali ayun wajan.', cocT: 'Urusan topping', cocL: 'Tupai yang melempar beri dan krim. Pisang itu licin!', barT: 'Pemilik toko kue gosong di sebelah', barQ: 'Hmph! Akan kurobohkan menaramu!', kinT: 'Raja, penggemar panekuk', kinQ: 'Bawakan aku menara tertinggi di negeri ini!', menu: 'DI MENU', kCake: 'Panekuk', dCake: 'Tangkap dan tumpuk', kGold: 'Panekuk emas', dGold: '+5000, tamu senang lagi', kBerry: 'Beri', dBerry: 'Topping +300', kBanana: 'Pisang', dBanana: 'Berikutnya meluncur', kCream: 'Krim', dCream: 'Berikutnya menempel pas', kButter: 'Mentega', dButter: 'Sirup bertambah', kSyrup: 'Botol sirup', dSyrup: 'Sirup penuh', kBurnt: 'Panekuk gosong', dBurnt: 'Menjatuhkan bagian atas', kJunk: 'Rongsokan', dJunk: 'Dilempar sang Baron', sc: 'SKOR', cat: 'Tangkap', perf: 'Tangkap tepat di tengah', top: 'Topping', srv: 'SAAT MENYAJIKAN', layer: 'Tiap lapis', extra: 'Tiap lapis lebih dari pesanan', topS: 'Tiap topping di atasnya', perfS: 'Tiap lapis PERFECT', sec: 'Sisa kesabaran, per detik', bNo: 'Tanpa gagal', bPerf: 'Tiap 10% PERFECT', bSky: 'Setinggi 10 atau lebih', ext: 'Hati tambahan di 50000, lalu tiap 100000', play: '1 MAIN' },
  hi: { tag: 'प्लेट पर पकड़ो, ऊँचा जमाओ, स्केट करके पहुँचाओ!', how: 'कैसे खेलें', s1: 'उड़ते पैनकेक की परछाईं के नीचे स्केट करो और प्लेट पर पकड़कर जमाओ। ठीक बीच में पकड़ो तो PERFECT!', s2: 'मीनार जितनी ऊँची, उतनी झुकती है। जिधर झुके उधर स्केट करो, सीधी हो जाएगी। डगमगाए तो सिरप से चिपका दो।', s3: 'ऑर्डर जितनी ऊँची हो जाए तो B दबाकर परोसो! जले पैनकेक और कबाड़ मत पकड़ो: बचो।', ctl: 'नियंत्रण', tip: 'हर बार आधी बोतल सिरप लगता है।\nमक्खन और सिरप की बोतल से भरता है।', cast: 'किरदार', pomT: 'रोलर स्केट वाली वेट्रेस', pomQ: 'आपकी मीनार, ऑर्डर के मुताबिक़!', bruT: 'कैफ़े फ़्लफ़ी के शेफ़', bruL: 'एक भालू जो कड़ाही के एक झटके से पैनकेक पूरे कमरे में उछाल देता है।', cocT: 'टॉपिंग की ज़िम्मेदार', cocL: 'बेरी और क्रीम फेंकने वाली गिलहरी। केले फिसलते हैं!', barT: 'बगल की जली मिठाई की दुकान का मालिक', barQ: 'हुँह! तुम्हारी मीनार गिरा दूँगा!', kinT: 'राजा, पैनकेक के दीवाने', kinQ: 'राज्य की सबसे ऊँची मीनार लाओ!', menu: 'मेन्यू में', kCake: 'पैनकेक', dCake: 'पकड़ो और जमाओ', kGold: 'सुनहरा पैनकेक', dGold: '+5000, ग्राहक ख़ुश', kBerry: 'बेरी', dBerry: 'टॉपिंग +300', kBanana: 'केला', dBanana: 'अगला फिसलता है', kCream: 'क्रीम', dCream: 'अगला ठीक बैठता है', kButter: 'मक्खन', dButter: 'थोड़ा सिरप वापस', kSyrup: 'सिरप की बोतल', dSyrup: 'सिरप पूरा', kBurnt: 'जला पैनकेक', dBurnt: 'ऊपर का गिरा देता है', kJunk: 'कबाड़', dJunk: 'बैरन फेंकता है', sc: 'अंक', cat: 'पकड़ना', perf: 'ठीक बीच में पकड़ना', top: 'टॉपिंग', srv: 'परोसने पर', layer: 'हर परत', extra: 'ऑर्डर से ज़्यादा हर परत', topS: 'ऊपर की हर टॉपिंग', perfS: 'हर PERFECT परत', sec: 'बचा सब्र, हर सेकंड', bNo: 'बिना चूक', bPerf: 'हर 10% PERFECT', bSky: '10 या ज़्यादा ऊँची', ext: '50000 पर, फिर हर 100000 पर एक दिल', play: '1 खेल' },
  ar: { tag: 'التقطها بالطبق، كدّسها عاليًا، وانزلق بها إلى الزبون!', how: 'طريقة اللعب', s1: 'انزلق تحت ظل الفطيرة الطائرة والتقطها بالطبق لتكدّسها. في المنتصف تمامًا: PERFECT!', s2: 'كلما علا البرج مال أكثر. انزلق نحو جهة الميل لتعدله. يتمايل؟ ثبّته بالشراب.', s3: 'حين يبلغ ارتفاع الطلب اضغط B للتقديم! لا تلتقط الفطائر المحروقة ولا الخردة: تفادَها.', ctl: 'التحكم', tip: 'كل سكبة تستهلك نصف الزجاجة.\nالزبدة وزجاجات الشراب تعيد ملأها.', cast: 'الشخصيات', pomT: 'نادلة على زلاجات', pomQ: 'برج كما طلبتم!', bruT: 'طاهي مقهى فلافي', bruL: 'دبّ يطيّر الفطائر عبر المقهى بهزة واحدة من مقلاته.', cocT: 'مسؤولة الإضافات', cocL: 'سنجاب يرمي التوت والقشدة. الموز زلق!', barT: 'صاحب مخبز الفحم المجاور', barQ: 'هه! سأُسقط برجك!', kinT: 'الملك، عاشق الفطائر', kinQ: 'أحضروا لي أعلى برج في المملكة!', menu: 'في القائمة', kCake: 'فطيرة', dCake: 'التقط وكدّس', kGold: 'فطيرة ذهبية', dGold: '+5000، يسعد الزبون', kBerry: 'توت', dBerry: 'إضافة +300', kBanana: 'موز', dBanana: 'التالية تنزلق', kCream: 'قشدة', dCream: 'التالية تثبت', kButter: 'زبدة', dButter: 'بعض الشراب', kSyrup: 'زجاجة شراب', dSyrup: 'شراب ممتلئ', kBurnt: 'فطيرة محروقة', dBurnt: 'تُسقط الأعلى', kJunk: 'خردة', dJunk: 'يرميها البارون', sc: 'النقاط', cat: 'التقاط', perf: 'التقاط في المنتصف', top: 'إضافة', srv: 'عند التقديم', layer: 'كل طبقة', extra: 'كل طبقة فوق الطلب', topS: 'كل إضافة عليه', perfS: 'كل طبقة PERFECT', sec: 'الصبر المتبقي، لكل ثانية', bNo: 'بلا أخطاء', bPerf: 'كل 10% من PERFECT', bSky: '10 طبقات أو أكثر', ext: 'قلب إضافي عند 50000 ثم كل 100000', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … pancake); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'PT Dela', " + SYS, FB = "'PT Round', " + SYS;
const FDL = "'PT Dela', sans-serif";   // the logo, the item names in Latin and the numbers: always the print face
const fontFix = f => own() || f === FDL ? f : SYS;
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];
const N = k => { const I = window.PancakeI18n || {}; return (I[CAB.lang] && I[CAB.lang][k]) || (I.en && I.en[k]) || k; };
const CJK = () => /^(ja|zh|zh-TW)$/.test(CAB.lang);
const quote = s => (CJK() ? '「' + s + '」' : '“' + s + '”');

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['PT Dela', 'cabfont-dela.woff2', '400'], ['PT Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { pom: A.pom(), pomW: A.pom({ wave: 1 }), pomE: A.pom({ empty: 1 }), bruno: A.bruno(), brunoF: A.bruno({ flip: 1 }), coco: A.coco(), cocoT: A.coco({ throw: 1 }), baron: A.baron(), baronL: A.baron({ laugh: 1 }), king: A.king(), kingC: A.king({ cheer: 1 }), cake: A.cake(), choco: A.cake('choco'), gold: A.cake('golden'), burnt: A.cake('burnt'), stack: A.stack(6), stackT: A.stack(10, { cream: 1, berry: 1 }), berry: A.berry(), banana: A.banana(), cream: A.cream(), butter: A.butter(), syrup: A.syrup(), boot: A.boot(), fish: A.fish(), can: A.can(), skate: A.skate(), cherry: A.cherry(), lever: A.lever(), btnA: A.button('#ff5a8a', '#b02a5a'), btnB: A.button('#2fd8b8', '#1a8a78') };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#2a1620', PINK = '#ff6aa8', PINKD = '#c8306e', MINT = '#2fc8b0', MINTD = '#1a8a78', CREAM = '#fff6e6', SYR = '#c8661a', GOLD = '#ffd23f';
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const K = () => window.BBArt || { stars() {}, glow() {}, rays() {}, vignette() {}, grain() {}, tint() {}, twinkle() {} };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.06; g.shadowOffsetY = h * 0.03; }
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
  const cjk = CJK() && /[　-鿿]/.test(s), lines = [];
  for (const part of s.split('\n')) {
    const units = cjk ? (part.match(/[A-Za-z0-9!?.,'’%+\-]+|./gu) || []) : part.split(/( +)/); let cur = '';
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
// the café floor: a mint and cream checkerboard in perspective (a vanishing point at (vx, vy), rows from y0 to y1)
function floor(g, x, y0, w, y1, vx, n, cols = [MINT, CREAM]) {
  const h = y1 - y0, rows = 9;
  g.save(); g.beginPath(); g.rect(x, y0, w, h); g.clip();
  for (let r = 0; r < rows; r++) {
    const t0 = Math.pow(r / rows, 1.7), t1 = Math.pow((r + 1) / rows, 1.7), ya = y0 + h * t0, yb = y0 + h * t1;
    for (let c = -n; c < n; c++) {
      const sx = k => (yy) => vx + (x + w * (c + k + n) / (2 * n) * 2 - w / 2 - vx) * (0.3 + 1.7 * (yy - y0) / h);
      g.fillStyle = (r + c) & 1 ? cols[0] : cols[1];
      g.beginPath(); g.moveTo(sx(0)(ya), ya); g.lineTo(sx(1)(ya), ya); g.lineTo(sx(1)(yb), yb); g.lineTo(sx(0)(yb), yb); g.closePath(); g.fill();
    }
  }
  const sh = g.createLinearGradient(0, y0, 0, y1); sh.addColorStop(0, 'rgba(40,10,30,.35)'); sh.addColorStop(0.5, 'rgba(40,10,30,0)'); g.fillStyle = sh; g.fillRect(x, y0, w, h);
  g.restore();
}
// a flat checker band
function checker(g, x, y, w, h, s, a = MINT, b = CREAM) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let yy = 0; yy * s < h; yy++) for (let xx = 0; xx * s < w; xx++) { g.fillStyle = (xx + yy) & 1 ? a : b; g.fillRect(x + xx * s, y + yy * s, s, s); } g.restore(); }
// candy stripes (the café's awning)
function stripes(g, x, y, w, h, s, a = PINK, b = CREAM) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i * s < w + s; i++) { g.fillStyle = i & 1 ? a : b; g.fillRect(x + i * s, y, s, h); } g.restore(); }
// an awning edge: stripes ending in scallops
function awning(g, x, y, w, h, n) {
  const s = w / n; g.save();
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h); for (let i = n - 1; i >= 0; i--) g.arc(x + (i + 0.5) * s, y + h, s / 2, 0, Math.PI); g.closePath();
  g.fillStyle = INK; g.save(); g.translate(0, 4); g.fill(); g.restore(); g.clip(); stripes(g, x, y, w, h + s, s, PINK, CREAM);
  const sh = g.createLinearGradient(0, y, 0, y + h + s / 2); sh.addColorStop(0, 'rgba(255,255,255,.25)'); sh.addColorStop(1, 'rgba(120,20,60,.25)'); g.fillStyle = sh; g.fillRect(x, y, w, h + s); g.restore();
}
// syrup running over an edge at y, from x0 to x1
function drips(g, x0, x1, y, s, seed) {
  const R = rnd(seed); g.save();
  const gr = g.createLinearGradient(0, y - s, 0, y + s * 4); gr.addColorStop(0, '#e8922c'); gr.addColorStop(1, '#8a3a0a'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(x0, y - s * 0.6);
  for (let x = x0; x < x1;) { const w = s * (1 + R() * 1.6), d = R() < 0.6 ? s * (1 + R() * 3) : s * 0.4; g.lineTo(x, y); g.quadraticCurveTo(x + w * 0.1, y + d, x + w / 2, y + d); g.quadraticCurveTo(x + w * 0.9, y + d, x + w, y); x += w; }
  g.lineTo(x1, y - s * 0.6); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(2, s * 0.18); g.stroke();
  g.strokeStyle = 'rgba(255,220,150,.6)'; g.lineWidth = s * 0.25; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 + s, y - s * 0.2); g.lineTo(x0 + s * 4, y - s * 0.2); g.stroke();
  g.restore();
}
// a menu card: cream paper, a scalloped pink border, a faint checker in the corners
function card(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(40,0,20,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = PINK; rr(g, x, y, w, h, 18); g.fill(); g.restore();
  g.fillStyle = INK; rr(g, x, y, w, h, 18); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  g.fillStyle = CREAM; rr(g, x + 10, y + 10, w - 20, h - 20, 12); g.fill();
  g.strokeStyle = PINKD; g.lineWidth = 2; g.setLineDash([2, 6]); g.lineCap = 'round'; rr(g, x + 17, y + 17, w - 34, h - 34, 8); g.stroke(); g.setLineDash([]);
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(220,170,130,.15)'); g.fillStyle = gr; rr(g, x + 10, y + 10, w - 20, h - 20, 12); g.fill();
}
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); card(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
// a heading: a ribbon in two colours with a cherry at either end
function heading(g, s, x, y, w, col) {
  const h = 56; g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, 14); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; rr(g, x, y, w, h, 11); g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)'; rr(g, x + 4, y + 4, w - 8, h * 0.36, 8); g.fill();
  pic(g, 'cherry', x + 26, y + h / 2 - 2, 40); pic(g, 'cherry', x + w - 26, y + h / 2 - 2, 40, { flip: true });
  text(g, s, x + w / 2, y + h / 2 + 2, 32, { font: FD, weight: 400, color: '#fff', max: w - 100, stroke: 'rgba(0,0,0,.28)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };
// the café interior behind a scene: pink wallpaper with polka dots, a mint wainscot, a window with the sun
function cafe(g, x, y, w, h, seed) {
  const wall = y + h * 0.62;
  g.fillStyle = '#ffc4dc'; g.fillRect(x, y, w, wall - y);
  g.fillStyle = 'rgba(255,255,255,.55)'; for (let r = 0; r * 26 < wall - y; r++) for (let c = 0; c * 26 < w + 26; c++) { g.beginPath(); g.arc(x + c * 26 + (r & 1) * 13, y + 12 + r * 26, 3.5, 0, 7); g.fill(); }
  g.fillStyle = MINT; g.fillRect(x, wall - h * 0.16, w, h * 0.16); g.fillStyle = MINTD; for (let i = 0; i * 34 < w; i++) g.fillRect(x + i * 34, wall - h * 0.16, 3, h * 0.16); g.fillStyle = '#fff6e6'; g.fillRect(x, wall - h * 0.17, w, 5);
  floor(g, x, wall, w, y + h, x + w / 2, 7 + (seed & 1));
}

// The logo as printed: PANCAKE in golden-brown batter letters with a dark rim, bouncing a little, TOWER under it in
// strawberry pink, syrup running off the bottom of TOWER, a pat of butter on the P and a strawberry on the R
function logo(g, cx, cy, maxW, size) {
  let sz = size;
  const meas = () => { g.font = `400 ${sz}px ${FDL}`; return g.measureText('PANCAKE').width * 1.08; };
  while (meas() > maxW * 0.94 && sz > 10) sz -= 1;
  const tsz = sz * 0.9, yP = cy - sz * 0.42, yT = cy + sz * 0.52, W = meas();
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const word = (s, y, fs, fill, rim, bounce, wobble) => {
    g.font = `400 ${fs}px ${FDL}`;
    const ch = Array.from(s), ws = ch.map(c => g.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0);
    let x = cx - tot / 2;
    ch.forEach((c, i) => {
      const dy = Math.sin(i * 1.3 + bounce) * fs * 0.06, rot = Math.sin(i * 2.1 + wobble) * 0.06, xx = x + ws[i] / 2;
      g.save(); g.translate(xx, y + dy); g.rotate(rot);
      g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = fs * 0.3; g.strokeText(c, fs * 0.04, fs * 0.09); g.fillText(c, fs * 0.04, fs * 0.09);
      g.lineWidth = fs * 0.26; g.strokeText(c, 0, 0);
      g.strokeStyle = rim; g.lineWidth = fs * 0.12; g.strokeText(c, 0, 0);
      const gr = g.createLinearGradient(0, -fs * 0.45, 0, fs * 0.45); fill.forEach((col, k) => gr.addColorStop(k / (fill.length - 1), col)); g.fillStyle = gr; g.fillText(c, 0, 0);
      g.save(); g.beginPath(); g.rect(-fs, -fs * 0.5, fs * 2, fs * 0.28); g.clip(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillText(c, 0, 0); g.restore();
      g.restore(); x += ws[i];
    });
    return tot;
  };
  const wT = (() => { g.font = `400 ${tsz}px ${FDL}`; return g.measureText('TOWER').width; })();
  // syrup over the bottom of TOWER
  word('PANCAKE', yP, sz, ['#ffe9a0', '#f2b25a', '#c87a2a'], '#ffd88a', 0.4, 0.3);
  word('TOWER', yT, tsz, ['#fff0f6', '#ff8ac0', '#d8306e'], '#ffc4dc', 1.7, 1.1);
  drips(g, cx - wT * 0.48, cx + wT * 0.48, yT + tsz * 0.42, tsz * 0.09, 5);
  // butter on the P, a strawberry on top of the R
  pic(g, 'butter', cx - W * 0.44, yP - sz * 0.55, sz * 0.36, { rot: -0.15 });
  pic(g, 'berry', cx + wT * 0.46, yT - tsz * 0.62, tsz * 0.4, { rot: 0.2 });
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  // the café: wallpaper, the awning, the floor; Pom skating with her tower, a pancake flying in from Bruno
  g.fillStyle = '#3a1628'; g.fillRect(0, 0, w, h);
  g.save(); g.beginPath(); g.rect(14, 14, w - 28, 600); g.clip();
  cafe(g, 14, 14, w - 28, 600, 3);
  K().rays(g, w / 2, 120, 22, 520, 'rgba(255,255,255,.08)');
  awning(g, 0, 14, w, 40, 10);
  logo(g, w / 2, 150, iw, 96);
  text(g, 'STACK IT HIGH!', w / 2, 268, 24, { font: FDL, weight: 400, color: '#fff', stroke: PINKD, sw: 7, ls: 3, max: iw - 20 });
  pic(g, 'cake', w * 0.78, 330, 46, { rot: 0.25 }); pic(g, 'berry', w * 0.2, 340, 38, { rot: -0.2 });
  g.fillStyle = 'rgba(40,10,30,.3)'; g.beginPath(); g.ellipse(w / 2, 596, 70, 12, 0, 0, 7); g.fill();
  pic(g, 'pomW', w / 2, 466, 270, { shadow: 'rgba(40,0,20,.4)' });
  g.restore();
  // the catch line on an order ribbon
  let y = 600;
  g.fillStyle = INK; rr(g, m - 8, y - 4, iw + 16, 78, 14); g.fill();
  stripes(g, m - 4, y, iw + 8, 70, 16, MINT, '#e6fff8'); g.fillStyle = CREAM; rr(g, m + 6, y + 8, iw - 12, 54, 8); g.fill();
  { const th = para(g, T('tag'), 0, 0, iw - 40, 24, { measure: true, lh: 1.15 }); para(g, T('tag'), w / 2, y + 35 - th / 2, iw - 40, 24, { color: PINKD, lh: 1.15 }); }
  // how to play: three numbered steps
  y = section(g, m, 696, iw, g => {
    y = 716; heading(g, T('how'), m + 22, y, iw - 44, [PINK, PINKD]); y += 78;
    const step = (n, k, draw, ih) => {
      const th = para(g, T(k), m + 72, y, iw - 196, 23, { align: 'left', measure: true }), bh = Math.max(ih + 8, th + 8);
      num(g, n, m + 44, y + 20, [MINT, '#f0a020', '#8a4ad8'][n - 1]); para(g, T(k), m + 72, y, iw - 196, 23, { align: 'left' });
      draw(w - m - 62, y + bh / 2 - 2); y += bh + 14;
    };
    step(1, 's1', (cx, cy) => { pic(g, 'cake', cx, cy - 30, 40); g.fillStyle = 'rgba(40,10,30,.25)'; g.beginPath(); g.ellipse(cx, cy + 46, 30, 7, 0, 0, 7); g.fill(); pic(g, 'stack', cx, cy + 20, 70); }, 110);
    step(2, 's2', (cx, cy) => { pic(g, 'stackT', cx, cy, 116, { rot: 0.16 }); g.strokeStyle = PINKD; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 40, cy + 62); g.lineTo(cx + 30, cy + 62); g.stroke(); g.fillStyle = PINKD; g.beginPath(); g.moveTo(cx + 44, cy + 62); g.lineTo(cx + 26, cy + 52); g.lineTo(cx + 26, cy + 72); g.fill(); }, 136);
    step(3, 's3', (cx, cy) => { pic(g, 'burnt', cx - 4, cy - 14, 34); pic(g, 'boot', cx + 22, cy + 26, 52, { rot: 0.2 }); g.strokeStyle = '#e8283a'; g.lineWidth = 6; g.beginPath(); g.arc(cx + 6, cy + 4, 50, 0, 7); g.moveTo(cx - 30, cy - 30); g.lineTo(cx + 42, cy + 40); g.stroke(); }, 110);
    return y + 4; });
  // controls
  y += 18;
  y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('ctl'), m + 22, y, iw - 44, [MINT, MINTD]); y += 78;
    const lx = m + 100;
    pic(g, 'lever', lx, y + 66, 128);
    g.fillStyle = INK; for (const d of [-1, 1]) { g.save(); g.translate(lx + d * 76, y + 60); g.rotate(d * Math.PI / 2); g.beginPath(); g.moveTo(0, -14); g.lineTo(13, 8); g.lineTo(-13, 8); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 268, bx = m + 388;
    pic(g, 'btnA', ax, y + 56, 62); text(g, 'A', ax, y + 50, 30, { font: FDL, weight: 400, color: '#fff' });
    pic(g, 'btnB', bx, y + 56, 62); text(g, 'B', bx, y + 50, 30, { font: FDL, weight: 400, color: INK });
    text(g, N('ptSyrup'), ax, y + 104, 26, { max: 118 }); text(g, N('ptServe'), bx, y + 104, 26, { max: 118 });
    y += 150;
    text(g, N('ptMove'), lx, y + 4, 26, { max: 200 }); y += 34;
    { const th = para(g, T('tip'), 0, 0, iw - 196, 23, { measure: true }), nh = Math.max(116, th + 30);
      g.fillStyle = '#fff0dc'; rr(g, m + 20, y, iw - 40, nh, 12); g.fill(); g.strokeStyle = '#f0c088'; g.lineWidth = 2; rr(g, m + 20, y, iw - 40, nh, 12); g.stroke();
      pic(g, 'syrup', m + 86, y + nh / 2, nh - 26);
      para(g, T('tip'), m + 154, y + nh / 2 - th / 2, iw - 196, 23, { align: 'left', color: '#8a3a0a' });
      y += nh + 18; }
    return y; });
  // footer: Bruno and Coco by the counter, the price on an order slip
  const fy = Math.max(y + 24, h - 176);
  if (fy - y > 120) {
    const top = Math.max(y + 14, fy - 240);
    g.save(); g.beginPath(); g.rect(14, top, w - 28, h - top - 14); g.clip();
    cafe(g, 14, top, w - 28, h - top - 14, 9);
    g.restore();
    pic(g, 'brunoF', m + 84, fy + 30, 180, { shadow: 'rgba(0,0,0,.4)' });
    pic(g, 'coco', w - m - 60, fy + 64, 110, { shadow: 'rgba(0,0,0,.4)' });
  }
  y = fy;
  { const sx = w / 2 - 110, sw2 = 220, sh = 108;
    g.save(); g.translate(w / 2, y + sh / 2); g.rotate(-0.04); g.translate(-w / 2, -(y + sh / 2));
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 4; g.fillStyle = '#fffdf6'; g.fillRect(sx, y, sw2, sh); g.restore();
    g.fillStyle = '#e8283a'; g.fillRect(sx, y, sw2, 16); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(sx, y, sw2, sh);
    for (let i = 0; i < 3; i++) { g.strokeStyle = '#9ad6e6'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx + 12, y + 46 + i * 22); g.lineTo(sx + sw2 - 12, y + 46 + i * 22); g.stroke(); }
    text(g, 'ORDER', sx + sw2 / 2, y + 9, 12, { font: FDL, weight: 400, color: '#fff', ls: 3 });
    text(g, T('play'), sx + sw2 / 2, y + 40, 22, { font: FD, weight: 400, color: INK, max: sw2 - 30 });
    text(g, '¥100', sx + sw2 / 2, y + 78, 38, { font: FDL, weight: 400, color: '#e8283a' });
    g.restore(); }
  g.fillStyle = 'rgba(58,22,40,.85)'; rr(g, w / 2 - 100, y + 124, 200, 28, 14); g.fill();
  text(g, '© 2026 CALMDUST', w / 2, y + 138, 18, { font: FDL, weight: 400, color: 'rgba(255,230,240,.7)' });
  return y + 152 - h;
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  g.fillStyle = '#3a1628'; g.fillRect(0, 0, w, h);
  g.save(); g.beginPath(); g.rect(14, 14, w - 28, 600); g.clip();
  cafe(g, 14, 14, w - 28, 600, 5); awning(g, 0, 14, w, 34, 10);
  g.restore();
  text(g, T('cast'), w / 2, 92, 46, { font: FD, weight: 400, color: '#fff', stroke: PINKD, sw: 12, max: iw - 20 });
  // Pom in a round frame (a plate!)
  { const cx = w / 2, cy = 300;
    g.save(); g.shadowColor = 'rgba(40,0,20,.4)'; g.shadowBlur = 16; g.shadowOffsetY = 6; g.fillStyle = '#eef2fe'; g.beginPath(); g.arc(cx, cy, 165, 0, 7); g.fill(); g.restore();
    g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 165, 0, 7); g.stroke();
    g.strokeStyle = '#c0c8da'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 138, 0, 7); g.stroke();
    g.save(); g.beginPath(); g.arc(cx, cy, 134, 0, 7); g.clip();
    const gr = g.createRadialGradient(cx, cy - 40, 20, cx, cy, 160); gr.addColorStop(0, '#fff6e6'); gr.addColorStop(1, '#ffd0e4'); g.fillStyle = gr; g.fillRect(cx - 160, cy - 160, 320, 320);
    K().rays(g, cx, cy - 40, 18, 220, 'rgba(255,170,200,.18)');
    pic(g, 'pom', cx, cy + 18, 260, { shadow: 'rgba(40,0,20,.3)' });
    g.restore();
    const py = 440; g.fillStyle = INK; rr(g, m + 14, py, iw - 28, 74, 12); g.fill();
    stripes(g, m + 18, py + 4, iw - 36, 66, 14, PINK, CREAM); g.fillStyle = CREAM; rr(g, m + 28, py + 12, iw - 56, 50, 6); g.fill();
    text(g, N('ptNPom'), w / 2, py + 30, 30, { font: FD, weight: 400, color: PINKD, max: iw - 90 });
    text(g, T('pomT'), w / 2, py + 54, 17, { color: '#8a5a7a', max: iw - 90 });
  }
  let y = 528;
  { const th = para(g, quote(T('pomQ')), 0, 0, iw - 60, 23, { measure: true }); g.fillStyle = 'rgba(58,22,40,.88)'; rr(g, m + 6, y - 6, iw - 12, th + 14, 12); g.fill(); y += para(g, quote(T('pomQ')), w / 2, y + 1, iw - 60, 23, { color: '#ffe0f0' }) + 18; }
  // the crew and the trouble
  y = section(g, m, y, iw, g => {
    y += 20;
    const row = (k, ih, name, title, line, col) => {
      const tw = iw - 176, th = para(g, line, 0, 0, tw, 20, { measure: true, lh: 1.2 }), bh = Math.max(ih + 2, th + 54);
      pic(g, k, m + 80, y + bh / 2, ih);
      text(g, name, m + 150, y + 16, 26, { font: FD, weight: 400, color: col, align: 'left', max: tw });
      text(g, title, m + 150, y + 40, 16, { color: '#8a6a7a', align: 'left', max: tw });
      para(g, line, m + 150, y + 52, tw, 20, { align: 'left', lh: 1.2 });
      y += bh + 8;
    };
    row('bruno', 104, N('ptNBruno'), T('bruT'), T('bruL'), '#764828');
    row('cocoT', 92, N('ptNCoco'), T('cocT'), T('cocL'), '#bc4616');
    row('baronL', 116, N('ptNBaron'), T('barT'), quote(T('barQ')), '#5a2c7c');
    row('kingC', 104, N('ptNKing'), T('kinT'), quote(T('kinQ')), '#a8642a');
    return y + 4; });
  // the menu: what flies over the café
  y += 12; y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('menu'), m + 22, y, iw - 44, ['#f0a020', '#b0600a']); y += 72;
    const X3 = i => m + 18 + (iw - 36) * (i + 0.5) / 3, cw = (iw - 36) / 3 - 6;
    const row = L => {
      L.forEach(([k, ih, name, desc, col], i) => {
        const x = X3(i); pic(g, k, x, y + 34, ih * 0.9);
        text(g, T(name), x, y + 76, 18, { color: INK, max: cw });
        para(g, T(desc), x, y + 90, cw, 15, { color: col, lh: 1.15 });
      });
      y += 114;
    };
    row([['cake', 40, 'kCake', 'dCake', '#a8642a'], ['gold', 40, 'kGold', 'dGold', '#c87a10'], ['berry', 56, 'kBerry', 'dBerry', '#c8306e']]);
    row([['banana', 52, 'kBanana', 'dBanana', '#b08000'], ['cream', 56, 'kCream', 'dCream', '#8a5a7a'], ['butter', 44, 'kButter', 'dButter', SYR]]);
    row([['syrup', 70, 'kSyrup', 'dSyrup', SYR], ['burnt', 36, 'kBurnt', 'dBurnt', '#e8283a'], ['boot', 60, 'kJunk', 'dJunk', '#e8283a']]);
    return y + 18; });
  // score
  y += 12; y = section(g, m, y, iw, g => {
    y += 20; heading(g, T('sc'), m + 22, y, iw - 44, [PINK, PINKD]); y += 72 + 20;
    const row = (label, pts, col = '#e8283a', ind = 0) => {
      g.font = `400 22px ${FDL}`; const pw = g.measureText(pts).width, rtl = CAB.lang === 'ar';
      const lx = rtl ? m + 30 + pw + 14 : m + 34 + ind, lw = rtl ? w - m - 34 - ind - lx : w - m - 30 - pw - 14 - lx;
      const th = para(g, label, 0, 0, lw, 20, { measure: true, lh: 1.15 });
      para(g, label, lx, y - th / 2, lw, 20, { align: 'left', lh: 1.15 });
      text(g, pts, rtl ? m + 30 : w - m - 30, y, 22, { font: FDL, weight: 400, align: rtl ? 'left' : 'right', color: col });
      y += Math.max(27, th + 5);
    };
    row(T('cat'), '100'); row(T('perf'), '250'); row(T('top'), '300');
    y += 4; text(g, T('srv'), CAB.lang === 'ar' ? w - m - 34 : m + 34, y, 20, { font: FD, weight: 400, align: CAB.lang === 'ar' ? 'right' : 'left', color: MINTD, max: iw - 60 }); y += 30;
    row(T('layer'), '500', MINTD, 14); row(T('extra'), '1000', MINTD, 14); row(T('topS'), '300', MINTD, 14); row(T('perfS'), '200', MINTD, 14); row(T('sec'), '50', MINTD, 14);
    y += 2; g.strokeStyle = '#e8c4b0'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(m + 30, y - 16); g.lineTo(w - m - 30, y - 16); g.stroke(); g.setLineDash([]);
    row(T('bNo'), '10000', '#5a2c7c'); row(T('bPerf'), '1000', '#5a2c7c'); row(T('bSky'), '3000', '#5a2c7c');
    y += 4;
    g.fillStyle = '#ffe4ee'; rr(g, m + 20, y - 8, iw - 40, 50, 25); g.fill();
    text(g, T('ext'), w / 2, y + 17, 20, { color: PINKD, max: iw - 64 });
    return y + 58; });
  // a row of pancakes along the bottom, if there is room
  if (h - y > 90) { y = h - 84; for (let i = 0; i < 5; i++) pic(g, i & 1 ? 'stack' : 'cake', 60 + i * (w - 120) / 4, y + 34, i & 1 ? 70 : 32); }
  return y + 10 - h;
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  g.fillStyle = '#ffc4dc'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.55)'; for (let r = 0; r * 30 < h; r++) for (let c = 0; c * 30 < w + 30; c++) { g.beginPath(); g.arc(c * 30 + (r & 1) * 15, 14 + r * 30, 4, 0, 7); g.fill(); }
  K().rays(g, w / 2, h * 0.5, 28, w * 0.6, 'rgba(255,255,255,.18)');
  checker(g, 0, h - h * 0.12, w, h * 0.12, h * 0.06, MINT, CREAM);
  awning(g, 0, 0, w, h * 0.12, 24);
  // Pom on the left, Bruno flipping on the right, pancakes in the air
  pic(g, 'pomW', w * 0.13, h * 0.56, h * 0.94, { shadow: 'rgba(40,0,20,.35)' });
  pic(g, 'brunoF', w * 0.87, h * 0.58, h * 0.8, { shadow: 'rgba(40,0,20,.35)' });
  pic(g, 'cake', w * 0.27, h * 0.3, h * 0.16, { rot: -0.3 }); pic(g, 'gold', w * 0.73, h * 0.26, h * 0.15, { rot: 0.3 }); pic(g, 'berry', w * 0.3, h * 0.74, h * 0.2, { rot: -0.2 }); pic(g, 'cocoT', w * 0.72, h * 0.72, h * 0.4);
  logo(g, w / 2, h * 0.47, w * 0.38, h * 0.38);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(60,0,30,.3)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,0,30,.3)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet: a tower of pancakes rising up the side past the café's awning, Pom skating under it, the
// title on a menu board, the Baron scowling from the corner, pancakes flying everywhere
function side(g, w, h, s, safe) {
  const B = K();
  // the café wall
  g.fillStyle = '#ffb4d0'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.5)'; const dd = w * 0.045; for (let r = 0; r * dd < h; r++) for (let c = 0; c * dd < w + dd; c++) { g.beginPath(); g.arc(c * dd + (r & 1) * dd / 2, r * dd, dd * 0.13, 0, 7); g.fill(); }
  B.rays(g, w * 0.5, h * 0.42, 30, h * 0.8, 'rgba(255,255,255,.14)');
  // a window with the sky
  { const wx = w * 0.08, wy = h * 0.06, ww = w * 0.32, wh = h * 0.18; g.fillStyle = INK; rr(g, wx - 6, wy - 6, ww + 12, wh + 12, 14); g.fill();
    const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#7ad0ff'); gr.addColorStop(1, '#dff6ff'); g.fillStyle = gr; rr(g, wx, wy, ww, wh, 10); g.fill();
    B.glow(g, wx + ww * 0.7, wy + wh * 0.3, ww * 0.4, 'rgba(255,240,180,.6)'); g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(wx + ww * 0.7, wy + wh * 0.3, ww * 0.12, 0, 7); g.fill();
    g.fillStyle = INK; g.fillRect(wx + ww / 2 - 4, wy, 8, wh); g.fillRect(wx, wy + wh / 2 - 4, ww, 8); }
  awning(g, 0, h * 0.27, w, h * 0.04, 12);
  // the floor
  floor(g, 0, h * 0.74, w, h, w * 0.5, 8);
  // the tower: a huge stack climbing the side, wobbling
  pic(g, 'stackT', w * 0.62, h * 0.36, h * 0.3, { rot: 0.06, shadow: 'rgba(40,0,20,.35)' });
  // pancakes in the air
  { const R = rnd(17); for (let i = 0; i < 14; i++) { const k = ['cake', 'cake', 'choco', 'gold', 'berry', 'banana', 'cream'][Math.floor(R() * 7)]; pic(g, k, w * (0.05 + R() * 0.9), h * (0.08 + R() * 0.5), w * (0.06 + R() * 0.06), { rot: (R() - 0.5) * 1.2, alpha: 0.95 }); } }
  // Pom skating in front
  pic(g, 'pomW', w * 0.4, h * 0.79, h * 0.38, { shadow: 'rgba(40,0,20,.4)' });
  // the Baron (bottom right) with a burnt one and a boot
  pic(g, 'baronL', w * 0.84, h * 0.86, h * 0.26, { shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'boot', w * 0.66, h * 0.96, w * 0.1, { rot: 0.3 });
  // the title on a menu board (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.55, F = B.fit ? B.fit(safe, w, ly - w * 0.16, ly + w * 0.18) : { cx: w / 2, w };
  { const bw = Math.min(w * 0.9, F.w), bh = w * 0.36; g.save(); g.shadowColor = 'rgba(40,0,20,.5)'; g.shadowBlur = 20; g.shadowOffsetY = 8; g.fillStyle = '#3a1628'; rr(g, F.cx - bw / 2, ly - bh / 2, bw, bh, 20); g.fill(); g.restore();
    g.strokeStyle = GOLD; g.lineWidth = w * 0.008; rr(g, F.cx - bw / 2 + 10, ly - bh / 2 + 10, bw - 20, bh - 20, 14); g.stroke();
    logo(g, F.cx, ly - bh * 0.04, bw * 0.92, w * 0.15);
    text(g, 'STACK IT HIGH!', F.cx, ly + bh * 0.38, w * 0.034, { font: FDL, weight: 400, color: '#ffe9a8', ls: 4, max: bw * 0.8 }); }
  B.vignette(g, w, h, 0.3);
  B.grain(g, w, h, 4000, 0.04, 7);
}
function panel(g, w, h, L) {
  // a mint panel with a pink checker front edge
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2fc8b0'); gr.addColorStop(1, '#1a8a78'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.12)'; for (let r = 0; r * 40 < h - 60; r++) for (let c = 0; c * 40 < w + 40; c++) { g.beginPath(); g.arc(c * 40 + (r & 1) * 20, 20 + r * 40, 5, 0, 7); g.fill(); }
  checker(g, 0, h - 46, w, 46, 23, PINK, CREAM); g.fillStyle = GOLD; g.fillRect(0, h - 52, w, 6);
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (const d of [-1, 1]) { g.save(); g.translate(lx, ly); g.rotate(d * Math.PI / 2); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(0, -118); g.lineTo(14, -96); g.lineTo(-14, -96); g.fill(); g.restore(); }
  text(g, N('ptMove'), lx, ly + 134, 28, { color: '#fff', max: 320 });
  const lab = (xy, s, col) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + 106, 28, { color: col, max: 220 }); };
  lab(L.a, 'A  ' + N('ptSyrup'), '#ffd0e4'); lab(L.b, 'B  ' + N('ptServe'), '#fff6c0');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#fff6c0' });
  logo(g, w * 0.53, h * 0.6, w * 0.22, 70);
  pic(g, 'pom', w * 0.34, h * 0.6, 170);
}

window.PANCAKE_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) {
    const fn = s === 'L' ? cardHow : cardCast; let over = 0;
    for (FS = 1; FS > 0.7; FS -= 0.05) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.restore(); over = fn(g, w, h); if (over <= 0) break; }
    if (over > 0) console.warn('pancake cab: card', s, 'runs over', CAB.lang, Math.round(over));
    FS = 1;
  },
  panel,
});
})();
