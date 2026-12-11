/* =====================================================================
   Tafl puzzles: what the opponent's reply did after a move off the solution (2026-12-12 担当A, claude/lesson-quality.md 追42・追20;
   the same idea as board/checkers/pzwhy.js and board/xiangqi/pzwhy.js).
   The puzzles ("escape the king in N" / "capture the king in N") go on after a wrong (not losing) move — it only costs the stars —
   and the opponent answers with the engine's move. The words after it say the board's fact of that reply (its square marked red)
   and whether the goal is still there in the moves left (the solver's answer, asked by the caller):
     cap1 / capN — the reply took one / {k} of your pieces
     shut        — (escape puzzles) the reply closed one of the king's open roads to an escape square
     near        — (escape puzzles) an attacker came next to the king
     open        — (capture puzzles) the king moved and has an open road to an escape square
     run         — (capture puzzles) the king moved
     guard       — (capture puzzles) a defender came next to the king
     move        — any other reply: a piece moved
   then reach / noreach with the goal (escape: Esc, capture: Cap). No praise, no closeness word (追20・追78). noreach does not say the
   reply did it (「これで」): after most wrong moves the goal is gone whatever the reply (the wrong move itself cost it).
   The numbers stand where a plural would not be needed (追58・追61): 「取られた駒：{k}」「残りの手数：{n}」.
   Used by the 2D page (tafl/app.js puzzleMove) and the 3D table (atlas/puzzles.js tfMoved → tfStray, タフリン's Japanese in OWN.ja).
   Checked by tools/lesson-verify-tfstray.js (every puzzle × every wrong first move × the engine's reply: the class against the board).
   window.TaflPzWhy = { why(E, mid, r, goal) → { k, n }, text, say, T, OWN } · module.exports the same (Node).
   ===================================================================== */
(function () {
  'use strict';
  const T = {
    ja: { cap1: '相手が赤い印の点へ動いて、あなたの駒を1つ取りました。', capN: '相手が赤い印の点へ動いて、あなたの駒を取りました（取られた駒：{k}）。', shut: '相手は駒を赤い印の点へ動かして、王の逃げ道をふさぎました。', near: '相手は駒を赤い印の点へ動かして、王のとなりに迫りました。', open: '王が赤い印の点へ動いて、出口への道が開きました。', run: '王が赤い印の点へ動きました。', guard: '相手は守り手を赤い印の点へ動かして、王のとなりを固めました。', move: '相手は駒を赤い印の点へ動かしました。',
      reachEsc: 'まだ残り{n}手で王を逃がす手順があります。', noreachEsc: '残り{n}手では、もう王を逃がせません。', reachCap: 'まだ残り{n}手で王を捕らえる手順があります。', noreachCap: '残り{n}手では、もう王を捕らえられません。' },
    en: { cap1: 'The opponent moved to the red square and took one of your pieces.', capN: 'The opponent moved to the red square and took your pieces (pieces lost: {k}).', shut: 'The opponent moved a piece to the red square and closed one of the king’s roads out.', near: 'The opponent moved a piece to the red square, right next to the king.', open: 'The king moved to the red square and now has an open road to an exit.', run: 'The king moved to the red square.', guard: 'The opponent moved a defender to the red square, beside the king.', move: 'The opponent moved a piece to the red square.',
      reachEsc: 'Moves left: {n} — the king can still escape.', noreachEsc: 'Moves left: {n} — the king can no longer escape in time.', reachCap: 'Moves left: {n} — the king can still be captured.', noreachCap: 'Moves left: {n} — the king can no longer be captured in time.' },
    zh: { cap1: '对手走到红色标记处，吃掉了你的一枚棋子。', capN: '对手走到红色标记处，吃掉了你的棋子（被吃：{k}枚）。', shut: '对手把棋子走到红色标记处，堵住了国王的一条逃路。', near: '对手把棋子走到红色标记处，逼近到国王身旁。', open: '国王走到红色标记处，通往出口的路打开了。', run: '国王走到了红色标记处。', guard: '对手把守卫走到红色标记处，守在国王身旁。', move: '对手把棋子走到了红色标记处。',
      reachEsc: '剩余{n}步内仍有让国王逃脱的着法。', noreachEsc: '剩余{n}步内已无法让国王逃脱。', reachCap: '剩余{n}步内仍有擒住国王的着法。', noreachCap: '剩余{n}步内已无法擒住国王。' },
    'zh-TW': { cap1: '對手走到紅色標記處，吃掉了你的一枚棋子。', capN: '對手走到紅色標記處，吃掉了你的棋子（被吃：{k}枚）。', shut: '對手把棋子走到紅色標記處，堵住了國王的一條逃路。', near: '對手把棋子走到紅色標記處，逼近到國王身旁。', open: '國王走到紅色標記處，通往出口的路打開了。', run: '國王走到了紅色標記處。', guard: '對手把守衛走到紅色標記處，守在國王身旁。', move: '對手把棋子走到了紅色標記處。',
      reachEsc: '剩餘{n}步內仍有讓國王逃脫的著法。', noreachEsc: '剩餘{n}步內已無法讓國王逃脫。', reachCap: '剩餘{n}步內仍有擒住國王的著法。', noreachCap: '剩餘{n}步內已無法擒住國王。' },
    ko: { cap1: '상대가 빨간 표시 칸으로 움직여 당신의 말 하나를 잡았습니다.', capN: '상대가 빨간 표시 칸으로 움직여 당신의 말을 잡았습니다(잡힌 말: {k}).', shut: '상대가 말을 빨간 표시 칸으로 옮겨 왕의 탈출로 하나를 막았습니다.', near: '상대가 말을 빨간 표시 칸으로 옮겨 왕 바로 옆까지 다가왔습니다.', open: '왕이 빨간 표시 칸으로 움직여 출구로 가는 길이 열렸습니다.', run: '왕이 빨간 표시 칸으로 움직였습니다.', guard: '상대가 수비 말을 빨간 표시 칸으로 옮겨 왕 옆을 굳혔습니다.', move: '상대가 말을 빨간 표시 칸으로 옮겼습니다.',
      reachEsc: '남은 {n}수 안에 왕을 탈출시키는 수순이 아직 있습니다.', noreachEsc: '남은 {n}수로는 더 이상 왕을 탈출시킬 수 없습니다.', reachCap: '남은 {n}수 안에 왕을 잡는 수순이 아직 있습니다.', noreachCap: '남은 {n}수로는 더 이상 왕을 잡을 수 없습니다.' },
    es: { cap1: 'El rival fue a la casilla roja y capturó una de tus piezas.', capN: 'El rival fue a la casilla roja y capturó piezas tuyas (piezas perdidas: {k}).', shut: 'El rival llevó una pieza a la casilla roja y cerró una salida del rey.', near: 'El rival llevó una pieza a la casilla roja, justo al lado del rey.', open: 'El rey fue a la casilla roja y ahora tiene un camino libre hacia una salida.', run: 'El rey fue a la casilla roja.', guard: 'El rival llevó un defensor a la casilla roja, junto al rey.', move: 'El rival llevó una pieza a la casilla roja.',
      reachEsc: 'Jugadas restantes: {n}. El rey todavía puede escapar.', noreachEsc: 'Jugadas restantes: {n}. El rey ya no puede escapar a tiempo.', reachCap: 'Jugadas restantes: {n}. Todavía se puede capturar al rey.', noreachCap: 'Jugadas restantes: {n}. Ya no se puede capturar al rey a tiempo.' },
    fr: { cap1: 'L’adversaire est allé sur la case rouge et a pris une de vos pièces.', capN: 'L’adversaire est allé sur la case rouge et a pris des pièces (pièces perdues : {k}).', shut: 'L’adversaire a placé une pièce sur la case rouge et fermé une issue du roi.', near: 'L’adversaire a placé une pièce sur la case rouge, juste à côté du roi.', open: 'Le roi est allé sur la case rouge et a maintenant un chemin libre vers une sortie.', run: 'Le roi est allé sur la case rouge.', guard: 'L’adversaire a placé un défenseur sur la case rouge, à côté du roi.', move: 'L’adversaire a joué une pièce sur la case rouge.',
      reachEsc: 'Coups restants : {n}. Le roi peut encore s’échapper.', noreachEsc: 'Coups restants : {n}. Le roi ne peut plus s’échapper à temps.', reachCap: 'Coups restants : {n}. Le roi peut encore être capturé.', noreachCap: 'Coups restants : {n}. Le roi ne peut plus être capturé à temps.' },
    pt: { cap1: 'O adversário foi para a casa vermelha e capturou uma das suas peças.', capN: 'O adversário foi para a casa vermelha e capturou peças suas (peças perdidas: {k}).', shut: 'O adversário levou uma peça à casa vermelha e fechou uma saída do rei.', near: 'O adversário levou uma peça à casa vermelha, bem ao lado do rei.', open: 'O rei foi para a casa vermelha e agora tem um caminho livre até uma saída.', run: 'O rei foi para a casa vermelha.', guard: 'O adversário levou um defensor à casa vermelha, ao lado do rei.', move: 'O adversário levou uma peça à casa vermelha.',
      reachEsc: 'Lances restantes: {n}. O rei ainda pode escapar.', noreachEsc: 'Lances restantes: {n}. O rei já não consegue escapar a tempo.', reachCap: 'Lances restantes: {n}. Ainda é possível capturar o rei.', noreachCap: 'Lances restantes: {n}. Já não é possível capturar o rei a tempo.' },
    de: { cap1: 'Der Gegner zog auf das rote Feld und schlug einen deiner Steine.', capN: 'Der Gegner zog auf das rote Feld und schlug Steine von dir (verlorene Steine: {k}).', shut: 'Der Gegner zog einen Stein auf das rote Feld und sperrte einen Fluchtweg des Königs.', near: 'Der Gegner zog einen Stein auf das rote Feld, direkt neben den König.', open: 'Der König zog auf das rote Feld und hat jetzt einen freien Weg zu einem Ausgang.', run: 'Der König zog auf das rote Feld.', guard: 'Der Gegner zog einen Verteidiger auf das rote Feld, neben den König.', move: 'Der Gegner zog einen Stein auf das rote Feld.',
      reachEsc: 'Verbleibende Züge: {n}. Der König kann noch entkommen.', noreachEsc: 'Verbleibende Züge: {n}. Der König kann nicht mehr rechtzeitig entkommen.', reachCap: 'Verbleibende Züge: {n}. Der König kann noch gefangen werden.', noreachCap: 'Verbleibende Züge: {n}. Der König kann nicht mehr rechtzeitig gefangen werden.' },
    ru: { cap1: 'Соперник пошёл на красную клетку и взял одну вашу фишку.', capN: 'Соперник пошёл на красную клетку и взял ваши фишки (потеряно: {k}).', shut: 'Соперник поставил фишку на красную клетку и закрыл королю один путь к выходу.', near: 'Соперник поставил фишку на красную клетку, вплотную к королю.', open: 'Король пошёл на красную клетку, и путь к выходу открыт.', run: 'Король пошёл на красную клетку.', guard: 'Соперник поставил защитника на красную клетку, рядом с королём.', move: 'Соперник поставил фишку на красную клетку.',
      reachEsc: 'Осталось ходов: {n}. Король ещё может уйти.', noreachEsc: 'Осталось ходов: {n}. Король уже не успеет уйти.', reachCap: 'Осталось ходов: {n}. Короля ещё можно поймать.', noreachCap: 'Осталось ходов: {n}. Короля уже не успеть поймать.' },
    tr: { cap1: 'Rakip kırmızı kareye gitti ve taşlarınızdan birini aldı.', capN: 'Rakip kırmızı kareye gitti ve taşlarınızı aldı (kaybedilen taş: {k}).', shut: 'Rakip bir taşını kırmızı kareye götürdü ve kralın bir kaçış yolunu kapattı.', near: 'Rakip bir taşını kırmızı kareye, kralın hemen yanına götürdü.', open: 'Kral kırmızı kareye gitti ve artık bir çıkışa açık yolu var.', run: 'Kral kırmızı kareye gitti.', guard: 'Rakip bir savunucuyu kırmızı kareye, kralın yanına götürdü.', move: 'Rakip bir taşını kırmızı kareye götürdü.',
      reachEsc: 'Kalan hamle: {n}. Kral hâlâ kaçabilir.', noreachEsc: 'Kalan hamle: {n}. Kral artık zamanında kaçamaz.', reachCap: 'Kalan hamle: {n}. Kral hâlâ yakalanabilir.', noreachCap: 'Kalan hamle: {n}. Kral artık zamanında yakalanamaz.' },
    id: { cap1: 'Lawan melangkah ke kotak merah dan memakan satu bidakmu.', capN: 'Lawan melangkah ke kotak merah dan memakan bidakmu (bidak hilang: {k}).', shut: 'Lawan memindahkan bidak ke kotak merah dan menutup satu jalan keluar raja.', near: 'Lawan memindahkan bidak ke kotak merah, tepat di samping raja.', open: 'Raja melangkah ke kotak merah dan kini punya jalan terbuka ke pintu keluar.', run: 'Raja melangkah ke kotak merah.', guard: 'Lawan memindahkan pembela ke kotak merah, di samping raja.', move: 'Lawan memindahkan bidak ke kotak merah.',
      reachEsc: 'Sisa langkah: {n}. Raja masih bisa lolos.', noreachEsc: 'Sisa langkah: {n}. Raja tidak bisa lolos tepat waktu lagi.', reachCap: 'Sisa langkah: {n}. Raja masih bisa ditangkap.', noreachCap: 'Sisa langkah: {n}. Raja tidak bisa ditangkap tepat waktu lagi.' },
    hi: { cap1: 'विरोधी लाल खाने पर गया और आपका एक मोहरा ले लिया।', capN: 'विरोधी लाल खाने पर गया और आपके मोहरे ले लिए (खोए मोहरे: {k})।', shut: 'विरोधी ने मोहरा लाल खाने पर रखकर राजा का एक निकास-मार्ग बंद कर दिया।', near: 'विरोधी ने मोहरा लाल खाने पर, राजा के ठीक बगल में रखा।', open: 'राजा लाल खाने पर गया और अब उसके पास निकास तक खुला रास्ता है।', run: 'राजा लाल खाने पर गया।', guard: 'विरोधी ने एक रक्षक को लाल खाने पर, राजा के बगल में रखा।', move: 'विरोधी ने मोहरा लाल खाने पर रखा।',
      reachEsc: 'बची चालें: {n}। राजा अब भी बच सकता है।', noreachEsc: 'बची चालें: {n}। राजा अब समय पर नहीं बच सकता।', reachCap: 'बची चालें: {n}। राजा को अब भी पकड़ा जा सकता है।', noreachCap: 'बची चालें: {n}। राजा को अब समय पर नहीं पकड़ा जा सकता।' },
    ar: { cap1: 'انتقل الخصم إلى المربع الأحمر وأخذ إحدى قطعك.', capN: 'انتقل الخصم إلى المربع الأحمر وأخذ من قطعك (القطع المفقودة: {k}).', shut: 'نقل الخصم قطعة إلى المربع الأحمر وأغلق أحد طرق هروب الملك.', near: 'نقل الخصم قطعة إلى المربع الأحمر، بجوار الملك مباشرة.', open: 'انتقل الملك إلى المربع الأحمر وصار له طريق مفتوح إلى مخرج.', run: 'انتقل الملك إلى المربع الأحمر.', guard: 'نقل الخصم مدافعًا إلى المربع الأحمر، بجوار الملك.', move: 'نقل الخصم قطعة إلى المربع الأحمر.',
      reachEsc: 'النقلات المتبقية: {n}. ما زال الملك قادرًا على الهروب.', noreachEsc: 'النقلات المتبقية: {n}. لم يعد الملك قادرًا على الهروب في الوقت.', reachCap: 'النقلات المتبقية: {n}. ما زال يمكن أسر الملك.', noreachCap: 'النقلات المتبقية: {n}. لم يعد يمكن أسر الملك في الوقت.' },
  };
  // タフリン's words on the 3D table (its own casual tone; the other languages use T); arrays pick by turn
  const OWN = {
    ja: {
      cap1: ['相手が赤い印の点へ動いて、きみの駒を1つ取ったよ。', 'あっ、赤い印の点への手で、きみの駒が1つ取られちゃった。'],
      capN: ['相手が赤い印の点へ動いて、きみの駒を取ったよ（取られた駒：{k}）。', '赤い印の点への手で、きみの駒がまとめて取られちゃった（取られた駒：{k}）。'],
      shut: ['相手は赤い印の点へ動いて、王の逃げ道をふさいだよ。', '赤い印の点に駒を置かれて、王の出口への道がひとつ消えちゃった。'],
      near: ['相手は赤い印の点へ動いて、王のとなりまで来たよ。', '赤い印の点、王のすぐとなりに相手の駒が来たね。'],
      open: ['王が赤い印の点へ動いて、出口への道が開いちゃった。', '王は赤い印の点へ。出口までまっすぐ行ける道ができたよ。'],
      run: ['王が赤い印の点へ動いたよ。', '相手の王は、赤い印の点へ移ったね。'],
      guard: ['相手は守り手を赤い印の点へ動かして、王のとなりを固めたよ。', '赤い印の点に守り手が来て、王のまわりが固くなったね。'],
      move: ['相手は駒を赤い印の点へ動かしたよ。', '相手の駒が、赤い印の点へ動いたね。'],
      reachEsc: ['でも、残り{n}手で王を逃がす手順はまだあるよ。読んでみて！', 'まだまだ！ 残り{n}手で王を逃がす道は残ってるよ。'],
      noreachEsc: ['残り{n}手では、もう王を逃がせないね。最後まで指して形を覚えよう！', 'ここからは{n}手で王を逃がす手順がないの。次は最初の1手をじっくり読もう！'],
      reachCap: ['でも、残り{n}手で王を捕らえる手順はまだあるよ。読んでみて！', 'まだまだ！ 残り{n}手で王を捕らえる道は残ってるよ。'],
      noreachCap: ['残り{n}手では、もう王を捕らえられないね。最後まで指して形を覚えよう！', 'ここからは{n}手で王を捕らえる手順がないの。次は最初の1手をじっくり読もう！'],
    },
  };
  // the reply r after the wrong move (mid = the position after it, the opponent to move; goal = 'esc' (the player frees the king) or
  // 'cap' (the player catches him)): the class and its number
  function why(E, mid, r, goal) {
    const t = E.mTo(r), f = E.mFrom(r), x = mid.at(f), after = mid.clone().play(r), k = after.lastCaps.length;
    if (k) return { k: k === 1 ? 'cap1' : 'capN', n: k };
    const nb = (a, b) => { const n = mid.n, ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n; return Math.abs(ra - rb) + Math.abs(ca - cb) === 1; };
    if (goal === 'esc') {   // the opponent is the attackers
      if (after.kingLines().length < mid.kingLines().length) return { k: 'shut' };
      if (after.king >= 0 && nb(t, after.king)) return { k: 'near' };
      return { k: 'move' };
    }
    if (x === 3) return { k: after.kingLines().length > mid.kingLines().length ? 'open' : 'run' };   // (open: a road to an exit that was not there)
    if (after.king >= 0 && nb(t, after.king)) return { k: 'guard' };
    return { k: 'move' };
  }
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, q) => v && v[q] != null ? v[q] : '');
  const text = (lang, k, v, own) => { const S = (own && own[k]) || (T[lang] || T.en)[k] || T.en[k]; const x = Array.isArray(S) ? S[((v && v.j) | 0) % S.length] : S; return fill(x, v); };
  // the whole message: the fact, then reach / noreach (null = the count is used up: the caller says it is out)
  const say = (lang, w, reach, n, goal, own, j) => {
    const v = { k: w.n, n, j }, G = goal === 'cap' ? 'Cap' : 'Esc';
    return text(lang, w.k, v, own) + (reach == null ? '' : ' ' + text(lang, (reach ? 'reach' : 'noreach') + G, v, own));
  };
  const API = { why, text, say, T, OWN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.TaflPzWhy = API;
})();
