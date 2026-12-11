/* =====================================================================
   Go tsumego: what the opponent's reply did after a move off the solution (2026-12-12 担当A, claude/lesson-quality.md 追42・追20;
   the same idea as board/tafl/pzwhy.js and board/checkers/pzwhy.js).
   The tsumego go on after a wrong (not hopeless) move — it only costs the stars — and the opponent answers with the solver's move.
   The words after it say the board's fact of that reply (its point marked red) and whether the goal is still there in the moves
   left (the solver's answer, asked by the caller). Roles as board/go/tsumego.js: the player is the side to move in P.s, the target
   is the opponent's stones (capture / kill / semeai / cut) or the player's (live / connect / escape):
     pass        — the opponent passed
     cap1 / capN — the reply took one / {k} of your stones
     atari       — the reply put stones of yours in atari (one liberty left)
     libUp       — (target = the opponent's) the target's liberties went up ({k} = the fewest now)
     link        — (target = the opponent's) the target joined another of its chains
     libDown     — (target = yours) your target's liberties went down ({k} = the fewest now)
     inside      — (live) the reply went into the problem's area, where your eyes would be
     move        — any other reply
   then reach / noreach with the goal's word {g} (the page's pz.goal.<goal>). No praise, no closeness word (追20・追78); the numbers
   stand after a colon (追58・追61); noreach does not say the reply did it (after many wrong moves the goal is gone whatever the reply).
   Used by the 2D page (board/go/learn.js puzzleMove) and the 3D table (atlas/puzzles.js goMoved → goStray, ゴイシペン's Japanese in OWN.ja).
   Checked by tools/lesson-verify-gostray.js (every tsumego × wrong first moves × every reply: the class against the board).
   window.GoPzWhy = { why(R, P, mid, r) → { k, n }, text, say, T, OWN } · module.exports the same (Node).
   ===================================================================== */
(function () {
  'use strict';
  const T = {
    ja: { pass: '相手はパスしました。', cap1: '相手が赤い印に打って、あなたの石を1つ取りました。', capN: '相手が赤い印に打って、あなたの石を取りました（取られた石：{k}）。', atari: '相手は赤い印に打って、あなたの石をアタリにしました。', libUp: '相手は赤い印に打って、ねらいの石の呼吸点を増やしました（呼吸点：{k}）。', link: '相手は赤い印に打って、ねらいの石をほかの石とつなぎました。', libDown: '相手は赤い印に打って、あなたの石の呼吸点を減らしました（呼吸点：{k}）。', inside: '相手は赤い印に打って、眼を作りたい場所に入ってきました。', move: '相手は赤い印に打ちました。',
      reach: 'まだ残り{n}手で目標（{g}）に届く手順があります。', noreach: '残り{n}手では、もう目標（{g}）に届きません。' },
    en: { pass: 'The opponent passed.', cap1: 'The opponent played the red point and took one of your stones.', capN: 'The opponent played the red point and took your stones (stones lost: {k}).', atari: 'The opponent played the red point and put your stones in atari.', libUp: 'The opponent played the red point and gave the target stones more liberties (liberties: {k}).', link: 'The opponent played the red point and connected the target stones to another group.', libDown: 'The opponent played the red point and took liberties from your stones (liberties: {k}).', inside: 'The opponent played the red point, inside the space where your eyes would be.', move: 'The opponent played the red point.',
      reach: 'Moves left: {n} — the goal ({g}) can still be reached.', noreach: 'Moves left: {n} — the goal ({g}) is out of reach now.' },
    zh: { pass: '对手停了一手。', cap1: '对手下在红色标记处，提掉了你的一颗子。', capN: '对手下在红色标记处，提掉了你的棋子（被提：{k}颗）。', atari: '对手下在红色标记处，把你的棋子打吃了。', libUp: '对手下在红色标记处，增加了目标棋子的气（气：{k}）。', link: '对手下在红色标记处，把目标棋子和别的棋子连上了。', libDown: '对手下在红色标记处，紧了你的棋子的气（气：{k}）。', inside: '对手下在红色标记处，进入了你要做眼的地方。', move: '对手下在了红色标记处。',
      reach: '剩余{n}手内仍可达成目标（{g}）。', noreach: '剩余{n}手内已无法达成目标（{g}）。' },
    'zh-TW': { pass: '對手停了一手。', cap1: '對手下在紅色標記處，提掉了你的一顆子。', capN: '對手下在紅色標記處，提掉了你的棋子（被提：{k}顆）。', atari: '對手下在紅色標記處，把你的棋子打吃了。', libUp: '對手下在紅色標記處，增加了目標棋子的氣（氣：{k}）。', link: '對手下在紅色標記處，把目標棋子和別的棋子連上了。', libDown: '對手下在紅色標記處，緊了你的棋子的氣（氣：{k}）。', inside: '對手下在紅色標記處，進入了你要做眼的地方。', move: '對手下在了紅色標記處。',
      reach: '剩餘{n}手內仍可達成目標（{g}）。', noreach: '剩餘{n}手內已無法達成目標（{g}）。' },
    ko: { pass: '상대가 패스했습니다.', cap1: '상대가 빨간 표시에 두어 당신의 돌 하나를 따냈습니다.', capN: '상대가 빨간 표시에 두어 당신의 돌을 따냈습니다(따낸 돌: {k}).', atari: '상대가 빨간 표시에 두어 당신의 돌을 단수로 몰았습니다.', libUp: '상대가 빨간 표시에 두어 목표 돌의 활로를 늘렸습니다(활로: {k}).', link: '상대가 빨간 표시에 두어 목표 돌을 다른 돌과 이었습니다.', libDown: '상대가 빨간 표시에 두어 당신 돌의 활로를 줄였습니다(활로: {k}).', inside: '상대가 빨간 표시, 당신이 눈을 만들 자리에 들어왔습니다.', move: '상대가 빨간 표시에 두었습니다.',
      reach: '남은 {n}수 안에 목표({g})에 닿는 수순이 아직 있습니다.', noreach: '남은 {n}수로는 더 이상 목표({g})에 닿지 않습니다.' },
    es: { pass: 'El rival pasó.', cap1: 'El rival jugó en el punto rojo y capturó una de tus piedras.', capN: 'El rival jugó en el punto rojo y capturó piedras tuyas (piedras perdidas: {k}).', atari: 'El rival jugó en el punto rojo y dejó tus piedras en atari.', libUp: 'El rival jugó en el punto rojo y dio más libertades a las piedras objetivo (libertades: {k}).', link: 'El rival jugó en el punto rojo y conectó las piedras objetivo con otro grupo.', libDown: 'El rival jugó en el punto rojo y quitó libertades a tus piedras (libertades: {k}).', inside: 'El rival jugó en el punto rojo, dentro del espacio donde harías tus ojos.', move: 'El rival jugó en el punto rojo.',
      reach: 'Jugadas restantes: {n}. El objetivo ({g}) aún se puede lograr.', noreach: 'Jugadas restantes: {n}. El objetivo ({g}) ya no se puede lograr.' },
    fr: { pass: 'L’adversaire a passé.', cap1: 'L’adversaire a joué le point rouge et pris une de vos pierres.', capN: 'L’adversaire a joué le point rouge et pris des pierres (pierres perdues : {k}).', atari: 'L’adversaire a joué le point rouge et mis vos pierres en atari.', libUp: 'L’adversaire a joué le point rouge et donné plus de libertés aux pierres visées (libertés : {k}).', link: 'L’adversaire a joué le point rouge et relié les pierres visées à un autre groupe.', libDown: 'L’adversaire a joué le point rouge et retiré des libertés à vos pierres (libertés : {k}).', inside: 'L’adversaire a joué le point rouge, dans l’espace où vous feriez vos yeux.', move: 'L’adversaire a joué le point rouge.',
      reach: 'Coups restants : {n}. L’objectif ({g}) est encore possible.', noreach: 'Coups restants : {n}. L’objectif ({g}) n’est plus possible.' },
    pt: { pass: 'O adversário passou.', cap1: 'O adversário jogou no ponto vermelho e capturou uma das suas pedras.', capN: 'O adversário jogou no ponto vermelho e capturou pedras suas (pedras perdidas: {k}).', atari: 'O adversário jogou no ponto vermelho e deixou suas pedras em atari.', libUp: 'O adversário jogou no ponto vermelho e deu mais liberdades às pedras-alvo (liberdades: {k}).', link: 'O adversário jogou no ponto vermelho e ligou as pedras-alvo a outro grupo.', libDown: 'O adversário jogou no ponto vermelho e tirou liberdades das suas pedras (liberdades: {k}).', inside: 'O adversário jogou no ponto vermelho, dentro do espaço onde você faria seus olhos.', move: 'O adversário jogou no ponto vermelho.',
      reach: 'Lances restantes: {n}. O objetivo ({g}) ainda é possível.', noreach: 'Lances restantes: {n}. O objetivo ({g}) já não é possível.' },
    de: { pass: 'Der Gegner hat gepasst.', cap1: 'Der Gegner spielte den roten Punkt und schlug einen deiner Steine.', capN: 'Der Gegner spielte den roten Punkt und schlug Steine von dir (verlorene Steine: {k}).', atari: 'Der Gegner spielte den roten Punkt und setzte deine Steine in Atari.', libUp: 'Der Gegner spielte den roten Punkt und gab den Zielsteinen mehr Freiheiten (Freiheiten: {k}).', link: 'Der Gegner spielte den roten Punkt und verband die Zielsteine mit einer anderen Gruppe.', libDown: 'Der Gegner spielte den roten Punkt und nahm deinen Steinen Freiheiten (Freiheiten: {k}).', inside: 'Der Gegner spielte den roten Punkt, mitten in den Raum für deine Augen.', move: 'Der Gegner spielte den roten Punkt.',
      reach: 'Verbleibende Züge: {n}. Das Ziel ({g}) ist noch erreichbar.', noreach: 'Verbleibende Züge: {n}. Das Ziel ({g}) ist nicht mehr erreichbar.' },
    ru: { pass: 'Соперник спасовал.', cap1: 'Соперник сыграл в красный пункт и снял один ваш камень.', capN: 'Соперник сыграл в красный пункт и снял ваши камни (потеряно: {k}).', atari: 'Соперник сыграл в красный пункт и поставил ваши камни в атари.', libUp: 'Соперник сыграл в красный пункт и добавил дамэ камням-цели (дамэ: {k}).', link: 'Соперник сыграл в красный пункт и соединил камни-цель с другой группой.', libDown: 'Соперник сыграл в красный пункт и отнял дамэ у ваших камней (дамэ: {k}).', inside: 'Соперник сыграл в красный пункт — туда, где вы строили бы глаза.', move: 'Соперник сыграл в красный пункт.',
      reach: 'Осталось ходов: {n}. Цель ({g}) ещё достижима.', noreach: 'Осталось ходов: {n}. Цель ({g}) уже недостижима.' },
    tr: { pass: 'Rakip pas geçti.', cap1: 'Rakip kırmızı noktaya oynadı ve taşlarınızdan birini aldı.', capN: 'Rakip kırmızı noktaya oynadı ve taşlarınızı aldı (kaybedilen taş: {k}).', atari: 'Rakip kırmızı noktaya oynadı ve taşlarınızı atariye soktu.', libUp: 'Rakip kırmızı noktaya oynadı ve hedef taşların özgürlüğünü artırdı (özgürlük: {k}).', link: 'Rakip kırmızı noktaya oynadı ve hedef taşları başka bir gruba bağladı.', libDown: 'Rakip kırmızı noktaya oynadı ve taşlarınızın özgürlüğünü azalttı (özgürlük: {k}).', inside: 'Rakip kırmızı noktaya, göz yapacağınız alanın içine oynadı.', move: 'Rakip kırmızı noktaya oynadı.',
      reach: 'Kalan hamle: {n}. Hedefe ({g}) hâlâ ulaşılabilir.', noreach: 'Kalan hamle: {n}. Hedefe ({g}) artık ulaşılamaz.' },
    id: { pass: 'Lawan pass.', cap1: 'Lawan bermain di titik merah dan memakan satu batumu.', capN: 'Lawan bermain di titik merah dan memakan batumu (batu hilang: {k}).', atari: 'Lawan bermain di titik merah dan membuat batumu atari.', libUp: 'Lawan bermain di titik merah dan menambah napas batu sasaran (napas: {k}).', link: 'Lawan bermain di titik merah dan menyambung batu sasaran ke kelompok lain.', libDown: 'Lawan bermain di titik merah dan mengurangi napas batumu (napas: {k}).', inside: 'Lawan bermain di titik merah, di dalam ruang tempat matamu akan dibuat.', move: 'Lawan bermain di titik merah.',
      reach: 'Sisa langkah: {n}. Tujuan ({g}) masih bisa dicapai.', noreach: 'Sisa langkah: {n}. Tujuan ({g}) tidak bisa dicapai lagi.' },
    hi: { pass: 'विरोधी ने पास किया।', cap1: 'विरोधी ने लाल बिंदु पर खेलकर आपका एक पत्थर ले लिया।', capN: 'विरोधी ने लाल बिंदु पर खेलकर आपके पत्थर ले लिए (खोए पत्थर: {k})।', atari: 'विरोधी ने लाल बिंदु पर खेलकर आपके पत्थरों को अटारी में डाल दिया।', libUp: 'विरोधी ने लाल बिंदु पर खेलकर लक्ष्य पत्थरों की लिबर्टी बढ़ा दी (लिबर्टी: {k})।', link: 'विरोधी ने लाल बिंदु पर खेलकर लक्ष्य पत्थरों को दूसरे समूह से जोड़ दिया।', libDown: 'विरोधी ने लाल बिंदु पर खेलकर आपके पत्थरों की लिबर्टी घटा दी (लिबर्टी: {k})।', inside: 'विरोधी ने लाल बिंदु पर, उस जगह के अंदर खेला जहाँ आपकी आँखें बनतीं।', move: 'विरोधी ने लाल बिंदु पर खेला।',
      reach: 'बची चालें: {n}। लक्ष्य ({g}) अब भी पाया जा सकता है।', noreach: 'बची चालें: {n}। लक्ष्य ({g}) अब नहीं पाया जा सकता।' },
    ar: { pass: 'مرّر الخصم دوره.', cap1: 'لعب الخصم النقطة الحمراء وأسر أحد أحجارك.', capN: 'لعب الخصم النقطة الحمراء وأسر من أحجارك (الأحجار المفقودة: {k}).', atari: 'لعب الخصم النقطة الحمراء ووضع أحجارك في أتاري.', libUp: 'لعب الخصم النقطة الحمراء وزاد حريات الأحجار المستهدفة (الحريات: {k}).', link: 'لعب الخصم النقطة الحمراء ووصل الأحجار المستهدفة بمجموعة أخرى.', libDown: 'لعب الخصم النقطة الحمراء وأنقص حريات أحجارك (الحريات: {k}).', inside: 'لعب الخصم النقطة الحمراء، داخل المساحة التي ستصنع فيها عيونك.', move: 'لعب الخصم النقطة الحمراء.',
      reach: 'النقلات المتبقية: {n}. ما زال الهدف ({g}) ممكنًا.', noreach: 'النقلات المتبقية: {n}. لم يعد الهدف ({g}) ممكنًا.' },
  };
  // ゴイシペン's words on the 3D table (its own casual tone; the other languages use T); arrays pick by turn
  const OWN = {
    ja: {
      pass: ['相手はパスしたよ。', '相手は打たずにパスしたね。'],
      cap1: ['相手が赤い印に打って、きみの石を1つ取ったよ。', 'あっ、赤い印の手で、きみの石が1つ取られちゃった。'],
      capN: ['相手が赤い印に打って、きみの石を取ったよ（取られた石：{k}）。', '赤い印の手で、きみの石がまとめて取られちゃった（取られた石：{k}）。'],
      atari: ['相手は赤い印に打って、きみの石をアタリにしたよ。', '赤い印の手で、きみの石がアタリになっちゃった。'],
      libUp: ['相手は赤い印に打って、ねらいの石の呼吸点を増やしたよ（呼吸点：{k}）。', '赤い印の手で、ねらいの石が息をついたね（呼吸点：{k}）。'],
      link: ['相手は赤い印に打って、ねらいの石をほかの石とつないだよ。', '赤い印の手で、ねらいの石がほかの石とつながっちゃった。'],
      libDown: ['相手は赤い印に打って、きみの石の呼吸点を減らしたよ（呼吸点：{k}）。', '赤い印の手で、きみの石が苦しくなったね（呼吸点：{k}）。'],
      inside: ['相手は赤い印、眼を作りたい場所に入ってきたよ。', '赤い印に打たれて、眼の場所がせまくなったね。'],
      move: ['相手は赤い印に打ったよ。', '相手の石が、赤い印に置かれたね。'],
      reach: ['でも、残り{n}手で目標（{g}）に届く手順はまだあるよ。読んでみて！', 'まだまだ！ 残り{n}手で目標（{g}）に届く道は残ってるよ。'],
      noreach: ['残り{n}手では、もう目標（{g}）に届かないね。最後まで打って形を覚えよう！', 'ここからは{n}手で目標（{g}）に届く手順がないの。次は最初の1手をじっくり読もう！'],
    },
  };
  // the reply r (R.PASS = -1 for a pass) after the wrong move; mid = the position after it (a GoRules.Pos, the opponent to move);
  // P = the problem (points as indices: target, region; goal)
  const O_TARGET = new Set(['capture', 'kill', 'semeai', 'cut']);
  function why(R, P, mid, r) {
    if (r === R.PASS || r < 0) return { k: 'pass' };
    const me = 3 - mid.turn, res = mid.tryPlay(r); if (!res) return { k: 'move' };
    const af = res.pos, k = res.captured.length;
    if (k) return { k: k === 1 ? 'cap1' : 'capN', n: k };
    const nb = R.nbrs(mid.n);
    for (let q = 0; q < 4; q++) { const s = nb[r * 4 + q]; if (s >= 0 && af.b[s] === me && af.group(s).libs === 1 && mid.group(s).libs > 1) return { k: 'atari' }; }
    const tg = (P.target || []).filter(i => i >= 0);
    const minLibs = (pos, c) => { let m = Infinity; for (const i of tg) if (pos.b[i] === c) m = Math.min(m, pos.group(i).libs); return m; };
    const size = (pos, c) => { const seen = new Set(); let s = 0; for (const i of tg) if (pos.b[i] === c && !seen.has(i)) { const g = pos.group(i).stones; g.forEach(x => seen.add(x)); s += g.length; } return s; };
    if (O_TARGET.has(P.goal)) {
      const o = mid.turn, a = minLibs(mid, o), b = minLibs(af, o);
      if (b > a && b < Infinity) return { k: 'libUp', n: b };
      if (size(af, o) > size(mid, o) + 1) return { k: 'link' };
      return { k: 'move' };
    }
    const a = minLibs(mid, me), b = minLibs(af, me);
    if (b < a) return { k: 'libDown', n: b };
    if (P.goal === 'live' && (P.region || []).includes(r)) return { k: 'inside' };
    return { k: 'move' };
  }
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, q) => v && v[q] != null ? v[q] : '');
  const text = (lang, k, v, own) => { const S = (own && own[k]) || (T[lang] || T.en)[k] || T.en[k]; const x = Array.isArray(S) ? S[((v && v.j) | 0) % S.length] : S; return fill(x, v); };
  // the whole message: the fact, then reach / noreach (null = the count is used up: the caller says it is out). g = the goal's word.
  const say = (lang, w, reach, n, g, own, j) => {
    const v = { k: w.n, n, g, j };
    return text(lang, w.k, v, own) + (reach == null ? '' : ' ' + text(lang, reach ? 'reach' : 'noreach', v, own));
  };
  const API = { why, text, say, T, OWN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.GoPzWhy = API;
})();
