/* だつごくスライダー！ — texts of the rule course (2026-12-08: learn by playing on the real board). 14 languages; wins over earlier files.
   tc.<step>.h heading · .b one or two lines · .t the task · .ok the line when it is done. Steps: go axis order stars help key. */
(function () {
'use strict';
const I = window.JB_I18N = window.JB_I18N || {};
const add = (l, o) => { I[l] = Object.assign(I[l] || {}, o); };
add('ja', {
  'tc.go.h': '囚人を出口へ', 'tc.go.b': 'オレンジの囚人があなた。指でつかんで、右の EXIT まですべらせよう。', 'tc.go.t': '囚人を EXIT までスライド', 'tc.go.ok': 'ナイス脱獄！かんたんでしょ？',
  'tc.axis.h': 'ブロックは長い向きに動く', 'tc.axis.b': 'たて長は上下、よこ長は左右にだけ動く。じゃまなブロックをどかそう。', 'tc.axis.t': 'たてのブロックをどかして脱獄', 'tc.axis.ok': '道が開いた！',
  'tc.order.h': '動かす順番がカギ', 'tc.order.b': 'たてのブロックは下へ逃がすしかない。でも下にもブロックが…どれから動かす？', 'tc.order.t': '3手で脱獄しよう', 'tc.order.ok': '順番どおり、完ぺき！',
  'tc.stars.h': '最短手数で★3', 'tc.stars.b': '何マス動かしても1手。最短で出れば★3。失敗したら「やりなおし」！', 'tc.stars.t': '{o}手で脱獄して★3', 'tc.stars.ok': '最短で★3ゲット！', 'tc.over': '★3は{o}手！「やりなおし」で再挑戦',
  'tc.help.h': '困ったらヒントと待った', 'tc.help.b': '「ヒント」で次の一手が光る。まちがえたら「待った」で1手もどせる。', 'tc.help.t': 'ヒントを使って脱獄', 'tc.help.ok': 'ナイス！本番のヒントは1ステージ3回まで無料', 'tc.help.ok0': 'ヒントなしで脱獄！やるね',
  'tc.key.h': 'しかけも登場', 'tc.key.b': 'コースではカギや看守なども出てくる。金色のカギを鍵穴に運ぶと門が開く！', 'tc.key.t': 'カギで門を開けて脱獄', 'tc.key.ok': 'カギもバッチリ！',
  'tc.rtask': 'このルールで脱獄しよう', 'tc.rok': 'ナイス脱獄！', 'tc.spot': '見つかった！「やりなおし」でもう一度', 'tc.more': 'くわしく', 'tc.fin': 'おわり',
  'tc.ready': 'これで脱獄の基本はばっちり！まずはハルデンから挑戦しよう。', 'tc.left': 'あと{n}ステップ残っています。', 'tc.goleft': '残りをやる', 'tc.halden': 'ハルデンへ',
  'tc.play': 'ステージであそぶ', 'tc.again': 'もう一度', 'tc.rdone': '「{r}」はばっちり。ステージで腕だめししよう！', 'tc.try': 'やってみる',
  'ru.d': 'ルールをタップすると、実際に動かして練習できます。',
});
add('en', {
  'tc.go.h': 'Get to the exit', 'tc.go.b': 'The orange inmate is you. Grab it and slide it to the EXIT on the right.', 'tc.go.t': 'Slide the inmate to the EXIT', 'tc.go.ok': 'Nice escape! Easy, right?',
  'tc.axis.h': 'Blocks move along their length', 'tc.axis.b': 'Tall blocks go up and down, wide ones left and right. Clear the way!', 'tc.axis.t': 'Clear the tall block, escape', 'tc.axis.ok': 'The way is open!',
  'tc.order.h': 'Order matters', 'tc.order.b': 'The tall block can only drop down, but another block is in its way… which goes first?', 'tc.order.t': 'Escape in 3 moves', 'tc.order.ok': 'Right order — perfect!',
  'tc.stars.h': 'Fewest moves = ★3', 'tc.stars.b': 'A slide is one move, however far. Escape in the fewest for ★3. Messed up? Restart!', 'tc.stars.t': 'Escape in {o} moves for ★3', 'tc.stars.ok': 'Fewest moves — ★3!', 'tc.over': '★3 needs {o} moves. Restart and retry!',
  'tc.help.h': 'Stuck? Hint and Undo', 'tc.help.b': 'Hint lights up the next move. Undo takes back one move.', 'tc.help.t': 'Escape using a hint', 'tc.help.ok': 'Nice! In the stages, 3 hints per stage are free', 'tc.help.ok0': 'No hint? Impressive!',
  'tc.key.h': 'Gadgets ahead', 'tc.key.b': 'Courses add keys, guards and more. Carry the gold key to the keyhole to open the gate!', 'tc.key.t': 'Unlock the gate, escape', 'tc.key.ok': 'You’ve got keys down!',
  'tc.rtask': 'Escape using this rule', 'tc.rok': 'Nice escape!', 'tc.spot': 'Spotted! Restart and try again', 'tc.more': 'Details', 'tc.fin': 'Finish',
  'tc.ready': 'You’ve got the basics of a jailbreak! Start with Halden.', 'tc.left': '{n} steps left.', 'tc.goleft': 'Do the rest', 'tc.halden': 'Go to Halden',
  'tc.play': 'Play this rule', 'tc.again': 'Again', 'tc.rdone': 'You’ve got “{r}”. Try it in the stages!', 'tc.try': 'Try it',
  'ru.d': 'Tap a rule to try it out on a real board.',
});
add('zh', {
  'tc.go.h': '把囚犯送到出口', 'tc.go.b': '橙色囚犯就是你。用手指按住，滑到右边的 EXIT 吧。', 'tc.go.t': '把囚犯滑到 EXIT', 'tc.go.ok': '越狱成功！很简单吧？',
  'tc.axis.h': '方块只能顺着长边移动', 'tc.axis.b': '竖的只能上下，横的只能左右。把挡路的方块移开吧。', 'tc.axis.t': '移开竖方块再越狱', 'tc.axis.ok': '路通了！',
  'tc.order.h': '顺序是关键', 'tc.order.b': '竖方块只能往下躲，可下面也有方块……先动哪个？', 'tc.order.t': '3步越狱', 'tc.order.ok': '顺序完美！',
  'tc.stars.h': '最少步数得★3', 'tc.stars.b': '滑多远都算1步。用最少步数出去就是★3。失败了就「重来」！', 'tc.stars.t': '{o}步越狱拿★3', 'tc.stars.ok': '最少步数，★3到手！', 'tc.over': '★3需要{o}步。按「重来」再挑战！',
  'tc.help.h': '卡住时用提示和悔棋', 'tc.help.b': '「提示」会点亮下一步。走错了就用「悔棋」退回一步。', 'tc.help.t': '用提示越狱', 'tc.help.ok': '很好！正式关卡每关有3次免费提示', 'tc.help.ok0': '没用提示就越狱了，厉害！',
  'tc.key.h': '机关登场', 'tc.key.b': '路线里还有钥匙、看守等机关。把金钥匙运到锁孔，铁门就开了！', 'tc.key.t': '用钥匙开门越狱', 'tc.key.ok': '钥匙也会用了！',
  'tc.rtask': '用这条规则越狱', 'tc.rok': '越狱成功！', 'tc.spot': '被发现了！按「重来」再试一次', 'tc.more': '详细', 'tc.fin': '完成',
  'tc.ready': '越狱的基本已经掌握！先从哈尔登开始挑战吧。', 'tc.left': '还剩{n}个步骤。', 'tc.goleft': '继续剩下的', 'tc.halden': '前往哈尔登',
  'tc.play': '玩这个规则的关卡', 'tc.again': '再来一次', 'tc.rdone': '「{r}」已掌握，去关卡里试试身手吧！', 'tc.try': '试一试',
  'ru.d': '点击规则，就能在棋盘上实际练习。',
});
add('zh-TW', {
  'tc.go.h': '把囚犯送到出口', 'tc.go.b': '橘色囚犯就是你。用手指按住，滑到右邊的 EXIT 吧。', 'tc.go.t': '把囚犯滑到 EXIT', 'tc.go.ok': '越獄成功！很簡單吧？',
  'tc.axis.h': '方塊只能順著長邊移動', 'tc.axis.b': '直的只能上下，橫的只能左右。把擋路的方塊移開吧。', 'tc.axis.t': '移開直方塊再越獄', 'tc.axis.ok': '路通了！',
  'tc.order.h': '順序是關鍵', 'tc.order.b': '直方塊只能往下躲，但下面也有方塊……先動哪個？', 'tc.order.t': '3步越獄', 'tc.order.ok': '順序完美！',
  'tc.stars.h': '最少步數得★3', 'tc.stars.b': '滑多遠都算1步。用最少步數出去就是★3。失敗就「重來」！', 'tc.stars.t': '{o}步越獄拿★3', 'tc.stars.ok': '最少步數，★3到手！', 'tc.over': '★3需要{o}步。按「重來」再挑戰！',
  'tc.help.h': '卡住就用提示和悔棋', 'tc.help.b': '「提示」會點亮下一步。走錯了就用「悔棋」退回一步。', 'tc.help.t': '用提示越獄', 'tc.help.ok': '很好！正式關卡每關有3次免費提示', 'tc.help.ok0': '沒用提示就越獄了，厲害！',
  'tc.key.h': '機關登場', 'tc.key.b': '路線裡還有鑰匙、守衛等機關。把金鑰匙運到鎖孔，鐵門就開了！', 'tc.key.t': '用鑰匙開門越獄', 'tc.key.ok': '鑰匙也會用了！',
  'tc.rtask': '用這條規則越獄', 'tc.rok': '越獄成功！', 'tc.spot': '被發現了！按「重來」再試一次', 'tc.more': '詳細', 'tc.fin': '完成',
  'tc.ready': '越獄的基本已經掌握！先從哈爾登開始挑戰吧。', 'tc.left': '還剩{n}個步驟。', 'tc.goleft': '繼續剩下的', 'tc.halden': '前往哈爾登',
  'tc.play': '玩這個規則的關卡', 'tc.again': '再來一次', 'tc.rdone': '「{r}」已掌握，去關卡裡試試身手吧！', 'tc.try': '試試看',
  'ru.d': '點選規則，就能在棋盤上實際練習。',
});
add('ko', {
  'tc.go.h': '죄수를 출구로', 'tc.go.b': '주황색 죄수가 바로 당신. 손가락으로 잡고 오른쪽 EXIT까지 밀어 보자.', 'tc.go.t': '죄수를 EXIT까지 밀기', 'tc.go.ok': '탈옥 성공! 쉽지?',
  'tc.axis.h': '블록은 긴 방향으로만', 'tc.axis.b': '세로 블록은 위아래, 가로 블록은 좌우로만 움직여. 방해되는 블록을 치우자.', 'tc.axis.t': '세로 블록을 치우고 탈옥', 'tc.axis.ok': '길이 열렸다!',
  'tc.order.h': '순서가 중요해', 'tc.order.b': '세로 블록은 아래로만 피할 수 있는데, 아래에도 블록이… 뭐부터 움직일까?', 'tc.order.t': '3수 만에 탈옥', 'tc.order.ok': '순서대로, 완벽해!',
  'tc.stars.h': '최단 수로 ★3', 'tc.stars.b': '몇 칸을 가도 1수. 최단 수로 나가면 ★3. 실패하면 「다시 하기」!', 'tc.stars.t': '{o}수로 탈옥해 ★3', 'tc.stars.ok': '최단 수로 ★3 획득!', 'tc.over': '★3은 {o}수! 「다시 하기」로 재도전',
  'tc.help.h': '막히면 힌트와 무르기', 'tc.help.b': '「힌트」를 누르면 다음 수가 빛나. 실수하면 「무르기」로 1수 되돌려.', 'tc.help.t': '힌트를 써서 탈옥', 'tc.help.ok': '좋아! 실전 힌트는 스테이지마다 3번 무료', 'tc.help.ok0': '힌트 없이 탈옥! 대단해',
  'tc.key.h': '장치도 등장', 'tc.key.b': '코스에는 열쇠나 간수 같은 장치도 나와. 금색 열쇠를 열쇠 구멍으로 옮기면 문이 열려!', 'tc.key.t': '열쇠로 문을 열고 탈옥', 'tc.key.ok': '열쇠도 완벽!',
  'tc.rtask': '이 규칙으로 탈옥하자', 'tc.rok': '탈옥 성공!', 'tc.spot': '들켰다! 「다시 하기」로 한 번 더', 'tc.more': '자세히', 'tc.fin': '끝',
  'tc.ready': '탈옥의 기본은 완벽! 먼저 할덴부터 도전해 보자.', 'tc.left': '아직 {n}단계 남았어요.', 'tc.goleft': '남은 단계 하기', 'tc.halden': '할덴으로',
  'tc.play': '이 규칙 스테이지로', 'tc.again': '한 번 더', 'tc.rdone': '「{r}」 완벽! 스테이지에서 실력을 시험해 보자!', 'tc.try': '해 보기',
  'ru.d': '규칙을 탭하면 실제 판에서 연습할 수 있어요.',
});
add('es', {
  'tc.go.h': 'Hacia la salida', 'tc.go.b': 'El preso naranja eres tú. Agárralo y deslízalo hasta la EXIT de la derecha.', 'tc.go.t': 'Desliza al preso a la EXIT', 'tc.go.ok': '¡Buena fuga! Fácil, ¿no?',
  'tc.axis.h': 'Cada bloque va a lo largo', 'tc.axis.b': 'Los altos suben y bajan; los anchos, a izquierda y derecha. ¡Abre camino!', 'tc.axis.t': 'Aparta el bloque alto y escapa', 'tc.axis.ok': '¡Camino libre!',
  'tc.order.h': 'El orden importa', 'tc.order.b': 'El bloque alto solo puede bajar, pero otro bloque estorba… ¿cuál mueves primero?', 'tc.order.t': 'Escapa en 3 movimientos', 'tc.order.ok': '¡Orden perfecto!',
  'tc.stars.h': 'Mínimo de movimientos = ★3', 'tc.stars.b': 'Cada deslizamiento cuenta 1, llegue lo lejos que llegue. Con el mínimo, ★3. ¿Fallaste? ¡Reiniciar!', 'tc.stars.t': 'Escapa en {o} para ★3', 'tc.stars.ok': '¡Mínimo: ★3!', 'tc.over': '★3 pide {o}. ¡Reinicia y otra vez!',
  'tc.help.h': '¿Atascado? Pista y Deshacer', 'tc.help.b': 'Pista ilumina el siguiente movimiento. Deshacer quita el último.', 'tc.help.t': 'Escapa usando una pista', 'tc.help.ok': '¡Bien! En las etapas, 3 pistas gratis por etapa', 'tc.help.ok0': '¡Sin pista! Impresionante',
  'tc.key.h': 'Llegan los artilugios', 'tc.key.b': 'Las rutas traen llaves, guardias y más. ¡Lleva la llave dorada a la cerradura para abrir la reja!', 'tc.key.t': 'Abre la reja y escapa', 'tc.key.ok': '¡Llaves dominadas!',
  'tc.rtask': 'Escapa con esta regla', 'tc.rok': '¡Buena fuga!', 'tc.spot': '¡Te vieron! Reinicia y prueba otra vez', 'tc.more': 'Detalles', 'tc.fin': 'Terminar',
  'tc.ready': '¡Ya dominas lo básico de la fuga! Empieza por Halden.', 'tc.left': 'Quedan {n} pasos.', 'tc.goleft': 'Hacer el resto', 'tc.halden': 'Ir a Halden',
  'tc.play': 'Jugar esta regla', 'tc.again': 'Otra vez', 'tc.rdone': '¡«{r}» dominado! Pruébalo en las etapas.', 'tc.try': 'Probar',
  'ru.d': 'Toca una regla para practicarla en un tablero real.',
});
add('fr', {
  'tc.go.h': 'Vers la sortie', 'tc.go.b': 'Le détenu orange, c’est toi. Attrape-le et fais-le glisser jusqu’à l’EXIT à droite.', 'tc.go.t': 'Glisse le détenu jusqu’à l’EXIT', 'tc.go.ok': 'Belle évasion ! Facile, non ?',
  'tc.axis.h': 'Un bloc suit sa longueur', 'tc.axis.b': 'Les blocs hauts montent et descendent, les larges vont à gauche et à droite. Dégage le passage !', 'tc.axis.t': 'Pousse le bloc haut, évade-toi', 'tc.axis.ok': 'La voie est libre !',
  'tc.order.h': 'L’ordre compte', 'tc.order.b': 'Le bloc haut ne peut que descendre, mais un autre bloc gêne… lequel d’abord ?', 'tc.order.t': 'Évade-toi en 3 coups', 'tc.order.ok': 'Ordre parfait !',
  'tc.stars.h': 'Moins de coups = ★3', 'tc.stars.b': 'Un glissement compte pour 1, quelle que soit la distance. Le minimum donne ★3. Raté ? Recommencer !', 'tc.stars.t': 'Évade-toi en {o} coups pour ★3', 'tc.stars.ok': 'Minimum atteint : ★3 !', 'tc.over': '★3 demande {o} coups. Recommence !',
  'tc.help.h': 'Bloqué ? Indice et Annuler', 'tc.help.b': 'Indice éclaire le coup suivant. Annuler reprend le dernier coup.', 'tc.help.t': 'Évade-toi avec un indice', 'tc.help.ok': 'Bien ! En jeu, 3 indices gratuits par niveau', 'tc.help.ok0': 'Sans indice ! Bravo',
  'tc.key.h': 'Des pièges en vue', 'tc.key.b': 'Les parcours ajoutent clés, gardes et plus. Amène la clé dorée à la serrure pour ouvrir la grille !', 'tc.key.t': 'Ouvre la grille, évade-toi', 'tc.key.ok': 'Les clés, c’est acquis !',
  'tc.rtask': 'Évade-toi avec cette règle', 'tc.rok': 'Belle évasion !', 'tc.spot': 'Repéré ! Recommence', 'tc.more': 'Détails', 'tc.fin': 'Terminer',
  'tc.ready': 'Tu maîtrises les bases de l’évasion ! Commence par Halden.', 'tc.left': 'Il reste {n} étapes.', 'tc.goleft': 'Faire la suite', 'tc.halden': 'Aller à Halden',
  'tc.play': 'Jouer cette règle', 'tc.again': 'Encore', 'tc.rdone': '« {r} » maîtrisé ! Essaie-le dans les niveaux.', 'tc.try': 'Essayer',
  'ru.d': 'Touche une règle pour t’entraîner sur un vrai plateau.',
});
add('pt', {
  'tc.go.h': 'Rumo à saída', 'tc.go.b': 'O detento laranja é você. Segure e deslize até a EXIT à direita.', 'tc.go.t': 'Deslize o detento até a EXIT', 'tc.go.ok': 'Boa fuga! Fácil, né?',
  'tc.axis.h': 'Blocos seguem o comprimento', 'tc.axis.b': 'Os altos sobem e descem; os largos vão para os lados. Abra caminho!', 'tc.axis.t': 'Tire o bloco alto e fuja', 'tc.axis.ok': 'Caminho livre!',
  'tc.order.h': 'A ordem importa', 'tc.order.b': 'O bloco alto só pode descer, mas outro bloco atrapalha… qual vai primeiro?', 'tc.order.t': 'Fuja em 3 movimentos', 'tc.order.ok': 'Ordem perfeita!',
  'tc.stars.h': 'Mínimo de movimentos = ★3', 'tc.stars.b': 'Cada deslize conta 1, não importa a distância. No mínimo, ★3. Errou? Reiniciar!', 'tc.stars.t': 'Fuja em {o} para ★3', 'tc.stars.ok': 'Mínimo: ★3!', 'tc.over': '★3 pede {o}. Reinicie e tente de novo!',
  'tc.help.h': 'Travou? Dica e Desfazer', 'tc.help.b': 'Dica ilumina o próximo movimento. Desfazer volta um movimento.', 'tc.help.t': 'Fuja usando uma dica', 'tc.help.ok': 'Boa! Nas fases, 3 dicas grátis por fase', 'tc.help.ok0': 'Sem dica! Impressionante',
  'tc.key.h': 'Armadilhas à vista', 'tc.key.b': 'As rotas trazem chaves, guardas e mais. Leve a chave dourada à fechadura para abrir o portão!', 'tc.key.t': 'Abra o portão e fuja', 'tc.key.ok': 'Chaves dominadas!',
  'tc.rtask': 'Fuja usando esta regra', 'tc.rok': 'Boa fuga!', 'tc.spot': 'Te viram! Reinicie e tente de novo', 'tc.more': 'Detalhes', 'tc.fin': 'Concluir',
  'tc.ready': 'Você já sabe o básico da fuga! Comece por Halden.', 'tc.left': 'Faltam {n} passos.', 'tc.goleft': 'Fazer o resto', 'tc.halden': 'Ir para Halden',
  'tc.play': 'Jogar esta regra', 'tc.again': 'De novo', 'tc.rdone': '“{r}” dominado! Teste nas fases.', 'tc.try': 'Experimentar',
  'ru.d': 'Toque numa regra para praticar num tabuleiro de verdade.',
});
add('de', {
  'tc.go.h': 'Ab zum Ausgang', 'tc.go.b': 'Der orange Häftling bist du. Pack ihn und schieb ihn bis zum EXIT rechts.', 'tc.go.t': 'Schieb den Häftling zum EXIT', 'tc.go.ok': 'Ausgebrochen! Leicht, oder?',
  'tc.axis.h': 'Blöcke gleiten längs', 'tc.axis.b': 'Hohe Blöcke fahren hoch und runter, breite nach links und rechts. Mach den Weg frei!', 'tc.axis.t': 'Block weg, dann raus', 'tc.axis.ok': 'Der Weg ist frei!',
  'tc.order.h': 'Die Reihenfolge zählt', 'tc.order.b': 'Der hohe Block kann nur nach unten, doch dort steht ein anderer … wer zuerst?', 'tc.order.t': 'In 3 Zügen ausbrechen', 'tc.order.ok': 'Perfekte Reihenfolge!',
  'tc.stars.h': 'Wenigste Züge = ★3', 'tc.stars.b': 'Jedes Schieben ist 1 Zug, egal wie weit. Mit dem Minimum gibt’s ★3. Verpatzt? Neustart!', 'tc.stars.t': 'In {o} Zügen raus für ★3', 'tc.stars.ok': 'Minimum geschafft: ★3!', 'tc.over': '★3 braucht {o} Züge. Neustart!',
  'tc.help.h': 'Fest? Tipp und Zurück', 'tc.help.b': '„Tipp“ zeigt den nächsten Zug. „Zurück“ nimmt einen Zug zurück.', 'tc.help.t': 'Mit einem Tipp ausbrechen', 'tc.help.ok': 'Gut! In den Stufen sind 3 Tipps pro Stufe gratis', 'tc.help.ok0': 'Ohne Tipp raus – stark!',
  'tc.key.h': 'Jetzt mit Tricks', 'tc.key.b': 'Kurse bringen Schlüssel, Wächter und mehr. Bring den goldenen Schlüssel zum Schlüsselloch, dann geht das Tor auf!', 'tc.key.t': 'Tor aufschließen, raus', 'tc.key.ok': 'Schlüssel? Kein Problem!',
  'tc.rtask': 'Brich mit dieser Regel aus', 'tc.rok': 'Ausgebrochen!', 'tc.spot': 'Erwischt! Neustart und nochmal', 'tc.more': 'Details', 'tc.fin': 'Fertig',
  'tc.ready': 'Die Grundlagen sitzen! Fang mit Halden an.', 'tc.left': 'Noch {n} Schritte.', 'tc.goleft': 'Rest machen', 'tc.halden': 'Nach Halden',
  'tc.play': 'Diese Regel spielen', 'tc.again': 'Nochmal', 'tc.rdone': '„{r}“ sitzt! Probier es in den Stufen.', 'tc.try': 'Ausprobieren',
  'ru.d': 'Tippe auf eine Regel, um sie auf einem echten Brett zu üben.',
});
add('ru', {
  'tc.go.h': 'К выходу', 'tc.go.b': 'Оранжевый узник — это вы. Захватите его и проведите к EXIT справа.', 'tc.go.t': 'Сдвиньте узника к EXIT', 'tc.go.ok': 'Побег удался! Легко, правда?',
  'tc.axis.h': 'Блок ходит вдоль', 'tc.axis.b': 'Высокие блоки ходят вверх-вниз, широкие — влево-вправо. Расчистите путь!', 'tc.axis.t': 'Уберите блок и бегите', 'tc.axis.ok': 'Путь свободен!',
  'tc.order.h': 'Важен порядок', 'tc.order.b': 'Высокий блок может уйти только вниз, но там другой блок… кого первым?', 'tc.order.t': 'Сбегите за 3 хода', 'tc.order.ok': 'Идеальный порядок!',
  'tc.stars.h': 'Меньше ходов — ★3', 'tc.stars.b': 'Сдвиг на любое расстояние — 1 ход. Минимум даёт ★3. Не вышло? «Заново»!', 'tc.stars.t': 'Сбегите за {o} ходов ради ★3', 'tc.stars.ok': 'Минимум — ★3!', 'tc.over': 'Для ★3 нужно {o}. Жмите «Заново»!',
  'tc.help.h': 'Застряли? Подсказка и отмена', 'tc.help.b': '«Подсказка» подсветит следующий ход. «Отменить» вернёт ход назад.', 'tc.help.t': 'Сбегите с подсказкой', 'tc.help.ok': 'Отлично! В уровнях 3 подсказки на уровень бесплатно', 'tc.help.ok0': 'Без подсказки — круто!',
  'tc.key.h': 'Появятся ловушки', 'tc.key.b': 'Дальше будут ключи, охрана и другое. Доставьте золотой ключ к замку — и ворота откроются!', 'tc.key.t': 'Откройте ворота и бегите', 'tc.key.ok': 'С ключами разобрались!',
  'tc.rtask': 'Сбегите по этому правилу', 'tc.rok': 'Побег удался!', 'tc.spot': 'Вас заметили! Жмите «Заново»', 'tc.more': 'Подробнее', 'tc.fin': 'Готово',
  'tc.ready': 'Основы побега освоены! Начните с Халдена.', 'tc.left': 'Осталось шагов: {n}.', 'tc.goleft': 'Пройти остальное', 'tc.halden': 'В Халден',
  'tc.play': 'Играть по правилу', 'tc.again': 'Ещё раз', 'tc.rdone': '«{r}» освоено! Попробуйте в уровнях.', 'tc.try': 'Попробовать',
  'ru.d': 'Нажмите на правило, чтобы потренироваться на настоящем поле.',
});
add('tr', {
  'tc.go.h': 'Çıkışa git', 'tc.go.b': 'Turuncu mahkûm sensin. Tut ve sağdaki EXIT’e kadar kaydır.', 'tc.go.t': 'Mahkûmu EXIT’e kaydır', 'tc.go.ok': 'Firar başarılı! Kolaymış, değil mi?',
  'tc.axis.h': 'Bloklar boyuna kayar', 'tc.axis.b': 'Uzun bloklar yukarı-aşağı, geniş bloklar sağa-sola gider. Yolu aç!', 'tc.axis.t': 'Uzun bloğu çek, sonra kaç', 'tc.axis.ok': 'Yol açıldı!',
  'tc.order.h': 'Sıra önemli', 'tc.order.b': 'Uzun blok ancak aşağı gidebilir ama orada başka blok var… önce hangisi?', 'tc.order.t': '3 hamlede kaç', 'tc.order.ok': 'Kusursuz sıra!',
  'tc.stars.h': 'En az hamle = ★3', 'tc.stars.b': 'Ne kadar kayarsa kaysın 1 hamle. En azıyla ★3. Olmadı mı? Yeniden!', 'tc.stars.t': '★3 için {o} hamlede kaç', 'tc.stars.ok': 'En az hamle: ★3!', 'tc.over': '★3 için {o} hamle. Yeniden dene!',
  'tc.help.h': 'Takıldın mı? İpucu ve Geri al', 'tc.help.b': 'İpucu sıradaki hamleyi yakar. Geri al bir hamleyi geri alır.', 'tc.help.t': 'İpucu kullanarak kaç', 'tc.help.ok': 'Güzel! Bölümlerde her bölüme 3 ipucu ücretsiz', 'tc.help.ok0': 'İpucusuz kaçtın, harika!',
  'tc.key.h': 'Tuzaklar geliyor', 'tc.key.b': 'Parkurlarda anahtarlar, gardiyanlar ve dahası var. Altın anahtarı kilide götür, kapı açılsın!', 'tc.key.t': 'Kapıyı anahtarla aç ve kaç', 'tc.key.ok': 'Anahtar işi tamam!',
  'tc.rtask': 'Bu kuralla kaç', 'tc.rok': 'Firar başarılı!', 'tc.spot': 'Yakalandın! Yeniden dene', 'tc.more': 'Ayrıntı', 'tc.fin': 'Bitir',
  'tc.ready': 'Firarın temellerini öğrendin! Halden’den başla.', 'tc.left': '{n} adım kaldı.', 'tc.goleft': 'Kalanı yap', 'tc.halden': 'Halden’e git',
  'tc.play': 'Bu kuralı oyna', 'tc.again': 'Tekrar', 'tc.rdone': '“{r}” tamam! Bölümlerde dene.', 'tc.try': 'Dene',
  'ru.d': 'Gerçek bir tahtada denemek için bir kurala dokun.',
});
add('id', {
  'tc.go.h': 'Menuju pintu keluar', 'tc.go.b': 'Napi oranye itu kamu. Pegang lalu geser sampai EXIT di kanan.', 'tc.go.t': 'Geser napi ke EXIT', 'tc.go.ok': 'Kabur berhasil! Gampang, kan?',
  'tc.axis.h': 'Blok bergerak memanjang', 'tc.axis.b': 'Blok tegak naik-turun, blok lebar kiri-kanan. Buka jalannya!', 'tc.axis.t': 'Geser blok tegak, lalu kabur', 'tc.axis.ok': 'Jalan terbuka!',
  'tc.order.h': 'Urutan itu penting', 'tc.order.b': 'Blok tegak cuma bisa turun, tapi ada blok lain di bawah… mana dulu?', 'tc.order.t': 'Kabur dalam 3 langkah', 'tc.order.ok': 'Urutan sempurna!',
  'tc.stars.h': 'Langkah tersedikit = ★3', 'tc.stars.b': 'Sejauh apa pun, satu geser = 1 langkah. Paling sedikit dapat ★3. Gagal? Ulang!', 'tc.stars.t': 'Kabur dalam {o} langkah untuk ★3', 'tc.stars.ok': 'Langkah minimum: ★3!', 'tc.over': '★3 butuh {o} langkah. Tekan Ulang!',
  'tc.help.h': 'Buntu? Petunjuk dan Urungkan', 'tc.help.b': 'Petunjuk menyalakan langkah berikutnya. Urungkan membatalkan satu langkah.', 'tc.help.t': 'Kabur dengan petunjuk', 'tc.help.ok': 'Bagus! Di tahap, 3 petunjuk gratis per tahap', 'tc.help.ok0': 'Tanpa petunjuk! Hebat',
  'tc.key.h': 'Ada jebakan juga', 'tc.key.b': 'Rute berisi kunci, penjaga, dan lainnya. Bawa kunci emas ke lubang kunci untuk membuka gerbang!', 'tc.key.t': 'Buka gerbang lalu kabur', 'tc.key.ok': 'Soal kunci, beres!',
  'tc.rtask': 'Kabur dengan aturan ini', 'tc.rok': 'Kabur berhasil!', 'tc.spot': 'Ketahuan! Ulang dan coba lagi', 'tc.more': 'Detail', 'tc.fin': 'Selesai',
  'tc.ready': 'Dasar kabur sudah dikuasai! Mulai dari Halden.', 'tc.left': 'Tinggal {n} bagian lagi.', 'tc.goleft': 'Lanjutkan sisanya', 'tc.halden': 'Ke Halden',
  'tc.play': 'Main aturan ini', 'tc.again': 'Lagi', 'tc.rdone': '“{r}” sudah dikuasai! Coba di tahap.', 'tc.try': 'Coba',
  'ru.d': 'Ketuk aturan untuk berlatih di papan sungguhan.',
});
add('hi', {
  'tc.go.h': 'निकास की ओर', 'tc.go.b': 'नारंगी क़ैदी तुम हो। उसे पकड़ो और दाईं ओर के EXIT तक खिसकाओ।', 'tc.go.t': 'क़ैदी को EXIT तक खिसकाओ', 'tc.go.ok': 'फरारी सफल! आसान था न?',
  'tc.axis.h': 'ब्लॉक लंबाई में चलते हैं', 'tc.axis.b': 'खड़े ब्लॉक ऊपर-नीचे, लेटे ब्लॉक दाएँ-बाएँ चलते हैं। रास्ता खोलो!', 'tc.axis.t': 'खड़ा ब्लॉक हटाओ, फिर भागो', 'tc.axis.ok': 'रास्ता खुल गया!',
  'tc.order.h': 'क्रम ज़रूरी है', 'tc.order.b': 'खड़ा ब्लॉक सिर्फ़ नीचे जा सकता है, पर वहाँ दूसरा ब्लॉक है… पहले कौन?', 'tc.order.t': '3 चालों में भागो', 'tc.order.ok': 'बिल्कुल सही क्रम!',
  'tc.stars.h': 'सबसे कम चालें = ★3', 'tc.stars.b': 'कितना भी खिसकाओ, 1 चाल। सबसे कम चालों में ★3। गड़बड़? फिर शुरू!', 'tc.stars.t': '★3 के लिए {o} चालों में भागो', 'tc.stars.ok': 'सबसे कम चालें: ★3!', 'tc.over': '★3 के लिए {o} चालें। फिर शुरू दबाओ!',
  'tc.help.h': 'अटके? संकेत और अनडू', 'tc.help.b': 'संकेत अगली चाल चमकाता है। अनडू एक चाल वापस लेता है।', 'tc.help.t': 'संकेत लेकर भागो', 'tc.help.ok': 'बढ़िया! स्टेज में हर स्टेज पर 3 संकेत मुफ़्त', 'tc.help.ok0': 'बिना संकेत के! शाबाश',
  'tc.key.h': 'आगे और जुगाड़', 'tc.key.b': 'कोर्स में चाबियाँ, गार्ड और भी बहुत कुछ है। सुनहरी चाबी ताले तक ले जाओ, फाटक खुल जाएगा!', 'tc.key.t': 'चाबी से फाटक खोलो और भागो', 'tc.key.ok': 'चाबी भी आ गई!',
  'tc.rtask': 'इस नियम से भागो', 'tc.rok': 'फरारी सफल!', 'tc.spot': 'पकड़े गए! फिर शुरू करो', 'tc.more': 'विवरण', 'tc.fin': 'पूरा',
  'tc.ready': 'फरारी की बुनियादी बातें आ गईं! हाल्डेन से शुरू करो।', 'tc.left': 'अभी {n} चरण बाक़ी हैं।', 'tc.goleft': 'बाक़ी करो', 'tc.halden': 'हाल्डेन चलो',
  'tc.play': 'यह नियम खेलो', 'tc.again': 'फिर से', 'tc.rdone': '“{r}” आ गया! स्टेज में आज़माओ।', 'tc.try': 'आज़माओ',
  'ru.d': 'असली बोर्ड पर अभ्यास के लिए किसी नियम पर टैप करो।',
});
add('ar', {
  'tc.go.h': 'إلى المخرج', 'tc.go.b': 'السجين البرتقالي هو أنت. أمسكه واسحبه حتى EXIT على اليمين.', 'tc.go.t': 'اسحب السجين إلى EXIT', 'tc.go.ok': 'هروب ناجح! سهل، أليس كذلك؟',
  'tc.axis.h': 'الكتلة تتحرك بطولها', 'tc.axis.b': 'الكتل الطويلة تتحرك لأعلى وأسفل، والعريضة يمينًا ويسارًا. افتح الطريق!', 'tc.axis.t': 'أبعد الكتلة الطويلة ثم اهرب', 'tc.axis.ok': 'الطريق مفتوح!',
  'tc.order.h': 'الترتيب مهم', 'tc.order.b': 'الكتلة الطويلة لا تستطيع إلا النزول، لكن هناك كتلة أخرى… أيهما أولًا؟', 'tc.order.t': 'اهرب في 3 نقلات', 'tc.order.ok': 'ترتيب مثالي!',
  'tc.stars.h': 'أقل نقلات = ★3', 'tc.stars.b': 'كل سحبة نقلة واحدة مهما طالت. بأقل عدد تنال ★3. أخطأت؟ إعادة!', 'tc.stars.t': 'اهرب في {o} نقلات لتنال ★3', 'tc.stars.ok': 'أقل عدد: ★3!', 'tc.over': '★3 تحتاج {o} نقلات. اضغط إعادة!',
  'tc.help.h': 'علِقت؟ تلميح وتراجع', 'tc.help.b': '«تلميح» يضيء النقلة التالية. «تراجع» يلغي نقلة واحدة.', 'tc.help.t': 'اهرب مستعينًا بتلميح', 'tc.help.ok': 'رائع! في المراحل 3 تلميحات مجانية لكل مرحلة', 'tc.help.ok0': 'بلا تلميح! مذهل',
  'tc.key.h': 'فخاخ في الطريق', 'tc.key.b': 'في المسارات مفاتيح وحراس وغير ذلك. أوصل المفتاح الذهبي إلى القفل لتنفتح البوابة!', 'tc.key.t': 'افتح البوابة بالمفتاح واهرب', 'tc.key.ok': 'أتقنت المفاتيح!',
  'tc.rtask': 'اهرب بهذه القاعدة', 'tc.rok': 'هروب ناجح!', 'tc.spot': 'كُشفت! أعد المحاولة', 'tc.more': 'التفاصيل', 'tc.fin': 'إنهاء',
  'tc.ready': 'أتقنت أساسيات الهروب! ابدأ بهالدن.', 'tc.left': 'بقيت {n} خطوات.', 'tc.goleft': 'أكمل الباقي', 'tc.halden': 'إلى هالدن',
  'tc.play': 'العب هذه القاعدة', 'tc.again': 'مرة أخرى', 'tc.rdone': 'أتقنت «{r}»! جرّبها في المراحل.', 'tc.try': 'جرّب',
  'ru.d': 'اضغط على قاعدة لتتدرّب عليها على لوحة حقيقية.',
});
})();
