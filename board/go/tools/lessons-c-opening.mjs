// Lessons — course "opening" (布石). Positions are given as move lists from an empty board; every answer measured
// with lessons-eng.mjs (strong net, 160–200 visits at the root, 60–80 after each candidate). `eng.vals` = the mover's
// score lead after each candidate. Opening moves are close in value, so wrong moves here must lose >= 1 point (gap 1.0).
export const course = {
  id: 'opening',
  title: { ja: '布石', en: 'Opening' },
  sub: { ja: '隅・シマリとカカリ・急場', en: 'Corners, enclosures and approaches, urgent points' },
};
const ENG = (o) => Object.assign({ komi: 6.5, visits: '200/80', gap: 1.0 }, o);
export const steps = [
// ------------------------------------------------------------------ 1
{ id: 'corners', course: 'opening',
  title: { ja: '隅から辺、そして中央へ', en: 'Corners, then sides, then the centre' },
  sub: { ja: '隅は一番地を取りやすい', en: 'The corner is the easiest place to make territory' },
  intro: {
    ja: '<p>碁の打ち始め（<b>布石</b>）では、「<b>隅→辺→中央</b>」の順に打つのが基本です。</p><p>隅は2辺の盤端を味方にできるので、少ない石で地を囲めます。辺は1辺、中央は盤端の助けがありません。</p><p>空いている隅があれば、まず隅へ。星（4-4）や小目（3-4）、三々（3-3）が代表的な場所です。</p>',
    en: '<p>In the opening (<b>fuseki</b>), the basic order is <b>corners → sides → centre</b>.</p><p>In a corner two board edges help you, so a few stones surround territory efficiently. A side has one edge, the centre none.</p><p>If a corner is still empty, play there first. The 4-4 point (hoshi), the 3-4 point (komoku) and the 3-3 point (san-san) are typical choices.</p>' },
  goal: { ja: '布石で一番大きいところに打ってください', en: 'Play the biggest point in the opening' },
  hint: { ja: 'まだ誰も打っていない隅はありませんか？', en: 'Is there a corner nobody has played in yet?' },
  diagram: { n: 13, ab: ['C4', 'E3'], aw: [], turn: 2, marks: [['K10', 'ok'], ['K4', 'ok'], ['D10', 'ok'], ['G7', 'x']] },   // (2026-12-12) not a problem's board (⑤): every empty-corner move -11.72〜-12.56, the rest -13.9 or less
  problems: [
    { n: 13, moves: ['D4'], ok: ['K10', 'K4', 'D10'],
      eng: ENG({ top: [{ m: 'K10', n: 113, lead: 0.15 }, { m: 'D10', n: 53, lead: 0.05 }, { m: 'K4', n: 24, lead: 0.03 }], vals: { K10: 0.19, K4: 0.04, D10: 0.06, G7: -1.67, D7: -1.3, G4: -1.32 }, wrong: ['G7', 'D7', 'G4'] }),
      why: { ja: '空いている3つの隅の星（<bdi>K10</bdi>・<bdi>K4</bdi>・<bdi>D10</bdi>）は、どれも同じくらいの価値です。', en: 'The 4-4 points of the three empty corners (<bdi>K10</bdi>, <bdi>K4</bdi>, <bdi>D10</bdi>) are all about equally valuable.' },
      ng: { ja: '天元<bdi>G7</bdi>や辺の<bdi>D7</bdi>は、空き隅より1目半ほど小さい手です。まず隅から。', en: 'Tengen <bdi>G7</bdi> or the side point <bdi>D7</bdi> is about one and a half points smaller than an empty corner. Corners first.' } },
    { n: 13, moves: ['D10', 'K4', 'C4'], ok: ['K10'], good: ['K11', 'L10', 'L11'],
      eng: ENG({ top: [{ m: 'K10', n: 111, lead: 0.27 }, { m: 'K11', n: 34, lead: 0.11 }, { m: 'L10', n: 33, lead: 0.05 }], vals: { K10: 0.26, K11: 0.04, L10: 0.13, L11: -0.07, G7: -1.36, D7: -1.23, G4: -1, K7: -0.97, G10: -1.16 }, wrong: ['G7', 'D7', 'G10', 'G4', 'K7'] }),
      why: { ja: '右上の<bdi>K10</bdi>が最後の空き隅で、一番の大場です。小目の<bdi>K11</bdi>・<bdi>L10</bdi>や三々<bdi>L11</bdi>でも構いません。', en: 'The upper-right <bdi>K10</bdi> is the last empty corner and the biggest point. The 3-4 points <bdi>K11</bdi>, <bdi>L10</bdi> or the 3-3 point <bdi>L11</bdi> are fine too.' },
      ng: { ja: '天元<bdi>G7</bdi>や上辺の<bdi>G10</bdi>は、空き隅より1目以上小さい手です。黒に<bdi>K10</bdi>の隅を先に取られます。', en: 'Tengen <bdi>G7</bdi> or the top-side point <bdi>G10</bdi> is over a point smaller than the empty corner, and Black takes the <bdi>K10</bdi> corner first.' } },
    { n: 19, moves: ['Q16', 'D4', 'Q4'], ok: ['D16'], good: ['C16', 'D17', 'R6'],
      eng: ENG({ top: [{ m: 'D16', n: 159, lead: 0.02 }, { m: 'D17', n: 22, lead: -0.1 }, { m: 'C16', n: 13, lead: -0.15 }], vals: { D16: 0.14, C16: -0.16, D17: -0.09, K10: -1.44, Q10: -1.41, R6: -0.72, D10: -1.16 }, wrong: ['K10', 'Q10', 'D10'] }),
      why: { ja: '19路でも同じ。最後の空き隅<bdi>D16</bdi>（または小目）が大場です。', en: 'The same on 19x19: the last empty corner, <bdi>D16</bdi> (or a 3-4 point), is the big point.' },
      ng: { ja: '<bdi>Q10</bdi>は黒の星2つにはさまれた狭い場所、<bdi>K10</bdi>は早すぎる中央です。', en: '<bdi>Q10</bdi> is squeezed between Black’s two hoshi, and <bdi>K10</bdi> is the centre — too early.' } },
    { n: 13, moves: ['D10', 'K4', 'G10', 'D4'], ok: ['L10', 'K10'], good: ['K11', 'L11'],
      eng: ENG({ top: [{ m: 'L10', n: 174, lead: -0.89 }, { m: 'K10', n: 13, lead: -1.41 }, { m: 'K11', n: 11, lead: -1.24 }], vals: { L10: -0.84, K10: -1.32, L11: -1.24, K11: -1.29, G4: -2.14, G7: -3.03, K7: -2.34, F4: -2.04 }, wrong: ['G4', 'G7', 'K7', 'F4'] }),
      why: { ja: '右上の空き隅へ。上辺の<bdi>G10</bdi>と組めば、隅から辺へ黒の地が広がります。小目<bdi>L10</bdi>も星<bdi>K10</bdi>も好点です。', en: 'Take the empty upper-right corner. Together with <bdi>G10</bdi> on the top side, Black’s territory spreads from the corner along the side. The 3-4 point <bdi>L10</bdi> and the 4-4 point <bdi>K10</bdi> are both good.' },
      ng: { ja: '下辺の<bdi>G4</bdi>や天元<bdi>G7</bdi>は、空き隅を残したままでは小さい手です。白に右上の隅を取られると、上辺の<bdi>G10</bdi>も働きません。', en: 'The bottom-side point <bdi>G4</bdi> or tengen <bdi>G7</bdi> is small while a corner is still empty. Once White takes the upper-right corner, <bdi>G10</bdi> on the top side loses its purpose.' } },
    { n: 13, moves: ['K10', 'D4', 'K4', 'D10'], ok: ['C10', 'C4', 'F11', 'F3'], good: ['C7', 'D7'], half: ['G7'],
      eng: ENG({ top: [{ m: 'C4', n: 53, lead: -0.22 }, { m: 'F11', n: 49, lead: -0.17 }, { m: 'F3', n: 39, lead: -0.22 }, { m: 'C10', n: 33, lead: -0.2 }], vals: { C7: -0.44, D7: -0.47, K7: -1.38, G7: -0.91, C10: -0.1, K3: -1.14, C4: -0.2, F11: -0.24, F3: -0.23 }, wrong: ['K7', 'K3'] }),
      why: { ja: '空き隅がなくなったら、次は相手の隅に<b>カカる</b>（<bdi>F11</bdi>・<bdi>F3</bdi>）か、隅にツケて（<bdi>C10</bdi>・<bdi>C4</bdi>）相手の隅を荒らすのが大きな手です。白の左辺<bdi>C7</bdi>・<bdi>D7</bdi>への打ち込みもまずまずです。', en: 'With no empty corner left, the big moves are to <b>approach</b> the opponent’s corners (<bdi>F11</bdi>, <bdi>F3</bdi>) or to attach against them (<bdi>C10</bdi>, <bdi>C4</bdi>). Invading White’s left side at <bdi>C7</bdi> or <bdi>D7</bdi> is also reasonable.' },
      ng: { ja: '自分の星と星の間<bdi>K7</bdi>や、自分の隅を固める<bdi>K3</bdi>は、まだ小さい手です（1目以上の差）。', en: 'The point between your own hoshi, <bdi>K7</bdi>, or reinforcing your own corner at <bdi>K3</bdi>, is still small (over a point less).' } },
  ] },
// ------------------------------------------------------------------ 2
{ id: 'urgent', course: 'opening',
  title: { ja: 'シマリ・カカリと急場', en: 'Enclosures, approaches and urgent points' },
  sub: { ja: '大場より急場', en: 'Urgent points before big points' },
  intro: {
    ja: '<p>隅の石にもう1手加えて隅を固めるのが<b>シマリ</b>、相手の隅の石に近づいて地を固めさせないのが<b>カカリ</b>。どちらも布石の大きな手です。</p><p>ただし、<b>弱い石</b>があるときは話が別。相手の弱い石を攻める手、自分の弱い石を安定させる手は、どんな大場より先に打つべき<b>急場</b>です。</p><p>「盤上に弱い石はないか？」をいつも最初に確認しましょう。</p>',
    en: '<p>Adding a second stone to your corner is an <b>enclosure</b> (shimari); approaching the opponent’s corner stone so it cannot settle is an <b>approach</b> (kakari). Both are big opening moves.</p><p>But when there are <b>weak stones</b> on the board, things change. Attacking the opponent’s weak stones, or stabilising your own, is an <b>urgent point</b> that comes before any big point.</p><p>Always check first: is there a weak group on the board?</p>' },
  goal: { ja: '急場・大場を見つけてください', en: 'Find the urgent or big point' },
  hint: { ja: '根拠のない石はありませんか？なければ、隅のシマリ・カカリを考えましょう。', en: 'Any stones without a base? If not, think about enclosures and approaches.' },
  diagram: { n: 13, moves: ['K10', 'D4', 'K4', 'D10', 'K7', 'D7', 'G10', 'L11', 'K11', 'L12'], marks: [['M9', 'ok'], ['G4', 'x']] },
  problems: [
    { n: 13, moves: ['K10', 'C4', 'K4', 'D10', 'K7'], ok: ['E4', 'E3', 'L3', 'L11', 'F3', 'F4'], half: ['D8', 'G10', 'D3'],
      eng: ENG({ top: [{ m: 'E4', n: 55, lead: 1.47 }, { m: 'L3', n: 42, lead: 1.41 }, { m: 'F3', n: 38, lead: 1.26 }], vals: { D7: 0.12, C7: 0.35, D8: 0.69, G7: -0.06, G10: 0.58, G4: 0.31, C10: 0.03, F3: 1.24, E4: 1.48, L11: 1.34, L3: 1.37, E3: 1.21, F4: 1.11, D3: 0.85, C3: -0.56 }, wrong: ['G7', 'D7', 'C10', 'C3'] }),
      why: { ja: '白の小目<bdi>C4</bdi>をシマる（<bdi>E4</bdi>・<bdi>E3</bdi>・<bdi>F3</bdi>・<bdi>F4</bdi>）か、黒の星の三々（<bdi>L3</bdi>・<bdi>L11</bdi>）に入るのが大きな手です。', en: 'Enclosing White’s 3-4 stone <bdi>C4</bdi> (<bdi>E4</bdi>, <bdi>E3</bdi>, <bdi>F3</bdi>, <bdi>F4</bdi>) or invading at the 3-3 point under a black hoshi (<bdi>L3</bdi>, <bdi>L11</bdi>) is the big move.' },
      ng: { ja: '天元<bdi>G7</bdi>や辺の<bdi>D7</bdi>・<bdi>C10</bdi>は、隅の手より1目以上小さい手です。', en: 'Tengen <bdi>G7</bdi> or the side points <bdi>D7</bdi>, <bdi>C10</bdi> are over a point smaller than the corner moves.' } },
    { n: 13, moves: ['K10', 'D4', 'K4', 'D10', 'K11', 'L11', 'G10', 'L12', 'G7'], ok: ['M9'], good: ['L10', 'M8'],
      eng: ENG({ top: [{ m: 'M9', n: 142, lead: 1.84 }, { m: 'L10', n: 39, lead: 1.73 }, { m: 'L9', n: 12, lead: 0.92 }], vals: { M9: 1.81, M8: 0.99, L9: -0.28, L10: 1.57, G4: -1.46, C7: -1.26, K7: -3.96, F4: -1.79 }, wrong: ['L9', 'G4', 'C7', 'K7', 'F4'] }),
      why: { ja: '右上の三々に入った白2子（<bdi>L11</bdi>・<bdi>L12</bdi>）はまだ眼がありません。黒が中央の<bdi>G7</bdi>に回ったすきに、<bdi>M9</bdi>とヒラいて根拠を作るのが急場です。', en: 'The two white stones that invaded the upper-right 3-3 (<bdi>L11</bdi>, <bdi>L12</bdi>) have no eyes yet. Black has turned to <bdi>G7</bdi> in the centre, so extending to <bdi>M9</bdi> to make a base is the urgent point.' },
      ng: { ja: '下辺の<bdi>G4</bdi>などの大場に回ると、黒に右辺を止められて白2子が攻められます（2目以上の差）。<bdi>L9</bdi>は離れすぎです。', en: 'Turning to a big point such as <bdi>G4</bdi> on the bottom side lets Black block the right side and attack the two white stones (over two points). <bdi>L9</bdi> is too far away.' } },
    { n: 13, moves: ['K10', 'D4', 'K4', 'D10', 'G4', 'L11', 'K11', 'L12'], ok: ['L10'], half: ['L9', 'M9'],
      eng: ENG({ top: [{ m: 'L10', n: 198, lead: 2.71 }, { m: 'M9', n: 1, lead: 1.01 }, { m: 'L9', n: 1, lead: 1.25 }], vals: { M9: 1.18, L10: 2.71, M8: 0.82, L9: 1.45, G10: -0.96, C7: -0.23, G7: -1.68, K7: -1.27 }, wrong: ['M8', 'G10', 'C7', 'G7', 'K7'] }),
      why: { ja: '右上の三々の白2子（<bdi>L11</bdi>・<bdi>L12</bdi>）はまだ眼がありません。右辺に黒石が少ないこの形では、<bdi>L10</bdi>と下から押さえて右辺へのヒラキを止めるのが急場です。', en: 'The two white stones at the upper-right 3-3 (<bdi>L11</bdi>, <bdi>L12</bdi>) have no eyes yet. With few black stones on the right side, blocking from below at <bdi>L10</bdi> to stop their extension down the right side is the urgent point.' },
      ng: { ja: '上辺の<bdi>G10</bdi>などの大場に回ると、白に<bdi>L10</bdi>と押さえられて三々の石が安定し、約3目以上の差がつきます。', en: 'Turning to a big point such as <bdi>G10</bdi> lets White play <bdi>L10</bdi> and settle the 3-3 stones — a difference of about three points or more.' } },
    { n: 13, moves: ['K10', 'D4', 'K4', 'D10', 'C7', 'D8', 'K7'], ok: ['L11', 'L3', 'C5', 'C8', 'K3'],
      eng: ENG({ top: [{ m: 'C5', n: 76, lead: 1.23 }, { m: 'L11', n: 62, lead: 1.14 }, { m: 'L3', n: 43, lead: 1.27 }], vals: { F4: 0.16, G4: 0.07, E3: -0.03, G10: 0, F11: 0.07, G7: -0.6, C10: -0.64, D6: 0.06, L11: 1.14, L3: 1.16, C5: 1.17, C8: 1.1, K3: 0.94, C6: -1.24, B7: -1.5, C9: -0.04 }, wrong: ['F4', 'G4', 'E3', 'G10', 'F11', 'D6', 'G7', 'C10', 'C6', 'B7'] }),
      why: { ja: '左辺の黒<bdi>C7</bdi>はまだ根拠がない石。<bdi>C5</bdi>・<bdi>C8</bdi>で根拠を奪って攻めるか、黒の星の隅（三々の<bdi>L11</bdi>・<bdi>L3</bdi>、<bdi>K3</bdi>）に入るのが大きな手です。', en: 'Black <bdi>C7</bdi> on the left side has no base yet. Taking its base away with <bdi>C5</bdi> or <bdi>C8</bdi>, or invading a black hoshi corner (the 3-3 points <bdi>L11</bdi>, <bdi>L3</bdi>, or <bdi>K3</bdi>), is the big move.' },
      ng: { ja: '<bdi>F4</bdi>・<bdi>G10</bdi>などの辺の手は、弱い石への攻めや三々より1目以上小さい手です。', en: 'Side moves such as <bdi>F4</bdi> or <bdi>G10</bdi> are over a point smaller than attacking the weak stone or the 3-3 invasions.' } },
  ] },
];
