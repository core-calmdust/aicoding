/* =====================================================================
   モグラたたきリバーシ (Mole Whack Reversi) on the 3D table — real time, no turns (3D only: no 2D page).
   · Rules, spawner, AI: ../board/molereversi/engine.js (MoleEngine). Board, moles, hammers: Table3D.MODELS.molereversi
     (atlas/models/molereversi.js). Spec: claude/molereversi-spec.md.
   · You are black, the AI white. Moles pop out of the squares where somebody can play; the helmet says whose: black, white, or
     half and half (both). Tap / click a mole of your colour → your disc goes in and flips, as in reversi. A mole of the other
     colour only → it ducks, but your hammer is stunned for a moment. A move ahead of the other side → your hammer waits until
     they hit (or have had their chances). Neither side can play → more discs wins.
   · The page's clock is performance.now (shared/focusgate.js freezes it with the window), so the game pauses by itself.
   ===================================================================== */
(function () {
  'use strict';
  const LG = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  // [ja, en, zh, zh-TW, ko, es, fr, pt, de, ru, tr, id, hi, ar]
  const S = {
    you: ['あなた', 'You', '你', '你', '나', 'Tú', 'Toi', 'Você', 'Du', 'Вы', 'Sen', 'Kamu', 'आप', 'أنت'],
    ai: ['AI', 'AI', 'AI', 'AI', 'AI', 'IA', 'IA', 'IA', 'KI', 'ИИ', 'YZ', 'AI', 'AI', 'الذكاء'],
    free: ['1波に1回！よく選んで叩こう', 'One whack a wave: pick well!', '每波1次！选好再敲', '每波1次！選好再敲', '웨이브마다 1번! 잘 골라 때리자', 'Un golpe por oleada: ¡elige bien!', 'Un coup par vague : choisis bien !', 'Um golpe por onda: escolha bem!', 'Ein Schlag pro Welle: gut wählen!', 'Один удар за волну: выбирайте!', 'Dalga başına tek vuruş: iyi seç!', 'Satu pukulan per gelombang: pilih baik!', 'हर लहर में एक वार: सोचकर चुनो!', 'ضربة لكل موجة: أحسن الاختيار!'],
    chance: ['AIはもう叩いた。じっくり選ぼう', 'The AI has whacked: take your pick', 'AI已经敲了，慢慢挑', 'AI已經敲了，慢慢挑', 'AI는 이미 때렸어. 천천히 골라', 'La IA ya golpeó: elige con calma', 'L’IA a tapé : choisis tranquille', 'A IA já bateu: escolha com calma', 'Die KI hat gehauen: wähl in Ruhe', 'ИИ уже ударил: выбирайте спокойно', 'YZ vurdu: sakince seç', 'AI sudah memukul: pilih dengan tenang', 'AI मार चुका: आराम से चुनो', 'ضرب الذكاء: اختر بهدوء'],
    wait: ['叩いた！次の波を待とう', 'Whacked! Wait for the next wave', '敲过了！等下一波', '敲過了！等下一波', '때렸다! 다음 웨이브를 기다려', '¡Golpeado! Espera la próxima oleada', 'Tapé ! Attends la vague suivante', 'Batido! Espere a próxima onda', 'Gehauen! Warte auf die nächste Welle', 'Есть удар! Ждите следующую волну', 'Vurdun! Sonraki dalgayı bekle', 'Sudah! Tunggu gelombang berikutnya', 'मार दिया! अगली लहर का इंतज़ार करो', 'ضربت! انتظر الموجة التالية'],
    stun: ['ピヨピヨ… ハンマーが止まった', 'Dizzy! Your hammer is stuck', '晕了！锤子停住了', '暈了！槌子停住了', '어질어질… 망치가 멈췄다', '¡Mareo! El martillo se atasca', 'Étourdi ! Ton marteau est bloqué', 'Tonto! O martelo travou', 'Schwindelig! Hammer blockiert', 'Голова кругом! Молоток застрял', 'Sersem! Çekiç takıldı', 'Pusing! Palumu macet', 'चक्कर! हथौड़ा अटक गया', 'دوار! المطرقة توقفت'],
    wrong: ['相手のモグラをつぶした！この波はおしまい', 'You squashed their mole! That was your whack', '敲掉了对手的鼹鼠！这一波结束', '敲掉了對手的鼴鼠！這一波結束', '상대 두더지를 눌렀다! 이번 웨이브는 끝', '¡Aplastaste su topo! Ese era tu golpe', 'Tu as écrasé sa taupe ! C’était ton coup', 'Você amassou a toupeira dele! Era seu golpe', 'Seinen Maulwurf erwischt! Das war dein Schlag', 'Вы прибили его крота! Удар потрачен', 'Onun köstebeğini ezdin! Vuruşun buydu', 'Tikus lawan kamu pukul! Itu pukulanmu', 'विरोधी का छछूंदर दबा दिया! वार खर्च हुआ', 'سحقت خُلد خصمك! كانت تلك ضربتك'],
    locked: ['この波はもう叩いたよ。次の波まで待とう', 'You already whacked this wave. Wait for the next', '这一波已经敲过了，等下一波吧', '這一波已經敲過了，等下一波吧', '이번 웨이브는 이미 때렸어. 다음까지 기다려', 'Ya golpeaste en esta oleada. Espera la próxima', 'Tu as déjà tapé cette vague. Attends la suivante', 'Você já bateu nesta onda. Espere a próxima', 'In dieser Welle hast du schon gehauen. Warte', 'В этой волне удар уже был. Ждите следующую', 'Bu dalgada zaten vurdun. Sonrakini bekle', 'Gelombang ini sudah kamu pukul. Tunggu berikutnya', 'इस लहर में वार हो चुका। अगली का इंतज़ार करो', 'ضربت في هذه الموجة. انتظر التالية'],
    auto: ['モグラが勝手に置いていった！', 'Your mole put the disc down by itself!', '鼹鼠自己落子了！', '鼴鼠自己落子了！', '두더지가 멋대로 돌을 두고 갔다!', '¡Tu topo puso la ficha por su cuenta!', 'Ta taupe a posé ton pion toute seule !', 'Sua toupeira pôs a peça sozinha!', 'Dein Maulwurf hat von selbst gesetzt!', 'Крот сам поставил вашу фишку!', 'Köstebek taşını kendi koydu!', 'Tikus tanahmu menaruh bidak sendiri!', 'छछूंदर ने खुद ही गोटी रख दी!', 'وضع الخُلد حجرك بنفسه!'],
    nomove: ['打てる場所がない…パス（叩けない）', 'No move for you: you pass (no whacking)', '你没有可下的位置…停一手（不能敲）', '你沒有可下的位置…停一手（不能敲）', '둘 곳이 없다… 패스 (칠 수 없다)', 'No tienes jugada: pasas (sin golpear)', 'Aucun coup pour toi : tu passes (pas de coup)', 'Sem lance para você: você passa (sem martelar)', 'Kein Zug für dich: du passt (kein Hauen)', 'Тебе некуда ходить: пас (бить нельзя)', 'Hamlen yok: pas (vuruş yok)', 'Tak ada langkahmu: pas (tak bisa memukul)', 'तुम्हारी कोई चाल नहीं: पास (वार नहीं)', 'لا نقلة لك: تمرير (بلا ضرب)'],
    aino: ['AIは打てる場所がない！', 'The AI has no move!', 'AI没有可下的位置！', 'AI沒有可下的位置！', 'AI는 둘 곳이 없다!', '¡La IA no tiene jugada!', 'L’IA n’a aucun coup !', 'A IA não tem lance!', 'Die KI hat keinen Zug!', 'ИИ некуда ходить!', 'YZ’nin hamlesi yok!', 'AI tak punya langkah!', 'AI की कोई चाल नहीं!', 'الذكاء بلا نقلة!'],
    go: ['スタート！', 'Go!', '开始！', '開始！', '시작!', '¡Ya!', 'Partez !', 'Já!', 'Los!', 'Старт!', 'Başla!', 'Mulai!', 'शुरू!', 'انطلق!'],
    end: ['そこまで！', 'That’s it!', '结束！', '結束！', '끝!', '¡Se acabó!', 'Terminé !', 'Acabou!', 'Ende!', 'Конец!', 'Bitti!', 'Selesai!', 'ख़त्म!', 'انتهى!'],
    how: ['あそびかた', 'How to play', '玩法', '玩法', '하는 법', 'Cómo jugar', 'Comment jouer', 'Como jogar', 'So spielst du', 'Как играть', 'Nasıl oynanır', 'Cara bermain', 'कैसे खेलें', 'طريقة اللعب'],
    ok: ['はじめる', 'Start', '开始', '開始', '시작', 'Empezar', 'Jouer', 'Começar', 'Los', 'Начать', 'Başla', 'Mulai', 'शुरू करें', 'ابدأ'],
    never: ['もう表示しない', 'Don’t show again', '不再显示', '不再顯示', '다시 보지 않기', 'No volver a mostrar', 'Ne plus afficher', 'Não mostrar de novo', 'Nicht mehr zeigen', 'Больше не показывать', 'Bir daha gösterme', 'Jangan tampilkan lagi', 'फिर न दिखाएँ', 'لا تعرض مجددًا'],
  };
  // the how-to card: [black helmet = yours, the other colour, the split helmet, the one-move lead] — the helmets are drawn beside
  const HOW = {
    ja: ['黒いヘルメットのモグラを叩くと、そこに石が置けて挟んだ石が裏返る', '白いヘルメットは相手のモグラ。叩けば消せるけれど、その波の1回を使ってしまう。打てる所がない時はパス（叩けない）', '白黒半分のモグラはどちらも置ける。早い者勝ち！', 'モグラは波で出る。叩けるのは1波に1回。見送ると、帰るモグラが勝手に置いていく。打てる所がなくなったら石の多い方の勝ち'],
    en: ['Whack a black-helmet mole: your disc goes in there and flips the flanked discs', 'White helmets are the AI’s. Whacking one makes it vanish, but spends your one whack of the wave. No move of your own: you pass and cannot whack', 'Half-and-half moles can be played by both: first come, first served!', 'Moles come in waves: one whack per wave. Let them go and one puts your disc down at random. No moves left: most discs wins'],
    zh: ['敲戴黑头盔的鼹鼠，就能在那里落子，夹住的棋子翻面', '白头盔是对手的鼹鼠。敲了会消失，但会用掉这一波的1次。自己无处可下时就是停一手，什么都不能敲', '黑白各半的鼹鼠双方都能下，先到先得！', '鼹鼠成波出现，每波只能敲1次。放着不敲，回洞的鼹鼠会随便替你落子。都下不了就结束，子多者胜'],
    'zh-TW': ['敲戴黑頭盔的鼴鼠，就能在那裡落子，夾住的棋子翻面', '白頭盔是對手的鼴鼠。敲了會消失，但會用掉這一波的1次。自己無處可下時就是停一手，什麼都不能敲', '黑白各半的鼴鼠雙方都能下，先搶先贏！', '鼴鼠成波出現，每波只能敲1次。放著不敲，回洞的鼴鼠會隨便替你落子。都下不了就結束，子多者勝'],
    ko: ['검은 헬멧 두더지를 치면 그 자리에 돌을 두고, 낀 돌이 뒤집힌다', '흰 헬멧은 상대 두더지. 치면 사라지지만 그 웨이브의 1번을 써 버린다. 내가 둘 곳이 없으면 패스라서 칠 수 없다', '흑백 반반 두더지는 둘 다 둘 수 있다. 먼저 치는 사람이 임자!', '두더지는 웨이브로 나온다. 웨이브마다 1번. 그냥 보내면 돌아가는 두더지가 아무 데나 돌을 둔다. 둘 곳이 없으면 돌이 많은 쪽 승리'],
    es: ['Golpea un topo de casco negro: tu ficha entra ahí y voltea las encerradas', 'Los cascos blancos son de la IA. Al golpearlo desaparece, pero gastas tu golpe de la oleada. Sin jugada propia, pasas y no puedes golpear', 'Los topos mitad y mitad valen para los dos: ¡el primero que llegue!', 'Los topos salen en oleadas: un golpe por oleada. Si los dejas ir, uno pone tu ficha al azar. Sin jugadas, gana quien tenga más fichas'],
    fr: ['Tape une taupe au casque noir : ton pion se pose là et retourne ceux encadrés', 'Les casques blancs sont à l’IA. En taper un le fait disparaître, mais tu perds ton coup de la vague. Sans coup possible, tu passes et ne peux rien taper', 'Les taupes mi-noires mi-blanches sont pour les deux : premier arrivé, premier servi !', 'Les taupes sortent par vagues : un coup par vague. Laisse-les filer et l’une pose ton pion au hasard. Plus de coups : le plus de pions gagne'],
    pt: ['Martele uma toupeira de capacete preto: sua peça entra ali e vira as cercadas', 'Capacetes brancos são da IA. Martelar um faz ela sumir, mas gasta seu golpe da onda. Sem lance seu, você passa e não pode martelar', 'Toupeiras meio a meio servem para os dois: quem chegar primeiro leva!', 'As toupeiras saem em ondas: um golpe por onda. Se deixar passar, uma põe sua peça ao acaso. Sem jogadas, vence quem tiver mais peças'],
    de: ['Hau einen Maulwurf mit schwarzem Helm: Dein Stein kommt dorthin und dreht die eingeschlossenen um', 'Weiße Helme gehören der KI. Draufhauen lässt ihn verschwinden, kostet aber deinen Schlag der Welle. Ohne eigenen Zug passt du und kannst nicht hauen', 'Halb-halb-Maulwürfe dürfen beide nehmen: Wer zuerst haut, gewinnt!', 'Maulwürfe kommen in Wellen: ein Schlag pro Welle. Lässt du sie gehen, setzt einer deinen Stein irgendwo. Keine Züge mehr: die meisten Steine gewinnen'],
    ru: ['Бей крота в чёрной каске: твоя фишка встаёт туда и переворачивает зажатые', 'Белые каски — кроты ИИ. Удар уберёт крота, но потратит ваш удар в этой волне. Если вам некуда ходить — пас, бить нельзя', 'Кроты в чёрно-белых касках — для обоих: кто первый, того и ход!', 'Кроты выходят волнами: один удар за волну. Упустите — крот сам поставит вашу фишку куда попало. Ходов нет — побеждает тот, у кого больше фишек'],
    tr: ['Siyah kasklı köstebeğe vur: taşın oraya girer, arada kalanlar döner', 'Beyaz kasklar YZ’nin. Vurursan kaybolur ama dalgadaki vuruşunu harcarsın. Kendi hamlen yoksa pas geçersin, vuramazsın', 'Yarı yarıya köstebekler ikimiz için de: ilk vuran alır!', 'Köstebekler dalga dalga çıkar: dalga başına tek vuruş. Kaçırırsan biri taşını rastgele koyar. Hamle kalmayınca en çok taşı olan kazanır'],
    id: ['Pukul tikus tanah berhelm hitam: bidakmu masuk di situ dan membalik yang terapit', 'Helm putih milik AI. Memukulnya membuatnya hilang, tapi menghabiskan pukulanmu di gelombang itu. Tak ada langkahmu: kamu pas dan tak bisa memukul', 'Tikus tanah setengah-setengah bisa untuk keduanya: siapa cepat dia dapat!', 'Tikus keluar per gelombang: satu pukulan tiap gelombang. Kalau dibiarkan, satu menaruh bidakmu sembarangan. Tak ada langkah lagi: bidak terbanyak menang'],
    hi: ['काले हेलमेट वाले छछूंदर को ठोको: वहाँ तुम्हारी गोटी लगेगी और घिरी गोटियाँ पलटेंगी', 'सफ़ेद हेलमेट AI के हैं। मारने से वह गायब होगा, पर उस लहर का तुम्हारा वार खर्च होगा। अपनी कोई चाल न हो तो पास, तब वार नहीं कर सकते', 'आधे-आधे छछूंदर दोनों के लिए: जो पहले ठोके, उसका!', 'छछूंदर लहरों में आते हैं: हर लहर में एक वार। छोड़ दो तो कोई छछूंदर तुम्हारी गोटी कहीं भी रख देगा। चाल न बचे तो ज़्यादा गोटियों वाला जीतेगा'],
    ar: ['اضرب خُلدًا بخوذة سوداء: يدخل حجرك هناك وتنقلب الأحجار المحاصرة', 'الخوذ البيضاء للذكاء. ضربها يخفيها، لكنها تستهلك ضربتك في الموجة. إن لم تكن لك نقلة فأنت تمرّر ولا تستطيع الضرب', 'الخُلد نصف أسود نصف أبيض لكليكما: من يسبق يفز!', 'تخرج الخُلود في موجات: ضربة واحدة لكل موجة. إن تركتها، يضع أحدها حجرك عشوائيًا. إن لم تبقَ حركات، يفوز صاحب الأحجار الأكثر'],
  };
  const LVD = {
    ja: ['入門：ゆっくり。見のがしも多い', '初級：返せる石の多いモグラを叩く', '中級：出たモグラから一番いいマスを選ぶ', '上級：先を読み、速い。角のモグラはつぶしに来る'],
    en: ['Beginner: slow, misses a lot', 'Novice: whacks the moles that flip the most', 'Intermediate: picks the best square in each wave', 'Expert: reads ahead, quick, and squashes your corner moles'],
    zh: ['入门：慢，常常看漏', '初级：敲能翻最多子的鼹鼠', '中级：从每波里挑最好的格子', '高级：会预判，出手快，还会敲掉你角上的鼹鼠'],
    'zh-TW': ['入門：慢，常常看漏', '初級：敲能翻最多子的鼴鼠', '中級：從每波裡挑最好的格子', '高級：會預判，出手快，還會敲掉你角上的鼴鼠'],
    ko: ['입문: 느리고 자주 놓친다', '초급: 많이 뒤집는 두더지를 친다', '중급: 웨이브마다 가장 좋은 칸을 고른다', '고급: 수를 읽고 빠르며, 네 귀 두더지를 뭉갠다'],
    es: ['Principiante: lento, se le escapan muchos', 'Novato: golpea los topos que voltean más', 'Intermedio: elige la mejor casilla de cada oleada', 'Experto: lee la partida, es rápido y aplasta tus topos de esquina'],
    fr: ['Débutant : lent, en rate beaucoup', 'Novice : tape les taupes qui retournent le plus', 'Intermédiaire : choisit la meilleure case de chaque vague', 'Expert : lit le jeu, rapide, et écrase tes taupes de coin'],
    pt: ['Iniciante: lento, deixa passar muitas', 'Básico: martela as toupeiras que viram mais', 'Intermediário: escolhe a melhor casa de cada onda', 'Especialista: lê o jogo, é rápido e amassa suas toupeiras de canto'],
    de: ['Einsteiger: langsam, verpasst viele', 'Anfänger: haut die Maulwürfe, die am meisten drehen', 'Mittel: wählt in jeder Welle das beste Feld', 'Experte: denkt voraus, flink, und zerquetscht deine Eck-Maulwürfe'],
    ru: ['Начальный: медленный, многое пропускает', 'Новичок: бьёт кротов, что переворачивают больше', 'Средний: выбирает лучшую клетку в каждой волне', 'Эксперт: считает наперёд, быстр и давит твоих угловых кротов'],
    tr: ['Başlangıç: yavaş, çok kaçırır', 'Acemi: en çok çeviren köstebeğe vurur', 'Orta: her dalgada en iyi kareyi seçer', 'Uzman: ileriyi okur, hızlıdır, köşe köstebeklerini ezer'],
    id: ['Pemula: lambat, sering terlewat', 'Dasar: memukul yang membalik paling banyak', 'Menengah: memilih petak terbaik tiap gelombang', 'Ahli: membaca ke depan, cepat, dan menghajar tikus tanah sudutmu'],
    hi: ['शुरुआती: धीमा, बहुत छोड़ देता है', 'नौसिखिया: सबसे ज़्यादा पलटने वाले को ठोकता है', 'मध्यम: हर लहर में सबसे अच्छा खाना चुनता है', 'माहिर: आगे सोचता है, तेज़ है, और तुम्हारे कोने के छछूंदर कुचल देता है'],
    ar: ['مبتدئ: بطيء ويفوّت كثيرًا', 'مبتدئ متقدّم: يضرب الخُلد الذي يقلب أكثر', 'متوسط: يختار أفضل خانة في كل موجة', 'خبير: يقرأ مسبقًا، سريع، ويسحق خُلد زواياك'],
  };
  const WHO = {
    ja: ['はじめて', 'ルールを覚えた人', '慣れた人', '強い人'], en: ['First game', 'Knows the rules', 'Regular player', 'Strong player'],
    zh: ['第一次玩', '学会规则的人', '熟练的人', '高手'], 'zh-TW': ['第一次玩', '學會規則的人', '熟練的人', '高手'], ko: ['처음', '규칙을 익힌 사람', '익숙한 사람', '강한 사람'],
    es: ['Primera partida', 'Conoce las reglas', 'Jugador habitual', 'Jugador fuerte'], fr: ['Première partie', 'Connaît les règles', 'Joueur régulier', 'Bon joueur'],
    pt: ['Primeira partida', 'Conhece as regras', 'Jogador habitual', 'Jogador forte'], de: ['Erstes Spiel', 'Kennt die Regeln', 'Regelmäßiger Spieler', 'Starker Spieler'],
    ru: ['Первая игра', 'Знает правила', 'Опытный игрок', 'Сильный игрок'], tr: ['İlk oyun', 'Kuralları bilen', 'Düzenli oyuncu', 'Güçlü oyuncu'],
    id: ['Main pertama', 'Tahu aturannya', 'Pemain biasa', 'Pemain kuat'], hi: ['पहला खेल', 'नियम जानने वाले', 'नियमित खिलाड़ी', 'मज़बूत खिलाड़ी'], ar: ['أول مرة', 'يعرف القواعد', 'لاعب معتاد', 'لاعب قوي'],
  };
  const li = l => Math.max(0, LG.indexOf(l)), tr = (k, l) => { const a = S[k]; return a ? (a[li(l)] || a[1]) : k; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function levelInfo(n, lang) { const b = n <= 3 ? 0 : n <= 8 ? 1 : n <= 14 ? 2 : 3; return { name: 'Lv.' + n, desc: (LVD[lang] || LVD.en)[b], who: (WHO[lang] || WHO.en)[b] }; }

  /* ---------- sounds (WebAudio, the portal's sound switch) ---------- */
  const SND = (() => {
    let C = null, bgmBuf = null, bgmSrc = null, bgmG = null, bgmOn = false, bgmAt = 0, bgmT0 = 0, bgmK = 0;
    const BGM_VOL = .32, away = () => document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus());
    const ac = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {} try { C = C || window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    const tone = (a, t0, f0, f1, dur, vol, type) => { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .006); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + .02); };
    const noise = (a, t0, dur, vol, f, q) => { const n = a.createBufferSource(), b = a.createBuffer(1, Math.max(1, a.sampleRate * dur | 0), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); n.buffer = b; const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q || 1; const g = a.createGain(); g.gain.value = vol; n.connect(bp); bp.connect(g); g.connect(a.destination); n.start(t0); };
    const at = f => { const a = ac(); if (a) try { f(a, a.currentTime + .005); } catch (e) {} };
    return {
      // the squeaky hammer: a soft thump and the bellows' two-tone squeak (higher for the AI's)
      piko: ai => at((a, t) => { noise(a, t, .05, .35, 900, 1.2); const f = ai ? 1.18 : 1; tone(a, t + .005, 1500 * f, 2100 * f, .06, .09, 'square'); tone(a, t + .07, 2100 * f, 1300 * f, .09, .07, 'square'); }),
      whiff: () => at((a, t) => { noise(a, t, .08, .12, 1800, .8); }),
      pop: () => at((a, t) => { tone(a, t, 380, 760, .09, .06, 'sine'); }),
      duck: () => at((a, t) => { tone(a, t, 700, 260, .1, .05, 'sine'); }),
      put: () => at((a, t) => { tone(a, t, 260, 110, .09, .2); noise(a, t, .035, .45, 2600, 1.3); }),
      flip: i => at((a, t) => { const k = Math.pow(1.06, Math.min(i, 14)); noise(a, t, .025, .26, 4200 * k, 2); tone(a, t, 900 * k, 600 * k, .05, .045, 'triangle'); }),
      dizzy: () => at((a, t) => { for (let i = 0; i < 4; i++) tone(a, t + i * .09, i % 2 ? 1320 : 1760, 0, .08, .05, 'triangle'); }),
      lock: () => at((a, t) => { tone(a, t, 620, 0, .06, .06, 'square'); tone(a, t + .07, 460, 0, .09, .05, 'square'); }),
      beep: hi => at((a, t) => { tone(a, t, hi ? 1320 : 660, 0, hi ? .32 : .15, .09, 'square'); }),
      win: () => at((a, t) => { [523, 659, 784, 1047].forEach((f, i) => tone(a, t + i * .09, f, 0, .26, .08, 'triangle')); }),
      lose: () => at((a, t) => { [392, 330, 262].forEach((f, i) => tone(a, t + i * .11, f, 0, .22, .07, 'triangle')); }),
      // the music (2026-12-11 ユーザー「モグラのBGMをこれにしてください」: フレンチカンカン, board/molereversi/snd/bgm.mp3, looped) — loaded when
      // a game opens, on from the 「スタート！」 to the end; it fades out and holds its place while the window is away (the game
      // pauses then too: shared/focusgate.js), and starts again from there
      bgmLoad() { const c = ac(); if (!c || bgmBuf) return; bgmBuf = 'loading'; fetch(new URL('../board/molereversi/snd/bgm.mp3?v=2', location.href)).then(r => r.arrayBuffer()).then(b => new Promise((ok, ng) => c.decodeAudioData(b, ok, ng))).then(b => { bgmBuf = b; if (bgmOn) this.bgmPlay(); }).catch(() => { bgmBuf = null; }); },
      bgmStart() { bgmOn = true; bgmAt = 0; this.bgmPlay(); },
      bgmPlay() {
        const c = ac(); if (!c || !bgmOn || !bgmBuf || bgmBuf === 'loading' || bgmSrc || away()) return;
        const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + .02; s.buffer = bgmBuf; s.loop = true; s.connect(g); g.connect(c.destination);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(BGM_VOL, t + (bgmAt > 0 ? .4 : .15));
        const off = bgmAt % bgmBuf.duration; s.start(t, off); bgmT0 = t - off; bgmSrc = s; bgmG = g;
      },
      bgmPause(out) {
        const c = window.__atlasAC; if (!bgmSrc || !c) return;
        const s = bgmSrc, g = bgmG, t = c.currentTime; bgmAt = Math.max(0, t - bgmT0); bgmSrc = null;
        try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(.0001, t + (out || .15)); s.stop(t + (out || .15) + .02); } catch (e) { try { s.stop(); } catch (e2) {} }
      },
      bgmStop(out) { bgmOn = false; this.bgmPause(out); },
      // (the portal's sound switch, flipped in the middle of a game: checked a few times a second from the frame loop)
      bgmTick() { if (!bgmOn || ++bgmK % 20) return; let off = false; try { off = localStorage.getItem('atlas-sfx') === '0'; } catch (e) {} if (off) this.bgmPause(); else if (!bgmSrc) { if (!bgmBuf) this.bgmLoad(); else this.bgmPlay(); } },
      bgmAway() { if (!bgmOn) return; if (away()) this.bgmPause(); else this.bgmPlay(); },
    };
  })();

  const HOWKEY = 'atlas-molereversi-how';
  // (test hook, Playwright) the running game
  let current = null;

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, E = window.MoleEngine, lang = ctx.lang, MD = T3.MODELS.molereversi;
    const board = MD(true); T3.show('molereversi', board);
    const SZ = board.userData.S, FY = board.userData.FY, cell = board.userData.cell, CW = SZ / 8;
    const level = Math.max(1, Math.min(20, ctx.level || 1)), HUM = 1, AIC = 2;
    const rated = ctx.mode === 'rated';
    // ctx.tour (the rules course, atlas/rules/molereversi.js): no spawner, no AI, no countdown — the course puts the moles
    // itself (api.tour) and hears every whack (tour.onHit(colour, sq, result))
    const TOUR = ctx.tour || null;
    const port = () => innerHeight > innerWidth * 1.1;
    const baseFit = () => port() ? { w: SZ + 1.5, d: SZ + 1.9, y: FY, pitch: 1.3 } : { w: SZ + 2.6, d: SZ + 2.4, y: FY, pitch: 1.12 };
    if (T3.fit) T3.fit(baseFit());
    const onResize = () => { if (T3.fit) T3.fit(baseFit()); };
    addEventListener('resize', onResize);
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };
    const timers = []; const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));

    // the game (a saved one goes on from its board and hits)
    const RS = !rated && ctx.resume && Array.isArray(ctx.resume.board) && ctx.resume.board.length === 64 ? ctx.resume : null;
    const STILL = { SPAWN: 1e9, LIFE: 1e9 };   // (the course: moles stay up until whacked)
    let G = RS ? E.restore(RS) : E.create({ rule: TOUR ? STILL : undefined });
    if (TOUR) G.nextSpawn = 1e12;
    let AI = TOUR ? null : E.ai(level, AIC, (Math.random() * 1e9) | 0);
    let stopped = false, over = false, phase = TOUR ? 'play' : 'intro', raf = 0, last = 0, ended = false;

    /* ---------- CSS: HUD extras, toasts, the how-to card, the countdown ---------- */
    const css = document.createElement('style');
    css.textContent = `.hud .mrm{display:flex;flex-direction:column;align-items:center;gap:3px;font-weight:800;font-size:12.5px;line-height:1.2;white-space:nowrap;min-width:0}
.hud .mrm .bar{width:96px;height:5px;border-radius:9px;background:rgba(0,0,0,.14);overflow:hidden}.hud .mrm .bar i{display:block;height:100%;background:#2f86c8;border-radius:9px}
.hud .mrm.lk{color:#2f6fa8}.hud .mrm.ch{color:#d1451f}.hud .mrm.st{color:#b0700a}
/* a fixed width: the HUD must not change size as the message changes (a resize re-lays the whole play view out and re-frames the board: 2026-12-10 スマホで重い) */
.hud .mrm{width:228px;height:34px;justify-content:center}.hud .mrm>span:first-child{max-width:100%;overflow:hidden;text-overflow:ellipsis}.hud .mrm .bar:empty,.hud .mrm .bar.no{visibility:hidden}
.hud .hs b{display:inline-block;min-width:1.3em;text-align:center}
@media (max-width:560px){.hud .mrm{width:44px}.hud .mrm>span:first-child{display:none}.hud .mrm .bar{width:40px}}   /* phones: the bar only (the message is in the toast) */
.mrtoast{position:fixed;left:50%;top:calc(78px + var(--sat,env(safe-area-inset-top)));transform:translateX(-50%);z-index:90;padding:9px 20px;border-radius:99px;background:#fff;color:#1d2133;font-weight:900;font-size:16px;box-shadow:0 0 0 2.5px #8a5a3c,0 8px 20px rgba(0,0,0,.3);pointer-events:none;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis;-webkit-user-select:none;user-select:none}
.mrbig{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:90;font-weight:900;font-size:min(16vw,96px);color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.25),0 0 24px rgba(255,255,255,.6);pointer-events:none;animation:mrPop .6s cubic-bezier(.2,1.6,.4,1);-webkit-user-select:none;user-select:none;white-space:nowrap}
.mrbig.g{color:#ffd23a;-webkit-text-stroke:2px #8a5a3c}@keyframes mrPop{from{transform:translate(-50%,-50%) scale(.3);opacity:0}}
.mrfx{position:fixed;z-index:80;pointer-events:none;font-weight:900;font-size:17px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.4),0 0 10px rgba(0,0,0,.35);transform:translate(-50%,-50%);animation:mrUp .8s ease-out forwards;white-space:nowrap;-webkit-user-select:none;user-select:none}@keyframes mrUp{to{transform:translate(-50%,-160%);opacity:0}}
.mrhw{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;background:rgba(10,12,22,.55);padding:16px;-webkit-user-select:none;user-select:none}
.mrhw-c{background:#fffdf7;color:#2a1d12;border-radius:26px;box-shadow:0 0 0 4px #8a5a3c,0 18px 50px rgba(0,0,0,.45);padding:22px 22px 18px;width:min(560px,100%);max-height:100%;overflow:auto}
.mrhw h2{margin:0 0 14px;font-size:24px;font-weight:900;text-align:center;color:#8a5a3c}
.mrhw ol{list-style:none;margin:0;padding:0;display:grid;gap:11px}
.mrhw li{display:flex;align-items:center;gap:12px;font-size:16.5px;font-weight:800;line-height:1.45}
.mrhw li svg{flex:none;width:54px;height:54px}
.mrhw label{display:flex;align-items:center;justify-content:center;gap:8px;margin:16px 0 12px;font-size:15px;font-weight:800;cursor:pointer}.mrhw label input{width:20px;height:20px;accent-color:#8a5a3c}
.mrhw button{display:block;width:100%;padding:13px;border:0;border-radius:99px;background:#e0563a;color:#fff;font:inherit;font-size:19px;font-weight:900;cursor:pointer;box-shadow:0 4px 0 #a83a22}
@media (min-width:900px) and (min-height:640px) and (hover:hover){.mrhw-c{width:min(760px,80vw);padding:30px 34px 24px}.mrhw h2{font-size:32px}.mrhw li{font-size:20px;gap:16px}.mrhw li svg{width:68px;height:68px}.mrhw button{font-size:22px;padding:15px}}
@media (max-width:420px){.mrhw li{font-size:14.5px}.mrhw li svg{width:44px;height:44px}}
.mrlkv{position:fixed;inset:0;z-index:70;pointer-events:none;opacity:0;transition:opacity .25s;box-shadow:inset 0 0 0 7px rgba(47,134,200,.9),inset 0 0 110px 36px rgba(47,134,200,.6);background:rgba(30,90,150,.1)}
.mrlkv.on{opacity:1;animation:mrLkPulse 1.1s ease-in-out infinite}@keyframes mrLkPulse{50%{box-shadow:inset 0 0 0 7px rgba(47,134,200,.65),inset 0 0 150px 50px rgba(47,134,200,.42)}}
.mrlkp{position:fixed;left:50%;top:42%;z-index:91;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:6px;transform:translate(-50%,-50%);animation:mrLkIn .9s cubic-bezier(.2,1.5,.4,1) forwards;-webkit-user-select:none;user-select:none}
.mrlkp svg{width:min(34vw,150px);height:min(34vw,150px);filter:drop-shadow(0 6px 0 rgba(0,0,0,.18)) drop-shadow(0 0 22px rgba(120,190,255,.9))}
.mrlkp b{font-weight:900;font-size:min(5.4vw,24px);color:#fff;background:#2f86c8;border-radius:99px;padding:6px 18px;box-shadow:0 0 0 3px #fff,0 6px 16px rgba(0,0,0,.3);white-space:nowrap}
.mrlkp .sh{transform-origin:30px 22px;animation:mrShut .32s .1s cubic-bezier(.5,0,.6,1.6) backwards}@keyframes mrShut{from{transform:translateY(-9px)}}
.mrlkp.off{animation:mrLkOut .55s ease-out forwards}.mrlkp.off svg{width:min(22vw,96px);height:min(22vw,96px)}
.mrlkp.nudge{animation:mrNudge .38s ease-out forwards}.mrlkp.mini svg{width:min(18vw,78px);height:min(18vw,78px)}.mrlkp.mini{animation:mrLkIn .6s cubic-bezier(.2,1.5,.4,1) forwards}
@keyframes mrLkIn{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}18%{opacity:1}30%{transform:translate(-50%,-50%) scale(1.06)}40%,78%{transform:translate(-50%,-50%) scale(1);opacity:1}100%{transform:translate(-50%,-50%) scale(.9);opacity:0}}
@keyframes mrLkOut{0%{transform:translate(-50%,-50%) scale(.6);opacity:0}25%{transform:translate(-50%,-50%) scale(1.1);opacity:1}100%{transform:translate(-50%,-80%) scale(1);opacity:0}}
@keyframes mrNudge{0%,100%{transform:translate(-50%,-50%)}20%{transform:translate(-56%,-50%) rotate(-8deg)}40%{transform:translate(-44%,-50%) rotate(8deg)}60%{transform:translate(-53%,-50%) rotate(-4deg)}80%{transform:translate(-48%,-50%)}}
@media (prefers-reduced-motion:reduce){.mrlkv.on{animation:none}}`;
    document.head.appendChild(css);
    let toastEl = null, toastT = 0;
    function toast(m, ms) { if (toastEl) toastEl.remove(); clearTimeout(toastT); if (!m || stopped) return; toastEl = document.createElement('div'); toastEl.className = 'mrtoast'; toastEl.textContent = m; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, ms || 1800); }
    /* ---------- the lock, big on screen (2026-12-10 ユーザー「叩いたあとのロックがわかりにくい」): a padlock snaps shut in the middle,
       a blue glow round the screen while it lasts, an open padlock when it lets go ---------- */
    const lkSvg = open => `<svg viewBox="0 0 60 60" aria-hidden="true"><path class="sh" d="M19 27v-8a11 11 0 0 1 22 0v${open ? '-3' : '8'}" fill="none" stroke="#2f86c8" stroke-width="6" stroke-linecap="round"${open ? ' transform="translate(9 -5) rotate(18 41 19)"' : ''}/><rect x="11" y="26" width="38" height="28" rx="7" fill="#2f86c8"/><rect x="11" y="26" width="38" height="9" rx="4" fill="#5aa8e0"/><circle cx="30" cy="40" r="4.4" fill="#fff"/><rect x="28.2" y="41" width="3.6" height="7" rx="1.6" fill="#fff"/></svg>`;
    const lkV = document.createElement('div'); lkV.className = 'mrlkv'; document.body.appendChild(lkV);
    let lkOn = false, lkPop = null, lkN = 0;
    function lockPop(kind) {
      if (lkPop) lkPop.remove();
      const el = lkPop = document.createElement('div'); el.className = 'mrlkp' + (kind === 'off' ? ' off' : kind === 'nudge' ? ' nudge' : kind === 'mini' ? ' mini' : '');
      el.innerHTML = lkSvg(kind === 'off') + (kind === 'off' || kind === 'mini' ? '' : `<b>${esc(tr('wait', lang))}</b>`);
      document.body.appendChild(el); setTimeout(() => { el.remove(); if (lkPop === el) lkPop = null; }, kind === 'nudge' ? 700 : 950);
    }
    function lockFx() {
      const on = !stopped && phase === 'play' && !over && (!TOUR || G.wave > 0) && E.locked(G, HUM);   // (the course's still pages: no glow)
      if (on === lkOn) return; lkOn = on; lkV.classList.toggle('on', on);
      if (on) lockPop(++lkN <= 3 ? 'on' : 'mini'); else if (phase === 'play' && !over && !G.R.WAVE) lockPop('off');   // (waves: it locks every wave — big the first three times, then a small padlock)
    }
    function big(m, cls, ms) { const el = document.createElement('div'); el.className = 'mrbig' + (cls ? ' ' + cls : ''); el.textContent = m; document.body.appendChild(el); setTimeout(() => el.remove(), ms || 800); }
    function fxAt(sq, m, color) { if (!T3.project) return; const [x, z] = cell(sq), p = T3.project(x, z, FY + .9); const el = document.createElement('div'); el.className = 'mrfx'; el.textContent = m; if (color) el.style.color = color; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; document.body.appendChild(el); setTimeout(() => el.remove(), 850); }

    /* ---------- HUD ---------- */
    const names = [null, tr('you', lang), tr('ai', lang)];
    let hudKey = '', barEl = null;
    function hud() {
      if (stopped || !ctx.hud) return;
      const b = E.count(G.board, 1), w = E.count(G.board, 2);
      let cls = '', msg = '', bar = -1;
      if (phase !== 'play') msg = '';
      else if (G.t < G.stun[HUM]) { cls = 'st'; msg = tr('stun', lang); bar = (G.stun[HUM] - G.t) / G.R.STUN; }
      else if (E.locked(G, HUM)) { cls = 'lk'; msg = tr('wait', lang); bar = E.lockFrac(G, HUM); }
      else if (E.locked(G, AIC)) { cls = 'ch'; msg = tr('chance', lang); }
      else if (!E.legal(G.board, HUM).length && E.legal(G.board, AIC).length) { cls = 'lk'; msg = tr('nomove', lang); }
      else msg = tr('free', lang);
      if (G.R.WAVE && phase === 'play' && G.wave > 0) bar = E.waveFrac(G);   // (waves: the bar is the time to the next wave, always)
      const key = [b, w, cls, msg, bar < 0].join('|');
      if (key === hudKey) { if (bar >= 0) { if (!barEl || !barEl.isConnected) barEl = document.querySelector('.hud .mrm .bar i'); const wd = Math.round(Math.max(0, Math.min(1, bar)) * 100) + '%'; if (barEl && barEl.style.width !== wd) barEl.style.width = wd; } return; }
      hudKey = key; barEl = null;
      const side = c => `<span class="hs ${phase === 'play' && ((c === HUM && cls === 'ch') || (c === AIC && cls === 'lk' && msg === tr('wait', lang))) ? 'on' : ''}"><i class="dk ${c === 1 ? 'b' : 'w'}"></i>${esc(names[c])}<b>${c === 1 ? b : w}</b></span>`;
      ctx.hud(`${side(1)}<span class="mrm ${cls}"><span>${esc(msg)}</span><span class="bar${bar >= 0 ? '' : ' no'}"><i style="width:${Math.round(Math.max(0, Math.min(1, bar)) * 100)}%"></i></span></span>${side(2)}`);
    }

    /* ---------- discs ---------- */
    const RM = T3.rvMats(), DH = T3.rvDisc.H / 2, discs = {};
    const pos = sq => cell(sq);
    function makeDisc(sq, color) {
      const inner = new TH.Group(); inner.add(T3.rvDisc(RM));
      const outer = new TH.Group(); outer.add(inner); const ao = T3.contact(.42); ao.position.y = -DH + .002; outer.add(ao);
      const [x, z] = pos(sq); outer.position.set(x, FY + DH, z); inner.rotation.x = color === 1 ? Math.PI : 0;
      board.add(outer); discs[sq] = { outer, inner, color }; instFor(inner.children[0], ao); return discs[sq];
    }
    /* the discs as instances (2026-12-10 スマホで重い: 64 discs were ~190 draw calls — two halves and a contact shadow each). The
       disc objects stay as they were (the tweens move them); their meshes are hidden and three InstancedMeshes draw them. */
    const INST = []; let instRdy = false;
    function instFor(dg, ao) {
      const parts = [dg.children[0], dg.children[1], ao];
      if (!instRdy) {
        instRdy = true;
        parts.forEach(m => { const im = new TH.InstancedMesh(m.geometry, m.material, 64); im.frustumCulled = false; im.count = 0; im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow; im.renderOrder = m.renderOrder; im.userData.noInst = true; im.instanceMatrix.setUsage(TH.DynamicDrawUsage); board.add(im); INST.push(im); });
      }
      parts.forEach(m => { m.visible = false; });
    }
    const _m = new TH.Matrix4(), _m2 = new TH.Matrix4();
    function instFrame() {
      if (!instRdy) return;
      const n = [0, 0, 0];
      for (const k in discs) {
        const d = discs[k]; if (!d.outer.visible || !d.outer.parent) continue;
        d.outer.updateMatrix(); d.inner.updateMatrix();
        const dg = d.inner.children[0]; dg.updateMatrix();
        _m.multiplyMatrices(d.outer.matrix, d.inner.matrix).multiply(dg.matrix);
        for (let j = 0; j < 2; j++) { const h = dg.children[j]; h.updateMatrix(); _m2.multiplyMatrices(_m, h.matrix); INST[j].setMatrixAt(n[j]++, _m2); }
        const ao = d.outer.children[1]; ao.updateMatrix(); _m2.multiplyMatrices(d.outer.matrix, ao.matrix); INST[2].setMatrixAt(n[2]++, _m2);
      }
      INST.forEach((im, j) => { im.count = n[j]; im.instanceMatrix.needsUpdate = true; });
    }
    const anims = [];   // running tweens: { t0, dur, f(k), done }
    function anim(dur, f, done, delay) { anims.push({ t0: performance.now() + (delay || 0), dur, f, done }); }
    function dropDisc(sq, color, delay) { const d = makeDisc(sq, color); d.outer.position.y = FY + DH + 2; d.outer.visible = false; anim(220, k => { d.outer.visible = true; d.outer.position.y = FY + DH + (1 - k) * (1 - k) * 1.6; }, () => { if (!stopped) SND.put(); }, delay); }
    function flipDisc(sq, color, delay, i) {
      const d = discs[sq]; if (!d) return; d.color = color;
      const to = color === 1 ? Math.PI : 0; let from = null;
      anim(340, k => { if (from == null) from = d.inner.rotation.x; const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; d.inner.rotation.x = from + (to - from) * e; d.outer.position.y = FY + DH + Math.sin(k * Math.PI) * .6; }, null, delay);
      later(() => SND.flip(i), delay + 170);
    }
    function rebuild() { Object.keys(discs).forEach(k => { board.remove(discs[k].outer); delete discs[k]; }); for (let s = 0; s < 64; s++) if (G.board[s]) makeDisc(s, G.board[s]); }
    rebuild();

    /* ---------- moles (one mesh per engine mole, from a small pool) ---------- */
    const pool = [], vis = new Map();
    function getMole() { const g = pool.pop() || MD.mole(); g.visible = true; board.add(g); return g; }
    function freeMole(g) { g.visible = false; board.remove(g); g.userData.face(''); g.scale.set(1, 1, 1); g.userData.body.scale.set(1, 1, 1); g.userData.body.rotation.set(0, 0, 0); pool.push(g); }
    const outBack = k => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
    function moleFrame(now) {
      const t = G.t, live = new Set();
      for (const m of G.moles) {
        live.add(m.id);
        let v = vis.get(m.id);
        if (!v) { if (m.gone) continue; v = { g: getMole(), y: MD.DOWN, k: m.k, gone: null, gy: 0 }; v.g.userData.helmet(m.k); const [x, z] = pos(m.sq); v.g.position.set(x, FY + MD.DOWN, z); v.g.rotation.y = (Math.random() - .5) * .5; vis.set(m.id, v); v.seed = Math.random() * 10; }
        const g = v.g, body = g.userData.body, age = t - m.t0;
        if (!m.gone && v.k !== m.k) { v.k = m.k; g.userData.helmet(m.k); }   // (a half mole that only one side can still play)
        if (m.gone && !v.gone) { v.gone = m.gone; v.gy = v.y; v.gt = t; if (m.gone === 'hit') g.userData.face('bonk'); else if (m.gone === 'bonk') g.userData.face('dizzy'); }
        let y;
        if (!v.gone) {
          const up = Math.min(1, age / .17), down = Math.max(0, (age - (G.R.LIFE - .16)) / .16);
          y = MD.DOWN + (MD.UP - MD.DOWN) * outBack(up) - (MD.UP - MD.DOWN) * Math.min(1, down);
          body.rotation.z = Math.sin(now / 260 + v.seed) * .07; body.position.y = Math.sin(now / 180 + v.seed) * .012;
        } else {
          const a = t - v.gt;
          if (v.gone === 'hit') { const sq = Math.min(1, a / .1); body.scale.set(1 + .25 * sq, 1 - .4 * sq, 1 + .25 * sq); y = v.gy - Math.max(0, a - .1) / .22 * (MD.UP - MD.DOWN); }
          else if (v.gone === 'bonk') { body.rotation.z = Math.sin(a * 22) * .25; g.userData.spinStars(a); y = v.gy - Math.max(0, a - .2) / .25 * (MD.UP - MD.DOWN); }
          else if (v.gone === 'auto') { const h = Math.min(1, a / .3); y = Math.max(v.gy, MD.UP) + Math.sin(h * Math.PI) * .22 - Math.max(0, a - .3) / .2 * (MD.UP - MD.DOWN); body.rotation.z = Math.sin(a * 16) * .12 * (1 - h); }   // (a hop: it puts the disc itself, then home)
          else if (v.gone === 'duck') { y = v.gy + (a < .06 ? a / .06 * .08 : .08 - (a - .06) / .12 * (MD.UP - MD.DOWN + .08)); }
          else y = v.gy - a / .16 * (v.gy - MD.DOWN);
          y = Math.max(MD.DOWN, y);
        }
        v.y = y; g.position.y = FY + y;
        if (v.gone && y <= MD.DOWN + .001) { freeMole(g); vis.delete(m.id); m.shown = true; }
      }
      vis.forEach((v, id) => { if (!live.has(id)) { freeMole(v.g); vis.delete(id); } });
      // the lids: open while a mole is out over that hole, shut again once it is back down
      const ldt = Math.min(.05, Math.max(0, (now - (lidT || now)) / 1000)); lidT = now;
      if (board.userData.lid) {
        lidWant.fill(0); vis.forEach((v, id) => { const m = G.moles.find(x => x.id === id); if (m) lidWant[m.sq] = 1; });
        const K = board.userData.lidK;
        for (let sq = 0; sq < 64; sq++) { const w = lidWant[sq], k = K[sq]; if (k !== w) board.userData.lid(sq, w > k ? Math.min(w, k + ldt / .09) : Math.max(w, k - ldt / .2)); }
      }
    }
    let lidT = 0; const lidWant = new Uint8Array(64);

    /* ---------- hammers: a swing onto the mole's head (yours from the near side, the AI's from the far side) ---------- */
    const swings = [];
    function swing(sq, ai, onHit) {
      const h = MD.hammer(ai ? 'blue' : 'red'), L = h.userData.L, [x, z] = pos(sq), hy = FY + .62;
      // the grip sits back toward its player (and a little to the side, as a right hand would)
      const side = ai ? -1 : 1;
      h.position.set(x + .35 * side, hy + .19, z + L * side); h.rotation.y = ai ? Math.PI : 0; h.rotation.order = 'YXZ'; h.rotation.x = 1.25;
      board.add(h);
      const s = { h, t0: performance.now(), hit: false, onHit }; swings.push(s);
    }
    function swingFrame(now) {
      for (let i = swings.length - 1; i >= 0; i--) {
        const s = swings[i], a = (now - s.t0) / 1000;
        let r;
        if (a < .08) r = 1.25 * (1 - Math.pow(a / .08, 2));   // down fast
        else if (a < .2) r = -.06 * Math.sin((a - .08) / .12 * Math.PI);   // squash on the head
        else r = Math.min(1.4, (a - .2) / .18 * 1.4);   // back up and away
        s.h.rotation.x = r;
        const hd = s.h.userData.head; if (a >= .08 && a < .2) { const k = Math.sin((a - .08) / .12 * Math.PI); hd.scale.set(1 + .12 * k, 1 - .18 * k, 1 + .12 * k); } else hd.scale.set(1, 1, 1);
        if (!s.hit && a >= .08) { s.hit = true; if (s.onHit) s.onHit(); }
        s.h.visible = a < .36;
        if (a > .4) { board.remove(s.h); swings.splice(i, 1); }
      }
    }

    /* ---------- the hits (both sides call this; the engine has already decided) ---------- */
    // a side that let its moles go: one of them puts the disc itself (engine AUTO)
    let autoN = 0;
    function autoFx(x) {
      const sq = x.sq, c = x.c, fl = x.flips.slice().sort((a, b) => Math.hypot((a & 7) - (sq & 7), (a >> 3) - (sq >> 3)) - Math.hypot((b & 7) - (sq & 7), (b >> 3) - (sq >> 3)));
      dropDisc(sq, c, 160); fl.forEach((s, i) => flipDisc(s, c, 340 + i * 60, i));
      if (x.ducks && x.ducks.length) later(() => SND.duck(), 180);
      if (c === HUM) { if (autoN++ < 3) toast(tr('auto', lang), 2200); later(() => fxAt(sq, '💨'), 120); }
      hudKey = '';
      if (TOUR && TOUR.onAuto) TOUR.onAuto(c, sq, x);
    }
    function applyHit(c, sq) {
      const r = E.hit(G, c, sq);
      if (r.r === 'put') {
        const fl = r.flips.slice().sort((a, b) => Math.hypot((a & 7) - (sq & 7), (a >> 3) - (sq >> 3)) - Math.hypot((b & 7) - (sq & 7), (b >> 3) - (sq >> 3)));
        swing(sq, c === AIC, () => { SND.piko(c === AIC); });
        dropDisc(sq, c, 120); fl.forEach((s, i) => flipDisc(s, c, 300 + i * 60, i));
        if (r.ducks && r.ducks.length) later(() => SND.duck(), 140);
        if (!G.R.WAVE && c === HUM && E.lead(G, HUM) >= G.R.LEAD && E.legal(G.board, AIC).length) later(() => SND.lock(), 260);
      } else if (r.r === 'stun') {
        swing(sq, c === AIC, () => { SND.piko(c === AIC); if (!G.R.WAVE) later(() => SND.dizzy(), 60); else SND.duck(); });
        if (c === HUM) { toast(tr('wrong', lang)); fxAt(sq, '💫'); }
      } else if (r.r === 'locked' && c === HUM) { SND.lock(); lockPop('nudge'); }
      else if (r.r === 'pass' && c === HUM) { SND.lock(); toast(tr('nomove', lang)); }   // (no move of its own: the hammer does nothing)
      else if (r.r === 'miss' && c === HUM) { swing(sq, false, () => SND.whiff()); }
      hudKey = ''; hud();
      if (TOUR && TOUR.onHit) TOUR.onHit(c, sq, r);
      return r;
    }

    /* ---------- input: the nearest mole to the pointer (on screen), or the hole under it ---------- */
    function onDown(e) {
      if (stopped || over || phase !== 'play') return;
      if (e.button != null && e.button !== 0) return;
      const pr = (x, z, y) => T3.project(x, z, y);
      // the radius that counts as "on the mole": about half a square on screen
      const a0 = pr(0, 0, FY), a1 = pr(CW, 0, FY), rad = Math.max(24, Math.hypot(a1.x - a0.x, a1.y - a0.y) * .62);
      let best = null, bd = 1e9;
      for (const m of G.moles) { if (m.gone || !E.hittable(G, m)) continue; const [x, z] = pos(m.sq); for (const hy of [.3, .55]) { const p = pr(x, z, FY + hy), d = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (d < bd) { bd = d; best = m; } } }
      if (best && bd <= rad) { applyHit(HUM, best.sq); return; }
      const p = T3.pick(e, FY); if (!p) return;
      const c = Math.floor((p.x + SZ / 2) / CW), r = Math.floor((p.z + SZ / 2) / CW);
      if (c < 0 || c > 7 || r < 0 || r > 7) return;
      const sq = r * 8 + c; if (G.board[sq]) return;
      applyHit(HUM, sq);
    }
    ctx.el.addEventListener('pointerdown', onDown);

    /* ---------- the loop ---------- */
    let noMoveSaid = 0, aiNoSaid = 0;
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
      if (phase === 'play' && !over) {
        const ev = E.step(G, dt);
        if (ev.some(x => x.e === 'up')) SND.pop();   // (a wave: one pop for the lot)
        for (const x of ev) if (x.e === 'auto') autoFx(x);
        const sq = AI ? AI.tick(G) : -1; if (sq >= 0) applyHit(AIC, sq);
        // a side with nothing to play
        const hm = E.legal(G.board, HUM).length, am = E.legal(G.board, AIC).length;
        if (!TOUR && !am && hm && aiNoSaid !== G.n) { aiNoSaid = G.n; toast(tr('aino', lang)); }
        if (!TOUR && !hm && am && noMoveSaid !== G.n) { noMoveSaid = G.n; toast(tr('nomove', lang)); }
        if (G.over) finishGame();
        if (ctx.hud) hud();
      }
      lockFx(); SND.bgmTick();
      // tweens
      for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; if (now < a.t0) continue; const k = Math.min(1, (now - a.t0) / a.dur); a.f(k); if (k >= 1) { anims.splice(i, 1); if (a.done) a.done(); } }
      moleFrame(now); swingFrame(now); instFrame();
      kick(120);
    }

    /* ---------- the start: how-to (first time), 3-2-1 ---------- */
    function countdown() {
      phase = 'count'; hud();
      [3, 2, 1].forEach((n, i) => later(() => { big(String(n)); SND.beep(false); }, i * 650));
      later(() => { big(tr('go', lang), 'g', 900); SND.beep(true); SND.bgmStart(); phase = 'play'; last = 0; hudKey = ''; hud(); if (ctx.onTurn) ctx.onTurn(-1); }, 3 * 650);
    }
    const helmSvg = k => `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="38" r="17" fill="#9a6a44"/><circle cx="23" cy="38" r="2.6" fill="#1a1414"/><circle cx="37" cy="38" r="2.6" fill="#1a1414"/><ellipse cx="30" cy="45" rx="4" ry="3" fill="#f28aa0"/><path d="M12 30a18 18 0 0 1 36 0z" fill="${k === 2 ? '#f4f1e8' : '#1c1d22'}" stroke="#555" stroke-width="1"/>${k === 3 ? '<path d="M30 12a18 18 0 0 1 18 18H30z" fill="#f4f1e8" stroke="#555" stroke-width="1"/>' : ''}<rect x="10" y="29" width="40" height="3.4" rx="1.7" fill="${k === 2 ? '#f4f1e8' : '#1c1d22'}" stroke="#555" stroke-width=".8"/></svg>`;
    const lockSvg = '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="14" y="26" width="32" height="24" rx="5" fill="#2f86c8"/><path d="M21 26v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#2f86c8" stroke-width="5"/><circle cx="30" cy="37" r="4" fill="#fff"/></svg>';
    let howEl = null;
    function showHow() {
      const H = HOW[lang] || HOW.en;
      howEl = document.createElement('div'); howEl.className = 'mrhw'; howEl.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
      howEl.innerHTML = `<div class="mrhw-c"><h2>${esc(tr('how', lang))}</h2><ol>${[helmSvg(1), helmSvg(2), helmSvg(3), lockSvg].map((s, i) => `<li>${s}<span>${esc(H[i])}</span></li>`).join('')}</ol><label><input type="checkbox" id="mrNever">${esc(tr('never', lang))}</label><button type="button" id="mrGo">${esc(tr('ok', lang))}</button></div>`;
      document.body.appendChild(howEl);
      howEl.querySelector('#mrGo').addEventListener('click', () => { try { if (howEl.querySelector('#mrNever').checked) localStorage.setItem(HOWKEY, '1'); } catch (e) {} howEl.remove(); howEl = null; countdown(); });
    }
    let howOff = false; try { howOff = localStorage.getItem(HOWKEY) === '1'; } catch (e) {}
    if (ctx.hud) hud();
    if (ctx.onTurn) ctx.onTurn(-1);
    // phones: the shadow map every other frame (the moles move all the time: a full shadow pass each frame was half the GPU time)
    if (T3.coarse && T3.shadowEvery) T3.shadowEvery(2);
    raf = requestAnimationFrame(frame);
    const bgmH = () => SND.bgmAway();
    if (!TOUR) { SND.bgmLoad(); addEventListener('blur', bgmH); addEventListener('focus', bgmH); document.addEventListener('visibilitychange', bgmH); }
    if (TOUR) {} else if (howOff || RS) later(countdown, 500); else later(showHow, 350);

    /* ---------- the end ---------- */
    function finishGame() {
      if (over) return; over = true; phase = 'end';
      const r = E.result(G);
      if (TOUR) { if (TOUR.onOver) later(() => TOUR.onOver(r), 700); return; }
      SND.bgmStop(1.2);
      later(() => { big(tr('end', lang), 'g', 1000); }, 450);
      later(() => {
        if (ended) return; ended = true;
        const me = HUM === 1 ? r.b : r.w, op = HUM === 1 ? r.w : r.b;
        (me > op ? SND.win : SND.lose)();
        ctx.onEnd({ win: me > op, draw: me === op, level, score: me + ' - ' + op });
      }, 1500);
    }
    function finish(why) {   // resign / time
      if (over) return; over = true; phase = 'end'; ended = true; SND.bgmStop(.6);
      ctx.onEnd({ win: false, draw: false, level, score: ctx.t(why === 'time' ? 'act.timeout' : 'act.resigned') });
    }

    const api = {
      human: 0, noBar: true, noUndo: true, noHint: true, noResign: true,
      canUndo: () => false, undo() {}, canHint: () => false, hint: () => Promise.resolve(false),
      canResign: () => !over, resign() { finish('resign'); }, timeout() { finish('time'); },
      // 途中セーブ (atlas/app.js · shared/gamesave.js): the board, the hits, the clock — the game goes on after a fresh 3-2-1
      canSave: () => !stopped && !over && !rated && G.n > 0,
      snap: () => stopped || over || rated || !G.n ? null : Object.assign(E.snap(G), { ply: G.n }),
      stop() {
        stopped = true; current = null; cancelAnimationFrame(raf); timers.forEach(clearTimeout);
        SND.bgmStop(.3); removeEventListener('blur', bgmH); removeEventListener('focus', bgmH); document.removeEventListener('visibilitychange', bgmH);
        ctx.el.removeEventListener('pointerdown', onDown); removeEventListener('resize', onResize);
        css.remove(); if (toastEl) toastEl.remove(); if (howEl) howEl.remove(); lkV.remove(); if (lkPop) lkPop.remove();
        if (T3.shadowEvery) T3.shadowEvery(0);
        document.querySelectorAll('.mrbig,.mrfx').forEach(el => el.remove());
        swings.forEach(s => board.remove(s.h)); vis.forEach(v => board.remove(v.g)); INST.forEach(im => { board.remove(im); im.dispose(); });
      },
      _debug: { G: () => G, phase: () => phase, hit: sq => applyHit(HUM, sq), at: (sq, h) => { const [x, z] = pos(sq); return T3.project(x, z, FY + (h || 0)); }, start: () => { if (howEl) { howEl.remove(); howEl = null; } if (phase === 'intro') countdown(); } },
    };
    /* the rules course's hold on the table */
    if (TOUR) api.tour = {
      // a position: discs as given (new ones drop in), the hits [black, white] (the one-move lead), no moles
      set(cells, o) {
        o = o || {};
        G = E.create({ board: cells, hits: o.hits || [0, 0], rule: Object.assign({}, STILL, o.rule || {}) });
        G.nextSpawn = 1e12; if (o.wave) G.wave = o.wave;   // (wave > 0: a mole let go puts its disc itself — the course's 'let it go' page)
        if (o.lockAcc != null) G.lockAcc = o.lockAcc;
        over = false; ended = false; phase = 'play';
        vis.forEach(v => freeMole(v.g)); vis.clear();
        for (let sq = 0; sq < 64; sq++) {
          const d = discs[sq], want = G.board[sq];
          if (d && (!want || d.color !== want)) { board.remove(d.outer); delete discs[sq]; }
          if (want && !discs[sq]) { if (o.instant) makeDisc(sq, want); else dropDisc(sq, want, 60); }
        }
        if (o.ai) { AI = E.ai(o.ai, AIC, 7); } else AI = null;
        hudKey = ''; if (ctx.hud) hud(); kick(300);
      },
      // a mole at sq (its helmet follows the board), or on every legal square when sq is 'all'
      mole(sq) { const k = G.kinds[sq]; if (!k || E.moleAt(G, sq)) return null; const m = { id: ++G.id, sq, k, t0: G.t - .2, gone: null, t1: 0 }; G.moles.push(m); SND.pop(); return m; },
      clear() { G.moles.forEach(m => { if (!m.gone) { m.gone = 'duck'; m.t1 = G.t; } }); },
      // the normal spawner on (a little rally against an AI)
      live(lv) { G.R.SPAWN = E.RULE.SPAWN; G.R.LIFE = E.RULE.LIFE; G.nextSpawn = G.t + .3; AI = lv ? E.ai(lv, AIC, 11) : null; },
      ai: sq => applyHit(AIC, sq),
      G: () => G, cell: sq => { const [x, z] = pos(sq); return T3.project(x, z, FY + .4); }, dims: { S: SZ, Y: FY },
    };
    current = api;
    return api;
  }

  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.molereversi = {
    saveInfo: (d, lang) => { const x = d.snap && d.snap.board; if (!x) return ''; const b = x.filter(v => v === 1).length, w = x.filter(v => v === 2).length; return 'AI Lv.' + (d.level || 1) + ' · ' + b + ' − ' + w; },
    levels: 20, sides: false, modes: ['ai'], table: true, aiOnly: true, tableModes: ['ai'], levelInfo, start, SND,
    _cur: () => current,
  };
})();
