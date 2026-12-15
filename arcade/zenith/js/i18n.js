/* BLOOMLINE (arcade/zenith) — the words of the menus and the help (ja / en for the prototype; the racing callouts stay English).
   Add a language: copy the en block, translate, and add its <option> in index.html. */
export const I18N = {
  ja: {
    title: 'BLOOMLINE', sub: '走った跡に、世界が芽吹く', pressStart: 'PRESS ENTER / TAP',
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
      ['走った跡が芽吹く', 'はじめは線だけの世界。マシンが通った所に面が張られ、1秒半ほどで草と花が育つ。芽吹いた地面は速く、よくグリップし、SHIELD が戻る。'],
      ['自分の緑（GROWTH）', '自分が育てた緑が一番よく効く（花が自分の色）。他の車の緑（WILD）は半分。1周目に自分の道を描き、2周目からそれに乗る。緑は1分ほどで枯れて線に戻る。'],
      ['BOOST は焼く', 'BOOST 中は地面を焼いて灰（ASH）にする。灰は遅く、しばらく何も育たない。後ろのライバルの道を焼くこともできるが、自分の帰り道も焼ける。'],
      ['ほかの回復', '谷を全開で通る荷重（CHARGE）と、スタート直線の泉（PIT）でも SHIELD が戻る。'],
      ['起伏', '谷ではグリップが上がり、頂上では軽くなる。速すぎると飛ぶ。'],
      ['体当たり', '←← / →→ をすばやく2回（Q / E、パッド LB でも）。名前のあるライバルは当てられたことも、引っぱってもらったことも覚えている。'],
      ['トンネル', 'ツタのトンネルの中は壁も天井も走れる（ここも芽吹く）。遅いと床へ落ちる。'],
    ],
    hint1: 'ハンドル ←→ ・ アクセル Z ・ BOOST X（SHIELD を燃やす）', hint2: '芽吹いた緑の上で SHIELD が戻る（自分の緑が一番）',
    touchHint: '左半分をスライドでハンドル ・ 右の BOOST で加速',
    rotate: '横向きにして遊んでください',
    controls1: 'PAUSE: P / FULLSCREEN: F', controls2: 'STEER: ← → · ACCEL: Z · BOOST: X · BRAKE: ↓ · SIDE ATTACK: ←← / →→',
    footer: 'BOOST は SHIELD を燃やし地面を焼く。芽吹いた緑・谷・泉で回復', proto: 'PROTOTYPE',
  },
  en: {
    title: 'BLOOMLINE', sub: 'THE WORLD BLOOMS WHERE YOU RACE', pressStart: 'PRESS ENTER / TAP',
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
      ['Your trail blooms', 'The world starts as bare wire. Where a machine passes, faces fill in and grass and flowers grow in about a second and a half. Living ground is fast, grips, and gives SHIELD back.'],
      ['Your own green (GROWTH)', 'What you grew works best (its flowers are your colour); other machines\' green (WILD) gives half. Draw your line on lap one, ride it after. Green withers back to wire in about a minute.'],
      ['BOOST scorches', 'While you boost, the ground under you burns to ASH: slow, and nothing grows there for a while. Burn a rival\'s road behind you, but you burn your own way home too.'],
      ['Other ways back', 'A valley taken flat out (CHARGE) and the spring on the main straight (PIT) also bring SHIELD back.'],
      ['Hills', 'Valleys press you down: more grip. Crests lighten you; too fast and you fly.'],
      ['Side attack', 'Double-tap ←← / →→ (or Q / E, pad LB). The named rivals remember who hit them, and who towed them.'],
      ['The tunnel', 'Inside the tunnel of vines you can drive the walls and the roof (they bloom too). Too slow and you slide to the floor.'],
    ],
    hint1: 'Steer ← →  ·  Accel Z  ·  BOOST X (burns your SHIELD)', hint2: 'Living green gives SHIELD back (your own the most)',
    touchHint: 'Slide the left half to steer  ·  BOOST on the right',
    rotate: 'Turn your phone sideways to play',
    controls1: 'PAUSE: P / FULLSCREEN: F', controls2: 'STEER: ← → · ACCEL: Z · BOOST: X · BRAKE: ↓ · SIDE ATTACK: ←← / →→',
    footer: 'BOOST burns your SHIELD and scorches the ground. Green, valleys and the spring bring it back', proto: 'PROTOTYPE',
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
