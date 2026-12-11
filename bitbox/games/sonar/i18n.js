/* DEEP SONAR — the words around the screen (? panel, pad buttons, training lines), 14 languages. The screen itself speaks
   arcade English. {J} / {F} become the fire / sonar key of the device in use. */
(function () {
'use strict';
const L = {
  ja: { howT: 'DEEP SONAR のあそびかた', sMove: '移動（8方向）', sFire: '魚雷', sSonar: 'ソナー', sFireL: '魚雷（押しっぱなしで連射）', sSonarL: 'ソナー：暗闇の敵を照らしてロック', sSalvoL: 'ロック中にもう一度：一斉発射（サルボ）', sTutNote: 'モード選択の TRAINING で、遊びながら覚えられます。',
    sTut1: '十字で動いて {J} で魚雷。魚の群れを5匹たおそう', sTut2: '空気（AIR）が減っていく。海底の泡に触れて回復しよう', sTut3: '暗い海。{F} でソナーを打つと、敵と岩が浮かび上がる', sTut4: 'ソナーの輪に触れた敵はロックされる。もう一度 {F} で一斉発射！3匹たおそう', sTut5: 'ソナーの音で敵は目を覚ます。ふぐはトゲを撃つので、よけて2匹たおそう', sTut6: 'おうむ貝をたおすと P が出る。取ると魚雷が増える' },
  en: { howT: 'How to play DEEP SONAR', sMove: 'Move (8 ways)', sFire: 'Torpedo', sSonar: 'Sonar', sFireL: 'Torpedo (hold to keep firing)', sSonarL: 'Sonar: lights up and locks what hides in the dark', sSalvoL: 'Again while locked: salvo at every lock', sTutNote: 'Learn by playing: pick TRAINING on the mode select.',
    sTut1: 'Move with the pad, {J} fires. Sink 5 fish', sTut2: 'Your air runs low. Touch the bubbles from the vent', sTut3: 'It is dark. {F} pings the sonar: it shows the rocks and the creatures', sTut4: 'The ring locks what it touches. {F} again fires a salvo! Sink 3', sTut5: 'The ping wakes them. Puffers shoot spines: dodge and sink 2', sTut6: 'Sink the shellback and take its P: more torpedoes' },
};
window.SONAR_I18N = L;
if (window.SonarGame) window.SonarGame.i18n = L;
})();
