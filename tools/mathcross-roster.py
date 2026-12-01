# さんすうクロス — the character roster source. python3 tools/mathcross-roster.py → shared/chars/roster.js
# Names: ja (coined), en romanised, zh; ko / ru / hi / ar are transliterated from the romanised name; es fr pt de tr id use en.
# Each line: id, rarity(0 N 1 R 2 SR 3 SSR 4 UR), body, opts, colours, eyes, mouth, ears, ear colour, hat, prop, glasses, ja, en, zh, title, like, trait
import json, re
PAL = dict(peach=(0xffb36b,0xff8f6b), sky=(0x8fc4ff,0x9a8aff), pink=(0xff9fb8,0xff6f9e), mint=(0x9fe0b4,0x6fcfaa), lemon=(0xffe08a,0xffb04a),
  lav=(0xc7a8ff,0x8f9cf0), cream=(0xfffaf0,0xe8dcc0), coral=(0xff8f8f,0xff6f9e), teal=(0x7fd3d0,0x5aa8c8), choco=(0xc99a6a,0x9a6a48),
  snow=(0xfffcf6,0xc9d6ff), berry=(0xe07aa8,0xb05a98), lime=(0xc8e67a,0x8fc45a), navy=(0x8f9cf0,0x5b6abf), apri=(0xffc89a,0xf0a070),
  rose=(0xf7a8c0,0xe07aa0), grape=(0xa890e8,0x7a68c8), sand=(0xf2dcb0,0xd8b880), red=(0xff7a7a,0xe0507a), green=(0x8fd88a,0x5ab87a))
R = """
zerolin|0|digit|n=0|sky,lemon|happy|open|-|-|-|-|0|ゼロリン|Zerolin|零琳|kazoe|ofuro|nonbiri
ichika|0|digit|n=1|peach,pink|bead|smile|leaf|-|-|-|0|イチカ|Ichika|一花|kazoe|asagao|hayaoki
nikoro|0|digit|n=2|mint,coral|bead|w|-|-|-|-|0|ニコロ|Nikoro|妮可萝|tashi|kakekko|genki
mitsuba|0|digit|n=3|lemon,sky|sleepy|smile|-|-|-|clover|0|ミツバ|Mitsuba|三叶|lucky|hirune|nonbiri
yonta|0|digit|n=4|teal,peach|bead|open|-|-|-|-|0|ヨンタ|Yonta|四太|kake|densha|koegaookii
goma|0|digit|n=5|apri,lav|bead|w|-|-|-|-|0|ゴマ|Goma|芝麻|kazoe|okashi|kuishinbo
rokuro|0|digit|n=6|lav,lemon|happy|smile|-|-|-|-|0|ロクロ|Rokuro|六郎|wari|tsumiki|teinei
nanase|0|digit|n=7|coral,mint|bead|smile|-|-|-|star|0|ナナセ|Nanase|七濑|lucky|hoshizora|tereya
hachibe|0|digit|n=8|sand,coral|sleepy|o|-|-|-|-|0|ハチベエ|Hachibe|八兵卫|kake|hirune|amaenbo
kyuu|0|digit|n=9|rose,sky|bead|open|-|-|-|-|0|キュウ|Kyuu|小九|hiki|shabon|wasurenbo
oruru|1|crest|n=0;s=ball|snow,pink|bead|w|cat|snow|-|-|0|オルル|Oruru|欧噜噜|kazoe|nikkou|amaenbo
hitotsu|1|crest|n=1;s=bean|green,lemon|bead|smile|-|-|cap|flag|0|ヒトツ|Hitotsu|仁太|ouen|kakekko|makezugirai
futaba|1|crest|n=2;s=mochi|pink,mint|happy|smile|bunny|pink|-|-|0|フタバ|Futaba|双叶|asobi|nawatobi|genki
sanpo|1|crest|n=3;s=ball|choco,lemon|bead|o|bear|choco|-|-|0|サンポ|Sanpo|三宝|tashi|tabi|hoko
shiina|2|crest|n=4;s=bean|lav,coral|bead|smile|-|-|beret|pencil|0|シイナ|Shiina|诗奈|note|oekaki|ojiyare
itsuki|1|crest|n=5;s=mochi|sky,lemon|bead|open|antenna|-|-|-|0|イツキ|Itsuki|五月|kigou|himitsu|monoshiri
mumu|1|crest|n=6;s=bean|mint,pink|sleepy|smile|mouse|mint|-|-|0|ムム|Mumu|姆姆|wari|tosho|teinei
shichi|2|crest|n=7;s=ball|navy,lemon|happy|open|-|-|party|balloon|0|シッチ|Shicchi|七七|lucky|hanabi|genki
yatsuha|1|crest|n=8;s=mochi|apri,teal|bead|w|cat|apri|-|-|0|ヤツハ|Yatsuha|八叶|kake|cookie|kuishinbo
kokono|2|crest|n=9;s=bean|berry,lemon|bead|smile|-|-|tiara|wand|0|ココノ|Kokono|九乃|yume|hoshizora|ojiyare
purachi|1|op|k=+|coral,lemon|bead|w|-|-|bow|-|0|プラッチ|Purachi|普拉奇|tashi|picnic|genki
mainy|0|op|k=-|sky,cream|sleepy|smile|-|-|-|-|0|マイニー|Mainii|麦妮|hiki|yuuyake|nonbiri
kakeru|0|op|k=x|lemon,coral|bead|open|-|-|-|-|0|カケル|Kakeru|翔|kake|kakekko|ashigahayai
warin|0|op|k=/|mint,pink|bead|smile|-|-|-|-|0|ワリン|Warin|瓦琳|wari|okashi|sewazuki
ikori|1|op|k==|lav,lemon|bead|smile|-|-|headband|-|0|イコリ|Ikori|伊可莉|ikoru|uta|majime
pasen|1|op|k=%|teal,coral|bead|w|-|-|-|coin|0|パーセン|Pasen|帕森|meijin|takara|monoshiri
taskun|2|crest|k=+;s=mochi|green,lemon|happy|open|-|-|cap|ruler|0|タスクン|Taskun|塔斯君|ouen|kakekko|koegaookii
hikiko|0|crest|k=-;s=bean|rose,lav|bead|o|bunny|rose|-|-|0|ヒキコ|Hikiko|希琪可|hiki|ofuro|amaenbo
batten|1|crest|k=x;s=ball|navy,peach|bead|w|bear|navy|-|-|0|バッテン|Batten|巴滕|kake|densha|chikaramochi
wakeru|2|crest|k=/;s=mochi|apri,mint|happy|smile|-|-|beret|heart|0|ワケル|Wakeru|分分|wari|okashi|sewazuki
nanatile|0|tile|t=7|cream,coral|bead|smile|cat|cream|-|-|0|ナナコ|Nanako|奈奈子|lucky|hinata|tereya
jutile|1|tile|t=10|snow,sky|bead|open|bear|snow|-|-|0|ジュウベエ|Jubei|十兵卫|kazoe|tsumiki|chikaramochi
santile|0|tile|t=3|sand,teal|sleepy|smile|-|-|-|-|0|サンタロ|Santaro|三太郎|tashi|hirune|nonbiri
hyakko|2|tile|t=100|cream,pink|happy|open|bunny|cream|-|star|0|ヒャッコ|Hyakko|百子|hanamaru|picnic|ganbariya
enpi|0|pencil|-|lemon,pink|bead|smile|-|-|-|-|0|エンピ|Enpi|铅比|note|oekaki|jigakirei
kurepi|1|pencil|-|sky,coral|bead|w|-|-|bow|-|0|クレピ|Kurepi|克蕾比|bunbougu|oekaki|ojiyare
tsukushi|2|pencil|-|green,pink|happy|smile|leaf|-|-|book|0|ツクシ|Tsukushi|土笔|sensei|tosho|monoshiri
kureyon|0|crayon|-|coral,lemon|bead|open|-|-|-|-|0|クレヨ|Kureyo|蜡蜡|fude|oekaki|genki
aokure|1|crayon|-|navy,mint|sleepy|smile|-|-|headband|-|0|アオクレ|Aokure|蓝蜡|fude|hoshizora|nonbiri
keshiko|0|eraser|-|snow,sky|sleepy|smile|-|-|-|-|0|ケシコ|Keshiko|可西子|fude|ofuro|kireizuki
keshimaru|1|eraser|-|cream,coral|bead|o|cat|cream|-|-|0|ケシマル|Keshimaru|可西丸|fude|himitsu|wasurenbo
monosashi|0|ruler|-|lemon,peach|bead|smile|-|-|-|-|0|モノサシ|Monosashi|尺尺|hakaru|nawatobi|majime
nobiru|2|ruler|-|teal,lemon|bead|open|tuft|-|cap|flag|0|ノビル|Nobiru|伸伸|hakaru|kakekko|ashigahayai
sankaku|0|triangle|-|mint,lemon|bead|smile|-|-|-|-|0|サンカク|Sankaku|三角|zukei|tsumiki|teinei
jogi|1|triangle|-|lav,pink|happy|w|-|-|bow|-|0|ジョーギ|Jogi|乔吉|hakaru|kamihikouki|tereya
bundo|0|protractor|-|sky,peach|bead|smile|-|-|-|-|0|ブンド|Bundo|分度|hakaru|yuuyake|monoshiri
kakudo|2|protractor|-|coral,lemon|bead|open|-|-|mortarboard|-|1|カクド|Kakudo|角度|sensei|tosho|majime
nooto|0|notebook|-|navy,lemon|bead|smile|-|-|-|-|0|ノート|Noto|诺特|note|tosho|jigakirei
memori|1|notebook|-|pink,mint|happy|smile|-|-|-|pencil|0|メモリ|Memori|美茉莉|note|oshaberi|wasurenbo
ehon|1|book|-|lemon,sky|bead|w|-|-|flower|-|0|エホン|Ehon|绘本|note|oekaki|sewazuki
yomiko|2|book|-|berry,cream|bead|smile|bunny|cream|-|magnifier|1|ヨミコ|Yomiko|读子|tantei|tosho|monoshiri
kezuri|0|sharpener|-|red,lemon|bead|open|-|-|-|-|0|ケズリ|Kezuri|削削|fude|kakekko|chikaramochi
gurin|1|sharpener|-|mint,lav|bead|w|mouse|mint|-|-|0|グリン|Gurin|咕琳|fude|densha|kireizuki
nori|0|glue|-|sky,pink|bead|smile|-|-|-|-|0|ノリ|Nori|糊糊|bunbougu|picnic|sewazuki
pettan|1|glue|-|lemon,green|happy|open|-|-|party|-|0|ペッタン|Pettan|贴贴|bunbougu|hanabi|amaenbo
kurippu|0|clip|-|teal,coral|bead|smile|-|-|-|-|0|クリップ|Kurippu|夹夹|bunbougu|densha|hoko
pinko|0|pin|-|coral,cream|bead|smile|-|-|-|-|0|ピンコ|Pinko|品可|bunbougu|himitsu|majime
oshipin|1|pin|-|navy,lemon|bead|w|-|-|-|star|0|オシピン|Oshipin|欧希品|ouen|hoshizora|koegaookii
chokku|0|chalk|-|snow,lemon|sleepy|smile|-|-|-|-|0|チョック|Chokku|乔克|sensei|yuki|nonbiri
pinkchoku|1|chalk|-|pink,sky|bead|open|-|-|headband|-|0|モモチョ|Momocho|桃桃|sensei|uta|genki
randoru|0|bag|-|red,lemon|bead|smile|-|-|-|-|0|ランドル|Randoru|兰朵|asobi|kakekko|genki
mizubag|2|bag|-|sky,lemon|happy|open|bear|sky|cap|balloon|0|ミズセル|Mizuseru|水水|asobi|picnic|ashigahayai
dentaku|0|calc|-|navy,mint|bead|smile|-|-|-|-|0|デンタ|Denta|电太|meijin|densha|keisanhayai
pikkoro|1|calc|-|lime,coral|bead|w|antenna|-|-|-|0|ピッコロ|Pikkoro|皮可萝|meijin|himitsu|monoshiri
soroban|1|abacus|-|coral,choco|bead|smile|mouse|coral|-|-|0|ソロン|Soron|索伦|rekishi|tosho|teinei
tamako|2|abacus|-|mint,sand|bead|smile|bear|mint|-|-|1|タマコ|Tamako|珠子|meijin|uta|keisanhayai
tokeru|1|clock|-|mint,coral|bead|smile|-|-|-|-|0|トケル|Tokeru|托可|jikan|hayaoki|hayaoki
mezama|2|clock|-|lemon,sky|happy|open|-|-|beret|cup|0|メザマ|Mezama|闹闹|jikan|hayaoki|koegaookii
sunadoke|0|hourglass|-|sand,peach|sleepy|smile|-|-|-|-|0|スナコ|Sunako|沙子|jikan|hirune|nonbiri
saraara|1|hourglass|-|rose,lav|bead|w|-|-|bow|-|0|サラサ|Sarasa|纱纱|jikan|yuuyake|tereya
saiko|1|dice|-|snow,coral|bead|open|-|-|-|-|0|サイコ|Saiko|骰可|asobi|takara|makezugirai
korokoro|2|dice|-|snow,navy|bead|open|bear|apri|party|star|0|コロン|Koron|可隆|asobi|hanabi|genki
kinka|0|coin|-|lemon,peach|bead|smile|-|-|-|-|0|キンカ|Kinka|金花|lucky|takara|kuishinbo
okane|1|coin|-|sand,choco|happy|w|cat|sand|-|-|0|ゼニタ|Zenita|钱太|kazoe|takara|chikaramochi
mushime|1|magnifier|-|navy,lemon|bead|o|-|-|cap|-|0|ミツケ|Mitsuke|米可|tantei|takara|monoshiri
hakari|0|scale|-|teal,sand|bead|smile|-|-|-|-|0|ハカリ|Hakari|哈卡莉|hakaru|okashi|teinei
maruko|0|ball|-|peach,pink|bead|smile|-|-|-|-|0|マルコ|Maruko|圆子|zukei|hinata|genki
pompon|1|ball|-|pink,snow|happy|open|bunny|pink|-|heart|0|ポンポン|Ponpon|朋朋|zukei|nawatobi|amaenbo
mochiko|0|ball|-|snow,sky|sleepy|smile|-|-|-|-|0|モチコ|Mochiko|麻糬子|zukei|okashi|kuishinbo
shikaku|0|cube|-|lav,lemon|bead|smile|-|-|-|-|0|シカク|Shikaku|四角|zukei|tsumiki|majime
kyubo|1|cube|-|lime,sky|bead|w|antenna|-|-|-|0|キューボ|Kyubo|方宝|zukei|himitsu|monoshiri
piramo|0|pyramid|-|apri,coral|bead|smile|-|-|-|-|0|ピラモ|Piramo|皮拉莫|zukei|tabi|hoko
tonga|1|cone|-|coral,lemon|bead|open|-|-|-|balloon|0|トンガ|Tonga|尖尖|zukei|hanabi|genki
tsutsu|0|cylinder|-|teal,pink|bead|smile|-|-|-|-|0|ツツ|Tsutsu|筒筒|zukei|densha|sewazuki
kanko|1|cylinder|-|berry,mint|happy|smile|cat|berry|-|-|0|カンコ|Kanko|罐子|zukei|picnic|ojiyare
hanikamu|2|hexagon|-|lemon,peach|happy|smile|antenna|-|-|heart|0|ハニカ|Hanika|蜜卡|zukei|okashi|tereya
hoshino|3|star|-|lemon,pink|happy|open|-|-|-|-|0|ホシノ|Hoshino|星乃|hoshi|hoshizora|genki
kirara|2|star|-|sky,lav|bead|smile|-|-|-|wand|0|キララ|Kirara|绮拉拉|hoshi|hanabi|ojiyare
haati|3|heart|-|pink,snow|bead|smile|-|-|tiara|-|0|ハーティ|Haati|哈缇|hanamaru|uta|sewazuki
tsukimi|3|moon|-|lemon,lav|sleepy|smile|-|-|-|star|0|ツキミ|Tsukimi|月见|yume|hoshizora|yofukashi
donatsu|3|donut|-|choco,pink|happy|open|-|-|-|-|0|ドーナ|Dona|多娜|lucky|okashi|kuishinbo
tenbin|3|scale|-|lav,lemon|bead|smile|-|-|-|-|1|テンビン|Tenbin|天秤|ikoru|tosho|majime
megane|3|magnifier|-|coral,lemon|bead|w|-|-|mortarboard|-|0|ルーペ|Rupe|露佩|tantei|takara|monoshiri
hanamaru|3|tile|t=◎|snow,coral|happy|open|bunny|snow|-|-|0|ハナマル|Hanamaru|花丸|hanamaru|picnic|ganbariya
nibun|3|half|-|apri,mint|bead|smile|bear|apri|-|-|0|ニブン|Nibun|妮布|wari|okashi|sewazuki
paidon|4|pi|-|lav,lemon|bead|w|-|-|-|-|0|パイドン|Paidon|派东|king|hoshizora|monoshiri
mugendai|4|infinity|-|pink,sky|happy|open|-|-|-|-|0|ムゲン|Mugen|无限|king|tabi|genki
sofuto|0|icecream|-|pink,choco|bead|w|-|-|-|-|0|ソフティ|Sofuti|软软|zukei|okashi|amaenbo
kubikku|2|cube|-|coral,sky|happy|open|cat|coral|beret|star|0|クビック|Kubikku|酷比克|asobi|tsumiki|makezugirai
hanbun|1|half|-|rose,lemon|happy|w|-|-|bow|-|0|ハンブン|Hanbun|半半|wari|picnic|sewazuki
ruto|4|root|-|mint,lemon|bead|smile|-|-|-|-|0|ルート|Ruto|鲁特|king|himitsu|majime
"""
TITLES = {
 'kazoe':['かぞえ係','Counting helper','数数小助手','數數小助手','세기 담당','Ayudante de contar','Aide pour compter','Ajudante da contagem','Zählhilfe','Помощник счёта','Sayma yardımcısı','Pembantu berhitung','गिनती सहायक','مساعد العد'],
 'tashi':['たし算係','Addition helper','加法小助手','加法小助手','덧셈 담당','Ayudante de sumas','Aide aux additions','Ajudante da adição','Plus-Helfer','Помощник сложения','Toplama yardımcısı','Pembantu penjumlahan','जोड़ सहायक','مساعد الجمع'],
 'hiki':['ひき算係','Subtraction helper','减法小助手','減法小助手','뺄셈 담당','Ayudante de restas','Aide aux soustractions','Ajudante da subtração','Minus-Helfer','Помощник вычитания','Çıkarma yardımcısı','Pembantu pengurangan','घटाव सहायक','مساعد الطرح'],
 'kake':['かけ算係','Multiplication helper','乘法小助手','乘法小助手','곱셈 담당','Ayudante de multiplicar','Aide aux multiplications','Ajudante da multiplicação','Mal-Helfer','Помощник умножения','Çarpma yardımcısı','Pembantu perkalian','गुणा सहायक','مساعد الضرب'],
 'wari':['わり算係','Division helper','除法小助手','除法小助手','나눗셈 담당','Ayudante de dividir','Aide aux divisions','Ajudante da divisão','Geteilt-Helfer','Помощник деления','Bölme yardımcısı','Pembantu pembagian','भाग सहायक','مساعد القسمة'],
 'ikoru':['イコールの番人','Keeper of equals','等号守护者','等號守護者','등호 지킴이','Guardián del igual','Gardien du égal','Guardião do igual','Hüter des Gleich','Хранитель равенства','Eşittir bekçisi','Penjaga sama dengan','बराबर का रखवाला','حارس المساواة'],
 'note':['ノートの住人','Notebook dweller','笔记本居民','筆記本居民','노트 주민','Habitante del cuaderno','Habitant du cahier','Morador do caderno','Heftbewohner','Житель тетради','Defter sakini','Penghuni buku tulis','नोटबुक निवासी','ساكن الدفتر'],
 'fude':['ふでばこの仲間','Pencil-case friend','笔袋伙伴','筆袋夥伴','필통 친구','Amigo del estuche','Ami de la trousse','Amigo do estojo','Federmappenfreund','Друг пенала','Kalem kutusu dostu','Teman kotak pensil','पेंसिल-बॉक्स मित्र','صديق المقلمة'],
 'bunbougu':['文房具の子','Little stationery','文具小不点','文具小不點','문구 꼬마','Pequeño material','Petite fourniture','Pequeno material','Kleines Schreibzeug','Малыш-канцелярия','Küçük kırtasiye','Si alat tulis','छोटी स्टेशनरी','قرطاسية صغيرة'],
 'zukei':['図形の子','Little shape','图形宝宝','圖形寶寶','도형 꼬마','Figurita','Petite forme','Formazinha','Kleine Form','Фигурка','Küçük şekil','Si bangun','छोटी आकृति','شكل صغير'],
 'jikan':['時間の見張り','Time keeper','时间守望者','時間守望者','시간 파수꾼','Vigía del tiempo','Gardien du temps','Vigia do tempo','Zeitwächter','Страж времени','Zaman bekçisi','Penjaga waktu','समय रक्षक','حارس الوقت'],
 'hakaru':['はかる名人','Measuring expert','测量达人','測量達人','재기 명인','Experto en medir','Expert en mesure','Mestre da medida','Mess-Meister','Мастер измерений','Ölçme ustası','Ahli mengukur','नापने का उस्ताद','خبير القياس'],
 'meijin':['暗算の名人','Mental-maths whiz','心算高手','心算高手','암산 명인','As del cálculo mental','As du calcul mental','Craque do cálculo','Kopfrechen-Ass','Мастер счёта в уме','Zihinden hesap ustası','Jago mencongak','मानसिक गणित उस्ताद','بارع الحساب الذهني'],
 'lucky':['ラッキーナンバー','Lucky number','幸运数字','幸運數字','행운의 숫자','Número de la suerte','Nombre porte-bonheur','Número da sorte','Glückszahl','Счастливое число','Şanslı sayı','Angka keberuntungan','भाग्यशाली अंक','رقم الحظ'],
 'hoshi':['ほしの子','Child of the stars','星星之子','星星之子','별의 아이','Hija de las estrellas','Enfant des étoiles','Filha das estrelas','Sternenkind','Дитя звёзд','Yıldız çocuğu','Anak bintang','तारों की संतान','ابنة النجوم'],
 'sensei':['ちいさな先生','Little teacher','小老师','小老師','꼬마 선생님','Pequeña maestra','Petit professeur','Professorzinho','Kleine Lehrkraft','Маленький учитель','Minik öğretmen','Guru cilik','नन्हा शिक्षक','المعلّم الصغير'],
 'tantei':['計算たんてい','Maths detective','计算侦探','計算偵探','계산 탐정','Detective de cuentas','Détective du calcul','Detetive das contas','Rechendetektiv','Детектив счёта','Hesap dedektifi','Detektif hitung','गणित जासूस','محقق الحساب'],
 'kigou':['ふしぎな記号','Curious symbol','神奇符号','神奇符號','신기한 기호','Símbolo curioso','Symbole curieux','Símbolo curioso','Seltsames Zeichen','Чудной знак','Tuhaf sembol','Simbol ajaib','अनोखा चिह्न','رمز عجيب'],
 'rekishi':['古い計算の語り部','Teller of old sums','古算讲述者','古算講述者','옛 계산 이야기꾼','Narrador de cuentas antiguas','Conteur des anciens calculs','Contador das contas antigas','Erzähler alter Rechnungen','Сказитель старого счёта','Eski hesap anlatıcısı','Pencerita hitungan lama','पुराने गणित का कथावाचक','راوي الحساب القديم'],
 'king':['さんすうの王さま','Royal of maths','算术之王','算術之王','산수의 왕','Realeza de las mates','Souverain des maths','Realeza da matemática','Hoheit der Mathematik','Владыка счёта','Matematik hükümdarı','Raja matematika','गणित का राजा','ملك الحساب'],
 'hanamaru':['はなまる係','Gold-star giver','小红花发放员','小紅花發放員','칭찬 도장 담당','Repartidor de estrellas','Donneur de bons points','Entregador de estrelinhas','Fleißstern-Verteiler','Раздатчик звёздочек','Altın yıldız verici','Pemberi bintang emas','शाबाशी देने वाला','مانح النجوم الذهبية'],
 'yume':['夢見る数','Dreaming number','做梦的数','做夢的數','꿈꾸는 숫자','Número soñador','Nombre rêveur','Número sonhador','Träumende Zahl','Мечтательное число','Hayalci sayı','Angka pemimpi','सपने देखता अंक','رقم حالم'],
 'ouen':['おうえん団','Cheer squad','加油团','加油團','응원단','Equipo de ánimo','Supporter','Torcida','Anfeuerungsteam','Группа поддержки','Tezahürat ekibi','Tim penyemangat','चीयर दल','فريق التشجيع'],
 'asobi':['あそび係','Play leader','游戏小队长','遊戲小隊長','놀이 담당','Líder de juegos','Chef des jeux','Líder das brincadeiras','Spielleitung','Заводила игр','Oyun lideri','Ketua bermain','खेल नायक','قائد اللعب'],
}
LIKES = {
 'ofuro':['おふろ','bath time','泡澡','泡澡','목욕','el baño','le bain','a hora do banho','das Baden','купание','banyo','mandi','नहाना','الاستحمام'],
 'asagao':['朝顔','morning glories','牵牛花','牽牛花','나팔꽃','las campanillas','les volubilis','as ipomeias','Prunkwinden','вьюнки','sabah sefaları','bunga terompet','मॉर्निंग ग्लोरी','زهور الصباح'],
 'kakekko':['かけっこ','running races','赛跑','賽跑','달리기','las carreras','la course','as corridas','Wettrennen','бег наперегонки','koşu yarışı','lomba lari','दौड़','سباق الجري'],
 'hirune':['お昼寝','naps','午睡','午睡','낮잠','la siesta','la sieste','a soneca','Mittagsschlaf','дневной сон','öğle uykusu','tidur siang','दोपहर की झपकी','القيلولة'],
 'densha':['電車','trains','电车','電車','전철','los trenes','les trains','os trens','Züge','поезда','trenler','kereta','रेलगाड़ी','القطارات'],
 'okashi':['おやつ','snack time','零食','零食','간식','la merienda','le goûter','o lanche','Naschzeit','полдник','atıştırmalık','camilan','नाश्ता','وقت الوجبة الخفيفة'],
 'tsumiki':['つみき','building blocks','积木','積木','블록 쌓기','los bloques','les cubes','os blocos','Bauklötze','кубики','bloklar','balok mainan','ब्लॉक','المكعبات'],
 'hoshizora':['星空','starry skies','星空','星空','별하늘','el cielo estrellado','le ciel étoilé','o céu estrelado','Sternenhimmel','звёздное небо','yıldızlı gökyüzü','langit berbintang','तारों भरा आसमान','السماء المرصعة بالنجوم'],
 'shabon':['しゃぼん玉','soap bubbles','肥皂泡','肥皂泡','비눗방울','las pompas','les bulles','as bolhas de sabão','Seifenblasen','мыльные пузыри','sabun köpüğü','gelembung sabun','बुलबुले','فقاعات الصابون'],
 'nikkou':['ひなたぼっこ','sunbathing','晒太阳','曬太陽','햇볕 쬐기','tomar el sol','le soleil','tomar sol','Sonnenbaden','греться на солнце','güneşlenmek','berjemur','धूप सेंकना','التشمس'],
 'nawatobi':['なわとび','skipping rope','跳绳','跳繩','줄넘기','la comba','la corde à sauter','pular corda','Seilspringen','скакалка','ip atlama','lompat tali','रस्सी कूद','نط الحبل'],
 'tabi':['旅','travelling','旅行','旅行','여행','viajar','les voyages','viajar','Reisen','путешествия','seyahat','berpetualang','यात्रा','السفر'],
 'oekaki':['お絵かき','drawing','画画','畫畫','그림 그리기','dibujar','le dessin','desenhar','Malen','рисование','resim çizmek','menggambar','चित्र बनाना','الرسم'],
 'himitsu':['秘密基地','secret hideouts','秘密基地','秘密基地','비밀 기지','las guaridas secretas','les cabanes secrètes','esconderijos secretos','Geheimverstecke','тайные штабы','gizli üsler','markas rahasia','गुप्त ठिकाने','المخابئ السرية'],
 'tosho':['図書室','the library','图书室','圖書室','도서실','la biblioteca','la bibliothèque','a biblioteca','die Bücherei','библиотеку','kütüphane','perpustakaan','पुस्तकालय','المكتبة'],
 'hanabi':['花火','fireworks','烟花','煙火','불꽃놀이','los fuegos artificiales','les feux d’artifice','os fogos de artifício','Feuerwerk','фейерверки','havai fişek','kembang api','आतिशबाज़ी','الألعاب النارية'],
 'cookie':['クッキー','cookies','曲奇','餅乾','쿠키','las galletas','les biscuits','os biscoitos','Kekse','печенье','kurabiye','kue kering','कुकीज़','البسكويت'],
 'picnic':['ピクニック','picnics','野餐','野餐','소풍','los pícnics','les pique-niques','os piqueniques','Picknicks','пикники','piknik','piknik','पिकनिक','النزهات'],
 'yuuyake':['夕やけ','sunsets','晚霞','晚霞','노을','los atardeceres','les couchers de soleil','o pôr do sol','Abendrot','закаты','gün batımı','senja','सूर्यास्त','الغروب'],
 'uta':['うたうこと','singing','唱歌','唱歌','노래하기','cantar','chanter','cantar','Singen','петь','şarkı söylemek','bernyanyi','गाना','الغناء'],
 'takara':['宝さがし','treasure hunts','寻宝','尋寶','보물찾기','buscar tesoros','la chasse au trésor','caça ao tesouro','Schatzsuche','поиск сокровищ','hazine avı','berburu harta','खज़ाने की खोज','البحث عن الكنز'],
 'hinata':['ひだまり','sunny spots','向阳处','向陽處','양지','los rincones soleados','les coins ensoleillés','os cantinhos de sol','sonnige Plätze','солнечные уголки','güneşli köşeler','tempat hangat','धूप वाली जगह','الأماكن المشمسة'],
 'kamihikouki':['紙ひこうき','paper planes','纸飞机','紙飛機','종이비행기','los aviones de papel','les avions en papier','aviões de papel','Papierflieger','бумажные самолётики','kâğıt uçak','pesawat kertas','कागज़ के हवाई जहाज़','الطائرات الورقية'],
 'yuki':['雪あそび','playing in snow','玩雪','玩雪','눈놀이','jugar en la nieve','jouer dans la neige','brincar na neve','Schneespiele','игры в снегу','kar oyunu','main salju','बर्फ़ में खेलना','اللعب بالثلج'],
 'oshaberi':['おしゃべり','chatting','聊天','聊天','수다','charlar','bavarder','conversar','Plaudern','болтовня','sohbet','mengobrol','गपशप','الدردشة'],
 'hayaoki':['朝の光','morning light','晨光','晨光','아침 햇살','la luz de la mañana','la lumière du matin','a luz da manhã','Morgenlicht','утренний свет','sabah ışığı','cahaya pagi','सुबह की रोशनी','ضوء الصباح'],
}
TRAITS = {
 'nonbiri':['のんびり屋。','Takes it easy.','慢性子。','慢性子。','느긋한 편.','Va con calma.','Prend son temps.','Vai com calma.','Lässt sich Zeit.','Не торопится.','Ağırdan alır.','Santai sekali.','आराम से चलता है।','لا يستعجل.'],
 'hayaoki':['いつも一番に起きる。','Always up first.','总是第一个起床。','總是第一個起床。','늘 제일 먼저 일어난다.','Siempre madruga.','Toujours levé le premier.','Sempre acorda primeiro.','Immer zuerst wach.','Встаёт раньше всех.','Hep ilk o kalkar.','Selalu bangun duluan.','सबसे पहले उठता है।','يستيقظ أولًا دائمًا.'],
 'genki':['いつも元気。','Always full of beans.','总是元气满满。','總是元氣滿滿。','늘 기운이 넘친다.','Siempre con energía.','Toujours plein d’énergie.','Sempre animado.','Immer voller Energie.','Всегда бодр.','Hep enerjik.','Selalu bersemangat.','हमेशा जोश में।','نشيط دائمًا.'],
 'kuishinbo':['くいしんぼう。','A bit of a foodie.','是个小吃货。','是個小吃貨。','먹보.','Un poco glotón.','Un brin gourmand.','Um pouco guloso.','Ein kleiner Nimmersatt.','Немножко сладкоежка.','Biraz obur.','Agak rakus.','थोड़ा पेटू।','يحب الأكل قليلًا.'],
 'teinei':['なにごともていねい。','Careful with everything.','做事一丝不苟。','做事一絲不苟。','뭐든 꼼꼼하다.','Cuidadoso en todo.','Soigneux en tout.','Caprichoso em tudo.','Sorgfältig bei allem.','Во всём аккуратен.','Her işte titiz.','Teliti dalam segala hal.','हर काम ध्यान से।','دقيق في كل شيء.'],
 'tereya':['ちょっぴり照れ屋。','A little shy.','有点害羞。','有點害羞。','조금 수줍음이 많다.','Algo tímido.','Un peu timide.','Um pouco tímido.','Ein bisschen schüchtern.','Немного стеснителен.','Biraz utangaç.','Agak pemalu.','थोड़ा शर्मीला।','خجول قليلًا.'],
 'amaenbo':['甘えんぼう。','Loves a cuddle.','爱撒娇。','愛撒嬌。','어리광쟁이.','Muy mimoso.','Adore les câlins.','Adora um carinho.','Kuschelt gern.','Любит ласку.','Sevgi pıtırcığı.','Suka bermanja.','दुलार पसंद।','يحب الدلال.'],
 'wasurenbo':['ちょっと忘れんぼう。','A bit forgetful.','有点健忘。','有點健忘。','조금 깜빡쟁이.','Un poco despistado.','Un peu tête en l’air.','Um pouco esquecido.','Etwas vergesslich.','Немного забывчив.','Biraz unutkan.','Agak pelupa.','थोड़ा भुलक्कड़।','كثير النسيان قليلًا.'],
 'koegaookii':['声が大きい。','Has a big voice.','嗓门很大。','嗓門很大。','목소리가 크다.','Tiene una voz enorme.','A une grosse voix.','Tem um vozeirão.','Hat eine laute Stimme.','Очень громкий.','Sesi çok yüksek.','Suaranya keras.','आवाज़ बुलंद है।','صوته عالٍ.'],
 'ojiyare':['おしゃれさん。','Always well dressed.','爱打扮。','愛打扮。','멋 부리기를 좋아한다.','Le encanta arreglarse.','Adore se faire beau.','Adora se arrumar.','Macht sich gern schick.','Обожает наряжаться.','Süslenmeye bayılır.','Suka berdandan.','सजना पसंद।','يحب التأنق.'],
 'makezugirai':['負けずぎらい。','Hates to lose.','不服输。','不服輸。','지는 걸 싫어한다.','Odia perder.','Déteste perdre.','Odeia perder.','Verliert ungern.','Не любит проигрывать.','Kaybetmeyi sevmez.','Benci kalah.','हारना पसंद नहीं।','يكره الخسارة.'],
 'hoko':['方向おんち。','Gets lost a lot.','是个路痴。','是個路痴。','길치.','Se pierde a menudo.','Se perd souvent.','Vive se perdendo.','Verläuft sich oft.','Часто теряется.','Sık sık kaybolur.','Sering tersesat.','अक्सर रास्ता भूलता है।','يضل الطريق كثيرًا.'],
 'monoshiri':['とても物知り。','Knows a lot.','知道很多事。','知道很多事。','아는 게 많다.','Sabe muchísimo.','Sait plein de choses.','Sabe muita coisa.','Weiß sehr viel.','Много знает.','Çok şey bilir.','Tahu banyak hal.','बहुत कुछ जानता है।','يعرف الكثير.'],
 'sewazuki':['世話好き。','Loves to help.','爱照顾人。','愛照顧人。','남 챙기기를 좋아한다.','Le encanta ayudar.','Adore aider.','Adora ajudar.','Hilft gern.','Любит помогать.','Yardım etmeyi sever.','Suka menolong.','मदद करना पसंद।','يحب المساعدة.'],
 'majime':['まじめ。','Very earnest.','很认真。','很認真。','성실하다.','Muy formal.','Très sérieux.','Muito sério.','Sehr gewissenhaft.','Очень серьёзный.','Çok ciddi.','Sangat tekun.','बहुत ईमानदार।','جاد جدًا.'],
 'chikaramochi':['力持ち。','Very strong.','力气很大。','力氣很大。','힘이 세다.','Muy fuerte.','Très costaud.','Muito forte.','Sehr stark.','Очень сильный.','Çok güçlü.','Sangat kuat.','बहुत ताकतवर।','قوي جدًا.'],
 'ganbariya':['がんばり屋。','A hard worker.','很努力。','很努力。','노력파.','Muy trabajador.','Très travailleur.','Muito esforçado.','Sehr fleißig.','Большой трудяга.','Çok çalışkan.','Pekerja keras.','बहुत मेहनती।','مجتهد جدًا.'],
 'jigakirei':['字がとてもきれい。','Has lovely handwriting.','字写得很漂亮。','字寫得很漂亮。','글씨가 예쁘다.','Tiene letra preciosa.','A une jolie écriture.','Tem letra bonita.','Hat eine schöne Schrift.','Красивый почерк.','Yazısı çok güzel.','Tulisannya rapi.','लिखावट सुंदर है।','خطه جميل.'],
 'kireizuki':['きれい好き。','Likes things tidy.','爱干净。','愛乾淨。','깔끔쟁이.','Muy ordenado.','Aime l’ordre.','Gosta de tudo limpo.','Mag es ordentlich.','Любит порядок.','Düzenli sever.','Suka kerapian.','साफ़-सफ़ाई पसंद।','يحب الترتيب.'],
 'ashigahayai':['足がとても速い。','Runs really fast.','跑得飞快。','跑得飛快。','발이 무척 빠르다.','Corre rapidísimo.','Court très vite.','Corre muito rápido.','Läuft sehr schnell.','Бегает очень быстро.','Çok hızlı koşar.','Larinya cepat sekali.','बहुत तेज़ दौड़ता है।','يركض بسرعة كبيرة.'],
 'keisanhayai':['計算がとても速い。','Adds up in a flash.','算得飞快。','算得飛快。','계산이 무척 빠르다.','Calcula en un segundo.','Calcule en un éclair.','Calcula num piscar.','Rechnet blitzschnell.','Считает в мгновение.','Işık hızında hesaplar.','Menghitung secepat kilat.','पल में हिसाब लगाता है।','يحسب في لمح البصر.'],
 'yofukashi':['夜ふかし。','A night owl.','是个夜猫子。','是個夜貓子。','올빼미형.','Trasnochador.','Couche-tard.','Notívago.','Eine Nachteule.','Сова.','Gece kuşu.','Suka begadang.','रात का उल्लू।','يسهر كثيرًا.'],
}
LIKE_T = ['{x}が大好き。','Loves {x}.','最喜欢{x}。','最喜歡{x}。','{x}을(를) 정말 좋아한다.','Le encanta {x}.','Adore {x}.','Adora {x}.','Liebt {x}.','Обожает {x}.','{x} bayılır.','Suka sekali {x}.','{x} बहुत पसंद है।','يحب {x}.']
# ---- transliteration (romanised → ko / ru / hi / ar), syllable by syllable
def syl(s):
  s=s.lower(); out=[]; i=0
  V='aeiou'
  while i<len(s):
    if s[i]=='n' and (i+1==len(s) or s[i+1] not in V+'y'): out.append(('N','')); i+=1; continue
    if i+1<len(s) and s[i]==s[i+1] and s[i] not in V: out.append(('Q','')); i+=1; continue
    j=i
    while j<len(s) and s[j] not in V: j+=1
    c=s[i:j]; v=s[j] if j<len(s) else ''
    out.append((c,v)); i=j+1
    while i<len(s) and s[i]==v and v: out[-1]=(c,v+v); i+=1
  return out
KO_I={'':11,'k':15,'g':0,'s':9,'sh':9,'z':12,'j':12,'t':16,'ch':14,'ts':14,'d':3,'n':2,'h':18,'f':18,'b':7,'p':17,'m':6,'y':11,'r':5,'l':5,'w':11}
KO_V={'a':0,'i':20,'u':13,'e':5,'o':8}
def ko(name):
  res=[]
  for c,v in syl(name):
    if c=='N':
      if res: base=ord(res[-1])-0xAC00; res[-1]=chr(ord(res[-1])+4) if base%28==0 else res[-1]
      continue
    if c=='Q':
      res.append('ㅅ') if not res else None
      if res and res[-1]!='ㅅ': base=ord(res[-1])-0xAC00; res[-1]=chr(ord(res[-1])+19) if base%28==0 else res[-1]
      continue
    vv=v[0]; m=KO_V[vv]
    if c in ('y',) : m={'a':2,'u':17,'o':12,'e':7}.get(vv,m); ini=11
    elif c in ('ky','gy','ny','hy','my','ry','by','py','sh','ch','j') and vv in 'auo':
      ini=KO_I.get(c[0] if c not in ('sh','ch','j') else c,11) if c not in ('ky','gy','ny','hy','my','ry','by','py') else KO_I[c[0]]
      m={'a':2,'u':17,'o':12}[vv]
      if c in ('sh','ch','j'): ini=KO_I[c]
    elif c=='w': m={'a':9,'o':8}.get(vv,m); ini=11
    else: ini=KO_I.get(c,11)
    if c=='ts' or (c=='t' and vv=='u'): ini=14 if c=='ts' else ini
    if c=='s' and vv=='i': ini=9
    if c=='f': ini=18; m=13 if vv=='u' else m
    res.append(chr(0xAC00+(ini*21+m)*28))
  return ''.join(res)
RU_C={'':'','k':'к','g':'г','s':'с','sh':'с','z':'дз','j':'дз','t':'т','ch':'т','ts':'ц','d':'д','n':'н','h':'х','f':'ф','b':'б','p':'п','m':'м','r':'р','l':'р','w':'в','y':''}
def ru(name):
  out=''; ss=syl(name)
  for k,(c,v) in enumerate(ss):
    if c=='N': out+='н'; continue
    if c=='Q': continue
    vv=v[0]; base=RU_C[c] if c in RU_C else RU_C.get(c[:1],'')
    if c=='y': out+={'a':'я','u':'ю','o':'ё','e':'е'}[vv]; continue
    if c in('sh','ch','j') or (len(c)==2 and c[1]=='y'):
      b={'sh':'с','ch':'т','j':'дз'}.get(c, RU_C.get(c[0],''))
      out+=b+({'a':'я','u':'ю','o':'ё','i':'и','e':'э'}[vv]); continue
    vowel={'a':'а','i':'и','u':'у','e':'э' if c=='' else 'е','o':'о'}[vv]
    out+=base+vowel
    if len(v)>1: pass
  if ss and ss[0][0]=='Q': pass
  return out[:1].upper()+out[1:]
HI_C={'k':'क','g':'ग','s':'स','sh':'श','z':'ज़','j':'ज','t':'त','ch':'च','ts':'त्स','d':'द','n':'न','h':'ह','f':'फ़','b':'ब','p':'प','m':'म','r':'र','l':'र','w':'व','y':'य'}
HI_V={'a':('अ',''),'i':('इ','ि'),'u':('उ','ु'),'e':('ए','े'),'o':('ओ','ो')}
HI_VL={'a':('आ','ा'),'i':('ई','ी'),'u':('ऊ','ू'),'e':('ए','े'),'o':('ओ','ो')}
def hi(name):
  out=''; ss=syl(name)
  for k,(c,v) in enumerate(ss):
    if k==len(ss)-1 and v=='a': v='aa'
    if c=='N': out+='न्'; continue
    if c=='Q': out+='्' if False else ''; continue
    vv=v[0]; tab=HI_VL if len(v)>1 else HI_V
    if c=='': out+=tab[vv][0]; continue
    if len(c)==2 and c[1]=='y' and c not in('sh',): out+=HI_C.get(c[0],'')+'्य'+tab[vv][1]; continue
    out+=(HI_C[c] if c in HI_C else HI_C.get(c[:1],''))+tab[vv][1]
  return out
AR_C={'k':'ك','g':'غ','s':'س','sh':'ش','z':'ز','j':'ج','t':'ت','ch':'تش','ts':'تس','d':'د','n':'ن','h':'ه','f':'ف','b':'ب','p':'ب','m':'م','r':'ر','l':'ل','w':'و','y':'ي'}
def ar(name):
  out=''; ss=syl(name)
  for k,(c,v) in enumerate(ss):
    if c=='N': out+='ن'; continue
    if c=='Q': continue
    vv=v[0]; base=(AR_C[c] if c in AR_C else AR_C.get(c[:1],'')) if c else ('ا' if k==0 else 'ئ')
    if len(c)==2 and c[1]=='y' and c not in('sh',): base=AR_C.get(c[0],'')+'ي'
    vowel={'a':'ا','i':'ي','u':'و','e':'ي','o':'و'}[vv] if (k==len(ss)-1 or len(v)>1 or vv in 'aoue') else ''
    if c=='' : vowel={'a':'','i':'ي','u':'و','e':'ي','o':'و'}[vv]
    out+=base+vowel
  return out
ZH_TW = str.maketrans({'铅':'鉛','笔':'筆','蜡':'蠟','蓝':'藍','闹':'鬧','罐':'罐','钱':'錢','绘':'繪','读':'讀','诗':'詩','见':'見','无':'無','鲁':'魯','东':'東','叶':'葉','卫':'衛','濑':'瀨','圆':'圓','麦':'麥','滕':'滕','乔':'喬','纱':'紗','绮':'綺','缇':'緹','诺':'諾','罗':'羅','萝':'蘿','乐':'樂','电':'電','宝':'寶','尖':'尖','伦':'倫','爱':'愛','丽':'麗','贴':'貼','夹':'夾','欧':'歐','希':'希','莉':'莉','露':'露','佩':'佩','银':'銀','郎':'郎','妮':'妮','兰':'蘭','朵':'朵','约':'約','麻':'麻','糬':'糬','莫':'莫','拉':'拉','维':'維','仁':'仁','鉴':'鑑','莲':'蓮','沙':'沙','乃':'乃','米':'米','哈':'哈','卡':'卡','咕':'咕','品':'品','桃':'桃','谷':'谷','伸':'伸','测':'測','长':'長','龙':'龍'})

# ---- v10: expressions by personality, meaning colours for numbers and signs, decorations, patterns, second props
XT = dict(nonbiri='sleepy', hayaoki='grin', genki='grin', kuishinbo='yum', teinei='calm', tereya='shy', amaenbo='wink', wasurenbo='surprise',
  koegaookii='grin', ojiyare='wink', makezugirai='angry', hoko='tear', monoshiri='smug', sewazuki='smile', majime='determined', chikaramochi='determined',
  ganbariya='determined', jigakirei='calm', kireizuki='smile', ashigahayai='grin', keisanhayai='star', yofukashi='sleepy')
XO = dict(paidon='star', mugendai='star', ruto='smug', hoshino='star', haati='shy', tsukimi='sleepy', donatsu='yum', tenbin='calm', megane='surprise', hanamaru='grin', nibun='wink',
  zerolin='calm', kyuu='surprise', hachibe='sleepy', santaro='sleepy', keshiko='sleepy', hikiko='tear', mainy='tear', kakeru='angry', warin='smile', batten='angry')
# numbers: a rainbow from 1 (red) to 9 (pink), 0 the colour of air; the signs: + warm red, − cool blue, × yellow, ÷ green, = lavender, % teal
DIGC = {0: (0xd6ecff, 0xa9c7f0), 1: (0xff8a80, 0xe0607a), 2: (0xffb36b, 0xff8f6b), 3: (0xffe08a, 0xffb04a), 4: (0x9fe0a0, 0x6fc08a), 5: (0x7fd3d0, 0x5aa8c8),
        6: (0x8fc4ff, 0x9a8aff), 7: (0x8f9cf0, 0x5b6abf), 8: (0xc7a8ff, 0x9a7ae0), 9: (0xff9fc8, 0xff6fa8)}
OPC = {'+': (0xff8f8f, 0xff6f9e), '-': (0x8fc4ff, 0x7a9ae0), 'x': (0xffe08a, 0xffb04a), '/': (0x9fe0b4, 0x6fcfaa), '=': (0xc7a8ff, 0x8f9cf0), '%': (0x7fd3d0, 0x5aa8c8)}
DECO = dict(shikaku=['gift'], kyubo=['panel'], tonga=['scarf'], tsutsu=['phone'], kanko=['label'], chokku=['dust'], kurippu=['scarf'],
  sunadoke=['sand'], maruko=['beach'], mochiko=['kinako'], hanbun=['half'], nori=['drip'], oruru=['bell'], sanpo=['backpack'], itsuki=['scarf'],
  saraara=['scarf'], okane=['bell'], hakari=['scarf'], monosashi=['scarf'], kezuri=['backpack'], pinko=['scarf'], zerolin=[], keshimaru=['bell'])
HATO = dict(piramo='straw')
PAT = ['dots', 'stitch', 'stars']
P2 = ['heart', 'clover', 'coin', 'star', 'cup', 'book']

roster=[]; seen=set(); used=set(); TR=list(TRAITS)
for line in R.strip().split('\n'):
  f=line.split('|'); (id_,r,b,o,cols,e,m,ears,earc,hat,prop,gl,ja,en,zh,title,like,trait)=f
  assert id_ not in seen, id_; seen.add(id_)
  k0=TR.index(trait)
  while (like,trait) in used: k0=(k0+1)%len(TR); trait=TR[k0]
  used.add((like,trait))
  c1,c2=cols.split(','); main=PAL[c1]; acc=PAL[c2]
  opts={}
  if o!='-':
    for kv in o.split(';'):
      k,v=kv.split('=',1); opts[k]=int(v) if (k=='n' and v.isdigit()) else v
  d=dict(id=id_, r=int(r), b=b, c=[main[0],main[1],acc[0],acc[1]], e=e, m=m)
  if opts: d['o']=opts
  if ears!='-': d['ears']=ears
  if earc!='-': d['ear']=PAL[earc][0]
  if hat!='-': d['hat']=hat
  if prop!='-': d['p']=prop
  if gl=='1': d['gl']=1
  names=[ja,en,zh,zh.translate(ZH_TW),ko(en),en,en,en,en,ru(en),en,en,hi(en),ar(en)]
  d['n']=dict(zip(['ja','en','zh','zh-TW','ko','es','fr','pt','de','ru','tr','id','hi','ar'],names))
  d['t']=title; d['like']=like; d['tr']=trait
  d['x']=XO.get(id_, XT.get(trait,'smile'))
  if b=='digit': c=DIGC[opts['n']]; d['c'][0],d['c'][1]=c
  if b=='op': c=OPC[opts['k']]; d['c'][0],d['c'][1]=c
  if b=='crest':
    c=DIGC[opts['n']] if 'n' in opts else OPC[opts['k']]; d['c'][2],d['c'][3]=c
  if id_ in DECO and DECO[id_]: d['deco']=DECO[id_]
  if id_ in HATO: d['hat']=HATO[id_]
  if d['r']>=2: d['pat']=PAT[len(roster)%3] if d['r']==2 else 'stars'; d['p2']=P2[len(roster)%len(P2)] if d.get('p')!=P2[len(roster)%len(P2)] else 'clover'
  assert title in TITLES and like in LIKES and trait in TRAITS, (id_, title, like, trait)
  roster.append(d)
from collections import Counter
print(len(roster), Counter(x['r'] for x in roster), Counter(x['b'] for x in roster).most_common(5))
pairs=Counter((x['like'],x['tr']) for x in roster); print('dup like/trait', [k for k,v in pairs.items() if v>1])
js='/* さんすうクロス — the characters (generated by tools/mathcross-roster.py; edit there). */\n(function () {\n'
js+='const L = '+json.dumps(roster,ensure_ascii=False)+';\n'
js+='const T = '+json.dumps(dict(titles=TITLES,likes=LIKES,traits=TRAITS,likeT=LIKE_T),ensure_ascii=False)+';\n'
js+="if (typeof module !== 'undefined') module.exports = L; else { window.SharedCharsRoster = window.MathCrossRoster = L; window.SharedCharsText = window.MathCrossRosterText = T; }\n})();\n"
open('shared/chars/roster.js','w').write(js)
for x in roster[:12]: print(x['id'], x['n']['ko'], x['n']['ru'], x['n']['hi'], x['n']['ar'])
