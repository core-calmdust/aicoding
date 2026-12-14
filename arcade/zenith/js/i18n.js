/* ZENITH — the words of the menus and the help (ja / en for the prototype; the racing callouts stay English).
   Add a language: copy the en block, translate, and add its <option> in index.html. */
export const I18N = {
  ja: {
    title: 'ZENITH', sub: 'ハイパーソニック・グランプリ', pressStart: 'PRESS ENTER / TAP',
    menu: { gp: 'GRAND PRIX', ta: 'TIME ATTACK', how: 'HOW TO PLAY', rec: 'RECORDS' },
    menuD: { gp: '20台で3周。3位以内でクリア', ta: 'ひとりで3周。ベストのゴーストと走る', how: '操作とルール', rec: 'ベストタイム' },
    cls: 'CLASS', clsN: { novice: 'NOVICE', standard: 'STANDARD', master: 'MASTER' },
    clsD: { novice: 'はじめての人に。ライバルはおだやか', standard: 'ふつうの速さ。ライバルはBOOSTを使いこなす', master: '最速の戦い。コンティニューは1回だけ' },
    mach: 'MACHINE', st: ['SPEED', 'ACCEL', 'GRIP', 'BODY'],
    machD: { red: 'バランス型。迷ったらこれ', blue: '最高速が一番。軽くて当たりに弱い', gold: '重くて頑丈。体当たりに強い', green: '加速とグリップ。曲がりで速い' },
    pilot: 'PILOT',
    back: 'もどる', ok: '決定', select: '選ぶ',
    pause: 'PAUSE', resume: 'つづける', retry: 'やりなおす', quit: 'タイトルへ',
    results: 'RESULTS', cleared: 'CLEAR', lost: 'LOST', place: '順位', time: 'タイム', bestLap: 'ベストラップ', newRec: 'NEW RECORD',
    cont: 'CONTINUE?', yes: 'はい', no: 'いいえ', over: 'GAME OVER',
    recT: 'RECORDS', recNone: '—', recRace: 'GRAND PRIX（3位以内のタイム）', recTA: 'TIME ATTACK',
    how: [
      ['走る', 'アクセル Z / Space（パッド A・RT）。←→ で曲がる（パッドはスティックでアナログ）。↓ でエアブレーキ。'],
      ['BOOST ＝ SHIELD を燃やす', 'X / Shift（パッド B・RB）を押している間ずっと加速。燃えるのは SHIELD。残りが少ないほど強く加速する（REDLINE）。0 で何かに当たると爆発。'],
      ['回復する3つの方法', '① 前の車の光の尾に乗る（SIPHON）② 谷を全開で通る荷重（CHARGE）③ スタート直線のピンクの PIT。'],
      ['起伏', '谷ではグリップが上がり、頂上では軽くなる。速すぎると飛ぶ。'],
      ['体当たり', '←← / →→ をすばやく2回（Q / E、パッド LB でも）。名前のあるライバルは当てられたことも、引っぱってもらったことも覚えている。'],
      ['チューブ', 'ガラスの筒の中は壁も天井も走れる。遅いと床へ落ちる。'],
    ],
    hint1: 'ハンドル ←→ ・ アクセル Z ・ BOOST X（SHIELD を燃やす）', hint2: '光の尾に乗ると SHIELD が戻る',
    touchHint: '左半分をスライドでハンドル ・ 右の BOOST で加速',
    rotate: '横向きにして遊んでください',
    controls1: 'PAUSE: P / FULLSCREEN: F', controls2: 'STEER: ← → · ACCEL: Z · BOOST: X · BRAKE: ↓ · SIDE ATTACK: ←← / →→',
    footer: 'BOOST は SHIELD を燃やす。光の尾・谷・PIT で回復', proto: 'PROTOTYPE',
  },
  en: {
    title: 'ZENITH', sub: 'HYPERSONIC GRAND PRIX', pressStart: 'PRESS ENTER / TAP',
    menu: { gp: 'GRAND PRIX', ta: 'TIME ATTACK', how: 'HOW TO PLAY', rec: 'RECORDS' },
    menuD: { gp: 'Twenty machines, three laps. Top three to clear', ta: 'Three laps alone, against the ghost of your best', how: 'Controls and rules', rec: 'Best times' },
    cls: 'CLASS', clsN: { novice: 'NOVICE', standard: 'STANDARD', master: 'MASTER' },
    clsD: { novice: 'For a first race. Gentle rivals', standard: 'Full speed. The rivals know how to burn', master: 'The fastest field. One continue only' },
    mach: 'MACHINE', st: ['SPEED', 'ACCEL', 'GRIP', 'BODY'],
    machD: { red: 'All-rounder. Start here', blue: 'Top speed. Light, fragile in a fight', gold: 'Heavy and tough. Wins the shoving', green: 'Acceleration and grip. Quick in the turns' },
    pilot: 'PILOT',
    back: 'Back', ok: 'OK', select: 'Select',
    pause: 'PAUSE', resume: 'Resume', retry: 'Retry', quit: 'Quit to title',
    results: 'RESULTS', cleared: 'CLEAR', lost: 'LOST', place: 'Place', time: 'Time', bestLap: 'Best lap', newRec: 'NEW RECORD',
    cont: 'CONTINUE?', yes: 'Yes', no: 'No', over: 'GAME OVER',
    recT: 'RECORDS', recNone: '—', recRace: 'GRAND PRIX (top-three times)', recTA: 'TIME ATTACK',
    how: [
      ['Drive', 'Accel Z / Space (pad A or RT). Steer ← → (the pad stick is analog). Air brake ↓.'],
      ['BOOST burns your SHIELD', 'Hold X / Shift (pad B or RB) as long as you like. It burns the SHIELD, and the emptier it is the harder it pulls (REDLINE). At zero, one more knock wrecks you.'],
      ['Three ways back', '1 ride the light trail of a machine ahead (SIPHON) 2 take a valley flat out (CHARGE) 3 the pink PIT on the main straight.'],
      ['Hills', 'Valleys press you down: more grip. Crests lighten you; too fast and you fly.'],
      ['Side attack', 'Double-tap ←← / →→ (or Q / E, pad LB). The named rivals remember who hit them, and who towed them.'],
      ['The tube', 'Inside the glass tube you can drive the walls and the roof. Too slow and you slide to the floor.'],
    ],
    hint1: 'Steer ← →  ·  Accel Z  ·  BOOST X (burns your SHIELD)', hint2: 'Ride a light trail to win SHIELD back',
    touchHint: 'Slide the left half to steer  ·  BOOST on the right',
    rotate: 'Turn your phone sideways to play',
    controls1: 'PAUSE: P / FULLSCREEN: F', controls2: 'STEER: ← → · ACCEL: Z · BOOST: X · BRAKE: ↓ · SIDE ATTACK: ←← / →→',
    footer: 'BOOST burns your SHIELD. Trails, valleys and the PIT bring it back', proto: 'PROTOTYPE',
  },
};
export let LANG = 'ja';
export function setLang(l) { LANG = I18N[l] ? l : 'en'; try { localStorage.setItem('zenith-lang', LANG); } catch (e) {} }
export function initLang() {
  let l = null; try { l = localStorage.getItem('zenith-lang') || localStorage.getItem('atlas-lang'); } catch (e) {}
  if (!l) l = (navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en';
  setLang(I18N[l] ? l : 'en');
  return LANG;
}
export const T = () => I18N[LANG];
