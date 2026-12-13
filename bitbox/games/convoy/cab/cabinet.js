/* CONVOY KING — the cabinet's printed parts (canvas): the marquee, the two instruction cards (how to play / the driver,
   the HYENAS and the boss), the painted side and the control panel. 14 languages for the words on the cards (the logo,
   the names and the numbers are print English). Print fonts: subsets of Dela Gothic One and M PLUS Rounded 1c
   (tools/bitbox-cabfont.py … convoy). Look: a sunset over the desert highway, chrome and fire-engine red, the gold crown.
   claude/bitbox-convoy-spec.md. */
(function () {
'use strict';
const A = window.CONVOY_ART;

const TX = {
  ja: { route: 'ルート', tag: '荷台を振れ！ 道をこじ開けろ！', how: 'あそびかた', s1: 'X でアクセル、A でブレーキ。ハンドルを切ると、後ろの荷台が振れる。', s2: 'A を押したまま曲がって溜め、離すと荷台がムチのようにしなって暴走族をはね飛ばす！', s3: '強く振るほど町へ運ぶ水がこぼれる。対向車にも注意！', s4: '↑ で一番後ろの荷台の積荷を使う。', cargo: '積荷', w: '浴びせて転ばせる', m: 'まとめて引き寄せる', t: 'まとめて吹き飛ばす', ctl: 'そうさ', mv: 'ハンドル・積荷↑', a: 'ブレーキ・溜め', b: 'アクセル', tip: '荷台はよろいでもある。1台3発まで。HITCH の看板で新しい荷台をつなごう。', play: '1プレイ', driver: '運転手', buckQ: '渇いた町ホープスプリングスへ水を運ぶ、街道の王。', gang: '暴走族ハイエナズ', pts: '点', boss: '首領', bossQ: '黒い大型トレーラーで荷台を振ってくる。強く振ったほうが勝つ！', sp: 'チェーンで叩く', to: '火炎瓶を投げる', gu: '横から撃つ。弾は振って打ち返せ', ro: '体当たり。横から強く振れ', bu: '銛で引っぱる。振って綱を切れ', va: '装甲バン。3回当てろ' },
  en: { route: 'THE ROUTE', tag: 'Swing the load. Clear the road!', how: 'HOW TO PLAY', s1: 'X opens the throttle, A brakes. Turn the wheel and the trailers swing out behind you.', s2: 'Hold A into a turn to wind up, then let go: the trailers crack like a whip into the bikers!', s3: 'Every hard swing slops the water for Hope Springs. Mind the oncoming cars!', s4: '↑ uses the cargo of the last trailer.', cargo: 'CARGO', w: 'Washes them out', m: 'Pulls them all in', t: 'Blows them all up', ctl: 'CONTROLS', mv: 'Steer · cargo ↑', a: 'Brake / whip', b: 'Throttle', tip: 'The trailers are your armour: 3 hits each. Hitch new ones at the HITCH depots.', play: '1 PLAY', driver: 'THE DRIVER', buckQ: 'The King of the road, hauling water to Hope Springs, the town left dry.', gang: 'THE HYENAS', pts: 'PTS', boss: 'THE BOSS', bossQ: 'A black war rig that swings its trailers at yours. The harder swing wins!', sp: 'Lashes with a chain', to: 'Throws firebombs', gu: 'Shoots from the side. Swing the shots back', ro: 'Rams you. Hit it hard from the side', bu: 'Harpoons a trailer. Swing to snap the line', va: 'Armoured van. Hit it 3 times' },
  zh: { route: '路线', tag: '甩动拖车，冲开道路！', how: '玩法', s1: 'X 是油门，A 是刹车。转动方向盘，后面的拖车就会甩出。', s2: '按住 A 转弯蓄力，松开时拖车像鞭子一样甩飞飞车党！', s3: '甩得越猛，运往小镇的水洒得越多。小心对面来车！', s4: '↑ 使用最后一节拖车的货物。', cargo: '货物', w: '泼水使其滑倒', m: '全部吸过来', t: '全部炸飞', ctl: '操作', mv: '转向・货物↑', a: '刹车・蓄力', b: '油门', tip: '拖车也是护甲，每节能挨3下。在 HITCH 站点挂上新拖车。', play: '1局', driver: '司机', buckQ: '公路之王，把水运往干涸的小镇希望泉。', gang: '飞车党鬣狗帮', pts: '分', boss: '首领', bossQ: '黑色大卡车会甩拖车撞你。甩得更猛的一方获胜！', sp: '用铁链抽打', to: '投掷燃烧瓶', gu: '从侧面射击。甩车把子弹打回去', ro: '冲撞。从侧面猛甩', bu: '用鱼叉拖拽。甩车把绳子扯断', va: '装甲车。撞3次' },
  'zh-TW': { route: '路線', tag: '甩動拖車，衝開道路！', how: '玩法', s1: 'X 是油門，A 是煞車。轉動方向盤，後面的拖車就會甩出。', s2: '按住 A 轉彎蓄力，放開時拖車像鞭子一樣甩飛飆車族！', s3: '甩得越猛，運往小鎮的水灑得越多。小心對向來車！', s4: '↑ 使用最後一節拖車的貨物。', cargo: '貨物', w: '潑水使其滑倒', m: '全部吸過來', t: '全部炸飛', ctl: '操作', mv: '轉向・貨物↑', a: '煞車・蓄力', b: '油門', tip: '拖車也是護甲，每節能挨3下。在 HITCH 站點掛上新拖車。', play: '1局', driver: '司機', buckQ: '公路之王，把水運往乾涸的小鎮希望泉。', gang: '飆車族鬣狗幫', pts: '分', boss: '首領', bossQ: '黑色大卡車會甩拖車撞你。甩得更猛的一方獲勝！', sp: '用鐵鍊抽打', to: '投擲燃燒瓶', gu: '從側面射擊。甩車把子彈打回去', ro: '衝撞。從側面猛甩', bu: '用魚叉拖拽。甩車把繩子扯斷', va: '裝甲車。撞3次' },
  ko: { route: '루트', tag: '트레일러를 휘둘러 길을 열어라!', how: '플레이 방법', s1: 'X 는 액셀, A 는 브레이크. 핸들을 꺾으면 뒤의 트레일러가 휘둘린다.', s2: 'A 를 누른 채 꺾어서 모았다가 떼면 트레일러가 채찍처럼 폭주족을 날려 버린다!', s3: '세게 휘두를수록 마을로 가는 물이 쏟아진다. 마주 오는 차도 조심!', s4: '↑ 로 맨 뒤 트레일러의 짐을 쓴다.', cargo: '화물', w: '물을 뿌려 넘어뜨린다', m: '한꺼번에 끌어당긴다', t: '한꺼번에 날려 버린다', ctl: '조작', mv: '핸들・짐↑', a: '브레이크・모으기', b: '액셀', tip: '트레일러는 갑옷이기도 하다. 1대당 3번까지. HITCH 간판에서 새 트레일러를 연결하자.', play: '1플레이', driver: '운전사', buckQ: '메마른 마을 호프 스프링스로 물을 나르는 도로의 왕.', gang: '폭주족 하이에나즈', pts: '점', boss: '두목', bossQ: '검은 대형 트럭이 트레일러를 휘둘러 온다. 더 세게 휘두른 쪽이 이긴다!', sp: '쇠사슬로 때린다', to: '화염병을 던진다', gu: '옆에서 쏜다. 휘둘러 탄을 쳐내라', ro: '들이받는다. 옆에서 세게 휘둘러라', bu: '작살로 끌어당긴다. 휘둘러 줄을 끊어라', va: '장갑 밴. 3번 맞혀라' },
  es: { route: 'LA RUTA', tag: '¡Balancea la carga, abre el camino!', how: 'CÓMO JUGAR', s1: 'X acelera, A frena. Gira el volante y los remolques se balancean detrás de ti.', s2: 'Mantén A en una curva para cargar y suelta: ¡los remolques restallan como un látigo contra los moteros!', s3: 'Cada balanceo fuerte derrama el agua de Hope Springs. ¡Cuidado con los coches de frente!', s4: '↑ usa la carga del último remolque.', cargo: 'CARGA', w: 'Los hace patinar', m: 'Los atrae a todos', t: 'Los hace volar', ctl: 'CONTROLES', mv: 'Girar · carga ↑', a: 'Freno / látigo', b: 'Acelerar', tip: 'Los remolques son tu armadura: 3 golpes cada uno. Engancha nuevos en los depósitos HITCH.', play: '1 PARTIDA', driver: 'EL CONDUCTOR', buckQ: 'El rey de la carretera lleva agua a Hope Springs, el pueblo que se quedó seco.', gang: 'LOS HYENAS', pts: 'PTS', boss: 'EL JEFE', bossQ: 'Un camión negro que balancea sus remolques contra los tuyos. ¡Gana el golpe más fuerte!', sp: 'Azota con una cadena', to: 'Lanza bombas incendiarias', gu: 'Dispara de lado. Devuelve las balas', ro: 'Embiste. Golpéalo fuerte de lado', bu: 'Arponea un remolque. Balancea para romper el cable', va: 'Furgón blindado. Golpéalo 3 veces' },
  fr: { route: 'LA ROUTE', tag: 'Balance la remorque, dégage la route !', how: 'COMMENT JOUER', s1: 'X accélère, A freine. Tourne le volant et les remorques balancent derrière toi.', s2: 'Maintiens A dans un virage pour armer, puis lâche : les remorques claquent comme un fouet sur les motards !', s3: 'Chaque grand coup renverse l’eau de Hope Springs. Attention aux voitures en face !', s4: '↑ utilise la cargaison de la dernière remorque.', cargo: 'CARGAISON', w: 'Les fait déraper', m: 'Les attire tous', t: 'Les fait tous sauter', ctl: 'COMMANDES', mv: 'Tourner · cargaison ↑', a: 'Frein / fouet', b: 'Accélérer', tip: 'Les remorques sont ton armure : 3 coups chacune. Attelles-en de nouvelles aux dépôts HITCH.', play: '1 PARTIE', driver: 'LE CHAUFFEUR', buckQ: 'Le roi de la route apporte l’eau à Hope Springs, la ville assoiffée.', gang: 'LES HYENAS', pts: 'PTS', boss: 'LE CHEF', bossQ: 'Un camion noir qui balance ses remorques contre les tiennes. Le plus fort gagne !', sp: 'Fouette avec une chaîne', to: 'Lance des cocktails', gu: 'Tire de côté. Renvoie les balles', ro: 'Te percute. Frappe-le fort de côté', bu: 'Harponne une remorque. Balance pour casser le câble', va: 'Fourgon blindé. Frappe-le 3 fois' },
  pt: { route: 'A ROTA', tag: 'Balance a carga, abra a estrada!', how: 'COMO JOGAR', s1: 'X acelera, A freia. Vire o volante e os reboques balançam atrás de você.', s2: 'Segure A numa curva para carregar e solte: os reboques estalam como chicote nos motoqueiros!', s3: 'Cada balanço forte derrama a água de Hope Springs. Cuidado com os carros na contramão!', s4: '↑ usa a carga do último reboque.', cargo: 'CARGA', w: 'Faz derrapar', m: 'Puxa todos', t: 'Explode todos', ctl: 'CONTROLES', mv: 'Virar · carga ↑', a: 'Freio / chicote', b: 'Acelerar', tip: 'Os reboques são sua armadura: 3 golpes cada. Engate novos nos depósitos HITCH.', play: '1 JOGO', driver: 'O MOTORISTA', buckQ: 'O rei da estrada leva água a Hope Springs, a cidade que secou.', gang: 'OS HYENAS', pts: 'PTS', boss: 'O CHEFE', bossQ: 'Um caminhão preto que balança os reboques contra os seus. Vence o golpe mais forte!', sp: 'Chicoteia com corrente', to: 'Joga coquetéis', gu: 'Atira de lado. Rebata as balas', ro: 'Dá trombadas. Acerte forte de lado', bu: 'Arpoa um reboque. Balance para romper o cabo', va: 'Van blindada. Acerte 3 vezes' },
  de: { route: 'DIE ROUTE', tag: 'Schwing die Ladung, mach die Straße frei!', how: 'SPIELANLEITUNG', s1: 'X ist Gas, A die Bremse. Lenk ein, und die Anhänger schwingen hinter dir aus.', s2: 'A in der Kurve halten zum Aufladen, dann loslassen: Die Anhänger knallen wie eine Peitsche in die Rocker!', s3: 'Jeder harte Schwung verschüttet Wasser für Hope Springs. Vorsicht vor Gegenverkehr!', s4: '↑ nutzt die Ladung des letzten Anhängers.', cargo: 'LADUNG', w: 'Spült sie weg', m: 'Zieht alle heran', t: 'Sprengt alle weg', ctl: 'STEUERUNG', mv: 'Lenken · Ladung ↑', a: 'Bremse / Peitsche', b: 'Gas', tip: 'Die Anhänger sind deine Panzerung: je 3 Treffer. Neue an den HITCH-Depots ankuppeln.', play: '1 SPIEL', driver: 'DER FAHRER', buckQ: 'Der König der Straße bringt Wasser nach Hope Springs, die ausgedörrte Stadt.', gang: 'DIE HYENAS', pts: 'PKT', boss: 'DER BOSS', bossQ: 'Ein schwarzer Truck, der seine Anhänger gegen deine schwingt. Der härtere Schwung gewinnt!', sp: 'Peitscht mit der Kette', to: 'Wirft Brandflaschen', gu: 'Schießt von der Seite. Schlag die Kugeln zurück', ro: 'Rammt dich. Von der Seite hart treffen', bu: 'Harpuniert einen Anhänger. Schwingen reißt das Seil', va: 'Panzertransporter. 3-mal treffen' },
  ru: { route: 'МАРШРУТ', tag: 'Раскачай груз — расчисти дорогу!', how: 'КАК ИГРАТЬ', s1: 'X — газ, A — тормоз. Повернёшь руль — прицепы занесёт.', s2: 'Держи A в повороте, чтобы зарядить, и отпусти: прицепы хлестнут байкеров как кнут!', s3: 'Каждый сильный размах расплёскивает воду для Хоуп-Спрингс. Берегись встречных!', s4: '↑ — груз последнего прицепа.', cargo: 'ГРУЗ', w: 'Смывает с дороги', m: 'Притягивает всех', t: 'Взрывает всех', ctl: 'УПРАВЛЕНИЕ', mv: 'Руль · груз ↑', a: 'Тормоз / кнут', b: 'Газ', tip: 'Прицепы — твоя броня: по 3 удара. Цепляй новые у знаков HITCH.', play: '1 ИГРА', driver: 'ВОДИТЕЛЬ', buckQ: 'Король дороги везёт воду в Хоуп-Спрингс, высохший город.', gang: 'ХАЙЕНАС', pts: 'ОЧК', boss: 'ГЛАВАРЬ', bossQ: 'Чёрный тягач раскачивает прицепы против твоих. Побеждает сильнейший размах!', sp: 'Хлещет цепью', to: 'Бросает бутылки с огнём', gu: 'Стреляет сбоку. Отбей пули', ro: 'Таранит. Бей сильно сбоку', bu: 'Гарпунит прицеп. Размах рвёт трос', va: 'Бронефургон. Ударь 3 раза' },
  tr: { route: 'GÜZERGÂH', tag: 'Yükü savur, yolu aç!', how: 'NASIL OYNANIR', s1: 'X gaz, A fren. Direksiyonu kır, arkadaki römorklar savrulsun.', s2: 'A’yı virajda basılı tutup doldur, sonra bırak: römorklar kırbaç gibi motorculara şaklar!', s3: 'Her sert savuruş Hope Springs’in suyunu döker. Karşıdan gelenlere dikkat!', s4: '↑ son römorkun yükünü kullanır.', cargo: 'YÜK', w: 'Kaydırıp düşürür', m: 'Hepsini çeker', t: 'Hepsini havaya uçurur', ctl: 'KONTROLLER', mv: 'Direksiyon · yük ↑', a: 'Fren / kırbaç', b: 'Gaz', tip: 'Römorklar zırhındır: her biri 3 darbe. HITCH tabelalarında yenilerini bağla.', play: '1 OYUN', driver: 'ŞOFÖR', buckQ: 'Yolların kralı, kuruyan kasaba Hope Springs’e su taşıyor.', gang: 'HYENAS ÇETESİ', pts: 'PUAN', boss: 'REİS', bossQ: 'Römorklarını seninkilere savuran kara bir tır. Sert savuran kazanır!', sp: 'Zincirle vurur', to: 'Molotof atar', gu: 'Yandan ateş eder. Mermileri geri savur', ro: 'Toslar. Yandan sert vur', bu: 'Zıpkınla çeker. Savurup ipi kopar', va: 'Zırhlı minibüs. 3 kez vur' },
  id: { route: 'RUTE', tag: 'Ayunkan muatan, buka jalan!', how: 'CARA MAIN', s1: 'X gas, A rem. Putar setir, trailer di belakang berayun.', s2: 'Tahan A sambil belok untuk mengisi, lalu lepaskan: trailer melecut geng motor seperti cambuk!', s3: 'Setiap ayunan keras menumpahkan air untuk Hope Springs. Awas mobil dari depan!', s4: '↑ memakai muatan trailer terakhir.', cargo: 'MUATAN', w: 'Membuat tergelincir', m: 'Menarik semuanya', t: 'Meledakkan semuanya', ctl: 'KONTROL', mv: 'Setir · muatan ↑', a: 'Rem / cambuk', b: 'Gas', tip: 'Trailer adalah bajumu: 3 pukulan per trailer. Sambung yang baru di depo HITCH.', play: '1 MAIN', driver: 'SOPIR', buckQ: 'Raja jalanan membawa air ke Hope Springs, kota yang kekeringan.', gang: 'GENG HYENAS', pts: 'POIN', boss: 'BOS', bossQ: 'Truk hitam yang mengayunkan trailernya ke trailermu. Ayunan terkeras menang!', sp: 'Mencambuk dengan rantai', to: 'Melempar bom api', gu: 'Menembak dari samping. Pantulkan pelurunya', ro: 'Menyeruduk. Hantam keras dari samping', bu: 'Menombak trailer. Ayun untuk putuskan tali', va: 'Van lapis baja. Hantam 3 kali' },
  hi: { route: 'रास्ता', tag: 'माल घुमाओ, रास्ता साफ़ करो!', how: 'कैसे खेलें', s1: 'X एक्सीलरेटर, A ब्रेक। स्टीयरिंग घुमाओ, पीछे के ट्रेलर झूलते हैं।', s2: 'मोड़ते हुए A दबाए रखो और ताक़त भरो, फिर छोड़ो: ट्रेलर चाबुक की तरह बाइकर्स पर पड़ते हैं!', s3: 'हर ज़ोरदार झूले से होप स्प्रिंग्स का पानी छलकता है। सामने से आती कारों से बचो!', s4: '↑ आख़िरी ट्रेलर का माल चलाता है।', cargo: 'माल', w: 'फिसला देता है', m: 'सबको खींच लेता है', t: 'सबको उड़ा देता है', ctl: 'नियंत्रण', mv: 'स्टीयरिंग · माल ↑', a: 'ब्रेक / चाबुक', b: 'एक्सीलरेटर', tip: 'ट्रेलर ही तुम्हारा कवच हैं: हर एक 3 वार। HITCH डिपो पर नए जोड़ो।', play: '1 खेल', driver: 'ड्राइवर', buckQ: 'सड़क का राजा, सूखे शहर होप स्प्रिंग्स तक पानी ले जाता है।', gang: 'हायनाज़ गिरोह', pts: 'अंक', boss: 'सरदार', bossQ: 'काला ट्रक जो अपने ट्रेलर तुम्हारे ट्रेलरों पर घुमाता है। ज़्यादा ज़ोर जीतता है!', sp: 'ज़ंजीर से मारता है', to: 'आग की बोतलें फेंकता है', gu: 'बगल से गोली चलाता है। गोलियाँ लौटा दो', ro: 'टक्कर मारता है। बगल से ज़ोर से मारो', bu: 'भाले से खींचता है। घुमाकर रस्सी तोड़ो', va: 'बख़्तरबंद वैन। 3 बार मारो' },
  ar: { route: 'الطريق', tag: 'أرجح الحمولة وافتح الطريق!', how: 'طريقة اللعب', s1: 'X للوقود و A للفرامل. أدر المقود فتتأرجح المقطورات خلفك.', s2: 'اضغط A أثناء الانعطاف لتشحن ثم اترك: تفرقع المقطورات كالسوط على سائقي الدراجات!', s3: 'كل أرجحة قوية تسكب ماء هوب سبرينغز. احذر السيارات القادمة!', s4: '↑ يستخدم حمولة المقطورة الأخيرة.', cargo: 'الحمولة', w: 'تُزلقهم', m: 'تجذبهم جميعًا', t: 'تفجّرهم جميعًا', ctl: 'التحكم', mv: 'المقود · الحمولة ↑', a: 'فرامل / سوط', b: 'الوقود', tip: 'المقطورات درعك: 3 ضربات لكل منها. اربط مقطورات جديدة عند مستودعات HITCH.', play: 'لعبة واحدة', driver: 'السائق', buckQ: 'ملك الطريق ينقل الماء إلى هوب سبرينغز، البلدة العطشى.', gang: 'عصابة الضباع', pts: 'نقطة', boss: 'الزعيم', bossQ: 'شاحنة سوداء تؤرجح مقطوراتها نحو مقطوراتك. الأرجحة الأقوى تفوز!', sp: 'يجلد بالسلسلة', to: 'يرمي قنابل حارقة', gu: 'يطلق من الجانب. أعد الرصاص', ro: 'يصدمك. اضربه بقوة من الجانب', bu: 'يرمي حربة. أرجح لقطع الحبل', va: 'شاحنة مصفحة. اضربها 3 مرات' },
};
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'CV Dela', " + SYS, FB = "'CV Round', " + SYS;
const FDL = "'CV Dela', sans-serif";   // the logo, names and numbers: always the print face (Latin only)
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['CV Dela', 'cabfont-dela.woff2', '400'], ['CV Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { rig: A.rig({ dust: 1, spin: 1 }), rigS: A.rig(), water: A.trailer('water', { dust: 1, spin: 1 }), magnet: A.trailer('magnet', { dust: 1, spin: 1 }), tnt: A.trailer('tnt', { dust: 1, spin: 1 }),
    buck: A.buck(), spike: A.bike('spike'), torch: A.bike('torch'), gun: A.bike('gun'), rod: A.rod(), buggy: A.buggy(), van: A.van(), jackal: A.jackal(),
    bWater: A.badge('water'), bMagnet: A.badge('magnet'), bTnt: A.badge('tnt') };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1c1212', RED = '#d8282a', GOLD = '#ffc83a', SAND = '#f4e2c0';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
const picW = (k, h) => { const i = CAB.img[k]; return i ? h * i.width / i.height : 0; };
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); }
  if (o.grad) { const gr = g.createLinearGradient(0, y - sz / 2, 0, y + sz / 2); o.grad.forEach((c, i) => gr.addColorStop(i / (o.grad.length - 1), c)); g.fillStyle = gr; } else g.fillStyle = o.color || INK;
  g.fillText(s, x, y); g.restore(); return sz;
}
let FS = 1;   // the cards' body text scale: shrunk a step at a time until a long language fits
function para(g, s, x, y, w, size, o = {}) {
  size *= FS;
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = /^(ja|zh|zh-TW)$/.test(CAB.lang) && /[　-鿿]/.test(s);
  const lines = [];
  for (const part of s.split('\n')) {
    const units = cjk ? Array.from(part) : part.split(/( +)/); let cur = '';
    for (const u of units) {
      const t = cur + u;
      if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー：]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
      else cur = t;
    }
    if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.28);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  if (CAB.lang === 'ar' && g.textAlign === 'left') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const K = () => window.BBArt || { stars() {}, glow() {}, rays() {}, vignette() {}, grain() {}, tint() {}, vgrad() {} };

// the desert at sunset: banded sky, a low sun, mesas on the horizon (y: the horizon)
function desert(g, x, y0, w, h, hy, o = {}) {
  const gr = g.createLinearGradient(0, y0, 0, y0 + hy); (o.sky || [[0, '#1a0e3a'], [0.35, '#5a1e5a'], [0.62, '#d8405a'], [0.82, '#ff8a3a'], [1, '#ffd86a']]).forEach(([t, c]) => gr.addColorStop(t, c));
  g.fillStyle = gr; g.fillRect(x, y0, w, hy);
  // the sun, cut by bands like a road sign
  const sr = o.sr || w * 0.16, sx = x + (o.sx != null ? o.sx : 0.5) * w, sy = y0 + hy - sr * 0.15;
  g.save(); g.beginPath(); g.rect(x, y0, w, hy); g.clip();
  K().glow(g, sx, sy, sr * 2.6, 'rgba(255,200,90,.45)');
  const sg = g.createLinearGradient(0, sy - sr, 0, sy + sr); sg.addColorStop(0, '#fff6a0'); sg.addColorStop(1, '#ff7a2a'); g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
  g.fillStyle = gr; for (let i = 0; i < 5; i++) { const by = sy + sr * (0.15 + i * 0.17), bh = sr * (0.03 + i * 0.022); g.fillRect(sx - sr, by, sr * 2, bh); }
  // the mesas
  const R = rnd(o.seed || 3); g.fillStyle = o.mesa || '#5a1a3a';
  g.beginPath(); g.moveTo(x, y0 + hy); let mx = x;
  while (mx < x + w) { const mw = w * (0.08 + R() * 0.16), mh = hy * (0.05 + R() * 0.12); if (R() < 0.55) { g.lineTo(mx + mw * 0.15, y0 + hy - mh); g.lineTo(mx + mw * 0.85, y0 + hy - mh); } g.lineTo(mx + mw, y0 + hy); mx += mw; }
  g.lineTo(x + w, y0 + hy); g.closePath(); g.fill();
  g.restore();
  // the sand below
  const sd = g.createLinearGradient(0, y0 + hy, 0, y0 + h); sd.addColorStop(0, '#c8703a'); sd.addColorStop(0.4, '#e8a860'); sd.addColorStop(1, '#f4d090'); g.fillStyle = sd; g.fillRect(x, y0 + hy, w, h - hy);
}
// the highway running to the vanishing point (vx, hy) from a width of bw at the bottom (by)
function highway(g, vx, hy, bx, by, bw) {
  g.fillStyle = '#3a3440'; g.beginPath(); g.moveTo(vx - 2, hy); g.lineTo(vx + 2, hy); g.lineTo(bx + bw / 2, by); g.lineTo(bx - bw / 2, by); g.closePath(); g.fill();
  g.strokeStyle = '#e8e0d0'; g.lineWidth = Math.max(2, bw * 0.012);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(vx + s * 1.6, hy); g.lineTo(bx + s * bw * 0.46, by); g.stroke(); }
  // the centre line, dashed in perspective
  g.fillStyle = GOLD; for (let k = 0; k < 14; k++) { const t0 = Math.pow(k / 14, 2), t1 = Math.pow((k + 0.5) / 14, 2); const y0 = hy + (by - hy) * t0, y1 = hy + (by - hy) * t1, x0 = vx + (bx - vx) * t0, x1 = vx + (bx - vx) * t1, w0 = bw * t0 * 0.018 + 0.6, w1 = bw * t1 * 0.018 + 0.6;
    g.beginPath(); g.moveTo(x0 - w0, y0); g.lineTo(x0 + w0, y0); g.lineTo(x1 + w1, y1); g.lineTo(x1 - w1, y1); g.fill(); }
}
// the logo: CONVOY in desert chrome over KING in gold, a crown on the K, the letters raked like a speeding rig
function logo(g, cx, cy, maxW, size) {
  let sz = size; const top = 'CONVOY', word = 'KING';
  const meas = () => { g.font = `400 ${sz}px ${FDL}`; return Math.max(g.measureText(word).width * 1.0, g.measureText(top).width * 0.62); };
  let W = meas(); while (W > maxW * 0.9 && sz > 10) { sz -= 1; W = meas(); }
  const tsz = sz * 0.62, yT = cy - sz * 0.5, yK = cy + sz * 0.3;
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.translate(cx, 0); g.transform(1, 0, -0.14, 1, 0, 0); g.translate(cy * 0.14, 0);
  // CONVOY: chrome — the sky over the horizon over the sand
  g.font = `400 ${tsz}px ${FDL}`;
  g.fillStyle = INK; g.fillText(top, tsz * 0.05, yT + tsz * 0.08);
  g.strokeStyle = INK; g.lineWidth = tsz * 0.2; g.strokeText(top, 0, yT);
  { const gr = g.createLinearGradient(0, yT - tsz * 0.45, 0, yT + tsz * 0.45); [[0, '#ffffff'], [0.42, '#9ac8f0'], [0.5, '#3a4a6a'], [0.56, '#ffd08a'], [1, '#a8603a']].forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; }
  g.fillText(top, 0, yT);
  // KING: gold with a red shadow block
  g.font = `400 ${sz}px ${FDL}`;
  g.fillStyle = '#7a0a14'; g.fillText(word, sz * 0.06, yK + sz * 0.08);
  g.strokeStyle = INK; g.lineWidth = sz * 0.16; g.strokeText(word, 0, yK);
  { const gr = g.createLinearGradient(0, yK - sz * 0.45, 0, yK + sz * 0.45); [[0, '#fff6b0'], [0.45, '#ffc83a'], [0.55, '#e89a1a'], [1, '#a8500a']].forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; }
  g.fillText(word, 0, yK);
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = sz * 0.025; g.strokeText(word, -sz * 0.01, yK - sz * 0.02);
  // the crown, cocked on the C of CONVOY
  g.font = `400 ${tsz}px ${FDL}`;
  const cw = g.measureText(top).width, c = tsz * 0.3;
  g.save(); g.translate(-cw / 2 + tsz * 0.36, yT - tsz * 0.58 - c * 0.3); g.rotate(-0.28);
  const kx = 0, ky = 0;
  g.beginPath(); g.moveTo(kx - c, ky + c * 0.5); g.lineTo(kx - c, ky - c * 0.4); g.lineTo(kx - c * 0.5, ky); g.lineTo(kx, ky - c * 0.7); g.lineTo(kx + c * 0.5, ky); g.lineTo(kx + c, ky - c * 0.4); g.lineTo(kx + c, ky + c * 0.5); g.closePath();
  g.fillStyle = GOLD; g.fill(); g.strokeStyle = INK; g.lineWidth = tsz * 0.07; g.stroke();
  for (const [dx, dy] of [[-1, -0.4], [0, -0.7], [1, -0.4]]) { g.fillStyle = RED; g.beginPath(); g.arc(kx + dx * c, ky + dy * c, c * 0.16, 0, 7); g.fill(); g.stroke(); }
  g.restore(); g.restore();
  return sz;
}
function heading(g, s, x, y, w, col) {
  const h = 58; g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, 8); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; rr(g, x, y, w, h, 6); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; rr(g, x + 6, y + 6, w - 12, h - 12, 4); g.stroke();   // a road-sign border
  text(g, s, x + w / 2, y + h / 2 + 2, 34, { font: FD, weight: 400, color: '#fff', max: w - 40, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
// a numbered step: a yellow diamond road sign with the number
function num(g, n, x, y) {
  g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = INK; g.fillRect(-20, -20, 40, 40); g.fillStyle = GOLD; g.fillRect(-16, -16, 32, 32); g.restore();
  text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: INK });
}
// the paper panels: a bill of lading — cream paper, a red rule, punched holes
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = '#fbf2dc'; rr(g, x, y, w, h, 10); g.fill(); g.restore();
  g.strokeStyle = '#e0c8a0'; g.lineWidth = 2; rr(g, x + 8, y + 8, w - 16, h - 16, 6); g.stroke();
  g.fillStyle = RED; g.fillRect(x + 8, y + 8, 4, h - 16);
  for (let yy = y + 28; yy < y + h - 20; yy += 46) { g.fillStyle = '#c8b08a'; g.beginPath(); g.arc(x + w - 18, yy, 4, 0, 7); g.fill(); }
}
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // a chrome border with corner bolts
  g.strokeStyle = INK; g.lineWidth = 12; rr(g, 9, 9, w - 18, h - 18, 18); g.stroke();
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#9ac8f0'); gr.addColorStop(0.5, '#4a5a7a'); gr.addColorStop(0.55, '#ffd08a'); gr.addColorStop(1, '#c8d0e0'); g.strokeStyle = gr; g.lineWidth = 7; rr(g, 9, 9, w - 18, h - 18, 18); g.stroke();
  for (const [x, y] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = '#d8dce8'; g.beginPath(); g.arc(x - 1, y - 1, 4, 0, 7); g.fill(); }
}
// the rig with trailers, as one picture: k the trailers' kinds, h the height, at (x, y) the cab's centre
function convoy(g, x, y, h, kinds, o = {}) {
  const tw = picW('water', h * 0.84), rw = picW('rig', h);
  let tx = x - rw / 2 - tw / 2 + h * 0.1;
  for (const k of kinds) { pic(g, k, tx, y + h * 0.04, h * 0.84, o); tx -= tw - h * 0.03; }
  pic(g, o.still ? 'rigS' : 'rig', x, y, h, o);
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  desert(g, 0, 0, w, 640, 420, { sr: 90, sx: 0.62, seed: 5 });
  g.fillStyle = '#1a0e1e'; g.fillRect(0, 640, w, h - 640);
  K().stars(g, 0, 0, w, 160, 40, 3, '#fff6d8');
  logo(g, w / 2, 112, iw - 10, 96);
  text(g, 'ROAD WAR TRUCKER', w / 2, 214, 22, { font: FDL, weight: 400, color: '#fff2c8', ls: 3, max: iw - 20, stroke: INK, sw: 5 });
  highway(g, w * 0.62, 420, w * 0.5, 640, w * 1.6);
  // the rig swinging its trailers through the gang
  pic(g, 'spike', w * 0.86, 470, 70, { flip: true, rot: 0.3 }); pic(g, 'torch', w * 0.16, 456, 64, { rot: -0.4 });
  convoy(g, w * 0.66, 540, 116, ['water', 'magnet'], { shadow: 'rgba(30,0,10,.5)' });
  pic(g, 'gun', w * 0.18, 600, 64, { flip: true, rot: -0.2 });
  // the catch line on a black-and-gold road sign
  let y = 640;
  g.fillStyle = INK; rr(g, m - 6, y - 6, iw + 12, 74, 10); g.fill(); g.fillStyle = GOLD; rr(g, m, y, iw, 62, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 6, y + 6, iw - 12, 50, 4); g.stroke();
  text(g, T('tag'), w / 2, y + 32, 30, { color: INK, max: iw - 40 });
  // how to play
  y = section(g, m, 722, iw, g => {
    y = 742; heading(g, T('how'), m + 22, y, iw - 44, ['#2a8a4a', '#14502a']); y += 80;
    const step = (n, k, draw, ih) => {
      const th = para(g, T(k), m + 72, y, iw - 196, 25, { align: 'left', measure: true }), bh = Math.max(ih + 8, th + 8);
      num(g, n, m + 44, y + 22); para(g, T(k), m + 72, y, iw - 196, 25, { align: 'left' });
      draw(w - m - 62, y + bh / 2 - 2); y += bh + 14;
    };
    step(1, 's1', (cx, cy) => { g.save(); g.translate(cx, cy); g.rotate(-0.35); convoy(g, 22, 0, 34, ['water'], { still: 1 }); g.restore();
      g.save(); g.strokeStyle = '#2a8a4a'; g.lineWidth = 3; g.setLineDash([5, 5]); g.beginPath(); g.arc(cx + 30, cy, 46, 2.4, 3.6); g.stroke(); g.restore(); }, 84);
    step(2, 's2', (cx, cy) => { K().rays(g, cx, cy, 12, 52, 'rgba(255,200,60,.5)'); pic(g, 'spike', cx + 10, cy - 6, 54, { rot: 0.8 }); text(g, 'A', cx - 34, cy + 30, 30, { font: FDL, weight: 400, color: '#fff', stroke: INK, sw: 8 }); }, 96);
    step(3, 's3', (cx, cy) => { pic(g, 'water', cx, cy, 40, { rot: 1.1 }); for (let i = 0; i < 5; i++) { g.fillStyle = '#4ac8f0'; g.beginPath(); g.arc(cx - 26 + i * 6, cy + 18 + (i % 2) * 6, 4, 0, 7); g.fill(); } text(g, '!', cx + 34, cy - 26, 36, { font: FDL, weight: 400, color: RED, stroke: INK, sw: 6 }); }, 92);
    step(4, 's4', (cx, cy) => { text(g, '↑', cx, cy, 34, { font: FDL, weight: 400, color: '#fff', stroke: INK, sw: 8 }); }, 54);
    // the three cargoes
    y += 4; const cw = (iw - 40) / 3;
    [['bWater', 'WATER', 'w', '#1a5a9a'], ['bMagnet', 'MAGNET', 'm', '#9a6a10'], ['bTnt', 'TNT', 't', RED]].forEach(([p, nm, k, c], i) => {
      const cx = m + 20 + cw * (i + 0.5); pic(g, p, cx, y + 38, 72);
      text(g, nm, cx, y + 90, 22, { font: FDL, weight: 400, color: c, max: cw - 6 });
      para(g, T(k), cx, y + 108, cw - 2, 17, { color: INK, lh: 1.15 });
    });
    y += 108 + 2 * 17 * 1.15 * FS + 16;
    return y; });
  // controls
  y += 20;
  y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('ctl'), m + 22, y, iw - 44, ['#2a5ab8', '#14306a']); y += 80;
    const lx = m + 96;
    // the lever: a ball-top stick with arrows round it
    g.fillStyle = '#3a3438'; g.beginPath(); g.ellipse(lx, y + 112, 44, 14, 0, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(lx, y + 110); g.lineTo(lx, y + 52); g.stroke(); g.strokeStyle = '#d8dce8'; g.lineWidth = 5; g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(lx, y + 44, 26, 0, 7); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(lx, y + 44, 22, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(lx - 7, y + 37, 7, 0, 7); g.fill();
    g.fillStyle = INK; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(lx + dx * 72, y + 70 + dy * 62); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(11, 6); g.lineTo(-11, 6); g.closePath(); g.fill(); g.restore(); }
    const btn = (x, l, col, lab) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y + 60, 32, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y + 56, 27, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x - 6, y + 46, 12, 6, -0.3, 0, 7); g.fill();
      text(g, l, x, y + 56, 28, { font: FDL, weight: 400, color: '#fff', stroke: INK, sw: 6 }); text(g, lab, x, y + 112, 24, { max: 118 }); };
    btn(m + 270, 'A', '#ff7a2a', T('a')); btn(m + 390, 'B', '#2ab8e8', T('b'));
    y += 160;
    { const th = para(g, T('mv'), 0, 0, 180, 20, { measure: true, lh: 1.1 }); para(g, T('mv'), lx + 14, y - 14, 180, 20, { lh: 1.1 }); y += th + 6; }
    { const th = para(g, T('tip'), 0, 0, iw - 180, 23, { measure: true }), nh = Math.max(120, th + 26);
      g.fillStyle = '#f0e2c0'; rr(g, m + 20, y, iw - 40, nh, 10); g.fill();
      g.save(); g.translate(m + 82, y + nh / 2); g.rotate(-0.4); pic(g, 'magnet', 0, 0, 50); g.restore();
      // the HITCH sign
      g.fillStyle = INK; rr(g, m + 36, y + nh - 34, 82, 24, 4); g.fill(); g.fillStyle = '#2a8a4a'; rr(g, m + 38, y + nh - 32, 78, 20, 3); g.fill(); text(g, 'HITCH', m + 77, y + nh - 21, 16, { font: FDL, weight: 400, color: '#fff' });
      para(g, T('tip'), m + 148, y + nh / 2 - th / 2, iw - 180, 23, { align: 'left', color: '#14502a' });
      y += nh + 18; }
    return y; });
  // the price plate: a licence plate
  y = Math.max(y + 22, h - 140);
  g.fillStyle = INK; rr(g, m + 24, y - 4, iw - 48, 70, 12); g.fill();
  g.fillStyle = '#fff6e0'; rr(g, m + 30, y, iw - 60, 62, 9); g.fill(); g.fillStyle = RED; g.fillRect(m + 30, y + 6, iw - 60, 4);
  for (const xx of [m + 50, w - m - 50]) { g.fillStyle = '#a8a8b0'; g.beginPath(); g.arc(xx, y + 31, 6, 0, 7); g.fill(); }
  text(g, `${T('play')}  ¥100`, w / 2, y + 36, 32, { font: FD, weight: 400, color: '#1a3a7a', max: iw - 130 });
  text(g, '© 2026 CALMDUST', w / 2, y + 90, 18, { font: FDL, weight: 400, color: 'rgba(255,240,210,.6)' });
  frame(g, w, h);
  return y + 124 - h;
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a0e2a'); gr.addColorStop(0.5, '#3a1430'); gr.addColorStop(1, '#120a1a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  K().stars(g, 0, 0, w, h, 90, 17, '#fff6d8');
  let y = 40;
  // the driver: Buck over his rig
  y = section(g, m, y, iw, g => {
    y = 60; heading(g, T('driver'), m + 22, y, iw - 44, [RED, '#7a0a14']); y += 74;
    K().glow(g, w / 2, y + 120, 170, 'rgba(255,170,60,.35)');
    pic(g, 'buck', w / 2, y + 120, 236, { shadow: 'rgba(0,0,0,.4)' });
    y += 246;
    text(g, 'BUCK BRANNIGAN', w / 2, y, 34, { font: FDL, weight: 400, color: RED, max: iw - 84 });
    y += 28; y += para(g, T('buckQ'), w / 2, y, iw - 60, 22) + 12;
    convoy(g, w / 2 + 118, y + 44, 74, ['water', 'magnet', 'tnt'], { still: 1 });
    text(g, 'THUNDER MULE', w / 2, y + 104, 20, { font: FDL, weight: 400, color: '#5a4a3a', ls: 2 });
    return y + 130; });
  // the gang
  y += 22;
  y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('gang'), m + 22, y, iw - 44, ['#8a2aa8', '#3a1050']); y += 76;
    const rows = [['spike', 'SPIKE', 100, 'sp'], ['torch', 'TORCH', 150, 'to'], ['gun', 'SIDECAR', 300, 'gu'], ['rod', 'HOT ROD', 500, 'ro'], ['buggy', 'HARPOONER', 400, 'bu'], ['van', 'BULWARK', 1000, 'va']];
    for (const [p, nm, pts, k] of rows) {
      const ph = 62, th = para(g, T(k), 0, 0, iw - 190, 20, { measure: true, lh: 1.15 }), rh = Math.max(ph + 6, 30 + th);
      const pw = picW(p, ph), sc = Math.min(1, 118 / pw); pic(g, p, m + 84, y + rh / 2, ph * sc);
      g.font = `400 22px ${FD}`; const ptw = g.measureText(`${pts} ${T('pts')}`).width;
      text(g, nm, m + 160, y + 14, 24, { font: FDL, weight: 400, color: '#5a1a7a', align: 'left', max: Math.min(200, w - m - 26 - ptw - 12 - (m + 160)) });
      text(g, `${pts} ${T('pts')}`, w - m - 26, y + 14, 22, { font: FD, weight: 400, color: RED, align: 'right' });
      para(g, T(k), m + 160, y + 30, iw - 190, 20, { align: 'left', lh: 1.15, color: '#3a2a2a' });
      y += rh + 10; g.fillStyle = '#e8d4b0'; g.fillRect(m + 30, y - 6, iw - 60, 2);
    }
    return y + 8; });
  // the boss
  y += 22;
  y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('boss'), m + 22, y, iw - 44, ['#2a2430', '#0a080c']); y += 76;
    K().glow(g, w / 2, y + 60, 150, 'rgba(255,40,80,.25)');
    pic(g, 'jackal', w / 2, y + 60, 116, { shadow: 'rgba(0,0,0,.5)' });
    y += 130; text(g, 'KING JACKAL', w / 2, y, 32, { font: FDL, weight: 400, color: '#5a1a7a', max: iw - 40 });
    y += 26; y += para(g, T('bossQ'), w / 2, y, iw - 60, 22) + 18;
    return y; });
  // the route: five green highway signs, the stage and who waits at its end
  y += 22;
  y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('route'), m + 22, y, iw - 44, ['#1a7a4a', '#0a4a2a']); y += 76;
    const st = [['ROUTE 99', 'BONECRUSHER'], ['RED CANYON', 'SCORPION'], ['NEON NIGHTS', 'TWIN VIPERS'], ['RAIL RUN', 'IRON MAMMOTH'], ["JACKAL'S DEN", 'KING JACKAL']];
    const x0 = m + 40, x1 = w - m - 34;
    // the road the signs stand along
    g.strokeStyle = '#c8b08a'; g.lineWidth = 3; g.setLineDash([8, 7]); g.beginPath(); g.moveTo(x0 + 22, y + 10); g.lineTo(x0 + 22, y + st.length * 54 - 14); g.stroke(); g.setLineDash([]);
    st.forEach(([nm, bs], i) => {
      const yy = y + i * 54;
      // an interstate-style shield with the number
      g.fillStyle = INK; rr(g, x0, yy, 44, 44, 9); g.fill(); g.fillStyle = '#1a7a4a'; rr(g, x0 + 3, yy + 3, 38, 38, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; rr(g, x0 + 6, yy + 6, 32, 32, 5); g.stroke();
      text(g, String(i + 1), x0 + 22, yy + 23, 24, { font: FDL, weight: 400, color: '#fff' });
      text(g, nm, x0 + 60, yy + 13, 22, { font: FDL, weight: 400, color: '#14502a', align: 'left', max: x1 - x0 - 60 });
      text(g, '★ ' + bs, x0 + 60, yy + 35, 17, { font: FDL, weight: 400, color: i === 4 ? RED : '#7a5a3a', align: 'left', max: x1 - x0 - 60 });
    });
    y += st.length * 54 + 12;
    return y; });
  frame(g, w, h);
  return y + 30 - h;
}

/* ---------------- the marquee: the logo over the highway at sunset, the rig charging in from the left, the gang ---------------- */
function marquee(g, w, h) {
  desert(g, 0, 0, w, h, h * 0.68, { sr: h * 0.36, sx: 0.5, seed: 9 });
  K().stars(g, 0, 0, w, h * 0.3, 70, 5, '#fff6d8');
  highway(g, w * 0.5, h * 0.68, w * 0.5, h * 1.02, w * 1.4);
  pic(g, 'spike', w * 0.8, h * 0.74, h * 0.3, { flip: true }); pic(g, 'rod', w * 0.92, h * 0.83, h * 0.24, { flip: true }); pic(g, 'torch', w * 0.7, h * 0.86, h * 0.26, { flip: true });
  convoy(g, w * 0.27, h * 0.74, h * 0.42, ['water', 'magnet', 'tnt'], { shadow: 'rgba(30,0,10,.5)' });
  const sz = logo(g, w * 0.55, h * 0.4, w * 0.4, h * 0.34);
  text(g, 'ROAD WAR TRUCKER', w * 0.55, h * 0.4 + sz * 1.12, h * 0.075, { font: FDL, weight: 400, color: '#fff2c8', stroke: INK, sw: h * 0.03, ls: 3 });
  K().vignette(g, w, h, 0.35);
}

/* ---------------- the side: the long highway up to the sunset, the rig coming down it at you, the gang alongside ---------------- */
function side(g, w, h, s, safe) {
  const B = K();
  const hy = h * 0.42;
  desert(g, 0, 0, w, h, hy, { sr: w * 0.2, sx: 0.46, seed: 21, sky: [[0, '#0e0820'], [0.3, '#2a1248'], [0.6, '#8a2a5a'], [0.82, '#ff6a3a'], [1, '#ffd86a']] });
  B.stars(g, 0, 0, w, h * 0.22, 120, 5, '#fff6d8');
  highway(g, w * 0.46, hy, w * 0.4, h * 1.05, w * 1.9);
  // dust plumes behind the gang
  { const R = rnd(31); for (const [bx, by] of [[0.78, 0.1], [0.2, 0.13], [0.5, 0.05]]) for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(240,200,140,${0.08 + R() * 0.12})`; g.beginPath(); g.arc(w * (bx + (R() - 0.5) * 0.12) - w * 0.04, hy + h * (by + R() * 0.03), w * (0.015 + R() * 0.03), 0, 7); g.fill(); } }
  // the gang riding in from the horizon
  // King Jackal's war rig on the horizon, headlights burning red
  B.glow(g, w * 0.5, hy + h * 0.035, w * 0.14, 'rgba(255,40,70,.5)');
  pic(g, 'jackal', w * 0.5, hy + h * 0.035, w * 0.075);
  pic(g, 'spike', w * 0.78, hy + h * 0.1, w * 0.14, { flip: true }); pic(g, 'torch', w * 0.2, hy + h * 0.13, w * 0.14);
  pic(g, 'buggy', w * 0.12, hy + h * 0.21, w * 0.2);
  // the title, kept inside what the cabinet shows of the side (BBArt.fit)
  const ly = h * 0.19, F = B.fit ? B.fit(safe, w, ly - w * 0.18, ly + w * 0.2) : { cx: w / 2, w };
  const sz = logo(g, F.cx, ly, Math.min(w * 0.88, F.w), w * 0.17);
  text(g, 'ROAD WAR TRUCKER', F.cx, ly + sz * 0.95, w * 0.038, { font: FDL, weight: 400, color: '#fff2c8', stroke: INK, sw: w * 0.012, ls: 3, max: F.w * 0.9 });
  // the THUNDER MULE swinging its trailers across the road, a biker flying off
  B.glow(g, w * 0.5, h * 0.66, w * 0.6, 'rgba(255,170,80,.3)');
  g.save(); g.translate(w * 0.52, h * 0.66); g.rotate(-0.12); convoy(g, w * 0.18, 0, w * 0.26, ['water', 'magnet', 'tnt'], { shadow: 'rgba(30,0,10,.55)' }); g.restore();
  B.rays(g, w * 0.86, h * 0.53, 10, w * 0.11, 'rgba(255,220,90,.5)');
  pic(g, 'gun', w * 0.86, h * 0.53, w * 0.19, { flip: true, rot: -0.6 });
  pic(g, 'rod', w * 0.8, h * 0.83, w * 0.17, { flip: true, rot: -0.1 });
  // Buck below, the war rig looming behind
  B.glow(g, w * 0.3, h * 0.86, w * 0.4, 'rgba(255,150,80,.35)');
  pic(g, 'buck', w * 0.3, h * 0.86, h * 0.2, { shadow: 'rgba(0,0,0,.5)' });
  // a licence plate: the rig's name
  { const px = w * 0.72, py = h * 0.95, pw = w * 0.42, ph = w * 0.1;
    g.fillStyle = INK; rr(g, px - pw / 2 - 4, py - ph / 2 - 4, pw + 8, ph + 8, 10); g.fill();
    g.fillStyle = '#fff6e0'; rr(g, px - pw / 2, py - ph / 2, pw, ph, 8); g.fill(); g.fillStyle = RED; g.fillRect(px - pw / 2, py - ph / 2 + ph * 0.1, pw, ph * 0.06);
    text(g, 'THNDR MULE', px, py + ph * 0.06, ph * 0.46, { font: FDL, weight: 400, color: '#1a3a7a', max: pw - ph * 0.6, ls: 2 }); }
  B.vignette(g, w, h, 0.4);
  B.grain(g, w, h, 5000, 0.06, 7);
}

/* ---------------- the control panel: asphalt with the lane lines, the cargo badges by the B button ---------------- */
function panel(g, w, h, L) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a3440'); gr.addColorStop(1, '#1a161e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  { const R = rnd(5); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.12})`; g.fillRect(R() * w, R() * h, 2, 2); } }
  // the lane lines: solid white edges, the double yellow down the middle behind the logo
  g.fillStyle = '#e8e0d0'; g.fillRect(0, 14, w, 6); g.fillRect(0, h - 66, w, 6);
  for (let x = 20; x < w; x += 140) { g.fillStyle = GOLD; g.fillRect(x, h * 0.5 - 3, 80, 6); }
  // a hazard strip along the front edge
  g.save(); g.beginPath(); g.rect(0, h - 46, w, 46); g.clip(); g.fillStyle = GOLD; g.fillRect(0, h - 46, w, 46); g.fillStyle = INK; for (let x = -60; x < w + 60; x += 60) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 30, h - 46); g.lineTo(x + 60, h - 46); g.lineTo(x + 30, h); g.fill(); } g.restore();
  g.fillStyle = '#c8d0e0'; g.fillRect(0, h - 52, w, 6);
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,200,60,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = 'rgba(255,200,60,.8)'; g.beginPath(); g.moveTo(0, -112); g.lineTo(10, -96); g.lineTo(-10, -96); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 134, 28, { color: '#fff2c8', max: 320 });
  const lab = (xy, s, col) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + 106, 28, { color: col, max: 220 }); };
  lab(L.a, 'A  ' + T('a'), '#ff9a4a'); lab(L.b, 'B  ' + T('b'), '#5ad0ff');
  { const bx = X(L.b[0]) + 130, by = Y(L.b[1]); pic(g, 'bWater', bx, by - 50, 52); pic(g, 'bMagnet', bx, by + 6, 52); pic(g, 'bTnt', bx, by + 62, 52); }
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: GOLD });
  logo(g, w * 0.5, h * 0.62, w * 0.2, 60);
  convoy(g, w * 0.36, h * 0.66, 56, ['water'], { still: 1 });
}

window.CONVOY_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) {
    const fn = s === 'L' ? cardHow : cardCast; let over = 0;
    for (FS = 1; FS > 0.7; FS -= 0.05) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.restore(); over = fn(g, w, h); if (over <= 0) break; }
    if (over > 0) console.warn('convoy cab: card', s, 'runs over', CAB.lang, Math.round(over));
    const fs = FS; FS = 1; return fs;
  },
  panel,
});
})();
