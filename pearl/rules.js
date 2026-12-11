/* パールめぐり — the rules course: what the game is, how to close the loop, the white and the black pearl, then the four techniques
   of the levels (真珠の基本・輪にしない・先読み・もしも), each SHOWN first on the real board (the cord goes down in the order a person
   reads it, a ghost fingertip at each piece, the pearl or piece a step is read from glows), then handed over: solve it.
   Built on ひとふでライン's course view (the same dialog, steps line, paper stage). Done steps: localStorage 'aicoding-pearl-rules'. */
(function () {
'use strict';
const A = window.PearlApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  "ja": {"intro":"パールめぐりとは","origin":"日本（論理パズル）","players":"1人","time":"1問 1〜10分","hist":"盤のマスを通る1本の輪を描くこのパズルは、日本のパズル誌で生まれました。はじめは白い真珠だけの「真珠の首飾り」という名前で、のちに黒い真珠が加わって今の形になりました。答えはいつもひとつに決まり、運ではなく推理だけで解けます。","win":"盤のマスを上下左右に進む線で、1本の輪（首飾り）を作ります。線は交差も枝分かれもせず、すべての真珠を通ればクリア。白い真珠はまっすぐ通り、となりのどちらかで曲がります。黒い真珠では曲がり、曲がった先は2マス以上まっすぐです。","cult":"真珠は海の貝がゆっくり育てる宝石で、昔から首飾りにして大切に受け継がれてきました。ビロードの宝石箱にならんだ真珠に絹の糸を通して、ひとつながりの首飾りに仕上げましょう。","b1t":"輪をつなぐ","b1b":"マスからマスへ<b>なぞる</b>と線が引けます。引いた線の上をなぞると消せます。線は1本の<b>輪</b>にして、<b>すべての真珠</b>を通します。","b1k":"真珠を全部通る輪をつなごう","b1ok":"つながりました！","b2t":"白い真珠","b2b":"白い真珠では線が<b>まっすぐ</b>通ります。そして、となりのマスの<b>少なくともどちらか一方で曲がり</b>ます。線が入らないすき間は<b>タップで×</b>。","b2k":"白い真珠のルールで輪をつなごう","b2ok":"お見事！","b3t":"黒い真珠","b3b":"黒い真珠では線が<b>直角に曲がり</b>ます。曲がった先は2方向とも、<b>2マス以上まっすぐ</b>進みます。","b3k":"黒い真珠のルールで輪をつなごう","b3ok":"きれいな首飾り！","tk":"光ったところから考えて、輪をつなごう","ok":"解けました！","finB":"ルールはここまで。まずはステージ1から、真珠に糸を通してみましょう。"},
  "en": {"intro":"What is Pearl Circuit?","origin":"Japan (logic puzzle)","players":"1 player","time":"1–10 min a puzzle","hist":"This puzzle of drawing one loop through a grid was born in a Japanese puzzle magazine. At first it had only white pearls and was called “Pearl Necklace”; black pearls came later and gave it its present form. There is always exactly one answer, reached by reasoning alone — no luck.","win":"Draw one loop (a necklace) through the squares, going up, down, left and right. It never crosses or branches, and it must pass every pearl. A white pearl is passed straight, with a turn just before or after it. At a black pearl the cord turns, then runs straight on for two squares or more both ways.","cult":"Pearls are gems that sea shells grow slowly, and pearl necklaces have long been treasured and handed down. String the pearls lying in a velvet jewel box on one silk cord and finish the necklace.","b1t":"Close the loop","b1b":"<b>Drag</b> from square to square to lay the cord; drag along it again to take it up. Make the cord one <b>loop</b> that passes <b>every pearl</b>.","b1k":"Close a loop through all the pearls","b1ok":"Joined!","b2t":"White pearls","b2b":"At a white pearl the cord goes <b>straight</b> through, and it <b>turns in at least one</b> of the squares next to it. <b>Tap</b> a gap no cord goes through to mark <b>×</b>.","b2k":"Close the loop by the white pearl rule","b2ok":"Well done!","b3t":"Black pearls","b3b":"At a black pearl the cord <b>turns a corner</b>. Both ways out it goes <b>straight on for two squares or more</b>.","b3k":"Close the loop by the black pearl rule","b3ok":"A fine necklace!","tk":"Start from the glow and close the loop","ok":"Solved!","finB":"That’s all the rules. Start with stage 1 and string your first pearls."},
  "zh": {"intro":"什么是珍珠环游","origin":"日本（逻辑谜题）","players":"1人","time":"每题1〜10分钟","hist":"在格子中画出一个环的这种谜题，诞生于日本的谜题杂志。最初只有白珍珠，名叫“珍珠项链”；后来加入黑珍珠，才成了现在的样子。答案总是唯一的，只靠推理、不靠运气。","win":"沿着上下左右穿过格子，画出一个环（项链）。线不能交叉或分岔，并且要经过所有珍珠。白珍珠处线笔直穿过，并在前一格或后一格转弯。黑珍珠处线要转弯，之后两边都笔直走2格以上。","cult":"珍珠是海中贝类慢慢孕育的宝石，珍珠项链自古被人珍藏、代代相传。把丝绒宝石盒里的珍珠穿上一根丝线，完成一条项链吧。","b1t":"连成环","b1b":"从格子<b>拖动</b>到格子即可画线，沿着线再拖一次就能擦掉。让线成为一个<b>环</b>，经过<b>所有珍珠</b>。","b1k":"连成经过所有珍珠的环","b1ok":"连上了！","b2t":"白珍珠","b2b":"白珍珠处线<b>笔直</b>穿过，并且在相邻的格中<b>至少一边转弯</b>。线不经过的格间，<b>轻触</b>可标<b>×</b>。","b2k":"按白珍珠的规则连成环","b2ok":"漂亮！","b3t":"黑珍珠","b3b":"黑珍珠处线<b>直角转弯</b>。转弯后的两个方向，都要<b>笔直走2格以上</b>。","b3k":"按黑珍珠的规则连成环","b3ok":"漂亮的项链！","tk":"从发光处开始思考，连成环","ok":"解开了！","finB":"规则就这些。从第1关开始，给珍珠穿上线吧。"},
  "zh-TW": {"intro":"什麼是珍珠環遊","origin":"日本（邏輯謎題）","players":"1人","time":"每題1〜10分鐘","hist":"在格子中畫出一個環的這種謎題，誕生於日本的謎題雜誌。最初只有白珍珠，名叫「珍珠項鍊」；後來加入黑珍珠，才成了現在的樣子。答案總是唯一的，只靠推理、不靠運氣。","win":"沿著上下左右穿過格子，畫出一個環（項鍊）。線不能交叉或分岔，並且要經過所有珍珠。白珍珠處線筆直穿過，並在前一格或後一格轉彎。黑珍珠處線要轉彎，之後兩邊都筆直走2格以上。","cult":"珍珠是海中貝類慢慢孕育的寶石，珍珠項鍊自古被人珍藏、代代相傳。把絲絨寶石盒裡的珍珠穿上一根絲線，完成一條項鍊吧。","b1t":"連成環","b1b":"從格子<b>拖曳</b>到格子即可畫線，沿著線再拖一次就能擦掉。讓線成為一個<b>環</b>，經過<b>所有珍珠</b>。","b1k":"連成經過所有珍珠的環","b1ok":"連上了！","b2t":"白珍珠","b2b":"白珍珠處線<b>筆直</b>穿過，並且在相鄰的格中<b>至少一邊轉彎</b>。線不經過的格間，<b>輕觸</b>可標<b>×</b>。","b2k":"按白珍珠的規則連成環","b2ok":"漂亮！","b3t":"黑珍珠","b3b":"黑珍珠處線<b>直角轉彎</b>。轉彎後的兩個方向，都要<b>筆直走2格以上</b>。","b3k":"按黑珍珠的規則連成環","b3ok":"漂亮的項鍊！","tk":"從發光處開始思考，連成環","ok":"解開了！","finB":"規則就這些。從第1關開始，給珍珠穿上線吧。"},
  "ko": {"intro":"진주 한 바퀴란","origin":"일본(논리 퍼즐)","players":"1명","time":"한 문제 1〜10분","hist":"격자에 하나의 고리를 그리는 이 퍼즐은 일본의 퍼즐 잡지에서 태어났습니다. 처음에는 흰 진주뿐인 ‘진주 목걸이’라는 이름이었고, 나중에 검은 진주가 더해져 지금의 모습이 되었습니다. 답은 언제나 하나이고, 운이 아닌 추리만으로 풀립니다.","win":"칸을 상하좌우로 지나가는 선으로 하나의 고리(목걸이)를 만듭니다. 선은 교차하거나 갈라지지 않고, 모든 진주를 지나면 클리어. 흰 진주에서는 곧게 지나가고 바로 앞이나 뒤에서 꺾입니다. 검은 진주에서는 꺾이고, 양쪽 모두 2칸 이상 곧게 갑니다.","cult":"진주는 바다의 조개가 천천히 키워 내는 보석으로, 예로부터 목걸이로 만들어 소중히 물려 왔습니다. 벨벳 보석함에 놓인 진주에 비단실을 꿰어 하나의 목걸이를 완성해 보세요.","b1t":"고리 잇기","b1b":"칸에서 칸으로 <b>드래그</b>하면 선이 그어지고, 그 위를 다시 드래그하면 지워집니다. 선을 하나의 <b>고리</b>로 만들어 <b>모든 진주</b>를 지나게 하세요.","b1k":"모든 진주를 지나는 고리를 잇자","b1ok":"이어졌어요!","b2t":"흰 진주","b2b":"흰 진주에서는 선이 <b>곧게</b> 지나가고, 이웃한 칸 중 <b>적어도 한쪽에서 꺾입니다</b>. 선이 지나지 않는 틈은 <b>탭</b>해서 <b>×</b>로 표시하세요.","b2k":"흰 진주 규칙으로 고리를 잇자","b2ok":"훌륭해요!","b3t":"검은 진주","b3b":"검은 진주에서는 선이 <b>직각으로 꺾입니다</b>. 꺾인 뒤 두 방향 모두 <b>2칸 이상 곧게</b> 나아갑니다.","b3k":"검은 진주 규칙으로 고리를 잇자","b3ok":"예쁜 목걸이!","tk":"빛나는 곳부터 생각해 고리를 잇자","ok":"풀었어요!","finB":"규칙은 여기까지. 스테이지 1부터 진주에 실을 꿰어 봅시다."},
  "es": {"intro":"¿Qué es Ronda de perlas?","origin":"Japón (lógica)","players":"1 jugador","time":"1–10 min por reto","hist":"Este puzle de trazar un solo bucle por una cuadrícula nació en una revista japonesa de pasatiempos. Al principio solo tenía perlas blancas y se llamaba «Collar de perlas»; las negras llegaron después y le dieron su forma actual. Siempre tiene una sola solución, que se alcanza solo razonando.","win":"Traza un solo bucle (un collar) por las casillas, moviéndote arriba, abajo, izquierda y derecha. Nunca se cruza ni se ramifica, y debe pasar por todas las perlas. Una perla blanca se cruza en recto, con un giro justo antes o después. En una perla negra el hilo gira y luego sigue recto dos casillas o más hacia ambos lados.","cult":"Las perlas son gemas que las conchas del mar crían despacio, y los collares de perlas se han atesorado y heredado desde siempre. Ensarta en un hilo de seda las perlas del joyero de terciopelo y termina el collar.","b1t":"Cierra el bucle","b1b":"<b>Arrastra</b> de casilla en casilla para tender el hilo; arrastra otra vez sobre él para quitarlo. Haz con el hilo un solo <b>bucle</b> que pase por <b>todas las perlas</b>.","b1k":"Cierra un bucle por todas las perlas","b1ok":"¡Unido!","b2t":"Perlas blancas","b2b":"En una perla blanca el hilo pasa <b>recto</b> y <b>gira en al menos una</b> de las casillas vecinas. <b>Toca</b> un hueco por el que no pase hilo para marcar <b>×</b>.","b2k":"Cierra el bucle con la regla blanca","b2ok":"¡Muy bien!","b3t":"Perlas negras","b3b":"En una perla negra el hilo <b>dobla la esquina</b>. Hacia ambos lados sigue <b>recto dos casillas o más</b>.","b3k":"Cierra el bucle con la regla negra","b3ok":"¡Qué collar tan bonito!","tk":"Empieza por lo que brilla y cierra el bucle","ok":"¡Resuelto!","finB":"Esas son las reglas. Empieza por la fase 1 y ensarta tus primeras perlas."},
  "fr": {"intro":"La ronde des perles, c’est quoi ?","origin":"Japon (logique)","players":"1 joueur","time":"1 à 10 min par défi","hist":"Ce casse-tête qui trace une seule boucle dans une grille est né dans un magazine japonais de jeux de logique. Au début, il n’avait que des perles blanches et s’appelait « Collier de perles » ; les perles noires sont venues ensuite lui donner sa forme actuelle. Il a toujours une seule solution, trouvée par le seul raisonnement.","win":"Tracez une seule boucle (un collier) à travers les cases, vers le haut, le bas, la gauche et la droite. Elle ne se croise ni ne se ramifie, et passe par toutes les perles. Une perle blanche se traverse tout droit, avec un virage juste avant ou après. Sur une perle noire, le fil tourne, puis file tout droit sur deux cases ou plus des deux côtés.","cult":"Les perles sont des gemmes que les coquillages façonnent lentement, et les colliers de perles se gardent et se transmettent depuis toujours. Enfilez sur un fil de soie les perles posées dans l’écrin de velours et achevez le collier.","b1t":"Fermer la boucle","b1b":"<b>Glissez</b> de case en case pour poser le fil ; repassez dessus pour le retirer. Faites du fil une seule <b>boucle</b> qui passe par <b>toutes les perles</b>.","b1k":"Fermez une boucle par toutes les perles","b1ok":"Bouclé !","b2t":"Perles blanches","b2b":"Sur une perle blanche, le fil passe <b>tout droit</b> et <b>tourne dans au moins une</b> des cases voisines. <b>Touchez</b> un passage sans fil pour y mettre un <b>×</b>.","b2k":"Fermez la boucle selon la règle blanche","b2ok":"Bravo !","b3t":"Perles noires","b3b":"Sur une perle noire, le fil <b>tourne à angle droit</b>. Des deux côtés, il file <b>tout droit sur deux cases ou plus</b>.","b3k":"Fermez la boucle selon la règle noire","b3ok":"Un beau collier !","tk":"Partez de ce qui brille et fermez la boucle","ok":"Résolu !","finB":"Voilà toutes les règles. Commencez par le niveau 1 et enfilez vos premières perles."},
  "pt": {"intro":"O que é Ciranda de pérolas?","origin":"Japão (lógica)","players":"1 jogador","time":"1–10 min por desafio","hist":"Este quebra-cabeça de traçar um só circuito numa grade nasceu numa revista japonesa de passatempos. No início só tinha pérolas brancas e se chamava “Colar de pérolas”; as pretas vieram depois e lhe deram a forma atual. Sempre há uma só solução, alcançada apenas pelo raciocínio.","win":"Trace um só circuito (um colar) pelas casas, indo para cima, baixo, esquerda e direita. Ele nunca se cruza nem se ramifica, e passa por todas as pérolas. Uma pérola branca é atravessada reto, com uma curva logo antes ou depois. Numa pérola preta o fio vira e segue reto por duas casas ou mais para os dois lados.","cult":"Pérolas são gemas que as conchas do mar criam devagar, e colares de pérolas sempre foram guardados com carinho e passados adiante. Enfie num fio de seda as pérolas do porta-joias de veludo e termine o colar.","b1t":"Feche o circuito","b1b":"<b>Arraste</b> de casa em casa para passar o fio; arraste de novo sobre ele para tirá-lo. Faça do fio um só <b>circuito</b> que passe por <b>todas as pérolas</b>.","b1k":"Feche um circuito por todas as pérolas","b1ok":"Fechado!","b2t":"Pérolas brancas","b2b":"Numa pérola branca o fio passa <b>reto</b> e <b>vira em pelo menos uma</b> das casas vizinhas. <b>Toque</b> numa passagem sem fio para marcar <b>×</b>.","b2k":"Feche o circuito pela regra branca","b2ok":"Muito bem!","b3t":"Pérolas pretas","b3b":"Numa pérola preta o fio <b>faz uma curva</b>. Para os dois lados ele segue <b>reto por duas casas ou mais</b>.","b3k":"Feche o circuito pela regra preta","b3ok":"Que colar lindo!","tk":"Comece pelo que brilha e feche o circuito","ok":"Resolvido!","finB":"Essas são as regras. Comece pela fase 1 e enfie suas primeiras pérolas."},
  "de": {"intro":"Was ist Perlenrunde?","origin":"Japan (Logikrätsel)","players":"1 Person","time":"1–10 Min. pro Rätsel","hist":"Das Rätsel, eine einzige Schleife durch ein Gitter zu ziehen, entstand in einer japanischen Rätselzeitschrift. Anfangs gab es nur weiße Perlen, und es hieß „Perlenkette“; die schwarzen Perlen kamen später hinzu und gaben ihm seine heutige Form. Es hat immer genau eine Lösung, die man allein durch Nachdenken findet.","win":"Zieh eine einzige Schleife (eine Kette) durch die Felder – nach oben, unten, links und rechts. Sie kreuzt und verzweigt sich nie und muss durch jede Perle laufen. Eine weiße Perle wird gerade durchquert, mit einer Kurve direkt davor oder danach. An einer schwarzen Perle biegt der Faden ab und läuft dann auf beiden Seiten mindestens zwei Felder geradeaus.","cult":"Perlen sind Edelsteine, die Muscheln im Meer langsam wachsen lassen, und Perlenketten werden seit jeher gehütet und weitervererbt. Fädle die Perlen aus dem samtenen Schmuckkästchen auf einen Seidenfaden und vollende die Kette.","b1t":"Die Schleife schließen","b1b":"<b>Zieh</b> von Feld zu Feld, um den Faden zu legen; zieh noch einmal darüber, um ihn wegzunehmen. Mach aus dem Faden eine <b>Schleife</b>, die durch <b>jede Perle</b> läuft.","b1k":"Schließe eine Schleife durch alle Perlen","b1ok":"Geschlossen!","b2t":"Weiße Perlen","b2b":"An einer weißen Perle läuft der Faden <b>gerade</b> hindurch und <b>biegt in mindestens einem</b> der Nachbarfelder ab. <b>Tippe</b> auf eine Lücke ohne Faden, um <b>×</b> zu setzen.","b2k":"Schließe die Schleife nach der weißen Regel","b2ok":"Sehr gut!","b3t":"Schwarze Perlen","b3b":"An einer schwarzen Perle <b>biegt der Faden ab</b>. In beide Richtungen läuft er <b>mindestens zwei Felder geradeaus</b>.","b3k":"Schließe die Schleife nach der schwarzen Regel","b3ok":"Eine schöne Kette!","tk":"Beginne beim Leuchten und schließe die Schleife","ok":"Gelöst!","finB":"Das sind alle Regeln. Beginne mit Stufe 1 und fädle deine ersten Perlen auf."},
  "ru": {"intro":"Что такое «Жемчужный круг»","origin":"Япония (логическая головоломка)","players":"1 игрок","time":"1–10 мин на задачу","hist":"Головоломка, где по сетке рисуют одно замкнутое кольцо, родилась в японском журнале головоломок. Сначала в ней были только белые жемчужины, и называлась она «Жемчужное ожерелье»; чёрные появились позже и придали ей нынешний вид. У неё всегда одно решение, к которому ведёт только логика.","win":"Нарисуйте одно кольцо (ожерелье) через клетки, двигаясь вверх, вниз, влево и вправо. Оно не пересекается и не ветвится и проходит через все жемчужины. Белую жемчужину нить проходит прямо, поворачивая в клетке до или после неё. На чёрной жемчужине нить поворачивает и идёт прямо не меньше двух клеток в обе стороны.","cult":"Жемчуг — самоцвет, который морские раковины растят медленно, а жемчужные ожерелья издавна берегут и передают по наследству. Нанижите жемчужины из бархатной шкатулки на одну шёлковую нить и закончите ожерелье.","b1t":"Замкнуть кольцо","b1b":"<b>Проведите</b> от клетки к клетке, чтобы протянуть нить; проведите по ней снова, чтобы убрать. Сделайте из нити одно <b>кольцо</b>, проходящее через <b>все жемчужины</b>.","b1k":"Замкните кольцо через все жемчужины","b1ok":"Замкнуто!","b2t":"Белые жемчужины","b2b":"Белую жемчужину нить проходит <b>прямо</b> и <b>поворачивает хотя бы в одной</b> из соседних клеток. <b>Коснитесь</b> промежутка, где нити нет, чтобы поставить <b>×</b>.","b2k":"Замкните кольцо по правилу белой","b2ok":"Отлично!","b3t":"Чёрные жемчужины","b3b":"На чёрной жемчужине нить <b>поворачивает под прямым углом</b>. В обе стороны она идёт <b>прямо не меньше двух клеток</b>.","b3k":"Замкните кольцо по правилу чёрной","b3ok":"Прекрасное ожерелье!","tk":"Начните со светящегося места и замкните кольцо","ok":"Решено!","finB":"Вот и все правила. Начните с этапа 1 и нанижите первые жемчужины."},
  "tr": {"intro":"İnci Halkası nedir?","origin":"Japonya (mantık bulmacası)","players":"1 kişi","time":"Bulmaca başına 1–10 dk","hist":"Izgarada tek bir halka çizdiren bu bulmaca bir Japon bulmaca dergisinde doğdu. Başta yalnızca beyaz inciler vardı ve adı “İnci Kolye”ydi; siyah inciler sonradan eklenip ona bugünkü biçimini verdi. Her zaman tek çözümü vardır; şans değil, yalnızca akıl yürütme.","win":"Karelerden yukarı, aşağı, sola ve sağa giderek tek bir halka (kolye) çiz. Halka kesişmez, dallanmaz ve tüm incilerden geçer. Beyaz inciden düz geçilir ve hemen önünde ya da arkasında dönülür. Siyah incide ip döner, sonra iki yöne de en az iki kare düz gider.","cult":"İnciler denizdeki kabukluların yavaş yavaş büyüttüğü mücevherlerdir; inci kolyeler eskiden beri özenle saklanıp kuşaktan kuşağa aktarılır. Kadife mücevher kutusundaki incileri tek bir ipek ipe diz ve kolyeyi tamamla.","b1t":"Halkayı kapat","b1b":"İpi çekmek için kareden kareye <b>sürükle</b>; kaldırmak için üzerinden yeniden sürükle. İpi <b>tüm incilerden</b> geçen tek bir <b>halka</b> yap.","b1k":"Tüm incilerden geçen halkayı kapat","b1ok":"Bağlandı!","b2t":"Beyaz inciler","b2b":"Beyaz inciden ip <b>düz</b> geçer ve komşu karelerin <b>en az birinde döner</b>. İp geçmeyen bir aralığa <b>dokunarak</b> <b>×</b> koy.","b2k":"Beyaz inci kuralıyla halkayı kapat","b2ok":"Harika!","b3t":"Siyah inciler","b3b":"Siyah incide ip <b>dik açıyla döner</b>. İki yöne de <b>en az iki kare düz</b> gider.","b3k":"Siyah inci kuralıyla halkayı kapat","b3ok":"Ne güzel kolye!","tk":"Parlayan yerden başla ve halkayı kapat","ok":"Çözüldü!","finB":"Kurallar bu kadar. 1. bölümden başla ve ilk incilerini diz."},
  "id": {"intro":"Apa itu Lingkar Mutiara?","origin":"Jepang (teka-teki logika)","players":"1 orang","time":"1–10 menit per soal","hist":"Teka-teki menggambar satu lingkaran di kisi ini lahir di sebuah majalah teka-teki Jepang. Awalnya hanya ada mutiara putih dan namanya “Kalung Mutiara”; mutiara hitam datang kemudian dan memberinya bentuk seperti sekarang. Jawabannya selalu tepat satu, didapat hanya dengan nalar.","win":"Gambar satu lingkaran (kalung) melewati kotak-kotak, ke atas, bawah, kiri, dan kanan. Lingkaran tidak bersilangan atau bercabang, dan harus melewati semua mutiara. Mutiara putih dilewati lurus, dengan belokan tepat sebelum atau sesudahnya. Di mutiara hitam benang berbelok, lalu lurus dua kotak atau lebih ke kedua arah.","cult":"Mutiara adalah permata yang tumbuh perlahan di dalam kerang laut, dan kalung mutiara sejak dulu disayangi serta diwariskan. Rangkai mutiara di kotak perhiasan beludru pada seutas benang sutra dan selesaikan kalungnya.","b1t":"Tutup lingkaran","b1b":"<b>Seret</b> dari kotak ke kotak untuk menarik benang; seret lagi di atasnya untuk menghapus. Jadikan benang satu <b>lingkaran</b> yang melewati <b>semua mutiara</b>.","b1k":"Tutup lingkaran melewati semua mutiara","b1ok":"Tersambung!","b2t":"Mutiara putih","b2b":"Di mutiara putih benang lewat <b>lurus</b>, dan <b>berbelok di setidaknya satu</b> kotak di sebelahnya. <b>Ketuk</b> celah yang tak dilewati benang untuk menandai <b>×</b>.","b2k":"Tutup lingkaran dengan aturan putih","b2ok":"Hebat!","b3t":"Mutiara hitam","b3b":"Di mutiara hitam benang <b>berbelok siku</b>. Ke kedua arah ia lurus <b>dua kotak atau lebih</b>.","b3k":"Tutup lingkaran dengan aturan hitam","b3ok":"Kalung yang indah!","tk":"Mulai dari yang bersinar dan tutup lingkaran","ok":"Terpecahkan!","finB":"Itulah semua aturannya. Mulai dari tahap 1 dan rangkai mutiara pertamamu."},
  "hi": {"intro":"मोतियों का घेरा क्या है","origin":"जापान (तर्क पहेली)","players":"1 खिलाड़ी","time":"हर पहेली 1–10 मिनट","hist":"ग्रिड में एक ही घेरा बनाने वाली यह पहेली एक जापानी पहेली पत्रिका में जन्मी। शुरू में इसमें केवल सफ़ेद मोती थे और इसका नाम “मोतियों का हार” था; बाद में काले मोती जुड़े और इसे आज का रूप मिला। इसका उत्तर हमेशा एक ही होता है, जो केवल तर्क से मिलता है।","win":"खानों से ऊपर, नीचे, बाएँ और दाएँ चलते हुए एक ही घेरा (हार) बनाएँ। यह न कटता है, न बँटता है, और हर मोती से गुज़रता है। सफ़ेद मोती से धागा सीधा गुज़रता है और ठीक पहले या बाद में मुड़ता है। काले मोती पर धागा मुड़ता है, फिर दोनों ओर कम से कम दो खाने सीधा चलता है।","cult":"मोती वे रत्न हैं जिन्हें समुद्री सीपियाँ धीरे-धीरे बनाती हैं, और मोतियों के हार सदियों से सँजोए और पीढ़ी-दर-पीढ़ी सौंपे जाते रहे हैं। मखमली गहनों के डिब्बे में रखे मोतियों को एक रेशमी धागे में पिरोकर हार पूरा करें।","b1t":"घेरा पूरा करें","b1b":"धागा डालने के लिए खाने से खाने तक <b>खींचें</b>; हटाने के लिए उसी पर फिर खींचें। धागे से एक ही <b>घेरा</b> बनाएँ जो <b>हर मोती</b> से गुज़रे।","b1k":"सब मोतियों से गुज़रता घेरा पूरा करें","b1ok":"जुड़ गया!","b2t":"सफ़ेद मोती","b2b":"सफ़ेद मोती से धागा <b>सीधा</b> गुज़रता है, और बगल के खानों में से <b>कम से कम एक में मुड़ता</b> है। जिस जगह से धागा न गुज़रे, उस पर <b>टैप</b> करके <b>×</b> लगाएँ।","b2k":"सफ़ेद मोती के नियम से घेरा पूरा करें","b2ok":"बहुत बढ़िया!","b3t":"काले मोती","b3b":"काले मोती पर धागा <b>समकोण पर मुड़ता</b> है। दोनों ओर वह <b>कम से कम दो खाने सीधा</b> चलता है।","b3k":"काले मोती के नियम से घेरा पूरा करें","b3ok":"सुंदर हार!","tk":"चमकती जगह से शुरू करें और घेरा पूरा करें","ok":"हल हो गया!","finB":"नियम बस इतने ही हैं। चरण 1 से शुरू करें और अपने पहले मोती पिरोएँ।"},
  "ar": {"intro":"ما «طوق اللؤلؤ»؟","origin":"اليابان (لغز منطقي)","players":"لاعب واحد","time":"1–10 دقائق لكل لغز","hist":"وُلد هذا اللغز، الذي ترسم فيه حلقة واحدة عبر شبكة، في مجلة ألغاز يابانية. في البداية لم يكن فيه سوى لآلئ بيضاء وكان اسمه «عقد اللؤلؤ»، ثم أُضيفت اللآلئ السوداء فأعطته شكله الحالي. له دائمًا حل واحد فقط تصل إليه بالاستنتاج وحده.","win":"ارسم حلقة واحدة (عقدًا) عبر المربعات، صعودًا ونزولًا ويمينًا ويسارًا. لا تتقاطع ولا تتفرّع، وتمرّ بكل اللآلئ. اللؤلؤة البيضاء يُعبَر بها مستقيمًا مع انعطاف قبلها أو بعدها مباشرة. وعند اللؤلؤة السوداء ينعطف الخيط ثم يمضي مستقيمًا مربعين أو أكثر في الاتجاهين.","cult":"اللؤلؤ جوهرة تنمّيها أصداف البحر ببطء، وعقود اللؤلؤ تُصان وتُتوارث منذ القدم. انظم اللآلئ الموضوعة في علبة المجوهرات المخملية في خيط حرير واحد وأكمل العقد.","b1t":"أغلق الحلقة","b1b":"<b>اسحب</b> من مربع إلى مربع لمدّ الخيط، واسحب عليه مرة أخرى لإزالته. اجعل الخيط <b>حلقة</b> واحدة تمرّ بـ<b>كل اللآلئ</b>.","b1k":"أغلق حلقة تمرّ بكل اللآلئ","b1ok":"اكتملت!","b2t":"اللآلئ البيضاء","b2b":"عند اللؤلؤة البيضاء يمرّ الخيط <b>مستقيمًا</b>، و<b>ينعطف في واحد على الأقل</b> من المربعين المجاورين. <b>المس</b> فاصلًا لا يمرّ به خيط لتضع <b>×</b>.","b2k":"أغلق الحلقة بقاعدة اللؤلؤة البيضاء","b2ok":"أحسنت!","b3t":"اللآلئ السوداء","b3b":"عند اللؤلؤة السوداء <b>ينعطف الخيط بزاوية قائمة</b>. وفي الاتجاهين يمضي <b>مستقيمًا مربعين أو أكثر</b>.","b3k":"أغلق الحلقة بقاعدة اللؤلؤة السوداء","b3ok":"عقد جميل!","tk":"ابدأ من المكان المضيء وأغلق الحلقة","ok":"تم الحل!","finB":"هذه كل القواعد. ابدأ بالمرحلة 1 وانظم لآلئك الأولى."},
};
const w = k => (W[A.LANG] || W.en)[k] || W.en[k];
const U = {
  ja: { prev: '前へ', next: '次へ', close: '閉じる', again: 'もう一度', demo: 'お手本', turn: 'あなたの番', replay: 'お手本を見る', finT: '準備ができました！', play: 'ステージで遊ぶ', step: 'ステップ', hist: '歴史', winL: '勝ち方', cultL: '文化', originL: '発祥', playersL: '人数', timeL: '1問の目安' },
  en: { prev: 'Back', next: 'Next', close: 'Close', again: 'Try again', demo: 'Example', turn: 'Your turn', replay: 'Watch the example', finT: 'You’re ready!', play: 'Play the stages', step: 'Step', hist: 'History', winL: 'How to win', cultL: 'Culture', originL: 'Origin', playersL: 'Players', timeL: 'Time per puzzle' },
  zh: { prev: '上一步', next: '下一步', close: '关闭', again: '再试一次', demo: '示范', turn: '轮到你了', replay: '看示范', finT: '准备好了！', play: '去闯关', step: '步骤', hist: '历史', winL: '胜利条件', cultL: '文化', originL: '起源', playersL: '人数', timeL: '每题时长' },
  'zh-TW': { prev: '上一步', next: '下一步', close: '關閉', again: '再試一次', demo: '示範', turn: '輪到你了', replay: '看示範', finT: '準備好了！', play: '去闖關', step: '步驟', hist: '歷史', winL: '勝利條件', cultL: '文化', originL: '起源', playersL: '人數', timeL: '每題時間' },
  ko: { prev: '이전', next: '다음', close: '닫기', again: '다시 하기', demo: '시범', turn: '내 차례', replay: '시범 보기', finT: '준비 완료!', play: '스테이지 하러 가기', step: '단계', hist: '역사', winL: '승리 조건', cultL: '문화', originL: '기원', playersL: '인원', timeL: '한 문제 시간' },
  es: { prev: 'Atrás', next: 'Siguiente', close: 'Cerrar', again: 'Otra vez', demo: 'Ejemplo', turn: 'Tu turno', replay: 'Ver el ejemplo', finT: '¡Listo!', play: 'Jugar las fases', step: 'Paso', hist: 'Historia', winL: 'Cómo ganar', cultL: 'Cultura', originL: 'Origen', playersL: 'Jugadores', timeL: 'Tiempo por reto' },
  fr: { prev: 'Retour', next: 'Suivant', close: 'Fermer', again: 'Réessayer', demo: 'Exemple', turn: 'À vous', replay: 'Voir l’exemple', finT: 'Vous êtes prêt !', play: 'Jouer les niveaux', step: 'Étape', hist: 'Histoire', winL: 'Comment gagner', cultL: 'Culture', originL: 'Origine', playersL: 'Joueurs', timeL: 'Durée par défi' },
  pt: { prev: 'Voltar', next: 'Próximo', close: 'Fechar', again: 'De novo', demo: 'Exemplo', turn: 'Sua vez', replay: 'Ver o exemplo', finT: 'Tudo pronto!', play: 'Jogar as fases', step: 'Passo', hist: 'História', winL: 'Como vencer', cultL: 'Cultura', originL: 'Origem', playersL: 'Jogadores', timeL: 'Tempo por desafio' },
  de: { prev: 'Zurück', next: 'Weiter', close: 'Schließen', again: 'Nochmal', demo: 'Vorführung', turn: 'Du bist dran', replay: 'Vorführung ansehen', finT: 'Bereit!', play: 'Zu den Stufen', step: 'Schritt', hist: 'Geschichte', winL: 'So gewinnt man', cultL: 'Kultur', originL: 'Herkunft', playersL: 'Spieler', timeL: 'Zeit pro Rätsel' },
  ru: { prev: 'Назад', next: 'Далее', close: 'Закрыть', again: 'Ещё раз', demo: 'Пример', turn: 'Ваш ход', replay: 'Смотреть пример', finT: 'Всё готово!', play: 'К уровням', step: 'Шаг', hist: 'История', winL: 'Как победить', cultL: 'Культура', originL: 'Происхождение', playersL: 'Игроки', timeL: 'Время на задачу' },
  tr: { prev: 'Geri', next: 'İleri', close: 'Kapat', again: 'Tekrar dene', demo: 'Örnek', turn: 'Sıra sende', replay: 'Örneği izle', finT: 'Hazırsın!', play: 'Aşamalara git', step: 'Adım', hist: 'Tarih', winL: 'Nasıl kazanılır', cultL: 'Kültür', originL: 'Köken', playersL: 'Oyuncular', timeL: 'Bulmaca başına süre' },
  id: { prev: 'Kembali', next: 'Lanjut', close: 'Tutup', again: 'Coba lagi', demo: 'Contoh', turn: 'Giliranmu', replay: 'Lihat contoh', finT: 'Kamu siap!', play: 'Main tahapnya', step: 'Langkah', hist: 'Sejarah', winL: 'Cara menang', cultL: 'Budaya', originL: 'Asal', playersL: 'Pemain', timeL: 'Waktu per teka-teki' },
  hi: { prev: 'पीछे', next: 'आगे', close: 'बंद करें', again: 'फिर से', demo: 'उदाहरण', turn: 'आपकी बारी', replay: 'उदाहरण देखें', finT: 'आप तैयार हैं!', play: 'स्टेज खेलें', step: 'चरण', hist: 'इतिहास', winL: 'जीत कैसे', cultL: 'संस्कृति', originL: 'उद्गम', playersL: 'खिलाड़ी', timeL: 'प्रति पहेली समय' },
  ar: { prev: 'السابق', next: 'التالي', close: 'إغلاق', again: 'أعد المحاولة', demo: 'مثال', turn: 'دورك', replay: 'شاهد المثال', finT: 'أنت جاهز!', play: 'العب المراحل', step: 'الخطوة', hist: 'التاريخ', winL: 'طريقة الفوز', cultL: 'الثقافة', originL: 'الأصل', playersL: 'اللاعبون', timeL: 'وقت اللغز' },
};
const u = k => (U[A.LANG] || U.en)[k] || U.en[k];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
const T = k => A.t(k);
// the boards of the pages (each checked by tools/test.js: one solution, and its page's technique needed)
const PZ = {
  b1: { n: 5, p: '...w.......www.w......b..' },
  b2: { n: 5, p: '......w.w..w..w..w....ww.' },
  b3: { n: 5, p: '.......w.bb.w...w.......b' },
  p: { n: 6, p: '........ww..w..www.ww.........b....b' },
  l: { n: 6, p: 'b.w.....w..w...........bw..w......w.' },
  r: { n: 6, p: '.ww........w..ww.....ww.w...w.......' },
  t: { n: 6, p: '.w..w...........ww..w...ww.w........' },
  hero: { n: 6, p: '.w.b...w..w..w..w..............b...b' },
};
// pages: t/b/k/ok = word keys (W) or, for the techniques, the game's own words (rule.x / rule.x.l); tq = the page's technique (1–4)
const PAGES = [
  { id: 'intro' },
  { id: 'b1', t: 'b1t', b: 'b1b', k: 'b1k', ok: 'b1ok' },
  { id: 'b2', t: 'b2t', b: 'b2b', k: 'b2k', ok: 'b2ok' },
  { id: 'b3', t: 'b3t', b: 'b3b', k: 'b3k', ok: 'b3ok' },
  { id: 'p', r: 'p', tq: 1 }, { id: 'l', r: 'l', tq: 2 }, { id: 'r', r: 'r', tq: 3 }, { id: 't', r: 't', tq: 4 },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = P => P.r ? w('tk') : w(P.k), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-pearl-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* the view (ひとふでライン's course): a paper stage with the real board on one side (on PC the left half of the dialog, on phones between
   the text and the task), the words on the other, the steps as a line of dots. Every board page first SHOWS (the marks go down in
   the order they are read, a ghost fingertip taps each ★; the line a step is read from glows gold), then hands the board over (「あなたの番」). */
let page = 0, gen = 0, live = null, built = false, dir = 1, hero = null;
const R = {};
function build() {
  const m = $('#rulesBody');
  m.innerHTML = `<div class="hfr" dir="auto">
    <div class="hfr-stage"><div class="hfr-board"></div><span class="hfr-mode"><i></i><b></b></span><button type="button" class="hfr-replay" hidden></button></div>
    <header class="hfr-top"><div class="hfr-k"><span class="hfr-sl"></span><b class="hfr-n"></b><i class="hfr-of"></i></div>
      <button type="button" class="hfr-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <nav class="hfr-prog"><i class="hfr-track"></i><i class="hfr-fill"></i>${PAGES.map((p, i) => `<button type="button" data-go="${i}"><span>${p.id === '_finish' ? '★' : i + 1}</span></button>`).join('')}</nav></header>
    <div class="hfr-copy"><div class="hfr-head"></div><div class="hfr-tk"></div></div>
    <footer class="hfr-nav"><button type="button" class="hfr-prev"></button><button type="button" class="hfr-next go"></button></footer></div>`;
  ['stage', 'board', 'mode', 'replay', 'top', 'sl', 'n', 'of', 'x', 'prog', 'fill', 'copy', 'head', 'tk', 'nav', 'prev', 'next'].forEach(k => R[k] = m.querySelector('.hfr-' + k));
  R.root = m.querySelector('.hfr');
  R.prog.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
  // a press that lands just after the page turned by itself (a solved board moves on after 2.4 s) is not taken as a second 「次へ」
  // (2026-12-05: on a phone the finger came down as the page changed and a whole step was skipped)
  R.prev.onclick = () => { if (Date.now() - goT > 700) go(page - 1); }; R.next.onclick = () => { if (Date.now() - goT > 700) go(page + 1); }; R.x.onclick = () => close();
  R.replay.onclick = () => { const P = PAGES[page]; if (live) runDemo(P, gen); };
  let sx = null;
  R.root.addEventListener('touchstart', e => { sx = e.target.closest('.hfr-stage, button') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  R.root.addEventListener('touchend', e => { if (!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(page + ((dx < 0) !== (document.documentElement.lang === 'ar') ? 1 : -1)); }, { passive: true });
  new ResizeObserver(() => { fitText(); moreMark(); }).observe(R.root);
  [R.head, R.copy].forEach(el => el.addEventListener('scroll', moreMark, { passive: true }));
  built = true;
}
// the words that do not fit scroll; while there is more below, their lower edge fades (.more) so a reader sees the rest is there
function moreMark() { if (!R.root) return; [R.head, R.copy].forEach(el => { const cs = getComputedStyle(el), sc = cs.display !== 'contents' && /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2; el.classList.toggle('more', sc && el.scrollTop + el.clientHeight < el.scrollHeight - 4); }); }
let fitW = 0;
function fitText() {
  if (!R.root || getComputedStyle(R.copy).display !== 'contents') { if (R.root) R.root.style.removeProperty('--txh'); fitW = 0; return; }
  const wd = R.head.clientWidth; if (!wd || wd === fitW) return; fitW = wd;
  const pr = document.createElement('div'); pr.className = 'hfr-head'; pr.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${wd}px;height:auto`;
  R.root.appendChild(pr); let mx = 0;
  PAGES.forEach((P, i) => { if (!P.t && !P.r) return; pr.innerHTML = headHtml(P, i); mx = Math.max(mx, pr.offsetHeight); });
  pr.remove(); R.root.style.setProperty('--txh', mx + 'px');
}
const two = i => String(i).padStart(2, '0');
function headHtml(P, i) { return `<div class="hfr-num" aria-hidden="true">${two(i + 1)}</div><h2>${P.r ? `<i class="hfr-ric">${ICON[P.r] || ''}</i>` : ''}${TW(pt(P))}</h2><div class="hfr-body">${TW(pb(P))}</div>`; }
const ICON = A.RULE_IC || {};
const inkGrad = () => { const c = HB.stops(0, 0).map(v => `rgb(${v.map(x => Math.round(x)).join(',')})`); return `linear-gradient(90deg,${c.join(',')})`; };
function render() {
  const my = ++gen, P = PAGES[page], n = PAGES.length - 2, d = done();
  stopBoard();
  R.root.style.setProperty('--inkg', inkGrad());
  R.root.className = 'hfr' + (P.id === 'intro' ? ' is-intro' : P.id === '_finish' ? ' is-fin' : ' is-board');
  R.root.style.setProperty('--dx', (dir * 18) + 'px');
  R.sl.textContent = u('step'); R.n.textContent = P.id === '_finish' ? '★' : page + 1; R.of.textContent = P.id !== '_finish' ? '/ ' + (n + 1) : '';
  R.x.setAttribute('aria-label', u('close')); R.x.title = u('close');
  R.prev.textContent = u('prev'); R.prev.disabled = page === 0;
  R.next.textContent = u('next'); R.next.hidden = P.id === '_finish';
  R.prog.style.setProperty('--f', page / (PAGES.length - 1));
  R.prog.querySelectorAll('[data-go]').forEach((b, i) => { b.className = (i === page ? 'cur ' : '') + (d[PAGES[i].id] ? 'ok' : ''); b.setAttribute('aria-label', `${u('step')} ${i + 1}`); if (i === page) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  R.mode.hidden = P.id === 'intro' || P.id === '_finish'; R.replay.hidden = true; R.replay.textContent = '↺ ' + u('replay');
  R.tk.innerHTML = '';
  if (P.id === 'intro') {
    mark('intro');
    R.head.innerHTML = `<h2>${esc(w('intro'))}</h2><div class="hfr-facts"><span><small>${esc(u('originL'))}</small>${esc(w('origin'))}</span><span><small>${esc(u('playersL'))}</small>${esc(w('players'))}</span><span><small>${esc(u('timeL'))}</small>${esc(w('time'))}</span></div>` +
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 7.5l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    heroBoard(my, false);
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(w('finB'))}</p></div><div class="hfr-fin"><button type="button" class="go" data-act="play">${esc(u('play'))}</button><button type="button" data-act="close">${esc(u('close'))}</button></div>`;
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    heroBoard(my, true);
  } else {
    R.head.innerHTML = headHtml(P, page);
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"/></svg><span>${TW(pk(P))}</span></div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
    R.tk.querySelector('.hfr-again').onclick = () => { if (live) turn(P, my); };
    startBoard(P, my, !!d[P.id]);
  }
  [R.head, R.tk, R.board].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  fitText(); R.head.scrollTop = 0; R.copy.scrollTop = 0; moreMark(); requestAnimationFrame(moreMark);
}
let goT = 0;
function go(i) { if (i < 0 || i >= PAGES.length || i === page) return; goT = Date.now(); dir = Math.sign(i - page) * (document.documentElement.lang === 'ar' ? -1 : 1); page = i; render(); }
function say(msg, cls) { const f = R.tk.querySelector('.hfr-fb'); if (!f) return; const s = f.firstElementChild; s.className = cls || ''; s.innerHTML = msg ? TW(msg) : ''; f.classList.toggle('on', !!msg); }
function setMode(m) { R.mode.dataset.m = m; R.mode.querySelector('b').textContent = u(m); R.replay.hidden = m !== 'turn'; }

// ---------------------------------------------------------- the board of a page
// ---------------------------------------------------------- the board of a page
let demoOn = false;
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => demoOn ? undefined : f.apply(A.SND, a); } });
// the largest cell of the course's board: never less than a third of the stage (shared/pcscale.js RuleBoard), so small examples fill it
const RBC = cap => window.RuleBoard ? RuleBoard.cell(R.board, cap) : cap || 96;
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } if (hero) { hero.b.destroy(); hero = null; } }
const SCN = ['rose', 'linen', 'sage', 'navy', 'rose', 'teal', 'wine', 'navy', 'rose'];
// the cells a step is read from: the piece it closes, or the pearl / cell it stands on
const unitCells = (Pz, c) => c.piece ? c.piece : c.by != null ? [c.by] : c.c != null ? [c.c] : [];
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 96 : 110 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58,
    theme: SCN[page] || 'rose', sound: SND, haptics: () => !demoOn && A.DB.vib, tapLine: () => !!A.DB.sf, autoX: () => A.DB.ax !== false,
    onMove: (st, ev) => { if (demoOn || !live) return; const c = HE.check(live.P, st); if (c.bad.some(Boolean) || c.loop.length) say(T('g.blocked'), 'ng'); else say(''); },
    onDone: () => { if (demoOn || gen !== my) return; mark(P.id); say(pok(P), 'ok');
      const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
      setTimeout(() => { if (gen === my) go(page + 1); }, 2400); } });
  live = { b, P: HE.parse(PZ[P.id]), page: P };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P); if (cleared) turn(P, my); else runDemo(P, my); });
}
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
  // the technique's place glows until the first mark goes down
  if (P.tq) { const L = HE.solveLogic(live.P), c = L.steps.find(s => s.t === P.tq); if (c) live.b.hintAt(c.e, c.v, unitCells(live.P, c)); }
}
/* the example: the cord in the order a person reads it (the logic solver's steps). The ×s go down quietly; each piece of cord is drawn
   under a ghost fingertip. Before the page's own technique, its pearl / piece glows and its mark shows as a golden ghost. */
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); finger(null);
  const b = live.b, Pz = live.P, L = HE.solveLogic(Pz, { maxT: 4 });
  if (!L.ok) return turn(P, my);
  await sleep(500); if (!alive()) return;
  let shown = false;
  const mid = e => { const a = b.localXY(Pz.ends[e * 2]), c = b.localXY(Pz.ends[e * 2 + 1]); return [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; };
  for (const c of L.steps) {
    if (b.state.m[c.e] === c.v) continue;
    if (P.tq && c.t === P.tq && !shown) { shown = true; b.hintAt(c.e, c.v, unitCells(Pz, c)); await sleep(1700); if (!alive()) return; b.clearHint(); }
    if (c.v === 1) {
      const [x, y] = mid(c.e);
      finger([x, y], true); await sleep(P.id === 'b1' ? 220 : 150); if (!alive()) return;
      b.set(c.e, 1); await sleep(P.id === 'b1' ? 160 : 90); if (!alive()) return;
    } else { b.set(c.e, 2); await sleep(40); if (!alive()) return; }
  }
  finger(null);
  await sleep(2100); if (!alive()) return;
  turn(P, my);
}
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a small tray whose cord lays itself (silent), shines and starts again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero), L = HE.solveLogic(Pz);
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'wine' : 'rose', sound: null, autoX: () => false, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
  hero = { b };
  const loop = async () => { if (gen !== my || !hero) return; for (const c of L.steps) { if (c.v !== 1) continue; await sleep(fin ? 70 : 170); if (gen !== my || !hero) return; b.set(c.e, 1); } };
  requestAnimationFrame(() => { if (gen !== my) return; b.load(Pz); setTimeout(loop, 500); });
}
function playNow() { close(0, () => { const G = A.G; if (!G && document.body.dataset.screen === 'home') { const b = document.getElementById('heroGo'); if (b) b.click(); } }); }

function open(p) {
  const wrap = $('#rulesWrap'); wrap.hidden = false; histOpen(); requestAnimationFrame(() => wrap.classList.add('on'));
  if (!built) build();
  dir = 1; page = Math.max(0, Math.min(PAGES.length - 1, p | 0)); render();
}
// history (2026-12-04 ユーザー「戻るボタンが効かない」): the rules course is a layer with its own history entry, like the dialogs — the
// browser's back (the iPhone's edge swipe) closes it and nothing else (before, the screen under it changed while it stayed open, or
// the page was left from home); ✕ / the backdrop / Esc take the entry off again. then: what to do once the entry is gone (a screen
// it opens is pushed on the right entry — a back still on its way would take that new entry off instead)
let rHist = false, rId = '', rSkip = 0, rThen = null;
function histOpen() {
  if (rHist) return;
  try {
    rId = 'rl' + Date.now(); const st = history.state || {}, mw = document.getElementById('mw');
    // opened from a dialog that has just closed (the result card's 「ルール」): its entry, still there, becomes the course's
    if (st.hfModal && mw && mw.hidden) { const s2 = Object.assign({}, st, { hfRules: rId, mTop: rId }); delete s2.hfModal; history.replaceState(s2, ''); }
    else history.pushState(Object.assign({}, st, { hfRules: rId, mTop: rId }), '');
    rHist = true;
  } catch (e) {}
}
function runThen() { const f = rThen; rThen = null; if (f) f(); }
function close(how, then) {
  gen++; stopBoard(); const wrap = $('#rulesWrap'); wrap.classList.remove('on'); wrap.hidden = true;
  const had = rHist; rHist = false; rThen = typeof then === 'function' ? then : null;
  if (how !== 'pop' && had && history.state && history.state.hfRules === rId) { rSkip = Date.now(); history.back(); setTimeout(runThen, 700); }
  else runThen();
}
addEventListener('popstate', e => {
  if (rSkip) { const t = rSkip; rSkip = 0; if (Date.now() - t < 1500) { e.stopImmediatePropagation(); runThen(); return; } }   // our own back (time-bounded: never left waiting)
  if (!rHist || (history.state && history.state.hfRules === rId)) return;
  if (visible()) { e.stopImmediatePropagation(); close('pop'); } else rHist = false;
}, true);
function visible() { const wr = $('#rulesWrap'); return wr && !wr.hidden; }
$('#rulesWrap').addEventListener('click', e => { if (e.target.id === 'rulesWrap') close(); });
document.addEventListener('keydown', e => {
  if (!visible() || e.altKey || e.ctrlKey || e.metaKey) return;
  const rtl = document.documentElement.lang === 'ar';
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? -1 : 1)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? 1 : -1)); }
}, true);
window.PearlRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
