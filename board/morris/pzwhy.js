/* =====================================================================
   Morris puzzles: what the defender's reply did after a move off the solution (2026-12-12, claude/lesson-quality.md 追42).
   A wrong move that does not lose at once is played on (no "mistake": it only costs the stars) and the defender answers with the
   engine's move. The words after it say the board's fact of that reply (its point marked red) and, from the solver, whether the
   goal (a win / a mill) is still there in the moves left:
     cap    — the reply closed a mill and took one of your pieces
     block  — the reply took the point where you would have closed a mill
     threat — the reply made a mill threat of its own (it closes a mill next move unless you stop it)
     place  — another placement, nothing of the above
     free   — a move (not a placement) after which the defender's pieces have more (from → to) moves than before it: room against a blockade
     move   — another move (a slide, or a jump with three pieces), nothing of the above
     only   — added when the reply was the only legal move
   then reach / noreach (W = a win puzzle, M = a mill puzzle) with the moves left.
   Used by the 2D page (morris/index.html puzzleMove) and the 3D table (atlas/puzzles.js mmMoved; モリフク's Japanese is OWN.ja).
   Checked by tools/lesson-verify-mmstray.js (every wrong first move × the reply: the class is the board's fact).
   window.MorrisPzWhy = { why(mid, r) → { k, only }, text, say, T, OWN } · module.exports the same (Node).
   ===================================================================== */
(function () {
  'use strict';
  const NONE = 31, mF = m => m & 31, mT = m => (m >> 5) & 31, mR = m => (m >> 10) & 31;
  // the 2D page's words (polite, as morris/i18n.js pz.*)
  const T = {
    ja: { free: '相手は赤い印の点へ駒を動かして、自分の駒の動ける場所を広げました。', cap: '相手はミルを作って、赤い印のあなたの駒を1つ取りました。', block: '相手は、あなたがミルを作るはずの赤い印の点をふさぎました。', threat: '相手は赤い印の点に駒を進めて、次にミルを作れる形にしました。', place: '相手は赤い印の点に駒を置きました。', move: '相手は赤い印の点へ駒を動かしました。', only: '相手が指せる手はこれだけでした。', reachW: '残り{n}手で、まだ勝ちに届く手があります。', noreachW: 'この受けで、残り{n}手ではもう勝てなくなりました。', reachM: '残り{n}手で、まだミルを作れる手があります。', noreachM: 'この受けで、残り{n}手ではもうミルを作れなくなりました。' },
    en: { free: 'The opponent moved a piece to the red point and gave its pieces more room to move.', cap: 'The opponent closed a mill and took one of your pieces (red point).', block: 'The opponent took the red point, where you would have closed a mill.', threat: 'The opponent moved to the red point and now threatens to close a mill next move.', place: 'The opponent placed a piece on the red point.', move: 'The opponent moved a piece to the red point.', only: 'It was the opponent’s only legal move.', reachW: 'Moves left: {n} — a win is still there.', noreachW: 'After this reply there is no win in the {n} moves left.', reachM: 'Moves left: {n} — a mill is still there.', noreachM: 'After this reply you can no longer close a mill in the {n} moves left.' },
    zh: { free: '对方把棋子走到红色标记的点，让自己的棋子有了更多可走的位置。', cap: '对方成三，吃掉了你在红色标记处的一枚棋子。', block: '对方占住了红色标记的点，那是你本来要成三的地方。', threat: '对方把棋子走到红色标记的点，下一步就能成三。', place: '对方在红色标记的点放了一枚棋子。', move: '对方把棋子走到了红色标记的点。', only: '对方只有这一步可走。', reachW: '还剩{n}步，仍然有取胜的走法。', noreachW: '这样应对之后，剩下的{n}步已经赢不了了。', reachM: '还剩{n}步，仍然有成三的走法。', noreachM: '这样应对之后，剩下的{n}步已经无法成三了。' },
    'zh-TW': { free: '對方把棋子走到紅色標記的點，讓自己的棋子有了更多可走的位置。', cap: '對方成三，吃掉了你在紅色標記處的一枚棋子。', block: '對方占住了紅色標記的點，那是你本來要成三的地方。', threat: '對方把棋子走到紅色標記的點，下一步就能成三。', place: '對方在紅色標記的點放了一枚棋子。', move: '對方把棋子走到了紅色標記的點。', only: '對方只有這一步可走。', reachW: '還剩{n}步，仍然有取勝的走法。', noreachW: '這樣應對之後，剩下的{n}步已經贏不了了。', reachM: '還剩{n}步，仍然有成三的走法。', noreachM: '這樣應對之後，剩下的{n}步已經無法成三了。' },
    ko: { free: '상대가 빨간 표시의 점으로 말을 옮겨, 자기 말이 움직일 자리를 넓혔어요.', cap: '상대가 밀을 만들어 빨간 표시의 내 말 하나를 잡았어요.', block: '상대가 내가 밀을 만들 빨간 표시의 점을 막았어요.', threat: '상대가 빨간 표시의 점으로 말을 옮겨, 다음 수에 밀을 만들 수 있는 모양이 됐어요.', place: '상대가 빨간 표시의 점에 말을 놓았어요.', move: '상대가 빨간 표시의 점으로 말을 옮겼어요.', only: '상대가 둘 수 있는 수는 이것뿐이었어요.', reachW: '남은 {n}수 안에 아직 이기는 수가 있어요.', noreachW: '이 응수로 남은 {n}수 안에는 더 이상 이길 수 없어요.', reachM: '남은 {n}수 안에 아직 밀을 만드는 수가 있어요.', noreachM: '이 응수로 남은 {n}수 안에는 더 이상 밀을 만들 수 없어요.' },
    es: { free: 'El rival movió una pieza al punto rojo y dio a sus piezas más espacio para moverse.', cap: 'El rival hizo un molino y capturó una de tus piezas (punto rojo).', block: 'El rival ocupó el punto rojo, donde ibas a cerrar un molino.', threat: 'El rival movió al punto rojo y amenaza con cerrar un molino en la próxima jugada.', place: 'El rival colocó una pieza en el punto rojo.', move: 'El rival movió una pieza al punto rojo.', only: 'Era la única jugada legal del rival.', reachW: 'Jugadas restantes: {n}; aún hay una victoria.', noreachW: 'Tras esta respuesta ya no hay victoria en las {n} jugadas restantes.', reachM: 'Jugadas restantes: {n}; aún puedes cerrar un molino.', noreachM: 'Tras esta respuesta ya no puedes cerrar un molino en las {n} jugadas restantes.' },
    fr: { free: 'L’adversaire a déplacé une pièce sur le point rouge et donné plus de place à ses pièces pour bouger.', cap: 'L’adversaire a fermé un moulin et pris une de tes pièces (point rouge).', block: 'L’adversaire a occupé le point rouge, là où tu allais fermer un moulin.', threat: 'L’adversaire est venu sur le point rouge et menace de fermer un moulin au prochain coup.', place: 'L’adversaire a posé une pièce sur le point rouge.', move: 'L’adversaire a déplacé une pièce sur le point rouge.', only: 'C’était le seul coup légal de l’adversaire.', reachW: 'Coups restants : {n} ; une victoire est encore possible.', noreachW: 'Après cette réponse, plus de victoire possible dans les {n} coups restants.', reachM: 'Coups restants : {n} ; un moulin est encore possible.', noreachM: 'Après cette réponse, tu ne peux plus fermer de moulin dans les {n} coups restants.' },
    pt: { free: 'O adversário moveu uma peça para o ponto vermelho e deu às suas peças mais espaço para se mover.', cap: 'O adversário fechou um moinho e capturou uma das suas peças (ponto vermelho).', block: 'O adversário ocupou o ponto vermelho, onde você fecharia um moinho.', threat: 'O adversário foi ao ponto vermelho e ameaça fechar um moinho no próximo lance.', place: 'O adversário colocou uma peça no ponto vermelho.', move: 'O adversário moveu uma peça para o ponto vermelho.', only: 'Era o único lance legal do adversário.', reachW: 'Lances restantes: {n}; ainda há uma vitória.', noreachW: 'Depois desta resposta, não há mais vitória nos {n} lances restantes.', reachM: 'Lances restantes: {n}; ainda dá para fechar um moinho.', noreachM: 'Depois desta resposta, não dá mais para fechar um moinho nos {n} lances restantes.' },
    de: { free: 'Der Gegner hat einen Stein auf den roten Punkt gezogen und seinen Steinen mehr Zugmöglichkeiten verschafft.', cap: 'Der Gegner hat eine Mühle geschlossen und einen deiner Steine genommen (roter Punkt).', block: 'Der Gegner hat den roten Punkt besetzt, auf dem du eine Mühle geschlossen hättest.', threat: 'Der Gegner ist auf den roten Punkt gezogen und droht im nächsten Zug eine Mühle.', place: 'Der Gegner hat einen Stein auf den roten Punkt gesetzt.', move: 'Der Gegner hat einen Stein auf den roten Punkt gezogen.', only: 'Es war der einzige erlaubte Zug des Gegners.', reachW: 'Verbleibende Züge: {n} – ein Sieg ist noch möglich.', noreachW: 'Nach dieser Antwort gibt es in den {n} verbleibenden Zügen keinen Sieg mehr.', reachM: 'Verbleibende Züge: {n} – eine Mühle ist noch möglich.', noreachM: 'Nach dieser Antwort kannst du in den {n} verbleibenden Zügen keine Mühle mehr schließen.' },
    ru: { free: 'Соперник передвинул фишку на красную точку и дал своим фишкам больше простора для ходов.', cap: 'Соперник построил мельницу и снял одну твою фишку (красная точка).', block: 'Соперник занял красную точку — там ты мог замкнуть мельницу.', threat: 'Соперник пошёл на красную точку и следующим ходом грозит построить мельницу.', place: 'Соперник поставил фишку на красную точку.', move: 'Соперник передвинул фишку на красную точку.', only: 'Других ходов у соперника не было.', reachW: 'Осталось ходов: {n} — победа ещё возможна.', noreachW: 'После этого ответа за оставшиеся {n} ходов победить уже нельзя.', reachM: 'Осталось ходов: {n} — мельница ещё возможна.', noreachM: 'После этого ответа за оставшиеся {n} ходов мельницу уже не построить.' },
    tr: { free: 'Rakip bir taşını kırmızı noktaya oynadı ve taşlarına hareket edecek daha fazla yer açtı.', cap: 'Rakip bir değirmen kurdu ve taşlarından birini aldı (kırmızı nokta).', block: 'Rakip, değirmen kuracağın kırmızı noktayı kapattı.', threat: 'Rakip kırmızı noktaya geçti; bir sonraki hamlede değirmen kurmakla tehdit ediyor.', place: 'Rakip kırmızı noktaya bir taş koydu.', move: 'Rakip bir taşını kırmızı noktaya oynadı.', only: 'Rakibin oynayabileceği tek hamle buydu.', reachW: 'Kalan hamle: {n} — kazanç hâlâ mümkün.', noreachW: 'Bu cevaptan sonra kalan {n} hamlede artık kazanılamıyor.', reachM: 'Kalan hamle: {n} — değirmen hâlâ mümkün.', noreachM: 'Bu cevaptan sonra kalan {n} hamlede artık değirmen kurulamıyor.' },
    id: { free: 'Lawan memindahkan bidak ke titik merah dan memberi bidak-bidaknya lebih banyak ruang untuk bergerak.', cap: 'Lawan membentuk mill dan mengambil satu bidakmu (titik merah).', block: 'Lawan menempati titik merah, tempat kamu akan membentuk mill.', threat: 'Lawan pindah ke titik merah dan mengancam membentuk mill di langkah berikutnya.', place: 'Lawan menaruh bidak di titik merah.', move: 'Lawan memindahkan bidak ke titik merah.', only: 'Itu satu-satunya langkah sah lawan.', reachW: 'Sisa langkah: {n} — kemenangan masih ada.', noreachW: 'Setelah jawaban ini tidak ada lagi kemenangan dalam {n} langkah tersisa.', reachM: 'Sisa langkah: {n} — mill masih bisa dibentuk.', noreachM: 'Setelah jawaban ini kamu tidak bisa lagi membentuk mill dalam {n} langkah tersisa.' },
    hi: { free: 'प्रतिद्वंद्वी ने गोटी लाल बिंदु पर चलाकर अपनी गोटियों को चलने की ज़्यादा जगह दे दी।', cap: 'प्रतिद्वंद्वी ने मिल बनाकर तुम्हारी एक गोटी ले ली (लाल बिंदु)।', block: 'प्रतिद्वंद्वी ने लाल बिंदु घेर लिया, जहाँ तुम मिल बनाने वाले थे।', threat: 'प्रतिद्वंद्वी लाल बिंदु पर आया और अगली चाल में मिल बनाने की धमकी दे रहा है।', place: 'प्रतिद्वंद्वी ने लाल बिंदु पर गोटी रखी।', move: 'प्रतिद्वंद्वी ने गोटी लाल बिंदु पर चलाई।', only: 'प्रतिद्वंद्वी के पास यही एक वैध चाल थी।', reachW: 'बची चालें: {n} — जीत अब भी संभव है।', noreachW: 'इस जवाब के बाद बची {n} चालों में अब जीत नहीं है।', reachM: 'बची चालें: {n} — मिल अब भी बन सकती है।', noreachM: 'इस जवाब के बाद बची {n} चालों में अब मिल नहीं बन सकती।' },
    ar: { free: 'حرّك الخصم قطعة إلى النقطة الحمراء ومنح قطعه مجالًا أوسع للحركة.', cap: 'كوّن الخصم طاحونة وأخذ قطعة من قطعك (النقطة الحمراء).', block: 'شغل الخصم النقطة الحمراء، حيث كنت ستكمل طاحونة.', threat: 'انتقل الخصم إلى النقطة الحمراء ويهدد بتكوين طاحونة في النقلة التالية.', place: 'وضع الخصم قطعة على النقطة الحمراء.', move: 'حرّك الخصم قطعة إلى النقطة الحمراء.', only: 'كانت هذه النقلة الوحيدة المسموحة للخصم.', reachW: 'النقلات المتبقية: {n} — ما زال الفوز ممكنًا.', noreachW: 'بعد هذا الرد لم يعد الفوز ممكنًا في النقلات المتبقية ({n}).', reachM: 'النقلات المتبقية: {n} — ما زالت الطاحونة ممكنة.', noreachM: 'بعد هذا الرد لم يعد تكوين طاحونة ممكنًا في النقلات المتبقية ({n}).' },
  };
  // モリフク's words on the 3D table (plain, 「きみ」; the other languages use T); arrays pick by turn
  const OWN = {
    ja: {
      cap: ['あっ、相手がミルを作って、赤い印のきみの駒を1つ取っちゃった。', '赤い印を見て。相手にミルを作られて、きみの駒が1つ取られたよ。'],
      block: ['相手は、きみがミルを作るはずだった赤い印の点をふさいだよ。', '赤い印の点、きみのミルの場所だったのに、相手に先に入られちゃった。'],
      threat: ['相手は赤い印の点に動いて、次にミルを作れる形にしたよ。気をつけて！', '赤い印を見て。相手は次の手でミルを作れる形になったんだ。'],
      place: ['相手は赤い印の点に駒を置いたよ。', '赤い印の点に、相手が駒を1つ置いたんだ。'],
      free: ['相手は赤い印の点へ駒を動かして、自分の駒が動ける場所を広げたよ。', '赤い印を見て。相手の駒が動いて、相手の動ける場所が増えちゃった。'],
      move: ['相手は赤い印の点へ駒を動かしたよ。', '赤い印の点へ、相手の駒が1つ動いたんだ。'],
      only: ['相手が指せる手は、これしかなかったんだ。'],
      reachW: ['でも大丈夫、残り{n}手でまだ勝ちに届くよ。次の1手を読んでみて！', 'まだいける！ 残り{n}手で勝つ道が残ってるんだ。見つけてみて！'],
      noreachW: ['この受けで、残り{n}手ではもう勝てなくなったんだ。最後まで指して、形を覚えよう！', '残り{n}手で勝つ道は消えちゃった。次は最初の1手をじっくり読もうね。'],
      reachM: ['でも大丈夫、残り{n}手でまだミルを作れるよ。次の1手を読んでみて！', 'まだいける！ 残り{n}手でミルを作る道が残ってるんだ。見つけてみて！'],
      noreachM: ['この受けで、残り{n}手ではもうミルを作れなくなったんだ。最後まで指して、形を覚えよう！', '残り{n}手でミルを作る道は消えちゃった。次は最初の1手をじっくり読もうね。'],
    },
  };
  const hasMill = q => q.moves().some(x => mR(x) !== NONE), mob = q => new Set(q.moves().map(x => x & 1023)).size;   // (mob: the (from → to) moves)
  // the reply r in mid (the position after the wrong move, the defender to move): its class on the board
  function why(mid, r) {
    const me = mid.side, you = 3 - me, t = mT(r), only = mid.moves().length === 1;
    if (mR(r) !== NONE) return { k: 'cap', only };
    const z = mid.clone(); z.side = you;   // the attacker's mill moves had it been its turn: did the reply stand on their point?
    if (z.moves().some(x => mR(x) !== NONE && mT(x) === t)) return { k: 'block', only };
    const after = mid.clone(); after.play(r); const z2 = after.clone(); z2.side = me;
    if (hasMill(z2) && !hasMill(mid)) return { k: 'threat', only };
    if (mF(r) !== NONE && !mid.placing() && mob(z2) > mob(mid)) return { k: 'free', only };
    return { k: mF(r) === NONE ? 'place' : 'move', only };
  }
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, q) => v && v[q] != null ? v[q] : '');
  const text = (lang, k, v, own) => { const L = T[lang] || T.en, S = (own && own[k]) || L[k] || T.en[k]; return fill(Array.isArray(S) ? S[((v && v.j) | 0) % S.length] : S, v); };
  // the whole message: the fact (+ only), then reach / noreach (null: the count is used up and the caller says so); goal 'mill' or a win
  const say = (lang, w, reach, n, goal, own, j) => {
    const v = { n, j }, G = goal === 'mill' ? 'M' : 'W';
    return text(lang, w.k, v, own) + (w.only ? ' ' + text(lang, 'only', v, own) : '') + (reach == null ? '' : ' ' + text(lang, (reach ? 'reach' : 'noreach') + G, v, own));
  };
  const API = { why, text, say, T, OWN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.MorrisPzWhy = API;
})();
