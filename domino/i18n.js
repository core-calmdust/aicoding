/* ドミノ — texts shared by the 2D page and the 3D table (domino/i18n.js). window.DOMINO_I18N[lang][key]; {x} are filled in.
   ja and en here; the other 12 languages in domino/i18n-more.js (the same keys). */
(function (root) {
  'use strict';
  const T = root.DOMINO_I18N = root.DOMINO_I18N || {};
  T.ja = {
    title: 'ドミノ', series: '世界のボドゲ大百科', 'meta.title': 'ドミノ | 世界のボドゲ大百科',
    'rule.draw': 'ドロー', 'rule.block': 'ブロック', 'rule.fives': 'オールファイブ', 'rule.partner': 'ペア戦',
    'rule.draw.d': '出せないときは山から引く、いちばん定番の遊び方。',
    'rule.block.d': '山から引かない。出せなければパス。読み合いが濃い。',
    'rule.fives.d': '両端の合計が5の倍数になると得点。最初のダブルから4方向に伸びる。',
    'rule.partner.d': '4人で向かい同士がペア。28枚を全部配る、中南米・カリブの遊び方。',
    'pl.n': '{n}人', 'pl.pairs': '4人（2対2）', size: '{r}・{p}',
    you: 'あなた', partner: 'パートナー', cpu: 'CPU {n}', ai: 'AI', team: 'チーム', teamYou: 'あなたのチーム', teamOpp: '相手チーム',
    'seat.L': '左', 'seat.T': '正面', 'seat.R': '右',
    'hud.target': '{n}点先取', 'hud.hand': '第{n}ハンド', 'hud.bone': '山 {n}', 'hud.pts': '{n}点',
    'st.your': 'あなたの番：光っている牌を選んで置こう', 'st.yourPick': '置く場所（緑の牌）を選んでね', 'st.draw': '出せる牌がないので山から引こう', 'st.think': '{p}が考え中…',
    'st.pass': 'パス', 'st.passed': '{p}はパス', 'st.drew': '{p}が{n}枚引いた', 'st.lead': '{p}が親（最初に置く人）', 'st.lead66': '[6|6] を持っている{p}から',
    'st.scored': '{p} +{n}点！', 'st.block': '行き詰まり！ 誰も出せません', 'st.domino': '{p}が上がり！', 'st.handWin': '{p}がハンドを取った：+{n}点', 'st.handTie': '残りの目が同点：このハンドは得点なし',
    'st.matchWin': '{p}の勝ち！', 'st.youWin': 'あなたの勝ち！', 'st.youLose': '負けました…', 'st.teamWin': 'あなたのチームの勝ち！',
    'btn.next': '次のハンドへ', 'btn.draw': '山から引く', 'btn.hint': 'ヒント', 'btn.new': '対局', 'btn.resign': '投了', 'btn.undo': '待った', 'btn.rules': 'ルール', 'btn.lesson': 'レッスン', 'btn.puzzle': 'パズル',
    'sum.title': 'ハンドの結果', 'sum.pips': '残りの目', 'sum.gain': '得点', 'sum.total': '合計', 'sum.out': '上がり', 'sum.blocked': '行き詰まり',
    'hint.best': 'おすすめ：光っている牌', 'hint.draw': '出せる牌がないので引くしかありません',
    'lv.0': 'ほとんど適当に置く', 'lv.1': '重い牌から出す', 'lv.2': '数字の種類を残し、相手のパスを読む', 'lv.3': '見えない牌を推理して先を読む',
    'who.0': 'はじめての人に', 'who.1': 'ルールを覚えたら', 'who.2': '慣れてきたら', 'who.3': '本気で勝負',
    pips: '目', double: 'ダブル', spinner: 'スピナー', boneyard: '山', end: '端',
  };
  T.en = {
    title: 'Dominoes', series: 'World Board Game Atlas', 'meta.title': 'Dominoes | World Board Game Atlas',
    'rule.draw': 'Draw', 'rule.block': 'Block', 'rule.fives': 'All Fives', 'rule.partner': 'Partners',
    'rule.draw.d': 'Draw from the boneyard when you cannot play — the classic game.',
    'rule.block.d': 'No drawing: pass when you cannot play. A game of reading.',
    'rule.fives.d': 'Score when the open ends add up to a multiple of 5. The first double spins four ways.',
    'rule.partner.d': 'Four players, partners opposite, all 28 tiles dealt — as in Latin America and the Caribbean.',
    'pl.n': '{n} players', 'pl.pairs': '4 (2 vs 2)', size: '{r} · {p}',
    you: 'You', partner: 'Partner', cpu: 'CPU {n}', ai: 'AI', team: 'Team', teamYou: 'Your team', teamOpp: 'Rivals',
    'seat.L': 'Left', 'seat.T': 'Across', 'seat.R': 'Right',
    'hud.target': 'First to {n}', 'hud.hand': 'Hand {n}', 'hud.bone': 'Boneyard {n}', 'hud.pts': '{n} pts',
    'st.your': 'Your turn: pick a glowing tile', 'st.yourPick': 'Choose where it goes (the green tile)', 'st.draw': 'No tile fits — draw from the boneyard', 'st.think': '{p} is thinking…',
    'st.pass': 'Pass', 'st.passed': '{p} passes', 'st.drew': '{p} drew {n}', 'st.lead': '{p} leads', 'st.lead66': '{p} holds [6|6] and leads',
    'st.scored': '{p} +{n}!', 'st.block': 'Blocked! Nobody can play', 'st.domino': '{p} dominoes!', 'st.handWin': 'Hand to {p}: +{n}', 'st.handTie': 'A tie in pips: no score this hand',
    'st.matchWin': '{p} wins!', 'st.youWin': 'You win!', 'st.youLose': 'You lost…', 'st.teamWin': 'Your team wins!',
    'btn.next': 'Next hand', 'btn.draw': 'Draw', 'btn.hint': 'Hint', 'btn.new': 'New', 'btn.resign': 'Resign', 'btn.undo': 'Undo', 'btn.rules': 'Rules', 'btn.lesson': 'Lessons', 'btn.puzzle': 'Puzzles',
    'sum.title': 'End of the hand', 'sum.pips': 'Pips left', 'sum.gain': 'Points', 'sum.total': 'Total', 'sum.out': 'Domino', 'sum.blocked': 'Blocked',
    'hint.best': 'Try the glowing tile', 'hint.draw': 'Nothing fits: you have to draw',
    'lv.0': 'Puts tiles down almost at random', 'lv.1': 'Sheds the heavy tiles first', 'lv.2': 'Keeps its numbers, reads your passes', 'lv.3': 'Works out the hidden tiles and plans ahead',
    'who.0': 'For a first game', 'who.1': 'Once you know the rules', 'who.2': 'For regular players', 'who.3': 'For a real test',
    pips: 'pips', double: 'double', spinner: 'spinner', boneyard: 'boneyard', end: 'end',
  };
  T.t = (lang, k, v) => { let s = (T[lang] && T[lang][k]) != null ? T[lang][k] : T.en[k] != null ? T.en[k] : T.ja[k] != null ? T.ja[k] : k; if (v) s = String(s).replace(/\{(\w+)\}/g, (_, q) => v[q] != null ? v[q] : ''); return s; };
})(typeof window !== 'undefined' ? window : globalThis);
