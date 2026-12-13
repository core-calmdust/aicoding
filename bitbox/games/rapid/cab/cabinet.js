/* RAPID RAFTERS — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art,
   the control panel overlay and the printed logo. Illustrated (art.js), set in print fonts, in the player's language.
   app.js hands these to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the
   language changes. claude/bitbox-rapid-spec.md §9. */
(function () {
'use strict';
const A = window.RAPID_ART, M = window.MOCHI_ART || {};
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { tag: 'ジャングルの急流をくだれ！', how: 'あそびかた', s1: '鉄砲水が迫る！村の鐘をくぐって時間をのばし、ゴールの桟橋へ', s2: '岩や敵に当たると丸太が折れる。丸太を拾うほど、いかだは速くなる', s3: '水を読め！白く明るい水ほど流れが速い', ctl: 'そうさ', mv: '漕ぐ（↑はやく ↓もどす）', oar: 'オール', hop: 'ジャンプ', tip: 'Aで低い岩やワニの背中を跳びこせる。滝のふちでジャンプすると BIG AIR！', play: '1プレイ', cast: 'キャラクター', rio: 'リオ', rioL: '川の案内人。のみこまれた黄金の神像を取りもどせ！', kiki: 'キキ', kikiL: '相棒のオウム。危ないところを先に教えてくれる', yk: '川の生きもの', nC: 'ワニ', nP: 'ピラニア', nM: 'サル', nB: 'コウモリ', bonk: 'オールでたたけば得点！', nH: 'カバ', hipL: '背中に乗るとはずんで大ジャンプ', sc: 'とくてん', coin: 'コイン', gem: '宝石', idol: '神像のかけら', all5: '5つそろえば 50000点', time: '残り時間1秒ごとに200点', boss: 'ボス', snapL: '雷の峡谷の主。泡の輪から逃げ、鼻先をたたけ', whiskL: '大渦の主。口が開いたらタルをたたきこめ！' },
  en: { tag: 'RIDE THE JUNGLE RAPIDS!', how: 'HOW TO PLAY', s1: 'A flood is coming! Ring each village bell for more time and reach the landing', s2: 'Hit a rock or a beast and a log snaps. The more logs, the faster the raft', s3: 'Read the water! The paler it is, the faster it runs', ctl: 'CONTROLS', mv: 'Paddle (↑ faster ↓ back)', oar: 'Oar', hop: 'Hop', tip: 'Hop with A over low rocks and croc backs. Hop at a waterfall’s lip for a BIG AIR!', play: '1 PLAY', cast: 'CHARACTERS', rio: 'Rio', rioL: 'The river guide. Bring back the swallowed golden idol!', kiki: 'Kiki', kikiL: 'Her parrot. Squawks before trouble comes', yk: 'RIVER LIFE', nC: 'Snapper', nP: 'Piranha', nM: 'Monkey', nB: 'Bat', bonk: 'Bonk them with the oar for points!', nH: 'Hippo', hipL: 'Land on its back for a big bounce', sc: 'SCORE', coin: 'Coin', gem: 'Gems', idol: 'Idol piece', all5: 'All five: 50000', time: '200 for every second left on the clock', boss: 'BOSSES', snapL: 'Lord of the gorge. Dodge the bubble ring, bonk its snout', whiskL: 'Lord of the maelstrom. Bat a barrel into its open mouth!' },
  zh: { tag: '冲下丛林激流！', how: '玩法', s1: '洪水来了！穿过村子的警钟增加时间，抵达终点码头', s2: '撞到岩石或敌人，圆木就会折断。圆木越多，木筏越快', s3: '看懂水流！水色越浅越亮，流得越快', ctl: '操作', mv: '划桨（↑加速 ↓后退）', oar: '桨', hop: '跳跃', tip: '按A跳过矮礁石和鳄鱼背。在瀑布边缘起跳就是 BIG AIR！', play: '1局', cast: '角色', rio: '莉欧', rioL: '河流向导。夺回被吞下的黄金神像！', kiki: '琪琪', kikiL: '她的鹦鹉，会先提醒危险', yk: '河中生物', nC: '鳄鱼', nP: '食人鱼', nM: '猴子', nB: '蝙蝠', bonk: '用桨敲打可得分！', nH: '河马', hipL: '跳到背上可弹得很高', sc: '得分', coin: '金币', gem: '宝石', idol: '神像碎片', all5: '集齐五块 50000分', time: '剩余时间每秒200分', boss: '首领', snapL: '峡谷之主。躲开泡泡圈，敲它的鼻尖', whiskL: '漩涡之主。趁它张嘴把木桶打进去！' },
  'zh-TW': { tag: '衝下叢林激流！', how: '玩法', s1: '洪水來了！穿過村子的警鐘增加時間，抵達終點碼頭', s2: '撞到岩石或敵人，圓木就會折斷。圓木越多，木筏越快', s3: '看懂水流！水色越淺越亮，流得越快', ctl: '操作', mv: '划槳（↑加速 ↓後退）', oar: '槳', hop: '跳躍', tip: '按A跳過矮礁石和鱷魚背。在瀑布邊緣起跳就是 BIG AIR！', play: '1局', cast: '角色', rio: '莉歐', rioL: '河流嚮導。奪回被吞下的黃金神像！', kiki: '琪琪', kikiL: '她的鸚鵡，會先提醒危險', yk: '河中生物', nC: '鱷魚', nP: '食人魚', nM: '猴子', nB: '蝙蝠', bonk: '用槳敲打可得分！', nH: '河馬', hipL: '跳到背上可彈得很高', sc: '得分', coin: '金幣', gem: '寶石', idol: '神像碎片', all5: '集齊五塊 50000分', time: '剩餘時間每秒200分', boss: '頭目', snapL: '峽谷之主。躲開泡泡圈，敲牠的鼻尖', whiskL: '漩渦之主。趁牠張嘴把木桶打進去！' },
  ko: { tag: '정글 급류를 타고 내려가라!', how: '플레이 방법', s1: '홍수가 온다! 마을 종 아래를 지나 시간을 늘리고 도착 부두로', s2: '바위나 적에 부딪히면 통나무가 부러진다. 통나무가 많을수록 뗏목이 빨라진다', s3: '물을 읽어라! 밝고 하얀 물일수록 빠르다', ctl: '조작', mv: '노 젓기 (↑빠르게 ↓뒤로)', oar: '노', hop: '점프', tip: 'A로 낮은 바위와 악어 등을 뛰어넘는다. 폭포 끝에서 점프하면 BIG AIR!', play: '1플레이', cast: '캐릭터', rio: '리오', rioL: '강 안내인. 삼켜진 황금 신상을 되찾아라!', kiki: '키키', kikiL: '단짝 앵무새. 위험을 먼저 알려 준다', yk: '강의 생물', nC: '악어', nP: '피라냐', nM: '원숭이', nB: '박쥐', bonk: '노로 때리면 득점!', nH: '하마', hipL: '등에 올라타면 크게 튀어 오른다', sc: '득점', coin: '코인', gem: '보석', idol: '신상 조각', all5: '5개 모으면 50000점', time: '남은 시간 1초마다 200점', boss: '보스', snapL: '협곡의 주인. 거품 고리를 피해 코끝을 때려라', whiskL: '소용돌이의 주인. 입을 벌리면 통을 쳐 넣어라!' },
  es: { tag: '¡BAJA LOS RÁPIDOS DE LA SELVA!', how: 'CÓMO JUGAR', s1: '¡Viene una riada! Pasa bajo la campana de cada aldea para ganar tiempo y llega al embarcadero', s2: 'Una roca o una fiera parte un tronco. Cuantos más troncos, más rápida la balsa', s3: '¡Lee el agua! Cuanto más clara, más rápida', ctl: 'CONTROLES', mv: 'Remar (↑ rápido ↓ atrás)', oar: 'Remo', hop: 'Salto', tip: 'Salta con A rocas bajas y lomos de cocodrilo. ¡Salta en el borde de una cascada para un BIG AIR!', play: '1 PARTIDA', cast: 'PERSONAJES', rio: 'Rio', rioL: 'La guía del río. ¡Recupera el ídolo de oro tragado!', kiki: 'Kiki', kikiL: 'Su loro. Grita antes del peligro', yk: 'VIDA DEL RÍO', nC: 'Cocodrilo', nP: 'Piraña', nM: 'Mono', nB: 'Murciélago', bonk: '¡Golpéalos con el remo y suma puntos!', nH: 'Hipopótamo', hipL: 'Cae en su lomo para rebotar alto', sc: 'PUNTOS', coin: 'Moneda', gem: 'Gemas', idol: 'Pieza del ídolo', all5: 'Las cinco: 50000', time: '200 por cada segundo que quede', boss: 'JEFES', snapL: 'Señor del cañón. Esquiva el anillo de burbujas y golpea su hocico', whiskL: 'Señor del remolino. ¡Mete un barril en su boca abierta!' },
  fr: { tag: 'DÉVALE LES RAPIDES DE LA JUNGLE !', how: 'COMMENT JOUER', s1: 'Une crue arrive ! Passe sous la cloche de chaque village pour gagner du temps et rejoins l’embarcadère', s2: 'Un rocher ou une bête brise un rondin. Plus de rondins, radeau plus rapide', s3: 'Lis l’eau ! Plus elle est claire, plus elle est rapide', ctl: 'COMMANDES', mv: 'Pagayer (↑ vite ↓ freiner)', oar: 'Rame', hop: 'Saut', tip: 'Saute avec A les rochers bas et le dos des crocos. Saute au bord d’une chute pour un BIG AIR !', play: '1 PARTIE', cast: 'PERSONNAGES', rio: 'Rio', rioL: 'La guide du fleuve. Reprends l’idole d’or avalée !', kiki: 'Kiki', kikiL: 'Son perroquet. Il crie avant le danger', yk: 'FAUNE DU FLEUVE', nC: 'Croco', nP: 'Piranha', nM: 'Singe', nB: 'Chauve-souris', bonk: 'Frappe-les à la rame pour des points !', nH: 'Hippo', hipL: 'Atterris sur son dos pour rebondir', sc: 'POINTS', coin: 'Pièce', gem: 'Gemmes', idol: 'Morceau d’idole', all5: 'Les cinq : 50000', time: '200 par seconde restante', boss: 'BOSS', snapL: 'Seigneur des gorges. Évite l’anneau de bulles, frappe son museau', whiskL: 'Seigneur du maelström. Envoie un tonneau dans sa gueule ouverte !' },
  pt: { tag: 'DESÇA AS CORREDEIRAS DA SELVA!', how: 'COMO JOGAR', s1: 'Vem aí uma enchente! Passe sob o sino de cada vila para ganhar tempo e chegue ao cais', s2: 'Uma pedra ou um bicho quebra um tronco. Quanto mais troncos, mais rápida a jangada', s3: 'Leia a água! Quanto mais clara, mais rápida', ctl: 'CONTROLES', mv: 'Remar (↑ rápido ↓ voltar)', oar: 'Remo', hop: 'Pulo', tip: 'Pule com A pedras baixas e costas de jacaré. Pule na beira da cachoeira para um BIG AIR!', play: '1 JOGO', cast: 'PERSONAGENS', rio: 'Rio', rioL: 'A guia do rio. Recupere o ídolo de ouro engolido!', kiki: 'Kiki', kikiL: 'Seu papagaio. Avisa antes do perigo', yk: 'VIDA DO RIO', nC: 'Jacaré', nP: 'Piranha', nM: 'Macaco', nB: 'Morcego', bonk: 'Acerte-os com o remo e ganhe pontos!', nH: 'Hipopótamo', hipL: 'Caia nas costas dele para quicar alto', sc: 'PONTOS', coin: 'Moeda', gem: 'Gemas', idol: 'Peça do ídolo', all5: 'As cinco: 50000', time: '200 por segundo restante', boss: 'CHEFES', snapL: 'Senhor do cânion. Fuja do anel de bolhas e acerte o focinho', whiskL: 'Senhor do redemoinho. Jogue um barril na boca aberta!' },
  de: { tag: 'STÜRZ DICH IN DIE DSCHUNGEL-STROMSCHNELLEN!', how: 'SPIELANLEITUNG', s1: 'Eine Flutwelle kommt! Unter jeder Dorfglocke hindurch gibt es Zeit – ab zum Anleger', s2: 'Felsen oder Tiere brechen einen Stamm. Je mehr Stämme, desto schneller das Floß', s3: 'Lies das Wasser! Je heller, desto schneller', ctl: 'STEUERUNG', mv: 'Paddeln (↑ schneller ↓ zurück)', oar: 'Ruder', hop: 'Sprung', tip: 'Mit A über flache Felsen und Krokodilrücken springen. Am Rand eines Wasserfalls: BIG AIR!', play: '1 SPIEL', cast: 'FIGUREN', rio: 'Rio', rioL: 'Die Flussführerin. Hol das verschluckte Goldidol zurück!', kiki: 'Kiki', kikiL: 'Ihr Papagei. Kreischt, bevor es gefährlich wird', yk: 'FLUSSBEWOHNER', nC: 'Kroko', nP: 'Piranha', nM: 'Affe', nB: 'Fledermaus', bonk: 'Mit dem Ruder hauen gibt Punkte!', nH: 'Nilpferd', hipL: 'Auf seinem Rücken federst du hoch', sc: 'PUNKTE', coin: 'Münze', gem: 'Edelsteine', idol: 'Idol-Stück', all5: 'Alle fünf: 50000', time: '200 pro übrige Sekunde', boss: 'BOSSE', snapL: 'Herr der Schlucht. Weich dem Blasenring aus, hau ihm auf die Schnauze', whiskL: 'Herr des Strudels. Schlag ein Fass in sein offenes Maul!' },
  ru: { tag: 'ВНИЗ ПО ПОРОГАМ ДЖУНГЛЕЙ!', how: 'КАК ИГРАТЬ', s1: 'Идёт паводок! Проходи под колоколами деревень, чтобы получить время, и доберись до причала', s2: 'Удар о камень или зверя ломает бревно. Чем больше брёвен, тем быстрее плот', s3: 'Читай воду! Чем светлее, тем быстрее течение', ctl: 'УПРАВЛЕНИЕ', mv: 'Грести (↑ быстрее ↓ назад)', oar: 'Весло', hop: 'Прыжок', tip: 'A — прыжок через низкие камни и спины крокодилов. Прыжок у края водопада — BIG AIR!', play: '1 ИГРА', cast: 'ПЕРСОНАЖИ', rio: 'Рио', rioL: 'Речной проводник. Верни проглоченного золотого идола!', kiki: 'Кики', kikiL: 'Её попугай. Кричит, пока беда не пришла', yk: 'ЖИТЕЛИ РЕКИ', nC: 'Крокодил', nP: 'Пиранья', nM: 'Обезьяна', nB: 'Летучая мышь', bonk: 'Бей веслом — получай очки!', nH: 'Бегемот', hipL: 'Прыгни ему на спину — подбросит высоко', sc: 'ОЧКИ', coin: 'Монета', gem: 'Самоцветы', idol: 'Часть идола', all5: 'Все пять: 50000', time: '200 за каждую оставшуюся секунду', boss: 'БОССЫ', snapL: 'Хозяин ущелья. Уйди от кольца пузырей, бей по носу', whiskL: 'Хозяин водоворота. Забей бочку в открытую пасть!' },
  tr: { tag: 'ORMAN AKINTILARINDAN AŞAĞI!', how: 'NASIL OYNANIR', s1: 'Sel geliyor! Köy çanlarının altından geçip süre kazan ve iskeleye var', s2: 'Kayaya ya da hayvana çarpınca kütük kırılır. Kütük çoğaldıkça sal hızlanır', s3: 'Suyu oku! Ne kadar açıksa o kadar hızlı', ctl: 'KONTROLLER', mv: 'Kürek (↑ hızlı ↓ geri)', oar: 'Kürek', hop: 'Zıpla', tip: 'A ile alçak kayaların ve timsah sırtlarının üstünden atla. Şelale kenarında zıpla: BIG AIR!', play: '1 OYUN', cast: 'KARAKTERLER', rio: 'Rio', rioL: 'Nehir rehberi. Yutulan altın putu geri al!', kiki: 'Kiki', kikiL: 'Papağanı. Tehlikeyi önceden haber verir', yk: 'NEHİR CANLILARI', nC: 'Timsah', nP: 'Pirana', nM: 'Maymun', nB: 'Yarasa', bonk: 'Kürekle vur, puan kazan!', nH: 'Su aygırı', hipL: 'Sırtına düşersen yükseğe sekersin', sc: 'PUAN', coin: 'Altın', gem: 'Mücevher', idol: 'Put parçası', all5: 'Beşi birden: 50000', time: 'Kalan her saniye için 200', boss: 'BOSSLAR', snapL: 'Kanyonun efendisi. Kabarcık halkasından kaç, burnuna vur', whiskL: 'Girdabın efendisi. Açık ağzına bir fıçı vur!' },
  id: { tag: 'TURUNI JERAM HUTAN!', how: 'CARA MAIN', s1: 'Banjir datang! Lewati lonceng tiap desa untuk tambahan waktu, lalu capai dermaga', s2: 'Menabrak batu atau hewan mematahkan satu kayu. Makin banyak kayu, makin cepat rakitnya', s3: 'Baca airnya! Makin terang, makin deras', ctl: 'KONTROL', mv: 'Dayung (↑ cepat ↓ mundur)', oar: 'Dayung', hop: 'Lompat', tip: 'Lompat dengan A melewati batu rendah dan punggung buaya. Lompat di bibir air terjun untuk BIG AIR!', play: '1 MAIN', cast: 'KARAKTER', rio: 'Rio', rioL: 'Pemandu sungai. Rebut kembali patung emas yang tertelan!', kiki: 'Kiki', kikiL: 'Burung beonya. Berteriak sebelum bahaya datang', yk: 'PENGHUNI SUNGAI', nC: 'Buaya', nP: 'Piranha', nM: 'Monyet', nB: 'Kelelawar', bonk: 'Pukul dengan dayung untuk poin!', nH: 'Kuda nil', hipL: 'Mendarat di punggungnya untuk memantul tinggi', sc: 'POIN', coin: 'Koin', gem: 'Permata', idol: 'Kepingan patung', all5: 'Lengkap lima: 50000', time: '200 untuk tiap detik tersisa', boss: 'BOS', snapL: 'Penguasa ngarai. Hindari cincin gelembung, pukul moncongnya', whiskL: 'Penguasa pusaran. Pukul tong ke mulutnya yang terbuka!' },
  hi: { tag: 'जंगल की तेज़ धारा में उतरो!', how: 'कैसे खेलें', s1: 'बाढ़ आ रही है! हर गाँव की घंटी के नीचे से गुज़रकर समय बढ़ाओ और घाट तक पहुँचो', s2: 'चट्टान या जानवर से टक्कर पर एक लट्ठा टूटता है। जितने ज़्यादा लट्ठे, उतना तेज़ बेड़ा', s3: 'पानी पढ़ो! जितना हल्का रंग, उतनी तेज़ धारा', ctl: 'नियंत्रण', mv: 'चप्पू (↑ तेज़ ↓ पीछे)', oar: 'चप्पू', hop: 'छलांग', tip: 'A से नीची चट्टानों और मगर की पीठ के ऊपर कूदो। झरने के किनारे कूदो तो BIG AIR!', play: '1 खेल', cast: 'पात्र', rio: 'रियो', rioL: 'नदी की गाइड। निगली गई सोने की मूर्ति वापस लाओ!', kiki: 'किकी', kikiL: 'उसका तोता। ख़तरे से पहले चिल्लाता है', yk: 'नदी के जीव', nC: 'मगर', nP: 'पिरान्हा', nM: 'बंदर', nB: 'चमगादड़', bonk: 'चप्पू से मारो, अंक पाओ!', nH: 'दरियाई घोड़ा', hipL: 'उसकी पीठ पर उतरो, ऊँचा उछलो', sc: 'अंक', coin: 'सिक्का', gem: 'रत्न', idol: 'मूर्ति का टुकड़ा', all5: 'पाँचों: 50000', time: 'बचे हर सेकंड के 200', boss: 'बॉस', snapL: 'घाटी का स्वामी। बुलबुलों के घेरे से बचो, थूथन पर मारो', whiskL: 'भँवर का स्वामी। खुले मुँह में पीपा मारो!' },
  ar: { tag: 'انطلق في منحدرات الغابة!', how: 'طريقة اللعب', s1: 'الفيضان قادم! مرّ تحت جرس كل قرية لتكسب وقتًا وابلغ رصيف الوصول', s2: 'الاصطدام بصخرة أو حيوان يكسر جذعًا. كلما زادت الجذوع أسرع الطوف', s3: 'اقرأ الماء! كلما كان أفتح كان أسرع', ctl: 'التحكم', mv: 'التجديف (↑ أسرع ↓ للخلف)', oar: 'مجداف', hop: 'قفزة', tip: 'اقفز بـ A فوق الصخور المنخفضة وظهور التماسيح. اقفز عند حافة الشلال لـ BIG AIR!', play: 'لعبة واحدة', cast: 'الشخصيات', rio: 'ريو', rioL: 'مرشدة النهر. استعد التمثال الذهبي المبتلَع!', kiki: 'كيكي', kikiL: 'ببغاؤها. يصيح قبل الخطر', yk: 'كائنات النهر', nC: 'تمساح', nP: 'بيرانا', nM: 'قرد', nB: 'خفاش', bonk: 'اضربها بالمجداف لتربح النقاط!', nH: 'فرس النهر', hipL: 'اهبط على ظهره لترتد عاليًا', sc: 'النقاط', coin: 'عملة', gem: 'جواهر', idol: 'قطعة التمثال', all5: 'الخمس كلها: 50000', time: '200 لكل ثانية متبقية', boss: 'الزعماء', snapL: 'سيد الوادي. تجنّب حلقة الفقاعات واضرب خطمه', whiskL: 'سيد الدوامة. اضرب برميلًا في فمه المفتوح!' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … rapid); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'RR Dela', " + SYS, FB = "'RR Round', " + SYS;
const FDL = "'RR Dela', sans-serif";   // the logo and numbers: always the print face (Latin only)
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['RR Dela', 'cabfont-dela.woff2', '400'], ['RR Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=2)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { rio: A.rio('paddle'), cheer: A.rio('cheer'), kiki: A.kiki(true), kikiP: A.kiki(false), raft: A.raft(), croc: A.croc(), pir: A.piranha(), monkey: A.monkey(), hippo: A.hippo(), bat: A.bat(), barrel: A.barrel(), coin: A.coin(), gem: A.gem('#e8344e', '#a81c36'), gem2: A.gem('#4aa8ff', '#1f5ad0'), idol: A.idol(), snapper: A.snapper(), catfish: A.catfish(), palm: A.palm() };
  if (M.lever) { pics.lever = M.lever(); pics.btnA = M.button('#ffc81e', '#c99a00'); pics.btnB = M.button('#36b8ff', '#1f6fd0'); }
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1e1a2e';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); }
  g.fillStyle = o.color || INK; g.fillText(s, x, y); g.restore(); return sz;
}
function para(g, s, x, y, w, size, o = {}) {
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = /[　-鿿]/.test(s);   // Japanese and Chinese break between any two characters (a Latin word stays whole)
  const lines = [];
  for (const part of s.split('\n')) {
    const units = cjk ? part.match(/[A-Za-z0-9!?’'.,()↑↓]+|\s+|./g) || [] : part.split(/( +)/); let cur = '';
    for (const u of units) { const t = cur + u; if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; } else cur = t; }
    if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.28);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  if (CAB.lang === 'ar' && o.align === 'left') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
const rnd = seed => { let a = seed || 1; return () => (a = a * 16807 % 2147483647) / 2147483647; };
// the jungle at dusk: a green-gold sky, layered canopy
function jungleBand(g, w, y0, y1, seed) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#0c3a2c'); gr.addColorStop(0.45, '#145c3c'); gr.addColorStop(1, '#0a2a22'); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0);
  const r = rnd(seed); g.save();
  for (let k = 0; k < 3; k++) { g.fillStyle = ['rgba(20,90,50,.5)', 'rgba(30,120,60,.45)', 'rgba(60,160,70,.35)'][k]; for (let i = 0; i < 14; i++) { const x = r() * w, y = y0 + r() * (y1 - y0), rr2 = 30 + r() * 60; g.beginPath(); g.arc(x, y, rr2, 0, 7); g.fill(); } }
  g.restore();
}
// river water: blue bands with white flow lines (a dt picks the look of fast water)
function water(g, x, y, w, h, seed, fast) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#2ec4e6'); gr.addColorStop(1, '#0e4a73'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const r = rnd(seed); g.save(); g.lineCap = 'round';
  for (let i = 0; i < (fast ? 90 : 50); i++) { const px = x + r() * w, py = y + r() * h, l = 14 + r() * (fast ? 50 : 30); g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; g.lineWidth = 1.5 + r() * 2.5; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + l * 0.5, py + (r() - 0.5) * 6, px + l, py + (r() - 0.5) * 4); g.stroke(); }
  g.restore();
}
function heading(g, s, x, y, w, col) {
  const h = 62; g.fillStyle = col; rr(g, x, y, w, h, 14); g.fill();
  g.fillStyle = 'rgba(255,255,255,.2)'; rr(g, x + 5, y + 5, w - 10, h / 2 - 5, 10); g.fill();
  text(g, s, x + w / 2, y + h / 2 + 2, 38, { font: FD, weight: 400, color: '#fff', max: w - 28, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); text(g, String(n), x, y + 1, 28, { font: FDL, weight: 400, color: '#fff' }); };
// a parchment panel sized to what is printed on it: draw the content on a sheet first, then the paper, then the sheet
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#fbf1d8'; rr(g, x, y, w, h, 16); g.fill(); g.restore();
  g.strokeStyle = '#d8b878'; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 11); g.stroke();
}
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // a carved wooden frame with rope lashings at the corners
  g.strokeStyle = '#8a5426'; g.lineWidth = 12; rr(g, 9, 9, w - 18, h - 18, 22); g.stroke();
  g.strokeStyle = '#e0a868'; g.lineWidth = 3; rr(g, 6, 6, w - 12, h - 12, 24); g.stroke();
  g.strokeStyle = 'rgba(224,168,104,.4)'; g.lineWidth = 2; rr(g, 21, 21, w - 42, h - 42, 16); g.stroke();
  for (const [x, y] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]) { g.fillStyle = '#e8d8a8'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); }
}

/* ---------------- the logo ----------------
   RAPID: water letters (white rim, a cyan-to-deep-blue fill, foam on the tops), leaning forward; RAFTERS: carved wood
   letters on three lashed logs. cx, cy: the middle; maxW: the width it may take; size: the height of RAPID's letters */
function logo(g, cx, cy, maxW, size) {
  let sz = size; const lay = s => { g.font = `400 ${s}px ${FDL}`; return Math.max(g.measureText('RAPID').width * 1.1, g.measureText('RAFTERS').width * 0.78 + s * 0.6); };
  while (lay(sz) > maxW && sz > 10) sz -= 2;
  g.save(); g.translate(cx, cy); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const s2 = sz * 0.72, ry = -sz * 0.38, fy = sz * 0.46;
  // the logs behind RAFTERS
  g.font = `400 ${s2}px ${FDL}`; const lw = g.measureText('RAFTERS').width + sz * 0.7;
  for (let k = 0; k < 3; k++) {
    const y = fy - s2 * 0.42 + k * s2 * 0.32, h = s2 * 0.34, x0 = -lw / 2 + (k % 2 ? sz * 0.08 : 0);
    g.fillStyle = INK; rr(g, x0 - 4, y - 4, lw + 8, h + 8, h / 2 + 4); g.fill();
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#e0a868'); gr.addColorStop(0.5, '#b8783e'); gr.addColorStop(1, '#7a4a20'); g.fillStyle = gr; rr(g, x0, y, lw, h, h / 2); g.fill();
    g.fillStyle = '#f0c890'; g.beginPath(); g.ellipse(x0 + lw - h / 2, y + h / 2, h * 0.28, h * 0.42, 0, 0, 7); g.fill();
  }
  for (const x of [-lw * 0.36, lw * 0.36]) { g.fillStyle = INK; g.fillRect(x - sz * 0.07, fy - s2 * 0.5, sz * 0.14, s2 * 1.05); g.fillStyle = '#e8d8a8'; g.fillRect(x - sz * 0.045, fy - s2 * 0.48, sz * 0.09, s2 * 1.01); }
  // RAFTERS
  g.font = `400 ${s2}px ${FDL}`;
  g.strokeStyle = INK; g.lineWidth = s2 * 0.3; g.strokeText('RAFTERS', 0, fy + s2 * 0.05);
  g.strokeStyle = '#fff1d8'; g.lineWidth = s2 * 0.13; g.strokeText('RAFTERS', 0, fy + s2 * 0.05);
  { const gr = g.createLinearGradient(0, fy - s2 / 2, 0, fy + s2 / 2); gr.addColorStop(0, '#ffe08a'); gr.addColorStop(0.5, '#f29b1d'); gr.addColorStop(1, '#c8561c'); g.fillStyle = gr; g.fillText('RAFTERS', 0, fy + s2 * 0.05); }
  // RAPID: slanted
  g.save(); g.translate(0, ry); g.transform(1, 0, -0.18, 1, 0, 0); g.font = `400 ${sz}px ${FDL}`;
  g.save(); g.translate(sz * 0.05, sz * 0.09); g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.strokeText('RAPID', 0, 0); g.fillStyle = INK; g.fillText('RAPID', 0, 0); g.restore();
  g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.strokeText('RAPID', 0, 0);
  g.strokeStyle = '#fff'; g.lineWidth = sz * 0.14; g.strokeText('RAPID', 0, 0);
  { const gr = g.createLinearGradient(0, -sz / 2, 0, sz / 2); gr.addColorStop(0, '#d8fbff'); gr.addColorStop(0.35, '#7ee8ff'); gr.addColorStop(0.7, '#2ec4e6'); gr.addColorStop(1, '#1a7fa8'); g.fillStyle = gr; g.fillText('RAPID', 0, 0); }
  // foam on the tops of the letters, spray flying back
  g.globalAlpha = 0.9; const r = rnd(7); g.fillStyle = '#fff';
  for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * sz * 2.6, y = -sz * 0.42 - r() * sz * 0.2; g.beginPath(); g.arc(x, y, sz * (0.025 + r() * 0.035), 0, 7); g.fill(); }
  g.restore();
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  jungleBand(g, w, 0, h, 11); frame(g, w, h);
  logo(g, w / 2, 112, iw - 30, 76);
  text(g, 'JUNGLE RIVER RUN', w / 2, 196, 24, { font: FDL, weight: 400, color: '#ffd23f', ls: 3, max: iw });
  // the river with the raft, Rio paddling, Kiki above
  g.save(); rr(g, m + 6, 224, iw - 12, 380, 20); g.clip(); water(g, m, 224, iw, 380, 4, true);
  pic(g, 'palm', m + 40, 250, 140, { rot: 0.4 }); pic(g, 'palm', w - m - 40, 250, 140, { rot: -0.4, flip: true });
  pic(g, 'raft', w / 2, 500, 150, { rot: -0.05, shadow: 'rgba(0,30,60,.5)' }); pic(g, 'rio', w / 2 - 6, 418, 190);
  pic(g, 'kiki', w / 2 + 128, 304, 90, { rot: 0.1 }); g.restore();
  g.strokeStyle = INK; g.lineWidth = 4; rr(g, m + 6, 224, iw - 12, 380, 20); g.stroke();
  // the catch line on a ribbon
  let y = 620;
  g.fillStyle = '#c8561c'; g.beginPath(); g.moveTo(m - 6, y); g.lineTo(w - m + 6, y); g.lineTo(w - m - 8, y + 34); g.lineTo(w - m + 6, y + 68); g.lineTo(m - 6, y + 68); g.lineTo(m + 8, y + 34); g.closePath(); g.fill();
  text(g, T('tag'), w / 2, y + 35, 30, { color: '#fff', max: iw - 50, stroke: '#6a2a08', sw: 6 });
  // how to play
  y = section(g, m, 712, iw, g => {
    y = 732; heading(g, T('how'), m + 18, y, iw - 36, '#1a7fa8'); y += 86;
    const step = (n, k, draw, ih) => {
      const th = para(g, T(k), m + 70, y, iw - 190, 29, { align: 'left', measure: true }), bh = Math.max(ih + 10, th + 8);
      num(g, n, m + 44, y + 20, '#1a7fa8'); para(g, T(k), m + 70, y, iw - 190, 29, { align: 'left' }); draw(w - m - 66, y + bh / 2 - 4, ih);
      y += bh + 20;
    };
    step(1, 's1', (x, yy, ih) => pic(g, 'raft', x, yy, ih * 0.8), 100);
    step(2, 's2', (x, yy, ih) => { pic(g, 'raft', x - 10, yy + 6, ih * 0.6, { rot: 0.2 }); g.save(); g.translate(x + 34, yy - 26); g.rotate(0.7); g.fillStyle = INK; rr(g, -9, -32, 18, 64, 9); g.fill(); g.fillStyle = '#c98a4a'; rr(g, -6, -29, 12, 58, 6); g.fill(); g.restore(); }, 110);
    step(3, 's3', (x, yy, ih) => { g.save(); rr(g, x - 54, yy - ih / 2, 108, ih, 12); g.clip(); const gr = g.createLinearGradient(x - 54, 0, x + 54, 0); gr.addColorStop(0, '#0e4a73'); gr.addColorStop(0.5, '#7ee8ff'); gr.addColorStop(1, '#0e4a73'); g.fillStyle = gr; g.fillRect(x - 54, yy - ih / 2, 108, ih); g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const xx = x - 14 + i * 7; g.beginPath(); g.moveTo(xx, yy - ih / 2 + 10 + i * 9); g.lineTo(xx, yy - ih / 2 + 40 + i * 9); g.stroke(); } g.restore(); g.strokeStyle = INK; g.lineWidth = 3; rr(g, x - 54, yy - ih / 2, 108, ih, 12); g.stroke(); }, 96);
    return y;
  });
  // controls
  y += 22; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 20; heading(g, T('ctl'), m + 18, y, iw - 36, '#c8561c'); y += 84;
    const lx = m + 104;
    pic(g, 'lever', lx, y + 72, 140);
    g.fillStyle = INK; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(lx + dx * 76, y + 60 + dy * 68); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 268, bx = m + 386;
    pic(g, 'btnA', ax, y + 58, 62); text(g, 'A', ax, y + 52, 30, { font: FDL, weight: 400, color: INK });
    pic(g, 'btnB', bx, y + 58, 62); text(g, 'B', bx, y + 52, 30, { font: FDL, weight: 400, color: '#fff' });
    y += 162;
    text(g, T('mv'), lx + 10, y, 25, { max: 236 }); text(g, T('hop'), ax, y - 64, 28, { max: 116 }); text(g, T('oar'), bx, y - 64, 28, { max: 116 });
    y += 30;
    const nh = Math.max(150, para(g, T('tip'), 0, 0, iw - 196, 26, { measure: true }) + 36);
    g.fillStyle = '#dff4fb'; rr(g, m + 18, y, iw - 36, nh, 16); g.fill();
    pic(g, 'croc', m + 86, y + nh / 2 + 10, 50); pic(g, 'raft', m + 86, y + nh / 2 - 30, 50, { rot: -0.3 });
    para(g, T('tip'), m + 156, y + nh / 2 - para(g, T('tip'), 0, 0, iw - 196, 26, { measure: true }) / 2, iw - 196, 26, { align: 'left', lh: 1.25, color: '#0e4a73' });
    return y + nh + 26;
  });
  // the price plate
  y = Math.max(y + 24, h - 120); g.fillStyle = '#ffc22e'; rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 82, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
  if (y + 100 > h) console.warn('rapid cab: the how-to card runs over', CAB.lang);
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  jungleBand(g, w, 0, h, 29); frame(g, w, h);
  text(g, T('cast'), w / 2, 84, 50, { font: FD, weight: 400, color: '#fff', stroke: '#c8561c', sw: 12, max: iw - 10 });
  // Rio cheering, Kiki flapping, the idol shining between
  const rg = g.createRadialGradient(w / 2, 300, 20, w / 2, 300, 220); rg.addColorStop(0, 'rgba(255,214,80,.45)'); rg.addColorStop(1, 'rgba(255,214,80,0)'); g.fillStyle = rg; g.fillRect(0, 110, w, 400);
  pic(g, 'cheer', w / 2 - 70, 300, 290, { shadow: 'rgba(0,0,0,.4)' }); pic(g, 'kiki', w / 2 + 120, 240, 120, { flip: true }); pic(g, 'idol', w / 2 + 110, 380, 110, { shadow: 'rgba(0,0,0,.4)' });
  let y = 460;
  for (const [n, l, c] of [[T('rio'), T('rioL'), '#ff7a8a'], [T('kiki'), T('kikiL'), '#7cf07c']]) { const th = para(g, l, 0, 0, iw - 150, 21, { measure: true }); g.fillStyle = INK; rr(g, m + 10, y, iw - 20, Math.max(50, th + 20), 25); g.fill(); text(g, n, m + 70, y + Math.max(50, th + 20) / 2, 28, { color: c, max: 100 }); para(g, l, m + 130, y + 10, iw - 150, 21, { align: 'left', color: '#fff' }); y += Math.max(50, th + 20) + 10; }
  // river life
  y += 8; const yy0 = y; y = section(g, m, yy0, iw, g => {
    y += 20; heading(g, T('yk'), m + 18, y, iw - 36, '#2f8a3a'); y += 78;
    const X4 = i => m + 18 + (iw - 36) * (i + 0.5) / 4;
    pic(g, 'croc', X4(0), y + 44, 44); pic(g, 'pir', X4(1), y + 44, 56); pic(g, 'monkey', X4(2), y + 40, 84); pic(g, 'bat', X4(3), y + 44, 50);
    ['nC', 'nP', 'nM', 'nB'].forEach((k, i) => text(g, T(k), X4(i), y + 100, 21, { color: '#2a3a2a', max: (iw - 36) / 4 - 4 }));
    y += 124;
    g.fillStyle = '#e3f7e8'; rr(g, m + 18, y, iw - 36, 52, 26); g.fill();
    text(g, '★  ' + T('bonk'), w / 2, y + 27, 26, { color: '#1f8a4a', max: iw - 60 });
    y += 66;
    pic(g, 'hippo', m + 96, y + 44, 80);
    text(g, T('nH'), m + 96, y + 100, 22, { color: '#2a3a2a', max: 160 });
    para(g, T('hipL'), m + 196, y + 26 - para(g, T('hipL'), 0, 0, iw - 220, 24, { measure: true }) / 2 + 20, iw - 220, 24, { align: 'left', color: '#6e5e80' });
    return y + 124;
  });
  // score table
  y += 18; const sy0 = y; y = section(g, m, sy0, iw, g => {
    y += 18; heading(g, T('sc'), m + 18, y, iw - 36, '#c8561c'); y += 96;
    const row = (k, ih, label, pts) => { pic(g, k, m + 62, y, ih); g.font = `400 28px ${FDL}`; const lw = w - m - 28 - g.measureText(pts).width - 14 - (m + 108); text(g, label, m + 108, y, 27, { align: 'left', max: lw }); text(g, pts, w - m - 28, y, 28, { font: FDL, weight: 400, align: 'right', color: '#d81b52' }); y += ih + 18; };
    row('coin', 44, T('coin'), '50'); row('gem', 44, T('gem'), '500 / 1000'); row('idol', 70, T('idol'), '3000');
    g.fillStyle = '#fff0c4'; rr(g, m + 18, y - 10, iw - 36, 52, 26); g.fill();
    text(g, T('all5'), w / 2, y + 16, 26, { color: '#a85200', max: iw - 64 }); y += 56;
    para(g, T('time'), w / 2, y, iw - 50, 22, { color: '#5a4a3a' }); y += para(g, T('time'), 0, 0, iw - 50, 22, { measure: true }) + 22;
    return y;
  });
  // the bosses at the bottom, spread over what is left of the card
  y += 16; const av = h - 40 - y, b1 = y + 40 + av * 0.24, b2 = y + 40 + av * 0.68;
  const kg = g.createRadialGradient(w / 2, y + av / 2, 10, w / 2, y + av / 2, av * 0.7); kg.addColorStop(0, 'rgba(80,60,180,.55)'); kg.addColorStop(1, 'rgba(80,60,180,0)'); g.fillStyle = kg; g.fillRect(14, y, w - 28, h - y - 20);
  text(g, T('boss'), w / 2, y + 22, 34, { font: FD, weight: 400, color: '#fff', stroke: INK, sw: 9, max: iw });
  const bh = Math.min(190, av * 0.36);
  pic(g, 'snapper', m + 108, b1, bh, { shadow: 'rgba(0,0,0,.5)' });
  text(g, 'KING SNAPPER', w - m - 112, b1 - bh * 0.3, 24, { font: FDL, weight: 400, color: '#7cf07c', stroke: INK, sw: 6, max: 210 });
  para(g, T('snapL'), w - m - 112, b1 - bh * 0.3 + 22, 210, 20, { color: '#e8fff0' });
  pic(g, 'catfish', w - m - 112, b2, bh, { shadow: 'rgba(0,0,0,.5)' });
  text(g, 'WHISKERJAW', m + 108, b2 - bh * 0.3, 24, { font: FDL, weight: 400, color: '#c3c8ff', stroke: INK, sw: 6, max: 200 });
  para(g, T('whiskL'), m + 108, b2 - bh * 0.3 + 22, 200, 20, { color: '#e8e8ff' });
  if (av < 330) console.warn('rapid cab: the cast card runs over', CAB.lang, Math.round(330 - av));
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffb35a'); gr.addColorStop(0.45, '#f27a3a'); gr.addColorStop(0.46, '#2ec4e6'); gr.addColorStop(1, '#0e4a73'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // the sun going down behind the jungle, rays
  g.save(); g.globalAlpha = 0.18; g.fillStyle = '#fff4c0'; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(w / 2, h * 0.45); const a = Math.PI + i / 17 * Math.PI; g.lineTo(w / 2 + Math.cos(a) * w, h * 0.45 + Math.sin(a) * w); g.lineTo(w / 2 + Math.cos(a + 0.08) * w, h * 0.45 + Math.sin(a + 0.08) * w); g.fill(); } g.restore();
  g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(w / 2, h * 0.45, h * 0.3, Math.PI, 0); g.fill();
  // the far jungle line
  const r = rnd(3); g.fillStyle = '#145c3c'; for (let x = -20; x < w + 40; x += h * 0.12) { g.beginPath(); g.arc(x, h * 0.45, h * (0.06 + r() * 0.07), Math.PI, 0); g.fill(); } g.fillRect(0, h * 0.44, w, h * 0.02);
  water(g, 0, h * 0.46, w, h * 0.54, 9, true);
  // palms framing, the raft on the left with Rio, a snapper and a piranha jumping on the right, Kiki over the logo
  const s = h / 330;
  pic(g, 'palm', w * 0.04, h * 0.18, h * 0.6, { rot: 0.5 }); pic(g, 'palm', w * 0.96, h * 0.18, h * 0.6, { rot: -0.5, flip: true });
  pic(g, 'raft', w * 0.15, h * 0.8, h * 0.42, { rot: -0.08, shadow: 'rgba(0,30,60,.5)' }); pic(g, 'rio', w * 0.145, h * 0.56, h * 0.62, { shadow: 'rgba(0,0,0,.35)' });
  pic(g, 'kiki', w * 0.27, h * 0.24, h * 0.3, { rot: 0.15 });
  pic(g, 'croc', w * 0.84, h * 0.82, h * 0.3, { flip: true }); pic(g, 'pir', w * 0.74, h * 0.58, h * 0.2, { rot: -0.4, flip: true });
  pic(g, 'idol', w * 0.9, h * 0.42, h * 0.36, { shadow: 'rgba(0,0,0,.4)' });
  logo(g, w / 2, h * 0.46, w * 0.46, h * 0.36);
  void s;
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.3)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (the front on the right; the upper right is cut away for the screen): the river falls out of
// the jungle at the top and runs down the whole side — the golden idol shining at the falls' lip, the raft taking the
// plunge with Rio and Kiki, the creatures in the water below, the maelstrom and Whiskerjaw at the foot
function side(g, w, h, s, safe) {
  const K = window.BBArt; if (!K) return;
  K.vgrad(g, 0, 0, w, h, [[0, '#ffb35a'], [0.12, '#f27a3a'], [0.2, '#145c3c'], [0.5, '#0c3a2c'], [1, '#05160f']]);
  // jungle canopy down both edges
  { const r = K.rnd(5); for (let k = 0; k < 3; k++) { g.fillStyle = ['#0c3a2c', '#145c3c', '#2f8a3a'][k]; for (let i = 0; i < 40; i++) { const left = i % 2, x = left ? r() * w * 0.24 : w - r() * w * 0.24, y = h * 0.14 + r() * h * 0.8, rr2 = w * (0.05 + r() * 0.06); g.beginPath(); g.arc(x, y, rr2, 0, 7); g.fill(); } } }
  // the river: from the falls at the top down the middle, widening
  const top = h * 0.2, cxAt = y => w * 0.5 + Math.sin((y - top) / h * 5) * w * 0.08, wAt = y => w * (0.32 + (y - top) / h * 0.4);
  g.save(); g.beginPath(); for (let y = top; y <= h; y += 8) g.lineTo(cxAt(y) - wAt(y) / 2, y); for (let y = h; y >= top; y -= 8) g.lineTo(cxAt(y) + wAt(y) / 2, y); g.closePath(); g.clip();
  water(g, 0, top, w, h - top, 21, true);
  K.vgrad(g, 0, top, w, h * 0.06, [[0, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]);
  g.restore();
  g.save(); g.strokeStyle = INK; g.lineWidth = w * 0.008; g.beginPath(); for (let y = top; y <= h; y += 8) g.lineTo(cxAt(y) - wAt(y) / 2, y); g.stroke(); g.beginPath(); for (let y = top; y <= h; y += 8) g.lineTo(cxAt(y) + wAt(y) / 2, y); g.stroke(); g.restore();
  // the falls
  { const fx = cxAt(top), fw = wAt(top); K.vgrad(g, fx - fw / 2, h * 0.12, fw, top - h * 0.12, [[0, '#7ee8ff'], [1, '#ffffff']]); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const x = fx - fw / 2 + fw * i / 12 + 4; g.beginPath(); g.moveTo(x, h * 0.12); g.lineTo(x, top); g.stroke(); } }
  K.glow(g, cxAt(top), h * 0.1, w * 0.3, 'rgba(255,230,120,.6)', 0.9);
  pic(g, 'idol', cxAt(top), h * 0.085, w * 0.2, { shadow: 'rgba(0,0,0,.4)' });
  // the raft taking the plunge, Rio and Kiki
  pic(g, 'raft', cxAt(h * 0.3), h * 0.31, w * 0.3, { rot: 0.25, shadow: 'rgba(0,30,60,.5)' });
  pic(g, 'cheer', cxAt(h * 0.3) - w * 0.02, h * 0.26, w * 0.34, { shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'kiki', cxAt(h * 0.3) + w * 0.2, h * 0.22, w * 0.16, { rot: 0.2 });
  // creatures
  pic(g, 'monkey', w * 0.14, h * 0.4, w * 0.2, { flip: true }); pic(g, 'bat', w * 0.82, h * 0.36, w * 0.18);
  pic(g, 'croc', cxAt(h * 0.7) - w * 0.1, h * 0.7, w * 0.16); pic(g, 'pir', cxAt(h * 0.66) + w * 0.18, h * 0.66, w * 0.12, { rot: -0.5 });
  pic(g, 'hippo', cxAt(h * 0.76) + w * 0.16, h * 0.76, w * 0.14);
  // the title, inside what the cabinet shows of the side
  const ly = h * 0.53, F = K.fit(safe, w, ly - w * 0.14, ly + w * 0.18);
  K.glow(g, F.cx, ly, F.w * 0.7, 'rgba(0,20,40,.55)', 0.9);
  logo(g, F.cx, ly, Math.min(w * 0.9, F.w * 0.92), w * 0.15);
  // the maelstrom and Whiskerjaw at the foot
  { const mx = cxAt(h * 0.9), my = h * 0.9; g.save(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineCap = 'round'; for (let k = 0; k < 5; k++) { g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 9; a += 0.1) { const rr2 = w * 0.04 + a * w * 0.025, x = mx + Math.cos(a + k * 1.26) * rr2, y = my + Math.sin(a + k * 1.26) * rr2 * 0.45; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.restore();
    pic(g, 'catfish', mx, my - h * 0.01, w * 0.32, { shadow: 'rgba(0,0,30,.6)' }); }
  K.vignette(g, w, h, 0.35);
  K.grain(g, w, h, 5000, 0.05, 7);
}
function panel(g, w, h, L) {
  water(g, 0, 0, w, h, 17, false);
  g.fillStyle = 'rgba(5,20,40,.35)'; g.fillRect(0, 0, w, h);
  // logs along the front edge, lashed
  for (let k = 0; k < 2; k++) { const y = h - 70 + k * 30; g.fillStyle = INK; rr(g, -10, y - 3, w + 20, 30, 15); g.fill(); const gr = g.createLinearGradient(0, y, 0, y + 24); gr.addColorStop(0, '#e0a868'); gr.addColorStop(1, '#7a4a20'); g.fillStyle = gr; rr(g, -10, y, w + 20, 24, 12); g.fill(); }
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(0, -110); g.lineTo(10, -94); g.lineTo(-10, -94); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 132, 28, { color: '#fff', max: 320 });
  const lab = (xy, s2, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s2, x, y + dy, 30, { color: col, max: 200 }); };
  lab(L.a, 'A  ' + T('hop'), '#ffd23f'); lab(L.b, 'B  ' + T('oar'), '#5fd6ff');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.5, h * 0.66, w * 0.22, 64);
  pic(g, 'kiki', w * 0.93, h * 0.34, 90, { rot: 0.2, flip: true });
}

window.RAPID_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,   // the front under the control panel prints this
  card(g, w, h, s) { (s === 'L' ? cardHow : cardCast)(g, w, h); },
  panel,
});
})();
