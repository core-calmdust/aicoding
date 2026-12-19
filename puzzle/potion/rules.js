/* まぜまぜポーション — the rules course: what the game is, how to pour, the empty bottle, then the four tricks of the levels
   (まとめる・あきびん・ならべかえ・さきよみ), each SHOWN first on real bottles (the shortest pours, a ghost fingertip on each bottle),
   then handed over: sort them. Built on ひとふでライン's course view (the same dialog, steps line, paper stage).
   Done steps: localStorage 'aicoding-potion-rules'. */
(function () {
'use strict';
const A = window.PotionApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  "ja": {"mC": "<b>同じ色の上</b>か<b>空のびん</b>へだけそそげます。4段そろうと栓がされます。", "eC": "下の色を出すには、上の色を<b>あきびん</b>へ一時あずけます。", "rC": "どれを先にまとめるかで手数が変わります。早く<b>びんが空く順</b>を探そう。", "tC": "あきびんを使い切ると行き止まりに。そそぐ前に<b>2〜3手先</b>を読もう。", "intro": "まぜまぜポーションとは", "origin": "世界（スマートフォンで広まったパズル）", "players": "1人", "time": "1問 1〜10分", "hist": "色ごとに液体を注ぎ分けて、びん1本を1色にそろえるこのパズルは、近年スマートフォンのゲームとして世界中に広まりました。運の要素はなく、注ぐ順番を読むだけで解けます。このゲームでは、どの問題も「最短で何手か」を計算してあり、最短でそろえると★3です。", "win": "びんの一番上の色は、空のびんか、同じ色が一番上のびんへそそげます（入るだけ移ります）。すべてのびんを、空か1色4段だけにすればクリア。", "cult": "昔話の魔女や魔法使いは、ろうそくの灯りで薬を煮て、できたポーションを色ごとに棚へ並べました。見習いになって、ポーションを色ごとに分け、栓をしていきましょう。", "b1t": "そそいでみよう", "b1b": "びんを<b>タップ</b>して持ち上げ、そそぎたいびんを<b>タップ</b>。一番上の色が、<b>同じ色の上</b>か<b>空のびん</b>へ移ります。", "b1k": "同じ色どうしをまとめよう", "b1ok": "栓がされました！", "b2t": "あきびんを使う", "b2b": "下の色を出したいときは、上の色を<b>あきびん</b>へ一時あずけます。最後はすべてのびんを<b>空か1色</b>に。", "b2k": "あきびんを使ってそろえよう", "b2ok": "お見事！", "tk": "光ったびんから考えて、そろえよう", "ok": "そろいました！", "finB": "ルールはここまで。さあ見習いさん、ステージ1からポーションをそろえてみましょう。"},
  "en": {"mC": "Pour only onto <b>the same colour</b> or into <b>an empty bottle</b>. Four alike and it's corked.", "eC": "To reach a colour underneath, park the top one in <b>an empty bottle</b>.", "rC": "Which colour you gather first changes the count. Find the order that <b>empties a bottle</b> soonest.", "tC": "Use up the empty bottles and you're stuck. Think <b>2–3 pours ahead</b>.", "intro": "What is Potion Mix-Up?", "origin": "Worldwide (a puzzle spread on phones)", "players": "1 player", "time": "1–10 min a puzzle", "hist": "This puzzle of pouring liquids apart until each bottle holds one colour spread around the world as a phone game in recent years. There is no luck in it, only the order of the pours. Every puzzle here has its fewest number of pours worked out; sort it in that many for ★3.", "win": "The top colour of a bottle can be poured into an empty bottle or onto the same colour (as much as fits moves). Make every bottle empty or four layers of one colour to clear.", "cult": "In old tales, witches and wizards brewed their potions by candlelight and kept them sorted by colour on their shelves. Be the apprentice here: sort the potions by colour and cork them one by one.", "b1t": "Pour", "b1b": "<b>Tap</b> a bottle to lift it, then <b>tap</b> the bottle to pour into. The top colour moves <b>onto the same colour</b> or <b>into an empty bottle</b>.", "b1k": "Bring each colour together", "b1ok": "Corked!", "b2t": "Use the empty bottle", "b2b": "When the colour you need is underneath, <b>park the top one in the empty bottle</b>. In the end every bottle is <b>empty or one colour</b>.", "b2k": "Sort them with the empty bottle", "b2ok": "Well done!", "tk": "Start from the glowing bottles and sort them", "ok": "Sorted!", "finB": "That’s all the rules. Now, apprentice, start with stage 1 and sort your first potions."},
  "zh": {"mC": "只能倒在<b>同色上</b>或<b>空瓶</b>里。凑满4层就盖上瓶塞。", "eC": "想取出下面的颜色，就把上面的先暂放到<b>空瓶</b>里。", "rC": "先合并哪一个，步数会不同。找出<b>最快腾空瓶子</b>的顺序。", "tC": "空瓶用完就走投无路了。倒之前先想好<b>后面2〜3步</b>。", "intro": "什么是混混药水", "origin": "世界各地（在智能手机上流行的谜题）", "players": "1人", "time": "每题1～10分钟", "hist": "把液体按颜色分倒、让每个瓶子只剩一种颜色的这种谜题，近年作为手机游戏风靡全球。它没有运气成分，只靠推敲倒的顺序就能解开。本游戏的每道题都算好了“最少几步”，用最少步数完成可得★3。", "win": "瓶子最上面的颜色可以倒进空瓶，或倒在最上面是同色的瓶子里（能装多少就移多少）。让所有瓶子都变成空瓶或同色4层即可过关。", "cult": "在古老的传说里，魔女和魔法师在烛光下熬制药水，再把它们按颜色排在架子上。来当一回见习生，把药水按颜色分好，一瓶瓶盖上瓶塞吧。", "b1t": "倒倒看", "b1b": "<b>点</b>一下瓶子把它拿起，再<b>点</b>要倒入的瓶子。最上面的颜色会移到<b>同色上面</b>或<b>空瓶</b>里。", "b1k": "把同色归到一起吧", "b1ok": "盖上瓶塞了！", "b2t": "使用空瓶", "b2b": "想取出下面的颜色时，就把上面的颜色<b>暂放到空瓶</b>里。最后让所有瓶子都变成<b>空瓶或单一颜色</b>。", "b2k": "利用空瓶整理好吧", "b2ok": "漂亮！", "tk": "从发光的瓶子开始想，整理好吧", "ok": "整理好了！", "finB": "规则就到这里。见习生，先从第1关开始整理药水吧。"},
  "zh-TW": {"mC": "只能倒在<b>同色上</b>或<b>空瓶</b>裡。湊滿4層就蓋上瓶塞。", "eC": "想取出下面的顏色，就把上面的先暫放到<b>空瓶</b>裡。", "rC": "先合併哪一個，步數會不同。找出<b>最快騰空瓶子</b>的順序。", "tC": "空瓶用完就無路可走了。倒之前先想好<b>後面2〜3步</b>。", "intro": "什麼是混混藥水", "origin": "世界各地（在智慧型手機上流行的益智遊戲）", "players": "1人", "time": "每題1～10分鐘", "hist": "把液體依顏色分倒、讓每個瓶子只剩一種顏色的這種益智遊戲，近年以手機遊戲的形式風靡全球。它沒有運氣成分，只要推敲倒的順序就能解開。本遊戲的每一題都算好了「最少幾步」，用最少步數完成可得★3。", "win": "瓶子最上面的顏色可以倒進空瓶，或倒在最上面是同色的瓶子裡（裝得下多少就移多少）。讓所有瓶子都變成空瓶或同色4層就過關。", "cult": "在古老的傳說裡，魔女和魔法師在燭光下熬製藥水，再把它們依顏色排在架上。來當一回見習生，把藥水依顏色分好，一瓶瓶塞上瓶塞吧。", "b1t": "倒倒看", "b1b": "<b>點</b>一下瓶子把它拿起來，再<b>點</b>要倒進去的瓶子。最上面的顏色會移到<b>同色上面</b>或<b>空瓶</b>裡。", "b1k": "把同色集中在一起吧", "b1ok": "塞上瓶塞了！", "b2t": "使用空瓶", "b2b": "想拿出下面的顏色時，就把上面的顏色<b>暫放到空瓶</b>裡。最後讓所有瓶子都變成<b>空瓶或單一顏色</b>。", "b2k": "利用空瓶整理好吧", "b2ok": "漂亮！", "tk": "從發光的瓶子開始想，整理好吧", "ok": "整理好了！", "finB": "規則就到這裡。見習生，先從第1關開始整理藥水吧。"},
  "ko": {"mC": "<b>같은 색 위</b>나 <b>빈 병</b>에만 부을 수 있어요. 4칸이 차면 마개가 닫혀요.", "eC": "아래 색을 꺼내려면 위의 색을 <b>빈 병</b>에 잠시 맡겨요.", "rC": "무엇을 먼저 모으느냐로 횟수가 달라져요. <b>병이 빨리 비는 순서</b>를 찾아요.", "tC": "빈 병을 다 쓰면 막혀요. 붓기 전에 <b>2~3수 앞</b>을 읽어요.", "intro": "뒤죽박죽 포션이란", "origin": "세계 (스마트폰으로 퍼진 퍼즐)", "players": "1명", "time": "1문제 1~10분", "hist": "색깔별로 액체를 나눠 부어 병 하나를 한 가지 색으로 맞추는 이 퍼즐은 최근 스마트폰 게임으로 전 세계에 퍼졌습니다. 운의 요소는 없고, 붓는 순서를 읽기만 하면 풀 수 있습니다. 이 게임에서는 모든 문제의 ‘최소 몇 번인지’를 계산해 두었고, 최소로 맞추면 ★3입니다.", "win": "병 맨 위의 색은 빈 병이나, 맨 위가 같은 색인 병에 부을 수 있습니다(들어가는 만큼 옮겨집니다). 모든 병을 빈 병이나 한 색 4칸으로 만들면 클리어.", "cult": "옛이야기 속 마녀와 마법사는 촛불 아래에서 물약을 달이고, 색깔별로 선반에 늘어놓았습니다. 견습생이 되어 포션을 색깔별로 나누고, 하나씩 마개를 닫아 봅시다.", "b1t": "부어 보자", "b1b": "병을 <b>탭</b>해 들어 올리고, 부을 병을 <b>탭</b>. 맨 위의 색이 <b>같은 색 위</b>나 <b>빈 병</b>으로 옮겨집니다.", "b1k": "같은 색끼리 모아 보세요", "b1ok": "마개가 닫혔어요!", "b2t": "빈 병 쓰기", "b2b": "아래 색을 꺼내고 싶을 때는 위의 색을 <b>빈 병에 잠시 맡깁니다</b>. 마지막엔 모든 병을 <b>비우거나 한 색</b>으로.", "b2k": "빈 병을 써서 맞춰 보세요", "b2ok": "훌륭해요!", "tk": "빛나는 병부터 생각해 맞춰 보세요", "ok": "다 맞췄어요!", "finB": "규칙은 여기까지. 자, 견습생님, 스테이지 1부터 포션을 맞춰 보세요."},
  "es": {"mC": "Solo puedes verter sobre <b>el mismo color</b> o en <b>una botella vacía</b>. Con cuatro iguales, se tapa.", "eC": "Para sacar un color de abajo, deja el de arriba en <b>una botella vacía</b>.", "rC": "El color que juntas primero cambia la cuenta. Busca el orden que <b>vacía una botella</b> antes.", "tC": "Sin botellas vacías te atascas. Piensa <b>2 o 3 vertidos</b> por delante.", "intro": "¿Qué es Pociones revueltas?", "origin": "Mundial (un puzle difundido en móviles)", "players": "1 jugador", "time": "1–10 min por reto", "hist": "Este puzle de verter líquidos hasta que cada botella tenga un solo color se extendió por el mundo como juego para móviles en los últimos años. No hay suerte, solo el orden de los vertidos. Cada reto de aquí tiene calculado su mínimo de vertidos; resuélvelo en ese número para ★3.", "win": "El color de arriba de una botella se puede verter en una botella vacía o sobre el mismo color (se mueve todo lo que quepa). Deja cada botella vacía o con cuatro capas de un color para ganar.", "cult": "En los cuentos de antaño, brujas y magos preparaban sus pociones a la luz de las velas y las guardaban en sus estantes ordenadas por color. Hazte aprendiz: ordena las pociones por color y tápalas una a una.", "b1t": "Vierte", "b1b": "<b>Toca</b> una botella para levantarla y luego <b>toca</b> la botella donde verter. El color de arriba pasa <b>sobre el mismo color</b> o <b>a una botella vacía</b>.", "b1k": "Junta cada color", "b1ok": "¡Tapada!", "b2t": "Usa la botella vacía", "b2b": "Si el color que necesitas está debajo, <b>deja el de arriba en la botella vacía</b>. Al final, cada botella queda <b>vacía o de un color</b>.", "b2k": "Ordénalas con la botella vacía", "b2ok": "¡Muy bien!", "tk": "Empieza por las botellas que brillan y ordénalas", "ok": "¡Ordenado!", "finB": "Esas son todas las reglas. Ahora, aprendiz, empieza por la fase 1 y ordena tus primeras pociones."},
  "fr": {"mC": "On verse seulement sur <b>la même couleur</b> ou dans <b>un flacon vide</b>. Quatre pareilles : bouchon.", "eC": "Pour atteindre une couleur du dessous, posez celle du dessus dans <b>un flacon vide</b>.", "rC": "La couleur réunie en premier change le compte. Cherchez l’ordre qui <b>vide un flacon</b> au plus tôt.", "tC": "Sans flacon vide, on est bloqué. Pensez <b>2 ou 3 coups</b> à l’avance.", "intro": "Qu’est-ce que Potions en pagaille ?", "origin": "Monde entier (un casse-tête répandu sur mobile)", "players": "1 joueur", "time": "1 à 10 min par grille", "hist": "Ce casse-tête où l’on sépare des liquides jusqu’à ce que chaque flacon n’ait qu’une couleur s’est répandu dans le monde comme jeu mobile ces dernières années. Aucune chance n’entre en jeu, seulement l’ordre des versements. Chaque grille ici a son minimum de versements calculé ; triez-la en autant pour ★3.", "win": "La couleur du dessus d’un flacon se verse dans un flacon vide ou sur la même couleur (tout ce qui tient passe). Rendez chaque flacon vide ou rempli de quatre couches d’une couleur pour réussir.", "cult": "Dans les contes d’autrefois, sorcières et magiciens préparaient leurs potions à la lueur des chandelles et les rangeaient par couleur sur leurs étagères. À votre tour d’être l’apprenti : triez les potions par couleur et bouchez-les une à une.", "b1t": "Versez", "b1b": "<b>Touchez</b> un flacon pour le soulever, puis <b>touchez</b> celui où verser. La couleur du dessus passe <b>sur la même couleur</b> ou <b>dans un flacon vide</b>.", "b1k": "Réunissez chaque couleur", "b1ok": "Bouché !", "b2t": "Utilisez le flacon vide", "b2b": "Si la couleur voulue est dessous, <b>garez celle du dessus dans le flacon vide</b>. À la fin, chaque flacon est <b>vide ou d’une seule couleur</b>.", "b2k": "Triez-les avec le flacon vide", "b2ok": "Bravo !", "tk": "Partez des flacons qui brillent et triez-les", "ok": "Trié !", "finB": "C’est tout pour les règles. À vous, apprenti : commencez par le niveau 1 et triez vos premières potions."},
  "pt": {"mC": "Só se despeja sobre <b>a mesma cor</b> ou num <b>frasco vazio</b>. Com quatro iguais, ele é tampado.", "eC": "Para chegar a uma cor de baixo, deixe a de cima num <b>frasco vazio</b>.", "rC": "A cor que você junta primeiro muda a contagem. Ache a ordem que <b>esvazia um frasco</b> antes.", "tC": "Sem frascos vazios, você trava. Pense <b>2 ou 3 jogadas</b> à frente.", "intro": "O que é Poções misturadas?", "origin": "Mundial (um quebra-cabeça popular no celular)", "players": "1 jogador", "time": "1–10 min por desafio", "hist": "Este quebra-cabeça de despejar líquidos até cada frasco ter uma só cor se espalhou pelo mundo como jogo de celular nos últimos anos. Não há sorte, só a ordem dos despejos. Cada desafio aqui tem seu mínimo de despejos calculado; organize nesse número para ★3.", "win": "A cor do topo de um frasco pode ir para um frasco vazio ou sobre a mesma cor (passa tudo o que couber). Deixe cada frasco vazio ou com quatro camadas de uma cor para vencer.", "cult": "Nos contos antigos, bruxas e magos preparavam suas poções à luz de velas e as guardavam nas prateleiras, separadas por cor. Seja o aprendiz: separe as poções por cor e tampe-as uma a uma.", "b1t": "Despeje", "b1b": "<b>Toque</b> num frasco para erguê-lo e depois <b>toque</b> no frasco onde despejar. A cor do topo vai <b>para cima da mesma cor</b> ou <b>para um frasco vazio</b>.", "b1k": "Junte cada cor", "b1ok": "Tampado!", "b2t": "Use o frasco vazio", "b2b": "Se a cor de que precisa estiver embaixo, <b>guarde a de cima no frasco vazio</b>. No fim, cada frasco fica <b>vazio ou de uma cor</b>.", "b2k": "Organize com o frasco vazio", "b2ok": "Muito bem!", "tk": "Comece pelos frascos que brilham e organize", "ok": "Organizado!", "finB": "Essas são todas as regras. Agora, aprendiz, comece pela fase 1 e organize suas primeiras poções."},
  "de": {"mC": "Gießen geht nur auf <b>dieselbe Farbe</b> oder in <b>eine leere Flasche</b>. Vier gleiche: Korken drauf.", "eC": "Um an eine Farbe darunter zu kommen, parke die obere in <b>einer leeren Flasche</b>.", "rC": "Welche Farbe du zuerst sammelst, ändert die Zahl der Züge. Such die Reihenfolge, die <b>eine Flasche</b> am schnellsten <b>leert</b>.", "tC": "Ohne leere Flaschen steckst du fest. Denk <b>2–3 Züge voraus</b>.", "intro": "Was ist Trank-Wirrwarr?", "origin": "Weltweit (ein Rätsel, das sich auf Handys verbreitet hat)", "players": "1 Person", "time": "1–10 Min. pro Rätsel", "hist": "Dieses Rätsel, bei dem man Flüssigkeiten umgießt, bis jede Flasche nur eine Farbe hat, hat sich in den letzten Jahren als Handyspiel weltweit verbreitet. Glück spielt keine Rolle, nur die Reihenfolge der Güsse. Für jedes Rätsel hier ist die geringste Zahl an Güssen berechnet; schaffst du es damit, gibt es ★3.", "win": "Die oberste Farbe einer Flasche lässt sich in eine leere Flasche oder auf dieselbe Farbe gießen (es fließt so viel, wie passt). Ist jede Flasche leer oder mit vier Schichten einer Farbe gefüllt, ist es geschafft.", "cult": "In alten Märchen brauten Hexen und Zauberer ihre Tränke bei Kerzenlicht und stellten sie nach Farben sortiert ins Regal. Werde zum Lehrling: Sortiere die Tränke nach Farbe und verkorke sie einen nach dem anderen.", "b1t": "Gießen", "b1b": "<b>Tippe</b> eine Flasche an, um sie zu heben, dann <b>tippe</b> die Flasche zum Eingießen an. Die oberste Farbe fließt <b>auf dieselbe Farbe</b> oder <b>in eine leere Flasche</b>.", "b1k": "Bring jede Farbe zusammen", "b1ok": "Verkorkt!", "b2t": "Nutze die leere Flasche", "b2b": "Liegt die gesuchte Farbe unten, <b>park die obere in der leeren Flasche</b>. Am Ende ist jede Flasche <b>leer oder einfarbig</b>.", "b2k": "Sortiere sie mit der leeren Flasche", "b2ok": "Gut gemacht!", "tk": "Fang bei den leuchtenden Flaschen an und sortiere", "ok": "Sortiert!", "finB": "Das sind alle Regeln. Nun, Lehrling, fang mit Stufe 1 an und sortiere deine ersten Tränke."},
  "ru": {"mC": "Лить можно только на <b>тот же цвет</b> или в <b>пустую бутылку</b>. Четыре одинаковых — пробка.", "eC": "Чтобы добраться до нижнего цвета, отлейте верхний в <b>пустую бутылку</b>.", "rC": "От того, что собрать первым, зависит число ходов. Ищите порядок, который <b>быстрее освободит бутылку</b>.", "tC": "Без пустых бутылок — тупик. Думайте на <b>2–3 хода вперёд</b>.", "intro": "Что такое «Перепутанные зелья»?", "origin": "Весь мир (головоломка, разошедшаяся по смартфонам)", "players": "1 игрок", "time": "1–10 мин на задачу", "hist": "Эта головоломка, где жидкости переливают, пока в каждом флаконе не останется один цвет, в последние годы разошлась по миру как игра для смартфонов. Удачи в ней нет — только порядок переливаний. Для каждой задачи здесь рассчитано наименьшее число ходов; уложитесь в него — получите ★3.", "win": "Верхний цвет флакона можно перелить в пустой флакон или на такой же цвет (переходит столько, сколько влезет). Сделайте каждый флакон пустым или с четырьмя слоями одного цвета — и задача решена.", "cult": "В старых сказках ведьмы и чародеи варили зелья при свечах и расставляли их на полках по цветам. Станьте учеником: разберите зелья по цветам и закупорьте их одно за другим.", "b1t": "Переливаем", "b1b": "<b>Коснитесь</b> флакона, чтобы поднять его, затем <b>коснитесь</b> того, куда лить. Верхний цвет перейдёт <b>на такой же цвет</b> или <b>в пустой флакон</b>.", "b1k": "Соберите каждый цвет вместе", "b1ok": "Закупорено!", "b2t": "Пустой флакон в деле", "b2b": "Если нужный цвет внизу, <b>отставьте верхний в пустой флакон</b>. В конце каждый флакон <b>пуст или одного цвета</b>.", "b2k": "Разберите с помощью пустого флакона", "b2ok": "Отлично!", "tk": "Начните со светящихся флаконов и разберите их", "ok": "Разобрано!", "finB": "Вот и все правила. А теперь, ученик, начните с этапа 1 и разберите первые зелья."},
  "tr": {"mC": "Yalnızca <b>aynı rengin üstüne</b> ya da <b>boş şişeye</b> dökülür. Dört aynı renk olunca tıpa takılır.", "eC": "Alttaki renge ulaşmak için üsttekini bir süre <b>boş şişeye</b> koy.", "rC": "Hangisini önce topladığın hamle sayısını değiştirir. <b>Şişeyi en çabuk boşaltan</b> sırayı bul.", "tC": "Boş şişeler biterse sıkışırsın. Dökmeden önce <b>2–3 hamle sonrasını</b> düşün.", "intro": "Karışık İksirler nedir?", "origin": "Dünya geneli (telefonlarda yayılan bir bulmaca)", "players": "1 oyuncu", "time": "Bulmaca başı 1–10 dk", "hist": "Her şişede tek renk kalana dek sıvıları ayırarak döktüğün bu bulmaca, son yıllarda telefon oyunu olarak dünyaya yayıldı. Şans yoktur, yalnızca döküşlerin sırası vardır. Buradaki her bulmacanın en az döküş sayısı hesaplanmıştır; o sayıda ayırırsan ★3.", "win": "Bir şişenin en üstteki rengi boş bir şişeye ya da aynı rengin üstüne dökülebilir (sığdığı kadar geçer). Her şişeyi boş ya da tek renk dört katman yapınca bölüm geçilir.", "cult": "Eski masallarda cadılar ve büyücüler iksirlerini mum ışığında kaynatır, raflarına renklerine göre dizerdi. Çırak sen ol: iksirleri renklerine göre ayır ve tek tek tıpala.", "b1t": "Dök", "b1b": "Kaldırmak için bir şişeye <b>dokun</b>, sonra döküleceği şişeye <b>dokun</b>. Üstteki renk <b>aynı rengin üstüne</b> ya da <b>boş bir şişeye</b> geçer.", "b1k": "Her rengi bir araya getir", "b1ok": "Tıpalandı!", "b2t": "Boş şişeyi kullan", "b2b": "İhtiyacın olan renk alttaysa <b>üsttekini boş şişeye park et</b>. Sonunda her şişe <b>boş ya da tek renk</b> olur.", "b2k": "Boş şişeyle ayır", "b2ok": "Aferin!", "tk": "Parlayan şişelerden başlayıp ayır", "ok": "Ayrıldı!", "finB": "Kurallar bu kadar. Haydi çırak, 1. bölümle başla ve ilk iksirlerini ayır."},
  "id": {"mC": "Tuang hanya ke atas <b>warna yang sama</b> atau ke <b>botol kosong</b>. Empat sama, botol ditutup.", "eC": "Untuk mengambil warna di bawah, titipkan warna atas ke <b>botol kosong</b>.", "rC": "Warna mana yang dikumpulkan dulu mengubah jumlah langkah. Cari urutan yang <b>paling cepat mengosongkan botol</b>.", "tC": "Kalau botol kosong habis, kamu buntu. Pikirkan <b>2–3 tuangan ke depan</b>.", "intro": "Apa itu Ramuan Campur Aduk?", "origin": "Seluruh dunia (teka-teki yang populer di ponsel)", "players": "1 pemain", "time": "1–10 menit per soal", "hist": "Teka-teki menuang cairan hingga tiap botol berisi satu warna ini menyebar ke seluruh dunia sebagai gim ponsel dalam beberapa tahun terakhir. Tak ada unsur keberuntungan, hanya urutan tuangan. Setiap soal di sini sudah dihitung jumlah tuangan tersedikitnya; selesaikan dengan jumlah itu untuk ★3.", "win": "Warna teratas botol bisa dituang ke botol kosong atau ke atas warna yang sama (pindah sebanyak yang muat). Jadikan setiap botol kosong atau berisi empat lapisan satu warna untuk menang.", "cult": "Dalam dongeng lama, para penyihir meracik ramuan di bawah cahaya lilin dan menatanya di rak menurut warna. Jadilah murid penyihir: pisahkan ramuan menurut warna dan sumbat satu per satu.", "b1t": "Tuang", "b1b": "<b>Ketuk</b> botol untuk mengangkatnya, lalu <b>ketuk</b> botol tujuan. Warna teratas pindah <b>ke atas warna yang sama</b> atau <b>ke botol kosong</b>.", "b1k": "Kumpulkan tiap warna", "b1ok": "Tersumbat!", "b2t": "Pakai botol kosong", "b2b": "Jika warna yang kamu perlukan ada di bawah, <b>titipkan yang atas di botol kosong</b>. Akhirnya setiap botol <b>kosong atau satu warna</b>.", "b2k": "Rapikan dengan botol kosong", "b2ok": "Bagus sekali!", "tk": "Mulai dari botol yang bersinar lalu rapikan", "ok": "Rapi!", "finB": "Itu semua aturannya. Nah, murid penyihir, mulai dari tahap 1 dan rapikan ramuan pertamamu."},
  "hi": {"mC": "सिर्फ़ <b>उसी रंग के ऊपर</b> या <b>खाली बोतल</b> में डालें। चार एक जैसे हों तो ढक्कन लग जाता है।", "eC": "नीचे का रंग निकालने के लिए ऊपर वाला कुछ देर <b>खाली बोतल</b> में रखें।", "rC": "पहले कौन सा रंग इकट्ठा करें, इससे चालें बदलती हैं। वह क्रम खोजें जिससे <b>बोतल जल्दी खाली</b> हो।", "tC": "खाली बोतलें खत्म हुईं तो रास्ता बंद। डालने से पहले <b>2–3 चालें आगे</b> सोचें।", "intro": "मिली-जुली औषधियाँ क्या है?", "origin": "दुनिया भर में (फ़ोन पर फैली पहेली)", "players": "1 खिलाड़ी", "time": "हर पहेली 1–10 मिनट", "hist": "तरल को रंगों के हिसाब से अलग-अलग डालकर हर बोतल में एक ही रंग करने वाली यह पहेली हाल के वर्षों में फ़ोन गेम के रूप में दुनिया भर में फैली। इसमें किस्मत नहीं, बस डालने का क्रम है। यहाँ हर पहेली के लिए सबसे कम चालें गिनी गई हैं; उतनी में छाँटें तो ★3।", "win": "बोतल का सबसे ऊपर का रंग खाली बोतल में या उसी रंग के ऊपर डाला जा सकता है (जितना समाए, उतना जाता है)। हर बोतल को खाली या एक रंग की चार परतों वाली बना दें, तो जीत।", "cult": "पुरानी कहानियों में जादूगर और जादूगरनियाँ मोमबत्ती की रोशनी में औषधियाँ बनाते थे और उन्हें रंगों के हिसाब से अलमारियों में सजाते थे। आप भी शागिर्द बनकर औषधियों को रंग के हिसाब से छाँटें और एक-एक कर डाट लगाएँ।", "b1t": "डालें", "b1b": "उठाने के लिए बोतल पर <b>टैप</b> करें, फिर जिसमें डालना है उस पर <b>टैप</b> करें। ऊपर का रंग <b>उसी रंग के ऊपर</b> या <b>खाली बोतल में</b> जाता है।", "b1k": "हर रंग को एक साथ लाएँ", "b1ok": "डाट लग गई!", "b2t": "खाली बोतल का उपयोग", "b2b": "ज़रूरी रंग नीचे हो तो <b>ऊपर वाले को खाली बोतल में रखें</b>। आख़िर में हर बोतल <b>खाली या एक रंग</b> की हो।", "b2k": "खाली बोतल से छाँटें", "b2ok": "शाबाश!", "tk": "चमकती बोतलों से शुरू करके छाँटें", "ok": "छँट गया!", "finB": "नियम बस इतने ही। अब, शागिर्द, चरण 1 से शुरू करें और अपनी पहली औषधियाँ छाँटें।"},
  "ar": {"mC": "اسكب فقط فوق <b>اللون نفسه</b> أو في <b>زجاجة فارغة</b>. أربع طبقات متشابهة فتُسدّ بالفلّينة.", "eC": "لتصل إلى اللون السفلي، ضع العلوي مؤقتًا في <b>زجاجة فارغة</b>.", "rC": "اللون الذي تجمعه أولًا يغيّر عدد السكبات. ابحث عن الترتيب الذي <b>يفرغ زجاجة</b> أسرع.", "tC": "إذا نفدت الزجاجات الفارغة علقت. فكّر <b>سكبتين أو ثلاثًا</b> مقدمًا.", "intro": "ما هي جرعات مختلطة؟", "origin": "العالم (لغز انتشر على الهواتف)", "players": "لاعب واحد", "time": "1–10 دقائق للغز", "hist": "انتشر هذا اللغز، الذي تُصبّ فيه السوائل حتى تحوي كل قارورة لونًا واحدًا، في أنحاء العالم كلعبة للهواتف في السنوات الأخيرة. لا حظّ فيه، بل ترتيب الصبّات فقط. لكل لغز هنا أقلّ عدد من الصبّات محسوب مسبقًا؛ رتّبه بذلك العدد لتنال ★3.", "win": "يمكن صبّ اللون العلوي لقارورة في قارورة فارغة أو فوق اللون نفسه (ينتقل منه ما يتسع). اجعل كل قارورة فارغة أو بأربع طبقات من لون واحد لتفوز.", "cult": "في الحكايات القديمة، كان السحرة والساحرات يحضّرون جرعاتهم على ضوء الشموع ويصفّونها على الرفوف حسب ألوانها. كن أنت المتدرّب: رتّب الجرعات حسب اللون وأغلقها واحدة تلو الأخرى.", "b1t": "اصبب", "b1b": "<b>انقر</b> قارورة لرفعها، ثم <b>انقر</b> القارورة التي تصبّ فيها. ينتقل اللون العلوي <b>فوق اللون نفسه</b> أو <b>إلى قارورة فارغة</b>.", "b1k": "اجمع كل لون معًا", "b1ok": "أُغلقت!", "b2t": "استخدم القارورة الفارغة", "b2b": "إذا كان اللون الذي تحتاجه في الأسفل، <b>ضع العلوي في القارورة الفارغة</b>. في النهاية تكون كل قارورة <b>فارغة أو بلون واحد</b>.", "b2k": "رتّبها بالقارورة الفارغة", "b2ok": "أحسنت!", "tk": "ابدأ بالقوارير المضيئة ورتّبها", "ok": "تم الترتيب!", "finB": "هذه كل القواعد. والآن أيها المتدرّب، ابدأ بالمرحلة 1 ورتّب جرعاتك الأولى."}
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
  b1: { c: 4, b: ['aaab', 'bbb', 'a', ''] },
  b2: { c: 2, b: ['ab', 'ba', ''] },
  m: { b: ['cbaa', 'babc', 'cbca', '', ''] },
  e: { b: ['babc', 'acab', 'accb', '', ''] },
  r: { b: ['baba', 'bacc', 'ccab', '', ''] },
  t: { b: ['dbbc', 'cadd', 'acdc', 'abab', '', ''] },
  hero: { b: ['bcdd', 'deea', 'abac', 'beac', 'cdeb', '', ''] },
};
// pages: t/b/k/ok = word keys (W) or, for the techniques, the game's own words (rule.x / rule.x.l); tq = the page's technique (1–4)
const PAGES = [
  { id: 'intro' },
  { id: 'b1', t: 'b1t', b: 'b1b', k: 'b1k', ok: 'b1ok' },
  { id: 'b2', t: 'b2t', b: 'b2b', k: 'b2k', ok: 'b2ok' },
  { id: 'm', r: 'm', tq: 1 }, { id: 'e', r: 'e', tq: 2 }, { id: 'r', r: 'r', tq: 3 }, { id: 't', r: 't', tq: 4 },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? w(P.r + 'C') : w(P.b)   /* (2026-12-20 user: the phone's course board stays large — the course has short leads; the long one stays on the rule card) */, pk = P => P.r ? w('tk') : w(P.k), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-potion-rules';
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
const SCN = ['oak', 'oak', 'moss', 'dusk', 'copper', 'sea', 'night', 'oak'];
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, head: .62, get cellMax() { return innerWidth <= 760 ? 92 : 96 * ((window.PCZ && PCZ.k) || 1); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58,
    theme: SCN[page] || 'oak', sound: SND, haptics: () => !demoOn && A.DB.vib,
    onMove: (st, ev) => { if (demoOn || !live) return; if (ev.type === 'blocked') say(T('g.blocked'), 'ng'); else if (ev.type === 'pour') { say(''); live.b.clearHint(); } },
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
  if (P.tq) { const p = HE.solve(live.P); if (p && p.length) live.b.hintAt(p[0][0], p[0][1]); }
}
/* the example: the shortest pours, one after another — the fingertip lifts a bottle, then taps the one it pours into. Before the
   page's own trick, the first pour of it glows as a golden arrow. */
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); finger(null);
  const b = live.b, path = HE.solve(live.P);
  if (!path) return turn(P, my);
  await sleep(500); if (!alive()) return;
  if (P.tq) { b.hintAt(path[0][0], path[0][1]); await sleep(1500); if (!alive()) return; b.clearHint(); }
  for (const [i, j] of path) {
    finger(b.localXY(i), true); await sleep(380); if (!alive()) return;
    b.select(i); await sleep(320); if (!alive()) return;
    finger(b.localXY(j), true); await sleep(380); if (!alive()) return;
    b.select(-1); b.pour(i, j);
    while (b.busy) { await sleep(80); if (!alive()) return; }
    await sleep(160); if (!alive()) return;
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
// the intro's and the finish's picture: a shelf that sorts itself (silent), shines and starts again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero), path = HE.solve(Pz) || [];
  const b = HB.create(cv, { mini: true, passive: true, fast: !!fin, cellMax: 80, theme: fin ? 'night' : 'oak', sound: null, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
  hero = { b };
  const loop = async () => { if (gen !== my || !hero) return; for (const [i, j] of path) { while (b.busy) { await sleep(60); if (gen !== my || !hero) return; } await sleep(fin ? 60 : 260); if (gen !== my || !hero) return; b.pour(i, j); } };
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
window.PotionRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
