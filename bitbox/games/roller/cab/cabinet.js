/* ROLLER BLAZE — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art and
   the control panel overlay. Illustrated (art.js), set in print fonts, in the player's language. A sunset city in the
   colours of the late eighties: a striped sun over a neon grid, palm and skyline silhouettes, a chrome-and-fire logo.
   app.js hands these to Cab (js/cabinet3d.js) as game.cab and calls Cab.redraw() when the fonts and pictures have
   arrived or the language changes. claude/bitbox-spec.md §3.1, claude/bitbox-roller-spec.md §7. */
(function () {
'use strict';
const A = window.ROLLER_ART;
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { tag: 'ゆうやけの街をぶっとばせ！', how: 'あそびかた', s1: '右へすべって\n時間内にGOALへ！', s2: '手すりでグラインド、\nジャンプ台で飛べ！', s3: '止まらずにつなぐほど\nSPEEDと得点が上がる', ctl: 'そうさ', acc: 'かそく', brk: 'ブレーキ', duck: 'しゃがむ', jp: 'ジャンプ', tr: 'キック・トリック', trN: '地上でB：スピンキック\n空中でB：押すたび1回転\n回りきる前の着地は転倒！', pop: 'レールの上でA：ポップで加速', riko: 'リコ', rikoL: '街いちばんのローラーガール', gang: '暴走族 ダストデビルズ', nP: 'パンク', nB: 'ブル', nK: 'バイカー', nT: 'ポット', over: '跳び越すか、けとばせ', bikerN: '後ろから来る！\n「!」が出たら用心。\n並んだらけとばせ', potN: '影のところに\n植木鉢が落ちてくる', boss: 'ボス バロン', bossQ: 'この街は俺たちのものだ。', sc: '得点表', tape: 'カセット', tapeN: '50本で1UP', letters: 'ぜんぶで', trick: 'トリック', kick: 'キック', mult: 'SPEED ×1〜×8 がかかる', item: 'アイテム', helmetN: 'ダメージを\n1回防ぐ', juiceN: 'ハートが\n1つ回復', play: '1プレイ' },
  en: { tag: 'Blaze through the sunset city!', how: 'HOW TO PLAY', s1: 'Skate right and reach the GOAL before time runs out', s2: 'Grind the rails, fly off the ramps', s3: 'Keep it flowing: the faster you go, the more you score', ctl: 'CONTROLS', acc: 'Speed up', brk: 'Brake', duck: 'Duck', jp: 'Jump', tr: 'Kick / Trick', trN: 'B on the ground: spin kick. B in the air: one spin per press. Land mid-spin and you wipe out!', pop: 'A on a rail: pop off with a boost', riko: 'RIKO', rikoL: 'The fastest roller girl in town', gang: 'The DUST DEVILS gang', nP: 'Punk', nB: 'Bull', nK: 'Biker', nT: 'Pot man', over: 'Jump over or kick them', bikerN: 'Comes from behind! Watch for the “!” and kick him when he pulls alongside', potN: 'Flowerpots drop where the shadow is', boss: 'BARON, the boss', bossQ: 'This town belongs to us.', sc: 'SCORE', tape: 'Cassette', tapeN: '50 for an extra life', letters: 'All five', trick: 'Trick', kick: 'Kick', mult: 'times SPEED ×1–×8', item: 'ITEMS', helmetN: 'Blocks one hit', juiceN: 'Restores one heart', play: '1 PLAY' },
  zh: { tag: '冲过夕阳下的街道！', how: '玩法', s1: '向右滑行，在时间用完前到达GOAL', s2: '在扶手上滑轨，从跳台上飞起', s3: '不停地连招，速度和得分都会提升', ctl: '操作', acc: '加速', brk: '刹车', duck: '下蹲', jp: '跳跃', tr: '踢・特技', trN: '地面按B：旋转踢。空中每按一次B转一圈。转完前落地就会摔倒！', pop: '在扶手上按A：弹跳加速', riko: '莉子', rikoL: '城里最快的轮滑少女', gang: '飙车帮 DUST DEVILS', nP: '朋克', nB: '斗牛犬', nK: '摩托手', nT: '花盆大叔', over: '跳过去或踢飞', bikerN: '从后方冲来！看到「!」要小心，并排时踢飞他', potN: '影子处会掉下花盆', boss: '老大 巴伦', bossQ: '这条街是我们的。', sc: '得分表', tape: '磁带', tapeN: '50盘奖命', letters: '集齐五个', trick: '特技', kick: '踢', mult: '乘以 SPEED ×1〜×8', item: '道具', helmetN: '抵挡一次伤害', juiceN: '恢复一颗心', play: '1局' },
  'zh-TW': { tag: '衝過夕陽下的街道！', how: '玩法', s1: '向右滑行，在時間用完前抵達GOAL', s2: '在扶手上滑軌，從跳台上飛起', s3: '不停地連招，速度和得分都會提升', ctl: '操作', acc: '加速', brk: '煞車', duck: '蹲下', jp: '跳躍', tr: '踢・特技', trN: '地面按B：旋轉踢。空中每按一次B轉一圈。轉完前落地就會摔倒！', pop: '在扶手上按A：彈跳加速', riko: '莉子', rikoL: '城裡最快的輪滑少女', gang: '飆車幫 DUST DEVILS', nP: '龐克', nB: '鬥牛犬', nK: '機車手', nT: '花盆大叔', over: '跳過去或踢飛', bikerN: '從後方衝來！看到「!」要小心，並排時踢飛他', potN: '影子處會掉下花盆', boss: '老大 巴倫', bossQ: '這條街是我們的。', sc: '得分表', tape: '錄音帶', tapeN: '50卷獎命', letters: '集齊五個', trick: '特技', kick: '踢', mult: '乘以 SPEED ×1〜×8', item: '道具', helmetN: '抵擋一次傷害', juiceN: '恢復一顆心', play: '1局' },
  ko: { tag: '노을 진 거리를 질주하라!', how: '플레이 방법', s1: '오른쪽으로 달려 시간 안에 GOAL까지!', s2: '난간에서 그라인드, 점프대에서 점프', s3: '멈추지 않고 이어 가면 SPEED와 점수가 올라간다', ctl: '조작', acc: '가속', brk: '브레이크', duck: '숙이기', jp: '점프', tr: '킥・트릭', trN: '지상에서 B: 스핀 킥. 공중에서 B를 누를 때마다 1회전. 다 돌기 전에 착지하면 넘어진다!', pop: '레일 위에서 A: 튀어 오르며 가속', riko: '리코', rikoL: '거리에서 가장 빠른 롤러 걸', gang: '폭주족 DUST DEVILS', nP: '펑크', nB: '불', nK: '바이커', nT: '화분 아저씨', over: '뛰어넘거나 차 버려라', bikerN: '뒤에서 온다! 「!」가 보이면 조심. 나란히 서면 차 버려라', potN: '그림자 자리에 화분이 떨어진다', boss: '보스 바론', bossQ: '이 거리는 우리 거다.', sc: '점수표', tape: '카세트', tapeN: '50개에 1UP', letters: '모두 모으면', trick: '트릭', kick: '킥', mult: 'SPEED ×1〜×8 곱하기', item: '아이템', helmetN: '대미지를 1번 막는다', juiceN: '하트 1개 회복', play: '1플레이' },
  es: { tag: '¡Cruza la ciudad al atardecer!', how: 'CÓMO JUGAR', s1: 'Patina a la derecha y llega a la GOAL antes de que acabe el tiempo', s2: 'Desliza por las barandillas y vuela en las rampas', s3: 'Sin parar: cuanto más rápido, más puntos', ctl: 'CONTROLES', acc: 'Acelerar', brk: 'Frenar', duck: 'Agacharse', jp: 'Saltar', tr: 'Patada / Truco', trN: 'B en el suelo: patada giratoria. B en el aire: un giro por pulsación. ¡Si aterrizas a mitad de giro, te caes!', pop: 'A en una barandilla: salta con impulso', riko: 'RIKO', rikoL: 'La patinadora más rápida de la ciudad', gang: 'La banda DUST DEVILS', nP: 'Punk', nB: 'Bull', nK: 'Motero', nT: 'El de las macetas', over: 'Sáltalos o dales una patada', bikerN: '¡Llega por detrás! Atento al «!» y patéalo cuando esté a tu lado', potN: 'Las macetas caen donde está la sombra', boss: 'BARON, el jefe', bossQ: 'Esta ciudad es nuestra.', sc: 'PUNTOS', tape: 'Casete', tapeN: '50 = vida extra', letters: 'Las cinco', trick: 'Truco', kick: 'Patada', mult: 'por SPEED ×1–×8', item: 'OBJETOS', helmetN: 'Para un golpe', juiceN: 'Recupera un corazón', play: '1 PARTIDA' },
  fr: { tag: 'Fonce à travers la ville au couchant !', how: 'COMMENT JOUER', s1: 'Patine vers la droite et atteins le GOAL avant la fin du temps', s2: 'Glisse sur les rambardes, décolle des tremplins', s3: 'Ne t’arrête pas : plus tu vas vite, plus tu marques', ctl: 'COMMANDES', acc: 'Accélérer', brk: 'Freiner', duck: 'Se baisser', jp: 'Sauter', tr: 'Coup / Figure', trN: 'B au sol : coup tournoyant. B en l’air : un tour par appui. Atterris en plein tour et c’est la chute !', pop: 'A sur une rambarde : rebondis avec de l’élan', riko: 'RIKO', rikoL: 'La patineuse la plus rapide de la ville', gang: 'Le gang DUST DEVILS', nP: 'Punk', nB: 'Bull', nK: 'Motard', nT: 'L’homme aux pots', over: 'Saute-les ou frappe-les', bikerN: 'Il arrive par derrière ! Gare au « ! », frappe-le quand il est à ta hauteur', potN: 'Les pots tombent là où est l’ombre', boss: 'BARON, le chef', bossQ: 'Cette ville est à nous.', sc: 'POINTS', tape: 'Cassette', tapeN: '50 = une vie', letters: 'Les cinq', trick: 'Figure', kick: 'Coup', mult: 'fois SPEED ×1–×8', item: 'OBJETS', helmetN: 'Bloque un coup', juiceN: 'Rend un cœur', play: '1 PARTIE' },
  pt: { tag: 'Atravesse a cidade ao pôr do sol!', how: 'COMO JOGAR', s1: 'Patine para a direita e chegue ao GOAL antes que o tempo acabe', s2: 'Deslize nos corrimãos, voe nas rampas', s3: 'Sem parar: quanto mais rápido, mais pontos', ctl: 'CONTROLES', acc: 'Acelerar', brk: 'Frear', duck: 'Abaixar', jp: 'Pular', tr: 'Chute / Manobra', trN: 'B no chão: chute giratório. B no ar: um giro por toque. Aterrisse no meio do giro e você cai!', pop: 'A no corrimão: salte com impulso', riko: 'RIKO', rikoL: 'A patinadora mais rápida da cidade', gang: 'A gangue DUST DEVILS', nP: 'Punk', nB: 'Bull', nK: 'Motoqueiro', nT: 'O homem dos vasos', over: 'Pule ou chute', bikerN: 'Vem por trás! Fique de olho no “!” e chute quando ele emparelhar', potN: 'Os vasos caem onde está a sombra', boss: 'BARON, o chefe', bossQ: 'Esta cidade é nossa.', sc: 'PONTOS', tape: 'Fita cassete', tapeN: '50 = vida extra', letters: 'As cinco', trick: 'Manobra', kick: 'Chute', mult: 'vezes SPEED ×1–×8', item: 'ITENS', helmetN: 'Bloqueia um golpe', juiceN: 'Recupera um coração', play: '1 JOGO' },
  de: { tag: 'Rase durch die Stadt im Abendrot!', how: 'SPIELANLEITUNG', s1: 'Fahr nach rechts und erreiche das GOAL, bevor die Zeit abläuft', s2: 'Grinde auf Geländern, flieg über Rampen', s3: 'Bleib im Flow: Je schneller, desto mehr Punkte', ctl: 'STEUERUNG', acc: 'Gas geben', brk: 'Bremsen', duck: 'Ducken', jp: 'Springen', tr: 'Kick / Trick', trN: 'B am Boden: Drehkick. B in der Luft: eine Drehung pro Druck. Landest du mitten in der Drehung, stürzt du!', pop: 'A auf dem Geländer: abspringen mit Schwung', riko: 'RIKO', rikoL: 'Das schnellste Rollergirl der Stadt', gang: 'Die Gang DUST DEVILS', nP: 'Punk', nB: 'Bull', nK: 'Biker', nT: 'Der Blumentopf-Mann', over: 'Drüberspringen oder wegkicken', bikerN: 'Kommt von hinten! Achte auf das „!“ und kick ihn, wenn er neben dir ist', potN: 'Töpfe fallen dort, wo der Schatten ist', boss: 'BARON, der Boss', bossQ: 'Diese Stadt gehört uns.', sc: 'PUNKTE', tape: 'Kassette', tapeN: '50 = Extraleben', letters: 'Alle fünf', trick: 'Trick', kick: 'Kick', mult: 'mal SPEED ×1–×8', item: 'ITEMS', helmetN: 'Hält einen Treffer ab', juiceN: 'Ein Herz zurück', play: '1 SPIEL' },
  ru: { tag: 'Промчись по закатному городу!', how: 'КАК ИГРАТЬ', s1: 'Катись вправо и доберись до GOAL, пока не вышло время', s2: 'Скользи по перилам, взлетай с трамплинов', s3: 'Не останавливайся: чем быстрее, тем больше очков', ctl: 'УПРАВЛЕНИЕ', acc: 'Разгон', brk: 'Тормоз', duck: 'Пригнуться', jp: 'Прыжок', tr: 'Удар / Трюк', trN: 'B на земле: удар с разворота. B в воздухе: один оборот за нажатие. Приземлишься посреди оборота — упадёшь!', pop: 'A на перилах: отскок с ускорением', riko: 'РИКО', rikoL: 'Самая быстрая роллерша в городе', gang: 'Банда DUST DEVILS', nP: 'Панк', nB: 'Булл', nK: 'Байкер', nT: 'Мужик с горшками', over: 'Перепрыгни или пни', bikerN: 'Едет сзади! Следи за «!» и пни его, когда поравняется', potN: 'Горшки падают туда, где тень', boss: 'БАРОН, главарь', bossQ: 'Этот город — наш.', sc: 'ОЧКИ', tape: 'Кассета', tapeN: '50 = жизнь', letters: 'Все пять', trick: 'Трюк', kick: 'Удар', mult: '× SPEED ×1–×8', item: 'ПРЕДМЕТЫ', helmetN: 'Защищает от одного удара', juiceN: 'Возвращает сердце', play: '1 ИГРА' },
  tr: { tag: 'Gün batımındaki şehirde hız kes!', how: 'NASIL OYNANIR', s1: 'Sağa kay, süre bitmeden GOAL’a ulaş', s2: 'Korkuluklarda grind yap, rampalardan uç', s3: 'Durmadan devam et: ne kadar hızlıysan o kadar puan', ctl: 'KONTROLLER', acc: 'Hızlan', brk: 'Fren', duck: 'Eğil', jp: 'Zıpla', tr: 'Tekme / Hareket', trN: 'Yerde B: dönen tekme. Havada her B bir tur. Tur bitmeden yere inersen düşersin!', pop: 'Korkulukta A: hızlanarak sıçra', riko: 'RIKO', rikoL: 'Şehrin en hızlı patencisi', gang: 'DUST DEVILS çetesi', nP: 'Punk', nB: 'Bull', nK: 'Motorcu', nT: 'Saksı adam', over: 'Üstünden atla ya da tekmele', bikerN: 'Arkadan gelir! “!” işaretine dikkat, yanına gelince tekmele', potN: 'Saksılar gölgenin olduğu yere düşer', boss: 'Patron BARON', bossQ: 'Bu şehir bizim.', sc: 'PUANLAR', tape: 'Kaset', tapeN: '50 = ekstra can', letters: 'Beşi birden', trick: 'Hareket', kick: 'Tekme', mult: '× SPEED ×1–×8', item: 'EŞYALAR', helmetN: 'Bir darbeyi önler', juiceN: 'Bir kalp verir', play: '1 OYUN' },
  id: { tag: 'Melesat menembus kota senja!', how: 'CARA MAIN', s1: 'Meluncur ke kanan dan capai GOAL sebelum waktu habis', s2: 'Grind di pegangan, terbang dari ramp', s3: 'Jangan berhenti: makin cepat, makin besar skornya', ctl: 'KONTROL', acc: 'Percepat', brk: 'Rem', duck: 'Merunduk', jp: 'Lompat', tr: 'Tendang / Trik', trN: 'B di tanah: tendangan putar. B di udara: satu putaran tiap tekan. Mendarat di tengah putaran, kamu jatuh!', pop: 'A di pegangan: lompat sambil melaju', riko: 'RIKO', rikoL: 'Gadis sepatu roda tercepat di kota', gang: 'Geng DUST DEVILS', nP: 'Punk', nB: 'Bull', nK: 'Pemotor', nT: 'Si pot bunga', over: 'Lompati atau tendang', bikerN: 'Datang dari belakang! Awas tanda “!”, tendang saat dia sejajar', potN: 'Pot jatuh di tempat bayangan', boss: 'Bos BARON', bossQ: 'Kota ini milik kami.', sc: 'SKOR', tape: 'Kaset', tapeN: '50 = nyawa ekstra', letters: 'Kelimanya', trick: 'Trik', kick: 'Tendang', mult: 'dikali SPEED ×1–×8', item: 'ITEM', helmetN: 'Menahan satu serangan', juiceN: 'Memulihkan satu hati', play: '1 MAIN' },
  hi: { tag: 'सूर्यास्त के शहर में तेज़ी से दौड़ो!', how: 'कैसे खेलें', s1: 'दाईं ओर स्केट करो, समय ख़त्म होने से पहले GOAL तक पहुँचो', s2: 'रेलिंग पर ग्राइंड करो, रैंप से उड़ो', s3: 'रुको मत: जितनी तेज़ी, उतने ज़्यादा अंक', ctl: 'नियंत्रण', acc: 'तेज़', brk: 'ब्रेक', duck: 'झुको', jp: 'कूद', tr: 'किक / ट्रिक', trN: 'ज़मीन पर B: घूमती किक। हवा में हर B पर एक चक्कर। चक्कर पूरा होने से पहले उतरे तो गिरोगे!', pop: 'रेलिंग पर A: उछलकर रफ़्तार', riko: 'रिको', rikoL: 'शहर की सबसे तेज़ रोलर गर्ल', gang: 'DUST DEVILS गिरोह', nP: 'पंक', nB: 'बुल', nK: 'बाइकर', nT: 'गमले वाला', over: 'कूदकर पार करो या किक मारो', bikerN: 'पीछे से आता है! “!” देखो, बराबर आए तो किक मारो', potN: 'जहाँ परछाईं है वहाँ गमला गिरता है', boss: 'सरदार बैरन', bossQ: 'यह शहर हमारा है।', sc: 'अंक', tape: 'कैसेट', tapeN: '50 पर एक जान', letters: 'पाँचों', trick: 'ट्रिक', kick: 'किक', mult: 'SPEED ×1–×8 से गुणा', item: 'चीज़ें', helmetN: 'एक वार रोकता है', juiceN: 'एक दिल वापस', play: '1 खेल' },
  ar: { tag: 'انطلق عبر مدينة الغروب!', how: 'طريقة اللعب', s1: 'تزلّج يمينًا وابلغ GOAL قبل انتهاء الوقت', s2: 'انزلق على الدرابزين وحلّق من المنحدرات', s3: 'لا تتوقف: كلما زادت السرعة زادت النقاط', ctl: 'التحكم', acc: 'تسارع', brk: 'فرملة', duck: 'انحناء', jp: 'قفز', tr: 'ركلة / حركة', trN: 'B على الأرض: ركلة دوّارة. B في الهواء: دورة لكل ضغطة. إن هبطت وسط الدورة تسقط!', pop: 'A على الدرابزين: قفزة مع دفعة', riko: 'ريكو', rikoL: 'أسرع متزلجة في المدينة', gang: 'عصابة DUST DEVILS', nP: 'بانك', nB: 'بُل', nK: 'سائق الدراجة', nT: 'رجل الأصص', over: 'اقفز فوقهم أو اركلهم', bikerN: 'يأتي من الخلف! انتبه لعلامة «!» واركله حين يحاذيك', potN: 'تسقط الأصص حيث الظل', boss: 'الزعيم بارون', bossQ: 'هذه المدينة لنا.', sc: 'النقاط', tape: 'شريط كاسيت', tapeN: '50 = حياة إضافية', letters: 'الخمسة كلها', trick: 'حركة', kick: 'ركلة', mult: 'مضروبة في SPEED ×1–×8', item: 'العناصر', helmetN: 'تصدّ ضربة واحدة', juiceN: 'تعيد قلبًا واحدًا', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py roller); Chinese, Korean, Hindi and Arabic
// are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'RB Dela', " + SYS, FB = "'RB Round', " + SYS;
const FDL = "'RB Dela', sans-serif";   // the logo and numbers: always the print face
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['RB Dela', 'cabfont-dela.woff2', '400'], ['RB Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { rikoS: A.riko('skate'), rikoA: A.riko('air'), punk: A.punk(), biker: A.biker(), bull: A.bull(), potman: A.potman(), baron: A.baron(),
    tape: A.tape(), cone: A.cone(), barrier: A.barrier(), helmet: A.helmet(), juice: A.juice(), heart: A.heart(), drum: A.drum(), flag: A.flag(), rail: A.rail(),
    lever: A.lever(), btnA: A.button('#ffc81e', '#c99a00'), btnB: A.button('#22b8e8', '#127e98') };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1c1030';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
// text that fits: shrinks to o.max; outline (o.stroke) under the fill; o.skew leans it like the logo
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.skew) { g.translate(x, y); g.transform(1, 0, -o.skew, 1, 0, 0); x = 0; y = 0; }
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

/* ---------------- the sunset city: sky, striped sun, skyline, palms, neon grid ---------------- */
function sky(g, x, y, w, h) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  [[0, '#1a0b3a'], [0.35, '#5a1a6e'], [0.62, '#d23a7a'], [0.82, '#ff7a4a'], [1, '#ffc25a']].forEach(([t, c]) => gr.addColorStop(t, c));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function stars(g, x, y, w, h, n, seed) {
  let sd = seed; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const r = rnd() * 1.6 + 0.5; g.fillStyle = `rgba(255,240,255,${0.3 + rnd() * 0.6})`; g.beginPath(); g.arc(x + rnd() * w, y + rnd() * h * rnd(), r, 0, 7); g.fill(); }
}
// the striped sun: a hot gradient disc cut by bands that widen toward the horizon
function sun(g, cx, cy, r, horizon) {
  g.save(); g.beginPath(); g.rect(cx - r * 2, cy - r * 2, r * 4, horizon - (cy - r * 2)); g.clip();
  const gl = g.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * 1.9); gl.addColorStop(0, 'rgba(255,200,120,.5)'); gl.addColorStop(1, 'rgba(255,120,160,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, r * 1.9, 0, 7); g.fill();
  const gr = g.createLinearGradient(0, cy - r, 0, cy + r); gr.addColorStop(0, '#fff27a'); gr.addColorStop(0.45, '#ffb52e'); gr.addColorStop(1, '#ff3d6e');
  g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 7; i++) { const t = i / 7, yy = cy + r * (0.05 + t * 0.95), hh = r * (0.03 + t * 0.07); g.fillRect(cx - r, yy, r * 2, hh); }
  g.restore();
}
function skyline(g, x0, w, base, hMax, seed, col, win) {
  let sd = seed; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  let x = x0 - 10;
  while (x < x0 + w) {
    const bw = 22 + rnd() * 46, bh = hMax * (0.35 + rnd() * 0.65);
    g.fillStyle = col; g.fillRect(x, base - bh, bw, bh);
    if (rnd() < 0.3) g.fillRect(x + bw * 0.4, base - bh - 14, 3, 14);
    if (win) { g.fillStyle = win; for (let yy = base - bh + 8; yy < base - 8; yy += 11) for (let xx = x + 5; xx < x + bw - 6; xx += 9) if (rnd() < 0.28) g.fillRect(xx, yy, 4, 5); }
    x += bw + 2 + rnd() * 6;
  }
}
function palm(g, x, base, h, col, lean = 0.12) {
  g.save(); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round';
  const tx = x + h * lean, ty = base - h;
  g.lineWidth = h * 0.05; g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + h * lean * 0.2, base - h * 0.5, tx, ty); g.stroke();
  for (const [a, l] of [[-2.7, 0.55], [-2.2, 0.5], [-1.4, 0.38], [-0.7, 0.5], [-0.25, 0.55], [0.35, 0.42], [2.9, 0.42]]) {
    const ex = tx + Math.cos(a) * h * l, ey = ty + Math.sin(a) * h * l * 0.6 + h * l * 0.25;
    g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((tx + ex) / 2, ty + Math.sin(a) * h * l * 0.55 - h * 0.06, ex, ey);
    g.quadraticCurveTo((tx + ex) / 2, ty + Math.sin(a) * h * l * 0.45, tx, ty + h * 0.03); g.fill();
  }
  g.restore();
}
// the neon grid floor: horizontals bunch up toward the horizon, verticals fan out from a vanishing point
function grid(g, x, y, w, h, vx, col) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#2a0b4a'); gr.addColorStop(1, '#120526'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 8; g.lineWidth = 2;
  for (let i = 1; i < 14; i++) { const yy = y + h * Math.pow(i / 13, 2.1); g.globalAlpha = 0.35 + 0.65 * i / 13; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
  g.globalAlpha = 0.85;
  for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(vx + i * 6, y); g.lineTo(vx + i * w * 0.16, y + h * 1.05); g.stroke(); }
  g.restore();
  g.fillStyle = '#ff9ae0'; g.fillRect(x, y - 1, w, 3);
}
// one full sunset scene (sky + sun + city + palms + grid) in a box; the horizon at y + h * hz
function scene(g, x, y, w, h, o = {}) {
  const hz = y + h * (o.hz || 0.66);
  sky(g, x, y, w, hz - y); stars(g, x, y, w, (hz - y) * 0.5, o.stars || 60, o.seed || 7);
  sun(g, x + w * (o.sx || 0.5), hz - h * (o.sr || 0.2) * 0.35, h * (o.sr || 0.2), hz);
  skyline(g, x, w, hz, h * 0.2, (o.seed || 7) + 3, '#3a1458');
  skyline(g, x, w, hz, h * 0.12, (o.seed || 7) + 9, '#20082e', 'rgba(255,214,120,.75)');
  if (o.palms !== false) { palm(g, x + w * 0.08, hz + 2, h * 0.34, '#12041e', 0.2); palm(g, x + w * 0.94, hz + 2, h * 0.28, '#12041e', -0.25); }
  grid(g, x, hz, w, y + h - hz, x + w * (o.sx || 0.5), o.gridCol || '#ff4dc4');
}

/* ---------------- the logo: ROLLER in chrome over BLAZE in fire, leaning into the run ---------------- */
function chrome(g, y, sz) {
  const gr = g.createLinearGradient(0, y - sz * 0.5, 0, y + sz * 0.5);
  [[0, '#ffffff'], [0.3, '#bdf4ff'], [0.48, '#5ac8ff'], [0.5, '#1a2a6e'], [0.56, '#7a3a9a'], [0.72, '#ff9ad6'], [1, '#fff2fb']].forEach(([t, c]) => gr.addColorStop(t, c));
  return gr;
}
function fire(g, y, sz) {
  const gr = g.createLinearGradient(0, y - sz * 0.5, 0, y + sz * 0.5);
  [[0, '#fffbe0'], [0.22, '#fff27a'], [0.5, '#ffa02e'], [0.78, '#ff3d6e'], [1, '#c81e52']].forEach(([t, c]) => gr.addColorStop(t, c));
  return gr;
}
function logo(g, cx, cy, maxW, size) {
  const SK = 0.24;
  let sz = size; g.save(); g.font = `400 ${sz}px ${FDL}`;
  const fit = () => { g.font = `400 ${sz}px ${FDL}`; return Math.max(g.measureText('ROLLER').width * 0.82, g.measureText('BLAZE').width * 1.18) + sz * 0.7; };
  while (fit() > maxW && sz > 8) sz -= 2;
  const s1 = sz * 0.82, s2 = sz * 1.18, y1 = cy - sz * 0.5, y2 = cy + sz * 0.42;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const draw = (str, s, y, dx, fill, rim) => {
    g.save(); g.translate(cx + dx, y); g.transform(1, 0, -SK, 1, 0, 0); g.font = `400 ${s}px ${FDL}`; g.letterSpacing !== undefined && (g.letterSpacing = s * 0.02 + 'px');
    // drop shadow, ink rim, coloured rim, fill
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = s * 0.34; g.strokeText(str, s * 0.05, s * 0.1); g.fillText(str, s * 0.05, s * 0.1);
    g.lineWidth = s * 0.3; g.strokeText(str, 0, 0);
    g.strokeStyle = rim; g.lineWidth = s * 0.14; g.strokeText(str, 0, 0);
    g.fillStyle = fill(g, 0, s); g.fillText(str, 0, 0);
    g.restore();
  };
  // speed streaks behind BLAZE, off to the left
  g.save(); g.lineCap = 'round';
  for (const [dy, l, c] of [[-0.3, 0.9, '#ff4dc4'], [0, 1.2, '#ffd23f'], [0.3, 0.8, '#5ac8ff']]) {
    const yy = y2 + dy * s2, x1 = cx - g.measureText('BLAZE').width * 0.62 - sz * 0.1;
    g.strokeStyle = INK; g.lineWidth = s2 * 0.16; g.beginPath(); g.moveTo(x1, yy); g.lineTo(x1 - s2 * l, yy); g.stroke();
    g.strokeStyle = c; g.lineWidth = s2 * 0.07; g.beginPath(); g.moveTo(x1, yy); g.lineTo(x1 - s2 * l, yy); g.stroke();
  }
  g.restore();
  draw('ROLLER', s1, y1, -sz * 0.16, chrome, '#ffffff');
  draw('BLAZE', s2, y2, sz * 0.12, fire, '#ffffff');
  // a sparkle on the R
  { g.font = `400 ${s1}px ${FDL}`; const x = cx - sz * 0.16 - g.measureText('ROLLER').width / 2 + s1 * 0.32, y = y1 - s1 * 0.34;
    g.fillStyle = '#fff'; g.beginPath(); const r = s1 * 0.32; g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }
  g.restore();
  return sz;
}

/* ---------------- card furniture ---------------- */
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#fff8f4'; rr(g, x, y, w, h, 20); g.fill(); g.restore();
  g.strokeStyle = '#f2d4e4'; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 14); g.stroke();
}
let sheet = null;
// a paper panel sized to what is printed on it: the content goes on a sheet first, then the paper, then the sheet
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // the printed neon border: pink tube, cyan inner line
  g.save(); g.shadowColor = '#ff4dc4'; g.shadowBlur = 14; g.strokeStyle = '#ff6fd0'; g.lineWidth = 6; rr(g, 10, 10, w - 20, h - 20, 22); g.stroke(); g.restore();
  g.strokeStyle = 'rgba(126,232,255,.7)'; g.lineWidth = 2; rr(g, 20, 20, w - 40, h - 40, 16); g.stroke();
}
// a heading: a slanted bar like a racing stripe
function heading(g, s, x, y, w, col) {
  const h = 60, k = 14;
  g.fillStyle = INK; g.beginPath(); g.moveTo(x + k + 4, y + 4); g.lineTo(x + w + 4, y + 4); g.lineTo(x + w - k + 4, y + h + 4); g.lineTo(x + 4, y + h + 4); g.fill();
  g.fillStyle = col; g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + w, y); g.lineTo(x + w - k, y + h); g.lineTo(x, y + h); g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + k, y + 6, w - k * 2, 8);
  text(g, s, x + w / 2, y + h / 2 + 2, 36, { font: FD, weight: 400, color: '#fff', max: w - 40, stroke: 'rgba(0,0,0,.35)', sw: 6, skew: 0.14 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x + 2, y + 3, 21, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };
// the SPEED meter as on the screen: ten bars that climb, the multiplier after
function meter(g, x, y, w, lit) {
  const bw = w / 13;
  for (let i = 0; i < 10; i++) { const hh = 12 + i * 3.4; g.fillStyle = i < lit ? (i < 4 ? '#7ee8ff' : i < 7 ? '#ffd23f' : '#ff4d6d') : '#d8d0e8'; g.fillRect(x + i * bw * 1.05, y - hh, bw * 0.8, hh); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x + i * bw * 1.05, y - hh, bw * 0.8, hh); }
  text(g, '×8', x + w * 0.92, y - 18, 34, { font: FDL, weight: 400, color: '#ff4d6d', stroke: INK, sw: 6, skew: 0.2 });
}

/* ---------------- the cards (512 × 2048) ---------------- */
function nightBand(g, w, y0, y1, seed) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#1a0b3a'); gr.addColorStop(0.5, '#2c0f52'); gr.addColorStop(1, '#14062c'); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0);
  stars(g, 0, y0, w, y1 - y0, 90, seed);
  // faint neon grid at the very bottom
  grid(g, 0, y1 - 150, w, 150, w / 2, 'rgba(255,77,196,.5)');
}
function plate(g, w, y, iw, m) {   // the price plate and the maker's line
  g.fillStyle = INK; rr(g, m + 34, y + 4, iw - 60, 58, 29); g.fill();
  g.fillStyle = '#ffd23f'; rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 84, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
}
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  nightBand(g, w, 0, h, 11);
  // the logo over a sunset, RIKO skating out of it
  scene(g, 0, 0, w, 600, { hz: 0.8, sr: 0.3, sx: 0.5, seed: 4 });
  logo(g, w / 2, 108, iw - 20, 100);
  pic(g, 'rikoS', w / 2 + 10, 372, 310, { shadow: 'rgba(0,0,0,.45)' });
  // name plate: her name, and who she is under it
  g.fillStyle = INK; rr(g, m + 30, 520, iw - 60, 82, 22); g.fill(); g.strokeStyle = '#7ee8ff'; g.lineWidth = 3; rr(g, m + 36, 526, iw - 72, 70, 17); g.stroke();
  text(g, T('riko'), w / 2, 549, 30, { font: FD, weight: 400, color: '#ff7aa8', max: iw - 100, skew: 0.12 });
  text(g, T('rikoL'), w / 2, 579, 21, { color: '#fff', max: iw - 96 });
  // the catch line on a slanted ribbon
  let y = 616;
  g.fillStyle = INK; g.beginPath(); g.moveTo(m - 2, y + 4); g.lineTo(w - m + 10, y + 4); g.lineTo(w - m - 4, y + 68); g.lineTo(m - 16, y + 68); g.fill();
  g.fillStyle = '#ff3d6e'; g.beginPath(); g.moveTo(m - 6, y); g.lineTo(w - m + 6, y); g.lineTo(w - m - 8, y + 64); g.lineTo(m - 20, y + 64); g.fill();
  text(g, T('tag'), w / 2 - 6, y + 33, 30, { color: '#fff', max: iw - 40, stroke: '#8a1028', sw: 6, skew: 0.12 });
  const F = n => own() && CAB.lang !== 'ja' ? Math.round(n * 0.9) : n;   // Latin and Cyrillic run longer
  // how to play: three numbered steps
  y = section(g, m, 696, iw, g => {
    y = 714; heading(g, T('how'), m + 18, y, iw - 36, '#ff3d6e'); y += 84;
    const step = (n, k, img, ih, draw) => {
      const th = para(g, T(k), m + 70, y, iw - 176, F(26), { align: 'left', measure: true });
      const bh = Math.max(ih + 10, th + 8);
      num(g, n, m + 44, y + 18, '#ff3d6e'); para(g, T(k), m + 70, y, iw - 176, F(26), { align: 'left' });
      if (img) pic(g, img, w - m - 62, y + bh / 2 - 4, ih); else draw(w - m - 62, y + bh / 2);
      y += bh + 18;
    };
    step(1, 's1', 'flag', 96); step(2, 's2', 'rail', 52);
    step(3, 's3', null, 64, (cx, cy) => meter(g, cx - 52, cy + 20, 104, 8));
    return y; });
  // controls
  y += 22; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 20; heading(g, T('ctl'), m + 18, y, iw - 36, '#2a8ad8'); y += 82;
    // the lever and what its three ways do; the two buttons under it
    const lx = m + 96;
    pic(g, 'lever', lx, y + 64, 128);
    [['→  ' + T('acc'), '#2a8ad8'], ['←  ' + T('brk'), '#c81e52'], ['↓  ' + T('duck'), '#6b2a7a']].forEach(([s, c], i) => text(g, s, m + 178, y + 20 + i * 42, 28, { align: 'left', color: c, max: iw - 190 }));
    y += 150;
    [['btnA', 'A', INK, 'jp'], ['btnB', 'B', '#fff', 'tr']].forEach(([k, c, col, t], i) => {
      pic(g, k, lx, y + 26 + i * 64, 54); text(g, c, lx, y + 20 + i * 64, 26, { font: FDL, weight: 400, color: col }); text(g, T(t), m + 178, y + 24 + i * 64, 28, { align: 'left', max: iw - 190 }); });
    y += 64;
    y += 76;
    // B in the air: the trick note, RIKO mid-spin beside it
    const nh = Math.max(140, para(g, T('trN'), 0, 0, iw - 168, F(23), { measure: true, lh: 1.28 }) + 30);
    g.fillStyle = '#ffe8f2'; rr(g, m + 18, y, iw - 36, nh, 16); g.fill();
    pic(g, 'rikoA', m + 74, y + nh / 2, 118);
    para(g, T('trN'), m + 134, y + 15, iw - 168, F(23), { align: 'left', lh: 1.28 });
    y += nh + 14;
    y += para(g, T('pop'), w / 2, y, iw - 50, F(24), { color: '#2a8ad8' });
    return y + 24; });
  plate(g, w, Math.max(y + 20, h - 116), iw, m);
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  nightBand(g, w, 0, h, 29);
  // the gang: who to jump, who to kick
  text(g, T('gang'), w / 2, 84, 40, { font: FD, weight: 400, color: '#fff', stroke: '#ff3d6e', sw: 12, max: iw - 10, skew: 0.14 });
  let y = 126;
  y = section(g, m, y, iw, g => {
    y += 26;
    const c1 = m + iw * 0.27, c2 = m + iw * 0.73;
    pic(g, 'punk', c1, y + 96, 190); pic(g, 'bull', c2, y + 120, 112);
    text(g, T('nP'), c1, y + 210, 26, { color: '#3a1458', max: iw / 2 - 20 }); text(g, T('nB'), c2, y + 210, 26, { color: '#3a1458', max: iw / 2 - 20 });
    y += 236;
    g.fillStyle = '#e2f7ea'; rr(g, m + 18, y, iw - 36, 52, 26); g.fill();
    text(g, '○  ' + T('over'), w / 2, y + 27, 28, { color: '#1f8a4a', max: iw - 60 });
    y += 72;
    // the biker, from behind
    pic(g, 'biker', w / 2, y + 74, 150);
    text(g, T('nK'), w / 2, y + 166, 26, { color: '#3a1458', max: iw - 40 });
    y += 186;
    const bh = para(g, T('bikerN'), w / 2, y, iw - 70, 25, { measure: true }) + 28;
    g.fillStyle = '#ffe6ec'; rr(g, m + 18, y, iw - 36, bh, 18); g.fill();
    para(g, T('bikerN'), w / 2, y + 14, iw - 70, 25, { color: '#c81e52' });
    y += bh + 18;
    // the pot man upstairs
    const tw = iw - 210, tx = m + 180 + tw / 2;
    const ph = Math.max(170, para(g, T('potN'), 0, 0, tw, 24, { measure: true }) + 70);
    pic(g, 'potman', m + 100, y + ph / 2, 160);
    text(g, T('nT'), tx, y + 34, 26, { color: '#3a1458', max: tw });
    para(g, T('potN'), tx, y + 64, tw, 24, { color: '#6b2a7a' });
    return y + ph + 18; });
  // score table
  y += 20; const sy0 = y; y = section(g, m, sy0, iw, g => {
    y += 20; heading(g, T('sc'), m + 18, y, iw - 36, '#ff9a1f'); y += 100;
    const row = (k, ih, label, pts, sub) => { pic(g, k, m + 70, y, ih); text(g, label, m + 124, sub ? y - 13 : y, 28, { align: 'left', max: iw - 300 }); if (sub) text(g, sub, m + 124, y + 20, 21, { align: 'left', color: '#7a6a8a', max: iw - 300 }); text(g, pts, w - m - 28, y, 28, { font: FDL, weight: 400, align: 'right', color: '#c81e52', max: 140 }); y += Math.max(ih * 0.5 + 40, 76); };
    row('tape', 52, T('tape'), '100', T('tapeN'));
    // the letters as the HUD shows them
    { const lx = m + 24; ['B', 'L', 'A', 'Z', 'E'].forEach((c, i) => { g.fillStyle = INK; rr(g, lx + i * 32 + 2, y - 18, 28, 36, 6); g.fill(); g.fillStyle = '#ffd23f'; rr(g, lx + i * 32, y - 20, 28, 36, 6); g.fill(); text(g, c, lx + i * 32 + 14, y - 1, 24, { font: FDL, weight: 400, color: INK }); });
      text(g, T('letters'), m + 196, y, 24, { align: 'left', max: iw - 360 }); text(g, '10000', w - m - 28, y, 28, { font: FDL, weight: 400, align: 'right', color: '#c81e52' }); y += 64; }
    row('rikoA', 66, T('trick'), '500〜6000'); row('cone', 52, T('kick'), '100〜500');
    g.fillStyle = '#fff0c4'; rr(g, m + 18, y - 22, iw - 36, 48, 24); g.fill();
    text(g, '★ ' + T('mult'), w / 2, y + 2, 24, { color: '#a85200', max: iw - 64 });
    y += 46;
    text(g, T('item'), w / 2, y + 14, 24, { color: '#7a6a8a', max: iw - 40 }); y += 74;
    [['helmet', 'helmetN', 50], ['juice', 'juiceN', 60]].forEach(([k, t], i) => { pic(g, k, m + 70, y + i * 70, i ? 60 : 46); text(g, T(t).replace(/\n/g, ''), m + 124, y + i * 70, 24, { align: 'left', color: '#3a1458', max: iw - 150 }); });
    y += 70;
    return y + 60; });
  // BARON rides at the bottom
  y = Math.max(y + 14, h - 330);
  const kg = g.createRadialGradient(w / 2, y + 170, 10, w / 2, y + 170, 250); kg.addColorStop(0, 'rgba(255,61,110,.55)'); kg.addColorStop(1, 'rgba(255,61,110,0)'); g.fillStyle = kg; g.fillRect(14, y - 20, w - 28, 330);
  pic(g, 'baron', w / 2 - 70, y + 160, 290, { shadow: 'rgba(0,0,0,.5)' });
  const bh = para(g, T('boss'), 0, 0, 180, 30, { font: FD, weight: 400, measure: true, lh: 1.1 });
  g.save(); g.shadowColor = INK; g.shadowOffsetY = 3; g.shadowBlur = 0; para(g, T('boss'), w - m - 92, y + 40, 180, 30, { font: FD, weight: 400, color: '#ffd23f', lh: 1.1 }); g.restore();
  const q = /^(ja|zh|zh-TW)$/.test(CAB.lang) ? ['「', '」'] : ['“', '”'];
  para(g, q[0] + T('bossQ') + q[1], w - m - 92, y + 52 + bh, 178, 24, { color: '#ffd5e4' });
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  scene(g, 0, 0, w, h, { hz: 0.72, sr: 0.46, sx: 0.5, seed: 5, stars: 140 });
  // the cast at the ends: RIKO in from the left, BARON and a biker on the right
  pic(g, 'rikoA', w * 0.11, h * 0.5, h * 0.94, { shadow: 'rgba(0,0,0,.45)' });
  pic(g, 'baron', w * 0.87, h * 0.52, h * 0.98, { shadow: 'rgba(0,0,0,.45)' });
  pic(g, 'tape', w * 0.24, h * 0.2, h * 0.16, { rot: -0.3 });
  const sz = logo(g, w / 2, h * 0.47, w * 0.44, h * 0.3);
  if (CAB.lang !== 'en') text(g, T('tag'), w / 2, h * 0.9, h * 0.07, { color: '#fff', max: w * 0.42, stroke: INK, sw: h * 0.02 });
  else text(g, 'BLAZE THROUGH THE SUNSET CITY!', w / 2, h * 0.9, h * 0.07, { font: FDL, weight: 400, color: '#fff', max: w * 0.42, stroke: INK, sw: h * 0.02, skew: 0.15 });
  // edge vignette: lightbox falloff
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  return sz;
}
// the side of the cabinet (the canvas has the cabinet's front on the right)
function side(g, w, h, s, safe) {
  // an airbrushed synthwave poster (こあ 2026-12-11「アート性の高い側面」): the striped sun on a neon horizon with wireframe
  // hills, the highway running down out of it, Riko flying at you on a ribbon of light, the chrome title, the gang behind
  const K = window.BBArt; if (!K) return;
  const hz = h * 0.36;
  sky(g, 0, 0, w, hz); stars(g, 0, 0, w, hz * 0.6, 170, 5);
  K.glow(g, w * 0.5, hz - h * 0.08, w * 0.9, 'rgba(255,120,200,.45)', 0.8);
  sun(g, w * 0.48, hz - h * 0.085, w * 0.42, hz);
  // wireframe hills on the horizon
  { g.save(); const hill = (x0, x1, top, col) => { g.fillStyle = '#1a0630'; g.strokeStyle = col; g.lineWidth = 1.6; g.shadowColor = col; g.shadowBlur = 6;
      g.beginPath(); g.moveTo(x0, hz); const pk = (x0 + x1) / 2; g.lineTo(pk, hz - top); g.lineTo(x1, hz); g.closePath(); g.fill(); g.stroke();
      for (let i = 1; i < 6; i++) { const t = i / 6; g.beginPath(); g.moveTo(x0 + (pk - x0) * t, hz - top * t); g.lineTo(x1 - (x1 - pk) * t, hz - top * t); g.stroke(); g.beginPath(); g.moveTo(pk, hz - top); g.lineTo(x0 + (x1 - x0) * t, hz); g.stroke(); } };
    hill(-w * 0.3, w * 0.45, h * 0.06, '#36e2ff'); hill(w * 0.55, w * 1.3, h * 0.075, '#36e2ff'); hill(w * 0.2, w * 0.8, h * 0.035, '#ff6ad5'); g.restore(); }
  skyline(g, w * 0.3, w * 0.4, hz, h * 0.03, 11, '#20082e', 'rgba(255,214,120,.8)');
  palm(g, w * 0.06, hz + 2, h * 0.2, '#0c0216', 0.22); palm(g, w * 0.92, hz + 2, h * 0.16, '#0c0216', -0.3);
  // the floor: the grid, and the highway running out of the sun to the front
  grid(g, 0, hz, w, h * 0.26, w * 0.48, '#ff4dc4');
  { g.save(); const vx = w * 0.48, y1 = hz + h * 0.26; g.fillStyle = 'rgba(10,2,24,.85)'; g.beginPath(); g.moveTo(vx - w * 0.02, hz); g.lineTo(vx + w * 0.02, hz); g.lineTo(vx + w * 0.5, y1); g.lineTo(vx - w * 0.5, y1); g.closePath(); g.fill();
    g.strokeStyle = '#36e2ff'; g.lineWidth = 2; g.shadowColor = '#36e2ff'; g.shadowBlur = 8; for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(vx + s2 * w * 0.02, hz); g.lineTo(vx + s2 * w * 0.5, y1); g.stroke(); }
    g.fillStyle = '#fff27a'; for (let i = 0; i < 9; i++) { const t0 = Math.pow(i / 9, 1.8), t1 = Math.pow((i + 0.5) / 9, 1.8), ya = hz + (y1 - hz) * t0, yb = hz + (y1 - hz) * t1, wa = 1 + t0 * w * 0.02, wb = 1 + t1 * w * 0.02; g.beginPath(); g.moveTo(vx - wa, ya); g.lineTo(vx + wa, ya); g.lineTo(vx + wb, yb); g.lineTo(vx - wb, yb); g.fill(); }
    g.restore(); }
  // the ribbon of light Riko leaves behind her, from the sun to her skates
  const rx = w * 0.46, ry = h * 0.5;
  { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, hz, 0, ry + h * 0.05); gr.addColorStop(0, 'rgba(54,226,255,0)'); gr.addColorStop(0.5, 'rgba(54,226,255,.55)'); gr.addColorStop(1, 'rgba(255,106,213,.9)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(w * 0.48, hz); g.bezierCurveTo(w * 0.2, h * 0.42, w * 0.9, h * 0.44, rx + w * 0.02, ry + h * 0.07); g.lineTo(rx - w * 0.12, ry + h * 0.06); g.bezierCurveTo(w * 0.62, h * 0.44, w * 0.1, h * 0.42, w * 0.47, hz); g.fill(); g.restore(); }
  K.speed(g, rx, ry, 44, w * 0.36, w * 0.75, '#ffffff', 0.3, 17);
  K.glow(g, rx, ry, w * 0.5, 'rgba(255,120,220,.4)');
  pic(g, 'rikoA', rx, ry, w * 0.66, { rot: -0.08, shadow: 'rgba(20,0,40,.6)' });
  for (const [x, y, r] of [[0.2, 0.46, 0.05], [0.74, 0.53, 0.035], [0.3, 0.57, 0.03]]) K.twinkle(g, w * x, h * y, w * r, '#fff');
  // the lower half: night tarmac with a halftone sheen, the chrome title, the gang roaring after her
  K.vgrad(g, 0, h * 0.62, w, h * 0.38, [[0, '#1a0630'], [1, '#07020e']]);
  K.halftone(g, 0, h * 0.62, w, h * 0.38, w * 0.032, 'rgba(255,77,196,.22)', (x, y) => 1 - (y - h * 0.62) / (h * 0.38));
  { g.save(); g.fillStyle = '#ff4dc4'; g.shadowColor = '#ff4dc4'; g.shadowBlur = 10; g.fillRect(0, h * 0.62, w, 3); g.restore(); }
  { const F = K.fit(safe, w, h * 0.7 - w * 0.22, h * 0.7 + w * 0.2); logo(g, F.cx, h * 0.7, Math.min(w * 0.92, F.w), w * 0.2); }   // inside what the cabinet shows (BBArt.fit)
  // chrome horizon lines under the title
  for (let i = 0; i < 4; i++) { const y = h * 0.775 + i * h * 0.008; g.fillStyle = ['#bdf4ff', '#5ac8ff', '#ff9ad6', '#ff4dc4'][i]; g.fillRect(w * (0.12 + i * 0.04), y, w * (0.76 - i * 0.08), h * 0.003); }
  K.speed(g, w * 1.2, h * 0.88, 40, w * 0.1, w * 1.4, '#36e2ff', 0.25, 23);
  pic(g, 'biker', w * 0.34, h * 0.86, w * 0.5, { shadow: 'rgba(0,0,0,.6)' });
  pic(g, 'punk', w * 0.78, h * 0.84, w * 0.26, { shadow: 'rgba(0,0,0,.6)' });
  pic(g, 'bull', w * 0.72, h * 0.95, w * 0.22);
  pic(g, 'cone', w * 0.12, h * 0.95, w * 0.1); pic(g, 'tape', w * 0.5, h * 0.96, w * 0.1, { rot: 0.3 });
  K.vignette(g, w, h, 0.35);
  K.grain(g, w, h, 5000, 0.05, 15);
}
function panel(g, w, h, L) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a0b4a'); gr.addColorStop(1, '#10041e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  grid(g, 0, h * 0.45, w, h * 0.55, w / 2, 'rgba(255,77,196,.55)');
  stars(g, 0, 0, w, h * 0.45, 70, 17);
  const cols = ['#ff3d6e', '#ffc22e', '#22b8e8']; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, h - 26 - i * 9, w, 6); });
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  // lever plate: arrows, with → and ← named
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(0, -110); g.lineTo(10, -94); g.lineTo(-10, -94); g.fill(); g.restore(); }
  text(g, T('acc'), lx + 160, ly, 26, { color: '#7ee8ff', max: 150 }); text(g, T('brk'), lx - 160, ly, 26, { color: '#ff7aa8', max: 150 }); text(g, T('duck'), lx, ly + 132, 26, { color: '#fff', max: 200 });
  const lab = (xy, s, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + dy, 28, { color: col, max: 220 }); };
  lab(L.a, 'A  ' + T('jp'), '#ffd23f'); lab(L.b, 'B  ' + T('tr'), '#5fd6ff');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.5, h * 0.7, w * 0.2, 70);
  pic(g, 'rikoA', w * 0.37, h * 0.68, 110); pic(g, 'tape', w * 0.63, h * 0.7, 50, { rot: 0.3 });
}

window.ROLLER_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side, logo,
  card(g, w, h, s) { (s === 'L' ? cardHow : cardCast)(g, w, h); },
  panel,
});
})();
