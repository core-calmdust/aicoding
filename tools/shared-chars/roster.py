# 共通キャラ図鑑の名簿（2026-12）。python3 tools/shared-chars/roster.py → shared/chars/roster.js
# 先頭101体はさんすうクロスのキャラ（roster_base.py の R、並びと id を変えない）。その後に新しいキャラ、最後にすぴーど数独の特別枠
# spd00〜spd36。名簿は追記だけ（並び＝セーブの番号）。名前の決まり：キャラらしい造語（「肩書き＋動物名」「〜モン」は使わない）。
import json, os, sys, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'roster_base.py'), encoding='utf-8').read())
LANGS = ['ja','en','zh','zh-TW','ko','es','fr','pt','de','ru','tr','id','hi','ar']

# ---- new words (14 languages) ----
TITLES.update({
 'sudoku':['数独のマス係','Sudoku square keeper','数独格子管理员','數獨格子管理員','스도쿠 칸 담당','Guardián de las casillas','Gardien des cases','Guardião das casas','Hüter der Sudoku-Felder','Хранитель клеток судоку','Sudoku karesi bekçisi','Penjaga kotak sudoku','सुडोकू खानों का रखवाला','حارس مربعات السودوكو'],
 'hitofude':['ひとふでの名人','One-stroke master','一笔画高手','一筆畫高手','한붓그리기 명인','Maestro del trazo único','As du trait unique','Mestre do traço único','Meister des Einzugs','Мастер одного росчерка','Tek çizgi ustası','Jago satu goresan','एक लकीर का उस्ताद','بطل الخط الواحد'],
 'ink':['インクの子','Child of ink','墨水的孩子','墨水的孩子','잉크의 아이','Hijo de la tinta','Enfant de l’encre','Filho da tinta','Tintenkind','Дитя чернил','Mürekkep çocuğu','Anak tinta','स्याही का बच्चा','ابن الحبر'],
 'seiza':['星座の案内人','Constellation guide','星座向导','星座嚮導','별자리 안내인','Guía de constelaciones','Guide des constellations','Guia das constelações','Sternbildführer','Проводник по созвездиям','Takımyıldız rehberi','Pemandu rasi bintang','तारामंडल गाइड','دليل الأبراج'],
 'game':['ゲーム盤の住人','Game-board dweller','棋盘居民','棋盤居民','게임판 주민','Habitante del tablero','Habitant du plateau','Morador do tabuleiro','Spielbrettbewohner','Житель игровой доски','Oyun tahtası sakini','Penghuni papan permainan','खेल-बोर्ड निवासी','ساكن رقعة اللعب'],
 'puzzle':['パズル職人','Puzzle maker','谜题工匠','謎題工匠','퍼즐 장인','Artesano de puzles','Artisan des puzzles','Artesão de quebra-cabeças','Rätselbauer','Мастер головоломок','Bulmaca ustası','Perajin teka-teki','पहेली कारीगर','صانع الألغاز'],
 'kyoushitsu':['教室の仲間','Classroom friend','教室伙伴','教室夥伴','교실 친구','Amigo de la clase','Ami de la classe','Amigo da sala de aula','Klassenzimmerfreund','Друг из класса','Sınıf arkadaşı','Teman sekelas','कक्षा का साथी','صديق الصف'],
 'speed':['すぴーどの風','Wind of speed','速度之风','速度之風','스피드의 바람','Viento veloz','Vent de vitesse','Vento da velocidade','Wind der Geschwindigkeit','Ветер скорости','Hız rüzgârı','Angin kecepatan','रफ़्तार की हवा','ريح السرعة'],
})
LIKES.update({
 'sudoku':['数独','sudoku','数独','數獨','스도쿠','los sudokus','les sudokus','o sudoku','Sudoku','судоку','sudoku','sudoku','सुडोकू','السودوكو'],
 'seiza':['星座さがし','finding constellations','找星座','找星座','별자리 찾기','buscar constelaciones','chercher les constellations','procurar constelações','Sternbilder suchen','искать созвездия','takımyıldız aramak','mencari rasi bintang','तारामंडल ढूँढना','البحث عن الأبراج'],
 'shuji':['習字','calligraphy','书法','書法','서예','la caligrafía','la calligraphie','a caligrafia','Kalligrafie','каллиграфию','hat sanatı','kaligrafi','सुलेख','فن الخط'],
 'meiro':['迷路','mazes','迷宫','迷宮','미로','los laberintos','les labyrinthes','os labirintos','Labyrinthe','лабиринты','labirentler','labirin','भूलभुलैया','المتاهات'],
 'boardgame':['ボードゲーム','board games','桌游','桌遊','보드게임','los juegos de mesa','les jeux de société','os jogos de tabuleiro','Brettspiele','настольные игры','masa oyunları','permainan papan','बोर्ड गेम','ألعاب الطاولة'],
 'origami':['折り紙','origami','折纸','摺紙','종이접기','la papiroflexia','l’origami','o origami','Origami','оригами','origami','origami','ओरिगामी','الأوريغامي'],
 'tegami':['手紙','letters','写信','寫信','편지','las cartas','les lettres','as cartas','Briefe','письма','mektuplar','surat-menyurat','चिट्ठियाँ','الرسائل'],
 'ame':['雨の音','the sound of rain','雨声','雨聲','빗소리','el sonido de la lluvia','le bruit de la pluie','o som da chuva','Regengeräusche','шум дождя','yağmur sesi','suara hujan','बारिश की आवाज़','صوت المطر'],
})
TRAITS.update({
 'kikubari':['気配り上手。','Always thoughtful.','很会照顾人。','很會照顧人。','배려를 잘한다.','Siempre atento.','Toujours attentionné.','Sempre atencioso.','Immer aufmerksam.','Всегда внимателен.','Hep düşünceli.','Selalu perhatian.','हमेशा ख़याल रखता है।','يهتم بالآخرين دائمًا.'],
 'kotsukotsu':['こつこつ型。','Slow and steady.','踏踏实实。','踏踏實實。','꾸준한 편.','Paso a paso.','Lent mais sûr.','Devagar e sempre.','Stetig und geduldig.','Медленно, но верно.','Yavaş ama emin.','Pelan tapi pasti.','धीरे-धीरे, पर लगातार।','بطيء لكنه ثابت.'],
 'odoroki':['おどろきやすい。','Easily startled.','容易受惊。','容易受驚。','잘 놀란다.','Se asusta fácilmente.','Sursaute pour un rien.','Assusta-se fácil.','Schnell erschrocken.','Легко пугается.','Çabuk irkilir.','Mudah kaget.','जल्दी चौंक जाता है।','يفزع بسهولة.'],
 'kuuso':['空想が大好き。','A daydreamer.','爱幻想。','愛幻想。','공상을 좋아한다.','Un soñador.','Un rêveur.','Um sonhador.','Ein Tagträumer.','Мечтатель.','Hayalperest.','Suka melamun.','ख़्यालों में खोया रहता है।','كثير الأحلام.'],
})
XT.update(kikubari='smile', kotsukotsu='determined', odoroki='surprise', kuuso='star')

# ---- romanised name → Chinese (by sound) and Traditional ----
ZHS = {'a':'阿','i':'伊','u':'乌','e':'艾','o':'奥','ka':'卡','ki':'奇','ku':'库','ke':'克','ko':'可','ga':'嘎','gi':'吉','gu':'古','ge':'格','go':'戈',
 'sa':'萨','shi':'希','si':'希','su':'苏','se':'塞','so':'索','za':'扎','ji':'吉','zi':'吉','zu':'祖','ze':'泽','zo':'佐','ta':'塔','chi':'琪','tsu':'兹','te':'特','to':'托',
 'da':'达','di':'迪','du':'杜','de':'德','do':'多','na':'娜','ni':'妮','nu':'努','ne':'内','no':'诺','ha':'哈','hi':'希','fu':'芙','he':'赫','ho':'霍','fa':'法','fe':'菲','fi':'菲','fo':'佛',
 'ba':'巴','bi':'比','bu':'布','be':'贝','bo':'波','pa':'帕','pi':'皮','pu':'普','pe':'佩','po':'波','ma':'玛','mi':'米','mu':'姆','me':'梅','mo':'莫',
 'ya':'雅','yu':'尤','yo':'约','ra':'拉','ri':'莉','ru':'露','re':'蕾','ro':'洛','wa':'娃','wo':'沃','we':'威','wi':'维','va':'娃','ve':'维','ti':'蒂','tu':'图',
 'sha':'莎','shu':'舒','sho':'肖','she':'谢','cha':'恰','chu':'楚','cho':'乔','che':'切','ja':'加','ju':'朱','jo':'乔','je':'杰','kyu':'丘','kyo':'乔','gyo':'焦','gyu':'久',
 'ryo':'辽','ryu':'流','hyu':'修','byu':'谬','myu':'缪','nyu':'纽','nyo':'妞','ka':'卡','N':'恩'}
ZHT = str.maketrans({'乌':'烏','萨':'薩','苏':'蘇','泽':'澤','兹':'茲','达':'達','诺':'諾','贝':'貝','奥':'奧','库':'庫','内':'內','玛':'瑪','约':'約','乔':'喬','辽':'遼','谬':'謬','缪':'繆','维':'維','图':'圖','杰':'傑','谢':'謝','纽':'紐','久':'久','焦':'焦','佛':'佛','杜':'杜','菲':'菲'})
def zh_of(en):
  out=''
  for c,v in syl(en):
    if c=='Q': continue
    if c=='N': out+='恩'; continue
    key=(c+v[:1]) if v else c
    out+=ZHS.get(key) or ZHS.get(v[:1],'') or ''
  return out[:5]

# ---- the new characters: body → [(ja, romanised, rarity?), …]; '|' separates options; titles / likes by theme ----
PALS = list(PAL)
def pals(*names): return list(names)
G = []   # (theme, body, opts, palette names, title, likes, [entries])
def grp(theme, body, title, likes, entries, opts=None, cols=None):
  G.append((theme, body, opts or {}, cols, title, likes, entries))
# sudoku
grp('sudoku','cell','sudoku',['sudoku','tosho','himitsu'],'マスコ:Masuko ペンマ:Penma コマメ:Komame ヒトマス:Hitomasu:SR カキコミ:Kakikomi ノートン:Noton',cols=['sky','lav','mint','cream','pink','lemon'])
grp('sudoku','block','sudoku',['sudoku','tsumiki'],'マスミ:Masumi:SR サンサン:Sansan ブロッコ:Burokko ココノマ:Kokonoma:SSR ナインボ:Nainbo',cols=['sky','mint','peach','lav','lemon'])
grp('sudoku','memo','sudoku',['sudoku','oekaki','tegami'],'フセン:Fusen ペタリ:Petari メモッチ:Memocchi ハリコ:Hariko:SR カミペタ:Kamipeta',cols=['lemon','pink','mint','sky','apri'])
grp('sudoku','region','puzzle',['sudoku','tsumiki'],'エリア:Eria ジグリン:Jigurin カコイ:Kakoi ナワバリ:Nawabari',cols=['lime','rose','teal','grape'])
grp('sudoku','cage','puzzle',['sudoku','himitsu'],'ケイジ:Keiji サムコ:Samuko ワクワク:Wakuwaku:SR カコミン:Kakomin',cols=['coral','navy','apri','mint'])
grp('sudoku','medal','sudoku',['kakekko','takara'],'メダリ:Medari ギンメ:Ginme キンメダ:Kinmeda:SSR ドウメ:Doume',cols=['lemon','snow','lemon','apri'])
grp('sudoku','trophy','sudoku',['takara','kakekko'],'トロフィン:Torofin:SR カップン:Kappun ショウリ:Shouri:UR',cols=['lemon','sky','lemon'])
grp('sudoku','calendar','sudoku',['hayaoki','tabi'],'カレンダ:Karenda ヒメクリ:Himekuri マイニチ:Mainichi:SR ツキヒ:Tsukihi',cols=['coral','sky','pink','lime'])
grp('sudoku','stamp','sudoku',['oekaki','tegami'],'ハンコロ:Hankoro スタンピ:Sutanpi オスタン:Osutan シルシ:Shirushi',cols=['red','berry','navy','coral'])
grp('puzzle','slider','puzzle',['tsumiki','meiro'],'スライ:Surai ジュウゴ:Juugo ズラシ:Zurashi:SR',cols=['peach','teal','lav'])
grp('puzzle','maze','puzzle',['meiro','tabi'],'メイロン:Meiron マヨイ:Mayoi ミチクネ:Michikune:SR',cols=['lime','sand','sky'])
grp('puzzle','jigsaw','puzzle',['tsumiki','himitsu'],'ピース:Piisu ハメコ:Hameko パズリ:Pazuri:SR ツナゲ:Tsunage',cols=['sky','pink','lemon','mint'])
grp('puzzle','tangram','puzzle',['origami','tsumiki'],'タングラ:Tangura ナナヘン:Nanahen カタチ:Katachi',cols=['coral','teal','grape'])
# one stroke, ink, the night sky
grp('hitofude','dot','hitofude',['oekaki','hoshizora'],'テンテン:Tenten ポチ:Pochi ドッティ:Dotti マルテン:Maruten ハジメテン:Hajimeten:SR',cols=['navy','pink','teal','lemon','coral'])
grp('hitofude','ink','ink',['shuji','oekaki','tegami'],'インクル:Inkuru ポタリ:Potari シズク:Shizuku アイイロ:Aiiro:SR ニジミ:Nijimi',cols=['navy','grape','teal','sky','berry'])
grp('hitofude','inkpot','ink',['shuji','tegami'],'ビンコ:Binko スミツボ:Sumitsubo ボトル:Botoru アイビン:Aibin:SR',cols=['navy','choco','teal','grape'])
grp('hitofude','nib','ink',['shuji','tegami'],'ペンサキ:Pensaki ニブ:Nibu カリグラ:Karigura:SR スラリ:Surari',cols=['lemon','navy','grape','snow'])
grp('hitofude','brush','ink',['shuji','oekaki'],'フデマル:Fudemaru ショドウ:Shodou:SR ハケット:Haketto スミエ:Sumie',cols=['choco','navy','apri','grape'])
grp('hitofude','quill','ink',['tegami','shuji'],'ハネペン:Hanepen フェザ:Feza:SR カキコ:Kakiko',cols=['snow','sky','rose'])
grp('hitofude','squiggle','hitofude',['oekaki','kakekko','meiro'],'クネリ:Kuneri ヒトフデ:Hitofude:SSR ニョロ:Nyoro スイスイ:Suisui ラクガ:Rakuga',cols=['mint','coral','lime','sky','lav'])
grp('hitofude','yarn','hitofude',['hirune','oekaki'],'ケイト:Keito マキマキ:Makimaki ポンケ:Ponke アミコ:Amiko:SR モフイト:Mofuito',cols=['rose','sky','lemon','mint','lav'])
grp('hitofude','spool','hitofude',['oekaki','tabi'],'イトマキ:Itomaki ボビン:Bobin ハリス:Harisu',cols=['coral','teal','pink'])
grp('hitofude','cushion','hitofude',['hirune','oekaki'],'ハリヤマ:Hariyama ピンクッシ:Pinkusshi チクチク:Chikuchiku',cols=['red','pink','mint'])
grp('seiza','constel','seiza',['seiza','hoshizora'],'セイザ:Seiza:SR ホシツナギ:Hoshitsunagi:SSR スバル:Subaru キラボシ:Kiraboshi ベガリ:Begari',cols=['navy','grape','lemon','sky','lav'])
grp('seiza','comet','seiza',['hoshizora','tabi'],'スイセイ:Suisei:SSR ナガレボシ:Nagareboshi コメット:Kometto',cols=['lemon','sky','pink'])
grp('seiza','planet','seiza',['hoshizora','himitsu'],'ワクセイ:Wakusei ワッカ:Wakka:SR リンリン:Rinrin ホシワ:Hoshiwa',cols=['apri','teal','lav','rose'])
grp('hitofude','envelope','hitofude',['tegami','tabi'],'テガミン:Tegamin フウトウ:Fuutou ポスティ:Posuti レタ:Reta',cols=['snow','pink','sky','apri'])
grp('hitofude','house','hitofude',['himitsu','picnic'],'オウチ:Ouchi ニコラ:Nikora:SR ヤネヤネ:Yaneyane イエル:Ieru',cols=['peach','sky','mint','rose'])
grp('hitofude','kite','hitofude',['kamihikouki','tabi'],'タコリ:Takori カゼノリ:Kazenori ソラタコ:Soratako',cols=['coral','lemon','teal'])
grp('hitofude','fish','hitofude',['ame','tabi'],'オヨギ:Oyogi ギョロ:Gyoro スイギョ:Suigyo:SR ウロコ:Uroko',cols=['sky','coral','teal','lemon'])
grp('hitofude','cloud','hitofude',['hirune','ame'],'クモモ:Kumomo フワリ:Fuwari モクモ:Mokumo アマグモ:Amagumo',cols=['snow','sky','lav','navy'])
grp('hitofude','drop','hitofude',['ame','shabon'],'ミズタマ:Mizutama ポツリ:Potsuri アメフリ:Amefuri ツユ:Tsuyu',cols=['sky','teal','lav','mint'])
grp('hitofude','lantern','hitofude',['hanabi','yuuyake'],'チョウチン:Chouchin トモシ:Tomoshi:SR アカリン:Akarin',cols=['red','apri','lemon'])
# maths: glyphs, numbers, measures
for ch,(ja,en,r) in {'?':('ハテナ','Hatena',''),'!':('ヒラメキ','Hirameki',''),'#':('イゲタ','Igeta',''),'&':('アンド','Ando',''),'@':('アット','Atto',''),'<':('ショウナリ','Shounari',''),'>':('ダイナリ','Dainari',''),
    'x':('エクシー','Ekushii','SR'),'y':('ワイワイ','Waiwai',''),'A':('エーコ','Eeko',''),'B':('ビーノ','Biino',''),'C':('シーラ','Shiira',''),'z':('ゼット','Zetto',''),'k':('ケイ','Kei',''),'Q':('ナゾ','Nazo','SR'),'$':('ドルン','Dorun','')}.items():
  grp('kigou','glyph','kigou',['himitsu','tosho','oshaberi'],f'{ja}:{en}'+(':'+r if r else ''),opts={'g':ch},cols=[PALS[(ord(ch)*7)%len(PALS)]])
for n,(ja,en,sh,ear) in enumerate([('ゼロッコ','Zerokko','bean','cat'),('イッチー','Icchii','ball','bunny'),('ニーナ','Niina','mochi','bear'),('サンゴ','Sango','bean','mouse'),('シロ','Shiro','ball','antenna'),('ゴーゴ','Googo','mochi','leaf'),('ロッキー','Rokkii','bean','horn'),('ナナミ','Nanami','ball','sprout'),('ハッチ','Hacchi','mochi','cat'),('クック','Kukku','ball','bunny')]):
  grp('kazu','crest','kazoe',['tsumiki','kakekko','okashi'],f'{ja}:{en}',opts={'n':n,'s':sh},cols=[['snow','red','peach','lemon','green','teal','sky','navy','grape','pink'][n]])
grp('kazu','tile','lucky',['tsumiki','takara'],'タイリ:Tairi ゴマス:Gomasu クッチ:Kucchi ジュウニ:Juuni レイタ:Reita',opts={'t':['1','5','9','12','0']},cols=['cream','sand','snow','cream','sand'])
grp('kazu','graph','tantei',['tosho','himitsu'],'グラフィ:Gurafi ボウボウ:Boubou ノビノビ:Nobinobi:SR タカタカ:Takataka',cols=['sky','mint','coral','lav'])
grp('kazu','pie','wari',['okashi','picnic'],'パイチャ:Paicha ワケワケ:Wakewake エンブン:Enbun ハンパイ:Hanpai',cols=['apri','pink','lemon','teal'])
grp('hakaru','compass','zukei',['oekaki','tosho'],'コンパ:Konpa マルカキ:Marukaki:SR クルリ:Kururi エガキ:Egaki',cols=['snow','sky','coral','lav'])
grp('hakaru','tape','hakaru',['tabi','tsumiki'],'メジャ:Meja マキジャク:Makijaku ハカリン:Hakarin',cols=['lemon','coral','teal'])
grp('hakaru','beaker','hakaru',['himitsu','ofuro'],'ビーカ:Biika ミズハカ:Mizuhaka ソソギ:Sosogi',cols=['sky','mint','pink'])
grp('hakaru','flask','hakaru',['himitsu','shabon'],'フラスコ:Furasuko ジッケン:Jikken:SR ブクブク:Bukubuku',cols=['lav','lime','rose'])
grp('hakaru','weight','hakaru',['tsumiki','kakekko'],'オモリ:Omori キログ:Kirogu ズッシ:Zusshi',cols=['navy','choco','grape'])
grp('jikan','timer','jikan',['okashi','hayaoki'],'タイマ:Taima ピピピ:Pipipi ユデタマ:Yudetama',cols=['lemon','pink','mint'])
grp('jikan','clock','jikan',['hayaoki','densha'],'チクタク:Chikutaku ハリハリ:Harihari ジコクン:Jikokun:SR',cols=['sky','apri','lav'])
grp('jikan','stopwatch','jikan',['kakekko','densha'],'ストップ:Sutoppu ハヤメ:Hayame ビョウヨミ:Byouyomi',cols=['coral','teal','lemon'])
grp('kazu','abacus','meijin',['tsumiki','himitsu'],'タマタマ:Tamatama パチパチ:Pachipachi:SR',cols=['choco','sand'])
grp('kazu','calc','meijin',['densha','himitsu'],'ケイサン:Keisan ボタンコ:Botanko',cols=['sky','pink'])
grp('hakaru','ruler','hakaru',['tsumiki','tabi'],'ナガサ:Nagasa スンポウ:Sunpou',cols=['mint','sky'])
grp('hakaru','triangle','zukei',['oekaki','origami'],'カクカク:Kakukaku チョッカク:Chokkaku',cols=['lav','lemon'])
grp('hakaru','protractor','zukei',['oekaki','tosho'],'ハンエン:Han\'en',cols=['coral'])
for k,(ja,en) in zip(['+','-','x','/','='],[('タシタシ','Tashitashi'),('マイナン','Mainan'),('カケルン','Kakerun'),('ワリワリ','Wariwari'),('イコリン','Ikorin')]):
  grp('kazu','op',{'+':'tashi','-':'hiki','x':'kake','/':'wari','=':'ikoru'}[k],['tsumiki','kakekko'],f'{ja}:{en}',opts={'k':k},cols=[{'+':'coral','-':'sky','x':'lemon','/':'mint','=':'lav'}[k]])
# shapes
grp('zukei','egg','zukei',['hirune','picnic'],'エッグ:Eggu ピヨタマ:Piyotama カラカラ:Karakara',cols=['cream','lemon','sand'])
grp('zukei','gem','zukei',['takara','hoshizora'],'ジュエル:Jueru:SR キラリ:Kirari:SSR ルビオ:Rubio ホウセキ:Houseki:UR',cols=['sky','pink','red','lav'])
grp('zukei','octagon','zukei',['tsumiki','densha'],'ハッカク:Hakkaku ヤツカド:Yatsukado ストッピ:Sutoppi',cols=['coral','teal','red'])
grp('zukei','pentagon','zukei',['tsumiki','kakekko'],'ゴカク:Gokaku ペンタ:Penta ホームン:Hoomun',cols=['lime','sky','apri'])
grp('zukei','capsule','zukei',['takara','himitsu'],'カプセ:Kapuse ガチャタ:Gachata:SR ツツミ:Tsutsumi',cols=['pink','sky','lemon'],opts=None)
grp('zukei','leaf','zukei',['nikkou','asagao'],'ハッパ:Happa ワカバ:Wakaba ミドリ:Midori コノハ:Konoha',cols=['green','lime','mint','apri'])
grp('zukei','flower','zukei',['asagao','picnic'],'ハナビラ:Hanabira:SR サクラン:Sakuran ポピ:Popi ツボミ:Tsubomi',cols=['pink','rose','coral','lav'])
grp('zukei','arrow','zukei',['kakekko','tabi'],'ヤジルシ:Yajirushi ススメ:Susume ミギッチ:Migicchi ビュン:Byun',cols=['coral','sky','lime','lemon'])
grp('zukei','ring','zukei',['takara','hanabi'],'ユビワ:Yubiwa:SR リングル:Ringuru ワワ:Wawa',cols=['lemon','snow','pink'])
for b,names,cols in [('heart','ハートン:Haaton ドキドキ:Dokidoki',['pink','red']),('star','ホシリン:Hoshirin ミツボシ:Mitsuboshi:SR',['lemon','sky']),('moon','ミカヅキ:Mikazuki ヨイヅキ:Yoizuki',['lemon','lav']),
    ('donut','ポンデ:Ponde リングー:Ringuu',['choco','pink']),('ball','タマリン:Tamarin マリモ:Marimo',['coral','green']),('cube','シカクン:Shikakun ハコハコ:Hakohako',['sky','apri']),
    ('pyramid','ピラミン:Piramin ツンツン:Tsuntsun',['sand','lav']),('cylinder','エントツ:Entotsu タイコ:Taiko',['coral','apri']),('hexagon','ハチノス:Hachinosu ロッカク:Rokkaku',['lemon','teal']),('cone','コーンタ:Koonta',['peach'])]:
  grp('zukei',b,'zukei' if b not in ('star','moon') else 'hoshi',['tsumiki','hoshizora','okashi'],names,cols=cols)
# the atlas's games
grp('game','pawn','game',['boardgame','himitsu'],'ポーン:Poon ヘイタ:Heita チェスコ:Chesuko コマッチ:Komacchi',cols=['snow','navy','choco','sand'])
grp('game','rook','game',['boardgame','himitsu'],'トリデ:Toride ジョウカ:Jouka:SR タワーン:Tawaan',cols=['snow','choco','lav'])
grp('game','shogi','game',['boardgame','shuji'],'フヒョウ:Fuhyou キンショウ:Kinshou:SR ギンコ:Ginko ケイマ:Keima',opts={'kj':['歩','金','銀','桂']},cols=['sand','lemon','snow','sand'])
grp('game','stone','game',['boardgame','hirune'],'ゴイシ:Goishi クロイシ:Kuroishi シロイシ:Shiroishi ハマ:Hama',cols=['navy','grape','snow','choco'])
grp('game','disk','game',['boardgame','kakekko'],'リバ:Riba ウラオモ:Uraomo ハサミン:Hasamin',cols=['snow','green','navy'])
grp('game','mahjong','game',['boardgame','oshaberi'],'パイパイ:Paipai ピンズ:Pinzu ハクチ:Hakuchi',cols=['green','teal','lime'])
grp('game','card','game',['boardgame','himitsu'],'カドリ:Kadori エースケ:Eesuke:SR ハートラ:Haatora ジョーカ:Jooka:SSR',opts={'cd':['K','A','Q','J'],'su':['♠','♥','♦','♣']},cols=['navy','red','pink','grape'])
grp('game','domino','game',['boardgame','tsumiki'],'ドミノン:Dominon ナラベ:Narabe パタン:Patan',cols=['navy','choco','teal'])
grp('game','meeple','game',['boardgame','tabi'],'ミープ:Miipu コマビト:Komabito ヒトガタ:Hitogata',cols=['apri','sky','green'])
grp('game','checker','game',['boardgame','tsumiki'],'チェッカ:Chekka カサネ:Kasane トビコ:Tobiko',cols=['red','navy','choco'])
grp('game','ludo','game',['boardgame','kakekko'],'ルド:Rudo スゴロ:Sugoro マスメ:Masume',cols=['red','sky','lemon'])
grp('game','bowl','game',['boardgame','okashi'],'マンカ:Manka タネマキ:Tanemaki ウツワ:Utsuwa',cols=['choco','sand','apri'])
grp('game','rosette','game',['boardgame','rekishi' if False else 'takara'],'ロゼッタ:Rozetta:SSR ウルル:Ururu ハナモヨウ:Hanamoyou',cols=['sky','navy','lemon'])
grp('game','dice','game',['boardgame','takara'],'ゾロメ:Zorome ピンゾロ:Pinzoro フルダイ:Furudai',cols=['snow','red','teal'])
grp('game','balloon','asobi',['hanabi','picnic'],'フウセン:Fuusen プカプカ:Pukapuka ポワン:Powan',cols=['red','sky','lemon'])
grp('game','gift','asobi',['takara','okashi'],'プレゼ:Purese リボン:Ribon:SR オクリ:Okuri',cols=['pink','sky','mint'])
grp('game','bell','asobi',['uta','hanabi'],'スズリン:Suzurin カランコ:Karanko チリン:Chirin',cols=['lemon','coral','teal'])
# school
grp('school','marker','kyoushitsu',['oekaki','tosho'],'マーカ:Maaka ペンコ:Penko フトペン:Futopen ラインコ:Rainko',cols=['coral','sky','lime','lav'])
grp('school','scissors','kyoushitsu',['origami','oekaki'],'チョキ:Choki チョッキン:Chokkin キルル:Kiruru',cols=['coral','teal','lemon'])
grp('school','case','fude',['oekaki','tosho'],'フデバコ:Fudebako ペンケ:Penke ジッパ:Jippa',cols=['sky','pink','choco'])
grp('school','folder','kyoushitsu',['tosho','tegami'],'ファイロ:Fairo トジコ:Tojiko クリアン:Kurian',cols=['lemon','sky','mint'])
grp('school','bookmark','kyoushitsu',['tosho','yuuyake'],'シオリ:Shiori ヨミサシ:Yomisashi ブクマ:Bukuma',cols=['rose','teal','grape'])
grp('school','lunch','kyoushitsu',['okashi','picnic'],'ベントン:Benton オカズ:Okazu ランチョ:Rancho',cols=['red','sky','choco'])
grp('school','globe','kyoushitsu',['tabi','himitsu'],'チキュウ:Chikyuu グロブ:Gurobu セカイ:Sekai:SSR',cols=['sky','teal','navy'])
grp('school','palette','kyoushitsu',['oekaki','yuuyake'],'パレッタ:Paretta イロドリ:Irodori:SR エノグ:Enogu',cols=['sand','cream','apri'])
for b,names,cols in [('notebook','ジユウチョウ:Jiyuuchou レンラク:Renraku',['lime','sky']),('book','ズカン:Zukan モノガタリ:Monogatari:SR',['teal','berry']),('pencil','シャーペ:Shaape イロエン:Iroen',['navy','pink']),
    ('eraser','ネリケシ:Nerikeshi カドケシ:Kadokeshi',['lav','mint']),('glue','ツツノリ:Tsutsunori',['sky']),('chalk','ハクボク:Hakuboku',['snow']),('bag','カバンコ:Kabanko',['navy']),('sharpener','ガリガリ:Garigari',['coral']),
    ('clip','パチリ:Pachiri',['teal']),('pin','ガビョウ:Gabyou',['lemon']),('crayon','グルグル:Guruguru',['grape']),('hourglass','サラサラ:Sarasara',['sky']),('magnifier','ルーペン:Ruupen',['lime']),('scale','ツリアイ:Tsuriai',['lav'])]:
  grp('school',b,'bunbougu' if b not in ('hourglass','magnifier','scale') else 'hakaru',['oekaki','tosho','okashi'],names,cols=cols)
# more (2026-12, to reach about 500 and the rarity mix of the old sudoku book)
EXTRA = """constel:オリボシ:Oriboshi:SR constel:ミナミ:Minami comet:キセキ:Kiseki:SR planet:ドセイ:Dosei gem:サファ:Safa:SR gem:エメラ:Emera:SSR
trophy:ハナカップ:Hanakappu:SSR medal:コガネ:Kogane:SR globe:ソラマル:Soramaru rosette:ウルワシ:Uruwashi:SR card:クイーナ:Kuiina:SR shogi:ヒシャコ:Hishako:SSR
stone:コウ:Kou block:ナンプレ:Nanpure:SR cell:コウホ:Kouho memo:メモメモ:Memomemo ink:スミレ:Sumire:SR inkpot:ルリ:Ruri:SSR nib:ガラスペ:Garasupe:SSR
quill:シロハネ:Shirohane lantern:ヨミヤ:Yomiya:SSR kite:ヤッコ:Yakko fish:ヒレヒレ:Hirehire:SR house:レンガ:Renga envelope:ラブレタ:Raburetta:SR yarn:モコモコ:Mokomoko
flower:ハナミ:Hanami:SSR leaf:モミジ:Momiji:SR balloon:ソラフネ:Sorafune:SR gift:サプライ:Sapurai:SSR bell:カネッチ:Kanecchi hourglass:トキノ:Tokino:SR
clock:トケイダイ:Tokeidai:SSR stopwatch:ラップン:Rappun calendar:コヨミ:Koyomi:SR stamp:ゴウカク:Goukaku:SR graph:グングン:Gungun pie:ホールケ:Hooruke:SR
compass:マワル:Mawaru beaker:アワアワ:Awaawa tile:ゴジュウ:Gojuu egg:オムレ:Omure capsule:キラカプ:Kirakapu:SSR donut:ミルクリン:Mirukurin dice:ロクメ:Rokume
pawn:ルーキ:Ruuki meeple:コマリン:Komarin checker:キングコ:Kinguko:SR mahjong:ツモツモ:Tsumotsumo maze:デグチ:Deguchi"""
XOPT = {'Kuiina': {'cd': 'Q', 'su': '♥'}, 'Hishako': {'kj': '飛'}, 'Gojuu': {'t': '50'}}
THEME_OF = {}
for (theme,b,opts,cols,title,likes,entries) in G: THEME_OF.setdefault(b,(title,likes))
for e in EXTRA.split():
  b,ja,en,*r = e.split(':')
  title,likes = THEME_OF[b]
  G.append(('extra',b,XOPT.get(en,{}),None,title,likes,f'{ja}:{en}'+(':'+r[0] if r else '')))
# すぴーど数独の特別枠（SP、ガチャに出ない）: spd00…spd36 — the course / achievement rewards of puzzle/sudoku/speed.js (SPI(n))
SPN = ('スピーディ:Supiidi ビュンタ:Byunta ハヤテ:Hayate シュンソク:Shunsoku イナズマ:Inazuma ロケッタ:Roketta ゴール:Gooru フラッグ:Furaggu ダッシュ:Dasshu ターボ:Taabo '
       'ジェット:Jetto ソニカ:Sonika ハヤコ:Hayako ビューン:Byuun シュッポ:Shuppo レーサ:Reesa スプリン:Supurin ブーン:Buun ヒュー:Hyuu クイック:Kuikku パッパ:Pappa '
       'セカセカ:Sekaseka イチビョウ:Ichibyou アサイチ:Asaichi ラップ:Rappu スパート:Supaato ゼンリョク:Zenryoku トップ:Toppu ビリビリ:Biribiri キラッシュ:Kirasshu '
       'モーレツ:Mooretsu カッソウ:Kassou マッハ:Mahha ハシリ:Hashiri スイッチ:Suicchi ピット:Pitto ミラクル:Mirakuru').split()
SPB = ['stopwatch','rocket','shoe','bolt','flag','goggles','wheel']

# ---- build ----
roster=[]; seen=set(); used=set(); TR=list(TRAITS)
def add(d, title, like, trait, likes=None):
  # a unique (like, trait) pair: the trait moves on first, then the like (within the theme's likes, then any)
  LK=list(LIKES); cands=[like]+[x for x in (likes or []) if x!=like]+[x for x in LK if x!=like and x not in (likes or [])]
  for lk in cands:
    k0=TR.index(trait)
    for j in range(len(TR)):
      tr=TR[(k0+j)%len(TR)]
      if (lk,tr) not in used:
        used.add((lk,tr)); d['t']=title; d['like']=lk; d['tr']=tr; return tr
  raise Exception('no pair left')
# 1) the first 101 (さんすうクロス v10), unchanged
for line in R.strip().split('\n'):
  f=line.split('|'); (id_,r,b,o,cols,e,m,ears,earc,hat,prop,gl,ja,en,zh,title,like,trait)=f
  assert id_ not in seen, id_; seen.add(id_)
  c1,c2=cols.split(','); main=PAL[c1]; acc=PAL[c2]
  opts={}
  if o!='-':
    for kv in o.split(';'):
      k,v=kv.split('=',1); opts[k]=int(v) if (k=='n' and v.isdigit()) else v
  d=dict(id=id_, r=int(r), b=b, c=[main[0],main[1],acc[0],acc[1]])
  if opts: d['o']=opts
  if ears!='-': d['ears']=ears
  if earc!='-': d['ear']=PAL[earc][0]
  if hat!='-': d['hat']=hat
  if prop!='-': d['p']=prop
  names=[ja,en,zh,zh.translate(ZH_TW),ko(en),en,en,en,en,ru(en),en,en,hi(en),ar(en)]
  d['n']=dict(zip(LANGS,names))
  trait=add(d,title,like,trait)
  d['x']=XO.get(id_, XT.get(trait,'smile'))
  if b=='digit': c=DIGC[opts['n']]; d['c'][0],d['c'][1]=c
  if b=='op': c=OPC[opts['k']]; d['c'][0],d['c'][1]=c
  if b=='crest':
    c=DIGC[opts['n']] if 'n' in opts else OPC[opts['k']]; d['c'][2],d['c'][3]=c
  if id_ in DECO and DECO[id_]: d['deco']=DECO[id_]
  if id_ in HATO: d['hat']=HATO[id_]
  if d['r']>=2: d['pat']=PAT[len(roster)%3] if d['r']==2 else 'stars'; d['p2']=P2[len(roster)%len(P2)] if d.get('p')!=P2[len(roster)%len(P2)] else 'clover'
  roster.append(d)
# 2) the new ones
EARS=['cat','bunny','bear','mouse','antenna','leaf','horn','sprout','tuft']
HATS=['cap','beret','bow','flower','straw','beanie','headband','mortarboard','party']
PROPS=['star','heart','clover','flag','pencil','balloon','coin','book','magnifier','cup','ink','dice','note','leaf']
RN={'N':0,'R':1,'SR':2,'SSR':3,'UR':4,'SP':5}
hsh=lambda s: int(hashlib.md5(s.encode()).hexdigest()[:8],16)
body_n={}
for (theme,b,opts,cols,title,likes,entries) in G:
  for k,ent in enumerate(entries.split()):
    p=ent.split(':'); ja,en=p[0],p[1]; rk=p[2] if len(p)>2 else ('R' if (len(roster)+k)%3==2 else 'N')
    id_=en.lower().replace("'",'').replace('-','')
    while id_ in seen: id_+='x'
    seen.add(id_)
    i=body_n.get(b,0); body_n[b]=i+1
    pal=(cols[k] if cols and k<len(cols) else cols[-1] if cols else PALS[hsh(id_)%len(PALS)])
    acc=PALS[(hsh(id_+'a')%len(PALS))]
    if acc==pal: acc=PALS[(PALS.index(pal)+5)%len(PALS)]
    d=dict(id=id_, r=RN[rk], b=b, c=[PAL[pal][0],PAL[pal][1],PAL[acc][0],PAL[acc][1]])
    o={}
    for kk,v in opts.items(): o[kk]=v[k] if isinstance(v,list) else v
    if o: d['o']=o
    # the same body again: ears / a hat / a prop make it someone new (never a mere recolour)
    if i%3==1: d['ears']=EARS[hsh(id_)%len(EARS)]
    if i%3==2: d['hat']=HATS[hsh(id_)%len(HATS)]
    if i>=3 and i%2==1: d['p']=PROPS[hsh(id_+'p')%len(PROPS)]
    if d['r']==1 and 'hat' not in d and 'p' not in d: d['p']=PROPS[hsh(id_+'q')%len(PROPS)]
    names=[ja,en,zh_of(en),zh_of(en).translate(ZHT),ko(en),en,en,en,en,ru(en),en,en,hi(en),ar(en)]
    d['n']=dict(zip(LANGS,names))
    trait=add(d,title,likes[hsh(id_)%len(likes)],TR[hsh(id_+'t')%len(TR)],likes)
    d['x']=XT.get(trait,'smile')
    if d['r']>=2: d['pat']=PAT[len(roster)%3] if d['r']==2 else 'stars'; d['p2']=P2[len(roster)%len(P2)]
    if d['r']==2 and 'p' not in d: d['p']=PROPS[hsh(id_+'s')%len(PROPS)]
    roster.append(d)
# 3) すぴーど数獨の特別枠
for n,ent in enumerate(SPN):
  ja,en=ent.split(':'); id_='spd%02d'%n; seen.add(id_)
  SPB2=['stopwatch','rocket','shoe','bolt','flag','goggles','wheel','arrow','comet','kite','cloud','medal','trophy','timer','balloon','star','drop','fish','squiggle','kid','planet','capsule','ludo','dice','hourglass','dot','constel','envelope','leaf','heart','tile','glyph','op','egg','pawn','bell','gift']
  b=SPB2[n]
  pal=['apri','coral','lemon','peach','red','sky','teal'][n%7]
  d=dict(id=id_, r=5, b=b, c=[PAL[pal][0],PAL[pal][1],PAL['lemon'][0],PAL['lemon'][1]])
  if b=='kid': d['o']={'s':['ball','bean','mochi'][n%3]}
  if b=='tile': d['o']={'t':'1st'}
  if b=='glyph': d['o']={'g':'!'}
  if b=='op': d['o']={'k':'+'}
  if n%3==1: d['ears']=EARS[n%len(EARS)]
  if n%3==2: d['hat']=['goggle','headband','cap'][n%3]
  d['p']=['bolt','flag','star'][n%3]
  names=[ja,en,zh_of(en),zh_of(en).translate(ZHT),ko(en),en,en,en,en,ru(en),en,en,hi(en),ar(en)]
  d['n']=dict(zip(LANGS,names))
  trait=add(d,'speed',['kakekko','densha','tabi'][n%3],TR[hsh(id_)%len(TR)])
  d['x']=XT.get(trait,'smile')
  roster.append(d)
# ---- 描き分け（tools/shared-chars/similar.js で似ていた組の片方を変える） ----
FIX = dict(reta=dict(pal='lav',hat='bow'), keisan=dict(ears='antenna',pal='lemon'), guruguru=dict(ears='horn',pal='teal'), penko=dict(ears='bunny'), kirogu=dict(pal='red'), ringuu=dict(pal='sand'), hitomasu=dict(pal='sky'), ginme=dict(pal='lav'), surari=dict(pal='teal'), hanepen=dict(pal='rose'),
  tegamin=dict(pal='apri'), kumomo=dict(pal='pink'), ando=dict(pal='coral'), konpa=dict(pal='mint'), eggu=dict(pal='lemon'), ringuru=dict(pal='sky'), irodori=dict(pal='apri'),
  kiseki=dict(pal='pink'), dosei=dict(pal='sand'), hanami=dict(pal='pink'), tsumotsumo=dict(pal='mint'), zerokko=dict(pal='sky'), gyoro=dict(ears=None), kakerun=dict(ears='bunny',pal='apri'), rappun=dict(hat='goggle',pal='lav'), shikakun=dict(ears='bear',pal='pink'),
  tsutsunori=dict(hat='beret',pal='lemon'), komarin=dict(hat='party',pal='pink'), wariwari=dict(ears='leaf',pal='teal'), emera=dict(pal='green'), shaape=dict(hat='cap'),
  gabyou=dict(ears='antenna',pal='sky'), yakko=dict(pal='red',hat='headband'), garigari=dict(ears='mouse',pal='sky'), doume=dict(pal='choco'),
  zorome=dict(ears='cat'), haketto=dict(hat='straw'), hoshiwa=dict(ears='antenna',pal='lime'), pachiri=dict(hat='bow'), aibin=dict(hat='flower'), patan=dict(ears='bear'),
  kakukaku=dict(hat='beanie'), suisui=dict(hat='cap'), koonta=dict(ears='sprout'), takataka=dict(pal='apri'))
# ---- 新しい体の形への置き換え（2026-12-02、体の形を170種以上に。id と並びはそのまま、名前は体に合わせて変えたものもある） ----
REBODY = dict(maruten=('button',None,None), dotti=('thimble','ユビヌキ','Yubinuki'), pochi=('bulb','ピカリ','Pikari'), kamipeta=('paperplane','カミヒコ','Kamihiko'),
  memomemo=('crane','ツルリ','Tsururi'), kakikomi=('speech','フキダシ','Fukidashi'), noton=('ticket','キップン','Kippun'), kouho=('tag','タグリ','Taguri'),
  shirushi=('key','カギッコ','Kagikko'), sutanpi=('padlock','ジョーマエ','Joomae'), tsukihi=('sun','ポカポカ','Pokapoka'), nijimi=('rainbow','ニジイロ','Nijiiro'),
  yaneyane=('tent','テントン','Tenton'), tsuyu=('umbrella','カサリ','Kasari'), amefuri=('snowflake','ユキノ','Yukino'), uroko=('shell','カイガラ','Kaigara'),
  gyoro=('boat','フネッコ','Funekko'), ieru=('train','ガタゴト','Gatagoto'), mokumo=('ufo','ユーフォ','Yuufo'), ringuu=('cookie','サクサク','Sakusaku'),
  mirukurin=('macaron',None,None), ponke=('mitten','ミトン','Miton'), mokomoko=('sock',None,None), karakara=('onigiri','オムスビ','Omusubi'),
  omure=('pudding','プルン','Purun'), piyotama=('cupcake','カップケ','Kappuke'), popi=('cactus','サボテ','Sabote'), tsubomi=('pot',None,None),
  wakaba=('acorn','コロドン','Korodon'), midori=('mushroom','キノコロ','Kinokoro'), tamarin=('cherry','チェリン','Cherin'), marimo=('snowman','ユキダル','Yukidaru'),
  pukapuka=('pinwheel','カザグル','Kazaguru'), karanko=('musicnote','オンプ','Onpu'), okuri=('candy','アメダマ','Amedama'), hakohako=('mug','マグリ','Maguri'),
  shikakun=('battery','ジュウデン','Juuden'), tsuntsun=('crownb','オウカン','Ookan'), tawaan=('shield','タテマル','Tatemaru'), komabito=('bucket','バケツン','Baketsun'),
  kirogu=('apple','リンゴロ','Ringoro'), zusshi=('magnet','ピタット','Pitatto'))
for d in roster:
  rb=REBODY.get(d['id'])
  if not rb: continue
  d['b']=rb[0]; d.pop('o',None)
  if rb[1]:
    en=rb[2]; d['n']=dict(zip(LANGS,[rb[1],en,zh_of(en),zh_of(en).translate(ZHT),ko(en),en,en,en,en,ru(en),en,en,hi(en),ar(en)]))
for d in roster:
  f=FIX.get(d['id'])
  if not f: continue
  for k in ('ears','hat'):
    if k in f:
      if f[k] is None: d.pop(k, None)
      else: d[k]=f[k]
  if 'pal' in f: d['c'][0],d['c'][1]=PAL[f['pal']]
# ---- 図鑑の番号 k（表示の順）：体ごとに1体ずつ順に取って並べ、同じ体が続かないようにする（セーブの番号＝並びは変えない） ----
from collections import OrderedDict
q=OrderedDict()
for i,d in enumerate(roster):
  if d['r']==5: continue
  q.setdefault(d['b'],[]).append(i)
order=[]
while any(q.values()):
  for b in list(q):
    if q[b]: order.append(q[b].pop(0))
order+=[i for i,d in enumerate(roster) if d['r']==5]
for k,i in enumerate(order): roster[i]['k']=k+1
# ---- checks and output ----
from collections import Counter
ja=Counter(x['n']['ja'] for x in roster); en=Counter(x['n']['en'].lower() for x in roster)
dupj=[k for k,v in ja.items() if v>1]; dupe=[k for k,v in en.items() if v>1]
assert not dupj and not dupe, (dupj, dupe)
bad=[x['n']['ja'] for x in roster if x['n']['ja'].endswith('モン')]
assert not bad, bad
for x in roster: assert x['t'] in TITLES and x['like'] in LIKES and x['tr'] in TRAITS, x['id']
pairs=Counter((x['like'],x['tr']) for x in roster); assert max(pairs.values())==1
rc=Counter(['N','R','SR','SSR','UR','SP'][x['r']] for x in roster)
print(len(roster), dict(rc), 'bodies', len(set(x['b'] for x in roster)))
js='/* 共通キャラ図鑑の名簿（tools/shared-chars/roster.py で生成。編集は向こうで）。追記だけ：並び＝セーブの番号。 */\n(function () {\n'
js+='const L = '+json.dumps(roster,ensure_ascii=False,separators=(',',':'))+';\n'
js+='const T = '+json.dumps(dict(titles=TITLES,likes=LIKES,traits=TRAITS,likeT=LIKE_T),ensure_ascii=False,separators=(',',':'))+';\n'
js+="if (typeof module !== 'undefined') module.exports = L; else { window.SharedCharsRoster = window.MathCrossRoster = L; window.SharedCharsText = window.MathCrossRosterText = T; }\n})();\n"
open(os.path.join(HERE,'..','..','shared','chars','roster.js'),'w',encoding='utf-8').write(js)
