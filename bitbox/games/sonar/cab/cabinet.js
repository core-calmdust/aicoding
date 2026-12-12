/* DEEP SONAR — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art, the
   control panel overlay and the printed logo (the cabinet's front shows it). Painted in code (no pictures to wait for),
   in the game's colours: the attack sub PEARL, the IRON TIDE's machines and the five depths of claude/bitbox-sonar-spec.md
   §6; the cards are set in print fonts in the player's language. Registered as BB_CABS.sonar (app.js takes a game's cab
   from there when the game itself has none). こあ 2026-12-11「Deep〜は丸ごと作り替える」「インストとパネル作って」. */
(function () {
'use strict';
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { tag: '暗闇の海で ソナーを打て！', how: 'あそびかた', s1: 'Bでソナー。\n輪が暗闇の敵を\n照らしてロック', s2: 'もう一度Bで\nサルボ！ロックした\n敵へ魚雷を一斉発射', s3: 'ソナーの音は\n敵にも聞こえる。\n目を覚まして\n襲ってくるぞ！', ctl: 'そうさ', mv: '8方向に移動', tp: '魚雷', sn: 'ソナー', snS: 'ソナー・サルボ', airN: 'AIRは時間で減る。\n泡やカプセルで回復。\n0になるとミス', pw: 'Pを取ると魚雷が増える（3段）', cast: 'キャラクター', pearl: '攻撃潜水艇 PEARL', pearlL: '海底を占拠した IRON TIDE の\n基地 ABYSSAL-1 へ潜れ！', foes: '敵軍団 IRON TIDE', cargoL: '倒すと\nPかAIRを\n落とす', touch: '敵や弾に当たるとミス！', sc: '得点表', salvo: 'サルボで倒した\nk体目は×k（最大×8）', perfect: '4体以上ロックして全滅で\nPERFECT SALVO\n（ロック数×1000）', airB: '面クリアで AIRの残り×100', ext: '20000・60000点、以後60000点ごとに1UP', boss: '5つの深さに 5体の巨大兵器', bossQ: 'ここから先は 我らの海だ。', play: '1プレイ' },
  en: { tag: 'Ping the dark sea!', how: 'HOW TO PLAY', s1: 'B fires a sonar ping. The ring lights up foes in the dark and locks on', s2: 'B again for a SALVO: torpedoes at every locked foe!', s3: 'The enemy hears the ping too. It wakes them up and they come for you!', ctl: 'CONTROLS', mv: 'Move in 8 directions', tp: 'Torpedo', sn: 'Sonar', snS: 'Sonar · Salvo', airN: 'AIR runs down. Bubbles and capsules refill it. Empty means a life lost', pw: 'Grab P for more torpedoes (3 levels)', cast: 'CHARACTERS', pearl: 'Attack sub PEARL', pearlL: 'Dive to ABYSSAL-1, the base of the IRON TIDE that seized the sea floor!', foes: 'THE IRON TIDE', cargoL: 'Drops P or AIR', touch: 'Hit a foe or a shot and you lose a life!', sc: 'SCORE', salvo: 'The k-th foe a salvo sinks scores ×k (up to ×8)', perfect: 'Lock 4 or more and sink them all: PERFECT SALVO (locks ×1000)', airB: 'Stage clear: AIR left ×100', ext: 'Extra life at 20000, 60000, then every 60000', boss: 'Five depths, five giant war machines', bossQ: 'Beyond here, the sea is ours.', play: '1 PLAY' },
  zh: { tag: '在黑暗的海里打出声呐！', how: '玩法', s1: '按B发出声呐，光环照亮黑暗中的敌人并锁定', s2: '再按B齐射！向所有锁定的敌人发射鱼雷', s3: '敌人也听得见声呐，会被惊醒扑过来！', ctl: '操作', mv: '8方向移动', tp: '鱼雷', sn: '声呐', snS: '声呐・齐射', airN: 'AIR随时间减少。气泡和胶囊可以补充，归零就失误', pw: '拿到P鱼雷变多（3级）', cast: '角色', pearl: '攻击潜艇 PEARL', pearlL: '潜向占领海底的 IRON TIDE 基地 ABYSSAL-1！', foes: '敌军 IRON TIDE', cargoL: '击毁后掉落P或AIR', touch: '碰到敌人或子弹就会失误！', sc: '得分表', salvo: '齐射击毁的第k个×k（最多×8）', perfect: '锁定4个以上并全灭：PERFECT SALVO（锁定数×1000）', airB: '过关：剩余AIR×100', ext: '20000・60000分奖命，之后每60000分', boss: '五个深度，五台巨型兵器', bossQ: '从这里开始，是我们的海。', play: '1局' },
  'zh-TW': { tag: '在黑暗的海裡打出聲納！', how: '玩法', s1: '按B發出聲納，光環照亮黑暗中的敵人並鎖定', s2: '再按B齊射！向所有鎖定的敵人發射魚雷', s3: '敵人也聽得見聲納，會被驚醒撲過來！', ctl: '操作', mv: '8方向移動', tp: '魚雷', sn: '聲納', snS: '聲納・齊射', airN: 'AIR隨時間減少。氣泡和膠囊可以補充，歸零就失誤', pw: '拿到P魚雷變多（3級）', cast: '角色', pearl: '攻擊潛艇 PEARL', pearlL: '潛向佔領海底的 IRON TIDE 基地 ABYSSAL-1！', foes: '敵軍 IRON TIDE', cargoL: '擊毀後掉落P或AIR', touch: '碰到敵人或子彈就會失誤！', sc: '得分表', salvo: '齊射擊毀的第k個×k（最多×8）', perfect: '鎖定4個以上並全滅：PERFECT SALVO（鎖定數×1000）', airB: '過關：剩餘AIR×100', ext: '20000・60000分獎命，之後每60000分', boss: '五個深度，五台巨型兵器', bossQ: '從這裡開始，是我們的海。', play: '1局' },
  ko: { tag: '어둠의 바다에 소나를 쏴라!', how: '플레이 방법', s1: 'B로 소나. 고리가 어둠 속 적을 비추고 록온한다', s2: '다시 B로 일제 사격! 록온한 적에게 어뢰 발사', s3: '소나 소리는 적에게도 들린다. 깨어나서 덤벼든다!', ctl: '조작', mv: '8방향 이동', tp: '어뢰', sn: '소나', snS: '소나・일제 사격', airN: 'AIR는 시간이 지나면 줄어든다. 거품과 캡슐로 회복. 0이 되면 미스', pw: 'P를 먹으면 어뢰가 늘어난다(3단계)', cast: '캐릭터', pearl: '공격 잠수정 PEARL', pearlL: '해저를 점령한 IRON TIDE의 기지 ABYSSAL-1로 잠항하라!', foes: '적 군단 IRON TIDE', cargoL: '격파하면 P나 AIR를 떨어뜨린다', touch: '적이나 탄에 닿으면 미스!', sc: '점수표', salvo: '일제 사격으로 k번째 격파 ×k (최대 ×8)', perfect: '4기 이상 록온해 전멸: PERFECT SALVO (록온 수×1000)', airB: '스테이지 클리어: 남은 AIR×100', ext: '20000・60000점에 1UP, 이후 60000점마다', boss: '다섯 깊이에 다섯 거대 병기', bossQ: '여기서부터는 우리의 바다다.', play: '1플레이' },
  es: { tag: '¡Lanza el sonar en el mar oscuro!', how: 'CÓMO JUGAR', s1: 'B lanza un pulso de sonar. El anillo revela enemigos en la oscuridad y los fija', s2: '¡B otra vez para la SALVA: torpedos a cada enemigo fijado!', s3: 'El enemigo también oye el sonar. ¡Despierta y va a por ti!', ctl: 'CONTROLES', mv: 'Moverse en 8 direcciones', tp: 'Torpedo', sn: 'Sonar', snS: 'Sonar · Salva', airN: 'El AIRE se agota. Burbujas y cápsulas lo recargan. Sin aire, pierdes una vida', pw: 'Coge P para más torpedos (3 niveles)', cast: 'PERSONAJES', pearl: 'Submarino PEARL', pearlL: '¡Bájate hasta ABYSSAL-1, la base de la IRON TIDE que tomó el fondo del mar!', foes: 'LA IRON TIDE', cargoL: 'Suelta P o AIRE', touch: '¡Si te toca un enemigo o un disparo, pierdes una vida!', sc: 'PUNTOS', salvo: 'El enemigo n.º k hundido por la salva vale ×k (hasta ×8)', perfect: 'Fija 4 o más y húndelos todos: PERFECT SALVO (fijados ×1000)', airB: 'Fase superada: AIRE restante ×100', ext: 'Vida extra a 20000, 60000 y cada 60000', boss: 'Cinco profundidades, cinco máquinas de guerra', bossQ: 'De aquí en adelante, el mar es nuestro.', play: '1 PARTIDA' },
  fr: { tag: 'Lance le sonar dans la mer obscure !', how: 'COMMENT JOUER', s1: 'B lance une onde sonar. L’anneau révèle les ennemis dans le noir et les verrouille', s2: 'Encore B pour la SALVE : des torpilles sur chaque cible verrouillée !', s3: 'L’ennemi entend le sonar aussi. Il se réveille et fonce sur toi !', ctl: 'COMMANDES', mv: 'Se déplacer dans 8 directions', tp: 'Torpille', sn: 'Sonar', snS: 'Sonar · Salve', airN: 'L’AIR baisse. Bulles et capsules le rechargent. À zéro, une vie perdue', pw: 'Prends P pour plus de torpilles (3 niveaux)', cast: 'PERSONNAGES', pearl: 'Sous-marin PEARL', pearlL: 'Plonge jusqu’à ABYSSAL-1, la base de l’IRON TIDE qui a pris le fond des mers !', foes: 'L’IRON TIDE', cargoL: 'Lâche P ou AIR', touch: 'Touché par un ennemi ou un tir : une vie perdue !', sc: 'POINTS', salvo: 'Le k-ième ennemi coulé par la salve vaut ×k (jusqu’à ×8)', perfect: 'Verrouille-en 4 ou plus et coule-les tous : PERFECT SALVO (cibles ×1000)', airB: 'Niveau fini : AIR restant ×100', ext: 'Vie en plus à 20000, 60000, puis tous les 60000', boss: 'Cinq profondeurs, cinq machines de guerre', bossQ: 'Au-delà, la mer est à nous.', play: '1 PARTIE' },
  pt: { tag: 'Dispare o sonar no mar escuro!', how: 'COMO JOGAR', s1: 'B dispara o sonar. O anel revela os inimigos no escuro e trava a mira', s2: 'B de novo para a SALVA: torpedos em cada inimigo travado!', s3: 'O inimigo também ouve o sonar. Ele acorda e vem atrás de você!', ctl: 'CONTROLES', mv: 'Mover em 8 direções', tp: 'Torpedo', sn: 'Sonar', snS: 'Sonar · Salva', airN: 'O AR acaba com o tempo. Bolhas e cápsulas recarregam. Sem ar, perde uma vida', pw: 'Pegue P para mais torpedos (3 níveis)', cast: 'PERSONAGENS', pearl: 'Submarino PEARL', pearlL: 'Mergulhe até ABYSSAL-1, a base da IRON TIDE que tomou o fundo do mar!', foes: 'A IRON TIDE', cargoL: 'Solta P ou AR', touch: 'Tocar um inimigo ou um tiro custa uma vida!', sc: 'PONTOS', salvo: 'O k-ésimo inimigo afundado pela salva vale ×k (até ×8)', perfect: 'Trave 4 ou mais e afunde todos: PERFECT SALVO (travados ×1000)', airB: 'Fase concluída: AR restante ×100', ext: 'Vida extra em 20000, 60000 e a cada 60000', boss: 'Cinco profundezas, cinco máquinas de guerra', bossQ: 'Daqui em diante, o mar é nosso.', play: '1 JOGO' },
  de: { tag: 'Sende Sonar ins dunkle Meer!', how: 'SPIELANLEITUNG', s1: 'B sendet einen Sonarimpuls. Der Ring zeigt Feinde im Dunkeln und erfasst sie', s2: 'Nochmal B für die SALVE: Torpedos auf jedes erfasste Ziel!', s3: 'Der Feind hört das Sonar auch. Er wacht auf und greift an!', ctl: 'STEUERUNG', mv: 'In 8 Richtungen bewegen', tp: 'Torpedo', sn: 'Sonar', snS: 'Sonar · Salve', airN: 'Die LUFT nimmt ab. Blasen und Kapseln füllen sie auf. Leer kostet ein Leben', pw: 'P sammeln für mehr Torpedos (3 Stufen)', cast: 'FIGUREN', pearl: 'Angriffs-U-Boot PEARL', pearlL: 'Tauche bis ABYSSAL-1, zur Basis der IRON TIDE, die den Meeresgrund besetzt hat!', foes: 'DIE IRON TIDE', cargoL: 'Lässt P oder LUFT fallen', touch: 'Feind oder Schuss berührt: ein Leben weg!', sc: 'PUNKTE', salvo: 'Der k-te Feind einer Salve zählt ×k (bis ×8)', perfect: '4 oder mehr erfassen und alle versenken: PERFECT SALVO (Ziele ×1000)', airB: 'Level geschafft: Rest-LUFT ×100', ext: 'Extraleben bei 20000, 60000, dann alle 60000', boss: 'Fünf Tiefen, fünf riesige Kriegsmaschinen', bossQ: 'Ab hier gehört das Meer uns.', play: '1 SPIEL' },
  ru: { tag: 'Пингуй тёмное море!', how: 'КАК ИГРАТЬ', s1: 'B — импульс сонара. Кольцо высвечивает врагов в темноте и берёт их в захват', s2: 'Ещё раз B — ЗАЛП: торпеды в каждую цель!', s3: 'Враги тоже слышат сонар. Они просыпаются и нападают!', ctl: 'УПРАВЛЕНИЕ', mv: 'Движение в 8 сторон', tp: 'Торпеда', sn: 'Сонар', snS: 'Сонар · Залп', airN: 'ВОЗДУХ убывает. Пузыри и капсулы его пополняют. Кончился — минус жизнь', pw: 'Бери P — больше торпед (3 уровня)', cast: 'ПЕРСОНАЖИ', pearl: 'Подлодка PEARL', pearlL: 'Погружайся к ABYSSAL-1 — базе IRON TIDE, захватившей морское дно!', foes: 'IRON TIDE', cargoL: 'Роняет P или ВОЗДУХ', touch: 'Коснёшься врага или пули — потеряешь жизнь!', sc: 'ОЧКИ', salvo: 'k-й враг, потопленный залпом, — ×k (до ×8)', perfect: 'Захвати 4 и больше и потопи всех: PERFECT SALVO (цели ×1000)', airB: 'Уровень пройден: остаток ВОЗДУХА ×100', ext: 'Жизнь за 20000, 60000, затем каждые 60000', boss: 'Пять глубин, пять гигантских машин', bossQ: 'Дальше — наше море.', play: '1 ИГРА' },
  tr: { tag: 'Karanlık denize sonar at!', how: 'NASIL OYNANIR', s1: 'B sonar atar. Halka karanlıktaki düşmanları gösterir ve kilitler', s2: 'Yine B ile YAYLIM: kilitli her düşmana torpido!', s3: 'Düşman da sonarı duyar. Uyanıp üstüne gelir!', ctl: 'KONTROLLER', mv: '8 yöne hareket', tp: 'Torpido', sn: 'Sonar', snS: 'Sonar · Yaylım', airN: 'HAVA zamanla azalır. Kabarcık ve kapsüller doldurur. Biterse can gider', pw: 'P al, torpido artsın (3 seviye)', cast: 'KARAKTERLER', pearl: 'Saldırı denizaltısı PEARL', pearlL: 'Deniz tabanını ele geçiren IRON TIDE’ın üssü ABYSSAL-1’e dal!', foes: 'IRON TIDE', cargoL: 'P ya da HAVA düşürür', touch: 'Düşmana ya da mermiye değersen can gider!', sc: 'PUANLAR', salvo: 'Yaylımın batırdığı k’ıncı düşman ×k (en çok ×8)', perfect: '4 ya da daha fazla kilitle, hepsini batır: PERFECT SALVO (kilit ×1000)', airB: 'Bölüm bitti: kalan HAVA ×100', ext: '20000, 60000 ve her 60000’de ekstra can', boss: 'Beş derinlik, beş dev savaş makinesi', bossQ: 'Buradan ötesi bizim denizimiz.', play: '1 OYUN' },
  id: { tag: 'Tembakkan sonar di laut gelap!', how: 'CARA MAIN', s1: 'B menembakkan sonar. Cincinnya menerangi musuh dalam gelap dan menguncinya', s2: 'B lagi untuk SALVO: torpedo ke tiap musuh terkunci!', s3: 'Musuh juga mendengar sonar. Mereka bangun dan menyerang!', ctl: 'KONTROL', mv: 'Bergerak ke 8 arah', tp: 'Torpedo', sn: 'Sonar', snS: 'Sonar · Salvo', airN: 'UDARA terus berkurang. Gelembung dan kapsul mengisinya. Habis berarti kehilangan nyawa', pw: 'Ambil P untuk torpedo lebih banyak (3 tingkat)', cast: 'KARAKTER', pearl: 'Kapal selam PEARL', pearlL: 'Menyelamlah ke ABYSSAL-1, markas IRON TIDE yang merebut dasar laut!', foes: 'IRON TIDE', cargoL: 'Menjatuhkan P atau UDARA', touch: 'Tersentuh musuh atau peluru, nyawa hilang!', sc: 'SKOR', salvo: 'Musuh ke-k yang ditenggelamkan salvo ×k (maks ×8)', perfect: 'Kunci 4 atau lebih dan tenggelamkan semua: PERFECT SALVO (kunci ×1000)', airB: 'Tahap selesai: sisa UDARA ×100', ext: 'Nyawa ekstra di 20000, 60000, lalu tiap 60000', boss: 'Lima kedalaman, lima mesin perang raksasa', bossQ: 'Mulai dari sini, laut ini milik kami.', play: '1 MAIN' },
  hi: { tag: 'अंधेरे समुद्र में सोनार चलाओ!', how: 'कैसे खेलें', s1: 'B से सोनार। घेरा अंधेरे में दुश्मन दिखाकर उन्हें लॉक करता है', s2: 'फिर B से सैल्वो! हर लॉक दुश्मन पर टॉरपीडो', s3: 'दुश्मन भी सोनार सुनते हैं। वे जागकर हमला करते हैं!', ctl: 'नियंत्रण', mv: '8 दिशाओं में चलो', tp: 'टॉरपीडो', sn: 'सोनार', snS: 'सोनार · सैल्वो', airN: 'AIR घटती रहती है। बुलबुले और कैप्सूल भरते हैं। ख़त्म तो एक जान गई', pw: 'P लो, टॉरपीडो बढ़ेंगे (3 स्तर)', cast: 'किरदार', pearl: 'हमलावर पनडुब्बी PEARL', pearlL: 'समुद्र तल पर कब्ज़ा करने वाली IRON TIDE के अड्डे ABYSSAL-1 तक गोता लगाओ!', foes: 'IRON TIDE', cargoL: 'P या AIR गिराता है', touch: 'दुश्मन या गोली छूते ही एक जान गई!', sc: 'अंक', salvo: 'सैल्वो से डूबा k-वाँ दुश्मन ×k (अधिकतम ×8)', perfect: '4 या ज़्यादा लॉक कर सब डुबाओ: PERFECT SALVO (लॉक ×1000)', airB: 'स्तर पूरा: बची AIR ×100', ext: '20000, 60000 और फिर हर 60000 पर एक जान', boss: 'पाँच गहराइयाँ, पाँच विशाल युद्ध-मशीनें', bossQ: 'यहाँ से आगे समुद्र हमारा है।', play: '1 खेल' },
  ar: { tag: 'أطلق السونار في البحر المظلم!', how: 'طريقة اللعب', s1: 'B يطلق نبضة سونار. تكشف الحلقة الأعداء في الظلام وتقفل عليهم', s2: 'B مرة أخرى للرشقة: طوربيدات على كل هدف مقفل!', s3: 'العدو يسمع السونار أيضًا. يستيقظ وينقض عليك!', ctl: 'التحكم', mv: 'تحرك في 8 اتجاهات', tp: 'طوربيد', sn: 'سونار', snS: 'سونار · رشقة', airN: 'الهواء ينفد مع الوقت. الفقاعات والكبسولات تملؤه. إن نفد خسرت حياة', pw: 'التقط P لطوربيدات أكثر (3 مستويات)', cast: 'الشخصيات', pearl: 'الغواصة الهجومية PEARL', pearlL: 'اغطس إلى ABYSSAL-1 قاعدة IRON TIDE التي احتلت قاع البحر!', foes: 'IRON TIDE', cargoL: 'يُسقط P أو هواء', touch: 'لمس عدو أو طلقة يُفقدك حياة!', sc: 'النقاط', salvo: 'العدو رقم k الذي تغرقه الرشقة ×k (حتى ×8)', perfect: 'اقفل على 4 أو أكثر وأغرقهم كلهم: PERFECT SALVO (الأهداف ×1000)', airB: 'إنهاء المرحلة: الهواء المتبقي ×100', ext: 'حياة عند 20000 و60000 ثم كل 60000', boss: 'خمسة أعماق، خمس آلات حرب عملاقة', bossQ: 'من هنا فصاعدًا، البحر لنا.', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py sonar); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'DS Dela', " + SYS, FB = "'DS Round', " + SYS;
const FDL = "'DS Dela', sans-serif";   // numbers and Latin labels: always the print face
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: the fonts ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['DS Dela', 'cabfont-dela.woff2', '400'], ['DS Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

const INK = '#06121f';
const FONT = "'Arial Black', 'Helvetica Neue', system-ui, sans-serif";   // the DEEP SONAR logo
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = sz * 0.6; }
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); g.shadowBlur = 0; }
  g.fillStyle = o.color || INK; g.fillText(s, x, y); g.restore(); return sz;
}
// wrapped paragraph: CJK breaks anywhere (not before closing marks), others at spaces. Returns the height used.
function para(g, s, x, y, w, size, o = {}) {
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = /^(ja|zh|zh-TW)$/.test(CAB.lang);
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
  if (g.direction === 'rtl' && o.align === 'left') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}

/* ---------------- pieces ---------------- */
// the attack sub PEARL, nose to the right, centred at (x, y), length L
function sub(g, x, y, L, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); const s = L / 100;
  g.lineJoin = 'round'; g.lineWidth = 3.2 * s; g.strokeStyle = INK;
  // the light cone ahead
  { const gr = g.createRadialGradient(46 * s, 2 * s, 0, 46 * s, 2 * s, 160 * s); gr.addColorStop(0, 'rgba(255,250,200,.55)'); gr.addColorStop(1, 'rgba(255,250,200,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.beginPath(); g.moveTo(46 * s, 2 * s); g.lineTo(200 * s, -40 * s); g.lineTo(200 * s, 52 * s); g.closePath(); g.fill(); g.restore(); }
  // propeller and its guard
  g.fillStyle = '#2b3a4e'; g.beginPath(); g.ellipse(-50 * s, 0, 5 * s, 14 * s, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#c9d4e0'; for (const a of [-0.9, 0.9]) { g.beginPath(); g.ellipse(-54 * s, a * 7 * s, 3 * s, 7 * s, a, 0, 7); g.fill(); g.stroke(); }
  // tail fins
  g.fillStyle = '#e0a21a'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(-30 * s, d * 6 * s); g.lineTo(-48 * s, d * 20 * s); g.lineTo(-40 * s, d * 4 * s); g.closePath(); g.fill(); g.stroke(); }
  // hull
  const gr = g.createLinearGradient(0, -16 * s, 0, 16 * s); gr.addColorStop(0, '#ffe58a'); gr.addColorStop(0.45, '#ffc22e'); gr.addColorStop(1, '#c98a10');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-44 * s, -8 * s); g.bezierCurveTo(-30 * s, -18 * s, 30 * s, -18 * s, 46 * s, -4 * s); g.bezierCurveTo(52 * s, 2 * s, 46 * s, 12 * s, 30 * s, 15 * s); g.bezierCurveTo(0, 18 * s, -36 * s, 14 * s, -44 * s, 6 * s); g.closePath(); g.fill(); g.stroke();
  // a stripe and the hull plates
  g.fillStyle = '#ff4b3a'; g.beginPath(); g.moveTo(-40 * s, 2 * s); g.lineTo(40 * s, 2 * s); g.lineTo(38 * s, 6 * s); g.lineTo(-40 * s, 6 * s); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(6,18,31,.35)'; g.lineWidth = 1.2 * s; for (const px of [-20, 0, 20]) { g.beginPath(); g.moveTo(px * s, -15 * s); g.lineTo(px * s, 15 * s); g.stroke(); }
  // the tower with its periscope
  g.strokeStyle = INK; g.lineWidth = 3 * s; g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(-10 * s, -14 * s); g.lineTo(-6 * s, -26 * s); g.lineTo(14 * s, -26 * s); g.lineTo(20 * s, -14 * s); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(4 * s, -26 * s); g.lineTo(4 * s, -36 * s); g.lineTo(11 * s, -36 * s); g.stroke();
  // the viewport
  g.fillStyle = '#7ef3ff'; g.beginPath(); g.ellipse(32 * s, -4 * s, 7 * s, 6 * s, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(30 * s, -6 * s, 2 * s, 0, 7); g.fill();
  // the lamp
  g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(46 * s, 2 * s, 3 * s, 0, 7); g.fill(); g.stroke();
  g.restore();
}
// a moored mine: a spiked ball on its chain
function mine(g, x, y, r, chainTo) {
  g.save(); g.strokeStyle = 'rgba(10,20,30,.85)'; g.lineWidth = r * 0.12; g.setLineDash([r * 0.2, r * 0.12]); g.beginPath(); g.moveTo(x, y + r); g.lineTo(x, chainTo); g.stroke(); g.setLineDash([]);
  g.lineWidth = r * 0.14; g.strokeStyle = INK;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.lineTo(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35); g.stroke(); g.fillStyle = '#5a6a78'; g.beginPath(); g.arc(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35, r * 0.13, 0, 7); g.fill(); }
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); gr.addColorStop(0, '#8a9aaa'); gr.addColorStop(1, '#2a3440'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#ff3048'; g.beginPath(); g.arc(x, y - r * 0.2, r * 0.18, 0, 7); g.fill();
  const BB = window.BBArt; if (BB) BB.glow(g, x, y - r * 0.2, r * 0.9, 'rgba(255,48,72,.7)');
  g.restore();
}
// a glowing jelly
function jelly(g, x, y, r, col) {
  const BB = window.BBArt; if (BB) BB.glow(g, x, y, r * 3, col.replace(')', ',.45)').replace('rgb', 'rgba'));
  g.save(); g.strokeStyle = col; g.lineWidth = r * 0.08; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const tx = x + (i - 2.5) * r * 0.3; g.beginPath(); g.moveTo(tx, y + r * 0.2); g.bezierCurveTo(tx - r * 0.3, y + r * 1.2, tx + r * 0.3, y + r * 1.8, tx - r * 0.1, y + r * 2.6); g.stroke(); }
  const gr = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.75, 0, Math.PI, 0); g.quadraticCurveTo(x, y + r * 0.4, x - r, y); g.fill();
  g.restore();
}
// the walker DREADCLAW in silhouette, two red camera eyes
function dreadclaw(g, x, y, s) {
  g.save(); g.translate(x, y); g.fillStyle = '#0a1422'; g.strokeStyle = '#1e3a52'; g.lineWidth = s * 0.02;
  // legs
  for (const d of [-1, 1]) for (const k of [0.3, 0.7]) { g.beginPath(); g.moveTo(d * s * 0.2, 0); g.lineTo(d * s * (0.45 + k * 0.2), -s * 0.12); g.lineTo(d * s * (0.55 + k * 0.25), s * 0.38); g.lineTo(d * s * (0.5 + k * 0.25), s * 0.38); g.lineTo(d * s * (0.42 + k * 0.2), -s * 0.06); g.lineTo(d * s * 0.15, s * 0.06); g.closePath(); g.fill(); g.stroke(); }
  // body and claws
  g.beginPath(); g.ellipse(0, 0, s * 0.34, s * 0.18, 0, 0, 7); g.fill(); g.stroke();
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * s * 0.25, -s * 0.05); g.quadraticCurveTo(d * s * 0.5, -s * 0.35, d * s * 0.3, -s * 0.5); g.lineTo(d * s * 0.36, -s * 0.36); g.lineTo(d * s * 0.2, -s * 0.42); g.quadraticCurveTo(d * s * 0.38, -s * 0.28, d * s * 0.16, -s * 0.08); g.fill(); g.stroke(); }
  // periscope cameras
  for (const d of [-1, 1]) { g.fillRect(d * s * 0.08 - s * 0.015, -s * 0.34, s * 0.03, s * 0.2); g.beginPath(); g.arc(d * s * 0.08, -s * 0.34, s * 0.05, 0, 7); g.fill(); g.fillStyle = '#ff2a3a'; g.beginPath(); g.arc(d * s * 0.08, -s * 0.34, s * 0.025, 0, 7); g.fill(); g.fillStyle = '#0a1422';
    if (window.BBArt) window.BBArt.glow(g, d * s * 0.08, -s * 0.34, s * 0.14, 'rgba(255,42,58,.9)'); }
  g.restore();
}
// the printed logo: DEEP over SONAR, heavy and wide, steel-blue to aqua with an ink rim, sonar rings behind
function logo(g, cx, cy, maxW, size) {
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let sz = size; const fit = () => { g.font = `900 ${sz}px ${FONT}`; return g.measureText('SONAR').width * 1.12; }; while (fit() > maxW && sz > 8) sz -= 1;
  // rings
  g.strokeStyle = 'rgba(126,243,255,.55)'; for (let i = 1; i <= 3; i++) { g.lineWidth = sz * 0.04; g.beginPath(); g.ellipse(cx, cy, sz * (1.1 + i * 0.45), sz * (0.55 + i * 0.25), 0, 0, 7); g.stroke(); }
  const word = (t, y, z, grad) => { g.font = `900 ${z}px ${FONT}`; g.save(); g.translate(cx, y); g.scale(1.12, 1);
    g.strokeStyle = INK; g.lineWidth = z * 0.26; g.strokeText(t, 0, z * 0.06); g.strokeText(t, 0, 0);
    g.strokeStyle = '#ffffff'; g.lineWidth = z * 0.1; g.strokeText(t, 0, 0);
    const gr = g.createLinearGradient(0, -z * 0.5, 0, z * 0.5); grad.forEach(([k, c]) => gr.addColorStop(k, c)); g.fillStyle = gr; g.fillText(t, 0, 0);
    g.restore(); };
  word('DEEP', cy - sz * 0.5, sz * 0.62, [[0, '#ffe58a'], [1, '#ffb21e']]);
  word('SONAR', cy + sz * 0.32, sz, [[0, '#e6fdff'], [0.45, '#7ef3ff'], [0.55, '#1a7ad0'], [1, '#0b3a8a']]);
  g.restore(); return sz;
}

/* ---------------- the side: a depth chart from the surface to the abyss ---------------- */
const STAGES = [['WRECK SHELF', 0], ['MINE FOREST', 300], ['PIPELINE TRENCH', 900], ['IRON TIDE BASE', 2000], ['THE ABYSS', 4000]];
function side(g, w, h, s, safe) {
  const K = window.BBArt; if (!K) return;
  K.vgrad(g, 0, 0, w, h, [[0, '#2ab6d8'], [0.08, '#137aa8'], [0.3, '#0b3f78'], [0.55, '#07224a'], [0.78, '#040f26'], [1, '#010409']]);
  // the surface: a bright rippling band, light shafts slanting down
  { g.save(); g.globalCompositeOperation = 'lighter'; const r = K.rnd(3);
    for (let i = 0; i < 9; i++) { const x = r() * w * 1.2 - w * 0.1, bw = w * (0.04 + r() * 0.08); const gr = g.createLinearGradient(0, 0, 0, h * 0.45); gr.addColorStop(0, 'rgba(200,250,255,.28)'); gr.addColorStop(1, 'rgba(200,250,255,0)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + bw, 0); g.lineTo(x + bw + w * 0.35, h * 0.45); g.lineTo(x + w * 0.3, h * 0.45); g.closePath(); g.fill(); }
    g.restore();
    g.fillStyle = 'rgba(230,255,255,.55)'; for (let i = 0; i < 26; i++) { const x = (i * 37) % w, y = h * (0.006 + (i % 3) * 0.006); g.beginPath(); g.ellipse(x, y, w * 0.05, h * 0.002, 0, 0, 7); g.fill(); } }
  // the wreck of a battleship lying on the shelf
  { g.save(); g.fillStyle = 'rgba(4,30,56,.85)'; g.translate(w * 0.35, h * 0.2); g.rotate(-0.22);
    g.beginPath(); g.moveTo(-w * 0.55, 0); g.lineTo(w * 0.5, -h * 0.01); g.lineTo(w * 0.6, -h * 0.045); g.lineTo(w * 0.45, h * 0.035); g.lineTo(-w * 0.5, h * 0.04); g.closePath(); g.fill();
    g.fillRect(-w * 0.2, -h * 0.04, w * 0.25, h * 0.04); g.fillRect(-w * 0.1, -h * 0.07, w * 0.08, h * 0.03); g.fillRect(w * 0.1, -h * 0.035, w * 0.18, h * 0.012); g.fillRect(-w * 0.42, -h * 0.03, w * 0.16, h * 0.01);
    g.restore(); }
  // sonar rings rippling out from PEARL across the whole sheet, blips where they touch the enemy
  const sx = w * 0.42, sy = h * 0.3;
  { g.save(); for (let i = 1; i <= 7; i++) { g.strokeStyle = `rgba(126,243,255,${0.5 - i * 0.055})`; g.lineWidth = Math.max(1.5, w * 0.008 - i * 0.4); g.beginPath(); g.arc(sx, sy, w * 0.22 * i, 0, 7); g.stroke(); } g.restore(); }
  // the depth gauge down the back edge, the five depths marked
  { const top = h * 0.03, bot = h * 0.985, dy = d => top + (bot - top) * Math.pow(d / 6500, 0.55);
    g.save(); g.strokeStyle = 'rgba(255,194,46,.8)'; g.fillStyle = 'rgba(255,194,46,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.06, top); g.lineTo(w * 0.06, bot); g.stroke();
    for (let d = 0; d <= 6500; d += 100) { const y = dy(d), big = d % 500 === 0; g.beginPath(); g.moveTo(w * 0.06, y); g.lineTo(w * (big ? 0.1 : 0.08), y); g.lineWidth = big ? 2 : 1; g.stroke(); }
    g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const [name, d] of STAGES.concat([['', 6500]])) { const y = dy(d); g.font = `800 ${w * 0.03}px ${FONT}`; g.fillStyle = 'rgba(255,194,46,.95)'; g.fillText(d + 'M', w * 0.115, y); if (name) { g.font = `700 ${w * 0.022}px system-ui,sans-serif`; g.fillStyle = 'rgba(190,240,255,.8)'; g.fillText(name, w * 0.115, y + w * 0.035); } }
    g.restore(); }
  // the mine forest: kelp and moored mines
  { const r = K.rnd(9); g.save(); g.strokeStyle = 'rgba(20,70,60,.85)'; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const x = w * (0.15 + r() * 0.8), len = h * (0.12 + r() * 0.1), base = h * 0.56; g.lineWidth = w * 0.02; g.beginPath(); g.moveTo(x, base); for (let k = 1; k <= 10; k++) g.lineTo(x + Math.sin(k * 0.9 + i) * w * 0.03, base - len * k / 10); g.stroke(); }
    g.restore();
    mine(g, w * 0.24, h * 0.42, w * 0.06, h * 0.56); mine(g, w * 0.7, h * 0.47, w * 0.05, h * 0.56); mine(g, w * 0.86, h * 0.38, w * 0.04, h * 0.56); }
  // PEARL itself, diving
  sub(g, sx, sy, w * 0.72, 0.18);
  // a shoal of darts
  { g.save(); g.fillStyle = '#9fb0c0'; g.strokeStyle = INK; g.lineWidth = 1.5; const r = K.rnd(4); for (let i = 0; i < 6; i++) { const x = w * (0.55 + r() * 0.35), y = h * (0.13 + r() * 0.06); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.06, y - h * 0.003); g.lineTo(x + w * 0.065, y + h * 0.003); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff3048'; g.fillRect(x + w * 0.05, y - 1, 3, 2); g.fillStyle = '#9fb0c0'; } g.restore(); }
  // the title on the sea floor of the trench
  { const F = K.fit(safe, w, h * 0.615 - w * 0.2, h * 0.615 + w * 0.2); logo(g, F.cx, h * 0.615, Math.min(w * 0.82, F.w), w * 0.2); }   // inside what the cabinet shows (BBArt.fit)
  // pipelines and the IRON TIDE base wall, warning stripes and red windows
  { const y0 = h * 0.7; g.save(); g.fillStyle = '#0a1a2c'; g.fillRect(0, y0, w, h * 0.12);
    g.save(); g.beginPath(); g.rect(0, y0, w, h * 0.012); g.clip(); for (let x = -40; x < w + 40; x += 22) { g.fillStyle = '#ffc22e'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 11, y0); g.lineTo(x + 11 + 14, y0 + h * 0.012); g.lineTo(x + 14, y0 + h * 0.012); g.closePath(); g.fill(); } g.restore();
    for (let i = 0; i < 6; i++) { const x = w * (0.08 + i * 0.16), y = y0 + h * 0.03; g.fillStyle = '#ff3048'; g.fillRect(x, y, w * 0.07, h * 0.012); K.glow(g, x + w * 0.035, y + h * 0.006, w * 0.08, 'rgba(255,48,72,.5)'); }
    g.strokeStyle = '#2a4a66'; g.lineWidth = w * 0.025; for (const yy of [y0 + h * 0.07, y0 + h * 0.09]) { g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); }
    g.restore(); }
  dreadclaw(g, w * 0.5, h * 0.77, w * 0.75);
  // the abyss: great bones, glowing jellies, a gulper's eyes
  { g.save(); g.strokeStyle = 'rgba(190,200,210,.22)'; g.lineCap = 'round';
    g.lineWidth = w * 0.035; g.beginPath(); g.moveTo(-w * 0.1, h * 0.93); g.quadraticCurveTo(w * 0.5, h * 0.88, w * 1.1, h * 0.95); g.stroke();
    for (let i = 0; i < 6; i++) { const x = w * (0.05 + i * 0.18); g.lineWidth = w * 0.02; g.beginPath(); g.moveTo(x, h * 0.905 + Math.abs(i - 2.5) * h * 0.004); g.quadraticCurveTo(x + w * 0.1, h * 0.85, x + w * 0.02, h * 0.82); g.stroke(); }
    g.restore(); }
  jelly(g, w * 0.22, h * 0.86, w * 0.07, 'rgb(150,120,255)'); jelly(g, w * 0.8, h * 0.9, w * 0.05, 'rgb(90,255,200)'); jelly(g, w * 0.62, h * 0.835, w * 0.035, 'rgb(255,120,200)');
  for (const [x, y] of [[0.42, 0.965], [0.47, 0.962]]) { K.glow(g, w * x, h * y, w * 0.04, 'rgba(255,240,120,.9)'); g.fillStyle = '#fff8c0'; g.beginPath(); g.arc(w * x, h * y, w * 0.008, 0, 7); g.fill(); }
  // marine snow over everything
  { const r = K.rnd(31); g.fillStyle = 'rgba(220,240,255,.5)'; for (let i = 0; i < 260; i++) { g.globalAlpha = 0.2 + r() * 0.6; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 1.4, 0, 7); g.fill(); } g.globalAlpha = 1; }
  K.halftone(g, 0, h * 0.5, w, h * 0.5, w * 0.03, 'rgba(126,243,255,.08)', (x, y) => 1 - (y - h * 0.5) / (h * 0.5));
  K.vignette(g, w, h, 0.4);
  K.grain(g, w, h, 5000, 0.05, 41);
}

/* ---------------- the marquee: PEARL pinging across a dark sea, the title in its rings ---------------- */
function marquee(g, w, h) {
  const K = window.BBArt;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0e5a8e'); gr.addColorStop(0.5, '#072a58'); gr.addColorStop(1, '#020a1c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (K) {
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const x = w * (i / 6), g2 = g.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(200,250,255,.18)'); g2.addColorStop(1, 'rgba(200,250,255,0)'); g.fillStyle = g2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w * 0.04, 0); g.lineTo(x + w * 0.12, h); g.lineTo(x + w * 0.07, h); g.closePath(); g.fill(); } g.restore();
    g.save(); for (let i = 1; i <= 6; i++) { g.strokeStyle = `rgba(126,243,255,${0.45 - i * 0.06})`; g.lineWidth = 3; g.beginPath(); g.arc(w * 0.17, h * 0.55, h * 0.3 * i, 0, 7); g.stroke(); } g.restore();
  }
  sub(g, w * 0.17, h * 0.55, h * 1.1, -0.05);
  mine(g, w * 0.82, h * 0.42, h * 0.13, h * 1.1); mine(g, w * 0.93, h * 0.62, h * 0.09, h * 1.1);
  if (K) { jelly(g, w * 0.72, h * 0.62, h * 0.07, 'rgb(150,120,255)'); K.stars(g, 0, 0, w, h, 90, 3, 'rgba(220,240,255,.8)'); }
  logo(g, w * 0.5, h * 0.52, w * 0.42, h * 0.38);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}


/* ---------------- more of the cast, for the cards ---------------- */
// DART: a small torpedo drone, nose right
function dart(g, x, y, L, rot = 0, eye = false) {
  g.save(); g.translate(x, y); g.rotate(rot); const s = L / 60; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 2.6 * s;
  g.fillStyle = '#8a99a8'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(-18 * s, d * 3 * s); g.lineTo(-30 * s, d * 13 * s); g.lineTo(-24 * s, d * 2 * s); g.closePath(); g.fill(); g.stroke(); }
  const gr = g.createLinearGradient(0, -9 * s, 0, 9 * s); gr.addColorStop(0, '#d7e0ea'); gr.addColorStop(0.5, '#8d9cad'); gr.addColorStop(1, '#4a5868');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-26 * s, -6 * s); g.lineTo(16 * s, -7 * s); g.quadraticCurveTo(30 * s, 0, 16 * s, 7 * s); g.lineTo(-26 * s, 6 * s); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#ffc22e'; g.fillRect(-4 * s, -6.5 * s, 5 * s, 13 * s); g.strokeRect(-4 * s, -6.5 * s, 5 * s, 13 * s);
  g.fillStyle = eye ? '#ff2a3a' : '#7ef3ff'; g.beginPath(); g.arc(17 * s, -1 * s, 3.2 * s, 0, 7); g.fill(); g.stroke();
  if (eye && window.BBArt) window.BBArt.glow(g, 17 * s, -1 * s, 14 * s, 'rgba(255,42,58,.8)');
  g.restore();
}
// SPOTTER: a scout pod under a searchlight
function spotter(g, x, y, L) {
  g.save(); g.translate(x, y); const s = L / 70; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 2.6 * s;
  { const gr = g.createLinearGradient(-6 * s, 0, -70 * s, 0); gr.addColorStop(0, 'rgba(255,250,190,.75)'); gr.addColorStop(1, 'rgba(255,250,190,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-18 * s, -2 * s); g.lineTo(-72 * s, -22 * s); g.lineTo(-72 * s, 22 * s); g.closePath(); g.fill(); }
  g.fillStyle = '#3c4c60'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(10 * s, d * 10 * s); g.lineTo(28 * s, d * 20 * s); g.lineTo(30 * s, d * 12 * s); g.lineTo(18 * s, d * 6 * s); g.closePath(); g.fill(); g.stroke(); }
  const gr = g.createRadialGradient(-4 * s, -6 * s, 2 * s, 0, 0, 22 * s); gr.addColorStop(0, '#9fb2c6'); gr.addColorStop(1, '#2e3c4e');
  g.fillStyle = gr; g.beginPath(); g.ellipse(4 * s, 0, 22 * s, 14 * s, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#c3cfdb'; g.beginPath(); g.arc(-14 * s, -2 * s, 8 * s, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(-15 * s, -2 * s, 4.6 * s, 0, 7); g.fill();
  if (window.BBArt) window.BBArt.glow(g, -15 * s, -2 * s, 22 * s, 'rgba(255,250,190,.9)');
  g.fillStyle = '#ff3048'; g.beginPath(); g.arc(12 * s, -8 * s, 2.6 * s, 0, 7); g.fill();
  g.restore();
}
// HARDSUIT: an armoured diving soldier, only the visor lit
function hardsuit(g, x, y, H) {
  g.save(); g.translate(x, y); const s = H / 90; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 2.8 * s;
  const metal = (y0, y1) => { const gr = g.createLinearGradient(-20 * s, y0, 20 * s, y1); gr.addColorStop(0, '#a4743a'); gr.addColorStop(0.5, '#d9a24e'); gr.addColorStop(1, '#6a4420'); return gr; };
  // legs and arms
  g.fillStyle = '#7a5428'; for (const d of [-1, 1]) { rr(g, d * 9 * s - 7 * s, 14 * s, 14 * s, 26 * s, 5 * s); g.fill(); g.stroke(); rr(g, d * 9 * s - 9 * s, 36 * s, 18 * s, 9 * s, 4 * s); g.fill(); g.stroke(); }
  for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 26 * s, 0, 8 * s, 14 * s, d * 0.3, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#4a5868'; g.beginPath(); g.arc(d * 30 * s, 14 * s, 6 * s, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#7a5428'; }
  // body and the round helmet
  g.fillStyle = metal(-10 * s, 20 * s); rr(g, -19 * s, -10 * s, 38 * s, 30 * s, 10 * s); g.fill(); g.stroke();
  g.fillStyle = metal(-44 * s, -8 * s); g.beginPath(); g.arc(0, -26 * s, 19 * s, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#0a1a2c'; rr(g, -12 * s, -33 * s, 24 * s, 12 * s, 6 * s); g.fill(); g.stroke();
  g.fillStyle = '#7ef3ff'; rr(g, -9 * s, -30 * s, 18 * s, 6 * s, 3 * s); g.fill();
  if (window.BBArt) window.BBArt.glow(g, 0, -27 * s, 26 * s, 'rgba(126,243,255,.85)');
  for (const a of [-0.9, 0, 0.9]) { g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(Math.sin(a) * 19 * s, -26 * s - Math.cos(a) * 19 * s, 2.6 * s, 0, 7); g.fill(); }
  g.restore();
}
// GULPER: a moray in its rock hole, jaws open
function gulper(g, x, y, L) {
  g.save(); g.translate(x, y); const s = L / 80; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 2.6 * s;
  g.fillStyle = '#2a3442'; g.beginPath(); g.moveTo(-40 * s, 24 * s); g.quadraticCurveTo(-44 * s, -20 * s, -24 * s, -26 * s); g.quadraticCurveTo(-34 * s, 0, -30 * s, 24 * s); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#1a2230'; g.beginPath(); g.ellipse(-30 * s, 6 * s, 8 * s, 20 * s, 0, 0, 7); g.fill();
  const gr = g.createLinearGradient(0, -18 * s, 0, 18 * s); gr.addColorStop(0, '#6fb05a'); gr.addColorStop(1, '#2e5a2a');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-32 * s, 12 * s); g.quadraticCurveTo(-10 * s, 20 * s, 8 * s, 6 * s); g.lineTo(34 * s, 10 * s); g.lineTo(14 * s, 0); g.lineTo(34 * s, -12 * s); g.quadraticCurveTo(0, -22 * s, -32 * s, -4 * s); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(16 * s + i * 4.5 * s, -9 * s + i * 0.8 * s); g.lineTo(18 * s + i * 4.5 * s, -4 * s); g.lineTo(20 * s + i * 4.5 * s, -9 * s + i * 0.8 * s); g.fill(); }
  g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(2 * s, -10 * s, 4 * s, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(3 * s, -10 * s, 1.8 * s, 0, 7); g.fill();
  g.restore();
}
// CARGO POD: a supply capsule with a glowing hatch
function cargo(g, x, y, L) {
  g.save(); g.translate(x, y); const s = L / 70; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 2.6 * s;
  const gr = g.createLinearGradient(0, -16 * s, 0, 16 * s); gr.addColorStop(0, '#f0f3f6'); gr.addColorStop(1, '#8796a6');
  g.fillStyle = gr; rr(g, -32 * s, -16 * s, 64 * s, 32 * s, 15 * s); g.fill(); g.stroke();
  g.save(); rr(g, -32 * s, -16 * s, 64 * s, 32 * s, 15 * s); g.clip(); g.fillStyle = '#ffc22e'; for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(i * 12 * s, -16 * s); g.lineTo(i * 12 * s + 6 * s, -16 * s); g.lineTo(i * 12 * s - 4 * s, -9 * s); g.lineTo(i * 12 * s - 10 * s, -9 * s); g.fill(); } g.restore();
  g.fillStyle = '#2a3a4e'; rr(g, -12 * s, -4 * s, 24 * s, 14 * s, 4 * s); g.fill(); g.stroke();
  text(g, 'P', 0, 3.5 * s, 12 * s, { font: FDL, weight: 400, color: '#7ef3ff' });
  g.restore();
}
function bubble(g, x, y, r) {
  g.save(); g.strokeStyle = 'rgba(190,245,255,.95)'; g.lineWidth = Math.max(1.5, r * 0.14); g.fillStyle = 'rgba(126,243,255,.18)';
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, 7); g.fill(); g.restore();
}
// the lock-on reticle: four corner brackets and a dot
function reticle(g, x, y, r, col = '#ff3048') {
  g.save(); g.strokeStyle = col; g.lineWidth = Math.max(2, r * 0.14); g.lineCap = 'round';
  for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + dx * r, y + dy * r * 0.45); g.lineTo(x + dx * r, y + dy * r); g.lineTo(x + dx * r * 0.45, y + dy * r); g.stroke(); }
  g.fillStyle = col; g.beginPath(); g.arc(x, y, r * 0.1, 0, 7); g.fill(); g.restore();
}
// a torpedo with its bubble trail, heading along angle a
function torpedo(g, x, y, L, a) {
  g.save(); g.translate(x, y); g.rotate(a); const s = L / 40;
  for (let i = 1; i <= 4; i++) bubble(g, -14 * s - i * 7 * s, (i % 2 ? -1 : 1) * 2 * s, (4 - i * 0.6) * s);
  g.fillStyle = '#e8eef4'; g.strokeStyle = INK; g.lineWidth = 2 * s; rr(g, -14 * s, -3.4 * s, 26 * s, 6.8 * s, 3.4 * s); g.fill(); g.stroke();
  g.fillStyle = '#ff4b3a'; g.beginPath(); g.arc(12 * s, 0, 3.4 * s, -1.6, 1.6); g.fill(); g.restore();
}
function lever(g, x, y, H) {
  g.save(); const s = H / 140; g.strokeStyle = INK; g.lineWidth = 3 * s;
  g.fillStyle = '#1a2230'; g.beginPath(); g.ellipse(x, y + 52 * s, 46 * s, 14 * s, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#c9d4e0'; g.fillRect(x - 5 * s, y - 20 * s, 10 * s, 72 * s); g.strokeRect(x - 5 * s, y - 20 * s, 10 * s, 72 * s);
  const gr = g.createRadialGradient(x - 10 * s, y - 42 * s, 3 * s, x, y - 32 * s, 30 * s); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.35, '#ffc22e'); gr.addColorStop(1, '#a86e00');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y - 32 * s, 28 * s, 0, 7); g.fill(); g.stroke(); g.restore();
}
function button(g, x, y, r, c0, c1, label, lc) {
  g.save(); g.strokeStyle = INK; g.lineWidth = r * 0.1;
  g.fillStyle = '#1a2230'; g.beginPath(); g.ellipse(x, y + r * 0.22, r * 1.12, r * 0.86, 0, 0, 7); g.fill(); g.stroke();
  const gr = g.createLinearGradient(0, y - r * 0.6, 0, y + r * 0.6); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.74, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.3, r * 0.4, r * 0.16, -0.2, 0, 7); g.fill();
  g.restore(); if (label) text(g, label, x, y + 1, r * 0.8, { font: FDL, weight: 400, color: lc || INK });
}

/* ---------------- the cards (512 × 2048) ---------------- */
const C_RED = '#e8344e', C_BLUE = '#1a6fd0', C_NAVY = '#14397c', C_TEAL = '#0f8f9a', C_ORG = '#e0700a', GOLD = '#ffc22e';
function abyss(g, w, y0, y1, seed) {   // the deep-water ground of both cards, marine snow drifting
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#0b3a6e'); gr.addColorStop(0.35, '#072650'); gr.addColorStop(1, '#020a1c'); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0);
  const K = window.BBArt; if (!K) return;
  g.save(); g.globalCompositeOperation = 'lighter'; const r = K.rnd(seed);
  for (let i = 0; i < 6; i++) { const x = r() * w, bw = w * (0.05 + r() * 0.08), g2 = g.createLinearGradient(0, y0, 0, y0 + 700); g2.addColorStop(0, 'rgba(170,235,255,.16)'); g2.addColorStop(1, 'rgba(170,235,255,0)'); g.fillStyle = g2; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + bw, y0); g.lineTo(x + bw + 160, y0 + 700); g.lineTo(x + 140, y0 + 700); g.closePath(); g.fill(); }
  g.restore();
  g.fillStyle = 'rgba(220,240,255,.6)'; for (let i = 0; i < 160; i++) { g.globalAlpha = 0.15 + r() * 0.5; g.beginPath(); g.arc(r() * w, y0 + r() * (y1 - y0), 0.8 + r() * 1.6, 0, 7); g.fill(); } g.globalAlpha = 1;
}
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#f3f8fb'; rr(g, x, y, w, h, 18); g.fill(); g.restore();
  g.strokeStyle = '#c4dceb'; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 12); g.stroke();
}
let sheet = null;   // a paper panel sized to what is printed on it: the content on a sheet first, then the paper, then the sheet
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // the printed brass border: a double line, rivets, hazard ticks at the corners
  g.strokeStyle = GOLD; g.lineWidth = 7; rr(g, 9, 9, w - 18, h - 18, 22); g.stroke();
  g.strokeStyle = 'rgba(255,194,46,.38)'; g.lineWidth = 2; rr(g, 19, 19, w - 38, h - 38, 16); g.stroke();
  for (let y = 60; y < h - 40; y += 120) for (const x of [14, w - 14]) { g.fillStyle = '#c98a10'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
  for (const [x, y] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]) { g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.stroke(); }
}
function heading(g, s, x, y, w, col) {
  const h = 62; g.fillStyle = col; rr(g, x, y, w, h, 12); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, x + 5, y + 5, w - 10, h / 2 - 5, 8); g.fill();
  // sonar blips at the two ends
  for (const bx of [x + 30, x + w - 30]) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.5; for (const r of [8, 15]) { g.beginPath(); g.arc(bx, y + h / 2, r, 0, 7); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, y + h / 2, 3.5, 0, 7); g.fill(); }
  text(g, s, x + w / 2, y + h / 2 + 2, 38, { font: FD, weight: 400, color: '#fff', max: w - 116, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); text(g, String(n), x, y + 1, 28, { font: FDL, weight: 400, color: '#fff' }); };
// the small pictures beside the three steps
function icoPing(g, x, y, s) {
  g.save(); g.fillStyle = '#082a52'; rr(g, x - s * 0.62, y - s * 0.5, s * 1.24, s, s * 0.14); g.fill();
  g.beginPath(); rr(g, x - s * 0.62, y - s * 0.5, s * 1.24, s, s * 0.14); g.clip();
  for (let i = 1; i <= 3; i++) { g.strokeStyle = `rgba(126,243,255,${0.95 - i * 0.22})`; g.lineWidth = 3; g.beginPath(); g.arc(x - s * 0.36, y + s * 0.06, s * 0.24 * i, 0, 7); g.stroke(); }
  sub(g, x - s * 0.36, y + s * 0.06, s * 0.42); dart(g, x + s * 0.34, y - s * 0.2, s * 0.26, Math.PI); reticle(g, x + s * 0.34, y - s * 0.2, s * 0.14); dart(g, x + s * 0.3, y + s * 0.26, s * 0.22, Math.PI); reticle(g, x + s * 0.3, y + s * 0.26, s * 0.12);
  g.restore();
}
function icoSalvo(g, x, y, s) {
  g.save(); g.fillStyle = '#082a52'; rr(g, x - s * 0.62, y - s * 0.5, s * 1.24, s, s * 0.14); g.fill();
  g.beginPath(); rr(g, x - s * 0.62, y - s * 0.5, s * 1.24, s, s * 0.14); g.clip();
  sub(g, x - s * 0.4, y + s * 0.08, s * 0.42);
  for (const [tx, ty] of [[0.38, -0.28], [0.42, 0.05], [0.34, 0.34]]) { const a = Math.atan2(ty * s - s * 0.08, tx * s + s * 0.2); torpedo(g, x + tx * s - Math.cos(a) * s * 0.2, y + ty * s - Math.sin(a) * s * 0.2, s * 0.16, a); reticle(g, x + tx * s, y + ty * s, s * 0.1); }
  if (window.BBArt) window.BBArt.glow(g, x + s * 0.42, y + s * 0.05, s * 0.2, 'rgba(255,160,60,.9)');
  g.restore();
}
function icoWake(g, x, y, s) {
  g.save(); g.fillStyle = '#05142a'; rr(g, x - s * 0.62, y - s * 0.5, s * 1.24, s, s * 0.14); g.fill();
  g.beginPath(); rr(g, x - s * 0.62, y - s * 0.5, s * 1.24, s, s * 0.14); g.clip();
  g.strokeStyle = 'rgba(126,243,255,.35)'; g.lineWidth = 2.5; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(x - s * 0.7, y, s * 0.3 * i, -0.6, 0.6); g.stroke(); }
  dart(g, x + s * 0.12, y + s * 0.08, s * 0.5, Math.PI - 0.15, true);
  g.restore();
  text(g, '!', x + s * 0.36, y - s * 0.24, s * 0.36, { font: FDL, weight: 400, color: '#ff3048', stroke: '#fff', sw: 6 });
}
// the window at the top of the left card: a round sonar scope with PEARL pinging, darts locked, torpedoes away
function scope(g, cx, cy, R) {
  const K = window.BBArt;
  g.save();
  // the brass bezel with its bearing ticks
  const bz = g.createLinearGradient(0, cy - R - 20, 0, cy + R + 20); bz.addColorStop(0, '#ffe58a'); bz.addColorStop(0.5, '#c98a10'); bz.addColorStop(1, '#6a4400');
  g.fillStyle = bz; g.beginPath(); g.arc(cx, cy, R + 22, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#2a1a00'; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, l = i % 6 === 0 ? 12 : 5; g.save(); g.translate(cx + Math.cos(a) * (R + 11), cy + Math.sin(a) * (R + 11)); g.rotate(a); g.fillRect(-l / 2, -1.2, l, 2.4); g.restore(); }
  // the water inside
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
  const wg = g.createRadialGradient(cx, cy, 10, cx, cy, R); wg.addColorStop(0, '#0d5a8a'); wg.addColorStop(1, '#021226'); g.fillStyle = wg; g.fillRect(cx - R, cy - R, R * 2, R * 2);
  g.strokeStyle = 'rgba(126,243,255,.16)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
  // the sweep
  if (g.createConicGradient) { const cg = g.createConicGradient(-0.9, cx, cy); cg.addColorStop(0, 'rgba(126,243,255,.45)'); cg.addColorStop(0.18, 'rgba(126,243,255,0)'); cg.addColorStop(1, 'rgba(126,243,255,0)'); g.fillStyle = cg; g.fillRect(cx - R, cy - R, R * 2, R * 2); }
  // the sea floor: a wreck's hull plates and kelp
  g.fillStyle = '#04182e'; g.beginPath(); g.moveTo(cx - R, cy + R * 0.62); for (let i = 0; i <= 12; i++) g.lineTo(cx - R + i * R / 6, cy + R * (0.6 + ((i * 7) % 5) * 0.03)); g.lineTo(cx + R, cy + R); g.lineTo(cx - R, cy + R); g.fill();
  const sx = cx - R * 0.42, sy = cy + R * 0.12;
  for (let i = 1; i <= 4; i++) { g.strokeStyle = `rgba(126,243,255,${0.8 - i * 0.16})`; g.lineWidth = 4 - i * 0.6; g.beginPath(); g.arc(sx, sy, R * 0.3 * i, 0, 7); g.stroke(); }
  // the shoal, revealed and locked; torpedoes on their way
  const foes = [[0.48, -0.42, 0.22], [0.66, -0.1, 0.2], [0.42, 0.24, 0.24], [0.2, -0.62, 0.18]];
  foes.forEach(([fx, fy, fl], i) => { const x = cx + fx * R, y = cy + fy * R; if (K) K.glow(g, x, y, R * 0.18, 'rgba(126,243,255,.35)'); dart(g, x, y, fl * R, Math.PI + (i - 1) * 0.08, i === 3); if (i < 3) reticle(g, x, y, R * 0.11); });
  for (const [fx, fy] of [[0.48, -0.42], [0.66, -0.1]]) { const tx = cx + fx * R, ty = cy + fy * R, a = Math.atan2(ty - sy, tx - sx), d = Math.hypot(tx - sx, ty - sy) * 0.45; torpedo(g, sx + Math.cos(a) * d, sy + Math.sin(a) * d, R * 0.17, a); }
  sub(g, sx, sy, R * 0.62, -0.06);
  // a mine on its chain at the edge
  mine(g, cx + R * 0.72, cy + R * 0.42, R * 0.08, cy + R * 0.9);
  g.restore();
  // glass glint
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); const gl = g.createLinearGradient(cx - R, cy - R, cx + R * 0.2, cy); gl.addColorStop(0, 'rgba(255,255,255,.22)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.ellipse(cx - R * 0.35, cy - R * 0.45, R * 0.75, R * 0.35, -0.6, 0, 7); g.fill(); g.restore();
}
function pricePlate(g, w, y, iw, m) {
  g.fillStyle = GOLD; rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 82, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
}
// a rounded band of one or two lines, sized to its words; returns its height
function pill(g, s, cx, y, w, size, bg, col) {
  const th = para(g, s, 0, 0, w - 44, size, { measure: true, lh: 1.2 }), h = Math.max(54, th + 22);
  g.fillStyle = bg; rr(g, cx - w / 2, y, w, h, Math.min(27, h / 2)); g.fill();
  para(g, s, cx, y + (h - th) / 2 + size * 0.06, w - 44, size, { color: col, lh: 1.2 }); return h;
}
let F = 1;   // paragraph scale on the left card (card() picks it)
function cardHow(g, w, h, dry) {
  const m = 26, iw = w - m * 2;
  abyss(g, w, 0, h, 13); frame(g, w, h);
  const sz = logo(g, w / 2, 150, iw - 40, 120);
  text(g, 'ATTACK SUB PEARL', w / 2, 150 + sz * 1.02, 24, { font: FDL, weight: 400, color: GOLD, ls: 4, max: iw - 20 });
  scope(g, w / 2, 470, 168);
  // the catch line on a ribbon
  let y = 686;
  g.fillStyle = C_RED; g.beginPath(); g.moveTo(m - 6, y); g.lineTo(w - m + 6, y); g.lineTo(w - m - 8, y + 34); g.lineTo(w - m + 6, y + 68); g.lineTo(m - 6, y + 68); g.lineTo(m + 8, y + 34); g.closePath(); g.fill();
  text(g, T('tag'), w / 2, y + 35, 32, { color: '#fff', max: iw - 50, stroke: '#7a0a20', sw: 6 });
  // how to play: three numbered steps
  y = section(g, m, 778, iw, g => {
    y = 798; heading(g, T('how'), m + 18, y, iw - 36, C_NAVY); y += 86;
    const step = (n, k, ico) => {
      const th = para(g, T(k), m + 70, y, iw - 200, 28 * F, { align: 'left', measure: true });
      const bh = Math.max(104, th + 8);
      num(g, n, m + 44, y + 20, n === 3 ? C_RED : C_NAVY); para(g, T(k), m + 70, y, iw - 200, 28 * F, { align: 'left', color: n === 3 ? '#b0102a' : INK });
      ico(g, w - m - 62, y + bh / 2 - 2, 90);
      y += bh + 20 * F;
    };
    step(1, 's1', icoPing); step(2, 's2', icoSalvo); step(3, 's3', icoWake);
    return y;
  });
  // controls
  y += 22; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 20; heading(g, T('ctl'), m + 18, y, iw - 36, C_BLUE); y += 84;
    const lx = m + 104;
    lever(g, lx, y + 72, 140);
    g.fillStyle = INK; for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, y + 52); g.rotate(i * Math.PI / 4); g.translate(0, -78); g.beginPath(); g.moveTo(0, -10); g.lineTo(9, 5); g.lineTo(-9, 5); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 276, bx = m + 386;
    button(g, ax, y + 54, 34, '#ffe58a', '#d99a00', 'A'); button(g, bx, y + 54, 34, '#8ee6ff', '#1a8fc8', 'B', '#fff');
    text(g, T('tp'), ax, y + 112, 26, { max: 110 }); text(g, T('sn'), bx, y + 112, 26, { max: 110 });
    y += 162;
    text(g, T('mv'), m + 30, y, 27, { align: 'left', max: iw - 60 }); y += 40;
    // the P capsule line
    { const ph = para(g, T('pw'), 0, 0, iw - 130, 24 * F, { measure: true }); cargo(g, m + 58, y + ph / 2 - 12, 50); para(g, T('pw'), m + 96, y - 12, iw - 130, 24 * F, { align: 'left', color: C_BLUE }); y += ph + 14; }
    // AIR, the clock under the sea
    const nh = Math.max(124, para(g, T('airN'), 0, 0, iw - 190, 25 * F, { measure: true }) + 32);
    g.fillStyle = '#dff6ff'; rr(g, m + 18, y, iw - 36, nh, 16); g.fill();
    g.fillStyle = '#0a3a6a'; rr(g, m + 36, y + nh / 2 - 13, 96, 26, 13); g.fill(); g.fillStyle = '#7ef3ff'; rr(g, m + 40, y + nh / 2 - 9, 60, 18, 9); g.fill();
    text(g, 'AIR', m + 84, y + nh / 2 - 26, 20, { font: FDL, weight: 400, color: '#0a3a6a' });
    bubble(g, m + 118, y + nh / 2 + 28, 9); bubble(g, m + 132, y + nh / 2 + 12, 6); bubble(g, m + 104, y + 22, 5);
    para(g, T('airN'), m + 150, y + 16, iw - 190, 25 * F, { align: 'left', lh: 1.25, color: '#0a4a7a' });
    return y + nh + 22;
  });
  if (dry) return y;
  pricePlate(g, w, Math.max(y + 24, h - 120), iw, m);
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2, K = window.BBArt;
  abyss(g, w, 0, h, 31); frame(g, w, h);
  text(g, T('cast'), w / 2, 88, 50, { font: FD, weight: 400, color: '#fff', stroke: C_NAVY, sw: 13, max: iw - 44 });
  // PEARL in her own light, rings around her
  { const cx = w / 2 - 6, cy = 286;
    g.save(); for (let i = 1; i <= 4; i++) { g.strokeStyle = `rgba(126,243,255,${0.5 - i * 0.1})`; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 70 * i, 0, 7); g.stroke(); } g.restore();
    if (K) K.glow(g, cx, cy, 200, 'rgba(60,170,255,.35)');
    for (const [bx, by, br] of [[w - 70, 200, 9], [w - 90, 240, 6], [70, 380, 7], [96, 410, 5]]) bubble(g, bx, by, br);
    sub(g, cx, cy, 330, -0.08); }
  g.fillStyle = INK; rr(g, m + 10, 446, iw - 20, 66, 33); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; rr(g, m + 16, 452, iw - 32, 54, 27); g.stroke();
  text(g, T('pearl'), w / 2, 480, 32, { color: GOLD, max: iw - 70 });
  let y = 526 + para(g, T('pearlL'), w / 2, 526, iw - 30, 26, { color: '#e6f6ff' }) + 18;
  // the IRON TIDE
  const yy0 = y; y = section(g, m, yy0, iw, g => {
    y += 20; heading(g, T('foes'), m + 18, y, iw - 36, '#8a1e2e'); y += 80;
    const cell = (draw, cx, nm, pts) => { draw(cx, y + 48); text(g, nm, cx, y + 108, 18, { font: FDL, weight: 400, color: '#24324a', max: iw / 3 - 10 }); text(g, String(pts), cx, y + 134, 22, { font: FDL, weight: 400, color: '#d81b52' }); };
    const c1 = m + iw / 6 + 4, c2 = m + iw / 2, c3 = m + iw * 5 / 6 - 4;
    cell((x, yy) => dart(g, x, yy, 92, Math.PI), c1, 'DART', 100);
    cell((x, yy) => spotter(g, x + 18, yy, 74), c2, 'SPOTTER', 200);
    cell((x, yy) => mine(g, x, yy - 4, 24, yy + 60), c3, 'DRIFT MINE', 300);
    y += 160;
    cell((x, yy) => hardsuit(g, x, yy + 4, 96), c1, 'HARDSUIT', 300);
    cell((x, yy) => { g.save(); g.beginPath(); g.rect(x - 70, yy - 60, 140, 110); g.clip(); g.fillStyle = '#0a2a4a'; rr(g, x - 52, yy - 50, 104, 100, 14); g.fill(); jelly(g, x, yy - 14, 26, 'rgb(150,120,255)'); g.restore(); }, c2, 'GLOW JELLY', 400);
    cell((x, yy) => gulper(g, x + 6, yy, 104), c3, 'GULPER', 500);
    y += 164;
    // the cargo pod, in a lit box: what it drops
    { const bx = m + 18, bw = iw - 36; g.fillStyle = '#fff4cc'; rr(g, bx, y - 6, bw, 104, 16); g.fill();
      cargo(g, bx + 70, y + 26, 96); text(g, 'CARGO POD', bx + 70, y + 64, 18, { font: FDL, weight: 400, color: '#24324a', max: 130 }); text(g, '500', bx + 70, y + 84, 18, { font: FDL, weight: 400, color: '#d81b52' });
      const tw = bw - 160, th = para(g, T('cargoL'), 0, 0, tw, 24, { measure: true }); para(g, T('cargoL'), bx + 146 + tw / 2, y + 46 - th / 2, tw, 24, { color: '#8a4a00' }); }
    y += 116;
    return y + pill(g, '×  ' + T('touch'), w / 2, y, iw - 36, 25, '#ffe6eb', '#d81b52') + 20;
  });
  // score table
  y += 20; const sy0 = y; y = section(g, m, sy0, iw, g => {
    y += 20; heading(g, T('sc'), m + 18, y, iw - 36, C_ORG); y += 90;
    y -= 14; const th = para(g, T('salvo'), 0, 0, iw - 170, 25, { measure: true }), rh = Math.max(64, th);
    for (let i = 0; i < 3; i++) torpedo(g, m + 64 + i * 8, y + rh / 2 - 18 + i * 18, 40, 0);
    para(g, T('salvo'), m + 130, y + (rh - th) / 2, iw - 170, 25, { align: 'left' });
    y += rh + 16;
    const ph = para(g, T('perfect'), 0, 0, iw - 124, 24, { measure: true }) + 26;
    g.fillStyle = '#e4f3ff'; rr(g, m + 18, y, iw - 36, ph, 16); g.fill();
    text(g, '★', m + 42, y + 22, 24, { font: FDL, weight: 400, color: C_BLUE }); text(g, '★', w - m - 42, y + 22, 24, { font: FDL, weight: 400, color: C_BLUE });
    para(g, T('perfect'), w / 2, y + 13, iw - 124, 24, { color: '#0a4a8a' });
    y += ph + 18;
    text(g, T('airB'), w / 2, y + 10, 25, { color: '#0a4a7a', max: iw - 50 }); y += 44;
    return y + pill(g, T('ext'), w / 2, y, iw - 36, 24, '#fff0c4', '#a85200') + 20;
  });
  // the warning at the foot: DREADCLAW's red eyes in the dark, hazard stripes
  y = Math.max(y + 16, h - 300);
  { const top = y, bot = h - 22;
    g.save(); rr(g, 22, top, w - 44, bot - top, 16); g.clip();
    const dg = g.createLinearGradient(0, top, 0, bot); dg.addColorStop(0, '#031020'); dg.addColorStop(1, '#000'); g.fillStyle = dg; g.fillRect(0, top, w, bot - top);
    if (K) K.glow(g, w / 2, bot - 40, 260, 'rgba(255,40,60,.25)');
    dreadclaw(g, w / 2, bot - 70, 300);
    g.fillStyle = '#000'; g.fillRect(0, top, w, 34);
    g.save(); g.beginPath(); g.rect(0, top, w, 34); g.clip(); for (let x = -40; x < w + 40; x += 36) { g.fillStyle = GOLD; g.beginPath(); g.moveTo(x, top); g.lineTo(x + 18, top); g.lineTo(x + 52, top + 34); g.lineTo(x + 34, top + 34); g.closePath(); g.fill(); } g.restore();
    text(g, 'WARNING', w / 2, top + 17, 26, { font: FDL, weight: 400, color: '#fff', stroke: '#b0102a', sw: 8, ls: 6 });
    text(g, T('boss'), w / 2, top + 64, 25, { color: '#ffd0d6', max: w - 80, stroke: '#000', sw: 6 });
    const q = /^(ja|zh|zh-TW)$/.test(CAB.lang);
    text(g, (q ? '「' : '“') + T('bossQ') + (q ? '」' : '”'), w / 2, bot - 22, 22, { color: '#7ef3ff', max: w - 80, stroke: '#000', sw: 6 });
    g.restore();
    g.strokeStyle = 'rgba(255,194,46,.6)'; g.lineWidth = 3; rr(g, 22, top, w - 44, bot - top, 16); g.stroke(); }
}

/* ---------------- the control panel ---------------- */
function panel(g, w, h, L) {
  const K = window.BBArt;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b3a6e'); gr.addColorStop(1, '#020c1e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  // a chart grid, and a sonar scope printed round the lever
  g.strokeStyle = 'rgba(126,243,255,.08)'; g.lineWidth = 2; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  if (K) K.stars(g, 0, 0, w, h, 120, 19, 'rgba(220,240,255,.7)');
  // the hazard edge along the front, and a brass rule at the back
  { const y = h - 26; g.save(); g.beginPath(); g.rect(0, y - 12, w, 24); g.clip(); for (let x = -40; x < w + 40; x += 44) { g.fillStyle = GOLD; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 22, y - 12); g.lineTo(x + 46, y + 12); g.lineTo(x + 24, y + 12); g.closePath(); g.fill(); } g.restore();
    g.fillStyle = 'rgba(255,194,46,.55)'; g.fillRect(0, 8, w, 4); }
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  for (let i = 1; i <= 3; i++) { g.strokeStyle = `rgba(126,243,255,${0.5 - i * 0.12})`; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 70 + i * 36, 0, 7); g.stroke(); }
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(0, -112); g.lineTo(10, -96); g.lineTo(-10, -96); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 150, 26, { color: '#fff', max: 300 });
  const lab = (xy, s, col) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + 108, 30, { color: col, max: 240 }); };
  lab(L.a, 'A  ' + T('tp'), GOLD); lab(L.b, 'B  ' + T('snS'), '#7ef3ff');
  { const bx = X(L.b[0]), by = Y(L.b[1]); g.strokeStyle = 'rgba(126,243,255,.5)'; g.lineWidth = 3; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(bx, by, 64 + i * 18, -1.1, -0.2); g.stroke(); } }
  torpedo(g, X(L.a[0]) - 130, Y(L.a[1]) - 30, 70, -0.15);   // left of A: B now stands close on its right
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: GOLD });
  logo(g, w * 0.5, h * 0.7, w * 0.2, 64);
  sub(g, w * 0.35, h * 0.72, 120, -0.1); { const bx = X(L.b[0]), by = Y(L.b[1]); dart(g, bx + 150, by + 18, 60, Math.PI); dart(g, bx + 190, by + 60, 48, Math.PI); }   // right of B, clear of both labels
}

window.SONAR_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side, logo,
  card(g, w, h, s) {
    if (s !== 'L') return cardCast(g, w, h);
    // long languages: set the card's paragraphs a little smaller until everything fits above the price plate
    const t = document.createElement('canvas'); t.width = w; t.height = h; const tg = t.getContext('2d');
    for (F = 1; F > 0.72; F -= 0.04) if (cardHow(tg, w, h, true) <= h - 132) break;
    cardHow(g, w, h); F = 1;
  },
  panel,
});
(window.BB_CABS = window.BB_CABS || {}).sonar = CAB;
})();
