// Lessons — course "tactics" (手筋). Checked by the capture reader in lessons-lib.mjs (lessons-build.mjs).
import { T } from './lessons-lib.mjs';
export const course = {
  id: 'tactics',
  title: { ja: '手筋', en: 'Tactics' },
  sub: { ja: 'シチョウ・ゲタ・ウッテガエシ・両アタリ', en: 'Ladder, net, snapback, double atari' },
};
const E7 = '.......', E9 = '.........';
const L = (ab, aw) => { const a = new Array(81).fill('.'); const P = s => (9 - +s.slice(1)) * 9 + 'ABCDEFGHJ'.indexOf(s[0]); for (const s of ab) a[P(s)] = 'X'; for (const s of aw) a[P(s)] = 'O'; const r = []; for (let y = 0; y < 9; y++) r.push(a.slice(y * 9, y * 9 + 9).join('')); return r; };
const Na = L(['C5', 'C4', 'D3', 'E3'], ['D4', 'G6']);
const Nb = L(['C6', 'C5', 'C4', 'D3', 'E4'], ['D4', 'D5', 'G6']);
const Nc = L(['B4', 'B3', 'C2', 'D2'], ['C3', 'F5']);
const NaB7 = L(['C5', 'C4', 'D3', 'E3'], ['D4', 'B7']);
const L3 = [E9, E9, E9, '......O..', '...X.....', '..XO.....', '....X....', E9, E9];
const Sd = [E9, E9, E9, E9, E9, '...O.....', 'XXXO.....', 'OOXO.....', '..OO.....'];
const Sg = [E9, E9, E9, E9, E9, '......O..', '..XXXX...', '..XOOXO..', '..X..OO..'];
const Sg3 = [E9, E9, E9, E9, E9, '.......O.', '..XXXXX..', '..XOOOXO.', '..XX..OO.'];
// (2026-12-04 担当A1) the 2nd check reads every first move with maxLibs 3: a runner that gets out to 3 liberties is still read on (net / geta captures count too, ②)
const ladder = (tgt, extra) => [{ goal: 'capture', tgt, depth: 14, libsOnly: true, pvDepth: 14 }, { goal: 'capture', tgt, depth: 8, maxLibs: 3 }];
const snap = tgt => [{ goal: 'capture', tgt, depth: 5, maxLibs: 3 }, { goal: 'capture', tgt, depth: 7, maxLibs: 4 }];   // (2026-12-04 担当A1) ウッテガエシ: every first move read with maxLibs 3, and (見張り 19:50) with maxLibs 4・深さ7 (外の弱い石を攻める別解)
const tac = (tgt, depth) => [{ goal: 'capture', tgt, depth }];
const tac3 = (tgt, depth) => [{ goal: 'capture', tgt, depth, maxLibs: 3 }];   // (2026-12-04 担当A3) 手筋の総合: every first move read with maxLibs 3
const dbl = tgt => [{ goal: 'capture', tgt, depth: 5, maxLibs: 3 }];   // (2026-12-04 担当A1) 両アタリ: every first move read with maxLibs 3
export const steps = [
// ------------------------------------------------------------------ 1
{ id: 'ladder', course: 'tactics',
  title: { ja: 'シチョウ', en: 'Ladders' },
  sub: { ja: 'アタリを続けて、端まで追いかける', en: 'Keep giving atari all the way to the edge' },
  intro: {
    ja: '<p>ダメ2つの石に、逃げても逃げてもアタリが続くように追いかけて取る手筋が<b>シチョウ</b>です。石はジグザグに逃げ、最後は盤端で取られます。</p><p>ただし、逃げる先に相手の石（<b>シチョウアタリ</b>）があると、つながってダメが増え、逆にこちらがボロボロになります。</p><p>打つ前に、斜めに盤端まで線を引いて、途中に相手の石がないか確かめましょう。</p>',
    en: '<p>A <b>ladder</b> chases a stone with two liberties by giving atari after atari. The stone zigzags across the board and is finally captured at the edge.</p><p>But if one of the opponent’s stones sits on the ladder’s path (a <b>ladder breaker</b>), the running stones connect to it and escape, and your chasing stones are left full of weaknesses.</p><p>Before starting a ladder, trace the diagonal to the edge and check for breakers.</p>' },
  goal: { ja: 'シチョウで取る／シチョウから逃げる', en: 'Capture with a ladder / escape a ladder' },
  hint: { ja: '逃げた石のダメが2つのまま、という方向からアタリしましょう。逃げる先に味方はいるかな？', en: 'Atari from the side that keeps the runner at two liberties. Is there a friendly stone on the path?' },
  diagram: { rows: [E9, E9, E9, E9, '...X.....', '..XO.....', '....X....', E9, E9], marks: [['E4', 'ok']], arrows: [['D4', 'D3'], ['D3', 'C3'], ['C3', 'C2']] },
  problems: [
    { rows: [E9, E9, E9, '....XX...', '...XO....', E9, E9, E9, E9], turn: 1, ok: ['E4'], line: 'auto', chk: ladder(['E5']),
      why: { ja: '<bdi>E4</bdi>からアタリすると、白は<bdi>F5</bdi>へ逃げてもダメ2つのまま。アタリを続けると右下の盤端で取れます。', en: 'Atari from <bdi>E4</bdi>: White runs to <bdi>F5</bdi> but still has only two liberties. Keep giving atari and it is captured at the lower-right edge.' },
      ng: { ja: '<bdi>F5</bdi>からのアタリでは白が<bdi>E4</bdi>へ逃げて、ダメが3つに増えます。逃げた先にダメが2つしか残らない方からアタリしましょう。', en: 'Atari from <bdi>F5</bdi> lets White run to <bdi>E4</bdi> with three liberties. Give atari from the side that leaves the runner only two.' } },
    { rows: [E9, E9, '..X......', '.....O...', '.....XO..', '....O....', E9, '.......O.', E9], turn: 2, ok: ['E5'], line: 'auto', chk: ladder(['F5']),
      why: { ja: '白<bdi>E5</bdi>からアタリすれば、黒は右下へ逃げるシチョウになり、<bdi>H2</bdi>の白石の近くで取れます。', en: 'Atari from <bdi>E5</bdi>: Black has to run toward the lower right in a ladder and is captured near white <bdi>H2</bdi>.' },
      ng: { ja: '<bdi>F4</bdi>からアタリすると黒は左上へ逃げ、<bdi>C7</bdi>の黒石（シチョウアタリ）につながって逃げられます。', en: 'Atari from <bdi>F4</bdi> sends Black toward the upper left, where black <bdi>C7</bdi> is a ladder breaker.' } },
    { rows: [E9, E9, '......O..', E9, '....X....', '...XO....', '.O...X...', E9, E9], turn: 1, ok: ['F4'], line: 'auto', chk: ladder(['E4']),
      why: { ja: '<bdi>F4</bdi>からアタリすれば白は左下へ逃げるシチョウです。<bdi>B3</bdi>の白石は通り道から外れていて、つながれずに一線で取れます。', en: 'Atari from <bdi>F4</bdi>: White runs toward the lower left in a ladder. White <bdi>B3</bdi> is off the ladder’s path, so it cannot connect and is captured on the first line.' },
      ng: { ja: '<bdi>E3</bdi>からだと白は右上へ逃げ、<bdi>G7</bdi>の白石につながってしまいます（シチョウアタリ）。', en: 'From <bdi>E3</bdi>, White runs to the upper right and connects to <bdi>G7</bdi> — a ladder breaker.' } },
    { rows: [E9, E9, E9, '...O.....', '..OXX....', '...OO....', E9, E9, E9], turn: 2, ok: ['F5'], line: 'auto', chk: ladder(['D5']),
      why: { ja: '2子でもシチョウになります。<bdi>F5</bdi>からアタリすれば黒は上へ逃げるしかなく、右上の盤端で取れます。', en: 'Two stones can be laddered too. Atari from <bdi>F5</bdi>: Black can only run upward and is captured at the upper-right edge.' },
      ng: { ja: '<bdi>E6</bdi>からのアタリでは黒が<bdi>F5</bdi>へ逃げてダメが3つになります。', en: 'Atari from <bdi>E6</bdi> lets Black extend to <bdi>F5</bdi> with three liberties.' } },
    { rows: [E9, E9, '......X..', E9, '...O.....', '..OX.....', '...OO....', E9, E9], turn: 1, ok: ['E4'], chk: [{ goal: 'escape', tgt: ['D4'], depth: 14, libsOnly: true }, { goal: 'escape', tgt: ['D4'], depth: 8, maxLibs: 3 }],
      why: { ja: '<bdi>E4</bdi>と逃げれば白はシチョウで追ってきますが、右上の<bdi>G7</bdi>の黒石がシチョウアタリ。つながって逃げ切れます。', en: 'Run out with <bdi>E4</bdi>. White can try a ladder, but black <bdi>G7</bdi> on the upper right breaks it, and Black escapes.' },
      ng: { ja: '黒<bdi>D4</bdi>はアタリです。シチョウアタリがあるので、<bdi>E4</bdi>に逃げてよい場面です。', en: 'Black <bdi>D4</bdi> is in atari. Thanks to the ladder breaker, running out at <bdi>E4</bdi> is correct.' } },
  ] },
// ------------------------------------------------------------------ 2
{ id: 'net', course: 'tactics',
  title: { ja: 'ゲタ', en: 'Nets' },
  sub: { ja: 'アタリにせず、ふたをして取る', en: 'Don’t give atari — put a lid on it' },
  intro: {
    ja: '<p>アタリをかけずに、逃げ道に<b>ふたをする</b>ように打って取る手筋が<b>ゲタ</b>です。石から1つ離れた斜め（ケイマの位置）に打つことが多い形です。</p><p>相手がどちらへ出ても、すぐにアタリで押し戻せるので逃げられません。</p><p>シチョウが失敗する（シチョウアタリがある）ときこそ、ゲタの出番です。</p>',
    en: '<p>A <b>net</b> captures without giving atari: you play a move that <b>closes the exit</b>, often a knight’s move or diagonal away from the stone.</p><p>Whichever way the stone tries to come out, you push it back with atari, so it cannot escape.</p><p>Nets are especially useful when a ladder does not work.</p>' },
  goal: { ja: 'ゲタで石を取ってください', en: 'Capture with a net' },
  hint: { ja: '相手の石の逃げ道2つを、同時にふさぐ点はどこ？', en: 'Which point closes both escape routes at once?' },
  diagram: { rows: Na, marks: [['E5', 'ok'], ['D5', 'x'], ['E4', 'x']] },
  problems: [
    // (2026-12-04 担当A1) 1問目を作り直し：旧1問目（Nc）は見本・準備の盤を平行移動しただけ（⑤）。端の近くのゲタ（maxLibs 3・深さ8で D3 だけ）
    { rows: L(['B3', 'B2', 'C1'], ['C2']), turn: 1, ok: ['D3'], line: ['D3', 'C3', 'C4', 'D2', 'E2', 'D1', 'E1'], chk: [{ goal: 'capture', tgt: ['C2'], depth: 8, maxLibs: 3 }],
      why: { ja: '<bdi>D3</bdi>がゲタ。白が<bdi>C3</bdi>に出れば<bdi>C4</bdi>、<bdi>D2</bdi>に出れば<bdi>E2</bdi>のアタリで押し戻して取れます。', en: '<bdi>D3</bdi> is the net. If White pushes out at <bdi>C3</bdi>, Black answers <bdi>C4</bdi>; at <bdi>D2</bdi>, Black answers <bdi>E2</bdi> — atari each time, and White is captured.' },
      ng: { ja: '<bdi>C3</bdi>のアタリには<bdi>D2</bdi>、<bdi>D2</bdi>のアタリには<bdi>C3</bdi>と反対側へ伸びられて、白に逃げられます。', en: 'After atari at <bdi>C3</bdi> White extends to <bdi>D2</bdi>, and after atari at <bdi>D2</bdi> it extends to <bdi>C3</bdi> — either way White escapes.' } },
    // (2026-12-04 担当A1) 2問目を作り直し：旧2問目は見本・準備の盤そのもの（⑤）。二線の黒2子のゲタ（maxLibs 3・深さ8・全合法手で E3 だけ）
    { rows: L(['G2', 'F2', 'C5'], ['H2', 'H1', 'G1', 'F1', 'G3']), turn: 2, ok: ['E3'], line: 'auto', chk: [{ goal: 'capture', tgt: ['F2', 'G2'], depth: 8, maxLibs: 3 }],
      why: { ja: '白<bdi>E3</bdi>のゲタ。黒2子の出口<bdi>F3</bdi>と<bdi>E2</bdi>の両方にとなりあう点で、どちらへ出てもアタリで押し戻して取れます。', en: 'White <bdi>E3</bdi> is the net. It touches both exits of the two black stones, <bdi>F3</bdi> and <bdi>E2</bdi>, so whichever way Black pushes out, White pushes back with atari and captures.' },
      ng: { ja: '<bdi>F3</bdi>からアタリすると<bdi>E2</bdi>へ、<bdi>E2</bdi>からだと<bdi>F3</bdi>へ伸びられて、黒に逃げられます。', en: 'Atari from <bdi>F3</bdi> lets Black extend to <bdi>E2</bdi>, and atari from <bdi>E2</bdi> lets it extend to <bdi>F3</bdi> — either way Black gets away.' } },
    { rows: Nb, turn: 1, ok: ['E6'], line: 'auto', chk: [{ goal: 'capture', tgt: ['D4'], depth: 8, maxLibs: 3 }],
      why: { ja: '2子でもゲタは効きます。<bdi>E6</bdi>で白の出口<bdi>D6</bdi>・<bdi>E5</bdi>をまとめてふさぎます。', en: 'Nets work on two stones as well. <bdi>E6</bdi> closes both exits, <bdi>D6</bdi> and <bdi>E5</bdi>.' },
      ng: { ja: '<bdi>E5</bdi>や<bdi>D6</bdi>のアタリでは逃げられます。右上の<bdi>G6</bdi>があるのでシチョウも不成立です。', en: 'Atari at <bdi>E5</bdi> or <bdi>D6</bdi> lets White out, and <bdi>G6</bdi> breaks any ladder.' } },
    // (2026-12-04 担当A1) 4問目を作り直し：旧4問目は見本を平行移動した盤（⑤）。辺から縦にならんだ黒2子のゲタ（maxLibs 3・深さ8・全合法手で D6 だけ）
    { rows: L(['C8', 'C7', 'F4'], ['B7', 'B8', 'C9', 'D8', 'D9']), turn: 2, ok: ['D6'], line: 'auto', chk: [{ goal: 'capture', tgt: ['C8', 'C7'], depth: 8, maxLibs: 3 }],
      why: { ja: '白<bdi>D6</bdi>がゲタ。黒が<bdi>C6</bdi>へ出ても<bdi>D7</bdi>へ出ても、アタリが続いて逃げられません。', en: 'White <bdi>D6</bdi> is the net. Whether Black pushes out at <bdi>C6</bdi> or <bdi>D7</bdi>, the ataris keep coming and it cannot escape.' },
      ng: { ja: '<bdi>C6</bdi>や<bdi>D7</bdi>からのアタリでは、黒に反対側へ伸びられて逃げられます。', en: 'Atari from <bdi>C6</bdi> or <bdi>D7</bdi> lets Black extend the other way and escape.' } },
    // (2026-12-04 担当A1) 旧5問目（見本・準備の盤を回して色を入れかえた形＝⑤）は作り直し3回で通る盤がなく外した（第3期の運用5：ゲタは4問）
  ] },
// ------------------------------------------------------------------ 3
{ id: 'snapback', course: 'tactics',
  title: { ja: 'ウッテガエシ', en: 'Snapback' },
  sub: { ja: 'わざと取らせて、取り返す', en: 'Let one stone be taken, then take back more' },
  intro: {
    ja: '<p>相手のダメに<b>1子をわざと放り込み</b>、取らせたあとで、取った石ごと取り返す手筋が<b>ウッテガエシ</b>です。</p><p>ポイントは、相手が1子を取ったあとも、相手の石のダメが1つしか残らないこと。すぐに同じ点に打ち返して、まとめて取れます。</p><p>「ここに打つと取られるけど…」という点が正解になる、気持ちのいい手筋です。</p>',
    en: '<p>In a <b>snapback</b> you <b>throw in a stone</b> on the opponent’s liberty on purpose. After it is captured, you play on the same point again and capture the capturing stones.</p><p>The key: after taking your stone, the opponent still has only one liberty, so you can retake at once.</p><p>It feels wrong to play where you will be captured — that is what makes it a tesuji.</p>' },
  goal: { ja: 'ウッテガエシで取ってください', en: 'Capture with a snapback' },
  hint: { ja: '取られてもいいから、相手のダメに打ち込んでみましょう。', en: 'Throw a stone into the opponent’s liberty, even though it can be captured.' },
  diagram: { rows: Sd, view: [0, 4, 5, 8], marks: [['B1', 'ok']] },
  // (2026-12-04 担当A1) 5問とも作り直し：旧1・4問目＝見本・準備の盤、旧2・5問目＝同じ盤の反転・色違い（⑤）、旧2・3・5問目は maxLibs 3 で読むとほかの手でも取れた（②）。
  // (2026-12-04 21:10 担当A1, 見張り 19:50) 1・3・4問目は外の相手の石が弱く maxLibs 4・深さ9でほかの手（G3・H3・H4・E2／B5・C3・A2 など）でも取れた（②）→ 外の石を G3・G4・H4／H4・H5・G5／C3・D3・D2 で強くした（maxLibs 3〜5・深さ9で答えだけ）。
  // 放り込む点のとなりに相手の生きた石（つながれば逃げられる）を置き、ウッテガエシの点だけで取れる形。solveFirst maxLibs 3・深さ5と7で答えだけ。
  problems: [
    { n: 9, ab: ['C1', 'C2', 'C3', 'D3', 'E3', 'F3', 'F2'], aw: ['D1', 'D2', 'F1', 'G1', 'G2', 'H2', 'G3', 'G4', 'H4'], view: [1, 3, 8, 8], turn: 1, ok: ['E1'], line: 'auto', chk: snap(['D2']),
      why: { ja: '<bdi>E1</bdi>に放り込むと、白は<bdi>E2</bdi>で取りますが、白3子のダメは<bdi>E1</bdi>だけ。打ち返して3子を取れます。', en: 'Throw in at <bdi>E1</bdi>. If White captures at <bdi>E2</bdi>, the three white stones have only <bdi>E1</bdi> left, and Black takes them back.' },
      ng: { ja: '<bdi>E2</bdi>からアタリすると、白は<bdi>E1</bdi>とつないで<bdi>F1</bdi>の白石と連絡します。', en: 'Atari at <bdi>E2</bdi> lets White connect at <bdi>E1</bdi> to the stones at <bdi>F1</bdi>.' } },
    { n: 9, ab: ['J3', 'H3', 'H4', 'H5', 'J6', 'J7', 'H7', 'H8'], aw: ['J2', 'H2', 'G2', 'G3', 'G4', 'G5', 'G6', 'H6'], view: [2, 0, 8, 8], turn: 2, ok: ['J5'], line: 'auto', chk: snap(['H4']),
      why: { ja: '<bdi>J5</bdi>に放り込むと、黒は<bdi>J4</bdi>で取りますが、黒5子のダメは<bdi>J5</bdi>だけ。打ち返して5子を取れます。', en: 'Throw in at <bdi>J5</bdi>. If Black captures at <bdi>J4</bdi>, the five black stones have only <bdi>J5</bdi> left, and White takes them back.' },
      ng: { ja: '<bdi>J4</bdi>のアタリには、黒が<bdi>J5</bdi>とつないで<bdi>J6</bdi>の黒石と連絡してしまいます。', en: 'Atari at <bdi>J4</bdi> lets Black connect at <bdi>J5</bdi> to the stones at <bdi>J6</bdi>.' } },
    { n: 9, ab: ['G3', 'G4', 'F4', 'E4', 'D4', 'C4', 'C3', 'C2', 'D2', 'D1', 'E1'], aw: ['H2', 'G2', 'G1', 'F1', 'H3', 'F3', 'E3', 'D3', 'H4', 'H5', 'G5'], view: [1, 3, 8, 8], turn: 1, ok: ['F2'], line: 'auto', chk: snap(['E3']),
      why: { ja: '<bdi>F2</bdi>に放り込むと、白は<bdi>E2</bdi>で取りますが、白4子のダメは<bdi>F2</bdi>だけ。打ち返して4子を取れます。', en: 'Throw in at <bdi>F2</bdi>. If White captures at <bdi>E2</bdi>, the four white stones have only <bdi>F2</bdi> left, and Black takes them back.' },
      ng: { ja: '<bdi>E2</bdi>からのアタリでは、白に<bdi>F2</bdi>とつながれ、<bdi>G2</bdi>の白石と連絡されます。', en: 'Atari at <bdi>E2</bdi> lets White connect at <bdi>F2</bdi> to the stones at <bdi>G2</bdi>.' } },
    { n: 9, ab: ['A6', 'B6', 'C6', 'A4', 'A3', 'B3', 'B2', 'C3', 'D3', 'D2'], aw: ['A7', 'B7', 'C7', 'D7', 'D6', 'D5', 'C5', 'C4', 'B4'], view: [0, 1, 6, 8], turn: 2, ok: ['A5'], line: 'auto', chk: snap(['B6']),
      why: { ja: '<bdi>A5</bdi>に放り込むと、黒は<bdi>B5</bdi>で取りますが、黒4子のダメは<bdi>A5</bdi>だけ。打ち返して4子を取れます。', en: 'Throw in at <bdi>A5</bdi>. If Black captures at <bdi>B5</bdi>, the four black stones have only <bdi>A5</bdi> left, and White takes them back.' },
      ng: { ja: '<bdi>B5</bdi>でアタリにしても、黒は<bdi>A5</bdi>につないで<bdi>A4</bdi>の黒石とつながります。', en: 'Atari at <bdi>B5</bdi> lets Black connect at <bdi>A5</bdi> to the stones at <bdi>A4</bdi>.' } },
    { n: 9, ab: ['H9', 'H8', 'H7', 'H6', 'G6', 'F6', 'F7', 'E7', 'D7', 'D8'], aw: ['G9', 'G8', 'G7', 'F8', 'E8', 'D9', 'C9', 'C8', 'B8'], view: [0, 0, 8, 5], turn: 1, ok: ['E9'], line: 'auto', chk: snap(['F8']),
      why: { ja: '<bdi>E9</bdi>に放り込むと、白は<bdi>F9</bdi>で取りますが、白6子のダメは<bdi>E9</bdi>だけ。打ち返して6子を取れます。', en: 'Throw in at <bdi>E9</bdi>. If White captures at <bdi>F9</bdi>, the six white stones have only <bdi>E9</bdi> left, and Black takes them back.' },
      ng: { ja: '<bdi>F9</bdi>からアタリをかけると、白は<bdi>E9</bdi>につないで<bdi>D9</bdi>の白石と連絡し、取れません。', en: 'Atari at <bdi>F9</bdi> lets White connect at <bdi>E9</bdi> to the stones at <bdi>D9</bdi>.' } },
  ] },
// ------------------------------------------------------------------ 4
{ id: 'double', course: 'tactics',
  title: { ja: '両アタリと切り', en: 'Double atari and cutting' },
  sub: { ja: '2か所を同時にアタリにする', en: 'Two ataris with one move' },
  intro: {
    ja: '<p>1手で相手の石2つを同時にアタリにするのが<b>両アタリ</b>です。相手は片方しか助けられないので、もう片方を取れます。</p><p>両アタリは、相手の<b>切れ目</b>に打つと生まれやすい手筋です。ダメが2つずつの石が並んでいたら、共通のダメを探しましょう。</p><p>逆に、自分の石に切れ目があるときは、両アタリされないよう先につないでおきます。</p>',
    en: '<p>A <b>double atari</b> puts two separate groups in atari with one move. The opponent can save only one, so you capture the other.</p><p>Double ataris often appear when you play on the opponent’s <b>cutting point</b>. When you see two groups with two liberties each, look for a liberty they share.</p><p>Conversely, connect your own weak points before the opponent can do this to you.</p>' },
  goal: { ja: '両アタリで石を取ってください', en: 'Capture with a double atari' },
  hint: { ja: '2つの石に共通するダメはどこ？', en: 'Which liberty do the two groups share?' },
  diagram: { rows: [E7, E7, '..X.X..', '.XO.OX.', E7, E7, E7], marks: [['D4', 'ok']] },
  // (2026-12-04 担当A1) 旧1問目＝見本・準備の盤（⑤）、旧3・4問目＝同じ盤の反転・色違い（⑤）、旧5問目＝手筋の総合4問目と同じ盤（⑤）、
  // 旧1・3・4問目は maxLibs 3 で読むと片方だけのアタリでも取れた（②）→ 1・3・4・5問目を作り直し。相手は片方だけのアタリなら共通の点につないで逃げる形。
  problems: [
    { n: 9, ab: ['B3', 'C4', 'E4'], aw: ['C3', 'D4'], view: [0, 2, 6, 8], turn: 1, ok: ['D3'], line: ['D3', 'C2', 'D5'], chk: dbl(['C3', 'D4']),
      why: { ja: '<bdi>D3</bdi>に切ると、白<bdi>C3</bdi>と<bdi>D4</bdi>が同時にアタリ。白は片方しか逃げられません。', en: 'Cut at <bdi>D3</bdi>: white <bdi>C3</bdi> and <bdi>D4</bdi> are both in atari. White can save only one of them.' },
      ng: { ja: '<bdi>C2</bdi>や<bdi>D5</bdi>で片方だけアタリにすると、白は<bdi>D3</bdi>につないでダメが3つになり、逃げられます。', en: 'Atari on just one stone, at <bdi>C2</bdi> or <bdi>D5</bdi>, lets White connect at <bdi>D3</bdi> with three liberties and run.' } },
    { rows: [E7, '...O...', '..OX...', '.OX....', E7, E7, E7], turn: 2, ok: ['D4'], line: ['D4', 'C3', 'E5'], chk: dbl(['C4', 'D5']),
      why: { ja: '斜めの黒2子の切れ目<bdi>D4</bdi>に切ると両アタリ。どちらかを取れます。', en: 'Cutting at <bdi>D4</bdi>, between the diagonal black stones, is a double atari. White captures one of them.' },
      ng: { ja: '黒<bdi>C4</bdi>と<bdi>D5</bdi>はどちらもダメ2つ。共通のダメ<bdi>D4</bdi>で切りましょう。', en: 'Black <bdi>C4</bdi> and <bdi>D5</bdi> each have two liberties. Cut at their shared liberty, <bdi>D4</bdi>.' } },
    { n: 9, ab: ['C5', 'D6', 'G5', 'F4'], aw: ['D5', 'F5', 'E3'], turn: 1, ok: ['E5'], line: ['E5', 'F6', 'D4'], chk: dbl(['D5', 'F5']),
      why: { ja: '白2子のあいだの<bdi>E5</bdi>に打つと、<bdi>D5</bdi>も<bdi>F5</bdi>も同時にアタリ。片方を取れます。', en: 'Play <bdi>E5</bdi>, between the two white stones: <bdi>D5</bdi> and <bdi>F5</bdi> are in atari at once. Black captures one.' },
      ng: { ja: '<bdi>D4</bdi>や<bdi>F6</bdi>で片方だけアタリにすると、白は<bdi>E5</bdi>につないで3子になり、ダメが3つに増えます。', en: 'Atari on one stone, at <bdi>D4</bdi> or <bdi>F6</bdi>, lets White connect at <bdi>E5</bdi>: three stones with three liberties.' } },
    { n: 9, ab: ['C2', 'D2', 'E3', 'E5'], aw: ['B2', 'C3', 'D3', 'C1', 'F3'], view: [0, 2, 7, 8], turn: 2, ok: ['E2'], line: ['E2', 'E4', 'D1'], chk: dbl(['C2', 'E3']),
      why: { ja: '<bdi>E2</bdi>に切ると、黒2子（<bdi>C2</bdi>・<bdi>D2</bdi>）と黒<bdi>E3</bdi>が同時にアタリ。どちらかを取れます。', en: 'Cut at <bdi>E2</bdi>: the two black stones (<bdi>C2</bdi>, <bdi>D2</bdi>) and black <bdi>E3</bdi> are in atari at once. White captures one side.' },
      ng: { ja: '<bdi>D1</bdi>や<bdi>E4</bdi>で片方だけアタリにすると、黒は<bdi>E2</bdi>につないで4子になり、ダメが3つに増えます。', en: 'Atari on one side, at <bdi>D1</bdi> or <bdi>E4</bdi>, lets Black connect at <bdi>E2</bdi>: four stones with three liberties.' } },
    { n: 9, ab: ['G5', 'G6', 'F7', 'F4', 'E3'], aw: ['F5', 'F6', 'E4'], turn: 1, ok: ['E5'], line: ['E5', 'E6', 'D4'], chk: dbl(['F5', 'E4']),
      why: { ja: '切れ目の<bdi>E5</bdi>に切ると、白2子（<bdi>F5</bdi>・<bdi>F6</bdi>）と白<bdi>E4</bdi>が同時にアタリ。片方を取れます。', en: 'Cut at <bdi>E5</bdi>: the two white stones (<bdi>F5</bdi>, <bdi>F6</bdi>) and white <bdi>E4</bdi> are in atari at once. Black captures one side.' },
      ng: { ja: '<bdi>E6</bdi>や<bdi>D4</bdi>で片方だけアタリにすると、白は<bdi>E5</bdi>につないで4子になり、左へ逃げ出します。', en: 'Atari on one side, at <bdi>E6</bdi> or <bdi>D4</bdi>, lets White connect at <bdi>E5</bdi>: four stones that run out to the left.' } },
  ] },
// ------------------------------------------------------------------ 5
{ id: 'tesuji', course: 'tactics',
  title: { ja: '手筋の総合問題', en: 'Tactics review' },
  sub: { ja: 'どの手筋を使う？', en: 'Which technique fits?' },
  intro: {
    ja: '<p>これまでの手筋の総復習です。問題ごとに使う手筋は違います。</p><p>考える順番は、<b>①相手のダメの数を数える</b>、<b>②アタリで追えるか（シチョウ・シチョウアタリ）</b>、<b>③アタリ以外で包めるか（ゲタ）</b>、<b>④わざと取らせる手はないか（ウッテガエシ）</b>、<b>⑤2つ同時に狙えないか（両アタリ）</b>。</p><p>正解のあとに表示される手順も、自分で並べて確かめてみましょう。</p>',
    en: '<p>A review of all the techniques so far. Each problem needs a different one.</p><p>Think in this order: <b>1. count the liberties</b>, <b>2. can a chain of ataris work (ladder, ladder breakers)?</b>, <b>3. can you enclose without atari (net)?</b>, <b>4. can you sacrifice a stone (snapback)?</b>, <b>5. can you threaten two things at once (double atari)?</b></p><p>After each answer, replay the sequence shown on the board yourself.</p>' },
  goal: { ja: '手筋で石を取ってください', en: 'Capture using the right technique' },
  hint: { ja: 'シチョウアタリの石はないか、まず盤全体を見ましょう。', en: 'First look over the board for ladder breakers.' },
  diagram: { rows: T.flipH(NaB7), marks: [['E5', 'ok']] },
  // (2026-12-04 担当A3（手伝い：担当A1）) 第3期の検証で5問とも作り直し：旧1問目＝この本の見本の盤、旧2問目≈シチョウの見本、旧4問目＝両アタリ5問目、
  // 旧5問目＝取る方向の見本（⑤）、旧1・3・5問目は maxLibs 3 でほかの手でも取れた（②）。3問目は旧3問目に白 B7 を足して左の白を強くした
  problems: [
    { n: 9, ab: ['D5', 'E3'], aw: ['D6', 'E6', 'C5', 'C4'], turn: 2, ok: ['E4'], line: 'auto', chk: tac3(['D5'], 7),
      why: { ja: '黒<bdi>E3</bdi>がシチョウアタリなので、アタリで追うと逃げられます。<bdi>E4</bdi>のゲタが正解です。', en: 'Black <bdi>E3</bdi> breaks the ladder, so chasing with atari fails. The net at <bdi>E4</bdi> is correct.' },
      ng: { ja: '<bdi>E5</bdi>や<bdi>D4</bdi>からアタリしても、黒は<bdi>E3</bdi>の方へ逃げてつながります。', en: 'Atari from <bdi>E5</bdi> or <bdi>D4</bdi> lets Black run toward <bdi>E3</bdi> and connect.' } },
    { n: 9, ab: ['C4', 'D3', 'E3', 'F4'], aw: ['D4', 'E4', 'G7'], turn: 1, ok: ['E5'], line: 'auto', chk: ladder(['D4']),
      why: { ja: '<bdi>E5</bdi>からアタリすれば、白2子は左上へ逃げるしかなく、盤端でシチョウが成功します。', en: 'Atari from <bdi>E5</bdi>: the two white stones can only run toward the upper left, and the ladder succeeds at the edge.' },
      ng: { ja: '<bdi>D5</bdi>からのアタリだと、白は<bdi>E5</bdi>から右上へ逃げ、<bdi>G7</bdi>の白石の方へ出られます。', en: 'Atari from <bdi>D5</bdi> lets White run out through <bdi>E5</bdi> toward its stone at <bdi>G7</bdi>.' } },
    { rows: T.flipV(T.flipH(Sg3)).map((r, y) => y === 2 ? '.O' + r.slice(2) : r), view: [0, 0, 8, 5], turn: 1, ok: ['D9'], line: 'auto', chk: snap(['D8']),
      why: { ja: '<bdi>D9</bdi>に放り込むウッテガエシ。白が<bdi>E9</bdi>で取っても、白4子はダメ1つで、<bdi>D9</bdi>に打ち返して取れます。', en: 'A snapback: throw in at <bdi>D9</bdi>. If White captures at <bdi>E9</bdi>, the four white stones have one liberty and <bdi>D9</bdi> takes them back.' },
      ng: { ja: '<bdi>E9</bdi>からアタリすると白に<bdi>D9</bdi>とつながれて、<bdi>C9</bdi>の白石と連絡されます。', en: 'Atari at <bdi>E9</bdi> lets White connect at <bdi>D9</bdi> to the stones at <bdi>C9</bdi>.' } },
    { n: 9, ab: ['C3', 'E3', 'D5', 'B2'], aw: ['B3', 'C4', 'E4', 'F3', 'C6'], turn: 2, ok: ['D3'], line: 'auto', chk: tac3(['C3', 'E3'], 5),
      why: { ja: '<bdi>D3</bdi>で黒<bdi>C3</bdi>と<bdi>E3</bdi>が同時にアタリ。黒は片方しか助けられません。', en: '<bdi>D3</bdi> puts black <bdi>C3</bdi> and <bdi>E3</bdi> in atari at once. Black can save only one of them.' },
      ng: { ja: '片方だけのアタリでは、黒に<bdi>D3</bdi>とつながれ、<bdi>D5</bdi>の黒石の方へ出られます。', en: 'A single atari lets Black connect at <bdi>D3</bdi> and head toward its stone at <bdi>D5</bdi>.' } },
    { n: 9, ab: ['G4', 'F3', 'E3', 'D4', 'D7'], aw: ['F4', 'E4', 'C7', 'H7', 'B6'], turn: 1, ok: ['F5'], line: 'auto', chk: ladder(['F4']),
      why: { ja: '<bdi>F5</bdi>からアタリすると白は左上へ逃げますが、<bdi>D7</bdi>の黒石が先回りしていて、<bdi>C7</bdi>の白石に届く前に取れます。', en: 'Atari from <bdi>F5</bdi>: White runs to the upper left, but the black stone at <bdi>D7</bdi> blocks the way before it reaches <bdi>C7</bdi>, so the ladder works.' },
      ng: { ja: '<bdi>E5</bdi>からのアタリだと、白は<bdi>F5</bdi>から右上へ逃げ、<bdi>H7</bdi>の白石につながります。', en: 'Atari from <bdi>E5</bdi> lets White run out through <bdi>F5</bdi> toward its stone at <bdi>H7</bdi>.' } },
  ] },
];
