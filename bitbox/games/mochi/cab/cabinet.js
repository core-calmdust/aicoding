/* ぺったんたん！ — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art
   and the control panel overlay. Illustrated (art.js), set in print fonts, in the player's language: like the cards an
   arcade operator slides behind the bezel glass. app.js hands these to Cab (js/cabinet3d.js) and calls Cab.redraw()
   when the fonts and pictures have arrived or the language changes. claude/bitbox-spec.md §3.1. */
(function () {
'use strict';
const A = window.MOCHI_ART;
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { nW: 'ゆらりん', nT: 'ぽんたん', nD: 'ころりん', nO: 'あおべえ', nK: 'からかさおばけ', nKx: 'けとばせない！', how: 'あそびかた', s1: '画面の団子を\nぜんぶ取り立てろ！', s2: '天狗が落とす\n受け取りの餅を\n取ればクリア', s3: '妖怪にさわると\nミス！', ctl: 'そうさ', mv: 'いどう・はしご', jp: 'ジャンプ', fn: 'うちわ', fnN: 'うちわを拾うと\n12秒あおげる。\n風でしびれた妖怪は\nけとばせる', drop: '↓＋ジャンプ　床をすりぬけ', cast: 'キャラクター', kuro: '取り立て屋 クロバネ', kuroL: '団子を取りきると\n餅を落として逃げる', yk: '妖怪たち', over: '跳び越せる', noOver: '跳び越せ\nない！', arc: 'ARCADEモードのみ', sc: '得点表', dango: '団子', chain: '連続で増える', kick: 'けとばし', item: 'ボーナスアイテム', ext2: '以降 50000点ごと', king: '餅大王', kingQ: '契約は絶対だ。', play: '1プレイ', tag: '月うさぎの借金取り' },
  en: { nW: 'Yurarin', nT: 'Pontan', nD: 'Kororin', nO: 'Aobee', nK: 'Kasa-obake', nKx: 'Can’t be kicked!', how: 'HOW TO PLAY', s1: 'Collect every dango on the screen!', s2: 'Grab the receipt mochi the tengu drops to clear the stage', s3: 'Touch a yokai and you lose a life', ctl: 'CONTROLS', mv: 'Move · ladders', jp: 'Jump', fn: 'Fan', fnN: 'Pick up a fan: 12 seconds of gusts. Kick yokai stunned by the wind', drop: '↓ + Jump: drop through', cast: 'CHARACTERS', kuro: 'Kurobane the bailiff', kuroL: 'Drops the mochi when every dango is taken', yk: 'YOKAI', over: 'Jump over', noOver: 'Can’t jump over!', arc: 'ARCADE mode only', sc: 'SCORE', dango: 'Dango', chain: 'more in a row', kick: 'Kick', item: 'Bonus items', ext2: 'then every 50000', king: 'The Mochi King', kingQ: 'A contract is a contract.', play: '1 PLAY', tag: 'The moon rabbit debt collector' },
  zh: { nW: '摇摇', nT: '砰砰', nD: '咕噜', nO: '阿青', nK: '伞妖', nKx: '踢不飞！', how: '玩法', s1: '收回画面上所有的团子！', s2: '拿到天狗掉下的「收据年糕」即可过关', s3: '碰到妖怪就会失误', ctl: '操作', mv: '移动・梯子', jp: '跳跃', fn: '团扇', fnN: '捡到团扇可扇风12秒，被风吹麻的妖怪可以踢飞', drop: '↓＋跳跃　穿过地板', cast: '角色', kuro: '讨债人 黑羽', kuroL: '团子收齐后丢下年糕逃走', yk: '妖怪', over: '可以跳过', noOver: '跳不过去！', arc: '仅ARCADE模式', sc: '得分表', dango: '团子', chain: '连续越多越高', kick: '踢飞', item: '奖励道具', ext2: '之后每50000分', king: '年糕大王', kingQ: '契约就是契约。', play: '1局', tag: '月兔讨债人' },
  'zh-TW': { nW: '搖搖', nT: '砰砰', nD: '咕嚕', nO: '阿青', nK: '傘妖', nKx: '踢不飛！', how: '玩法', s1: '收回畫面上所有的糰子！', s2: '拿到天狗掉下的「收據年糕」即可過關', s3: '碰到妖怪就會失誤', ctl: '操作', mv: '移動・梯子', jp: '跳躍', fn: '團扇', fnN: '撿到團扇可搧風12秒，被風吹麻的妖怪可以踢飛', drop: '↓＋跳躍　穿過地板', cast: '角色', kuro: '討債人 黑羽', kuroL: '糰子收齊後丟下年糕逃走', yk: '妖怪', over: '可以跳過', noOver: '跳不過去！', arc: '僅ARCADE模式', sc: '得分表', dango: '糰子', chain: '連續越多越高', kick: '踢飛', item: '獎勵道具', ext2: '之後每50000分', king: '年糕大王', kingQ: '契約就是契約。', play: '1局', tag: '月兔討債人' },
  ko: { nW: '유라린', nT: '폰탄', nD: '코로린', nO: '아오베에', nK: '우산 요괴', nKx: '찰 수 없다!', how: '플레이 방법', s1: '화면의 경단을 모두 받아내라!', s2: '텐구가 떨어뜨린 「영수증 떡」을 얻으면 클리어', s3: '요괴에 닿으면 미스', ctl: '조작', mv: '이동・사다리', jp: '점프', fn: '부채', fnN: '부채를 주우면 12초 동안 바람. 바람에 마비된 요괴는 찰 수 있다', drop: '↓＋점프: 바닥 통과', cast: '캐릭터', kuro: '추심원 쿠로바네', kuroL: '경단을 다 모으면 떡을 떨어뜨리고 도망', yk: '요괴', over: '뛰어넘기 가능', noOver: '뛰어넘을 수 없다!', arc: 'ARCADE 모드 전용', sc: '점수표', dango: '경단', chain: '연속일수록 업', kick: '차기', item: '보너스 아이템', ext2: '이후 50000점마다', king: '떡 대왕', kingQ: '계약은 계약이다.', play: '1플레이', tag: '달토끼 빚쟁이' },
  es: { nW: 'Yurarin', nT: 'Pontan', nD: 'Kororin', nO: 'Aobee', nK: 'Kasa-obake', nKx: '¡No se puede patear!', how: 'CÓMO JUGAR', s1: '¡Cobra todos los dango de la pantalla!', s2: 'Toma el mochi-recibo que suelta el tengu para pasar de fase', s3: 'Si tocas un yokai, pierdes una vida', ctl: 'CONTROLES', mv: 'Mover · escaleras', jp: 'Saltar', fn: 'Abanico', fnN: 'Recoge un abanico: 12 s de ráfagas. Patea a los yokai aturdidos', drop: '↓ + Saltar: atravesar', cast: 'PERSONAJES', kuro: 'Kurobane, el alguacil', kuroL: 'Suelta el mochi al cobrarlo todo', yk: 'YOKAI', over: 'Se pueden saltar', noOver: '¡No se pueden saltar!', arc: 'Solo modo ARCADE', sc: 'PUNTOS', dango: 'Dango', chain: 'más en racha', kick: 'Patada', item: 'Objetos extra', ext2: 'y luego cada 50000', king: 'El Rey Mochi', kingQ: 'Un contrato es un contrato.', play: '1 PARTIDA', tag: 'La coneja lunar cobradora' },
  fr: { nW: 'Yurarin', nT: 'Pontan', nD: 'Kororin', nO: 'Aobee', nK: 'Kasa-obake', nKx: 'Impossible à frapper !', how: 'COMMENT JOUER', s1: 'Récupère tous les dango de l’écran !', s2: 'Attrape le mochi-reçu lâché par le tengu pour finir le niveau', s3: 'Toucher un yokai fait perdre une vie', ctl: 'COMMANDES', mv: 'Bouger · échelles', jp: 'Sauter', fn: 'Éventail', fnN: 'Un éventail ramassé : 12 s de rafales. Frappe les yokai étourdis', drop: '↓ + Sauter : traverser', cast: 'PERSONNAGES', kuro: 'Kurobane l’huissier', kuroL: 'Lâche le mochi quand tout est récupéré', yk: 'YOKAI', over: 'On peut sauter', noOver: 'Impossible à sauter !', arc: 'Mode ARCADE seul.', sc: 'POINTS', dango: 'Dango', chain: 'plus en série', kick: 'Coup', item: 'Bonus', ext2: 'puis tous les 50000', king: 'Le Roi Mochi', kingQ: 'Un contrat est un contrat.', play: '1 PARTIE', tag: 'La lapine lunaire recouvreuse' },
  pt: { nW: 'Yurarin', nT: 'Pontan', nD: 'Kororin', nO: 'Aobee', nK: 'Kasa-obake', nKx: 'Não dá para chutar!', how: 'COMO JOGAR', s1: 'Cobre todos os dango da tela!', s2: 'Pegue o mochi-recibo que o tengu solta para passar de fase', s3: 'Tocar um yokai custa uma vida', ctl: 'CONTROLES', mv: 'Mover · escadas', jp: 'Pular', fn: 'Leque', fnN: 'Pegue um leque: 12 s de rajadas. Chute os yokai atordoados', drop: '↓ + Pular: atravessar', cast: 'PERSONAGENS', kuro: 'Kurobane, o cobrador', kuroL: 'Solta o mochi quando tudo é cobrado', yk: 'YOKAI', over: 'Dá para pular', noOver: 'Não dá para pular!', arc: 'Só no modo ARCADE', sc: 'PONTOS', dango: 'Dango', chain: 'mais em sequência', kick: 'Chute', item: 'Itens bônus', ext2: 'e depois a cada 50000', king: 'O Rei Mochi', kingQ: 'Contrato é contrato.', play: '1 JOGO', tag: 'A coelha lunar cobradora' },
  de: { nW: 'Yurarin', nT: 'Pontan', nD: 'Kororin', nO: 'Aobee', nK: 'Kasa-obake', nKx: 'Nicht wegkickbar!', how: 'SPIELANLEITUNG', s1: 'Treib alle Dango auf dem Bildschirm ein!', s2: 'Nimm das Quittungs-Mochi, das der Tengu fallen lässt', s3: 'Ein Yokai berühren kostet ein Leben', ctl: 'STEUERUNG', mv: 'Laufen · Leitern', jp: 'Springen', fn: 'Fächer', fnN: 'Fächer aufheben: 12 s Windstöße. Betäubte Yokai wegkicken', drop: '↓ + Springen: durchfallen', cast: 'FIGUREN', kuro: 'Kurobane, der Eintreiber', kuroL: 'Lässt das Mochi fallen, wenn alles eingetrieben ist', yk: 'YOKAI', over: 'Überspringbar', noOver: 'Nicht überspringbar!', arc: 'Nur im ARCADE-Modus', sc: 'PUNKTE', dango: 'Dango', chain: 'mehr in Folge', kick: 'Kick', item: 'Bonus-Items', ext2: 'danach alle 50000', king: 'Der Mochi-König', kingQ: 'Vertrag ist Vertrag.', play: '1 SPIEL', tag: 'Die Mondhasen-Eintreiberin' },
  ru: { nW: 'Юрарин', nT: 'Понтан', nD: 'Корорин', nO: 'Аобэ', nK: 'Каса-обакэ', nKx: 'Не пнуть!', how: 'КАК ИГРАТЬ', s1: 'Собери все данго на экране!', s2: 'Возьми моти-расписку, которую бросит тэнгу, — уровень пройден', s3: 'Коснёшься ёкая — потеряешь жизнь', ctl: 'УПРАВЛЕНИЕ', mv: 'Ходьба · лестницы', jp: 'Прыжок', fn: 'Веер', fnN: 'Подбери веер: 12 с порывов. Оглушённых ёкаев можно пнуть', drop: '↓ + Прыжок: сквозь пол', cast: 'ПЕРСОНАЖИ', kuro: 'Куробанэ-сборщик', kuroL: 'Бросает моти, когда всё собрано', yk: 'ЁКАИ', over: 'Можно перепрыгнуть', noOver: 'Не перепрыгнуть!', arc: 'Только режим ARCADE', sc: 'ОЧКИ', dango: 'Данго', chain: 'больше подряд', kick: 'Пинок', item: 'Бонусы', ext2: 'затем каждые 50000', king: 'Король Моти', kingQ: 'Договор есть договор.', play: '1 ИГРА', tag: 'Лунная зайчиха-коллектор' },
  tr: { nW: 'Yurarin', nT: 'Pontan', nD: 'Kororin', nO: 'Aobee', nK: 'Kasa-obake', nKx: 'Tekmelenemez!', how: 'NASIL OYNANIR', s1: 'Ekrandaki tüm dangoları topla!', s2: 'Tengunun düşürdüğü makbuz mochiyi al, bölüm biter', s3: 'Bir yokaiye değersen can kaybedersin', ctl: 'KONTROLLER', mv: 'Yürü · merdiven', jp: 'Zıpla', fn: 'Yelpaze', fnN: 'Yelpaze al: 12 sn rüzgâr. Sersemlemiş yokaileri tekmele', drop: '↓ + Zıpla: zeminden geç', cast: 'KARAKTERLER', kuro: 'Tahsildar Kurobane', kuroL: 'Hepsi toplanınca mochiyi bırakıp kaçar', yk: 'YOKAILER', over: 'Üstünden atlanır', noOver: 'Üstünden atlanmaz!', arc: 'Yalnız ARCADE modu', sc: 'PUANLAR', dango: 'Dango', chain: 'art arda artar', kick: 'Tekme', item: 'Bonus eşyalar', ext2: 'sonra her 50000’de', king: 'Mochi Kral', kingQ: 'Sözleşme sözleşmedir.', play: '1 OYUN', tag: 'Ay tavşanı tahsildar' },
  id: { nW: 'Yurarin', nT: 'Pontan', nD: 'Kororin', nO: 'Aobee', nK: 'Kasa-obake', nKx: 'Tak bisa ditendang!', how: 'CARA MAIN', s1: 'Tagih semua dango di layar!', s2: 'Ambil mochi tanda terima yang dijatuhkan tengu untuk lulus', s3: 'Menyentuh yokai berarti kehilangan nyawa', ctl: 'KONTROL', mv: 'Gerak · tangga', jp: 'Lompat', fn: 'Kipas', fnN: 'Ambil kipas: 12 detik embusan. Tendang yokai yang pingsan', drop: '↓ + Lompat: tembus lantai', cast: 'KARAKTER', kuro: 'Kurobane si penagih', kuroL: 'Menjatuhkan mochi bila semua tertagih', yk: 'YOKAI', over: 'Bisa dilompati', noOver: 'Tak bisa dilompati!', arc: 'Hanya mode ARCADE', sc: 'SKOR', dango: 'Dango', chain: 'naik jika beruntun', kick: 'Tendang', item: 'Item bonus', ext2: 'lalu setiap 50000', king: 'Raja Mochi', kingQ: 'Kontrak tetap kontrak.', play: '1 MAIN', tag: 'Kelinci bulan penagih utang' },
  hi: { nW: 'युरारिन', nT: 'पोंटान', nD: 'कोरोरिन', nO: 'आओबे', nK: 'कासा-ओबाके', nKx: 'किक नहीं होता!', how: 'कैसे खेलें', s1: 'स्क्रीन के सारे डांगो वसूलो!', s2: 'तेंगू का गिराया रसीद-मोची पकड़ो, स्टेज पार', s3: 'योकाई को छूते ही एक जान गई', ctl: 'नियंत्रण', mv: 'चलना · सीढ़ी', jp: 'कूद', fn: 'पंखा', fnN: 'पंखा उठाओ: 12 सेकंड हवा। सुन्न योकाई को किक करो', drop: '↓ + कूद: फ़र्श के पार', cast: 'किरदार', kuro: 'वसूलीवाला कुरोबाने', kuroL: 'सब वसूल होने पर मोची गिराकर भागता है', yk: 'योकाई', over: 'कूदकर पार', noOver: 'कूदकर पार नहीं!', arc: 'सिर्फ़ ARCADE मोड', sc: 'अंक', dango: 'डांगो', chain: 'लगातार पर ज़्यादा', kick: 'किक', item: 'बोनस चीज़ें', ext2: 'फिर हर 50000 पर', king: 'मोची राजा', kingQ: 'अनुबंध तो अनुबंध है।', play: '1 खेल', tag: 'चाँद की ख़रगोश वसूलीवाली' },
  ar: { nW: 'يورارين', nT: 'بونتان', nD: 'كورورين', nO: 'آوبي', nK: 'كاسا-أوباكي', nKx: 'لا يمكن ركله!', how: 'طريقة اللعب', s1: 'اجمع كل الدانغو على الشاشة!', s2: 'التقط موتشي الإيصال الذي يُسقطه التينغو لتعبر المرحلة', s3: 'لمس اليوكاي يُفقدك حياة', ctl: 'التحكم', mv: 'تحرّك · سلالم', jp: 'قفز', fn: 'مروحة', fnN: 'التقط مروحة: 12 ثانية من الهبّات. اركل اليوكاي المصعوق', drop: '↓ + قفز: اعبر الأرضية', cast: 'الشخصيات', kuro: 'كوروباني المحصّل', kuroL: 'يُسقط الموتشي حين يُجمع كل شيء', yk: 'يوكاي', over: 'يمكن القفز فوقه', noOver: 'لا يمكن القفز فوقه!', arc: 'نمط ARCADE فقط', sc: 'النقاط', dango: 'دانغو', chain: 'يزيد بالتتابع', kick: 'ركلة', item: 'عناصر إضافية', ext2: 'ثم كل 50000', king: 'ملك الموتشي', kingQ: 'العقد هو العقد.', play: 'لعبة واحدة', tag: 'أرنبة القمر المحصِّلة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py); Chinese, Korean, Hindi and Arabic are set
// in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'BB Dela', " + SYS, FB = "'BB Round', " + SYS;
const fontFix = f => own() || f === FDL ? f : SYS;
const FDL = "'BB Dela', sans-serif";   // the logo and numbers: always the print face (Latin/kana only)
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['BB Dela', 'cabfont-dela.woff2', '400'], ['BB Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { pyonJ: A.pyon('jump'), pyonS: A.pyon('stand'), tengu: A.tengu(), king: A.king(), oni: A.oni(), wisp: A.wisp(), tanuki: A.tanuki(), daruma: A.daruma(), kasa: A.kasa(), dango: A.dango(), moon: A.moonMochi(), fan: A.fan(), lever: A.lever(), btnA: A.button('#ffc81e', '#c99a00'), btnB: A.button('#22b8e8', '#127e98') };
  for (const k in A.fruit) pics[k] = A.fruit[k]();
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#2a1838';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
// text that fits: shrinks to maxW; outline (o.stroke) under the fill
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[\u0590-\u06ff]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); }
  if (o.grad) { const gr = g.createLinearGradient(0, y - sz / 2, 0, y + sz / 2); o.grad.forEach((c, i) => gr.addColorStop(i / (o.grad.length - 1), c)); g.fillStyle = gr; } else g.fillStyle = o.color || INK;
  g.fillText(s, x, y); g.restore(); return sz;
}
// wrapped paragraph: CJK breaks anywhere (not before closing marks), others at spaces. Returns the height used.
function para(g, s, x, y, w, size, o = {}) {
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = /[　-鿿가-힯]/.test(s) && !/ /.test(s.replace(/　/g, ''));
  const lines = [];
  for (const part of s.split('\n')) {
  const units = cjk ? Array.from(part) : part.split(/( +)/); let cur = '';
  for (const u of units) {
    const t = cur + u;
    if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
    else cur = t;
  }
  if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.28);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
function stars(g, x, y, w, h, n, seed) {
  let sd = seed; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const r = rnd() * 1.8 + 0.6; g.fillStyle = `rgba(255,255,240,${0.35 + rnd() * 0.6})`; g.beginPath(); g.arc(x + rnd() * w, y + rnd() * h, r, 0, 7); g.fill(); }
  for (let i = 0; i < n / 12; i++) { const cx = x + rnd() * w, cy = y + rnd() * h, s = 4 + rnd() * 6; g.fillStyle = '#fff6c8'; g.beginPath(); g.moveTo(cx, cy - s); g.quadraticCurveTo(cx, cy, cx + s, cy); g.quadraticCurveTo(cx, cy, cx, cy + s); g.quadraticCurveTo(cx, cy, cx - s, cy); g.quadraticCurveTo(cx, cy, cx, cy - s); g.fill(); }
}
function moonDisc(g, cx, cy, r) {
  const gl = g.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.6); gl.addColorStop(0, 'rgba(255,240,190,.35)'); gl.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, r * 1.6, 0, 7); g.fill();
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#f3dca0'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.fillStyle = 'rgba(214,186,120,.45)'; for (const [a, b, c] of [[-0.3, -0.2, 0.18], [0.25, 0.1, 0.12], [-0.05, 0.38, 0.1], [0.35, -0.35, 0.07]]) { g.beginPath(); g.arc(cx + a * r, cy + b * r, c * r, 0, 7); g.fill(); }
}
// the game's logo as printed: goofy bouncing letters (each its own size, tilt and hop), thick ink outline,
// white rim, a candy gradient with a gloss, and pop lines off the "!"
function logo(g, cx, cy, maxW, size) {
  const ja = CAB.lang === 'ja', ch = [...(ja ? 'ぺったんたん！' : 'PETTANTAN!')], n = ch.length;
  const SC = [1.16, 0.86, 1.08, 0.84, 1.1, 0.88, 1.06, 0.9, 1.12, 1.26], RO = [-0.26, 0.18, -0.14, 0.22, -0.18, 0.14, -0.1, 0.2, -0.16, 0.3],
    DY = [-0.1, 0.16, -0.18, 0.12, -0.08, 0.18, -0.14, 0.1, -0.12, -0.2];
  const pick = (A, i) => i === n - 1 ? A[A.length - 1] : A[i % (A.length - 1)];
  const lay = sz => { g.font = `400 ${sz}px ${FDL}`; const ws = ch.map((c, i) => g.measureText(c).width * pick(SC, i) * (ja && /[っ]/.test(c) ? 1 : 1)); const ov = sz * (ja ? 0.1 : 0.04); return { ws, W: ws.reduce((a, b) => a + b, 0) - ov * (n - 1), ov }; };
  let sz = size, L = lay(sz); while (L.W > maxW && sz > 10) { sz -= 2; L = lay(sz); }
  // the "!" and its pop lines hang far right, so centring the letter row reads left-heavy: push the whole logo right (koa 2026-12-11)
  g.save(); g.translate(cx + sz * (ja ? 0.13 : 0.05), cy); g.rotate(-0.04); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const at = []; let x = -L.W / 2; ch.forEach((c, i) => { at.push([x + L.ws[i] / 2, pick(DY, i) * sz, pick(RO, i), pick(SC, i)]); x += L.ws[i] - L.ov; });
  const each = f => ch.forEach((c, i) => { const [px, py, r, k] = at[i]; g.save(); g.translate(px, py); g.rotate(r); g.font = `400 ${sz * k}px ${FDL}`; f(c, sz * k, i); g.restore(); });
  // pop lines off the "!" (drawn first so the letters sit over them)
  { const [px, py] = at[n - 1]; g.save(); g.translate(px + sz * 0.3, py - sz * 0.42); g.strokeStyle = INK; g.lineCap = 'round';
    [[-0.9, 0.42], [-0.35, 0.5], [0.2, 0.4]].forEach(([a, l]) => { g.lineWidth = sz * 0.13; g.beginPath(); g.moveTo(Math.cos(a) * sz * 0.28, Math.sin(a) * sz * 0.28); g.lineTo(Math.cos(a) * sz * (0.28 + l), Math.sin(a) * sz * (0.28 + l)); g.stroke(); });
    g.strokeStyle = '#ffd23f'; [[-0.9, 0.42], [-0.35, 0.5], [0.2, 0.4]].forEach(([a, l]) => { g.lineWidth = sz * 0.06; g.beginPath(); g.moveTo(Math.cos(a) * sz * 0.28, Math.sin(a) * sz * 0.28); g.lineTo(Math.cos(a) * sz * (0.28 + l), Math.sin(a) * sz * (0.28 + l)); g.stroke(); });
    g.restore(); }
  // ink drop shadow, then the ink rim, white rim, candy fill, gloss: each pass over every letter so the outlines merge
  g.save(); g.translate(sz * 0.03, sz * 0.11); each((c, s) => { g.strokeStyle = INK; g.lineWidth = s * 0.36; g.strokeText(c, 0, 0); g.fillStyle = INK; g.fillText(c, 0, 0); }); g.restore();
  each((c, s) => { g.strokeStyle = INK; g.lineWidth = s * 0.36; g.strokeText(c, 0, 0); });
  each((c, s) => { g.strokeStyle = '#fff'; g.lineWidth = s * 0.2; g.strokeText(c, 0, 0); });
  const cols = [['#ff9cc0', '#ff3d6e', '#d81b52'], ['#ffe27a', '#ffb52e', '#f07a12']];
  each((c, s, i) => { const C = i === n - 1 ? cols[1] : cols[0], gr = g.createLinearGradient(0, -s / 2, 0, s / 2); C.forEach((v, j) => gr.addColorStop(j / 2, v)); g.fillStyle = gr; g.fillText(c, 0, 0);
  });
  // gloss: a soft white band across the top of each letter, clipped to the letter by drawing it on a sheet
  const t = document.createElement('canvas'), m = Math.ceil(L.W + sz * 2), mh = Math.ceil(sz * 2.4); t.width = m; t.height = mh; const q = t.getContext('2d');
  q.translate(m / 2, mh / 2); q.textAlign = 'center'; q.textBaseline = 'middle';
  ch.forEach((c, i) => { const [px, py, r, k] = at[i]; q.save(); q.translate(px, py); q.rotate(r); q.font = `400 ${sz * k}px ${FDL}`; q.fillStyle = '#fff'; q.fillText(c, 0, 0);
    q.globalCompositeOperation = 'destination-out'; q.fillRect(-sz, -sz * k * 0.08, sz * 2, sz * 2); q.globalCompositeOperation = 'source-over'; q.restore(); });
  g.globalAlpha = 0.45; g.drawImage(t, -m / 2, -mh / 2); g.globalAlpha = 1;
  // googly eyes on the "!" (looking two ways) and a sweat drop by the first letter
  { const [px, py, r, k] = at[n - 1], s = sz * k; g.save(); g.translate(px, py); g.rotate(r);
    const ey = -s * 0.2, er = s * (ja ? 0.1 : 0.085), dx = er * 1.05;
    [[-dx, 0.35, -0.2], [dx, -0.3, 0.25]].forEach(([x, ox, oy]) => { g.fillStyle = INK; g.beginPath(); g.arc(x, ey, er + s * 0.03, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, ey, er, 0, 7); g.fill();
      g.fillStyle = INK; g.beginPath(); g.arc(x + ox * er * 0.5, ey + oy * er * 0.5, er * 0.5, 0, 7); g.fill(); });
    g.restore(); }
  { const [px, py] = at[0], x = px - sz * 0.62, y = py - sz * 0.42, d = sz * 0.13; g.save(); g.translate(x, y); g.rotate(-0.5);
    g.beginPath(); g.moveTo(0, -d * 1.6); g.quadraticCurveTo(d, -d * 0.2, d, d * 0.2); g.arc(0, d * 0.2, d, 0, Math.PI); g.quadraticCurveTo(-d, -d * 0.2, 0, -d * 1.6); g.closePath();
    g.lineWidth = sz * 0.06; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#8fe0ff'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-d * 0.35, d * 0.05, d * 0.25, 0, 7); g.fill(); g.restore(); }
  g.restore();
  return sz;
}
function heading(g, s, x, y, w, col) {
  const h = 62; g.fillStyle = col; rr(g, x, y, w, h, 14); g.fill();
  g.fillStyle = 'rgba(255,255,255,.2)'; rr(g, x + 5, y + 5, w - 10, h / 2 - 5, 10); g.fill();
  text(g, s, x + w / 2, y + h / 2 + 2, 38, { font: FD, weight: 400, color: '#fff', max: w - 28, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); text(g, String(n), x, y + 1, 28, { font: FDL, weight: 400, color: '#fff' }); };

/* ---------------- the cards (512 × 2048) ---------------- */
function nightBand(g, w, y0, y1, seed) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#120a34'); gr.addColorStop(0.5, '#2c1760'); gr.addColorStop(1, '#170c3c'); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0);
  stars(g, 0, y0, w, y1 - y0, 80, seed);
}
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#fffaf0'; rr(g, x, y, w, h, 20); g.fill(); g.restore();
  g.strokeStyle = '#ecdcb8'; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 14); g.stroke();
}
// a paper panel sized to what is printed on it: draw the content on a sheet first, then the paper, then the sheet
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // the printed gold border with corner studs
  g.strokeStyle = '#ffc22e'; g.lineWidth = 7; rr(g, 9, 9, w - 18, h - 18, 24); g.stroke();
  g.strokeStyle = 'rgba(255,194,46,.45)'; g.lineWidth = 2; rr(g, 19, 19, w - 38, h - 38, 18); g.stroke();
}
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  nightBand(g, w, 0, h, 11); frame(g, w, h);
  // logo, the full moon, Pyon
  logo(g, w / 2, 108, iw - 10, 84);
  text(g, 'DANGO COLLECTOR', w / 2, 176, 26, { font: FDL, weight: 400, color: '#ffd23f', ls: 3, max: iw });
  moonDisc(g, w / 2 + 50, 390, 150);
  pic(g, 'dango', 92, 560, 124, { rot: -0.35 });
  pic(g, 'pyonJ', w / 2 + 6, 430, 340, { shadow: 'rgba(0,0,0,.35)' });
  // the catch line on a ribbon
  let y = 636;
  g.fillStyle = '#e8344e'; g.beginPath(); g.moveTo(m - 6, y); g.lineTo(w - m + 6, y); g.lineTo(w - m - 8, y + 34); g.lineTo(w - m + 6, y + 68); g.lineTo(m - 6, y + 68); g.lineTo(m + 8, y + 34); g.closePath(); g.fill();
  text(g, T('tag'), w / 2, y + 35, 32, { color: '#fff', max: iw - 50, stroke: '#8a1028', sw: 6 });
  // how to play: three numbered steps
  y = section(g, m, 730, iw, g => {
  y = 750; heading(g, T('how'), m + 18, y, iw - 36, '#e8344e'); y += 86;
  const step = (n, k, img, ih) => {
    const th = para(g, T(k), m + 70, y, iw - 190, 31, { align: 'left', measure: true });
    const bh = Math.max(ih + 10, th + 8);
    num(g, n, m + 44, y + 20, '#e8344e'); para(g, T(k), m + 70, y, iw - 190, 31, { align: 'left' });
    pic(g, img, w - m - 66, y + bh / 2 - 4, ih);
    y += bh + 20;
  };
  step(1, 's1', 'dango', 112); step(2, 's2', 'moon', 92); step(3, 's3', 'oni', 112);
  return y; });
  // controls
  y += 22; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
  y += 20; heading(g, T('ctl'), m + 18, y, iw - 36, '#2f6fd8'); y += 84;
  const lx = m + 104;
  pic(g, 'lever', lx, y + 72, 140);
  g.fillStyle = INK; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(lx + dx * 76, y + 60 + dy * 68); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
  const ax = m + 268, bx = m + 386;
  pic(g, 'btnA', ax, y + 58, 62); text(g, 'A', ax, y + 52, 30, { font: FDL, weight: 400, color: INK });
  pic(g, 'btnB', bx, y + 58, 62); text(g, 'B', bx, y + 52, 30, { font: FDL, weight: 400, color: '#fff' });
  y += 162;
  text(g, T('mv'), lx, y, 27, { max: 200 }); text(g, T('jp'), ax, y - 64, 28, { max: 116 }); text(g, T('fn'), bx, y - 64, 28, { max: 116 });
  y += 30;
  const nh = para(g, T('fnN'), 0, 0, iw - 176, 27, { measure: true }) + 36;
  g.fillStyle = '#e9f0ff'; rr(g, m + 18, y, iw - 36, Math.max(140, nh), 16); g.fill();
  pic(g, 'fan', m + 76, y + Math.max(140, nh) / 2, 118, { rot: -0.2 });
  para(g, T('fnN'), m + 136, y + 18, iw - 176, 27, { align: 'left', lh: 1.25 });
  y += Math.max(140, nh) + 16;
  text(g, T('drop'), w / 2, y + 22, 30, { max: iw - 40, color: '#2f6fd8' });
  return y + 58; });
  // footer: the price plate
  y = Math.max(y + 24, h - 120); g.fillStyle = '#ffc22e'; rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 82, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  nightBand(g, w, 0, h, 29); frame(g, w, h);
  text(g, T('cast'), w / 2, 92, 54, { font: FD, weight: 400, color: '#fff', stroke: '#e8344e', sw: 13, max: iw - 10 });
  // Kurobane
  const rg = g.createRadialGradient(w / 2, 320, 20, w / 2, 320, 230); rg.addColorStop(0, 'rgba(255,90,120,.45)'); rg.addColorStop(1, 'rgba(255,90,120,0)'); g.fillStyle = rg; g.fillRect(0, 110, w, 420);
  pic(g, 'tengu', w / 2, 324, 320, { shadow: 'rgba(0,0,0,.4)' });
  g.fillStyle = INK; rr(g, m + 10, 494, iw - 20, 66, 33); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; rr(g, m + 16, 500, iw - 32, 54, 27); g.stroke();
  text(g, T('kuro'), w / 2, 528, 34, { color: '#ffd23f', max: iw - 70 });
  let y = 576 + para(g, T('kuroL'), w / 2, 576, iw - 30, 28, { color: '#f2ecff' }) + 18;
  // the yokai
  const yy0 = y; y = section(g, m, yy0, iw, g => {
  y += 20; heading(g, T('yk'), m + 18, y, iw - 36, '#7a3fd0'); y += 80;
  const cell = (k, cx, ih) => pic(g, k, cx, y + 52, ih);
  const nm = (k, cx) => text(g, T(k), cx, y + 118, 24, { color: '#3a2a6a', max: iw / 3 - 8 });
  cell('wisp', m + iw / 6 + 6, 96); cell('tanuki', m + iw / 2, 98); cell('daruma', m + iw * 5 / 6 - 6, 96);
  nm('nW', m + iw / 6 + 6); nm('nT', m + iw / 2); nm('nD', m + iw * 5 / 6 - 6);
  y += 144;
  g.fillStyle = '#e3f7e8'; rr(g, m + 18, y, iw - 36, 52, 26); g.fill();
  text(g, '○  ' + T('over'), w / 2, y + 27, 31, { color: '#1f8a4a', max: iw - 60 });
  y += 70;
  // the two that can't be beaten side by side, standing on one line (こあ2 2026-12-15「レイアウトをバランスよく」): each name with
  // its own note under it (the oni can't be jumped over, the kasa-obake comes only in ARCADE mode), then one red band for
  // both, the twin of the green one above
  const cL = m + iw * 0.27, cR = m + iw * 0.73, cw = iw / 2 - 30, base = y + 150;
  g.fillStyle = 'rgba(58,42,106,.13)';
  for (const [cx, rx] of [[cL, 58], [cR, 36]]) { g.beginPath(); g.ellipse(cx, base + 2, rx, 7, 0, 0, Math.PI * 2); g.fill(); }
  pic(g, 'oni', cL, base - 74, 150);
  pic(g, 'kasa', cR, base - 52, 104);
  text(g, T('nO'), cL, base + 26, 27, { color: '#3a2a6a', max: cw });
  text(g, T('nK'), cR, base + 26, 27, { color: '#3a2a6a', max: cw });
  // the notes are one line where they fit at 17px or more (shrunk a little at most), else two at 20px; both chips grow
  // together so the pair stays even
  const noS = '× ' + T('noOver').replace(/\n/g, CAB.lang === 'ja' || /^zh/.test(CAB.lang) ? '' : ' '), tw = cw - 16;
  const wid = t => { g.save(); g.font = `800 20px ${fontFix(FB)}`; const v = g.measureText(t).width; g.restore(); return v; };
  const one = t => wid(t) * 17 / 20 <= tw, two = !one(noS) || !one(T('arc')), ch = two ? 60 : 36;
  const chip = (cx, t, bg, fg) => {
    g.fillStyle = bg; rr(g, cx - cw / 2 - 1, base + 44, cw + 2, ch, 18); g.fill();
    if (one(t)) text(g, t, cx, base + 44 + ch / 2, 20, { color: fg, max: tw });
    else para(g, t, cx, base + 44 + (ch - 2 * 20 * 1.2) / 2 + 1, tw, 20, { color: fg, lh: 1.2 });
  };
  chip(cL, noS, '#ffe6eb', '#d81b52');
  chip(cR, T('arc'), '#efe6ff', '#7a3fd0');
  const by = base + 56 + ch;
  g.fillStyle = '#ffe6eb'; rr(g, m + 18, by, iw - 36, 52, 26); g.fill();
  text(g, '×  ' + T('nKx'), w / 2, by + 27, 31, { color: '#d81b52', max: iw - 60 });
  return by + 66; });
  // score table
  y += 20; const sy0 = y; y = section(g, m, sy0, iw, g => {
  // the rows hang from the bottom of the heading band: each picture's top sits 12px under it, so the tall dango skewer
  // (taller since the 1UP box gained its second line, #6227) no longer pokes up into the band
  y += 20; y += heading(g, T('sc'), m + 18, y, iw - 36, '#e0700a') + 12 + 36;
  const row = (k, ih, label, pts, sub) => { pic(g, k, m + 66, y, ih); text(g, label, m + 116, sub ? y - 12 : y, 30, { align: 'left', max: iw - 280 }); if (sub) text(g, sub, m + 116, y + 22, 23, { align: 'left', color: '#7a6a8a', max: iw - 280 }); text(g, pts, w - m - 30, y, 32, { font: FDL, weight: 400, align: 'right', color: '#d81b52' }); y += ih * 0.5 + 46; };
  row('dango', 72, T('dango'), '50〜500', T('chain')); y -= 4; row('wisp', 54, T('kick'), '200〜'); y -= 8;
  text(g, T('item'), w / 2, y, 26, { color: '#7a6a8a', max: iw - 40 }); y += 48;
  [['kaki', 500], ['momo', 800], ['taiyaki', 1000], ['sakura', 2000], ['carrot', 5000]].forEach(([k, p], i) => { const cx = m + 52 + i * (iw - 104) / 4; pic(g, k, cx, y, k === 'carrot' ? 66 : k === 'taiyaki' ? 46 : 54); text(g, String(p), cx, y + 50, 21, { font: FDL, weight: 400, color: '#d81b52' }); });
  y += 76;
  g.fillStyle = '#fff0c4'; rr(g, m + 18, y, iw - 36, 78, 30); g.fill();
  text(g, '1UP  20000 · 50000 · 90000', w / 2, y + 27, 30, { color: '#a85200', max: iw - 64 });   // the numbers read the same in every language
  text(g, T('ext2'), w / 2, y + 57, 23, { color: '#c0701a', max: iw - 64 });
  return y + 96; });
  // the Mochi King looms at the bottom
  // his line has to end above the gold frame at the foot of the card: a three-line one (fr, id) lifts him a little into
  // the gap under the score table, and only past that does the line shrink
  const kq = (/^(ja|zh|zh-TW)$/.test(CAB.lang) ? '「' : '“') + T('kingQ') + (/^(ja|zh|zh-TW)$/.test(CAB.lang) ? '」' : '”');
  const qh = s => para(g, kq, 0, 0, 210, s, { measure: true, lh: 1.18 });
  const end = y; y = Math.max(y + 10, h - 270);
  { const top = y - 18; y = Math.max(top, Math.min(y, h - 34 - 108 - qh(28))); }
  let qs = 28; while (qs > 22 && y + 108 + qh(qs) > h - 34) qs--;
  const kg = g.createRadialGradient(w / 2 - 80, y + 130, 10, w / 2 - 80, y + 130, 220); kg.addColorStop(0, 'rgba(232,52,78,.6)'); kg.addColorStop(1, 'rgba(232,52,78,0)'); g.fillStyle = kg; { const t = Math.max(y - 30, end); g.fillRect(14, t, w - 28, y + 260 - t); }
  pic(g, 'king', w / 2 - 96, y + 128, 220, { shadow: 'rgba(0,0,0,.5)' });
  text(g, T('king'), w / 2 + 112, y + 72, 36, { color: '#ffd23f', max: 210, stroke: INK, sw: 8 });
  para(g, kq, w / 2 + 112, y + 108, 210, qs, { color: '#ffd5dc', lh: 1.18 });
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a0e46'); gr.addColorStop(1, '#4a1f78'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  stars(g, 0, 0, w, h, 140, 5);
  // rays from the moon
  g.save(); g.globalAlpha = 0.12; g.fillStyle = '#ffe9a8'; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(w / 2, h * 0.5); const a = i / 16 * Math.PI * 2; g.lineTo(w / 2 + Math.cos(a) * w, h * 0.5 + Math.sin(a) * w); g.lineTo(w / 2 + Math.cos(a + 0.12) * w, h * 0.5 + Math.sin(a + 0.12) * w); g.fill(); } g.restore();
  moonDisc(g, w / 2, h * 0.5, h * 0.42);
  // the cast at the ends
  pic(g, 'pyonJ', w * 0.12, h * 0.52, h * 0.92, { shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'dango', w * 0.215, h * 0.56, h * 0.62, { rot: 0.3 });
  pic(g, 'tengu', w * 0.88, h * 0.52, h * 0.9, { shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'wisp', w * 0.775, h * 0.66, h * 0.34);
  const sz = logo(g, w / 2, h * 0.42, w * 0.5, h * 0.5);
  text(g, 'DANGO COLLECTOR', w / 2, h * 0.42 + sz * 0.72, h * 0.12, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: h * 0.035, ls: 6 });
  if (CAB.lang !== 'en') text(g, T('tag'), w / 2, h * 0.9, h * 0.075, { color: '#f2ecff', max: w * 0.4 });
  // edge vignette: lightbox falloff
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (canvas has the cabinet's front on the right; the upper right is cut away for the screen):
// a tall night print — the moon with the Mochi King's shadow in it, Tsukimi leaping across, gold cloud bands, the tengu,
// the dango scattered like stars, and the yokai coming up out of the blue-sea waves (こあ 2026-12-11「アート性の高い側面」)
function side(g, w, h, s, safe) {
  const K = window.BBArt; if (!K) return;
  const I = CAB.img;
  K.vgrad(g, 0, 0, w, h, [[0, '#070726'], [0.3, '#15125a'], [0.55, '#2b1a6a'], [0.72, '#1a2a6e'], [1, '#081a3a']]);
  // washi fibres
  { const r = K.rnd(11); g.save(); g.strokeStyle = 'rgba(255,240,210,.035)'; for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 60; g.lineWidth = 0.6 + r(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y + (r() - 0.5) * 20, x + l, y + (r() - 0.5) * 12); g.stroke(); } g.restore(); }
  K.stars(g, 0, 0, w, h * 0.62, 150, 5, '#fff6d8');
  // the moon: a halo, gold rings, the disc, and the Mochi King's shadow in it
  const mx = w * 0.43, my = h * 0.165, mr = w * 0.4;
  K.glow(g, mx, my, mr * 2.1, 'rgba(255,214,140,.5)', 0.8);
  g.save(); g.strokeStyle = 'rgba(232,196,103,.55)'; for (const [k, lw] of [[1.18, 3], [1.32, 1.5], [1.5, 1]]) { g.lineWidth = lw; g.beginPath(); g.arc(mx, my, mr * k, 0, 7); g.stroke(); } g.restore();
  moonDisc(g, mx, my, mr);
  K.tint(g, I.king, mx + mr * 0.08, my + mr * 0.12, mr * 1.25, 'rgba(70,40,90,.78)');
  // gold cloud bands across the moon's foot and down the sky
  const gold = '#e6b34e', goldInk = '#6e3f10';
  let cs = 3; const band = (x, y, bw, bh) => K.cloud(g, x, y, bw, bh * 1.3, ['#fff0b8', gold, '#c88a2a'], goldInk, cs++);
  band(-w * 0.2, h * 0.255, w * 0.78, h * 0.028); band(w * 0.32, h * 0.29, w * 0.6, h * 0.022);
  // Tsukimi leaping across the moon
  pic(g, 'pyonJ', w * 0.56, h * 0.215, w * 0.5, { rot: 0.12, shadow: 'rgba(20,0,40,.55)' });
  // the tengu riding a cloud, fan up
  band(w * 0.02, h * 0.405, w * 0.62, h * 0.03);
  pic(g, 'tengu', w * 0.3, h * 0.37, w * 0.38, { shadow: 'rgba(20,0,40,.5)' });
  band(-w * 0.1, h * 0.46, w * 0.5, h * 0.02);
  // far off: a bamboo grove on the left, the castle roofs on the right, in the night's own colour
  { const r = K.rnd(41); g.save(); g.fillStyle = 'rgba(10,8,48,.75)';
    for (let i = 0; i < 6; i++) { const x = w * (0.01 + i * 0.045 + r() * 0.02), bw = w * (0.018 + r() * 0.012), top = h * (0.42 + r() * 0.08); g.fillRect(x, top, bw, h * 0.3);
      for (let y = top + h * 0.03; y < h * 0.7; y += h * (0.03 + r() * 0.02)) g.fillRect(x - bw * 0.2, y, bw * 1.4, bw * 0.25);
      for (let k = 0; k < 3; k++) { const ly = top + r() * h * 0.15, d = r() < 0.5 ? -1 : 1; g.beginPath(); g.moveTo(x + bw / 2, ly); g.quadraticCurveTo(x + bw / 2 + d * w * 0.06, ly - h * 0.005, x + bw / 2 + d * w * 0.1, ly + h * 0.012); g.quadraticCurveTo(x + bw / 2 + d * w * 0.05, ly + h * 0.004, x + bw / 2, ly + h * 0.006); g.fill(); } }
    // castle roofs: three tiers with curling eaves
    const cx = w * 0.84, base = h * 0.665; [[0.3, 0.03], [0.22, 0.026], [0.14, 0.022]].forEach(([rw, rh], i) => { const y = base - i * h * 0.03, hw = w * rw / 2;
      g.beginPath(); g.moveTo(cx - hw * 1.15, y); g.quadraticCurveTo(cx - hw * 0.7, y - h * 0.004, cx - hw * 0.45, y - h * rh); g.lineTo(cx + hw * 0.45, y - h * rh); g.quadraticCurveTo(cx + hw * 0.7, y - h * 0.004, cx + hw * 1.15, y); g.closePath(); g.fill(); g.fillRect(cx - hw * 0.6, y, hw * 1.2, h * 0.012); });
    g.restore(); }
  // the dango and fruit scattered like falling stars
  { const r = K.rnd(29); const ks = ['dango', 'dango', 'kaki', 'momo', 'sakura', 'dango', 'taiyaki', 'dango'];
    ks.forEach((k, i) => { const x = w * (0.12 + r() * 0.74), y = h * (0.47 + i * 0.012 + r() * 0.05); g.save(); g.strokeStyle = 'rgba(255,240,200,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - w * 0.08, y - w * 0.16); g.lineTo(x, y); g.stroke(); g.restore(); pic(g, k, x, y, w * (k === 'dango' ? 0.13 : 0.09), { rot: r() - 0.5 }); }); }
  // the title
  // (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.575, F = K.fit(safe, w, ly - w * 0.16, ly + w * 0.2);
  // the letter row is fitted, the "!"'s pop lines reach past it on the right: keep the row narrower and a little left
  const sz = logo(g, F.cx - F.w * 0.06, ly, Math.min(w * 0.9, F.w * 0.88), w * 0.17);
  text(g, 'DANGO COLLECTOR', F.cx, ly + sz * 0.8, w * 0.045, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: w * 0.012, ls: 4, max: F.w * 0.88 });
  // the sea: blue-sea waves rising to the foot, gold-lined
  const sy = h * 0.68;
  g.save(); g.beginPath(); g.moveTo(0, sy + h * 0.03); g.bezierCurveTo(w * 0.3, sy - h * 0.02, w * 0.6, sy + h * 0.05, w, sy); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.clip();
  K.seigaiha(g, 0, sy - h * 0.03, w, h * 0.4, w * 0.11, ['#173a8a', '#1f4fa8', '#2b66c4', '#173a8a', '#0f2a6a'], 'rgba(230,179,78,.6)');
  K.vgrad(g, 0, sy, w, h * 0.35, [[0, 'rgba(8,10,40,0)'], [1, 'rgba(4,6,24,.55)']]);
  g.restore();
  g.save(); g.strokeStyle = gold; g.lineWidth = w * 0.012; g.beginPath(); g.moveTo(0, sy + h * 0.03); g.bezierCurveTo(w * 0.3, sy - h * 0.02, w * 0.6, sy + h * 0.05, w, sy); g.stroke(); g.restore();
  // the yokai rising out of the waves: the oni big at the back, the little ones riding the crests
  K.glow(g, w * 0.3, h * 0.78, w * 0.5, 'rgba(120,160,255,.35)', 0.8);
  pic(g, 'oni', w * 0.32, h * 0.775, w * 0.56, { shadow: 'rgba(0,0,30,.6)' });
  pic(g, 'kasa', w * 0.78, h * 0.735, w * 0.22, { rot: 0.15, shadow: 'rgba(0,0,30,.5)' });
  K.glow(g, w * 0.66, h * 0.86, w * 0.18, 'rgba(120,200,255,.6)');
  pic(g, 'wisp', w * 0.66, h * 0.86, w * 0.14);
  pic(g, 'tanuki', w * 0.2, h * 0.9, w * 0.2, { rot: -0.1 });
  pic(g, 'daruma', w * 0.86, h * 0.93, w * 0.16, { rot: 0.1 });
  // a red seal
  g.save(); g.translate(w * 0.5, h * 0.955); g.rotate(-0.06); g.fillStyle = '#d8323a'; g.fillRect(-w * 0.07, -w * 0.07, w * 0.14, w * 0.14);
  g.strokeStyle = '#fff2e0'; g.lineWidth = w * 0.008; g.strokeRect(-w * 0.058, -w * 0.058, w * 0.116, w * 0.116);
  g.fillStyle = '#fff2e0'; g.font = `900 ${w * 0.09}px 'Hiragino Mincho ProN', 'Yu Mincho', serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('月', 0, w * 0.004); g.restore();
  K.vignette(g, w, h, 0.35);
  K.grain(g, w, h, 5000, 0.06, 7);
}
function panel(g, w, h, L) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d1450'); gr.addColorStop(1, '#0d0a24'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  stars(g, 0, 0, w, h, 90, 17);
  // a band of dango along the front edge
  const cols = ['#ff3d6e', '#ffc22e', '#22b8e8']; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, h - 26 - i * 9, w, 6); });
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  // lever plate
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(0, -110); g.lineTo(10, -94); g.lineTo(-10, -94); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 132, 30, { color: '#fff', max: 260 });
  const lab = (xy, s, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + dy, 30, { color: col, max: 200 }); };
  lab(L.a, 'A  ' + T('jp'), '#ffd23f'); lab(L.b, 'B  ' + T('fn'), '#5fd6ff');
  pic(g, 'fan', X(L.b[0]) + 120, Y(L.b[1]) - 30, 90, { rot: 0.3, alpha: 0.9 });
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.5, h * 0.72, w * 0.2, 70);
  pic(g, 'pyonS', w * 0.355, h * 0.7, 96); pic(g, 'dango', w * 0.645, h * 0.71, 88, { rot: 0.4 });
}

window.MOCHI_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,   // the game's title screen turns this into dot art
  card(g, w, h, s) { (s === 'L' ? cardHow : cardCast)(g, w, h); },
  panel,
});
})();
