/* FIZZ FORCE — the game's own words for the hall (pad labels, the ? key list), 14 languages. app.js mixes them into
   BB_I18N. On-screen text stays in the arcade font (English capitals). */
(function () {
'use strict';
const K = ['fzShot', 'fzMove', 'fzShake', 'fzJump', 'fzJet', 'fzPop', 'fzRush', 'fzDrop', 'fzAim'];
const W = {
  ja: ['ショット', '移動', 'レバーを左右に振る：缶を振って FIZZ をためる', 'ジャンプ', '空中でもう一度：炭酸ジェット（FIZZ 1）', '長押しして離す：POP ショット（たまった分だけ強く、貫通）', '↓＋ショット：FIZZ ラッシュ（FIZZ 2、無敵の体当たり）', '↓＋ジャンプ：足場から下りる', '↑＋ショット：上へ撃つ（左右も押すと斜め）'],
  en: ['Shot', 'Move', 'Waggle left-right: shake the can to fill FIZZ', 'Jump', 'Again in the air: fizz jet (1 FIZZ)', 'Hold and let go: POP shot (stronger the longer, pierces)', '↓ + Shot: FIZZ RUSH (2 FIZZ, can\'t be hurt)', '↓ + Jump: drop through a catwalk', '↑ + Shot: shoot up (add left/right for diagonal)'],
  zh: ['射击', '移动', '左右快速摇杆：摇罐子，积攒 FIZZ', '跳跃', '空中再按一次：汽水喷射（FIZZ 1）', '按住后松开：POP 射击（蓄得越久越强，可贯穿）', '↓＋射击：FIZZ 冲撞（FIZZ 2，无敌冲刺）', '↓＋跳跃：从踏板落下', '↑＋射击：向上射击（同时按左右为斜向）'],
  'zh-TW': ['射擊', '移動', '左右快速搖桿：搖罐子，累積 FIZZ', '跳躍', '空中再按一次：汽水噴射（FIZZ 1）', '按住後放開：POP 射擊（蓄得越久越強，可貫穿）', '↓＋射擊：FIZZ 衝撞（FIZZ 2，無敵衝刺）', '↓＋跳躍：從踏板落下', '↑＋射擊：向上射擊（同時按左右為斜向）'],
  ko: ['샷', '이동', '레버를 좌우로 흔들기: 캔을 흔들어 FIZZ 충전', '점프', '공중에서 한 번 더: 탄산 제트 (FIZZ 1)', '누르고 있다가 떼기: POP 샷 (오래 모을수록 강하고 관통)', '↓＋샷: FIZZ 러시 (FIZZ 2, 무적 돌진)', '↓＋점프: 발판에서 내려가기', '↑＋샷: 위로 쏘기 (좌우를 같이 누르면 대각선)'],
  es: ['Disparo', 'Mover', 'Agita la palanca a los lados: sacude la lata y llena el FIZZ', 'Saltar', 'Otra vez en el aire: chorro de gas (1 FIZZ)', 'Mantén y suelta: disparo POP (más fuerte cuanto más cargas, atraviesa)', '↓ + Disparo: FIZZ RUSH (2 FIZZ, invulnerable)', '↓ + Saltar: bajar de una pasarela', '↑ + Disparo: dispara hacia arriba (con izquierda/derecha, en diagonal)'],
  fr: ['Tir', 'Bouger', 'Secoue le levier gauche-droite : secoue la canette pour remplir le FIZZ', 'Sauter', 'Encore en l\'air : jet de soda (1 FIZZ)', 'Maintiens puis relâche : tir POP (plus fort si chargé, traverse)', '↓ + Tir : FIZZ RUSH (2 FIZZ, invulnérable)', '↓ + Sauter : descendre d\'une passerelle', '↑ + Tir : tirer vers le haut (avec gauche/droite : en diagonale)'],
  pt: ['Tiro', 'Mover', 'Balance a alavanca para os lados: agite a lata e encha o FIZZ', 'Pular', 'De novo no ar: jato de gás (1 FIZZ)', 'Segure e solte: tiro POP (mais forte quanto mais carregar, atravessa)', '↓ + Tiro: FIZZ RUSH (2 FIZZ, invulnerável)', '↓ + Pular: descer da passarela', '↑ + Tiro: atira para cima (com esquerda/direita, na diagonal)'],
  de: ['Schuss', 'Bewegen', 'Hebel links-rechts rütteln: Dose schütteln, FIZZ füllen', 'Springen', 'Nochmal in der Luft: Sprudel-Jet (1 FIZZ)', 'Halten und loslassen: POP-Schuss (je länger, desto stärker, durchschlägt)', '↓ + Schuss: FIZZ RUSH (2 FIZZ, unverwundbar)', '↓ + Springen: vom Steg fallen lassen', '↑ + Schuss: nach oben schießen (mit links/rechts schräg)'],
  ru: ['Выстрел', 'Движение', 'Качай рычаг влево-вправо: тряси банку и копи FIZZ', 'Прыжок', 'Ещё раз в воздухе: газированная струя (1 FIZZ)', 'Держи и отпусти: выстрел POP (чем дольше, тем сильнее, пробивает)', '↓ + Выстрел: FIZZ RUSH (2 FIZZ, неуязвимость)', '↓ + Прыжок: спрыгнуть с мостков', '↑ + Выстрел: стрелять вверх (с влево/вправо — по диагонали)'],
  tr: ['Atış', 'Hareket', 'Kolu sağa sola salla: kutuyu çalkala, FIZZ doldur', 'Zıpla', 'Havada bir daha: gazoz jeti (1 FIZZ)', 'Basılı tut ve bırak: POP atışı (ne kadar uzun, o kadar güçlü, deler)', '↓ + Atış: FIZZ RUSH (2 FIZZ, hasar almaz)', '↓ + Zıpla: platformdan aşağı in', '↑ + Atış: yukarı ateş (sağ/sol ile çapraz)'],
  id: ['Tembak', 'Gerak', 'Goyangkan tuas kiri-kanan: kocok kaleng untuk mengisi FIZZ', 'Lompat', 'Sekali lagi di udara: semburan soda (1 FIZZ)', 'Tahan lalu lepas: tembakan POP (makin lama makin kuat, menembus)', '↓ + Tembak: FIZZ RUSH (2 FIZZ, kebal)', '↓ + Lompat: turun dari jembatan', '↑ + Tembak: tembak ke atas (tambah kiri/kanan untuk diagonal)'],
  hi: ['शॉट', 'चलना', 'लीवर को दाएँ-बाएँ हिलाएँ: कैन हिलाकर FIZZ भरें', 'कूदना', 'हवा में फिर से: सोडा जेट (1 FIZZ)', 'दबाकर छोड़ें: POP शॉट (जितना देर, उतना तेज़, आर-पार)', '↓ + शॉट: FIZZ RUSH (2 FIZZ, अजेय)', '↓ + कूदना: पुल से नीचे उतरें', '↑ + शॉट: ऊपर की ओर (दाएँ/बाएँ के साथ तिरछा)'],
  ar: ['إطلاق', 'تحرك', 'هزّ الذراع يمينًا ويسارًا: رجّ العلبة لملء FIZZ', 'قفز', 'مرة أخرى في الهواء: نفثة صودا (FIZZ 1)', 'اضغط مطولًا ثم اترك: طلقة POP (أقوى كلما طال الشحن، تخترق)', '↓ + إطلاق: FIZZ RUSH (FIZZ 2، لا يصاب)', '↓ + قفز: النزول من الممر', '↑ + إطلاق: إطلاق للأعلى (مع اليمين/اليسار بشكل مائل)'],
};
const out = {};
for (const l in W) { out[l] = {}; K.forEach((k, i) => { out[l][k] = W[l][i]; }); }
window.FizzI18n = out;
})();
