/* ほたるのよる — the rules course: what the game is, how a tap changes a cross of fireflies, any order and twice undoes, then the four
   techniques of the levels (じゅうじ・かさなり・おいかけ・さかのぼり), each SHOWN first on the real board (a ghost fingertip taps the leaves in
   the order a person reads them; the shape a step is read from is ringed), then handed over: solve it.
   Built on ともしびギャラリー's course (the same dialog, steps line, paper stage). Done steps: localStorage 'aicoding-hotaru-rules'. */
(function () {
'use strict';
const A = window.HotaruApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  "ja": {"intro": "ほたるのよるとは", "origin": "アメリカ（1995年の電子ゲーム）", "players": "1人", "time": "1問 1〜5分", "hist": "光をタップで入れかえて全部消すパズルは、1995年にアメリカで電子ゲームとして発売され、世界中に広まりました。押す順番は関係なく、同じ所を2回押すと元に戻ります。この性質のおかげで、解けるかどうかや最短の手数を計算で求められることでも知られています。", "win": "すべてのほたるを眠らせたら（光を消したら）クリア。葉っぱをタップすると、その葉っぱと上下左右の葉っぱのほたるが入れかわります。光っていれば眠り、眠っていれば光ります。最短の手数でクリアすると★★★。", "cult": "夏の夜、水辺で光るほたるを眺める「ほたる狩り」は、日本で昔から親しまれてきた夏の楽しみです。にぎやかに光るほたるたちを、ひとつずつ静かに眠らせていきましょう。", "b1t": "葉っぱをタップ", "b1b": "葉っぱを<b>タップ</b>すると、その葉っぱと<b>上下左右</b>の葉っぱのほたるが<b>入れかわります</b>。光っていれば眠り、眠っていれば光ります。<b>全部眠らせよう</b>。", "b1k": "ほたるを全部眠らせよう", "b1ok": "おやすみなさい！", "b2t": "順番は自由、2回で元どおり", "b2b": "タップの<b>順番は関係ありません</b>。同じ葉っぱを<b>2回タップすると元どおり</b>。だから答えは「どの葉っぱを1回ずつタップするか」だけです。<b>最短の手数</b>で解くと★★★。", "b2k": "2か所をタップして眠らせよう", "b2ok": "お見事！", "tk": "光の形から考えて、ほたるを眠らせよう", "ok": "解けました！", "finB": "ルールはここまで。まずはステージ1から、ほたるを眠らせてみましょう。"},
  "en": {"intro": "What is Firefly Night?", "origin": "USA (an electronic game, 1995)", "players": "1 player", "time": "1–5 min a puzzle", "hist": "The puzzle of tapping lights to switch them all off came out as an electronic game in the United States in 1995 and spread around the world. The order of the presses does not matter, and pressing the same place twice undoes it — which is why whether it can be solved, and the fewest presses, can be worked out by calculation.", "win": "Put every firefly to sleep (all lights out) to clear. Tapping a leaf changes the firefly on it and on the leaves up, down, left and right: a glowing one sleeps, a sleeping one glows. Clear in the fewest taps for ★★★.", "cult": "Watching fireflies glow by the water on a summer night, “hotaru-gari”, has long been a summer pleasure in Japan. Calm the busy fireflies and put them to sleep one by one.", "b1t": "Tap a leaf", "b1b": "<b>Tap</b> a leaf: the fireflies on it and on the leaves <b>up, down, left and right</b> <b>swap</b>. A glowing one sleeps, a sleeping one glows. <b>Put them all to sleep.</b>", "b1k": "Put every firefly to sleep", "b1ok": "Good night!", "b2t": "Any order; twice undoes it", "b2b": "The <b>order of the taps does not matter</b>, and tapping the same leaf <b>twice undoes it</b>. So an answer is just which leaves to tap once each. Solve it in the <b>fewest taps</b> for ★★★.", "b2k": "Two taps put them to sleep", "b2ok": "Well done!", "tk": "Read the shape of the glow and put them to sleep", "ok": "Solved!", "finB": "That's all the rules. Start with stage 1 and put your first fireflies to sleep."},
  "zh": {"intro": "什么是萤火之夜", "origin": "美国（1995年的电子游戏）", "players": "1人", "time": "每题 1–5 分钟", "hist": "点按灯光、把它们全部熄灭的谜题，1995年在美国以电子游戏的形式推出，之后传遍世界。按的顺序没有关系，同一个地方按两次就会复原。正因为这个性质，它也以能通过计算求出是否有解和最少步数而闻名。", "win": "让所有萤火虫睡着（熄灭全部的光）就通关。点一片叶子，会改变它和上下左右叶子上的萤火虫：亮着的会睡着，睡着的会亮起来。用最少步数通关得★★★。", "cult": "夏夜在水边观赏发光的萤火虫，也就是“赏萤”（hotaru-gari），自古以来就是日本人喜爱的夏日乐趣。让热闹闪烁的萤火虫们，一只一只安静地睡去吧。", "b1t": "点一片叶子", "b1b": "<b>点</b>一片叶子，它和<b>上下左右</b>叶子上的萤火虫就会<b>互换</b>。亮着的会睡着，睡着的会亮起来。<b>让它们全部睡着吧。</b>", "b1k": "让所有萤火虫睡着吧", "b1ok": "晚安！", "b2t": "顺序随意，点两次就复原", "b2b": "点的<b>顺序没有关系</b>。同一片叶子<b>点两次就会复原</b>。所以答案只是“哪些叶子各点一次”。用<b>最少步数</b>解开得★★★。", "b2k": "点两处让它们睡着", "b2ok": "太棒了！", "tk": "看光的形状想一想，让萤火虫睡着吧", "ok": "解开了！", "finB": "规则就到这里。先从第1关开始，让萤火虫睡着吧。"},
  "zh-TW": {"intro": "什麼是螢火之夜", "origin": "美國（1995年的電子遊戲）", "players": "1人", "time": "每題 1–5 分鐘", "hist": "點按燈光、把它們全部熄滅的謎題，1995年在美國以電子遊戲的形式推出，之後傳遍世界。按的順序沒有關係，同一個地方按兩次就會復原。正因為這個特性，它也以能透過計算求出是否有解和最少步數而聞名。", "win": "讓所有螢火蟲睡著（熄滅全部的光）就過關。點一片葉子，會改變它和上下左右葉子上的螢火蟲：亮著的會睡著，睡著的會亮起來。用最少步數過關得★★★。", "cult": "夏夜在水邊欣賞發光的螢火蟲，也就是「賞螢」（hotaru-gari），自古以來就是日本人喜愛的夏日樂趣。讓熱鬧閃爍的螢火蟲們，一隻一隻安靜地睡去吧。", "b1t": "點一片葉子", "b1b": "<b>點</b>一片葉子，它和<b>上下左右</b>葉子上的螢火蟲就會<b>互換</b>。亮著的會睡著，睡著的會亮起來。<b>讓牠們全部睡著吧。</b>", "b1k": "讓所有螢火蟲睡著吧", "b1ok": "晚安！", "b2t": "順序隨意，點兩次就復原", "b2b": "點的<b>順序沒有關係</b>。同一片葉子<b>點兩次就會復原</b>。所以答案只是「哪些葉子各點一次」。用<b>最少步數</b>解開得★★★。", "b2k": "點兩處讓牠們睡著", "b2ok": "太棒了！", "tk": "看光的形狀想一想，讓螢火蟲睡著吧", "ok": "解開了！", "finB": "規則就到這裡。先從第1關開始，讓螢火蟲睡著吧。"},
  "ko": {"intro": "반딧불이의 밤이란", "origin": "미국(1995년 전자 게임)", "players": "1인", "time": "한 문제 1~5분", "hist": "빛을 탭으로 바꿔 모두 끄는 퍼즐은 1995년 미국에서 전자 게임으로 나와 전 세계로 퍼졌어요. 누르는 순서는 상관없고, 같은 곳을 두 번 누르면 원래대로 돌아가요. 이 성질 덕분에 풀 수 있는지, 최소 몇 수인지를 계산으로 구할 수 있는 것으로도 알려져 있어요.", "win": "모든 반딧불이를 재우면(빛을 다 끄면) 클리어. 잎을 탭하면 그 잎과 위아래 왼쪽 오른쪽 잎의 반딧불이가 바뀌어요. 빛나면 잠들고, 잠들어 있으면 빛나요. 최소 수로 클리어하면 ★★★.", "cult": "여름밤 물가에서 빛나는 반딧불이를 바라보는 '호타루가리'는 일본에서 예로부터 사랑받아 온 여름의 즐거움이에요. 북적이며 빛나는 반딧불이들을 하나씩 조용히 재워 봐요.", "b1t": "잎을 탭", "b1b": "잎을 <b>탭</b>하면 그 잎과 <b>위아래 왼쪽 오른쪽</b> 잎의 반딧불이가 <b>바뀌어요</b>. 빛나면 잠들고, 잠들어 있으면 빛나요. <b>모두 재워 봐요.</b>", "b1k": "반딧불이를 모두 재워 봐요", "b1ok": "잘 자요!", "b2t": "순서는 자유, 두 번이면 원래대로", "b2b": "탭하는 <b>순서는 상관없어요</b>. 같은 잎을 <b>두 번 탭하면 원래대로</b>. 그래서 답은 '어느 잎을 한 번씩 탭할지'뿐이에요. <b>최소 수</b>로 풀면 ★★★.", "b2k": "두 곳을 탭해서 재워 봐요", "b2ok": "훌륭해요!", "tk": "빛의 모양을 보고 생각해서 반딧불이를 재워 봐요", "ok": "풀었어요!", "finB": "규칙은 여기까지예요. 먼저 스테이지 1부터 반딧불이를 재워 봐요."},
  "es": {"intro": "¿Qué es Noche de luciérnagas?", "origin": "Estados Unidos (juego electrónico, 1995)", "players": "1 jugador", "time": "1–5 min por puzle", "hist": "El puzle de tocar luces para apagarlas todas salió como juego electrónico en Estados Unidos en 1995 y se extendió por todo el mundo. El orden de las pulsaciones no importa, y pulsar dos veces el mismo sitio lo deshace; por eso se puede calcular si tiene solución y cuál es el mínimo de pulsaciones.", "win": "Duerme a todas las luciérnagas (todas las luces apagadas) para superarlo. Tocar una hoja cambia la luciérnaga de esa hoja y las de arriba, abajo, izquierda y derecha: la que brilla se duerme y la dormida brilla. Supéralo con el mínimo de toques para ★★★.", "cult": "Contemplar luciérnagas brillando junto al agua en una noche de verano, el “hotaru-gari”, es desde hace mucho un placer veraniego en Japón. Calma a las inquietas luciérnagas y duérmelas una a una.", "b1t": "Toca una hoja", "b1b": "<b>Toca</b> una hoja: las luciérnagas de esa hoja y de las de <b>arriba, abajo, izquierda y derecha</b> <b>cambian</b>. La que brilla se duerme y la dormida brilla. <b>Duérmelas a todas.</b>", "b1k": "Duerme a todas las luciérnagas", "b1ok": "¡Buenas noches!", "b2t": "Cualquier orden; dos veces lo deshace", "b2b": "El <b>orden de los toques no importa</b>, y tocar la misma hoja <b>dos veces lo deshace</b>. Así que una respuesta es solo qué hojas tocar una vez cada una. Resuélvelo con el <b>mínimo de toques</b> para ★★★.", "b2k": "Dos toques las duermen", "b2ok": "¡Muy bien!", "tk": "Lee la forma de la luz y duérmelas", "ok": "¡Resuelto!", "finB": "Esas son todas las reglas. Empieza por la fase 1 y duerme a tus primeras luciérnagas."},
  "fr": {"intro": "Qu'est-ce que Nuit des lucioles ?", "origin": "États-Unis (jeu électronique, 1995)", "players": "1 joueur", "time": "1 à 5 min par puzzle", "hist": "Le puzzle où l'on touche des lumières pour toutes les éteindre est sorti comme jeu électronique aux États-Unis en 1995, puis s'est répandu dans le monde entier. L'ordre des appuis n'a pas d'importance, et appuyer deux fois au même endroit annule l'effet : c'est pourquoi on peut calculer s'il a une solution et le nombre minimal d'appuis.", "win": "Endormez toutes les lucioles (toutes les lumières éteintes) pour réussir. Toucher une feuille change la luciole qui s'y trouve et celles du haut, du bas, de gauche et de droite : une luciole allumée s'endort, une endormie s'allume. Réussissez en un minimum de coups pour ★★★.", "cult": "Regarder les lucioles briller au bord de l'eau par une nuit d'été, le « hotaru-gari », est depuis longtemps un plaisir estival au Japon. Apaisez les lucioles agitées et endormez-les une à une.", "b1t": "Touchez une feuille", "b1b": "<b>Touchez</b> une feuille : les lucioles qui s'y trouvent et sur les feuilles <b>du haut, du bas, de gauche et de droite</b> <b>s'inversent</b>. Une luciole allumée s'endort, une endormie s'allume. <b>Endormez-les toutes.</b>", "b1k": "Endormez toutes les lucioles", "b1ok": "Bonne nuit !", "b2t": "Ordre libre ; deux fois annule", "b2b": "L'<b>ordre des touchers n'a pas d'importance</b>, et toucher la même feuille <b>deux fois annule l'effet</b>. Une réponse, c'est donc juste quelles feuilles toucher une fois chacune. Résolvez-le en un <b>minimum de coups</b> pour ★★★.", "b2k": "Deux touchers suffisent pour les endormir", "b2ok": "Bravo !", "tk": "Lisez la forme de la lueur et endormez-les", "ok": "Résolu !", "finB": "C'est tout pour les règles. Commencez par le niveau 1 et endormez vos premières lucioles."},
  "pt": {"intro": "O que é Noite de vaga-lumes?", "origin": "Estados Unidos (jogo eletrônico, 1995)", "players": "1 jogador", "time": "1–5 min por quebra-cabeça", "hist": "O quebra-cabeça de tocar luzes para apagar todas saiu como jogo eletrônico nos Estados Unidos em 1995 e se espalhou pelo mundo. A ordem dos toques não importa, e tocar duas vezes no mesmo lugar desfaz — por isso dá para calcular se há solução e qual o menor número de toques.", "win": "Faça todos os vaga-lumes dormirem (todas as luzes apagadas) para concluir. Tocar numa folha muda o vaga-lume dela e os das folhas de cima, de baixo, da esquerda e da direita: o aceso dorme, o adormecido acende. Conclua com o mínimo de toques para ★★★.", "cult": "Observar vaga-lumes brilhando à beira d'água numa noite de verão, o “hotaru-gari”, é há muito tempo um prazer do verão no Japão. Acalme os vaga-lumes agitados e faça-os dormir um a um.", "b1t": "Toque numa folha", "b1b": "<b>Toque</b> numa folha: os vaga-lumes dela e das folhas <b>de cima, de baixo, da esquerda e da direita</b> <b>se invertem</b>. O aceso dorme, o adormecido acende. <b>Faça todos dormirem.</b>", "b1k": "Faça todos os vaga-lumes dormirem", "b1ok": "Boa noite!", "b2t": "Qualquer ordem; duas vezes desfaz", "b2b": "A <b>ordem dos toques não importa</b>, e tocar na mesma folha <b>duas vezes desfaz</b>. Então a resposta é só quais folhas tocar uma vez cada. Resolva com o <b>mínimo de toques</b> para ★★★.", "b2k": "Dois toques fazem todos dormirem", "b2ok": "Muito bem!", "tk": "Leia a forma da luz e faça-os dormir", "ok": "Resolvido!", "finB": "Essas são todas as regras. Comece pela fase 1 e faça seus primeiros vaga-lumes dormirem."},
  "de": {"intro": "Was ist Glühwürmchennacht?", "origin": "USA (elektronisches Spiel, 1995)", "players": "1 Spieler", "time": "1–5 Min. pro Rätsel", "hist": "Das Rätsel, bei dem man Lichter antippt, bis alle aus sind, erschien 1995 in den Vereinigten Staaten als elektronisches Spiel und verbreitete sich in der ganzen Welt. Die Reihenfolge spielt keine Rolle, und zweimal auf dieselbe Stelle drücken macht es rückgängig – darum lässt sich berechnen, ob es lösbar ist und wie viele Züge mindestens nötig sind.", "win": "Bring alle Glühwürmchen zum Schlafen (alle Lichter aus), um zu gewinnen. Tippst du ein Blatt an, ändern sich das Glühwürmchen darauf und die auf den Blättern oben, unten, links und rechts: Ein leuchtendes schläft ein, ein schlafendes leuchtet. Löse es in den wenigsten Zügen für ★★★.", "cult": "Glühwürmchen in einer Sommernacht am Wasser leuchten zu sehen – „Hotaru-gari“ – ist in Japan seit Langem eine Sommerfreude. Beruhige die munteren Glühwürmchen und bring sie eins nach dem anderen zum Schlafen.", "b1t": "Tippe ein Blatt an", "b1b": "<b>Tippe</b> ein Blatt an: Die Glühwürmchen darauf und auf den Blättern <b>oben, unten, links und rechts</b> <b>wechseln</b>. Ein leuchtendes schläft ein, ein schlafendes leuchtet. <b>Bring alle zum Schlafen.</b>", "b1k": "Bring alle Glühwürmchen zum Schlafen", "b1ok": "Gute Nacht!", "b2t": "Beliebige Reihenfolge; zweimal macht es rückgängig", "b2b": "Die <b>Reihenfolge spielt keine Rolle</b>, und dasselbe Blatt <b>zweimal antippen macht es rückgängig</b>. Eine Lösung ist also nur, welche Blätter je einmal angetippt werden. Löse es in den <b>wenigsten Zügen</b> für ★★★.", "b2k": "Mit zweimal Antippen schlafen sie ein", "b2ok": "Gut gemacht!", "tk": "Lies die Form des Leuchtens und bring sie zum Schlafen", "ok": "Gelöst!", "finB": "Das waren alle Regeln. Fang mit Stufe 1 an und bring deine ersten Glühwürmchen zum Schlafen."},
  "ru": {"intro": "Что такое «Ночь светлячков»?", "origin": "США (электронная игра, 1995)", "players": "1 игрок", "time": "1–5 мин на задачу", "hist": "Головоломка, где нажимают на огоньки, чтобы погасить их все, вышла как электронная игра в США в 1995 году и разошлась по всему миру. Порядок нажатий не важен, а двойное нажатие на одно место всё отменяет — поэтому можно вычислить, есть ли решение и каково наименьшее число нажатий.", "win": "Усыпите всех светлячков (погасите все огни), чтобы пройти уровень. Нажатие на лист меняет светлячка на нём и на листьях сверху, снизу, слева и справа: горящий засыпает, спящий загорается. Пройдите за наименьшее число ходов — ★★★.", "cult": "Любоваться светлячками у воды летней ночью — «хотару-гари» — в Японии издавна любимое летнее удовольствие. Успокойте суетливых светлячков и усыпите их одного за другим.", "b1t": "Нажмите на лист", "b1b": "<b>Нажмите</b> на лист: светлячки на нём и на листьях <b>сверху, снизу, слева и справа</b> <b>переключаются</b>. Горящий засыпает, спящий загорается. <b>Усыпите всех.</b>", "b1k": "Усыпите всех светлячков", "b1ok": "Спокойной ночи!", "b2t": "Порядок любой; дважды — отмена", "b2b": "<b>Порядок нажатий не важен</b>, а нажатие на тот же лист <b>дважды всё отменяет</b>. Значит, ответ — это просто какие листья нажать по одному разу. Решите за <b>наименьшее число ходов</b> — ★★★.", "b2k": "Два нажатия — и все спят", "b2ok": "Отлично!", "tk": "Прочитайте форму свечения и усыпите их", "ok": "Решено!", "finB": "Это все правила. Начните с уровня 1 и усыпите первых светлячков."},
  "tr": {"intro": "Ateş Böceği Gecesi nedir?", "origin": "ABD (elektronik oyun, 1995)", "players": "1 oyuncu", "time": "Bulmaca başı 1–5 dk", "hist": "Işıklara dokunarak hepsini söndürme bulmacası 1995'te Amerika Birleşik Devletleri'nde elektronik bir oyun olarak çıktı ve dünyaya yayıldı. Basma sırası önemli değildir, aynı yere iki kez basmak onu geri alır; bu yüzden çözülüp çözülemeyeceği ve en az kaç basış gerektiği hesapla bulunabilir.", "win": "Bütün ateş böceklerini uyut (tüm ışıklar sönsün), bölüm biter. Bir yaprağa dokunmak, üstündeki ve üst, alt, sol, sağ yapraklardaki ateş böceklerini değiştirir: parlayan uyur, uyuyan parlar. En az dokunuşla bitirirsen ★★★.", "cult": "Bir yaz gecesi su kenarında parlayan ateş böceklerini izlemek, “hotaru-gari”, Japonya'da uzun zamandır sevilen bir yaz keyfidir. Telaşlı ateş böceklerini sakinleştir ve onları tek tek uyut.", "b1t": "Bir yaprağa dokun", "b1b": "Bir yaprağa <b>dokun</b>: onun ve <b>üst, alt, sol ve sağ</b> yaprakların ateş böcekleri <b>değişir</b>. Parlayan uyur, uyuyan parlar. <b>Hepsini uyut.</b>", "b1k": "Bütün ateş böceklerini uyut", "b1ok": "İyi geceler!", "b2t": "Sıra serbest; iki kez geri alır", "b2b": "Dokunma <b>sırası önemli değildir</b> ve aynı yaprağa <b>iki kez dokunmak onu geri alır</b>. Yani cevap yalnızca hangi yapraklara birer kez dokunulacağıdır. <b>En az dokunuşla</b> çözersen ★★★.", "b2k": "İki dokunuş hepsini uyutur", "b2ok": "Harika!", "tk": "Işığın şeklini oku ve onları uyut", "ok": "Çözüldü!", "finB": "Kurallar bu kadar. 1. bölümden başla ve ilk ateş böceklerini uyut."},
  "id": {"intro": "Apa itu Malam Kunang-Kunang?", "origin": "Amerika Serikat (permainan elektronik, 1995)", "players": "1 pemain", "time": "1–5 menit per soal", "hist": "Teka-teki mengetuk lampu sampai semuanya padam ini dirilis sebagai permainan elektronik di Amerika Serikat pada 1995 dan menyebar ke seluruh dunia. Urutan tekanan tidak penting, dan menekan tempat yang sama dua kali membatalkannya — karena itulah bisa atau tidaknya diselesaikan, serta jumlah tekanan paling sedikit, dapat dihitung.", "win": "Tidurkan semua kunang-kunang (semua cahaya padam) untuk menang. Mengetuk daun mengubah kunang-kunang di daun itu dan di daun atas, bawah, kiri, dan kanan: yang menyala tertidur, yang tidur menyala. Selesaikan dengan ketukan paling sedikit untuk ★★★.", "cult": "Menikmati kunang-kunang yang bercahaya di tepi air pada malam musim panas, “hotaru-gari”, sudah lama menjadi kesenangan musim panas di Jepang. Tenangkan kunang-kunang yang ramai itu dan tidurkan satu per satu.", "b1t": "Ketuk daun", "b1b": "<b>Ketuk</b> daun: kunang-kunang di daun itu dan di daun <b>atas, bawah, kiri, dan kanan</b> <b>bertukar</b>. Yang menyala tertidur, yang tidur menyala. <b>Tidurkan semuanya.</b>", "b1k": "Tidurkan semua kunang-kunang", "b1ok": "Selamat tidur!", "b2t": "Urutan bebas; dua kali membatalkan", "b2b": "<b>Urutan ketukan tidak penting</b>, dan mengetuk daun yang sama <b>dua kali membatalkannya</b>. Jadi jawabannya hanyalah daun mana yang diketuk masing-masing sekali. Selesaikan dengan <b>ketukan paling sedikit</b> untuk ★★★.", "b2k": "Dua ketukan menidurkan semuanya", "b2ok": "Hebat!", "tk": "Baca bentuk cahayanya lalu tidurkan mereka", "ok": "Terpecahkan!", "finB": "Itu saja aturannya. Mulailah dari tahap 1 dan tidurkan kunang-kunang pertamamu."},
  "hi": {"intro": "जुगनुओं की रात क्या है?", "origin": "संयुक्त राज्य अमेरिका (1995 का इलेक्ट्रॉनिक खेल)", "players": "1 खिलाड़ी", "time": "हर पहेली 1–5 मिनट", "hist": "रोशनी पर टैप करके सबको बुझाने वाली यह पहेली 1995 में संयुक्त राज्य अमेरिका में एक इलेक्ट्रॉनिक खेल के रूप में आई और दुनिया भर में फैल गई। दबाने का क्रम मायने नहीं रखता, और एक ही जगह दो बार दबाने से पहले जैसा हो जाता है — इसीलिए यह हल हो सकती है या नहीं, और कम से कम कितनी बार दबाना होगा, यह गणना से निकाला जा सकता है।", "win": "सारे जुगनुओं को सुला दें (सारी रोशनी बुझा दें), तो पहेली पूरी। पत्ते पर टैप करने से उस पर और ऊपर, नीचे, बाएँ, दाएँ के पत्तों पर बैठे जुगनू बदलते हैं: चमकता जुगनू सो जाता है, सोया हुआ चमकने लगता है। कम से कम टैप में पूरा करें, ★★★ पाएँ।", "cult": "गर्मी की रात में पानी के किनारे चमकते जुगनुओं को निहारना, जिसे “होतारु-गारी” कहते हैं, जापान में लंबे समय से गर्मियों का एक प्यारा आनंद रहा है। चहकते-चमकते जुगनुओं को शांत करें और एक-एक करके सुला दें।", "b1t": "पत्ते पर टैप करें", "b1b": "पत्ते पर <b>टैप</b> करें: उस पर और <b>ऊपर, नीचे, बाएँ और दाएँ</b> के पत्तों पर बैठे जुगनू <b>बदल जाते हैं</b>। चमकता जुगनू सो जाता है, सोया हुआ चमकने लगता है। <b>सबको सुला दें।</b>", "b1k": "सारे जुगनुओं को सुला दें", "b1ok": "शुभ रात्रि!", "b2t": "कोई भी क्रम; दो बार में पहले जैसा", "b2b": "टैप का <b>क्रम मायने नहीं रखता</b>, और एक ही पत्ते पर <b>दो बार टैप करने से पहले जैसा</b> हो जाता है। इसलिए उत्तर बस इतना है कि किन पत्तों पर एक-एक बार टैप करना है। <b>कम से कम टैप</b> में हल करें, ★★★ पाएँ।", "b2k": "दो टैप में सबको सुला दें", "b2ok": "शाबाश!", "tk": "रोशनी का आकार पढ़ें और उन्हें सुला दें", "ok": "हल हो गया!", "finB": "नियम बस इतने ही हैं। चरण 1 से शुरू करें और अपने पहले जुगनुओं को सुलाएँ।"},
  "ar": {"intro": "ما هي ليلة اليراعات؟", "origin": "الولايات المتحدة (لعبة إلكترونية، 1995)", "players": "لاعب واحد", "time": "1–5 دقائق لكل لغز", "hist": "لغز النقر على الأضواء لإطفائها كلها صدر بوصفه لعبة إلكترونية في الولايات المتحدة عام 1995 وانتشر في أنحاء العالم. ترتيب الضغطات لا يهم، والضغط على المكان نفسه مرتين يلغي أثره، ولهذا يمكن حساب ما إذا كان قابلًا للحل وأقل عدد من الضغطات.", "win": "نوّم كل اليراعات (أطفئ كل الأضواء) لتنجح. النقر على ورقة يغيّر اليراعة التي عليها واليراعات على الأوراق التي فوقها وتحتها وعن يسارها ويمينها: المضيئة تنام، والنائمة تضيء. أنجز اللغز بأقل عدد من النقرات لتنال ★★★.", "cult": "مشاهدة اليراعات وهي تضيء قرب الماء في ليلة صيفية، أو «هوتارو-غاري»، متعة صيفية محبوبة في اليابان منذ زمن بعيد. هدّئ اليراعات النشيطة ونوّمها واحدة تلو الأخرى.", "b1t": "انقر ورقة", "b1b": "<b>انقر</b> ورقة: اليراعات عليها وعلى الأوراق التي <b>فوقها وتحتها وعن يسارها ويمينها</b> <b>تتبدّل</b>. المضيئة تنام، والنائمة تضيء. <b>نوّمها كلها.</b>", "b1k": "نوّم كل اليراعات", "b1ok": "ليلة سعيدة!", "b2t": "أي ترتيب؛ ومرتان تلغيان الأثر", "b2b": "<b>ترتيب النقرات لا يهم</b>، والنقر على الورقة نفسها <b>مرتين يلغي الأثر</b>. فالحل هو فقط أي الأوراق تُنقر مرة واحدة لكل منها. حُلّه <b>بأقل عدد من النقرات</b> لتنال ★★★.", "b2k": "نقرتان تنوّمانها", "b2ok": "رائع!", "tk": "اقرأ شكل الضوء ونوّمها", "ok": "تم الحل!", "finB": "هذه كل القواعد. ابدأ بالمرحلة 1 ونوّم أولى يراعاتك."},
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
  b1: { n: 3, b: '010111010' },
  b2: { n: 3, b: '110101011' },
  f: { n: 5, b: '1110001001000110100111100' },
  d: { n: 5, b: '0000010100101101000001110' },
  c: { n: 5, b: '1000001000010001100011100' },
  t: { n: 3, b: '111011001' },
  hero: { n: 5, b: '1010110101000100011000001' },
};
// pages: t/b/k/ok = word keys (W) or, for the techniques, the game's own words (rule.x / rule.x.l); tq = the page's technique (1–4)
const PAGES = [
  { id: 'intro' },
  { id: 'b1', t: 'b1t', b: 'b1b', k: 'b1k', ok: 'b1ok' },
  { id: 'b2', t: 'b2t', b: 'b2b', k: 'b2k', ok: 'b2ok' },
  { id: 'f', r: 'f', tq: 1 }, { id: 'd', r: 'd', tq: 2 }, { id: 'c', r: 'c', tq: 3 }, { id: 't', r: 't', tq: 4 },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = P => P.r ? w('tk') : w(P.k), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-hotaru-rules';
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
const SCN = ['brook', 'brook', 'paddy', 'bamboo', 'moon', 'hydra', 'dawn', 'brook'];
/* the taps of a page's example, in a person's order: the chase page taps under each glow row by row from the top; the last page taps
   the top row's leaves of the answer first, then chases; the others read whole (or nearly whole) crosses first */
function demoSteps(P, id) {
  const S = HE.solveFrom(P); if (!S) return [];
  if (id === 'c' || id === 't') {
    const L = Int8Array.from(P.init), out = [], n = P.n, tap = i => { out.push(i); for (const j of P.nb[i]) L[j] = (L[j] + 1) % P.q; };
    if (id === 't') for (let c = 0; c < n; c++) for (let k = 0; k < S.x[c]; k++) tap(c);
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n; c++) { const i = r * n + c; while (L[i]) tap(i + n); }
    return out;
  }
  return HE.solveLogic(P).steps.map(c => c.i);
}
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 96 : 110 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58,
    theme: SCN[page] || 'brook', sound: SND, haptics: () => !demoOn && A.DB.vib, preview: () => true,
    onMove: () => { if (demoOn || !live) return; say(''); },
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
  // the technique's first tap is ringed until the first tap goes down
  if (P.tq) { const st = demoSteps(live.P, P.id); if (st.length) live.b.hintAt(st[0], 1, live.P.nb[st[0]]); }
}
/* the example: a ghost fingertip taps the leaves in a person's order; before the first, the shape it is read from is ringed */
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); finger(null);
  const b = live.b, Pz = live.P, steps = demoSteps(Pz, P.id);
  if (!steps.length) return turn(P, my);
  await sleep(500); if (!alive()) return;
  let k = 0;
  for (const i of steps) {
    if (P.tq && !k++) { b.hintAt(i, 1, Pz.nb[i]); await sleep(1500); if (!alive()) return; b.clearHint(); }
    const [x, y] = b.localXY(i);
    finger([x, y], true); await sleep(320); if (!alive()) return; finger([x, y], false, true); await sleep(160); if (!alive()) return;
    b.press(i); finger(null); await sleep(P.id === 'c' || P.id === 't' ? 420 : 520); if (!alive()) return;
  }
  await sleep(2100); if (!alive()) return;
  turn(P, my);
}
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a small meadow whose fireflies are put to sleep by themselves (silent), then wake and start again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero), steps = demoSteps(Pz, 'hero');
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'hydra' : 'brook', sound: null, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
  hero = { b };
  const loop = async () => { if (gen !== my || !hero) return; for (const i of steps) { await sleep(fin ? 260 : 620); if (gen !== my || !hero) return; b.press(i); } };
  requestAnimationFrame(() => { if (gen !== my) return; b.load(Pz); setTimeout(loop, 600); });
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
window.HotaruRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
