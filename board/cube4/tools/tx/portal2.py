# 立体四目並べ — the portal's words for the game of the 16 posts (remade 2026-11-30): names, the top page's title / description,
# the encyclopedia's about / history, the game list's tagline, the news line. python3 cube4/tools/tx/portal2.py (edits in place)
import json, os, re
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')
L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar']
NAME = {'ja': '立体四目並べ', 'en': '3D Four in a Row', 'zh': '立体四子棋', 'zh-TW': '立體四子棋', 'ko': '입체 사목', 'es': 'Cuatro en línea 3D', 'fr': 'Quatre en ligne 3D',
        'pt': 'Quatro em linha 3D', 'de': 'Vier in einer Reihe 3D', 'ru': 'Четыре в ряд 3D', 'tr': '3B Dörtlü Dizi', 'id': 'Empat Berjajar 3D', 'hi': '3D चार की कतार', 'ar': 'أربعة في صف ثلاثية الأبعاد'}
DESC = {
 'ja': '正方形の台に立つ16本の棒へ交互に玉を落とし、自分の色を4つ並べる立体の四目並べ。玉は下から積もり、段の上の列・1本の棒・段をまたぐ斜め・立方体の対角線、76本のどれかで4つそろえたら勝ち。左のミニマップと「段ごと」で全部の玉がひと目でわかり、置く場所は棒を選ぶだけ。強いAI（Lv.1〜12）、レート戦、キャラと学ぶルールと8つのレッスン、エンジンで確かめた180問の「N手で勝ち」と今日の一問、6種類の盤と玉つき。',
 'en': 'Take turns dropping beads down 16 posts on a square base and line up four of your colour. Beads stack from below: four on a level, up a post, slanting across the levels or corner to corner through the cube — any of 76 lines — wins. A mini map and a layer-by-layer view show every bead at a glance, and playing is just picking a post. A strong AI (Lv.1–12), rated games, a guided rules tour and 8 lessons, 180 engine-verified win-in-N puzzles with a daily one, and six boards with their own beads.',
 'zh': '在正方形底座的16根柱子上轮流投下珠子，让自己的颜色连成4个的立体四子棋。珠子从下往上叠，同一层的横线、一整根柱子、跨层斜线或立方体对角线，76条中任何一条连成4个就赢。左边的小地图和“分层”让所有珠子一目了然，落子只要选柱子。强大AI（Lv.1〜12）、等级分对局、跟着角色学的规则和8节课程、经引擎验证的180道“N手获胜”和每日一题，还有6种棋盘与珠子。',
 'zh-TW': '在正方形底座的16根柱子上輪流投下珠子，讓自己的顏色連成4個的立體四子棋。珠子從下往上疊，同一層的橫線、一整根柱子、跨層斜線或立方體對角線，76條中任何一條連成4個就贏。左邊的小地圖和「分層」讓所有珠子一目了然，落子只要選柱子。強大AI（Lv.1〜12）、積分對局、跟著角色學的規則和8堂課程、經引擎驗證的180道「N手獲勝」和每日一題，還有6種棋盤與珠子。',
 'ko': '정사각형 받침의 16개 기둥에 번갈아 구슬을 떨어뜨려 내 색 4개를 잇는 입체 사목. 구슬은 아래부터 쌓이고, 같은 층의 줄·기둥 하나·층을 건너는 대각선·정육면체 대각선 등 76줄 중 하나로 4개를 이으면 승리. 왼쪽 미니맵과 \'층별\' 보기로 모든 구슬이 한눈에 보이고, 두는 건 기둥만 고르면 끝. 강한 AI(Lv.1〜12), 레이팅전, 캐릭터와 배우는 규칙과 레슨 8개, 엔진으로 검증한 \'N수 승리\' 180문제와 오늘의 문제, 판과 구슬 6종류.',
 'es': 'Por turnos, deja caer cuentas por 16 postes sobre una base cuadrada y alinea cuatro de tu color. Las cuentas se apilan desde abajo: cuatro en un nivel, en un poste, en diagonal entre niveles o de esquina a esquina del cubo —cualquiera de 76 líneas— ganan. Un minimapa y la vista por niveles muestran todas las cuentas de un vistazo, y jugar es solo elegir un poste. IA fuerte (Lv.1–12), partidas clasificatorias, reglas guiadas y 8 lecciones, 180 problemas «gana en N» verificados con el motor y uno diario, y seis tableros con sus cuentas.',
 'fr': 'Chacun son tour, on lâche des perles sur 16 tiges plantées dans un socle carré pour aligner quatre perles de sa couleur. Les perles s\'empilent par le bas : quatre sur un niveau, sur une tige, en biais entre niveaux ou d\'un coin à l\'autre du cube — n\'importe laquelle des 76 lignes — gagnent. Une mini-carte et la vue par niveaux montrent chaque perle d\'un coup d\'œil, et jouer, c\'est juste choisir une tige. IA forte (Lv.1–12), parties classées, règles guidées et 8 leçons, 180 problèmes « gain en N » vérifiés par le moteur avec un problème du jour, et six plateaux avec leurs perles.',
 'pt': 'Alternando a vez, solte contas em 16 pinos numa base quadrada e alinhe quatro da sua cor. As contas se empilham por baixo: quatro num nível, num pino, na diagonal entre níveis ou de canto a canto do cubo — qualquer uma de 76 linhas — vencem. Um minimapa e a vista por níveis mostram todas as contas num relance, e jogar é só escolher um pino. IA forte (Lv.1–12), partidas ranqueadas, regras guiadas e 8 lições, 180 problemas «vença em N» verificados pelo motor com um diário, e seis tabuleiros com suas contas.',
 'de': 'Abwechselnd lasst ihr Perlen an 16 Stäben auf einem quadratischen Brett hinunterfallen und bildet eine Viererreihe eurer Farbe. Die Perlen stapeln sich von unten: vier auf einer Ebene, an einem Stab, schräg über die Ebenen oder von Ecke zu Ecke durch den Würfel – jede der 76 Reihen gewinnt. Eine Minikarte und die Ebenen-Ansicht zeigen jede Perle auf einen Blick, und gespielt wird nur durch die Wahl eines Stabs. Starke KI (Lv.1–12), Ranglistenspiele, geführte Regeln und 8 Lektionen, 180 von der Engine geprüfte „Sieg in N“-Rätsel mit Tagesrätsel und sechs Bretter mit eigenen Perlen.',
 'ru': 'По очереди бросайте бусины на 16 стержней квадратной подставки и выстройте четыре своего цвета. Бусины ложатся снизу: четыре на уровне, на одном стержне, наискось через уровни или из угла в угол куба — любая из 76 линий — побеждают. Мини-карта и вид по уровням показывают все бусины сразу, а ход — это просто выбор стержня. Сильный ИИ (Lv.1–12), рейтинговые партии, правила с проводником и 8 уроков, 180 проверенных движком задач «победа в N ходов» и задача дня, шесть досок со своими бусинами.',
 'tr': 'Kare bir tabandaki 16 çubuğa sırayla boncuk bırakıp kendi renginden dördünü diz. Boncuklar alttan dizilir: bir katta, bir çubukta, katlar arası çaprazda ya da küpün köşesinden köşesine — 76 sıradan herhangi biri — kazandırır. Mini harita ve kat görünümü tüm boncukları bir bakışta gösterir; oynamak yalnızca bir çubuk seçmektir. Güçlü YZ (Lv.1–12), dereceli oyunlar, rehberli kurallar ve 8 ders, motorla doğrulanmış 180 “N hamlede kazan” bulmacası ve günün bulmacası, kendi boncuklarıyla altı tahta.',
 'id': 'Bergantian jatuhkan manik ke 16 tiang di alas persegi dan jajarkan empat warnamu. Manik menumpuk dari bawah: empat di satu tingkat, di satu tiang, miring antartingkat, atau dari sudut ke sudut kubus — salah satu dari 76 jajaran — menang. Peta mini dan tampilan per tingkat menunjukkan semua manik sekilas, dan bermain cukup dengan memilih tiang. AI kuat (Lv.1–12), pertandingan berperingkat, aturan terpandu dan 8 pelajaran, 180 teka-teki “menang dalam N” yang diperiksa mesin plus teka-teki harian, serta enam papan dengan maniknya sendiri.',
 'hi': 'चौकोर आधार की 16 छड़ों में बारी-बारी से मोती गिराकर अपने रंग के चार एक कतार में लगाइए। मोती नीचे से जमते हैं: एक मंज़िल पर, एक छड़ पर, मंज़िलों के आर-पार तिरछे या घन के कोने से कोने तक — 76 कतारों में से कोई भी — जीत दिलाती है। मिनी मैप और मंज़िल-दर-मंज़िल दृश्य हर मोती एक नज़र में दिखाते हैं, और चाल बस छड़ चुनना है। मज़बूत AI (Lv.1–12), रेटेड मुक़ाबले, गाइड के साथ नियम और 8 पाठ, इंजन से जाँची 180 “N चालों में जीत” पहेलियाँ और रोज़ की पहेली, और अपने मोतियों वाले छह बोर्ड।',
 'ar': 'بالتناوب أسقِط الخرز في 16 عمودًا على قاعدة مربعة واصنع صفًا من أربع بلونك. يتراكم الخرز من الأسفل: أربع على طابق أو على عمود أو مائلة عبر الطوابق أو من زاوية إلى زاوية في المكعب — أيٌّ من 76 صفًا — تفوز. الخريطة المصغّرة وعرض الطوابق يُظهران كل خرزة بنظرة، واللعب مجرد اختيار عمود. ذكاء اصطناعي قوي (Lv.1–12)، ومباريات مصنّفة، وقواعد بمرشد و8 دروس، و180 لغز «فز في N» تحقق منها المحرك مع لغز يومي، وست لوحات بخرزها الخاص.',
}
ABOUT = {
 'ja': '正方形の台に立つ16本の棒に玉を落として積み、自分の色を4つ並べる二人用の並べ遊び。立体の三目並べに「玉は下から積もる」という決まりを加えた形で、1960年代の終わりにアメリカで「Score Four」として売り出され、ドイツでは「Sogo」の名でも知られる。勝ち筋は76本。置ける場所は棒の数だけなので見通しがよく、高い所のリーチの真下をだれが埋めるかの駆け引きが勝負を分ける。',
 'en': 'A two-player game of dropping beads down 16 posts on a square base and lining up four of your colour. It is 3D tic-tac-toe with one rule added — beads stack from the bottom — and was sold in the USA in the late 1960s as “Score Four”; in Germany it is also known as “Sogo”. There are 76 winning lines. With only as many places to play as there are posts the board is easy to read, and the fight over who fills the spot below a high threat decides games.',
 'zh': '在正方形底座的16根柱子上投下珠子叠起来，让自己的颜色连成4个的双人游戏。它是在立体井字棋上加了“珠子从下往上叠”的规则，1960年代末在美国以“Score Four”之名上市，在德国也叫“Sogo”。连线共76条。能下的地方只有柱子那么多，局面一目了然，谁去填高处听牌的正下方往往决定胜负。',
 'zh-TW': '在正方形底座的16根柱子上投下珠子疊起來，讓自己的顏色連成4個的雙人遊戲。它是在立體井字遊戲上加了「珠子從下往上疊」的規則，1960年代末在美國以「Score Four」之名上市，在德國也叫「Sogo」。連線共76條。能下的地方只有柱子那麼多，局面一目了然，誰去填高處聽牌的正下方往往決定勝負。',
 'ko': '정사각형 받침의 16개 기둥에 구슬을 떨어뜨려 쌓고 내 색 4개를 잇는 2인용 게임. 입체 틱택토에 \'구슬은 아래부터 쌓인다\'는 규칙을 더한 형태로, 1960년대 말 미국에서 \'Score Four\'로 판매되었고 독일에서는 \'Sogo\'로도 알려져 있어. 승리 줄은 76개. 둘 수 있는 곳이 기둥 수만큼이라 보기 쉽고, 높은 리치 바로 아래를 누가 채우느냐가 승부를 가른다.',
 'es': 'Juego para dos en el que se dejan caer cuentas por 16 postes sobre una base cuadrada para alinear cuatro del mismo color. Es el tres en raya 3D con una regla más —las cuentas se apilan desde abajo— y se vendió en EE. UU. a finales de los sesenta como «Score Four»; en Alemania también se conoce como «Sogo». Hay 76 líneas ganadoras. Como solo hay tantos sitios como postes, el tablero se lee con facilidad, y la lucha por quién llena el hueco bajo una amenaza alta decide las partidas.',
 'fr': 'Jeu à deux où l\'on lâche des perles sur 16 tiges plantées dans un socle carré pour aligner quatre perles de sa couleur. C\'est le morpion en 3D avec une règle de plus — les perles s\'empilent par le bas — vendu aux États-Unis à la fin des années 1960 sous le nom de « Score Four » ; en Allemagne, on le connaît aussi sous le nom de « Sogo ». Il y a 76 lignes gagnantes. Avec autant de places jouables que de tiges, le plateau se lit facilement, et la lutte pour savoir qui remplira la place sous une menace haute décide des parties.',
 'pt': 'Jogo para dois em que se soltam contas em 16 pinos numa base quadrada para alinhar quatro da mesma cor. É o jogo da velha 3D com uma regra a mais — as contas se empilham por baixo — e foi vendido nos EUA no fim dos anos 1960 como “Score Four”; na Alemanha também é conhecido como “Sogo”. Há 76 linhas de vitória. Com tantos lugares quanto pinos, o tabuleiro se lê com facilidade, e a disputa sobre quem preenche o espaço sob uma ameaça alta decide as partidas.',
 'de': 'Ein Spiel für zwei: Perlen fallen an 16 Stäben auf einem quadratischen Brett hinunter, und wer vier seiner Farbe in eine Reihe bringt, gewinnt. Es ist 3D-Tic-Tac-Toe mit einer zusätzlichen Regel – die Perlen stapeln sich von unten – und kam Ende der 1960er in den USA als „Score Four“ in den Handel; in Deutschland ist es auch als „Sogo“ bekannt. Es gibt 76 Gewinnreihen. Weil es nur so viele Spielplätze wie Stäbe gibt, ist das Brett gut zu lesen, und der Kampf darum, wer den Platz unter einer hohen Drohung füllt, entscheidet Partien.',
 'ru': 'Игра для двоих: бусины бросают на 16 стержней квадратной подставки, чтобы выстроить четыре своего цвета. Это объёмные крестики-нолики с добавленным правилом — бусины ложатся снизу; в конце 1960-х игру продавали в США под названием «Score Four», в Германии её знают и как «Sogo». Выигрышных линий 76. Мест для хода столько же, сколько стержней, поэтому позицию легко читать, а борьба за то, кто заполнит место под высокой угрозой, решает исход.',
 'tr': 'Kare bir tabandaki 16 çubuğa boncuk bırakıp kendi renginden dördünü dizmeye çalışılan iki kişilik oyun. “Boncuklar alttan dizilir” kuralı eklenmiş 3B XOX\'tur; 1960\'ların sonunda ABD\'de “Score Four” adıyla satıldı, Almanya\'da “Sogo” diye de bilinir. 76 kazanma sırası vardır. Oynanabilecek yer çubuk sayısı kadar olduğu için tahta kolay okunur; yüksekteki tehdidin altını kimin dolduracağı oyunu belirler.',
 'id': 'Permainan dua orang: manik dijatuhkan ke 16 tiang di alas persegi untuk menjajarkan empat warna sendiri. Ini tic-tac-toe 3D dengan satu aturan tambahan — manik menumpuk dari bawah — dan dijual di AS pada akhir 1960-an sebagai “Score Four”; di Jerman juga dikenal sebagai “Sogo”. Ada 76 jajaran menang. Karena tempat jalan hanya sebanyak tiang, papan mudah dibaca, dan perebutan siapa yang mengisi tempat di bawah ancaman tinggi menentukan hasil.',
 'hi': 'दो खिलाड़ियों का खेल: चौकोर आधार की 16 छड़ों में मोती गिराकर अपने रंग के चार एक कतार में लगाने होते हैं। यह 3D टिक-टैक-टो है जिसमें एक नियम जुड़ा है — मोती नीचे से जमते हैं — और 1960 के दशक के अंत में अमेरिका में “Score Four” नाम से बिका; जर्मनी में इसे “Sogo” भी कहते हैं। जीत की 76 कतारें हैं। चलने की जगहें छड़ों जितनी ही हैं, इसलिए बोर्ड आसानी से पढ़ा जाता है, और ऊँचे खतरे के नीचे की जगह कौन भरेगा, यही खेल तय करता है।',
 'ar': 'لعبة لاثنين: يُسقَط الخرز في 16 عمودًا على قاعدة مربعة لصنع صف من أربع بلون واحد. إنها إكس-أو ثلاثية الأبعاد مع قاعدة إضافية — يتراكم الخرز من الأسفل — وقد بيعت في الولايات المتحدة أواخر الستينيات باسم «Score Four»، وتُعرف في ألمانيا أيضًا باسم «Sogo». هناك 76 صف فوز. ولأن أماكن اللعب بعدد الأعمدة فقط، تسهل قراءة اللوحة، ويحسم الصراعُ على ملء المكان تحت تهديد عالٍ المباريات.',
}
def hist_from(l):
    h = json.load(open(os.path.join(ROOT, 'atlas/historia', l, 'cube4.json'), encoding='utf-8'))
    return h['ch'][0]['p'][0] + (' ' if l not in ('ja', 'zh', 'zh-TW') else '') + h['ch'][0]['p'][1]
TAG = {'ja': '棒に玉を落として4つ並べる', 'en': 'Drop beads, line up four', 'zh': '投下珠子连成四个', 'zh-TW': '投下珠子連成四個', 'ko': '구슬을 떨어뜨려 네 개 잇기', 'es': 'Deja caer cuentas y alinea cuatro', 'fr': 'Lâche des perles, aligne-en quatre',
       'pt': 'Solte contas e alinhe quatro', 'de': 'Perlen fallen lassen, vier in eine Reihe', 'ru': 'Бросайте бусины — четыре в ряд', 'tr': 'Boncuk bırak, dördü diz', 'id': 'Jatuhkan manik, jajarkan empat', 'hi': 'मोती गिराओ, चार की कतार बनाओ', 'ar': 'أسقِط الخرز واصنع أربعًا في صف'}
NEWS = {'ja': '新作「立体四目並べ」を公開（ALPHA）！16本の棒に玉を落として4つ並べよう。ミニマップで全部の玉がひと目でわかる。180問のパズルとレッスンつき',
        'en': 'New: 3D Four in a Row (ALPHA)! Drop beads down 16 posts and line up four — a mini map shows every bead at a glance. With 180 puzzles and lessons.',
        'zh': '新作「立体四子棋」ALPHA上线！把珠子投进16根柱子连成4个，小地图让所有珠子一目了然。附180道题和课程。',
        'zh-TW': '新作「立體四子棋」ALPHA上線！把珠子投進16根柱子連成4個，小地圖讓所有珠子一目了然。附180道題和課程。',
        'ko': '신작 「입체 사목」 ALPHA 공개! 16개 기둥에 구슬을 떨어뜨려 4개를 이어 보자. 미니맵으로 모든 구슬이 한눈에. 퍼즐 180문제와 레슨 포함.',
        'es': '¡Nuevo: Cuatro en línea 3D (ALPHA)! Deja caer cuentas por 16 postes y alinea cuatro; un minimapa muestra todas las cuentas. Con 180 problemas y lecciones.',
        'fr': 'Nouveau : Quatre en ligne 3D (ALPHA) ! Lâchez des perles sur 16 tiges et alignez-en quatre ; une mini-carte montre tout. 180 problèmes et des leçons.',
        'pt': 'Novo: Quatro em linha 3D (ALPHA)! Solte contas em 16 pinos e alinhe quatro; um minimapa mostra todas as contas. Com 180 problemas e lições.',
        'de': 'Neu: Vier in einer Reihe 3D (ALPHA)! Lass Perlen an 16 Stäben fallen und bilde eine Viererreihe – mit Minikarte, 180 Rätseln und Lektionen.',
        'ru': 'Новинка: «Четыре в ряд 3D» (ALPHA)! Бросайте бусины на 16 стержней и выстройте четыре — мини-карта показывает все бусины. 180 задач и уроки.',
        'tr': 'Yeni: 3B Dörtlü Dizi (ALPHA)! 16 çubuğa boncuk bırak, dördü diz; mini harita tüm boncukları gösterir. 180 bulmaca ve derslerle.',
        'id': 'Baru: Empat Berjajar 3D (ALPHA)! Jatuhkan manik ke 16 tiang dan jajarkan empat; peta mini menampilkan semua manik. Dengan 180 teka-teki dan pelajaran.',
        'hi': 'नया: 3D चार की कतार (ALPHA)! 16 छड़ों में मोती गिराकर चार की कतार बनाइए — मिनी मैप हर मोती दिखाता है। साथ में 180 पहेलियाँ और पाठ।',
        'ar': 'جديد: أربعة في صف ثلاثية الأبعاد (ALPHA)! أسقِط الخرز في 16 عمودًا واصنع أربعًا في صف؛ الخريطة المصغّرة تُظهر كل الخرز. مع 180 لغزًا ودروس.'}

def sub_json_obj(s, start_key):
    i = s.index(start_key); j = i + len(start_key); d = 0
    for k in range(j, len(s)):
        if s[k] == '{': d += 1
        elif s[k] == '}':
            d -= 1
            if d == 0: return j, k + 1
# shared/atlas.js: the names (order ja, en, zh, ko, es, fr, pt, de, hi, ar, ru, zh-TW, id, tr)
p = os.path.join(ROOT, 'shared/atlas.js'); s = open(p, encoding='utf-8').read()
old = re.search(r"name: N\('立体四目並べ'[^\n]*\) \},", s).group(0)
order = ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'zh-TW', 'id', 'tr']
s = s.replace(old, "name: N(" + ", ".join("'" + NAME[l].replace("'", "\\'") + "'" for l in order) + ") },")
open(p, 'w', encoding='utf-8').write(s)
# index.html: title / desc, JSON-LD
p = os.path.join(ROOT, 'index.html'); s = open(p, encoding='utf-8').read()
i = s.index('(function (A) { for (const l in A) if (I18N[l]) Object.assign(I18N[l], A[l]); })({"ja": {"cb4.title"')
a = s.index('({', i) + 1; b = s.index('});', a) + 1
D = json.loads(s[a:b])
for l in L: D[l]['cb4.title'] = NAME[l]; D[l]['cb4.desc'] = DESC[l]
s = s[:a] + json.dumps(D, ensure_ascii=False) + s[b:]
s = s.replace('"name":"立体四目並べ","alternateName":"3D Tic-Tac-Toe"', '"name":"立体四目並べ","alternateName":"3D Four in a Row"')
open(p, 'w', encoding='utf-8').write(s)
# atlas/i18n.js: about / hist
p = os.path.join(ROOT, 'atlas/i18n.js'); s = open(p, encoding='utf-8').read()
for k, src in (('about.cube4', ABOUT), ('hist.cube4', {l: hist_from(l) for l in L})):
    i = s.index("add('%s', " % k); a = i + len("add('%s', " % k); j = s.index("\n", i); line = s[a:j]; b = a + line.rindex('}') + 1
    D = json.loads(s[a:b]); D.update(src); s = s[:a] + json.dumps(D, ensure_ascii=False) + s[b:]
open(p, 'w', encoding='utf-8').write(s)
# gamelist tagline (order ja, en, zh, ko, es, fr, pt, de, hi, ar, ru, zh-TW, id, tr)
p = os.path.join(ROOT, 'atlas/gamelist-i18n.js'); s = open(p, encoding='utf-8').read()
old = re.search(r'cube4: \[[^\]]*\]', s).group(0)
s = s.replace(old, 'cube4: ' + json.dumps([TAG[l] for l in order], ensure_ascii=False).replace('","', '", "'))
open(p, 'w', encoding='utf-8').write(s)
# the news line
p = os.path.join(ROOT, 'shared/atlas-updates.js'); s = open(p, encoding='utf-8').read()
i = s.index('["2026-11-30","cube4"'); j = s.index('\n', i); line = s[i:j]; tail = line[line.rindex(']') + 1:]
o = {l: NEWS[l] for l in L if l not in ('ja', 'en')}
s = s[:i] + json.dumps(["2026-11-30", "cube4", NEWS['ja'], NEWS['en'], o], ensure_ascii=False, separators=(',', ':')) + tail + s[j:]
open(p, 'w', encoding='utf-8').write(s)
print('portal texts done')
