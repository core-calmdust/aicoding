/* DEMOLITION DROP — the cabinet's printed parts: the marquee, the two instruction cards beside the (portrait) screen,
   the side art and the control panel overlay. Illustrated (art.js), set in print fonts, in the player's language.
   app.js hands these to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the
   language changes. claude/bitbox-wreck-spec.md §8. */
(function () {
'use strict';
const A = window.WRECK_ART, M = window.MOCHI_ART || {};
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { how: 'あそびかた', s1: 'ジャンプ中にもう一度ジャンプで POUND！床をぶち抜いて下の階へ', s2: '落ちながら手下を潰すと勢いが増えて、次の床も続けて割れる', s3: '住人を助けながら地上の出口へ。上から崩落が迫る！', ctl: 'そうさ', mv: 'いどう', jp: 'ジャンプ', hm: 'ハンマー', pd: '空中で ↓ か A ＝ POUND', fl: '床の種類', fC: 'コンクリート：割れる', fX: 'ひび：乗ると崩れる', fG: 'ガラス：乗ると割れる', fS: '鉄骨：MEGA でだけ割れる', fR: '鉄筋：2回で割れる', mega: 'ゲージ満タンで MEGA POUND！', cast: 'キャラクター', kr: 'ミスター・クラッシュ', krL: '人が残ったままのビルを爆破する悪徳デベロッパー', crew: 'クラッシュ組', nB: 'ゴロツキ', nR: 'ネズミ', nW: '溶接工', nT: 'ブリキロボ', nD: 'ミニドーザー', dzL: '踏めない！\nハンマーで\n向きを変えろ', ten: '住人', tenL: 'さわって助けよう。全員で PERFECT', sc: '得点表', fN: 'FLOOR ×N', chain: '続けて潰す', sv: '住人', bm: '爆弾の信管', ext: '30000点・80000点、以後80000点ごとに1UP', boss: 'ボス', play: '1プレイ', tag: '崩れる前に、ぶち抜け！' , it: 'アイテム', itL: '木箱はハンマーで割れる。中から出てくる', iH: 'ヘルメット：1回だけ守る', iJ: 'ジャッキ：崩落を5秒止める', iC: 'お金：200〜1000点' },
  en: { how: 'HOW TO PLAY', s1: 'Jump, then jump again in the air to POUND through the floor!', s2: 'Crush the crew on the way down and you smash the next floor too', s3: 'Save the tenants and make the street exit. The collapse is right behind you!', ctl: 'CONTROLS', mv: 'Move', jp: 'Jump', hm: 'Hammer', pd: '↓ or A in the air = POUND', fl: 'FLOORS', fC: 'Concrete: breaks', fX: 'Cracked: crumbles under you', fG: 'Glass: shatters when you land', fS: 'Steel: only MEGA breaks it', fR: 'Rebar: two POUNDs', mega: 'Gauge full: MEGA POUND!', cast: 'CHARACTERS', kr: 'Mr. Krush', krL: 'The crooked developer who blows up towers with people still inside', crew: 'THE KRUSH CREW', nB: 'Brick', nR: 'Ratty', nW: 'Sparky', nT: 'Tinbot', nD: 'Dozy', dzL: 'Can’t stomp it! Turn it with the hammer', ten: 'TENANTS', tenL: 'Touch them to save them. Save all for PERFECT', sc: 'SCORE', fN: 'FLOOR ×N', chain: 'Crush chain', sv: 'Tenant', bm: 'Bomb defused', ext: 'Extra life at 30000, 80000, then every 80000', boss: 'BOSSES', play: '1 PLAY', tag: 'Drop through it before it drops on you!' , it: 'ITEMS', itL: 'Smash crates with the hammer to open them', iH: 'Hardhat: takes one hit', iJ: 'Jack: holds the collapse for 5 s', iC: 'Cash: 200–1000 points' },
  zh: { how: '玩法', s1: '跳跃中再跳一次即 POUND！砸穿地板落到下一层', s2: '下落时压扁手下，气势增加，连下一层地板也一起砸穿', s3: '一边救出住户一边奔向地面出口。上方的坍塌正在逼近！', ctl: '操作', mv: '移动', jp: '跳跃', hm: '大锤', pd: '空中按 ↓ 或 A ＝ POUND', fl: '地板种类', fC: '混凝土：能砸穿', fX: '裂缝：踩上去会塌', fG: '玻璃：落上去就碎', fS: '钢梁：只有 MEGA 能砸穿', fR: '钢筋：砸两次才穿', mega: '槽满时 MEGA POUND！', cast: '角色', kr: '克拉什先生', krL: '连人带楼一起爆破的黑心开发商', crew: '克拉什帮', nB: '打手', nR: '老鼠', nW: '焊工', nT: '铁皮机器人', nD: '迷你推土机', dzL: '踩不扁！用大锤让它掉头', ten: '住户', tenL: '碰到就能救出。全员救出为 PERFECT', sc: '得分表', fN: 'FLOOR ×N', chain: '连续压扁', sv: '住户', bm: '拆除炸弹', ext: '30000分、80000分，之后每80000分奖命', boss: '首领', play: '1局', tag: '在它塌下来之前，砸穿它！' , it: '道具', itL: '用大锤砸开木箱，里面会有东西', iH: '安全帽：挡一次伤害', iJ: '千斤顶：坍塌停止5秒', iC: '现金：200〜1000分' },
  'zh-TW': { how: '玩法', s1: '跳躍中再跳一次即 POUND！砸穿地板落到下一層', s2: '下落時壓扁手下，氣勢增加，連下一層地板也一起砸穿', s3: '一邊救出住戶一邊奔向地面出口。上方的崩塌正在逼近！', ctl: '操作', mv: '移動', jp: '跳躍', hm: '大鎚', pd: '空中按 ↓ 或 A ＝ POUND', fl: '地板種類', fC: '混凝土：能砸穿', fX: '裂縫：踩上去會塌', fG: '玻璃：落上去就碎', fS: '鋼樑：只有 MEGA 能砸穿', fR: '鋼筋：砸兩次才穿', mega: '槽滿時 MEGA POUND！', cast: '角色', kr: '克拉什先生', krL: '連人帶樓一起爆破的黑心建商', crew: '克拉什幫', nB: '打手', nR: '老鼠', nW: '焊工', nT: '鐵皮機器人', nD: '迷你推土機', dzL: '踩不扁！用大鎚讓它掉頭', ten: '住戶', tenL: '碰到就能救出。全員救出為 PERFECT', sc: '得分表', fN: 'FLOOR ×N', chain: '連續壓扁', sv: '住戶', bm: '拆除炸彈', ext: '30000分、80000分，之後每80000分獎命', boss: '頭目', play: '1局', tag: '在它塌下來之前，砸穿它！' , it: '道具', itL: '用大鎚砸開木箱，裡面會有東西', iH: '安全帽：擋一次傷害', iJ: '千斤頂：崩塌停止5秒', iC: '現金：200〜1000分' },
  ko: { how: '플레이 방법', s1: '점프 중에 한 번 더 점프하면 POUND! 바닥을 뚫고 아래층으로', s2: '떨어지면서 졸개를 짓누르면 기세가 붙어 다음 바닥도 연달아 뚫린다', s3: '주민을 구하며 지상 출구로. 위에서 붕괴가 다가온다!', ctl: '조작', mv: '이동', jp: '점프', hm: '해머', pd: '공중에서 ↓ 또는 A ＝ POUND', fl: '바닥 종류', fC: '콘크리트: 뚫린다', fX: '금 간 바닥: 올라서면 무너진다', fG: '유리: 내려서면 깨진다', fS: '철골: MEGA 로만 뚫린다', fR: '철근: 두 번에 뚫린다', mega: '게이지가 차면 MEGA POUND!', cast: '캐릭터', kr: '미스터 크러시', krL: '사람이 남은 빌딩을 폭파하는 악덕 개발업자', crew: '크러시 패거리', nB: '깡패', nR: '쥐', nW: '용접공', nT: '깡통 로봇', nD: '미니 불도저', dzL: '밟을 수 없다! 해머로 방향을 바꿔라', ten: '주민', tenL: '닿으면 구출. 전원 구출로 PERFECT', sc: '점수표', fN: 'FLOOR ×N', chain: '연속으로 짓누르기', sv: '주민', bm: '폭탄 해체', ext: '30000점・80000점, 이후 80000점마다 1UP', boss: '보스', play: '1플레이', tag: '무너지기 전에 뚫고 내려가라!' , it: '아이템', itL: '나무 상자는 해머로 깨면 무언가 나온다', iH: '안전모: 한 번 막아 준다', iJ: '잭: 붕괴를 5초 멈춘다', iC: '돈: 200〜1000점' },
  es: { how: 'CÓMO JUGAR', s1: '¡Salta y vuelve a saltar en el aire para un POUND que atraviesa el suelo!', s2: 'Aplasta a la banda al caer y romperás también el piso siguiente', s3: 'Rescata a los inquilinos y llega a la salida. ¡El derrumbe te pisa los talones!', ctl: 'CONTROLES', mv: 'Mover', jp: 'Saltar', hm: 'Mazo', pd: '↓ o A en el aire = POUND', fl: 'SUELOS', fC: 'Hormigón: se rompe', fX: 'Agrietado: se hunde bajo tus pies', fG: 'Cristal: estalla al caer', fS: 'Acero: solo lo rompe MEGA', fR: 'Ferralla: dos POUND', mega: 'Medidor lleno: ¡MEGA POUND!', cast: 'PERSONAJES', kr: 'Mr. Krush', krL: 'El promotor sin escrúpulos que vuela torres con gente dentro', crew: 'LA BANDA KRUSH', nB: 'Brick', nR: 'Ratty', nW: 'Sparky', nT: 'Tinbot', nD: 'Dozy', dzL: '¡No se puede pisar! Gíralo con el mazo', ten: 'INQUILINOS', tenL: 'Tócalos para rescatarlos. Todos: PERFECT', sc: 'PUNTOS', fN: 'FLOOR ×N', chain: 'Aplastar en cadena', sv: 'Inquilino', bm: 'Bomba desactivada', ext: 'Vida extra a 30000, 80000 y luego cada 80000', boss: 'JEFES', play: '1 PARTIDA', tag: '¡Atraviésala antes de que se te caiga encima!' , it: 'OBJETOS', itL: 'Rompe las cajas con el mazo para abrirlas', iH: 'Casco: aguanta un golpe', iJ: 'Gato: frena el derrumbe 5 s', iC: 'Dinero: 200–1000 puntos' },
  fr: { how: 'COMMENT JOUER', s1: 'Saute, puis ressaute en l’air : POUND à travers le sol !', s2: 'Écrase la bande en tombant et tu défonces aussi l’étage suivant', s3: 'Sauve les habitants et rejoins la sortie. L’effondrement est juste derrière !', ctl: 'COMMANDES', mv: 'Bouger', jp: 'Sauter', hm: 'Masse', pd: '↓ ou A en l’air = POUND', fl: 'SOLS', fC: 'Béton : se casse', fX: 'Fissuré : s’effondre sous toi', fG: 'Verre : éclate à l’atterrissage', fS: 'Acier : seul MEGA le casse', fR: 'Ferraillage : deux POUND', mega: 'Jauge pleine : MEGA POUND !', cast: 'PERSONNAGES', kr: 'Mr. Krush', krL: 'Le promoteur véreux qui fait sauter des tours encore habitées', crew: 'LA BANDE KRUSH', nB: 'Brick', nR: 'Ratty', nW: 'Sparky', nT: 'Tinbot', nD: 'Dozy', dzL: 'Impossible à écraser ! Retourne-le à la masse', ten: 'HABITANTS', tenL: 'Touche-les pour les sauver. Tous : PERFECT', sc: 'POINTS', fN: 'FLOOR ×N', chain: 'Écrasés à la suite', sv: 'Habitant', bm: 'Bombe désamorcée', ext: 'Vie en plus à 30000, 80000, puis tous les 80000', boss: 'BOSS', play: '1 PARTIE', tag: 'Traverse-la avant qu’elle ne te tombe dessus !' , it: 'OBJETS', itL: 'Casse les caisses à la masse pour les ouvrir', iH: 'Casque : encaisse un coup', iJ: 'Cric : retient l’effondrement 5 s', iC: 'Argent : 200–1000 points' },
  pt: { how: 'COMO JOGAR', s1: 'Pule e pule de novo no ar para um POUND que atravessa o piso!', s2: 'Esmague a gangue na queda e você quebra o andar seguinte também', s3: 'Salve os moradores e chegue à saída. O desabamento vem logo atrás!', ctl: 'CONTROLES', mv: 'Mover', jp: 'Pular', hm: 'Marreta', pd: '↓ ou A no ar = POUND', fl: 'PISOS', fC: 'Concreto: quebra', fX: 'Rachado: desaba sob você', fG: 'Vidro: estoura ao pousar', fS: 'Aço: só o MEGA quebra', fR: 'Vergalhão: dois POUNDs', mega: 'Medidor cheio: MEGA POUND!', cast: 'PERSONAGENS', kr: 'Mr. Krush', krL: 'O incorporador trapaceiro que implode prédios com gente dentro', crew: 'A GANGUE KRUSH', nB: 'Brick', nR: 'Ratty', nW: 'Sparky', nT: 'Tinbot', nD: 'Dozy', dzL: 'Não dá para pisar! Vire-o com a marreta', ten: 'MORADORES', tenL: 'Toque para salvar. Todos: PERFECT', sc: 'PONTOS', fN: 'FLOOR ×N', chain: 'Esmagar em sequência', sv: 'Morador', bm: 'Bomba desarmada', ext: 'Vida extra em 30000, 80000 e depois a cada 80000', boss: 'CHEFES', play: '1 JOGO', tag: 'Atravesse antes que ele caia em cima de você!' , it: 'ITENS', itL: 'Quebre as caixas com a marreta para abri-las', iH: 'Capacete: aguenta um golpe', iJ: 'Macaco: segura o desabamento 5 s', iC: 'Dinheiro: 200–1000 pontos' },
  de: { how: 'SPIELANLEITUNG', s1: 'Spring, dann in der Luft noch mal: POUND durch den Boden!', s2: 'Zerquetsch die Bande im Fallen und du durchschlägst auch das nächste Stockwerk', s3: 'Rette die Bewohner und erreich den Ausgang. Der Einsturz ist dir dicht auf den Fersen!', ctl: 'STEUERUNG', mv: 'Laufen', jp: 'Springen', hm: 'Hammer', pd: '↓ oder A in der Luft = POUND', fl: 'BÖDEN', fC: 'Beton: bricht', fX: 'Rissig: bröckelt unter dir weg', fG: 'Glas: zerspringt beim Landen', fS: 'Stahl: nur MEGA bricht ihn', fR: 'Bewehrung: zwei POUNDs', mega: 'Anzeige voll: MEGA POUND!', cast: 'FIGUREN', kr: 'Mr. Krush', krL: 'Der skrupellose Bauherr, der Türme samt Bewohnern sprengt', crew: 'DIE KRUSH-BANDE', nB: 'Brick', nR: 'Ratty', nW: 'Sparky', nT: 'Tinbot', nD: 'Dozy', dzL: 'Nicht zertretbar! Mit dem Hammer umdrehen', ten: 'BEWOHNER', tenL: 'Berühren rettet sie. Alle: PERFECT', sc: 'PUNKTE', fN: 'FLOOR ×N', chain: 'Zerquetscht in Folge', sv: 'Bewohner', bm: 'Bombe entschärft', ext: 'Extraleben bei 30000, 80000, dann alle 80000', boss: 'BOSSE', play: '1 SPIEL', tag: 'Durch damit, bevor es auf dich stürzt!' , it: 'ITEMS', itL: 'Kisten mit dem Hammer aufschlagen', iH: 'Helm: hält einen Treffer aus', iJ: 'Wagenheber: stoppt den Einsturz 5 s', iC: 'Geld: 200–1000 Punkte' },
  ru: { how: 'КАК ИГРАТЬ', s1: 'Прыжок и ещё прыжок в воздухе — POUND сквозь пол!', s2: 'Дави банду в падении — и пробьёшь заодно следующий этаж', s3: 'Спасай жильцов и беги к выходу. Обрушение прямо за спиной!', ctl: 'УПРАВЛЕНИЕ', mv: 'Ходьба', jp: 'Прыжок', hm: 'Кувалда', pd: '↓ или A в воздухе = POUND', fl: 'ПОЛЫ', fC: 'Бетон: ломается', fX: 'Трещины: осыпается под ногами', fG: 'Стекло: бьётся при посадке', fS: 'Сталь: берёт только MEGA', fR: 'Арматура: два POUND', mega: 'Шкала полна: MEGA POUND!', cast: 'ПЕРСОНАЖИ', kr: 'Мистер Краш', krL: 'Жулик-застройщик, взрывающий башни вместе с жильцами', crew: 'БАНДА КРАША', nB: 'Брик', nR: 'Крыс', nW: 'Сварщик', nT: 'Жестяной робот', nD: 'Мини-бульдозер', dzL: 'Не раздавить! Разверни кувалдой', ten: 'ЖИЛЬЦЫ', tenL: 'Коснись, чтобы спасти. Всех — PERFECT', sc: 'ОЧКИ', fN: 'FLOOR ×N', chain: 'Подряд раздавлено', sv: 'Жилец', bm: 'Бомба обезврежена', ext: 'Жизнь за 30000, 80000 и далее каждые 80000', boss: 'БОССЫ', play: '1 ИГРА', tag: 'Пробейся вниз, пока она не рухнула на тебя!' , it: 'ПРЕДМЕТЫ', itL: 'Разбивай ящики кувалдой — внутри добыча', iH: 'Каска: держит один удар', iJ: 'Домкрат: держит обрушение 5 с', iC: 'Деньги: 200–1000 очков' },
  tr: { how: 'NASIL OYNANIR', s1: 'Zıpla, havada bir daha zıpla: zemini delen POUND!', s2: 'Düşerken çeteyi ez, bir alt katı da yarıp geç', s3: 'Sakinleri kurtar, sokak çıkışına ulaş. Çöküş hemen arkanda!', ctl: 'KONTROLLER', mv: 'Hareket', jp: 'Zıpla', hm: 'Balyoz', pd: 'Havada ↓ ya da A = POUND', fl: 'ZEMİNLER', fC: 'Beton: kırılır', fX: 'Çatlak: üstünde ufalanır', fG: 'Cam: konunca kırılır', fS: 'Çelik: yalnız MEGA kırar', fR: 'İnşaat demiri: iki POUND', mega: 'Gösterge dolu: MEGA POUND!', cast: 'KARAKTERLER', kr: 'Bay Krush', krL: 'İçinde insan varken kuleleri havaya uçuran sahtekâr müteahhit', crew: 'KRUSH ÇETESİ', nB: 'Brick', nR: 'Ratty', nW: 'Sparky', nT: 'Tinbot', nD: 'Dozy', dzL: 'Ezilmez! Balyozla yönünü çevir', ten: 'SAKİNLER', tenL: 'Dokun ve kurtar. Hepsi: PERFECT', sc: 'PUANLAR', fN: 'FLOOR ×N', chain: 'Art arda ezme', sv: 'Sakin', bm: 'Bomba söküldü', ext: '30000, 80000 ve sonra her 80000’de ekstra can', boss: 'BOSLAR', play: '1 OYUN', tag: 'Üstüne çökmeden onu del geç!' , it: 'EŞYALAR', itL: 'Sandıkları balyozla kır, içinden bir şey çıkar', iH: 'Baret: bir darbeyi karşılar', iJ: 'Kriko: çöküşü 5 sn durdurur', iC: 'Para: 200–1000 puan' },
  id: { how: 'CARA MAIN', s1: 'Lompat, lalu lompat lagi di udara: POUND menembus lantai!', s2: 'Lindas anak buah sambil jatuh, lantai berikutnya ikut jebol', s3: 'Selamatkan penghuni dan capai pintu keluar. Runtuhan tepat di belakangmu!', ctl: 'KONTROL', mv: 'Gerak', jp: 'Lompat', hm: 'Palu', pd: '↓ atau A di udara = POUND', fl: 'LANTAI', fC: 'Beton: bisa jebol', fX: 'Retak: runtuh saat diinjak', fG: 'Kaca: pecah saat mendarat', fS: 'Baja: hanya MEGA yang tembus', fR: 'Besi beton: dua kali POUND', mega: 'Pengukur penuh: MEGA POUND!', cast: 'KARAKTER', kr: 'Mr. Krush', krL: 'Pengembang curang yang meledakkan gedung saat masih berpenghuni', crew: 'GENG KRUSH', nB: 'Brick', nR: 'Ratty', nW: 'Sparky', nT: 'Tinbot', nD: 'Dozy', dzL: 'Tak bisa diinjak! Balikkan dengan palu', ten: 'PENGHUNI', tenL: 'Sentuh untuk menyelamatkan. Semua: PERFECT', sc: 'SKOR', fN: 'FLOOR ×N', chain: 'Lindas beruntun', sv: 'Penghuni', bm: 'Bom dijinakkan', ext: 'Nyawa ekstra di 30000, 80000, lalu tiap 80000', boss: 'BOS', play: '1 MAIN', tag: 'Tembus sebelum gedungnya menimpamu!' , it: 'ITEM', itL: 'Pecahkan peti dengan palu untuk membukanya', iH: 'Helm: menahan satu serangan', iJ: 'Dongkrak: menahan runtuhan 5 detik', iC: 'Uang: 200–1000 poin' },
  hi: { how: 'कैसे खेलें', s1: 'कूदो, फिर हवा में दोबारा कूदो: फ़र्श तोड़ता POUND!', s2: 'गिरते हुए गुर्गों को कुचलो, अगली मंज़िल भी टूट जाएगी', s3: 'रहने वालों को बचाओ और बाहर निकलो। ढहती इमारत ठीक पीछे है!', ctl: 'नियंत्रण', mv: 'चलना', jp: 'कूद', hm: 'हथौड़ा', pd: 'हवा में ↓ या A = POUND', fl: 'फ़र्श', fC: 'कंक्रीट: टूटता है', fX: 'दरार: खड़े होते ही ढहता है', fG: 'काँच: उतरते ही चूर', fS: 'स्टील: सिर्फ़ MEGA से टूटे', fR: 'सरिया: दो POUND', mega: 'गेज भरा: MEGA POUND!', cast: 'किरदार', kr: 'मिस्टर क्रश', krL: 'लोगों के रहते इमारतें उड़ाने वाला धोखेबाज़ बिल्डर', crew: 'क्रश गिरोह', nB: 'ब्रिक', nR: 'चूहा', nW: 'वेल्डर', nT: 'टिन रोबोट', nD: 'छोटा बुलडोज़र', dzL: 'कुचल नहीं सकते! हथौड़े से मोड़ो', ten: 'रहने वाले', tenL: 'छूकर बचाओ। सबको बचाओ तो PERFECT', sc: 'अंक', fN: 'FLOOR ×N', chain: 'लगातार कुचलना', sv: 'रहने वाला', bm: 'बम निष्क्रिय', ext: '30000, 80000 और फिर हर 80000 पर एक जान', boss: 'बॉस', play: '1 खेल', tag: 'गिरने से पहले इसे तोड़कर निकलो!' , it: 'चीज़ें', itL: 'हथौड़े से लकड़ी के बक्से तोड़ो, अंदर कुछ मिलेगा', iH: 'हेलमेट: एक वार झेलता है', iJ: 'जैक: ढहना 5 सेकंड रोकता है', iC: 'पैसे: 200–1000 अंक' },
  ar: { how: 'طريقة اللعب', s1: 'اقفز ثم اقفز مجددًا في الهواء: POUND يخترق الأرضية!', s2: 'اسحق العصابة أثناء السقوط فتحطّم الطابق التالي أيضًا', s3: 'أنقذ السكان وابلغ المخرج. الانهيار خلفك مباشرة!', ctl: 'التحكم', mv: 'تحرّك', jp: 'قفز', hm: 'مطرقة', pd: '↓ أو A في الهواء = POUND', fl: 'الأرضيات', fC: 'خرسانة: تنكسر', fX: 'متشققة: تنهار تحتك', fG: 'زجاج: يتحطم عند الهبوط', fS: 'فولاذ: لا يكسره إلا MEGA', fR: 'حديد تسليح: ضربتا POUND', mega: 'العدّاد ممتلئ: MEGA POUND!', cast: 'الشخصيات', kr: 'السيد كراش', krL: 'المطوّر المحتال الذي ينسف الأبراج والناس فيها', crew: 'عصابة كراش', nB: 'بريك', nR: 'الفأر', nW: 'اللحّام', nT: 'الروبوت الصفيح', nD: 'الجرافة الصغيرة', dzL: 'لا يمكن سحقها! اقلبها بالمطرقة', ten: 'السكان', tenL: 'المسهم لإنقاذهم. الجميع: PERFECT', sc: 'النقاط', fN: 'FLOOR ×N', chain: 'سحق متتابع', sv: 'ساكن', bm: 'تفكيك قنبلة', ext: 'حياة عند 30000 و80000 ثم كل 80000', boss: 'الزعماء', play: 'لعبة واحدة', tag: 'اخترقه قبل أن ينهار فوقك!' , it: 'الأدوات', itL: 'حطّم الصناديق بالمطرقة لتفتحها', iH: 'خوذة: تصدّ ضربة واحدة', iJ: 'رافعة: توقف الانهيار 5 ثوانٍ', iC: 'نقود: 200–1000 نقطة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … wreck); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const CAB = { lang: 'ja', onReady: null, ready: false, img: {}, aspect: 'tate' };
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'DD Dela', " + SYS, FB = "'DD Round', " + SYS;
const FDL = "'DD Dela', sans-serif";   // the logo and numbers: always the print face (Latin/kana only)
const fontFix = f => own() || f === FDL ? f : SYS;
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['DD Dela', 'cabfont-dela.woff2', '400'], ['DD Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { pound: A.hannaPound(), stand: A.hannaStand(), krush: A.krush(), goon: A.goon(), rat: A.rat(), welder: A.welder(), tinbot: A.tinbot(), dozy: A.dozy(), tenant: A.tenant(), cat: A.cat(), bull: A.bull(), krusher: A.krusher(), crate: A.crate(), cash: A.cash(), helmet: A.helmet(), bomb: A.bomb(), jack: A.jack(), mega: A.mega(), ch1: A.chunk(1), ch2: A.chunk(2), ch3: A.chunk(3) };
  if (M.lever) { pics.lever = M.lever(); pics.btnA = M.button('#ffc81e', '#c99a00'); pics.btnB = M.button('#e8344e', '#a81e34'); }
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#22172e', YEL = '#ffc21a', RED = '#e8344e';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
function text(g, s, x, y, size, o = {}) {   // text that fits: shrinks to o.max; outline (o.stroke) under the fill
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); }
  g.fillStyle = o.color || INK; g.fillText(s, x, y); g.restore(); return sz;
}
// a wrapped paragraph: CJK breaks anywhere (not before closing marks), others at spaces. Returns the height used.
function para(g, s, x, y, w, size, o = {}) {
  size *= CAB.k || 1;   // a long language's card sets its paragraphs a little smaller (fitted)
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  // Japanese and Chinese break between any two characters, but keep a run of Latin letters or digits (POUND, MEGA) whole
  const cjk = ['ja', 'zh', 'zh-TW'].includes(CAB.lang) && /[　-鿿]/.test(s);
  const lines = [];
  for (const part of s.split('\n')) {
    const units = cjk ? (part.match(/[A-Za-z0-9×+.²]+|\s+|./gu) || []) : part.split(/( +)/); let cur = '';
    for (const u of units) {
      const t = cur + u;
      if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
      else cur = t;
    }
    if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.26);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  if (CAB.lang === 'ar' && o.align === 'left') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
const rnd = seed => { let s = seed * 9301 + 49297; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
// yellow-and-black hazard stripes over a box
function hazard(g, x, y, w, h, o = {}) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = o.a || YEL; g.fillRect(x, y, w, h);
  const s = o.s || h; g.fillStyle = o.b || INK;
  for (let i = -h - s; i < w + h; i += s * 2) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); g.lineTo(x + i + h + s, y); g.lineTo(x + i + s, y + h); g.fill(); }
  g.restore();
}
// concrete: a flat grey with speckle and a few hairline cracks
function concrete(g, x, y, w, h, seed, c = ['#cfc8bc', '#b8b0a2']) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const r = rnd(seed); for (let i = 0; i < w * h / 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,30,40'},${0.06 + r() * 0.1})`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2.5, 1 + r() * 2); }
}
// a crack: a jagged line from (x, y) going in direction a
function crack(g, x, y, len, a, seed, col = INK, lw = 3) {
  const r = rnd(seed); g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y);
  let px = x, py = y; const n = 6;
  for (let i = 1; i <= n; i++) { const d = len / n, aa = a + (r() - 0.5) * 1.1; px += Math.cos(aa) * d; py += Math.sin(aa) * d; g.lineTo(px, py);
    if (r() < 0.35) { g.moveTo(px, py); g.lineTo(px + Math.cos(aa + 1) * d * 0.6, py + Math.sin(aa + 1) * d * 0.6); g.moveTo(px, py); } }
  g.stroke(); g.restore();
}
// dust: soft grey-brown puffs
function dust(g, cx, cy, w, h, seed, a = 0.8) {
  const r = rnd(seed); g.save();
  for (let i = 0; i < 26; i++) { const x = cx + (r() - 0.5) * w, y = cy + (r() - 0.5) * h, rr0 = (0.12 + r() * 0.2) * Math.min(w, h);
    const gr = g.createRadialGradient(x - rr0 * 0.3, y - rr0 * 0.3, rr0 * 0.1, x, y, rr0); gr.addColorStop(0, `rgba(236,222,200,${a})`); gr.addColorStop(0.7, `rgba(196,178,156,${a * 0.85})`); gr.addColorStop(1, 'rgba(160,140,120,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr0, 0, 7); g.fill(); }
  g.restore();
}
// the night: deep blue to a sodium-orange glow at the bottom, stars
function night(g, x, y, w, h, seed, glow = 0.55) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#0d0a24'); gr.addColorStop(glow, '#2a1f5a'); gr.addColorStop(1, '#a8406a'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const r = rnd(seed); for (let i = 0; i < w * h / 3000; i++) { g.fillStyle = `rgba(255,250,230,${0.3 + r() * 0.6})`; g.beginPath(); g.arc(x + r() * w, y + r() * h * glow, 0.6 + r() * 1.6, 0, 7); g.fill(); }
}
// a skyline: dark towers with lit windows along the bottom edge (y: the ground line)
function skyline(g, x0, x1, y, hmax, seed, col = '#1a1438', lit = '#ffd26a') {
  const r = rnd(seed); let x = x0;
  while (x < x1) { const bw = hmax * (0.18 + r() * 0.22), bh = hmax * (0.35 + r() * 0.65); g.fillStyle = col; g.fillRect(x, y - bh, bw, bh);
    if (r() < 0.4) g.fillRect(x + bw * 0.4, y - bh - hmax * 0.08, bw * 0.08, hmax * 0.08);
    const ws = Math.max(3, hmax * 0.035); for (let wy = y - bh + ws * 2; wy < y - ws; wy += ws * 2.2) for (let wx = x + ws; wx < x + bw - ws; wx += ws * 2) if (r() < 0.35) { g.fillStyle = lit; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(wx, wy, ws, ws * 1.2); g.globalAlpha = 1; }
    x += bw + hmax * 0.02; }
}
// a tower in cross-section: floors (slab + room) from yTop down to yBot, the top `broken` part crumbling away
function tower(g, x, w, yTop, yBot, fh, seed, o = {}) {
  const r = rnd(seed), n = Math.ceil((yBot - yTop) / fh);
  g.save();
  // outer wall
  g.fillStyle = o.wall || '#4a3e6a'; g.fillRect(x - fh * 0.12, yTop, w + fh * 0.24, yBot - yTop);
  for (let i = 0; i < n; i++) {
    const y = yTop + i * fh, rh = fh * 0.82;
    const room = o.rooms ? o.rooms[i % o.rooms.length] : ['#7a2a3a', '#2a4a6a', '#5a4a2a', '#3a5a4a'][i % 4];
    g.fillStyle = room; g.fillRect(x, y, w, rh);
    // a window strip and a lamp
    g.fillStyle = 'rgba(255,220,140,.18)'; g.fillRect(x, y, w, rh * 0.18);
    for (let wx = x + w * 0.08; wx < x + w - w * 0.12; wx += w * 0.22) { g.fillStyle = '#1a1438'; g.fillRect(wx, y + rh * 0.22, w * 0.12, rh * 0.42); g.fillStyle = r() < 0.5 ? '#ffd26a' : '#6a7ab8'; g.globalAlpha = 0.85; g.fillRect(wx + 2, y + rh * 0.22 + 2, w * 0.12 - 4, rh * 0.42 - 4); g.globalAlpha = 1; }
    // the slab
    concrete(g, x, y + rh, w, fh - rh, seed + i, ['#b8b0a2', '#8a8278']); g.strokeStyle = INK; g.lineWidth = Math.max(2, fh * 0.03); g.strokeRect(x, y + rh, w, fh - rh);
  }
  g.strokeStyle = INK; g.lineWidth = Math.max(3, fh * 0.05); g.strokeRect(x - fh * 0.12, yTop, w + fh * 0.24, yBot - yTop);
  g.restore();
}
// a hole punched through a slab: jagged dark edge, chunks flying
function hole(g, cx, y, hw, th, seed) {
  const r = rnd(seed); g.save(); g.fillStyle = '#120c20'; g.beginPath(); g.moveTo(cx - hw, y - 2);
  for (let i = 0; i <= 8; i++) g.lineTo(cx - hw + hw * 2 * i / 8, y - 2 + (r() - 0.5) * th * 0.5);
  for (let i = 8; i >= 0; i--) g.lineTo(cx - hw + hw * 2 * i / 8, y + th + 2 + (r() - 0.5) * th * 0.5);
  g.closePath(); g.fill(); g.restore();
}
function heading(g, s, x, y, w, col) {
  const h = 58; g.fillStyle = col; rr(g, x, y, w, h, 10); g.fill();
  hazard(g, x + 8, y + h - 12, w - 16, 6, { s: 8, a: 'rgba(0,0,0,.18)', b: 'rgba(0,0,0,.35)' });
  text(g, s, x + w / 2, y + h / 2 - 3, 32, { font: FD, weight: 400, color: '#fff', max: w - 30 });
}
const num = (g, n, x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: INK }); };
// the paper the instructions are printed on: a pale concrete-grey sheet with taped corners
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#f3efe6'; rr(g, x, y, w, h, 12); g.fill(); g.restore();
  g.strokeStyle = 'rgba(34,23,46,.15)'; g.lineWidth = 2; rr(g, x + 7, y + 7, w - 14, h - 14, 8); g.stroke();
  for (const [tx, ty, a] of [[x + 20, y + 4, -0.5], [x + w - 20, y + 4, 0.5]]) { g.save(); g.translate(tx, ty); g.rotate(a); g.fillStyle = 'rgba(255,214,96,.85)'; g.fillRect(-24, -9, 48, 18); g.restore(); }
}
let sheet = null;
function section(g, x, y, w, fn) {   // draw the content to a sheet first so the paper fits it
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // the printed border: hazard stripes top and bottom, a yellow rule round the sides
  hazard(g, 0, 0, w, 18, { s: 18 }); hazard(g, 0, h - 18, w, 18, { s: 18 });
  g.strokeStyle = YEL; g.lineWidth = 5; g.strokeRect(10, 24, w - 20, h - 48);
}

/* ---------------- the logo ---------------- */
// DEMOLITION over a huge cracked DROP: the letters in hazard yellow with an ink rim, DROP in red, split by a crack
// with chunks falling out of it, an arrow pointing down. Returns the size used for DROP.
function logo(g, cx, cy, maxW, size) {
  let sz = size; const fit = () => { g.font = `400 ${sz}px ${FDL}`; return g.measureText('DROP').width * 1.18; };
  while (fit() > maxW && sz > 10) sz -= 2;
  const top = sz * 0.42; let tsz = top; g.font = `400 ${tsz}px ${FDL}`; while (g.measureText('DEMOLITION').width > maxW * 0.98 && tsz > 8) { tsz -= 1; g.font = `400 ${tsz}px ${FDL}`; }
  g.save(); g.translate(cx, cy); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const y1 = -sz * 0.52, y2 = sz * 0.12;
  // DEMOLITION: yellow, ink rim, a little bevel
  g.font = `400 ${tsz}px ${FDL}`;
  if (g.letterSpacing !== undefined) g.letterSpacing = (tsz * 0.04) + 'px';
  g.strokeStyle = INK; g.lineWidth = tsz * 0.34; g.strokeText('DEMOLITION', 0, y1 + tsz * 0.08); g.strokeText('DEMOLITION', 0, y1);
  g.fillStyle = INK; g.fillText('DEMOLITION', 0, y1 + tsz * 0.08);
  { const gr = g.createLinearGradient(0, y1 - tsz / 2, 0, y1 + tsz / 2); gr.addColorStop(0, '#fff27a'); gr.addColorStop(0.55, YEL); gr.addColorStop(1, '#e88a12'); g.fillStyle = gr; g.fillText('DEMOLITION', 0, y1); }
  if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
  // DROP: big, red, on a slight lean, drawn in two halves split by a crack
  g.font = `400 ${sz}px ${FDL}`;
  const dw = g.measureText('DROP').width;
  // drop shadow and rim
  g.save(); g.translate(sz * 0.04, sz * 0.1); g.strokeStyle = INK; g.lineWidth = sz * 0.2; g.strokeText('DROP', 0, y2); g.fillStyle = INK; g.fillText('DROP', 0, y2); g.restore();
  g.strokeStyle = INK; g.lineWidth = sz * 0.2; g.strokeText('DROP', 0, y2);
  g.strokeStyle = '#fff'; g.lineWidth = sz * 0.08; g.strokeText('DROP', 0, y2);
  { const gr = g.createLinearGradient(0, y2 - sz / 2, 0, y2 + sz / 2); gr.addColorStop(0, '#ff7a6a'); gr.addColorStop(0.5, RED); gr.addColorStop(1, '#9a1830'); g.fillStyle = gr; g.fillText('DROP', 0, y2); }
  // a hazard band through the letters' lower third
  g.save(); g.beginPath(); g.rect(-dw, y2 + sz * 0.12, dw * 2, sz * 0.1); g.clip(); g.globalCompositeOperation = 'source-atop'; g.restore();
  // the crack: a jagged ink line top to bottom through the O, chunks falling from it
  const ox = -dw / 2 + g.measureText('DR').width + g.measureText('O').width / 2;
  g.save(); g.strokeStyle = INK; g.lineWidth = sz * 0.05; g.lineJoin = 'miter'; g.beginPath();
  const cy0 = y2 - sz * 0.42, pts = [[0, 0], [-0.06, 0.16], [0.05, 0.3], [-0.04, 0.46], [0.06, 0.62], [-0.02, 0.84]];
  pts.forEach(([dx, dy], i) => { const px = ox + dx * sz, py = cy0 + dy * sz; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
  g.strokeStyle = '#ffe6c8'; g.lineWidth = sz * 0.015; g.stroke(); g.restore();
  // chunks tumbling out under it and an arrow down
  for (const [dx, dy, s, a, k] of [[-0.05, 0.62, 0.13, 0.4, 'ch1'], [0.1, 0.78, 0.09, -0.6, 'ch2'], [-0.12, 0.9, 0.07, 1.2, 'ch3']]) pic(g, k, ox + dx * sz, y2 + dy * sz, s * sz, { rot: a });
  { const ax = dw / 2 + sz * 0.2, ay = y2 - sz * 0.05, L = sz * 0.6, aw = sz * 0.12;
    g.save(); g.translate(ax, ay); g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = sz * 0.05; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-aw / 2, -L / 2); g.lineTo(aw / 2, -L / 2); g.lineTo(aw / 2, L / 6); g.lineTo(aw * 1.3, L / 6); g.lineTo(0, L / 2); g.lineTo(-aw * 1.3, L / 6); g.lineTo(-aw / 2, L / 6); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function slabSwatch(g, x, y, w, h, kind) {
  if (kind === 'S') { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#9aa4b8'); gr.addColorStop(1, '#5a6478'); g.fillStyle = gr; g.fillRect(x, y, w, h); for (let i = x + 8; i < x + w; i += 26) { g.fillStyle = '#3a4258'; g.beginPath(); g.arc(i, y + h / 2, 3, 0, 7); g.fill(); } }
  else if (kind === 'G') { g.fillStyle = '#a8e0ff'; g.fillRect(x, y, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let i = x + 10; i < x + w; i += 30) { g.moveTo(i, y + h); g.lineTo(i + 14, y); } g.stroke(); }
  else if (kind === 'R') { concrete(g, x, y, w, h, 7, ['#b8b0a2', '#8a8278']); g.strokeStyle = '#b0502a'; g.lineWidth = 4; for (let i = x + 6; i < x + w; i += 16) { g.beginPath(); g.moveTo(i, y + h); g.lineTo(i + 4, y - 6); g.stroke(); } }
  else { concrete(g, x, y, w, h, 3, ['#cfc8bc', '#a8a092']); if (kind === 'X') { crack(g, x + w * 0.3, y, h * 1.2, 1.2, 5, INK, 2.4); crack(g, x + w * 0.7, y, h * 1.2, 1.9, 9, INK, 2.4); } }
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x, y, w, h);
}
function cardHow0(g, w, h) {
  const m = 24, iw = w - m * 2;
  night(g, 0, 0, w, h, 3, 0.4); frame(g, w, h);
  skyline(g, 10, w - 10, h - 18, 160, 7, '#1a1438', '#ffd26a');
  text(g, T('how'), w / 2, 84, 50, { font: FD, weight: 400, color: YEL, stroke: INK, sw: 12, max: iw - 10 });
  let y = 130;
  y = section(g, m, y, iw, g => {
    y += 24;
    // 1: POUND through the slab
    { const ph = 176, cx = m + 78;
      concrete(g, m + 18, y + ph - 46, 124, 22, 11, ['#b8b0a2', '#8a8278']); hole(g, cx, y + ph - 46, 26, 22, 3);
      pic(g, 'pound', cx, y + ph / 2 - 26, 146);
      for (const [dx, dy, k, s] of [[-34, ph - 14, 'ch1', 26], [28, ph - 4, 'ch2', 22]]) pic(g, k, cx + dx, y + dy, s, { rot: dx / 30 });
      num(g, 1, m + 166, y + 26, YEL);
      const th = para(g, T('s1'), m + 192, y + 6, iw - 206, 26, { align: 'left', measure: true });
      para(g, T('s1'), m + 192, y + 6, iw - 206, 26, { align: 'left' }); y += Math.max(ph, th + 20) + 10; }
    // 2: the chain
    { const ph = 140, cx = w - m - 80;
      num(g, 2, m + 30, y + 26, YEL);
      const th = para(g, T('s2'), m + 56, y + 6, iw - 214, 26, { align: 'left', measure: true });
      para(g, T('s2'), m + 56, y + 6, iw - 214, 26, { align: 'left' });
      pic(g, 'goon', cx, y + 86, 88, { rot: 0.05 }); g.save(); g.translate(cx - 6, y + 30); g.rotate(-0.12); text(g, 'FLOOR ×3', 0, 0, 27, { font: FDL, weight: 400, color: YEL, stroke: INK, sw: 9 }); g.restore();
      text(g, 'CRUSH!', cx, y + 130, 22, { font: FDL, weight: 400, color: RED, stroke: '#fff', sw: 6 });
      y += Math.max(ph, th + 20) + 10; }
    // 3: tenants and the collapse
    { const ph = 146;
      g.save(); rr(g, m + 18, y, iw - 36, ph, 14); g.clip();
      g.fillStyle = '#2a1f5a'; g.fillRect(m + 18, y, iw - 36, ph); dust(g, w / 2, y + 10, iw * 1.2, 70, 4, 0.95);
      for (const [dx, k, s, r] of [[-120, 'ch1', 34, 0.4], [-40, 'ch3', 26, -0.4], [60, 'ch2', 30, 1], [130, 'ch1', 22, 2]]) pic(g, k, w / 2 + dx, y + 70 + (dx % 40), s, { rot: r });
      concrete(g, m + 18, y + ph - 24, iw - 36, 24, 13, ['#b8b0a2', '#8a8278']);
      pic(g, 'tenant', m + 90, y + ph - 70, 96); pic(g, 'cat', m + 150, y + ph - 38, 34);
      pic(g, 'stand', w - m - 90, y + ph - 76, 110, { flip: true });
      text(g, 'THANKS!', m + 92, y + 62, 22, { font: FDL, weight: 400, color: '#ffb3c7', stroke: INK, sw: 6 });
      g.restore();
      y += ph + 12;
      num(g, 3, m + 30, y + 22, YEL);
      y += para(g, T('s3'), m + 56, y + 4, iw - 80, 26, { align: 'left' }) + 22; }
    return y; });
  // controls
  y += 14;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('ctl'), m + 18, y, iw - 36, '#2f6fd8'); y += 84;
    const lx = m + 100; pic(g, 'lever', lx, y + 60, 130);
    g.fillStyle = INK; for (const [dx, r] of [[1, 1], [-1, 3]]) { g.save(); g.translate(lx + dx * 70, y + 52); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 262, bx = m + 380;
    pic(g, 'btnA', ax, y + 50, 62); text(g, 'A', ax, y + 44, 30, { font: FDL, weight: 400, color: INK });
    pic(g, 'btnB', bx, y + 50, 62); text(g, 'B', bx, y + 44, 30, { font: FDL, weight: 400, color: '#fff' });
    text(g, T('jp'), ax, y - 6, 25, { max: 116 }); text(g, T('hm'), bx, y - 6, 25, { max: 116 });
    y += 128; text(g, T('mv'), lx, y, 26, { max: 200 });
    y += 26;
    g.fillStyle = '#fff2c8'; rr(g, m + 18, y, iw - 36, 56, 28); g.fill();
    text(g, T('pd'), w / 2, y + 29, 27, { color: '#a85200', max: iw - 60 });
    return y + 74; });
  // floors
  y += 14;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('fl'), m + 18, y, iw - 36, '#8a5a2a'); y += 80;
    for (const [k, key] of [['C', 'fC'], ['X', 'fX'], ['G', 'fG'], ['R', 'fR'], ['S', 'fS']]) {
      slabSwatch(g, m + 30, y - 12, 104, 24, k); text(g, T(key), m + 152, y, 24, { align: 'left', max: iw - 150 }); y += 41; }
    y += 6; g.fillStyle = '#ffe0e4'; rr(g, m + 18, y, iw - 36, 64, 14); g.fill();
    pic(g, 'mega', m + 54, y + 32, 52, { rot: -0.15 });
    text(g, T('mega'), w / 2 + 26, y + 33, 27, { color: '#c81e3a', max: iw - 120 });
    return y + 82; });
  // items: what the crates hold
  y += 14;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('it'), m + 18, y, iw - 36, '#2f8a3a'); y += 78;
    pic(g, 'crate', m + 62, y + 30, 64, { rot: -0.08 }); pic(g, 'stand', m + 120, y + 26, 80, { flip: true });
    y += Math.max(66, para(g, T('itL'), m + 300, y, 240, 23, { color: '#2f6a3a' })) + 40;
    for (const [k, key, ih] of [['helmet', 'iH', 34], ['jack', 'iJ', 48], ['cash', 'iC', 46]]) { pic(g, k, m + 62, y, ih); text(g, T(key), m + 108, y, 24, { align: 'left', max: iw - 110 }); y += 48; }
    return y + 6; });
  // footer: the price plate
  y = Math.max(y + 24, h - 128); hazard(g, m + 26, y - 4, iw - 52, 66, { s: 22 });
  g.fillStyle = '#1a1438'; rr(g, m + 40, y + 6, iw - 80, 46, 8); g.fill();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 30, { font: FD, weight: 400, color: YEL, max: iw - 110 });
  text(g, '© 2026 CALMDUST', w / 2, y + 86, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
  return y + 100 - h;
}
function cardCast0(g, w, h) {
  const m = 24, iw = w - m * 2;
  night(g, 0, 0, w, h, 9, 0.45); frame(g, w, h);
  text(g, T('cast'), w / 2, 84, 50, { font: FD, weight: 400, color: YEL, stroke: INK, sw: 12, max: iw - 10 });
  // Mr. Krush under a spotlight, blueprint in hand
  { const rg = g.createRadialGradient(w / 2, 290, 20, w / 2, 290, 230); rg.addColorStop(0, 'rgba(255,214,106,.45)'); rg.addColorStop(1, 'rgba(255,214,106,0)'); g.fillStyle = rg; g.fillRect(0, 110, w, 380); }
  pic(g, 'krush', w / 2, 300, 300, { shadow: 'rgba(0,0,0,.5)' });
  g.fillStyle = INK; rr(g, m + 10, 456, iw - 20, 60, 30); g.fill(); g.strokeStyle = YEL; g.lineWidth = 3; rr(g, m + 16, 462, iw - 32, 48, 24); g.stroke();
  text(g, T('kr'), w / 2, 487, 32, { color: YEL, max: iw - 70 });
  let y = 530 + para(g, T('krL'), w / 2, 530, iw - 30, 25, { color: '#f0e8ff' }) + 14;
  // the crew: four across, then Dozy
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('crew'), m + 18, y, iw - 36, '#c8502e'); y += 78;
    const X4 = i => m + 18 + (iw - 36) * (i + 0.5) / 4;
    pic(g, 'goon', X4(0), y + 48, 96); pic(g, 'rat', X4(1), y + 66, 40); pic(g, 'welder', X4(2), y + 48, 96); pic(g, 'tinbot', X4(3), y + 50, 92);
    ['nB', 'nR', 'nW', 'nT'].forEach((k, i) => text(g, T(k), X4(i), y + 112, 21, { color: '#3a2a6a', max: (iw - 36) / 4 - 4 }));
    y += 134;
    const bw = iw - 206, bx = m + 188, nh = Math.max(124, para(g, T('dzL'), 0, 0, bw - 28, 25, { measure: true }) + 56);
    pic(g, 'dozy', m + 96, y + 62, 100);
    text(g, T('nD'), m + 96, y + 128, 21, { color: '#3a2a6a', max: 160 });
    g.fillStyle = '#ffe6eb'; rr(g, bx, y + 10, bw, nh, 16); g.fill();
    text(g, '×', bx + bw / 2, y + 34, 32, { color: RED, font: FDL, weight: 400 });
    para(g, T('dzL'), bx + bw / 2, y + 52, bw - 28, 25, { color: '#c81e3a' });
    y += Math.max(150, nh + 22);
    // tenants
    g.fillStyle = '#e8f4ff'; rr(g, m + 18, y, iw - 36, 132, 16); g.fill();
    pic(g, 'tenant', m + 72, y + 66, 116); pic(g, 'cat', m + 140, y + 104, 40);
    text(g, T('ten'), m + 300, y + 30, 28, { font: FD, weight: 400, color: '#2f6fd8', max: 250 });
    para(g, T('tenL'), m + 300, y + 52, 250, 23, { color: '#2a4a8a' });
    return y + 152; });
  // score table
  y += 18;
  y = section(g, m, y, iw, g => {
    y += 18; heading(g, T('sc'), m + 18, y, iw - 36, '#e0700a'); y += 96;
    const row = (k, ih, label, pts, sub) => {
      if (k) pic(g, k, m + 60, y, ih); g.font = `400 26px ${FDL}`;
      const lw = w - m - 28 - g.measureText(pts).width - 14 - (m + 104);
      text(g, label, m + 104, sub ? y - 12 : y, 26, { align: 'left', max: lw }); if (sub) text(g, sub, m + 104, y + 18, 20, { align: 'left', color: '#7a6a8a', max: lw });
      text(g, pts, w - m - 28, y, 26, { align: 'right', font: FDL, weight: 400, color: RED });
      y += 66; };
    { g.save(); g.translate(m + 60, y); slabSwatch(g, -36, -10, 72, 20, 'C'); hole(g, 0, -10, 14, 20, 2); g.restore(); }
    row(null, 0, T('fN'), '100×N²');
    row('goon', 58, T('chain'), '200〜6400');
    row('tenant', 60, T('sv'), '500');
    row('bomb', 46, T('bm'), '1000');
    row('cash', 48, '$', '200〜1000');
    g.fillStyle = '#fff0c4'; rr(g, m + 18, y - 20, iw - 36, 64, 22); g.fill();
    para(g, T('ext'), w / 2, y - 20 + 32 - para(g, T('ext'), 0, 0, iw - 70, 22, { measure: true }) / 2, iw - 70, 22, { color: '#a85200' });
    return y + 60; });
  // the bosses at the bottom
  y = Math.max(y + 16, h - 330);
  { const kg = g.createRadialGradient(w / 2, y + 170, 10, w / 2, y + 170, 260); kg.addColorStop(0, 'rgba(232,52,78,.5)'); kg.addColorStop(1, 'rgba(232,52,78,0)'); g.fillStyle = kg; g.fillRect(14, y - 20, w - 28, h - y); }
  text(g, T('boss'), w / 2, y + 24, 30, { font: FD, weight: 400, color: '#fff', stroke: RED, sw: 9, max: iw });
  pic(g, 'bull', m + 120, y + 130, 150, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'krusher', w - m - 96, y + 150, 210, { shadow: 'rgba(0,0,0,.5)' });
  text(g, 'BIG BRUNO', m + 120, y + 226, 24, { font: FDL, weight: 400, color: YEL, stroke: INK, sw: 6 });
  text(g, 'THE KRUSHER', w - m - 96, y + 270, 22, { font: FDL, weight: 400, color: YEL, stroke: INK, sw: 6 });
  return y + 290 - h;
}

// draw a card; when a language's words run it past the bottom, draw it again with the paragraphs a size smaller
function fitted(f, name) {
  return (g, w, h) => {
    let over = 0;
    for (const k of [1, 0.95, 0.9, 0.85, 0.8]) { CAB.k = k; over = f(g, w, h); if (over <= 0) break; }
    CAB.k = 1; if (over > 0) console.warn('wreck cab: the ' + name + ' card runs over', CAB.lang, Math.round(over));
  };
}
const cardHow = fitted(cardHow0, 'how'), cardCast = fitted(cardCast0, 'cast');

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  night(g, 0, 0, w, h, 5, 0.6);
  // searchlights behind the logo
  g.save(); g.globalAlpha = 0.14; g.fillStyle = '#ffe9a8'; for (const [x, a] of [[w * 0.36, -0.35], [w * 0.64, 0.35]]) { g.save(); g.translate(x, h); g.rotate(a); g.beginPath(); g.moveTo(-h * 0.03, 0); g.lineTo(-h * 0.35, -h * 1.4); g.lineTo(h * 0.35, -h * 1.4); g.lineTo(h * 0.03, 0); g.fill(); g.restore(); } g.restore();
  skyline(g, 0, w, h, h * 0.5, 3, '#160f30', '#ffd26a');
  // left: the tower crumbling from the top, Hanna punching down through it
  const tw = h * 0.62, tx = w * 0.14 - tw / 2, fh = h * 0.26;
  tower(g, tx, tw, h * 0.18, h + 4, fh, 21);
  dust(g, tx + tw / 2, h * 0.12, tw * 1.8, h * 0.38, 6, 0.95);
  for (const [dx, dy, k, s, r] of [[-0.42, 0.3, 'ch1', 0.13, 0.6], [0.5, 0.26, 'ch2', 0.1, -0.4], [0.62, 0.5, 'ch3', 0.08, 1.4], [-0.6, 0.6, 'ch2', 0.07, 2]]) pic(g, k, tx + tw / 2 + dx * tw, dy * h, s * h, { rot: r });
  hole(g, tx + tw / 2, h * 0.18 + fh * 2 - fh * 0.18, tw * 0.22, fh * 0.18, 4);
  pic(g, 'pound', tx + tw / 2, h * 0.56, h * 0.62, { shadow: 'rgba(0,0,0,.5)' });
  // right: Mr. Krush with his blueprint, the Bull's horns poking up beside him
  pic(g, 'krush', w * 0.875, h * 0.58, h * 0.78, { shadow: 'rgba(0,0,0,.5)', flip: true });
  pic(g, 'tenant', w * 0.76, h * 0.74, h * 0.4, { rot: -0.08 });
  hazard(g, 0, 0, w, h * 0.045, { s: h * 0.05 }); hazard(g, 0, h - h * 0.045, w, h * 0.045, { s: h * 0.05 });
  const sz = logo(g, w * 0.48, h * 0.54, w * 0.46, h * 0.5);
  if (CAB.lang !== 'en') text(g, T('tag'), w * 0.48, h * 0.9, h * 0.06, { color: '#fff', stroke: INK, sw: h * 0.016, max: w * 0.4 });
  else text(g, 'COLLAPSE ESCAPE ACTION', w * 0.48, h * 0.9, h * 0.058, { font: FDL, weight: 400, color: '#fff', stroke: INK, sw: h * 0.016, ls: 4, max: w * 0.4 });
  void sz;
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.1, 'rgba(0,0,0,0)'); v.addColorStop(0.9, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side (the cabinet's front on the right; the upper right is cut away for the screen): one tall tower in
// cross-section against the night, its top blowing apart in a cloud of dust, Hanna halfway down mid-POUND through a
// slab with the crew scattering, tenants waving from the floors, the title fitted over the middle, the Krusher's drill
// breaking up through the rubble at the foot
function side(g, w, h, s, safe) {
  const K = window.BBArt; if (!K) return;
  night(g, 0, 0, w, h, 17, 0.55);
  K.glow(g, w * 0.5, h * 0.12, w * 0.8, 'rgba(255,150,90,.35)', 0.8);
  skyline(g, 0, w, h * 0.86, h * 0.22, 12, '#140d2c', '#ffd26a');
  const tw = w * 0.56, tx = w * 0.5 - tw / 2, fh = w * 0.16, ty = h * 0.14;
  tower(g, tx, tw, ty, h * 0.9, fh, 31);
  // the top blows apart
  dust(g, w * 0.5, ty - h * 0.02, w * 1.1, h * 0.14, 8, 0.97);
  { const r = rnd(5); for (let i = 0; i < 14; i++) pic(g, ['ch1', 'ch2', 'ch3'][i % 3], w * (0.1 + r() * 0.8), h * (0.02 + r() * 0.16), w * (0.04 + r() * 0.06), { rot: r() * 6 }); }
  // Hanna punching through a slab a third of the way down, the hole, the crew flying
  const hy = ty + fh * 1.3;
  hole(g, w * 0.46, ty + fh * 3 - fh * 0.18, tw * 0.16, fh * 0.18, 9);
  K.glow(g, w * 0.46, hy, w * 0.3, 'rgba(255,230,140,.45)', 0.8);
  pic(g, 'pound', w * 0.46, hy, w * 0.34, { shadow: 'rgba(0,0,0,.55)' });
  pic(g, 'goon', w * 0.72, ty + fh * 3.4, w * 0.16, { rot: 0.6 });
  pic(g, 'rat', w * 0.24, ty + fh * 3.6, w * 0.1, { rot: -0.4, flip: true });
  pic(g, 'tenant', w * 0.32, ty + fh * 4.5, w * 0.12); pic(g, 'cat', w * 0.68, ty + fh * 5.65, w * 0.06);
  // further down the crew still at work, more tenants waiting at the windows
  pic(g, 'tinbot', w * 0.66, ty + fh * 6.5, w * 0.12, { flip: true });
  pic(g, 'welder', w * 0.3, ty + fh * 11.5, w * 0.14);
  pic(g, 'tenant', w * 0.68, ty + fh * 12.5, w * 0.12, { flip: true });
  pic(g, 'goon', w * 0.36, ty + fh * 14.45, w * 0.13);
  // the title (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.555, F = K.fit(safe, w, ly - w * 0.2, ly + w * 0.2);
  K.glow(g, F.cx, ly, F.w * 0.7, 'rgba(13,10,36,.75)', 0.9);
  logo(g, F.cx - F.w * 0.04, ly, Math.min(w * 0.86, F.w * 0.8), w * 0.2);
  // the rubble heap at the foot, the Krusher's drill bursting up out of it
  { const r = rnd(3); g.save(); g.fillStyle = '#5a4e6a'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.86);
    for (let x = 0; x <= w; x += w / 24) g.lineTo(x, h * (0.84 + r() * 0.04) - Math.sin(x / w * Math.PI) * h * 0.03); g.lineTo(w, h); g.closePath(); g.fill(); g.restore(); }
  dust(g, w * 0.7, h * 0.88, w * 0.6, h * 0.08, 14, 0.8);
  pic(g, 'krusher', w * 0.72, h * 0.83, w * 0.42, { shadow: 'rgba(0,0,0,.55)', rot: 0.12 });
  { const r = rnd(8); for (let i = 0; i < 9; i++) pic(g, ['ch1', 'ch2', 'ch3'][i % 3], w * (0.05 + r() * 0.5), h * (0.87 + r() * 0.1), w * (0.05 + r() * 0.05), { rot: r() * 6 }); }
  pic(g, 'helmet', w * 0.2, h * 0.95, w * 0.1, { rot: -0.3 });
  hazard(g, 0, h - h * 0.018, w, h * 0.018, { s: h * 0.02 });
  K.vignette(g, w, h, 0.35);
  K.grain(g, w, h, 5000, 0.06, 7);
}
function panel(g, w, h, L) {
  // brushed steel plate, a hazard strip along the front edge
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a3550'); gr.addColorStop(1, '#1a1628'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  { const r = rnd(4); g.save(); g.globalAlpha = 0.06; g.strokeStyle = '#fff'; for (let i = 0; i < 400; i++) { const y = r() * h; g.lineWidth = 0.5 + r(); g.beginPath(); g.moveTo(r() * w, y); g.lineTo(r() * w, y); g.stroke(); } g.restore(); }
  for (const [x, y] of [[30, 30], [w - 30, 30], [30, h - 70], [w - 30, h - 70]]) { g.fillStyle = '#8a8298'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.stroke(); }
  hazard(g, 0, h - 44, w, 44, { s: 40 });
  const X = x => (x / L.bw + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (const a of [Math.PI / 2, -Math.PI / 2]) { g.save(); g.translate(lx, ly); g.rotate(a); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(0, -112); g.lineTo(12, -94); g.lineTo(-12, -94); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 132, 30, { color: '#fff', max: 300 });
  const lab = (xy, s, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + dy, 30, { color: col, max: 220 }); };
  lab(L.a, 'A  ' + T('jp'), YEL); lab(L.b, 'B  ' + T('hm'), '#ff7a8a');
  text(g, 'A+A = POUND', X(L.a[0]), Y(L.a[1]) + 146, 22, { font: FDL, weight: 400, color: 'rgba(255,194,26,.8)' });
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: YEL });
  logo(g, w * 0.5, h * 0.3, w * 0.2, 90);
  pic(g, 'pound', w * 0.36, h * 0.36, 150, { rot: -0.1 });
}

window.WRECK_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) { (s === 'L' ? cardHow : cardCast)(g, w, h); },
  panel,
});
})();
