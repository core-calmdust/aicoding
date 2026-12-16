/* =====================================================================
   Flick Links (フリックリンクス) on the portal — 3D only (no 2D page), a flick game like carrom / crokinole.
   · Rules, physics, AI: ../board/golf/engine.js (GolfEngine), the holes ../board/golf/holes.js (GolfHoles), the AI thinks in ../board/golf/worker.js.
   · The hole: Table3D.golf.build (atlas/models/golf.js) — hexagonal tiles with heights. The 盤 row picks the course (6).
   · Controls: drag anywhere and pull back like a slingshot — the direction and the strength in one pull; let go to hit.
     The club (ショット = lofted / パター = rolling) and the skills in hand are buttons beside the ball.
   · Modes: 対戦 (AI Lv.1–20 / 二人で対戦: stroke play over 1 / 3 / 9 holes), レート戦 (AI, 3 holes of a random course),
     パズル tab = ステージ (each hole alone against its par, stars) — adapter.dailyHtml / bookSheet as hit & blow.
   · The rule: アイテムあり (capsules on the course give skills) / アイテムなし (adapter.rule; size = 100·rule + holes).
   · The place: the course's own scenery (a sky, the ground, the horizon) instead of the room — a button switches to the table.
   ===================================================================== */
(function () {
  'use strict';
  const L14 = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const TX = {
    ja: { title: 'フリックリンクス', rule: 'ルール', items: 'アイテムあり', pure: 'アイテムなし', holesL: 'ホール数', holesN: '{n}ホール',
      cup_nature: 'ネイチャーカップ', cup_wild: 'ワイルドカップ', cup_town: 'タウンカップ', cup_wonder: 'ワンダーカップ', cup_mystery: 'ミステリーカップ', cup_space: 'スペースカップ', crsB: 'コース', c_haunt: 'ホーンテッドマナー', c_reef: 'ディープリーフ', c_sky: 'スカイアイランド', c_toy: 'おもちゃ箱', c_candy: 'スイーツランド', c_galaxy: 'スターダスト', c_clock: 'クロックタワー', c_crystal: 'クリスタルケイブ', c_giant: '巨人の食卓', c_snow: 'スノーピーク', c_volcano: 'ボルケーノ', c_jungle: 'ジャングルリバー', c_hills: 'グリーンヒルズ', c_links: 'シーサイドリンクス', c_canyon: 'レッドキャニオン', c_city: 'ダウンタウン', c_factory: 'ギアワークス工場', c_moon: 'ルナベース',
      d_haunt: '呪いの紋章でボールが引き返す幽霊屋敷', d_reef: '水の抵抗と泡で浮き上がる海の底', d_sky: '上昇気流で空の島を渡る', d_toy: '回る風車をすり抜けるおもちゃ箱', d_candy: 'ゼリーで弾んでチョコの川を越えるお菓子の国', d_galaxy: '重力の井戸が球を曲げる、宇宙に浮かぶコース', d_clock: '回る歯車に運ばれ、時計の針をくぐる時計塔の中', d_crystal: '加速クリスタルで地底湖を越える水晶の洞窟', d_giant: 'スプーンに乗せてこぼれたコーヒーを飛び越える、巨人のテーブルの上', d_snow: '氷はすべり、深雪は止まる雪山', d_volcano: '溶岩を間欠泉で飛び越える火山', d_jungle: '急流が球を運ぶ密林', d_hills: '池と木立の王道コース', d_links: '海風が吹く砂丘のコース', d_canyon: '段差と谷を越える岩山', d_city: 'ビルの谷間をぬう市街地', d_factory: 'ベルトとバンパーの工場', d_moon: '重力の小さい月面基地',
      s_power: 'パワー', s_spin: 'スピン', s_calm: '無風', s_magnet: 'マグネット', s_ghost: 'ゴースト', s_float: 'フロート', s_guide: '予知',
      sd_power: '1.5倍飛ぶ', sd_spin: '落ちた所でピタッと止まる', sd_calm: '風の影響を受けない', sd_magnet: 'カップが大きくなる', sd_ghost: '木やビルをすり抜ける', sd_float: '水の上をはねて渡る', sd_guide: '転がる先まで見える',
      shot: 'ショット', putt: 'パター', skill: 'スキル', noSkill: 'なし', whole: '全体を見る', near: 'ボールに寄る', scene: 'コースの景色', fx: '画面効果', table: 'テーブル', angle: '視点',
      hole: 'H{n}/{m}', par: 'PAR {p}', yd: '{d}cm', wind: '風 {v}', cur: '水流 {v}', calm: '無風', strokes: '{n}打', total: '合計',
      turn: '{p}の番', think: '{p}がねらっている…', aim: 'ボールを引っぱって狙い、離して打つ', skip: 'タップで早送り', cxl: '離すとキャンセル',
      cup: 'カップイン！', ob: 'OB！ ペナルティ+1', water: '池ポチャ… ペナルティ+1', acid: '酸のプールに… ペナルティ+1', tree: '木に当たった', got: 'スキル「{s}」をゲット！', use: '「{s}」を使う',
      giveUp: '{p}：{n}打でギブアップ', away: '{p}が遠いので先に打つ',
      r_ace: 'ホールインワン！', r_alb: 'アルバトロス！', r_eagle: 'イーグル！', r_birdie: 'バーディー！', r_par: 'パー', r_bogey: 'ボギー', r_double: 'ダブルボギー', r_more: '+{n}',
      card: 'スコアカード', next: '次のホールへ', holeN: 'ホール {n}', even: 'E',
      stages: 'コース', stageSub: '{a}/{b}ホールでパー以下 · ★{s}', stage: 'コース{c}・{n}番ホール', best: 'ベスト {n}打', noBest: '未挑戦', go: 'あそぶ', cont: '続きから', goSub: 'コースを選んでスタート', retry: 'もう一度', nextStage: '次のホール',
      clear: 'クリア！ {n}打（{d}）', fail: '{n}打（{d}）· パー以下で★', star3: '★★★ パーより2打少なく', star2: '★★ パーより1打少なく', star1: '★ パー以内',
      cl_d: 'ドライバー', cl_s: 'アイアン', cl_w: 'ウェッジ', cl_p: 'パター', cd_d: '一番遠くへ。低く飛んでよく転がる（曲がりやすい）', cd_s: 'ふつうの距離。迷ったらこれ', cd_w: '高く上がってすぐ止まる。バンカーから出すならこれ', cd_p: '転がして打つ。グリーンの上で', rotL: '左に回す（Q）', rotR: '右に回す（E）', selT: 'コースをえらぶ', startH: 'スタートホール', rnd: 'おまかせ', play: 'このコースであそぶ', tipGet: 'ボールを当てると手に入る', howT: 'あそびかた', hw: ['引っぱる', '打ちたい方向の反対へ', '引くほど強い', 'ゲージの％が強さ', '離すと打つ', '少ない打数でカップへ', 'ドラッグで回転', '右ドラッグで移動', '画面をなぞると回転', 'クラブとスキルはボールのそばのボタンで'], howM: ['ボールを押して、打ちたい方向と反対へ引っぱる（ほかの所のドラッグで回転、右ドラッグで移動）', '引くほど強く打てる（ゲージの％）', '離すと打つ。ボールのそばのボタンでショット／パター・スキルを選ぶ', 'カップに少ない打数で入れよう'],
      howTt: ['ボールを指で押して、打ちたい方向と反対へ引っぱる（ほかの所をなぞると回転）', '引くほど強く打てる（ゲージの％）', '指を離すと打つ。ボールのそばのボタンでショット／パター・スキルを選ぶ', 'カップに少ない打数で入れよう'],
      never: 'もう表示しない', note: '「{r}」からいつでも見られます', ok: 'OK',
      lv: ['入門：狙いが大きくぶれる', '初級：まっすぐカップを狙う', '中級：風や坂を読む', '上級：最短の道を正確に攻める'], who: ['はじめて', 'ルールを覚えた人', '慣れた人', '強い人'],
      you: 'あなた', p1: 'プレイヤー1', p2: 'プレイヤー2' },
    en: { title: 'Flick Links', rule: 'Rule', items: 'With items', pure: 'No items', holesL: 'Holes', holesN: '{n} holes',
      cup_nature: 'Nature Cup', cup_wild: 'Wild Cup', cup_town: 'Town Cup', cup_wonder: 'Wonder Cup', cup_mystery: 'Mystery Cup', cup_space: 'Space Cup', crsB: 'Course', c_haunt: 'Haunted Manor', c_reef: 'Deep Reef', c_sky: 'Sky Islands', c_toy: 'Toy Box', c_candy: 'Sweets Land', c_galaxy: 'Stardust', c_clock: 'Clock Tower', c_crystal: 'Crystal Cave', c_giant: 'Giant’s Table', c_snow: 'Snow Peak', c_volcano: 'Volcano', c_jungle: 'Jungle River', c_hills: 'Green Hills', c_links: 'Seaside Links', c_canyon: 'Red Canyon', c_city: 'Downtown', c_factory: 'Gearworks Factory', c_moon: 'Lunar Base',
      d_haunt: 'A haunted manor where cursed sigils turn the ball back', d_reef: 'The sea floor: water drags, bubbles lift', d_sky: 'Hop between islands in the sky on updrafts', d_toy: 'Slip past the turning windmills in the toy box', d_candy: 'Bounce on jelly over the chocolate river in the land of sweets', d_galaxy: 'Decks hung in space, where gravity wells bend every shot', d_clock: 'Inside the great clock: gears carry the ball, the hands sweep it aside', d_crystal: 'A cave of crystals: ride the boost crystals over the underground lake', d_giant: 'On a giant’s tea table: stop in a spoon and be flung over the spilt coffee', d_snow: 'Ice slides, deep snow stops', d_volcano: 'Geysers throw you over the lava', d_jungle: 'Rapids carry the ball through the jungle', d_hills: 'The classic: ponds and woods', d_links: 'Dunes in a sea wind', d_canyon: 'Ledges and chasms in red rock', d_city: 'Down the streets between towers', d_factory: 'Belts and bumpers on the shop floor', d_moon: 'A moon base in low gravity',
      s_power: 'Power', s_spin: 'Spin', s_calm: 'Calm', s_magnet: 'Magnet', s_ghost: 'Ghost', s_float: 'Float', s_guide: 'Vision',
      sd_power: 'Goes 1.5× as far', sd_spin: 'Stops dead where it lands', sd_calm: 'No wind on this shot', sd_magnet: 'A bigger cup', sd_ghost: 'Flies through trees and towers', sd_float: 'Skips across water', sd_guide: 'Shows the whole path',
      shot: 'Shot', putt: 'Putter', skill: 'Skill', noSkill: 'None', whole: 'Whole hole', near: 'Back to the ball', scene: 'Course view', fx: 'Screen effects', table: 'Table', angle: 'View',
      hole: 'H{n}/{m}', par: 'PAR {p}', yd: '{d} cm', wind: 'Wind {v}', cur: 'Current {v}', calm: 'Calm', strokes: '{n} shots', total: 'Total',
      turn: 'Turn: {p}', think: '{p} is lining up…', aim: 'Pull the ball back to aim, let go to hit', skip: 'Tap to speed up', cxl: 'Let go to cancel',
      cup: 'In the cup!', ob: 'Out of bounds! Penalty +1', water: 'Splash… Penalty +1', acid: 'Into the acid… Penalty +1', tree: 'Into the trees', got: 'Got the {s} skill!', use: 'Use {s}',
      giveUp: '{p} picks up after {n}', away: '{p} is away and plays first',
      r_ace: 'Hole in one!', r_alb: 'Albatross!', r_eagle: 'Eagle!', r_birdie: 'Birdie!', r_par: 'Par', r_bogey: 'Bogey', r_double: 'Double bogey', r_more: '+{n}',
      card: 'Scorecard', next: 'Next hole', holeN: 'Hole {n}', even: 'E',
      stages: 'Courses', stageSub: 'Par or better on {a}/{b} · ★{s}', stage: 'Course {c} · Hole {n}', best: 'Best {n}', noBest: 'Not played', go: 'Play', cont: 'Continue', goSub: 'Pick a course and tee off', retry: 'Retry', nextStage: 'Next hole',
      clear: 'Clear! {n} shots ({d})', fail: '{n} shots ({d}) · par or better for ★', star3: '★★★ Two under par', star2: '★★ One under par', star1: '★ Par or better',
      cl_d: 'Driver', cl_s: 'Iron', cl_w: 'Wedge', cl_p: 'Putter', cd_d: 'The longest: flies low and runs (and strays more)', cd_s: 'The usual distance — when in doubt', cd_w: 'Flies high and stops dead — the way out of a bunker', cd_p: 'Rolls the ball — for the green', rotL: 'Turn left (Q)', rotR: 'Turn right (E)', selT: 'Choose a course', startH: 'Starting hole', rnd: 'Random', play: 'Play this course', tipGet: 'Hit it with your ball to get it', howT: 'How to play', hw: ['Pull back', 'Away from where you aim', 'Pull further, hit harder', 'The % gauge is the power', 'Let go to hit', 'Hole out in few shots', 'Drag to turn', 'Right-drag to move', 'Slide to turn the view', 'Pick clubs and skills with the buttons by the ball'], howM: ['Press the ball and pull away from where you want to hit (drag elsewhere to turn the view, right-drag to move it)', 'The further you pull, the harder (the % gauge)', 'Let go to hit. The buttons by the ball pick shot / putter and skills', 'Hole out in as few shots as you can'],
      howTt: ['Touch the ball and pull away from where you want to hit (slide elsewhere to turn the view)', 'The further you pull, the harder (the % gauge)', 'Lift your finger to hit. The buttons by the ball pick shot / putter and skills', 'Hole out in as few shots as you can'],
      never: "Don't show again", note: 'You can see this again under "{r}"', ok: 'OK',
      lv: ['Beginner: a shaky aim', 'Novice: aims straight at the cup', 'Intermediate: reads the wind and the slopes', 'Expert: takes the shortest way, precisely'], who: ['First game', 'Knows the rules', 'Regular player', 'Strong player'],
      you: 'You', p1: 'Player 1', p2: 'Player 2' },
  };
  if (window.GOLF_TX) Object.keys(window.GOLF_TX).forEach(l => { TX[l] = Object.assign({}, TX.en, window.GOLF_TX[l]); });
  // the course sheet's two tabs on a phone: コース | オプション (2026-12-11), and the rule's line there (アイテムあり · なし)
  const RULED = {
    ja: ['コースのカプセルを拾うと、スキルが使える（2つまで持てる）', 'アイテムなし。ショットの腕だけで勝負'],
    en: ['Pick up capsules on the course to get skills (hold up to two)', 'No items: your shots alone decide it'],
    zh: ['捡起球场上的胶囊就能获得技能（最多持有2个）', '没有道具，只凭击球技术决胜'],
    'zh-TW': ['撿起球場上的膠囊就能獲得技能（最多持有2個）', '沒有道具，只憑擊球技術決勝'],
    ko: ['코스의 캡슐을 주우면 스킬을 얻는다(2개까지)', '아이템 없이 샷 실력만으로 승부'],
    es: ['Recoge cápsulas en el campo para ganar habilidades (hasta dos)', 'Sin objetos: solo cuentan tus golpes'],
    fr: ['Ramasse les capsules du parcours pour gagner des pouvoirs (deux au plus)', 'Sans objets : seuls tes coups comptent'],
    pt: ['Pegue cápsulas no campo para ganhar habilidades (até duas)', 'Sem itens: só suas tacadas decidem'],
    de: ['Sammle Kapseln auf dem Platz für Fähigkeiten (höchstens zwei)', 'Ohne Items: Nur deine Schläge zählen'],
    ru: ['Собирай капсулы на поле, чтобы получать умения (не больше двух)', 'Без предметов: решают только удары'],
    tr: ['Parkurdaki kapsülleri toplayarak yetenek kazan (en fazla iki)', 'Eşyasız: yalnızca vuruşların belirler'],
    id: ['Ambil kapsul di lapangan untuk mendapat skill (maks. dua)', 'Tanpa item: hanya pukulanmu yang menentukan'],
    hi: ['कोर्स पर कैप्सूल उठाकर स्किल पाओ (अधिकतम दो)', 'बिना आइटम: सिर्फ़ तुम्हारे शॉट तय करेंगे'],
    ar: ['التقط الكبسولات في الملعب لتحصل على مهارات (اثنتان كحد أقصى)', 'بلا أدوات: ضرباتك وحدها تحسم']
  };
  const GTAB_T = { ja: ['コース', 'オプション'], en: ['Course', 'Options'], zh: ['球场', '选项'], 'zh-TW': ['球場', '選項'], ko: ['코스', '옵션'], es: ['Campo', 'Opciones'], fr: ['Parcours', 'Options'], pt: ['Campo', 'Opções'], de: ['Platz', 'Optionen'], ru: ['Поле', 'Опции'], tr: ['Parkur', 'Seçenekler'], id: ['Lapangan', 'Opsi'], hi: ['कोर्स', 'विकल्प'], ar: ['الملعب', 'الخيارات'] };
  const GTAB = (l, i) => (GTAB_T[l] || GTAB_T.en)[i];
  const tx = (lang, k, o) => { const D = TX[lang] || TX.en; let s = D[k] != null ? D[k] : TX.en[k] != null ? TX.en[k] : k; if (o && typeof s === 'string') for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COLOR = '#1f9d2f';
  const COURSES = ['hills', 'links', 'canyon', 'city', 'factory', 'moon', 'snow', 'volcano', 'jungle', 'haunt', 'reef', 'sky', 'toy', 'candy', 'galaxy', 'clock', 'crystal', 'giant'];
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, json: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } } };
  const SKEY = 'aicoding-golf-stages';   // { <hole id>: best strokes }
  const H = () => window.GolfHoles, EN = () => window.GolfEngine;
  const mousey = () => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } };
  const SKL = { power: 'P', spin: 'S', calm: 'W', magnet: 'M', ghost: 'G', float: 'F', guide: 'V' }, SKC = { power: '#ff5a3c', spin: '#3cb4ff', calm: '#3fbf9a', magnet: '#c64bff', ghost: '#8f9ad6', float: '#18b8ea', guide: '#e0a800' }, skl = k => `<i class="skl" style="background:${SKC[k] || '#888'}">${SKL[k] || ''}</i>`;   // (2026-12-08 ユーザー：頭文字で直感的に — the same letter on the capsule, its tip and the skill buttons)
  const SKI = { power: '💥', spin: '🌀', calm: '🍃', magnet: '🧲', ghost: '👻', float: '🫧', guide: '🔮' };

  /* ---------- sounds ---------- */
  const SND = (() => {
    let C = null;
    const ac = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {} try { C = C || window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    const tone = (a, t0, f0, f1, dur, vol, type) => { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02); };
    const noise = (a, t0, dur, vol, f, q, type) => { const n = a.createBufferSource(), b = a.createBuffer(1, Math.max(1, a.sampleRate * dur | 0), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); n.buffer = b; const bp = a.createBiquadFilter(); bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q || 1.5; const g = a.createGain(); g.gain.value = vol; n.connect(bp).connect(g).connect(a.destination); n.start(t0); };
    const at = f => { const a = ac(); if (a) try { f(a, a.currentTime + .005); } catch (e) {} };
    let last = {}; const lim = (k, ms) => { const now = performance.now(); if (now - (last[k] || 0) < ms) return false; last[k] = now; return true; };
    return {
      swing: k => at((a, t) => { noise(a, t, .09, .25 + k * .3, 1800, .8, 'highpass'); tone(a, t + .02, 1300, 700, .05, .08 + k * .08, 'triangle'); }),
      putt: k => at((a, t) => { tone(a, t, 1500, 1100, .04, .06 + k * .06, 'triangle'); noise(a, t, .02, .15, 3200, 2); }),
      land: (v, s) => { if (!lim('land', 60)) return; at((a, t) => { const k = Math.min(1, v / 200); if (s === 'B') noise(a, t, .16, .2 + k * .2, 700, .7); else if ('AMSCKPY'.includes(s)) { tone(a, t, 900 + k * 400, 500, .05, .05 + k * .07, 'triangle'); noise(a, t, .02, .15, 2600, 2); } else noise(a, t, .07, .12 + k * .2, 300, .8, 'lowpass'); }); },
      wall: v => { if (!lim('wall', 50)) return; at((a, t) => { const k = Math.min(1, v / 150); tone(a, t, 380, 220, .07, .05 + k * .09, 'square'); noise(a, t, .03, .12 + k * .2, 1400, 1.5); }); },
      tree: () => at((a, t) => { noise(a, t, .35, .3, 2400, .5); noise(a, t + .05, .25, .18, 900, .6); }),
      splash: () => at((a, t) => { noise(a, t, .5, .38, 900, .5); noise(a, t + .04, .4, .2, 2600, .7); tone(a, t, 300, 90, .25, .05); }),
      cup: () => at((a, t) => { tone(a, t, 900, 650, .07, .1, 'triangle'); tone(a, t + .09, 700, 500, .07, .08, 'triangle'); tone(a, t + .19, 520, 420, .09, .07, 'triangle'); [659.25, 830.6, 987.77, 1318.5].forEach((f, i) => tone(a, t + .35 + i * .08, f, 0, .45, .07, 'triangle')); }),
      lip: () => { if (lim('lip', 200)) at((a, t) => { tone(a, t, 1100, 800, .05, .07, 'triangle'); }); },
      item: () => at((a, t) => { [880, 1174.7, 1568].forEach((f, i) => tone(a, t + i * .06, f, 0, .25, .07, 'sine')); }),
      bump: v => at((a, t) => { const k = Math.min(1, v / 150); tone(a, t, 660, 990, .08, .08 + k * .06, 'square'); }),
      warp: () => at((a, t) => { tone(a, t, 200, 1400, .35, .08, 'sawtooth'); }),
      skill: () => at((a, t) => { tone(a, t, 520, 1040, .18, .07, 'triangle'); }),
      good: () => at((a, t) => [659.25, 987.77].forEach((f, i) => tone(a, t + i * .09, f, 0, .4, .07, 'triangle'))),
      bad: () => at((a, t) => tone(a, t, 220, 160, .3, .09, 'triangle')),
      win: () => at((a, t) => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(a, t + i * .08, f, 0, .45, .07, 'triangle'))),
      click: () => at((a, t) => noise(a, t, .015, .2, 3000, 2)),
    };
  })();

  /* ---------- CSS ---------- */
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const c = document.createElement('style'); c.id = 'gfCss';
    c.textContent = `.hud .gfp{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;font-weight:800;font-size:13px;opacity:.62;white-space:nowrap}.hud .gfp.on{opacity:1;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.15)}.hud .gfp i{width:15px;height:15px;border-radius:50%;display:inline-block;flex:none;box-shadow:inset 0 0 0 1.5px rgba(0,0,0,.3)}.hud .gfp b{font-size:15px}.hud .gfp small{font-weight:700;opacity:.75}.hud .gfp.dn{opacity:.8}.hud .gfp.dn b::after{content:' ✓';color:${COLOR}}
.hud .gfm{display:flex;flex-direction:column;align-items:center;min-width:0;font-weight:800;font-size:13px;line-height:1.25;max-width:46vw;text-align:center}.hud .gfm small{font-size:12px;font-weight:700;opacity:.75;white-space:nowrap}.hud .gfm span{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}@media (max-width:560px){.hud .gfp small,.hud .gfp .nm{display:none}.hud .gfp{padding:4px 8px}.hud .gfm{max-width:calc(100vw - 258px);flex:0 1 auto;overflow:hidden}.hud .gfm span{-webkit-line-clamp:1;white-space:nowrap;display:block;text-overflow:ellipsis;max-width:100%}.hud .gfp{flex:none}}
.gftoast{position:fixed;left:50%;top:calc(78px + var(--sat,env(safe-area-inset-top)));transform:translateX(-50%);z-index:90;width:max-content;max-width:min(92vw,560px);padding:11px 22px;border-radius:22px;background:#fff;color:#1d2133;font-weight:900;font-size:17px;box-shadow:0 0 0 3px ${COLOR},0 10px 26px rgba(0,0,0,.35);pointer-events:none;text-align:center;line-height:1.45;white-space:pre-line;animation:gfin .25s ease-out}.gftoast.bad{color:#a8323a;box-shadow:0 0 0 3px #a8323a,0 10px 26px rgba(0,0,0,.35)}.gftoast.big{font-size:26px;padding:14px 30px}.gftoast.gold{color:#8a5a00;box-shadow:0 0 0 3px #f0b52a,0 10px 26px rgba(0,0,0,.35);background:linear-gradient(#fffaf0,#fff2cc)}@media (max-width:600px),(max-height:500px){.gftoast{top:calc(64px + var(--sat,env(safe-area-inset-top)));max-width:min(84vw,420px);padding:7px 15px;border-radius:16px;font-size:13.5px;line-height:1.4;box-shadow:0 0 0 2px ${COLOR},0 6px 16px rgba(0,0,0,.3)}.gftoast.bad{box-shadow:0 0 0 2px #a8323a,0 6px 16px rgba(0,0,0,.3)}.gftoast.big{font-size:17px;padding:9px 20px}.gftoast.gold{box-shadow:0 0 0 2px #f0b52a,0 6px 16px rgba(0,0,0,.3)}}
@keyframes gfin{from{opacity:0;transform:translate(-50%,-8px) scale(.96)}}
.gfpow{position:fixed;z-index:6;pointer-events:none;padding:4px 10px;border-radius:99px;background:rgba(20,22,34,.82);color:#fff;font-weight:900;font-size:14px;transform:translate(-50%,-150%);white-space:nowrap}
.gfbtns{position:fixed;z-index:30;display:flex;gap:6px;transform:translate(-50%,0);pointer-events:auto}.gfbtns[hidden]{display:none}.gfbtns button{border:0;border-radius:99px;min-height:40px;padding:0 13px;font:inherit;font-weight:900;font-size:14px;cursor:pointer;background:rgba(255,255,255,.95);color:#24304a;box-shadow:0 3px 10px rgba(0,0,0,.25);display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.gfbtns button.on{background:${COLOR};color:#fff}.gfbtns button.sk{padding:0 10px}.gfbtns button.sk em{font-style:normal;font-size:17px}.gfbtns button.sk.on{background:#ff8a1f}.gfbtns{flex-wrap:wrap;justify-content:center;max-width:min(96vw,640px)}.gfclubs{display:inline-flex;border-radius:99px;background:rgba(255,255,255,.95);box-shadow:0 3px 10px rgba(0,0,0,.25);padding:3px;gap:2px}.gfclubs button{box-shadow:none!important;min-height:36px;padding:0 11px;font-size:13.5px;background:transparent}.gfclubs button.on{background:${COLOR}}.gfclubs button.bad:not(.on){color:#b0584a}@media (max-width:560px){.gfclubs button{padding:0 8px;font-size:12.5px}}
.gfside{position:fixed;left:calc(16px + env(safe-area-inset-left));bottom:calc(22px + env(safe-area-inset-bottom));z-index:40;display:flex;gap:10px}.gfside[hidden]{display:none}.gfside button{width:52px;height:52px;border-radius:50%;border:0;background:rgba(255,255,255,.94);color:#2b3044;box-shadow:0 4px 14px rgba(0,0,0,.22);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}.gfside button svg{width:26px;height:26px}.gfside button.on{background:${COLOR};color:#fff}
.gfwind{position:fixed;right:calc(16px + env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom));z-index:39;width:96px;height:96px;border-radius:50%;background:rgba(255,255,255,.94);box-shadow:0 0 0 3px rgba(47,122,209,.25),0 4px 14px rgba(0,0,0,.22);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-weight:900;font-size:16px;color:#24304a;pointer-events:none}.gfwind svg{width:52px;height:52px;transition:transform .4s}@media (max-width:560px){.gfwind{width:62px;height:62px;font-size:11.5px;gap:0;right:calc(8px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom))}.gfwind svg{width:32px;height:32px}.gfwind span[style]{font-size:16px!important}.gfside{left:calc(8px + env(safe-area-inset-left));gap:6px;bottom:calc(22px + env(safe-area-inset-bottom));max-width:calc(100vw - 86px - env(safe-area-inset-left) - env(safe-area-inset-right))}.gfside button{width:min(44px, calc((100vw - 118px) / 5));height:min(44px, calc((100vw - 118px) / 5));flex:none}.gfside button svg{width:22px;height:22px}}
.gftip{position:fixed;z-index:60;transform:translate(-50%,-100%);pointer-events:none;background:#fff;color:#1d2133;border-radius:16px;padding:9px 14px 8px;box-shadow:0 0 0 3px #ff8a1f,0 8px 22px rgba(0,0,0,.3);display:flex;flex-direction:column;align-items:center;gap:2px;max-width:min(78vw,300px);text-align:center;animation:gftip .18s ease-out}.gftip[hidden]{display:none}.skl{display:inline-flex;align-items:center;justify-content:center;width:1.45em;height:1.45em;border-radius:50%;color:#fff;font-style:normal;font-weight:900;font-size:.82em;font-family:"Arial Black",sans-serif;box-shadow:0 0 0 2px #fff,0 1px 3px rgba(0,0,0,.3);margin-inline-end:5px;flex:none;vertical-align:middle}.gftip b{font-size:17px;font-weight:900;display:flex;align-items:center;gap:6px}.gftip b em{font-style:normal;font-size:20px}.gftip span{font-size:15px;font-weight:800;line-height:1.35}.gftip small{font-size:12px;color:#6b7080;font-weight:700}@keyframes gftip{from{opacity:0;margin-top:6px}}
.gfsel .gfcard-c{width:min(860px,100%);padding:16px 16px 14px}.gfsel .gfcard-c h2{color:${COLOR};text-shadow:none;margin:0 0 10px;font-size:22px;text-align:center}.gfcs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}@media (max-width:620px){.gfcs{grid-template-columns:repeat(2,1fr);gap:8px}}.gfcs .gfc{display:flex;flex-direction:column;align-items:stretch;gap:3px;margin:0;padding:6px 6px 9px;border-radius:16px;border:0;background:#f1f4ea;color:#1d2133;box-shadow:inset 0 0 0 2px #e1e6d6;cursor:pointer;font:inherit;text-align:start}.gfcs .gfc img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:11px;background:#cde8c4;display:block}.gfcs .gfc b{font-size:16px;font-weight:900;padding:2px 4px 0}.gfcs .gfc small{font-size:12px;font-weight:700;color:#5d6475;padding:0 4px;line-height:1.3}.gfcs .gfc i{font-style:normal;font-size:12px;font-weight:900;color:${COLOR};padding:0 4px}.gfcs .gfc.on{background:#e4f6e2;box-shadow:inset 0 0 0 3px ${COLOR}}
.gfsh0{display:flex;align-items:center;gap:10px;margin:0 0 10px}.gfsh0 select{flex:1;min-width:0;font:inherit;font-size:16px;font-weight:800;padding:9px 12px;border-radius:12px;border:0;background:#f1f4ea;color:#24304a;box-shadow:inset 0 0 0 2px #e1e6d6}.gfselft{position:sticky;bottom:-14px;margin:12px -16px -14px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(rgba(255,254,248,.85),#fffef8 30%);border-radius:0 0 22px 22px;z-index:2}.gfselft .gfgo{display:block;width:100%;margin:0}.gfsh0>span{font-weight:900;font-size:15px;margin-inline-end:4px}.gfsel .gfsh0 button{margin:0;display:inline-flex;align-items:baseline;gap:3px;padding:7px 12px;border-radius:99px;background:#f1f4ea;color:#24304a;box-shadow:inset 0 0 0 2px #e1e6d6;font-size:15px}.gfsel .gfsh0 button small{font-size:11px;opacity:.7}.gfsel .gfsh0 button.on{background:${COLOR};color:#fff;box-shadow:none}
.gfsel .gfgo{min-width:min(320px,100%)}.gfsel.busy .gfgo{opacity:.55;pointer-events:none;cursor:progress}.gfcs .gfc>div{display:flex;flex-direction:column;gap:3px}.gfcard .gfcups .gfcup,.gfsh .gfcups .gfcup{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;margin:0;min-width:0;padding:8px 3px;border:0;border-radius:14px;background:#f1f4ea;box-shadow:inset 0 0 0 2px #e1e6d6;font:inherit;font-size:11px;cursor:pointer;color:#3a4256;transform:none}.gfcard .gfcups .gfcup.on,.gfsh .gfcups .gfcup.on{background:${COLOR};color:#fff;box-shadow:0 3px 0 #1f7a35}.gfcups .gfcup span{word-break:keep-all;overflow-wrap:anywhere}.gfcups{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:0 0 12px}.gfcup{display:flex;flex-direction:column;align-items:center;gap:2px;margin:0;padding:8px 4px;border:0;border-radius:14px;background:#f1f4ea;box-shadow:inset 0 0 0 2px #e1e6d6;font:inherit;cursor:pointer;color:#3a4256}.gfcup i{font-style:normal;font-size:24px;line-height:1.1}.gfcup span{font-size:11px;font-weight:900;line-height:1.2;text-align:center}.gfcup.on{background:${COLOR};color:#fff;box-shadow:0 3px 0 #1f7a35}@media (max-width:620px){.gfcups{grid-template-columns:repeat(3,1fr)}.gfcs{grid-template-columns:1fr!important}.gfcs .gfc{flex-direction:row!important;align-items:center!important;gap:10px!important;padding:6px!important}.gfcs .gfc img{width:112px!important;flex:none}.gfcs .gfc>div{display:flex;flex-direction:column;gap:2px;min-width:0}}.gfwind[hidden]{display:none}
.gfsel .gfselft{display:flex;flex-direction:column;gap:8px}.gfsel .gfsh0{display:flex;flex-direction:column;align-items:stretch;gap:4px;margin:0;min-width:0}.gfsel .gfsh0>span{font-size:12px;font-weight:900;color:#5d6475;margin:0}.gfhs{display:flex;gap:5px;overflow-x:auto;padding:2px;scrollbar-width:none}.gfhs::-webkit-scrollbar{display:none}
.gfsel .gfsh0 .gfhs button{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;margin:0;width:46px;min-height:44px;padding:4px 0 3px;border:0;border-radius:12px;background:#f1f4ea;color:#24304a;box-shadow:inset 0 0 0 2px #e1e6d6;font:inherit;cursor:pointer}.gfsel .gfsh0 .gfhs button b{font-size:17px;font-weight:900;line-height:1.15}.gfsel .gfsh0 .gfhs button small{font-size:9.5px;font-weight:800;opacity:.75;white-space:nowrap}.gfsel .gfsh0 .gfhs button.rnd{width:auto;padding:4px 9px 3px}.gfsel .gfsh0 .gfhs button.on{background:${COLOR};color:#fff;box-shadow:0 2px 0 #1f7a35}.gfsel .gfsh0 .gfhs button.on small{opacity:.95}
@media (min-width:621px){.gfsel .gfcard-c{font-size:clamp(13px,min(1.3vw,2.05vh),23px);width:min(62em,96vw)!important;padding:1em 1em .9em}.gfsel .gfcard-c h2{font-size:1.45em;margin:0 0 .5em}.gfsel .gfcups{gap:.45em;margin:0 0 .75em}.gfsel .gfcups .gfcup{padding:.5em .2em;border-radius:.9em;font-size:1em}.gfsel .gfcup i{font-size:1.7em}.gfsel .gfcup span{font-size:.74em}.gfsel .gfcs{gap:.65em}.gfsel .gfcs .gfc{padding:.4em .4em .6em;border-radius:1em;gap:.2em}.gfsel .gfcs .gfc img{border-radius:.7em}.gfsel .gfcs .gfc b{font-size:1.08em}.gfsel .gfcs .gfc small,.gfsel .gfcs .gfc i{font-size:.8em}
.gfsel .gfselft{flex-direction:row;align-items:flex-end;gap:1em;margin:.8em -1em -.9em;padding:.8em 1em calc(.8em + env(safe-area-inset-bottom));bottom:-.9em}.gfsel .gfsh0{flex:none;max-width:60%}.gfsel .gfsh0>span{font-size:.74em}.gfhs{gap:.3em}.gfsel .gfsh0 .gfhs button{width:2.75em;min-height:2.9em;border-radius:.75em;padding:.2em 0}.gfsel .gfsh0 .gfhs button b{font-size:1.1em}.gfsel .gfsh0 .gfhs button small{font-size:.58em}.gfsel .gfsh0 .gfhs button.rnd{padding:.2em .6em}.gfsel .gfselft .gfgo{flex:1;width:auto;min-width:0;font-size:1.15em;min-height:2.6em}}
.gftb{display:none}.gfsel .gfsh0[hidden]{display:none!important}.gfopt{display:flex;gap:10px;margin:12px 0 0}.gfq{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:6px;padding:9px 11px 10px;border-radius:16px;background:#f1f4ea;box-shadow:inset 0 0 0 2px #e1e6d6}.gfq>b{font-size:14px;font-weight:900;color:#3a4256}.gfq>small{font-size:12px;font-weight:700;color:#5d6475;line-height:1.4}
.gfseg{display:flex;gap:3px;padding:3px;border-radius:12px;background:#fff;box-shadow:inset 0 0 0 1.5px #e1e6d6}.gfsel .gfseg button{flex:1 1 0;min-width:0;margin:0;padding:8px 4px;border:0;border-radius:9px;background:transparent;font:inherit;font-size:14px;font-weight:900;color:#3a4256;cursor:pointer;line-height:1.2;box-shadow:none;transform:none}.gfsel .gfseg button.on{background:${COLOR};color:#fff;box-shadow:0 2px 0 #1f7a35}
@media (max-width:620px){.gfsel .gftb{display:flex;gap:4px;margin:0 0 10px;padding:4px;border-radius:99px;background:#e9ede0}.gfsel .gftb button{flex:1;margin:0;padding:8px 6px;border:0;border-radius:99px;background:transparent;font:inherit;font-size:15px;font-weight:900;color:#5d6475;cursor:pointer;box-shadow:none;transform:none}.gfsel .gftb button.on{background:#fff;color:${COLOR};box-shadow:0 2px 6px rgba(20,40,20,.16)}
.gfsel.gfo .gfcups,.gfsel.gfo .gfcs{display:none!important}.gfsel:not(.gfo) .gfopt{display:none}.gfopt{flex-direction:column;gap:10px;margin:0;align-content:flex-start}.gfq{flex:none;padding:12px 13px;gap:8px}.gfq>b{font-size:15.5px}.gfq>small{font-size:12.5px}.gfsel .gfseg button{padding:10px 4px;font-size:15px}}
@media (min-width:621px){.gfopt{gap:.65em;margin:.7em 0 0}.gfq{flex-direction:row;align-items:center;gap:.8em;padding:.45em .55em .45em .9em;border-radius:1em}.gfq>b{font-size:.9em;white-space:nowrap}.gfq>small{display:none}.gfseg{flex:1;border-radius:.75em;padding:.2em}.gfsel .gfseg button{font-size:.88em;padding:.45em .2em;border-radius:.6em}}
.gfcard{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;background:rgba(10,14,12,.55);padding:14px}.gfcard-c{position:relative;background:#fffdf4;color:#1d2133;border-radius:22px;box-shadow:0 0 0 4px ${COLOR},0 22px 60px rgba(0,0,0,.5);padding:0 0 16px;width:min(680px,100%);max-height:100%;overflow:auto;animation:gfcIn .35s cubic-bezier(.2,1.3,.4,1)}@keyframes gfcIn{from{transform:translateY(18px) scale(.94);opacity:0}}
.gfcard .hd{flex:none;height:auto;min-height:0;position:relative;display:flex;flex-direction:column;align-items:flex-start;padding:16px 84px 14px 20px;background:linear-gradient(135deg,${COLOR},#1f7a35);color:#fff;border-radius:18px 18px 0 0;overflow:hidden}.gfcard .hd:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 26px,rgba(255,255,255,0) 26px 52px)}.gfcard .hd:after{content:'⛳';position:absolute;right:16px;top:50%;transform:translateY(-50%) rotate(-8deg);font-size:46px;opacity:.9;filter:drop-shadow(0 3px 4px rgba(0,0,0,.3))}[dir=rtl] .gfcard .hd:after{right:auto;left:16px}[dir=rtl] .gfcard .hd{padding:16px 20px 14px 84px}@media (max-width:620px){.gfcard h2{font-size:21px}.gfcard .hd:after{font-size:36px}.gfcard .rs{gap:6px}.gfcard .rc{font-size:13px}}
.gfcard .hd small{flex:none;position:relative;display:block;font-size:12px;font-weight:800;letter-spacing:.14em;opacity:.85;text-transform:uppercase}.gfcard h2{flex:none;position:relative;margin:2px 0 0;font-size:24px;font-weight:900;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.18)}
.gfcard .rs{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;padding:14px 16px 4px}.gfcard .rc{display:flex;align-items:center;gap:8px;padding:7px 14px 7px 8px;border-radius:99px;background:#f2efe2;font-weight:900;font-size:15px;animation:gfcIn .5s .15s both cubic-bezier(.2,1.4,.4,1)}.gfcard .rc i{width:20px;height:20px;border-radius:50%;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18),inset 0 0 0 1.5px rgba(0,0,0,.25)}.gfcard .rc b{font-size:13px;opacity:.6}.gfcard .rc.g{background:linear-gradient(135deg,#ffe27a,#ffb53d);color:#5a3500}.gfcard .rc.g2{background:linear-gradient(135deg,#ff8a5c,#e8325a);color:#fff}.gfcard .rc.o{background:#e3e9f6;color:#3d4a6b}
.gfcard .tw{padding:10px 16px 0;overflow-x:auto}.gfcard table{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;font-size:15px;font-weight:800;text-align:center;border-radius:12px;overflow:hidden;box-shadow:0 0 0 1.5px #d8d1b8}.gfcard th,.gfcard td{padding:8px 4px;border-bottom:1px solid #ebe5cf;border-inline-start:1px solid #f1ecda}.gfcard th{background:#2c6e3a;color:#fff;font-size:13px}.gfcard tr.par td{background:#f6efd6;color:#7a6a3a;font-size:13px}.gfcard td.nm{text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-inline:10px}.gfcard td.cur,.gfcard th.cur{background:#e5f5df}.gfcard th.cur{background:#3d8f4c}.gfcard tr:last-child td{border-bottom:0}
.gfcard .mk{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;line-height:1}.gfcard .mk.bi{border:2px solid #e0453a;border-radius:50%;color:#d0342a}.gfcard .mk.ea{border:2px solid #e0453a;border-radius:50%;color:#d0342a;box-shadow:0 0 0 2px #fff,0 0 0 4px #e0453a}.gfcard .mk.ac{background:#ffcf3a;border-radius:50%;box-shadow:0 0 0 2px #fff,0 0 0 4px #e8a400;color:#5a3500}.gfcard .mk.bo{border:2px solid #3e64b8;border-radius:4px;color:#2f4f99}.gfcard .mk.db{border:2px solid #3e64b8;border-radius:4px;color:#2f4f99;box-shadow:0 0 0 2px #fff,0 0 0 4px #3e64b8}
.gfcard td.tot{font-size:17px;white-space:nowrap;background:#fbf8ec}.gfcard .tp{display:inline-block;margin-inline-start:6px;padding:2px 8px;border-radius:99px;font-size:12px;background:#e9e6da;color:#4a4f60}.gfcard .tp.u{background:#e0453a;color:#fff}.gfcard .tp.o{background:#3e64b8;color:#fff}.gfcard .cr{margin-inline-start:4px}
.gfcard .lg{display:flex;justify-content:center;flex-wrap:wrap;gap:14px;margin:10px 16px 0;font-size:11px;font-weight:700;color:#7a7d88}.gfcard .lg span{display:inline-flex;align-items:center;gap:5px}.gfcard .lg .mk{width:14px;height:14px;font-size:0;border-width:1.5px}.gfcard .lg .mk.ea,.gfcard .lg .mk.db{box-shadow:0 0 0 1.5px #fff,0 0 0 3px currentColor}
.gfcard button{display:block;margin:16px auto 0;border:0;border-radius:99px;padding:12px 38px;background:#ff5d5d;color:#fff;font:inherit;font-size:18px;font-weight:900;box-shadow:0 4px 0 #c23b3b;cursor:pointer}.gfcard button:active{transform:translateY(3px);box-shadow:0 1px 0 #c23b3b}
.gfhow{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;background:rgba(10,12,22,.55);padding:16px}.gfhow-c{background:#fff;color:#1d2133;border-radius:24px;box-shadow:0 0 0 4px ${COLOR},0 18px 50px rgba(0,0,0,.45);padding:22px 22px 18px;width:min(460px,100%);max-height:100%;overflow:auto}.gfhow h2{margin:0 0 14px;font-size:24px;font-weight:900;text-align:center;color:${COLOR}}.gfhow ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.gfhow li{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;background:#f1f9f1;border-radius:16px;padding:8px 6px 10px;min-width:0}.gfhow li svg{width:100%;height:auto;display:block}.gfhow li i{position:absolute;left:8px;top:8px;width:24px;height:24px;border-radius:50%;background:${COLOR};color:#fff;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:14px;font-weight:900}.gfhow li b{font-size:15px;font-weight:900;line-height:1.25;margin-top:4px;text-wrap:balance}.gfhow li span{font-size:12.5px;font-weight:700;color:#5b6272;line-height:1.3;margin-top:3px;text-wrap:balance}.gfhow .ops{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.gfhow .ops span{display:flex;align-items:center;justify-content:center;text-align:center;gap:7px;background:#f3f4f8;border-radius:14px;padding:8px 12px;font-size:13px;font-weight:800;line-height:1.25;min-width:0}.gfhow .ops span.w{grid-column:1/-1}.gfhow .ft{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px 14px;margin-top:14px}.gfhow .ft label,.gfhow .ft .n{margin:0}.gfhow .ops svg{flex:none;width:20px;height:20px}
@keyframes gfh-pull{0%,12%{transform:translateY(0)}55%,80%{transform:translateY(24px)}100%{transform:translateY(0)}}@keyframes gfh-line{0%,12%{transform:scaleY(0)}55%,80%{transform:scaleY(1)}100%{transform:scaleY(0)}}@keyframes gfh-bar{0%,10%{transform:scaleX(.12)}60%,85%{transform:scaleX(1)}100%{transform:scaleX(.12)}}.gfh-f{animation:gfh-pull 2.4s ease-in-out infinite}.gfh-l{transform-origin:60px 44px;animation:gfh-line 2.4s ease-in-out infinite}.gfh-b{transform-origin:22px 0;animation:gfh-bar 2.4s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.gfh-f,.gfh-l,.gfh-b{animation:none}}
.gfhow label{display:flex;align-items:center;gap:8px;margin-top:16px;font-size:14px;font-weight:700}.gfhow .n{margin:6px 0 0;font-size:13px;color:#6b7080;font-weight:600}.gfhow button{display:block;width:100%;margin-top:14px;border:0;border-radius:99px;padding:13px;background:#ff5d5d;color:#fff;font:inherit;font-size:19px;font-weight:900;box-shadow:0 3px 0 #c23b3b;cursor:pointer}
@media (min-width:900px) and (hover:hover){.gfhow-c{width:min(660px,60vw);padding:28px 32px 22px}.gfhow li b{font-size:19px}.gfhow li span{font-size:14px}.gfhow .ops span{font-size:14.5px}.gfcard-c{width:min(820px,70vw)}.gfcard table{font-size:16px}.gfcard h2{font-size:28px}.gfcard .hd{padding:20px 90px 16px 26px}}
/* (2026-12-09 ユーザー「フリックリンクスの『はじき方』の表示が他のゲームと比べて小さめなのでより大きく」: on a computer the card fills most of
   the screen and everything in it scales with the card's width — container units — as カーリングリバーシ's) */
@media (min-width:900px) and (min-height:600px) and (hover:hover){.gfhow{padding:3vh 3vw}.gfhow-c{width:min(1080px,84vw,118vh);padding:clamp(26px,3.2vw,46px) clamp(28px,3.6vw,52px) clamp(22px,2.6vw,38px);border-radius:32px;container-type:inline-size}.gfhow h2{font-size:clamp(28px,4.4cqi,46px);margin-bottom:2.2cqi}.gfhow ol{gap:2cqi}.gfhow li{border-radius:2.4cqi;padding:1.4cqi 1.2cqi 2cqi}.gfhow li i{width:3.6cqi;height:3.6cqi;font-size:2.1cqi;left:1.3cqi;top:1.3cqi}.gfhow li b{font-size:clamp(19px,2.9cqi,30px);margin-top:1cqi}.gfhow li span{font-size:clamp(14px,2.05cqi,21px);margin-top:.7cqi;line-height:1.4}.gfhow .ops{gap:1.4cqi;margin-top:1.6cqi}.gfhow .ops span{font-size:clamp(14.5px,2.05cqi,21px);padding:1.2cqi 1.6cqi;border-radius:1.8cqi;gap:1cqi}.gfhow .ops svg{width:2.6cqi;height:2.6cqi}.gfhow label{font-size:clamp(14px,2cqi,20px);gap:1.2cqi;margin-top:2cqi}.gfhow label input{width:2.2cqi;height:2.2cqi}.gfhow .n{font-size:clamp(13px,1.8cqi,18px)}.gfhow button{margin-top:2.2cqi;padding:1.9cqi;font-size:clamp(19px,3cqi,30px);box-shadow:0 .5cqi 0 #c23b3b}}
#bvPz.hbdy{display:flex!important;flex-direction:column;gap:10px;align-items:stretch}#bvPz.hbdy[hidden]{display:none!important}
.gfstg{display:flex!important;align-items:center;gap:12px;padding:8px 10px!important;text-align:left;width:100%}.gfstg .pic{flex:none;width:76px;height:48px;border-radius:10px;overflow:hidden;background:#cde8c4}.gfstg .pic img{width:100%;height:100%;object-fit:cover;display:block}.gfstg .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.gfstg .tx b{font-size:15px}.gfstg .tx small{font-size:12px;opacity:.75;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gfbar{display:block;height:6px;border-radius:9px;background:#e4eadf;overflow:hidden}.gfbar i{display:block;height:100%;background:linear-gradient(90deg,#9be36b,${COLOR})}
.gfsh{position:fixed;inset:0;z-index:120;background:rgba(14,20,14,.42);display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .2s}.gfsh.on{opacity:1}.gfsh-in{width:min(720px,100vw);max-height:min(92vh,900px);display:flex;flex-direction:column;background:#f8faf3;border-radius:24px 24px 0 0;overflow:hidden;color:#22302a;transform:translateY(30px);transition:transform .22s}.gfsh.on .gfsh-in{transform:none}@media (min-width:820px){.gfsh{align-items:center}.gfsh-in{border-radius:24px}}
.gfsh-h{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 6px;font-size:20px;font-weight:900}.gfsh-x{border:0;background:#e6ecdf;width:38px;height:38px;border-radius:50%;font-size:16px;cursor:pointer}.gfsh-b{overflow:auto;padding:4px 14px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px}
.gfco{flex:none;background:#fff;border-radius:18px;box-shadow:0 2px 0 #dde5d2;overflow:hidden}.gfco-h{display:flex;align-items:center;gap:12px;padding:10px 12px}.gfco-h img{width:96px;height:58px;border-radius:12px;object-fit:cover;flex:none;background:#cde8c4}.gfco-h div{flex:1;min-width:0}.gfco-h b{display:block;font-size:17px}.gfco-h small{display:block;font-size:13px;opacity:.7}.gfco-h .st{font-size:13px;color:#c99a12;font-weight:800}
.gfgrid{display:grid;grid-template-columns:repeat(9,1fr);gap:6px;padding:0 12px 12px}.gfgrid button{border:0;border-radius:12px;background:#eef3e8;padding:7px 0 5px;font:inherit;color:#22302a;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0}.gfgrid button b{font-size:16px}.gfgrid button small{font-size:10.5px;opacity:.7;font-weight:700}.gfgrid button i{font-style:normal;font-size:11px;letter-spacing:.5px;color:#cfc8a6;line-height:1}.gfgrid button.ok{background:#e2f5df}.gfgrid button.ok i{color:#e0a800}.gfgrid button.nx{box-shadow:inset 0 0 0 2px #ff5a5a}
@media (max-width:520px){.gfgrid{grid-template-columns:repeat(5,1fr)}.gfco-h img{width:76px;height:48px}}`;
    document.head.appendChild(c);
  }

  /* ---------- stages (the パズル tab): each hole alone, against its par ---------- */
  const stars = (n, par) => n == null ? 0 : n <= par - 2 ? 3 : n <= par - 1 ? 2 : n <= par ? 1 : 0;
  function stageData() { return ls.json(SKEY) || {}; }
  function stageSum() { const D = stageData(), G = H(); let a = 0, b = 0, s = 0; if (!G) return { a, b: 54, s }; G.courses.forEach(c => c.holes.forEach(id => { b++; const h = G.holes[id]; if (!h) return; const st = stars(D[id], h.par); if (st) a++; s += st; })); return { a, b, s }; }
  function dailyNext() { const D = stageData(), G = H(); if (!G) return null; for (const c of G.courses) for (const id of c.holes) { const h = G.holes[id]; if (h && !stars(D[id], h.par)) return id; } return G.courses[0].holes[0]; }
  const shotImg = c => new URL('img/board-golf-' + c + '.webp?v=5', document.baseURI).href;
  function dailyHtml(lang) {
    css();
    const S = stageSum(), nx = dailyNext(), nxh = H() && nx ? H().holes[nx] : null;
    const ci = nxh ? COURSES.indexOf(nxh.th) : 0, hn = nx ? +nx.split('-')[1] : 1;
    // (2026-12-07 ユーザー：「続きから」を無くしてコンパクトに) one card: the picture of the course you are on, the count; the bar is the table's own, under it
    return `<button type="button" class="mxb gfstg" data-hbbook="1"><span class="pic"><img src="${shotImg(COURSES[Math.max(0, ci)])}" alt=""></span><span class="tx"><b>${esc(tx(lang, 'stages'))}</b><small>${esc(tx(lang, 'stageSub', { a: S.a, b: S.b, s: S.s }))}</small></span></button>`;
  }
  function dailyDone() { return false; }
  // (2026-12-05 ユーザー：ステージセレクトはカテゴリ分類して、スクロールなしで) the courses in cups of three, like a kart racer's
  const CUPDEF = [['nature', '🌿', ['hills', 'links', 'jungle']], ['wild', '🏜️', ['canyon', 'snow', 'volcano']], ['town', '🏙️', ['city', 'factory', 'giant']],
    ['wonder', '🧸', ['toy', 'candy', 'clock']], ['mystery', '🔮', ['haunt', 'reef', 'crystal']], ['space', '🚀', ['moon', 'sky', 'galaxy']]];
  const cupsOf = G => CUPDEF.map(([id, ic, cs]) => ({ id, ic, cs: cs.filter(c => G && G.courses.some(o => o.id === c)) })).filter(c => c.cs.length);
  function bookSheet(lang, go) {
    css(); const old = document.getElementById('gfSh'); if (old) old.remove();
    const D = stageData(), G = H(), nx = dailyNext();
    const sh = document.createElement('div'); sh.className = 'gfsh'; sh.id = 'gfSh'; sh.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const CUPS = cupsOf(G), nxc = nx && G && G.holes[nx] ? G.holes[nx].th : 'hills'; let cup = (CUPS.find(c => c.cs.includes(nxc)) || CUPS[0] || {}).id;
    const paintB = () => { const CP = CUPS.find(c => c.id === cup) || CUPS[0];
    sh.innerHTML = `<div class="gfsh-in" role="dialog"><div class="gfsh-h"><span>⛳ ${esc(tx(lang, 'stages'))}</span><button type="button" class="gfsh-x" data-x="1" aria-label="✕">✕</button></div><div class="gfcups" style="margin:0 14px 10px">${CUPS.map(c => `<button type="button" class="gfcup${c.id === cup ? ' on' : ''}" data-cup="${c.id}"><i>${c.ic}</i><span>${esc(tx(lang, 'cup_' + c.id))}</span></button>`).join('')}</div><div class="gfsh-b">${(CP ? CP.cs.map(id => G.courses.find(o => o.id === id)) : []).map(c => {
      const st = c.holes.reduce((a, id) => a + stars(D[id], (G.holes[id] || {}).par), 0);
      return `<div class="gfco"><div class="gfco-h"><img src="${shotImg(c.id)}" alt=""><div><b>${esc(tx(lang, 'c_' + c.id))}</b><small>${esc(tx(lang, 'd_' + c.id))}</small></div><span class="st">★${st}/${c.holes.length * 3}</span></div><div class="gfgrid">${c.holes.map((id, i) => { const h = G.holes[id] || {}, b = D[id], s = stars(b, h.par); return `<button type="button" data-h="${esc(id)}" class="${s ? 'ok' : ''}${id === nx ? ' nx' : ''}"><b>${i + 1}</b><small>PAR${h.par}</small><i>${'★'.repeat(s)}${'☆'.repeat(3 - s)}</i></button>`; }).join('')}</div></div>`; }).join('')}</div></div>`; };
    paintB();

    document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
    const close = () => { sh.classList.remove('on'); setTimeout(() => sh.remove(), 220); };
    sh.addEventListener('click', e => { const cp = e.target.closest('[data-cup]'); if (cp) { cup = cp.dataset.cup; paintB(); return; } const b = e.target.closest('[data-h]'); if (b) { close(); go(b.dataset.h); return; } if (e.target === sh || e.target.closest('[data-x]')) close(); });
  }

  /* ---------- online: the flick on the wire, the holes of a game ---------- */
  // Online3D's token is { x, ang, v }: x = 10·club (putt 1) + the skill's number (0 none), v = the strength ×100
  const CLW = ['s', 'p', 'd', 'w'];   // (the club on the wire: x = 10·its index + the skill — s 0 · p 1 kept from the first version)
  const toWire = s => ({ x: Math.max(0, CLW.indexOf(s.club)) * 10 + (s.sk ? (window.GolfEngine.SKILLS.indexOf(s.sk) + 1) : 0), ang: s.ang, v: Math.round(s.pow * 10000) / 100 });
  function fromWire(w) { if (!w) return null; const x = Math.round(w.x), k = x % 10, o = { ang: w.ang, pow: Math.max(0, Math.min(1, w.v / 100)), club: CLW[Math.floor(x / 10)] || 's' }; const sk = k ? window.GolfEngine.SKILLS[k - 1] : ''; if (sk) o.sk = sk; return o; }
  // the course and the holes from the game id (both clients): h9 = a whole course, h3 = three holes in a row
  // (c: a room's course, picked by its maker — atlas/online3d.js M.opts.c; else drawn from the game's id)
  function onlineHoles(gid, v, cid) {
    let sd = 0; for (const ch of String(gid || 'x')) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0;
    const G = H(), c = G.courses.find(x => x.id === cid) || G.courses[sd % G.courses.length], all = c.holes;
    if (v === 'h9') return { course: c.id, holes: all.slice() };
    const s0 = (sd >>> 4) % (all.length - 2); return { course: c.id, holes: all.slice(s0, s0 + 3) };
  }

  /* ---------- the card ---------- */
  const RULES = ['items', 'pure'], HOLES = [1, 3, 9];
  const rule = { label: l => tx(l, 'rule'), ownLabel: true, list: RULES, name: (v, l) => tx(l, v),
    sizes: v => HOLES.map(n => (v === 'pure' ? 100 : 0) + n), size0: v => (v === 'pure' ? 100 : 0) + 3, of: z => z >= 100 ? 'pure' : 'items' };
  const sizeName = (z, l) => tx(l, 'holesN', { n: z % 100 });
  const sizeLabel = l => tx(l, 'holesL');
  function levelInfo(n, lang) { const b = n <= 3 ? 0 : n <= 8 ? 1 : n <= 14 ? 2 : 3; return { name: 'Lv.' + n, desc: tx(lang, 'lv')[b], who: tx(lang, 'who')[b] }; }

  /* ===================================================================== the game ===================================================================== */
  function start(ctx) {
    css();
    const T3 = ctx.Table3D, TH = window.THREE, t = ctx.t, E = EN(), G = H(), lang = ctx.lang, MG = T3.golf;
    const L = (k, o) => tx(lang, k, o);
    const stage = ctx.mode === 'puzzle', pvp = ctx.mode === 'pvp', rated = ctx.mode === 'rated';
    // online (2026-12-04, atlas/online3d.js as crokinole): M = the game, me = this device's player (0 = the record's b, who tees off
    // first). The shooter's write carries the flick and the match state after it; the other side plays the flick back, then takes it.
    const M = ctx.mode === 'online' && ctx.online ? ctx.online : null, online = !!M, me = M ? M.me : 0;
    if (online && T3.live) T3.live(true);
    const level = Math.max(1, Math.min(20, +ctx.level || 6));
    let size = +ctx.size || 3, itemsOn = stage ? true : (size < 100), nHoles = stage ? 1 : Math.max(1, size % 100 || 3);   // (let: the course sheet's オプション tab may change them)
    const youFirst = (+ctx.side || 1) === 1;
    // the course: the 盤 row's (rated: a random one); the holes: all nine, or a run of 1 / 3 from a random start
    let course = T3.BOARDS && T3.BOARDS.golf ? T3.BOARDS.golf.get() : 'hills';
    if (!G.courses.some(c => c.id === course)) course = 'hills';
    if (rated) course = COURSES[(Math.random() * COURSES.length) | 0];
    let holeIds;
    const RS = !online && !stage && !rated && ctx.resume && ctx.resume.m && Array.isArray(ctx.resume.m.holes) && ctx.resume.m.holes.every(id => G.holes[id]) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the match at rest before a flick
    if (RS) { holeIds = RS.m.holes.slice(); course = G.courses.some(c => c.id === RS.course) ? RS.course : course; }
    else if (online) { const o = onlineHoles(M.gid, M.v, M.opts && M.opts.c); holeIds = o.holes; course = o.course; }
    else if (stage) { const pid = (window.Atlas3D.golf.pending) || dailyNext(); window.Atlas3D.golf.pending = null; holeIds = [G.holes[pid] ? pid : G.courses[0].holes[0]]; course = G.holes[holeIds[0]].th; }
    else { const all = (G.courses.find(c => c.id === course) || G.courses[0]).holes; if (nHoles >= all.length) holeIds = all.slice(); else { const s0 = (Math.random() * (all.length - nHoles + 1)) | 0; holeIds = all.slice(s0, s0 + nHoles); } }
    const nP = stage ? 1 : 2;
    const human = p => online ? p === me : stage || pvp || p === 0;
    const names = online ? M.names.slice() : stage ? [L('you')] : pvp ? [L('p1'), L('p2')] : [t('p.you'), t('p.ai')];
    let m = RS ? JSON.parse(JSON.stringify(RS.m)) : E.newMatch({ holes: holeIds, n: nP, first: online || youFirst || stage ? 0 : 1, items: online ? !(M.opts && M.opts.i === 'pure') : itemsOn });
    let svM = null;   // what a save keeps
    const svPlayed = () => !!svM && (svM.m.hi > 0 || (svM.m.balls || []).some(b => !b.tee));   // (a flick played: something to keep)   // (online: items on — a room's game: as its maker set it)
    let applied = 0, olT = 0;   // online: flicks of the record played here · the HUD's clock
    let h = null, stopped = false, over = false, busy = false, phase = 'wait', tok = 0, msg = '', club = 's', armed = '', speedUp = 1, hintShot = null;
    const timers = [];
    const later = (f, ms) => { const my = tok; timers.push(setTimeout(() => { if (!stopped && my === tok) f(); }, ms)); };
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };

    /* ---------- the board on the table ---------- */
    const board = new TH.Group();
    let U = null, holeKids = [];
    const ov = new TH.Group();   // the game's own things: balls, items, guides (stay across holes; rebuilt per hole)
    function setHole(id) {
      h = G.holes[id]; E.prep(h);
      const nb = MG.build(h);
      holeKids.forEach(c => { board.remove(c); c.traverse(o => { if (o.geometry && !o.geometry.__shared && o.geometry.userData && o.geometry.userData.own) o.geometry.dispose(); }); });
      holeKids = [...nb.children]; holeKids.forEach(c => board.add(c));
      board.userData = nb.userData; U = board.userData; setTimeout(propsOf, 0); U.water = h._list.some(o => 'WLQUg'.includes(o.c));   // (water, acid, lava, rapids: their surfaces move)
      if (ov.parent !== board) board.add(ov);
      kick(400);
    }
    setHole(RS ? m.holes[m.hi] : holeIds[0]);
    T3.show('golf', board);
    const K = () => U.K;
    const W3 = (x, y, z) => { const [a, b] = U.xz(x, y); return [a, U.wy(z), b]; };
    const fromW = (a, b) => [a / U.K + U.cx, b / U.K + U.cy];

    /* ---------- the course scenery (instead of the room), switched by a button ---------- */
    // (the board pops in from above when shown: the ground follows it to where it rests — set again with every framing)
    const scenAt = () => { if (!scen) return; board.updateMatrixWorld(true); const v = new TH.Vector3(); board.getWorldPosition(v); scen.position.set(v.x, Math.min(v.y, 0) - .3 * U.K, v.z); };   // (2026-12-05 ユーザー：低いタイルがちらつく — a tile as low as the board's foot lay in the very plane of the land: the land a hair lower)
    const SCK = 'atlas-golf-scene';
    let sceneOn = ls.get(SCK) !== '0', scen = null, scenTh = '';
    const FXK = 'atlas-golf-fx', fxPC = (() => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches && Math.min(innerWidth, innerHeight) >= 600; } catch (e) { return false; } })();
    let fxOn = ls.get(FXK) == null ? fxPC : ls.get(FXK) === '1';
    // (2026-12-04 全コース90点に) a landscape is lit as out of doors, whatever room the table stands in and whatever the hour: the room's
    // lamps and fills go dark while it shows, the key light (the one that casts the shadows) becomes the course's sun; all put back after
    const lit0 = new Map(), env0 = { on: false, v: null };
    const SUN = { hills: [0xfff3dc, 1.8], links: [0xfff6e6, 1.65], canyon: [0xffe2b8, 1.8], city: [0xfff2d8, 1.95], factory: [0xf2f6ff, 1.2], moon: [0xffffff, 2.1], snow: [0xfff8ee, 1.6], volcano: [0xffd2a8, 1.6], jungle: [0xfff4dc, 1.7], haunt: [0xc8c0ff, 1.1], reef: [0x9fdcff, 1.2], sky: [0xfffaf0, 1.75], toy: [0xfff4e6, 1.5], candy: [0xfff0e0, 1.75], galaxy: [0xe6ecff, 1.7], clock: [0xffe2b0, 1.7], crystal: [0xd0d8ff, 1.5], giant: [0xfff0d4, 1.9] };
    function outdoor(sc, th) {
      if (!th) { lit0.forEach((v, L) => { L.intensity = v[0]; L.color.copy(v[1]); L.position.copy(v[2]); }); lit0.clear(); if (env0.on) { sc.environment = env0.v; env0.on = false; } return; }
      if (!env0.on) { env0.v = sc.environment; env0.on = true; } sc.environment = null;   // (the room's reflections — a lamp-lit study at dusk — off too)
      const [col, I] = SUN[th] || SUN.hills;
      sc.traverse(L => { if (!L.isLight || (scen && L.parent === scen)) return; let o = L; while (o && o !== board) o = o.parent; if (o === board) return;
        if (!lit0.has(L)) lit0.set(L, [L.intensity, L.color.clone(), L.position.clone()]);
        if (L.isDirectionalLight && L.castShadow) { L.color.set(col).convertSRGBToLinear(); L.intensity = I; const p0 = lit0.get(L)[2], d = p0.length() || 20; L.position.set(-.42, .82, -.38).normalize().multiplyScalar(d); } else L.intensity = 0; });
    }
    // (2026-12-07 ユーザー：ライティングのリッチさ) with the screen effects on, the land is lit harder: a stronger sun and less of the sky's even
    // fill — what the sun reaches goes over what the tone curve shows (it glows), what it does not stays deep (and cool, by the grade)
    // (第4版 ユーザー：暗くなりすぎ・ライトはあまり変わっていない・ゴッドレイ級に分かる違いを) brighter than without, never darker: the sun a
    // little lower and 1.35× as strong, the sky's fill as it was. And the light itself made visible — shafts of sunlight slanting down across
    // the course (sheets of soft stripes along the sun's own direction, added to the picture; trees and steps cut them). Daylight lands only.
    // (第5版 ユーザー：光が強すぎる → どのマップでもリッチに、派手すぎない程度に) half as strong, and on every land that has air to show it (the sea floor most of all; not the Moon or open space)
    const BEAMS = { hills: 1, links: .8, canyon: 1, city: .8, snow: .6, jungle: 1.15, sky: .9, candy: .8, toy: .7, giant: .8, clock: 0, reef: 0,   /* (the clock tower and the sea floor have shafts of their own: golf-scene.js softShafts) */ haunt: .7, crystal: .6, volcano: .6, factory: .7, moon: 0, galaxy: 0 };
    let beams = null, beamTex = null;
    function beamsOff() { const sc = T3._scene && T3._scene(); if (beams) { if (sc) sc.remove(beams); beams.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); beams = null; } }
    function beamsOn(sc, k) {
      beamsOff(); if (!scen) return;
      if (!beamTex) { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'), im = x.createImageData(512, 64), R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7), col = new Float32Array(512);
        for (let n = 0; n < 8; n++) { const cx = R() * 512, w = 5 + R() * 13, a = .5 + R() * .5; for (let i = 0; i < 512; i++) { let d = Math.abs(i - cx); d = Math.min(d, 512 - d); col[i] += a * Math.exp(-d * d / (w * w)); } }
        for (let yy = 0; yy < 64; yy++) { const v = yy / 63, f = Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.15)), 1.4) * (v < .12 ? v / .12 : 1); for (let i = 0; i < 512; i++) { const o = (yy * 512 + i) * 4, a = Math.min(1, Math.max(0, col[i] - .08)) * f; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = a * 255; } }
        x.putImageData(im, 0, 0); beamTex = new TH.CanvasTexture(c); beamTex.wrapS = TH.RepeatWrapping; }
      const B = h._b, S = Math.max((B.x1 - B.x0), (B.y1 - B.y0)) * U.K, d = new TH.Vector3(-.5, .74, -.42).normalize(), hd = new TH.Vector3(d.x, 0, d.z).normalize(), ax = new TH.Vector3(-hd.z, 0, hd.x);
      const [sc0] = SUN[h.th] || SUN.hills, g = new TH.Group(), W = S * 3.4, H = S * 2.6;
      [-.9, -.3, .3, .9].forEach((o, n) => { const p = [], uv = [], u0 = n * .37, b = hd.clone().multiplyScalar(o * S * .8);
        for (const [sx, sy] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { const v = b.clone().addScaledVector(ax, sx * W / 2).addScaledVector(d, sy * H); p.push(v.x, v.y, v.z); uv.push(u0 + (sx + 1) / 2 * 1.2, 1 - sy); }
        const ge = new TH.BufferGeometry(); ge.setAttribute('position', new TH.Float32BufferAttribute(p, 3)); ge.setAttribute('uv', new TH.Float32BufferAttribute(uv, 2));
        const me = new TH.Mesh(ge, new TH.MeshBasicMaterial({ map: beamTex, color: new TH.Color(sc0).convertSRGBToLinear().multiplyScalar(.2 * k), transparent: true, opacity: 1, blending: TH.AdditiveBlending, depthWrite: false, side: TH.DoubleSide, fog: false, toneMapped: false }));
        me.renderOrder = 4; me.frustumCulled = false; g.add(me); });
      g.position.copy(scen.position); g.position.y += .2 * U.K; beams = g; sc.add(g);
    }
    function fxLight() { const k = fxOn && sceneOn, sc = T3._scene && T3._scene(); if (!scen || !sc) { beamsOff(); return; }
      const I = (SUN[h.th] || SUN.hills)[1]; sc.traverse(L => { if (!(L.isDirectionalLight && L.castShadow && lit0.has(L))) return; L.intensity = k ? Math.max(I, Math.min(I * 1.15, 2.4)) : I;
        const d = L.position.length() || 20; if (k) L.position.set(-.5, .74, -.42); else L.position.set(-.42, .82, -.38); L.position.normalize().multiplyScalar(d); });
      if (k && BEAMS[h.th]) beamsOn(sc, BEAMS[h.th]); else beamsOff(); kick(400); }
    function scenery() {
      const sc = T3._scene && T3._scene(); if (!sc || !MG.scenery) return;
      const sk = h.id;   // (the land is flat under the board: rebuilt for a bigger hole)
      if (scen && (scenTh !== sk || !sceneOn)) { sc.remove(scen); sc.fog = null; outdoor(sc, null); scen.traverse(o => { if (o.geometry && o.geometry.userData && !o.geometry.__shared) try { o.geometry.dispose(); } catch (e) {} }); scen = null; }
      const GS = T3.golfScene, hid = h.id;   // (2026-12-12: each land is its own file — fetched the first time its course is played; staged() waits for it, this catches the rest)
      if (sceneOn && !scen && GS && GS.need && GS.has(h.th) && !GS.ready(h.th)) GS.need(h.th).then(() => { if (!stopped && h && h.id === hid && !scen) scenery(); });
      else if (sceneOn && !scen) {
        const B = h._b, ya = holeYaw(), yc = Math.cos(ya), ys = Math.sin(ya); let hw = 0, hd = 0;   // (the course's half width / length as the land is laid out: along the hole)
        h._list.forEach(o => { for (const [dx, dy] of [[-E.S, 0], [E.S, 0], [0, -E.S], [0, E.S]]) { const [lx, lz] = U.xz(o.x + dx, o.y + dy); hw = Math.max(hw, Math.abs(lx * yc + lz * ys)); hd = Math.max(hd, Math.abs(-lx * ys + lz * yc)); } });
        const tiles = h._list.filter(o => !o.s.void).map(o => { const [lx, lz] = U.xz(o.x, o.y); return [lx * yc + lz * ys, -lx * ys + lz * yc]; });   // (the board's own outline, in the land's frame: the land is laid out round it)
        scen = MG.scenery(h.th, U.K, (B.x1 - B.x0) * U.K, (B.y1 - B.y0) * U.K, { hw, hd, tiles, tr: E.S * U.K }); scenTh = sk;
        sc.add(scen); scenAt();
        // (2026-12-04 全コース90点に) the air: a haze into the distance in the sky's own colour (none on the Moon), and each land's light
        const P = MG.THEME[h.th] || MG.THEME.hills, FOG = { hills: [70, 330], links: [60, 300], canyon: [80, 360], city: [95, 380], factory: [40, 170], snow: [70, 330], volcano: [60, 300], jungle: [50, 260], haunt: [40, 240], reef: [4, 70], sky: [90, 360], toy: [80, 300], candy: [80, 340] }[h.th];
        sc.fog = FOG ? (TH.Fog ? new TH.Fog(new TH.Color(P.sky[1]).convertSRGBToLinear(), FOG[0], FOG[1]) : { isFog: true, name: '', color: new TH.Color(P.sky[1]).convertSRGBToLinear(), near: FOG[0], far: FOG[1], clone() { return this; }, toJSON() { return {}; } }) : null;   // (the slim three.js has no Fog class: the renderer only reads these fields)
        const HL = { hills: [0xbfe3ff, 0x5a8a3a, .32], links: [0xd6e6f2, 0x9a8a5a, .3], canyon: [0xffd9b0, 0xb0603a, .34], city: [0xcfe6ff, 0x8a9a7a, .34], factory: [0xcfe0ff, 0x4a4f58, .22], moon: [0x9aa6c8, 0x202024, .12], snow: [0xdcecff, 0xb8c8d8, .34], volcano: [0xffc8a0, 0x402018, .3], jungle: [0xd8f0d0, 0x3a6a2a, .32], haunt: [0x9a8ac8, 0x2a2430, .3], reef: [0x5ab0e0, 0x1a4a6a, .3], sky: [0xe0f0ff, 0xb0c8a0, .36], toy: [0xfff0e0, 0xc8a070, .4], candy: [0xffe0f0, 0xffc8d8, .36], galaxy: [0x8a90ff, 0x2a1a50, .34], clock: [0xffd9a0, 0x3a2412, .3], crystal: [0x9a8aff, 0x1a1a3a, .34], giant: [0xfff2dc, 0x9a6a4a, .4] }[h.th];
        if (HL) scen.add(new TH.HemisphereLight(HL[0], HL[1], HL[2] * 3.2));
        outdoor(sc, h.th);
      }
      // (2026-12-05 ユーザー：アニメーションが止まる — 車・雪・深海でも) the table's still-camera saving (boardPass: the room kept as a picture,
      // only the board drawn again) took the scenery for the room and froze it whenever the view stood still. With a land round the
      // course there is no room to keep: every frame is drawn whole
      if (T3.boSet) T3.boSet(!sceneOn);
      if (T3.fx) T3.fx(fxOn && sceneOn); fxLight();
      if (T3.shadowEvery) T3.shadowEvery(sceneOn ? 3 : 0);   // (2026-12-07 ユーザー：フレームレートが落ちる) the shadow map every third frame
      if (T3.solo) T3.solo(sceneOn, (MG.THEME[h.th] || MG.THEME.hills).sky[1]);
      kick(600);
    }

    /* ---------- balls, items, guides ---------- */
    let balls = [], itemsG = [];
    const gd = new TH.Group(); ov.add(gd);
    const basic = (c, o) => new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false });
    const MAT = { dot: basic(0xffffff, .95), air: basic(0xfff3a8, .95), hint: basic(0xff3d7f, .95), ring: basic(0xffffff, .9), aim: basic(0xffffff, .95), cur: basic(0xffd34d, .9), land: basic(0xffffff, .85) };
    const GEO = { dot: new TH.SphereGeometry(1, 8, 6), ring: new TH.TorusGeometry(1, .07, 6, 40), bar: new TH.BoxGeometry(1, 1, 1), cone: new TH.ConeGeometry(1, 2, 12) };
    GEO.ring.rotateX(Math.PI / 2); GEO.cone.rotateX(Math.PI / 2);
    // phones: the balls drawn a little larger than they are (the play is the same) — a small screen makes them tiny
    const BALLV = (T3.coarse || innerWidth < 700) ? 1.4 : 1.12;
    function makeBalls() {
      balls.forEach(b => ov.remove(b)); balls = [];
      for (let p = 0; p < nP; p++) { const b = MG.ball(stage ? 0 : pvp ? p : p === 0 ? 0 : 1); b.scale.setScalar(K() * BALLV); const sh = T3.contact(E.BR * 1.3, .45); sh.position.y = .02; b.add(sh); b.userData.sh = sh; ov.add(b); balls.push(b); }
    }
    function placeBall(p, x, y, z) { const b = balls[p]; if (!b) return; const w = W3(x, y, z); b.position.set(w[0], w[1], w[2]); }
    function syncBalls() { m.balls.forEach((b, p) => { placeBall(p, b.x, b.y, b.z); balls[p].visible = !b.done; }); kick(200); }
    function makeItems() {
      itemsG.forEach(g => ov.remove(g)); itemsG = [];
      (m.items || []).forEach((it, i) => { if (!it) { itemsG.push(null); return; } const g = MG.item(it[2]); g.scale.setScalar(K()); const w = W3(it[0], it[1], E.ground(h, it[0], it[1])); g.position.set(w[0], w[1], w[2]); ov.add(g); itemsG.push(g); });
      bob();
    }
    let bobRaf = 0;
    // (2026-12-05 ユーザー：回転オブジェクトは常に回転) the windmills turn all the time. tv(): their clock; a flick carries where they stood (shot.mt)
    let tvOff = 0, millLive = true, millBase = 0; const tv = () => performance.now() / 1000 - tvOff;
    function bob() {   // the capsules float and turn while there are any (a gentle frame loop, as the neon boards)
      cancelAnimationFrame(bobRaf); if (stopped) return;
      let last = 0;
      const step = now => { if (stopped) return; bobRaf = requestAnimationFrame(step); const smooth = sceneOn && ((MG.sea && MG.sea()) || (U && U.flag));   // (2026-12-05 ユーザー：60fpsでも良い) the scenery's own motion — cars, sea, the flag — every frame; the rest at 30
        if (!smooth && now - last < 33) return; last = now;
        if (T3.shadowEvery) T3.shadowEvery(!sceneOn ? 0 : phase === 'anim' ? 1 : 3);   // (a ball in the air: its shadow every frame)
        if (document.hidden) return;
        const idle = T3.decoOn && !T3.decoOn() && !document.documentElement.classList.contains('hand-drag');   // (no input for a while: the capsules and the water rest — but what moves in the scenery, the cars, the windmills, keeps moving while it is on the screen: 2026-12-05 ユーザー)
        if (idle && !(MG.sea && MG.sea() && sceneOn) && !(millLive && MG.mill && MG.mill(tv())) && !(U && U.flag && windLv() > 0)) return;
        const s = now / 1000, fl = U && (U.water || (MG.sea && MG.sea() && sceneOn)) && MG.flow && MG.flow(s), any = itemsG.some(g => g && g.visible), wd = windStep(now), ml = millLive && MG.mill && MG.mill(tv()), fw = flagStep(s); if (!fl && !any && !wd && !ml && !fw) return; if (fl || wd || ml || fw) kick(120);
        itemsG.forEach((g, i) => { if (!g) return; g.userData.orb.position.y = 3 + Math.sin(s * 2 + i) * .5; g.userData.orb.rotation.y = s * 1.4 + i; g.userData.ring.rotation.z = s * .8 + i; }); kick(60); };
      bobRaf = requestAnimationFrame(step);
    }
    function clearGuides() { while (gd.children.length) gd.remove(gd.children[0]); kick(80); }
    function dotAt(x, y, z, r, mt) { const m2 = new TH.Mesh(GEO.dot, mt), w = W3(x, y, z); m2.position.set(w[0], w[1] + E.BR * K(), w[2]); m2.scale.setScalar(r * K()); m2.renderOrder = 5; gd.add(m2); return m2; }
    function ringAt(x, y, z, r, mt) { const m2 = new TH.Mesh(GEO.ring, mt), w = W3(x, y, z); m2.position.set(w[0], w[1] + .02 * K(), w[2]); m2.scale.setScalar(r * K()); m2.renderOrder = 5; gd.add(m2); return m2; }
    // the path of a flick: dots every few cm (the flight in yellow), a ring where it first lands; the whole roll with 予知 (guide)
    function drawPath(shot, mt, full) {
      const b = m.balls[m.turn], sim = E.simulate(h, b.x, b.y, shot, { frames: true, items: m.items, nominal: !full, nowind: !full }), F = sim.frames;   // (the guide: no gust, no luck — the real flick has its own; 2026-12-07 ユーザー：風は読み要素 → and no wind either. 予知 (full) shows the true path, wind and all)
      let n = F.length / 3, stopAt = n, firstLand = -1;
      if (!full) {
        if (shot.club !== 'p') { const e = sim.events.find(x => x.k === 'land' || x.k === 'tree' || x.k === 'wall' || x.k === 'splash' || x.k === 'skip' || x.k === 'roof'); stopAt = e ? Math.min(n, Math.ceil(e.t * 60) + 1) : n; firstLand = stopAt - 1; }
        else stopAt = Math.max(2, Math.round(n * .35));   // (a putt: the first third of its line — the green's grain and the speed are read by the player)
      }
      let acc = 0, px = F[0], py = F[1];
      for (let i = 1; i < stopAt; i++) { const x = F[i * 3], y = F[i * 3 + 1], z = F[i * 3 + 2]; acc += Math.hypot(x - px, y - py); px = x; py = y; if (acc >= 3.2) { acc = 0; const zg = E.ground(h, x, y), air = z > zg + .3; dotAt(x, y, z - (air ? 0 : 0), air ? .42 : .34, air ? (mt === MAT.hint ? MAT.hint : MAT.air) : mt); } }
      if (firstLand > 0) { const i = firstLand; ringAt(F[i * 3], F[i * 3 + 1], F[i * 3 + 2], 2.4, MAT.land); }
      if (full) { const i = n - 1; ringAt(F[i * 3], F[i * 3 + 1], F[i * 3 + 2], 2.2, MAT.cur); }
      return sim;
    }
    // the aim arrow: the glowing one of カーリングリバーシ (atlas/games/aimglow.js; 2026-12-09 ユーザー「カーリングで作った矢印を引っ張る系
    // ゲームの矢印全般に」), at the ball's height and drawn over the hills and trees in front; twice the ball as drawn (the course is seen from afar)
    const AIM = window.AtlasAimGlow(TH, { group: gd, at: (x, y) => { const b = m.balls[m.turn], [a, c] = U.xz(x, y); return [a, U.wy(b.z + .2), c]; }, u: () => E.BR * BALLV / .4 * 2, kick, xray: true, dark: .55 });
    function aimArrow(ang, pow) {
      const b = m.balls[m.turn], dx = Math.cos(ang), dy = Math.sin(ang);
      AIM.arrow({ x: b.x + dx * 1.6, y: b.y + dy * 1.6, dx, dy, len: 1.4 + pow * 12, p: pow });
    }
    let pulseRing = null;
    function showGuides(aim) {
      clearGuides(); pulseRing = null;
      if (phase !== 'aim' || !human(m.turn)) return;
      const b = m.balls[m.turn];
      pulseRing = ringAt(b.x, b.y, b.z, 2.2, MAT.cur);
      if (aim) { const shot = { ang: aim.ang, pow: aim.pow, club }; if (armed) shot.sk = armed; drawPath(shot, MAT.dot, armed === 'guide'); aimArrow(aim.ang, aim.pow); }
      else if (hintShot) drawPath(hintShot, MAT.hint, false);
      kick(120);
    }

    /* ---------- the camera ---------- */
    const VK = 'atlas-golf-view';
    let topView = ls.get(VK) === 'top', whole = false, followAt = null, turned = false, panOff = [0, 0], frameMode = 'aim';
    let userYaw = 0, baseYaw = null;
    // the hole's direction: the tee → the cup pointing away from the camera (screen up = world −z); kept near the last angle (no spin round)
    function holeYaw() {
      if (baseYaw != null && baseYaw.h === h.id) return baseYaw.a;
      const t = h._tee || [m.balls[0].x, m.balls[0].y], [ax, az] = U.xz(t[0], t[1]), [bx, bz] = U.xz(h.cup[0], h.cup[1]);
      let a = Math.round(Math.atan2(bx - ax, -(bz - az)) / (Math.PI / 12)) * (Math.PI / 12);
      const cur = camCur ? camCur.yaw - userYaw : 0; a += Math.round((cur - a) / (Math.PI * 2)) * Math.PI * 2;
      baseYaw = { h: h.id, a }; return a;
    }
    function frame(mode, ek) {
      if (!T3.fit || !U) return;
      const how = mode; if (mode === 'pan' || mode === 'turn') mode = phase === 'anim' && followAt ? 'follow' : frameMode; else { if (mode !== 'follow') frameMode = mode; }
      const panning = how === 'pan';
      const pts = [];
      const B = h._b;
      if (mode === 'all' || whole) pts.push([B.x0, B.y0], [B.x1, B.y1]);
      else if (mode === 'follow' && followAt) { pts.push([followAt[0] - 34, followAt[1] - 34], [followAt[0] + 34, followAt[1] + 34]); }
      else {
        const b = m.balls[Math.max(0, m.turn)] || m.balls[0], dx = h.cup[0] - b.x, dy = h.cup[1] - b.y, d = Math.hypot(dx, dy) || 1, ahead = Math.min(d, b.done ? 0 : 60);
        const ax = b.x + dx / d * ahead, ay = b.y + dy / d * ahead, r = 20;
        pts.push([b.x - r * 1.3, b.y - r * 1.3], [b.x + r * 1.3, b.y + r * 1.3], [ax - r, ay - r], [ax + r, ay + r]);
      }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pts.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
      x0 = Math.max(x0, B.x0 - 6); x1 = Math.min(x1, B.x1 + 6); y0 = Math.max(y0, B.y0 - 6); y1 = Math.min(y1, B.y1 + 6);
      // the player's own slide of the view (cm on the board), kept inside the course
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; panOff[0] = Math.max(B.x0 - mx, Math.min(B.x1 - mx, panOff[0])); panOff[1] = Math.max(B.y0 - my, Math.min(B.y1 - my, panOff[1]));
      x0 += panOff[0]; x1 += panOff[0]; y0 += panOff[1]; y1 += panOff[1];
      // (2026-12-04 ユーザー：横長にせず奥へ進む作りに・回転も) every screen looks down the hole: the board is turned so the tee is near and
      // the cup far (the hole's own direction, in 15° steps), plus the player's own turn (the ⟲ ⟳ buttons, a right-drag, Q / E)
      const yaw = holeYaw() + userYaw, c = Math.cos(yaw), sn = Math.sin(yaw);
      const corners = (mode === 'all' || whole) && !panOff[0] && !panOff[1] ? h._list.reduce((a, o) => a.concat([[o.x - E.S, o.y - E.S], [o.x + E.S, o.y - E.S], [o.x - E.S, o.y + E.S], [o.x + E.S, o.y + E.S]]), []) : [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
      let X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9;
      corners.forEach(([x, y]) => { const [lx, lz] = U.xz(x, y), wx = lx * c + lz * sn, wz = -lx * sn + lz * c; X0 = Math.min(X0, wx); X1 = Math.max(X1, wx); Z0 = Math.min(Z0, wz); Z1 = Math.max(Z1, wz); });
      if (!topView) Z1 += (Z1 - Z0) * .22;   // (the near side looms large in perspective: room for the ball and the buttons under it)
      // (2026-12-04 ユーザー：もっとパースを) the angled view looks through a wider lens from closer in; the top view stays flat-ish
      const intro = mode === 'all' && whole && phase !== 'aim' && sceneOn;   // (a hole's first look: low over the land, the course in its landscape)
      const pitch = topView ? 1.32 : intro ? .3 : .74, fov = topView ? 34 : intro ? 44 : 50, im = intro ? 1.45 : 1;
      // (the table's frame takes d as seen from straight above: a tilted view shows the depth shortened by sin(pitch) — framed by that, the aim
      // view really closes in on the ball and the green ahead)
      camGo({ w: (X1 - X0) * 1.04 * im, d: (Z1 - Z0) * 1.04 * im * (topView ? 1 : Math.sin(pitch) * 1.08), y: U.wy(2), cx: (X0 + X1) / 2, cz: (Z0 + Z1) / 2, pitch, fov, yaw }, panning ? ['cx', 'cz'] : how === 'turn' ? ['yaw', 'cx', 'cz', 'w', 'd'] : null);
      scenAt(); setTimeout(scenAt, 1200);
    }
    // the camera glides on a critically damped spring (2026-12-04 ユーザー：全体を見るでガクっとする — the old easing started at full
    // speed): it sets off gently, follows a moving target (the ball in flight) without jerks and settles softly. A pan is followed at once.
    let camCur = null, camTo = null, camV = {}, camRaf = 0, camLast = 0;
    function camGo(tg, snap) {
      camTo = tg;
      if (!camCur) { camCur = Object.assign({}, tg); fitNow(); kick(400); return; }
      if (snap) snap.forEach(k => { camCur[k] = tg[k]; camV[k] = 0; });
      if (!camRaf) { camLast = performance.now(); camRaf = requestAnimationFrame(camStep); }
    }
    // (the land turns with the board — authored as seen from the tee at the hole's own angle, so only the player's turn moves it)
    // (2026-12-04 ユーザー：手前の建物・木で見えないときは半透明に) a prop (tree, building, machine, dome) that stands between the camera
    // and the ball to play — or the cup — is drawn see-through; its box is known in board space, so the test is a few projections
    let props = [], fadeT = 0;
    const fadeMats = new Map();
    function propsOf() {
      props = []; board.updateMatrixWorld(true); const inv = new TH.Matrix4().copy(board.matrixWorld).invert();
      board.traverse(o => { if (!o.userData || !o.userData.prop) return; const bx = new TH.Box3().setFromObject(o); if (bx.isEmpty()) return; bx.applyMatrix4(inv); props.push({ o, bx, faded: false }); });
    }
    function fadeOf(m) { let f = fadeMats.get(m); if (!f) { f = m.clone(); f.transparent = true; f.opacity = .28; f.depthWrite = false; fadeMats.set(m, f); } return f; }
    function setFade(P, on) { if (P.faded === on) return; P.faded = on; if (MG.fadeProp) MG.fadeProp(P.o, on); P.o.traverse(x => { if (!x.isMesh || x.userData.bproxy) return; if (on) { x.userData.mat0 = x.material; x.material = Array.isArray(x.material) ? x.material.map(fadeOf) : fadeOf(x.material); x.castShadow = false; } else if (x.userData.mat0) { x.material = x.userData.mat0; x.castShadow = true; } }); }
    function occlude() {
      if (!T3.project || !props.length || !m || !h || !m.balls) return;
      const tg = []; const b = m.balls[Math.max(0, m.turn)]; if (b && !b.done) tg.push(W3(b.x, b.y, b.z)); tg.push(W3(h.cup[0], h.cup[1], E.ground(h, h.cup[0], h.cup[1])));
      const tp = tg.map(w => T3.project(w[0], w[2], w[1]));
      let ch = false;
      props.forEach(P => { const B = P.bx; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, yb = -1e9;
        for (let k = 0; k < 8; k++) { const q = T3.project(k & 1 ? B.max.x : B.min.x, k & 4 ? B.max.z : B.min.z, k & 2 ? B.max.y : B.min.y); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); if (!(k & 2)) yb = Math.max(yb, q.y); }
        const hit = tp.some(t => t.x > x0 - 6 && t.x < x1 + 6 && t.y > y0 - 6 && t.y < y1 + 4 && yb > t.y + 2);
        if (hit !== P.faded) { setFade(P, hit); ch = true; } });
      if (ch) kick(200);
    }
    function fitNow() { const now = performance.now(); if (now - fadeT > 120) { fadeT = now; setTimeout(occlude, 0); } if (T3.turn) T3.turn(camCur.yaw); if (scen && baseYaw) scen.rotation.y = camCur.yaw - baseYaw.a; const o = Object.assign({}, camCur); delete o.yaw; T3.fit(o); windShow(); placeBtns(); }
    function camStep(now) {
      camRaf = 0; if (stopped || !camTo) return;
      const dt = Math.max(0, Math.min(.05, (now - camLast) / 1000)); camLast = now;   // (never back in time: after a long frame the clock of the frame is behind)
      const w0 = 4.2; let moving = false;
      for (const k in camTo) { const x = camCur[k], v = camV[k] || 0, d = camTo[k] - x, a = w0 * w0 * d - 2 * w0 * v, nv = v + a * dt; camV[k] = nv; camCur[k] = x + nv * dt;
        const sc = k === 'fov' ? 30 : k === 'pitch' || k === 'yaw' ? 1 : Math.max(1, Math.abs(camTo.w)); if (Math.abs(d) / sc > 2e-4 || Math.abs(nv) / sc > 2e-3) moving = true; else { camCur[k] = camTo[k]; camV[k] = 0; } }
      fitNow(); kick(120);
      if (moving) camRaf = requestAnimationFrame(camStep); else scenAt();
    }
    const onResize = () => frame(phase === 'anim' ? 'follow' : 'aim');
    addEventListener('resize', onResize);

    /* ---------- HUD ---------- */
    const SIDE = { ja: 1 };
    void SIDE;
    const toPar = p => { let s = 0, pr = 0; m.card[p].forEach((v, i) => { if (v != null) { s += v; pr += G.holes[m.holes[i]].par; } }); const d = s - pr; return d === 0 ? L('even') : (d > 0 ? '+' : '−') + Math.abs(d); };
    const ballCol = p => MG.BALLC[stage ? 0 : pvp ? p : p === 0 ? 0 : 1];
    function hud() {
      if (stopped || !h) return;
      const pill = p => { const b = m.balls[p]; return `<span class="gfp ${m.turn === p && !over ? 'on' : ''}${b && b.done ? ' dn' : ''}"><i style="background:${ballCol(p)}"></i><span class="nm">${esc(names[p])}</span><b>${esc(toPar(p))}</b><small>${esc(L('strokes', { n: b ? b.st : 0 }))}</small></span>`; };
      const b = m.balls[Math.max(0, m.turn)] || m.balls[0], dist = Math.round(Math.hypot(h.cup[0] - b.x, h.cup[1] - b.y));
      const info = `${L('hole', { n: m.hi + 1, m: m.holes.length })} · ${L('par', { p: h.par })}` + (innerWidth > 560 ? ` · ${L('yd', { d: dist })}` : '');
      const mid = `<span class="gfm"><small>${esc(info)}</small><span class="hm">${esc(msg)}</span></span>`;
      if (online) {   // the opponent left, you right; the flick's clock (server time) beside the side to play
        const tm = !over ? M.toMove() : -1, left = M.left(), ck = q => q === tm ? `<em class="olck${left <= 10000 ? ' low' : ''}">${Math.ceil(left / 1000)}</em>` : '';
        ctx.hud(pill(1 - me) + ck(1 - me) + mid + pill(me) + ck(me)); return;
      }
      ctx.hud(nP === 1 ? mid + pill(0) : pill(1) + mid + pill(0));
    }
    const say = s => { msg = s || ''; hud(); };
    let toastEl = null, toastT = 0;
    function toast(s, kind) { if (toastEl) toastEl.remove(); clearTimeout(toastT); if (!s || stopped) return; toastEl = document.createElement('div'); toastEl.className = 'gftoast' + (kind ? ' ' + kind : ''); toastEl.textContent = s; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, Math.max(1800, s.length * 80)); }
    const powEl = document.createElement('div'); powEl.className = 'gfpow'; powEl.hidden = true; document.body.appendChild(powEl);
    // the wind (a dial at the bottom right)
    const windEl = document.createElement('div'); windEl.className = 'gfwind'; (document.getElementById('bv') || document.body).appendChild(windEl);
    // the wind made visible: pale streaks drifting over the course the way it blows — the stronger the wind, the more of them, the longer and the faster
    let windG = null, windS = [], windH = null, windT = null, windL = 0;
    function windFx() {
      if (windG) { ov.remove(windG); windG.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); windG = null; } windS = [];
      const w = h.wind || [0, 0], v = Math.hypot(w[0], w[1]); if (v < 1 || !U || !U.xz) return;
      const lvl = Math.max(1, Math.round(v / 10)), p0 = U.xz(0, 0), p1 = U.xz(w[0], w[1]), dx = p1[0] - p0[0], dz = p1[1] - p0[1], dl = Math.hypot(dx, dz) || 1, ang = Math.atan2(dz, dx), k = K() / .05 * .36;
      if (!windT) { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.55, 'rgba(255,255,255,.55)'); g.addColorStop(.9, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 32);
        const g2 = x.createLinearGradient(0, 0, 0, 32); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, 256, 32); windT = new TH.CanvasTexture(c); }
      windG = new TH.Group(); ov.add(windG);
      const n = Math.min(16, 3 + lvl * 2);
      for (let i = 0; i < n; i++) {
        const len = (2.6 + lvl * .7 + Math.random() * 2) * k, g = new TH.PlaneGeometry(len, (.16 + Math.random() * .14) * k, 18, 1).rotateX(-Math.PI / 2), a = g.attributes.position, amp = (.1 + Math.random() * .22) * k, ph = Math.random() * 6.28, curl = Math.random() < .3;
        for (let j = 0; j < a.count; j++) { const t = a.getX(j) / len + .5, e = curl ? Math.max(0, t - .55) / .45 : 0; a.setZ(j, a.getZ(j) + Math.sin(t * 4.2 + ph) * amp * (.3 + t * .7) + e * e * amp * 2.4); a.setY(j, Math.sin(t * 3.1 + ph * 1.7) * amp * .35 + e * e * amp * 1.2); }
        const me = new TH.Mesh(g, new TH.MeshBasicMaterial({ map: windT, transparent: true, opacity: 0, depthWrite: false, side: TH.DoubleSide, fog: false, toneMapped: false })); me.rotation.y = -ang; me.renderOrder = 6; me.visible = false; windG.add(me);
        windS.push({ m: me, t: -Math.random() * 3, d: 0, x: 0, z: 0 });
      }
      windG.userData = { dx: dx / dl, dz: dz / dl, sp: (2.2 + lvl * .8) * k, lvl, k, cells: h._list.filter(o => !o.s.void) };
    }
    function windStep(now) {   // → true while there are streaks to move
      if (!windG || !windS.length) return false;
      const dt = Math.min(.1, Math.max(0, (now - windL) / 1000)); windL = now; const D = windG.userData;
      for (const s of windS) { s.t += dt;
        if (s.t < 0) continue;
        if (!s.d) { const c = D.cells[Math.random() * D.cells.length | 0], p = W3(c.x, c.y, E.ground(h, c.x, c.y)); s.d = 1.5 + Math.random() * 1.3; const off = (Math.random() - .5) * 3 * D.k;
          s.x = p[0] - D.dx * D.sp * s.d * .5 - D.dz * off; s.z = p[2] - D.dz * D.sp * s.d * .5 + D.dx * off; s.y = p[1] + (.5 + Math.random() * 1.6) * D.k; s.m.visible = true; }
        if (s.t > s.d) { s.m.visible = false; s.m.material.opacity = 0; s.d = 0; s.t = -(.2 + Math.random() * (3.2 / D.lvl)); continue; }
        s.m.position.set(s.x + D.dx * D.sp * s.t, s.y, s.z + D.dz * D.sp * s.t); s.m.material.opacity = Math.sin(Math.PI * s.t / s.d) * Math.min(.7, .34 + D.lvl * .06); }
      return true;
    }
    // (2026-12-05 ユーザー：風の強さで旗がなびく方向とバタバタする感じ) the flag flies down the wind and flaps the harder it blows
    const windLv = () => { const w = h.wind || [0, 0], v = Math.hypot(w[0], w[1]); return v < 1 ? 0 : Math.max(1, Math.round(v / 10)); };
    function flagStep(t) { if (!U || !U.flag || !MG.flagWave || !U.xz) return false; const w = h.wind || [0, 0], p0 = U.xz(0, 0), p1 = U.xz(w[0], w[1]); return MG.flagWave(U.flag, t, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), windLv()); }
    function windShow() {
      if (windH !== h) { windH = h; windFx(); if (windS.length) bob(); }
      const w = h.wind || [0, 0], v = Math.hypot(w[0], w[1]);
      if (v < 1) { windEl.innerHTML = `<span style="font-size:22px">🍃</span><span>${esc(L('calm'))}</span>`; return; }
      // screen direction: board x / y, as the camera shows it (rolled on wide screens)
      const y = camCur ? camCur.yaw : 0, wx = w[0] * Math.cos(y) + w[1] * Math.sin(y), wz = -w[0] * Math.sin(y) + w[1] * Math.cos(y), a = Math.atan2(wz, wx) * 180 / Math.PI;   // (the board turned by the camera's yaw)
      windEl.innerHTML = `<svg viewBox="0 0 24 24" style="transform:rotate(${a}deg)"><path d="M3 12h14M12 6l6 6-6 6" fill="none" stroke="#2f7ad1" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${esc(L(h.th === 'reef' ? 'cur' : 'wind', { v: Math.max(1, Math.round(v / 10)) }))}</span>`;   // (2026-12-08 ユーザー：海底は水流というてい)
    }

    /* ---------- the buttons beside the ball (club, skills) and the corner buttons ---------- */
    const layer = document.getElementById('bv') || document.body;
    const bb = document.createElement('div'); bb.className = 'gfbtns'; bb.hidden = true; layer.appendChild(bb);
    ['pointerdown', 'pointermove', 'pointerup'].forEach(k => bb.addEventListener(k, e => e.stopPropagation()));
    const CLI = { d: '🏌', s: '⛳', w: '🪶', p: '🎯' };
    // the club the ball's spot calls for (the player can change it): the green → putter, sand → wedge, far → driver, near → wedge
    function clubFor(b) { const here = E.tileAt(h, b.x, b.y), dc = Math.hypot(h.cup[0] - b.x, h.cup[1] - b.y); return here && here.c === 'G' ? 'p' : here && here.c === 'B' ? 'w' : dc > 62 ? 'd' : dc < 24 ? 'w' : 's'; }
    function btnsHtml() {
      const inv = m.inv[m.turn] || [];
      const lie = E.tileAt(h, m.balls[m.turn].x, m.balls[m.turn].y), lk = (E.LIE[lie && lie.c] || {});
      return '<span class="gfclubs">' + ['d', 's', 'w', 'p'].map(c => `<button type="button" data-c="${c}" class="${club === c ? 'on' : ''}${lk[c] && lk[c] < .6 ? ' bad' : ''}" title="${esc(L('cd_' + c))}">${CLI[c]} ${esc(L('cl_' + c))}</button>`).join('') + '</span>'
        + inv.map(k => `<button type="button" class="sk${armed === k ? ' on' : ''}" data-s="${k}" title="${esc(L('s_' + k) + '：' + L('sd_' + k))}">${skl(k)}<em>${SKI[k]}</em>${esc(L('s_' + k))}</button>`).join('');
    }
    function placeBtns() {
      if (phase !== 'aim' || !human(m.turn) || !T3.project) { bb.hidden = true; return; }
      const b = m.balls[m.turn], w = W3(b.x, b.y, b.z), p = T3.project(w[0], w[2], w[1]);
      bb.hidden = false; const r = bb.getBoundingClientRect(), half = r.width / 2 + 8;
      const x = Math.max(half, Math.min(innerWidth - half, p.x)), y = Math.max(80, Math.min(innerHeight - 140, p.y + 30));
      bb.style.left = x + 'px'; bb.style.top = y + 'px';
    }
    function showBtns() { if (phase !== 'aim' || !human(m.turn)) { bb.hidden = true; return; } bb.innerHTML = btnsHtml(); placeBtns(); setTimeout(placeBtns, 400); setTimeout(placeBtns, 1100); }
    bb.addEventListener('click', e => {
      const c = e.target.closest('[data-c]'), s = e.target.closest('[data-s]');
      if (c) { club = c.dataset.c; SND.click(); }
      else if (s) { armed = armed === s.dataset.s ? '' : s.dataset.s; SND.skill(); if (armed) toast(L('use', { s: L('s_' + armed) }) + '\n' + L('sd_' + armed)); }
      else return;
      hintShot = null; bb.innerHTML = btnsHtml(); showGuides(null);
    });
    const side = document.createElement('div'); side.className = 'gfside'; layer.appendChild(side);
    ['pointerdown', 'pointermove', 'pointerup'].forEach(k => side.addEventListener(k, e => e.stopPropagation()));
    const ICO = {
      whole: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path d="M12 8v8M9 15l3 2 3-2"/></svg>',
      view: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><ellipse cx="12" cy="13" rx="9" ry="5.5"/><ellipse cx="12" cy="13" rx="2.6" ry="1.5"/></svg>',
      top: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/></svg>',
      fx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 .3.3 2 .7-2 .7-.3.3-.7 2-.7-2-.3-.3-2-.7 2-.7.3-.3z"/></svg>',
      scene: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M2 18l6-7 4 4 3-3 7 6z"/><circle cx="17" cy="6" r="2.4"/></svg>',
      rl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/></svg>',
      rr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>',
      table: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 9h18l-2 3H5z"/><path d="M6 12v7M18 12v7"/></svg>',
    };
    let crsOn = false;   // (2026-12-05 ユーザー：盤の選択は1つにして、コースはゲームの中で変える) a ⛳ button to change course mid-game
    function sideHtml() {
      return (crsOn ? `<button type="button" data-k="crs" title="${esc(L('crsB'))}" aria-label="${esc(L('crsB'))}"><span style="font-size:22px;line-height:1">⛳</span></button>` : '') + `<button type="button" data-k="whole" class="${whole ? 'on' : ''}" title="${esc(L(whole ? 'near' : 'whole'))}" aria-label="${esc(L(whole ? 'near' : 'whole'))}">${ICO.whole}</button>`
        + `<button type="button" data-k="view" title="${esc(L('angle'))}" aria-label="${esc(L('angle'))}">${topView ? ICO.view : ICO.top}</button>`
        + `<button type="button" data-k="rl" title="${esc(L('rotL'))}" aria-label="${esc(L('rotL'))}">${ICO.rl}</button><button type="button" data-k="rr" title="${esc(L('rotR'))}" aria-label="${esc(L('rotR'))}">${ICO.rr}</button>`;
    }
    side.innerHTML = sideHtml();
    side.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b || stopped) return; SND.click();
      if (b.dataset.k === 'rl' || b.dataset.k === 'rr') { rotate(b.dataset.k === 'rl' ? -1 : 1); return; }
      if (b.dataset.k === 'crs') { if (cardEl || phase !== 'aim' || busy || over) return; tok++; phase = 'wait'; courseSheet(beginHoleFirst); return; }
      if (b.dataset.k === 'whole') { whole = !whole; panOff = [0, 0]; frame('aim'); }
      else if (b.dataset.k === 'view') { topView = !topView; ls.set(VK, topView ? 'top' : 'angle'); frame(phase === 'anim' ? 'follow' : 'aim'); }
      side.innerHTML = sideHtml(); setTimeout(placeBtns, 700);
    });
    // the course's scenery ↔ the room: a switch in the gear's box (2026-12-04 ユーザー：テーブルのONOFFは歯車に)
    function rotate(dir) { userYaw += dir * Math.PI / 6; frame(phase === 'anim' ? 'follow' : frameMode); }
    const keyRot = e => { if (stopped || cardEl || e.ctrlKey || e.metaKey || e.altKey) return; const tg = e.target; if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return; const k = e.key.toLowerCase(); if (k === 'q' || k === 'e') { e.preventDefault(); rotate(k === 'q' ? -1 : 1); } };
    addEventListener('keydown', keyRot);
    const gearOpt = { icon: ICO.scene, label: l => tx(l, 'scene'), on: () => sceneOn, set: v => { sceneOn = !!v; ls.set(SCK, sceneOn ? '1' : '0'); scenery(); } };
    // (2026-12-07 ユーザー：シェーダーの画面効果・オプションでON/OFF、スマホは既定OFF・PCは既定ON) Table3D.fx — only with the scenery on
    const fxOpt = { icon: ICO.fx, label: l => tx(l, 'fx'), on: () => fxOn, set: v => { fxOn = !!v; ls.set(FXK, fxOn ? '1' : '0'); if (T3.fx) T3.fx(fxOn && sceneOn); fxLight(); } };
    window.AtlasGameOpt = [gearOpt, fxOpt];

    /* ---------- the hand: pull back anywhere like a slingshot ---------- */
    const el = ctx.el, prevTouch = el.style.touchAction; el.style.touchAction = 'none';
    let drag = null, aim = null, cardEl = null;
    const canAim = () => !cardEl && !stopped && !over && !busy && phase === 'aim' && human(m.turn);
    const pickCm = e => { const q = T3.pick(e, U.wy(m.balls[m.turn].z)); return q ? fromW(q.x, q.z) : null; };
    const span = () => Math.min(innerWidth, innerHeight) * (mousey() ? .32 : .4);
    // (2026-12-04 ユーザー：ボール以外のドラッグで盤面を動かす) a press on (or near) the ball to play pulls it back; a press anywhere else
    // slides the view (and a tap there names the item under it)
    const ballPx = () => { const b = m.balls[Math.max(0, m.turn)]; if (!b || !T3.project) return null; const w = W3(b.x, b.y, b.z); return T3.project(w[0], w[2], w[1]); };
    const pickPlane = e => { const q = T3.pick(e, U.wy(2)); return q ? fromW(q.x, q.z) : null; };
    let pan = null;
    // (2026-12-04 ユーザー：マウスドラッグで移動するとガクガク揺れる — the point under the finger was re-picked through a camera still moving)
    // the slide is measured once at the press: board cm per screen px along x and y there, then follows the pointer with no feedback
    function slide(e) {
      const at = (dx, dy) => { const q = T3.pick({ clientX: e.clientX + dx, clientY: e.clientY + dy }, U.wy(2)); return q ? fromW(q.x, q.z) : null; };
      const a = at(0, 0), ax = at(24, 0), ay = at(0, 24);
      pan = { id: e.pointerId, sx: e.clientX, sy: e.clientY, a, J: a && ax && ay ? [(ax[0] - a[0]) / 24, (ax[1] - a[1]) / 24, (ay[0] - a[0]) / 24, (ay[1] - a[1]) / 24] : null, p0: panOff.slice(), moved: false };
    }
    function pd(e) {
      if (cardEl || stopped) return;
      if (e.pointerType === 'mouse' && e.button === 2) { slide(e); pan.right = true; try { el.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); return; }
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (phase === 'anim') speedUp = 3;
      const bp = canAim() ? ballPx() : null, near = bp && Math.hypot(e.clientX - bp.x, e.clientY - bp.y) < (mousey() ? 46 : 64);
      if (!near) {   // (2026-12-04 ユーザー：移動より回転を軸に・右ドラッグで移動) a drag off the ball turns the course; the right button slides it
        pan = { id: e.pointerId, sx: e.clientX, sy: e.clientY, rot: true, lx: e.clientX, moved: false };
        try { el.setPointerCapture(e.pointerId); } catch (er) {}
        e.preventDefault(); return;
      }
      const q = pickCm(e); if (!q) return;
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, q0: q }; aim = null; tipHide();
      try { el.setPointerCapture(e.pointerId); } catch (er) {}
      document.documentElement.classList.add('hand-drag'); e.preventDefault();
    }
    function pm(e) {
      if (pan && e.pointerId === pan.id) {
        if (!pan.moved && Math.hypot(e.clientX - pan.sx, e.clientY - pan.sy) > 8) { pan.moved = true; tipHide(); document.documentElement.classList.add('hand-drag'); }
        if (pan.moved && pan.rot) { userYaw += (e.clientX - pan.lx) * .007; pan.lx = e.clientX; frame('turn'); return; }
        if (pan.moved && pan.J) { const dx = e.clientX - pan.sx, dy = e.clientY - pan.sy, J = pan.J; panOff[0] = pan.p0[0] - (J[0] * dx + J[2] * dy); panOff[1] = pan.p0[1] - (J[1] * dx + J[3] * dy); frame('pan'); setTimeout(placeBtns, 0); }
        return;
      }
      if (!drag && e.pointerType === 'mouse') { hoverTip(e); return; }
      if (!drag || e.pointerId !== drag.id) return;
      if (!canAim()) return cancel();
      const q = pickCm(e); if (!q) return;
      const px = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy), dead = mousey() ? 10 : 16;
      // (2026-12-04 ユーザー：一度引いても、ある程度戻せばキャンセルできるように) once pulled out, coming back near the ball (a wider ring than the
      // first dead zone) takes the shot back: letting go there hits nothing
      if (px > dead * 2.5) drag.out = true;
      const back = drag.out ? (mousey() ? 30 : 44) : dead;
      if (px < back) { if (aim) { aim = null; showGuides(null); } if (drag.out) { powEl.hidden = false; powEl.textContent = '✕ ' + L('cxl'); powEl.style.left = e.clientX + 'px'; powEl.style.top = e.clientY + 'px'; } else powEl.hidden = true; return; }
      const dx = drag.q0[0] - q[0], dy = drag.q0[1] - q[1]; if (Math.hypot(dx, dy) < .05) return;
      const pow = Math.max(.01, Math.min(1, (px - dead) / span()));
      aim = { ang: Math.atan2(dy, dx), pow }; hintShot = null;
      powEl.hidden = false; powEl.textContent = Math.round(pow * 100) + '%'; powEl.style.left = e.clientX + 'px'; powEl.style.top = e.clientY + 'px';
      showGuides(aim);
    }
    function pu(e) {
      if (pan && e.pointerId === pan.id) { try { el.releasePointerCapture(pan.id); } catch (er) {} const tap = !pan.moved && !pan.right; pan = null; document.documentElement.classList.remove('hand-drag'); if (tap) tapTip(e); return; }
      if (!drag || e.pointerId !== drag.id) return;
      try { el.releasePointerCapture(drag.id); } catch (er) {}
      drag = null; document.documentElement.classList.remove('hand-drag'); powEl.hidden = true;
      if (aim && aim.pow >= .03 && canAim()) { const a = aim; aim = null; const shot = E.wobble({ ang: a.ang, pow: a.pow, club }, (Math.random() * 1e9) | 0, 0); if (armed) shot.sk = armed; if (!online) shot.mt = tv() % 1e4; shoot(shot); return; }
      aim = null; showGuides(null);
    }
    function cancel() { if (drag) { try { el.releasePointerCapture(drag.id); } catch (er) {} } drag = null; aim = null; powEl.hidden = true; document.documentElement.classList.remove('hand-drag'); }
    el.addEventListener('pointerdown', pd); el.addEventListener('pointermove', pm); el.addEventListener('pointerup', pu); el.addEventListener('pointercancel', pu);
    const wu = e => { if ((drag && e.pointerId === drag.id) || (pan && e.pointerId === pan.id)) pu(e); }, wm = e => { if (((drag && e.pointerId === drag.id) || (pan && e.pointerId === pan.id)) && e.target !== el) pm(e); };
    // the items' names and what they do: hover (mouse) or tap a capsule (2026-12-04 ユーザー：アイテムがわかりにくい)
    const tipEl = document.createElement('div'); tipEl.className = 'gftip'; tipEl.hidden = true; (document.getElementById('bv') || document.body).appendChild(tipEl);   // (2026-12-07 ユーザー：何も表示されない — on the body it lay under the board view (#bv, z 70): inside it now, like the wind dial)
    let tipT = 0, tipI = -1; const tipBox = new TH.Box3(), tipV = new TH.Vector3(), tipV2 = new TH.Vector3();
    function itemAt(x, y) {
      if (!T3.project || !m.items) return -1; let best = -1, bd = mousey() ? 34 : 44;
      // (2026-12-07 ユーザー：マウスを乗せても説明が出ない) the capsule floats well above its tile and is large on a close view: the point tested was
      // 3 cm over the ground with a fixed 34 px reach, which a pointer on the capsule itself missed. Now: the capsule as it is drawn (its own
      // box, wherever it bobs), with the reach of its size on the screen — and its shadow on the ground as before
      let bs = 1e9;
      m.items.forEach((it, i) => { const g = itemsG[i]; if (!it || !g || !g.visible) return;
        const w = W3(it[0], it[1], E.ground(h, it[0], it[1]) + 3), p = T3.project(w[0], w[2], w[1]); let d = Math.hypot(x - p.x, y - p.y), reach = bd;
        try { const bx = tipBox.setFromObject(g), c = bx.getCenter(tipV), r = bx.getSize(tipV2).length() * .32, q = T3.project(c.x, c.z, c.y), q2 = T3.project(c.x, c.z, c.y + r), pr = Math.max(bd, Math.hypot(q2.x - q.x, q2.y - q.y) * 1.25), d2 = Math.hypot(x - q.x, y - q.y);
          if (d2 / pr < d / reach) { d = d2; reach = pr; } } catch (e) {}
        if (d < reach && d / reach < bs) { bs = d / reach; best = i; } });
      return best;
    }
    function tipShow(i) {
      const it = m.items[i]; if (!it) return tipHide(); tipI = i; const k = it[2];
      const w = W3(it[0], it[1], E.ground(h, it[0], it[1]) + 5); let p = T3.project(w[0], w[2], w[1]);
      try { const bx = tipBox.setFromObject(itemsG[i]), c = bx.getCenter(tipV), q = T3.project(c.x, c.z, bx.max.y); if (q && q.y < p.y) p = q; } catch (e) {}   // (over the top of the capsule as drawn)
      tipEl.innerHTML = `<b>${skl(k)}<em>${SKI[k]}</em>${esc(L('s_' + k))}</b><span>${esc(L('sd_' + k))}</span><small>${esc(L('tipGet'))}</small>`;
      tipEl.hidden = false; const r = tipEl.getBoundingClientRect();
      tipEl.style.left = Math.max(r.width / 2 + 8, Math.min(innerWidth - r.width / 2 - 8, p.x)) + 'px'; tipEl.style.top = Math.max(70 + r.height, p.y - 12) + 'px';
    }
    function tipHide() { tipEl.hidden = true; tipI = -1; clearTimeout(tipT); el.style.cursor = ''; }
    function hoverTip(e) { const i = itemAt(e.clientX, e.clientY); if (i < 0) { if (tipI >= 0) tipHide(); el.style.cursor = ''; return; } el.style.cursor = 'help'; if (i !== tipI) tipShow(i); }
    function tapTip(e) { const i = itemAt(e.clientX, e.clientY); if (i < 0) return tipHide(); tipShow(i); clearTimeout(tipT); tipT = setTimeout(tipHide, 3200); }
    addEventListener('pointerup', wu, true); addEventListener('pointermove', wm, true);
    document.documentElement.classList.add('hand-on');
    const nz = e => { if (!(e.target && e.target.closest && e.target.closest('button,a,input,select,label'))) e.preventDefault(); };
    const ts = e => { if (e.touches.length === 1 && (el.contains(e.target) || (e.target.closest && e.target.closest('#gl')))) e.preventDefault(); };
    const NZ = [['dblclick', nz], ['selectstart', nz], ['contextmenu', nz], ['touchstart', ts]];
    NZ.forEach(([k, f]) => document.addEventListener(k, f, { capture: true, passive: false }));

    /* ---------- the AI ---------- */
    let worker = null, wid = 0; const pend = {};
    try { worker = new Worker(new URL('../board/golf/worker.js?v=24', document.baseURI).href); worker.onmessage = e => { const d = e.data || {}, f = pend[d.id]; if (f) { delete pend[d.id]; f(d.shot || null); } }; worker.onerror = () => { worker = null; Object.keys(pend).forEach(k => { const f = pend[k]; delete pend[k]; f(null); }); }; } catch (e) { worker = null; }
    // wet[p]: how many of p's balls went into the water from the spot it plays from now (the AI then plays it safe)
    const wet = [{ k: '', n: 0 }, { k: '', n: 0 }];
    const wetOf = (p, b) => { const w = wet[p], k = h.id + ':' + Math.round(b.x) + ',' + Math.round(b.y); return w.k === k ? w.n : 0; };
    function think(b, lv, inv) {
      const wn = wetOf(Math.max(0, m.turn), b);
      const seed = (Math.random() * 1e9) | 0;
      return new Promise(res => {
        const local = () => setTimeout(() => res(E.think(h, b.x, b.y, lv, seed, inv, wn)), 30);
        if (!worker) return local();
        const id = ++wid; pend[id] = r => r ? res(r) : local();
        worker.postMessage({ id, hid: h.id, x: b.x, y: b.y, lv, seed, inv, wet: wn });
        setTimeout(() => { if (pend[id]) { delete pend[id]; local(); } }, 12000);
      });
    }

    /* ---------- playing a flick back ---------- */
    const effects = [];
    function burst(x, y, z, col, n, up) {   // a puff (sand, splash, dust) or sparks (an item): small spheres fading out
      const mt = new TH.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false, toneMapped: false }), g = new TH.Group(), t0 = performance.now();
      for (let i = 0; i < n; i++) { const s = new TH.Mesh(GEO.dot, mt); const a = Math.random() * 6.28, sp = .5 + Math.random(); s.userData.v = [Math.cos(a) * sp, (up || 1) * (1 + Math.random() * 1.5), Math.sin(a) * sp]; s.scale.setScalar(K() * (.4 + Math.random() * .5)); g.add(s); }
      const w = W3(x, y, z); g.position.set(w[0], w[1], w[2]); ov.add(g); effects.push({ g, mt, t0 });
    }
    function fx(now) { for (let i = effects.length - 1; i >= 0; i--) { const f = effects[i], k = (now - f.t0) / 700; if (k >= 1) { ov.remove(f.g); f.mt.dispose(); effects.splice(i, 1); continue; } f.mt.opacity = .9 * (1 - k); f.g.children.forEach(s => { const v = s.userData.v; s.position.set(v[0] * k * 3 * K() * 3, (v[1] * k - k * k * 2) * K() * 3, v[2] * k * 3 * K() * 3); }); } }
    function playback(sim, p) {
      return new Promise(done => {
        const F = sim.frames, N = F.length / 3, ball = balls[p], t0 = performance.now(); let el2 = 0, last = t0, ev = 0, lastFollow = 0;
        (function step() {
          if (stopped) { millLive = true; return done(); }
          const now = performance.now(); el2 += Math.max(0, now - last) / 1000 * speedUp; last = now;
          const fi = Math.min(N - 1, Math.floor(el2 * 60)), x = F[fi * 3], y = F[fi * 3 + 1], z = F[fi * 3 + 2];
          placeBall(p, x, y, Math.max(z, -8)); if (MG.mill) { if (fi < N - 1) { millLive = false; MG.mill(millBase + fi / 60); tvOff = performance.now() / 1000 - (millBase + fi / 60); } else millLive = true; }
          ball.userData.mesh.rotation.x += .2 * speedUp; ball.userData.sh.visible = z - E.ground(h, x, y) < 6;
          while (ev < sim.events.length && sim.events[ev].t <= el2) {
            const e = sim.events[ev++];
            if (e.k === 'land') { SND.land(e.v, e.s); if (e.s === 'B') burst(x, y, z, 0xf0dcae, 10, 1.2); else if (h.th === 'moon') burst(x, y, z, 0xd8d6d0, 8, .6); }
            else if (e.k === 'wall') SND.wall(e.v); else if (e.k === 'tree') { SND.tree(); burst(x, y, z + 6, 0x4fa83a, 12, .8); }
            else if (e.k === 'splash') { SND.splash(); burst(x, y, z, h.th === 'factory' ? 0x9dff5a : 0xbfe6ff, 16, 2); }
            else if (e.k === 'skip') { SND.land(60, 'W'); burst(x, y, z, 0xbfe6ff, 8, 1.2); }
            else if (e.k === 'lip') SND.lip(); else if (e.k === 'bump') SND.bump(e.v); else if (e.k === 'warp') SND.warp();
            else if (e.k === 'item') { SND.item(); const g = itemsG[e.i]; if (g) { g.visible = false; const it = m.items[e.i]; if (it) burst(it[0], it[1], E.ground(h, it[0], it[1]) + 3, 0xffe36a, 18, 1.5); } }
            else if (e.k === 'spin') SND.skill();
            else if (e.k === 'geyser' || e.k === 'fan' || e.k === 'bubble') { SND.warp(); burst(x, y, z, e.k === 'geyser' ? 0xffb060 : e.k === 'fan' ? 0xffffff : 0xd8f6ff, 14, 1.6); }
            else if (e.k === 'curse') { SND.warp(); burst(x, y, z + 2, 0xb46bff, 16, 1.4); } else if (e.k === 'mill') SND.wall(e.v);
          }
          fx(now);
          if (now - lastFollow > 220) { lastFollow = now; followAt = [x, y]; frame('follow', .05); }
          kick(120);
          if (fi < N - 1 || effects.length) requestAnimationFrame(step); else { millLive = true; done(); }
        })();
      });
    }

    /* ---------- the flow ---------- */
    const resName = (n, par) => n === 1 ? L('r_ace') : n - par <= -3 ? L('r_alb') : n - par === -2 ? L('r_eagle') : n - par === -1 ? L('r_birdie') : n === par ? L('r_par') : n - par === 1 ? L('r_bogey') : n - par === 2 ? L('r_double') : L('r_more', { n: n - par });
    // auth (online): the opponent's flick — its written state ({ m }) or 'local' (not the last flick of the record: resolved here)
    async function shoot(shot, auth) {
      if (over || stopped || busy) return;
      busy = true; phase = 'anim'; bb.hidden = true; clearGuides(); hintShot = null; cancel(); tipHide(); panOff = [0, 0];
      if (online && !auth) shot = fromWire(M.quant(toWire(shot)));   // (the flick as it goes on the wire: both sides play exactly it)
      const p = m.turn, b = m.balls[p], my = tok, sx0 = b.x, sy0 = b.y;
      if (MG.mill && MG.mill(tv())) {   // a hole with windmills
        if (shot.mt == null || online) { delete shot.mt; const P = Math.PI / (E.MILLW || 2.4), w = (P - (tv() % P)) % P;   // (a flick planned or sent without it: it leaves when the sails come round to where its reckoning has them)
          if (w > .03) await new Promise(r => setTimeout(r, w * 1000)); if (stopped) return; tvOff = performance.now() / 1000; }
        millBase = shot.mt || 0; }
      (shot.club === 'p' ? SND.putt : SND.swing)(shot.pow);
      if (shot.sk) toast(SKI[shot.sk] + ' ' + L('s_' + shot.sk));
      const sim = E.simulate(h, b.x, b.y, shot, { frames: true, items: m.items });
      let r = E.apply(m, h, sim, shot.sk || '');
      if (online && !auth) {   // my flick: its result is the game's — written at once, while it plays back here and there
        const i = applied; applied++;
        const nm = r.m, nt = nm.holeOver && !nm.over ? E.startHole(E.nextHole(nm), G.holes[nm.holes[nm.hi + 1]]).turn : Math.max(0, nm.turn);
        const w = nm.over ? E.winner(nm) : null;
        M.send(i, toWire(shot), { m: nm }, nt, nm.over ? { win: w < 0 ? 0 : w + 1, why: 'board' } : null).then(ok => { if (!ok && !stopped) resync(); });
      } else if (auth && auth !== 'local') r = { m: auth.m, info: r.info };
      speedUp = 1; say(human(p) ? L('skip') : '');
      await playback(sim, p); if (stopped || my !== tok) return;
      m = r.m; const info = r.info;
      armed = '';
      // (2026-12-05) a flick that got nowhere (met a step and came back): the AI reckons wider next time, as after a wet one
      if (!info.pen) { const b0 = m.balls[p]; if (b0 && !b0.done && Math.hypot(b0.x - sx0, b0.y - sy0) < 6) { const k = h.id + ':' + Math.round(b0.x) + ',' + Math.round(b0.y); wet[p] = { k, n: (wet[p].n || 0) + 1 }; } }
      if (info.pen) {
        { const b0 = m.balls[p], k = h.id + ':' + Math.round(b0.x) + ',' + Math.round(b0.y); wet[p] = wet[p].k === k ? { k, n: wet[p].n + 1 } : { k, n: 1 }; }
        (info.res === 'water' ? SND.splash : SND.bad)();
        toast(info.res === 'water' ? (h.th === 'factory' ? L('acid') : L('water')) : L('ob'), 'bad');
        // back where it was played from: a little hop
        await new Promise(rs => later(rs, 500)); if (stopped || my !== tok) return;
      } else if (info.holed) {
        SND.cup(); const n = m.card[p][m.hi], d = n - h.par;
        toast(L('cup') + '\n' + names[p] + '：' + resName(n, h.par), d <= -1 ? 'gold big' : 'big');
      } else if (info.gaveUp) { toast(L('giveUp', { p: names[p], n: m.cap }), 'bad'); }
      info.got.forEach((k, i) => later(() => toast(SKI[k] + ' ' + L('got', { s: L('s_' + k) }) + '\n' + L('sd_' + k)), info.holed || info.pen ? 1500 + i * 1400 : 300 + i * 1400));
      syncBalls(); itemsG.forEach((g, i) => { if (g && !m.items[i]) g.visible = false; }); hud();
      busy = false;
      if (m.holeOver) return later(holeEnd, info.holed ? 1800 : 1200);
      later(next, info.holed || info.pen ? 1300 : 650);
    }

    /* ---------- online ---------- */
    const OT = k => window.Online3D ? Online3D.tr(lang, k) : k;
    function pump() {
      if (!online || stopped || over || busy || cardEl) return;
      if (applied < M.n) { if (phase === 'remote' || phase === 'wait') remoteNext(); return; }
      if (M.g.status !== 'play') finishOnline();
    }
    // the written state follows on from mine: the same holes, the same players, scores only growing
    function stateOk(x) {
      try { const n = x && x.m; if (!n || !Array.isArray(n.holes) || n.holes.join() !== m.holes.join() || n.n !== 2 || !Array.isArray(n.card) || !Array.isArray(n.balls) || n.balls.length !== 2) return false;
        return n.card.every((c, q) => Array.isArray(c) && c.every((v, j) => v == null || (Number.isInteger(v) && v > 0 && v <= 10 && (m.card[q][j] == null || m.card[q][j] === v)))) && n.balls.every(b => isFinite(b.x) && isFinite(b.y)); } catch (e) { return false; }
    }
    async function remoteNext() {
      const i = applied, last = i === M.n - 1, w = M.shot(i), pay = last ? M.payload() : null;
      applied++;
      const shot = w && fromWire(w);
      if (!shot || !isFinite(shot.ang) || !(shot.pow >= 0 && shot.pow <= 1) || (pay && !stateOk(pay))) { toast(OT('illegal'), 'bad'); SND.bad(); M.dispute(); return; }
      const b = m.balls[m.turn], my = tok; busy = true; phase = 'anim';
      clearGuides(); drawPath(shot, MAT.dot, false); aimArrow(shot.ang, shot.pow); kick(200);
      await new Promise(r => later(r, 520)); if (stopped || my !== tok) return;
      busy = false; void b; shoot(shot, pay || 'local');
    }
    // the record's state (a resumed game, or a refused write of mine)
    function fromRecord() {
      const pay = M.payload(); applied = M.n;
      if (pay && pay.m) { m = pay.m; if (m.holeOver && !m.over) { m = E.nextHole(m); setHole(m.holes[m.hi]); E.startHole(m, h); } else setHole(m.holes[m.hi]); }
      makeBalls(); makeItems(); syncBalls(); scenery(); windShow(); hud();
    }
    function resync() { tok++; busy = false; cancel(); toast(OT('moveFail'), 'bad'); fromRecord(); later(next, 500); }
    function finishOnline() {
      const R = M.result(); if (over || !R) return;
      tok++; over = true; phase = 'over'; busy = false; bb.hidden = true; clearGuides(); if (ctx.onTurn) ctx.onTurn(-1); clearInterval(olT);
      const why = R.why, reason = why === 'resign' ? (R.mine ? 'youResigned' : 'oppResigned') : why === 'timeout' ? (R.mine ? 'youTimeout' : 'oppTimeout') : why === 'abandon' ? (R.mine ? 'youAbandon' : 'oppAbandon') : why === 'bad' ? 'illegal' : '';
      const ow = m.over ? E.winner(m) : null, own = why === 'board' && m.over ? (ow < 0 ? .5 : ow === me ? 1 : 0) : why === 'board' ? null : undefined;
      const rt = M.finish(own);
      hud(); (R.s === 1 ? SND.win : R.s === 0 ? SND.bad : SND.good)();
      say(t(R.s === 1 ? 'res.win' : R.s === 0 ? 'res.lose' : 'res.draw'));
      if (T3.live) T3.live(false);
      const sc = m.card.map((c, q) => `${names[q]} ${E.total(m, q)} (${toPar(q)})`).join(' − ');
      later(() => ctx.onEnd({ online: true, win: R.s === 1, draw: R.s === .5, level: 0, score: sc, why: reason ? OT(reason) : '', rt, rated: M.rated, opp: M.names[1 - me], side: me }), why === 'board' ? 900 : 350);
    }
    function onTurn() { if (ctx.onTurn) ctx.onTurn(m.turn === 0 ? 0 : 1, { human: human(m.turn), ply: 0 }); }
    async function next() {
      if (over || stopped) return;
      hintShot = null; clearGuides();
      const p = m.turn; if (p < 0) return;
      if (!online && !stage && !rated) svM = { m: JSON.parse(JSON.stringify(m)), course };   // (途中セーブ: at rest, before this flick)
      onTurn(); whole = false; panOff = [0, 0]; side.innerHTML = sideHtml(); setTimeout(occlude, 900);
      const b = m.balls[p], here = E.tileAt(h, b.x, b.y);
      club = clubFor(b); void here;
      frame('aim');
      if (online && applied >= M.n && M.g.status !== 'play') return finishOnline();
      if (human(p)) {
        phase = 'aim'; say(nP > 1 ? L('turn', { p: names[p] }) + ' · ' + L('aim') : L('aim'));
        showGuides(null); showBtns();
        return;
      }
      if (online) { phase = 'remote'; bb.hidden = true; say(L(innerWidth <= 560 ? 'turn' : 'think', { p: names[p] })); return pump(); }
      phase = 'ai'; bb.hidden = true; say(L(innerWidth <= 560 ? 'turn' : 'think', { p: names[p] }));
      const my = tok, t0 = performance.now();
      const shot = await think(b, level, m.inv[p]);
      if (stopped || my !== tok) return;
      const real = E.perform(shot || { ang: Math.atan2(h.cup[1] - b.y, h.cup[0] - b.x), pow: .5, club: 's' }, level, (Math.random() * 1e9) | 0);
      if (shot && shot.sk) real.sk = shot.sk;
      // the AI's aim, shown a moment
      phase = 'aim'; const keep = human; void keep;
      clearGuides(); drawPath(Object.assign({}, shot || real), MAT.dot, false); aimArrow(real.ang, real.pow); kick(200);
      await new Promise(r => later(r, Math.max(450, 1100 - (performance.now() - t0)))); if (stopped || my !== tok) return;
      phase = 'ai'; shoot(real);
    }
    // the scorecard between holes (and at the end)
    function scoreCard(final, done) {
      const d = document.createElement('div'); d.className = 'gfcard'; d.dir = lang === 'ar' ? 'rtl' : 'ltr';
      const pars = m.holes.map(id => G.holes[id].par), tp = pars.reduce((a, v) => a + v, 0);
      // (2026-12-04 ユーザー：スコアカードをもっとグラフィカルに) a real card's marks: birdie ○, eagle ◎, bogey □, double ▣; the hole just played
      // read out per player, the to-par in red (under) / blue (over), a crown on the leader
      const mk = (v, par) => { const df = v - par; return v === 1 ? 'ac' : df <= -2 ? 'ea' : df === -1 ? 'bi' : df === 1 ? 'bo' : df >= 2 ? 'db' : ''; };
      const cell = (v, par, cur) => { const c = cur ? ' class="cur"' : ''; if (v == null) return `<td${c}><span style="opacity:.3">·</span></td>`; return `<td${c}><span class="mk ${mk(v, par)}">${v}</span></td>`; };
      const dOf = p => { let sc = 0, pr = 0; m.card[p].forEach((v, i) => { if (v != null) { sc += v; pr += pars[i]; } }); return sc - pr; };
      const best = Math.min(...m.card.map((c, p) => dOf(p))), lead = m.card.length > 1 && m.card.filter((c, p) => dOf(p) === best).length === 1;
      const res = (v, par) => { const df = v - par; return v === 1 ? ['r_ace', 'g2'] : df <= -3 ? ['r_alb', 'g2'] : df === -2 ? ['r_eagle', 'g2'] : df === -1 ? ['r_birdie', 'g'] : df === 0 ? ['r_par', ''] : df === 1 ? ['r_bogey', 'o'] : df === 2 ? ['r_double', 'o'] : ['r_more', 'o']; };
      const hi = m.hi, ph = pars[hi];
      const chips = m.card.map((c, p) => { const v = c[hi]; if (v == null) return ''; const [k, cl] = res(v, ph); return `<div class="rc ${cl}"><i style="background:${ballCol(p)}"></i>${esc(names[p])} <b>${v}</b> ${esc(L(k).replace('{n}', v - ph))}</div>`; }).join('');
      const legend = [['bi', 'r_birdie'], ['ea', 'r_eagle'], ['bo', 'r_bogey'], ['db', 'r_double']].map(([c, k]) => `<span><i class="mk ${c}" style="color:${c === 'bo' || c === 'db' ? '#3e64b8' : '#e0453a'}"></i>${esc(L(k).replace(/[！!]$/, ''))}</span>`).join('');
      d.innerHTML = `<div class="gfcard-c" role="dialog"><div class="hd"><small>${esc(L('card'))} · H${hi + 1}/${m.holes.length}</small><h2>${esc(L('c_' + h.th))}</h2></div>`
        + `<div class="rs">${chips}</div><div class="tw"><table style="min-width:${m.holes.length * 30 + 190}px"><colgroup><col style="width:${m.holes.length > 3 ? 24 : 30}%"><col span="${m.holes.length}"><col style="width:${m.holes.length > 3 ? 20 : 24}%"></colgroup><tr><th></th>${m.holes.map((id, i) => `<th${i === hi ? ' class="cur"' : ''}>${i + 1}</th>`).join('')}<th>${esc(L('total'))}</th></tr>`
        + `<tr class="par"><td class="nm">PAR</td>${pars.map((v, i) => `<td${i === hi ? ' class="cur"' : ''}>${v}</td>`).join('')}<td class="tot">${tp}</td></tr>`
        + m.card.map((c, p) => { const dd = dOf(p); return `<tr><td class="nm"><i style="display:inline-block;width:13px;height:13px;border-radius:50%;background:${ballCol(p)};box-shadow:inset 0 -2px 0 rgba(0,0,0,.18),inset 0 0 0 1.5px rgba(0,0,0,.3);margin-inline-end:6px;vertical-align:-1px"></i>${esc(names[p])}</td>${pars.map((v, i) => cell(c[i], v, i === hi)).join('')}<td class="tot">${E.total(m, p)}<span class="tp ${dd < 0 ? 'u' : dd > 0 ? 'o' : ''}">${esc(toPar(p))}</span>${lead && dd === best ? '<span class="cr">👑</span>' : ''}</td></tr>`; }).join('')
        + `</table></div><div class="lg">${legend}</div><button type="button">${esc(final ? 'OK' : L('next'))} ▶</button></div>`;
      ['pointerdown', 'pointermove', 'pointerup'].forEach(k => d.addEventListener(k, e => e.stopPropagation()));
      const close = () => { d.remove(); cardEl = null; done(); };
      d.querySelector('button').onclick = close;
      document.body.appendChild(d); cardEl = d;
      if (online) later(() => { if (d.parentNode) close(); }, final ? 2500 : 4000);   // (online: the other side is waiting — the card closes itself)
    }
    function holeEnd() {
      if (stage) return finishStage();
      if (m.over) { scoreCard(true, online ? () => { phase = 'wait'; pump(); } : finish); if (!online) SND.win(); return; }
      scoreCard(false, () => { m = E.nextHole(m); beginHole(); });
    }
    /* ---------- (2026-12-08 ユーザー：コース選びなどでデータのロードを挟む際に、ロード中のバーと進捗がわかるように) ----------
       a hole is built in steps with the loading bar (atlas/progress.js) over it: the hole (a), its land (b), then the shaders compiled
       and the pictures uploaded (Table3D.warm). The picture on screen is held meanwhile (Table3D.hold): no half-built course shows,
       and the page answers between the steps. A later build takes an earlier one's place (a course tapped while another builds). */
    let bTok = 0, building = null;
    const breath = () => new Promise(r => { let ok = false; const f = () => { if (!ok) { ok = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 160); });   // (a frame for the bar; never stuck on a hidden page)
    function staged(a, b, at) {
      const my = ++bTok, P = window.AtlasProgress, bar = P ? P.start(Object.assign({ delay: 0 }, typeof at === 'function' ? { at } : at || {})) : null;
      const pa = bar && bar.part(.32), pb = bar && bar.part(.26), pw = bar && bar.part(.42);
      const still = () => my === bTok && !stopped;
      if (T3.hold) T3.hold(true);
      const run = (async () => {
        try {
          if (bar) await breath(); if (!still()) return false;
          try { a(); } catch (e) { console.warn(e); } if (pa) pa.set(1); await breath(); if (!still()) return false;
          { const GS = T3.golfScene; if (sceneOn && h && GS && GS.need) { await GS.need(h.th); if (!still()) return false; } }   // (the course's land, its own file)
          try { b(); } catch (e) { console.warn(e); } if (pb) pb.set(1); await breath(); if (!still()) return false;
          if (T3.warm) await T3.warm(f => { if (pw && still()) pw.set(f); });
          return still();
        } finally {
          if (my === bTok || stopped) { if (T3.hold) T3.hold(false); if (bar) bar.done(); if (my === bTok) building = null; }
        }
      })();
      building = run; return run;
    }
    const stageAt = () => { const r = el.getBoundingClientRect(); return r.width ? r : null; };
    function beginHole() {
      staged(() => { setHole(m.holes[m.hi]); E.startHole(m, h); userYaw = 0; makeBalls(); makeItems(); syncBalls(); }, () => { scenery(); windShow(); hud(); }, stageAt).then(ok => {
      if (!ok) return;
      hud(); whole = true; frame('all', .06);
      toast(`${L('holeN', { n: m.hi + 1 })} · PAR ${h.par}` + (nP > 1 ? '\n' + names[m.turn] : ''));
      later(() => { whole = false; next(); }, sceneOn ? 2600 : 1700);
      });
    }
    function finish() {
      if (over) return; over = true; phase = 'over'; bb.hidden = true; clearGuides(); if (ctx.onTurn) ctx.onTurn(-1);
      const w = E.winner(m), sc = m.card.map((c, p) => `${names[p]} ${E.total(m, p)} (${toPar(p)})`).join(' − ');
      if (pvp) { later(() => ctx.onEnd({ win: false, draw: w < 0, level, score: sc, pvp: true, winnerText: w < 0 ? t('res.draw') : names[w] }), 300); return; }
      say(w === 0 ? t('res.win') : w < 0 ? t('res.draw') : t('res.lose'));
      later(() => ctx.onEnd({ win: w === 0, draw: w < 0, level, score: sc }), 300);
    }
    function finishStage() {
      over = true; phase = 'over'; bb.hidden = true; clearGuides(); if (ctx.onTurn) ctx.onTurn(-1);
      const n = m.card[0][0], s = stars(n, h.par), D = stageData(), id = h.id;
      if (D[id] == null || n < D[id]) { D[id] = n; ls.set(SKEY, JSON.stringify(D)); }
      const d = n - h.par, dn = d === 0 ? 'E' : (d > 0 ? '+' : '−') + Math.abs(d);
      const all = G.courses.reduce((a, c) => a.concat(c.holes), []), nx = all[all.indexOf(id) + 1];
      const ci = COURSES.indexOf(h.th), hn = +id.split('-')[1];
      ctx.onEnd({ solo: true, win: s > 0, title: (s ? '★'.repeat(s) + ' ' : '') + resName(n, h.par), score: L('stage', { c: ci + 1, n: hn }) + ' · ' + (s ? L('clear', { n, d: dn }) : L('fail', { n, d: dn })),
        key: 'stage:' + id, opp: L('stage', { c: ci + 1, n: hn }),
        again: { label: L('retry'), go: restart => { restart(() => { window.Atlas3D.golf.pending = id; }); } },
        next: nx ? { label: L('nextStage'), go: () => { window.Atlas3D.golf.pending = nx; } } : null });
    }

    /* ---------- how to play (first time) ---------- */
    const HK = 'atlas-golf-howto';
    function howtoCard(done) { cardEl = howCardM(lang, t, () => { cardEl = null; done && done(); }); }


    /* ---------- go ---------- */
    // (2026-12-07 ユーザー：フォーカスが外れている時は描画を止める — the 12-05 `__focusGate.keep` (keep moving behind another window) is withdrawn; an online round still runs on, as on every game)
    if (!RS) E.startHole(m, h);   // (続きから: the balls as saved)
    makeBalls(); makeItems(); syncBalls(); windShow(); hud();
    frame('all');
    // (2026-12-08) the land and the warm-up in steps with the loading bar (the hole is on the table already): the course sheet / the first shot wait for them
    const first = staged(() => {}, () => { scenery(); windShow(); hud(); frame('all'); }, stageAt);
    const go = () => first.then(() => { if (stopped) return; if (choose) courseSheet(beginHoleFirst); else beginHoleFirst(); });
    // (2026-12-04 ユーザー：対戦時のステージはプレイ時に一覧から選ぶ) the courses as cards; tapping one shows it on the table; then the start
    const choose = !stage && !rated && !online && !RS;
    crsOn = choose; side.innerHTML = sideHtml();
    function setupCourse(cid, s0, at) {
      const all = (G.courses.find(c => c.id === cid) || G.courses[0]).holes;
      if (nHoles >= all.length) holeIds = all.slice(); else { if (s0 == null || s0 < 0) s0 = (Math.random() * (all.length - nHoles + 1)) | 0; holeIds = all.slice(s0, s0 + nHoles); }
      course = cid; const ids = holeIds, nm = () => { m = E.newMatch({ holes: ids, n: nP, first: youFirst ? 0 : 1, items: itemsOn }); };   // (the new match with the new hole: nothing reads a match without its hole meanwhile)
      const rest = () => { makeBalls(); makeItems(); syncBalls(); windShow(); hud(); panOff = [0, 0]; frame('all'); };
      if (!building && h && h.id === ids[0] && (!sceneOn || (scen && scenTh === h.id))) { bTok++; nm(); E.startHole(m, h); rest(); return Promise.resolve(true); }   // (that hole is on the table already: only the match starts afresh)
      return staged(() => { nm(); setHole(ids[0]); E.startHole(m, h); makeBalls(); makeItems(); syncBalls(); }, () => { scenery(); rest(); }, at);
    }
    // (2026-12-05 ユーザー：ステージセレクトはカテゴリ分類して、スクロールなしで) the courses in cups of three, like a kart racer's
    const CUPS = cupsOf(G);
    function courseSheet(done) {
      let cid = course, s0 = -1, cup = (CUPS.find(c => c.cs.includes(course)) || CUPS[0]).id;
      // 「おまかせ」's start is drawn when the course is chosen and shown on the table at once: the play button then starts right there
      // (it used to show hole 1 and draw the start only on play — another course build, 2026-12-08)
      const nSt = id => { const all = (G.courses.find(c => c.id === id) || G.courses[0]).holes; return nHoles >= all.length ? 1 : all.length - nHoles + 1; };
      let rs = Math.max(0, ((G.courses.find(c => c.id === cid) || G.courses[0]).holes).indexOf(holeIds[0]));
      const d = document.createElement('div'); d.className = 'gfcard gfsel'; d.dir = lang === 'ar' ? 'rtl' : 'ltr';
      const parOf = id => G.holes[id].par;
      // (2026-12-05 ユーザー：カップを切り替えると書き換えが入る — 入らないように) the sheet is built once, every cup's cards in it; choosing a
      // cup or a course only shows / marks what is already there (the pictures are loaded up front, nothing flashes or reflows)
      // (2026-12-05 ユーザー：スタートホールをUI化、横一面は勿体ないのでコンパクトに) the start hole: a strip of small keys — a die for
      // 「おまかせ」, then each hole's number over its par — beside the play button (above it on a phone)
      // (2026-12-11 ユーザー「フリックリンクスではオプションでアイテムの有無やホール数を選べるように…マップを選べる3Dおはじき系ゲームで同様の仕様を」)
      // the オプション: アイテムあり / なし and the number of holes, as on the card (which follows: ctx.setSize, atlas/app.js). Phones: a
      // tab beside the courses (the sheet stays without a scroll); wider screens: a row over the start hole. From the side button
      // mid-match too (a choice there starts the match afresh, as a course does); no sheet in レート戦 / online / a stage
      const optOK = !!ctx.setSize;
      const optHtml = () => !optOK ? '' : `<div class="gfopt">` + [['rule', L('rule'), [['items', L('items')], ['pure', L('pure')]], itemsOn ? 'items' : 'pure'], ['holes', L('holesL'), HOLES.map(n => [n, L('holesN', { n })]), nHoles]]
        .map(([k, nm, ch, v]) => `<div class="gfq" data-q="${k}"><b>${esc(nm)}</b><div class="gfseg">${ch.map(([cv, cn]) => `<button type="button" data-qv="${cv}" class="${String(cv) === String(v) ? 'on' : ''}">${esc(cn)}</button>`).join('')}</div>${k === 'rule' ? `<small class="gfqd">${esc(ruleD())}</small>` : ''}</div>`).join('') + `</div>`;
      const ruleD = () => (RULED[lang] || RULED.en)[itemsOn ? 0 : 1];
      const optSet = (k, v) => {
        if (k === 'rule') itemsOn = v === 'items'; else if (k === 'holes') { nHoles = +v; s0 = -1; } else return;
        size = (itemsOn ? 0 : 100) + nHoles; ctx.setSize(size, itemsOn ? 'items' : 'pure');
        d.querySelectorAll(`[data-q="${k}"] [data-qv]`).forEach(b => b.classList.toggle('on', b.dataset.qv === String(v))); const qd = d.querySelector('.gfqd'); if (qd) qd.textContent = ruleD();
        const sh = d.querySelector('.gfsh0'); if (sh) sh.hidden = nHoles >= (G.courses.find(c => c.id === cid) || G.courses[0]).holes.length;
        rs = (Math.random() * nSt(cid)) | 0; foot(); setupCourse(cid, rs, { at: cardAt, fit: true });
      };
      const foot = () => { const all = (G.courses.find(c => c.id === cid) || G.courses[0]).holes, nS = all.length - nHoles + 1, bx = d.querySelector('.gfhs'); if (!bx) return;
        bx.innerHTML = `<button type="button" data-s="-1" class="rnd${s0 < 0 ? ' on' : ''}"><b>🎲</b><small>${esc(L('rnd'))}</small></button>` + Array.from({ length: nS }, (_, i) => `<button type="button" data-s="${i}"${s0 === i ? ' class="on"' : ''}><b>${i + 1}</b><small>PAR ${parOf(all[i])}</small></button>`).join(''); };
      const paint = () => {
        if (!d.firstChild) {
          d.innerHTML = `<div class="gfcard-c" role="dialog" aria-modal="true"><h2>${esc(L('selT'))}</h2>${optOK ? `<div class="gftb" role="tablist"><button type="button" role="tab" data-tb="c" class="on">${esc(GTAB(lang, 0))}</button><button type="button" role="tab" data-tb="o">${esc(GTAB(lang, 1))}</button></div>` : ''}<div class="gfcups">`
            + CUPS.map(c => `<button type="button" class="gfcup" data-cup="${c.id}"><i>${c.ic}</i><span>${esc(L('cup_' + c.id))}</span></button>`).join('') + '</div>'
            + CUPS.map(CP => `<div class="gfcs" data-g="${CP.id}">` + CP.cs.map(id => G.courses.find(o => o.id === id)).map(c => `<button type="button" class="gfc" data-c="${c.id}"><img src="img/board-golf-${c.id}.webp?v=6" alt="" decoding="async"><div><b>${esc(L('c_' + c.id))}</b><small>${esc(L('d_' + c.id))}</small><i>PAR ${c.holes.reduce((a, id) => a + parOf(id), 0)} · ${c.holes.length}H</i></div></button>`).join('') + '</div>').join('')
            // (2026-12-04 ユーザー：スマホで赤ボタンは位置固定、ホールはプルダウンで一列に) the start hole in one pull-down, the play button kept in view
            + optHtml() + `<div class="gfselft"><div class="gfsh0"${nHoles < G.courses[0].holes.length ? '' : ' hidden'}><span>${esc(L('startH'))}</span><div class="gfhs"></div></div>`
            + `<button type="button" class="gfgo">${esc(L('play'))} ▶</button></div></div>`;
        }
        d.querySelectorAll('[data-cup]').forEach(b => b.classList.toggle('on', b.dataset.cup === cup));
        d.querySelectorAll('[data-g]').forEach(b => { b.style.display = b.dataset.g === cup ? '' : 'none'; });
        d.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === cid));
        foot();
      };
      paint();
      const cardAt = () => { const im = d.querySelector(`[data-c="${cid}"]`), r = im && im.getBoundingClientRect(); return r && r.width ? r : null; };   // (the loading bar over the course's own card)
      let going = false;
      d.addEventListener('change', e => { const sl = e.target.closest('[data-ss]'); if (!sl) return; s0 = +sl.value; if (s0 < 0) rs = (Math.random() * nSt(cid)) | 0; setupCourse(cid, s0 < 0 ? rs : s0, { at: cardAt, fit: true }); });
      d.addEventListener('click', e => {
        const c = e.target.closest('[data-c]'), sb = e.target.closest('[data-s]'), g = e.target.closest('.gfgo');
        const cp = e.target.closest('[data-cup]'); if (cp) { SND.click(); cup = cp.dataset.cup; paint(); return; }
        const tb = e.target.closest('[data-tb]'); if (tb) { if (tb.classList.contains('on')) return; SND.click(); const o = tb.dataset.tb === 'o', op = d.querySelector('.gfopt');
          // (the options pane as tall as the courses it stands in for: the sheet keeps its size)
          if (o && op) { const a = d.querySelector('.gfcups'), g = d.querySelector(`.gfcs[data-g="${cup}"]`); op.style.minHeight = a && g ? (g.getBoundingClientRect().bottom - a.getBoundingClientRect().top) + 'px' : ''; }
          d.classList.toggle('gfo', o); d.querySelectorAll('[data-tb]').forEach(x => x.classList.toggle('on', x === tb)); return; }
        const qv = e.target.closest('[data-qv]'); if (qv) { if (going || qv.classList.contains('on')) return; SND.click(); optSet(qv.closest('[data-q]').dataset.q, qv.dataset.qv); return; }
        if (going) return;   // (the course chosen is being got ready: the sheet waits for it)
        if (c) { SND.click(); if (c.dataset.c !== cid) { cid = c.dataset.c; s0 = -1; rs = (Math.random() * nSt(cid)) | 0; paint(); setupCourse(cid, rs, { at: cardAt, fit: true }); } else paint(); }
        else if (sb) { SND.click(); s0 = +sb.dataset.s; if (s0 < 0) rs = (Math.random() * nSt(cid)) | 0; paint(); setupCourse(cid, s0 < 0 ? rs : s0, { at: cardAt, fit: true }); }
        else if (g) {
          SND.click(); if (T3.BOARDS && T3.BOARDS.golf && T3.BOARDS.golf.set) T3.BOARDS.golf.set(cid);
          going = true; d.classList.add('busy');
          setupCourse(cid, s0 < 0 ? rs : s0, { at: cardAt, fit: true }).then(ok => { if (!ok || stopped) { going = false; d.classList.remove('busy'); return; } d.remove(); cardEl = null; done(); });
        }
      });
      ['pointerdown', 'pointermove', 'pointerup'].forEach(k => d.addEventListener(k, e => e.stopPropagation()));
      document.body.appendChild(d); cardEl = d;
    }
    function beginHoleFirst() { whole = true; frame('all', .06); toast(`${L('c_' + h.th)} · ${L('holeN', { n: m.hi + 1 })} · PAR ${h.par}`); later(() => { whole = false; next(); }, sceneOn ? 2600 : 1700); }
    if (online) {   // straight in (the flick's clock is running); a resumed game starts from the record
      fromRecord();
      M.on(() => { pump(); if (!over) hud(); });
      olT = setInterval(() => { if (stopped || over) return; hud(); if (M.toMove() === me && phase === 'aim' && window.CountTick) CountTick.feed(M.left(), 'ol'); }, 250);
      later(() => { whole = false; next(); }, 900);
    } else if (RS) later(go, 300);   // (続きから: no how-to card, no course sheet)
    else if (ls.get(HK) !== 'off') howtoCard(go); else later(go, 300);

    const myTurn = () => !stopped && !over && !busy && phase === 'aim' && human(m.turn);
    const npcPlace = () => innerWidth <= 600 ? { cx: innerWidth / 2, w: innerWidth - 24, bot: 92 } : null;
    if (!pvp && !stage) window.__npcPlace = npcPlace;
    const api = {
      human: 0, noBar: true, noUndo: true, noResign: true,
      inset: () => innerWidth >= 820 ? 76 : 96,
      canUndo: () => false, undo() {},
      canHint: () => myTurn() && !rated && !online,
      hint() {
        if (!api.canHint()) return Promise.resolve(false);
        const my = tok, b = m.balls[m.turn]; say('💡…');
        return think(b, 20, []).then(shot => { if (stopped || my !== tok || phase !== 'aim') return false; if (shot) { hintShot = shot; club = shot.club; bb.innerHTML = btnsHtml(); toast('💡 ' + L(shot.club === 'p' ? 'putt' : 'shot') + ' · ' + Math.round(shot.pow * 100) + '%'); } say(L('aim')); showGuides(null); return true; });
      },
      canResign: () => !stopped && !over,
      canSave: () => !stopped && !over && !busy && !!svM && svPlayed(),   // 途中セーブ: the match at rest before the flick in turn
      snap: () => stopped || over || online || stage || rated || !svM || !svPlayed() ? null : JSON.parse(JSON.stringify(svM)),
      resign() { if (online) { M.resign(); return; } if (over) return; over = true; tok++; phase = 'over'; bb.hidden = true; if (ctx.onTurn) ctx.onTurn(-1); const r = t('act.resigned'); setTimeout(() => { if (!stopped) ctx.onEnd(stage ? { solo: true, win: false, title: r, score: '' } : pvp ? { win: false, draw: false, level, score: r, pvp: true, winnerText: r } : { win: false, draw: false, level, score: r }); }, 200); },
      timeout() {},
      stop() {
        if (window.__npcPlace === npcPlace) window.__npcPlace = null;
        if (online) { if (!over && M.g && M.g.status === 'play') M.resign(); M.stop(); clearInterval(olT); if (T3.live) T3.live(false); }
        if (T3.boSet) T3.boSet(true); if (T3.fx) T3.fx(false);
        stopped = true; tok++; timers.forEach(clearTimeout); cancelAnimationFrame(bobRaf); AIM.dispose();
        el.removeEventListener('pointerdown', pd); el.removeEventListener('pointermove', pm); el.removeEventListener('pointerup', pu); el.removeEventListener('pointercancel', pu);
        removeEventListener('pointerup', wu, true); removeEventListener('pointermove', wm, true); removeEventListener('resize', onResize); removeEventListener('keydown', keyRot);
        NZ.forEach(([k, f]) => document.removeEventListener(k, f, { capture: true })); document.documentElement.classList.remove('hand-on', 'hand-drag');
        el.style.touchAction = prevTouch; el.style.cursor = '';
        [powEl, bb, side, windEl, toastEl, cardEl, tipEl].forEach(x => { if (x) x.remove(); }); if (windT) windT.dispose();
        cancelAnimationFrame(camRaf); if (window.AtlasGameOpt && window.AtlasGameOpt[0] === gearOpt) window.AtlasGameOpt = null;
        if (worker) worker.terminate();
        beamsOff(); if (beamTex) { beamTex.dispose(); beamTex = null; } const sc = T3._scene && T3._scene(); if (scen && sc) { sc.remove(scen); sc.fog = null; outdoor(sc, null); } scen = null; if (T3.solo) T3.solo(false); if (T3.turn) T3.turn(null);
        Object.values(MAT).forEach(x => x.dispose());
      },
      _debug: { windAdv: n => { for (let i = 0; i < n * 20; i++) { windL = performance.now() - 50; windStep(performance.now()); } kick(60); }, wind: () => windS.map(s => [+s.t.toFixed(2), s.m.visible, +s.m.material.opacity.toFixed(2), s.m.position.toArray().map(v => +v.toFixed(1))]), scenObj: () => scen, scen: () => { if (!scen) return null; let tri = 0, ins = 0, dc = 0; scen.traverse(o => { if (!o.isMesh || !o.geometry) return; const gq = o.geometry, n = (gq.index ? gq.index.count : gq.attributes.position.count) / 3, c = o.isInstancedMesh ? o.count : 1; tri += n * c; ins += c; dc++; }); return Object.assign({ tri: Math.round(tri), ins, dc }, scen.userData.dbg); }, intro: () => { whole = true; phase = 'wait'; frame('all'); }, cam: () => [camCur, camTo, whole, frameMode, panOff], m: () => m, h: () => h, phase: () => phase, card: (f) => { m.card.forEach((c, p) => { c[m.hi] = c[m.hi] || [3, 5, 2, 4][p] || 4; }); scoreCard(!!f, () => {}); }, shoot: s => { if (!myTurn()) return false; shoot(s); return true; }, sim: (s) => { const b = m.balls[m.turn]; return E.simulate(h, b.x, b.y, s, {}); } },
    };
    window.__golfTable = api;
    return api;
  }

  window.Atlas3D = window.Atlas3D || {};
  // the how-to card at module level: the first hole, and the card's 「あそびかた」 chip (atlas/app.js ad.howTo, 2026-12-16 ユーザー「開始時に表示が出るものは付けてください」)
  function howCardM(lang, t, done, never) {
    css(); const L = (k, o) => tx(lang, k, o);
    const w = L('hw'), m = mousey(), G = COLOR, FL = (x, y) => `<path d="M${x} ${y}v-20" stroke="#6b7080" stroke-width="2" stroke-linecap="round"/><path d="M${x} ${y - 20}l12 4-12 5z" fill="#ff5d5d"/><ellipse cx="${x}" cy="${y}" rx="7" ry="2.6" fill="#2b3a2e"/>`,
      BALL = (x, y) => `<circle cx="${x}" cy="${y}" r="6.5" fill="#fff" stroke="#c9ced8" stroke-width="1.5"/>`, FIN = '<circle r="8" fill="#ff8a1f" opacity=".28"/><circle r="4.5" fill="#ff8a1f"/>';
    const pic = [   // pull back (the finger draws away, the aim runs the other way) · the gauge fills · let go: the ball flies to the cup
      `<svg viewBox="0 0 120 84">${FL(60, 16)}<path d="M60 36V22" stroke="${G}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 6"/><path d="M54 25l6-8 6 8z" fill="${G}"/><path class="gfh-l" d="M60 44v24" stroke="#ff8a1f" stroke-width="3" stroke-linecap="round"/>${BALL(60, 44)}<g transform="translate(60 46)"><g class="gfh-f">${FIN}</g></g></svg>`,
      `<svg viewBox="0 0 120 84"><path class="gfh-l" d="M60 20v24" stroke="#ff8a1f" stroke-width="3" stroke-linecap="round" style="transform-origin:60px 20px"/>${BALL(60, 20)}<g transform="translate(60 22)"><g class="gfh-f">${FIN}</g></g><rect x="20" y="62" width="80" height="12" rx="6" fill="#dfe3ea"/><clipPath id="gfhc"><rect x="22" y="64" width="76" height="8" rx="4"/></clipPath><g clip-path="url(#gfhc)"><g transform="translate(0 64)"><rect class="gfh-b" x="22" y="0" width="76" height="8" fill="url(#gfhg)"/></g></g><linearGradient id="gfhg"><stop offset="0" stop-color="#5cc04a"/><stop offset=".6" stop-color="#ffc83a"/><stop offset="1" stop-color="#ff5d5d"/></linearGradient><text x="108" y="72" font-size="11" font-weight="900" fill="#5b6272" text-anchor="middle">%</text></svg>`,
      `<svg viewBox="0 0 120 84">${FL(96, 62)}<path id="gfhp" d="M22 62Q58 2 94 58" fill="none" stroke="${G}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 6"/><circle cx="22" cy="62" r="9" fill="none" stroke="#ff8a1f" stroke-width="2" opacity=".5"><animate attributeName="r" values="5;13" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="2.4s" repeatCount="indefinite"/></circle><g><animateMotion dur="2.4s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;.15;.8;1" calcMode="linear"><mpath href="#gfhp"/></animateMotion>${BALL(0, 0)}</g></svg>`];
    const OI = { rot: `<svg viewBox="0 0 20 20" fill="none" stroke="${G}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 10a6 6 0 1 1-2-4.5"/><path d="M14.5 2v4h-4"/></svg>`, pan: `<svg viewBox="0 0 20 20" fill="none" stroke="${G}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v14M3 10h14M10 3l-2 2M10 3l2 2M10 17l-2-2M10 17l2-2M3 10l2-2M3 10l2 2M17 10l-2-2M17 10l-2 2"/></svg>`, club: `<svg viewBox="0 0 20 20" fill="none" stroke="${G}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3L8 15"/><path d="M8 15c-2 0-4 .6-4 1.6S6 18 8.5 17.4z" fill="${G}"/><circle cx="15" cy="15" r="1.6" fill="${G}"/></svg>` };
    const ops = (m ? [['rot', w[6]], ['pan', w[7]]] : [['rot', w[8]]]).concat([['club', w[9]]]);
    const d = document.createElement('div'); d.className = 'gfhow'; d.dir = lang === 'ar' ? 'rtl' : 'ltr';
    d.innerHTML = `<div class="gfhow-c" role="dialog" aria-modal="true"><h2>${esc(L('howT'))}</h2><ol>${pic.map((x, i) => `<li><i>${i + 1}</i>${x}<b>${esc(w[i * 2])}</b><span>${esc(w[i * 2 + 1])}</span></li>`).join('')}</ol><div class="ops">${ops.map(([k, x]) => `<span${k === 'club' || !m ? ' class="w"' : ''}>${OI[k]}${esc(x)}</span>`).join('')}</div><div class="ft"><label${never === false ? ' style="display:none"' : ''}><input type="checkbox"> ${esc(L('never'))}</label><p class="n">${esc(L('note', { r: t('bv.rules') }))}</p></div><button type="button">${esc(L('ok'))}</button></div>`;
    const close = () => { if (d.querySelector('input').checked) ls.set('atlas-golf-howto', 'off'); d.remove(); done && done(); };
    d.querySelector('button').onclick = close;
    ['pointerdown', 'pointermove', 'pointerup'].forEach(k => d.addEventListener(k, e => e.stopPropagation()));
    document.body.appendChild(d); return d;
  }
  window.Atlas3D.golf = { howTo: { open: (l, t) => { if (!document.querySelector('.gfhow')) howCardM(l, t || (k => k), null, false); } }, ownPlace: true, goSub: (m, l) => m === 'ai' || m === 'rated' || m === 'pvp' ? '' : tx(l, 'goSub'), online: { lens: l => [['h3', tx(l, 'holesN', { n: 3 })], ['h9', tx(l, 'holesN', { n: 9 })]],
    // the room's own settings (atlas/online3d.js): the course (ランダム too) and the rule (items or none)
    room: (l, T3) => [{ id: 'c', label: tx(l, 'stages'), rnd: true, def: '*', items: COURSES.map(k => ({ v: k, name: T3 && T3.boardName ? T3.boardName(k, l, 'golf') : k, img: T3 && T3.boardThumb ? T3.boardThumb('golf', k) : '' })) },
      { id: 'i', label: tx(l, 'rule'), def: 'items', items: RULES.map(v => ({ v, name: tx(l, v) })) }] }, mx: true, levels: 20, sides: true, modes: ['ai', 'rated', 'pvp'], table: true, tableModes: ['ai', 'pvp'], rule,
    sizes: [1, 3, 9, 101, 103, 109], size0: 3, shortSize: z => z % 100 === 1,   /* (2026-12-07 ユーザー：1ホール制ではアトラモがもらえない) */ sizeLabel, sizeName, levelInfo, dailyHtml, dailyDone, dailyNext, bookSheet, pending: null, start, TX, L14, SND, COLOR,
    tabName: (m, l) => m === 'puzzle' ? tx(l, 'stages') : null };
})();
