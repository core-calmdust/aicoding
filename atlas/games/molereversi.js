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
    olK: ['オンラインのレート戦は種目がランダム（部屋では選べます）', 'Rated online games draw the board at random (rooms let you choose)', '在线等级分对局的项目随机决定（房间对局可自选）', '線上積分對局的項目隨機決定（房間對局可自選）', '온라인 레이팅전은 종목이 랜덤이에요(방에서는 고를 수 있어요)', 'En las partidas puntuadas en línea el tablero es al azar (en salas puedes elegirlo)', 'En partie classée en ligne, le plateau est tiré au sort (au choix dans les salons)', 'Nas partidas ranqueadas online o tabuleiro é sorteado (nas salas você escolhe)', 'In gewerteten Online-Partien wird das Brett ausgelost (in Räumen frei wählbar)', 'В рейтинговых играх по сети поле выбирается случайно (в комнатах — на выбор)', 'Puanlı çevrimiçi oyunlarda tahta rastgele seçilir (odalarda seçebilirsin)', 'Di laga berperingkat daring, papan dipilih acak (di ruang bisa dipilih)', 'ऑनलाइन रेटेड खेल में बोर्ड यादृच्छिक चुना जाता है (रूम में आप चुन सकते हैं)', 'في المباريات المصنّفة عبر الإنترنت تُختار اللوحة عشوائيًا (ويمكنك اختيارها في الغرف)'],
    how: ['あそびかた', 'How to play', '玩法', '玩法', '하는 법', 'Cómo jugar', 'Comment jouer', 'Como jogar', 'So spielst du', 'Как играть', 'Nasıl oynanır', 'Cara bermain', 'कैसे खेलें', 'طريقة اللعب'],
    ok: ['はじめる', 'Start', '开始', '開始', '시작', 'Empezar', 'Jouer', 'Começar', 'Los', 'Начать', 'Başla', 'Mulai', 'शुरू करें', 'ابدأ'],
    close: ['閉じる', 'Close', '关闭', '關閉', '닫기', 'Cerrar', 'Fermer', 'Fechar', 'Schließen', 'Закрыть', 'Kapat', 'Tutup', 'बंद करें', 'إغلاق'],
    never: ['もう表示しない', 'Don’t show again', '不再显示', '不再顯示', '다시 보지 않기', 'No volver a mostrar', 'Ne plus afficher', 'Não mostrar de novo', 'Nicht mehr zeigen', 'Больше не показывать', 'Bir daha gösterme', 'Jangan tampilkan lagi', 'फिर न दिखाएँ', 'لا تعرض مجددًا'],
    // the boards and the オプション (2026-12-16 ユーザー「1、2、で、3はルール違いになったりすると面白いかも」)
    gold: ['金のモグラ！もう1回叩ける', 'A gold mole! Whack once more', '金鼹鼠！还能再敲一次', '金鼴鼠！還能再敲一次', '황금 두더지! 한 번 더 칠 수 있다', '¡Topo de oro! Golpea otra vez', 'Taupe dorée ! Encore un coup', 'Toupeira dourada! Mais um golpe', 'Goldmaulwurf! Noch ein Schlag', 'Золотой крот! Ещё один удар', 'Altın köstebek! Bir vuruş daha', 'Tikus emas! Pukul sekali lagi', 'सुनहरा छछूंदर! एक वार और', 'خُلد ذهبي! ضربة أخرى'],
    goldAi: ['AIが金のモグラを取った！', 'The AI got the gold mole!', 'AI抢到了金鼹鼠！', 'AI搶到了金鼴鼠！', 'AI가 황금 두더지를 잡았다!', '¡La IA atrapó el topo de oro!', 'L’IA a eu la taupe dorée !', 'A IA pegou a toupeira dourada!', 'Die KI hat den Goldmaulwurf!', 'ИИ взял золотого крота!', 'YZ altın köstebeği kaptı!', 'AI dapat tikus emas!', 'AI ने सुनहरा छछूंदर ले लिया!', 'أخذ الذكاء الخُلد الذهبي!'],
    bpSub: ['盤ごとにルールが少しちがうよ', 'Each board bends the rules a little', '每个棋盘的规则都略有不同', '每個棋盤的規則都略有不同', '보드마다 규칙이 조금씩 달라', 'Cada tablero cambia un poco las reglas', 'Chaque plateau change un peu les règles', 'Cada tabuleiro muda um pouco as regras', 'Jedes Brett ändert die Regeln ein wenig', 'На каждом поле правила чуть другие', 'Her tahtada kurallar biraz farklı', 'Tiap papan aturannya sedikit beda', 'हर बोर्ड पर नियम थोड़े अलग हैं', 'لكل لوحة قواعد مختلفة قليلًا'],
    kLawn: ["基本のルール。2.6秒ごとにモグラが4匹出て、1つの波で叩けるのは1回だけ。自分の色のヘルメットのモグラを叩くと、そのマスに石が置ける", "The basic rules. Every 2.6 s four moles pop up, and you get one whack per wave. Whack a mole in your colour’s helmet to put your disc on its square", "基本规则。每2.6秒冒出4只鼹鼠，每一波只能敲1次。敲戴着自己颜色头盔的鼹鼠，就能在那一格落子", "基本規則。每2.6秒冒出4隻鼴鼠，每一波只能敲1次。敲戴著自己顏色頭盔的鼴鼠，就能在那一格落子", "기본 규칙. 2.6초마다 두더지 4마리가 나오고, 한 웨이브에 한 번만 칠 수 있다. 내 색 헬멧 두더지를 치면 그 칸에 돌을 둔다", "Las reglas básicas. Cada 2,6 s salen cuatro topos y solo puedes golpear una vez por oleada. Golpea un topo con el casco de tu color para poner tu ficha en su casilla", "Les règles de base. Toutes les 2,6 s, quatre taupes sortent et vous ne tapez qu’une fois par vague. Tapez une taupe au casque de votre couleur pour poser votre pion sur sa case", "As regras básicas. A cada 2,6 s saem quatro toupeiras e você bate só uma vez por onda. Acerte uma toupeira com o capacete da sua cor para pôr sua peça na casa dela", "Die Grundregeln. Alle 2,6 s kommen vier Maulwürfe hoch, pro Welle hast du einen Schlag. Triff einen Maulwurf mit dem Helm deiner Farbe, um deinen Stein auf sein Feld zu setzen", "Базовые правила. Каждые 2,6 с вылезают четыре крота, за волну можно ударить один раз. Ударь крота в каске своего цвета — и твоя фишка встанет на его клетку", "Temel kurallar. Her 2,6 saniyede dört köstebek çıkar ve her dalgada bir kez vurabilirsin. Kendi renginde kasklı köstebeğe vurursan taşın o kareye konur", "Aturan dasar. Tiap 2,6 detik muncul empat tikus tanah, dan tiap gelombang kamu hanya boleh memukul sekali. Pukul tikus berhelm warnamu untuk menaruh keping di petaknya", "बुनियादी नियम। हर 2.6 सेकंड में चार छछूँदर निकलते हैं और हर लहर में एक ही वार। अपने रंग के हेलमेट वाले छछूँदर पर वार करो तो उस खाने पर तुम्हारी गोटी रखी जाती है", "القواعد الأساسية. كل 2.6 ثانية يخرج أربعة خُلد، ولك ضربة واحدة في كل موجة. اضرب خُلدًا بخوذة لونك لتضع حجرك في مربعه"],
    kFair: ["ときどき金色のモグラが出る。白黒どちらも叩ける早い者勝ちで、叩くと石を置いたうえ、その波にもう1回叩ける。ほかは標準と同じ", "Now and then a golden mole pops up. Either side may whack it — first come, first served — and it puts your disc and gives you one more whack that wave. Otherwise the basic rules", "不时会冒出金色鼹鼠。黑白双方都能敲，先到先得：敲中就能落子，而且这一波还能再敲1次。其余与标准规则相同", "不時會冒出金色鼴鼠。黑白雙方都能敲，先到先得：敲中就能落子，而且這一波還能再敲1次。其餘與標準規則相同", "가끔 황금 두더지가 나온다. 흑백 모두 칠 수 있는 선착순으로, 치면 돌을 두고 그 웨이브에 한 번 더 칠 수 있다. 나머지는 기본 규칙과 같다", "De vez en cuando sale un topo dorado. Los dos pueden golpearlo —gana el más rápido— y pone tu ficha y te da otro golpe en esa oleada. Lo demás, como las reglas básicas", "De temps en temps, une taupe dorée sort. Les deux camps peuvent la taper — premier arrivé, premier servi — : elle pose votre pion et vous donne un coup de plus dans la vague. Sinon, règles de base", "De vez em quando sai uma toupeira dourada. Os dois podem acertá-la — quem chegar primeiro leva — e ela põe sua peça e dá mais uma batida nessa onda. O resto como nas regras básicas", "Ab und zu kommt ein goldener Maulwurf. Beide dürfen ihn treffen – wer zuerst kommt –, er setzt deinen Stein und gibt dir in dieser Welle einen Schlag mehr. Sonst die Grundregeln", "Иногда вылезает золотой крот. Бить его могут оба — кто первый, тот и успел: фишка ставится, и в этой волне можно ударить ещё раз. В остальном базовые правила", "Arada bir altın köstebek çıkar. İki taraf da vurabilir — ilk gelen alır —; taşını koyar ve o dalgada bir vuruş daha kazandırır. Gerisi temel kurallar", "Sesekali muncul tikus tanah emas. Kedua pihak boleh memukulnya — siapa cepat dia dapat — kepingmu ditaruh dan kamu dapat satu pukulan lagi di gelombang itu. Selebihnya aturan dasar", "कभी-कभी सुनहरा छछूँदर निकलता है। दोनों उस पर वार कर सकते हैं — जो पहले, वही जीते — गोटी रखी जाती है और उस लहर में एक वार और मिलता है। बाक़ी बुनियादी नियम", "أحيانًا يخرج خُلد ذهبي. يستطيع الطرفان ضربه، والأسرع يفوز: يضع حجرك ويمنحك ضربة أخرى في تلك الموجة. والباقي كالقواعد الأساسية"],
    kFarm: ["カカシのマスが4つ（6×6は2つ）。そこには石が置けず、挟む並びもそこで止まる。カカシは盤の中心に対して点対称に立つ", "Four squares hold scarecrows (two on 6×6). No disc goes there, and a line of flips stops at them. They stand point-symmetric about the centre", "有4个稻草人格（6×6为2个）。那里不能落子，夹子的连线也在那里中断。稻草人以盘面中心点对称排列", "有4個稻草人格（6×6為2個）。那裡不能落子，夾子的連線也在那裡中斷。稻草人以盤面中心點對稱排列", "허수아비 칸이 4개(6×6은 2개). 돌을 둘 수 없고, 뒤집는 줄도 거기서 끊긴다. 허수아비는 판 중심에 대해 점대칭으로 선다", "Cuatro casillas tienen espantapájaros (dos en 6×6). Ahí no va ninguna ficha y las líneas para voltear se cortan en ellas. Están en simetría respecto al centro", "Quatre cases portent un épouvantail (deux en 6×6). On n’y pose rien et les lignes de retournement s’y arrêtent. Ils sont symétriques par rapport au centre", "Quatro casas têm espantalhos (duas no 6×6). Ali não entra peça e as linhas de virada param nelas. Eles ficam simétricos em relação ao centro", "Vier Felder tragen Vogelscheuchen (zwei auf 6×6). Dort kommt kein Stein hin, und Reihen zum Umdrehen enden an ihnen. Sie stehen punktsymmetrisch zur Mitte", "На четырёх клетках стоят пугала (на 6×6 — на двух). Туда нельзя ставить, и линии переворота на них обрываются. Пугала стоят симметрично относительно центра", "Dört karede korkuluk var (6×6’da iki). Oraya taş konmaz, çevirme sıraları da orada kesilir. Korkuluklar merkeze göre simetrik durur", "Empat petak berisi orang-orangan sawah (dua di 6×6). Keping tak bisa ditaruh di sana dan barisan pembalik terputus di situ. Letaknya simetris terhadap pusat", "चार खानों पर बिजूके हैं (6×6 में दो)। वहाँ गोटी नहीं रखी जा सकती और पलटने वाली कतार वहीं रुक जाती है। ये बीच के बिंदु के सापेक्ष सममित खड़े हैं", "في أربعة مربعات فزّاعات (مربعان في 6×6). لا يوضع فيها حجر، وتنقطع عندها صفوف القلب. وهي متناظرة حول المركز"],
    kSnow: ["雪だるまのマスには石が置けず、挟む並びもそこで止まる。雪だるまは8波目と14波目に1組ずつとけて、空きマスになる（6×6は8波目に1組）", "Snowman squares take no disc, and a line of flips stops at them. A pair melts at wave 8 and another at wave 14, leaving empty squares (6×6: one pair, at wave 8)", "雪人格不能落子，夹子的连线也在那里中断。第8波和第14波各融化一对，变成空格（6×6在第8波融化一对）", "雪人格不能落子，夾子的連線也在那裡中斷。第8波和第14波各融化一對，變成空格（6×6在第8波融化一對）", "눈사람 칸에는 돌을 둘 수 없고 뒤집는 줄도 거기서 끊긴다. 8번째와 14번째 웨이브에 한 쌍씩 녹아 빈칸이 된다(6×6은 8번째에 한 쌍)", "En las casillas con muñeco de nieve no va ficha y las líneas para voltear se cortan. Un par se derrite en la oleada 8 y otro en la 14 y quedan vacías (6×6: un par, en la 8)", "Les cases à bonhomme de neige ne prennent pas de pion et arrêtent les lignes. Une paire fond à la vague 8, une autre à la 14 : les cases se libèrent (6×6 : une paire, à la vague 8)", "As casas com boneco de neve não recebem peça e cortam as linhas de virada. Um par derrete na onda 8 e outro na 14, deixando casas vazias (6×6: um par, na onda 8)", "Auf Schneemann-Felder kommt kein Stein, und Reihen enden an ihnen. In Welle 8 und Welle 14 schmilzt je ein Paar und die Felder werden frei (6×6: ein Paar, in Welle 8)", "На клетки со снеговиками ставить нельзя, линии переворота на них обрываются. На 8-й и 14-й волне тает по паре, и клетки освобождаются (6×6: одна пара, на 8-й)", "Kardan adam karelerine taş konmaz, çevirme sıraları da orada kesilir. 8. ve 14. dalgada birer çift erir ve kareler boşalır (6×6: bir çift, 8. dalgada)", "Petak manusia salju tak bisa diisi keping, dan barisan pembalik terputus di sana. Sepasang meleleh di gelombang 8 dan sepasang lagi di gelombang 14, petaknya jadi kosong (6×6: sepasang, di gelombang 8)", "हिममानव वाले खानों पर गोटी नहीं रखी जाती और पलटने वाली कतार वहीं रुकती है। 8वीं और 14वीं लहर में एक-एक जोड़ी पिघलकर खाली खाने बन जाती है (6×6 में 8वीं लहर में एक जोड़ी)", "مربعات رجل الثلج لا يوضع فيها حجر، وتنقطع عندها صفوف القلب. يذوب زوج في الموجة 8 وزوج آخر في الموجة 14 فتصبح فارغة (في 6×6 زوج واحد في الموجة 8)"],
    kBeach: ["3波ごとに大波が来る。大波ではモグラが2匹多く出て、白黒どちらもその波は2回叩ける。ほかは標準と同じ", "Every third wave is a big wave: two more moles come up, and both sides may whack twice that wave. Otherwise the basic rules", "每3波来一次大浪：多冒出2只鼹鼠，这一波黑白双方都能敲2次。其余与标准规则相同", "每3波來一次大浪：多冒出2隻鼴鼠，這一波黑白雙方都能敲2次。其餘與標準規則相同", "3웨이브마다 큰 파도가 온다. 두더지가 2마리 더 나오고, 그 웨이브는 흑백 모두 두 번 칠 수 있다. 나머지는 기본 규칙과 같다", "Cada tercera oleada es una ola grande: salen dos topos más y los dos pueden golpear dos veces en ella. Lo demás, como las reglas básicas", "Une vague sur trois est une grosse vague : deux taupes de plus sortent et chaque camp tape deux fois. Sinon, règles de base", "A cada três ondas vem uma onda grande: saem duas toupeiras a mais e os dois batem duas vezes nela. O resto como nas regras básicas", "Jede dritte Welle ist eine große Welle: zwei Maulwürfe mehr, und beide dürfen zweimal schlagen. Sonst die Grundregeln", "Каждая третья волна — большая: кротов на два больше, и оба игрока бьют дважды. В остальном базовые правила", "Her üç dalgada bir büyük dalga gelir: iki köstebek fazla çıkar ve iki taraf da o dalgada iki kez vurur. Gerisi temel kurallar", "Tiap gelombang ketiga adalah ombak besar: dua tikus tanah lebih banyak muncul dan kedua pihak boleh memukul dua kali. Selebihnya aturan dasar", "हर तीसरी लहर बड़ी लहर होती है: दो छछूँदर ज़्यादा निकलते हैं और उस लहर में दोनों दो बार वार कर सकते हैं। बाक़ी बुनियादी नियम", "كل موجة ثالثة موجة كبيرة: يخرج خُلدان إضافيان ويضرب كل طرف مرتين فيها. والباقي كالقواعد الأساسية"],
    kIsle: ["宝箱のマスが4つ（6×6は2つ）。終局でそのマスに自分の石があれば、石4個ぶんとして数える。宝箱は点対称に置かれる", "Four squares hold chests (two on 6×6). A chest square with your disc on it at the end counts as 4 discs. The chests lie point-symmetric", "有4个宝箱格（6×6为2个）。终局时宝箱格上是自己的棋子，就算作4颗。宝箱以点对称摆放", "有4個寶箱格（6×6為2個）。終局時寶箱格上是自己的棋子，就算作4顆。寶箱以點對稱擺放", "보물상자 칸이 4개(6×6은 2개). 끝날 때 그 칸에 내 돌이 있으면 돌 4개로 센다. 보물상자는 점대칭으로 놓인다", "Cuatro casillas tienen cofres (dos en 6×6). Un cofre con tu ficha encima al final cuenta como 4 fichas. Están en simetría respecto al centro", "Quatre cases portent un coffre (deux en 6×6). Un coffre sous votre pion à la fin compte pour 4 pions. Ils sont symétriques par rapport au centre", "Quatro casas têm baús (duas no 6×6). Um baú com sua peça no fim vale 4 peças. Eles ficam simétricos em relação ao centro", "Vier Felder tragen Schatztruhen (zwei auf 6×6). Liegt am Ende dein Stein darauf, zählt er als 4 Steine. Die Truhen liegen punktsymmetrisch", "На четырёх клетках сундуки (на 6×6 — на двух). Сундук под твоей фишкой в конце считается за 4 фишки. Они стоят симметрично", "Dört karede sandık var (6×6’da iki). Oyun sonunda üstünde senin taşın olan sandık 4 taş sayılır. Sandıklar merkeze göre simetrik", "Empat petak berisi peti harta (dua di 6×6). Di akhir, peti yang ditempati kepingmu dihitung 4 keping. Letaknya simetris terhadap pusat", "चार खानों पर ख़ज़ाने के संदूक हैं (6×6 में दो)। अंत में जिस संदूक पर तुम्हारी गोटी हो, वह 4 गोटियों के बराबर गिना जाता है। संदूक सममित रखे जाते हैं", "في أربعة مربعات صناديق كنز (مربعان في 6×6). الصندوق الذي عليه حجرك في النهاية يُحسب 4 أحجار. وهي متناظرة حول المركز"],
    dLawn: ['ふつうのルール', 'The plain rules', '标准规则', '標準規則', '기본 규칙', 'Las reglas de siempre', 'Les règles de base', 'As regras normais', 'Die normalen Regeln', 'Обычные правила', 'Normal kurallar', 'Aturan biasa', 'सामान्य नियम', 'القواعد العادية'],
    dFair: ['ときどき金のモグラ。早い者勝ちで、叩くとその波にもう1回叩ける', 'Now and then a gold mole: first to whack it gets one more whack that wave', '不时出现金鼹鼠：先敲到的人这一波还能再敲一次', '不時出現金鼴鼠：先敲到的人這一波還能再敲一次', '가끔 황금 두더지: 먼저 친 쪽은 그 웨이브에 한 번 더', 'A veces un topo de oro: quien lo golpea primero tiene otro golpe en la oleada', 'Parfois une taupe dorée : la première à la taper a un coup de plus dans la vague', 'Às vezes uma toupeira dourada: quem martelar primeiro ganha mais um golpe na onda', 'Ab und zu ein Goldmaulwurf: Wer ihn zuerst trifft, hat in der Welle noch einen Schlag', 'Иногда золотой крот: кто ударит первым, бьёт в волне ещё раз', 'Arada altın köstebek: ilk vuran o dalgada bir kez daha vurur', 'Kadang tikus emas: yang pertama memukulnya dapat satu pukulan lagi di gelombang itu', 'कभी-कभी सुनहरा छछूंदर: पहले ठोकने वाले को उस लहर में एक वार और', 'أحيانًا خُلد ذهبي: من يضربه أولًا يحصل على ضربة أخرى في الموجة'],
    dFarm: ['カカシのマスには石が置けず、並びもそこで止まる', 'Scarecrows hold squares: no disc goes there, and a line stops at them', '稻草人占着格子：那里不能落子，连线也在那里中断', '稻草人佔著格子：那裡不能落子，連線也在那裡中斷', '허수아비 칸에는 돌을 못 두고, 줄도 거기서 끊긴다', 'Los espantapájaros ocupan casillas: ahí no va ficha y las líneas se cortan', 'Des épouvantails gardent des cases : on n’y pose rien et les lignes s’y arrêtent', 'Espantalhos ocupam casas: ali não entra peça e as linhas param neles', 'Vogelscheuchen besetzen Felder: Dort kommt kein Stein hin, Reihen enden dort', 'Пугала занимают клетки: туда не ставят фишку, линии на них обрываются', 'Korkuluklar kare tutar: oraya taş konmaz, sıra orada kesilir', 'Orang-orangan sawah menempati petak: tak bisa diisi, garis berhenti di sana', 'बिजूके खाने घेरते हैं: वहाँ गोटी नहीं लगती और लाइन वहीं रुकती है', 'الفزّاعات تحتل خانات: لا يوضع فيها حجر ويتوقف الخط عندها'],
    dSnow: ['雪だるまのマスは置けず並びも止まる。途中でとけて空きマスに', 'Snowmen hold squares and stop lines, until they melt and free them', '雪人占着格子、挡住连线，融化后变成空格', '雪人佔著格子、擋住連線，融化後變成空格', '눈사람 칸은 못 두고 줄도 막히지만, 녹으면 빈칸이 된다', 'Los muñecos de nieve ocupan casillas y cortan líneas, hasta que se derriten', 'Les bonshommes de neige bloquent cases et lignes, puis fondent et les libèrent', 'Bonecos de neve ocupam casas e cortam linhas, até derreterem', 'Schneemänner besetzen Felder und stoppen Reihen, bis sie schmelzen', 'Снеговики занимают клетки и рвут линии, пока не растают', 'Kardan adamlar kare tutar ve sırayı keser, eriyince kare boşalır', 'Manusia salju menempati petak dan memutus garis, sampai meleleh', 'हिममानव खाने घेरते हैं और लाइन रोकते हैं, पिघलने पर खाना खाली', 'رجال الثلج يحتلون خانات ويقطعون الخطوط حتى يذوبوا'],
    dBeach: ['3波ごとに大波：モグラが増えて、その波は2回叩ける', 'Every third wave is a big one: more moles, and two whacks each', '每三波来一次大浪：鼹鼠更多，这一波能敲两次', '每三波來一次大浪：鼴鼠更多，這一波能敲兩次', '3번째 웨이브마다 큰 파도: 두더지가 늘고 두 번 칠 수 있다', 'Cada tercera oleada es grande: más topos y dos golpes cada uno', 'Une vague sur trois est une grosse : plus de taupes et deux coups chacun', 'A cada três ondas, uma onda grande: mais toupeiras e dois golpes', 'Jede dritte Welle ist groß: mehr Maulwürfe, zwei Schläge für jeden', 'Каждая третья волна большая: кротов больше, по два удара', 'Her üç dalgada bir büyük dalga: daha çok köstebek, ikişer vuruş', 'Tiap gelombang ketiga besar: tikus lebih banyak, dua pukulan', 'हर तीसरी लहर बड़ी: ज़्यादा छछूंदर, उस लहर में दो वार', 'كل ثالث موجة كبيرة: خُلد أكثر وضربتان لكل لاعب'],
    dIsle: ['宝箱のマスは、最後に持っていると石4個ぶんになる', 'A chest square you hold at the end counts as 4 discs', '终局时占着宝箱格，算作4颗棋子', '終局時佔著寶箱格，算作4顆棋子', '마지막에 보물상자 칸을 가지면 돌 4개로 센다', 'Una casilla de cofre tuya al final vale 4 fichas', 'Une case coffre tenue à la fin compte pour 4 pions', 'Uma casa de baú sua no fim vale 4 peças', 'Ein Schatzfeld zählt am Ende als 4 Steine', 'Клетка с сундуком в конце стоит 4 фишки', 'Sonda elindeki sandık karesi 4 taş sayılır', 'Petak peti milikmu di akhir bernilai 4 keping', 'अंत में आपका संदूक वाला खाना 4 गोटियों के बराबर', 'خانة الصندوق التي تملكها في النهاية تُحسب 4 أحجار'],
    melt: ['雪だるまがとけた！', 'The snowmen melted!', '雪人融化了！', '雪人融化了！', '눈사람이 녹았다!', '¡Los muñecos se derritieron!', 'Les bonshommes ont fondu !', 'Os bonecos derreteram!', 'Die Schneemänner sind geschmolzen!', 'Снеговики растаяли!', 'Kardan adamlar eridi!', 'Manusia salju meleleh!', 'हिममानव पिघल गए!', 'ذاب رجال الثلج!'],
    bigWave: ['大波！この波は2回叩ける', 'Big wave! Two whacks this wave', '大浪！这一波能敲两次', '大浪！這一波能敲兩次', '큰 파도! 이번엔 두 번 칠 수 있다', '¡Gran oleada! Dos golpes', 'Grosse vague ! Deux coups', 'Onda grande! Dois golpes', 'Große Welle! Zwei Schläge', 'Большая волна! Два удара', 'Büyük dalga! İki vuruş', 'Gelombang besar! Dua pukulan', 'बड़ी लहर! इस बार दो वार', 'موجة كبيرة! ضربتان'],
    oSpeed: ['速さ', 'Speed', '速度', '速度', '속도', 'Velocidad', 'Vitesse', 'Velocidade', 'Tempo', 'Скорость', 'Hız', 'Kecepatan', 'रफ़्तार', 'السرعة'],
    sSlow: ['ゆっくり', 'Slow', '慢', '慢', '느리게', 'Lenta', 'Lente', 'Lenta', 'Langsam', 'Медленно', 'Yavaş', 'Lambat', 'धीमी', 'بطيئة'],
    sNorm: ['ふつう', 'Normal', '普通', '普通', '보통', 'Normal', 'Normale', 'Normal', 'Normal', 'Обычно', 'Normal', 'Normal', 'सामान्य', 'عادية'],
    sFast: ['速い', 'Fast', '快', '快', '빠르게', 'Rápida', 'Rapide', 'Rápida', 'Schnell', 'Быстро', 'Hızlı', 'Cepat', 'तेज़', 'سريعة'],
    dSlow: ['波は3.4秒ごと、モグラは2.4秒出ている', 'A wave every 3.4 s; moles stay up 2.4 s', '每3.4秒一波，鼹鼠停留2.4秒', '每3.4秒一波，鼴鼠停留2.4秒', '3.4초마다 웨이브, 두더지는 2.4초', 'Una oleada cada 3,4 s; los topos duran 2,4 s', 'Une vague toutes les 3,4 s ; taupes 2,4 s', 'Uma onda a cada 3,4 s; toupeiras ficam 2,4 s', 'Alle 3,4 s eine Welle, Maulwürfe 2,4 s oben', 'Волна каждые 3,4 с, кроты 2,4 с', '3,4 sn’de bir dalga, köstebek 2,4 sn', 'Gelombang tiap 3,4 dtk, tikus 2,4 dtk', 'हर 3.4 सेकंड लहर, छछूंदर 2.4 सेकंड', 'موجة كل 3.4 ث، والخُلد 2.4 ث'],
    dNorm: ['波は2.6秒ごと、モグラは1.8秒出ている', 'A wave every 2.6 s; moles stay up 1.8 s', '每2.6秒一波，鼹鼠停留1.8秒', '每2.6秒一波，鼴鼠停留1.8秒', '2.6초마다 웨이브, 두더지는 1.8초', 'Una oleada cada 2,6 s; los topos duran 1,8 s', 'Une vague toutes les 2,6 s ; taupes 1,8 s', 'Uma onda a cada 2,6 s; toupeiras ficam 1,8 s', 'Alle 2,6 s eine Welle, Maulwürfe 1,8 s oben', 'Волна каждые 2,6 с, кроты 1,8 с', '2,6 sn’de bir dalga, köstebek 1,8 sn', 'Gelombang tiap 2,6 dtk, tikus 1,8 dtk', 'हर 2.6 सेकंड लहर, छछूंदर 1.8 सेकंड', 'موجة كل 2.6 ث، والخُلد 1.8 ث'],
    dFast: ['波は2秒ごと、モグラは1.4秒出ている', 'A wave every 2 s; moles stay up 1.4 s', '每2秒一波，鼹鼠停留1.4秒', '每2秒一波，鼴鼠停留1.4秒', '2초마다 웨이브, 두더지는 1.4초', 'Una oleada cada 2 s; los topos duran 1,4 s', 'Une vague toutes les 2 s ; taupes 1,4 s', 'Uma onda a cada 2 s; toupeiras ficam 1,4 s', 'Alle 2 s eine Welle, Maulwürfe 1,4 s oben', 'Волна каждые 2 с, кроты 1,4 с', '2 sn’de bir dalga, köstebek 1,4 sn', 'Gelombang tiap 2 dtk, tikus 1,4 dtk', 'हर 2 सेकंड लहर, छछूंदर 1.4 सेकंड', 'موجة كل 2 ث، والخُلد 1.4 ث'],
    oSize: ['盤の大きさ', 'Board size', '棋盘大小', '棋盤大小', '보드 크기', 'Tamaño del tablero', 'Taille du plateau', 'Tamanho do tabuleiro', 'Brettgröße', 'Размер поля', 'Tahta boyutu', 'Ukuran papan', 'बोर्ड का आकार', 'حجم اللوحة'],
    d8: ['いつものリバーシの盤', 'The usual reversi board', '常规的黑白棋棋盘', '常規的黑白棋棋盤', '일반 리버시 판', 'El tablero de reversi de siempre', 'Le plateau de reversi habituel', 'O tabuleiro de reversi de sempre', 'Das übliche Reversi-Brett', 'Обычное поле реверси', 'Bildik reversi tahtası', 'Papan reversi biasa', 'आम रिवर्सी बोर्ड', 'لوحة الريفرسي المعتادة'],
    // online (2026-12-16 ユーザー「Aの形を取れるのであればぜひ実装してほしい」): the other side is a person
    chanceOl: ['相手はもう叩いた。じっくり選ぼう', 'Your opponent has whacked: take your pick', '对手已经敲了，慢慢挑', '對手已經敲了，慢慢挑', '상대는 이미 때렸어. 천천히 골라', 'Tu rival ya golpeó: elige con calma', 'L’adversaire a tapé : choisis tranquillement', 'O rival já martelou: escolha com calma', 'Der Gegner hat gehauen: wähl in Ruhe', 'Соперник уже ударил: выбирай спокойно', 'Rakip vurdu: acele etmeden seç', 'Lawan sudah memukul: pilih pelan-pelan', 'विरोधी ठोक चुका: आराम से चुनो', 'الخصم ضرب: اختر على مهل'],
    goldOp: ['相手が金のモグラを取った！', 'Your opponent got the gold mole!', '对手抢到了金鼹鼠！', '對手搶到了金鼴鼠！', '상대가 황금 두더지를 잡았다!', '¡Tu rival atrapó el topo de oro!', 'L’adversaire a eu la taupe dorée !', 'O rival pegou a toupeira de ouro!', 'Der Gegner hat den goldenen Maulwurf!', 'Соперник поймал золотого крота!', 'Rakip altın köstebeği kaptı!', 'Lawan dapat tikus tanah emas!', 'विरोधी ने सुनहरा छछूंदर ले लिया!', 'الخصم أخذ الخُلد الذهبي!'],
    opNo: ['相手は打てる場所がない！', 'Your opponent has no move!', '对手没有可下的位置！', '對手沒有可下的位置！', '상대는 둘 곳이 없다!', '¡Tu rival no tiene jugada!', 'L’adversaire n’a aucun coup !', 'O rival não tem lance!', 'Der Gegner hat keinen Zug!', 'У соперника нет хода!', 'Rakibin hamlesi yok!', 'Lawan tidak punya langkah!', 'विरोधी के पास कोई चाल नहीं!', 'الخصم بلا نقلة!'],
    olB: ['あなたは黒', 'You are black', '你执黑', '你執黑', '당신은 흑', 'Juegas con negras', 'Tu as les noirs', 'Você joga de pretas', 'Du spielst Schwarz', 'Вы играете чёрными', 'Siyahsın', 'Kamu hitam', 'तुम काले हो', 'أنت بالأسود'],
    olW: ['あなたは白', 'You are white', '你执白', '你執白', '당신은 백', 'Juegas con blancas', 'Tu as les blancs', 'Você joga de brancas', 'Du spielst Weiß', 'Вы играете белыми', 'Beyazsın', 'Kamu putih', 'तुम सफ़ेद हो', 'أنت بالأبيض'],
    olAway: ['相手の接続が切れた… {s}秒以内に戻らなければ勝ち', 'Your opponent lost the connection… back within {s} s, or you win', '对手断线了… {s}秒内不回来你就赢了', '對手斷線了… {s}秒內不回來你就贏了', '상대 연결이 끊겼다… {s}초 안에 안 돌아오면 승리', 'Tu rival se desconectó… si no vuelve en {s} s, ganas', 'L’adversaire est déconnecté… s’il ne revient pas sous {s} s, tu gagnes', 'O rival caiu… se não voltar em {s} s, você vence', 'Der Gegner ist weg… kommt er nicht binnen {s} s zurück, gewinnst du', 'Соперник отключился… не вернётся за {s} с — победа твоя', 'Rakibin bağlantısı koptu… {s} sn içinde dönmezse kazanırsın', 'Lawan terputus… kalau tidak kembali dalam {s} dtk, kamu menang', 'विरोधी का कनेक्शन टूटा… {s} सेकंड में न लौटा तो तुम जीते', 'انقطع اتصال الخصم… إن لم يعد خلال {s} ث تفوز'],
    d6: ['すぐ終わる小さな盤（約半分の時間）', 'A small board for a quick game (about half the time)', '很快结束的小棋盘（约一半时间）', '很快結束的小棋盤（約一半時間）', '금방 끝나는 작은 판(약 절반 시간)', 'Tablero pequeño para una partida rápida (la mitad de tiempo)', 'Petit plateau pour une partie rapide (moitié moins longue)', 'Tabuleiro pequeno para uma partida rápida (metade do tempo)', 'Kleines Brett für ein schnelles Spiel (halb so lang)', 'Маленькое поле для быстрой партии (вдвое короче)', 'Hızlı oyun için küçük tahta (yarı süre)', 'Papan kecil untuk main cepat (sekitar separuh waktu)', 'जल्दी ख़त्म होने वाला छोटा बोर्ड (लगभग आधा समय)', 'لوحة صغيرة لمباراة سريعة (نحو نصف الوقت)'],
  };
  // the how-to card (2026-12-16 [こあ]「グラフィカルに読みやすく」): four picture cards, each [a short headline, one line under it] —
  // [black helmet = yours, the other colour, the split helmet, one whack per wave]; the pictures are drawn in showHow
  const HOW = {
    ja: [["黒いヘルメットを叩く", "そこに石が置けて、挟んだ石が裏返る"], ["白いヘルメットは相手", "叩くと消せるが、その波の1回を使う。打てる所がない時はパス"], ["白黒半分は早い者勝ち", "どちらが叩いても、叩いた人の石が置ける"], ["1つの波で叩けるのは1回", "見送ると帰るモグラが勝手に置く。打てなくなったら石の多い方の勝ち"]],
    en: [["Whack black helmets", "Your disc goes in and flips the flanked discs"], ["White helmets are the AI’s", "Whacking one makes it vanish but spends your whack of the wave. No move: you pass"], ["Half-and-half: first come, first served", "Whoever whacks it first places their disc"], ["One whack per wave", "Let them go and one puts your disc down by itself. No moves left: most discs wins"]],
    zh: [["敲黑头盔", "在那里落子，夹住的棋子翻面"], ["白头盔是对手的", "敲了会消失，但用掉这一波的1次。无处可下时停一手"], ["黑白各半：先到先得", "谁先敲，就落谁的子"], ["每波只能敲1次", "放着不敲，回洞的鼹鼠会替你落子。都下不了时子多者胜"]],
    'zh-TW': [["敲黑頭盔", "在那裡落子，夾住的棋子翻面"], ["白頭盔是對手的", "敲了會消失，但用掉這一波的1次。無處可下時停一手"], ["黑白各半：先搶先贏", "誰先敲，就落誰的子"], ["每波只能敲1次", "放著不敲，回洞的鼴鼠會替你落子。都下不了時子多者勝"]],
    ko: [["검은 헬멧을 친다", "그 자리에 돌을 두고, 낀 돌이 뒤집힌다"], ["흰 헬멧은 상대 두더지", "치면 사라지지만 그 웨이브의 1번을 쓴다. 둘 곳이 없으면 패스"], ["흑백 반반은 먼저 치는 사람 것", "먼저 친 사람의 돌이 놓인다"], ["웨이브마다 1번만", "그냥 보내면 돌아가는 두더지가 대신 둔다. 둘 곳이 없으면 돌이 많은 쪽 승리"]],
    es: [["Golpea cascos negros", "Tu ficha entra ahí y voltea las encerradas"], ["Los cascos blancos son de la IA", "Golpearlo lo hace desaparecer, pero gasta tu golpe de la oleada. Sin jugada, pasas"], ["Mitad y mitad: ¡el primero gana!", "Quien lo golpee primero pone su ficha"], ["Un golpe por oleada", "Si los dejas ir, uno pone tu ficha solo. Sin jugadas, gana quien tenga más fichas"]],
    fr: [["Tape les casques noirs", "Ton pion se pose là et retourne ceux encadrés"], ["Les casques blancs sont à l’IA", "En taper un le fait disparaître, mais coûte ton coup de la vague. Sans coup, tu passes"], ["Mi-noir mi-blanc : premier arrivé !", "Celui qui tape le premier pose son pion"], ["Un coup par vague", "Laisse-les filer et l’une pose ton pion toute seule. Plus de coups : le plus de pions gagne"]],
    pt: [["Martele capacetes pretos", "Sua peça entra ali e vira as cercadas"], ["Capacetes brancos são da IA", "Martelar faz ela sumir, mas gasta seu golpe da onda. Sem lance, você passa"], ["Meio a meio: quem chegar primeiro!", "Quem martelar primeiro põe a sua peça"], ["Um golpe por onda", "Se deixar passar, uma põe sua peça sozinha. Sem jogadas, vence quem tiver mais peças"]],
    de: [["Hau auf schwarze Helme", "Dein Stein kommt dorthin und dreht die eingeschlossenen um"], ["Weiße Helme gehören der KI", "Draufhauen lässt ihn verschwinden, kostet aber deinen Schlag der Welle. Kein Zug: du passt"], ["Halb-halb: Wer zuerst haut!", "Wer zuerst haut, setzt seinen Stein"], ["Ein Schlag pro Welle", "Lässt du sie gehen, setzt einer deinen Stein von selbst. Keine Züge mehr: die meisten Steine gewinnen"]],
    ru: [["Бей чёрные каски", "Твоя фишка встаёт туда и переворачивает зажатые"], ["Белые каски — кроты ИИ", "Удар уберёт крота, но потратит твой удар в волне. Некуда ходить — пас"], ["Чёрно-белые — кто первый!", "Кто ударит первым, ставит свою фишку"], ["Один удар за волну", "Упустишь — крот сам поставит твою фишку. Ходов нет — побеждает тот, у кого больше фишек"]],
    tr: [["Siyah kasklılara vur", "Taşın oraya girer, arada kalanlar döner"], ["Beyaz kasklar YZ’nin", "Vurursan kaybolur ama dalgadaki vuruşunu harcarsın. Hamlen yoksa pas"], ["Yarı yarıya: ilk vuran alır!", "İlk vuran kendi taşını koyar"], ["Dalga başına tek vuruş", "Kaçırırsan biri taşını kendiliğinden koyar. Hamle kalmayınca en çok taşı olan kazanır"]],
    id: [["Pukul helm hitam", "Bidakmu masuk di situ dan membalik yang terapit"], ["Helm putih milik AI", "Memukulnya membuatnya hilang, tapi menghabiskan pukulanmu di gelombang itu. Tak ada langkah: pas"], ["Setengah-setengah: siapa cepat dia dapat!", "Yang memukul duluan menaruh bidaknya"], ["Satu pukulan tiap gelombang", "Kalau dibiarkan, satu menaruh bidakmu sendiri. Tak ada langkah lagi: bidak terbanyak menang"]],
    hi: [["काले हेलमेट ठोको", "वहाँ तुम्हारी गोटी लगेगी और घिरी गोटियाँ पलटेंगी"], ["सफ़ेद हेलमेट AI के हैं", "मारने से वह गायब होगा, पर लहर का तुम्हारा वार खर्च होगा। चाल न हो तो पास"], ["आधे-आधे: जो पहले, वही ले!", "जो पहले ठोके, उसकी गोटी लगेगी"], ["हर लहर में एक वार", "छोड़ दो तो एक छछूंदर खुद तुम्हारी गोटी रख देगा। चाल न बचे तो ज़्यादा गोटियों वाला जीतेगा"]],
    ar: [["اضرب الخوذ السوداء", "يدخل حجرك هناك وتنقلب الأحجار المحاصرة"], ["الخوذ البيضاء للذكاء", "ضربها يخفيها لكنها تستهلك ضربتك في الموجة. إن لم تكن لك نقلة فأنت تمرّر"], ["نصف ونصف: من يسبق يفز!", "من يضرب أولًا يضع حجره"], ["ضربة واحدة لكل موجة", "إن تركتها يضع أحدها حجرك وحده. إن لم تبقَ حركات يفوز صاحب الأحجار الأكثر"]]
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
      melt: () => at((a, t) => { [1568, 1319, 1175, 988, 784].forEach((f, i) => tone(a, t + i * .07, f, f * .97, .2, .035, 'sine')); noise(a, t, .5, .05, 1200, .6); }),
      surge: () => at((a, t) => { noise(a, t, 1.1, .16, 500, .7); noise(a, t + .25, .9, .12, 1600, .5); }),
      coin: () => at((a, t) => { tone(a, t, 1976, 0, .12, .04, 'triangle'); tone(a, t + .06, 2637, 0, .2, .04, 'triangle'); }),
      gold: () => at((a, t) => { [1319, 1568, 2093, 2637].forEach((f, i) => tone(a, t + i * .06, f, 0, .22, .06, 'triangle')); }),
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
  // the pictures (viewBox 200 × 110 on a strip of lawn): a mole in its hole, the squeaky hammer, discs on squares
  const helmIn = k => `<circle cx="30" cy="38" r="17" fill="#9a6a44"/><circle cx="23" cy="38" r="2.6" fill="#1a1414"/><circle cx="37" cy="38" r="2.6" fill="#1a1414"/><ellipse cx="30" cy="45" rx="4" ry="3" fill="#f28aa0"/><path d="M12 30a18 18 0 0 1 36 0z" fill="${k === 2 ? '#f4f1e8' : '#1c1d22'}" stroke="#555" stroke-width="1"/>${k === 3 ? '<path d="M30 12a18 18 0 0 1 18 18H30z" fill="#f4f1e8" stroke="#555" stroke-width="1"/>' : ''}<rect x="10" y="29" width="40" height="3.4" rx="1.7" fill="${k === 2 ? '#f4f1e8' : '#1c1d22'}" stroke="#555" stroke-width=".8"/>`;
  const moleP = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="16" rx="23" ry="7" fill="#2b1a10"/><ellipse cx="0" cy="14.5" rx="23" ry="6" fill="none" stroke="#3f8a35" stroke-width="2"/><g transform="translate(-30 -38)">${helmIn(k)}</g><ellipse cx="-12" cy="16" rx="5" ry="3" fill="#c98b6a"/><ellipse cx="12" cy="16" rx="5" ry="3" fill="#c98b6a"/></g>`;
  const hamP = (x, y, a, blue, s) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s || 1})"><rect x="-2.6" y="-40" width="5.2" height="40" rx="2.6" fill="#ffd23a" stroke="#b8901a" stroke-width=".8"/><rect x="-15" y="-52" width="30" height="16" rx="5" fill="${blue ? '#3c7ff0' : '#f0483c'}"/><path d="M-9 -52v16M-3 -52v16M3 -52v16M9 -52v16" stroke="rgba(0,0,0,.18)" stroke-width="1.4"/><rect x="-19" y="-51" width="5" height="14" rx="2" fill="#fff6e0"/><rect x="14" y="-51" width="5" height="14" rx="2" fill="#fff6e0"/></g>`;
  const bang = (x, y) => `<path transform="translate(${x} ${y})" d="M0-9l2.6 5.4 5.8-2.4-2.6 5.6 5.6 2.8-6 1.6 1.4 6-5-3.4-3.6 5-.6-6.2-6 .2 4.4-4.2-4.4-4.2 6 .2z" fill="#ffd34a" stroke="#e39a14" stroke-width="1"/>`;
  const discP = (x, y, c, r) => `<ellipse cx="${x}" cy="${y + 2.5}" rx="${r || 10}" ry="${(r || 10) * .55}" fill="rgba(0,0,0,.25)"/><circle cx="${x}" cy="${y}" r="${r || 10}" fill="${c ? '#f4f1e8' : '#1c1d22'}" stroke="${c ? '#9a9a90' : '#000'}" stroke-width="1"/>`;
  const arrowP = (x, y) => `<path transform="translate(${x} ${y})" d="M0-5h9v-6l12 11-12 11v-6H0z" fill="#fff" stroke="#2f6b2a" stroke-width="1.4" stroke-linejoin="round"/>`;
  const lawn = inner => `<svg viewBox="0 0 200 110" aria-hidden="true"><rect width="200" height="110" rx="12" fill="#5fb04d"/><path d="M0 74h200M0 37h200M50 0v110M100 0v110M150 0v110" stroke="#4c9a3d" stroke-width="1.6"/>${inner}</svg>`;
  const cells = '<rect x="122" y="44" width="72" height="28" rx="4" fill="#4fa23f" stroke="#1f5a1c" stroke-width="1.4"/><path d="M146 44v28M170 44v28" stroke="#1f5a1c" stroke-width="1.4"/>';
  const PICS = [
    // 1: whack your own (black) mole → your disc goes in and the flanked one turns
    lawn(moleP(42, 60, 1, 1.05) + hamP(80, 66, -52) + bang(38, 22) + arrowP(92, 58) + cells + `<circle cx="134" cy="58" r="12.5" fill="none" stroke="#ffd34a" stroke-width="2.6"/>` + discP(134, 58, 0) + `<clipPath id="mrhc"><rect x="148" y="40" width="10" height="30"/></clipPath>` + discP(158, 58, 1) + `<circle cx="158" cy="58" r="10" fill="#1c1d22" clip-path="url(#mrhc)"/>` + discP(182, 58, 0) + `<path d="M150 38q8-10 16 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M162 33l4.6 5.4-6.6.6z" fill="#fff"/>`),
    // 2: whack theirs (white) → it vanishes, but your whack of the wave is spent (−1)
    lawn(moleP(42, 60, 2, 1.05) + hamP(80, 66, -52) + bang(38, 22) + arrowP(92, 58) + `<ellipse cx="148" cy="76" rx="24" ry="7" fill="#2b1a10"/><g fill="#fff" opacity=".92"><circle cx="138" cy="60" r="9"/><circle cx="150" cy="54" r="11"/><circle cx="161" cy="62" r="8"/><circle cx="147" cy="66" r="8"/></g>` + `<rect x="148" y="10" width="46" height="22" rx="11" fill="#e0563a"/>` + hamP(162, 30, 35, false, .34) + `<text x="181" y="26.5" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" font-family="system-ui,sans-serif">−1</text>`),
    // 3: the split helmet: both hammers race for it
    lawn(moleP(100, 64, 3, 1.15) + hamP(52, 72, 52) + hamP(148, 72, -52, true) + `<path d="M64 24l-10-5M62 34l-12 0M150 24l10-5M152 34l12 0" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M100 4l3 7h-6z" fill="#ffd34a"/><text x="100" y="22" text-anchor="middle" font-size="16" font-weight="900" fill="#ffd34a" stroke="#8a5a10" stroke-width=".8" font-family="system-ui,sans-serif">!</text>`),
    // 4: a wave of moles, one whack per wave
    lawn(`<path d="M6 94q12-8 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round"/>` + [[30, 1], [76, 2], [122, 3], [168, 1]].map(([x, k]) => moleP(x, 70, k, .78)).join('') + hamP(64, 40, 64, false, .5) + `<rect x="80" y="8" width="40" height="22" rx="11" fill="#fff" stroke="#e0563a" stroke-width="2"/><text x="100" y="24.5" text-anchor="middle" font-size="15" font-weight="900" fill="#e0563a" font-family="system-ui,sans-serif">×1</text>`)
  ];
  // the how-to card (four pictures): before the first game, and from the 3D view's あそびかた button by the room picker
  // (2026-12-16 ユーザー「最初に出る説明を再度出すには」「ゲームカードから見れる方がいいかも」「書斎とか選べるところの右側にでも」).
  // never: the 「もう表示しない」 box (only before a game)
  const HOWCSS = `.mrhw{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;background:rgba(10,12,22,.55);padding:16px;-webkit-user-select:none;user-select:none}
.mrhw-c{background:#fffdf7;color:#2a1d12;border-radius:26px;box-shadow:0 0 0 4px #8a5a3c,0 18px 50px rgba(0,0,0,.45);padding:22px 22px 18px;width:min(560px,100%);max-height:100%;overflow:auto}
.mrhw h2{margin:0 0 14px;font-size:24px;font-weight:900;text-align:center;color:#8a5a3c}
.mrhw ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mrhw li{display:flex;flex-direction:column;background:#fff3df;border-radius:16px;padding:7px 7px 9px;box-shadow:inset 0 0 0 2px #ecd3b0}
.mrhw li svg{display:block;width:100%;height:auto;aspect-ratio:200/110;border-radius:11px}
.mrhw li b{margin:8px 4px 3px;font-size:16px;font-weight:900;line-height:1.3;color:#6a3d1c}
.mrhw li span{margin:0 4px;font-size:13px;font-weight:700;line-height:1.45;color:#4a3a2c}
.mrhw label{display:flex;align-items:center;justify-content:center;gap:8px;margin:14px 0 12px;font-size:15px;font-weight:800;cursor:pointer}.mrhw label input{width:20px;height:20px;accent-color:#8a5a3c}
.mrhw button{display:block;width:100%;padding:13px;border:0;border-radius:99px;background:#e0563a;color:#fff;font:inherit;font-size:19px;font-weight:900;cursor:pointer;box-shadow:0 4px 0 #a83a22}
@media (min-width:900px) and (min-height:700px) and (hover:hover){.mrhw-c{width:min(820px,84vw);padding:26px 30px 22px}.mrhw h2{font-size:30px}.mrhw ol{gap:14px}.mrhw li{padding:9px 9px 12px}.mrhw li b{font-size:20px;margin:10px 6px 4px}.mrhw li span{font-size:15.5px;margin:0 6px}.mrhw button{font-size:22px;padding:15px}}
@media (max-width:420px){.mrhw-c{padding:16px 12px 14px}.mrhw h2{font-size:21px;margin-bottom:10px}.mrhw ol{gap:8px}.mrhw li{padding:5px 5px 7px;border-radius:13px}.mrhw li b{font-size:14.5px;margin:6px 3px 2px}.mrhw li span{font-size:12px;margin:0 3px}}
@media (max-height:520px) and (min-width:600px){.mrhw-c{width:min(900px,100%);padding:14px 16px 12px}.mrhw h2{font-size:20px;margin-bottom:8px}.mrhw ol{grid-template-columns:repeat(4,1fr);gap:8px}.mrhw li b{font-size:13.5px;margin:6px 3px 2px}.mrhw li span{font-size:11px}.mrhw label{margin:8px 0}.mrhw button{padding:9px;font-size:17px}}
.mrhw-sp{height:16px}`;
  function howCard(lang, never, done) {
    if (!document.getElementById('mrHowCss')) { const c = document.createElement('style'); c.id = 'mrHowCss'; c.textContent = HOWCSS; document.head.appendChild(c); }
    const H = HOW[lang] || HOW.en, el = document.createElement('div'); el.className = 'mrhw'; el.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    el.innerHTML = `<div class="mrhw-c"><h2>${esc(tr('how', lang))}</h2><ol>${PICS.map((s, i) => `<li>${s}<b>${esc(H[i][0])}</b><span>${esc(H[i][1])}</span></li>`).join('')}</ol>${never ? `<label><input type="checkbox" id="mrNever">${esc(tr('never', lang))}</label>` : '<div class="mrhw-sp"></div>'}<button type="button" id="mrGo">${esc(tr(never ? 'ok' : 'close', lang))}</button></div>`;
    ['pointerdown', 'pointerup', 'wheel', 'keydown'].forEach(k => el.addEventListener(k, e => e.stopPropagation()));
    document.body.appendChild(el);
    const off = () => { try { if (never && el.querySelector('#mrNever').checked) localStorage.setItem(HOWKEY, '1'); } catch (e) {} el.remove(); if (done) done(); };
    el.querySelector('#mrGo').addEventListener('click', off);
    if (!never) el.addEventListener('click', e => { if (e.target === el) off(); });
    return el;
  }

  // (test hook, Playwright) the running game
  let current = null;

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, E = window.MoleEngine, lang = ctx.lang, MD = T3.MODELS.molereversi;
    // online (2026-12-16 ユーザー「Aの形を取れるのであればぜひ実装してほしい」, atlas/online3d.js rt): M = the game. No turns: both
    // screens run the same game (the seed from the game's id, the database's clock from the record's created + LEAD) and only the
    // whacks go over the wire (board/molereversi/sync.js — a whack lands DELAY frames after the click; a late one rolls back)
    const M = ctx.mode === 'online' && ctx.online && ctx.online.rt ? ctx.online : null, online = !!M, Sync = window.MoleSync;
    if (online && T3.live) T3.live(true);   // (keeps playing while the window is behind)
    const level = Math.max(1, Math.min(20, ctx.level || 1)), HUM = online ? M.me + 1 : 1, AIC = 3 - HUM;   // (online: AIC = the other person)
    const rated = ctx.mode === 'rated';
    const OPK = { chance: 'chanceOl', goldAi: 'goldOp', aino: 'opNo' }, ot = k => tr(online && OPK[k] ? OPK[k] : k, lang);
    // ctx.tour (the rules course, atlas/rules/molereversi.js): no spawner, no AI, no countdown — the course puts the moles
    // itself (api.tour) and hears every whack (tour.onHit(colour, sq, result))
    const TOUR = ctx.tour || null;
    // the board and the オプション (2026-12-16 ユーザー「1、2、で、3はルール違いになったりすると面白いかも」): picked at the start
    // (atlas/games/boardpick.js). Each board bends the rules a little — 芝の庭 the plain rules, 夜の遊園地 gold moles (engine GOLD),
    // 畑 scarecrows (engine crows); 速さ = the waves' pace (engine SPEEDS), 盤の大きさ 8×8 or 6×6 (engine size). レート戦 and the
    // rules course: always the lawn, 8×8, the usual pace. A saved game keeps all of them (the snap's look, rule and board)
    const RS = !rated && ctx.resume && Array.isArray(ctx.resume.board) && ctx.resume.board.length === 64 ? ctx.resume : null;
    const LOOKS = MD.LOOKS || ['lawn'], fixed = rated || !!TOUR || online;
    // online: レート戦 always the lawn, 8×8, the usual pace; a room's game as its maker set it (M.opts: b · z · s, online.room below)
    const RO = online && M.opts ? M.opts : null;
    const pref = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
    // (2026-12-16 ユーザー「種目で盤一覧＋大きさ、相手、速さ、をゲームカードに入れましょう」) the card's 種目 is the board (ctx.size 1…6 =
    // LOOKS), its 大きさ and 速さ come as ctx.copts; a game opened from the card goes straight to the 3-2-1 (no picker)
    const CO = ctx.copts || null, cardLook = !fixed && !RS && CO && +ctx.size >= 1 && +ctx.size <= LOOKS.length ? LOOKS[+ctx.size - 1] : null;
    // (2026-12-16 ユーザー「レート戦でも…種目『オンラインはランダムです』的な表示でグレーアウト（速さもグレーアウト）」, as カーリングリバーシ): レート戦 against
    // the AI plays the card's 種目 (adapter rtKinds), an online レート戦 draws it from the game id — both screens the same; 8×8 and ふつう stay
    const gh = x => { let h = 2166136261; for (const ch of String(x)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
    const rtLook = TOUR || RO ? null : online ? LOOKS[gh('look:' + M.gid) % LOOKS.length] : rated && +ctx.size >= 1 && +ctx.size <= LOOKS.length ? LOOKS[+ctx.size - 1] : null;
    let look = RO && LOOKS.includes(RO.b) ? RO.b : rtLook && LOOKS.includes(rtLook) ? rtLook : fixed ? 'lawn' : RS ? (LOOKS.includes(RS.look) ? RS.look : 'lawn') : cardLook || (T3.BOARDS && T3.BOARDS.molereversi ? T3.BOARDS.molereversi.get() : 'lawn');
    if (cardLook) try { if (T3.setBoard && T3.BOARDS.molereversi.get() !== look) T3.setBoard('molereversi', look); } catch (e) {}
    let speed = RO && E.SPEEDS[RO.s] ? RO.s : fixed ? 'normal' : CO && CO.speed ? CO.speed : pref('atlas-molereversi-speed', 'normal'); if (!E.SPEEDS[speed]) speed = 'normal';
    let size = RO ? (RO.z === '6' ? 6 : 8) : fixed ? 8 : (CO && CO.bsz ? CO.bsz : pref('atlas-molereversi-size', '8')) === '6' ? 6 : 8;
    // (2026-12-16 ユーザー「全部で6種になるようにしましょう」) 雪の庭 snowmen that melt (engine snow / MELT), 夏の海辺 a big wave every
    // third wave (engine BIG), 宝島 chest squares worth 3 discs (engine chests / CHEST)
    const ruleOf = () => Object.assign({}, E.SPEEDS[speed] || {}, look === 'fair' ? { GOLD: .3 } : look === 'beach' ? { BIG: 3 } : {});
    const pairs = () => size === 6 ? 1 : 2;
    const twist = () => ({ crows: look === 'farm' ? pairs() : 0, snow: look === 'snow' ? pairs() : 0, chests: look === 'isle' ? pairs() : 0 });
    const snowOf = G => G.melt ? [].concat(...G.melt.map(x => x.sqs)).filter(s => G.board[s] === 3) : [];
    const blockOf = G => { const on = MD.lay(G.size).on, sn = new Set(snowOf(G)), a = []; for (let s = 0; s < 64; s++) if (G.board[s] === 3 && on(s) && !sn.has(s)) a.push(s); return a; };
    const modelOpt = G => ({ look, n: G.size, block: blockOf(G), snow: snowOf(G), chests: G.chest || [] });
    const KDESC = { lawn: 'kLawn', fair: 'kFair', farm: 'kFarm', snow: 'kSnow', beach: 'kBeach', isle: 'kIsle' };   // (the long ones: the picker and the card — 2026-12-16 ユーザー「カーリングリバーシと同じくらいの説明」)
    const DESC = { lawn: 'dLawn', fair: 'dFair', farm: 'dFarm', snow: 'dSnow', beach: 'dBeach', isle: 'dIsle' };
    const port = () => innerHeight > innerWidth * 1.1;   // (baseFit reads SZ: the 6×6 board is framed closer)
    const baseFit = () => port() ? { w: SZ + 1.5, d: SZ + 1.9, y: FY, pitch: 1.3 } : { w: SZ + 2.6, d: SZ + 2.4, y: FY, pitch: 1.12 };
    const onResize = () => { if (T3.fit) T3.fit(baseFit()); };
    addEventListener('resize', onResize);
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };
    const timers = []; const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));

    // the game (a saved one goes on from its board and hits)
    const STILL = { SPAWN: 1e9, LIFE: 1e9 };   // (the course: moles stay up until whacked)
    let G = RS ? E.restore(RS) : E.create(Object.assign({ rule: TOUR ? STILL : ruleOf(), size, seed: online ? gh('mole:' + M.gid) || 1 : 0 }, TOUR ? {} : twist()));
    const S = online ? Sync.create(E, G) : null, G0 = online ? E.clone(G) : null;   // (G0: the start, for the final count from the record)
    if (online) G = S.G;
    if (RS) size = G.size;
    if (TOUR) G.nextSpawn = 1e12;
    let AI = TOUR || online ? null : E.ai(level, AIC, (Math.random() * 1e9) | 0);
    // the board: the model's own parts are swapped in place when the board, its size or its scarecrows change (the discs, the
    // moles and the hammers stay on the group)
    const board = MD(true, modelOpt(G)); T3.show('molereversi', board);
    let modelKids = new Set(board.children), U = board.userData;
    const FY = U.FY;
    let SZ = U.S, cell = U.cell, CW = SZ / U.n;
    if (T3.fit) T3.fit(baseFit());
    function swapModel() {
      const nb = MD(true, modelOpt(G));
      modelKids.forEach(c => board.remove(c)); modelKids = new Set(nb.children); [...nb.children].forEach(c => board.add(c));
      board.userData = U = nb.userData; SZ = U.S; cell = U.cell; CW = SZ / U.n;
      if (T3.fit) T3.fit(baseFit()); kick(400);
    }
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
.mrtoast.mraway{top:calc(128px + var(--sat,env(safe-area-inset-top)));box-shadow:0 0 0 2.5px #d1451f,0 8px 20px rgba(0,0,0,.3);white-space:normal;text-align:center;max-width:min(94vw,520px)}
.mrtoast{position:fixed;left:50%;top:calc(78px + var(--sat,env(safe-area-inset-top)));transform:translateX(-50%);z-index:90;padding:9px 20px;border-radius:99px;background:#fff;color:#1d2133;font-weight:900;font-size:16px;box-shadow:0 0 0 2.5px #8a5a3c,0 8px 20px rgba(0,0,0,.3);pointer-events:none;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis;-webkit-user-select:none;user-select:none}
.mrbig{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:90;font-weight:900;font-size:min(16vw,96px);color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.25),0 0 24px rgba(255,255,255,.6);pointer-events:none;animation:mrPop .6s cubic-bezier(.2,1.6,.4,1);-webkit-user-select:none;user-select:none;white-space:nowrap}
.mrbig.g{color:#ffd23a;-webkit-text-stroke:2px #8a5a3c}@keyframes mrPop{from{transform:translate(-50%,-50%) scale(.3);opacity:0}}
.mrfx{position:fixed;z-index:80;pointer-events:none;font-weight:900;font-size:17px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.4),0 0 10px rgba(0,0,0,.35);transform:translate(-50%,-50%);animation:mrUp .8s ease-out forwards;white-space:nowrap;-webkit-user-select:none;user-select:none}@keyframes mrUp{to{transform:translate(-50%,-160%);opacity:0}}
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
    if (online) { names[HUM] = tr('you', lang); names[AIC] = M.names[1 - M.me] || '?'; }
    let hudKey = '', barEl = null;
    function hud() {
      if (stopped || !ctx.hud) return;
      const b = E.score(G, 1), w = E.score(G, 2);   // (宝島: the chests count)
      let cls = '', msg = '', bar = -1;
      if (phase !== 'play') msg = '';
      else if (G.t < G.stun[HUM]) { cls = 'st'; msg = tr('stun', lang); bar = (G.stun[HUM] - G.t) / G.R.STUN; }
      else if (E.locked(G, HUM)) { cls = 'lk'; msg = tr('wait', lang); bar = E.lockFrac(G, HUM); }
      else if (E.locked(G, AIC)) { cls = 'ch'; msg = ot('chance'); }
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
    function dropDisc(sq, color, delay, quiet) { const d = makeDisc(sq, color); d.outer.position.y = FY + DH + 2; d.outer.visible = false; anim(220, k => { d.outer.visible = true; d.outer.position.y = FY + DH + (1 - k) * (1 - k) * 1.6; }, () => { if (!stopped && !quiet) SND.put(); }, delay); }
    function flipDisc(sq, color, delay, i) {
      const d = discs[sq]; if (!d) return; d.color = color;
      const to = color === 1 ? Math.PI : 0; let from = null;
      anim(340, k => { if (from == null) from = d.inner.rotation.x; const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; d.inner.rotation.x = from + (to - from) * e; d.outer.position.y = FY + DH + Math.sin(k * Math.PI) * .6; }, null, delay);
      later(() => SND.flip(i), delay + 170);
    }
    function rebuild() { Object.keys(discs).forEach(k => { board.remove(discs[k].outer); delete discs[k]; }); for (let s = 0; s < 64; s++) if (G.board[s] === 1 || G.board[s] === 2) makeDisc(s, G.board[s]); }
    rebuild();

    /* ---------- moles (one mesh per engine mole, from a small pool) ---------- */
    const pool = [], vis = new Map();
    function getMole() { const g = pool.pop() || MD.mole(); g.visible = true; board.add(g); return g; }
    function freeMole(g) { g.visible = false; board.remove(g); g.userData.face(''); if (g.userData.gold) g.userData.gold(false); g.scale.set(1, 1, 1); g.userData.body.scale.set(1, 1, 1); g.userData.body.rotation.set(0, 0, 0); pool.push(g); }
    const outBack = k => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
    function moleFrame(now) {
      const t = G.t, live = new Set();
      for (const m of G.moles) {
        live.add(m.id);
        let v = vis.get(m.id);
        if (!v) { if (m.gone) continue; v = { g: getMole(), y: MD.DOWN, k: m.k, gone: null, gy: 0 }; if (v.g.userData.gold) v.g.userData.gold(!!m.gold); v.g.userData.helmet(m.k); const [x, z] = pos(m.sq); v.g.position.set(x, FY + MD.DOWN, z); v.g.rotation.y = (Math.random() - .5) * .5; vis.set(m.id, v); v.seed = Math.random() * 10; }
        const g = v.g, body = g.userData.body, age = t - m.t0;
        if (m.gold && g.userData.goldSpin) g.userData.goldSpin(now / 1000);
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
    function swing0(sq, ai, onHit) {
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
    // 宝島: a chest square taken (put or turned): its worth pops up over it
    function chestFx(sqs, ms) { if (!G.chest) return; for (const s of sqs) if (G.chest.includes(s)) later(() => { fxAt(s, '+' + (1 + G.R.CHEST), '#ffd34a'); SND.coin(); }, ms); }
    function autoFx(x) {
      const sq = x.sq, c = x.c, fl = x.flips.slice().sort((a, b) => Math.hypot((a & 7) - (sq & 7), (a >> 3) - (sq >> 3)) - Math.hypot((b & 7) - (sq & 7), (b >> 3) - (sq >> 3)));
      dropDisc(sq, c, 160); fl.forEach((s, i) => flipDisc(s, c, 340 + i * 60, i)); chestFx([sq].concat(x.flips), 460);
      if (x.ducks && x.ducks.length) later(() => SND.duck(), 180);
      if (c === HUM) { if (autoN++ < 3) toast(tr('auto', lang), 2200); later(() => fxAt(sq, '💨'), 120); }
      hudKey = '';
      if (TOUR && TOUR.onAuto) TOUR.onAuto(c, sq, x);
    }
    function applyHit(c, sq) { const r = E.hit(G, c, sq); hitFx(c, sq, r); return r; }
    // what a whack looks and sounds like (the engine has decided it). pre: my own hammer is already swinging (online: it starts on
    // the click, the whack lands DELAY frames later)
    function hitFx(c, sq, r, pre) {
      const swing = pre ? (s, ai, f) => { if (f) f(); } : swing0;
      if (r.r === 'put') {
        const fl = r.flips.slice().sort((a, b) => Math.hypot((a & 7) - (sq & 7), (a >> 3) - (sq >> 3)) - Math.hypot((b & 7) - (sq & 7), (b >> 3) - (sq >> 3)));
        swing(sq, c === AIC, () => { SND.piko(c === AIC); });
        dropDisc(sq, c, 120); fl.forEach((s, i) => flipDisc(s, c, 300 + i * 60, i)); chestFx([sq].concat(r.flips), 420);
        if (r.ducks && r.ducks.length) later(() => SND.duck(), 140);
        if (!G.R.WAVE && c === HUM && E.lead(G, HUM) >= G.R.LEAD && E.legal(G.board, AIC).length) later(() => SND.lock(), 260);
        if (r.gold) { later(() => SND.gold(), 150); toast(c === HUM ? tr('gold', lang) : ot('goldAi'), 2000); fxAt(sq, '✨', '#ffd34a'); }   // (遊園地: one more whack this wave)
      } else if (r.r === 'stun') {
        swing(sq, c === AIC, () => { SND.piko(c === AIC); if (!G.R.WAVE) later(() => SND.dizzy(), 60); else SND.duck(); });
        if (c === HUM) { toast(tr('wrong', lang)); fxAt(sq, '💫'); }
      } else if (r.r === 'locked' && c === HUM) { SND.lock(); lockPop('nudge'); }
      else if (r.r === 'pass' && c === HUM) { SND.lock(); toast(tr('nomove', lang)); }   // (no move of its own: the hammer does nothing)
      else if (r.r === 'miss' && c === HUM) { swing(sq, false, () => SND.whiff()); }
      hudKey = ''; hud();
      if (TOUR && TOUR.onHit) TOUR.onHit(c, sq, r);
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
      if (best && bd <= rad) { whack(best.sq); return; }
      const p = T3.pick(e, FY); if (!p) return;
      const n = U.n, off = (8 - n) / 2, c = Math.floor((p.x + SZ / 2) / CW), r = Math.floor((p.z + SZ / 2) / CW);
      if (c < 0 || c >= n || r < 0 || r >= n) return;
      const sq = (r + off) * 8 + c + off; if (G.board[sq]) return;
      whack(sq);
    }
    const whack = sq => { if (online) olWhack(sq); else applyHit(HUM, sq); };
    ctx.el.addEventListener('pointerdown', onDown);

    /* ---------- the loop ---------- */
    let noMoveSaid = 0, aiNoSaid = 0;
    // the clock's events: moles up and down, the waves, the moles that put their discs themselves
    function stepFx(ev) {
      if (ev.some(x => x.e === 'up')) SND.pop();   // (a wave: one pop for the lot)
      if (ctx.onTurn && !TOUR && !online && ev.some(x => x.e === 'wave')) ctx.onTurn(-1, { ply: G.wave, human: false });   // (each wave is a 'turn' for the boss's talk — atlas/npc/npc.js; PACE.molereversi)
      for (const x of ev) {
        if (x.e === 'auto') autoFx(x);
        else if (x.e === 'melt') { if (U.melt) U.melt(x.sqs); SND.melt(); toast(tr('melt', lang), 2200); hudKey = ''; }   // (雪の庭: a pair of snowmen melts — the squares open)
        else if (x.e === 'wave' && x.big) { if (U.surge) U.surge(); SND.surge(); toast(tr('bigWave', lang), 2200); }   // (夏の海辺)
      }
    }
    // a side with nothing to play
    function passSay() {
      if (TOUR) return;
      const hm = E.legal(G.board, HUM).length, am = E.legal(G.board, AIC).length;
      if (!am && hm && aiNoSaid !== G.n) { aiNoSaid = G.n; toast(ot('aino')); }
      if (!hm && am && noMoveSaid !== G.n) { noMoveSaid = G.n; toast(tr('nomove', lang)); }
    }
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
      if (online) olFrame();
      else if (phase === 'play' && !over) {
        stepFx(E.step(G, dt));
        const sq = AI ? AI.tick(G) : -1; if (sq >= 0) applyHit(AIC, sq);
        passSay();
        if (G.over) finishGame();
        if (ctx.hud) hud();
      }
      lockFx(); SND.bgmTick();
      // tweens
      for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; if (now < a.t0) continue; const k = Math.min(1, (now - a.t0) / a.dur); a.f(k); if (k >= 1) { anims.splice(i, 1); if (a.done) a.done(); } }
      moleFrame(now); swingFrame(now); instFrame(); if (U.tick) U.tick(now / 1000);
      kick(120);
    }


    /* ---------- online (atlas/online3d.js rt · board/molereversi/sync.js) ---------- */
    // The game's frame 0 is LEAD ms after the record was made (both screens load the table meanwhile); frame n is n / 60 s later
    // on the database's clock. Each frame both screens play the same whacks: mine as I click them (they land DELAY frames on), the
    // opponent's as the record brings them (normally before their frame; a late one rolls the game back and plays it again quietly)
    const LEAD = 6000, T0 = online ? M.t0 + LEAD : 0, OT = k => window.Online3D ? Online3D.tr(lang, k) : k;
    let mine = '', endShown = false, overSent = false, olEnded = false;
    const preSw = new Set();
    const nowS = () => M.net.now();
    // play the game on to frame f with its looks and sounds (or quietly: a catch-up, a replay after a late whack)
    function olStep(f, quiet) {
      if (f <= S.F) return;
      Sync.stepTo(S, f, quiet ? null : (k, a, b, c) => {
        G = S.G;
        if (k === 'hit') { const key = S.F + ':' + b, pre = a === HUM && preSw.has(key); if (pre) preSw.delete(key); hitFx(a, b, c, pre); }
        else stepFx(a);
      });
      G = S.G;
    }
    // the table to the game as it stands, after a quiet stretch: discs that differ flip (or drop / go), moles that came back up again
    function olResync(hard) {
      if (hard) { rebuild(); vis.forEach(v => freeMole(v.g)); vis.clear(); }
      else for (let sq = 0; sq < 64; sq++) {
        const want = G.board[sq] === 1 || G.board[sq] === 2 ? G.board[sq] : 0, d = discs[sq];
        if (!want && d) { board.remove(d.outer); delete discs[sq]; }
        else if (want && !d) dropDisc(sq, want, 0, true);
        else if (want && d.color !== want) flipDisc(sq, want, 0, 0);
      }
      vis.forEach((v, id) => { const m = G.moles.find(x => x.id === id); if (!m || (v.gone && !m.gone)) { freeMole(v.g); vis.delete(id); } });
      hudKey = ''; hud(); kick(300);
    }
    function olFrame() {
      const now = nowS();
      if (phase === 'count' && now >= T0) { phase = 'play'; hudKey = ''; }
      if (phase !== 'play' && phase !== 'end') return;
      const target = Math.floor((now - T0) * Sync.FPS / 1000);
      if (target - S.F > 90) { olStep(target, true); olResync(true); }   // (behind by more than 1.5 s — a late start, the window was away)
      else olStep(target, false);
      if (!olEnded) passSay();
      // the game is over on the board: そこまで, then the record's end once the last whacks have surely come in
      if (S.endF >= 0 && !endShown) { endShown = true; phase = 'end'; SND.bgmStop(1.2); later(() => big(tr('end', lang), 'g', 1000), 300); }
      else if (S.endF < 0 && endShown) { endShown = false; phase = 'play'; }   // (a late whack took the end back)
      if (S.endF >= 0 && !overSent && now >= T0 + S.endF * 1000 / Sync.FPS + 2500) { overSent = true; M.over(E.result(G).win).catch(() => { overSent = false; }); }
      awayTick();
      if (ctx.hud) hud();
    }
    // a click: the whack goes into the game DELAY frames on and into the record now; my hammer starts at once
    function olWhack(sq) {
      if (phase !== 'play' || G.over || olEnded) return;
      const t = S.tk[HUM]; if (t.length && t[t.length - 1].f >= S.F) return;   // (one whack in the air at a time)
      if (G.t < G.stun[HUM] || G.t < G.swing[HUM]) return;
      if (E.noMove(G, HUM)) { SND.lock(); toast(tr('nomove', lang)); return; }
      const m = E.moleAt(G, sq);
      if (m && E.hittable(G, m) && E.locked(G, HUM)) { SND.lock(); lockPop('nudge'); return; }
      if (mine.length + Sync.TOK > 12000) return;
      const f = Sync.push(S, HUM, S.F + Sync.DELAY, sq); G = S.G;
      mine += Sync.enc(f, sq); M.put(mine).catch(e => console.warn(e));
      preSw.add(f + ':' + sq); swing0(sq, false, null);
    }
    // the record changed: the opponent's whacks (all of them: the rules let the string only grow), or the end
    function olRecord() {
      if (stopped || olEnded || !M.g) return;
      const list = Sync.dec(M.toks(1 - M.me));
      if (!list) { M.dispute(); return; }
      const F0 = S.F, r = Sync.setTokens(S, AIC, list);
      if (r.bad) { M.dispute(); return; }
      if (r.late && r.late.length) { G = S.G; olStep(F0, true); olResync(false); }
      if (M.g.status !== 'play') finishOnline();
    }
    // the opponent gone (presence): 3 s grace, then the ping (the record's t = now: the rules count ABANDON_MS from it), a notice
    // with the seconds left, the claim. The game goes on meanwhile (their moles put their discs themselves: engine AUTO)
    let oppIn = true, awayAt = 0, pingAt = 0, claimAt = 0, awayEl = null;
    const offPres = online ? M.oppHere(h => { oppIn = h; if (h) { awayAt = pingAt = 0; awayShow(-1); } else if (!awayAt) awayAt = Date.now(); }) : null;
    function awayShow(sec) {
      if (sec < 0) { if (awayEl) { awayEl.remove(); awayEl = null; } return; }
      if (!awayEl) { awayEl = document.createElement('div'); awayEl.className = 'mrtoast mraway'; document.body.appendChild(awayEl); }
      const txt = tr('olAway', lang).replace('{s}', sec); if (awayEl.textContent !== txt) awayEl.textContent = txt;
    }
    function awayTick() {
      if (oppIn || !awayAt || olEnded || !M.g || M.g.status !== 'play') return;
      if (!pingAt) { if (Date.now() - awayAt < 3000) return; pingAt = nowS(); M.ping().catch(() => { pingAt = 0; }); }
      const g = M.g, from = g.lm === M.net.uid && typeof g.t === 'number' ? g.t : pingAt, left = M.net.ABANDON_MS - (nowS() - from);
      awayShow(Math.max(0, Math.ceil(left / 1000)));
      if (left <= 0 && Date.now() - claimAt > 2500) { claimAt = Date.now(); M.abandon().catch(() => {}); }
    }
    // the record's end (over on the board · resign · abandon · a dispute): the count is played again from the record's own whacks —
    // both screens then count the same game, whatever reached either of them late
    function finishOnline() {
      const R = M.result(); if (olEnded || !R) return;
      olEnded = true; over = true; ended = true; phase = 'end'; awayShow(-1); if (T3.live) T3.live(false);
      const why = R.why, reason = why === 'resign' ? (R.mine ? 'youResigned' : 'oppResigned') : why === 'abandon' ? (R.mine ? 'youAbandon' : 'oppAbandon') : why === 'bad' ? 'illegal' : '';
      let own;
      if (why === 'board') {
        const lb = Sync.dec(M.toks(0)), lw = Sync.dec(M.toks(1)), F = Sync.create(E, G0);
        if (lb && lw) { Sync.setTokens(F, 1, lb); Sync.setTokens(F, 2, lw); for (let n = 0; !F.G.over && n < 1200; n++) Sync.stepTo(F, F.F + 30, null); }
        if (F.G.over) { G = F.G; olResync(false); const w = E.result(G).win; own = w === 0 ? .5 : w === HUM ? 1 : 0; } else own = null;
      }
      const rt = M.finish(own), r = E.result(G), me = HUM === 1 ? r.b : r.w, op = HUM === 1 ? r.w : r.b;
      SND.bgmStop(.6); hudKey = ''; hud();
      if (why === 'board' && !endShown) big(tr('end', lang), 'g', 1000);
      later(() => { (R.s === 1 ? SND.win : SND.lose)(); ctx.onEnd({ online: true, win: R.s === 1, draw: R.s === .5, level: 0, score: me + ' - ' + op, why: reason ? OT(reason) : '', rt, rated: M.rated, opp: M.names[1 - M.me], side: M.me }); }, why === 'board' ? 1300 : 400);
    }
    // the start: the 3-2-1 on the database's clock (whatever of it is left), then the game
    function olGo() {
      phase = 'count'; hud();
      toast(tr(HUM === 1 ? 'olB' : 'olW', lang) + (lang === 'ja' ? '・' : ' · ') + 'vs ' + (M.names[1 - M.me] || '?'), 2600);
      const left = T0 - nowS();
      [3, 2, 1].forEach((n, i) => { const at = left - (3 - i) * 650; if (at > 0) later(() => { big(String(n)); SND.beep(false); }, at); });
      later(() => { big(tr('go', lang), 'g', 900); SND.beep(true); SND.bgmStart(); }, Math.max(0, left));
      if (look !== 'lawn') later(() => toast(tr(DESC[look], lang), 3200), Math.max(0, left) + 700);
      M.on(olRecord); olRecord();
    }

    /* ---------- the start: how-to (first time), 3-2-1 ---------- */
    function countdown() {
      phase = 'count'; hud();
      [3, 2, 1].forEach((n, i) => later(() => { big(String(n)); SND.beep(false); }, i * 650));
      later(() => { big(tr('go', lang), 'g', 900); SND.beep(true); SND.bgmStart(); phase = 'play'; last = 0; hudKey = ''; hud(); if (ctx.onTurn) ctx.onTurn(-1); }, 3 * 650);
      if (look !== 'lawn') later(() => toast(tr(DESC[look], lang), 3200), 3 * 650 + 700);   // (the board's twist, once more as it starts)
    }
    let howEl = null;
    function showHow() { howEl = howCard(lang, true, () => { howEl = null; pick(); }); }
    let howOff = false; try { howOff = localStorage.getItem(HOWKEY) === '1'; } catch (e) {}
    if (ctx.hud) hud();
    if (ctx.onTurn) ctx.onTurn(-1);
    // phones: the shadow map every other frame (the moles move all the time: a full shadow pass each frame was half the GPU time)
    if (T3.coarse && T3.shadowEvery) T3.shadowEvery(2);
    raf = requestAnimationFrame(frame);
    const bgmH = () => SND.bgmAway();
    if (!TOUR) { SND.bgmLoad(); addEventListener('blur', bgmH); addEventListener('focus', bgmH); document.addEventListener('visibilitychange', bgmH); }
    /* ---------- the board and the オプション, picked before the 3-2-1 (not in レート戦, not when going on from a save) ---------- */
    function newGame() {
      G = E.create(Object.assign({ rule: ruleOf(), size }, twist())); AI = E.ai(level, AIC, (Math.random() * 1e9) | 0);
      vis.forEach(v => freeMole(v.g)); vis.clear(); lidWant.fill(0); swapModel(); rebuild(); hudKey = ''; hud();
    }
    let pk = null;
    function pick() {
      if (stopped) return;
      if (fixed || cardLook || !window.AtlasBoardPick) { countdown(); return; }
      const L = k => tr(k, lang);
      pk = window.AtlasBoardPick({ lang, list: (T3.BOARDS && T3.BOARDS.molereversi ? T3.BOARDS.molereversi.list : LOOKS).filter(k => LOOKS.includes(k)), cur: look, color: '#2f8a3c', sub: L('bpSub'),
        name: k => T3.boardName ? T3.boardName(k, lang, 'molereversi') : k, thumb: k => T3.boardThumb ? T3.boardThumb('molereversi', k) : '',
        pick: k => new URL('img/pick/molereversi-' + k + '.webp?v=3', location.href).href, desc: k => L(KDESC[k] || 'kLawn'),
        opts: [{ id: 'speed', name: L('oSpeed'), choices: [['slow', 'sSlow', 'dSlow'], ['normal', 'sNorm', 'dNorm'], ['fast', 'sFast', 'dFast']].map(([v, n, d]) => ({ v, name: L(n), d: L(d) })), val: speed },
          { id: 'size', name: L('oSize'), choices: [{ v: '8', name: '8×8', d: L('d8') }, { v: '6', name: '6×6', d: L('d6') }], val: String(size) }],
        onOpt: (id, v) => { if (id === 'speed' && E.SPEEDS[v]) { speed = v; keep('atlas-molereversi-speed', v); newGame(); } else if (id === 'size') { size = v === '6' ? 6 : 8; keep('atlas-molereversi-size', String(size)); newGame(); } },
        click: () => SND.pop(), onPick: k => setLook(k), onStart: k => { pk = null; setLook(k); later(countdown, 300); },
        onBack: () => { pk = null; const q = document.getElementById('bvQuit'); if (q) q.click(); } });
    }
    function setLook(k) { if (!LOOKS.includes(k) || stopped) return; if (k !== look) { look = k; try { if (T3.setBoard) T3.setBoard('molereversi', k); } catch (e) {} newGame(); } }
    if (TOUR) {} else if (online) olGo(); else if (RS) later(countdown, 500); else if (howOff) later(pick, 350); else later(showHow, 350);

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
      canResign: () => !over, resign() { if (online) { M.resign(); return; } finish('resign'); }, timeout() { if (!online) finish('time'); },
      // 途中セーブ (atlas/app.js · shared/gamesave.js): the board, the hits, the clock — the game goes on after a fresh 3-2-1
      canSave: () => !stopped && !over && !rated && !online && G.n > 0,
      snap: () => stopped || over || rated || online || !G.n ? null : Object.assign(E.snap(G), { ply: G.n, look }),
      stop() {
        if (online) { if (!olEnded && M.g && M.g.status === 'play') M.resign(); M.stop(); if (offPres) offPres(); awayShow(-1); if (T3.live) T3.live(false); }   // (leaving a game in progress = resigning it)
        stopped = true; current = null; cancelAnimationFrame(raf); timers.forEach(clearTimeout);
        SND.bgmStop(.3); removeEventListener('blur', bgmH); removeEventListener('focus', bgmH); document.removeEventListener('visibilitychange', bgmH);
        ctx.el.removeEventListener('pointerdown', onDown); removeEventListener('resize', onResize);
        css.remove(); if (toastEl) toastEl.remove(); if (howEl) howEl.remove(); if (pk && pk.close) try { pk.close(); } catch (e) {} lkV.remove(); if (lkPop) lkPop.remove();
        if (T3.shadowEvery) T3.shadowEvery(0);
        document.querySelectorAll('.mrbig,.mrfx').forEach(el => el.remove());
        swings.forEach(s => board.remove(s.h)); vis.forEach(v => board.remove(v.g)); INST.forEach(im => { board.remove(im); im.dispose(); });
      },
      _debug: { G: () => G, phase: () => phase, sync: () => S, online: () => online ? { me: M.me, F: S.F, endF: S.endF, mine: mine.length, rolled: S.rolled, status: M.g && M.g.status } : null, noAI: () => { AI = null; }, rebuild: () => rebuild(), look: () => look, hit: sq => applyHit(HUM, sq), at: (sq, h) => { const [x, z] = pos(sq); return T3.project(x, z, FY + (h || 0)); }, start: () => { if (howEl) { howEl.remove(); howEl = null; } if (phase === 'intro') countdown(); } },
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
        vis.forEach(v => freeMole(v.g)); vis.clear(); let nDrop = 0;
        for (let sq = 0; sq < 64; sq++) {
          const d = discs[sq], want = G.board[sq];
          if (d && (!want || d.color !== want)) { board.remove(d.outer); delete discs[sq]; }
          if (want && !discs[sq]) { if (o.instant) makeDisc(sq, want); else { dropDisc(sq, want, 60, true); nDrop++; } }
        }
        if (nDrop) later(() => SND.put(), 280);   // (2026-12-16 ユーザー「駒が置かれる時の音が一気に鳴るのでうるさい」: one sound for the whole position)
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

  // (2026-12-16 ユーザー「年内はクリスマスマップを一番最初に持ってくる」: 雪の庭 first and the default through 2026-12-31 — the 種目 numbers stay, only the order; as tables3d.js BOARDS)
  const XMAS = (d => d.getFullYear() === 2026 && d.getMonth() === 11)(new Date()), CARD_ORDER = XMAS ? [4, 1, 2, 3, 5, 6] : [1, 2, 3, 4, 5, 6];
  const CARD_LOOKS = ['lawn', 'fair', 'farm', 'snow', 'beach', 'isle'], CARD_DESC = { lawn: 'kLawn', fair: 'kFair', farm: 'kFarm', snow: 'kSnow', beach: 'kBeach', isle: 'kIsle' };
  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.molereversi = {
    saveInfo: (d, lang) => { const x = d.snap && d.snap.board; if (!x) return ''; const b = x.filter(v => v === 1).length, w = x.filter(v => v === 2).length; return 'AI Lv.' + (d.level || 1) + ' · ' + b + ' − ' + w; },
    levels: 20, sides: false, modes: ['ai'], table: true, tableModes: ['ai'], levelInfo, start, SND,
    // online (2026-12-16, atlas/online3d.js rt): レート戦 on the lawn, 8×8, the usual pace; a room's maker picks the board (or ランダム),
    // the size and the pace (M.opts b · z · s)
    online: { lens: l => [['std', window.Online3D ? Online3D.tr(l, 'rtTag') : 'Real time']],
      room: (l, T3) => [{ id: 'b', label: window.Online3D ? Online3D.tr(l, 'board') : 'Board', rnd: true, def: XMAS ? 'snow' : 'lawn', items: CARD_ORDER.map(z => CARD_LOOKS[z - 1]).map(k => ({ v: k, name: T3 && T3.boardName ? T3.boardName(k, l, 'molereversi') : k, img: 'img/pick/molereversi-' + k + '.webp?v=3', desc: tr(CARD_DESC[k], l) })) },
        { id: 'z', label: tr('oSize', l), def: '8', items: [{ v: '8', name: '8×8', tag: '' }, { v: '6', name: '6×6', desc: tr('d6', l) }] },
        { id: 's', label: tr('oSpeed', l), def: 'normal', items: [['slow', 'sSlow', 'dSlow'], ['normal', 'sNorm', 'dNorm'], ['fast', 'sFast', 'dFast']].map(([v, n, d]) => ({ v, name: tr(n, l), desc: tr(d, l), tag: v === 'normal' ? '' : tr(n, l) })) }] },
    // the card (atlas/app.js): 種目 = the board (a sheet of pictures), 大きさ beside it, 速さ after 相手
    rtKinds: true, rtKindTop: true, olKind: l => tr('olK', l),
    kindFirst: true, sizes: CARD_ORDER, size0: CARD_ORDER[0], sizeName: (z, l) => { const k = CARD_LOOKS[z - 1] || 'lawn', T3 = window.Table3D; return T3 && T3.boardName ? T3.boardName(k, l, 'molereversi') : k; },
    kindBoard: z => CARD_LOOKS[z - 1] || null,
    kindArt: (sid, v) => sid === 'bvSize' ? `<img src="img/pick/molereversi-${CARD_LOOKS[+v - 1] || 'lawn'}.webp?v=3" alt="" class="kimg">` : '',
    optInfo: (sid, v, l) => sid === 'bvSize' ? { sub: tr(CARD_DESC[CARD_LOOKS[+v - 1]] || 'kLawn', l) } : sid === 'bvCo_speed' ? { sub: tr({ slow: 'dSlow', normal: 'dNorm', fast: 'dFast' }[v] || 'dNorm', l) } : sid === 'bvCo_bsz' ? { sub: tr(v === '6' ? 'd6' : 'd8', l) } : null,
    // the how-to card again, from the 3D view (atlas/app.js: a chip beside the place chip)
    howTo: { label: l => tr('how', l), open: l => { if (!document.querySelector('.mrhw')) howCard(l, false); } },
    // (2026-12-16 ユーザー「ゲームカード内では種目だけで、盤の大きさは種目ボックスの下の方に出す」) 大きさ at the foot of the 種目 sheet
    cardOpts: [{ id: 'bsz', kind: true, sheet: true, label: l => tr('oSize', l), items: () => [['8', '8×8'], ['6', '6×6']], def: '8' },
      { id: 'speed', rt: 'normal', label: l => tr('oSpeed', l), items: l => [['slow', tr('sSlow', l)], ['normal', tr('sNorm', l)], ['fast', tr('sFast', l)]], def: 'normal' }],
    _cur: () => current,
  };
})();
