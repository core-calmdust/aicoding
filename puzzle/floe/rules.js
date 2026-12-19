/* ペンギンすべり — the rules course: what the game is, how to shove a crate, then the four ideas of the levels (すべる・とめる・
   じゅんばん・もどれない), each SHOWN first on the real board (a ghost fingertip taps the crate, then the arrow; the penguin walks
   round and shoves), then handed over: solve it. Built on ほしぞらパッチワーク's course view (the same dialog, steps line, stage).
   Done steps: localStorage 'aicoding-floe-rules'. */
(function () {
'use strict';
const A = window.FloeApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'ペンギンすべりとは', origin: '1980年代・日本（押しパズル）', players: '1人', time: '1問 1〜10分',
    hist: '荷物を押して運ぶ「押しパズル」は、1980年代の日本のパソコンゲームから世界に広まりました。氷の上ですべる床のしかけも、たくさんのゲームの謎解きに使われてきました。ペンギンすべりは、この2つを合わせたオリジナルのパズルです。',
    win: '荷物を押して、池の穴をぜんぶふさいだらクリア。押した荷物は、止まるまで氷の上をすべります。いちばん少ない回数でクリアすると★★★。',
    cult: '氷に穴をあけて魚をとる穴釣りは、北の国の冬の楽しみ。ペンギンの漁師小屋のまわりの氷には、穴がいくつもあいています。魚の木箱で穴をふさいで、みんなが歩ける池にしましょう。',
    b1t: '荷物を押す', b1b: '荷物を<b>タップ</b>すると、押せる向きに矢印が出ます。<b>矢印をタップ</b>すると、ペンギンが反対側へ回りこんで押します。押したい向きへ荷物を<b>ドラッグ</b>しても押せます。', b1k: '荷物を押して穴をふさごう', b1ok: 'ふさがった！',
    tk: 'お手本のように、穴をぜんぶふさごう', ok: 'できました！', finB: 'ルールはここまで。まずはステージ1から、氷の池に出かけましょう。' },
  en: { intro: 'What is Penguin Glide?', origin: '1980s · Japan (pushing puzzle)', players: '1 player', time: '1–10 min a puzzle',
    hist: 'Puzzles where you push boxes into place spread around the world from Japanese home-computer games of the 1980s. Floors of slippery ice became a favourite trick in many games’ riddles too. Penguin Glide is an original puzzle that puts the two together.',
    win: 'Shove the crates and plug every hole in the pond to clear it. A shoved crate slides over the ice until something stops it. Clear it in the fewest shoves for ★★★.',
    cult: 'Ice fishing through a hole in the ice is a winter pleasure of the far north. Round the penguins’ fishing hut the ice is full of holes. Plug them with the wooden fish crates and make a pond everyone can walk on.',
    b1t: 'Shove a crate', b1b: '<b>Tap</b> a crate and arrows show the ways it can be shoved. <b>Tap an arrow</b>: the penguin walks round to the other side and shoves. You can also <b>drag</b> the crate the way you want.', b1k: 'Shove the crate to plug the hole', b1ok: 'Plugged!',
    tk: 'Like the example, plug every hole', ok: 'Done!', finB: 'That’s all the rules. Start with stage 1 and head out onto the ice.' },
  zh: { intro: '什么是企鹅滑滑', origin: '1980年代・日本（推箱类谜题）', players: '1人', time: '每题1〜10分钟',
    hist: '把箱子推到指定位置的推箱类谜题，源自1980年代日本的电脑游戏，并流传到世界各地。冰上会滑的地板机关，也常出现在许多游戏的解谜中。企鹅滑滑是把这两者结合起来的原创谜题。',
    win: '推动箱子，把冰湖里的洞全部填上就过关。推出的箱子会在冰上一直滑到停下。用最少的步数过关得★★★。',
    cult: '在冰上凿洞钓鱼，是北方冬天的乐趣。企鹅渔夫小屋周围的冰上有好几个洞。用装鱼的木箱把洞填上，让大家都能在冰湖上行走吧。',
    b1t: '推箱子', b1b: '<b>轻触</b>箱子，可以推的方向会出现箭头。<b>轻触箭头</b>，企鹅会绕到另一侧去推。把箱子往想推的方向<b>拖动</b>也可以推。', b1k: '推动箱子把洞填上', b1ok: '填上了！',
    tk: '像示范一样，把洞全部填上', ok: '完成了！', finB: '规则就这些。先从第1关开始，去冰湖上走走吧。' },
  'zh-TW': { intro: '什麼是企鵝滑滑', origin: '1980年代・日本（推箱類謎題）', players: '1人', time: '每題1〜10分鐘',
    hist: '把箱子推到指定位置的推箱類謎題，源自1980年代日本的電腦遊戲，並流傳到世界各地。冰上會滑的地板機關，也常出現在許多遊戲的解謎中。企鵝滑滑是把這兩者結合起來的原創謎題。',
    win: '推動箱子，把冰湖裡的洞全部填上就過關。推出的箱子會在冰上一直滑到停下。用最少的步數過關得★★★。',
    cult: '在冰上鑿洞釣魚，是北方冬天的樂趣。企鵝漁夫小屋周圍的冰上有好幾個洞。用裝魚的木箱把洞填上，讓大家都能在冰湖上行走吧。',
    b1t: '推箱子', b1b: '<b>輕觸</b>箱子，可以推的方向會出現箭頭。<b>輕觸箭頭</b>，企鵝會繞到另一側去推。把箱子往想推的方向<b>拖曳</b>也可以推。', b1k: '推動箱子把洞填上', b1ok: '填上了！',
    tk: '像示範一樣，把洞全部填上', ok: '完成了！', finB: '規則就這些。先從第1關開始，去冰湖上走走吧。' },
  ko: { intro: '펭귄 미끄럼이란', origin: '1980년대・일본(밀기 퍼즐)', players: '1명', time: '한 문제 1〜10분',
    hist: '짐을 밀어 옮기는 밀기 퍼즐은 1980년대 일본의 PC 게임에서 세계로 퍼졌습니다. 얼음 위에서 미끄러지는 바닥 장치도 많은 게임의 수수께끼에 쓰여 왔습니다. 펭귄 미끄럼은 이 둘을 합친 오리지널 퍼즐입니다.',
    win: '짐을 밀어 연못의 구멍을 모두 막으면 클리어. 민 짐은 멈출 때까지 얼음 위를 미끄러집니다. 가장 적은 횟수로 클리어하면 ★★★.',
    cult: '얼음에 구멍을 뚫고 물고기를 잡는 얼음낚시는 북쪽 나라 겨울의 즐거움입니다. 펭귄의 어부 오두막 주변 얼음에는 구멍이 여러 개 나 있어요. 물고기 나무 상자로 구멍을 막아 모두가 걸을 수 있는 연못으로 만들어요.',
    b1t: '짐 밀기', b1b: '짐을 <b>탭</b>하면 밀 수 있는 방향에 화살표가 나와요. <b>화살표를 탭</b>하면 펭귄이 반대쪽으로 돌아가서 밀어요. 밀고 싶은 방향으로 짐을 <b>드래그</b>해도 돼요.', b1k: '짐을 밀어 구멍을 막자', b1ok: '막았어요!',
    tk: '시범처럼 구멍을 모두 막자', ok: '해냈어요!', finB: '규칙은 여기까지. 스테이지 1부터 얼음 연못으로 나가 봐요.' },
  es: { intro: '¿Qué es Pingüino patinador?', origin: 'Años 80 · Japón (puzle de empujar)', players: '1 jugador', time: '1–10 min por reto',
    hist: 'Los puzles de empujar cajas hasta su sitio se extendieron por el mundo desde los videojuegos de ordenador japoneses de los años 80. Los suelos de hielo resbaladizo también se volvieron un truco habitual en los acertijos de muchos juegos. Pingüino patinador es un puzle original que junta las dos ideas.',
    win: 'Empuja las cajas y tapa todos los agujeros del estanque. Una caja empujada se desliza por el hielo hasta que algo la para. Supéralo con el mínimo de empujones para ★★★.',
    cult: 'Pescar por un agujero en el hielo es un placer del invierno en el norte. Alrededor de la cabaña de pesca de los pingüinos, el hielo está lleno de agujeros. Tápalos con las cajas de madera del pescado y deja un estanque por el que todos puedan caminar.',
    b1t: 'Empujar una caja', b1b: '<b>Toca</b> una caja y unas flechas muestran hacia dónde se puede empujar. <b>Toca una flecha</b>: el pingüino rodea la caja y la empuja. También puedes <b>arrastrar</b> la caja en la dirección que quieras.', b1k: 'Empuja la caja para tapar el agujero', b1ok: '¡Tapado!',
    tk: 'Como en el ejemplo, tapa todos los agujeros', ok: '¡Hecho!', finB: 'Esas son las reglas. Empieza por la fase 1 y sal al hielo.' },
  fr: { intro: 'La glissade du manchot, c’est quoi ?', origin: 'Années 1980 · Japon (casse-tête à pousser)', players: '1 joueur', time: '1 à 10 min par défi',
    hist: 'Les casse-tête où l’on pousse des caisses à leur place sont partis des jeux d’ordinateur japonais des années 1980 pour gagner le monde. Les sols de glace glissante sont aussi devenus une astuce classique des énigmes de nombreux jeux. La glissade du manchot est un casse-tête original qui réunit les deux.',
    win: 'Poussez les caisses et bouchez tous les trous de l’étang. Une caisse poussée glisse sur la glace jusqu’à ce qu’un obstacle l’arrête. Réussissez avec le moins de poussées pour ★★★.',
    cult: 'Pêcher par un trou dans la glace est un plaisir d’hiver du Grand Nord. Autour de la cabane de pêche des manchots, la glace est percée de trous. Bouchez-les avec les caisses de poisson en bois pour que tous puissent marcher sur l’étang.',
    b1t: 'Pousser une caisse', b1b: '<b>Touchez</b> une caisse : des flèches montrent dans quels sens la pousser. <b>Touchez une flèche</b> : le manchot fait le tour et pousse. Vous pouvez aussi <b>faire glisser</b> la caisse dans le sens voulu.', b1k: 'Poussez la caisse pour boucher le trou', b1ok: 'Bouché !',
    tk: 'Comme dans l’exemple, bouchez tous les trous', ok: 'Réussi !', finB: 'Voilà toutes les règles. Commencez par le niveau 1 et partez sur la glace.' },
  pt: { intro: 'O que é Pinguim deslizante?', origin: 'Anos 1980 · Japão (quebra-cabeça de empurrar)', players: '1 jogador', time: '1–10 min por desafio',
    hist: 'Os quebra-cabeças de empurrar caixas até o lugar certo se espalharam pelo mundo a partir dos jogos de computador japoneses dos anos 1980. Pisos de gelo escorregadio também viraram um truque comum nos enigmas de muitos jogos. Pinguim deslizante é um quebra-cabeça original que junta os dois.',
    win: 'Empurre as caixas e tape todos os buracos do lago. A caixa empurrada desliza no gelo até algo pará-la. Vença com o mínimo de empurrões para ★★★.',
    cult: 'Pescar por um buraco no gelo é um prazer do inverno no extremo norte. Em volta da cabana de pesca dos pinguins, o gelo está cheio de buracos. Tape-os com as caixas de madeira do peixe e deixe um lago por onde todos possam andar.',
    b1t: 'Empurrar uma caixa', b1b: '<b>Toque</b> numa caixa e setas mostram para onde dá para empurrar. <b>Toque numa seta</b>: o pinguim dá a volta e empurra. Também dá para <b>arrastar</b> a caixa na direção desejada.', b1k: 'Empurre a caixa para tapar o buraco', b1ok: 'Tapado!',
    tk: 'Como no exemplo, tape todos os buracos', ok: 'Pronto!', finB: 'Essas são as regras. Comece pela fase 1 e vá para o gelo.' },
  de: { intro: 'Was ist die Pinguin-Rutschpartie?', origin: '1980er · Japan (Schieberätsel)', players: '1 Spieler', time: '1–10 Min. pro Rätsel',
    hist: 'Rätsel, in denen man Kisten an ihren Platz schiebt, verbreiteten sich ab den japanischen Computerspielen der 1980er in die ganze Welt. Auch rutschige Eisböden wurden zu einem beliebten Kniff in den Rätseln vieler Spiele. Die Pinguin-Rutschpartie ist ein eigenes Rätsel, das beides verbindet.',
    win: 'Stoß die Kisten und stopf alle Löcher im Teich. Eine gestoßene Kiste rutscht übers Eis, bis etwas sie stoppt. Mit den wenigsten Stößen gibt es ★★★.',
    cult: 'Eisangeln durch ein Loch im Eis ist ein Winterspaß im hohen Norden. Rund um die Fischerhütte der Pinguine ist das Eis voller Löcher. Stopf sie mit den hölzernen Fischkisten, damit alle über den Teich laufen können.',
    b1t: 'Eine Kiste stoßen', b1b: '<b>Tippe</b> eine Kiste an: Pfeile zeigen, wohin sie sich stoßen lässt. <b>Tippe einen Pfeil</b>: Der Pinguin läuft herum und stößt. Du kannst die Kiste auch in die gewünschte Richtung <b>ziehen</b>.', b1k: 'Stoß die Kiste und stopf das Loch', b1ok: 'Gestopft!',
    tk: 'Wie im Beispiel: alle Löcher stopfen', ok: 'Geschafft!', finB: 'Das sind alle Regeln. Fang mit Stufe 1 an und ab aufs Eis.' },
  ru: { intro: 'Что такое «Пингвин на льду»?', origin: '1980-е · Япония (головоломка-толкалка)', players: '1 игрок', time: '1–10 мин на задачу',
    hist: 'Головоломки, где ящики толкают на места, разошлись по миру из японских компьютерных игр 1980-х. Скользкий лёд тоже стал любимым приёмом в загадках многих игр. «Пингвин на льду» — оригинальная головоломка, соединяющая обе идеи.',
    win: 'Толкайте ящики и закройте все лунки в пруду. Толкнутый ящик скользит по льду, пока что-то его не остановит. Пройдите за минимум толчков ради ★★★.',
    cult: 'Подлёдная рыбалка через лунку — зимняя радость севера. Вокруг рыбацкой хижины пингвинов лёд весь в лунках. Закройте их деревянными ящиками для рыбы, чтобы по пруду могли ходить все.',
    b1t: 'Толкнуть ящик', b1b: '<b>Коснитесь</b> ящика — стрелки покажут, куда его можно толкнуть. <b>Коснитесь стрелки</b>: пингвин обойдёт ящик и толкнёт. Можно и <b>потянуть</b> ящик в нужную сторону.', b1k: 'Толкните ящик и закройте лунку', b1ok: 'Закрыто!',
    tk: 'Как в примере, закройте все лунки', ok: 'Готово!', finB: 'Вот и все правила. Начните с этапа 1 и выходите на лёд.' },
  tr: { intro: 'Kaygan Penguen nedir?', origin: '1980’ler · Japonya (itme bulmacası)', players: '1 oyuncu', time: 'Bulmaca başına 1–10 dk',
    hist: 'Kutuları yerine iten bulmacalar 1980’lerin Japon bilgisayar oyunlarından dünyaya yayıldı. Kaygan buz zeminler de birçok oyunun bulmacalarında sevilen bir hile oldu. Kaygan Penguen ikisini birleştiren özgün bir bulmaca.',
    win: 'Sandıkları it ve göletteki tüm delikleri kapat. İtilen sandık bir şey durdurana dek buzda kayar. En az itişle bitirince ★★★.',
    cult: 'Buzdaki bir delikten balık tutmak, uzak kuzeyin kış keyfidir. Penguenlerin balıkçı kulübesinin çevresinde buz delik deşik. Onları ahşap balık sandıklarıyla kapat ve herkesin yürüyebileceği bir gölet yap.',
    b1t: 'Sandık itmek', b1b: 'Bir sandığa <b>dokun</b>: oklar hangi yönlere itilebileceğini gösterir. <b>Bir oka dokun</b>: penguen dolaşıp iter. Sandığı istediğin yöne <b>sürükleyebilirsin</b> de.', b1k: 'Sandığı itip deliği kapat', b1ok: 'Kapandı!',
    tk: 'Örnekteki gibi tüm delikleri kapat', ok: 'Oldu!', finB: 'Kurallar bu kadar. 1. aşamadan başla ve buza çık.' },
  id: { intro: 'Apa itu Pinguin Meluncur?', origin: '1980-an · Jepang (teka-teki dorong)', players: '1 pemain', time: '1–10 mnt per soal',
    hist: 'Teka-teki mendorong kotak ke tempatnya menyebar ke seluruh dunia dari gim komputer Jepang tahun 1980-an. Lantai es yang licin juga menjadi trik favorit dalam teka-teki banyak gim. Pinguin Meluncur adalah teka-teki orisinal yang menggabungkan keduanya.',
    win: 'Dorong peti dan tutup semua lubang di kolam. Peti yang didorong meluncur di atas es sampai ada yang menahannya. Selesaikan dengan dorongan paling sedikit untuk ★★★.',
    cult: 'Memancing lewat lubang di es adalah kesenangan musim dingin di utara. Di sekitar pondok nelayan para pinguin, es penuh lubang. Tutup dengan peti kayu ikan agar semua bisa berjalan di kolam.',
    b1t: 'Mendorong peti', b1b: '<b>Ketuk</b> peti, lalu panah menunjukkan arah yang bisa didorong. <b>Ketuk panah</b>: pinguin memutar ke sisi lain dan mendorong. Kamu juga bisa <b>menyeret</b> peti ke arah yang diinginkan.', b1k: 'Dorong peti untuk menutup lubang', b1ok: 'Tertutup!',
    tk: 'Seperti contoh, tutup semua lubang', ok: 'Berhasil!', finB: 'Itu semua aturannya. Mulai dari tahap 1 dan pergilah ke atas es.' },
  hi: { intro: 'फिसलता पेंगुइन क्या है?', origin: '1980 का दशक · जापान (धक्का पहेली)', players: '1 खिलाड़ी', time: 'हर पहेली 1–10 मिनट',
    hist: 'बक्सों को धकेलकर जगह पर पहुँचाने वाली पहेलियाँ 1980 के दशक के जापानी कंप्यूटर खेलों से दुनिया भर में फैलीं। फिसलन भरी बर्फ़ के फ़र्श भी कई खेलों की पहेलियों की पसंदीदा चाल बने। फिसलता पेंगुइन इन दोनों को जोड़ने वाली एक मौलिक पहेली है।',
    win: 'बक्से धकेलें और तालाब के सारे छेद भर दें। धकेला गया बक्सा बर्फ़ पर तब तक फिसलता है जब तक कुछ उसे रोक न दे। सबसे कम धक्कों में हल करें तो ★★★।',
    cult: 'बर्फ़ में छेद करके मछली पकड़ना सुदूर उत्तर की सर्दियों का आनंद है। पेंगुइनों की मछली वाली झोपड़ी के चारों ओर बर्फ़ में कई छेद हैं। उन्हें मछली के लकड़ी के बक्सों से भरें ताकि सब तालाब पर चल सकें।',
    b1t: 'बक्सा धकेलें', b1b: 'बक्से पर <b>टैप</b> करें: तीर दिखाते हैं कि उसे किधर धकेल सकते हैं। <b>तीर पर टैप</b> करें: पेंगुइन घूमकर दूसरी तरफ़ जाता है और धकेलता है। बक्से को चाही दिशा में <b>खींच</b> भी सकते हैं।', b1k: 'बक्सा धकेलकर छेद भरें', b1ok: 'भर गया!',
    tk: 'उदाहरण की तरह सारे छेद भरें', ok: 'हो गया!', finB: 'नियम इतने ही हैं। स्टेज 1 से शुरू करें और बर्फ़ पर निकल पड़ें।' },
  ar: { intro: 'ما هي لعبة البطريق المنزلق؟', origin: 'الثمانينيات · اليابان (لغز الدفع)', players: 'لاعب واحد', time: '1–10 دقائق للغز',
    hist: 'انتشرت ألغاز دفع الصناديق إلى أماكنها في العالم من ألعاب الحاسوب اليابانية في الثمانينيات. وصارت أرضيات الجليد الزلق أيضًا حيلة محبوبة في ألغاز ألعاب كثيرة. البطريق المنزلق لغز أصلي يجمع الفكرتين.',
    win: 'ادفع الصناديق وسدّ كل ثقوب البركة. الصندوق المدفوع ينزلق على الجليد حتى يوقفه شيء. أنهِها بأقل عدد من الدفعات لتنال ★★★.',
    cult: 'الصيد من ثقب في الجليد متعة شتوية في أقصى الشمال. حول كوخ صيد البطاريق يمتلئ الجليد بالثقوب. سدّها بصناديق السمك الخشبية ليمشي الجميع على البركة.',
    b1t: 'ادفع صندوقًا', b1b: '<b>المس</b> صندوقًا فتُظهر الأسهم الاتجاهات التي يمكن دفعه إليها. <b>المس سهمًا</b>: يدور البطريق إلى الجهة الأخرى ويدفع. ويمكنك أيضًا <b>سحب</b> الصندوق في الاتجاه الذي تريده.', b1k: 'ادفع الصندوق لتسد الثقب', b1ok: 'انسدّ!',
    tk: 'كما في المثال، سدّ كل الثقوب', ok: 'تم!', finB: 'هذه كل القواعد. ابدأ بالمرحلة 1 واخرج إلى الجليد.' },
};
const w = k => (W[A.LANG] || W.en)[k] || W.en[k];
const U = {
  ja: { prev: '前へ', next: '次へ', close: '閉じる', again: 'もう一度', demo: 'お手本', turn: 'あなたの番', replay: 'お手本を見る', finT: '準備ができました！', play: 'ステージで遊ぶ', step: 'ステップ', hist: '歴史', winL: '勝ち方', cultL: '文化', originL: '発祥', playersL: '人数', timeL: '1問の目安' },
  en: { prev: 'Back', next: 'Next', close: 'Close', again: 'Try again', demo: 'Example', turn: 'Your turn', replay: 'Watch the example', finT: 'You’re ready!', play: 'Play the stages', step: 'Step', hist: 'History', winL: 'How to win', cultL: 'Culture', originL: 'Origin', playersL: 'Players', timeL: 'Time per puzzle' },
  zh: { prev: '上一步', next: '下一步', close: '关闭', again: '再试一次', demo: '示范', turn: '轮到你了', replay: '看示范', finT: '准备好了！', play: '去闯关', step: '步骤', hist: '历史', winL: '胜利条件', cultL: '文化', originL: '起源', playersL: '人数', timeL: '每题时长' },
  'zh-TW': { prev: '上一步', next: '下一步', close: '關閉', again: '再試一次', demo: '示範', turn: '輪到你了', replay: '看示範', finT: '準備好了！', play: '去闖關', step: '步驟', hist: '歷史', winL: '勝利條件', cultL: '文化', originL: '起源', playersL: '人數', timeL: '每題時間' },
  ko: { prev: '이전', next: '다음', close: '닫기', again: '다시 하기', demo: '시범', turn: '내 차례', replay: '시범 보기', finT: '준비 완료!', play: '스테이지 하러 가기', step: '단계', hist: '역사', winL: '승리 조건', cultL: '문화', originL: '기원', playersL: '인원', timeL: '한 문제 시간' },
  es: { prev: 'Atrás', next: 'Siguiente', close: 'Cerrar', again: 'Otra vez', demo: 'Ejemplo', turn: 'Tu turno', replay: 'Ver el ejemplo', finT: '¡Listo!', play: 'Jugar las fases', step: 'Paso', hist: 'Historia', winL: 'Cómo ganar', cultL: 'Cultura', originL: 'Origen', playersL: 'Jugadores', timeL: 'Tiempo por reto' },
  fr: { prev: 'Retour', next: 'Suivant', close: 'Fermer', again: 'Réessayer', demo: 'Exemple', turn: 'À vous', replay: 'Voir l’exemple', finT: 'Vous êtes prêt !', play: 'Jouer les niveaux', step: 'Étape', hist: 'Histoire', winL: 'Comment gagner', cultL: 'Culture', originL: 'Origine', playersL: 'Joueurs', timeL: 'Durée par défi' },
  pt: { prev: 'Voltar', next: 'Próximo', close: 'Fechar', again: 'De novo', demo: 'Exemplo', turn: 'Sua vez', replay: 'Ver o exemplo', finT: 'Tudo pronto!', play: 'Jogar as fases', step: 'Passo', hist: 'História', winL: 'Como vencer', cultL: 'Cultura', originL: 'Origem', playersL: 'Jogadores', timeL: 'Tempo por desafio' },
  de: { prev: 'Zurück', next: 'Weiter', close: 'Schließen', again: 'Nochmal', demo: 'Vorführung', turn: 'Du bist dran', replay: 'Vorführung ansehen', finT: 'Bereit!', play: 'Zu den Stufen', step: 'Schritt', hist: 'Geschichte', winL: 'So gewinnt man', cultL: 'Kultur', originL: 'Herkunft', playersL: 'Spieler', timeL: 'Zeit pro Rätsel' },
  ru: { prev: 'Назад', next: 'Далее', close: 'Закрыть', again: 'Ещё раз', demo: 'Пример', turn: 'Ваш ход', replay: 'Смотреть пример', finT: 'Всё готово!', play: 'К уровням', step: 'Шаг', hist: 'История', winL: 'Как победить', cultL: 'Культура', originL: 'Происхождение', playersL: 'Игроки', timeL: 'Время на задачу' },
  tr: { prev: 'Geri', next: 'İleri', close: 'Kapat', again: 'Tekrar dene', demo: 'Örnek', turn: 'Sıra sende', replay: 'Örneği izle', finT: 'Hazırsın!', play: 'Aşamalara git', step: 'Adım', hist: 'Tarih', winL: 'Nasıl kazanılır', cultL: 'Kültür', originL: 'Köken', playersL: 'Oyuncular', timeL: 'Bulmaca başına süre' },
  id: { prev: 'Kembali', next: 'Lanjut', close: 'Tutup', again: 'Coba lagi', demo: 'Contoh', turn: 'Giliranmu', replay: 'Lihat contoh', finT: 'Kamu siap!', play: 'Main tahapnya', step: 'Langkah', hist: 'Sejarah', winL: 'Cara menang', cultL: 'Budaya', originL: 'Asal', playersL: 'Pemain', timeL: 'Waktu per teka-teki' },
  hi: { prev: 'पीछे', next: 'आगे', close: 'बंद करें', again: 'फिर से', demo: 'उदाहरण', turn: 'आपकी बारी', replay: 'उदाहरण देखें', finT: 'आप तैयार हैं!', play: 'स्टेज खेलें', step: 'चरण', hist: 'इतिहास', winL: 'जीत कैसे', cultL: 'संस्कृति', originL: 'उद्गम', playersL: 'खिलाड़ी', timeL: 'प्रति पहेली समय' },
  ar: { prev: 'السابق', next: 'التالي', close: 'إغلاق', again: 'أعد المحاولة', demo: 'مثال', turn: 'دورك', replay: 'شاهد المثال', finT: 'أنت جاهز!', play: 'العب المراحل', step: 'الخطوة', hist: 'التاريخ', winL: 'طريقة الفوز', cultL: 'الثقافة', originL: 'الأصل', playersL: 'اللاعبون', timeL: 'وقت اللغز' },
};
const u = k => (U[A.LANG] || U.en)[k] || U.en[k];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
const T = k => A.t(k);
// the boards of the pages (each checked by tools/test.js: a way exists, and the page's idea is on it)
const rows = r => ({ n: r.length, b: r.join('') });
const PZ = {
  b1: rows(['.....', '.....', 'P.B.o', '.....', '.....']),
  p: rows(['..o..', '.....', '..B..', '.....', 'P....']),
  s: rows(['.o.#.', '.....', 'B..B.', '.....', '..P..']),
  o: rows(['...P#', '...B.', 'oB...', '.....', '.##.o']),
  t: rows(['...#..', '......', '.B..#.', '#..B..', 'P.o...', '.o...#']),
  hero: rows(['#.#..P', '#.....', '...B.B', '.....o', '....B.', '.o..#.']),
};
// pages: t/b/k/ok = word keys (W) or, for the ideas, the game's own words (rule.x / rule.x.l)
const PAGES = [
  { id: 'intro' },
  { id: 'b1', t: 'b1t', b: 'b1b', k: 'b1k', ok: 'b1ok' },
  { id: 'p', r: 'p' }, { id: 's', r: 's' }, { id: 'o', r: 'o' }, { id: 't', r: 't' },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = P => P.r ? w('tk') : w(P.k), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-floe-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* the view (ひとふでライン's course): a paper stage with the real board on one side (on PC the left half of the dialog, on phones between
   the text and the task), the words on the other, the steps as a line of dots. Every board page first SHOWS (the marks go down in
   the order they are read, a ghost fingertip taps each ★; the line a step is read from glows gold), then hands the board over (「あなたの番」). */
let page = 0, gen = 0, live = null, built = false, dir = 1, hero = null;
const R = {};
function build() {
  const m = $('#rulesBody');
  m.innerHTML = `<div class="hfr" dir="auto">
    <div class="hfr-stage"><div class="hfr-board"></div><span class="hfr-mode"><i></i><b></b></span><button type="button" class="hfr-replay" hidden></button></div>
    <header class="hfr-top"><div class="hfr-k"><span class="hfr-sl"></span><b class="hfr-n"></b><i class="hfr-of"></i></div>
      <button type="button" class="hfr-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <nav class="hfr-prog"><i class="hfr-track"></i><i class="hfr-fill"></i>${PAGES.map((p, i) => `<button type="button" data-go="${i}"><span>${p.id === '_finish' ? '★' : i + 1}</span></button>`).join('')}</nav></header>
    <div class="hfr-copy"><div class="hfr-head"></div><div class="hfr-tk"></div></div>
    <footer class="hfr-nav"><button type="button" class="hfr-prev"></button><button type="button" class="hfr-next go"></button></footer></div>`;
  ['stage', 'board', 'mode', 'replay', 'top', 'sl', 'n', 'of', 'x', 'prog', 'fill', 'copy', 'head', 'tk', 'nav', 'prev', 'next'].forEach(k => R[k] = m.querySelector('.hfr-' + k));
  R.root = m.querySelector('.hfr');
  R.prog.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
  // a press that lands just after the page turned by itself (a solved board moves on after 2.4 s) is not taken as a second 「次へ」
  // (2026-12-05: on a phone the finger came down as the page changed and a whole step was skipped)
  R.prev.onclick = () => { if (Date.now() - goT > 700) go(page - 1); }; R.next.onclick = () => { if (Date.now() - goT > 700) go(page + 1); }; R.x.onclick = () => close();
  R.replay.onclick = () => { const P = PAGES[page]; if (live) runDemo(P, gen); };
  let sx = null;
  R.root.addEventListener('touchstart', e => { sx = e.target.closest('.hfr-stage, button') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  R.root.addEventListener('touchend', e => { if (!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(page + ((dx < 0) !== (document.documentElement.lang === 'ar') ? 1 : -1)); }, { passive: true });
  new ResizeObserver(() => { fitText(); moreMark(); }).observe(R.root);
  [R.head, R.copy].forEach(el => el.addEventListener('scroll', moreMark, { passive: true }));
  built = true;
}
// the words that do not fit scroll; while there is more below, their lower edge fades (.more) so a reader sees the rest is there
function moreMark() { if (!R.root) return; [R.head, R.copy].forEach(el => { const cs = getComputedStyle(el), sc = cs.display !== 'contents' && /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2; el.classList.toggle('more', sc && el.scrollTop + el.clientHeight < el.scrollHeight - 4); }); }
let fitW = 0;
function fitText() {
  if (!R.root || getComputedStyle(R.copy).display !== 'contents') { if (R.root) R.root.style.removeProperty('--txh'); fitW = 0; return; }
  const wd = R.head.clientWidth; if (!wd || wd === fitW) return; fitW = wd;
  const pr = document.createElement('div'); pr.className = 'hfr-head'; pr.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${wd}px;height:auto`;
  R.root.appendChild(pr); let mx = 0;
  PAGES.forEach((P, i) => { if (!P.t && !P.r) return; pr.innerHTML = headHtml(P, i); mx = Math.max(mx, pr.offsetHeight); });
  pr.remove(); R.root.style.setProperty('--txh', mx + 'px');
}
const two = i => String(i).padStart(2, '0');
function headHtml(P, i) { return `<div class="hfr-num" aria-hidden="true">${two(i + 1)}</div><h2>${P.r ? `<i class="hfr-ric">${ICON[P.r] || ''}</i>` : ''}${TW(pt(P))}</h2><div class="hfr-body">${TW(pb(P))}</div>`; }
const ICON = A.RULE_IC || {};
const inkGrad = () => { const c = HB.stops(0, 0).map(v => `rgb(${v.map(x => Math.round(x)).join(',')})`); return `linear-gradient(90deg,${c.join(',')})`; };
function render() {
  const my = ++gen, P = PAGES[page], n = PAGES.length - 2, d = done();
  stopBoard();
  R.root.style.setProperty('--inkg', inkGrad());
  R.root.className = 'hfr' + (P.id === 'intro' ? ' is-intro' : P.id === '_finish' ? ' is-fin' : ' is-board');
  R.root.style.setProperty('--dx', (dir * 18) + 'px');
  R.sl.textContent = u('step'); R.n.textContent = P.id === '_finish' ? '★' : page + 1; R.of.textContent = P.id !== '_finish' ? '/ ' + (n + 1) : '';
  R.x.setAttribute('aria-label', u('close')); R.x.title = u('close');
  R.prev.textContent = u('prev'); R.prev.disabled = page === 0;
  R.next.textContent = u('next'); R.next.hidden = P.id === '_finish';
  R.prog.style.setProperty('--f', page / (PAGES.length - 1));
  R.prog.querySelectorAll('[data-go]').forEach((b, i) => { b.className = (i === page ? 'cur ' : '') + (d[PAGES[i].id] ? 'ok' : ''); b.setAttribute('aria-label', `${u('step')} ${i + 1}`); if (i === page) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  R.mode.hidden = P.id === 'intro' || P.id === '_finish'; R.replay.hidden = true; R.replay.textContent = '↺ ' + u('replay');
  R.tk.innerHTML = '';
  if (P.id === 'intro') {
    mark('intro');
    R.head.innerHTML = `<h2>${esc(w('intro'))}</h2><div class="hfr-facts"><span><small>${esc(u('originL'))}</small>${esc(w('origin'))}</span><span><small>${esc(u('playersL'))}</small>${esc(w('players'))}</span><span><small>${esc(u('timeL'))}</small>${esc(w('time'))}</span></div>` +
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="8.5" y="8.5" width="7" height="7" rx="1.2"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    heroBoard(my, false);
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(w('finB'))}</p></div><div class="hfr-fin"><button type="button" class="go" data-act="play">${esc(u('play'))}</button><button type="button" data-act="close">${esc(u('close'))}</button></div>`;
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    heroBoard(my, true);
  } else {
    R.head.innerHTML = headHtml(P, page);
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"/></svg><span>${TW(pk(P))}</span></div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
    R.tk.querySelector('.hfr-again').onclick = () => { if (live) turn(P, my); };
    startBoard(P, my, !!d[P.id]);
  }
  [R.head, R.tk, R.board].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  fitText(); R.head.scrollTop = 0; R.copy.scrollTop = 0; moreMark(); requestAnimationFrame(moreMark);
}
let goT = 0;
function go(i) { if (i < 0 || i >= PAGES.length || i === page) return; goT = Date.now(); dir = Math.sign(i - page) * (document.documentElement.lang === 'ar' ? -1 : 1); page = i; render(); }
function say(msg, cls) { const f = R.tk.querySelector('.hfr-fb'); if (!f) return; const s = f.firstElementChild; s.className = cls || ''; s.innerHTML = msg ? TW(msg) : ''; f.classList.toggle('on', !!msg); }
function setMode(m) { R.mode.dataset.m = m; R.mode.querySelector('b').textContent = u(m); R.replay.hidden = m !== 'turn'; }

// ---------------------------------------------------------- the board of a page
// ---------------------------------------------------------- the board of a page
let demoOn = false;
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => demoOn ? undefined : f.apply(A.SND, a); } });
// the largest cell of the course's board: never less than a third of the stage (shared/pcscale.js RuleBoard), so small examples fill it
const RBC = cap => window.RuleBoard ? RuleBoard.cell(R.board, cap) : cap || 96;
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } if (hero) { hero.b.destroy(); hero = null; } }
const SCN = ['noon', 'noon', 'mint', 'dawn', 'snowy', 'dusk', 'noon'];
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 110 : 120 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58,
    theme: SCN[page] || 'noon', sound: SND, haptics: () => !demoOn && A.DB.vib, fast: () => !!A.DB.fast, oneTap: () => !!A.DB.one,
    onMove: (st, ev) => { if (demoOn || !live) return;
      if (ev.type === 'cant') { say(T(ev.why === 'stuck' ? 'g.stuck' : ev.why === 'walk' ? 'g.nowalk' : 'g.noreach'), 'ng'); return; }
      if (ev.type === 'shove') { live.b.clearHint(); if (!HE.done(live.P, st) && HE.solve(live.P, st, { max: 20000 }).o < 0) { say(T('g.dead'), 'ng'); R.tk.querySelector('.hfr-again').hidden = false; } else say(''); } },
    onDone: () => { if (demoOn || gen !== my) return; mark(P.id); say(pok(P), 'ok');
      const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
      setTimeout(() => { if (gen === my) go(page + 1); }, 2400); } });
  live = { b, P: HE.parse(PZ[P.id]), page: P };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P); if (cleared) turn(P, my); else runDemo(P, my); });
}
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
  // the first shove glows until it is made (the shove page and the slide page: the board is new)
  if (P.id === 'b1' || P.id === 'p') { const r = HE.solve(live.P); if (r.sol && r.sol[0]) live.b.hintAt(r.sol[0][0], r.sol[0][1]); }
}
/* the example: the fewest way, one shove at a time — the fingertip taps the crate (its arrows show), then the end of the arrow; the
   penguin walks round and shoves. The trap page first shows a wrong shove (it sticks), then undoes it and plays the way. */
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); finger(null);
  const b = live.b, Pz = live.P, sol = HE.solve(Pz).sol;
  if (!sol) return turn(P, my);
  await sleep(600); if (!alive()) return;
  const tapAt = async (i, j) => { const [x, y] = b.localXY(i); finger([x, y], true); await sleep(380); if (!alive()) return false; finger([x, y], false, true); await sleep(150); if (!alive()) return false;
    b.select(i); finger([x, y]); await sleep(560); if (!alive()) return false; const [x2, y2] = b.localXY(j); finger([x2, y2]); await sleep(420); if (!alive()) return false; finger([x2, y2], false, true); await sleep(150); return alive(); };
  const shove = async (p, d) => { const r = HE.shoveResult(Pz, b.state, p, d); if (!r) return false; if (!await tapAt(p, r.to)) return false; finger(null); b.demoShove(p, d); while (alive() && b.busy) await sleep(80); await sleep(420); return alive(); };
  if (P.id === 't') {   // a tempting shove that leaves a crate stuck
    const st = b.state, bad = HE.shoves(Pz, st).find(m => { const c = HE.clone(st); HE.shove(Pz, c, m.p, m.d); return HE.solve(Pz, c, { max: 20000 }).o < 0; });
    if (bad) { if (!await shove(bad.p, bad.d)) return; say(T('g.dead'), 'ng'); await sleep(1800); if (!alive()) return; b.undo(); say(''); await sleep(700); if (!alive()) return; }
  }
  for (const [p, d] of sol) { if (!await shove(p, d)) return; }
  await sleep(1800); if (!alive()) return;
  turn(P, my);
}
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a small pond the penguin clears on its own (silent), then starts again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero), sol = HE.solve(Pz).sol || [];
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'dusk' : 'noon', sound: null, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
  hero = { b };
  const loop = async () => { for (const [p, d] of sol) { await sleep(fin ? 300 : 700); if (gen !== my || !hero) return; while (b.busy) { await sleep(80); if (gen !== my || !hero) return; } b.demoShove(p, d); } };
  requestAnimationFrame(() => { if (gen !== my) return; b.load(Pz); setTimeout(loop, 500); });
}
function playNow() { close(0, () => { const G = A.G; if (!G && document.body.dataset.screen === 'home') { const b = document.getElementById('heroGo'); if (b) b.click(); } }); }

function open(p) {
  const wrap = $('#rulesWrap'); wrap.hidden = false; histOpen(); requestAnimationFrame(() => wrap.classList.add('on'));
  if (!built) build();
  dir = 1; page = Math.max(0, Math.min(PAGES.length - 1, p | 0)); render();
}
// history (2026-12-04 ユーザー「戻るボタンが効かない」): the rules course is a layer with its own history entry, like the dialogs — the
// browser's back (the iPhone's edge swipe) closes it and nothing else (before, the screen under it changed while it stayed open, or
// the page was left from home); ✕ / the backdrop / Esc take the entry off again. then: what to do once the entry is gone (a screen
// it opens is pushed on the right entry — a back still on its way would take that new entry off instead)
let rHist = false, rId = '', rSkip = 0, rThen = null;
function histOpen() {
  if (rHist) return;
  try {
    rId = 'rl' + Date.now(); const st = history.state || {}, mw = document.getElementById('mw');
    // opened from a dialog that has just closed (the result card's 「ルール」): its entry, still there, becomes the course's
    if (st.hfModal && mw && mw.hidden) { const s2 = Object.assign({}, st, { hfRules: rId, mTop: rId }); delete s2.hfModal; history.replaceState(s2, ''); }
    else history.pushState(Object.assign({}, st, { hfRules: rId, mTop: rId }), '');
    rHist = true;
  } catch (e) {}
}
function runThen() { const f = rThen; rThen = null; if (f) f(); }
function close(how, then) {
  gen++; stopBoard(); const wrap = $('#rulesWrap'); wrap.classList.remove('on'); wrap.hidden = true;
  const had = rHist; rHist = false; rThen = typeof then === 'function' ? then : null;
  if (how !== 'pop' && had && history.state && history.state.hfRules === rId) { rSkip = Date.now(); history.back(); setTimeout(runThen, 700); }
  else runThen();
}
addEventListener('popstate', e => {
  if (rSkip) { const t = rSkip; rSkip = 0; if (Date.now() - t < 1500) { e.stopImmediatePropagation(); runThen(); return; } }   // our own back (time-bounded: never left waiting)
  if (!rHist || (history.state && history.state.hfRules === rId)) return;
  if (visible()) { e.stopImmediatePropagation(); close('pop'); } else rHist = false;
}, true);
function visible() { const wr = $('#rulesWrap'); return wr && !wr.hidden; }
$('#rulesWrap').addEventListener('click', e => { if (e.target.id === 'rulesWrap') close(); });
document.addEventListener('keydown', e => {
  if (!visible() || e.altKey || e.ctrlKey || e.metaKey) return;
  const rtl = document.documentElement.lang === 'ar';
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? -1 : 1)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? 1 : -1)); }
}, true);
window.FloeRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
