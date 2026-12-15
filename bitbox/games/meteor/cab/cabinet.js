/* METEOR SURF — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art,
   the control panel overlay and the printed logo. Illustrated (art.js), set in print fonts, in the player's language.
   app.js hands these to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the
   language changes. claude/bitbox-meteor-spec.md §8. */
(function () {
'use strict';
const A = window.METEOR_ART, M = window.MOCHI_ART || {};
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { tag: '流星の波に乗れ！', how: 'あそびかた', s1: '光のゲートをくぐって TIME をのばし、波の終わりまですべりきれ', s2: '振れている向きに押して壁をかけのぼり、ふちを越えて宇宙へジャンプ', s3: '空中でスピン・フリップ・グラブ。はなせばボードがまっすぐ戻る。転ばず続けるとコンボで何倍にも', ctl: 'そうさ', mv: '波をのぼりおり／空中でトリック', grab: 'グラブ', boost: 'ブースト', tip: '星のかけらでコメットゲージがたまる。満タンで B、メテオブーストで岩もクラゲもはね飛ばせ！', play: '1プレイ', cast: 'キャラクター', nova: 'ノヴァ', novaL: '流星の波を乗りこなすサーファー。願い星を取りもどせ！', tsubu: 'ツブ', tsubuL: 'ボードの先にちょこんと乗る小さな星', yk: '宇宙のなかま', nJ: 'プルル', jL: '空中でぶつかると転んでしまう', nR: 'ゴロゴロ', rL: 'よけて通るか、ブーストでくだけ！', sc: 'とくてん', shard: '星のかけら', hoop: '光の輪（TIME +2秒）', smash: 'ブーストではね飛ばす', trick: 'トリック', trickL: 'スピン 200〜6000・フリップ 1200〜9000・グラブ 最大2500', perf: 'PERFECT 着地は1.5倍。コンボはトリックの数だけ倍', time: '残り TIME 1秒ごとに 500点', boss: 'ボス', glutL: '願い星をぜんぶ食べた大食らい。目の前でトリックを決めて吐き出させろ！' },
  en: { tag: 'SURF THE METEOR WAVE!', how: 'HOW TO PLAY', s1: 'Pass the gates of light to add to the TIME and ride the wave to its end', s2: 'Push the way you swing to pump up the wall, then fly over the lip into space', s3: 'Spin, flip and grab in the air. Let go and the board squares up. Chain tricks for a combo', ctl: 'CONTROLS', mv: 'Ride the wall / tricks in the air', grab: 'Grab', boost: 'Boost', tip: 'Star shards fill the COMET gauge. Full? Press B: a METEOR BOOST smashes rocks and jellies!', play: '1 PLAY', cast: 'CHARACTERS', nova: 'Nova', novaL: 'Surfer of the meteor wave. Win the wishing stars back!', tsubu: 'Tsubu', tsubuL: 'A little star who rides on the nose of her board', yk: 'SPACE FOLK', nJ: 'Pururu', jL: 'Bump one in the air and you wipe out', nR: 'Gorogoro', rL: 'Go round him, or boost right through!', sc: 'SCORE', shard: 'Star shard', hoop: 'Hoop of light (TIME +2)', smash: 'Boost smash', trick: 'TRICKS', trickL: 'Spin 200–6000 · Flip 1200–9000 · Grab up to 2500', perf: 'PERFECT landing ×1.5. A combo multiplies by its number of tricks', time: '500 for every second of TIME left', boss: 'BOSS', glutL: 'He ate every wishing star. Pull tricks before his eyes and make him spit them out!' },
  zh: { tag: '驾驭流星之浪！', how: '玩法', s1: '穿过光之门增加 TIME，一路滑到浪的尽头', s2: '顺着摆动的方向按键冲上浪壁，越过浪尖飞向太空', s3: '空中旋转、翻转、抓板。松开后滑板自动摆正。不摔倒连续成功即可连击翻倍', ctl: '操作', mv: '上下浪壁／空中特技', grab: '抓板', boost: '冲刺', tip: '星之碎片会积攒彗星槽。满槽按B，流星冲刺撞飞岩石和水母！', play: '1局', cast: '角色', nova: '诺娃', novaL: '驾驭流星之浪的冲浪手。夺回许愿星！', tsubu: '小粒', tsubuL: '坐在滑板前端的小星星', yk: '宇宙伙伴', nJ: '噗噜噜', jL: '空中撞上就会摔倒', nR: '咕噜咕噜', rL: '绕开它，或用冲刺撞碎！', sc: '得分', shard: '星之碎片', hoop: '光环（TIME +2秒）', smash: '冲刺撞飞', trick: '特技', trickL: '旋转 200〜6000・翻转 1200〜9000・抓板 最高2500', perf: 'PERFECT 着地×1.5。连击按特技数倍增', time: '剩余 TIME 每秒 500分', boss: '首领', glutL: '吃光了所有许愿星的大胃王。在它眼前做特技，让它吐出来！' },
  'zh-TW': { tag: '駕馭流星之浪！', how: '玩法', s1: '穿過光之門增加 TIME，一路滑到浪的盡頭', s2: '順著擺動的方向按鍵衝上浪壁，越過浪尖飛向太空', s3: '空中旋轉、翻轉、抓板。放開後滑板自動擺正。不摔倒連續成功即可連擊翻倍', ctl: '操作', mv: '上下浪壁／空中特技', grab: '抓板', boost: '衝刺', tip: '星之碎片會累積彗星槽。滿槽按B，流星衝刺撞飛岩石和水母！', play: '1局', cast: '角色', nova: '諾娃', novaL: '駕馭流星之浪的衝浪手。奪回許願星！', tsubu: '小粒', tsubuL: '坐在滑板前端的小星星', yk: '宇宙夥伴', nJ: '噗嚕嚕', jL: '空中撞上就會摔倒', nR: '咕嚕咕嚕', rL: '繞開它，或用衝刺撞碎！', sc: '得分', shard: '星之碎片', hoop: '光環（TIME +2秒）', smash: '衝刺撞飛', trick: '特技', trickL: '旋轉 200〜6000・翻轉 1200〜9000・抓板 最高2500', perf: 'PERFECT 著地×1.5。連擊按特技數倍增', time: '剩餘 TIME 每秒 500分', boss: '頭目', glutL: '吃光了所有許願星的大胃王。在牠眼前做特技，讓牠吐出來！' },
  ko: { tag: '유성의 파도를 타라!', how: '플레이 방법', s1: '빛의 게이트를 지나 TIME을 늘리고 파도 끝까지 달려라', s2: '흔들리는 방향으로 눌러 벽을 타고 올라, 끝을 넘어 우주로 점프', s3: '공중에서 스핀·플립·그랩. 놓으면 보드가 바로 선다. 넘어지지 않고 이어가면 콤보로 몇 배!', ctl: '조작', mv: '파도 벽 오르내리기／공중 트릭', grab: '그랩', boost: '부스트', tip: '별 조각으로 혜성 게이지가 찬다. 가득 차면 B, 메테오 부스트로 바위도 해파리도 날려 버려라!', play: '1플레이', cast: '캐릭터', nova: '노바', novaL: '유성의 파도를 타는 서퍼. 소원별을 되찾아라!', tsubu: '츠부', tsubuL: '보드 끝에 쏙 앉은 작은 별', yk: '우주 친구들', nJ: '푸루루', jL: '공중에서 부딪히면 넘어진다', nR: '고로고로', rL: '피해 가거나 부스트로 부숴라!', sc: '득점', shard: '별 조각', hoop: '빛의 고리 (TIME +2초)', smash: '부스트로 날리기', trick: '트릭', trickL: '스핀 200〜6000 · 플립 1200〜9000 · 그랩 최대 2500', perf: 'PERFECT 착지는 1.5배. 콤보는 트릭 수만큼 배', time: '남은 TIME 1초마다 500점', boss: '보스', glutL: '소원별을 몽땅 먹어 치운 먹보. 눈앞에서 트릭을 성공시켜 뱉어 내게 하라!' },
  es: { tag: '¡SURFEA LA OLA DE METEOROS!', how: 'CÓMO JUGAR', s1: 'Cruza las puertas de luz para sumar TIME y llega al final de la ola', s2: 'Empuja hacia donde te balanceas para subir la pared y salta por el borde al espacio', s3: 'Gira, voltea y agarra en el aire. Suelta y la tabla se endereza. Encadena trucos para un combo', ctl: 'CONTROLES', mv: 'Subir la ola / trucos en el aire', grab: 'Agarre', boost: 'Turbo', tip: 'Los fragmentos de estrella llenan la barra COMET. Llena: pulsa B, ¡el METEOR BOOST arrasa rocas y medusas!', play: '1 PARTIDA', cast: 'PERSONAJES', nova: 'Nova', novaL: 'Surfista de la ola de meteoros. ¡Recupera las estrellas de los deseos!', tsubu: 'Tsubu', tsubuL: 'Una estrellita que viaja en la punta de su tabla', yk: 'GENTE DEL ESPACIO', nJ: 'Pururu', jL: 'Si chocas con una en el aire, te caes', nR: 'Gorogoro', rL: '¡Rodéalo o atraviésalo con el turbo!', sc: 'PUNTOS', shard: 'Fragmento', hoop: 'Aro de luz (TIME +2)', smash: 'Golpe de turbo', trick: 'TRUCOS', trickL: 'Giro 200–6000 · Voltereta 1200–9000 · Agarre hasta 2500', perf: 'Aterrizaje PERFECT ×1,5. El combo multiplica por su número de trucos', time: '500 por cada segundo de TIME restante', boss: 'JEFE', glutL: 'Se comió todas las estrellas de los deseos. ¡Haz trucos ante sus ojos y que las escupa!' },
  fr: { tag: 'SURFE SUR LA VAGUE DE MÉTÉORES !', how: 'COMMENT JOUER', s1: 'Passe les portes de lumière pour gagner du TIME et file jusqu’au bout de la vague', s2: 'Pousse dans le sens du balancement pour monter le mur, puis décolle par la crête', s3: 'Vrille, flip et grab en l’air. Relâche et la planche se redresse. Enchaîne pour un combo', ctl: 'COMMANDES', mv: 'Monter la vague / figures en l’air', grab: 'Grab', boost: 'Turbo', tip: 'Les éclats d’étoile remplissent la jauge COMET. Pleine ? B : le METEOR BOOST pulvérise rochers et méduses !', play: '1 PARTIE', cast: 'PERSONNAGES', nova: 'Nova', novaL: 'Surfeuse de la vague de météores. Reprends les étoiles à vœux !', tsubu: 'Tsubu', tsubuL: 'Une petite étoile perchée au nez de sa planche', yk: 'PEUPLE DE L’ESPACE', nJ: 'Pururu', jL: 'En touchant une en l’air, tu chutes', nR: 'Gorogoro', rL: 'Contourne-le, ou traverse-le en turbo !', sc: 'POINTS', shard: 'Éclat d’étoile', hoop: 'Anneau de lumière (TIME +2)', smash: 'Coup de turbo', trick: 'FIGURES', trickL: 'Vrille 200–6000 · Flip 1200–9000 · Grab jusqu’à 2500', perf: 'Réception PERFECT ×1,5. Le combo multiplie par son nombre de figures', time: '500 par seconde de TIME restante', boss: 'BOSS', glutL: 'Il a mangé toutes les étoiles à vœux. Fais des figures sous ses yeux pour qu’il les recrache !' },
  pt: { tag: 'SURFE NA ONDA DE METEOROS!', how: 'COMO JOGAR', s1: 'Passe pelos portões de luz para ganhar TIME e chegue ao fim da onda', s2: 'Empurre para onde balança para subir a parede e salte pela crista para o espaço', s3: 'Gire, vire e agarre no ar. Solte e a prancha se endireita. Encadeie manobras num combo', ctl: 'CONTROLES', mv: 'Subir a onda / manobras no ar', grab: 'Agarrar', boost: 'Turbo', tip: 'Fragmentos de estrela enchem a barra COMET. Cheia? Aperte B: o METEOR BOOST esmaga rochas e águas-vivas!', play: '1 JOGO', cast: 'PERSONAGENS', nova: 'Nova', novaL: 'Surfista da onda de meteoros. Recupere as estrelas dos desejos!', tsubu: 'Tsubu', tsubuL: 'Uma estrelinha que vai no bico da prancha', yk: 'GENTE DO ESPAÇO', nJ: 'Pururu', jL: 'Bateu numa no ar, caiu', nR: 'Gorogoro', rL: 'Desvie dele ou atravesse com o turbo!', sc: 'PONTOS', shard: 'Fragmento', hoop: 'Aro de luz (TIME +2)', smash: 'Pancada de turbo', trick: 'MANOBRAS', trickL: 'Giro 200–6000 · Mortal 1200–9000 · Agarre até 2500', perf: 'Pouso PERFECT ×1,5. O combo multiplica pelo número de manobras', time: '500 por segundo de TIME restante', boss: 'CHEFE', glutL: 'Ele comeu todas as estrelas dos desejos. Faça manobras diante dos olhos dele e faça-o cuspi-las!' },
  de: { tag: 'REITE DIE METEORWELLE!', how: 'SPIELANLEITUNG', s1: 'Durch die Lichttore gibt es TIME – reite die Welle bis zu ihrem Ende', s2: 'Drück in Schwungrichtung, um die Wand hochzupumpen, und flieg über die Kante ins All', s3: 'Spin, Flip und Grab in der Luft. Loslassen richtet das Board aus. Tricks am Stück geben eine Kombo', ctl: 'STEUERUNG', mv: 'Welle hoch und runter / Tricks in der Luft', grab: 'Grab', boost: 'Boost', tip: 'Sternsplitter füllen die COMET-Leiste. Voll? B: der METEOR BOOST fegt Felsen und Quallen weg!', play: '1 SPIEL', cast: 'FIGUREN', nova: 'Nova', novaL: 'Surferin der Meteorwelle. Hol die Wunschsterne zurück!', tsubu: 'Tsubu', tsubuL: 'Ein kleiner Stern, der vorne auf ihrem Board sitzt', yk: 'WELTRAUMVOLK', nJ: 'Pururu', jL: 'In der Luft angestoßen: Sturz', nR: 'Gorogoro', rL: 'Umfahr ihn oder boost einfach durch!', sc: 'PUNKTE', shard: 'Sternsplitter', hoop: 'Lichtring (TIME +2)', smash: 'Boost-Treffer', trick: 'TRICKS', trickL: 'Spin 200–6000 · Flip 1200–9000 · Grab bis 2500', perf: 'PERFECT-Landung ×1,5. Die Kombo zählt mal Anzahl der Tricks', time: '500 pro übrige Sekunde TIME', boss: 'BOSS', glutL: 'Er hat alle Wunschsterne gefressen. Zeig ihm Tricks vor seinen Augen, bis er sie ausspuckt!' },
  ru: { tag: 'ОСЕДЛАЙ МЕТЕОРНУЮ ВОЛНУ!', how: 'КАК ИГРАТЬ', s1: 'Пролетай через световые ворота, чтобы добавить TIME, и доберись до конца волны', s2: 'Жми в сторону раскачки, чтобы взлететь по стене, и прыгай через гребень в космос', s3: 'В воздухе — вращения, сальто и грэбы. Отпусти — доска выровняется. Серия трюков — комбо', ctl: 'УПРАВЛЕНИЕ', mv: 'Вверх и вниз по волне / трюки в воздухе', grab: 'Грэб', boost: 'Ускорение', tip: 'Осколки звёзд заполняют шкалу COMET. Полна? Жми B: METEOR BOOST сносит камни и медуз!', play: '1 ИГРА', cast: 'ПЕРСОНАЖИ', nova: 'Нова', novaL: 'Сёрферша метеорной волны. Верни звёзды желаний!', tsubu: 'Цубу', tsubuL: 'Маленькая звёздочка на носу её доски', yk: 'КОСМИЧЕСКИЙ НАРОД', nJ: 'Пуруру', jL: 'Столкнёшься в воздухе — упадёшь', nR: 'Горогоро', rL: 'Объезжай или пробивай ускорением!', sc: 'ОЧКИ', shard: 'Осколок звезды', hoop: 'Кольцо света (TIME +2)', smash: 'Удар ускорением', trick: 'ТРЮКИ', trickL: 'Вращение 200–6000 · Сальто 1200–9000 · Грэб до 2500', perf: 'Посадка PERFECT ×1,5. Комбо умножается на число трюков', time: '500 за каждую оставшуюся секунду TIME', boss: 'БОСС', glutL: 'Он съел все звёзды желаний. Делай трюки у него на глазах, чтобы он их выплюнул!' },
  tr: { tag: 'METEOR DALGASINDA SÖRF YAP!', how: 'NASIL OYNANIR', s1: 'Işık kapılarından geçip TIME kazan ve dalganın sonuna kadar kay', s2: 'Salındığın yöne basıp duvara tırman, sonra kenardan uzaya uç', s3: 'Havada dön, takla at, tahtayı tut. Bırakınca tahta düzelir. Hareketleri zincirle: kombo', ctl: 'KONTROLLER', mv: 'Dalgada inip çık / havada hareket', grab: 'Tutuş', boost: 'Hız', tip: 'Yıldız parçaları COMET göstergesini doldurur. Doldu mu? B: METEOR BOOST kayaları ve denizanalarını savurur!', play: '1 OYUN', cast: 'KARAKTERLER', nova: 'Nova', novaL: 'Meteor dalgasının sörfçüsü. Dilek yıldızlarını geri al!', tsubu: 'Tsubu', tsubuL: 'Tahtasının ucunda oturan küçük bir yıldız', yk: 'UZAY HALKI', nJ: 'Pururu', jL: 'Havada çarparsan düşersin', nR: 'Gorogoro', rL: 'Etrafından dolaş ya da hızla dalıp geç!', sc: 'PUAN', shard: 'Yıldız parçası', hoop: 'Işık halkası (TIME +2)', smash: 'Hız darbesi', trick: 'HAREKETLER', trickL: 'Dönüş 200–6000 · Takla 1200–9000 · Tutuş en çok 2500', perf: 'PERFECT iniş ×1,5. Kombo, hareket sayısı kadar katlanır', time: 'Kalan her TIME saniyesi için 500', boss: 'BOSS', glutL: 'Bütün dilek yıldızlarını yuttu. Gözünün önünde hareket yap, tükürsün!' },
  id: { tag: 'SELANCAR DI OMBAK METEOR!', how: 'CARA MAIN', s1: 'Lewati gerbang cahaya untuk menambah TIME dan meluncur sampai ujung ombak', s2: 'Tekan ke arah ayunan untuk naik dinding, lalu terbang lewat bibir ombak ke angkasa', s3: 'Putar, salto, dan grab di udara. Lepaskan dan papan lurus lagi. Rangkai trik jadi kombo', ctl: 'KONTROL', mv: 'Naik-turun ombak / trik di udara', grab: 'Grab', boost: 'Boost', tip: 'Serpihan bintang mengisi pengukur COMET. Penuh? Tekan B: METEOR BOOST menghantam batu dan ubur-ubur!', play: '1 MAIN', cast: 'KARAKTER', nova: 'Nova', novaL: 'Peselancar ombak meteor. Rebut kembali bintang harapan!', tsubu: 'Tsubu', tsubuL: 'Bintang kecil yang duduk di ujung papannya', yk: 'WARGA ANGKASA', nJ: 'Pururu', jL: 'Tertabrak di udara, kamu jatuh', nR: 'Gorogoro', rL: 'Hindari dia, atau tembus dengan boost!', sc: 'POIN', shard: 'Serpihan bintang', hoop: 'Cincin cahaya (TIME +2)', smash: 'Hantaman boost', trick: 'TRIK', trickL: 'Putar 200–6000 · Salto 1200–9000 · Grab sampai 2500', perf: 'Mendarat PERFECT ×1,5. Kombo dikali jumlah triknya', time: '500 untuk tiap detik TIME tersisa', boss: 'BOS', glutL: 'Dia melahap semua bintang harapan. Lakukan trik di depan matanya agar dia memuntahkannya!' },
  hi: { tag: 'उल्का की लहर पर सर्फ़ करो!', how: 'कैसे खेलें', s1: 'रोशनी के द्वारों से गुज़रकर TIME बढ़ाओ और लहर के अंत तक पहुँचो', s2: 'झूलने की दिशा में दबाकर दीवार पर चढ़ो, फिर किनारे से अंतरिक्ष में उड़ो', s3: 'हवा में स्पिन, फ़्लिप और ग्रैब। छोड़ते ही बोर्ड सीधा। लगातार ट्रिक से कॉम्बो', ctl: 'नियंत्रण', mv: 'लहर पर ऊपर-नीचे / हवा में ट्रिक', grab: 'ग्रैब', boost: 'बूस्ट', tip: 'तारों के टुकड़े COMET गेज भरते हैं। भर गया? B दबाओ: METEOR BOOST चट्टानें और जेलीफ़िश उड़ा देता है!', play: '1 खेल', cast: 'पात्र', nova: 'नोवा', novaL: 'उल्का की लहर की सर्फ़र। मुराद वाले तारे वापस लाओ!', tsubu: 'त्सुबु', tsubuL: 'उसके बोर्ड की नोक पर बैठा नन्हा तारा', yk: 'अंतरिक्ष के साथी', nJ: 'पुरुरु', jL: 'हवा में टकराए तो गिर जाओगे', nR: 'गोरोगोरो', rL: 'बचकर निकलो, या बूस्ट से तोड़ दो!', sc: 'अंक', shard: 'तारे का टुकड़ा', hoop: 'रोशनी का छल्ला (TIME +2)', smash: 'बूस्ट की टक्कर', trick: 'ट्रिक', trickL: 'स्पिन 200–6000 · फ़्लिप 1200–9000 · ग्रैब 2500 तक', perf: 'PERFECT लैंडिंग ×1.5। कॉम्बो ट्रिक की गिनती से गुणा', time: 'बचे हर TIME सेकंड के 500', boss: 'बॉस', glutL: 'उसने सारे मुराद वाले तारे खा लिए। उसकी आँखों के सामने ट्रिक करो, ताकि वह उगल दे!' },
  ar: { tag: 'اركب موجة الشهب!', how: 'طريقة اللعب', s1: 'مرّ عبر بوابات الضوء لتزيد TIME وانطلق حتى نهاية الموجة', s2: 'اضغط باتجاه التأرجح لتصعد الجدار، ثم حلّق من فوق الحافة إلى الفضاء', s3: 'دوران وشقلبة وإمساك في الهواء. اترك فيستقيم اللوح. تابع الحركات لتصنع كومبو', ctl: 'التحكم', mv: 'صعود الموجة ونزولها / حركات في الهواء', grab: 'إمساك', boost: 'اندفاع', tip: 'شظايا النجوم تملأ مقياس COMET. امتلأ؟ اضغط B: اندفاع الشهاب يطيح بالصخور وقناديل البحر!', play: 'لعبة واحدة', cast: 'الشخصيات', nova: 'نوفا', novaL: 'راكبة موجة الشهب. استعيدي نجوم الأمنيات!', tsubu: 'تسوبو', tsubuL: 'نجمة صغيرة تجلس على مقدمة لوحها', yk: 'أهل الفضاء', nJ: 'بورورو', jL: 'إن اصطدمت بها في الهواء سقطت', nR: 'غوروغورو', rL: 'التفّ حوله أو اخترقه بالاندفاع!', sc: 'النقاط', shard: 'شظية نجم', hoop: 'حلقة الضوء (TIME +2)', smash: 'ضربة الاندفاع', trick: 'الحركات', trickL: 'دوران 200–6000 · شقلبة 1200–9000 · إمساك حتى 2500', perf: 'هبوط PERFECT ×1.5. الكومبو يتضاعف بعدد حركاته', time: '500 لكل ثانية متبقية من TIME', boss: 'الزعيم', glutL: 'التهم كل نجوم الأمنيات. أدِّ الحركات أمام عينيه حتى يبصقها!' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … meteor); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'MS Dela', " + SYS, FB = "'MS Round', " + SYS;
const FDL = "'MS Dela', sans-serif";   // the logo and numbers: always the print face (Latin only)
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['MS Dela', 'cabfont-dela.woff2', '400'], ['MS Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { nova: A.nova('surf'), grab: A.nova('grab'), board: A.board(), tsubu: A.tsubu(), tsubuW: A.tsubu(true), jelly: A.jelly(), rock: A.rock(), glutton: A.glutton(), gluttonH: A.glutton(true), shardY: A.shard('#fff27a', '#c89000'), shardC: A.shard('#7ef6ff', '#1a8ab0'), shardP: A.shard('#ff8ad8', '#c03a9a'), hoop: A.hoop(), wish: A.wish(), planetO: A.planet('#ff9a5a', '#c0503a', '#ffe0a0'), planetB: A.planet('#5ab0ff', '#2a5ac0', '#c8f4ff') };
  if (M.lever) { pics.lever = M.lever(); pics.btnA = M.button('#ffc81e', '#c99a00'); pics.btnB = M.button('#36b8ff', '#1f6fd0'); }
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1a1030', PINK = '#ff4d9d', CYAN = '#36e0ff', GOLD = '#ffd23f', NAVY = '#120c3a';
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
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = sz * 0.5; }
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); g.shadowBlur = 0; }
  g.fillStyle = o.color || INK; g.fillText(s, x, y); g.restore(); return sz;
}
function para(g, s, x, y, w, size, o = {}) {
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = /[　-鿿]/.test(s);   // Japanese and Chinese break between any two characters (a Latin word stays whole)
  const lines = [];
  for (const part of s.split('\n')) {
    const units = cjk ? part.match(/[A-Za-z0-9!?’'.,()+×]+|\s+|./g) || [] : part.split(/( +)/); let cur = '';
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
function twinkle(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }
// deep space: a navy-to-violet sky, nebula clouds, a scatter of stars
function space(g, x, y, w, h, seed, o = {}) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, o.top || '#0a0628'); gr.addColorStop(0.55, o.mid || '#1e1458'); gr.addColorStop(1, o.bot || '#3a1a6a'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const r = rnd(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (o.neb == null ? 7 : o.neb); i++) { const cx = x + r() * w, cy = y + r() * h, rad = Math.max(w, h) * (0.12 + r() * 0.22), col = ['rgba(255,77,157,', 'rgba(126,246,255,', 'rgba(150,90,255,'][i % 3]; const ng = g.createRadialGradient(cx, cy, 0, cx, cy, rad); ng.addColorStop(0, col + '0.22)'); ng.addColorStop(1, col + '0)'); g.fillStyle = ng; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  g.globalCompositeOperation = 'source-over';
  const n = o.stars || Math.round(w * h / 900);
  for (let i = 0; i < n; i++) { const sx = x + r() * w, sy = y + r() * h, k = r(); g.globalAlpha = 0.35 + k * 0.65; if (k > 0.965) twinkle(g, sx, sy, 3 + k * 7, k > 0.985 ? '#ffe9a8' : '#fff'); else { g.fillStyle = '#fff'; g.beginPath(); g.arc(sx, sy, 0.5 + k * 1.3, 0, 7); g.fill(); } }
  g.restore();
}
// the meteor wave: a glowing band of light curling across (y0: its crest's height at the left, amp: its swell)
function wave(g, x0, x1, yAt, thick, o = {}) {
  const pts = []; for (let x = x0; x <= x1 + 1; x += 8) pts.push([x, yAt(x)]);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // the body of the wave: from the crest down, violet to transparent
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineTo(x1, yAt(x1) + thick); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0], pts[i][1] + thick); g.closePath();
  const ymin = Math.min(...pts.map(p => p[1])), body = g.createLinearGradient(0, ymin, 0, ymin + thick * 1.4); body.addColorStop(0, o.c0 || 'rgba(255,90,200,.85)'); body.addColorStop(0.35, o.c1 || 'rgba(140,70,255,.55)'); body.addColorStop(1, 'rgba(40,20,120,0)'); g.fillStyle = body; g.fill();
  // flow lines along it
  const r = rnd(o.seed || 5); g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < (o.lines || 26); k++) { const d = r() * thick * 0.9, a = 0.15 + r() * 0.35, s = r() * (x1 - x0), l = (x1 - x0) * (0.1 + r() * 0.3); g.strokeStyle = `rgba(${r() < 0.5 ? '126,246,255' : '255,180,240'},${a})`; g.lineWidth = 1 + r() * 2.5; g.beginPath(); for (let x = x0 + s; x < Math.min(x1, x0 + s + l); x += 8) { const y = yAt(x) + d; x === x0 + s ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  // the crest: a white-hot line with a pink glow
  g.shadowColor = o.glow || PINK; g.shadowBlur = thick * 0.25; g.strokeStyle = '#fff'; g.lineWidth = Math.max(3, thick * 0.05); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
  g.shadowBlur = 0; g.globalCompositeOperation = 'source-over';
  // spray off the crest
  g.fillStyle = '#fff'; for (let i = 0; i < (o.spray || 30); i++) { const x = x0 + r() * (x1 - x0), y = yAt(x) - r() * thick * 0.25; g.globalAlpha = 0.4 + r() * 0.6; g.beginPath(); g.arc(x, y, 1 + r() * 2.5, 0, 7); g.fill(); }
  g.restore();
}
function heading(g, s, x, y, w, c0, c1) {
  const h = 62, gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, 17); g.fill();
  g.fillStyle = gr; rr(g, x, y, w, h, 14); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)'; rr(g, x + 5, y + 5, w - 10, h / 2 - 5, 10); g.fill();
  text(g, s, x + w / 2, y + h / 2 + 2, 38, { font: FD, weight: 400, color: '#fff', max: w - 28, stroke: 'rgba(20,0,40,.45)', sw: 7 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 23, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); text(g, String(n), x, y + 1, 28, { font: FDL, weight: 400, color: '#fff' }); };
// a holographic sticker panel sized to what is printed on it: draw the content on a sheet first, then the panel, then the sheet
function panelBg(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = '#f6f2ff'; rr(g, x, y, w, h, 18); g.fill(); g.restore();
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, PINK); gr.addColorStop(0.5, '#b98cff'); gr.addColorStop(1, CYAN);
  g.strokeStyle = gr; g.lineWidth = 4; rr(g, x + 7, y + 7, w - 14, h - 14, 13); g.stroke();
  g.save(); rr(g, x, y, w, h, 18); g.clip(); g.globalAlpha = 0.07; for (let i = -h; i < w; i += 46) { g.fillStyle = i % 92 ? CYAN : PINK; g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + 22, y); g.lineTo(x + i + 22 + h * 0.5, y + h); g.lineTo(x + i + h * 0.5, y + h); g.fill(); } g.restore();
}
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(g.getTransform()); t.clearRect(0, 0, W * 4, H * 4);
  const end = fn(t); panelBg(g, x, y, w, end - y); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheet, 0, 0); g.restore(); return end;
}
function frame(g, w, h) {   // a chrome frame, pink to cyan, star rivets at the corners
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, PINK); gr.addColorStop(0.5, '#b98cff'); gr.addColorStop(1, CYAN);
  g.strokeStyle = INK; g.lineWidth = 16; rr(g, 9, 9, w - 18, h - 18, 22); g.stroke();
  g.strokeStyle = gr; g.lineWidth = 9; rr(g, 9, 9, w - 18, h - 18, 22); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; rr(g, 7, 7, w - 14, h - 14, 24); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; rr(g, 22, 22, w - 44, h - 44, 16); g.stroke();
  for (const [x, y] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); twinkle(g, x, y, 11, GOLD); }
}

/* ---------------- the logo ----------------
   METEOR: hot pink to gold letters with a white rim, leaning forward, a comet streaking out behind them; SURF: cyan letters
   riding the curl of a wave of light. cx, cy: the middle; maxW: the width it may take; size: METEOR's letter height */
function logo(g, cx, cy, maxW, size) {
  let sz = size; const lay = s => { g.font = `400 ${s}px ${FDL}`; return Math.max(g.measureText('METEOR').width * 1.12 + s * 0.5, g.measureText('SURF').width * 0.95 + s * 1.2); };
  while (lay(sz) > maxW && sz > 10) sz -= 2;
  g.save(); g.translate(cx, cy); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = `400 ${sz}px ${FDL}`; const mw = g.measureText('METEOR').width;
  const my = -sz * 0.36, s2 = sz * 0.9, sy = sz * 0.52;
  // the comet behind METEOR: a tapering streak from the upper left, a bright head at the O
  { const hx = mw * 0.3, hy = my - sz * 0.62, tx = -mw * 0.75, ty = my - sz * 0.95;
    const cg = g.createLinearGradient(tx, ty, hx, hy); cg.addColorStop(0, 'rgba(126,246,255,0)'); cg.addColorStop(0.6, 'rgba(185,140,255,.7)'); cg.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = cg; g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy - sz * 0.13); g.arc(hx, hy, sz * 0.13, -Math.PI / 2, Math.PI / 2); g.lineTo(tx, ty); g.fill();
    g.save(); g.shadowColor = '#fff'; g.shadowBlur = sz * 0.3; g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, hy, sz * 0.1, 0, 7); g.fill(); g.restore(); twinkle(g, hx, hy, sz * 0.32, '#fff'); }
  // SURF on the curl of a wave
  { g.font = `400 ${s2}px ${FDL}`; const sw2 = g.measureText('SURF').width, x0 = -sw2 * 0.62 - sz * 0.3, x1 = sw2 * 0.62 + sz * 0.3;
    // the curl: a band of light under the letters that rises to the right and breaks over in a hook
    g.save(); g.lineCap = 'round';
    const curl = () => { g.beginPath(); g.moveTo(x0, sy + s2 * 0.5); g.bezierCurveTo(x0 + sw2 * 0.5, sy + s2 * 0.62, x1 - sz * 0.2, sy + s2 * 0.4, x1, sy - s2 * 0.2); g.bezierCurveTo(x1 + sz * 0.12, sy - s2 * 0.62, x1 - sz * 0.5, sy - s2 * 0.72, x1 - sz * 0.42, sy - s2 * 0.3); };
    curl(); g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.stroke();
    curl(); { const wg = g.createLinearGradient(x0, 0, x1, 0); wg.addColorStop(0, '#2a7ad8'); wg.addColorStop(0.6, CYAN); wg.addColorStop(1, '#e8fcff'); g.strokeStyle = wg; } g.lineWidth = sz * 0.18; g.stroke();
    curl(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = sz * 0.04; g.stroke();
    const r = rnd(4); g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { const a = r() * Math.PI, d = sz * (0.2 + r() * 0.3); g.beginPath(); g.arc(x1 - sz * 0.2 + Math.cos(a) * d, sy - s2 * 0.6 - Math.sin(a) * d * 0.7, sz * (0.02 + r() * 0.03), 0, 7); g.fill(); }
    g.restore();
    g.save(); g.translate(-sz * 0.08, sy); g.transform(1, 0, -0.2, 1, 0, 0); g.font = `400 ${s2}px ${FDL}`;
    g.strokeStyle = INK; g.lineWidth = s2 * 0.32; g.strokeText('SURF', 0, 0);
    g.strokeStyle = '#fff'; g.lineWidth = s2 * 0.14; g.strokeText('SURF', 0, 0);
    { const gr = g.createLinearGradient(0, -s2 / 2, 0, s2 / 2); gr.addColorStop(0, '#e8fcff'); gr.addColorStop(0.4, '#7ef6ff'); gr.addColorStop(0.75, '#2ec4e6'); gr.addColorStop(1, '#2a6ad0'); g.fillStyle = gr; g.fillText('SURF', 0, 0); }
    g.restore(); }
  // METEOR: slanted, a dark drop shadow, white rim, pink-to-gold fill, a shine across the top
  g.save(); g.translate(0, my); g.transform(1, 0, -0.2, 1, 0, 0); g.font = `400 ${sz}px ${FDL}`;
  g.save(); g.translate(sz * 0.06, sz * 0.1); g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.strokeText('METEOR', 0, 0); g.fillStyle = INK; g.fillText('METEOR', 0, 0); g.restore();
  g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.strokeText('METEOR', 0, 0);
  g.strokeStyle = '#fff'; g.lineWidth = sz * 0.14; g.strokeText('METEOR', 0, 0);
  { const gr = g.createLinearGradient(0, -sz / 2, 0, sz / 2); gr.addColorStop(0, '#fff2a8'); gr.addColorStop(0.3, GOLD); gr.addColorStop(0.58, '#ff7a6a'); gr.addColorStop(1, PINK); g.fillStyle = gr; g.fillText('METEOR', 0, 0); }
  g.save(); g.beginPath(); g.rect(-mw, -sz * 0.5, mw * 2, sz * 0.2); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText('METEOR', 0, 0); g.restore();
  g.restore();
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  space(g, 0, 0, w, h, 11); frame(g, w, h);
  wave(g, 20, w - 20, x => 250 - Math.sin(x / w * Math.PI) * 40, 120, { seed: 3, lines: 16, spray: 18 });
  logo(g, w / 2, 130, iw - 24, 74);
  text(g, T('tag'), w / 2, 262, 30, { font: FD, weight: 400, color: '#fff', stroke: INK, sw: 9, max: iw - 20 });
  let y = 300;
  // how to play
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('how'), m + 18, y, iw - 36, PINK, '#b98cff'); y += 84;
    const step = (n, s, col, art) => {
      const th = para(g, s, 0, 0, iw - 108, 25, { measure: true }), bh = Math.max(art ? art.h : 0, th);
      num(g, n, m + 44, y + 22, col);
      para(g, s, m + 78, y + 4, iw - 108, 25, { align: 'left', lh: 1.25 });
      y += th + 10; if (art) { art.draw(y); y += art.h; } y += 18; void bh;
    };
    step(1, T('s1'), PINK, { h: 120, draw: yy => { const cx = w / 2 - 10, cy = yy + 60; g.save(); g.setLineDash([4, 10]); g.strokeStyle = 'rgba(122,90,208,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(m + 30, cy + 16); g.lineTo(w - m - 30, cy + 16); g.stroke(); g.restore();
      pic(g, 'hoop', cx + 96, cy, 84, { alpha: 0.75 }); pic(g, 'nova', cx - 10, cy + 2, 110); pic(g, 'hoop', cx - 4, cy, 116);
      // the near half of the hoop over her
      g.save(); g.beginPath(); g.rect(cx - 4, cy - 70, 80, 140); g.clip(); pic(g, 'hoop', cx - 4, cy, 116); g.restore();
      text(g, '+TIME', cx + 158, cy - 34, 26, { font: FDL, weight: 400, color: GOLD, stroke: INK, sw: 7, max: 110 }); } });
    step(2, T('s2'), '#b98cff', { h: 196, draw: yy => {
      // a half-pipe in cross-section, Nova riding up its wall, a dotted arc over the lip
      const cx = w / 2 - 20, r = 86, cy2 = yy + 88; g.save(); g.lineCap = 'round';
      g.strokeStyle = INK; g.lineWidth = 16; g.beginPath(); g.arc(cx, cy2, r, 0.15, Math.PI - 0.15); g.stroke();
      const hg = g.createLinearGradient(cx - r, 0, cx + r, 0); hg.addColorStop(0, CYAN); hg.addColorStop(1, PINK); g.strokeStyle = hg; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy2, r, 0.15, Math.PI - 0.15); g.stroke();
      g.setLineDash([6, 8]); g.strokeStyle = '#7a5ad0'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + r * Math.cos(0.15), cy2 + r * Math.sin(0.15) - 6); g.quadraticCurveTo(cx + r + 40, cy2 - 70, cx + r + 70, cy2 - 6); g.stroke(); g.setLineDash([]);
      g.restore(); { const th = 0.55, rr2 = r - 30; pic(g, 'nova', cx + Math.cos(th) * rr2, cy2 + Math.sin(th) * rr2, 72, { rot: th - Math.PI / 2 + 0.1 }); } pic(g, 'grab', cx + r + 40, cy2 - 58, 66, { rot: 0.35 });
      g.fillStyle = '#7a5ad0'; for (const [ax, ay, ro] of [[cx - 40, cy2 + r + 4, 0], [cx + 30, cy2 + r + 2, -0.3]]) { g.save(); g.translate(ax, ay); g.rotate(ro); g.beginPath(); g.moveTo(14, 0); g.lineTo(-4, -9); g.lineTo(-4, 9); g.fill(); g.restore(); }
    } });
    step(3, T('s3'), CYAN, null);
    return y + 6;
  });
  // controls
  y += 20;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('ctl'), m + 18, y, iw - 36, '#2a7ad8', CYAN); y += 82;
    const lx = m + 108, ax = m + iw - 162, bx = m + iw - 62;
    pic(g, 'lever', lx, y + 62, 126);
    pic(g, 'btnA', ax, y + 66, 62); text(g, 'A', ax, y + 60, 30, { font: FDL, weight: 400, color: INK });
    pic(g, 'btnB', bx, y + 66, 62); text(g, 'B', bx, y + 60, 30, { font: FDL, weight: 400, color: '#fff' });
    text(g, T('grab'), ax, y + 120, 25, { max: 100 }); text(g, T('boost'), bx, y + 120, 25, { max: 100 });
    y += 154;
    { const mw = ax - 66 - (m + 22), mh = para(g, T('mv'), 0, 0, mw, 23, { measure: true }); para(g, T('mv'), m + 22 + mw / 2, y - 26, mw, 23, { lh: 1.2 }); y += Math.max(0, mh - 24) + 16; }
    const tw = iw - 176, th = para(g, T('tip'), 0, 0, tw, 24, { measure: true }), nh = Math.max(150, th + 36);
    const bg = g.createLinearGradient(m + 18, 0, w - m - 18, 0); bg.addColorStop(0, '#ffe6f4'); bg.addColorStop(1, '#e2fbff'); g.fillStyle = bg; rr(g, m + 18, y, iw - 36, nh, 16); g.fill();
    pic(g, 'shardY', m + 58, y + nh / 2 - 26, 40, { rot: -0.2 }); pic(g, 'shardC', m + 96, y + nh / 2 - 36, 34, { rot: 0.25 }); pic(g, 'shardP', m + 80, y + nh / 2 + 4, 30);
    pic(g, 'rock', m + 76, y + nh / 2 + 44, 46, { rot: 0.3 });
    para(g, T('tip'), m + 146, y + nh / 2 - th / 2, tw, 24, { align: 'left', lh: 1.25, color: '#3a1a6a' });
    return y + nh + 22;
  });
  // the foot of the card: Nova riding the curl with Tsubu (in whatever room is left above the price plate)
  { const top = y + 10, bot = h - 132, room = bot - top;
    if (room > 120) { wave(g, 24, w - 24, x => bot - room * 0.28 - Math.sin(x / w * Math.PI) * room * 0.12, room * 0.5, { seed: 13, lines: 16, spray: 24 });
      const nh = Math.min(260, room * 0.9); pic(g, 'nova', w / 2 - 10, bot - room * 0.28 - nh * 0.42, nh, { rot: -0.08, shadow: 'rgba(0,0,0,.4)' }); pic(g, 'tsubu', w / 2 + nh * 0.62, bot - room * 0.28 - nh * 0.78, Math.min(70, nh * 0.3), { rot: 0.2 }); } }
  // the price plate
  y = Math.max(y + 24, h - 120);
  { const pg = g.createLinearGradient(m + 30, 0, w - m - 30, 0); pg.addColorStop(0, GOLD); pg.addColorStop(1, '#ffb347'); g.fillStyle = INK; rr(g, m + 27, y - 3, iw - 54, 64, 32); g.fill(); g.fillStyle = pg; rr(g, m + 30, y, iw - 60, 58, 29); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 82, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
  if (y + 100 > h) console.warn('meteor cab: the how-to card runs over', CAB.lang);
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  space(g, 0, 0, w, h, 29); frame(g, w, h);
  text(g, T('cast'), w / 2, 84, 50, { font: FD, weight: 400, color: '#fff', stroke: PINK, sw: 12, max: iw - 10, glow: 'rgba(255,77,157,.6)' });
  // Nova grabbing over the curl of the wave, Tsubu beside her, the comet tail sweeping the card
  wave(g, 20, w - 20, x => 410 + Math.sin(x / w * 3.4) * 30, 120, { seed: 9, lines: 18 });
  const rg = g.createRadialGradient(w / 2, 280, 20, w / 2, 280, 230); rg.addColorStop(0, 'rgba(255,140,220,.4)'); rg.addColorStop(1, 'rgba(255,140,220,0)'); g.fillStyle = rg; g.fillRect(0, 110, w, 400);
  pic(g, 'grab', w / 2 - 30, 290, 300, { rot: 0.12, shadow: 'rgba(0,0,0,.45)' }); pic(g, 'tsubuW', w / 2 + 170, 200, 82, { rot: 0.2 });
  let y = 470;
  for (const [n, l, c] of [[T('nova'), T('novaL'), '#ff8ac8'], [T('tsubu'), T('tsubuL'), GOLD]]) { const th = para(g, l, 0, 0, iw - 164, 21, { measure: true }), bh = Math.max(50, th + 20); g.fillStyle = 'rgba(10,6,40,.85)'; rr(g, m + 10, y, iw - 20, bh, 25); g.fill(); g.strokeStyle = c; g.lineWidth = 2; rr(g, m + 10, y, iw - 20, bh, 25); g.stroke(); text(g, n, m + 70, y + bh / 2, 28, { color: c, max: 100 }); para(g, l, m + 130, y + 10, iw - 164, 21, { align: 'left', color: '#fff' }); y += bh + 10; }
  // the space folk
  y += 8; y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('yk'), m + 18, y, iw - 36, '#7a4ae0', '#b98cff'); y += 80;
    const row = (k, ph, name, l, col, flip) => {
      const px = flip ? w - m - 82 : m + 82, tx = flip ? m + 30 : m + 156, tw = iw - 186;
      pic(g, k, px, y + 54, ph);
      const lh = para(g, l, 0, 0, tw, 22, { measure: true });
      text(g, name, tx + (CAB.lang === 'ar' ? tw : 0), y + 54 - lh / 2 - 18, 30, { align: CAB.lang === 'ar' ? 'right' : 'left', color: col, max: tw });
      para(g, l, tx, y + 54 - lh / 2 + 4, tw, 22, { align: 'left', color: '#4a3a6a' });
      y += 118;
    };
    row('jelly', 110, T('nJ'), T('jL'), '#8a4ae0');
    row('rock', 92, T('nR'), T('rL'), '#a8582a', true);
    return y + 6;
  });
  // the score table
  y += 18; y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('sc'), m + 18, y, iw - 36, '#ff8a3a', PINK); y += 96;
    const row = (k, ih, label, pts, rot) => { pic(g, k, m + 62, y, ih, { rot }); g.font = `400 28px ${FDL}`; const lw = w - m - 28 - g.measureText(pts).width - 14 - (m + 108); text(g, label, m + 108, y, 25, { align: 'left', max: lw }); text(g, pts, w - m - 28, y, 28, { font: FDL, weight: 400, align: 'right', color: '#d81b72' }); y += ih + 16; };
    row('shardC', 48, T('shard'), '50'); row('hoop', 52, T('hoop'), '500');
    g.fillStyle = '#e2fbff'; rr(g, m + 18, y - 34, iw - 36, 138, 22); g.fill();
    row('rock', 44, T('nR'), '300', 0.3); row('jelly', 50, T('nJ'), '400'); text(g, '★ ' + T('smash'), w / 2, y - 18, 21, { color: '#1a6a9a', max: iw - 60 }); y += 18;
    y += 4; g.fillStyle = '#efe4ff'; const th = para(g, T('trickL'), 0, 0, iw - 70, 21, { measure: true }); rr(g, m + 18, y - 10, iw - 36, th + 66, 22); g.fill();
    text(g, T('trick'), w / 2, y + 16, 28, { font: FD, weight: 400, color: '#6a3ad0', max: iw - 64 });
    para(g, T('trickL'), w / 2, y + 38, iw - 70, 21, { color: '#3a1a6a' }); y += th + 72;
    para(g, T('perf'), w / 2, y, iw - 50, 22, { color: '#b0205a' }); y += para(g, T('perf'), 0, 0, iw - 50, 22, { measure: true }) + 8;
    para(g, T('time'), w / 2, y, iw - 50, 21, { color: '#5a4a7a' }); y += para(g, T('time'), 0, 0, iw - 50, 21, { measure: true }) + 20;
    return y;
  });
  // the boss at the foot, spread over what is left of the card
  y += 14; const av = h - 40 - y;
  const kg = g.createRadialGradient(w / 2, y + av * 0.55, 10, w / 2, y + av * 0.55, av * 0.75); kg.addColorStop(0, 'rgba(192,90,255,.55)'); kg.addColorStop(1, 'rgba(192,90,255,0)'); g.fillStyle = kg; g.fillRect(14, y, w - 28, h - y - 20);
  text(g, T('boss'), w / 2, y + 24, 34, { font: FD, weight: 400, color: '#fff', stroke: INK, sw: 9, max: iw });
  const bh = Math.max(120, Math.min(300, av - 170));
  pic(g, 'glutton', w / 2, y + 50 + bh / 2, bh, { shadow: 'rgba(0,0,0,.5)' });
  for (const [dx, dy, k] of [[-0.36, 0.25, 30], [0.38, 0.1, 24], [0.42, 0.6, 20], [-0.4, 0.7, 26]]) pic(g, 'wish', w / 2 + dx * iw, y + 50 + bh * dy, k, { rot: dx });
  let yy = y + 64 + bh;
  text(g, 'DON GLUTTON', w / 2, yy, 30, { font: FDL, weight: 400, color: '#ffcf3a', stroke: INK, sw: 7, max: iw - 20 });
  para(g, T('glutL'), w / 2, yy + 22, iw - 40, 20, { color: '#f0e4ff' });
  if (av < 150 + 140) console.warn('meteor cab: the cast card runs over', CAB.lang, Math.round(290 - av));
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  space(g, 0, 0, w, h, 3, { stars: Math.round(w * h / 500) });
  // planets far off, the wave of light sweeping across, Nova riding its curl on the left, the boss lurking on the right
  pic(g, 'planetO', w * 0.08, h * 0.24, h * 0.34, { rot: -0.2, alpha: 0.9 }); pic(g, 'planetB', w * 0.9, h * 0.2, h * 0.26, { rot: 0.3, alpha: 0.85 });
  wave(g, 0, w, x => h * (0.78 - 0.18 * Math.sin(x / w * Math.PI)), h * 0.55, { seed: 7, lines: 40, spray: 60 });
  pic(g, 'glutton', w * 0.87, h * 0.62, h * 0.56, { rot: -0.12, shadow: 'rgba(0,0,0,.5)' });
  for (const [x, y, s] of [[0.78, 0.3, 0.12], [0.74, 0.62, 0.09], [0.96, 0.44, 0.1]]) pic(g, 'wish', w * x, h * y, h * s, { rot: x });
  pic(g, 'nova', w * 0.15, h * 0.52, h * 0.78, { rot: -0.12, shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'tsubu', w * 0.27, h * 0.24, h * 0.18, { rot: 0.2 });
  pic(g, 'jelly', w * 0.7, h * 0.32, h * 0.2, { rot: 0.15, alpha: 0.95 }); pic(g, 'rock', w * 0.33, h * 0.82, h * 0.16, { rot: 0.4 });
  logo(g, w / 2, h * 0.5, w * 0.42, h * 0.34);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (the front on the right; the upper right is cut away for the screen): the meteor wave pours
// down the whole side as a great curl of light out of a nebula at the top; Nova carves down its face with Tsubu, the
// space folk drift past, and Don Glutton's whirlpool mouth waits at the foot, swallowing the wishing stars
function side(g, w, h, s, safe) {
  const K = window.BBArt; if (!K) return;
  space(g, 0, 0, w, h, 21, { top: '#05021a', mid: '#160c48', bot: '#2a0c50', stars: Math.round(w * h / 1400) });
  // a ringed planet and the moon at the top
  pic(g, 'planetO', w * 0.24, h * 0.07, w * 0.3, { rot: -0.25 }); pic(g, 'planetB', w * 0.82, h * 0.15, w * 0.18, { rot: 0.3, alpha: 0.85 });
  // the wave: a broad band of light snaking down from the upper left to the foot
  const cxAt = y => w * (0.5 + 0.22 * Math.sin(y / h * 5.2 + 0.6)), wd = y => w * (0.2 + 0.16 * y / h);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) { g.beginPath(); for (let y = h * 0.16; y <= h + 10; y += 10) g.lineTo(cxAt(y) - wd(y) * (1 - k * 0.3), y); for (let y = h + 10; y >= h * 0.16; y -= 10) g.lineTo(cxAt(y) + wd(y) * (1 - k * 0.3), y); g.closePath(); g.fillStyle = ['rgba(120,60,255,.22)', 'rgba(255,80,200,.2)', 'rgba(126,246,255,.25)'][k]; g.fill(); }
  const r = K.rnd(8); for (let i = 0; i < 160; i++) { const y = h * 0.16 + r() * h * 0.84, d = (r() - 0.5) * 2, l = h * (0.02 + r() * 0.06); g.strokeStyle = `rgba(${r() < 0.5 ? '126,246,255' : '255,180,240'},${0.25 + r() * 0.5})`; g.lineWidth = 1 + r() * 3; g.beginPath(); for (let yy = y; yy < y + l; yy += 6) { const x = cxAt(yy) + d * wd(yy) * 0.9; yy === y ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
  g.restore();
  // the crest lines down both edges of the band
  g.save(); g.shadowColor = PINK; g.shadowBlur = w * 0.02; g.strokeStyle = '#fff'; g.lineWidth = w * 0.006; for (const sg of [-1, 1]) { g.beginPath(); for (let y = h * 0.16; y <= h; y += 10) g.lineTo(cxAt(y) + sg * wd(y), y); g.stroke(); } g.restore();
  // the wave's head at the top: a white burst out of the nebula
  K.glow(g, cxAt(h * 0.16), h * 0.16, w * 0.4, 'rgba(255,200,255,.8)', 0.9);
  // Nova carving down the face, Tsubu, the folk
  pic(g, 'nova', cxAt(h * 0.3), h * 0.3, w * 0.5, { rot: -0.3, shadow: 'rgba(0,0,0,.45)' });
  pic(g, 'tsubuW', cxAt(h * 0.3) + w * 0.26, h * 0.22, w * 0.13, { rot: 0.25 });
  pic(g, 'jelly', w * 0.16, h * 0.42, w * 0.16, { rot: -0.15 }); pic(g, 'jelly', w * 0.86, h * 0.72, w * 0.12, { rot: 0.2, alpha: 0.9 });
  pic(g, 'rock', w * 0.86, h * 0.47, w * 0.13, { rot: 0.4 }); pic(g, 'rock', w * 0.14, h * 0.7, w * 0.1, { rot: -0.6 });
  for (const [x, y, k] of [[0.3, 0.6, 0.06], [0.7, 0.58, 0.05], [0.4, 0.78, 0.05], [0.62, 0.8, 0.07], [0.5, 0.68, 0.045]]) pic(g, 'wish', w * x, h * y, w * k, { rot: x * 3 });
  for (const [x, y, k, c] of [[0.24, 0.5, 0.05, 'shardY'], [0.76, 0.48, 0.045, 'shardC'], [0.58, 0.44, 0.04, 'shardP']]) pic(g, c, w * x, h * y, w * k, { rot: x });
  // the title, inside what the cabinet shows of the side
  const ly = h * 0.53, F = K.fit(safe, w, ly - w * 0.16, ly + w * 0.2);
  K.glow(g, F.cx, ly, F.w * 0.7, 'rgba(10,0,40,.7)', 0.9);
  logo(g, F.cx, ly, Math.min(w * 0.9, F.w * 0.92), w * 0.15);
  // Don Glutton's whirlpool at the foot
  { const mx = cxAt(h * 0.9), my = h * 0.91; g.save(); g.lineCap = 'round'; for (let k = 0; k < 6; k++) { g.strokeStyle = k % 2 ? 'rgba(255,140,240,.55)' : 'rgba(126,246,255,.45)'; g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 9; a += 0.1) { const rr2 = w * 0.04 + a * w * 0.03, x = mx + Math.cos(a + k * 1.05) * rr2, y = my + Math.sin(a + k * 1.05) * rr2 * 0.45; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.restore();
    pic(g, 'gluttonH', mx, my - h * 0.02, w * 0.4, { shadow: 'rgba(0,0,30,.6)' }); }
  K.vignette(g, w, h, 0.35);
  K.grain(g, w, h, 5000, 0.04, 7);
}
function panel(g, w, h, L) {
  space(g, 0, 0, w, h, 17, { neb: 4 });
  wave(g, 0, w, x => h * (0.86 - 0.1 * Math.sin(x / w * Math.PI * 1.5)), h * 0.3, { seed: 2, lines: 30, spray: 40 });
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(126,246,255,.45)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(0, -110); g.lineTo(10, -94); g.lineTo(-10, -94); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 132, 28, { color: '#fff', max: 360 });
  const lab = (xy, s2, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.save(); g.shadowColor = col; g.shadowBlur = 16; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); g.restore(); text(g, s2, x, y + dy, 30, { color: col, max: 200 }); };
  lab(L.a, 'A  ' + T('grab'), '#ffd23f'); lab(L.b, 'B  ' + T('boost'), '#5fd6ff');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.5, h * 0.62, w * 0.22, 64);
  pic(g, 'tsubu', w * 0.93, h * 0.3, 90, { rot: 0.2 });
}

window.METEOR_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,   // the front under the control panel prints this
  card(g, w, h, s) { (s === 'L' ? cardHow : cardCast)(g, w, h); },
  panel,
});
})();
