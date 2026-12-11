/* World Board Game Atlas — 博物館の「読み物」 (stories room, 2026-11-24).
   Short illustrated stories about how games were found, lost, read and changed; each ends with a three-question quiz, and a quiz
   answered without a miss stamps the visitor's card (localStorage 'atlas-museum-stamps'). Pictures are the museum's own: the
   collection's photographs (images/atlas/ex) and the paintings room's (images/atlas/paint); tapping one opens the piece.
   Texts: museum/read-i18n.js (MUSEUM_READ_T[lang]: ui, and per story: title, lead, s[] (one per section), quiz[[q, right, wrong, wrong, wrong]]).
   Facts and sources: claude/museum-spec.md (読み物).
   AtlasRead.render(box, ctx); ctx.open(game), ctx.goEx(exhibit), ctx.goRoom(room). */
(function () {
  'use strict';
  const V = 1, KEY = 'atlas-museum-stamps';
  // cover: the picture at the head of the story (and on its card and stamp); sec: a picture beside each paragraph after it
  // (ex: a piece of the collection / paint: a work of the paintings room / null: none). Tapping a picture opens the piece.
  const STORIES = [
    { id: 'ur', region: 'mea', color: '#2f5f9e', cover: { ex: 'ur' }, mins: 3, figs: { m0: { ex: 'ur' }, m1: [{ svg: 'urBoard' }, { svg: 'tetraOdds' }] }, refs: ['British Museum, “The Royal Game of Ur” (ME 120834) and tablet BM 33333B', 'I. L. Finkel, “On the Rules for the Royal Game of Ur”, in Ancient Board Games in Perspective (British Museum Press, 2007)', 'C. L. Woolley, Ur Excavations II: The Royal Cemetery (1934)'], sec: [null, null, null, null, null], links: [{ g: 'ur' }, { ex: 'ur' }] },
    { id: 'liubo', region: 'asia', color: '#8a3a26', cover: { paint: 'liubo' }, mins: 3, sec: [null, null, { pic: 'tlvmirror' }, null, null], figs: { m0: { svg: 'tlv' }, m1: { paint: 'liubo' }, m2: { ex: 'liubo' } }, refs: ['『楚辞』「招魂」 (Chu Ci, “Zhao Hun”)', '連雲港市博物館ほか編『尹湾漢墓簡牘』（中華書局, 1997）', 'Hunan Museum, the liubo set from Mawangdui tomb 3', 'Zhu Fenghan on liubo and the Haihun slips (Archaeology, archaeology.org)'], links: [{ ex: 'liubo' }, { paint: 'liubo' }] },
    { id: 'zeno', region: 'europe', color: '#5b4a2e', cover: { ex: 'pyrgus' }, mins: 3, sec: [{ paint: 'hydria' }, { paint: 'pvl' }, null, null, null], figs: { m0: { svg: 'tabula' }, m1: { ex: 'pyrgus' } }, refs: ['Agathias, epigram in the Greek Anthology 9.482', 'L. Becq de Fouquières, Les jeux des anciens (1869)', 'R. G. Austin, “Zeno’s Game of τάβλη”, Journal of Hellenic Studies 54 (1934)', 'Suetonius, Life of Claudius 33', 'LVR-LandesMuseum Bonn, the Vettweiß-Froitzheim dice tower'], links: [{ g: 'backgammon' }, { ex: 'pyrgus' }, { room: 'chance' }] },
    { id: 'sugoroku', region: 'asia', color: '#7a2e3a', cover: { ex: 'sugoroku' }, mins: 3, sec: [null, null, null, null, { paint: 'kiyohiro' }], figs: { m0: { ex: 'sugoroku' }, m1: { svg: 'bansugo' }, m2: { paint: 'sugoroku' } }, refs: ['『日本書紀』持統天皇三年十二月条', '養老律令「僧尼令」', '『平家物語』巻一「願立」', '宮内庁正倉院事務所「木画紫檀双六局」', '増川宏一『盤上遊戯』（ものと人間の文化史, 法政大学出版局, 1978）'], links: [{ ex: 'sugoroku' }, { paint: 'sugoroku' }, { g: 'backgammon' }] },
    { id: 'queen', region: 'europe', color: '#2a3a52', cover: { paint: 'shahnama' }, mins: 3, sec: [null, { ex: 'nishapur' }, { paint: 'mirror' }, null, null], figs: { m0: { svg: 'queenMoves' }, m1: { paint: 'liberale' }, m2: { ex: 'lewis' } }, refs: ['Francesc de Castellví, Narcís Vinyoles, Bernat Fenollar, Scachs d’amor (c. 1475)', 'Luis Ramírez de Lucena, Repetición de amores y arte de ajedrez (1497)', 'Pedro Damiano, Questo libro e da imparare giocare a scachi (1512)', 'H. J. R. Murray, A History of Chess (1913)', 'Marilyn Yalom, Birth of the Chess Queen (2004)'], links: [{ g: 'chess' }, { ex: 'lewis' }, { ex: 'nishapur' }, { paint: 'liberale' }] },
    // (2026-11-24: four more)
    { id: 'senet', region: 'mea', color: '#7a5a1e', cover: { ex: 'senet' }, mins: 3, sec: [null, null, { paint: 'nefertari' }, null, null], figs: { m0: { svg: 'senet' }, m2: { ex: 'senet' } }, refs: ['The Metropolitan Museum of Art, “Ancient Egyptian board games” (Heilbrunn Timeline)', 'P. A. Piccione, “In Search of the Meaning of Senet”, Archaeology 33 (1980)', 'T. Kendall, Passing Through the Netherworld: The Meaning and Play of Senet (1978)', 'Griffith Institute, Tutankhamun: Anatomy of an Excavation (Carter objects 345, 393, 580, 585)'], links: [{ g: 'senet' }, { ex: 'senet' }, { paint: 'nefertari' }] },
    { id: 'lewis', region: 'europe', color: '#3e4a5c', cover: { ex: 'lewis' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: [{ ex: 'lewis' }, { svg: 'lewisCount' }] }, refs: ['British Museum, “The Lewis Chessmen” (1831,1101.78–159)', 'National Museums Scotland, the Lewis chessmen', 'J. Robinson, The Lewis Chessmen (British Museum Press, 2004)', 'D. H. Caldwell, M. A. Hall, C. M. Wilkinson, “The Lewis Hoard of Gaming Pieces”, Medieval Archaeology 53 (2009)', 'Sotheby’s, 2 July 2019, lot: a Lewis chessman warder'], links: [{ ex: 'lewis' }, { g: 'chess' }, { room: 'paint' }] },
    { id: 'tafl', region: 'europe', color: '#2f4f3a', cover: { ex: 'ballinderry' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'brandubh' }, m1: { svg: 'tablut' }, m2: { ex: 'lewis' } }, refs: ['Carl Linnaeus, Iter Lapponicum (1732)', 'J. E. Smith (tr.), Lachesis Lapponica, or a Tour in Lapland (1811)', 'H. J. R. Murray, A History of Chess (1913)', 'H. O’N. Hencken, “Ballinderry Crannog No. 1”, Proceedings of the Royal Irish Academy 43 C (1936)', 'Corpus Christi College, Oxford, MS 122 (Alea Evangelii)', 'National Museum of Ireland, the Ballinderry gaming board'], links: [{ g: 'tafl' }, { ex: 'ballinderry' }] },
    { id: 'goose', region: 'europe', color: '#5a6e2a', cover: { ex: 'goose' }, mins: 3, sec: [null, null, { paint: 'posada' }, { paint: 'leifeng' }, null], figs: { m0: { svg: 'gooseSpiral' }, m1: { svg: 'gooseNine' } }, refs: ['Stationers’ Register, London, 1597 (entry by John Wolfe)', 'H. J. R. Murray, A History of Board-Games Other Than Chess (1952)', 'David Parlett, The Oxford History of Board Games (1999)', 'Adrian Seville, The Cultural Legacy of the Royal Game of the Goose (Amsterdam University Press, 2019)', 'The Metropolitan Museum of Art, double-sided game board (the Game of the Goose and chess)'], links: [{ ex: 'goose' }, { room: 'chance' }, { g: 'backgammon' }] },
    { id: 'shogi', region: 'asia', color: '#6b4a24', cover: { ex: 'kofukuji' }, mins: 3, sec: [null, null, { paint: 'umaya' }, null, null], figs: { m0: { svg: 'shogiPieces' }, m1: { svg: 'shogiSizes' }, m2: { paint: 'shogi' } }, refs: ['『二中歴』（鎌倉時代初め / early Kamakura period）', 'Nara Prefectural Kashihara Archaeological Institute, excavation of the former Kōfukuji precinct (1993)', '増川宏一『将棋』（ものと人間の文化史, 法政大学出版局, 1977） / Masukawa Kōichi, Shōgi', '伊藤看寿『将棋図巧』(1755) / Itō Kanju, Shōgi Zukō', 'H. J. R. Murray, A History of Chess (1913)', 'The Metropolitan Museum of Art, Suzuki Harunobu, JP2773'], links: [{ g: 'shogi' }, { ex: 'kofukuji' }, { paint: 'shogi' }] },
    { id: 'pachisi', region: 'asia', color: '#a0482a', cover: { paint: 'chaupar' }, mins: 3, sec: [{ paint: 'kangra' }, { pic: 'kota' }, { paint: 'tutinama' }, null, null], figs: { m0: { svg: 'pachisiBoard' }, m1: { svg: 'cowrieOdds' } }, refs: ['Stewart Culin, Chess and Playing-Cards (1898)', 'H. J. R. Murray, A History of Board-Games Other Than Chess (1952)', 'R. C. Bell, Board and Table Games from Many Civilizations (1960)', 'Irving Finkel, “Round and Round the Houses: The Game of Pachisi”, in Asian Games: The Art of Contest (2004)', 'The Metropolitan Museum of Art, Shiva and Parvati Playing Chaupar (1694–95), 57.185.2'], links: [{ g: 'ludo' }, { paint: 'chaupar' }, { room: 'chance' }] },
    { id: 'go', region: 'asia', color: '#33404a', cover: { ex: 'shosoin' }, mins: 3, sec: [{ paint: 'shoei' }, { paint: 'jintile' }, { paint: 'imari' }, null, { pic: 'kotoboard' }], figs: { m0: { svg: 'goLiberty' }, m1: { svg: 'goGrid' }, m2: { paint: 'weiqi' } }, refs: ['『孟子』告子上 / Mencius, Gaozi I', '宮内庁正倉院事務所「木画紫檀棊局」 / Shōsōin, go board of sandalwood with marquetry', 'Peter Shotwell, Go! More Than a Game (2003)', '川端康成『名人』(1954) / Kawabata Yasunari, The Master of Go', 'D. Silver et al., “Mastering the game of Go with deep neural networks and tree search”, Nature 529 (2016)', 'J. Tromp, “The number of legal Go positions” (2016)', 'The Metropolitan Museum of Art, carved lacquer dish with immortals playing weiqi (Xuande period)'], links: [{ g: 'go' }, { ex: 'shosoin' }, { ex: 'sugoroku' }] },
    { id: 'draughts', region: 'europe', color: '#7a2a2a', cover: { g: 'checkers', s: 'draughts' }, mins: 3, sec: [null, null, null, { pic: 'gametable' }, { paint: 'vuillard' }], figs: { m0: { svg: 'alquerqueBoard' }, m1: { svg: 'draughtsJump' } }, refs: ['Alfonso X, Libro de los juegos (1283)', 'Antonio de Torquemada, El ingenio, o juego de marro, de punta o damas (1547)', 'H. J. R. Murray, A History of Board-Games Other Than Chess (1952)', 'Arie van der Stoep, A History of Draughts (1984)', 'Jonathan Schaeffer, One Jump Ahead: Challenging Human Supremacy in Checkers (1997)', 'J. Schaeffer et al., “Checkers Is Solved”, Science 317 (2007)'], links: [{ g: 'checkers' }, { g: 'alquerque' }, { paint: 'shahnama' }] },
    { id: 'reversi', region: 'europe', color: '#23603e', cover: { g: 'reversi', s: 'reversi' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'reversiFlip' }, m1: { svg: 'reversiStart' } }, refs: ['David Parlett, The Oxford History of Board Games (1999)', 'Michael Buro, “The Othello Match of the Year: Takeshi Murakami vs. Logistello”, ICCA Journal 20 (1997)', 'World championship results (1977–)', 'Hiroki Takizawa, “Othello is Solved”, arXiv (2023)'], links: [{ g: 'reversi' }] },
    { id: 'mancala', region: 'mea', color: '#8a6a2a', cover: { g: 'mancala', s: 'mancala' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'sowing' }, m1: { svg: 'mancalaRows' } }, refs: ['Thomas Hyde, De Ludis Orientalibus (1694)', 'Edward William Lane, An Account of the Manners and Customs of the Modern Egyptians (1836)', 'Alex de Voogt, Mancala Board Games (British Museum Press, 1997)', 'Laurence Russ, The Complete Mancala Games Book (2000)', 'G. Irving, H. H. L. M. Donkers, J. W. H. M. Uiterwijk, “Solving Kalah”, ICGA Journal 23 (2000)'], links: [{ g: 'mancala' }, { room: 'map' }] },
    { id: 'morris', region: 'europe', color: '#5a4632', cover: { g: 'morris', s: 'morris' }, mins: 3, sec: [null, null, null, { paint: 'morris' }, null], figs: { m0: { svg: 'morrisBoard' }, m1: { svg: 'morrisFamily' } }, refs: ['Alfonso X, Libro de los juegos (1283)', 'William Shakespeare, A Midsummer Night’s Dream, Act II, Scene 1', 'Emanuel Lasker, Brettspiele der Völker (1931)', 'R. C. Bell, Board and Table Games from Many Civilizations (1960)', 'Friedrich Berger, “From circle and square to the image of the world: a possible interpretation for some petroglyphs of merels boards”, Rock Art Research 21 (2004)', 'Ralph Gasser, “Solving Nine Men’s Morris”, in Games of No Chance (1996)'], links: [{ g: 'morris' }, { room: 'map' }] },
    { id: 'patolli', region: 'americas', color: '#8a3a2a', cover: { g: 'patolli', s: 'patolli' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'patolliBoard' }, m1: { svg: 'beanOdds' }, m2: { paint: 'chaupar' } }, refs: ['Diego Durán, Historia de las Indias de Nueva España e islas de la tierra firme (c. 1581)', 'Bernardino de Sahagún, Florentine Codex, Book 8 (c. 1577)', 'Codex Magliabechiano (16th century)', 'E. B. Tylor, “On the Game of Patolli in Ancient Mexico, and its Probably Asiatic Origin”, Journal of the Anthropological Institute 8 (1879)', 'Stewart Culin, Chess and Playing-Cards (1898)'], links: [{ g: 'patolli' }, { g: 'ludo' }, { paint: 'chaupar' }] },
    { id: 'xiangqi', region: 'asia', color: '#8a1e1e', cover: { g: 'xiangqi', s: 'xiangqi' }, mins: 3, sec: [null, null, null, { paint: 'ingram' }, null], figs: { m0: { svg: 'xiangqiBoard' }, m1: { svg: 'cannonJump' } }, refs: ['牛僧孺『玄怪錄』（9世紀） / Niu Sengru, Xuanguai lu (9th c.)', '『適情雅趣』(1570) / Shiqing yaqu', '朱晉楨『橘中秘』(1632) / Zhu Jinzhen, Juzhong mi', 'H. J. R. Murray, A History of Chess (1913)', 'H. T. Lau, Chinese Chess (1985)', 'David H. Li, The Genealogy of Chess (1998)'], links: [{ g: 'xiangqi' }, { g: 'janggi' }, { g: 'chess' }] },
    { id: 'backgammon', region: 'mea', color: '#5c2f1f', cover: { g: 'backgammon', s: 'backgammon' }, mins: 3, sec: [null, { paint: 'shahnama' }, { pic: 'trictrac' }, { paint: 'teniers' }, { pic: 'homerbg' }], figs: { m0: { svg: 'bgBoard' }, m1: { svg: 'bgShots' }, m2: { paint: 'webb' } }, refs: ['Wizārišn ī čatrang ud nihišn ī nēw-ardaxšīr (Middle Persian, c. 6th–9th c.)', 'Edmond Hoyle, A Short Treatise on the Game of Back-Gammon (1743)', 'Oswald Jacoby & John R. Crawford, The Backgammon Book (1970)', 'Hans Berliner, “Backgammon Computer Program Beats World Champion”, Artificial Intelligence 14 (1980)', 'Gerald Tesauro, “Temporal Difference Learning and TD-Gammon”, Communications of the ACM 38 (1995)', 'The Metropolitan Museum of Art, The Backgammon Players (cabinet, 1861), 26.54'], links: [{ g: 'backgammon' }, { paint: 'webb' }, { ex: 'pyrgus' }] },
    { id: 'hex', region: 'europe', color: '#2e4a6e', cover: { g: 'hex', s: 'hex' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'hexWin' }, m1: { svg: 'hexBridge' } }, refs: ['Piet Hein, “Polygon”, Politiken, 26 December 1942', 'Martin Gardner, “Mathematical Games”, Scientific American (July 1957)', 'David Gale, “The Game of Hex and the Brouwer Fixed-Point Theorem”, American Mathematical Monthly 86 (1979)', 'Cameron Browne, Hex Strategy: Making the Right Connections (2000)', 'Ryan B. Hayward & Bjarne Toft, Hex: The Full Story (2019)'], links: [{ g: 'hex' }, { g: 'gomoku' }] },
    { id: 'foxgeese', region: 'europe', color: '#7a4a1e', cover: { g: 'foxgeese', s: 'foxgeese' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'foxGeeseBoard' }, m1: { svg: 'huntFamily' } }, refs: ['Grettis saga Ásmundarsonar (14th c.)', 'H. J. R. Murray, A History of Board-Games Other Than Chess (1952)', 'R. C. Bell, Board and Table Games from Many Civilizations (1960)', 'Claude-Auguste Berey, the Princesse de Soubise playing solitaire (engraving, 1697)', 'John D. Beasley, The Ins and Outs of Peg Solitaire (1985)', 'Lim Yew Jin & Jürg Nievergelt, “Computing Tigers and Goats”, ICGA Journal 27 (2004)'], links: [{ g: 'foxgeese' }, { g: 'peg' }, { g: 'tafl' }] },
    { id: 'latrunculi', region: 'europe', color: '#6a4a2a', cover: { g: 'latrunculi', s: 'latrunculi' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'latCapture' }, m1: { svg: 'latTwoSided' }, m2: { ex: 'pyrgus' } }, refs: ['Varro, De lingua Latina 10.22', 'Laus Pisonis, lines 190–208 (1st c.)', 'Seneca, De tranquillitate animi 14.7', 'Martial, Epigrams 14.17', 'P. Crummy et al., Stanway: An Élite Burial Site at Camulodunum (2007)', 'U. Schädler, „Latrunculi – ein verlorenes strategisches Brettspiel der Römer“, Homo Ludens 4 (1994)'], links: [{ g: 'latrunculi' }, { g: 'tafl' }, { ex: 'pyrgus' }] },
    { id: 'amazons', region: 'americas', color: '#7a3a22', cover: { g: 'amazons', s: 'amazons' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'amazonTurn' }, m1: { svg: 'amazonRooms' } }, refs: ['Walter Zamkauskas, El Juego de las Amazonas, El Acertijo (1988)', 'Elwyn Berlekamp, “Sums of N×2 Amazons”, in Game Theory, Optimal Stopping, Probability and Statistics (2000)', 'Patrick Hensgens, A Knowledge-Based Approach of the Game of Amazons (master’s thesis, Maastricht, 2001)', 'ICGA, Computer Olympiad results: Amazons'], links: [{ g: 'amazons' }, { g: 'chess' }, { g: 'go' }] },
    // (2026-11-24) Lines of Action is not in the Atlas yet (its own page board/loa/, ja / en): the cover and the link go there (href), named by the story's own text (game)
    { id: 'loa', region: 'americas', color: '#4a2a4e', cover: { g: 'loa', s: 'loa', href: '../board/loa/' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'loaMove' }, m1: { svg: 'loaConnect' } }, refs: ['Sid Sackson, A Gamut of Games (1969) — the game by Claude Soucie', 'Mark H. M. Winands, Informed Search in Complex Games (PhD thesis, Universiteit Maastricht, 2004)', 'Mark H. M. Winands, “6×6 LOA is Solved”, ICGA Journal 31(4) (2008)', 'Maastricht University, Games and AI Group: Lines of Action (MIA, MC-LOA; Computer Olympiad 2003, 2004, 2006, 2009, 2013, 2015)', 'Mind Sports Olympiad, Lines of Action World Championship'], links: [{ g: 'loa', href: '../board/loa/' }, { g: 'checkers' }, { g: 'go' }] },
    { id: 'konane', region: 'americas', color: '#2f5a56', cover: { g: 'konane', s: 'konane' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'konaneJump' }, m1: { svg: 'konaneStart' }, m2: { svg: 'konaneSizes' } }, refs: ['James Cook, James King, A Voyage to the Pacific Ocean, vol. III (1784)', 'Stewart Culin, “Hawaiian Games”, American Anthropologist 1 (1899)', 'Michael D. Ernst, “Playing Konane Mathematically: A Combinatorial Game-Theoretic Analysis”, UMAP Journal 16(2) (1995); an earlier version with Elwyn Berlekamp (1993)', 'Alice Chan, Alice Tsai, “1×n Konane: A Summary of Results”, in More Games of No Chance (2002)', 'Robert A. Hearn, Games, Puzzles, and Computation (PhD thesis, MIT, 2006)', 'National Park Service, Puʻuhonua o Hōnaunau National Historical Park (papamū)'], links: [{ g: 'konane' }, { g: 'checkers' }, { g: 'peg' }] },
    { id: 'peg', region: 'europe', color: '#5a3e78', cover: { g: 'peg', s: 'peg' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'pegJump' }, m1: { svg: 'pegBoards' }, m2: { svg: 'pegColors' } }, refs: ['Mercure galant, August 1697', 'Claude-Auguste Berey, engraving of Anne de Rohan-Chabot, princesse de Soubise, with a solitaire board (late 17th century)', 'G. W. Leibniz, a note on the game of solitaire (1710), as quoted in Winning Ways', 'E. R. Berlekamp, J. H. Conway, R. K. Guy, Winning Ways for your Mathematical Plays, vol. 2 (1982)', 'John D. Beasley, The Ins and Outs of Peg Solitaire (1985)', 'University of Waterloo, Elliott Avedon Virtual Museum of Games: Solitaire'], links: [{ g: 'peg' }, { g: 'foxgeese' }, { g: 'konane' }] },
    { id: 'fanorona', region: 'mea', color: '#7a4a1e', cover: { g: 'fanorona', s: 'fanorona' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'fanoronaCapture' }, m1: { svg: 'fanoronaBoard' }, m2: { svg: 'fanoronaChain' } }, refs: ['Maarten P. D. Schadd, Mark H. M. Winands, Jos W. H. M. Uiterwijk, H. Jaap van den Herik, Maurice H. J. Bergsma, “Best Play in Fanorona Leads to Draw”, New Mathematics and Natural Computation 4(3) (2008)', 'H. J. R. Murray, A History of Board-Games Other Than Chess (1952)', 'Robert C. Bell, Board and Table Games from Many Civilizations (1960)', 'Maastricht University, Games and AI Group: Fanorona', 'Wikipedia, “Fanorona” (the legend of Ralambo and his sons)'], links: [{ g: 'fanorona' }, { g: 'alquerque' }, { g: 'checkers' }] },
    { id: 'janggi', region: 'asia', color: '#1f5e52', cover: { g: 'janggi', s: 'janggi' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'janggiBoard' }, m1: { svg: 'janggiElephant' }, m2: { svg: 'janggiCannon' } }, refs: ['Stewart Culin, Korean Games, with Notes on the Corresponding Games of China and Japan (1895)', '한국민족문화대백과사전 「장기」 / Encyclopedia of Korean Culture, “Janggi”', 'H. J. R. Murray, A History of Chess (1913)', 'University of Waterloo, Elliott Avedon Virtual Museum of Games: Changgi', 'Wikipedia, “Janggi” (setups, bikjang, scoring)'], links: [{ g: 'janggi' }, { g: 'xiangqi' }, { g: 'chess' }] },
    // (2026-11-24) mahjong is a page of its own: the cover and the first link go there (href), named by the story's text (game).
    // (2026-11-27) since 大百科's own 麻雀 (card/riichi/, the standard rules of 雀華 without characters) it goes there
    { id: 'mahjong', region: 'asia', color: '#1d6a4a', cover: { g: 'mahjong', s: 'mahjong', href: '../card/riichi/' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'mahjongTiles' }, m1: { svg: 'mahjongHand' }, m2: { svg: 'mahjongSpread' } }, refs: ['沈一帆『圖畫麻雀牌譜』(1914) / Yifan Shen, Illustrated Mahjong Guide', 'William Henry Wilkinson, “Chinese Origin of Playing Cards”, American Anthropologist (1895)', 'Joseph Park Babcock, Rules of Mah-Jongg (1920)', '天野大三「報知ルール」（報知新聞、1952）', '中国国家体育总局『中国麻将竞赛规则』(1998) / Mahjong Competition Rules', 'Wikipedia, “Mahjong”, “Japanese mahjong”'], links: [{ g: 'mahjong', href: '../card/mahjong/' }, { g: 'shanghai' }, { g: 'xiangqi' }] },
    { id: 'gomoku', region: 'asia', color: '#5a3a24', cover: { g: 'gomoku', s: 'gomoku' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'gomokuFive' }, m1: { svg: 'renjuForbidden' }, m2: { svg: 'gomokuSolved' } }, refs: ['黒岩涙香『萬朝報』（1899年12月6日） / Ruikō Kuroiwa, Yorozu chōhō (1899)', '『五目定石集』（1856） / Gomoku Jōseki Collection', 'L. Victor Allis, Searching for Solutions in Games and Artificial Intelligence (PhD thesis, University of Limburg, 1994)', 'János Wágner, István Virág, “Solving Renju”, ICGA Journal 24(1) (2001)', 'Renju International Federation (RIF), rules and history'], links: [{ g: 'gomoku' }, { g: 'go' }, { g: 'connect4' }] },
    { id: 'carrom', region: 'asia', color: '#8a4a22', cover: { g: 'carrom', s: 'carrom' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'carromBoard' }, m1: { svg: 'carromStrike' }, m2: { svg: 'carromFamily' } }, refs: ['International Carrom Federation, Laws of Carrom', 'Wikipedia, “Carrom” (Patiala palace board; early tournaments in India and Sri Lanka; North American carrom)', 'Wikipedia, “International Carrom Federation” (founded 1988, Chennai; world championships from 1991)', 'Wikipedia, “Novuss”', 'tradgames.org.uk, “Carrom: History and Information”'], links: [{ g: 'carrom' }, { g: 'crokinole' }, { g: 'ludo' }] },
    { id: 'crokinole', region: 'americas', color: '#6a4424', cover: { g: 'crokinole', s: 'crokinole' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'crokinoleBoard' }, m1: { svg: 'crokinoleShot' }, m2: { svg: 'crokinoleTime' } }, refs: ['Joseph Schneider Haus, Kitchener, Ontario: the Wettlaufer crokinole board (1876)', 'Joshua K. Ingalls, US Patent No. 226,615 (20 April 1880)', 'World Crokinole Championship, Tavistock, Ontario (since 1999)', 'National Crokinole Association (NCA)', 'Wikipedia, “Crokinole” (name, rules, origins)'], links: [{ g: 'crokinole' }, { g: 'carrom' }, { g: 'hockey' }] },
    { id: 'ugolki', region: 'europe', color: '#1f4e9a', cover: { g: 'ugolki', s: 'ugolki' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'halmaJump' }, m1: { svg: 'ugolkiCorner' }, m2: { svg: 'halmaStar' } }, refs: ['George Howard Monks, US Patent No. 383,653 (Halma, 1888)', 'Bruce Whitehill, on the origins of Halma (as cited by tradgames.org.uk, “Halma”)', 'tradgames.org.uk, “Halma” (Hoppity, Thomas Hill, Stern-Halma 1892, J. Pressman & Co. 1928)', 'Wikipedia, “Halma”, “Chinese checkers”, “Ugolki”', 'И. Троицкий, учебник классических уголков / I. Troitsky, a textbook of classic ugolki (the 40/80-move rules)'], links: [{ g: 'ugolki' }, { g: 'checkers' }, { g: 'peg' }] },
    { id: 'agon', region: 'europe', color: '#7a2a22', cover: { g: 'agon', s: 'agon' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'agonBoard' }, m1: { svg: 'agonMove' }, m2: { svg: 'agonCapture' } }, refs: ['Thos Sherwin, Agon, or the Queen’s Guards (London, 1842)', 'David Parlett, The Oxford History of Board Games (1999)', 'Jack Botermans, The Book of Games: Strategy, Tactics & History (2008)', 'Ludii Portal, “Agon” (rules and starting layout)', 'Wikipedia, “Agon (game)”'], links: [{ g: 'agon' }, { g: 'hex' }, { g: 'ugolki' }] },
    { id: 'dots', region: 'europe', color: '#2a4a7a', cover: { g: 'dots', s: 'dots' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'dotsChain' }, m1: { svg: 'connect4Gravity' }, m2: { svg: 'solvedTimeline' } }, refs: ['Édouard Lucas, La Pipopipette (1889); also in L’Arithmétique amusante (1895)', 'Elwyn Berlekamp, The Dots and Boxes Game: Sophisticated Child’s Play (2000)', 'E. R. Berlekamp, J. H. Conway, R. K. Guy, Winning Ways for your Mathematical Plays, vol. 2 (1982), ch. 16', 'L. Victor Allis, A Knowledge-based Approach of Connect-Four (master’s thesis, Vrije Universiteit Amsterdam, 1988)', 'tradgames.org.uk, “Four in a Row” (the 1974 boxed game; the Captain’s Mistress story)', 'Wikipedia, “Dots and boxes”, “Connect Four”'], links: [{ g: 'dots' }, { g: 'connect4' }, { g: 'gomoku' }] },
    { id: 'hitblow', region: 'europe', color: '#2b3683', cover: { g: 'hitblow', s: 'hitblow' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'hitblowFeedback' }, m1: { svg: 'hitblowSearch' }, m2: { svg: 'hitblowFive' } }, refs: ['Donald E. Knuth, “The Computer as Master Mind”, Journal of Recreational Mathematics 9(1) (1976–77)', 'Kenji Koyama, Tony W. Lai, “An Optimal Mastermind Strategy”, Journal of Recreational Mathematics 25(4) (1993)', 'Jerrold M. Grochow, “MOO in Multics”, Software: Practice and Experience 2(3) (1972)', 'Wikipedia, “Mastermind (board game)”, “Bulls and cows”'], links: [{ g: 'hitblow' }, { g: 'sudoku' }, { g: 'dots' }] },
    { id: 'botao', region: 'americas', color: '#2f7a2a', cover: { g: 'botao', s: 'botao' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'botaoFlick' }, m1: { svg: 'botaoRules' }, m2: { svg: 'botaoFamily' } }, refs: ['Geraldo Décourt, rules of “Foot-Ball Celotex” (1929/1930)', 'Conselho Nacional de Desportos, Resolução n.º 14 (29 September 1988)', 'Confederação Brasileira de Futebol de Mesa (CBFM), Regra 12 Toques', 'A British table football of flicked figures (patent 1946–47), after a Liverpool game of 1929', 'Wikipedia, “Button football”, “Table football”'], links: [{ g: 'botao' }, { g: 'hockey' }, { g: 'carrom' }] },
    { id: 'hockey', region: 'americas', color: '#2f6fd0', cover: { g: 'hockey', s: 'hockey' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'hockeyRod' }, m1: { svg: 'airTable' }, m2: { svg: 'hockeyFamily' } }, refs: ['Donald H. Munro, the first table hockey game (Toronto, 1932)', 'US patents for the air hockey table by Crossman, Kenrick and Lemieux (Brunswick, 1970s)', 'United States Air-Table Hockey Association (USAA), world singles championship from 1978', 'International Table Hockey Federation (ITHF)', 'Wikipedia, “Air hockey”, “Table hockey games”'], links: [{ g: 'hockey' }, { g: 'botao' }, { g: 'crokinole' }] },
    { id: 'solitaire', region: 'europe', color: '#2f6b4f', cover: { g: 'solitaire', s: 'solitaire' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'klondikeLayout' }, m1: { svg: 'freecellSolvable' }, m2: { svg: 'patienceTimeline' } }, refs: ['Das neue Königliche L’Hombre-Spiel (1783 edition), the earliest description of “Patience”', 'Lady Adelaide Cadogan, Illustrated Games of Patience (c. 1870; London edition 1874)', 'Hoyle’s Games (1907): “Seven-Card Klondike”', 'David Parlett, The Penguin Book of Patience (1979)', 'Martin Gardner, Scientific American (June 1968): Baker’s Game; Paul Alfille, FreeCell on PLATO (1978)', 'Wikipedia, “Patience (game)”, “Klondike (solitaire)”, “FreeCell”'], links: [{ g: 'solitaire' }, { g: 'poker' }, { g: 'blackjack' }] },
    { id: 'sudoku', region: 'asia', color: '#3a8a5a', cover: { g: 'sudoku', s: 'sudoku' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'sudokuRules' }, m1: { svg: 'sudokuSeventeen' }, m2: { svg: 'sudokuTimeline' } }, refs: ['Le Siècle (Paris), 19 November 1892; La France, 6 July 1895', 'Number Place, an American puzzle magazine (1979), attributed to Howard Garns', 'The Japanese puzzle magazine that named the puzzle “sudoku” (1984)', 'Gary McGuire, Bastian Tugemann, Gilles Civario, “There is no 16-Clue Sudoku: Solving the Sudoku Minimum Number of Clues Problem”, arXiv:1201.0749 (2012)', 'Bertram Felgenhauer, Frazer Jarvis, “Enumerating possible Sudoku grids” (2005)', 'Wikipedia, “Sudoku”'], links: [{ g: 'sudoku' }, { g: 'speedsudoku' }, { g: 'hitblow' }] },
    { id: 'shanghai', region: 'americas', color: '#1f6a4c', cover: { g: 'shanghai', s: 'shanghai' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'shanghaiFree' }, m1: { svg: 'shanghaiTurtle' }, m2: { svg: 'shanghaiTimeline' } }, refs: ['Brodie Lockard, “Mah-Jongg” on the PLATO system (1981)', 'A home-computer release of 1986 that spread the name “Shanghai”', 'An analysis of ten million deals of the turtle layout (about 3 % unsolvable), as cited by Wikipedia', 'Wikipedia, “Mahjong solitaire”, “Shisen-Sho”'], links: [{ g: 'shanghai' }, { g: 'solitaire' }, { g: 'sudoku' }] },
    { id: 'samegame', region: 'asia', color: '#e2672e', cover: { g: 'samegame', s: 'samegame' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'samegameGroup' }, m1: { svg: 'samegameScore' }, m2: { svg: 'samegameTimeline' } }, refs: ['Kuniaki Moribe, “Chain Shot!” (1985), distributed through a Japanese computer magazine', 'Eiji Fukumoto, “SameGame” for Unix (1992)', 'Matthias Schüssler, “Clickomania!” (1998)', 'Therese C. Biedl et al., “The Complexity of Clickomania” (2001)', 'Wikipedia, “SameGame”'], links: [{ g: 'samegame' }, { g: 'shanghai' }, { g: 'jailbreak' }] },
    { id: 'cards', region: 'asia', color: '#8a2a3a', cover: { s: 'cards' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'cardsSuits' }, m1: { svg: 'cardsRoute' }, m2: { svg: 'cardsCourt' } }, refs: ['歐陽脩『歸田錄』（11世紀） / Ouyang Xiu, Guitian lu (11th c.), on the “leaf game”', 'L. A. Mayer, Mamluk Playing Cards, ed. R. Ettinghausen & O. Kurz (Leiden, 1971)', 'John of Rheinfelden, Tractatus de moribus et disciplina humanae conversationis (1377)', 'Michael Dummett, The Game of Tarot (1980)', 'David Parlett, The Oxford Guide to Card Games (1990)', 'Wikipedia, “Playing card”, “Mamluk playing cards”, “Karuta”, “Joker (playing card)”'], links: [{ g: 'poker' }, { g: 'solitaire' }, { g: 'blackjack' }] },
    { id: 'machines', region: 'americas', color: '#2a4a6a', cover: { s: 'machines' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'machinesTimeline' }, m1: { svg: 'machinesTree' }, m2: { svg: 'machinesSolved' } }, refs: ['Claude E. Shannon, “Programming a Computer for Playing Chess”, Philosophical Magazine 41 (1950)', 'A. M. Turing, “Digital computers applied to games”, in B. V. Bowden (ed.), Faster than Thought (1953)', 'A. L. Samuel, “Some Studies in Machine Learning Using the Game of Checkers”, IBM Journal of Research and Development 3 (1959)', 'J. Schaeffer et al., “Checkers Is Solved”, Science 317 (2007)', 'M. Campbell, A. J. Hoane Jr., F. Hsu, “Deep Blue”, Artificial Intelligence 134 (2002)', 'D. Silver et al., “Mastering the game of Go with deep neural networks and tree search”, Nature 529 (2016)', 'D. Silver et al., “A general reinforcement learning algorithm that masters chess, shogi, and Go through self-play”, Science 362 (2018)', 'Wikipedia, “Mechanical Turk”, “El Ajedrecista”, “Computer chess”, “Solved game”, “Game complexity”'], links: [{ g: 'chess' }, { g: 'checkers' }, { g: 'go' }, { g: 'connect4' }] },
    { id: 'graffiti', region: 'europe', color: '#6a6052', cover: { s: 'graffiti' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'graffitiMap' }, m1: { svg: 'graffitiBoards' }, m2: { svg: 'graffitiDating' } }, refs: ['CIL VIII 17938 (the board in the forum of Timgad: “venari lavari ludere ridere occest vivere”)', 'R. C. Bell, Board and Table Games from Many Civilizations (1960)', 'Friedrich Berger, “From circle and square to the image of the world: a possible interpretation for some petroglyphs of merels boards”, Rock Art Research 21 (2004)', 'Matthew Champion, Medieval Graffiti: The Lost Voices of England’s Churches (2015)', 'Anthea Hawdon, “Gaming up the walls”, Raking Light (talk at the Making Your Mark graffiti symposium, Southampton, 2019)', 'Wikipedia, “Basilica Julia”, “Nine men’s morris”, “Mancala”'], links: [{ g: 'morris' }, { g: 'mancala' }, { g: 'latrunculi' }] },
    { id: 'bans', region: 'asia', color: '#7a2e3a', cover: { s: 'bans' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'bansTimeline' }, m1: { svg: 'bansWhy' }, m2: { svg: 'bansOutcome' } }, refs: ['『日本書紀』持統天皇三年十二月条 / Nihon Shoki, Jitō 3, 12th month', 'Louis IX of France, ordinance against gambling (1254)', 'Florence, the ban on playing cards (1377)', 'Diego Durán, Historia de las Indias de Nueva España e islas de la tierra firme (c. 1581)', 'The Tokugawa shogunate’s ban on Tenshō karuta (1633)', 'Ruhollah Khomeini, ruling on chess played without gambling (1988)', 'Roger Sharpe’s called shot before New York City Council members (April 1976)', 'Wikipedia, “History of chess”, “Karuta”, “Playing card”, “Pinball”'], links: [{ g: 'backgammon' }, { g: 'patolli' }, { g: 'solitaire' }] },
    { id: 'pieces', region: 'europe', color: '#3a2a1e', cover: { s: 'pieces' }, mins: 3, sec: [{ ex: 'nishapur' }, { ex: 'lewis' }, null, null, null], figs: { m0: { svg: 'piecesEvolution' }, m1: { svg: 'piecesBishop' }, m2: { svg: 'piecesTimeline' } }, refs: ['The Metropolitan Museum of Art, chess set from Nishapur, Iran (12th century), 1971.193a–ff', 'British Museum, “The Lewis Chessmen” (1831,1101.78–159)', 'Design registration of 1 March 1849 to Nathaniel Cooke (Ornamental Designs Act 1842); Illustrated London News, 8 September 1849', 'H. J. R. Murray, A History of Chess (1913)', 'FIDE Handbook, Standards of Chess Equipment', 'Wikipedia, “Chess piece”, “Staunton chess set”'], links: [{ g: 'chess' }, { ex: 'lewis' }, { ex: 'nishapur' }, { g: 'shogi' }] },
    { id: 'tombs', region: 'mea', color: '#5a4632', cover: { s: 'tombs' }, mins: 3, sec: [{ ex: 'ur' }, { ex: 'senet' }, { ex: 'liubo' }, null, { ex: 'shosoin' }], figs: { m0: { svg: 'tombsMap' }, m1: { svg: 'tombsWhy' }, m2: { svg: 'tombsTimeline' } }, refs: ['C. L. Woolley, Ur Excavations II: The Royal Cemetery (1934)', 'Book of the Dead, chapter 17; Griffith Institute, Tutankhamun: Anatomy of an Excavation', 'Hunan Museum, the liubo set from Mawangdui tomb 3', 'P. Crummy et al., Stanway: An Élite Burial Site at Camulodunum (2007)', 'N. Nicolaysen, The Viking-Ship Discovered at Gokstad in Norway (1882)', 'C. Hedenstierna-Jonson et al., “A female Viking warrior confirmed by genomics”, American Journal of Physical Anthropology 164 (2017)', '宮内庁正倉院事務所 / Shōsōin Office, Imperial Household Agency', 'Wikipedia, “Hnefatafl”, “Birka female Viking warrior”'], links: [{ g: 'ur' }, { g: 'senet' }, { g: 'latrunculi' }, { ex: 'liubo' }] },
    { id: 'nim', region: 'americas', color: '#2a5a8a', cover: { s: 'nim' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'nimHeaps' }, m1: { svg: 'nimNimatron' }, m2: { svg: 'nimFamily' } }, refs: ['Charles L. Bouton, “Nim, a game with a complete mathematical theory”, Annals of Mathematics 3 (1901–02)', 'E. U. Condon, G. L. Tawney, W. A. Derr, US patent 2,215,544, “Machine to Play Game of Nim” (1940)', 'R. P. Sprague, “Über mathematische Kampfspiele”, Tohoku Mathematical Journal 41 (1935–36)', 'P. M. Grundy, “Mathematics and games”, Eureka 2 (1939)', 'John H. Conway, On Numbers and Games (1976)', 'E. R. Berlekamp, J. H. Conway, R. K. Guy, Winning Ways for your Mathematical Plays (1982)', 'Wikipedia, “Nim”, “Nimatron”, “Sprague–Grundy theorem”'], links: [{ g: 'dots' }, { g: 'amazons' }, { g: 'hex' }] },
    { id: 'reconstruct', region: 'europe', color: '#5a4a3a', cover: { s: 'reconstruct' }, mins: 3, sec: [null, { ex: 'ur' }, { ex: 'senet' }, { ex: 'ballinderry' }, { ex: 'liubo' }], figs: { m0: { svg: 'reconSources' }, m1: { svg: 'reconLoop' }, m2: { svg: 'reconConfidence' } }, refs: ['I. L. Finkel, “On the Rules for the Royal Game of Ur”, in Ancient Board Games in Perspective (British Museum Press, 2007)', 'Agathias, epigram in the Greek Anthology 9.482; L. Becq de Fouquières, Les jeux des anciens (1869)', 'T. Kendall, Passing Through the Netherworld: The Meaning and Play of Senet (1978)', 'Carl Linnaeus, Iter Lapponicum (1732); J. E. Smith (tr.), Lachesis Lapponica (1811)', 'Digital Ludeme Project (ERC Consolidator Grant 771292, Maastricht University, 2018–2023); the Ludii general game system', 'W. Crist et al., the Roman stone board from Heerlen (Coriovallum), Antiquity (2026)'], links: [{ g: 'ur' }, { g: 'senet' }, { g: 'tafl' }, { g: 'latrunculi' }] },
    { id: 'tales', region: 'asia', color: '#6a2a3a', cover: { s: 'tales' }, mins: 3, sec: [{ paint: 'chaupar' }, { paint: 'weiqi' }, { paint: 'shoei' }, { paint: 'kiyohiro' }, { paint: 'mirror' }], figs: { m0: { svg: 'talesMap' }, m1: { svg: 'talesStakes' }, m2: { svg: 'talesAlice' } }, refs: ['The Mahabharata, book 2, Sabhāparvan (the game of dice), and book 3 (the story of Nala); tr. J. A. B. van Buitenen (University of Chicago Press, 1975)', '任昉（伝）『述異記』 / Shuyi ji, attributed to Ren Fang (5th–6th c.): Wang Zhi and the rotten axe handle', '紫式部『源氏物語』「空蝉」 / Murasaki Shikibu, The Tale of Genji, “Utsusemi” (early 11th c.)', '『平家物語』巻一「願立」 / The Tale of the Heike, book 1', '兼好『徒然草』第百十段 / Kenkō, Essays in Idleness, section 110', 'Lewis Carroll, Through the Looking-Glass, and What Alice Found There (1871), the chess problem and the preface of 1896', '国立国会図書館「文学作品にみる囲碁」 / National Diet Library, go in Japanese literature', 'Wikipedia, “Sabha Parva”, “Shakuni”, “Lanke (legend)”, “Through the Looking-Glass”'], links: [{ g: 'backgammon' }, { g: 'go' }, { g: 'chess' }, { ex: 'sugoroku' }] },
    { id: 'mehen', region: 'mea', color: '#8a5a24', cover: { s: 'mehen' }, mins: 3, sec: [{ pic: 'mehenturtle' }, { pic: 'mehenlion' }, { ex: 'senet' }, { pic: 'mehenbarque' }, null], figs: { m0: { svg: 'mehenBoard' }, m1: { svg: 'mehenFinds' }, m2: { svg: 'mehenHyena' } }, refs: ['The Metropolitan Museum of Art, Turtle as a Votive Mehen Game (61.33); Game Piece in the Form of a Lion (03.4.13), from Abydos', 'J. E. Quibell, The Tomb of Hesy (Excavations at Saqqara 1911–12, 1913)', 'P. A. Piccione, “Mehen, Mysteries, and Resurrection from the Coiled Serpent”, Journal of the American Research Center in Egypt 27 (1990)', 'W. Crist, A.-E. Dunn-Vaturi, A. de Voogt, Ancient Egyptians at Play: Board Games Across Borders (2016)', 'J. F. R. Masters, studies of mehen and its “marble guessing” mechanism (2024)', 'R. Davies, “Some Arab Games and Puzzles”, Sudan Notes and Records 8 (1925): li’b el merafib', 'R. C. Bell, Board and Table Games from Many Civilizations (1960): the hyena game', 'Wikipedia, “Mehen (game)”, “Mehen”, “Hyena chase”'], links: [{ g: 'senet' }, { g: 'ur' }, { g: 'ludo' }, { ex: 'senet' }] },
    { id: 'hounds', region: 'mea', color: '#6a4a2a', cover: { s: 'hounds' }, mins: 3, sec: [{ pic: 'houndsset' }, { pic: 'houndspins' }, { pic: 'houndssmall' }, { ex: 'ur' }, null], figs: { m0: { svg: 'houndsBoard' }, m1: { svg: 'houndsSpread' }, m2: { svg: 'houndsLadder' } }, refs: ['The Metropolitan Museum of Art, Game of Hounds and Jackals (26.7.1287a–k; Carnarvon/Carter excavations, Thebes, Asasif, 1910); Small Hounds & Jackals Game Board (26.3.154)', 'Earl of Carnarvon and H. Carter, Five Years’ Explorations at Thebes (1912)', 'W. M. F. Petrie, Kahun, Gurob and Hawara (1890)', 'A. de Voogt, A.-E. Dunn-Vaturi, J. W. Eerkens, “Cultural transmission in the ancient Near East: twenty squares and fifty-eight holes”, Journal of Archaeological Science 40 (2013)', 'A.-E. Dunn-Vaturi, “Hounds and Jackals in Modern Times”, ISAW Papers 22.4 (2022)', 'I. Finkel, on the three styles of the game of 58 holes (as cited by Dunn-Vaturi 2022)', 'Wikipedia, “Hounds and jackals”'], links: [{ g: 'senet' }, { g: 'ur' }, { g: 'ludo' }, { ex: 'goose' }] },
    { id: 'moksha', region: 'asia', color: '#2f6a4a', cover: { s: 'moksha' }, mins: 3, sec: [{ paint: 'chaupar' }, null, null, { ex: 'goose' }, null], figs: { m0: { svg: 'mokshaBoard' }, m1: { svg: 'mokshaRatio' }, m2: { svg: 'mokshaRoute' } }, refs: ['A. Topsfield, “The Indian Game of Snakes and Ladders”, Artibus Asiae 46 (1985)', 'A. Topsfield, “A Note on Sufi Snakes and Ladders”, Journal of the Royal Asiatic Society 32 (2022)', 'J. Schmidt-Madsen, The Game of Knowledge: Playing at Spiritual Liberation in 18th- and 19th-Century Western India (PhD thesis, University of Copenhagen, 2019)', 'E. A. Dauenhauer, P. J. Dauenhauer, “Quantifying the Vices and Virtues of Snakes and Ladders through Time”, Board Game Studies Journal 18 (2024)', 'R. C. Bell, Board and Table Games from Many Civilizations (1960)', 'Wikipedia, “Snakes and ladders”, “Gyan chauper”'], links: [{ g: 'ludo' }, { ex: 'goose' }, { paint: 'chaupar' }, { g: 'senet' }] },
    { id: 'domino', region: 'asia', color: '#2a3a52', cover: { s: 'domino' }, mins: 3, sec: [{ pic: 'dominocma' }, { pic: 'dominocape' }, { pic: 'dominobook' }, { paint: 'dstereo' }, { paint: 'domino98' }], figs: { m0: { svg: 'dominoDice' }, m1: { svg: 'dominoChain' }, m2: { svg: 'dominoRoute' } }, refs: ['周密『武林舊事』 / Zhou Mi, Former Events in Wulin (13th c.)', 'The Cleveland Museum of Art, Dominoes (骨牌圖), Qianlong period (2025.104)', 'L’Avantcoureur, 1 April 1762; Dictionnaire de Trévoux (1771)', 'Stewart Culin, Chess and Playing-Cards (1898)', 'The Metropolitan Museum of Art, Domino (1971.47.4); Domino game in book form (Thomas J. Watson Library)', 'Wikipedia, “Dominoes”, “Chinese dominoes”'], links: [{ g: 'shanghai' }, { g: 'backgammon' }, { paint: 'dstereo' }, { paint: 'dkaart' }] },
    { id: 'kriegsspiel', region: 'europe', color: '#3a4a3a', cover: { s: 'kriegsspiel' }, mins: 3, sec: [{ pic: 'kriegalea' }, { pic: 'kriegprussian' }, { pic: 'kriegtin' }, null, null], figs: { m0: { svg: 'kriegsTimeline' }, m1: { svg: 'kriegsTable' }, m2: { svg: 'kriegsHidden' } }, refs: ['J. C. L. Hellwig, Versuch eines aufs Schachspiel gebaueten taktischen Spiels (1780); Das Kriegsspiel (1803)', 'G. H. R. J. von Reisswitz, Anleitung zur Darstellung militairischer Manöver mit dem Apparat des Kriegs-Spieles (1824)', 'J. von Verdy du Vernois, Beitrag zum Kriegsspiel (1876)', 'H. G. Wells, Little Wars (1913)', 'Rijksmuseum, RP-P-OB-81.843; NG-NM-3501; NG-NM-11127', 'Wikipedia, “Kriegsspiel”, “Wargame”, “Johann Christian Ludwig Hellwig”, “Kriegspiel (chess)”'], links: [{ g: 'chess' }, { g: 'xiangqi' }, { g: 'janggi' }] },
    { id: 'chessfamily', region: 'asia', color: '#5a3a1a', cover: { s: 'chessfamily' }, mins: 3, sec: [{ paint: 'shahnama' }, null, null, null, { ex: 'nishapur' }], figs: { m0: { svg: 'chessfamilyTree' }, m1: { svg: 'makrukStart' }, m2: { svg: 'sittuyinSetup' } }, refs: ['H. J. R. Murray, A History of Chess (1913)', 'D. B. Pritchard, The Encyclopedia of Chess Variants (1994), after Shwei-gyin U Bha’s Burmese rule book (c. 1924)', 'R. Gralla, on V. Kramnik’s makruk game in Bonn (2004)', 'Wikipedia, “Makruk”, “Sittuyin”, “Shatar”, “Chaturanga”'], links: [{ g: 'chess' }, { g: 'shogi' }, { g: 'xiangqi' }] },
    { id: 'threerow', region: 'europe', color: '#3a4a6a', cover: { s: 'threerow' }, mins: 3, sec: [null, { pic: 'threemerelle' }, null, null, null], figs: { m0: { svg: 'threerowFamily' }, m1: { svg: 'threerowTree' }, m2: { svg: 'threerowMenace' } }, refs: ['Ovid, Ars Amatoria III', 'Notes and Queries (1858), “noughts and crosses”', 'R. C. Bell, Board and Table Games from Many Civilizations (1960)', 'A. S. Douglas, OXO for the EDSAC, University of Cambridge (1952)', 'D. Michie, “Experiments on the mechanization of game-learning”, The Computer Journal 6 (1963)', 'Rijksmuseum, RP-P-2023-61-18 (Claudine Bouzonnet Stella after Jacques Stella, 1657)', 'Wikipedia, “Tic-tac-toe”, “Three men’s morris”, “Achi (game)”, “Picaria”, “OXO (video game)”, “Matchbox Educable Noughts and Crosses Engine”'], links: [{ g: 'morris' }, { g: 'gomoku' }, { g: 'connect4' }] },
    { id: 'gocraft', region: 'asia', color: '#6a4a24', cover: { s: 'gocraft' }, mins: 3, sec: [{ pic: 'gohirado' }, null, { pic: 'goshunman' }, null, { ex: 'shosoin' }], figs: { m0: { svg: 'gocraftBoard' }, m1: { svg: 'gocraftStones' }, m2: { svg: 'gocraftMap' } }, refs: ['宮内庁正倉院事務所「木画紫檀棊局」 / Shōsōin, Go board of shitan with marquetry', '『紀伊続風土記』(1839) / Kii zoku fudoki', 'Geological Survey of Japan, 地質ニュース: 那智黒石 (Nachiguro stone)', 'The Metropolitan Museum of Art, Kubo Shunman, Outfit for the Go Game (JP2006); Miniature Stand for Game of Go, Hirado ware (23.225.77)', 'Wikipedia, “Go equipment”, “Yunzi”'], links: [{ g: 'go' }, { g: 'gomoku' }, { g: 'reversi' }, { ex: 'shosoin' }] },
    { id: 'gifts', region: 'europe', color: '#5a2a2a', cover: { s: 'gifts' }, mins: 3, sec: [{ paint: 'shahnama' }, { ex: 'shosoin' }, { pic: 'giftvenice' }, { pic: 'giftamber' }, { pic: 'giftindia' }], figs: { m0: { svg: 'giftsMap' }, m1: { svg: 'giftsBox' }, m2: { svg: 'giftsMaterials' } }, refs: ['Ferdowsi, Shahnameh (c. 1010)', 'Einhard, Vita Karoli Magni; Annales regni Francorum (802)', 'Bibliothèque nationale de France, Cabinet des médailles, “Charlemagne chessmen” (c. 1050–1100)', '『国家珍宝帳』(756) / Kokka chinpō-chō', 'Deutsches Historisches Museum, “King in Check – The amber board game cassette” (2024)', 'E. Winter, “Napoleon Bonaparte and Chess” (Chess Notes)', 'The Metropolitan Museum of Art, 48.174.41; 2010.109.4; 1983.374; 1972.9.28', 'Wikipedia, “Charlemagne chessmen”'], links: [{ g: 'chess' }, { g: 'backgammon' }, { g: 'morris' }, { ex: 'shosoin' }, { ex: 'lewis' }, { ex: 'nishapur' }] },
    { id: 'koma', region: 'asia', color: '#7a5a2a', cover: { s: 'koma' }, mins: 3, sec: [{ ex: 'kofukuji' }, null, { pic: 'komasurimono' }, { paint: 'shogi' }, null], figs: { m0: { svg: 'komaShape' }, m1: { svg: 'komaGrades' }, m2: { svg: 'komaSizes' } }, refs: ['奈良県立橿原考古学研究所附属博物館 / Archaeological Institute of Kashihara: shogi pieces from the former grounds of Kōfuku-ji', '天童市・天童将棋駒の由来 / Tendō: the origin of Tendō shogi pieces', 'Rijksmuseum, RP-P-1958-546 (after Kubo Shunman, c. 1805–10)', 'Wikipedia, “Shogi”'], links: [{ g: 'shogi' }, { g: 'janggi' }, { g: 'xiangqi' }, { ex: 'kofukuji' }] },
    { id: 'clock', region: 'europe', color: '#3a3a5a', cover: { s: 'clock' }, mins: 3, sec: [{ pic: 'clockclaudet' }, { pic: 'clocksand' }, null, null, null], figs: { m0: { svg: 'clockTwin' }, m1: { svg: 'clockByoyomi' }, m2: { svg: 'clockTimeline' } }, refs: ['Encyclopaedia Britannica, “Chess: The time element and competition”', 'US Patent 4,884,255 (R. J. Fischer, filed 1988, granted 1989)', 'The Metropolitan Museum of Art, Half-hour sandglass (12.23.1); A.-F.-J. Claudet, The Chess Players (2013.159.40); H. Maull, Chess Players (2005.100.1325)', 'Wikipedia, “Chess clock”, “Time control”'], links: [{ g: 'chess' }, { g: 'go' }, { g: 'shogi' }] },
    { id: 'notation', region: 'asia', color: '#4a4030', cover: { s: 'notation' }, mins: 3, sec: [{ paint: 'shogi' }, null, { pic: 'notecessolis' }, { paint: 'weiqi' }, null], figs: { m0: { svg: 'notationCompare' }, m1: { svg: 'notationCoords' }, m2: { svg: 'notationTimeline' } }, refs: ['H. Staunton, The Chess-Player’s Handbook (1847)', 'FIDE Laws of Chess (algebraic notation as the standard from 1981)', 'A. Kierulf, Smart Game Format (1987); S. J. Edwards, Portable Game Notation (1993–94)', 'The Metropolitan Museum of Art, Jacobus de Cessolis, The Book of Chess, Strasbourg 1483 (2018.80)', 'Wikipedia, “Descriptive notation”, “Algebraic notation (chess)”, “Portable Game Notation”, “Smart Game Format”'], links: [{ g: 'shogi' }, { g: 'chess' }, { g: 'go' }] },
    { id: 'dice', region: 'mea', color: '#6a3a2a', cover: { s: 'dice' }, mins: 3, sec: [{ pic: 'diceastra' }, { pic: 'dicesticks' }, { pic: 'dicerome' }, { ex: 'pyrgus' }, { paint: 'chaupar' }], figs: { m0: { svg: 'diceTalus' }, m1: { svg: 'diceSevens' }, m2: { svg: 'diceTimeline' } }, refs: ['J. W. Eerkens & A. de Voogt, “The Evolution of Cubic Dice”, Acta Archaeologica 88 (2017)', 'Rigveda 10.34 (the Gambler’s Lament)', 'Suetonius, Lives of the Caesars: Julius 32, Claudius 33', 'LVR-LandesMuseum Bonn, the dice tower of Vettweiß-Froitzheim (4th century)', 'The Metropolitan Museum of Art, glass astragali (1992.266.3–.10); throw stick (19.2.19); ivory die (96.9.450)', 'Wikipedia, “Dice”, “Knucklebones”, “Toys and games in ancient Rome”, “Gambler’s Lament”'], links: [{ g: 'backgammon' }, { g: 'ur' }, { g: 'senet' }, { g: 'ludo' }, { room: 'chance' }, { ex: 'pyrgus' }] },
    { id: 'seabattle', region: 'europe', color: '#1f4a5a', cover: { s: 'seabattle' }, mins: 3, sec: [{ pic: 'seachart' }, { pic: 'seanooms' }, null, null, null], figs: { m0: { svg: 'seaGrid' }, m1: { svg: 'seaHeat' }, m2: { svg: 'seaTimeline' } }, refs: ['Wikipedia, “Battleship (game)”', 'Wikipedia (fr), « Bataille navale (jeu) »; (ru) «Морской бой (игра)»; (de) „Schiffe versenken“; (es) “Batalla naval (juego)”', 'N. Berry, “Battleship” (DataGenetics, December 2011)', 'The Metropolitan Museum of Art, R. Nooms, Naval Battle (60.623.8(3)); Rijksmuseum, H. Lynslager, sea chart of the Strait of Gibraltar (NG-501-32)'], links: [{ g: 'dots' }, { g: 'hitblow' }] },
    { id: 'ratings', region: 'asia', color: '#4a3a5e', cover: { s: 'ratings' }, mins: 3, sec: [{ pic: 'ratingsgo' }, { paint: 'shogi' }, { pic: 'ratingschess' }, null, null], figs: { m0: { svg: 'ratingsLadder' }, m1: { svg: 'ratingsCurve' }, m2: { svg: 'ratingsTimeline' } }, refs: ['Wikipedia, “Dan (rank)”, “Go ranks and ratings”, “Professional go handicaps”', 'Wikipedia（日本語）「段級位制」「名人 (囲碁)」', '国立国会図書館「本の万華鏡」第22回「囲碁と人々のつながり」第2章 囲碁をめぐる制度', 'Wikipedia, “Grandmaster (chess)”, “Elo rating system”', 'A. E. Elo, The Rating of Chessplayers, Past and Present (1978)', 'Rijksmuseum, RP-F-2001-7-1570-18 (Ogawa Kazumasa, c. 1895–1900); The Metropolitan Museum of Art, [Chess Players] (1995.34)'], links: [{ g: 'go' }, { g: 'shogi' }, { g: 'chess' }, { paint: 'shogi' }] },
    { id: 'puzzles', region: 'asia', color: '#3a5a4a', cover: { s: 'puzzles' }, mins: 3, sec: [{ pic: 'pzivorybox' }, { pic: 'pztangrambook' }, null, null, null], figs: { m0: { svg: 'puzzlesFifteen' }, m1: { svg: 'puzzlesTangram' }, m2: { svg: 'puzzlesTimeline' } }, refs: ['W. W. Johnson, W. E. Story, “Notes on the ‘15’ Puzzle”, American Journal of Mathematics 2 (1879)', 'N. Claus de Siam [É. Lucas], La Tour d’Hanoï (1883)', 'Fu Traing Wang, Chuan-Chih Hsiung, “A Theorem on the Tangram”, American Mathematical Monthly (1942)', 'Rijksmuseum, RP-P-2004-482 (七巧新譜, 1826); AK-NM-7008, AK-NM-7009 (ivory puzzle boxes)', 'Wikipedia, “Tangram”, “15 puzzle”, “Tower of Hanoi”'], links: [{ g: 'peg' }, { g: 'jailbreak' }, { g: 'sudoku' }] },
    { id: 'clubs', region: 'europe', color: '#2a3a4a', cover: { s: 'clubs' }, mins: 3, sec: [{ paint: 'luyken' }, { paint: 'morphy' }, { pic: 'clubsvienna' }, { paint: 'umaya' }, { paint: 'cairo' }], figs: { m0: { svg: 'clubsMap' }, m1: { svg: 'clubsRoom' }, m2: { svg: 'clubsTimeline' } }, refs: ['D. Diderot, Le Neveu de Rameau (written c. 1761–74)', 'Wikipedia, “Café de la Régence” (en, fr), “Slaughter’s Coffee House”, “Coffeehouse”, “Correspondence chess”, “Internet chess server”, “碁会所”', 'ChessBase, “Slaughter’s and Simpson’s” (after Doggers, Divinsky, Harding; Kieseritzky’s letter of 1846)', 'Edinburgh Chess Club, the Edinburgh–London correspondence match (1824–28)', 'The Metropolitan Museum of Art, Moriz Jung, Viennese Café: The Chess Players (WW.531, 1911)'], links: [{ g: 'chess' }, { g: 'go' }, { g: 'shogi' }, { g: 'xiangqi' }, { paint: 'cairo' }, { paint: 'luyken' }] },
    { id: 'solved', region: 'americas', color: '#3a4a6a', cover: { s: 'solved' }, mins: 3, sec: [{ paint: 'braekel' }, null, null, { pic: 'slvdraughtsbox' }, { paint: 'kyosai' }], figs: { m0: { svg: 'solvedSteal' }, m1: { svg: 'solvedYears' }, m2: { svg: 'solvedSizes' } }, refs: ['L. V. Allis, Searching for Solutions in Games and Artificial Intelligence (1994)', 'J. Schaeffer et al., “Checkers Is Solved”, Science 317 (2007)', 'J. W. Romein, H. E. Bal, “Solving Awari with Parallel Retrograde Analysis”, IEEE Computer (2003)', 'The Metropolitan Museum of Art, 48.174.49 (box-board for draughts)', 'Wikipedia, “Solved game”, “Game complexity”, “Hex (board game)”, “Strategy-stealing argument”, “Endgame tablebase”'], links: [{ g: 'hex' }, { g: 'connect4' }, { g: 'checkers' }, { g: 'gomoku' }] },
    { id: 'travel', region: 'europe', color: '#5a3a24', cover: { s: 'travel' }, mins: 3, sec: [{ ex: 'ballinderry' }, { pic: 'travelbox' }, { pic: 'travelwalnut' }, { pic: 'travelleather' }, null], figs: { m0: { svg: 'travelFold' }, m1: { svg: 'travelHold' }, m2: { svg: 'travelTimeline' } }, refs: ['The Metropolitan Museum of Art, Game Box (2010.109.5, Italy, 14th century); Draughtsmen and box-board for checkers, backgammon and nine men’s morris (48.174.49, mid-19th century)', 'Rijksmuseum, Verkeerbord (BK-NM-1010-276, c. 1690–1710); Board game box (BK-1980-41, c. 1600–49)', 'Royal Museums Greenwich, Travelling chess set and board (AAB0070)', 'Isabella Stewart Gardner Museum, Traveling Chess Set (U11n41)', 'Victoria and Albert Museum, Combined pocket chess & draughts board (E.2517-1948)', 'FIDE World Chess Museum, Travel chess set with metal chessboard box', 'Wikipedia, “Chess set”, “Correspondence chess”'], links: [{ g: 'chess' }, { g: 'backgammon' }, { g: 'morris' }, { ex: 'ballinderry' }, { ex: 'goose' }] },
    { id: 'hunt', region: 'asia', color: '#7a4a1a', cover: { s: 'hunt' }, mins: 3, sec: [null, null, null, null, { paint: 'coyote' }], figs: { m0: { svg: 'huntBoard' }, m1: { svg: 'huntJump' }, m2: { svg: 'huntMap' } }, refs: ['D. Parlett, The Oxford History of Board Games (1999)', 'H. J. R. Murray, A History of Board-Games Other Than Chess (1952)', 'H. Parker, Ancient Ceylon (1909)', 'K. Plischke (1890), on the Malay game of rimau-rimau; C. Snouck Hurgronje, The Achehnese (1906)', 'Lim Yew Jin & J. Nievergelt, “Computing Tigers and Goats”, ICGA Journal 27 (2004)', 'Ludii, “Pulijudamu” (after Vasantha 2003)', 'Wikipedia, “Bagh-Chal”, “Lambs and tigers”, “Bagh bandi”, “Demala diviyan keliya”, “Rimau-rimau”, “Meurimueng-rimueng-do”, “Tiger game”'], links: [{ g: 'foxgeese' }, { g: 'alquerque' }, { paint: 'coyote' }] },
    { id: 'rulebooks', region: 'europe', color: '#5a4a2a', cover: { s: 'rulebooks' }, mins: 3, sec: [{ pic: 'rbboxboard' }, { paint: 'morphy' }, { paint: 'weiqi' }, null, { paint: 'shogi' }], figs: { m0: { svg: 'rulebooksCount' }, m1: { svg: 'rulebooksKomi' }, m2: { svg: 'rulebooksCastle' } }, refs: ['H. Staunton, The Chess-Player’s Handbook (1847)', 'Nihon Ki-in and Kansai Ki-in, Japanese Rules of Go (1989)', 'Japan Shogi Association, rules on sennichite (1983) and jishogi (2013)', 'The Metropolitan Museum of Art, 48.174.88 (box-board for chess and backgammon)', 'Wikipedia, “Rules of chess”, “Castling”, “En passant”, “Rules of Go”, “Komi (Go)”, “コミ”, “千日手”, “持将棋”'], links: [{ g: 'chess' }, { g: 'go' }, { g: 'shogi' }, { g: 'backgammon' }] },
    { id: 'rithmo', region: 'europe', color: '#4a3a2a', cover: { s: 'rithmo' }, mins: 3, sec: [null, { pic: 'rithmotarocchi' }, null, null, { pic: 'rithmodelaune' }], figs: { m0: { svg: 'rithmoBoard' }, m1: { svg: 'rithmoCapture' }, m2: { svg: 'rithmoTimeline' } }, refs: ['Boethius, De institutione arithmetica (6th c.)', 'A. E. Moyer, The Philosophers’ Game: Rithmomachia in Medieval and Renaissance Europe (2001), with R. Lever & W. Fulke, The Most Noble, Auncient, and Learned Playe (1563)', 'A. E. Moyer, “Playing ‘Pythagoras’ in Padua and Florence: a Sixteenth-Century Rithmomachia manuscript at the University of Pennsylvania”, Mirabilia 37 (2023)', 'Cleveland Museum of Art, Arithmetic, Tarocchi series C (1924.432.25); The Metropolitan Museum of Art, É. Delaune, Arithmetic (2012.136.187.3)', 'Wikipedia, “Rithmomachy”; (de) „Rithmomachie“'], links: [{ g: 'chess' }, { g: 'checkers' }] },
    { id: 'lacquer', region: 'asia', color: '#6a2a1a', cover: { s: 'lacquer' }, mins: 3, sec: [{ pic: 'lacquercabinet' }, { pic: 'lacquerincense' }, { ex: 'goose' }, { pic: 'lacquerivory' }, null], figs: { m0: { svg: 'lacquerSet' }, m1: { svg: 'lacquerLayers' }, m2: { svg: 'lacquerTimeline' } }, refs: ['JAANUS (Japanese Architecture and Art Net Users System), “konrei chōdo 婚礼調度”', '徳川美術館「国宝 初音の調度」、所蔵品資料（葵・浮線菊紋散唐草蒔絵 碁盤・将棋盤・双六盤、19世紀）', 'The Metropolitan Museum of Art, Portable Writing Cabinet with Tokugawa Family Crests (81.1.133, Kōami School); Incense Box with Design of Backgammon Board (81.1.274); Chess and tric-trac game board (64.51); Box-board for chess and backgammon (48.174.88)', 'Wikipedia, “Maki-e”, “Khatam”'], links: [{ g: 'go' }, { g: 'shogi' }, { g: 'backgammon' }, { ex: 'shosoin' }, { ex: 'goose' }] },
    { id: 'yut', region: 'asia', color: '#7a2a2a', cover: { s: 'yut' }, mins: 3, sec: [null, null, null, { pic: 'yutgenre' }, { ex: 'senet' }], figs: { m0: { svg: 'yutThrows' }, m1: { svg: 'yutBoard' }, m2: { svg: 'yutCompare' } }, refs: ['洪錫謨『東國歲時記』(1849) / Hong Seok-mo, Dongguk sesigi', '申采浩 / Shin Chae-ho, on yut and the four ministries of Buyeo', 'Wikipedia, “Yut” (en), “윷놀이” (ko)', 'The Metropolitan Museum of Art, Genre Paintings, Korea, 19th century (2026.343a–d)'], links: [{ g: 'ludo' }, { g: 'senet' }, { g: 'ur' }, { room: 'chance' }] },
    { id: 'blindfold', region: 'europe', color: '#2e2e48', cover: { s: 'blindfold' }, mins: 3, sec: [null, { pic: 'blindphilidor' }, { paint: 'morphy' }, null, { paint: 'weiqi' }], figs: { m0: { svg: 'blindSimul' }, m1: { svg: 'blindRecall' }, m2: { svg: 'blindTimeline' } }, refs: ['Wikipedia, “Blindfold chess”; “François-André Danican Philidor”', 'H. A. Simon & W. G. Chase, “Skill in Chess”, American Scientist 61 (1973)', 'F. Gobet & H. A. Simon, “Recall of rapidly presented random chess positions is a function of skill”, Psychonomic Bulletin & Review 3 (1996)', 'A. D. de Groot, Thought and Choice in Chess (1965; Dutch 1946)', 'The Metropolitan Museum of Art, A. de Saint-Aubin, Portrait of André Danican Philidor (53.600.3468)'], links: [{ g: 'chess' }, { g: 'shogi' }, { g: 'go' }] },
    { id: 'bowlgame', region: 'americas', color: '#5a3a2a', cover: { s: 'bowlgame' }, mins: 3, sec: [null, null, null, { paint: 'yokuts' }, { pic: 'bowllacrosse' }], figs: { m0: { svg: 'bowlThrow' }, m1: { svg: 'bowlStaves' }, m2: { svg: 'bowlCount' } }, refs: ['S. Culin, Games of the North American Indians (24th Annual Report of the Bureau of American Ethnology, 1907)', 'D. Boyle, Archaeological Report 1898 (Toronto), quoted in Culin 1907, pp. 116–118', 'Indian Time (Akwesasne), “Peach Stone Game – Kaientowa:nen” (2016)', 'Dufferin County Museum & Archives, “Dish Game”', 'Wikipedia, “Stewart Culin”, “Lacrosse”, “Puluc”', 'The Metropolitan Museum of Art, Miniature Lacrosse Stick (2011.154.65)'], links: [{ g: 'patolli' }, { room: 'chance' }, { paint: 'yokuts' }] },
    { id: 'alfonso', region: 'europe', color: '#7a2a3a', cover: { s: 'alfonso' }, mins: 3, sec: [null, { pic: 'alfrook' }, { paint: 'mirror' }, null, { pic: 'alfdice' }], figs: { m0: { svg: 'alfonsoParts' }, m1: { svg: 'alfonsoSeasons' }, m2: { svg: 'alfonsoTimeline' } }, refs: ['Alfonso X, Libro de los juegos (Libro de acedrex, dados e tablas), 1283; El Escorial, Real Biblioteca, MS T.I.6', 'H. J. R. Murray, A History of Chess (1913)', 'Sonja Musser Golladay, Los Libros de Acedrex Dados e Tablas: Historical, Artistic and Metaphysical Dimensions of Alfonso X’s Book of Games (dissertation, University of Arizona, 2007)', 'The Metropolitan Museum of Art, 1974.207 (ivory rook), 38.40.96 (dice)', 'Wikipedia, “Libro de los juegos” (en, es), “Astronomical chess”; chessvariants.com, “Four Seasons Chess”'], links: [{ g: 'chess' }, { g: 'backgammon' }, { g: 'alquerque' }, { g: 'morris' }] },
    { id: 'seega', region: 'mea', color: '#8a5a2a', cover: { s: 'seega' }, mins: 3, sec: [{ paint: 'cairo' }, null, null, { pic: 'seegacairo' }, { ex: 'senet' }], figs: { m0: { svg: 'seegaBoard' }, m1: { svg: 'seegaCapture' }, m2: { svg: 'tabBoard' } }, refs: ['E. W. Lane, An Account of the Manners and Customs of the Modern Egyptians (1836)', 'H. C. Bolton, “Seegà, an Egyptian Game”, Journal of American Folklore 3 (1890)', 'Wikipedia, “Seega (game)”, “Tâb”', 'Rijksmuseum, RP-P-1904-3133 (Gezigt van een tuin bij Caïro, 1828)'], links: [{ g: 'latrunculi' }, { g: 'senet' }, { paint: 'cairo' }, { room: 'chance' }] },
    { id: 'petteia', region: 'europe', color: '#7a3a1e', cover: { s: 'petteia' }, mins: 3, sec: [{ paint: 'hydria' }, { pic: 'petteiakalpis' }, null, null, { pic: 'petteialekythos' }], figs: { m0: { svg: 'petteiaVase' }, m1: { svg: 'petteiaCapture' }, m2: { svg: 'petteiaLines' } }, refs: ['Exekias, amphora with Achilles and Ajax, Vatican Museums 344 (c. 540–530 BC)', 'Homer, Odyssey 1; Plato, Republic 487b, Phaedrus 274c–d', 'Pollux, Onomasticon 9.97–98', 'L. Kurke, “Ancient Greek Board Games and How to Play Them”, Classical Philology 94 (1999)', 'The Metropolitan Museum of Art, 65.11.12 (Berlin Painter); 62.11.2 (Painter of Vatican G.31); 56.171.29 (Leagros Group)', 'Wikipedia, “Petteia”, “Pente grammai”, “Exekias”'], links: [{ g: 'latrunculi' }, { g: 'backgammon' }, { paint: 'hydria' }] },
    { id: 'touhu', region: 'asia', color: '#6a3a2a', cover: { s: 'touhu' }, mins: 3, sec: [{ pic: 'thguanvase' }, null, { pic: 'thscreen' }, null, null], figs: { m0: { svg: 'touhuPot' }, m1: { svg: 'touhuSeat' }, m2: { svg: 'touhuTimeline' } }, refs: ['Liji (Book of Rites), “Touhu”; Da Dai Liji, “Touhu”', 'Zuozhuan, Duke Zhao, 12th year', 'Sima Guang, Touhu xinge (11th century)', 'Tanaka Kikusuke, Tōko shinan (1770)', 'Cleveland Museum of Art, 1957.65 (arrow vase); The Metropolitan Museum of Art, 2006.430 (table screen)', 'Wikipedia, “Touhu”, “投壺”'], links: [{ g: 'carrom' }, { g: 'crokinole' }, { g: 'hockey' }] },
    { id: 'mutorere', region: 'americas', color: '#5a3a24', cover: { s: 'mutorere' }, mins: 3, sec: [null, null, null, null, null], figs: { m0: { svg: 'mutoBoard' }, m1: { svg: 'mutoMoves' }, m2: { svg: 'mutoTimeline' } }, refs: ['Te Ara – the Encyclopedia of New Zealand, “Cards, board games and puzzles”', 'E. Best, Games and Pastimes of the Maori (Wellington, 1925)', 'H. J. R. Murray, A History of Board-Games Other Than Chess (1952)', 'P. D. Straffin, “Position Graphs for Pong Hau K’i and Mu Torere”, Mathematics Magazine 68 (1995)', 'Wikipedia, “Mū tōrere”'], links: [{ g: 'konane' }, { g: 'checkers' }] },
    { id: 'bigshogi', region: 'asia', color: '#6a4a24', cover: { s: 'bigshogi' }, mins: 3, sec: [{ ex: 'kofukuji' }, null, { pic: 'bsdaikoku' }, null, { paint: 'shogi' }], figs: { m0: { svg: 'bsSizes' }, m1: { svg: 'bsLion' }, m2: { svg: 'bsTimeline' } }, refs: ['『二中歴』/ Nichūreki (early Kamakura period)', '『異制庭訓往来』/ Isei teikin ōrai (14th century)', '『象戯六種之図式』/ Shōgi rokushu no zushiki; 『諸象戯図式』/ Shōgi zushiki (1694)', 'G. F. Hodges, Middle Shogi Manual (1976)', 'Wikipedia, “中将棋” (ja), “Chu shogi”, “Shogi variant”', 'The Metropolitan Museum of Art, Okumura Toshinobu, Daikoku and Shoki Playing Chess (JP817)'], links: [{ g: 'shogi' }, { ex: 'kofukuji' }, { paint: 'shogi' }] },
    { id: 'women', region: 'europe', color: '#5a3a5a', cover: { s: 'women' }, mins: 3, sec: [{ paint: 'mirror' }, { paint: 'sugoroku' }, { paint: 'hermans' }, null, { paint: 'gojo' }], figs: { m0: { svg: 'womenWC' }, m1: { svg: 'womenSystems' }, m2: { svg: 'womenTimeline' } }, refs: ['Wikipedia, “Women in chess”; “Vera Menchik”', 'E. Winter, “Chess and Women”, Chess Notes (Illustrated London News, 27 November and 4 December 1847)', 'ウィキペディア「女流棋士 (将棋)」「女流棋士 (囲碁)」', 'Cleveland Museum of Art, Mirror case with lovers playing chess (1940.1200); The Metropolitan Museum of Art, Utagawa Toyokuni I, girls playing sugoroku (JP2401); Rijksmuseum, photographs by F. Hermans, Rotterdam (RP-F-F00753-G), and of two women playing go (RP-F-F01161-K)'], links: [{ g: 'chess' }, { g: 'go' }, { g: 'shogi' }, { paint: 'mirror' }] },
    { id: 'problems', region: 'asia', color: '#3a4a5e', cover: { s: 'problems' }, mins: 3, sec: [{ paint: 'shogi' }, null, { paint: 'problem' }, { paint: 'gothink' }, null], figs: { m0: { svg: 'probShogi' }, m1: { svg: 'probChess' }, m2: { svg: 'probGo' } }, refs: ['伊藤宗看『将棋無双』（1734）・伊藤看寿『将棋図巧』（1755）', 'Wikipedia（日本語）「詰将棋」「将棋図巧」', 'Wikipedia, “Shatranj” (manṣūbāt, the Dilārām problem), “Chess problem”', 'Wikipedia, “Igo Hatsuyōron”; Xuanxuan Qijing (1349)', 'Rijksmuseum, The Problem (RP-F-F10674); Playing Go (RP-F-2001-7-1557B-22)'], links: [{ g: 'shogi' }, { g: 'chess' }, { g: 'go' }, { paint: 'problem' }] },
    { id: 'sunjang', region: 'asia', color: '#2e3a4a', cover: { s: 'sunjang' }, mins: 3, sec: [{ paint: 'goryeo' }, { pic: 'sjboard' }, null, { paint: 'weiqi' }, null], figs: { m0: { svg: 'sunjangBoard' }, m1: { svg: 'sunjangCompare' }, m2: { svg: 'sunjangTimeline' } }, refs: ['Korea Baduk Association, “History of Korean Baduk”', 'Wikipedia, “Go variants” (Sunjang baduk, Tibetan go, classical Chinese go), “History of Go”, “巡將圍棋”', 'A. West, “Tibetan Go” (BabelStone, 2006): mig mangs, “many eyes”', 'The Metropolitan Museum of Art, Books and Scholars’ Possessions (2005.385); The Cleveland Museum of Art, 1917.356'], links: [{ g: 'go' }, { g: 'janggi' }, { paint: 'goryeo' }, { paint: 'weiqi' }] },
    { id: 'gowest', region: 'europe', color: '#2a4a5a', cover: { s: 'gowest' }, mins: 3, sec: [null, { paint: 'gojo' }, null, { pic: 'ratingsgo' }, { paint: 'gothink' }], figs: { m0: { svg: 'gwTerms' }, m1: { svg: 'gwRoute' }, m2: { svg: 'gwTimeline' } }, refs: ['T. Hyde, De Ludis Orientalibus (Oxford, 1694)', 'O. Korschelt, „Das japanisch-chinesische Spiel Go, ein Konkurrent des Schach“, Mitteilungen der Deutschen Gesellschaft für Natur- und Völkerkunde Ostasiens (1880–81)', 'E. Lasker, Go and Go-Moku (1934)', 'British Go Association, “Early History of Go in Britain” (after F. Pratesi, Eurogo)', 'Wikipedia, “History of Go”, “Oskar Korschelt”, “Edward Lasker”, “American Go Association”, “European Go Federation”'], links: [{ g: 'go' }, { g: 'gomoku' }, { paint: 'gojo' }, { paint: 'gothink' }] },
    { id: 'baghdad', region: 'mea', color: '#5a2a3a', cover: { s: 'baghdad' }, mins: 3, sec: [{ pic: 'bgdknight' }, null, { ex: 'nishapur' }, { pic: 'bgdnard' }, { paint: 'shahnama' }], figs: { m0: { svg: 'bgdPieces' }, m1: { svg: 'bgdTabiya' }, m2: { svg: 'bgdTimeline' } }, refs: ['Ibn al-Nadīm, al-Fihrist (988), on the chess books of al-ʿAdlī, al-Rāzī, al-Ṣūlī and al-Lajlāj', 'al-Masʿūdī, Murūj al-dhahab (10th century), tr. A. Sprenger, El-Masʿūdī’s Historical Encyclopaedia, entitled “Meadows of Gold and Mines of Gems” (1841)', 'H. J. R. Murray, A History of Chess (1913)', 'Encyclopaedia Iranica, “Wizārišn ī čatrang ud nihišn ī nēw-ardaxšīr”', 'The Metropolitan Museum of Art, Chess Piece, Knight (69.64); Folios from the First Small Shahnama (34.24.1, 34.24.2); Shahnama of Shah Tahmasp (1970.301.71); Chess Set (1971.193a–ff)', 'Wikipedia, “Shatranj”, “Abu Bakr al-Suli”, “Al-Adli ar-Rumi”, “Nard (game)”'], links: [{ g: 'chess' }, { g: 'backgammon' }, { ex: 'nishapur' }, { paint: 'shahnama' }] },
    { id: 'homoludens', region: 'europe', color: '#3a3a5e', cover: { s: 'homoludens' }, mins: 3, sec: [{ paint: 'braekel' }, { paint: 'hydria' }, { paint: 'pvl' }, null, { paint: 'teniers' }], figs: { m0: { svg: 'homoFour' }, m1: { svg: 'homoAxis' }, m2: { svg: 'homoTimeline' } }, refs: ['J. Huizinga, Homo Ludens: Proeve eener bepaling van het spel-element der cultuur (1938); English tr. 1949', 'R. Caillois, Les jeux et les hommes: le masque et le vertige (1958); English tr. Man, Play and Games (1961)', 'K. Salen & E. Zimmerman, Rules of Play: Game Design Fundamentals (2003)', 'Wikipedia, “Homo Ludens”, “Man, Play and Games”, “Magic circle (games)”'], links: [{ g: 'chess' }, { g: 'backgammon' }, { g: 'ludo' }, { room: 'chance' }, { paint: 'hydria' }] },
  ];
  // pictures shown only beside a story's paragraph (not in another room): a museum's open-access photo (CC0), linked to the museum's page.
  // The name, in each language, is MUSEUM_READ_T[lang].pic[id]. Files images/atlas/museum-story/pic/<id>.webp (≤ 960 px).
  const PIC = { tlvmirror: { cma: '1995.296' }, kotoboard: { cma: '1985.269' }, homerbg: { cma: '1942.1484' }, trictrac: { cma: '1958.373' }, gametable: { cma: '1953.284' }, kota: { cma: '1978.71' }, mehenturtle: { met: 545801 }, mehenlion: { met: 547479 }, mehenbarque: { met: 557792 }, houndsset: { met: 543867 }, houndspins: { met: 543867 }, houndssmall: { met: 561802 }, dominocma: { cma: '2025.104' }, dominocape: { met: 90514 }, dominobook: { met: 910304 }, kriegalea: { rijks: 'RP-P-OB-81.843' }, kriegtin: { rijks: 'NG-NM-3501' }, kriegprussian: { rijks: 'NG-NM-11127' }, threemerelle: { rijks: 'RP-P-2023-61-18' }, goshunman: { met: 54726 }, gohirado: { met: 48871 }, giftamber: { met: 199925 }, giftvenice: { met: 469715 }, giftindia: { met: 453214 }, komasurimono: { rijks: 'RP-P-1958-546' }, clocksand: { met: 191871 }, clockclaudet: { met: 306323 }, seanooms: { met: 381311 }, seachart: { rijks: 'NG-501-32' }, notecessolis: { met: 749108 }, diceastra: { met: 256148 }, dicesticks: { met: 544500 }, dicerome: { met: 246446 }, pztangrambook: { rijks: 'RP-P-2004-482' }, pzivorybox: { rijks: 'AK-NM-7009' }, ratingsgo: { rijks: 'RP-F-2001-7-1570-18' }, ratingschess: { met: 267247 }, clubsvienna: { met: 649916 }, slvdraughtsbox: { met: 199932 }, travelbox: { met: 469716 }, travelleather: { met: 199932 }, travelwalnut: { rijks: 'BK-NM-1010-276' } , rithmotarocchi: { cma: '1924.432.25' }, rithmodelaune: { met: 399346 }, lacquercabinet: { met: 57585 }, lacquerincense: { met: 57705 }, lacquerivory: { met: 203005 }, rbboxboard: { met: 199971 }, yutgenre: { met: 955314 } , blindphilidor: { met: 423124 }, bowllacrosse: { met: 319049 } , petteiakalpis: { met: 255193 }, petteialekythos: { met: 255123 }, alfrook: { met: 452619 }, alfdice: { met: 449310 }, seegacairo: { rijks: 'RP-P-1904-3133' }, thguanvase: { cma: '1957.65' }, thscreen: { met: 73372 }, sjboard: { met: 73134 }, bgdknight: { met: 452038 }, bgdnard: { met: 449001 }, bsdaikoku: { met: 37261 } };
  const picUrl = id => { const P = PIC[id] || {}; return P.cma ? 'https://www.clevelandart.org/art/' + P.cma : P.rijks ? 'https://www.rijksmuseum.nl/en/collection/' + P.rijks : 'https://www.metmuseum.org/art/collection/search/' + P.met; };   // (rijks: the Rijksmuseum, 2026-11-27)
  const src = p => p.pic ? `../images/atlas/museum-story/pic/${p.pic}.webp?v=1` : p.s ? `../images/atlas/museum-story/${p.s}.webp?v=1` : p.g ? `../images/atlas/${p.g}.webp` : p.ex ? `../images/atlas/ex/${p.ex}.webp` : `../images/atlas/paint/${p.paint}-t.webp?v=1`;
  const ga = p => p && p.g && !p.s ? ' ga' : '';   // (a cover from the game's own art: a transparent icon, shown whole on the story's colour)
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let host = null, ctx = null, lang = 'ja', cur = null, qs = null, region = (() => { try { return localStorage.getItem('atlas-read-region') || 'all'; } catch (e) { return 'all'; } })();
  const T = () => window.MUSEUM_READ_T || {};
  const tx = () => T()[lang] || T().en || {};
  const u = k => (tx().ui && tx().ui[k]) || ((T().en || {}).ui || {})[k] || k;
  const st = id => tx()[id] || (T().en || {})[id] || {};
  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? o[k] : '');
  const stamps = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const MK = ids => { try { if (window.AtlasMuseum && AtlasMuseum.mark) AtlasMuseum.mark('read', ids, STORIES.length); } catch (e) {} };   // (館内スタンプ帳)
  const setStamp = id => { const s = stamps(); s[id] = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} MK(id); };
  const nm = (k, id) => (tx()[k] || {})[id] || ((T().en || {})[k] || {})[id] || id;
  const exName = id => nm('ex', id), paintName = id => nm('paint', id), picName = id => nm('pic', id);
  const gName = id => { const g = ((ctx && ctx.games) || []).find(q => q.id === id); return g && ctx.gname ? ctx.gname(g) : (cur && st(cur.id).game) || id; };
  // a painting: open the paintings room, then the work in its viewer
  // (2026-11-24 audit: a figure opened from a story brings the reader back) closing the painting or the case returns to the read room, the same
  // place in the story and the button that opened it
  function backTo(btn) { const y = scrollY, k = btn && (btn.dataset.paint ? `[data-paint="${btn.dataset.paint}"]` : btn.dataset.ex ? `[data-ex="${btn.dataset.ex}"]` : ''), cls = btn && btn.className.split(' ')[0];
    return () => { if (ctx.goRoom) ctx.goRoom('read', { replace: 1 }); setTimeout(() => { scrollTo(0, y); const b = btn && btn.isConnected ? btn : k && (document.querySelector(`.muroom[data-r="read"] .${cls}${k}`) || document.querySelector(`.muroom[data-r="read"] ${k}`)); if (b) b.focus({ preventScroll: true }); }, 60); }; }
  function openPaint(id, btn) { if (!ctx.goRoom) return; const back = backTo(btn); ctx.goRoom('paint', { replace: 1 }); let n = 0; const t = () => { if (window.AtlasPaint && document.querySelector('.muroom[data-r="paint"] .ptc')) { AtlasPaint.onClose = back; AtlasPaint.open(id); } else if (++n < 100) setTimeout(t, 100); }; t(); }
  function openEx(id, btn) { if (!ctx.goEx) return; const back = backTo(btn); ctx.goEx(id); let n = 0; const t = () => { if (window.AtlasGallery) AtlasGallery.onClose = back; else if (++n < 100) setTimeout(t, 100); }; t(); }
  // (2026-11-24 ユーザー: 地図や系統樹とのつながり) the story's game on the map and in the tree, when they have it
  function pickHtml(S) {
    const g = (S.links[0] || {}).g, M = window.AtlasMuseum; if (!g || !M || !M.pickIn || !(ctx.games || []).some(q => q.id === g)) return '';
    const inMap = window.ATLAS_MAP_DATA ? !!ATLAS_MAP_DATA[g] : true, inTree = window.AtlasTree ? AtlasTree.N.some(n => n[0] === g) : true;
    return [inMap && 'map', inTree && 'tree'].filter(Boolean).map(r => `<button type="button" class="chlk rm" data-pick="${r}" data-pg="${g}"><i>${esc(M.rname(r))}</i>${esc(gName(g))}</button>`).join('');
  }
  function linkHtml(L) {
    if (L.g) { const g = (ctx.games || []).find(q => q.id === L.g); if (!g && L.href) return `<button type="button" class="chlk" data-href="${L.href}"><i>${esc(u('game'))}</i>${esc(gName(L.g))}</button>`; return g ? `<button type="button" class="chlk" data-g="${L.g}"><i>${esc(u('game'))}</i>${esc(ctx.gname ? ctx.gname(g) : L.g)}</button>` : ''; }
    if (L.ex) return `<button type="button" class="chlk ex" data-ex="${L.ex}"><i>${esc(u('exhibit'))}</i>${esc(exName(L.ex))}</button>`;
    if (L.paint) return `<button type="button" class="chlk pt" data-paint="${L.paint}"><i>${esc(u('art'))}</i>${esc(paintName(L.paint))}</button>`;
    return `<button type="button" class="chlk rm" data-room="${L.room}"><i>${esc(u('room'))}</i>${esc(u('room_' + L.room))}</button>`;
  }
  /* ---------- (2026-11-24 ユーザー: 画像なども使って読みやすく) figures inside an article: a museum piece, a painting, a story picture,
     or a diagram drawn here (svg) — each with its caption from the language's more[k].cap ---------- */
  // (2026-11-24, story 29) a mahjong tile in plain SVG: kind m (characters) / p (dots) / s (bamboo) / z (an honour or flower, n = its character)
  const MJ_NUM = '一二三四五六七八九', MJ_PAT = [[[.5, .5]], [[.5, .27], [.5, .73]], [[.25, .2], [.5, .5], [.75, .8]], [[.3, .27], [.7, .27], [.3, .73], [.7, .73]], [[.3, .22], [.7, .22], [.5, .5], [.3, .78], [.7, .78]],
    [[.3, .2], [.7, .2], [.3, .5], [.7, .5], [.3, .8], [.7, .8]], [[.2, .14], [.5, .26], [.8, .38], [.3, .62], [.7, .62], [.3, .86], [.7, .86]], [[.3, .14], [.7, .14], [.3, .38], [.7, .38], [.3, .62], [.7, .62], [.3, .86], [.7, .86]],
    [[.2, .18], [.5, .18], [.8, .18], [.2, .5], [.5, .5], [.8, .5], [.2, .82], [.5, .82], [.8, .82]]];
  function mjTile(x, y, w, h, kind, n, col) {
    let g = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3.5" fill="#fbf8ee" stroke="#9a9280" stroke-width="1"/><rect x="${x}" y="${y + h - 4}" width="${w}" height="4" rx="2" fill="#1d7a52"/>`;
    const ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 9;
    if (kind === 'm') g += `<text x="${x + w / 2}" y="${y + h * .4}" font-size="13" font-weight="800" fill="#1d1b22" text-anchor="middle">${MJ_NUM[n - 1]}</text><text x="${x + w / 2}" y="${y + h * .78}" font-size="13" font-weight="800" fill="#c62828" text-anchor="middle">萬</text>`;
    else if (kind === 'p' || kind === 's') { const P = MJ_PAT[n - 1], r = n === 1 ? iw * .32 : n <= 4 ? iw * .17 : iw * .13;
      P.forEach(([u, v], q) => { const cx = ix + u * iw, cy = iy + v * ih, c = kind === 'p' ? (n === 5 && q === 2 || n === 1 ? '#c62828' : q % 2 ? '#c62828' : '#1b4fa0') : (n === 1 || (n === 5 || n === 9) && q === 4 || n === 7 && q === 0 ? '#c62828' : '#14864a');
        g += kind === 'p' ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="${n === 1 ? 2.2 : 1.5}"/><circle cx="${cx}" cy="${cy}" r="${r * .35}" fill="${c}"/>` : `<rect x="${cx - r * .55}" y="${cy - r * 1.15}" width="${r * 1.1}" height="${r * 2.3}" rx="${r * .4}" fill="${c}"/>`; }); }
    else g += `<text x="${x + w / 2}" y="${y + h * .62}" font-size="${w > 25 ? 16 : 14}" font-weight="800" fill="${col || '#1d1b22'}" text-anchor="middle">${n}</text>`;
    return g;
  }
  const mjL = k => ((st('mahjong').figL || {})[k]) || [];
  // agon: the 91-cell board (a hexagon of side 6: the throne and five rings round it), pointy-top cells at axial (q, r) — the cells, the rings' colours, the throne's star, and P(q, r) → [x, y]
  const agonHex = (u, ox, oy, fade) => { const R = u / Math.sqrt(3), P = (q, r) => [ox + (q + r / 2) * u, oy + r * u * Math.sqrt(3) / 2], ring = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
    const hx = (x, y, rr) => 'M' + [0, 1, 2, 3, 4, 5].map(k => { const a = (-90 + 60 * k) * Math.PI / 180; return `${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`; }).join('L') + 'Z';
    let g = `<path d="${hx(ox, oy, u * 5.68)}" transform="rotate(30 ${ox} ${oy})" fill="#5a1e14"/>`;
    for (let r = -5; r <= 5; r++) for (let q = Math.max(-5, -5 - r); q <= Math.min(5, 5 - r); q++) { const k = ring(q, r), [x, y] = P(q, r);
      g += `<path d="${hx(x, y, R - .6)}" fill="${k === 0 ? '#1f5a3a' : k % 2 ? (fade ? '#d8a49a' : '#a8322a') : (fade ? '#f8f1e4' : '#efe3c8')}" stroke="#c9a24a" stroke-width=".8"/>`; }
    const [cx, cy] = P(0, 0); g += `<path d="M${cx} ${cy - R * .62}L${cx + R * .54} ${cy + R * .31}L${cx - R * .54} ${cy + R * .31}ZM${cx} ${cy + R * .62}L${cx + R * .54} ${cy - R * .31}L${cx - R * .54} ${cy - R * .31}Z" fill="#d9b04a"/>`;
    const pc = (q, r, kind, op) => { const [x, y] = P(q, r), w = kind === 1 || kind === 2, f = w ? '#f4ecd8' : '#2a2220', s = w ? '#8a7a5a' : '#000', o = op ? ` opacity="${op}"` : '';
      if (kind === 2 || kind === 4) return `<path d="${hx(x, y, R * .82)}" fill="${f}" stroke="${s}" stroke-width="1.4"${o}/><path d="M${x - R * .42} ${y + R * .22}L${x - R * .48} ${y - R * .3}L${x - R * .2} ${y - R * .05}L${x} ${y - R * .4}L${x + R * .2} ${y - R * .05}L${x + R * .48} ${y - R * .3}L${x + R * .42} ${y + R * .22}Z" fill="${w ? '#2a2220' : '#f4ecd8'}"${o}/>`;
      return `<circle cx="${x}" cy="${y}" r="${R * .72}" fill="${f}" stroke="${s}" stroke-width="1.4"${o}/><circle cx="${x}" cy="${y}" r="${R * .4}" fill="none" stroke="${w ? '#c8b88f' : '#4a3e38'}" stroke-width="1"${o}/>`; };
    return { g, P, R, pc, hx, ring }; };
  // (2026-11-27, story 64) a line of text broken to fit a width: CJK/kana/hangul count as 1em, Devanagari .62em, Arabic .5em, others .56em
  // (Arabic lines: right-to-left inside, still starting at the same left edge — text-anchor end is the left end of an rtl line)
  const diceRtl = t => /[\u0600-\u06ff]/.test(String(t || '')) ? ' direction="rtl" text-anchor="end"' : '';
  const diceWrap = (t, maxw, fs) => { t = String(t || ''); const cw = c => /[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1 : /[\u0900-\u097f]/.test(c) ? .62 : /[\u0600-\u06ff]/.test(c) ? .5 : .56, wd = s => [...s].reduce((a, c) => a + cw(c), 0) * fs;
      const out = []; let cur = ''; const sp = /[\u3000-\u9fff\uac00-\ud7af]/.test(t) && !/ /.test(t) ? [...t] : t.split(/(?<= )/);
      sp.forEach(w => { if (cur && wd(cur + w) > maxw) { out.push(cur.trim()); cur = w.trimStart(); } else cur += w; }); if (cur.trim()) out.push(cur.trim()); return out; };
  // (story 66, ratings) a line of text in a diagram, broken to fit maxW px at font size fs (CJK by the character, other scripts by the word)
  const rtWrap = (t, maxW, fs) => { t = String(t || ''); const cj = /[⺀-鿿　-ヿ＀-￯]/, cw = c => (cj.test(c) || /[가-힯]/.test(c) ? 1 : /[ऀ-ॿ]/.test(c) ? .62 : /[Ѐ-ӿ]/.test(c) ? .6 : /[A-Z]/.test(c) ? .66 : .55) * fs;
    const tk = t.match(/[⺀-鿿　-ヿ＀-￯]|[^\s⺀-鿿　-ヿ＀-￯]+\s*|\s+/g) || [], out = []; let cur = '', w = 0;
    tk.forEach(k => { const kw = [...k].reduce((a, c) => a + cw(c), 0); if (cur && w + kw > maxW && !/^[、。，．）」』%]/.test(k)) { out.push(cur.trim()); cur = ''; w = 0; } cur += k; w += kw; });
    if (cur.trim()) out.push(cur.trim()); return out; };
  // (2026-11-27, story 71) a tiger piece (orange, striped) and a goat piece (cream), for the tiger-and-goat boards below
  const huntTiger = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d0782a" stroke="#6a3010" stroke-width="1.6"/><path d="M${x - r * .55} ${y - r * .5}l${r * .3} ${r * .35}M${x + r * .55} ${y - r * .5}l${-r * .3} ${r * .35}M${x} ${y - r * .75}v${r * .4}" stroke="#3a1a08" stroke-width="${r * .16}" stroke-linecap="round"/>`;
  const huntGoat = (x, y, r, op) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fbf6ea" stroke="#8a7a5a" stroke-width="1.5"${op ? ` opacity="${op}"` : ''}/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="none" stroke="#c8b898" stroke-width="1"${op ? ` opacity="${op}"` : ''}/>`;
  // the 5 × 5 lattice of bagh-chal: lines along rows and columns, diagonals through the points where column + row is even (as on alquerque)
  const huntLattice = (x0, y0, C, n, col) => { let s = ''; const X = c => x0 + c * C, Y = r => y0 + r * C, L = (a, b, c, d) => `<line x1="${X(a)}" y1="${Y(b)}" x2="${X(c)}" y2="${Y(d)}" stroke="${col}" stroke-width="1.8"/>`;
      for (let k = 0; k < n; k++) s += L(0, k, n - 1, k) + L(k, 0, k, n - 1);
      for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) s += (c + r) % 2 ? L(c + 1, r, c, r + 1) : L(c, r, c + 1, r + 1);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) s += `<circle cx="${X(c)}" cy="${Y(r)}" r="3" fill="${col}"/>`; return s; };
  const DIAG = {
    // the twenty squares, the five rosettes, and one player's road (1 → 14) as the reconstructed rules run it
    urBoard: () => { const C = 46, X0 = 12, Y0 = 12, ex = (r, c) => r === 1 || c < 4 || c > 5, ros = [[0, 0], [2, 0], [1, 3], [0, 6], [2, 6]];
      const road = [[2, 3], [2, 2], [2, 1], [2, 0], [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [2, 7], [2, 6]], cx = c => X0 + c * C + C / 2, cy = r => Y0 + r * C + C / 2;
      let g = '';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if (ex(r, c)) { const R = ros.some(([a, b]) => a === r && b === c);
        g += `<rect x="${X0 + c * C + 1.5}" y="${Y0 + r * C + 1.5}" width="${C - 3}" height="${C - 3}" rx="6" fill="${R ? '#f4e2b8' : '#fbf6ea'}" stroke="#2f4a6e" stroke-width="2"/>`;
        if (R) { let f = ''; for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; f += `<ellipse cx="${cx(c) + Math.cos(t) * 9}" cy="${cy(r) + Math.sin(t) * 9}" rx="7" ry="3.6" transform="rotate(${k * 45} ${cx(c) + Math.cos(t) * 9} ${cy(r) + Math.sin(t) * 9})" fill="#c0503a"/>`; } g += f + `<circle cx="${cx(c)}" cy="${cy(r)}" r="4.5" fill="#2f4a6e"/>`; } }
      g += `<defs><marker id="urA" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2f7d4a"/></marker></defs><polyline points="${road.map(([r, c]) => cx(c) + ',' + cy(r)).join(' ')}" fill="none" stroke="#2f7d4a" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" opacity=".7" marker-end="url(#urA)"/>`;
      g += road.map(([r, c], i) => `<circle cx="${X0 + c * C + 13}" cy="${Y0 + r * C + 13}" r="11.5" fill="#2f7d4a" stroke="#fff" stroke-width="1.5"/><text x="${X0 + c * C + 13}" y="${Y0 + r * C + 18.6}" font-size="15.5" font-weight="800" fill="#fff" text-anchor="middle">${i + 1}</text>`).join('');
      return `<svg viewBox="0 0 ${X0 * 2 + C * 8} ${Y0 * 2 + C * 3}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the liubo board's lines: a square in the middle with a T on each side, an L facing each T from the edge, a V in each corner
    tlv: () => { const S = 240, m = S / 2, k = 34, st = 'stroke="#5a2a18" stroke-width="5" fill="none" stroke-linecap="square"'; let g = `<rect x="6" y="6" width="${S - 12}" height="${S - 12}" rx="10" fill="#e9d3a6" stroke="#5a2a18" stroke-width="3"/><rect x="${m - k}" y="${m - k}" width="${k * 2}" height="${k * 2}" ${st}/>`;
      for (let q = 0; q < 4; q++) { const R = `transform="rotate(${q * 90} ${m} ${m})"`;
        g += `<path d="M${m} ${m - k}V${m - k - 18}M${m - 16} ${m - k - 18}H${m + 16}" ${st} ${R}/>`;   // T
        g += `<path d="M${m - 16} ${20}V${36}H${m + 16}" ${st} ${R}/>`;   // L
        g += `<path d="M${22} ${48}L${22} ${22}L${48} ${22}" ${st} ${R}/>`; }   // V
      g += `<circle cx="${m}" cy="${m}" r="9" fill="#5a2a18"/>`;
      return `<svg viewBox="0 0 ${S} ${S}" role="img" style="font-family:inherit;max-width:300px;margin:0 auto">${g}</svg>`; },
    // a tabula board: 24 points in two rows of 12, a bar in the middle; both players run the same road (the arrow)
    tabula: () => { const W = 360, H = 220, x0 = 14, w = (W - 28 - 16) / 12, t = 82; let g = `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="10" fill="#e8d2a6" stroke="#5b4a2e" stroke-width="3"/><rect x="${W / 2 - 8}" y="8" width="16" height="${H - 16}" fill="#5b4a2e"/>`;
      for (let i = 0; i < 12; i++) { const x = x0 + i * w + (i >= 6 ? 16 : 0), c = i % 2 ? '#7a3a2a' : '#2f4a3a';
        g += `<path d="M${x + 1} 12L${x + w / 2} ${12 + t}L${x + w - 1} 12Z" fill="${c}"/><path d="M${x + 1} ${H - 12}L${x + w / 2} ${H - 12 - t}L${x + w - 1} ${H - 12}Z" fill="${i % 2 ? '#2f4a3a' : '#7a3a2a'}"/>`; }
      g += `<defs><marker id="tbA" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c98a1a"/></marker></defs><path d="M${x0 + 4} ${H / 2 - 18}H${W - x0 - 22}Q${W - x0 - 4} ${H / 2} ${W - x0 - 22} ${H / 2 + 18}H${x0 + 14}" fill="none" stroke="#c98a1a" stroke-width="5" stroke-linecap="round" marker-end="url(#tbA)"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // a ban-sugoroku board: 12 points a side and the middle divider; white and black run opposite ways round it
    bansugo: () => { const W = 360, H = 210, x0 = 14, w = (W - 28 - 16) / 12; let g = `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="8" fill="#5a2e1c" stroke="#3a1c10" stroke-width="3"/><rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="4" fill="#ecd3a2"/><rect x="${W / 2 - 8}" y="10" width="16" height="${H - 20}" fill="#5a2e1c"/>`;
      for (let i = 0; i < 12; i++) { const x = x0 + i * w + (i >= 6 ? 16 : 0) + w / 2; g += `<rect x="${x - 7}" y="16" width="14" height="44" rx="7" fill="#c9a06a"/><rect x="${x - 7}" y="${H - 60}" width="14" height="44" rx="7" fill="#c9a06a"/>`; }
      const arr = (y, rev, c) => `<path d="${rev ? `M${W - 30} ${y}H40` : `M30 ${y}H${W - 40}`}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" marker-end="url(#bs${c === '#fff' ? 'W' : 'B'})"/>`;
      g += `<defs><marker id="bsW" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker><marker id="bsB" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#222"/></marker></defs>`;
      g += `<rect x="24" y="${H / 2 - 30}" width="${W - 48}" height="60" rx="10" fill="rgba(90,46,28,.55)"/>` + arr(H / 2 - 13, false, '#fff') + arr(H / 2 + 13, true, '#222');
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // two 5×5 boards: the fers's reach (one square diagonally) and the modern queen's (any distance in eight directions)
    queenMoves: () => { const C = 26, N = 7, pad = 10, B = C * N, W = pad * 3 + B * 2, H = pad * 2 + B + 26; let g = '';
      const board = (ox, full) => { let s = ''; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) s += `<rect x="${ox + c * C}" y="${pad + r * C}" width="${C}" height="${C}" fill="${(r + c) % 2 ? '#c9a77a' : '#f2e3c6'}"/>`;
        const m = 3; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const dr = r - m, dc = c - m, ok = (dr || dc) && (full ? (dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc)) : (Math.abs(dr) === 1 && Math.abs(dc) === 1));
          if (ok) s += `<circle cx="${ox + c * C + C / 2}" cy="${pad + r * C + C / 2}" r="6" fill="#2a3a52" opacity=".75"/>`; }
        s += `<circle cx="${ox + m * C + C / 2}" cy="${pad + m * C + C / 2}" r="10" fill="#b0402a" stroke="#fff" stroke-width="2"/>`;
        return s + `<rect x="${ox}" y="${pad}" width="${B}" height="${B}" fill="none" stroke="#5a4632" stroke-width="2"/>`; };
      g += board(pad, false) + board(pad * 2 + B, true);
      return `<svg viewBox="0 0 ${W} ${H - 26}" role="img" style="font-family:inherit">${g}</svg>`; },
    // a senet board: 3 × 10, the S-shaped road, squares 26–30 marked
    senet: () => { const C = 34, x0 = 10, y0 = 10, W = x0 * 2 + C * 10, H = y0 * 2 + C * 3; let g = `<rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="8" fill="#3a2a16"/>`;
      const pos = n => { const r = Math.floor((n - 1) / 10), k = (n - 1) % 10, c = r === 1 ? 9 - k : k; return [x0 + c * C, y0 + r * C]; };
      const mark = { 15: '☥', 26: '⌂', 27: '≈', 28: 'III', 29: 'II', 30: '☉' };
      for (let n = 1; n <= 30; n++) { const [x, y] = pos(n), sp = n >= 26 || n === 15; g += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${C - 3}" height="${C - 3}" rx="3" fill="${n === 27 ? '#8fb6d8' : sp ? '#f2d98a' : '#ead7b0'}"/>`;
        g += sp ? `<text x="${x + C / 2}" y="${y + C / 2 + 6}" font-size="${n === 26 ? 18 : 15}" font-weight="800" fill="#5a3a12" text-anchor="middle">${mark[n]}</text>` : (n === 1 || n % 5 === 0) ? `<text x="${x + 4}" y="${y + 15}" font-size="14.5" font-weight="700" fill="#8a7450">${n}</text>` : ''; }
      const pts = []; for (let n = 1; n <= 30; n++) { const [x, y] = pos(n); pts.push((x + C / 2) + ',' + (y + C / 2 + (n >= 26 || n === 15 ? 10 : 6))); }
      g += `<defs><marker id="snA" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b0402a"/></marker></defs><polyline points="${pts.slice(0, 26).join(' ')}" fill="none" stroke="#b0402a" stroke-width="2.5" stroke-linejoin="round" opacity=".6" marker-end="url(#snA)"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the Lewis chessmen by kind (kings, queens, bishops, knights, warders, pawns), with the chess letters as labels
    lewisCount: () => { const n = [['K', 8], ['Q', 8], ['B', 16], ['N', 15], ['R', 12], ['P', 19]], W = 320, H = 150, bw = 36, gap = (W - 30 - bw * 6) / 5; let g = '';
      n.forEach(([k, v], i) => { const x = 15 + i * (bw + gap), h = v / 19 * 96, y = 112 - h;
        g += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="5" fill="#3e4a5c"/><text x="${x + bw / 2}" y="${y - 6}" font-size="14.5" font-weight="800" fill="#2b2a28" text-anchor="middle">${v}</text><text x="${x + bw / 2}" y="134" font-size="20" fill="#2b2a28" text-anchor="middle">${'♔♕♗♘♖♙'[i]}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><line x1="8" y1="112.5" x2="${W - 8}" y2="112.5" stroke="#b8ad98" stroke-width="1.5"/>${g}</svg>`; },
    // the Ballinderry board as holes (7 × 7, centre and corners marked) with a brandubh start: king, 4 defenders, 8 attackers
    brandubh: () => { const C = 30, N = 7, o = 14, W = o * 2 + C * N; let g = `<rect x="3" y="3" width="${W - 6}" height="${W - 6}" rx="10" fill="#7a5530"/><rect x="9" y="9" width="${W - 18}" height="${W - 18}" rx="7" fill="none" stroke="#5a3c20" stroke-width="2"/>`;
      const at = (r, c) => [o + c * C + C / 2, o + r * C + C / 2], m = 3, k = (r, c) => r + ',' + c;
      const def = new Set([k(2, 3), k(4, 3), k(3, 2), k(3, 4)]), att = new Set([k(0, 3), k(1, 3), k(5, 3), k(6, 3), k(3, 0), k(3, 1), k(3, 5), k(3, 6)]);
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const [x, y] = at(r, c), sp = (r === m && c === m) || ((r === 0 || r === 6) && (c === 0 || c === 6));
        if (sp) g += `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#f2d98a" stroke-width="2.5"/>`;
        g += `<circle cx="${x}" cy="${y}" r="4" fill="#3a2410"/>`;
        if (r === m && c === m) g += `<circle cx="${x}" cy="${y}" r="9" fill="#f6ecd2" stroke="#3a2410" stroke-width="1.5"/><text x="${x}" y="${y + 4.5}" font-size="12" font-weight="800" fill="#3a2410" text-anchor="middle">♔</text>`;
        else if (def.has(k(r, c))) g += `<circle cx="${x}" cy="${y}" r="8" fill="#f6ecd2" stroke="#3a2410" stroke-width="1.5"/>`;
        else if (att.has(k(r, c))) g += `<circle cx="${x}" cy="${y}" r="8" fill="#1f1a16" stroke="#e8d7b0" stroke-width="1.2"/>`; }
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit">${g}</svg>`; },
    // tablut as Linnaeus noted it: 9 × 9, the king on the throne, 8 Swedes, 16 Muscovites; the king wins on any edge square
    tablut: () => { const C = 26, N = 9, o = 8, W = o * 2 + C * N; let g = '';
      const k = (r, c) => r + ',' + c, def = new Set(), att = new Set();
      [2, 3, 5, 6].forEach(i => { def.add(k(i, 4)); def.add(k(4, i)); });
      [3, 4, 5].forEach(i => { att.add(k(0, i)); att.add(k(8, i)); att.add(k(i, 0)); att.add(k(i, 8)); }); [k(1, 4), k(7, 4), k(4, 1), k(4, 7)].forEach(x => att.add(x));
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const x = o + c * C, y = o + r * C, edge = r === 0 || c === 0 || r === 8 || c === 8, th = r === 4 && c === 4;
        g += `<rect x="${x}" y="${y}" width="${C}" height="${C}" fill="${th ? '#e2b85c' : edge ? '#d9e6c8' : '#f2e3c6'}" stroke="#a88c62" stroke-width="1"/>`;
        const cx = x + C / 2, cy = y + C / 2;
        if (th) g += `<circle cx="${cx}" cy="${cy}" r="10" fill="#fff8e6" stroke="#3a2a16" stroke-width="1.6"/><text x="${cx}" y="${cy + 5}" font-size="13" font-weight="800" fill="#3a2a16" text-anchor="middle">♔</text>`;
        else if (def.has(k(r, c))) g += `<circle cx="${cx}" cy="${cy}" r="8.5" fill="#fff8e6" stroke="#3a2a16" stroke-width="1.6"/>`;
        else if (att.has(k(r, c))) g += `<circle cx="${cx}" cy="${cy}" r="8.5" fill="#2f4f3a" stroke="#f2e3c6" stroke-width="1.2"/>`; }
      g += `<rect x="${o}" y="${o}" width="${C * N}" height="${C * N}" fill="none" stroke="#5a4632" stroke-width="2.5"/>`;
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the 63 squares of the Game of the Goose as a 9 × 7 spiral, outside in: geese green, bridge blue, hold-ups amber, setbacks red, 63 gold
    gooseSpiral: () => { const C = 34, X = 9, Y = 7, o = 6, W = o * 2 + C * X, H = o * 2 + C * Y, cells = []; let t = 0, b = Y - 1, l = 0, r = X - 1;
      while (t <= b && l <= r) { for (let c = l; c <= r; c++) cells.push([t, c]); t++; for (let q = t; q <= b; q++) cells.push([q, r]); r--; if (t <= b) { for (let c = r; c >= l; c--) cells.push([b, c]); b--; } if (l <= r) { for (let q = b; q >= t; q--) cells.push([q, l]); l++; } }
      const gz = new Set([5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59]), col = n => n === 63 ? '#a8741c' : gz.has(n) ? '#9cc27a' : n === 6 ? '#8fb6d8' : [19, 31, 52].includes(n) ? '#efc98a' : [42, 58].includes(n) ? '#e59a86' : '#f4ead2';
      let g = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="8" fill="#5a6e2a"/>`, pts = [];
      cells.forEach(([q, c], i) => { const n = i + 1, x = o + c * C, y = o + q * C; pts.push((x + C / 2) + ',' + (y + C / 2));
        g += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${C - 3}" height="${C - 3}" rx="4" fill="${col(n)}"${n === 63 ? ' stroke="#fff3cf" stroke-width="2"' : ''}/><text x="${x + C / 2}" y="${y + C / 2 + 4.5}" font-size="${n === 63 ? 15 : 13.5}" font-weight="800" fill="${n === 63 ? '#fff' : '#2b2a1c'}" text-anchor="middle">${n}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // why the first throw of 9 is special: geese every 9 squares (in steps of 4 and 5), so a 9 would chain straight to 63
    gooseNine: () => { const W = 340, H = 120, x0 = 14, sx = (W - 28) / 63, y = 78, X = n => x0 + n * sx; let g = `<line x1="${X(0)}" y1="${y}" x2="${X(63)}" y2="${y}" stroke="#8a7a5a" stroke-width="2"/>`;
      const gz = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
      for (let n = 0; n <= 63; n++) if (n % 9 === 0 || n === 63) g += `<text x="${X(n)}" y="${y + 26}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="middle">${n}</text>`;
      gz.forEach(n => { g += `<circle cx="${X(n)}" cy="${y}" r="5.5" fill="${n % 9 ? '#c9dcb4' : '#5a8a3a'}" stroke="#3a5a24" stroke-width="1.2"/>`; });
      for (let n = 0; n < 63; n += 9) g += `<path d="M${X(n)} ${y - 7} Q${X(n + 4.5)} ${y - 46} ${X(n + 9)} ${y - 7}" fill="none" stroke="#b0402a" stroke-width="2.2" marker-end="url(#gnA)"/>`;
      g += `<circle cx="${X(63)}" cy="${y}" r="8" fill="#e2b85c" stroke="#7a5a1a" stroke-width="1.5"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="gnA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b0402a"/></marker></defs>${g}</svg>`; },
    // shogi pieces: one colour for both sides, told apart by which way the point faces; the back of a pawn shows its promotion (と)
    shogiPieces: () => { const W = 330, H = 150; let g = '';
      const pc = (cx, cy, up, ch, red, s) => { const w = 54 * s, h = 64 * s, d = up ? 1 : -1, t = cy - d * h / 2, b = cy + d * h / 2, sh = cy - d * h * .22;
        const pts = [[cx, t], [cx + w * .4, sh], [cx + w / 2, b], [cx - w / 2, b], [cx - w * .4, sh]].map(p => p.join(',')).join(' ');
        return `<polygon points="${pts}" fill="#e8c98a" stroke="#7a5428" stroke-width="2" stroke-linejoin="round"/><text x="${cx}" y="${cy + d * 6 + 10 * s}" font-size="${28 * s}" font-weight="800" fill="${red ? '#b0302a' : '#2b1a0a'}" text-anchor="middle" transform="rotate(${up ? 0 : 180} ${cx} ${cy + 3})">${ch}</text>`; };
      g += pc(60, 76, true, '歩', false, 1) + pc(140, 76, false, '歩', false, 1);
      g += `<path d="M190 76h34" stroke="#8a7a5a" stroke-width="2.5" marker-end="url(#spA)"/>` + pc(270, 76, true, 'と', true, 1);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="spA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a7a5a"/></marker></defs>${g}</svg>`; },
    // the big shogi variants drawn to scale from one corner: 9×9 (40 pieces), 12×12 (92), 15×15 (130), 25×25 (354), 36×36 (804)
    shogiSizes: () => { const u = 6, o = 8, B = 36 * u, W = o * 2 + B + 128, H = o * 2 + B; const v = [[36, 804, '#efe2c4'], [25, 354, '#e2cc9c'], [15, 130, '#cfae72'], [12, 92, '#b88c4e'], [9, 40, '#6b4a24']]; let g = '';
      v.forEach(([n, p, f]) => { const s = n * u; g += `<rect x="${o}" y="${H - o - s}" width="${s}" height="${s}" fill="${f}" stroke="#5a3c1c" stroke-width="1.5"/>`; });
      v.forEach(([n, p, f], i) => { const y = o + 14 + i * 40, lx = o + B + 18; g += `<rect x="${lx}" y="${y - 12}" width="18" height="18" rx="3" fill="${f}" stroke="#5a3c1c" stroke-width="1.2"/><text x="${lx + 26}" y="${y + 3}" font-size="15.5" font-weight="800" fill="#2b2a28">${n}×${n}</text><text x="${lx + 26}" y="${y + 21}" font-size="14.5" fill="#5a4430">${p}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // a pachisi cross: four arms of 3 × 8 around the home square; one player's road: down the middle of their arm, round anticlockwise, back up the middle
    pachisiBoard: () => { const C = 14, o = 6, N = 19, W = o * 2 + C * N; let g = `<rect x="${o + C * 8}" y="${o + C * 8}" width="${C * 3}" height="${C * 3}" fill="#a0482a"/>`;
      const sq = (c, r) => `<rect x="${o + c * C}" y="${o + r * C}" width="${C}" height="${C}" fill="#f2e3c6" stroke="#b08a5a" stroke-width="1"/>`;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const inV = c >= 8 && c <= 10, inH = r >= 8 && r <= 10; if ((inV && (r < 8 || r > 10)) || (inH && (c < 8 || c > 10))) g += sq(c, r); }
      const P = (c, r) => [o + c * C + C / 2, o + r * C + C / 2], pts = [];
      for (let r = 11; r <= 18; r++) pts.push(P(9, r));
      for (let r = 18; r >= 11; r--) pts.push(P(10, r)); for (let c = 11; c <= 18; c++) pts.push(P(c, 10)); pts.push(P(18, 9));
      for (let c = 18; c >= 11; c--) pts.push(P(c, 8)); for (let r = 7; r >= 0; r--) pts.push(P(10, r)); pts.push(P(9, 0));
      for (let r = 0; r <= 7; r++) pts.push(P(8, r)); for (let c = 7; c >= 0; c--) pts.push(P(c, 8)); pts.push(P(0, 9));
      for (let c = 0; c <= 7; c++) pts.push(P(c, 10)); for (let r = 11; r <= 18; r++) pts.push(P(8, r)); pts.push(P(9, 18));
      for (let r = 17; r >= 11; r--) pts.push(P(9, r));
      g += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#2a5a8a" stroke-width="2.4" stroke-linejoin="round" opacity=".85" marker-end="url(#pcA)"/><circle cx="${P(9, 11)[0]}" cy="${P(9, 11)[1] + 2}" r="4.5" fill="#2a5a8a"/>`;
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit"><defs><marker id="pcA" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // six cowries: how many land mouth up (0–6) and what that scores; chances out of 64 if each falls either way equally
    cowrieOdds: () => { const n = [1, 6, 15, 20, 15, 6, 1], sc = [25, 10, 2, 3, 4, 5, 6], W = 330, H = 170, bw = 32, gap = (W - 30 - bw * 7) / 6; let g = '';
      n.forEach((v, i) => { const x = 15 + i * (bw + gap), h = v / 20 * 90, y = 106 - h, hi = i < 2 || i === 6;
        g += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${hi ? '#a0482a' : '#d8a68a'}"/><text x="${x + bw / 2}" y="${y - 5}" font-size="13" font-weight="700" fill="#2b2a28" text-anchor="middle">${v}/64</text>`;
        g += `<text x="${x + bw / 2}" y="125" font-size="13.5" fill="#5a4a3a" text-anchor="middle">${i}</text><rect x="${x + 1}" y="134" width="${bw - 2}" height="24" rx="5" fill="${hi ? '#a0482a' : '#f2e3c6'}"/><text x="${x + bw / 2}" y="151" font-size="14" font-weight="800" fill="${hi ? '#fff' : '#3a2a1a'}" text-anchor="middle">${sc[i]}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><line x1="8" y1="106.5" x2="${W - 8}" y2="106.5" stroke="#b8ad98" stroke-width="1.5"/>${g}</svg>`; },
    // capture in go: a black stone with four liberties, then down to its last one, then taken
    goLiberty: () => { const C = 22, N = 5, pw = C * (N - 1), gap = 34, o = 14, W = o * 2 + pw * 3 + gap * 2, H = o * 2 + pw; let g = '';
      const st = (ox, c, r, w, op) => `<circle cx="${ox + c * C}" cy="${o + r * C}" r="9.5" fill="${w ? '#f7f4ec' : '#1d1d1f'}" stroke="${w ? '#6a665c' : '#000'}" stroke-width="1.2"${op ? ` opacity="${op}"` : ''}/>`;
      const lib = (ox, c, r) => `<circle cx="${ox + c * C}" cy="${o + r * C}" r="4" fill="#c0392b"/>`;
      [0, 1, 2].forEach(i => { const ox = o + i * (pw + gap); g += `<rect x="${ox - 10}" y="${o - 10}" width="${pw + 20}" height="${pw + 20}" rx="4" fill="#dcb46c"/>`;
        for (let k = 0; k < N; k++) g += `<line x1="${ox}" y1="${o + k * C}" x2="${ox + pw}" y2="${o + k * C}" stroke="#6b4e22" stroke-width="1"/><line x1="${ox + k * C}" y1="${o}" x2="${ox + k * C}" y2="${o + pw}" stroke="#6b4e22" stroke-width="1"/>`;
        if (i === 0) g += st(ox, 2, 2) + lib(ox, 1, 2) + lib(ox, 3, 2) + lib(ox, 2, 1) + lib(ox, 2, 3);
        if (i === 1) g += st(ox, 2, 2) + st(ox, 1, 2, 1) + st(ox, 3, 2, 1) + st(ox, 2, 1, 1) + lib(ox, 2, 3);
        if (i === 2) g += st(ox, 2, 2, 0, .18) + st(ox, 1, 2, 1) + st(ox, 3, 2, 1) + st(ox, 2, 1, 1) + st(ox, 2, 3, 1); });
      [0, 1].forEach(i => { const x = o + pw + 10 + i * (pw + gap) + gap / 2 - 10; g += `<path d="M${x - 6} ${o + pw / 2}h12" stroke="#8a7a5a" stroke-width="2.5" marker-end="url(#glA)"/>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="glA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a7a5a"/></marker></defs>${g}</svg>`; },
    // the 17-line board of the Han tombs beside today's 19-line board: 289 points against 361
    goGrid: () => { const C = 8, o = 12, gap = 30, a = C * 16, b = C * 18, W = o * 2 + a + b + gap + 20, H = o * 2 + b + 30; let g = '';
      const grid = (ox, n) => { const L = C * (n - 1), oy = o + (b - L); let s = `<rect x="${ox - 8}" y="${oy - 8}" width="${L + 16}" height="${L + 16}" rx="3" fill="#dcb46c"/>`;
        for (let k = 0; k < n; k++) s += `<line x1="${ox}" y1="${oy + k * C}" x2="${ox + L}" y2="${oy + k * C}" stroke="#6b4e22" stroke-width=".8"/><line x1="${ox + k * C}" y1="${oy}" x2="${ox + k * C}" y2="${oy + L}" stroke="#6b4e22" stroke-width=".8"/>`;
        if (n === 19) [3, 9, 15].forEach(x => [3, 9, 15].forEach(y => { s += `<circle cx="${ox + x * C}" cy="${oy + y * C}" r="2.4" fill="#3a2a10"/>`; }));
        return s + `<text x="${ox + L / 2}" y="${o + b + 28}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="middle">${n}×${n} = ${n * n}</text>`; };
      g += grid(o + 10, 17) + grid(o + 10 + a + gap + 8, 19);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // alquerque: 5 × 5 points joined by lines and diagonals, 12 pieces a side, the centre empty
    alquerqueBoard: () => { const C = 46, o = 22, L = C * 4, W = o * 2 + L; let g = `<rect x="4" y="4" width="${W - 8}" height="${W - 8}" rx="10" fill="#e9d6ae"/>`;
      for (let k = 0; k < 5; k++) g += `<line x1="${o}" y1="${o + k * C}" x2="${o + L}" y2="${o + k * C}" stroke="#7a5a32" stroke-width="2"/><line x1="${o + k * C}" y1="${o}" x2="${o + k * C}" y2="${o + L}" stroke="#7a5a32" stroke-width="2"/>`;
      [[0, 0, 4, 4], [4, 0, 0, 4], [2, 0, 4, 2], [4, 2, 2, 4], [2, 4, 0, 2], [0, 2, 2, 0]].forEach(([a, b, c, d]) => { g += `<line x1="${o + a * C}" y1="${o + b * C}" x2="${o + c * C}" y2="${o + d * C}" stroke="#7a5a32" stroke-width="2"/>`; });
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const i = r * 5 + c; if (i === 12) continue; const x = o + c * C, y = o + r * C, blk = r < 2 || (r === 2 && c > 2);
        g += `<circle cx="${x}" cy="${y}" r="13" fill="${blk ? '#7a2a2a' : '#f7f1e3'}" stroke="${blk ? '#3a1010' : '#7a6a50'}" stroke-width="1.6"/>`; }
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit">${g}</svg>`; },
    // draughts on the dark squares: a man jumps twice in one turn, then reaches the far row and is crowned (a second piece on top)
    draughtsJump: () => { const C = 30, o = 8, N = 8, W = o * 2 + C * N; let g = '';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) g += `<rect x="${o + c * C}" y="${o + r * C}" width="${C}" height="${C}" fill="${(r + c) % 2 ? '#6b4a2e' : '#ead7b0'}"/>`;
      const P = (c, r) => [o + c * C + C / 2, o + r * C + C / 2], pc = (c, r, red, op, king) => { const [x, y] = P(c, r); return `<circle cx="${x}" cy="${y + (king ? 3 : 0)}" r="11" fill="${red ? '#b0302a' : '#f4ecd8'}" stroke="${red ? '#5a1010' : '#7a6a50'}" stroke-width="1.5"${op ? ` opacity="${op}"` : ''}/>` + (king ? `<circle cx="${x}" cy="${y - 2}" r="11" fill="#b0302a" stroke="#5a1010" stroke-width="1.5"/><text x="${x}" y="${y + 2}" font-size="11" fill="#ffd77a" text-anchor="middle">♛</text>` : ''); };
      g += pc(1, 6, 1, .35) + pc(2, 5, 0, .35) + pc(4, 3, 0, .35) + pc(5, 2, 1, .35) + pc(7, 0, 1, 0, 1);
      const path = [P(1, 6), P(3, 4), P(5, 2)].map(p => p.join(',')).join(' ');
      g += `<polyline points="${path}" fill="none" stroke="#2a5a8a" stroke-width="3" stroke-linejoin="round" marker-end="url(#djA)"/>`;
      const [ax, ay] = P(5, 2), [bx, by] = P(7, 0); g += `<path d="M${ax + 6} ${ay - 6}L${bx - 9} ${by + 9}" stroke="#2a5a8a" stroke-width="3" stroke-dasharray="4 4" marker-end="url(#djA)"/>`;
      [[2, 5], [4, 3]].forEach(([c, r]) => { const [x, y] = P(c, r); g += `<path d="M${x - 7} ${y - 7}L${x + 7} ${y + 7}M${x + 7} ${y - 7}L${x - 7} ${y + 7}" stroke="#c0392b" stroke-width="3"/>`; });
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit"><defs><marker id="djA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // reversi: a disc placed on the marked square brackets white discs in three directions, and all of them turn black
    reversiFlip: () => { const C = 30, N = 8, o = 8, W = o * 2 + C * N; let g = `<rect x="${o}" y="${o}" width="${C * N}" height="${C * N}" fill="#23603e"/>`;
      for (let k = 0; k <= N; k++) g += `<line x1="${o}" y1="${o + k * C}" x2="${o + C * N}" y2="${o + k * C}" stroke="#103a24" stroke-width="1.2"/><line x1="${o + k * C}" y1="${o}" x2="${o + k * C}" y2="${o + C * N}" stroke="#103a24" stroke-width="1.2"/>`;
      const P = (c, r) => [o + c * C + C / 2, o + r * C + C / 2], d = (c, r, b, ring) => { const [x, y] = P(c, r); return `<circle cx="${x}" cy="${y}" r="11.5" fill="${b ? '#141414' : '#f7f7f2'}" stroke="${ring ? '#ffcf4a' : b ? '#000' : '#9a9a90'}" stroke-width="${ring ? 3 : 1}"/>`; };
      const black = [[3, 1], [6, 4], [2, 5], [1, 3]], flip = [[5, 1], [4, 1], [6, 2], [6, 3], [5, 2], [4, 3], [3, 4]], white = [[2, 3], [4, 2], [3, 3]];
      black.forEach(([c, r]) => g += d(c, r, 1)); white.forEach(([c, r]) => g += d(c, r, 0));
      flip.forEach(([c, r]) => { g += d(c, r, 1, 1); });
      g += d(6, 1, 1); const [px, py] = P(6, 1); g += `<circle cx="${px}" cy="${py}" r="14.5" fill="none" stroke="#e8453c" stroke-width="2.5"/>`;
      [[3, 1], [6, 4], [2, 5]].forEach(([c, r]) => { const [x, y] = P(c, r); g += `<line x1="${px}" y1="${py}" x2="${x}" y2="${y}" stroke="#e8453c" stroke-width="2" stroke-dasharray="5 4" opacity=".9"/>`; });
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the first four discs: placed freely in early reversi (here side by side), fixed crosswise in othello
    reversiStart: () => { const C = 30, o = 10, gap = 40, B = C * 4, W = o * 2 + B * 2 + gap, H = o * 2 + B; let g = '';
      const bd = (ox, pat) => { let s = `<rect x="${ox}" y="${o}" width="${B}" height="${B}" fill="#23603e"/>`;
        for (let k = 0; k <= 4; k++) s += `<line x1="${ox}" y1="${o + k * C}" x2="${ox + B}" y2="${o + k * C}" stroke="#103a24" stroke-width="1.2"/><line x1="${ox + k * C}" y1="${o}" x2="${ox + k * C}" y2="${o + B}" stroke="#103a24" stroke-width="1.2"/>`;
        pat.forEach(([c, r, b]) => { s += `<circle cx="${ox + c * C + C / 2}" cy="${o + r * C + C / 2}" r="11.5" fill="${b ? '#141414' : '#f7f7f2'}" stroke="${b ? '#000' : '#9a9a90'}"/>`; }); return s; };
      g += bd(o, [[1, 1, 1], [2, 1, 1], [1, 2, 0], [2, 2, 0]]) + bd(o + B + gap, [[1, 1, 0], [2, 1, 1], [1, 2, 1], [2, 2, 0]]);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // oware sowing: the three seeds of the ringed pit go one by one, anticlockwise; the last makes 3 in an opponent's pit, so those 3 are taken
    sowing: () => { const C = 48, o = 12, W = o * 2 + C * 6, H = o * 2 + C * 2 + 4; let g = `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="18" fill="#8a6a2a"/>`;
      const top = [4, 4, 2, 4, 4, 4], bot = [4, 4, 4, 0, 5, 5], P = (c, r) => [o + c * C + C / 2, o + 2 + r * C + C / 2];
      const pit = (c, r, n, cls) => { const [x, y] = P(c, r); return `<circle cx="${x}" cy="${y}" r="19" fill="#5a4218" stroke="${cls === 'src' ? '#ffd77a' : cls === 'cap' ? '#e8453c' : '#3a2a0e'}" stroke-width="${cls ? 3.5 : 1.5}"/><text x="${x}" y="${y + 6}" font-size="17" font-weight="800" fill="#fff4dc" text-anchor="middle">${n}</text>`; };
      top.forEach((n, i) => { g += pit(5 - i, 0, i === 0 ? 3 : n, i === 0 ? 'cap' : ''); }); bot.forEach((n, i) => { g += pit(i, 1, n, i === 3 ? 'src' : ''); });
      const pts = [P(3, 1), P(4, 1), P(5, 1), P(5, 0)].map(([x, y]) => [x, y]);
      for (let i = 0; i < 3; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; g += `<path d="M${x1 + (x2 > x1 ? 20 : 0)} ${y1 - (y2 < y1 ? 20 : 0)}L${x2 - (x2 > x1 ? 20 : 0)} ${y2 + (y2 < y1 ? 20 : 0)}" stroke="#ffd77a" stroke-width="3" marker-end="url(#swA)"/>`; }
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="swA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffd77a"/></marker></defs>${g}</svg>`; },
    // three shapes of mancala board: 2 × 6 (oware), 2 × 7 with two stores (congkak), 4 × 8 (bao)
    mancalaRows: () => { const W = 340, H = 262; let g = '';
      const board = (x, y, cols, rows, stores, lab) => { const c = 21, bw = cols * c + (stores ? 2 * c : 0) + 12, bh = rows * c + 12; let s = `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="9" fill="#8a6a2a"/>`;
        for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) s += `<circle cx="${x + 6 + (stores ? c : 0) + k * c + c / 2}" cy="${y + 6 + r * c + c / 2}" r="8" fill="#4a3410"/>`;
        if (stores) [x + 6 + c / 2, x + bw - 6 - c / 2].forEach(cx => { s += `<ellipse cx="${cx}" cy="${y + bh / 2}" rx="8" ry="${rows * c / 2 - 3}" fill="#4a3410"/>`; });
        return s + `<text x="${x + bw + 12}" y="${y + bh / 2 + 5}" font-size="14" font-weight="800" fill="#2b2a28">${lab}</text>`; };
      g += board(6, 6, 6, 2, 0, '2 × 6') + board(6, 74, 7, 2, 1, '2 × 7 + 2') + board(6, 148, 8, 4, 0, '4 × 8');
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // nine men's morris: 24 points on three squares; White has just closed a mill (gold) and may take a black piece (red cross)
    morrisBoard: () => { const o = 16, S = 228, W = o * 2 + S; let g = `<rect x="4" y="4" width="${W - 8}" height="${W - 8}" rx="10" fill="#e3cfa4"/>`;
      const sq = k => { const a = o + k * S / 6, b = o + S - k * S / 6; return `<rect x="${a}" y="${a}" width="${b - a}" height="${b - a}" fill="none" stroke="#5a4632" stroke-width="2.4"/>`; };
      g += sq(0) + sq(1) + sq(2); const m = o + S / 2; g += `<path d="M${m} ${o}V${o + S / 3}M${m} ${o + S}V${o + S * 2 / 3}M${o} ${m}H${o + S / 3}M${o + S} ${m}H${o + S * 2 / 3}" stroke="#5a4632" stroke-width="2.4"/>`;
      const pt = (k, i) => { const a = o + k * S / 6, b = o + S - k * S / 6, c = (a + b) / 2; return [[a, a], [c, a], [b, a], [b, c], [b, b], [c, b], [a, b], [a, c]][i]; };
      for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const [x, y] = pt(k, i); g += `<circle cx="${x}" cy="${y}" r="4" fill="#5a4632"/>`; }
      const st = (k, i, w, ring) => { const [x, y] = pt(k, i); return `<circle cx="${x}" cy="${y}" r="12" fill="${w ? '#f7f1e3' : '#2a2420'}" stroke="${ring ? '#e0a52a' : w ? '#7a6a50' : '#000'}" stroke-width="${ring ? 3.5 : 1.4}"/>`; };
      const [x1, y1] = pt(0, 0), [x2] = pt(0, 2); g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y1}" stroke="#e0a52a" stroke-width="4" opacity=".55"/>`;
      [[0, 0], [0, 1], [0, 2]].forEach(([k, i]) => g += st(k, i, 1, 1)); [[1, 6], [2, 3]].forEach(([k, i]) => g += st(k, i, 1));
      [[1, 1], [2, 5], [1, 3], [0, 6]].forEach(([k, i]) => g += st(k, i, 0));
      const [cx, cy] = pt(1, 3); g += `<path d="M${cx - 8} ${cy - 8}L${cx + 8} ${cy + 8}M${cx + 8} ${cy - 8}L${cx - 8} ${cy + 8}" stroke="#e8453c" stroke-width="3.5"/>`;
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the morris family by board: three, six, nine and twelve men's morris
    morrisFamily: () => { const s = 70, gap = 14, o = 8, W = o * 2 + s * 4 + gap * 3, H = o * 2 + s + 26; let g = '';
      [3, 6, 9, 12].forEach((n, j) => { const x0 = o + j * (s + gap), y0 = o, line = (a, b, c, d) => `<line x1="${x0 + a}" y1="${y0 + b}" x2="${x0 + c}" y2="${y0 + d}" stroke="#5a4632" stroke-width="1.8"/>`; let t = `<rect x="${x0 - 4}" y="${y0 - 4}" width="${s + 8}" height="${s + 8}" rx="6" fill="#e3cfa4"/>`;
        const sqs = n === 3 ? [0] : n === 6 ? [0, 1] : [0, 1, 2], step = n === 3 ? 0 : n === 6 ? s / 4 : s / 6;
        sqs.forEach(k => { const a = k * step, b = s - k * step; t += `<rect x="${x0 + a}" y="${y0 + a}" width="${b - a}" height="${b - a}" fill="none" stroke="#5a4632" stroke-width="1.8"/>`; });
        const inner = sqs.length > 1 ? step * (sqs.length - 1) : s / 2; t += line(s / 2, 0, s / 2, n === 3 ? s : inner) + line(s / 2, s, s / 2, n === 3 ? 0 : s - inner) + line(0, s / 2, n === 3 ? s : inner, s / 2) + line(s, s / 2, n === 3 ? 0 : s - inner, s / 2);
        if (n === 3) t += line(0, 0, s, s) + line(s, 0, 0, s); if (n === 12) t += line(0, 0, inner, inner) + line(s, 0, s - inner, inner) + line(0, s, inner, s - inner) + line(s, s, s - inner, s - inner);
        g += t + `<text x="${x0 + s / 2}" y="${y0 + s + 24}" font-size="15" font-weight="800" fill="#2b2a28" text-anchor="middle">${n}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // a patolli board as often reconstructed: a cross of four arms, two lanes of six squares each, around four centre squares — 52 in all
    patolliBoard: () => { const C = 21, o = -12, N = 16, W = o * 2 + C * N; let g = `<rect x="2" y="2" width="${W - 4}" height="${W - 4}" rx="10" fill="#efe0bf"/>`;
      const sq = (c, r, f) => `<rect x="${o + c * C + 1}" y="${o + r * C + 1}" width="${C - 2}" height="${C - 2}" rx="2" fill="${f || '#f8efd9'}" stroke="#8a3a2a" stroke-width="1.3"/>`;
      for (let k = 1; k <= 6; k++) [7, 8].forEach(j => { const end = k === 1; g += sq(j, k, end ? '#e2a58a' : 0) + sq(j, 15 - k, end ? '#e2a58a' : 0) + sq(k, j, end ? '#e2a58a' : 0) + sq(15 - k, j, end ? '#e2a58a' : 0); });
      [[7, 7], [8, 7], [7, 8], [8, 8]].forEach(([c, r]) => { g += sq(c, r, '#c9a24a'); });
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit">${g}</svg>`; },
    // five beans marked on one side: how often 0–5 marks land up (out of 32), if each falls either way equally
    beanOdds: () => { const n = [1, 5, 10, 10, 5, 1], W = 320, H = 150, bw = 38, gap = (W - 30 - bw * 6) / 5; let g = '';
      n.forEach((v, i) => { const x = 15 + i * (bw + gap), h = v / 10 * 90, y = 108 - h;
        g += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="5" fill="${i === 5 ? '#8a3a2a' : '#d9a58e'}"/><text x="${x + bw / 2}" y="${y - 6}" font-size="13.5" font-weight="800" fill="#2b2a28" text-anchor="middle">${v}/32</text>`;
        for (let b = 0; b < 5; b++) g += `<ellipse cx="${x + 5 + b * 7}" cy="128" rx="3.2" ry="5" fill="${b < i ? '#8a3a2a' : '#e9d3b8'}" stroke="#6a2a1a" stroke-width=".8"/>`;
        g += `<text x="${x + bw / 2}" y="149" font-size="13.5" font-weight="800" fill="#2b2a28" text-anchor="middle">${i}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H + 4}" role="img" style="font-family:inherit"><line x1="8" y1="108.5" x2="${W - 8}" y2="108.5" stroke="#b8ad98" stroke-width="1.5"/>${g}</svg>`; },
    // the xiangqi board in its starting position: 9 × 10 lines, the river across the middle, the two palaces with their diagonals
    xiangqiBoard: () => { const C = 30, o = 22, W = o * 2 + C * 8, H = o * 2 + C * 9, X = c => o + c * C, Y = r => o + r * C; let g = `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="8" fill="#f1d9a6"/>`;
      for (let r = 0; r < 10; r++) g += `<line x1="${X(0)}" y1="${Y(r)}" x2="${X(8)}" y2="${Y(r)}" stroke="#7a4a1e" stroke-width="1.3"/>`;
      for (let c = 0; c < 9; c++) { if (c === 0 || c === 8) g += `<line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(9)}" stroke="#7a4a1e" stroke-width="1.3"/>`; else g += `<line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(4)}" stroke="#7a4a1e" stroke-width="1.3"/><line x1="${X(c)}" y1="${Y(5)}" x2="${X(c)}" y2="${Y(9)}" stroke="#7a4a1e" stroke-width="1.3"/>`; }
      [[0, 2], [7, 9]].forEach(([a, b]) => { g += `<line x1="${X(3)}" y1="${Y(a)}" x2="${X(5)}" y2="${Y(b)}" stroke="#7a4a1e" stroke-width="1.3"/><line x1="${X(5)}" y1="${Y(a)}" x2="${X(3)}" y2="${Y(b)}" stroke="#7a4a1e" stroke-width="1.3"/>`; });
      g += `<text x="${X(2)}" y="${Y(4.5) + 6}" font-size="15" fill="#7a4a1e" text-anchor="middle">楚 河</text><text x="${X(6)}" y="${Y(4.5) + 6}" font-size="15" fill="#7a4a1e" text-anchor="middle">漢 界</text>`;
      const pc = (c, r, ch, red) => `<circle cx="${X(c)}" cy="${Y(r)}" r="12.5" fill="#fbf1dc" stroke="${red ? '#b0201e' : '#1e1e1e'}" stroke-width="1.8"/><text x="${X(c)}" y="${Y(r) + 5}" font-size="14" font-weight="800" fill="${red ? '#b0201e' : '#1e1e1e'}" text-anchor="middle">${ch}</text>`;
      '車馬象士將士象馬車'.split('').forEach((ch, c) => { g += pc(c, 0, ch, 0); }); '俥傌相仕帥仕相傌俥'.split('').forEach((ch, c) => { g += pc(c, 9, ch, 1); });
      g += pc(1, 2, '砲', 0) + pc(7, 2, '砲', 0) + pc(1, 7, '炮', 1) + pc(7, 7, '炮', 1);
      [0, 2, 4, 6, 8].forEach(c => { g += pc(c, 3, '卒', 0) + pc(c, 6, '兵', 1); });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the cannon: it slides like a chariot, but captures only by jumping exactly one piece (the screen)
    cannonJump: () => { const C = 34, o = 20, W = o * 2 + C * 8, H = o * 2 + C * 2, X = c => o + c * C, Y = r => o + r * C; let g = `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="8" fill="#f1d9a6"/>`;
      for (let r = 0; r < 3; r++) g += `<line x1="${X(0)}" y1="${Y(r)}" x2="${X(8)}" y2="${Y(r)}" stroke="#7a4a1e" stroke-width="1.3"/>`; for (let c = 0; c < 9; c++) g += `<line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(2)}" stroke="#7a4a1e" stroke-width="1.3"/>`;
      const pc = (c, r, ch, red, op) => `<circle cx="${X(c)}" cy="${Y(r)}" r="14" fill="#fbf1dc" stroke="${red ? '#b0201e' : '#1e1e1e'}" stroke-width="2"${op ? ` opacity="${op}"` : ''}/><text x="${X(c)}" y="${Y(r) + 5.5}" font-size="15" font-weight="800" fill="${red ? '#b0201e' : '#1e1e1e'}" text-anchor="middle"${op ? ` opacity="${op}"` : ''}>${ch}</text>`;
      g += pc(1, 1, '炮', 1) + pc(4, 1, '馬', 0) + pc(7, 1, '車', 0);
      g += `<path d="M${X(1) + 8} ${Y(1) - 15} Q${X(4)} ${Y(0) - 22} ${X(7) - 8} ${Y(1) - 15}" fill="none" stroke="#b0201e" stroke-width="2.6" marker-end="url(#cjA)"/>`;
      const [cx, cy] = [X(7), Y(1)]; g += `<path d="M${cx - 9} ${cy - 9}L${cx + 9} ${cy + 9}M${cx + 9} ${cy - 9}L${cx - 9} ${cy + 9}" stroke="#e8453c" stroke-width="3"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="cjA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b0201e"/></marker></defs>${g}</svg>`; },
    // the backgammon starting position: 24 points, the bar in the middle; White (light) runs anticlockwise from 24 down to its home board 1–6
    bgBoard: () => { const pw = 24, o = 10, bar = 18, H = 268, W = o * 2 + pw * 12 + bar; let g = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="8" fill="#5c2f1f"/><rect x="${o}" y="${o}" width="${pw * 12 + bar}" height="${H - o * 2}" fill="#e9d6b0"/><rect x="${o + pw * 6}" y="${o}" width="${bar}" height="${H - o * 2}" fill="#5c2f1f"/>`;
      const px = i => o + (i < 6 ? i * pw : i * pw + bar), th = 92;
      for (let i = 0; i < 12; i++) { const x = px(i), c1 = i % 2 ? '#b0402a' : '#3a5a3a', c2 = i % 2 ? '#3a5a3a' : '#b0402a';
        g += `<path d="M${x} ${o}L${x + pw / 2} ${o + th}L${x + pw} ${o}Z" fill="${c1}"/><path d="M${x} ${H - o}L${x + pw / 2} ${H - o - th}L${x + pw} ${H - o}Z" fill="${c2}"/>`; }
      const ck = (pt, n, light) => { const top = pt > 12, i = top ? pt - 13 : 12 - pt, cx = px(i) + pw / 2; let s = '';
        for (let k = 0; k < n; k++) { const cy = top ? o + 11 + k * 19 : H - o - 11 - k * 19; s += `<circle cx="${cx}" cy="${cy}" r="10" fill="${light ? '#f7f1e3' : '#2a2420'}" stroke="${light ? '#7a6a50' : '#000'}" stroke-width="1.2"/>`; } return s; };
      [[24, 2], [13, 5], [8, 3], [6, 5]].forEach(([p, n]) => g += ck(p, n, 1)); [[1, 2], [12, 5], [17, 3], [19, 5]].forEach(([p, n]) => g += ck(p, n, 0));
      [1, 6, 12, 13, 18, 24].forEach(p => { const top = p > 12, i = top ? p - 13 : 12 - p; g += `<text x="${px(i) + pw / 2}" y="${top ? o + th + 16 : H - o - th - 6}" font-size="13.5" font-weight="800" fill="#5c2f1f" text-anchor="middle">${p}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // direct shots: of 36 rolls of two dice, how many can hit a lone checker 1–12 points away (no blocking)
    bgShots: () => { const n = [11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3], W = 330, H = 160, bw = 21, gap = (W - 24 - bw * 12) / 11; let g = '';
      n.forEach((v, i) => { const x = 12 + i * (bw + gap), h = v / 17 * 100, y = 124 - h;
        g += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${i < 6 ? '#b0402a' : '#d9a58e'}"/><text x="${x + bw / 2}" y="${y - 5}" font-size="13.5" font-weight="800" fill="#2b2a28" text-anchor="middle">${v}</text><text x="${x + bw / 2}" y="143" font-size="13.5" font-weight="700" fill="#5a4a3a" text-anchor="middle">${i + 1}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><line x1="6" y1="124.5" x2="${W - 6}" y2="124.5" stroke="#b8ad98" stroke-width="1.5"/>${g}</svg>`; },
    // a 7 × 7 hex board: Red joins top and bottom, Blue left and right; here a red chain has joined its two edges
    hexWin: () => { const N = 7, r = 15, dx = r * Math.sqrt(3), dy = r * 1.5, o = 26, W = Math.ceil(o * 2 + dx * (N + (N - 1) / 2)), H = Math.ceil(o * 2 + dy * (N - 1) + r * 2); let g = '';
      const cen = (q, k) => [o + dx / 2 + q * dx + k * dx / 2, o + r + k * dy], hex = (cx, cy, f, st) => { let p = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); p += (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1) + ' '; } return `<polygon points="${p}" fill="${f}" stroke="${st || '#8a7a5a'}" stroke-width="1.2"/>`; };
      const [ax, ay] = cen(0, 0), [bx, by] = cen(N - 1, 0), [cx2, cy2] = cen(0, N - 1), [ex, ey] = cen(N - 1, N - 1);
      g += `<path d="M${ax - dx / 2} ${ay - r - 6}L${bx + dx / 2} ${by - r - 6}" stroke="#c0392b" stroke-width="6" stroke-linecap="round"/><path d="M${cx2 - dx / 2} ${cy2 + r + 6}L${ex + dx / 2} ${ey + r + 6}" stroke="#c0392b" stroke-width="6" stroke-linecap="round"/>`;
      g += `<path d="M${ax - dx / 2 - 6} ${ay}L${cx2 - dx / 2 - 6} ${cy2}" stroke="#2e6ab0" stroke-width="6" stroke-linecap="round"/><path d="M${bx + dx / 2 + 6} ${by}L${ex + dx / 2 + 6} ${ey}" stroke="#2e6ab0" stroke-width="6" stroke-linecap="round"/>`;
      const red = new Set(['3,0', '3,1', '2,2', '2,3', '3,3', '1,4', '2,4', '1,5', '1,6', '5,2', '4,5']), blue = new Set(['4,1', '4,2', '3,2', '1,3', '0,4', '3,4', '4,4', '2,5', '0,6', '5,1', '6,3']), path = new Set(['3,0', '3,1', '2,2', '2,3', '2,4', '1,5', '1,6']);
      for (let k = 0; k < N; k++) for (let q = 0; q < N; q++) { const [x, y] = cen(q, k), key = q + ',' + k; g += hex(x, y, '#f3ead6');
        if (red.has(key)) g += `<circle cx="${x}" cy="${y}" r="10" fill="#c0392b" stroke="${path.has(key) ? '#ffd77a' : '#7a1a10'}" stroke-width="${path.has(key) ? 3 : 1.2}"/>`; else if (blue.has(key)) g += `<circle cx="${x}" cy="${y}" r="10" fill="#2e6ab0" stroke="#163a66" stroke-width="1.2"/>`; }
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the bridge: two red stones share two empty cells (marked); if Blue takes one, Red takes the other and stays joined
    hexBridge: () => { const r = 20, dx = r * Math.sqrt(3), dy = r * 1.5, W = 330, H = 130; let g = '';
      const hex = (cx, cy, f) => { let p = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); p += (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1) + ' '; } return `<polygon points="${p}" fill="${f}" stroke="#8a7a5a" stroke-width="1.2"/>`; };
      const panel = (ox, step) => { let s = ''; const c = (q, k) => [ox + q * dx + k * dx / 2, 30 + k * dy];
        [[0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [-1, 2], [0, 2]].forEach(([q, k]) => { const [x, y] = c(q, k); s += hex(x, y, '#f3ead6'); });
        const st = (q, k, col) => { const [x, y] = c(q, k); return `<circle cx="${x}" cy="${y}" r="13" fill="${col}" stroke="#00000055" stroke-width="1"/>`; };
        s += st(1, 0, '#c0392b') + st(0, 2, '#c0392b');
        if (step === 0) [[0, 1], [1, 1]].forEach(([q, k]) => { const [x, y] = c(q, k); s += `<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#c0392b" stroke-width="2.5" stroke-dasharray="3 3"/>`; });
        else s += st(0, 1, '#2e6ab0') + st(1, 1, '#c0392b');
        return s; };
      g += panel(80, 0) + `<path d="M150 60h30" stroke="#8a7a5a" stroke-width="2.5" marker-end="url(#hbA)"/>` + panel(240, 1);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="hbA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a7a5a"/></marker></defs>${g}</svg>`; },
    // fox and geese: 33 points on a cross, 13 geese at the top, the fox in the middle jumping a goose that has an empty point behind it
    foxGeeseBoard: () => { const C = 36, o = 18, W = o * 2 + C * 6, X = c => o + c * C; let g = `<rect x="2" y="2" width="${W - 4}" height="${W - 4}" rx="10" fill="#ecdcbc"/>`;
      const on = (c, r) => (c >= 2 && c <= 4) || (r >= 2 && r <= 4), L = (a, b, c, d) => `<line x1="${X(a)}" y1="${X(b)}" x2="${X(c)}" y2="${X(d)}" stroke="#7a5a32" stroke-width="1.8"/>`;
      for (let k = 2; k <= 4; k++) g += L(0, k, 6, k) + L(k, 0, k, 6);
      [0, 1, 5, 6].forEach(k => { g += L(2, k, 4, k) + L(k, 2, k, 4); });
      g += L(2, 0, 4, 2) + L(4, 0, 2, 2) + L(2, 4, 4, 6) + L(4, 4, 2, 6) + L(0, 2, 2, 4) + L(0, 4, 2, 2) + L(4, 2, 6, 4) + L(4, 4, 6, 2) + L(2, 2, 4, 4) + L(4, 2, 2, 4);
      for (let r = 0; r <= 6; r++) for (let c = 0; c <= 6; c++) if (on(c, r)) g += `<circle cx="${X(c)}" cy="${X(r)}" r="3.5" fill="#7a5a32"/>`;
      const goose = (c, r, op) => `<circle cx="${X(c)}" cy="${X(r)}" r="12" fill="#fbf7ee" stroke="#8a7a5a" stroke-width="1.6"${op ? ` opacity="${op}"` : ''}/>`;
      const geese = []; for (let r = 0; r <= 1; r++) for (let c = 2; c <= 4; c++) geese.push([c, r]); for (let c = 0; c <= 6; c++) geese.push([c, 2]);
      geese.pop(); geese.forEach(([c, r]) => { g += goose(c, r); });
      g += goose(3, 4) + `<path d="M${X(3) - 7} ${X(4) - 7}L${X(3) + 7} ${X(4) + 7}M${X(3) + 7} ${X(4) - 7}L${X(3) - 7} ${X(4) + 7}" stroke="#e8453c" stroke-width="3"/>` + `<circle cx="${X(3)}" cy="${X(5)}" r="12.5" fill="#c4622d" stroke="#6a2a10" stroke-width="1.8"/>`;
      g += `<path d="M${X(3) + 14} ${X(5) - 6}Q${X(3) + 40} ${X(4)} ${X(3) + 14} ${X(3) + 4}" fill="none" stroke="#c4622d" stroke-width="2.6" marker-end="url(#fgA)"/>`;
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit"><defs><marker id="fgA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c4622d"/></marker></defs>${g}</svg>`; },
    // hunt games side by side: hunters (dark) against prey (light): fox and geese 1:13 and 1:17, bagh-chal 4:20, asalto 2:24
    huntFamily: () => { const rows = [[1, 13], [1, 17], [4, 20], [2, 24]], W = 330, H = 30 + rows.length * 44; let g = '';
      rows.forEach(([a, b], i) => { const y = 26 + i * 44; let x = 10;
        for (let k = 0; k < a; k++) { g += `<circle cx="${x + 7}" cy="${y}" r="7" fill="#c4622d"/>`; x += 16; }
        g += `<text x="80" y="${y + 5}" font-size="15" font-weight="800" fill="#2b2a28">${a}:${b}</text>`; x = 136;
        for (let k = 0; k < b; k++) g += `<circle cx="${x + (k % 12) * 15}" cy="${y - 7 + Math.floor(k / 12) * 14}" r="6" fill="#fbf7ee" stroke="#8a7a5a" stroke-width="1"/>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // latrunculi: a piece caught between two enemies on a line is taken; on the right, a lone piece walled in so it cannot move
    latCapture: () => { const C = 32, o = 10, N = 6, B = C * N, gap = 30, W = o * 2 + B * 2 + gap, H = o * 2 + B; let g = '';
      const bd = ox => { let s = `<rect x="${ox}" y="${o}" width="${B}" height="${B}" fill="#e7d8b8"/>`; for (let k = 0; k <= N; k++) s += `<line x1="${ox}" y1="${o + k * C}" x2="${ox + B}" y2="${o + k * C}" stroke="#7a6446" stroke-width="1.4"/><line x1="${ox + k * C}" y1="${o}" x2="${ox + k * C}" y2="${o + B}" stroke="#7a6446" stroke-width="1.4"/>`; return s; };
      const pc = (ox, c, r, w, x) => { const cx = ox + c * C + C / 2, cy = o + r * C + C / 2; return `<circle cx="${cx}" cy="${cy}" r="11" fill="${w ? '#f5efe2' : '#2b2622'}" stroke="${w ? '#8a7a5a' : '#000'}" stroke-width="1.4"/>` + (x ? `<path d="M${cx - 7} ${cy - 7}L${cx + 7} ${cy + 7}M${cx + 7} ${cy - 7}L${cx - 7} ${cy + 7}" stroke="#e8453c" stroke-width="3"/>` : ''); };
      const L = o, R = o + B + gap;
      g += bd(L) + pc(L, 1, 2, 0) + pc(L, 2, 2, 1, 1) + pc(L, 3, 4, 0);
      g += `<path d="M${L + 3 * C + C / 2} ${o + 4 * C + 4}V${o + 3 * C - 2}" stroke="#2a5a8a" stroke-width="2.6" marker-end="url(#lcA)"/>`;
      g += `<circle cx="${L + 3 * C + C / 2}" cy="${o + 2 * C + C / 2}" r="11" fill="none" stroke="#2a5a8a" stroke-width="2" stroke-dasharray="3 3"/>`;
      g += bd(R) + pc(R, 0, 0, 1) + pc(R, 1, 0, 0) + pc(R, 0, 1, 0) + pc(R, 3, 3, 1) + pc(R, 2, 3, 0) + pc(R, 4, 3, 0) + pc(R, 3, 2, 0) + pc(R, 3, 4, 0);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="lcA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // a two-sided Roman board as Martial describes: the race game of twelve lines on one face, the soldiers' grid on the other
    latTwoSided: () => { const W = 340, H = 170; let g = '';
      g += `<rect x="8" y="14" width="150" height="120" rx="6" fill="#d9c49a" stroke="#6a5232" stroke-width="2"/>`;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) g += `<circle cx="${20 + c * 11.5 + (c >= 6 ? 4 : 0)}" cy="${40 + r * 34}" r="3.6" fill="#6a5232"/>`;
      g += `<path d="M${84} 22V126" stroke="#6a5232" stroke-width="1.2" stroke-dasharray="3 3"/>`;
      [[30, 74], [62, 108], [110, 40]].forEach(([x, y], i) => { g += `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="2" fill="#fbf7ee" stroke="#3a2a14" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="1.6" fill="#3a2a14"/>`; });
      g += `<path d="M168 74h24" stroke="#8a7a5a" stroke-width="2.5" marker-end="url(#ltA)" marker-start="url(#ltB)"/>`;
      g += `<rect x="202" y="14" width="130" height="120" rx="6" fill="#d9c49a" stroke="#6a5232" stroke-width="2"/>`;
      for (let k = 0; k <= 8; k++) g += `<line x1="${210 + k * 14.25}" y1="22" x2="${210 + k * 14.25}" y2="126" stroke="#6a5232" stroke-width="1.1"/><line x1="210" y1="${22 + k * 13}" x2="324" y2="${22 + k * 13}" stroke="#6a5232" stroke-width="1.1"/>`;
      [[1, 1, 0], [2, 1, 0], [4, 5, 1], [5, 5, 1], [3, 3, 0], [4, 3, 1]].forEach(([c, r, w]) => { g += `<circle cx="${210 + c * 14.25 + 7}" cy="${22 + r * 13 + 6.5}" r="5.2" fill="${w ? '#f5efe2' : '#2b6aa0'}" stroke="#3a2a14" stroke-width=".8"/>`; });
      g += `<text x="83" y="158" font-size="15" font-weight="800" fill="#2b2a28" text-anchor="middle">XII</text><text x="267" y="158" font-size="15" font-weight="800" fill="#2b2a28" text-anchor="middle">⚔</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="ltA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a7a5a"/></marker><marker id="ltB" viewBox="0 0 10 10" refX="4" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8a7a5a"/></marker></defs>${g}</svg>`; },
    // a turn in the game of the amazons: the amazon moves like a chess queen (blue), then from where it lands shoots an arrow the same way (red); the arrow's square is burnt for good
    amazonTurn: () => { const C = 30, N = 8, o = 8, W = o * 2 + C * N; let g = '';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) g += `<rect x="${o + c * C}" y="${o + r * C}" width="${C}" height="${C}" fill="${(r + c) % 2 ? '#c9a77a' : '#f2e3c6'}"/>`;
      const P = (c, r) => [o + c * C + C / 2, o + r * C + C / 2], q = (c, r, w, op) => { const [x, y] = P(c, r); return `<circle cx="${x}" cy="${y}" r="11" fill="${w ? '#f7f1e3' : '#2b2622'}" stroke="${w ? '#8a7a5a' : '#000'}" stroke-width="1.5"${op ? ` opacity="${op}"` : ''}/><text x="${x}" y="${y + 5}" font-size="14" font-weight="800" fill="${w ? '#2b2622' : '#f7f1e3'}" text-anchor="middle"${op ? ` opacity="${op}"` : ''}>♛</text>`; };
      const burnt = (c, r) => { const [x, y] = P(c, r); return `<rect x="${x - C / 2 + 2}" y="${y - C / 2 + 2}" width="${C - 4}" height="${C - 4}" rx="3" fill="#3a2a1e"/><path d="M${x - 6} ${y + 6}L${x + 6} ${y - 6}" stroke="#e8a24a" stroke-width="2.4"/>`; };
      g += burnt(5, 1) + burnt(2, 6) + q(1, 6, 1, .3) + q(6, 2, 0) + q(2, 0, 0);
      const [ax, ay] = P(1, 6), [bx, by] = P(5, 2); g += `<path d="M${ax + 8} ${ay - 8}L${bx - 9} ${by + 9}" stroke="#2a5a8a" stroke-width="3" marker-end="url(#amA)"/>` + q(5, 2, 1);
      const [cx, cy] = P(5, 6); g += `<path d="M${bx} ${by + 12}L${cx} ${cy - 10}" stroke="#c0392b" stroke-width="2.6" stroke-dasharray="5 4" marker-end="url(#amB)"/>` + burnt(5, 6).replace('#3a2a1e', '#c0392b');
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit"><defs><marker id="amA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker><marker id="amB" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>${g}</svg>`; },
    // late in the game the board falls apart into closed rooms: each player counts the empty squares only they can reach (here 7 against 5)
    amazonRooms: () => { const C = 30, N = 8, o = 8, W = o * 2 + C * N; let g = '';
      const zone = (c, r) => c === 3 || r === 4 ? 'x' : (c < 3) === (r < 4) ? 'w' : 'b';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const z = zone(c, r), x = o + c * C, y = o + r * C;
        g += `<rect x="${x}" y="${y}" width="${C}" height="${C}" fill="${z === 'x' ? '#3a2a1e' : z === 'w' ? '#e4eed4' : '#d6deec'}" stroke="#c9b48e" stroke-width=".8"/>`; }
      const q = (c, r, w) => { const x = o + c * C + C / 2, y = o + r * C + C / 2; return `<circle cx="${x}" cy="${y}" r="11" fill="${w ? '#f7f1e3' : '#2b2622'}" stroke="${w ? '#8a7a5a' : '#000'}" stroke-width="1.5"/><text x="${x}" y="${y + 5}" font-size="14" font-weight="800" fill="${w ? '#2b2622' : '#f7f1e3'}" text-anchor="middle">♛</text>`; };
      g += q(1, 1, 1) + q(5, 6, 1) + q(5, 1, 0) + q(1, 6, 0);
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit">${g}</svg>`; },
    // lines of action: the black piece on c4 moves exactly as many squares as there are pieces on the line — 3 along the rank (over its own
    // piece: blue), 2 up the file (onto a white piece: a capture, red); along the diagonal the 3 squares would pass a white piece (×)
    loaMove: () => { const C = 30, N = 8, o = 8, W = o * 2 + C * N; let g = '';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) g += `<rect x="${o + c * C}" y="${o + r * C}" width="${C}" height="${C}" fill="${(r + c) % 2 ? '#b98f62' : '#ead6b4'}"/>`;
      const P = (c, r) => [o + c * C + C / 2, o + r * C + C / 2], pc = (c, r, w) => { const [x, y] = P(c, r); return `<circle cx="${x}" cy="${y}" r="11" fill="${w ? '#f7f1e3' : '#2b2622'}" stroke="${w ? '#8a7a5a' : '#000'}" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="6" fill="none" stroke="${w ? '#c9bb9a' : '#4a423a'}" stroke-width="1.2"/>`; };
      const band = (c1, r1, c2, r2) => { const [a, b] = P(c1, r1), [x, y] = P(c2, r2); return `<line x1="${a}" y1="${b}" x2="${x}" y2="${y}" stroke="#e8c25a" stroke-width="14" stroke-linecap="round" opacity=".38"/>`; };
      g += band(2, 0, 2, 7) + band(0, 4, 7, 4) + band(0, 2, 5, 7);
      g += pc(2, 4, 0) + pc(3, 4, 0) + pc(6, 4, 1) + pc(2, 2, 1) + pc(3, 5, 1) + pc(1, 3, 0) + pc(6, 1, 1) + pc(5, 6, 0);
      const [sx, sy] = P(2, 4), arr = (c, r, col, id, dash) => { const [x, y] = P(c, r), L = Math.hypot(x - sx, y - sy), ux = (x - sx) / L, uy = (y - sy) / L; return `<path d="M${sx + ux * 12} ${sy + uy * 12}L${x - ux * 15} ${y - uy * 15}" stroke="${col}" stroke-width="3"${dash ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#${id})"/>`; };
      const num = (c, r, n, col) => { const [x, y] = P(c, r); return `<circle cx="${x}" cy="${y}" r="11" fill="${col}" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y + 5}" font-size="15" font-weight="800" fill="#fff" text-anchor="middle">${n}</text>`; };
      g += arr(5, 4, '#2a5a8a', 'lmA') + num(5, 4, 3, '#2a5a8a');
      g += arr(2, 2, '#c0392b', 'lmB'); { const [x, y] = P(2, 2); g += `<circle cx="${x}" cy="${y}" r="13.5" fill="none" stroke="#c0392b" stroke-width="3"/><circle cx="${x + 11}" cy="${y - 11}" r="9" fill="#c0392b" stroke="#fff" stroke-width="1.2"/><text x="${x + 11}" y="${y - 6.5}" font-size="13" font-weight="800" fill="#fff" text-anchor="middle">2</text>`; }
      g += arr(5, 7, '#6a6258', 'lmC', 1); { const [x, y] = P(5, 7); g += `<circle cx="${x}" cy="${y}" r="10" fill="#4a423a"/><path d="M${x - 4.5} ${y - 4.5}l9 9M${x + 4.5} ${y - 4.5}l-9 9" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`; }
      const mk = (id, col) => `<marker id="${id}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker>`;
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit"><defs>${mk('lmA', '#2a5a8a')}${mk('lmB', '#c0392b')}${mk('lmC', '#6a6258')}</defs>${g}</svg>`; },
    // lines of action: the goal — every white piece touches another (diagonals count), so White is one group and wins; Black is still in three
    loaConnect: () => { const C = 30, N = 8, o = 8, W = o * 2 + C * N; let g = '';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) g += `<rect x="${o + c * C}" y="${o + r * C}" width="${C}" height="${C}" fill="${(r + c) % 2 ? '#b98f62' : '#ead6b4'}"/>`;
      const P = (c, r) => [o + c * C + C / 2, o + r * C + C / 2];
      const Wp = [[2, 2], [3, 3], [3, 4], [4, 4], [5, 3], [4, 5], [2, 5], [5, 5]], Bp = [[1, 6], [0, 7], [1, 7], [6, 1], [7, 2], [6, 6], [7, 6]];
      const links = (A, col, w) => { let h = ''; A.forEach((a, i) => A.slice(i + 1).forEach(b => { if (Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) === 1) { const [x1, y1] = P(...a), [x2, y2] = P(...b); h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; } })); return h; };
      const hull = (A) => { const xs = A.map(a => P(...a)[0]), ys = A.map(a => P(...a)[1]); return `<rect x="${Math.min(...xs) - 15}" y="${Math.min(...ys) - 15}" width="${Math.max(...xs) - Math.min(...xs) + 30}" height="${Math.max(...ys) - Math.min(...ys) + 30}" rx="15" fill="none" stroke="#4a423a" stroke-width="2" stroke-dasharray="5 4"/>`; };
      g += hull([[1, 6], [0, 7], [1, 7]]) + hull([[6, 1], [7, 2]]) + hull([[6, 6], [7, 6]]);
      g += links(Wp, '#e0a52a', 7) + links(Bp, '#6a6258', 5);
      const pc = (c, r, w) => { const [x, y] = P(c, r); return `<circle cx="${x}" cy="${y}" r="11" fill="${w ? '#f7f1e3' : '#2b2622'}" stroke="${w ? (w === 2 ? '#e0a52a' : '#8a7a5a') : '#000'}" stroke-width="${w === 2 ? 3 : 1.5}"/><circle cx="${x}" cy="${y}" r="6" fill="none" stroke="${w ? '#c9bb9a' : '#4a423a'}" stroke-width="1.2"/>`; };
      Wp.forEach(a => g += pc(a[0], a[1], 2)); Bp.forEach(a => g += pc(a[0], a[1], 0));
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit">${g}</svg>`; },
    // kōnane on a stone board (papamū): a white stone jumps twice to the right in one turn, taking two black stones (blue); it may not
    // turn on the way (the jump down from where it lands: ×)
    konaneJump: () => { const C = 40, N = 6, o = 10, W = o * 2 + C * N; let g = `<rect x="2" y="2" width="${W - 4}" height="${W - 4}" rx="14" fill="#8f8a82" stroke="#5e5a54" stroke-width="2"/>`;
      const P = (c, r) => [o + c * C + C / 2, o + r * C + C / 2];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const [x, y] = P(c, r); g += `<circle cx="${x}" cy="${y}" r="13" fill="#6f6a63"/><circle cx="${x}" cy="${y + 1.5}" r="11.5" fill="#7c776f"/>`; }
      const st = (c, r, w, op) => { const [x, y] = P(c, r); return `<ellipse cx="${x}" cy="${y}" rx="14" ry="12.5" fill="${w ? '#f3efe6' : '#24211f'}" stroke="${w ? '#b9b2a2' : '#000'}" stroke-width="1.5"${op ? ` opacity="${op}"` : ''}/>`; };
      const gone = (c, r) => { const [x, y] = P(c, r); return st(c, r, 0, .28) + `<path d="M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>`; };
      g += st(5, 0, 0) + st(4, 1, 1) + st(0, 4, 0) + st(1, 5, 1) + st(3, 5, 0) + st(5, 4, 1) + st(4, 3, 0);
      g += st(0, 2, 1, .3) + gone(1, 2) + gone(3, 2) + st(4, 2, 1);
      const hop = (c1, c2, r) => { const [a, y] = P(c1, r), [b] = P(c2, r); return `<path d="M${a + 6} ${y - 14}Q${(a + b) / 2} ${y - 46} ${b - 6} ${y - 14}" fill="none" stroke="#2a5a8a" stroke-width="3.2" marker-end="url(#knA)"/>`; };
      g += hop(0, 2, 2) + hop(2, 4, 2);
      { const [x, y] = P(4, 2), [, y2] = P(4, 4); g += `<path d="M${x + 18} ${y + 8}Q${x + 34} ${(y + y2) / 2} ${x + 14} ${y2 - 4}" fill="none" stroke="#6a6258" stroke-width="2.6" stroke-dasharray="5 4"/><circle cx="${x}" cy="${y2}" r="11" fill="#4a423a"/><path d="M${x - 5} ${y2 - 5}l10 10M${x + 5} ${y2 - 5}l-10 10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`; }
      [[1, '1'], [3, '2']].forEach(([c, n]) => { const [x, y] = P(c, 2); g += `<circle cx="${x}" cy="${y - 30}" r="10" fill="#2a5a8a" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y - 25}" font-size="14" font-weight="800" fill="#fff" text-anchor="middle">${n}</text>`; });
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit"><defs><marker id="knA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // the two ways to open: Black lifts one of its stones from the centre four or a corner (1), White an orthogonal neighbour (2)
    konaneStart: () => { const N = 6, C = 24, o = 8, B = o * 2 + C * N, W = B * 2 + 16; let g = '';
      const bd = (ox, holes) => { let h = `<rect x="${ox + 1}" y="1" width="${B - 2}" height="${B - 2}" rx="10" fill="#8f8a82" stroke="#5e5a54" stroke-width="2"/>`;
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const x = ox + o + c * C + C / 2, y = o + r * C + C / 2, k = holes.findIndex(q => q[0] === c && q[1] === r);
          if (k >= 0) h += `<circle cx="${x}" cy="${y}" r="10.6" fill="${k ? '#2a5a8a' : '#c0392b'}" stroke="#fff" stroke-width="1.2"/><text x="${x}" y="${y + 5}" font-size="14" font-weight="800" fill="#fff" text-anchor="middle">${k + 1}</text>`;
          else h += `<ellipse cx="${x}" cy="${y}" rx="9.4" ry="8.4" fill="${(r + c) % 2 ? '#f3efe6' : '#24211f'}" stroke="${(r + c) % 2 ? '#b9b2a2' : '#000'}" stroke-width="1"/>`; }
        return h; };
      g += bd(0, [[2, 2], [3, 2]]) + bd(B + 16, [[0, 0], [1, 0]]);
      g += `<rect x="${o + 2 * C - 2}" y="${o + 2 * C - 2}" width="${2 * C + 4}" height="${2 * C + 4}" rx="6" fill="none" stroke="#e0a52a" stroke-width="2.2" stroke-dasharray="4 3"/>`;
      return `<svg viewBox="0 0 ${W} ${B}" role="img" style="font-family:inherit">${g}</svg>`; },
    // board sizes: the 14 × 17 board (238 places) in the account of Cook's voyage, and the 10 × 10, 8 × 8 and 6 × 6 boards of this Atlas
    konaneSizes: () => { const d = 8, W = 380, H = 182, bot = 146; let g = '';
      const grid = (x0, cols, rows, lab) => { const y0 = bot - rows * d; let h = `<rect x="${x0 - 5}" y="${y0 - 5}" width="${cols * d + 10}" height="${rows * d + 10}" rx="5" fill="#8f8a82" stroke="#5e5a54" stroke-width="1.5"/>`;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) h += `<circle cx="${x0 + c * d + d / 2}" cy="${y0 + r * d + d / 2}" r="${d * .38}" fill="${(r + c) % 2 ? '#f3efe6' : '#24211f'}"/>`;
        return h + `<text x="${x0 + cols * d / 2}" y="${bot + 27}" font-size="16" font-weight="800" fill="#2b2a28" text-anchor="middle">${lab}</text>`; };
      g += grid(10, 14, 17, '14×17 = 238') + grid(146, 10, 10, '10×10') + grid(242, 8, 8, '8×8') + grid(322, 6, 6, '6×6');
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // peg solitaire: the first move on the English board — a peg jumps over its neighbour into the empty centre (blue); the jumped peg is taken (×)
    pegJump: () => { const C = 30, o = 20, W = o * 2 + C * 7; let g = `<circle cx="${W / 2}" cy="${W / 2}" r="${W / 2 - 2}" fill="#b07a48" stroke="#6e4422" stroke-width="2.5"/><circle cx="${W / 2}" cy="${W / 2}" r="${W / 2 - 14}" fill="none" stroke="#e0b878" stroke-width="1.5"/>`;
      const L = ['..ooo..', '..ooo..', 'ooooooo', 'ooooooo', 'ooooooo', '..ooo..', '..ooo..'], P = (c, r) => [o + c * C + C / 2, o + r * C + C / 2];
      const peg = (c, r, op, ring) => { const [x, y] = P(c, r); return `<circle cx="${x}" cy="${y}" r="10.5" fill="#efe6d2" stroke="${ring ? '#2a5a8a' : '#8a7a5a'}" stroke-width="${ring ? 3 : 1.3}"${op ? ` opacity="${op}"` : ''}/><circle cx="${x - 3}" cy="${y - 3.5}" r="3" fill="#fff" opacity="${op ? op * .8 : .8}"/>`; };
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (L[r][c] === 'o') { const [x, y] = P(c, r); g += `<circle cx="${x}" cy="${y}" r="8" fill="#6e4422"/>`; if (!(c === 3 && r >= 1 && r <= 3)) g += peg(c, r); }
      g += peg(3, 1, .3) + peg(3, 3, 0, 1);
      { const [x, y] = P(3, 2); g += `<circle cx="${x}" cy="${y}" r="10.5" fill="#efe6d2" opacity=".3"/><path d="M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14" stroke="#c0392b" stroke-width="3.2" stroke-linecap="round"/>`; }
      { const [x, y1] = P(3, 1), [, y2] = P(3, 3); const d = `M${x + 10} ${y1 + 4}Q${x + 26} ${(y1 + y2) / 2} ${x + 11} ${y2 - 7}`; g += `<path d="${d}" fill="none" stroke="#fff" stroke-width="6.5" opacity=".85"/><path d="${d}" fill="none" stroke="#2a5a8a" stroke-width="3.2" marker-end="url(#pgA)"/>`; }
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit"><defs><marker id="pgA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // the two classic boards: English (33 holes, the centre empty) and European / French (37 holes, its usual starting hole empty)
    pegBoards: () => { const C = 19, o = 12, B = o * 2 + C * 7, W = B * 2 + 20, H = B + 30; let g = '';
      const bd = (ox, L, e) => { let h = `<circle cx="${ox + B / 2}" cy="${B / 2}" r="${B / 2 - 1}" fill="#b07a48" stroke="#6e4422" stroke-width="2"/>`, n = 0;
        for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (L[r][c] === 'o') { n++; const x = ox + o + c * C + C / 2, y = o + r * C + C / 2; h += `<circle cx="${x}" cy="${y}" r="5.5" fill="#6e4422"/>`; if (r !== e[0] || c !== e[1]) h += `<circle cx="${x}" cy="${y}" r="7" fill="#efe6d2" stroke="#8a7a5a" stroke-width="1"/>`; }
        return h + `<text x="${ox + B / 2}" y="${B + 24}" font-size="17" font-weight="800" fill="#2b2a28" text-anchor="middle">${n}</text>`; };
      g += bd(0, ['..ooo..', '..ooo..', 'ooooooo', 'ooooooo', 'ooooooo', '..ooo..', '..ooo..'], [3, 3]) + bd(B + 20, ['..ooo..', '.ooooo.', 'ooooooo', 'ooooooo', 'ooooooo', '.ooooo.', '..ooo..'], [1, 3]);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the rule of three: colour the European board's holes along the diagonals in three colours; with the centre empty each colour has 12 pegs.
    // a jump takes one peg from two colours and adds one to the third, so the three counts flip between all even and all odd — never 1, 0, 0
    pegColors: () => { const C = 30, o = 20, B = o * 2 + C * 7, H = B + 40; let g = `<circle cx="${B / 2}" cy="${B / 2}" r="${B / 2 - 2}" fill="#d9c49a" stroke="#6e4422" stroke-width="2.5"/>`;
      const L = ['..ooo..', '.ooooo.', 'ooooooo', 'ooooooo', 'ooooooo', '.ooooo.', '..ooo..'], K = ['#c0392b', '#2a8a7a', '#d8a020'], n = [0, 0, 0];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (L[r][c] === 'o') { const x = o + c * C + C / 2, y = o + r * C + C / 2, k = (r + c) % 3;
        g += `<circle cx="${x}" cy="${y}" r="8" fill="#8a6a44"/>`;
        if (r === 3 && c === 3) g += `<circle cx="${x}" cy="${y}" r="11.5" fill="none" stroke="#2b2a28" stroke-width="2" stroke-dasharray="4 3"/>`; else { n[k]++; g += `<circle cx="${x}" cy="${y}" r="11" fill="${K[k]}" stroke="#00000055" stroke-width="1"/>`; } }
      n.forEach((v, k) => { const x = B / 2 + (k - 1) * 70; g += `<circle cx="${x - 14}" cy="${B + 22}" r="9" fill="${K[k]}"/><text x="${x + 4}" y="${B + 28}" font-size="17" font-weight="800" fill="#2b2a28">${v}</text>`; });
      return `<svg viewBox="0 0 ${B} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // fanorona's two captures on one line: by approach (top: moving up to the first black takes it and every black behind it in a row) and
    // by withdrawal (bottom: moving away from a black takes it and the blacks behind it)
    fanoronaCapture: () => { const C = 36, o = 26, W = o * 2 + C * 8, RH = 78, H = RH * 2 + 4; let g = '';
      const row = (y, pcs, from, to, caps) => { let h = `<line x1="${o}" y1="${y}" x2="${o + 8 * C}" y2="${y}" stroke="#5a3a1e" stroke-width="2.5"/>`;
        for (let c = 0; c < 9; c++) h += `<circle cx="${o + c * C}" cy="${y}" r="3.5" fill="#5a3a1e"/>`;
        pcs.forEach(([c, w]) => { const x = o + c * C, cap = caps.includes(c); h += `<circle cx="${x}" cy="${y}" r="13" fill="${w ? '#f2e6cc' : '#3a2418'}" stroke="${w ? '#a08860' : '#000'}" stroke-width="1.5"${cap ? ' opacity=".32"' : ''}/>`;
          if (cap) h += `<path d="M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14" stroke="#c0392b" stroke-width="3.2" stroke-linecap="round"/>`; });
        const x1 = o + from * C, x2 = o + to * C, s = Math.sign(x2 - x1); h += `<circle cx="${x1}" cy="${y}" r="13" fill="#f2e6cc" opacity=".3"/><circle cx="${x2}" cy="${y}" r="13" fill="#f2e6cc" stroke="#2a5a8a" stroke-width="3"/><path d="M${x1 + s * 6} ${y - 22}Q${(x1 + x2) / 2} ${y - 36} ${x2 - s * 6} ${y - 22}" fill="none" stroke="#2a5a8a" stroke-width="3" marker-end="url(#fnA)"/>`;
        return h; };
      g += `<rect x="2" y="2" width="${W - 4}" height="${RH - 4}" rx="10" fill="#d8b07a"/><rect x="2" y="${RH + 2}" width="${W - 4}" height="${RH - 4}" rx="10" fill="#d8b07a"/>`;
      g += row(RH / 2 + 10, [[4, 0], [5, 0], [6, 0], [8, 1]], 2, 3, [4, 5, 6]);
      g += row(RH * 1.5 + 12, [[0, 0], [1, 0], [7, 0]], 2, 3, [0, 1]);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="fnA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // the 9 × 5 board at the start (22 pieces a side, the centre empty); the two dashed squares are alquerque boards side by side
    fanoronaBoard: () => { const C = 35, o = 30, W = o * 2 + C * 8, H = o * 2 + C * 4; let g = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12" fill="#d8b07a" stroke="#8a5a2a" stroke-width="2"/>`;
      const X = c => o + c * C, Y = r => o + r * C;
      g += `<rect x="${X(0) - 20}" y="${Y(0) - 20}" width="${4 * C + 34}" height="${4 * C + 40}" rx="10" fill="#2a8a7a" fill-opacity=".16" stroke="#1f6e62" stroke-width="3" stroke-dasharray="7 4"/><rect x="${X(4) - 14}" y="${Y(0) - 14}" width="${4 * C + 34}" height="${4 * C + 28}" rx="10" fill="#c0392b" fill-opacity=".13" stroke="#a83224" stroke-width="3" stroke-dasharray="7 4"/>`;
      for (let r = 0; r < 5; r++) g += `<line x1="${X(0)}" y1="${Y(r)}" x2="${X(8)}" y2="${Y(r)}" stroke="#5a3a1e" stroke-width="2"/>`;
      for (let c = 0; c < 9; c++) g += `<line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(4)}" stroke="#5a3a1e" stroke-width="2"/>`;
      for (let c = 0; c < 8; c += 2) for (let r = 0; r < 4; r += 2) g += `<path d="M${X(c)} ${Y(r)}L${X(c + 2)} ${Y(r + 2)}M${X(c + 2)} ${Y(r)}L${X(c)} ${Y(r + 2)}" stroke="#5a3a1e" stroke-width="2"/>`;
      const mid = [0, 1, 0, 1, -1, 0, 1, 0, 1];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const w = r < 2 ? 0 : r > 2 ? 1 : mid[c]; if (w < 0) { g += `<circle cx="${X(c)}" cy="${Y(r)}" r="5" fill="#5a3a1e"/>`; continue; }
        g += `<circle cx="${X(c)}" cy="${Y(r)}" r="10.5" fill="${w ? '#f2e6cc' : '#3a2418'}" stroke="${w ? '#a08860' : '#000'}" stroke-width="1.4"/>`; }
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // a capturing chain: (1) approach to the right, (2) withdrawal upward, (3) approach to the left. Each step must change direction and may not
    // return to a point already visited: going on to the right after (1) is not allowed (×)
    fanoronaChain: () => { const C = 36, o = 26, W = o * 2 + C * 8, H = o * 2 + C * 4; let g = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12" fill="#d8b07a" stroke="#8a5a2a" stroke-width="2"/>`;
      const X = c => o + c * C, Y = r => o + r * C;
      for (let r = 0; r < 5; r++) g += `<line x1="${X(0)}" y1="${Y(r)}" x2="${X(8)}" y2="${Y(r)}" stroke="#7a5a3a" stroke-width="1.6"/>`;
      for (let c = 0; c < 9; c++) g += `<line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(4)}" stroke="#7a5a3a" stroke-width="1.6"/>`;
      for (let c = 0; c < 8; c += 2) for (let r = 0; r < 4; r += 2) g += `<path d="M${X(c)} ${Y(r)}L${X(c + 2)} ${Y(r + 2)}M${X(c + 2)} ${Y(r)}L${X(c)} ${Y(r + 2)}" stroke="#7a5a3a" stroke-width="1.6"/>`;
      const pc = (c, r, w, op) => `<circle cx="${X(c)}" cy="${Y(r)}" r="11" fill="${w ? '#f2e6cc' : '#3a2418'}" stroke="${w ? '#a08860' : '#000'}" stroke-width="1.4"${op ? ` opacity="${op}"` : ''}/>`;
      const cap = (c, r) => pc(c, r, 0, .3) + `<path d="M${X(c) - 7} ${Y(r) - 7}l14 14M${X(c) + 7} ${Y(r) - 7}l-14 14" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>`;
      g += [[6, 0], [7, 1], [8, 0]].map(([c, r]) => pc(c, r, 0)).join('') + [[6, 3], [7, 4], [1, 4]].map(([c, r]) => pc(c, r, 1)).join('');
      g += cap(4, 2) + cap(5, 2) + cap(3, 3) + cap(3, 4) + cap(1, 1) + cap(0, 1);
      g += pc(2, 2, 1, .3) + pc(3, 2, 1, .3) + pc(3, 1, 1, .3) + `<circle cx="${X(2)}" cy="${Y(1)}" r="11" fill="#f2e6cc" stroke="#2a5a8a" stroke-width="3"/>`;
      const leg = (c1, r1, c2, r2) => { const x1 = X(c1), y1 = Y(r1), x2 = X(c2), y2 = Y(r2), L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; return `<path d="M${x1 + ux * 8} ${y1 + uy * 8}L${x2 - ux * 15} ${y2 - uy * 15}" stroke="#2a5a8a" stroke-width="3.4" marker-end="url(#fcA)"/>`; };
      g += leg(2, 2, 3, 2) + leg(3, 2, 3, 1) + leg(3, 1, 2, 1);
      g += `<path d="M${X(3) + 14} ${Y(2) + 2}L${X(4) - 4} ${Y(2) + 2}" stroke="#6a6258" stroke-width="2.6" stroke-dasharray="4 3"/><circle cx="${X(3) + 26}" cy="${Y(2) + 22}" r="9" fill="#4a423a"/><path d="M${X(3) + 22} ${Y(2) + 18}l8 8M${X(3) + 30} ${Y(2) + 18}l-8 8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
      [[2.5, 2, '1', -6, 19], [3, 1.5, '2', 19, 0], [2.5, 1, '3', 0, -19]].forEach(([c, r, n, dx, dy]) => { const x = X(c) + dx, y = Y(r) + dy; g += `<circle cx="${x}" cy="${y}" r="10" fill="#2a5a8a" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y + 5}" font-size="15" font-weight="800" fill="#fff" text-anchor="middle">${n}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><defs><marker id="fcA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // janggi: the 9 × 10 board without a river, the two palaces with their diagonals, the opening position. The dashed rings: the horse and
    // elephant points each side may swap (four setups); here Han (top) and Cho (bottom) chose different ones
    janggiBoard: () => { const C = 30, o = 22, W = o * 2 + C * 8, H = o * 2 + C * 9; let g = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="8" fill="#ecd9ae" stroke="#9a7a48" stroke-width="2"/>`;
      const X = c => o + c * C, Y = r => o + r * C;
      for (let r = 0; r < 10; r++) g += `<line x1="${X(0)}" y1="${Y(r)}" x2="${X(8)}" y2="${Y(r)}" stroke="#5a4428" stroke-width="1.3"/>`;
      for (let c = 0; c < 9; c++) g += `<line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(9)}" stroke="#5a4428" stroke-width="1.3"/>`;
      [0, 7].forEach(r => { g += `<path d="M${X(3)} ${Y(r)}L${X(5)} ${Y(r + 2)}M${X(5)} ${Y(r)}L${X(3)} ${Y(r + 2)}" stroke="#5a4428" stroke-width="1.3"/>`; });
      [[1, 0], [2, 0], [6, 0], [7, 0], [1, 9], [2, 9], [6, 9], [7, 9]].forEach(([c, r]) => { g += `<circle cx="${X(c)}" cy="${Y(r)}" r="14.6" fill="none" stroke="#2a5a8a" stroke-width="2" stroke-dasharray="4 3"/>`; });
      const oct = (c, r, ch, han, R) => { const x = X(c), y = Y(r); let d = ''; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; d += `${k ? 'L' : 'M'}${(x + R * Math.cos(a)).toFixed(1)} ${(y + R * Math.sin(a)).toFixed(1)}`; }
        const col = han ? '#b8322a' : '#1f6e5a'; return `<path d="${d}Z" fill="#fbf3e2" stroke="${col}" stroke-width="1.6"/><text x="${x}" y="${y + R * .42}" font-size="${(R * 1.18).toFixed(1)}" font-weight="700" fill="${col}" text-anchor="middle">${ch}</text>`; };
      const side = (han, back, setup) => { const r0 = han ? 0 : 9, f = han ? 1 : -1; let h = '';
        h += oct(0, r0, '車', han, 12.5) + oct(8, r0, '車', han, 12.5) + oct(3, r0, '士', han, 10.5) + oct(5, r0, '士', han, 10.5) + oct(4, r0 + f, han ? '漢' : '楚', han, 14.5);
        setup.forEach((ch, k) => { h += oct([1, 2, 6, 7][k], r0, ch, han, 12.5); });
        h += oct(1, r0 + 2 * f, '包', han, 12.5) + oct(7, r0 + 2 * f, '包', han, 12.5);
        [0, 2, 4, 6, 8].forEach(c => { h += oct(c, r0 + 3 * f, han ? '兵' : '卒', han, 10.5); }); return h; };
      g += side(1, 0, ['馬', '象', '象', '馬']) + side(0, 9, ['象', '馬', '象', '馬']);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the horse (left: one step straight, one diagonal) and the elephant (right: one straight, two diagonal); a piece on a point along the way
    // blocks that direction (×)
    janggiElephant: () => { const C = 21, o = 12, P = o * 2 + C * 6, W = P * 2 + 14; let g = '';
      const panel = (ox, el) => { const X = c => ox + o + c * C, Y = r => o + r * C; let h = `<rect x="${ox + 1}" y="1" width="${P - 2}" height="${P - 2}" rx="8" fill="#ecd9ae" stroke="#9a7a48" stroke-width="1.6"/>`;
        for (let k = 0; k < 7; k++) h += `<line x1="${X(0)}" y1="${Y(k)}" x2="${X(6)}" y2="${Y(k)}" stroke="#8a6a44" stroke-width="1"/><line x1="${X(k)}" y1="${Y(0)}" x2="${X(k)}" y2="${Y(6)}" stroke="#8a6a44" stroke-width="1"/>`;
        const oct = (c, r, ch, col, R) => { const x = X(c), y = Y(r); let d = ''; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; d += `${k ? 'L' : 'M'}${(x + R * Math.cos(a)).toFixed(1)} ${(y + R * Math.sin(a)).toFixed(1)}`; } return `<path d="${d}Z" fill="${ch ? '#fbf3e2' : col}" stroke="${col}" stroke-width="1.5"/>` + (ch ? `<text x="${x}" y="${y + R * .42}" font-size="${(R * 1.2).toFixed(1)}" font-weight="700" fill="${col}" text-anchor="middle">${ch}</text>` : ''); };
        const a = el ? 2 : 1, b = el ? 3 : 2, T = []; [[a, b], [b, a]].forEach(([dx, dy]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sy]) => T.push([3 + sx * dx, 3 + sy * dy])));
        const blk = el ? [4, 1] : [3, 2], bad = el ? [[5, 0]] : [[2, 1], [4, 1]];
        if (el) h += `<path d="M${X(3)} ${Y(3)}L${X(3)} ${Y(2)}L${X(4)} ${Y(1)}L${X(5)} ${Y(0)}" fill="none" stroke="#2a5a8a" stroke-width="2.6" stroke-dasharray="4 3"/><path d="M${X(3)} ${Y(3)}L${X(4)} ${Y(3)}L${X(5)} ${Y(4)}L${X(6)} ${Y(5)}" fill="none" stroke="#2a5a8a" stroke-width="2.6"/>`;
        else h += `<path d="M${X(3)} ${Y(3)}L${X(3)} ${Y(2)}L${X(2)} ${Y(1)}" fill="none" stroke="#2a5a8a" stroke-width="2.6" stroke-dasharray="4 3"/><path d="M${X(3)} ${Y(3)}L${X(4)} ${Y(3)}L${X(5)} ${Y(4)}" fill="none" stroke="#2a5a8a" stroke-width="2.6"/>`;
        T.forEach(([c, r]) => { if (bad.some(q => q[0] === c && q[1] === r)) h += `<circle cx="${X(c)}" cy="${Y(r)}" r="7.5" fill="#4a423a"/><path d="M${X(c) - 3.5} ${Y(r) - 3.5}l7 7M${X(c) + 3.5} ${Y(r) - 3.5}l-7 7" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`; else h += `<circle cx="${X(c)}" cy="${Y(r)}" r="6" fill="#2a5a8a"/>`; });
        h += oct(blk[0], blk[1], '', '#1f6e5a', 8) + oct(3, 3, el ? '象' : '馬', '#b8322a', 11.2);
        return h; };
      g += panel(0, 0) + panel(P + 14, 1);
      return `<svg viewBox="0 0 ${W} ${P}" role="img" style="font-family:inherit">${g}</svg>`; },
    // the cannon: it moves and captures only over exactly one screen piece (top: over the soldier to any empty point beyond, or onto the chariot);
    // a cannon cannot be the screen (middle) and cannot be captured by a cannon (bottom)
    janggiCannon: () => { const C = 30, o = 22, W = o * 2 + C * 8, RS = 46, H = 18 + RS * 3; let g = '';
      const X = c => o + c * C;
      const oct = (c, y, ch, han, R) => { const x = X(c); let d = ''; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; d += `${k ? 'L' : 'M'}${(x + R * Math.cos(a)).toFixed(1)} ${(y + R * Math.sin(a)).toFixed(1)}`; } const col = han ? '#b8322a' : '#1f6e5a'; return `<path d="${d}Z" fill="#fbf3e2" stroke="${col}" stroke-width="1.6"/><text x="${x}" y="${y + R * .42}" font-size="${(R * 1.18).toFixed(1)}" font-weight="700" fill="${col}" text-anchor="middle">${ch}</text>`; };
      const no = (c, y) => `<circle cx="${X(c)}" cy="${y}" r="9" fill="#4a423a"/><path d="M${X(c) - 4} ${y - 4}l8 8M${X(c) + 4} ${y - 4}l-8 8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`;
      const row = (k, pcs, dots, caps, nos) => { const y = 14 + RS * k + RS / 2; let h = `<rect x="2" y="${y - RS / 2 + 3}" width="${W - 4}" height="${RS - 6}" rx="8" fill="#ecd9ae"/><line x1="${X(0)}" y1="${y}" x2="${X(8)}" y2="${y}" stroke="#5a4428" stroke-width="1.4"/>`;
        for (let c = 0; c < 9; c++) h += `<line x1="${X(c)}" y1="${y - 8}" x2="${X(c)}" y2="${y + 8}" stroke="#5a4428" stroke-width="1.2"/>`;
        dots.forEach(c => { h += `<circle cx="${X(c)}" cy="${y}" r="6" fill="#2a5a8a"/>`; });
        pcs.forEach(([c, ch, han]) => { h += oct(c, y, ch, han, 12); });
        caps.forEach(c => { h += `<circle cx="${X(c)}" cy="${y}" r="15" fill="none" stroke="#2a5a8a" stroke-width="2.6"/>`; });
        nos.forEach(c => { h += no(c, y + (pcs.some(p => p[0] === c) ? -16 : 0)); }); return h; };
      g += row(0, [[0, '包', 0], [2, '卒', 0], [6, '車', 1]], [3, 4, 5], [6], []);
      g += row(1, [[0, '包', 0], [2, '包', 1], [6, '車', 1]], [], [], [3]);
      g += row(2, [[0, '包', 0], [2, '卒', 0], [5, '包', 1]], [3, 4], [], [5]);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit">${g}</svg>`; },
    // mahjong's tiles: three suits 1–9 (characters, dots, bamboo), the winds and dragons — four of each (136) — and eight flowers (144)
    mahjongTiles: () => { const w = 26, h = 36, gx = 3, o = 6, W = o * 2 + 9 * (w + gx) + 34, RH = h + 7; let g = '';
      ['m', 'p', 's'].forEach((k, r) => { for (let n = 1; n <= 9; n++) g += mjTile(o + (n - 1) * (w + gx), o + r * RH, w, h, k, n); });
      const hz = [['東'], ['南'], ['西'], ['北'], [''], ['白'], ['發', '#14864a'], ['中', '#c62828']];
      hz.forEach(([c, col], q) => { if (c) g += mjTile(o + q * (w + gx), o + 3 * RH, w, h, 'z', c === '白' ? '' : c, col); });
      ['梅', '蘭', '菊', '竹', '春', '夏', '秋', '冬'].forEach((c, q) => { g += mjTile(o + q * (w + gx) + (q > 3 ? 6 : 0), o + 4 * RH, w, h, 'z', c, q > 3 ? '#1b4fa0' : '#c62828'); });
      ['×4', '×4', '×4', '×4', '×1'].forEach((t, r) => { g += `<text x="${W - 4}" y="${o + r * RH + h * .64}" font-size="15" font-weight="800" fill="${r === 4 ? '#8a7a5a' : '#2b2a28'}" text-anchor="end">${t}</text>`; });
      g += `<line x1="${o}" y1="${o + 4 * RH - 3.5}" x2="${W - o}" y2="${o + 4 * RH - 3.5}" stroke="#b8ad98" stroke-width="1.2" stroke-dasharray="4 3"/>`;
      return `<svg viewBox="0 0 ${W} ${o * 2 + 5 * RH - 7}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a winning hand: four sets and a pair — a run (chow), a triplet (pung), a quad (kong), another run, and the pair
    mahjongHand: () => { const w = 24, h = 33, gx = 1.5, gg = 14, o = 8, L = mjL('hand'); let g = '', x = o;
      const grp = (tiles, y, lab) => { const x0 = x; tiles.forEach(([k, n, col]) => { g += mjTile(x, y, w, h, k, n, col); x += w + gx; }); const x1 = x - gx;
        g += `<path d="M${x0 + 2} ${y + h + 5}v4H${x1 - 2}v-4" fill="none" stroke="#2a5a8a" stroke-width="1.6"/><text x="${(x0 + x1) / 2}" y="${y + h + 24}" font-size="14" font-weight="800" fill="#2a5a8a" text-anchor="middle">${esc(lab || '')}</text>`; x += gg; };
      grp([['m', 1], ['m', 2], ['m', 3]], o, L[0]); grp([['p', 5], ['p', 5], ['p', 5]], o, L[1]); grp([['z', '東'], ['z', '東'], ['z', '東'], ['z', '東']], o, L[2]);
      const W = x - gg + o; x = o + 40; grp([['s', 7], ['s', 8], ['s', 9]], o + h + 34, L[3]); grp([['z', '中', '#c62828'], ['z', '中', '#c62828']], o + h + 34, L[4]);
      return `<svg viewBox="0 0 ${W} ${o + 2 * (h + 34)}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // how mahjong spread: China (c. 1870) → the United States (1920s) → Japan (1920s; riichi rules 1952) → official Chinese rules (1998)
    mahjongSpread: () => { const R = mjL('spread'), W = 300, RH = 46, o = 14, H = o * 2 + RH * (R.length - 1) + 20, xn = 96; let g = '';
      const C = ['#c62828', '#1b4fa0', '#14864a', '#14864a', '#c62828'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * (R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, pl, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="15" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(pl)}</text><text x="${xn + 16}" y="${y + 19}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // gomoku: five in a row wins (left); a four-three (right): the starred stone makes a four across and an open three down at once — White can stop only one
    gomokuFive: () => { const C = 18, o = 14, N = 8, P = o * 2 + C * (N - 1), W = P * 2 + 14; let g = '';
      const panel = (ox, B, Wt, star, marks, line) => { const X = c => ox + o + c * C, Y = r => o + r * C; let h = `<rect x="${ox + 1}" y="1" width="${P - 2}" height="${P - 2}" rx="7" fill="#e6c27f" stroke="#a07a3a" stroke-width="1.5"/>`;
        for (let k = 0; k < N; k++) h += `<line x1="${X(0)}" y1="${Y(k)}" x2="${X(N - 1)}" y2="${Y(k)}" stroke="#5a3a1a" stroke-width="1"/><line x1="${X(k)}" y1="${Y(0)}" x2="${X(k)}" y2="${Y(N - 1)}" stroke="#5a3a1a" stroke-width="1"/>`;
        if (line) h += `<line x1="${X(line[0])}" y1="${Y(line[1])}" x2="${X(line[2])}" y2="${Y(line[3])}" stroke="#e0a52a" stroke-width="13" stroke-linecap="round" opacity=".55"/>`;
        marks.forEach(([c, r, t]) => { h += `<circle cx="${X(c)}" cy="${Y(r)}" r="8" fill="#2a5a8a"/><text x="${X(c)}" y="${Y(r) + 5}" font-size="13" font-weight="800" fill="#fff" text-anchor="middle">${t}</text>`; });
        B.forEach(([c, r]) => { h += `<circle cx="${X(c)}" cy="${Y(r)}" r="7.6" fill="#1d1b1b"/>`; }); Wt.forEach(([c, r]) => { h += `<circle cx="${X(c)}" cy="${Y(r)}" r="7.6" fill="#f7f4ec" stroke="#7a7466" stroke-width="1"/>`; });
        if (star) h += `<circle cx="${X(star[0])}" cy="${Y(star[1])}" r="7.6" fill="#1d1b1b"/><circle cx="${X(star[0])}" cy="${Y(star[1])}" r="10.5" fill="none" stroke="#c0392b" stroke-width="2.4"/>`;
        return h; };
      g += panel(0, [[1, 6], [2, 5], [3, 4], [4, 3], [5, 2]], [[2, 4], [3, 5], [5, 3], [4, 1]], null, [], [1, 6, 5, 2]);
      g += panel(P + 14, [[2, 4], [3, 4], [4, 4], [5, 2], [5, 3]], [[1, 4], [3, 2], [6, 6]], [5, 4], [[6, 4, '4'], [5, 1, '3'], [5, 5, '3']]);
      return `<svg viewBox="0 0 ${W} ${P}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // renju: Black may not play a double three, a double four or an overline (six or more); the forbidden points are marked ×
    renjuForbidden: () => { const C = 13, o = 9, N = 7, P = o * 2 + C * (N - 1), gap = 10, W = P * 3 + gap * 2, H = P + 26; let g = '';
      const panel = (ox, B, x, lab) => { const X = c => ox + o + c * C, Y = r => o + r * C; let h = `<rect x="${ox + 1}" y="1" width="${P - 2}" height="${P - 2}" rx="6" fill="#e6c27f" stroke="#a07a3a" stroke-width="1.3"/>`;
        for (let k = 0; k < N; k++) h += `<line x1="${X(0)}" y1="${Y(k)}" x2="${X(N - 1)}" y2="${Y(k)}" stroke="#5a3a1a" stroke-width=".9"/><line x1="${X(k)}" y1="${Y(0)}" x2="${X(k)}" y2="${Y(N - 1)}" stroke="#5a3a1a" stroke-width=".9"/>`;
        B.forEach(([c, r]) => { h += `<circle cx="${X(c)}" cy="${Y(r)}" r="5.6" fill="#1d1b1b"/>`; });
        h += `<circle cx="${X(x[0])}" cy="${Y(x[1])}" r="6.2" fill="#c0392b"/><path d="M${X(x[0]) - 3.2} ${Y(x[1]) - 3.2}l6.4 6.4M${X(x[0]) + 3.2} ${Y(x[1]) - 3.2}l-6.4 6.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`;
        return h + `<text x="${ox + P / 2}" y="${P + 19}" font-size="15" font-weight="800" fill="#2b2a28" text-anchor="middle">${lab}</text>`; };
      g += panel(0, [[2, 4], [3, 4], [4, 2], [4, 3]], [4, 4], '3 · 3');
      g += panel(P + gap, [[2, 4], [3, 4], [4, 4], [5, 1], [5, 2], [5, 3]], [5, 4], '4 · 4');
      g += panel((P + gap) * 2, [[0, 3], [1, 3], [2, 3], [4, 3], [5, 3]], [3, 3], '6+');
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // gomoku and renju in time: Edo gomoku → the name renju (1899) → RIF (1988) → Allis (1994) → free renju solved (2001) (text: the story's figL.time)
    gomokuSolved: () => { const R = ((st('gomoku').figL || {}).time) || [], W = 300, RH = 42, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 20, xn = 96; let g = '';
      const C = ['#8a5a24', '#8a5a24', '#c0392b', '#2a5a8a', '#14864a', '#14864a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, pl, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="15" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(pl)}</text><text x="${xn + 16}" y="${y + 19}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // carrom: the board — four netted pockets, a double baseline on each side, the corner arrows — and the opening rosette: the red queen in the
    // middle, 18 men (9 white, 9 black) round it; the striker on the near baseline
    carromBoard: () => { const W = 300, f = 18, I = W - 2 * f, cx = W / 2; let g = `<rect x="1" y="1" width="${W - 2}" height="${W - 2}" rx="10" fill="#7a3e1e" stroke="#4a220e" stroke-width="2"/><rect x="${f}" y="${f}" width="${I}" height="${I}" fill="#f1dfb8"/>`;
      [[f, f], [W - f, f], [f, W - f], [W - f, W - f]].forEach(([x, y]) => { g += `<circle cx="${x + (x < cx ? 12 : -12)}" cy="${y + (y < cx ? 12 : -12)}" r="12" fill="#1d1410"/>`; });
      const bl = (a, b, c, d) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#3a2a1a" stroke-width="1.4"/>`, L = 66, R = W - 66, n1 = W - 50, n2 = W - 60;
      [[n1, n2], [50, 60]].forEach(([p, q]) => { g += bl(L, p, R, p) + bl(L, q, R, q) + bl(p, L, p, R) + bl(q, L, q, R); [L, R].forEach(x => { g += `<circle cx="${x}" cy="${(p + q) / 2}" r="5" fill="#c0392b"/><circle cx="${(p + q) / 2}" cy="${x}" r="5" fill="#c0392b"/>`; }); });
      [[f + 30, f + 30, 1, 1], [W - f - 30, f + 30, -1, 1], [f + 30, W - f - 30, 1, -1], [W - f - 30, W - f - 30, -1, -1]].forEach(([x, y, sx, sy]) => { g += `<line x1="${x}" y1="${y}" x2="${x + sx * 52}" y2="${y + sy * 52}" stroke="#3a2a1a" stroke-width="1.2"/>`; });
      g += `<circle cx="${cx}" cy="${cx}" r="40" fill="none" stroke="#3a2a1a" stroke-width="1.4"/>`;
      const pc = (x, y, k) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${k === 2 ? '#c0392b' : k ? '#1d1b1b' : '#f7f1e3'}" stroke="${k === 1 ? '#000' : '#8a7a5a'}" stroke-width="1"/>`;
      g += pc(cx, cx, 2);
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g += pc(cx + 14.5 * Math.cos(a), cx + 14.5 * Math.sin(a), k % 2); }
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + Math.PI / 12, r = 28; g += pc(cx + r * Math.cos(a), cx + r * Math.sin(a), (k + 1) % 2); }
      g += `<circle cx="${cx}" cy="${W - 55}" r="9.5" fill="#fbf8ee" stroke="#2a5a8a" stroke-width="2.4"/>`;
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a carrom shot: the striker flicked from the baseline (blue) rebounds off the right cushion, hits a white man, which runs into the top-right pocket (red)
    carromStrike: () => { const W = 300, f = 18, cx = W / 2; let g = `<rect x="1" y="1" width="${W - 2}" height="${W - 2}" rx="10" fill="#7a3e1e" stroke="#4a220e" stroke-width="2"/><rect x="${f}" y="${f}" width="${W - 2 * f}" height="${W - 2 * f}" fill="#f1dfb8"/>`;
      [[f, f], [W - f, f], [f, W - f], [W - f, W - f]].forEach(([x, y]) => { g += `<circle cx="${x + (x < cx ? 12 : -12)}" cy="${y + (y < cx ? 12 : -12)}" r="12" fill="#1d1410"/>`; });
      g += `<line x1="66" y1="${W - 50}" x2="${W - 66}" y2="${W - 50}" stroke="#3a2a1a" stroke-width="1.4"/><line x1="66" y1="${W - 60}" x2="${W - 66}" y2="${W - 60}" stroke="#3a2a1a" stroke-width="1.4"/>`;
      const sx = 120, sy = W - 55, bx = W - f - 9, by = 150, hx = 232, hy = 88, mx = 244, my = 74, px = W - f - 12, py = f + 12;
      g += `<path d="M${sx} ${sy}L${bx} ${by}L${hx + 6} ${hy + 9}" fill="none" stroke="#2a5a8a" stroke-width="3" stroke-dasharray="6 4" marker-end="url(#crA)"/>`;
      g += `<path d="M${mx + 4} ${my - 4}L${px - 12} ${py + 12}" fill="none" stroke="#c0392b" stroke-width="3" marker-end="url(#crB)"/>`;
      g += `<circle cx="${mx}" cy="${my}" r="7.5" fill="#f7f1e3" stroke="#8a7a5a" stroke-width="1"/><circle cx="${hx}" cy="${hy}" r="9.5" fill="#fbf8ee" stroke="#2a5a8a" stroke-width="2" opacity=".45"/><circle cx="${sx}" cy="${sy}" r="9.5" fill="#fbf8ee" stroke="#2a5a8a" stroke-width="2.4"/>`;
      [[100, 120, 1], [150, 160, 0], [80, 200, 1], [170, 175, 0], [60, 90, 0]].forEach(([x, y, k]) => { g += `<circle cx="${x}" cy="${y}" r="7.5" fill="${k ? '#1d1b1b' : '#f7f1e3'}" stroke="${k ? '#000' : '#8a7a5a'}" stroke-width="1"/>`; });
      g += `<circle cx="${bx}" cy="${by}" r="5" fill="none" stroke="#2a5a8a" stroke-width="2"/>`;
      const mk = (id, col) => `<marker id="${id}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker>`;
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit;direction:ltr"><defs>${mk('crA', '#2a5a8a')}${mk('crB', '#c0392b')}</defs>${g}</svg>`; },
    // carrom's cousins: flicking games of other lands (names and places: the story's figL.family — [carrom, place], then the cousins)
    carromFamily: () => { const F = ((st('carrom').figL || {}).family) || [], W = 300, RH = 46, top = 66; if (!F.length) return `<svg viewBox="0 0 ${W} 40" role="img"></svg>`;
      const [c0, ...rest] = F, K = ['#2a5a8a', '#14864a', '#8a5a24', '#6a3a8a'], H = top + 14 + RH * rest.length; let g = '';
      g += `<rect x="6" y="6" width="${W - 12}" height="50" rx="10" fill="#8a4a22"/><text x="${W / 2}" y="28" font-size="16" font-weight="800" fill="#fff" text-anchor="middle">${esc(c0[0])}</text><text x="${W / 2}" y="46" font-size="13" fill="#f3e2c8" text-anchor="middle">${esc(c0[1])}</text>`;
      g += `<line x1="26" y1="56" x2="26" y2="${top + 14 + RH * (rest.length - 1) + 6}" stroke="#b8ad98" stroke-width="2.4"/>`;
      rest.forEach((r, k) => { const y = top + 14 + RH * k + 6; g += `<path d="M26 ${y}H44" stroke="#b8ad98" stroke-width="2.4"/><circle cx="52" cy="${y}" r="7" fill="${K[k % K.length]}"/><text x="66" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(r[0])}</text><text x="66" y="${y + 19}" font-size="13" fill="#5a544a">${esc(r[1])}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // crokinole: the round board — the 5, 10 and 15 rings, the 20 hole in the middle, eight pegs on the 15 ring, the quarter lines, the ditch round it
    crokinoleBoard: () => { const W = 300, c = W / 2; let g = `<circle cx="${c}" cy="${c}" r="148" fill="#5a3418"/><circle cx="${c}" cy="${c}" r="140" fill="#2e1a0c"/><circle cx="${c}" cy="${c}" r="122" fill="#e8cf9e" stroke="#7a5228" stroke-width="2"/>`;
      g += `<circle cx="${c}" cy="${c}" r="84" fill="#efd9ad" stroke="#3a2614" stroke-width="1.6"/><circle cx="${c}" cy="${c}" r="44" fill="#f4e2bd" stroke="#3a2614" stroke-width="1.6"/><circle cx="${c}" cy="${c}" r="9" fill="#1d1410"/>`;
      [45, 135, 225, 315].forEach(a => { const t = a * Math.PI / 180; g += `<line x1="${c + 84 * Math.cos(t)}" y1="${c + 84 * Math.sin(t)}" x2="${c + 122 * Math.cos(t)}" y2="${c + 122 * Math.sin(t)}" stroke="#3a2614" stroke-width="1.4"/>`; });
      for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4 + Math.PI / 8; g += `<circle cx="${c + 44 * Math.cos(t)}" cy="${c + 44 * Math.sin(t)}" r="4.2" fill="#c9a24a" stroke="#5a3a14" stroke-width="1.2"/>`; }
      [['20', c, c - 20], ['15', c, c + 30], ['10', c, c - 64], ['5', c, c - 103]].forEach(([t, x, y]) => { g += `<text x="${x}" y="${y + 6}" font-size="16" font-weight="800" fill="#2a5a8a" text-anchor="middle">${t}</text>`; });
      g += `<circle cx="${c + 30}" cy="${c + 96}" r="9" fill="#c0392b" stroke="#6a1a12" stroke-width="1.2"/><circle cx="${c - 58}" cy="${c + 20}" r="9" fill="#1d1b1b"/><circle cx="${c + 128}" cy="${c + 52}" r="8" fill="#1d1b1b" opacity=".85"/>`;
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the crokinole shot rule: with an opponent's disc on the board, your shot must hit one (left ✓); miss, and your disc is taken off (right ×)
    crokinoleShot: () => { const R = 72, P = R * 2 + 8, W = P * 2 + 16, H = P + 6; let g = '';
      const bd = (ox, ok) => { const c = ox + P / 2, cy = P / 2; let h = `<circle cx="${c}" cy="${cy}" r="${R + 2}" fill="#5a3418"/><circle cx="${c}" cy="${cy}" r="${R - 6}" fill="#e8cf9e"/><circle cx="${c}" cy="${cy}" r="${R * .48}" fill="none" stroke="#3a2614" stroke-width="1.2"/><circle cx="${c}" cy="${cy}" r="${R * .25}" fill="none" stroke="#3a2614" stroke-width="1.2"/><circle cx="${c}" cy="${cy}" r="4.5" fill="#1d1410"/>`;
        const sx = c - 14, sy = cy + R - 14, bx = c + 20, by = cy - 18;
        if (ok) { h += `<path d="M${sx} ${sy}L${bx - 6} ${by + 9}" stroke="#2a5a8a" stroke-width="3" marker-end="url(#ckA)"/><path d="M${bx + 5} ${by - 7}L${bx + 30} ${by - 34}" stroke="#6a6258" stroke-width="2.4" stroke-dasharray="4 3"/>`;
          h += `<circle cx="${bx}" cy="${by}" r="7.5" fill="#1d1b1b"/><circle cx="${c + 6}" cy="${cy + 6}" r="7.5" fill="#c0392b" opacity=".35"/><circle cx="${sx}" cy="${sy}" r="7.5" fill="#c0392b"/>`;
          h += `<circle cx="${c + R - 18}" cy="${16}" r="11" fill="#14864a"/><path d="M${c + R - 23} 16l4 4 7-8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`; }
        else { const ex = c - 30, ey = cy - 36; h += `<path d="M${sx} ${sy}L${ex} ${ey + 10}" stroke="#2a5a8a" stroke-width="3" stroke-dasharray="6 4" marker-end="url(#ckA)"/>`;
          h += `<circle cx="${bx}" cy="${by}" r="7.5" fill="#1d1b1b"/><circle cx="${ex}" cy="${ey}" r="7.5" fill="#c0392b" opacity=".4"/><path d="M${ex - 5} ${ey - 5}l10 10M${ex + 5} ${ey - 5}l-10 10" stroke="#c0392b" stroke-width="2.8" stroke-linecap="round"/><circle cx="${sx}" cy="${sy}" r="7.5" fill="#c0392b" opacity=".35"/>`;
          h += `<circle cx="${c + R - 18}" cy="${16}" r="11" fill="#c0392b"/><path d="M${c + R - 23} 11l10 10M${c + R - 13} 11l-10 10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`; }
        return h; };
      g += bd(0, 1) + bd(P + 16, 0);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="ckA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // crokinole in time (text: the story's figL.time)
    crokinoleTime: () => { const R = ((st('crokinole').figL || {}).time) || [], W = 300, RH = 42, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 20, xn = 96; let g = '';
      const C = ['#8a5a24', '#c0392b', '#2a5a8a', '#14864a', '#6a3a8a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, pl, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="15" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(pl)}</text><text x="${xn + 16}" y="${y + 19}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // halma and its family: a chain of hops — the white piece hops over a black, a white, a black and a white piece in turn (none is taken)
    halmaJump: () => { const S = 44, o = 6, N = 6, W = S * N + o * 2; let g = `<rect x="${o}" y="${o}" width="${S * N}" height="${S * N}" fill="#f4f1ea" stroke="#1f4e9a" stroke-width="2"/>`;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if ((r + c) % 2) g += `<rect x="${o + c * S}" y="${o + r * S}" width="${S}" height="${S}" fill="#c9d6ee"/>`;
      const P = (c, r) => [o + c * S + S / 2, o + r * S + S / 2], path = [[0, 5], [0, 3], [2, 3], [2, 1], [4, 1]], over = [[0, 4, 2], [1, 3, 1], [2, 2, 2], [3, 1, 1]];
      const pc = (c, r, col, op) => { const [x, y] = P(c, r); return `<circle cx="${x}" cy="${y}" r="${S * .36}" fill="${col === 1 ? '#fff' : '#1f4e9a'}" stroke="${col === 1 ? '#1f4e9a' : '#0e2a5c'}" stroke-width="2.4"${op ? ` opacity="${op}"` : ''}/>`; };
      over.forEach(([c, r, col]) => { g += pc(c, r, col); });
      g += pc(0, 5, 1, .35);
      for (let k = 1; k < path.length; k++) { const [x0, y0] = P(...path[k - 1]), [x1, y1] = P(...path[k]), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = dx ? 0 : -1, ny = dx ? -1 : 0, mx = (x0 + x1) / 2 + nx * 40, my = (y0 + y1) / 2 + ny * 40;
        g += `<path d="M${x0 + ux * 10 + nx * 10} ${y0 + uy * 10 + ny * 10}Q${mx} ${my} ${x1 - ux * 12 + nx * 12} ${y1 - uy * 12 + ny * 12}" fill="none" stroke="#c0392b" stroke-width="3" marker-end="url(#hjA)"/>`; }
      path.slice(1, -1).forEach(([c, r]) => { const [x, y] = P(c, r); g += `<circle cx="${x}" cy="${y}" r="${S * .36}" fill="none" stroke="#c0392b" stroke-width="2" stroke-dasharray="4 3"/>`; });
      g += pc(4, 1, 1);
      path.slice(1).forEach(([c, r], k) => { const [x, y] = P(c, r); g += `<circle cx="${x + 13}" cy="${y + 13}" r="9" fill="#c0392b"/><text x="${x + 13}" y="${y + 17.5}" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">${k + 1}</text>`; });
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="hjA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>${g}</svg>`; },
    // ugolki: the 8 × 8 board with the 3 × 4 corner camps — white starts bottom left (a1–d3), black top right (e6–h8), and each must fill the other's corner
    ugolkiCorner: () => { const S = 34, ox = 22, oy = 6, W = ox + S * 8 + 8, H = oy + S * 8 + 22; let g = '';
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const wc = r >= 5 && c <= 3, bc = r <= 2 && c >= 4; g += `<rect x="${ox + c * S}" y="${oy + r * S}" width="${S}" height="${S}" fill="${wc ? '#f2dcc0' : bc ? '#cfdcf2' : (r + c) % 2 ? '#e6e2d8' : '#f7f5ef'}"/>`; }
      g += `<rect x="${ox}" y="${oy + 5 * S}" width="${S * 4}" height="${S * 3}" fill="none" stroke="#c0392b" stroke-width="2.6"/><rect x="${ox + 4 * S}" y="${oy}" width="${S * 4}" height="${S * 3}" fill="none" stroke="#1f4e9a" stroke-width="2.6"/><rect x="${ox}" y="${oy}" width="${S * 8}" height="${S * 8}" fill="none" stroke="#3a3428" stroke-width="1.6"/>`;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const wc = r >= 5 && c <= 3, bc = r <= 2 && c >= 4; if (!wc && !bc) continue; const x = ox + c * S + S / 2, y = oy + r * S + S / 2;
        g += `<circle cx="${x}" cy="${y}" r="${S * .36}" fill="${wc ? '#fff' : '#1f4e9a'}" stroke="${wc ? '#1f4e9a' : '#0e2a5c'}" stroke-width="2"/>`; }
      g += `<path d="M${ox + 4 * S + 6} ${oy + 5 * S - 6}L${ox + 5.4 * S} ${oy + 3.6 * S}" stroke="#c0392b" stroke-width="3" marker-end="url(#ucA)"/><path d="M${ox + 4 * S - 6} ${oy + 3 * S + 6}L${ox + 2.6 * S} ${oy + 4.4 * S}" stroke="#1f4e9a" stroke-width="3" marker-end="url(#ucB)"/>`;
      for (let k = 0; k < 8; k++) g += `<text x="${ox + k * S + S / 2}" y="${oy + S * 8 + 16}" font-size="12" fill="#5a544a" text-anchor="middle">${'abcdefgh'[k]}</text><text x="${ox - 8}" y="${oy + k * S + S / 2 + 4}" font-size="12" fill="#5a544a" text-anchor="middle">${8 - k}</text>`;
      const mk = (id, col) => `<marker id="${id}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs>${mk('ucA', '#c0392b')}${mk('ucB', '#1f4e9a')}</defs>${g}</svg>`; },
    // the halma family: a small board for each — halma's square board, the star board (Stern-Halma, then "Chinese checkers"), ugolki's 8 × 8 (text: the story's figL.fam — [year, name, place and board])
    halmaStar: () => { const F = ((st('ugolki').figL || {}).fam) || [], W = 300, RH = 64, o = 8, H = o * 2 + RH * F.length; let g = '';
      const sq = (x, y, s, n, k, col) => { let h = `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#f7f5ef" stroke="#3a3428" stroke-width="1.2"/>`; const q = s / n;
        for (let i = 1; i < n; i++) h += `<path d="M${x + i * q} ${y}V${y + s}M${x} ${y + i * q}H${x + s}" stroke="#cfc8b8" stroke-width=".6"/>`;
        const rows = k === 5 ? [5, 5, 4, 3, 2] : [k, k, k];
        rows.forEach((w, i) => { h += `<rect x="${x}" y="${y + s - (i + 1) * q}" width="${w * q}" height="${q}" fill="${col}" opacity=".85"/><rect x="${x + s - w * q}" y="${y + i * q}" width="${w * q}" height="${q}" fill="#1f4e9a" opacity=".85"/>`; }); return h; };
      const star = (cx, cy, R, cols) => { const pt = a => [cx + R * Math.cos(a), cy + R * Math.sin(a)], tri = (a, col) => { const p = [pt(a), pt(a + 2 * Math.PI / 3), pt(a + 4 * Math.PI / 3)]; return `<path d="M${p.map(v => v.map(n => n.toFixed(1)).join(' ')).join('L')}Z" fill="${col}" stroke="#3a3428" stroke-width="1"/>`; };
        let h = tri(-Math.PI / 2, '#f7f5ef') + tri(Math.PI / 2, '#f7f5ef'); const hx = R / 2;
        for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3, tip = pt(a), b1 = [cx + R / Math.sqrt(3) * Math.cos(a - Math.PI / 6), cy + R / Math.sqrt(3) * Math.sin(a - Math.PI / 6)], b2 = [cx + R / Math.sqrt(3) * Math.cos(a + Math.PI / 6), cy + R / Math.sqrt(3) * Math.sin(a + Math.PI / 6)];
          h += `<path d="M${tip.map(n => n.toFixed(1)).join(' ')}L${b1.map(n => n.toFixed(1)).join(' ')}L${b2.map(n => n.toFixed(1)).join(' ')}Z" fill="${cols[k]}" stroke="#3a3428" stroke-width="1"/>`; }
        return h; };
      const SC = ['#c0392b', '#e0a020', '#14864a', '#1f4e9a', '#6a3a8a', '#2b2a28'];
      g += `<line x1="30" y1="${o + RH / 2}" x2="30" y2="${o + RH * (F.length - .5)}" stroke="#b8ad98" stroke-width="2.4" stroke-dasharray="4 4"/>`;
      F.forEach(([yr, nm, ds], k) => { const y = o + RH * k, cy = y + RH / 2;
        g += `<rect x="4" y="${cy - 26}" width="52" height="52" rx="8" fill="#fff" stroke="#d8d0c0"/>`;
        if (k === 0) g += sq(9, cy - 21, 42, 16, 5, '#c0392b');
        else if (k === F.length - 1) g += sq(9, cy - 21, 42, 8, 4, '#d9a066');
        else g += star(30, cy + 1, 24, k === 1 ? SC.map((c, i) => i % 2 ? '#f7f5ef' : c) : SC);
        g += `<text x="68" y="${cy - 6}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="68" y="${cy + 14}" font-size="13" fill="#5a544a"><tspan font-weight="800" fill="#c0392b">${esc(yr)}</tspan> · ${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // agon: the 91-cell hexagonal board — the throne in the middle, five rings round it (red and ivory in turn), and the starting layout: each side's queen and six guards alternating round the edge
    agonBoard: () => { const u = 26, W = 300, H = 262, A = agonHex(u, W / 2, H / 2); let g = A.g;
      [[0, -5, 4], [2, -5, 1], [4, -5, 3], [5, -4, 1], [-2, -3, 1], [-4, -1, 3], [5, -1, 3], [-5, 1, 1], [4, 1, 1], [2, 3, 3], [-5, 4, 3], [-4, 5, 1], [-2, 5, 3], [0, 5, 2]].forEach(([q, r, k]) => { g += A.pc(q, r, k); });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // agon: a step goes along the same ring or one ring inwards (green ✓), never outwards (red ×)
    agonMove: () => { const u = 26, W = 300, H = 262, A = agonHex(u, W / 2, H / 2, 1); let g = A.g;
      const me = [1, -3];
      [[2, -3], [1, -2], [0, -2], [0, -3], [1, -4], [2, -4]].forEach(([q, r]) => { const [x, y] = A.P(q, r), ok = A.ring(q, r) <= 3;
        g += `<path d="${A.hx(x, y, A.R - 1.5)}" fill="${ok ? '#8fd0a8' : '#f0a49a'}"/>`;
        g += ok ? `<path d="M${x - 6} ${y}l4 4.5 8-9" fill="none" stroke="#0e6a38" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>`; });
      g += A.pc(...me, 1);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // agon: capture by sandwiching — (1) the white guard steps in, the black guard is caught between two white ones in a line; (2) its owner moves it out to the edge ring
    agonCapture: () => { const u = 26, W = 300, H = 262, A = agonHex(u, W / 2, H / 2, 1); let g = A.g;
      const arr = (a, b, col, dash, id) => { const [x0, y0] = A.P(...a), [x1, y1] = A.P(...b), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L; return `<path d="M${x0 + ux * 11} ${y0 + uy * 11}L${x1 - ux * 12} ${y1 - uy * 12}" stroke="${col}" stroke-width="3"${dash ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#${id})"/>`; };
      const [bx, by] = A.P(0, -2), [ax, ay] = A.P(-1, -2), [cx, cy] = A.P(1, -2);
      g += `<path d="M${ax} ${ay}L${cx} ${cy}" stroke="#d9b04a" stroke-width="5" opacity=".9" stroke-linecap="round"/>`;
      g += A.pc(-2, -1, 1, .35) + A.pc(1, -2, 1) + A.pc(-1, -2, 1) + A.pc(0, -2, 3, .55);
      g += `<circle cx="${bx}" cy="${by}" r="${A.R * .9}" fill="none" stroke="#c0392b" stroke-width="2.4" stroke-dasharray="4 3"/>`;
      g += arr([-2, -1], [-1, -2], '#2a5a8a', 0, 'acA') + arr([0, -2], [2, -5], '#c0392b', 1, 'acB') + A.pc(2, -5, 3);
      const badge = (q, r, n, col, dx, dy) => { const [x, y] = A.P(q, r); return `<circle cx="${x + dx}" cy="${y + dy}" r="9" fill="${col}"/><text x="${x + dx}" y="${y + dy + 4.5}" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">${n}</text>`; };
      g += badge(-2, -1, 1, '#2a5a8a', -14, 10) + badge(2, -5, 2, '#c0392b', 14, -8);
      const mk = (id, col) => `<marker id="${id}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs>${mk('acA', '#2a5a8a')}${mk('acB', '#c0392b')}</defs>${g}</svg>`; },
    // dots and boxes: a long chain and the double-cross — (1) B opens a chain of five; A takes three, then (2) gives the last two away with the end line; (3) B takes both with one line and must move again
    dotsChain: () => { const S = 50, ox = 25, W = ox * 2 + S * 5, top = 24, H = top + S + 30; let g = '';
      const ln = (x1, y1, x2, y2, col, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="4" stroke-linecap="round"${dash ? ' stroke-dasharray="7 5"' : ''}/>`;
      const X = i => ox + i * S, y0 = top, y1 = top + S, A = '#2a5a8a', B = '#c0392b';
      for (let i = 0; i < 5; i++) { const own = i < 3 ? 'A' : 'B', col = i < 3 ? A : B; g += `<rect x="${X(i) + 3}" y="${y0 + 3}" width="${S - 6}" height="${S - 6}" fill="${col}" opacity=".12"/><text x="${X(i) + S / 2}" y="${y0 + S / 2 + 8}" font-size="22" font-weight="800" fill="${col}" text-anchor="middle">${own}</text>`; }
      g += ln(X(0), y0, X(5), y0, '#8a8478') + ln(X(0), y1, X(5), y1, '#8a8478');
      g += ln(X(0), y0, X(0), y1, B) + ln(X(1), y0, X(1), y1, A) + ln(X(2), y0, X(2), y1, A) + ln(X(3), y0, X(3), y1, A) + ln(X(5), y0, X(5), y1, A) + ln(X(4), y0, X(4), y1, B, 1);
      for (let i = 0; i <= 5; i++) g += `<circle cx="${X(i)}" cy="${y0}" r="4.5" fill="#2b2a28"/><circle cx="${X(i)}" cy="${y1}" r="4.5" fill="#2b2a28"/>`;
      const bd = (x, y, n, col) => `<circle cx="${x}" cy="${y}" r="10" fill="${col}"/><text x="${x}" y="${y + 4.5}" font-size="13" font-weight="800" fill="#fff" text-anchor="middle">${n}</text>`;
      g += bd(X(0), y1 + 18, 1, B) + bd(X(5), y1 + 18, 2, A) + bd(X(4), y1 + 18, 3, B);
      g += `<path d="M${X(1)} ${y0 - 12}H${X(3)}" stroke="${A}" stroke-width="2" marker-end="url(#dcA)"/><path d="M${X(1)} ${y0 - 17}v10" stroke="${A}" stroke-width="2"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="dcA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${A}"/></marker></defs>${g}</svg>`; },
    // connect four: the 7 × 6 frame, a disc dropping to the lowest empty hole, and red's threat on the third row (odd) — the hole under it is empty, so whoever fills that hole hands red the win
    connect4Gravity: () => { const S = 38, ox = 26, oy = 34, W = ox + S * 7 + 10, H = oy + S * 6 + 14, R = '#d0352b', Y = '#e8b820'; let g = `<rect x="${ox - 6}" y="${oy - 6}" width="${S * 7 + 12}" height="${S * 6 + 12}" rx="10" fill="#1f4e9a"/>`;
      const C = [['Y', 'R', 'Y'], ['Y', 'R', 'R'], ['R', 'Y', 'R'], ['Y', 'Y', 'R'], ['R'], [], []];
      const cx = c => ox + c * S + S / 2, cy = r => oy + (5 - r) * S + S / 2;
      for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) { const p = C[c][r]; g += `<circle cx="${cx(c)}" cy="${cy(r)}" r="${S * .38}" fill="${p === 'R' ? R : p === 'Y' ? Y : '#f4f1ea'}" stroke="${p ? 'rgba(0,0,0,.25)' : '#16386f'}" stroke-width="1.5"/>`; }
      for (let r = 0; r < 6; r++) g += `<text x="${ox - 15}" y="${cy(r) + 5}" font-size="13" font-weight="800" fill="${r % 2 ? '#8a8478' : '#c0392b'}" text-anchor="middle">${r + 1}</text>`;
      g += `<rect x="${ox - 3}" y="${cy(2) - S / 2 + 2}" width="${S * 7 + 6}" height="${S - 4}" rx="6" fill="none" stroke="#c0392b" stroke-width="1.6" stroke-dasharray="3 3" opacity=".7"/>`;
      g += `<circle cx="${cx(4)}" cy="${cy(2)}" r="${S * .38}" fill="none" stroke="${R}" stroke-width="3" stroke-dasharray="5 3"/><circle cx="${cx(4)}" cy="${cy(1)}" r="${S * .38}" fill="none" stroke="#2b2a28" stroke-width="2.5"/><path d="M${cx(4) - 6} ${cy(1) - 6}l12 12M${cx(4) + 6} ${cy(1) - 6}l-12 12" stroke="#2b2a28" stroke-width="2.5" stroke-linecap="round"/>`;
      g += `<circle cx="${cx(6)}" cy="${oy - 20}" r="${S * .36}" fill="${Y}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/><path d="M${cx(6)} ${oy - 4}V${cy(0) - S * .5}" stroke="${Y}" stroke-width="3" stroke-dasharray="5 4" marker-end="url(#cgA)"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="cgA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c8960a"/></marker></defs>${g}</svg>`; },
    // solved games in time: Lucas's pipopipette, connect four, its solution, Berlekamp's book (text: the story's figL.time — [year, name, note])
    solvedTimeline: () => { const R = ((st('dots').figL || {}).time) || [], W = 300, RH = 50, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 70; let g = '';
      const C = ['#2a5a8a', '#d0352b', '#14864a', '#6a3a8a', '#8a5a24'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="15" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // hit & blow: one guess and its answer — the hidden code above, the guess below: same colour in the same place = a hit (pink pin), the right colour in another place = a blow (white pin)
    hitblowFeedback: () => { const K = ['#e0453a', '#f0a020', '#e8d040', '#3aa860', '#3a78d8', '#9a5ad0'], W = 300, H = 210, x0 = 34, dx = 52, ya = 46, yg = 156, r = 17; let g = '';
      g += `<rect x="${x0 - 26}" y="${ya - 30}" width="${dx * 3 + 52}" height="60" rx="12" fill="#1c2340"/><rect x="${x0 - 26}" y="${yg - 30}" width="${dx * 3 + 52}" height="60" rx="12" fill="#2b3683"/>`;
      const ans = [0, 1, 2, 3], gs = [0, 2, 4, 1], X = i => x0 + i * dx;
      const peg = (x, y, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K[c]}" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/><circle cx="${x - 5}" cy="${y - 6}" r="4.5" fill="#fff" opacity=".45"/>`;
      ans.forEach((c, i) => { g += peg(X(i), ya, c); }); gs.forEach((c, i) => { g += peg(X(i), yg, c); });
      g += `<path d="M${X(0)} ${ya + r + 3}V${yg - r - 3}" stroke="#e8458a" stroke-width="4"/>`;
      g += `<path d="M${X(1)} ${yg - r - 3}L${X(2)} ${ya + r + 3}" stroke="#8a8478" stroke-width="3" stroke-dasharray="6 4"/><path d="M${X(3)} ${yg - r - 3}L${X(1)} ${ya + r + 3}" stroke="#8a8478" stroke-width="3" stroke-dasharray="6 4"/>`;
      g += `<path d="M${X(2) - 7} ${yg - r - 16}l14 14M${X(2) + 7} ${yg - r - 16}l-14 14" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>`;
      const px = x0 + dx * 3 + 56, pin = (x, y, f) => `<circle cx="${x}" cy="${y}" r="8" fill="${f || '#1c2340'}" stroke="${f ? 'rgba(0,0,0,.35)' : '#4a5490'}" stroke-width="1.5"/>`;
      g += `<rect x="${px - 6}" y="${yg - 30}" width="${W - px}" height="60" rx="12" fill="#2b3683"/>` + pin(px + 14, yg - 12, '#e8458a') + pin(px + 38, yg - 12, '#f4f1ea') + pin(px + 14, yg + 12, '#f4f1ea') + pin(px + 38, yg + 12);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // how the answers shrink the field: 6 colours × 4 holes = 1296 codes; Knuth's method on one code — 256, 41, 6, 1 left, found at the 5th guess (bars on a log scale)
    hitblowSearch: () => { const K = ['#e0453a', '#f0a020', '#e8d040', '#3aa860', '#3a78d8', '#9a5ad0'], W = 300, RH = 40, o = 30, H = o + RH * 5 + 8; let g = '';
      const rows = [[[0, 0, 1, 1], 0, 1, 256], [[1, 2, 3, 3], 0, 2, 41], [[2, 1, 2, 4], 1, 1, 6], [[2, 3, 0, 2], 0, 1, 1], [[3, 1, 4, 5], 4, 0, 1]];
      const bx = 120, bw = W - bx - 8, L = n => Math.max(6, Math.log(n) / Math.log(1296) * bw);
      g += `<rect x="${bx}" y="4" width="${bw}" height="18" rx="4" fill="#8a94c8"/><text x="${bx + bw - 6}" y="18" font-size="13" font-weight="800" fill="#fff" text-anchor="end">1296</text>`;
      rows.forEach(([cs, h, b, n], k) => { const y = o + RH * k + RH / 2;
        cs.forEach((c, i) => { g += `<circle cx="${14 + i * 21}" cy="${y}" r="9" fill="${K[c]}" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>`; });
        for (let j = 0; j < 4; j++) { const f = j < h ? '#e8458a' : j < h + b ? '#f4f1ea' : '#2b3683'; g += `<circle cx="${96 + (j % 2) * 11}" cy="${y - 5.5 + (j >> 1) * 11}" r="4.3" fill="${f}" stroke="#2b3683" stroke-width="1"/>`; }
        const done = k === rows.length - 1, w = done ? 26 : L(n);
        g += `<rect x="${bx}" y="${y - 10}" width="${w}" height="20" rx="4" fill="${done ? '#14864a' : '#2b3683'}"/>`;
        g += done ? `<path d="M${bx + 7} ${y}l4.5 5 9-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : `<text x="${bx + w + 6}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28">${n}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the code-breaking games in time (text: the story's figL.time — [year, name, note])
    hitblowFive: () => { const R = ((st('hitblow').figL || {}).time) || [], W = 300, RH = 50, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 84; let g = '';
      const C = ['#8a5a24', '#2a5a8a', '#c0392b', '#14864a', '#6a3a8a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // futebol de botão: the flick — the palheta presses the button's edge (1), the button strikes the ball, and the ball flies past the keeper into the goal (2)
    botaoFlick: () => { const W = 300, H = 300; let g = `<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="#2f8a3a"/>`;
      for (let i = 0; i < 6; i++) g += `<rect x="0" y="${i * 50}" width="${W}" height="25" fill="#fff" opacity=".05"/>`;
      g += `<path d="M30 0V70H270V0" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/><path d="M95 0V32H205V0" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/>`;
      g += `<rect x="112" y="0" width="76" height="8" fill="#f4f1ea" stroke="#8a8478"/><path d="M112 8h76" stroke="#d8d4c8" stroke-width="2"/>`;
      g += `<rect x="128" y="12" width="34" height="14" rx="2" fill="#2a4a8a" stroke="#14264a" stroke-width="1.5"/>`;
      const bx = 112, by = 236, ox = 142, oy = 150;
      g += `<path d="M${bx + 6} ${by - 22}L${ox - 5} ${oy + 11}" stroke="#f0c020" stroke-width="3.2" marker-end="url(#bfA)"/>`;
      g += `<path d="M${ox + 4} ${oy - 8}Q${172} ${80} ${178} ${14}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" marker-end="url(#bfB)"/>`;
      g += `<circle cx="${ox}" cy="${oy}" r="6.5" fill="#f4f1ea" stroke="#2b2a28" stroke-width="1.4"/>`;
      g += `<circle cx="${bx}" cy="${by}" r="22" fill="#d0352b" stroke="#7a1a12" stroke-width="2"/><circle cx="${bx}" cy="${by}" r="13" fill="none" stroke="#f4d0c8" stroke-width="1.6"/>`;
      g += `<path d="M${bx - 18} ${by + 34}L${bx + 2} ${by + 14}L${bx + 14} ${by + 26}L${bx - 6} ${by + 46}Z" fill="#3a3430" stroke="#14110f" stroke-width="1.5"/>`;
      g += `<circle cx="${bx - 26}" cy="${by + 40}" r="10" fill="#c0392b"/><text x="${bx - 26}" y="${by + 44.5}" font-size="13" font-weight="800" fill="#fff" text-anchor="middle">1</text>`;
      g += `<circle cx="${190}" cy="${60}" r="10" fill="#c0392b"/><text x="190" y="64.5" font-size="13" font-weight="800" fill="#fff" text-anchor="middle">2</text>`;
      [[200, 200, '#d0352b'], [60, 150, '#d0352b'], [230, 120, '#f4f1ea'], [90, 90, '#f4f1ea']].forEach(([x, y, c]) => { g += `<circle cx="${x}" cy="${y}" r="18" fill="${c}" stroke="${c === '#f4f1ea' ? '#8a8478' : '#7a1a12'}" stroke-width="2" opacity=".9"/>`; });
      const mk = (id, col) => `<marker id="${id}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs>${mk('bfA', '#f0c020')}${mk('bfB', '#fff')}</defs>${g}</svg>`; },
    // futebol de botão: a team (ten buttons and the keeper's block) and Brazil's three classic rule sets by the number of touches (text: the story's figL.rules — [touches, name])
    botaoRules: () => { const R = ((st('botao').figL || {}).rules) || [], W = 300, H = 262; let g = `<rect x="0" y="0" width="${W}" height="112" rx="10" fill="#2f8a3a"/><path d="M10 104H290M110 104V84H190V104" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/><path d="M128 112V106H172V112" fill="none" stroke="#fff" stroke-width="2"/>`;
      g += `<rect x="134" y="90" width="32" height="12" rx="2" fill="#2a4a8a" stroke="#14264a" stroke-width="1.4"/>`;
      [[40, 70], [100, 72], [200, 72], [260, 70], [70, 46], [150, 52], [230, 46], [110, 24], [190, 24], [150, 14]].forEach(([x, y]) => { g += `<circle cx="${x}" cy="${y}" r="10" fill="#d0352b" stroke="#7a1a12" stroke-width="1.5"/>`; });
      R.forEach(([n, nm], k) => { const cw = 92, x = 4 + k * (cw + 6), y = 126;
        g += `<rect x="${x}" y="${y}" width="${cw}" height="132" rx="10" fill="#f4efe2" stroke="#d8cfb8"/><text x="${x + cw / 2}" y="${y + 46}" font-size="38" font-weight="800" fill="#2f8a3a" text-anchor="middle">${esc(n)}</text>`;
        const t = +n || 0; for (let i = 0; i < t; i++) { const row = Math.floor(i / 6), m = Math.min(6, t - row * 6); g += `<circle cx="${x + cw / 2 - (m - 1) * 6 + (i % 6) * 12}" cy="${y + 64 + row * 11}" r="4" fill="#d0352b"/>`; }
        const words = String(nm).split(/\n/); words.forEach((w, j) => { g += `<text x="${x + cw / 2}" y="${y + 104 + j * 17}" font-size="13" font-weight="800" fill="#2b2a28" text-anchor="middle">${esc(w)}</text>`; }); });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the flicking-football family (names and notes: the story's figL.family — [botão, note], then the cousins)
    botaoFamily: () => { const F = ((st('botao').figL || {}).family) || [], W = 300, RH = 46, top = 66; if (!F.length) return `<svg viewBox="0 0 ${W} 40" role="img"></svg>`;
      const [c0, ...rest] = F, K = ['#2a5a8a', '#c0392b', '#8a5a24', '#6a3a8a'], H = top + 14 + RH * rest.length; let g = '';
      g += `<rect x="6" y="6" width="${W - 12}" height="50" rx="10" fill="#2f8a3a"/><text x="${W / 2}" y="28" font-size="16" font-weight="800" fill="#fff" text-anchor="middle">${esc(c0[0])}</text><text x="${W / 2}" y="46" font-size="13" fill="#e8f4d8" text-anchor="middle">${esc(c0[1])}</text>`;
      g += `<line x1="26" y1="56" x2="26" y2="${top + 14 + RH * (rest.length - 1) + 6}" stroke="#b8ad98" stroke-width="2.4"/>`;
      rest.forEach((r, k) => { const y = top + 14 + RH * k + 6; g += `<path d="M26 ${y}H44" stroke="#b8ad98" stroke-width="2.4"/><circle cx="52" cy="${y}" r="7" fill="${K[k % K.length]}"/><text x="66" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(r[0])}</text><text x="66" y="${y + 19}" font-size="13" fill="#5a544a">${esc(r[1])}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // rod hockey: the players stand in slots cut through the surface; each is moved by a rod under the board — push or pull it to slide the player along the slot (1), spin it to swing the stick (2)
    hockeyRod: () => { const W = 300, H = 200, ox = 38, oy = 20, rw = 224, rh = 170; let g = `<rect x="${ox}" y="${oy}" width="${rw}" height="${rh}" rx="34" fill="#e9eef4" stroke="#2a4a6a" stroke-width="4"/>`;
      g += `<path d="M${ox + rw / 2} ${oy}V${oy + rh}" stroke="#c0392b" stroke-width="2"/><circle cx="${ox + rw / 2}" cy="${oy + rh / 2}" r="20" fill="none" stroke="#2a5a8a" stroke-width="1.6"/>`;
      g += `<rect x="${ox - 4}" y="${oy + rh / 2 - 14}" width="8" height="28" fill="#1d1b1b"/><rect x="${ox + rw - 4}" y="${oy + rh / 2 - 14}" width="8" height="28" fill="#1d1b1b"/>`;
      const S = [[60, 46, 116, 36, .4, '#d0352b'], [60, 150, 116, 160, .6, '#d0352b'], [88, 98, 140, 98, .45, '#d0352b'], [50, 72, 50, 124, .3, '#d0352b'], [168, 30, 224, 48, .5, '#2a5a8a'], [168, 166, 224, 148, .3, '#2a5a8a'], [180, 98, 232, 98, .4, '#2a5a8a']];
      S.forEach(([x1, y1, x2, y2]) => { g += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#7a8a9a" stroke-width="6" stroke-linecap="round" opacity=".6"/>`; });
      const fig = (x, y, c) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}" stroke="#1d1b1b" stroke-width="1.5"/><path d="M${x + 6} ${y + 4}l10 6" stroke="#5a3a1a" stroke-width="3" stroke-linecap="round"/>`;
      const at = k => { const [x1, y1, x2, y2, t] = S[k]; return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]; };
      S.forEach((v, k) => { const [x, y] = at(k); g += fig(x, y, v[5]); });
      const [hx, hy] = at(2);
      g += `<circle cx="150" cy="74" r="5" fill="#1d1b1b"/>`;
      g += `<path d="M${hx} ${hy}L${ox - 2} 120" stroke="#8a8478" stroke-width="3" stroke-dasharray="5 4"/><path d="M${ox - 2} 120L14 132" stroke="#5a3a1a" stroke-width="6" stroke-linecap="round"/><circle cx="12" cy="133" r="7" fill="#5a3a1a"/>`;
      g += `<path d="M18 156L40 145M40 145l-8 1M40 145l-4 7M18 156l8-1M18 156l4-7" stroke="#2a5a8a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
      g += `<path d="M2 116a12 12 0 0 1 20 -2" fill="none" stroke="#c0392b" stroke-width="2.6"/><path d="M22 114l-7 -2M22 114l-1 -7" stroke="#c0392b" stroke-width="2.6" stroke-linecap="round"/>`;
      const bd = (x, y, n, c) => `<circle cx="${x}" cy="${y}" r="10" fill="${c}"/><text x="${x}" y="${y + 4.5}" font-size="13" font-weight="800" fill="#fff" text-anchor="middle">${n}</text>`;
      g += bd(22, 176, 1, '#2a5a8a') + bd(12, 96, 2, '#c0392b');
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // air hockey: the table full of air holes floats the puck; a bank shot off the side rail beats the mallet guarding the middle of the goal
    airTable: () => { const W = 300, H = 300, ox = 50, oy = 12, rw = 200, rh = 276; let g = `<rect x="${ox - 8}" y="${oy - 8}" width="${rw + 16}" height="${rh + 16}" rx="14" fill="#2b2a28"/><rect x="${ox}" y="${oy}" width="${rw}" height="${rh}" rx="8" fill="#eef1f4"/>`;
      for (let y = oy + 10; y < oy + rh; y += 14) for (let x = ox + 10; x < ox + rw; x += 14) g += `<circle cx="${x}" cy="${y}" r="1.4" fill="#9aa4ae"/>`;
      g += `<path d="M${ox} ${oy + rh / 2}H${ox + rw}" stroke="#d0352b" stroke-width="2"/><circle cx="${ox + rw / 2}" cy="${oy + rh / 2}" r="26" fill="none" stroke="#d0352b" stroke-width="1.6"/>`;
      g += `<rect x="${ox + rw / 2 - 34}" y="${oy - 8}" width="68" height="8" fill="#0d0c0b"/><rect x="${ox + rw / 2 - 34}" y="${oy + rh}" width="68" height="8" fill="#0d0c0b"/>`;
      const p0 = [128, 236], p1 = [ox + rw - 9, 132], p2 = [178, oy + 2];
      g += `<path d="M${p0[0]} ${p0[1]}L${p1[0]} ${p1[1]}L${p2[0]} ${p2[1] + 8}" fill="none" stroke="#e0a020" stroke-width="3.2" stroke-dasharray="7 5" marker-end="url(#atA)"/>`;
      g += `<path d="M${p1[0] - 22} ${p1[1] - 16}A26 26 0 0 0 ${p1[0] - 22} ${p1[1] + 16}" fill="none" stroke="#8a8478" stroke-width="1.6"/>`;
      g += `<circle cx="${ox + rw / 2 - 8}" cy="${oy + 40}" r="15" fill="#2a5a8a" stroke="#14264a" stroke-width="2"/><circle cx="${ox + rw / 2 - 8}" cy="${oy + 40}" r="6" fill="#4a7ac0"/>`;
      g += `<circle cx="${p0[0]}" cy="${p0[1]}" r="10" fill="#f0c020" stroke="#8a6a10" stroke-width="1.6"/><circle cx="${p0[0] - 16}" cy="${p0[1] + 24}" r="15" fill="#d0352b" stroke="#7a1a12" stroke-width="2"/><circle cx="${p0[0] - 16}" cy="${p0[1] + 24}" r="6" fill="#f07a6a"/>`;
      g += `<path d="M18 200v-40M18 160l-5 8M18 160l5 8M32 200v-40M32 160l-5 8M32 160l5 8" stroke="#6ab0e0" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="atA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#e0a020"/></marker></defs>${g}</svg>`; },
    // table hockey in time (text: the story's figL.time — [year, name, note])
    hockeyFamily: () => { const R = ((st('hockey').figL || {}).time) || [], W = 300, RH = 50, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 84; let g = '';
      const C = ['#8a5a24', '#2a5a8a', '#6a3a8a', '#c0392b', '#14864a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // klondike: the layout — stock and waste top left, the four foundations top right, the seven tableau piles (1 to 7 cards, the top one face up)
    klondikeLayout: () => { const W = 300, cw = 36, ch = 50, gx = 42, ox = 6, ty = 6, py = 70; let g = `<rect x="0" y="0" width="${W}" height="190" rx="10" fill="#2f6b4f"/>`;
      const back = (x, y) => `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="4" fill="#b8342c" stroke="#fff" stroke-width="1.6"/><rect x="${x + 4}" y="${y + 4}" width="${cw - 8}" height="${ch - 8}" rx="2" fill="none" stroke="#f2c7c0" stroke-width="1"/>`;
      const face = (x, y, r, s) => { const red = s === '♥' || s === '♦'; return `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="4" fill="#fffdf6" stroke="#8a8478" stroke-width="1"/><text x="${x + 4}" y="${y + 14}" font-size="12" font-weight="800" fill="${red ? '#c0392b' : '#1d1b1b'}">${r}</text><text x="${x + cw / 2}" y="${y + 38}" font-size="18" fill="${red ? '#c0392b' : '#1d1b1b'}" text-anchor="middle">${s}</text>`; };
      const slot = (x, y) => `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="4" fill="none" stroke="#9cc8b0" stroke-width="1.4" stroke-dasharray="4 3"/>`;
      g += back(ox, ty) + back(ox + 2, ty - 2) + face(ox + gx, ty, '7', '♥');
      g += face(ox + gx * 3, ty, 'A', '♠') + face(ox + gx * 4, ty, '2', '♥') + slot(ox + gx * 5, ty) + slot(ox + gx * 6, ty);
      const up = [['K', '♠'], ['9', '♦'], ['5', '♣'], ['Q', '♥'], ['8', '♠'], ['3', '♦'], ['J', '♣']];
      for (let p = 0; p < 7; p++) { const x = ox + gx * p; for (let k = 0; k < p; k++) g += back(x, py + k * 9); g += face(x, py + p * 9, ...up[p]); }
      return `<svg viewBox="0 0 ${W} 190" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // freecell: four free cells and four foundations above eight face-up cascades; of the 32,000 numbered deals of the old bundled game, only #11982 cannot be solved
    freecellSolvable: () => { const W = 300, cw = 30, ch = 42, gx = 37, ox = 4; let g = `<rect x="0" y="0" width="${W}" height="140" rx="10" fill="#2f6b4f"/>`;
      const face = (x, y, r, s) => { const red = s === '♥' || s === '♦'; return `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="3" fill="#fffdf6" stroke="#8a8478" stroke-width="1"/><text x="${x + 2}" y="${y + 13}" font-size="12" font-weight="800" fill="${red ? '#c0392b' : '#1d1b1b'}">${r}</text><text x="${x + cw / 2}" y="${y + 33}" font-size="15" fill="${red ? '#c0392b' : '#1d1b1b'}" text-anchor="middle">${s}</text>`; };
      const slot = (x, y, c) => `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="3" fill="${c || 'none'}" stroke="#9cc8b0" stroke-width="1.4" stroke-dasharray="4 3"/>`;
      for (let i = 0; i < 4; i++) g += slot(ox + gx * i, 6, 'rgba(255,255,255,.08)'); g += face(ox + gx, 6, '9', '♣');
      for (let i = 4; i < 8; i++) g += slot(ox + gx * i, 6); g += face(ox + gx * 4, 6, 'A', '♦') + face(ox + gx * 5, 6, '2', '♠');
      g += `<path d="M${ox + gx * 4 - 4} 4V52" stroke="#9cc8b0" stroke-width="1.4"/>`;
      const cs = [['K', '♥', 'Q', '♣', 'J', '♦'], ['8', '♠', '7', '♥'], ['10', '♦', '9', '♠', '8', '♥'], ['6', '♣'], ['Q', '♠', 'J', '♥'], ['5', '♦', '4', '♠', '3', '♥'], ['7', '♣'], ['J', '♠', '10', '♥']];
      cs.forEach((c, i) => { for (let k = 0; k < c.length / 2; k++) g += face(ox + gx * i, 60 + k * 15, c[2 * k], c[2 * k + 1]); });
      g += `<rect x="4" y="152" width="${W - 8}" height="22" rx="5" fill="#14864a"/><rect x="${4 + (W - 8) * 11982 / 32000 - 2}" y="148" width="4" height="30" fill="#c0392b"/><text x="10" y="168" font-size="13" font-weight="800" fill="#fff">1</text><text x="${W - 10}" y="168" font-size="13" font-weight="800" fill="#fff" text-anchor="end">32000</text>`;
      g += `<text x="${4 + (W - 8) * 11982 / 32000}" y="196" font-size="14" font-weight="800" fill="#c0392b" text-anchor="middle">#11982</text>`;
      return `<svg viewBox="0 0 ${W} 202" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // patience in time (text: the story's figL.time — [year, name, note])
    patienceTimeline: () => { const R = ((st('solitaire').figL || {}).time) || [], W = 300, RH = 50, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 84; let g = '';
      const C = ['#8a5a24', '#6a3a8a', '#c0392b', '#2a5a8a', '#14864a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // sudoku: rows, columns and boxes — each must hold 1 to 9 once; the four 5s outside the top-left box rule out its rows and columns (red bands) and leave one cell for its 5 (green)
    sudokuRules: () => { const S = 32, o = 6, W = S * 9 + o * 2; let g = `<rect x="${o}" y="${o}" width="${S * 9}" height="${S * 9}" fill="#fff"/>`;
      const fives = [[1, 5], [2, 7], [6, 0], [4, 1]], T = [0, 2];
      fives.forEach(([r, c]) => { if (r < 3) g += `<rect x="${o}" y="${o + r * S}" width="${S * 9}" height="${S}" fill="#f3c9c2" opacity=".75"/>`; else g += `<rect x="${o + c * S}" y="${o}" width="${S}" height="${S * 9}" fill="#f3c9c2" opacity=".75"/>`; });
      g += `<rect x="${o + T[1] * S}" y="${o + T[0] * S}" width="${S}" height="${S}" fill="#8fd0a8"/>`;
      for (let i = 0; i <= 9; i++) { const w = i % 3 ? 1 : 2.6, c = i % 3 ? '#b8ad98' : '#2b2a28'; g += `<path d="M${o + i * S} ${o}V${o + S * 9}M${o} ${o + i * S}H${o + S * 9}" stroke="${c}" stroke-width="${w}"/>`; }
      g += `<rect x="${o}" y="${o}" width="${S * 3}" height="${S * 3}" fill="none" stroke="#14864a" stroke-width="4"/>`;
      const num = (r, c, n, col) => `<text x="${o + c * S + S / 2}" y="${o + r * S + S / 2 + 7}" font-size="20" font-weight="800" fill="${col}" text-anchor="middle">${n}</text>`;
      fives.forEach(([r, c]) => { g += num(r, c, 5, '#c0392b'); });
      [[0, 0, 3], [1, 1, 8], [2, 0, 2], [1, 2, 9], [3, 4, 1], [5, 6, 7], [7, 3, 4], [8, 8, 6], [0, 6, 4], [6, 5, 8]].forEach(([r, c, n]) => { g += num(r, c, n, '#2b2a28'); });
      g += num(T[0], T[1], 5, '#0e6a38');
      return `<svg viewBox="0 0 ${W} ${W}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the 17-clue minimum: a puzzle with only 17 givens that still has one answer; with 16 none exists (exhaustive computer search, 2012)
    sudokuSeventeen: () => { const S = 26, o = 6, G = '000000010400000000020000000000050407008000300001090000300400200050100000000806000', W = 300, H = S * 9 + o * 2; let g = `<rect x="${o}" y="${o}" width="${S * 9}" height="${S * 9}" fill="#fff"/>`;
      for (let i = 0; i <= 9; i++) { const w = i % 3 ? 1 : 2.4, c = i % 3 ? '#c8c0b0' : '#2b2a28'; g += `<path d="M${o + i * S} ${o}V${o + S * 9}M${o} ${o + i * S}H${o + S * 9}" stroke="${c}" stroke-width="${w}"/>`; }
      [...G].forEach((ch, i) => { if (ch !== '0') { const r = Math.floor(i / 9), c = i % 9; g += `<rect x="${o + c * S + 2}" y="${o + r * S + 2}" width="${S - 4}" height="${S - 4}" rx="3" fill="#e2efe6"/><text x="${o + c * S + S / 2}" y="${o + r * S + S / 2 + 6}" font-size="16" font-weight="800" fill="#14864a" text-anchor="middle">${ch}</text>`; } });
      const x0 = o + S * 9 + 8, cx = (x0 + W) / 2;
      g += `<text x="${cx}" y="70" font-size="34" font-weight="800" fill="#14864a" text-anchor="middle">17</text><circle cx="${cx}" cy="94" r="11" fill="#14864a"/><path d="M${cx - 6} 94l4 4.5 8-9" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
      g += `<text x="${cx}" y="168" font-size="34" font-weight="800" fill="#8a8478" text-anchor="middle">16</text><circle cx="${cx}" cy="192" r="11" fill="#c0392b"/><path d="M${cx - 5} 187l10 10M${cx + 5} 187l-10 10" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // sudoku in time (text: the story's figL.time — [year, name, note])
    sudokuTimeline: () => { const R = ((st('sudoku').figL || {}).time) || [], W = 300, RH = 50, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 70; let g = '';
      const C = ['#8a5a24', '#6a3a8a', '#2a5a8a', '#c0392b', '#14864a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // mahjong solitaire: which tiles are free — nothing on top, and the left or the right side open (✓ free, × not)
    shanghaiFree: () => { const W = 300, w = 34, h = 46, H = 236; let g = `<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="#1f6a4c"/>`;
      const sh = (x, y) => `<rect x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="3.5" fill="#000" opacity=".25"/>`;
      const T = (x, y, k, n, col) => sh(x, y) + mjTile(x, y, w, h, k, n, col);
      const ok = (x, y, yes) => `<circle cx="${x}" cy="${y}" r="10" fill="${yes ? '#14864a' : '#c0392b'}" stroke="#fff" stroke-width="1.5"/>` + (yes ? `<path d="M${x - 5} ${y}l3.5 4 7-8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="M${x - 4.5} ${y - 4.5}l9 9M${x + 4.5} ${y - 4.5}l-9 9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`);
      const r1 = 34, x1 = 70; [['p', 3], ['s', 5], ['m', 2], ['z', '中', '#c62828']].forEach(([k, n, c], i) => { g += T(x1 + i * w, r1, k, n, c); });
      g += `<rect x="${x1 + w * 1.5 + 4}" y="${r1 - 2}" width="${w}" height="${h}" rx="3.5" fill="#000" opacity=".3"/>` + mjTile(x1 + w * 1.5 - 2, r1 - 8, w, h, 'z', '發', '#14864a');
      g += ok(x1 - 4, r1 - 6, 1) + ok(x1 + w * 4 + 4, r1 - 6, 1) + ok(x1 + w * 2 + 2, r1 - 14, 1) + ok(x1 + w * 1.5, r1 + h + 12, 0) + ok(x1 + w * 2.5, r1 + h + 12, 0);
      const r2 = 150, x2 = 90; [['p', 7], ['z', '東'], ['s', 1]].forEach(([k, n, c], i) => { g += T(x2 + i * w, r2, k, n, c); });
      g += ok(x2 - 4, r2 - 6, 1) + ok(x2 + w * 1.5, r2 - 10, 0) + ok(x2 + w * 3 + 4, r2 - 6, 1);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the turtle: the classic 144-tile layout seen from above — 87 tiles on the bottom layer, then 36, 16, 4 and 1 (darker = higher)
    shanghaiTurtle: () => { const u = 19, v = 25, ox = 7, oy = 8, W = 300, H = 250; let g = '';
      const L1 = [[1, 12], [3, 10], [2, 11], [1, 12], [1, 12], [2, 11], [3, 10], [1, 12]], tiles = [];
      L1.forEach(([a, b], r) => { for (let c = a; c <= b; c++) tiles.push([c, r, 0]); }); tiles.push([0, 3.5, 0], [13, 3.5, 0], [14, 3.5, 0]);
      for (let r = 1; r <= 6; r++) for (let c = 4; c <= 9; c++) tiles.push([c, r, 1]);
      for (let r = 2; r <= 5; r++) for (let c = 5; c <= 8; c++) tiles.push([c, r, 2]);
      for (let r = 3; r <= 4; r++) for (let c = 6; c <= 7; c++) tiles.push([c, r, 3]); tiles.push([6.5, 3.5, 4]);
      const C = ['#f4efe2', '#d9e8d0', '#a8cf9a', '#6aa86a', '#2f7a4a'];
      tiles.forEach(([c, r, z]) => { const x = ox + c * u - z * 2, y = oy + r * v - z * 2.5; g += `<rect x="${x + 1.5}" y="${y + 2}" width="${u - 1}" height="${v - 1}" rx="2.5" fill="#000" opacity=".18"/><rect x="${x}" y="${y}" width="${u - 1}" height="${v - 1}" rx="2.5" fill="${C[z]}" stroke="#5a544a" stroke-width=".8"/>`; });
      const n = [87, 36, 16, 4, 1]; n.forEach((k, z) => { const x = 14 + z * 58; g += `<rect x="${x}" y="222" width="16" height="20" rx="2.5" fill="${C[z]}" stroke="#5a544a" stroke-width=".8"/><text x="${x + 22}" y="237" font-size="14" font-weight="800" fill="#2b2a28">${k}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // mahjong solitaire in time (text: the story's figL.time — [year, name, note])
    shanghaiTimeline: () => { const R = ((st('shanghai').figL || {}).time) || [], W = 300, RH = 50, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 70; let g = '';
      const C = ['#8a8478', '#2a5a8a', '#c0392b', '#6a3a8a', '#14864a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // samegame: tap a group of two or more touching tiles of one colour (5 blue tiles, outlined) — it vanishes, the tiles above fall, the empty column closes up to the left
    samegameGroup: () => { const C = { O: '#e2672e', Y: '#e8b832', G: '#7a8f3a', B: '#2e6f93' }, S = 21, W = 300, H = 6 * S + 16;
      const before = ['OYYGOO', 'BOGYY.', 'BBBB..', 'YGOOGY', 'GYYOB.', 'OOGY..'], grp = { '1,0': 1, '2,0': 1, '2,1': 1, '2,2': 1, '2,3': 1 };
      const after = before.map((col, c) => [...col].filter((ch, r) => ch !== '.' && !grp[c + ',' + r]).join('')).filter(s => s.length).map(s => s.padEnd(6, '.'));
      while (after.length < 6) after.push('......');
      const board = (cols, ox, mark) => { let g = `<rect x="${ox - 3}" y="5" width="${S * 6 + 6}" height="${S * 6 + 6}" rx="6" fill="#fbf6ea" stroke="#d8cfb8"/>`;
        cols.forEach((col, c) => [...col].forEach((ch, r) => { if (ch === '.') return; const x = ox + c * S, y = 8 + (5 - r) * S; g += `<rect x="${x + 1}" y="${y + 1}" width="${S - 2}" height="${S - 2}" rx="3.5" fill="${C[ch]}"/>`;
          if (mark && grp[c + ',' + r]) g += `<rect x="${x + 1}" y="${y + 1}" width="${S - 2}" height="${S - 2}" rx="3.5" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="${x + S / 2}" cy="${y + S / 2}" r="3" fill="#fff"/>`; }));
        return g; };
      let g = board(before, 6, 1) + board(after, W - 6 - S * 6, 0);
      g += `<path d="M${6 + S * 6 + 6} ${H / 2}H${W - 6 - S * 6 - 8}" stroke="#2b2a28" stroke-width="3" marker-end="url(#sgA)"/>`;
      const bx = W - 6 - S * 6; g += `<path d="M${bx + S * 1.5} ${8 + S * 0.6}v${S * 1.4}" stroke="#c0392b" stroke-width="2.4" marker-end="url(#sgB)"/><path d="M${bx + S * 4.6} ${8 + S * 0.5}h-${S * 1.6}" stroke="#c0392b" stroke-width="2.4" marker-end="url(#sgB)"/>`;
      const mk = (id, col) => `<marker id="${id}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs>${mk('sgA', '#2b2a28')}${mk('sgB', '#c0392b')}</defs>${g}</svg>`; },
    // samegame scoring: (n − 2)² points for a group of n — 2 tiles score 0, 5 score 9, 10 score 64; one big group beats many small ones
    samegameScore: () => { const W = 300, H = 210, base = 180, bw = 24, gap = (W - 20 - bw * 9) / 8; let g = `<line x1="8" y1="${base + .5}" x2="${W - 8}" y2="${base + .5}" stroke="#b8ad98" stroke-width="1.5"/>`;
      for (let n = 2; n <= 10; n++) { const k = n - 2, v = k * k, h = v / 64 * 140, x = 10 + k * (bw + gap), hi = n === 5 || n === 10;
        g += `<rect x="${x}" y="${base - h}" width="${bw}" height="${Math.max(h, 1.5)}" rx="4" fill="${hi ? '#e2672e' : '#e8b832'}"/><text x="${x + bw / 2}" y="${base - h - 6}" font-size="13" font-weight="800" fill="${hi ? '#c0392b' : '#5a544a'}" text-anchor="middle">${v}</text><text x="${x + bw / 2}" y="${base + 18}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="middle">${n}</text>`; }
      g += `<text x="12" y="22" font-size="17" font-weight="800" fill="#2e6f93">(n − 2)²</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // samegame in time (text: the story's figL.time — [year, name, note])
    samegameTimeline: () => { const R = ((st('samegame').figL || {}).time) || [], W = 300, RH = 50, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 62; let g = '';
      const C = ['#e2672e', '#e8b832', '#7a8f3a', '#2e6f93', '#6a3a8a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // playing-card suits through time (roughly corresponding columns): Mamluk cups, coins, swords, polo sticks → Latin cups, coins, swords, batons
    // → German hearts, bells, leaves, acorns → French ♥ ♦ ♠ ♣ (c. 1480). Row names and dates: the story's figL.suits — [name, date]
    cardsSuits: () => { const R = ((st('cards').figL || {}).suits) || [], W = 300, RH = 62, o = 6, H = o * 2 + RH * 4 - 8, X = [126, 170, 214, 258]; let g = '';
      const ic = {
        cup: (x, y, c) => `<path d="M${x - 10} ${y - 12}H${x + 10}Q${x + 10} ${y + 2} ${x} ${y + 3}Q${x - 10} ${y + 2} ${x - 10} ${y - 12}Z" fill="${c}" stroke="#6a4a10" stroke-width="1.2"/><rect x="${x - 1.6}" y="${y + 3}" width="3.2" height="7" fill="${c}"/><ellipse cx="${x}" cy="${y + 11}" rx="7" ry="2.6" fill="${c}" stroke="#6a4a10" stroke-width="1"/>`,
        coin: (x, y, c) => `<circle cx="${x}" cy="${y}" r="12" fill="${c}" stroke="#6a4a10" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="7.5" fill="none" stroke="#6a4a10" stroke-width="1"/><circle cx="${x}" cy="${y}" r="2.4" fill="#6a4a10"/>`,
        sword: (x, y, c) => `<path d="M${x} ${y - 14}L${x + 2.6} ${y - 10}V${y + 5}H${x - 2.6}V${y - 10}Z" fill="${c}" stroke="#2f3a44" stroke-width="1"/><rect x="${x - 8}" y="${y + 5}" width="16" height="3" rx="1.5" fill="#8a6a2a"/><rect x="${x - 1.8}" y="${y + 8}" width="3.6" height="6" fill="#5a3a1a"/><circle cx="${x}" cy="${y + 15}" r="2.2" fill="#8a6a2a"/>`,
        polo: (x, y, c) => `<path d="M${x + 8} ${y - 14}L${x - 4} ${y + 9}Q${x - 6} ${y + 14} ${x - 12} ${y + 12}" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/><circle cx="${x + 9}" cy="${y + 9}" r="3.4" fill="#fff" stroke="#8a8478" stroke-width="1"/>`,
        baton: (x, y, c) => `<path d="M${x - 7} ${y + 13}L${x + 6} ${y - 11}" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="${x + 2}" cy="${y - 3}" r="2" fill="${c}"/><circle cx="${x - 3}" cy="${y + 5}" r="2" fill="${c}"/><circle cx="${x + 6.5}" cy="${y - 11}" r="4.2" fill="${c}"/>`,
        heart: (x, y, c) => `<path d="M${x} ${y + 11}C${x - 15} ${y + 1} ${x - 11} ${y - 13} ${x} ${y - 5}C${x + 11} ${y - 13} ${x + 15} ${y + 1} ${x} ${y + 11}Z" fill="${c}"/>`,
        bell: (x, y, c) => `<path d="M${x - 10} ${y + 6}Q${x - 10} ${y - 11} ${x} ${y - 11}Q${x + 10} ${y - 11} ${x + 10} ${y + 6}Z" fill="${c}" stroke="#7a5a10" stroke-width="1.2"/><path d="M${x - 10} ${y + 1}H${x + 10}" stroke="#7a5a10" stroke-width="1"/><circle cx="${x}" cy="${y + 8}" r="3" fill="#7a5a10"/><circle cx="${x}" cy="${y - 13}" r="2.2" fill="none" stroke="#7a5a10" stroke-width="1.2"/>`,
        leaf: (x, y, c) => `<path d="M${x} ${y - 13}C${x + 12} ${y - 6} ${x + 9} ${y + 7} ${x} ${y + 9}C${x - 9} ${y + 7} ${x - 12} ${y - 6} ${x} ${y - 13}Z" fill="${c}"/><path d="M${x} ${y - 9}V${y + 14}" stroke="#2a4a1a" stroke-width="1.4"/>`,
        acorn: (x, y, c) => `<ellipse cx="${x}" cy="${y + 3}" rx="7" ry="9" fill="${c}"/><path d="M${x - 9} ${y - 3}Q${x} ${y - 13} ${x + 9} ${y - 3}Z" fill="#6a5a2a" stroke="#3a2a10" stroke-width="1"/><path d="M${x} ${y - 9}V${y - 15}" stroke="#3a2a10" stroke-width="2" stroke-linecap="round"/>`,
        fr: (x, y, c, t) => `<text x="${x}" y="${y + 10}" font-size="30" fill="${c}" text-anchor="middle">${t}</text>` };
      const rows = [[['cup', '#e0b040'], ['coin', '#e0b040'], ['sword', '#c8d0d8'], ['polo', '#8a5a24']], [['cup', '#e0b040'], ['coin', '#e0b040'], ['sword', '#c8d0d8'], ['baton', '#4a7a3a']],
        [['heart', '#c0392b'], ['bell', '#e8c040'], ['leaf', '#4a8a3a'], ['acorn', '#a06a2a']], [['fr', '#c0392b', '♥'], ['fr', '#c0392b', '♦'], ['fr', '#1d1b1b', '♠'], ['fr', '#1d1b1b', '♣']]];
      rows.forEach((r, k) => { const y = o + RH * k + 25, [nm, dt] = R[k] || ['', ''];
        g += `<rect x="${X[0] - 24}" y="${y - 25}" width="${X[3] - X[0] + 48}" height="50" rx="8" fill="${k === 3 ? '#fffdf6' : '#f5efe2'}" stroke="#d8cfb8"/>`;
        r.forEach(([t, c, ch], j) => { g += ic[t](X[j], y, c, ch); });
        g += `<text x="6" y="${y - 2}" font-size="14" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="6" y="${y + 16}" font-size="12" fill="#5a544a">${esc(dt)}</text>`;
        if (k < 3) g += `<path d="M${X[0] - 30} ${y + 18}v12" stroke="#8a2a3a" stroke-width="2.4" marker-end="url(#cdA)"/>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="cdA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a2a3a"/></marker></defs>${g}</svg>`; },
    // the cards' journey: China → the Mamluk lands → Europe (1370s) → France (c. 1480) → Japan (16th c.); text: the story's figL.route — [date, place, note]
    cardsRoute: () => { const R = ((st('cards').figL || {}).route) || [], W = 300, RH = 54, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 100; let g = '';
      const C = ['#c0392b', '#c8962a', '#2a5a8a', '#6a3a8a', '#14864a'];
      for (let k = 0; k < R.length - 1; k++) { const y = o + 8 + RH * k; g += `<path d="M${xn} ${y + 11}V${y + RH - 13}" stroke="#b8ad98" stroke-width="3" marker-end="url(#crA)"/>`; }
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<rect x="${xn - 7}" y="${y - 10}" width="14" height="20" rx="2.5" fill="#fffdf6" stroke="${C[k % C.length]}" stroke-width="2.4"/><circle cx="${xn}" cy="${y}" r="3" fill="${C[k % C.length]}"/><text x="${xn - 14}" y="${y + 5}" font-size="13" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="${C[k % C.length]}">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="crA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b8ad98"/></marker></defs>${g}</svg>`; },
    // the 52-card pack: four suits × thirteen ranks; J, Q, K are the twelve court cards (gold); the joker was added in the US in the mid-19th century
    // (text: the story's figL.court — [number cards, court cards, joker, its note])
    cardsCourt: () => { const L = ((st('cards').figL || {}).court) || [], W = 300, cw = 20, gx = 21.6, ox = (W - gx * 13 + 1.6) / 2, y0 = 34, ch = 28, gy = 31, H = 240; let g = '';
      const RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SU = [['♠', '#1d1b1b'], ['♥', '#c0392b'], ['♦', '#c0392b'], ['♣', '#1d1b1b']];
      g += `<text x="${W / 2}" y="18" font-size="16" font-weight="800" fill="#2b2a28" text-anchor="middle">4 × 13 = 52</text>`;
      RK.forEach((r, i) => { g += `<text x="${ox + i * gx + cw / 2}" y="${y0 - 4}" font-size="12" font-weight="800" fill="${i > 9 ? '#9a6a10' : '#5a544a'}" text-anchor="middle">${r}</text>`; });
      SU.forEach(([s, c], k) => RK.forEach((r, i) => { const x = ox + i * gx, y = y0 + k * gy;
        g += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="3" fill="${i > 9 ? '#f3dc9a' : '#fffdf6'}" stroke="${i > 9 ? '#b8902a' : '#c9c2b2'}" stroke-width="1"/><text x="${x + cw / 2}" y="${y + 19}" font-size="14" fill="${c}" text-anchor="middle">${s}</text>`; }));
      const ly = y0 + gy * 4 + 18;
      g += `<rect x="8" y="${ly - 12}" width="14" height="16" rx="2" fill="#fffdf6" stroke="#c9c2b2"/><text x="28" y="${ly + 1}" font-size="13" font-weight="800" fill="#2b2a28">${esc(L[0] || '')} 40</text>`;
      g += `<rect x="152" y="${ly - 12}" width="14" height="16" rx="2" fill="#f3dc9a" stroke="#b8902a"/><text x="172" y="${ly + 1}" font-size="13" font-weight="800" fill="#2b2a28">${esc(L[1] || '')} 12</text>`;
      const jy = ly + 14; g += `<rect x="8" y="${jy}" width="30" height="42" rx="4" fill="#fffdf6" stroke="#6a3a8a" stroke-width="1.6"/><text x="23" y="${jy + 28}" font-size="20" fill="#6a3a8a" text-anchor="middle">★</text>`;
      g += `<text x="48" y="${jy + 17}" font-size="14" font-weight="800" fill="#6a3a8a">${esc(L[2] || '')}</text><text x="48" y="${jy + 36}" font-size="13" fill="#5a544a">${esc(L[3] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // machines that played games, in time (text: the story's figL.time — [year, name, note])
    machinesTimeline: () => { const R = ((st('machines').figL || {}).time) || [], W = 300, RH = 46, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 58; let g = '';
      const C = ['#8a8478', '#8a5a24', '#2a5a8a', '#14864a', '#7a2a2a', '#c0392b', '#33404a', '#6a3a8a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // reading ahead: a tiny game tree — MAX (▲, the machine) picks the largest, MIN (▼, the opponent) the smallest; values come up from the leaves.
    // After the middle branch shows a 2 (already worse than the 3 on the left), its other leaves need not be read (✂, alpha-beta pruning).
    // (text: the story's figL.tree — [MAX, MIN, pruned])
    machinesTree: () => { const L = ((st('machines').figL || {}).tree) || [], W = 300, H = 278, ry = 34, my = 112, ly = 186, lx = k => 22 + k * 32;
      const leaves = [3, 12, 8, 2, 4, 6, 14, 5, 2], cut = { 4: 1, 5: 1 }, mins = [3, 2, 2], best = 0, hi = '#c0392b', ln = '#8a8478';
      let g = ''; const mx = j => lx(j * 3 + 1);
      for (let j = 0; j < 3; j++) { g += `<path d="M150 ${ry + 14}L${mx(j)} ${my - 16}" stroke="${j === best ? hi : ln}" stroke-width="${j === best ? 3.2 : 1.8}"/>`;
        for (let i = 0; i < 3; i++) { const k = j * 3 + i, x = lx(k), on = j === best && leaves[k] === 3, c = cut[k];
          g += `<path d="M${mx(j)} ${my + 14}L${x} ${ly - 14}" stroke="${on ? hi : ln}" stroke-width="${on ? 3.2 : 1.8}"${c ? ' stroke-dasharray="4 4" opacity=".55"' : ''}/>`;
          if (k === 4) g += `<text x="${x + 8}" y="${(my + ly) / 2 + 8}" font-size="20" fill="#c0392b" text-anchor="middle">✂</text>`; } }
      const tri = (x, y, up, col) => up ? `<path d="M${x} ${y - 17}L${x + 19} ${y + 14}H${x - 19}Z" fill="${col}"/>` : `<path d="M${x} ${y + 17}L${x + 19} ${y - 14}H${x - 19}Z" fill="${col}"/>`;
      g += tri(150, ry, 1, hi) + `<text x="150" y="${ry + 10}" font-size="15" font-weight="800" fill="#fff" text-anchor="middle">3</text>`;
      mins.forEach((v, j) => { g += tri(mx(j), my, 0, j === best ? '#2a5a8a' : '#8aa3c4') + `<text x="${mx(j)}" y="${my + 1}" font-size="14" font-weight="800" fill="#fff" text-anchor="middle">${j === 1 ? '≤' + v : v}</text>`; });
      leaves.forEach((v, k) => { const x = lx(k), c = cut[k]; g += `<rect x="${x - 13}" y="${ly - 13}" width="26" height="26" rx="5" fill="${c ? '#efeae0' : '#fffdf6'}" stroke="${c ? '#c9c2b2' : '#5a544a'}" stroke-width="1.4"${c ? ' stroke-dasharray="3 3"' : ''}/><text x="${x}" y="${ly + 5}" font-size="14" font-weight="800" fill="${c ? '#b8ad98' : '#2b2a28'}" text-anchor="middle">${c ? '?' : v}</text>`; });
      const lg = 222; g += `<path d="M18 ${lg - 9}L28 ${lg + 7}H8Z" fill="${hi}"/>`;
      g += `<text x="36" y="${lg + 5}" font-size="13" font-weight="800" fill="#2b2a28">${esc(L[0] || '')}</text>`;
      g += `<path d="M18 ${lg + 33}L28 ${lg + 17}H8Z" fill="#2a5a8a"/><text x="36" y="${lg + 29}" font-size="13" font-weight="800" fill="#2b2a28">${esc(L[1] || '')}</text>`;
      g += `<text x="18" y="${lg + 54}" font-size="16" fill="#c0392b" text-anchor="middle">✂</text><text x="36" y="${lg + 53}" font-size="13" font-weight="800" fill="#2b2a28">${esc(L[2] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // how big games are: legal positions on a log scale (10^n), solved (✓) or not (?) — tic-tac-toe 5,478; connect four 4.5×10^12 (1988);
    // checkers 5×10^20 (2007); reversi ~10^28 (2023); chess ~10^44; go 2.1×10^170 (text: the story's figL.solved — [name, note] per row)
    machinesSolved: () => { const R = ((st('machines').figL || {}).solved) || [], W = 300, RH = 44, o = 6, x0 = 8, bw = W - 16, H = o * 2 + RH * 6 + 4;
      const N = [[3.7, '3'], [12.7, '12'], [20.7, '20'], [28, '28'], [44.7, '44'], [170.3, '170']], ok = [1, 1, 1, 1, 0, 0]; let g = '';
      N.forEach(([lg, ex], k) => { const y = o + RH * k, w = Math.max(10, bw * lg / 171), [nm, nt] = R[k] || ['', ''], c = ok[k] ? '#14864a' : '#8a8478';
        g += `<text x="${x0}" y="${y + 15}" font-size="14" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${W - 8}" y="${y + 15}" font-size="12" font-weight="800" fill="${c}" text-anchor="end">${ok[k] ? '✓ ' : '? '}${esc(nt)}</text>`;
        g += `<rect x="${x0}" y="${y + 22}" width="${w}" height="14" rx="4" fill="${ok[k] ? '#8fd0a8' : '#c9c2b2'}"/>`;
        const tx = w + x0 + 6 > W - 56 ? x0 + w - 6 : x0 + w + 6, an = tx < x0 + w ? 'end' : 'start';
        g += `<text x="${tx}" y="${y + 34}" font-size="13" font-weight="800" fill="${an === 'end' ? '#2b2a28' : '#5a544a'}" text-anchor="${an}">10<tspan dy="-5" font-size="12">${ex}</tspan></text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // board graffiti — a small icon per kind (scratched lines): a Roman three-row board, a morris board, mancala pits
    // famous places where boards were cut into public stone (text: the story's figL.map — [place, note]; icons by row: Roman board, Roman board, morris (date unsure), pits, morris, morris)
    graffitiMap: () => { const R = ((st('graffiti').figL || {}).map) || [], K = ['tab', 'tab', 'mor', 'pit', 'mor', 'mor'], W = 300, RH = 50, o = 8, H = o * 2 + RH * R.length; let g = '';
      const ic = (t, x, y) => { let s = `<rect x="${x - 18}" y="${y - 18}" width="36" height="36" rx="7" fill="#d9d2c3" stroke="#a89f8c"/>`, ln = 'stroke="#5a5040" stroke-width="1.6" fill="none"';
        if (t === 'mor') s += `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" ${ln}/><rect x="${x - 8.5}" y="${y - 8.5}" width="17" height="17" ${ln}/><rect x="${x - 4}" y="${y - 4}" width="8" height="8" ${ln}/><path d="M${x} ${y - 13}V${y - 4}M${x} ${y + 4}V${y + 13}M${x - 13} ${y}H${x - 4}M${x + 4} ${y}H${x + 13}" ${ln}/>`;
        else if (t === 'tab') { for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) s += `<path d="M${x - 13 + c * 4.4 + (c > 2 ? 2 : 0)} ${y - 10 + r * 9}v6" stroke="#5a5040" stroke-width="1.6"/>`; }
        else for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) s += `<circle cx="${x - 10.5 + c * 7}" cy="${y - 5 + r * 10}" r="2.8" fill="#8a8070" stroke="#5a5040"/>`;
        return s; };
      R.forEach(([nm, ds], k) => { const y = o + RH * k + 25;
        g += ic(K[k], 26, y) + `<text x="54" y="${y - 3}" font-size="14" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="54" y="${y + 15}" font-size="13" fill="#5a544a">${esc(ds)}</text>`;
        if (k === 2) g += `<circle cx="40" cy="${y - 14}" r="8" fill="#c0392b"/><text x="40" y="${y - 9.5}" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">?</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the three boards most often scratched into stone, drawn as cut lines on a slab: the morris board (24 points), the Roman
    // three-row board (3 × 12 places, here as six-letter words: VENARI LAVARI LVDERE RIDERE OCCEST VIVERE, Timgad), and mancala pits (2 × 6)
    // (text: the story's figL.boards — [name, note] × 3)
    graffitiBoards: () => { const L = ((st('graffiti').figL || {}).boards) || [], W = 300, H = 292; let g = `<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="#cfc7b6"/>`;
      const cut = d => `<path d="${d}" fill="none" stroke="#f3eee2" stroke-width="2.6" transform="translate(.8 .8)"/><path d="${d}" fill="none" stroke="#6a604e" stroke-width="2.2" stroke-linecap="round"/>`;
      const mx = 72, my = 70; let d = ''; [44, 29, 14].forEach(r => { d += `M${mx - r} ${my - r}H${mx + r}V${my + r}H${mx - r}Z`; }); d += `M${mx} ${my - 44}V${my - 14}M${mx} ${my + 14}V${my + 44}M${mx - 44} ${my}H${mx - 14}M${mx + 14} ${my}H${mx + 44}`;
      g += cut(d); [44, 29, 14].forEach(r => [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].forEach(([a, b]) => { g += `<circle cx="${mx + a * r}" cy="${my + b * r}" r="2.6" fill="#6a604e"/>`; }));
      const px = 162, py = 40; for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) g += `<ellipse cx="${px + 10 + c * 22}" cy="${py + 12 + r * 30}" rx="9" ry="10" fill="#9a907c" stroke="#5a5040" stroke-width="1.6"/><ellipse cx="${px + 10 + c * 22 - 1}" cy="${py + 10 + r * 30}" rx="5" ry="4" fill="#857b68"/>`;
      g += `<text x="${mx}" y="138" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="middle">${esc((L[0] || [])[0] || '')}</text><text x="${mx}" y="155" font-size="12" fill="#4a4436" text-anchor="middle">${esc((L[0] || [])[1] || '')}</text>`;
      g += `<text x="${px + 64}" y="110" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="middle">${esc((L[2] || [])[0] || '')}</text><text x="${px + 64}" y="127" font-size="12" fill="#4a4436" text-anchor="middle">${esc((L[2] || [])[1] || '')}</text>`;
      const WD = ['VENARI', 'LAVARI', 'LVDERE', 'RIDERE', 'OCCEST', 'VIVERE'], ty = 180, cw = 21.5, tx = (W - cw * 12) / 2;
      g += cut(`M${tx - 4} ${ty - 16}H${W - tx + 4}V${ty + 60}H${tx - 4}Z`);
      WD.forEach((w, k) => [...w].forEach((ch, i) => { const r = Math.floor(k / 2), c = (k % 2) * 6 + i; g += `<text x="${tx + c * cw + cw / 2}" y="${ty + 4 + r * 22}" font-size="15" font-weight="800" fill="#5a5040" text-anchor="middle" font-family="Georgia,serif">${ch}</text>`; }));
      g += `<text x="${W / 2}" y="${ty + 80}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="middle">${esc((L[1] || [])[0] || '')}</text><text x="${W / 2}" y="${ty + 96}" font-size="12" fill="#4a4436" text-anchor="middle">${esc((L[1] || [])[1] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${H + 8}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // why a scratched board is hard to date: the stone can be far older than the lines (Kurna: a temple roof of c. 1400 BC with Coptic crosses
    // among the diagrams — the boards could be cut at any time up to today), and a reused stone can carry a board older than the wall it sits in
    // (text: the story's figL.dating — [date, text] × 3, then two lines for the wall)
    graffitiDating: () => { const L = ((st('graffiti').figL || {}).dating) || [], R = L.slice(0, 3), Wl = L[3] || [], W = 300, RH = 46, x0 = 34; let g = '';
      const C = ['#8a5a24', '#2a5a8a', '#14864a'];
      g += `<path d="M14 18V${18 + RH * 2}" stroke="#c0392b" stroke-width="2.4" stroke-dasharray="5 4"/><path d="M14 18h6M14 ${18 + RH * 2}h6" stroke="#c0392b" stroke-width="2.4"/><circle cx="14" cy="${18 + RH}" r="9" fill="#c0392b"/><text x="14" y="${23 + RH}" font-size="13" font-weight="800" fill="#fff" text-anchor="middle">?</text>`;
      g += `<line x1="${x0}" y1="18" x2="${x0}" y2="${18 + RH * 2}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, tx], k) => { const y = 18 + RH * k; g += `<circle cx="${x0}" cy="${y}" r="7" fill="${C[k]}" stroke="#fff" stroke-width="2"/><text x="${x0 + 14}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28">${esc(yr)}</text><text x="${x0 + 14}" y="${y + 23}" font-size="13" fill="#5a544a">${esc(tx)}</text>`; });
      const wy = 158, bw = 44, bh = 22; for (let r = 0; r < 3; r++) for (let c = -1; c < 6; c++) { const x = 40 + c * bw + (r % 2 ? bw / 2 : 0); if (x < 36 || x + bw > 266) continue; g += `<rect x="${x + 1}" y="${wy + r * bh + 1}" width="${bw - 2}" height="${bh - 2}" fill="#c9b79a" stroke="#9a8a6e"/>`; }
      const sx = 128, sy = wy + bh; g += `<rect x="${sx}" y="${sy + 1}" width="${bw - 2}" height="${bh - 2}" fill="#a8a092" stroke="#6a604e" stroke-width="1.4"/>`;
      g += `<g transform="translate(${sx + bw / 2 - 1} ${sy + bh / 2}) rotate(90)"><rect x="-8" y="-8" width="16" height="16" fill="none" stroke="#3a3428" stroke-width="1.2"/><rect x="-4.5" y="-4.5" width="9" height="9" fill="none" stroke="#3a3428" stroke-width="1.2"/><path d="M0 -8V-4.5M0 4.5V8M-8 0H-4.5M4.5 0H8" stroke="#3a3428" stroke-width="1.2"/></g>`;
      g += `<text x="${W / 2}" y="${wy + bh * 3 + 22}" font-size="13" font-weight="800" fill="#2b2a28" text-anchor="middle">${esc(Wl[0] || '')}</text><text x="${W / 2}" y="${wy + bh * 3 + 40}" font-size="13" fill="#5a544a" text-anchor="middle">${esc(Wl[1] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${wy + bh * 3 + 48}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // games that rulers banned, in time (text: the story's figL.time — [year, what, where])
    bansTimeline: () => { const R = ((st('bans').figL || {}).time) || [], W = 300, RH = 46, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 76; let g = '';
      const C = ['#7a2e3a', '#2a4a7a', '#8a2a3a', '#8a3a2a', '#6b4a24', '#33404a', '#2a6a4a', '#c0392b'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k, lift = /✓/.test(nm);
        g += lift ? `<circle cx="${xn}" cy="${y}" r="9" fill="#14864a" stroke="#fff" stroke-width="2"/><path d="M${xn - 4.5} ${y}l3 3.5 6-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<circle cx="${xn}" cy="${y}" r="9" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><path d="M${xn - 4} ${y - 4}l8 8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`;
        g += `<text x="${xn - 15}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 17}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm.replace('✓', '').trim())}</text><text x="${xn + 17}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // why games were banned: four reasons, each with examples; gambling (first, widest) is behind most bans
    // (text: the story's figL.why — [reason, example, example] × 4)
    bansWhy: () => { const R = ((st('bans').figL || {}).why) || [], W = 300, RH = 66, H = RH * R.length + 8, C = ['#c0392b', '#c8962a', '#6a3a8a', '#2a5a8a'];
      let g = ''; R.forEach(([nm, a, b], k) => { const y = 6 + RH * k, w = k === 0 ? W - 8 : W - 8 - 0, c = C[k];
        g += `<rect x="4" y="${y}" width="${w}" height="${RH - 8}" rx="10" fill="${c}" opacity="${k === 0 ? .16 : .1}" stroke="${c}" stroke-width="${k === 0 ? 2.4 : 1.2}"/>`;
        g += `<rect x="4" y="${y}" width="8" height="${RH - 8}" rx="4" fill="${c}"/>`;
        g += `<text x="22" y="${y + 22}" font-size="15" font-weight="800" fill="${c}">${esc(nm)}</text>`;
        g += `<text x="22" y="${y + 44}" font-size="13" fill="#2b2a28">${esc(a)}${b ? ' · ' + esc(b) : ''}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // did the bans work? three stories as lines in time: sugoroku went on (the line continues), patolli all but vanished
    // (the line stops at ×), cards kept spreading (the line branches) (text: the story's figL.out — [game, result] × 3)
    bansOutcome: () => { const R = ((st('bans').figL || {}).out) || [], W = 300, RH = 66, H = RH * 3 + 10, x0 = 176, x1 = 292; let g = '';
      R.forEach(([nm, rs], k) => { const y = 8 + RH * k + 26, xb = x0 + 34;
        g += `<text x="6" y="${y - 4}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="6" y="${y + 16}" font-size="13" fill="#5a544a">${esc(rs)}</text>`;
        g += `<path d="M${x0} ${y}H${xb}" stroke="#8a8478" stroke-width="4" stroke-linecap="round"/><path d="M${xb} ${y - 12}v24" stroke="#c0392b" stroke-width="3"/><path d="M${xb - 5} ${y - 16}h10" stroke="#c0392b" stroke-width="3"/>`;
        if (k === 0) g += `<path d="M${xb} ${y}H${x1 - 8}" stroke="#14864a" stroke-width="4" stroke-linecap="round" marker-end="url(#boA)"/>`;
        else if (k === 1) g += `<path d="M${xb} ${y}H${xb + 26}" stroke="#8a8478" stroke-width="4" stroke-dasharray="3 5" stroke-linecap="round"/><path d="M${xb + 32} ${y - 7}l12 12M${xb + 44} ${y - 7}l-12 12" stroke="#c0392b" stroke-width="3.2" stroke-linecap="round"/>`;
        else [-20, 0, 20].forEach(d => { g += `<path d="M${xb} ${y}C${xb + 24} ${y} ${xb + 30} ${y + d} ${x1 - 8} ${y + d}" fill="none" stroke="#14864a" stroke-width="3.4" stroke-linecap="round" marker-end="url(#boA)"/>`; }); });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="boA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14864a"/></marker></defs>${g}</svg>`; },
    // chess pieces, six kinds × three styles: abstract (Islamic world, like the Nishapur set), figurative (Europe, like the Lewis chessmen),
    // Staunton (1849). Self-drawn silhouettes; text: the story's figL.evo — [three style names] and figL.names — [king … pawn]
    piecesEvolution: () => { const F = st('pieces').figL || {}, E = F.evo || [], N = F.names || [], W = 300, x0 = 122, cw = 70, RH = 46, top = 30, H = top + RH * 6 + 6;
      const ink = '#2b2a28', blue = '#2a5a8a', ivory = '#e9dcc0';
      const AB = [   // abstract: throne, small throne, two tusks, a knob, a notched block, a dome
        'M-14 0V-18H-7V-27H7V-18H14V0Z', 'M-11 0V-14H-5V-21H5V-14H11V0Z', 'M-13 0Q-13 -17 -6 -19L-9 -30L-2 -20H2L9 -30L6 -19Q13 -17 13 0Z',
        'M-12 0Q-12 -15 -3 -17L1 -28L7 -25L6 -16Q12 -13 12 0Z', 'M-12 0V-25H-3L0 -17L3 -25H12V0Z', 'M-9 0Q-9 -14 0 -15Q9 -14 9 0Z'];
      const FG = [   // figurative: seated king with crown, queen with veil, bishop with mitre, rider on a horse, warder with shield, slab pawn
        'M-12 0V-20H12V0ZM-6 -20V-24A6 6 0 0 1 6 -24V-20ZM-6 -30L-4 -35L-1 -31L1 -35L4 -31L6 -35V-29H-6Z', 'M-11 0V-19H11V0ZM-7 -19Q-8 -33 0 -33Q8 -33 7 -19Z',
        'M-11 0V-20H11V0ZM-5 -20V-24A5 5 0 0 1 5 -24V-20ZM-6 -27L0 -38L6 -27Z', 'M-13 0L-9 -14H-2L0 -24L-4 -26L2 -32L9 -26L6 -14H12L13 0Z',
        'M-9 0V-22H9V0ZM-5 -22V-26A5 5 0 0 1 5 -26V-22ZM-14 -16A7 9 0 1 0 -14 -15Z', 'M-8 0V-17Q0 -23 8 -17V0Z'];
      const base = w => `M${-w} 0H${w}L${w - 2} -4H${-w + 2}Z`;
      const ST = [   // Staunton: base + stem + top
        base(12) + 'M-7 -4L-4 -22H4L7 -4ZM-8 -22H8L6 -27H-6ZM-1.6 -27V-36H1.6V-27ZM-5 -32.5H5V-30.5H-5Z', base(11) + 'M-6 -4L-4 -20H4L6 -4ZM-8 -20H8L6 -25H-6ZM-6 -25L-7 -31L-3 -27L0 -32L3 -27L7 -31L6 -25Z',
        base(10) + 'M-5 -4L-3 -15H3L5 -4ZM-6 -15H6L5 -17H-5ZM0 -31Q-7 -24 -5 -17H5Q7 -24 0 -31Z', base(11) + 'M-9 -4Q-9 -14 -4 -18L-8 -26Q-2 -33 5 -31Q10 -25 8 -14L9 -4Z',
        base(11) + 'M-7 -4L-6 -20H6L7 -4ZM-8 -20V-27H-5V-24H-1.5V-27H1.5V-24H5V-27H8V-20Z', base(9) + 'M-4 -4L-2.5 -12H2.5L4 -4ZM-5 -12H5L4 -14H-4ZM0 -14A5.5 5.5 0 1 1 0 -24.9A5.5 5.5 0 1 1 0 -14Z'];
      let g = '';
      E.forEach((nm, j) => { g += `<text x="${x0 + cw * j}" y="16" font-size="12" font-weight="800" fill="${[blue, '#8a5a24', ink][j]}" text-anchor="middle">${esc(nm)}</text>`; });
      for (let k = 0; k < 6; k++) { const y = top + RH * k + RH - 6;
        if (k % 2 === 0) g += `<rect x="2" y="${y - RH + 8}" width="${W - 4}" height="${RH}" rx="6" fill="#f3ede0"/>`;
        g += `<text x="8" y="${y - 12}" font-size="13" font-weight="800" fill="${ink}">${esc(N[k] || '')}</text>`;
        g += `<path transform="translate(${x0} ${y})" d="${AB[k]}" fill="#3f6f9a" stroke="#1f3f5f" stroke-width="1.2"/>`;
        g += `<path transform="translate(${x0 + cw} ${y})" d="${FG[k]}" fill="${ivory}" stroke="#8a6a3a" stroke-width="1.4"/>`;
        g += `<path transform="translate(${x0 + cw * 2} ${y})" d="${ST[k]}" fill="#3a2a1e" stroke="#1a120c" stroke-width=".8"/>`; }
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="peA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b8ad98"/></marker></defs>${g}</svg>`; },
    // the elephant became a bishop (and a jester, a runner…), the chariot a tower: the pieces' names in some languages, each with its meaning
    // (text: the story's figL.rows — [two row titles], figL.fil and figL.ruk — six meanings each, in the order of the words below)
    piecesBishop: () => { const F = st('pieces').figL || {}, R = F.rows || [], FI = F.fil || [], RU = F.ruk || [], W = 300, H = 318; let g = '';
      const WF = ['alfil', 'fou', 'Läufer', 'bishop', 'слон', 'alfiere'], WR = ['rook', 'torre', 'tour', 'Turm', 'ладья', '車'];
      const row = (y, title, words, mean, icons) => { let s = `<text x="8" y="${y}" font-size="14" font-weight="800" fill="#2b2a28">${esc(title)}</text>`;
        icons.forEach((d, i) => { const x = 50 + i * 100; s += `<path transform="translate(${x} ${y + 50})" d="${d}" fill="${['#8a8478', '#3f6f9a', '#3a2a1e'][i]}"/>`; if (i < 2) s += `<path d="M${x + 24} ${y + 36}H${x + 70}" stroke="#b8ad98" stroke-width="2.4" marker-end="url(#pbA)"/>`; });
        words.forEach((w, i) => { const c = i % 2, r = Math.floor(i / 2), x = 8 + c * 148, yy = y + 74 + r * 22;
          s += `<text x="${x}" y="${yy}" font-size="14" font-weight="800" fill="#7a2a3a">${esc(w)}</text><text x="${x + 58}" y="${yy}" font-size="12" fill="#5a544a">${esc(mean[i] || '')}</text>`; });
        return s; };
      const ELE = 'M-20 0V-12Q-22 -26 -6 -28Q10 -30 16 -20Q20 -12 22 -2L18 0L16 -8Q14 -4 10 -2V0H4V-6H-12V0Z', CAR = 'M-22 -6H14L20 -18H10V-26H-6V-14H-22ZM-12 0A6 6 0 1 0 -12 -0.1ZM8 0A6 6 0 1 0 8 -0.1Z';
      const FIL = 'M-13 0Q-13 -17 -6 -19L-9 -30L-2 -20H2L9 -30L6 -19Q13 -17 13 0Z', BIS = 'M-10 0H10L8 -4H-8ZM-5 -4L-3 -15H3L5 -4ZM-6 -15H6L5 -17H-5ZM0 -33Q-8 -25 -6 -17H6Q8 -25 0 -33ZM-2 -22L3 -28L4 -27L-1 -21Z';
      const RUK = 'M-12 0V-25H-3L0 -17L3 -25H12V0Z', ROK = 'M-11 0H11L9 -4H-9ZM-7 -4L-6 -20H6L7 -4ZM-8 -20V-27H-5V-24H-1.5V-27H1.5V-24H5V-27H8V-20Z';
      g += row(18, R[0] || '', WF, FI, [ELE, FIL, BIS]) + row(170, R[1] || '', WR, RU, [CAR, RUK, ROK]);
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="pbA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b8ad98"/></marker></defs>${g}</svg>`; },
    // chess pieces in time (text: the story's figL.time — [year, name, note])
    piecesTimeline: () => { const R = ((st('pieces').figL || {}).time) || [], W = 300, RH = 50, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 102; let g = '';
      const C = ['#8a5a24', '#3f6f9a', '#8a6a3a', '#6a3a8a', '#3a2a1e', '#14864a'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // games found in graves, place by place (text: the story's figL.map — [place, date and what]); the last row, the Shōsōin, is a treasure house, not a grave
    tombsMap: () => { const R = ((st('tombs').figL || {}).map) || [], K = ['ur', 'sen', 'liu', 'lat', 'taf', 'pcs', 'go'], W = 300, RH = 48, o = 8, H = o * 2 + RH * R.length + 4; let g = '';
      const ic = (t, x, y) => { const ln = 'stroke="#5a4636" stroke-width="1.3" fill="none"'; let s = `<rect x="${x - 18}" y="${y - 18}" width="36" height="36" rx="7" fill="${t === 'go' ? '#e6ece4' : '#efe3c8'}" stroke="#b8a47c"/>`;
        if (t === 'ur') { for (let c = 0; c < 8; c++) for (let r = 0; r < 3; r++) if (r === 1 || c < 4 || c > 5) s += `<rect x="${x - 14 + c * 3.5}" y="${y - 6 + r * 4}" width="3.2" height="3.6" fill="#2f5f9e" opacity="${(c + r) % 2 ? .55 : .95}"/>`; }
        else if (t === 'sen') { for (let c = 0; c < 10; c++) for (let r = 0; r < 3; r++) s += `<rect x="${x - 15 + c * 3}" y="${y - 5 + r * 3.6}" width="2.7" height="3.2" fill="#a8823a"/>`; }
        else if (t === 'liu') s += `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" ${ln}/><rect x="${x - 4}" y="${y - 4}" width="8" height="8" ${ln}/><path d="M${x} ${y - 12}v4M${x} ${y + 12}v-4M${x - 12} ${y}h4M${x + 12} ${y}h-4M${x - 12} ${y - 12}l4 4M${x + 12} ${y - 12}l-4 4M${x - 12} ${y + 12}l4 -4M${x + 12} ${y + 12}l-4 -4" ${ln}/>`;
        else if (t === 'lat') { s += `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" ${ln}/>`; for (let i = 1; i < 6; i++) s += `<path d="M${x - 12 + i * 4} ${y - 12}v24M${x - 12} ${y - 12 + i * 4}h24" stroke="#8a7a5a" stroke-width=".7"/>`; [[-8, -8, '#2a5a8a'], [0, -8, '#2a5a8a'], [4, 4, '#f4efe2'], [-4, 8, '#f4efe2']].forEach(([a, b, c]) => { s += `<circle cx="${x + a}" cy="${y + b}" r="2" fill="${c}" stroke="#333" stroke-width=".5"/>`; }); }
        else if (t === 'taf') { s += `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" ${ln}/>`; for (let i = 1; i < 13; i++) s += `<path d="M${x - 13 + i * 2} ${y - 13}v26M${x - 13} ${y - 13 + i * 2}h26" stroke="#a89878" stroke-width=".4"/>`; s += `<circle cx="${x}" cy="${y}" r="3" fill="#c8962a" stroke="#5a4636" stroke-width=".8"/>`; }
        else if (t === 'pcs') { [[-8, 4], [-2, 6], [4, 3], [-5, -4], [2, -3], [8, -5]].forEach(([a, b], i) => { s += `<path d="M${x + a - 3} ${y + b + 3}Q${x + a} ${y + b - 5} ${x + a + 3} ${y + b + 3}Z" fill="${i % 2 ? '#2f6a5a' : '#e8dcc0'}" stroke="#333" stroke-width=".5"/>`; }); s += `<rect x="${x + 7}" y="${y + 5}" width="6" height="6" rx="1" fill="#fff" stroke="#333" stroke-width=".6"/><circle cx="${x + 10}" cy="${y + 8}" r=".9" fill="#333"/>`; }
        else s += `<path d="M${x - 13} ${y - 2}L${x} ${y - 13}L${x + 13} ${y - 2}Z" fill="#7a5a3a"/><rect x="${x - 10}" y="${y - 2}" width="20" height="13" fill="#a8825a"/><path d="M${x - 10} ${y + 2}h20M${x - 10} ${y + 6}h20" stroke="#7a5a3a" stroke-width="1"/>`;
        return s; };
      R.forEach(([nm, ds], k) => { const y = o + RH * k + 24 + (k === 6 ? 6 : 0);
        if (k === 6) g += `<path d="M6 ${y - 30}H${W - 6}" stroke="#b8ad98" stroke-width="1.4" stroke-dasharray="5 4"/>`;
        g += ic(K[k], 26, y) + `<text x="54" y="${y - 3}" font-size="14" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="54" y="${y + 15}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // why a game went into a grave: four answers proposed, each with an example (text: the story's figL.why — [reason, example] × 4)
    tombsWhy: () => { const R = ((st('tombs').figL || {}).why) || [], W = 300, RH = 66, H = RH * R.length + 8, C = ['#7a5a1e', '#8a2a3a', '#2a5a8a', '#2f6a4a']; let g = '';
      R.forEach(([nm, ex], k) => { const y = 6 + RH * k, c = C[k % C.length];
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${RH - 8}" rx="10" fill="${c}" opacity=".1" stroke="${c}" stroke-width="1.2"/><rect x="4" y="${y}" width="8" height="${RH - 8}" rx="4" fill="${c}"/>`;
        g += `<text x="22" y="${y + 22}" font-size="15" font-weight="800" fill="${c}">${esc(nm)}</text><text x="22" y="${y + 44}" font-size="13" fill="#2b2a28">${esc(ex)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // games and graves in time (text: the story's figL.time — [date, place, what])
    tombsTimeline: () => { const R = ((st('tombs').figL || {}).time) || [], W = 300, RH = 46, o = 14, H = o * 2 + RH * Math.max(0, R.length - 1) + 24, xn = 108; let g = '';
      const C = ['#a8823a', '#2f5f9e', '#a8823a', '#8a3a26', '#5a4632', '#33404a', '#2f6a5a', '#6b4a24'];
      g += `<line x1="${xn}" y1="${o + 8}" x2="${xn}" y2="${o + 8 + RH * Math.max(0, R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([yr, nm, ds], k) => { const y = o + 8 + RH * k;
        g += `<circle cx="${xn}" cy="${y}" r="8" fill="${C[k % C.length]}" stroke="#fff" stroke-width="2"/><text x="${xn - 14}" y="${y + 5}" font-size="13" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(yr)}</text>`;
        g += `<text x="${xn + 16}" y="${y + 1}" font-size="15" font-weight="800" fill="#2b2a28">${esc(nm)}</text><text x="${xn + 16}" y="${y + 20}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // Nim: heaps 3, 4, 5 in binary — count the 1s in each column; an odd column (the 2s) gives the nim-sum 010 = 2; taking 2 from the heap of 3
    // leaves 1, 4, 5 and every column even (nim-sum 0) (text: the story's figL.heaps — [heap, 4s, 2s, 1s, nim-sum, the winning move])
    nimHeaps: () => { const L = ((st('nim').figL || {}).heaps) || [], W = 300, hp = [3, 4, 5], nm = ['A', 'B', 'C'], bx = 132, cw = 52, ry = 42, rh = 40, H = ry + rh * 4 + 44; let g = '';
      g += `<text x="10" y="${ry - 14}" font-size="12" font-weight="800" fill="#5a544a">${esc(L[0] || '')}</text>`;
      [L[1], L[2], L[3]].forEach((t, j) => { g += `<text x="${bx + cw * j + cw / 2}" y="${ry - 14}" font-size="12" font-weight="800" fill="#5a544a" text-anchor="middle">${esc(t || '')}</text>`; });
      g += `<rect x="${bx + cw - 2}" y="${ry - 6}" width="${cw + 4}" height="${rh * 4 + 4}" rx="6" fill="#f3c9c2" opacity=".55"/>`;
      hp.forEach((n, i) => { const y = ry + rh * i;
        g += `<text x="10" y="${y + 21}" font-size="15" font-weight="800" fill="#2b2a28">${nm[i]}</text>`;
        for (let k = 0; k < n; k++) { const take = i === 0 && k >= 1, cx = 38 + k * 17; g += `<circle cx="${cx}" cy="${y + 15}" r="7.5" fill="${take ? '#f3c9c2' : '#e0b040'}" stroke="${take ? '#c0392b' : '#8a5a10'}" stroke-width="1.4"${take ? ' stroke-dasharray="3 2"' : ''}/>`; }
        [4, 2, 1].forEach((b, j) => { const on = n & b; g += `<rect x="${bx + cw * j + 8}" y="${y}" width="${cw - 16}" height="${rh - 10}" rx="5" fill="${on ? '#2a5a8a' : '#eef1f4'}"/><text x="${bx + cw * j + cw / 2}" y="${y + 21}" font-size="15" font-weight="800" fill="${on ? '#fff' : '#9aa4ae'}" text-anchor="middle">${on ? 1 : 0}</text>`; }); });
      const sy = ry + rh * 3 + 4; g += `<path d="M10 ${sy - 2}H${bx + cw * 3}" stroke="#2b2a28" stroke-width="2"/>`;
      [0, 1, 0].forEach((v, j) => { g += `<text x="${bx + cw * j + cw / 2}" y="${sy + 24}" font-size="16" font-weight="800" fill="${v ? '#c0392b' : '#14864a'}" text-anchor="middle">${v}</text>`; });
      g += `<text x="${bx - 10}" y="${sy + 23}" font-size="12" font-weight="800" fill="#c0392b" text-anchor="end">${esc(L[4] || '')}</text>`;
      g += `<text x="${W / 2}" y="${H - 12}" font-size="13" font-weight="800" fill="#c0392b" text-anchor="middle">${esc(L[5] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the Nimatron (1940): a large cabinet with four rows of seven lamps — four heaps of up to seven — shown at a world's fair (self-drawn, generic)
    // (text: the story's figL.nima — [where and when, the lamps, the score])
    nimNimatron: () => { const L = ((st('nim').figL || {}).nima) || [], W = 300, H = 268, ox = 40, oy = 14, cw = 220, ch = 170; let g = '';
      g += `<rect x="${ox}" y="${oy}" width="${cw}" height="${ch}" rx="10" fill="#3a4250" stroke="#1f242c" stroke-width="2"/><rect x="${ox + 12}" y="${oy + 12}" width="${cw - 24}" height="${ch - 54}" rx="6" fill="#20252e"/>`;
      const lit = [5, 3, 6, 2];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { const x = ox + 34 + c * 26, y = oy + 34 + r * 27, on = c < lit[r];
        g += `<circle cx="${x}" cy="${y}" r="9" fill="${on ? '#ffd45a' : '#4a5260'}"${on ? ' stroke="#fff3c0" stroke-width="1.5"' : ''}/>`; }
      for (let i = 0; i < 4; i++) g += `<rect x="${ox + 30 + i * 46}" y="${oy + ch - 32}" width="26" height="18" rx="4" fill="#c0392b" stroke="#7a1a12"/>`;
      g += `<rect x="${ox + 20}" y="${oy + ch}" width="20" height="26" fill="#2b3038"/><rect x="${ox + cw - 40}" y="${oy + ch}" width="20" height="26" fill="#2b3038"/>`;
      g += `<text x="${W / 2}" y="${oy + ch + 46}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="middle">${esc(L[0] || '')}</text>`;
      g += `<text x="${W / 2}" y="${oy + ch + 64}" font-size="13" fill="#5a544a" text-anchor="middle">${esc(L[1] || '')}</text><text x="${W / 2}" y="${oy + ch + 81}" font-size="13" fill="#5a544a" text-anchor="middle">${esc(L[2] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // from Nim: the Sprague–Grundy theorem, Conway's numbers and games, and the games of the Atlas that the theory reaches
    // (text: the story's figL.fam — [name, note] × 6: Nim, Sprague–Grundy, Conway, dots and boxes, amazons, hex)
    nimFamily: () => { const L = ((st('nim').figL || {}).fam) || [], W = 300, H = 330; let g = '';
      const box = (x, y, w, [t, s] = [], c) => `<rect x="${x - w / 2}" y="${y - 22}" width="${w}" height="46" rx="10" fill="${c}" opacity=".14" stroke="${c}" stroke-width="1.6"/><text x="${x}" y="${y - 3}" font-size="${w < 120 ? 12 : 14}" font-weight="800" fill="${c}" text-anchor="middle">${esc(t || '')}</text><text x="${x}" y="${y + 15}" font-size="12" fill="#2b2a28" text-anchor="middle">${esc(s || '')}</text>`;
      const arr = (x1, y1, x2, y2, d) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#8a8478" stroke-width="2"${d ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#nfA)"/>`;
      g += arr(150, 50, 150, 80) + arr(150, 128, 150, 158) + arr(150, 206, 51, 254) + arr(150, 206, 150, 254);
      g += `<path d="M250 28H292V254" fill="none" stroke="#8a8478" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#nfA)"/>`;
      g += box(150, 28, 200, L[0], '#c0392b') + box(150, 106, 250, L[1], '#2a5a8a') + box(150, 184, 230, L[2], '#6a3a8a');
      g += box(51, 280, 98, L[3], '#14864a') + box(150, 280, 98, L[4], '#8a5a24') + box(249, 280, 98, L[5], '#33404a');
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="nfA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a8478"/></marker></defs>${g}</svg>`; },
    // the five kinds of evidence for a lost rule, each with an example (text: the story's figL.src — [kind, example] × 5)
    reconSources: () => { const R = ((st('reconstruct').figL || {}).src) || [], W = 300, RH = 58, H = RH * R.length + 8, C = ['#7a5a1e', '#8a2a3a', '#5a4632', '#2f6a4a', '#2a5a8a']; let g = '';
      const ic = [(x, y) => `<rect x="${x - 9}" y="${y - 11}" width="18" height="22" rx="3" fill="#e8d6ae" stroke="#7a5a1e"/><path d="M${x - 5} ${y - 5}h10M${x - 5} ${y}h10M${x - 5} ${y + 5}h7" stroke="#7a5a1e" stroke-width="1.4"/>`,
        (x, y) => `<rect x="${x - 11}" y="${y - 9}" width="22" height="18" rx="2" fill="#f3e2d0" stroke="#8a2a3a"/><circle cx="${x - 4}" cy="${y - 2}" r="3" fill="#8a2a3a"/><path d="M${x - 9} ${y + 7}l6 -6 4 4 3 -3 5 5" fill="none" stroke="#8a2a3a" stroke-width="1.4"/>`,
        (x, y) => `<path d="M${x - 11} ${y + 8}h22l-3 -14h-16z" fill="#c9b79a" stroke="#5a4632"/><circle cx="${x - 3}" cy="${y - 1}" r="2.4" fill="#2a5a8a"/><circle cx="${x + 4}" cy="${y + 2}" r="2.4" fill="#f4efe2" stroke="#333" stroke-width=".6"/>`,
        (x, y) => `<circle cx="${x - 5}" cy="${y - 4}" r="4" fill="#2f6a4a"/><circle cx="${x + 6}" cy="${y - 2}" r="3.2" fill="#2f6a4a"/><path d="M${x - 11} ${y + 10}q6 -10 12 0M${x + 1} ${y + 10}q5 -8 10 0" fill="#2f6a4a"/>`,
        (x, y) => `<rect x="${x - 11}" y="${y - 9}" width="22" height="15" rx="2" fill="#2a5a8a"/><rect x="${x - 8}" y="${y - 6}" width="16" height="9" fill="#cfe2f5"/><path d="M${x - 6} ${y + 10}h12" stroke="#2a5a8a" stroke-width="2.4"/>`];
      R.forEach(([nm, ex], k) => { const y = 6 + RH * k, c = C[k % C.length];
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${RH - 8}" rx="10" fill="${c}" opacity=".1" stroke="${c}" stroke-width="1.2"/>` + ic[k](24, y + (RH - 8) / 2);
        g += `<text x="46" y="${y + 20}" font-size="15" font-weight="800" fill="${c}">${esc(nm)}</text><text x="46" y="${y + 39}" font-size="13" fill="#2b2a28">${esc(ex)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // rebuilding a rule is a loop: a hypothesis → play it (people or computer agents) → compare with the evidence → revise, and round again
    // (text: the story's figL.loop — [four steps, the word in the middle])
    reconLoop: () => { const L = ((st('reconstruct').figL || {}).loop) || [], W = 300, H = 300, cx = 150, cy = 150, r = 98, C = ['#7a5a1e', '#2a5a8a', '#8a2a3a', '#2f6a4a']; let g = '';
      g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#d8cfb8" stroke-width="10"/>`;
      for (let k = 0; k < 4; k++) { const a0 = (-90 + k * 90 + 24) * Math.PI / 180, a1 = (-90 + k * 90 + 66) * Math.PI / 180;
        g += `<path d="M${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)}A${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}" fill="none" stroke="#8a8478" stroke-width="3" marker-end="url(#rlA)"/>`; }
      [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]].forEach(([x, y], k) => { const w = 104, h = 46, bx = Math.max(4, Math.min(W - 4 - w, x - w / 2));
        g += `<rect x="${bx}" y="${y - h / 2}" width="${w}" height="${h}" rx="12" fill="#fffdf6" stroke="${C[k]}" stroke-width="2.2"/><text x="${bx + w / 2}" y="${y + 5}" font-size="13" font-weight="800" fill="${C[k]}" text-anchor="middle">${esc(L[k] || '')}</text>`; });
      g += `<text x="${cx}" y="${cy + 5}" font-size="12" font-weight="800" fill="#5a544a" text-anchor="middle">${esc(L[4] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="rlA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a8478"/></marker></defs>${g}</svg>`; },
    // how sure are we of the rules? an editorial judgement for six games of the Atlas, five steps from "little known" to "fairly sure"
    // (text: the story's figL.conf — [six game names, the low end, the high end, the note that this is the Atlas's own judgement])
    reconConfidence: () => { const L = ((st('reconstruct').figL || {}).conf) || [], N = L.slice(0, 6), V = [3.5, 3, 2.5, 2, 2, 1.5], W = 300, x0 = 112, bw = 170, RH = 34, top = 36, H = top + RH * 6 + 44; let g = '';
      g += `<text x="${x0}" y="22" font-size="12" font-weight="800" fill="#8a8478">${esc(L[6] || '')}</text><text x="${x0 + bw}" y="22" font-size="12" font-weight="800" fill="#14864a" text-anchor="end">${esc(L[7] || '')}</text>`;
      N.forEach((nm, k) => { const y = top + RH * k, w = bw * V[k] / 5;
        g += `<text x="${x0 - 10}" y="${y + 17}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="end">${esc(nm)}</text><rect x="${x0}" y="${y + 4}" width="${bw}" height="18" rx="9" fill="#eee8dc"/><rect x="${x0}" y="${y + 4}" width="${w}" height="18" rx="9" fill="${V[k] >= 3 ? '#5aa878' : V[k] >= 2.5 ? '#c8962a' : '#c8806a'}"/>`;
        for (let i = 1; i < 5; i++) g += `<path d="M${x0 + bw * i / 5} ${y + 4}v18" stroke="#fff" stroke-width="1.5"/>`; });
      g += `<text x="${W / 2}" y="${H - 14}" font-size="12" fill="#5a544a" text-anchor="middle">${esc(L[8] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // five famous tales with a game in them, each with its place and era (text: the story's figL.map — [tale, place · era] × 5)
    talesMap: () => { const R = ((st('tales').figL || {}).map) || [], K = ['dice', 'go', 'go', 'sugo', 'chess'], C = ['#a0482a', '#33404a', '#6a3a8a', '#7a2e3a', '#2a3a52'], W = 300, RH = 52, H = RH * R.length + 8; let g = '';
      const ic = (t, x, y, c) => { let s = `<rect x="${x - 18}" y="${y - 18}" width="36" height="36" rx="8" fill="#fbf6ea" stroke="${c}" stroke-width="1.4"/>`;
        if (t === 'dice') { s += `<rect x="${x - 13}" y="${y - 9}" width="15" height="15" rx="3" fill="#f4efe2" stroke="#5a4636" transform="rotate(-12 ${x - 6} ${y - 2})"/><rect x="${x - 1}" y="${y - 4}" width="13" height="13" rx="3" fill="#f4efe2" stroke="#5a4636" transform="rotate(14 ${x + 5} ${y + 2})"/>`; [[-9, -5], [-3, 1], [2, 0], [8, 6], [5, 3]].forEach(([a, b]) => { s += `<circle cx="${x + a}" cy="${y + b}" r="1.3" fill="#a0482a"/>`; }); }
        else if (t === 'go') { s += `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" fill="#e2c48a" stroke="#8a6a3a"/>`; for (let i = 1; i < 5; i++) s += `<path d="M${x - 13 + i * 5.2} ${y - 13}v26M${x - 13} ${y - 13 + i * 5.2}h26" stroke="#7a5a2a" stroke-width=".6"/>`; [[-2.6, -2.6, 1], [2.6, -2.6, 0], [2.6, 2.6, 1], [-2.6, 2.6, 0], [-7.8, 2.6, 1]].forEach(([a, b, w]) => { s += `<circle cx="${x + a}" cy="${y + b}" r="2.3" fill="${w ? '#1d1d1f' : '#f7f4ec'}" stroke="#333" stroke-width=".5"/>`; }); }
        else if (t === 'sugo') { s += `<rect x="${x - 14}" y="${y - 10}" width="28" height="20" rx="2" fill="#a8825a" stroke="#5a4636"/><path d="M${x} ${y - 10}v20" stroke="#5a4636" stroke-width="1.4"/>`; for (let i = 0; i < 6; i++) s += `<path d="M${x - 13 + i * 2.2} ${y - 9}l1 6M${x + 2 + i * 2.2} ${y + 9}l1 -6" stroke="#f4efe2" stroke-width="1"/>`; s += `<circle cx="${x - 6}" cy="${y + 4}" r="2.4" fill="#f4efe2" stroke="#333" stroke-width=".5"/><circle cx="${x + 7}" cy="${y - 3}" r="2.4" fill="#1d1d1f"/>`; }
        else s += `<path d="M${x - 7} ${y + 12}h14l-2 -4h-10zM${x - 4} ${y + 8}l-1 -12h10l-1 12zM${x - 7} ${y - 5}l3 -7 4 4 4 -4 3 7z" fill="#f4efe2" stroke="#2a3a52" stroke-width="1.1"/><circle cx="${x}" cy="${y - 14}" r="1.8" fill="#2a3a52"/>`;
        return s; };
      R.forEach(([nm, ds], k) => { const y = 6 + RH * k, c = C[k];
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${RH - 8}" rx="10" fill="${c}" opacity=".08"/>` + ic(K[k], 28, y + (RH - 8) / 2, c);
        g += `<text x="56" y="${y + 19}" font-size="14" font-weight="800" fill="${c}">${esc(nm)}</text><text x="56" y="${y + 37}" font-size="13" fill="#5a544a">${esc(ds)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // what Yudhishthira staked and lost in the first game of dice, in order; everything is given back; the second game decides the exile
    // (text: the story's figL.stakes — [five stakes, "first game", "all given back", "second game", the exile])
    talesStakes: () => { const L = ((st('tales').figL || {}).stakes) || [], W = 300, x0 = 22, bw = 256, bh = 30, gap = 12, top = 34; let g = '';
      g += `<text x="${W / 2}" y="20" font-size="13" font-weight="800" fill="#a0482a" text-anchor="middle">${esc(L[5] || '')}</text>`;
      for (let k = 0; k < 5; k++) { const y = top + k * (bh + gap);
        if (k) g += `<path d="M${W / 2} ${y - gap + 1}v${gap - 3}" stroke="#8a8478" stroke-width="2" marker-end="url(#tsA)"/>`;
        g += `<rect x="${x0}" y="${y}" width="${bw}" height="${bh}" rx="8" fill="${k === 4 ? '#f6e1d8' : '#fbf6ea'}" stroke="#a0482a" stroke-width="${k === 4 ? 2 : 1.2}"/><circle cx="${x0 + 18}" cy="${y + bh / 2}" r="10" fill="#a0482a"/><text x="${x0 + 18}" y="${y + bh / 2 + 4.5}" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">${k + 1}</text><text x="${W / 2 + 10}" y="${y + bh / 2 + 5}" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="middle">${esc(L[k] || '')}</text>`; }
      let y = top + 5 * (bh + gap) - gap + 10;
      g += `<path d="M14 ${y + 10}H${W - 14}" stroke="#b8ad98" stroke-width="1.4" stroke-dasharray="5 4"/><rect x="${W / 2 - 92}" y="${y}" width="184" height="20" rx="10" fill="#fffdf6"/><text x="${W / 2}" y="${y + 14.5}" font-size="12" font-weight="800" fill="#14864a" text-anchor="middle">↺ ${esc(L[6] || '')}</text>`;
      y += 44; g += `<text x="${W / 2}" y="${y}" font-size="13" font-weight="800" fill="#2a5a8a" text-anchor="middle">${esc(L[7] || '')}</text>`;
      y += 10; const ex = String(L[8] || ''), fs = ex.length > 30 ? 12 : 13;
      g += `<rect x="${x0}" y="${y}" width="${bw}" height="38" rx="10" fill="#e3ecf5" stroke="#2a5a8a" stroke-width="2"/><text x="${W / 2}" y="${y + 24}" font-size="${fs}" font-weight="800" fill="#2a5a8a" text-anchor="middle">${esc(ex)}</text>`;
      const H = y + 46;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="tsA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a8478"/></marker></defs>${g}</svg>`; },
    // Carroll's problem: Alice, a white pawn on the queen's file, goes from the 2nd rank (over the 3rd by train) to the 8th and is crowned
    // (board with White at the bottom; text: the story's figL.alice — the episode on each rank 2–8)
    talesAlice: () => { const L = ((st('tales').figL || {}).alice) || [], W = 300, c = 24, x0 = 66, y0 = 10, fx = x0 + 3 * c + c / 2, ry = r => y0 + (8 - r) * c + c / 2; let g = '';
      for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) g += `<rect x="${x0 + f * c}" y="${y0 + r * c}" width="${c}" height="${c}" fill="${(r + f) % 2 ? '#c9a87a' : '#f1e4c8'}"/>`;
      g += `<rect x="${x0}" y="${y0}" width="${c * 8}" height="${c * 8}" fill="none" stroke="#5a4636" stroke-width="1.6"/>`;
      for (let i = 0; i < 8; i++) g += `<text x="${x0 - 8}" y="${y0 + i * c + 16}" font-size="12" fill="#5a544a" text-anchor="middle">${8 - i}</text><text x="${x0 + i * c + c / 2}" y="${y0 + 8 * c + 14}" font-size="12" fill="#5a544a" text-anchor="middle">${'abcdefgh'[i]}</text>`;
      g += `<path d="M${fx} ${ry(2) - 9}V${ry(4) + 9}" stroke="#2a5a8a" stroke-width="3" stroke-dasharray="4 3"/><path d="M${fx} ${ry(4) - 9}V${ry(8) + 11}" stroke="#2a5a8a" stroke-width="3"/>`;
      [2, 4, 5, 6, 7].forEach(r => { g += `<circle cx="${fx}" cy="${ry(r)}" r="9" fill="#fff" stroke="#2a5a8a" stroke-width="2"/><text x="${fx}" y="${ry(r) + 4}" font-size="12" font-weight="800" fill="#2a5a8a" text-anchor="middle">${r}</text>`; });
      g += `<path d="M${fx - 9} ${ry(8) + 7}h18l2 -12 -6 5 -5 -8 -5 8 -6 -5z" fill="#e0a52a" stroke="#7a5a1e" stroke-width="1.2"/>`;
      const ly = y0 + 8 * c + 30;
      L.slice(0, 7).forEach((t, k) => { const y = ly + k * 22, r = k + 2, dim = r === 3;
        g += `<rect x="12" y="${y}" width="20" height="18" rx="4" fill="${r === 8 ? '#e0a52a' : dim ? '#eee8dc' : '#2a5a8a'}"/><text x="22" y="${y + 13}" font-size="12" font-weight="800" fill="${dim ? '#5a544a' : '#fff'}" text-anchor="middle">${r}</text><text x="40" y="${y + 14}" font-size="13"${dim ? '' : ' font-weight="700"'} fill="${dim ? '#5a544a' : '#2b2a28'}">${esc(t)}</text>`; });
      const H = ly + 7 * 22 + 4;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a mehen board: the coiled snake's body cut into spaces, tail outside and head at the centre; the pieces (lions, balls) and the guessed way round
    // (text: the story's figL.board — [tail, head, space, lion piece, ball, direction (a guess)])
    mehenBoard: () => { const L = ((st('mehen').figL || {}).board) || [], W = 300, cx = 150, cy = 128, r0 = 24, T = 6 * Math.PI, b = (112 - r0) / T, P = t => [cx + (r0 + b * t) * Math.cos(t - Math.PI / 2), cy + (r0 + b * t) * Math.sin(t - Math.PI / 2)]; let g = '', d = '';
      for (let t = 0; t <= T + 1e-6; t += 0.05) { const [x, y] = P(t); d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
      g += `<path d="${d}" fill="none" stroke="#6a4a24" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#d9b77a" stroke-width="18" stroke-linecap="round"/>`;
      let acc = 0, prev = P(0.35), k = 0;
      for (let t = 0.35; t <= T - 0.1; t += 0.02) { const p = P(t); acc += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p;
        if (acc >= 15) { acc = 0; const q = P(t + 0.01), dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy), nx = -dy / n * 9, ny = dx / n * 9; g += `<path d="M${(p[0] - nx).toFixed(1)} ${(p[1] - ny).toFixed(1)}L${(p[0] + nx).toFixed(1)} ${(p[1] + ny).toFixed(1)}" stroke="#6a4a24" stroke-width="1.3"/>`; if (k++ % 9 === 4) g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="#f4efe2" stroke="#555" stroke-width=".8"/>`; } }
      const [hx, hy] = P(0); g += `<ellipse cx="${hx}" cy="${hy + 2}" rx="12" ry="15" fill="#8a6a3a" stroke="#4a3418" stroke-width="1.6"/><circle cx="${hx - 5}" cy="${hy - 3}" r="2" fill="#1d1d1f"/><circle cx="${hx + 5}" cy="${hy - 3}" r="2" fill="#1d1d1f"/>`;
      const [tx, ty] = P(T); g += `<circle cx="${tx}" cy="${ty}" r="7" fill="#e07a2a" stroke="#fff" stroke-width="2"/>`;
      const lion = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 6h24v-4q-1 -7 -8 -7h-6q-2 -6 -8 -5q-6 2 -4 9z" fill="#c8a46a" stroke="#5a4636" stroke-width="1.2"/><circle cx="-9" cy="-3" r="5.5" fill="#a8823a" stroke="#5a4636" stroke-width="1.2"/></g>`;
      const ly = 262, rows = [
        [`<circle cx="22" cy="0" r="7" fill="#e07a2a" stroke="#fff" stroke-width="2"/>`, L[0]],
        [`<ellipse cx="22" cy="1" rx="8" ry="10" fill="#8a6a3a" stroke="#4a3418" stroke-width="1.4"/><circle cx="19" cy="-2" r="1.4" fill="#1d1d1f"/><circle cx="25" cy="-2" r="1.4" fill="#1d1d1f"/>`, L[1]],
        [`<rect x="11" y="-9" width="22" height="18" fill="#d9b77a" stroke="#6a4a24" stroke-width="1.6"/><path d="M22 -9v18" stroke="#6a4a24" stroke-width="1.3"/>`, L[2]],
        [lion(22, 0, 1), L[3]],
        [`<circle cx="16" cy="1" r="4.5" fill="#f4efe2" stroke="#555"/><circle cx="26" cy="1" r="4.5" fill="#c0392b" stroke="#555"/>`, L[4]],
        [`<path d="M12 4q10 -14 20 -2" fill="none" stroke="#2a5a8a" stroke-width="2.2" stroke-dasharray="3 2" marker-end="url(#mbA)"/>`, L[5]]];
      rows.forEach(([ic, t], i) => { const y = ly + i * 24; g += `<g transform="translate(0 ${y})">${ic}<text x="44" y="5" font-size="13" font-weight="${i === 5 ? 400 : 700}" fill="${i === 5 ? '#2a5a8a' : '#2b2a28'}">${esc(t || '')}</text></g>`; });
      const H = ly + rows.length * 24 - 4;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="mbA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // where mehen was found, with dates: Egypt (Abydos, Hesy-Ra's tomb, Old Kingdom tombs), outside Egypt (Bab edh-Dhra, Cyprus), and the late copies
    // (text: the story's figL.finds — [place, what · date] × 6)
    mehenFinds: () => { const R = ((st('mehen').figL || {}).finds) || [], C = ['#8a5a24', '#8a5a24', '#8a5a24', '#2a5a8a', '#2a5a8a', '#7a7468'], W = 300, RH = 50, o = 6; let g = '';
      const ic = (k, x, y, c) => { let s = `<circle cx="${x}" cy="${y}" r="17" fill="#fbf6ea" stroke="${c}" stroke-width="1.6"/>`;
        if (k === 0) s += `<path d="M${x - 10} ${y + 6}h20v-3q-1 -6 -7 -6h-5q-2 -5 -7 -4q-5 2 -3 8z" fill="#c8a46a" stroke="#5a4636"/><circle cx="${x - 7}" cy="${y - 2}" r="4.5" fill="#a8823a" stroke="#5a4636"/>`;
        else if (k === 3 || k === 4) { for (let i = 0; i < 14; i++) { const t = i * 0.75, r = 3 + i * 0.85; s += `<circle cx="${(x + r * Math.cos(t)).toFixed(1)}" cy="${(y + r * Math.sin(t)).toFixed(1)}" r="1.5" fill="${c}"/>`; } }
        else { let d = ''; for (let t = 0; t <= 4 * Math.PI; t += 0.2) { const r = 2 + t * 0.95; d += (d ? 'L' : 'M') + (x + r * Math.cos(t)).toFixed(1) + ' ' + (y + r * Math.sin(t)).toFixed(1); } s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2"${k === 5 ? ' stroke-dasharray="2 2"' : ''}/>`; }
        return s; };
      R.forEach(([nm, ds], k) => { const y = o + RH * k + 22 + (k >= 3 ? 8 : 0) + (k >= 5 ? 8 : 0), c = C[k];
        if (k === 3 || k === 5) g += `<path d="M6 ${y - 28}H${W - 6}" stroke="#b8ad98" stroke-width="1.4" stroke-dasharray="5 4"/>`;
        g += ic(k, 24, y, c) + `<text x="50" y="${y - 3}" font-size="${String(nm).length > 16 && /[\u3000-\u9fff]/.test(nm) ? 13 : 14}" font-weight="800" fill="${c}">${esc(nm)}</text><text x="50" y="${y + 15}" font-size="12.5" fill="#5a544a">${esc(ds)}</text>`; });
      const H = o + RH * R.length + 16 + 4;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the Sudanese hyena game, drawn for comparison: a spiral of hollows in the sand from the village to the well at the centre and back
    // (text: the story's figL.hyena — [village, well, mothers, hyena, out, back, the three split sticks])
    mehenHyena: () => { const L = ((st('mehen').figL || {}).hyena) || [], W = 300, cx = 150, cy = 118, r0 = 22, T = 5 * Math.PI, b = (100 - r0) / T, P = t => [cx + (r0 + b * t) * Math.cos(t + Math.PI), cy + (r0 + b * t) * Math.sin(t + Math.PI)]; let g = `<rect x="4" y="4" width="${W - 8}" height="228" rx="14" fill="#efe0bf"/>`, pts = [], acc = 99, prev = P(0);
      for (let t = 0; t <= T + 1e-6; t += 0.02) { const p = P(t); acc += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; if (acc >= 15) { acc = 0; pts.push(p); } }
      let d = ''; for (let t = 0; t <= T + 1e-6; t += 0.05) { const [x, y] = P(t); d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
      g += `<path d="${d}" fill="none" stroke="#d6c294" stroke-width="12" stroke-linecap="round"/>`;
      pts.forEach(([x, y]) => { g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="#a88a58"/>`; });
      g += `<circle cx="${cx}" cy="${cy}" r="13" fill="#3a7ab8" stroke="#1f4e7a" stroke-width="2"/><path d="M${cx - 6} ${cy + 1}q3 -3 6 0t6 0" stroke="#cfe2f5" stroke-width="1.6" fill="none"/>`;
      const [vx, vy] = P(T); g += `<path d="M${vx - 12} ${vy + 10}v-12l12 -9 12 9v12z" fill="#b5651d" stroke="#5a3418" stroke-width="1.4"/><rect x="${vx - 3}" y="${vy + 2}" width="6" height="8" fill="#5a3418"/>`;
      const mom = (x, y, c) => `<circle cx="${x}" cy="${y - 7}" r="3.6" fill="${c}" stroke="#333" stroke-width=".8"/><path d="M${x - 4.5} ${y + 3}l4.5 -9 4.5 9z" fill="${c}" stroke="#333" stroke-width=".8"/>`;
      const hy = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-11 4q0 -8 8 -9l8 -1 5 -4 3 4 -3 3q0 6 -4 8l-2 4h-3l1 -4h-6l-2 4h-3l1 -5z" fill="#8a7a5a" stroke="#3a2f1f" stroke-width="1"/><circle cx="-4" cy="-1" r="1.2" fill="#3a2f1f"/><circle cx="3" cy="0" r="1.2" fill="#3a2f1f"/></g>`;
      const pick = i => pts[Math.min(pts.length - 1, Math.max(0, i))];
      [[pts.length - 6, '#c0392b'], [pts.length - 14, '#2f6a4a'], [Math.round(pts.length * 0.45), '#6a3a8a']].forEach(([i, c]) => { const [x, y] = pick(i); g += mom(x.toFixed(1), y.toFixed(1), c); });
      { const [x, y] = pick(pts.length - 3); g += hy(x.toFixed(1), (y - 2).toFixed(1)); }
      const lx = 14, ly = 252, stick = `<g transform="translate(22 0)"><rect x="-9" y="-8" width="4" height="16" rx="2" fill="#5a8a3a"/><rect x="-2" y="-8" width="4" height="16" rx="2" fill="#f4efe2" stroke="#888" stroke-width=".6"/><rect x="5" y="-8" width="4" height="16" rx="2" fill="#5a8a3a"/></g>`;
      const rows = [[`<path d="M10 8v-10l12 -8 12 8v10z" fill="#b5651d" stroke="#5a3418" stroke-width="1.2"/>`, L[0]], [`<circle cx="22" cy="0" r="9" fill="#3a7ab8" stroke="#1f4e7a" stroke-width="1.6"/>`, L[1]], [mom(22, 2, '#c0392b'), L[2]], [hy(22, 2), L[3]], [`<text x="22" y="5" font-size="13" font-weight="800" fill="#8a5a24" text-anchor="middle">⇄</text>`, (L[4] || '') + ' / ' + (L[5] || '')], [stick, L[6]]];
      rows.forEach(([ic, t], i) => { const y = ly + i * 24; g += `<g transform="translate(0 ${y})">${ic}<text x="44" y="5" font-size="13" font-weight="700" fill="#2b2a28">${esc(t || '')}</text></g>`; });
      const H = ly + rows.length * 24 - 4;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the 58-hole board after Carter's drawing (1912): each side 1–10 down the middle, 11–29 up the outer edge, the large hole at the top the goal;
    // the 6–20 and 8–10 links (red) and the nefer signs at 15 and 25 (green); the left player's route numbered (text: the story's figL.board)
    houndsBoard: () => { const L = ((st('hounds').figL || {}).board) || [], W = 300, Q = {}, P = k => Q[k];
      for (let k = 1; k <= 10; k++) Q[k] = [122, 154 + (k - 1) * 20];
      for (let k = 11; k <= 20; k++) Q[k] = [70, 334 - (k - 11) * 20];
      [[21, 68, 134], [22, 66, 115], [23, 63, 96], [24, 59, 78], [25, 56, 60], [26, 72, 48], [27, 90, 40], [28, 108, 35], [29, 126, 32]].forEach(([k, x, y]) => { Q[k] = [x, y]; });
      const M = k => [W - Q[k][0], Q[k][1]], gx = 150, gy = 34; let g = '';
      g += `<path d="M28 64Q150 -14 272 64L252 214Q246 276 260 350H40Q54 276 48 214Z" fill="#efe2c4" stroke="#7a5a2a" stroke-width="2"/><path d="M150 50V350" stroke="#c8b28a" stroke-width="1" stroke-dasharray="3 3"/>`;
      const rt = []; for (let k = 1; k <= 29; k++) rt.push(Q[k]); rt.push([gx, gy]);
      g += `<path d="M${rt.map(p => p.join(' ')).join('L')}" fill="none" stroke="#2a5a8a" stroke-width="1.6" stroke-dasharray="4 3" opacity=".75" marker-end="url(#hbA)"/>`;
      [[P, 1], [M, -1]].forEach(([F, s]) => { const p6 = F(6), p20 = F(20), p8 = F(8), p10 = F(10), mx = s > 0 ? 96 : W - 96, bx = s > 0 ? 108 : W - 108;
        g += `<path d="M${p20[0] + 6 * s} ${p20[1]}C${mx} ${p20[1]} ${mx} ${p6[1]} ${p6[0] - 7 * s} ${p6[1]}" fill="none" stroke="#c0392b" stroke-width="2.6"/>`;
        g += `<path d="M${p8[0] - 7 * s} ${p8[1]}C${bx - 6 * s} ${p8[1]} ${bx - 6 * s} ${p10[1]} ${p10[0] - 7 * s} ${p10[1]}" fill="none" stroke="#c0392b" stroke-width="2.6"/>`;
        [15, 25].forEach(k => { const [x, y] = F(k); g += `<circle cx="${x}" cy="${y}" r="8.5" fill="none" stroke="#14864a" stroke-width="2.4"/>`; }); });
      for (let k = 1; k <= 29; k++) [P(k), M(k)].forEach(([x, y]) => { g += `<circle cx="${x}" cy="${y}" r="4.6" fill="#3a2a1a"/>`; });
      g += `<circle cx="${gx}" cy="${gy}" r="11" fill="#3a2a1a"/><circle cx="${gx}" cy="${gy}" r="15" fill="none" stroke="#c8962a" stroke-width="2.4"/>`;
      [[1, 1], [5, 1], [6, 1], [8, 1], [10, 1], [11, 0], [15, 0], [20, 0], [25, 0], [29, 1]].forEach(([k, inner]) => { const [x, y] = P(k), ix = k === 29 ? x : inner ? x + 17 : x - 14, iy = k === 29 ? y + 20 : y + 4;
        g += `<text x="${ix}" y="${iy}" font-size="12" font-weight="800" fill="${k === 15 || k === 25 ? '#14864a' : k === 6 || k === 8 || k === 10 || k === 20 ? '#c0392b' : '#2b2a28'}" text-anchor="middle">${k}</text>`; });
      const ly = 376, rows = [
        [`<circle cx="22" cy="0" r="7" fill="#3a2a1a"/><circle cx="22" cy="0" r="10" fill="none" stroke="#c8962a" stroke-width="2"/>`, L[0]],
        [`<rect x="13" y="-9" width="18" height="18" rx="4" fill="#2b2a28"/><text x="22" y="4.5" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">1</text>`, L[1]],
        [`<path d="M10 6C16 -8 28 -8 34 6" fill="none" stroke="#c0392b" stroke-width="2.6"/>`, L[2]],
        [`<circle cx="22" cy="0" r="4.6" fill="#3a2a1a"/><circle cx="22" cy="0" r="8.5" fill="none" stroke="#14864a" stroke-width="2.4"/>`, L[3]],
        [`<path d="M10 0H32" stroke="#2a5a8a" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#hbA)"/>`, L[4]]];
      rows.forEach(([ic, t], i) => { g += `<g transform="translate(0 ${ly + i * 24})">${ic}<text x="44" y="5" font-size="13" font-weight="700" fill="#2b2a28">${esc(t || '')}</text></g>`; });
      const H = ly + rows.length * 24 - 6;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="hbA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker></defs>${g}</svg>`; },
    // where 58-hole boards were found: a simple map of the Near East (Egypt, Nubia, Levant, Anatolia, Mesopotamia, Iran, Azerbaijan), coloured by period
    // (text: the story's figL.spread — {names: seven regions, rows: four [region, period]})
    houndsSpread: () => { const F = (st('hounds').figL || {}).spread || {}, N = F.names || [], R = F.rows || [], W = 300, X = lo => (lo - 27.5) * 11.8, Y = la => (42.5 - la) * 10.6, pt = a => a.map(([lo, la]) => X(lo).toFixed(1) + ' ' + Y(la).toFixed(1)).join('L'); let g = `<rect x="0" y="0" width="${W}" height="240" rx="12" fill="#efe6d2"/>`;
      const sea = '#bcd3e6';
      g += `<path d="M${pt([[27.5, 31.2], [29.5, 30.9], [31, 31.6], [32.3, 31.2], [34.3, 31.3], [35, 32.8], [35.9, 34.5], [35.9, 36.6], [34.5, 36.8], [32, 36.1], [30.6, 36.8], [27.5, 36.9]])}Z" fill="${sea}"/>`;
      g += `<path d="M${pt([[32.9, 35.4], [34.6, 35.7], [33.9, 34.6], [32.4, 34.7]])}Z" fill="#efe6d2"/>`;
      g += `<path d="M${pt([[32.4, 29.9], [33, 28], [34.3, 26], [36, 23], [37.3, 20.5], [39.2, 20.5], [38.2, 22.5], [36.2, 25.5], [35, 27.6], [33, 29.7]])}Z" fill="${sea}"/>`;
      g += `<path d="M${pt([[47.9, 30.1], [48.9, 30.1], [50.3, 29.2], [51.5, 27.9], [53.5, 26.8], [53.5, 24], [51.5, 24.5], [50.5, 25.8], [49.8, 26.8], [48.6, 28.2], [47.9, 29.4]])}Z" fill="${sea}"/>`;
      g += `<path d="M${pt([[49, 42.5], [47.6, 42.5], [47.8, 41], [49.2, 40.4], [49.5, 39.2], [49, 38.3], [49.6, 37.4], [51, 36.7], [53.5, 37], [53.5, 42.5]])}Z" fill="${sea}"/>`;
      g += `<path d="M${pt([[27.5, 42.5], [27.5, 41.3], [31, 41.2], [34, 42], [36.5, 41.6], [38.5, 41], [41.6, 41.5], [41.6, 42.5]])}Z" fill="${sea}"/>`;
      g += `<path d="M${pt([[31.2, 31.4], [30.9, 30], [31.1, 28.5], [31.3, 27.2], [32.6, 25.7], [32.9, 24], [31.6, 22.3], [30.6, 20.5]])}" fill="none" stroke="#7aa6c8" stroke-width="1.8"/>`;
      g += `<path d="M${pt([[38.5, 37.2], [40, 35.3], [42, 34.4], [44.3, 32.5], [46, 31], [47.9, 30.2]])}M${pt([[40.5, 37.9], [43.1, 36.4], [44.4, 33.3], [46.5, 31.1]])}" fill="none" stroke="#7aa6c8" stroke-width="1.4"/>`;
      const C = ['#8a5a24', '#2f8a4a', '#2a5a8a', '#7a7468'];
      [[[32.6, 25.7], [30.97, 29.23]], [[31.3, 21.9], [35.63, 38.85]], [[35.18, 32.58], [34.9, 31.86], [46.1, 30.96], [44.42, 32.54], [43.15, 36.36], [48.25, 32.19], [51.4, 33.97]], [[49.37, 40.1]]].forEach((pts, gi) => pts.forEach(([lo, la]) => { g += gi === 3 ? `<circle cx="${X(lo)}" cy="${Y(la)}" r="5.5" fill="none" stroke="${C[3]}" stroke-width="2" stroke-dasharray="2 2"/>` : `<circle cx="${X(lo)}" cy="${Y(la)}" r="4.6" fill="${C[gi]}" stroke="#fff" stroke-width="1.4"/>`; }));
      [[0, 28.6, 27.2, 'start'], [1, 28.6, 22.6, 'start'], [2, 36.3, 32.0, 'start'], [3, 33.5, 39.6, 'middle'], [4, 42, 34.6, 'middle'], [5, 50.5, 31.4, 'middle'], [6, 45.5, 40.8, 'middle']].forEach(([i, lo, la, an]) => { g += `<text x="${X(lo)}" y="${Y(la)}" font-size="12" font-weight="800" fill="#4a3f30" text-anchor="${an}" paint-order="stroke" stroke="#efe6d2" stroke-width="3">${esc(N[i] || '')}</text>`; });
      R.forEach(([nm, ds], k) => { const y = 262 + k * 40; g += (k === 3 ? `<circle cx="16" cy="${y - 4}" r="6" fill="none" stroke="${C[3]}" stroke-width="2" stroke-dasharray="2 2"/>` : `<circle cx="16" cy="${y - 4}" r="6" fill="${C[k]}"/>`) + `<text x="30" y="${y}" font-size="13" font-weight="800" fill="${C[k]}">${esc(nm)}</text><text x="30" y="${y + 17}" font-size="12.5" fill="#5a544a">${esc(ds)}</text>`; });
      const H = 262 + R.length * 40 - 14;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // three race games with jumps side by side — 58 holes (holes joined by lines), the Game of the Goose (bridge 6 → 12), snakes and ladders — similarity only
    // (text: the story's figL.ladder — [[name, period, the jump] × 3, the note that no link is shown])
    houndsLadder: () => { const L = ((st('hounds').figL || {}).ladder) || [], W = 300, PH = 104; let g = '';
      const C = ['#8a5a24', '#5a6e2a', '#6a3a8a'];
      [0, 1, 2].forEach(k => { const [nm, dt, nt] = L[k] || [], y0 = 6 + k * PH, c = C[k], ty = y0 + 66;
        g += `<rect x="4" y="${y0}" width="${W - 8}" height="${PH - 8}" rx="10" fill="${c}" opacity=".08"/><text x="14" y="${y0 + 19}" font-size="14" font-weight="800" fill="${c}">${esc(nm || '')}</text><text x="14" y="${y0 + 36}" font-size="12" fill="#5a544a">${esc(dt || '')}</text>`;
        if (k === 0) { for (let i = 1; i <= 20; i++) g += `<circle cx="${10 + i * 13.6}" cy="${ty}" r="3.6" fill="#3a2a1a"/>`; const x = i => 10 + i * 13.6;
          g += `<path d="M${x(6)} ${ty - 6}Q${(x(6) + x(20)) / 2} ${ty - 30} ${x(20)} ${ty - 6}" fill="none" stroke="#c0392b" stroke-width="2.4"/><path d="M${x(8)} ${ty - 6}Q${x(9)} ${ty - 16} ${x(10)} ${ty - 6}" fill="none" stroke="#c0392b" stroke-width="2.4"/>`; }
        else if (k === 1) { const x = i => 12 + (i - 1) * 23; for (let i = 1; i <= 12; i++) g += `<rect x="${x(i) - 10}" y="${ty - 9}" width="20" height="18" rx="3" fill="${i === 6 ? '#2a5a8a' : '#fbf6ea'}" stroke="#8a7a5a"/><text x="${x(i)}" y="${ty + 4.5}" font-size="12" fill="${i === 6 ? '#fff' : '#5a544a'}" text-anchor="middle">${i}</text>`;
          g += `<path d="M${x(6)} ${ty - 11}Q${(x(6) + x(12)) / 2} ${ty - 30} ${x(12)} ${ty - 12}" fill="none" stroke="#2a5a8a" stroke-width="2.4" marker-end="url(#hlA)"/>`; }
        else { const x = i => 12 + (i - 1) * 23; for (let i = 1; i <= 12; i++) g += `<rect x="${x(i) - 10}" y="${ty - 9}" width="20" height="18" rx="3" fill="#fbf6ea" stroke="#8a7a5a"/>`;
          g += `<path d="M${x(2)} ${ty - 12}L${x(7)} ${ty - 26}M${x(2) + 4} ${ty - 9}L${x(7) + 4} ${ty - 23}" stroke="#2f8a4a" stroke-width="2"/>`; for (let s = 1; s < 5; s++) { const t = s / 5, ax = x(2) + (x(7) - x(2)) * t, ay = ty - 12 - 14 * t; g += `<path d="M${ax} ${ay}l4 3" stroke="#2f8a4a" stroke-width="1.6"/>`; }
          g += `<path d="M${x(11)} ${ty - 12}q-8 -14 -18 -4t-18 -2t-18 2" fill="none" stroke="#c0392b" stroke-width="2.4" marker-end="url(#hlR)"/>`; }
        g += `<text x="14" y="${y0 + PH - 16}" font-size="12.5" fill="#2b2a28">${esc(nt || '')}</text>`; });
      const fy = 6 + 3 * PH + 10; g += `<text x="${W / 2}" y="${fy}" font-size="12.5" font-weight="700" fill="#7a5a1e" text-anchor="middle">${esc(L[3] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${fy + 8}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="hlA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2a5a8a"/></marker><marker id="hlR" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>${g}</svg>`; },
    // a simplified 100-square board after one often-quoted list: ladders on squares of virtue (12, 57, 76), snakes on squares of vice (52, 84, 95, 99), 100 = liberation;
    // where each snake or ladder leads differs from board to board, so only the squares are marked (text: the story's figL.board)
    mokshaBoard: () => { const F = (st('moksha').figL || {}).board || {}, U = F.up || [], D = F.down || [], W = 300, c = 26, x0 = 20, y0 = 8, up = [12, 57, 76], dn = [52, 84, 95, 99];
      const pos = n => { const r = Math.floor((n - 1) / 10), k = (n - 1) % 10, col = r % 2 ? 9 - k : k; return [x0 + col * c, y0 + (9 - r) * c]; }; let g = '';
      for (let n = 1; n <= 100; n++) { const [x, y] = pos(n), u = up.includes(n), d = dn.includes(n), gl = n === 100;
        g += `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${gl ? '#f3d27a' : u ? '#cfe9d6' : d ? '#f3d0c8' : (Math.floor((n - 1) / 10) + n) % 2 ? '#f6efdc' : '#efe4c8'}" stroke="#c8b48a" stroke-width=".8"/>`;
        if (u || d || gl || n === 1) g += `<text x="${x + c / 2}" y="${y + (u || d ? 13 : 17)}" font-size="12" font-weight="800" fill="${gl ? '#7a5a1e' : u ? '#14864a' : d ? '#b03a2e' : '#5a544a'}" text-anchor="middle">${n}</text>`;
        if (u) g += `<path d="M${x + c / 2 - 5} ${y + 23}l5 -6 5 6z" fill="#14864a"/>`;
        if (d) g += `<path d="M${x + c / 2 - 5} ${y + 17}l5 6 5 -6z" fill="#b03a2e"/>`; }
      g += `<rect x="${x0}" y="${y0}" width="${c * 10}" height="${c * 10}" fill="none" stroke="#7a5a2a" stroke-width="1.6"/>`;
      const ly = y0 + c * 10 + 26;
      up.forEach((n, i) => { const y = ly + i * 22; g += `<path d="M14 ${y}l5 -7 5 7z" fill="#14864a"/><text x="30" y="${y}" font-size="13" font-weight="800" fill="#14864a">${n}</text><text x="52" y="${y}" font-size="13" fill="#2b2a28">${esc(U[i] || '')}</text>`; });
      dn.forEach((n, i) => { const y = ly + i * 22; g += `<path d="M156 ${y - 7}l5 7 5 -7z" fill="#b03a2e"/><text x="172" y="${y}" font-size="13" font-weight="800" fill="#b03a2e">${n}</text><text x="194" y="${y}" font-size="13" fill="#2b2a28">${esc(D[i] || '')}</text>`; });
      let y = ly + 4 * 22 + 4; g += `<rect x="12" y="${y - 13}" width="22" height="17" rx="3" fill="#f3d27a"/><text x="23" y="${y}" font-size="12" font-weight="800" fill="#7a5a1e" text-anchor="middle">100</text><text x="42" y="${y}" font-size="13" font-weight="800" fill="#7a5a1e">${esc(F.goal || '')}</text>`;
      y += 24; g += `<text x="14" y="${y}" font-size="12.5" fill="#14864a" font-weight="700">${esc((F.legend || [])[0] || '')}</text><text x="156" y="${y}" font-size="12.5" fill="#b03a2e" font-weight="700">${esc((F.legend || [])[1] || '')}</text>`;
      y += 22; g += `<text x="${W / 2}" y="${y}" font-size="12" fill="#5a544a" text-anchor="middle">${esc(F.note || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 8}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // how many snakes and ladders: one often-quoted list (12 / 5), a 72-square Vaishnava board of c. 1780–82 (10 / 10), the American version of 1998 (10 chutes / 9 ladders)
    // (text: the story's figL.ratio — {rows: [name, place or date] × 3, snake, ladder, note})
    mokshaRatio: () => { const F = (st('moksha').figL || {}).ratio || {}, R = F.rows || [], N = [[12, 5], [10, 10], [10, 9]], W = 300, u = 16, RH = 70, top = 34; let g = '';
      g += `<rect x="14" y="10" width="14" height="12" rx="3" fill="#c0392b"/><text x="34" y="21" font-size="13" font-weight="800" fill="#b03a2e">${esc(F.snake || '')}</text><rect x="150" y="10" width="14" height="12" rx="3" fill="#2f8a4a"/><text x="170" y="21" font-size="13" font-weight="800" fill="#14864a">${esc(F.ladder || '')}</text>`;
      N.forEach(([s, l], k) => { const y = top + k * RH, [nm, sb] = R[k] || [];
        g += `<text x="14" y="${y + 14}" font-size="14" font-weight="800" fill="#2b2a28">${esc(nm || '')}</text><text x="${W - 14}" y="${y + 14}" font-size="12" fill="#5a544a" text-anchor="end">${esc(sb || '')}</text>`;
        g += `<rect x="14" y="${y + 22}" width="${s * u}" height="14" rx="4" fill="#c0392b"/><text x="${20 + s * u}" y="${y + 34}" font-size="13" font-weight="800" fill="#b03a2e">${s}</text>`;
        g += `<rect x="14" y="${y + 42}" width="${l * u}" height="14" rx="4" fill="#2f8a4a"/><text x="${20 + l * u}" y="${y + 54}" font-size="13" font-weight="800" fill="#14864a">${l}</text>`;
        if (k < 2) g += `<path d="M10 ${y + RH - 4}H${W - 10}" stroke="#e2d8c2" stroke-width="1"/>`; });
      const y = top + 3 * RH + 6; g += `<text x="${W / 2}" y="${y}" font-size="12.5" font-weight="700" fill="#7a5a1e" text-anchor="middle">${esc(F.note || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 8}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the route: religious boards of 18th–19th-century India → Victorian moral boards (1890s) → the American version with chutes (1943) → a game for children everywhere;
    // claims of an older origin dotted (text: the story's figL.route — {rows: [place, date, what] × 4, old})
    mokshaRoute: () => { const F = (st('moksha').figL || {}).route || {}, R = F.rows || [], C = ['#a0482a', '#2a3a52', '#2a5a8a', '#5a6e2a'], W = 300, RH = 62, top = 44; let g = '';
      g += `<circle cx="24" cy="16" r="8" fill="#fff" stroke="#8a8478" stroke-width="2" stroke-dasharray="3 2"/><text x="44" y="21" font-size="12.5" fill="#5a544a">${esc(F.old || '')}</text><path d="M24 24V${top - 10}" stroke="#8a8478" stroke-width="2" stroke-dasharray="3 3"/>`;
      g += `<path d="M24 ${top}V${top + RH * (R.length - 1)}" stroke="#b8ad98" stroke-width="3"/>`;
      R.forEach(([pl, dt, ds], k) => { const y = top + k * RH, c = C[k % C.length];
        if (k) g += `<path d="M19 ${y - 16}l5 6 5 -6" fill="none" stroke="#8a8478" stroke-width="2"/>`;
        g += `<circle cx="24" cy="${y}" r="10" fill="${c}"/><text x="44" y="${y + 1}" font-size="14" font-weight="800" fill="${c}">${esc(pl || '')}</text><text x="${W - 12}" y="${y + 1}" font-size="12.5" font-weight="700" fill="${c}" text-anchor="end">${esc(dt || '')}</text><text x="44" y="${y + 20}" font-size="12.5" fill="#2b2a28">${esc(ds || '')}</text>`; });
      const H = top + RH * (R.length - 1) + 30;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the 21 ways two dice fall, as tiles: in Chinese sets eleven appear twice (civil, red frame) and ten once (military, grey) — 32;
    // European sets add the seven tiles with a blank (0) — 28 (text: the story's figL.dice)
    dominoDice: () => { const L = ((st('domino').figL || {}).dice) || [], W = 300, CIV = ['66', '11', '44', '13', '55', '33', '22', '56', '46', '16', '15'];
      const PIP = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.27, .22], [.73, .22], [.27, .5], [.73, .5], [.27, .78], [.73, .78]] };
      const half = (x, y, s, n, cn) => (PIP[n] || []).map(([a, b]) => `<circle cx="${(x + a * s).toFixed(1)}" cy="${(y + b * s).toFixed(1)}" r="${(s * .1).toFixed(1)}" fill="${cn && (n === 1 || n === 4) ? '#c0392b' : '#1d1d1f'}"/>`).join('');
      const tile = (x, y, s, a, b, kind) => `<rect x="${x}" y="${y}" width="${2 * s}" height="${s}" rx="3" fill="${kind === 'mil' ? '#e4e0d8' : '#fbf7ec'}" stroke="${kind === 'civ' ? '#c0392b' : '#8a8478'}" stroke-width="${kind === 'civ' ? 2 : 1}"${kind === 'eu' ? ' stroke-dasharray="3 2"' : ''}/><path d="M${x + s} ${y + 2}v${s - 4}" stroke="#8a8478" stroke-width="1"/>` + half(x, y, s, a, kind !== 'eu') + half(x + s, y, s, b, kind !== 'eu');
      let g = `<text x="${W / 2}" y="16" font-size="13" font-weight="800" fill="#2b2a28" text-anchor="middle">${esc(L[0] || '')}</text>`; const s = 19, gx = 2 * s + 6, gy = s + 7, top = 26;
      for (let lo = 1; lo <= 6; lo++) for (let hi = lo; hi <= 6; hi++) { const x = 18 + (hi - lo) * gx, y = top + (lo - 1) * gy; g += tile(x, y, s, lo, hi, CIV.includes('' + lo + hi) ? 'civ' : 'mil'); }
      const by = top + 6 * gy + 10; g += `<path d="M10 ${by - 4}H${W - 10}" stroke="#b8ad98" stroke-dasharray="4 3"/>`;
      const s2 = 17; for (let k = 0; k <= 6; k++) g += tile(8 + k * (2 * s2 + 7), by + 4, s2, 0, k, 'eu');
      let y = by + s2 + 30; [['civ', L[1]], ['mil', L[2]], ['eu', L[3]]].forEach(([kd, t]) => { g += `<rect x="14" y="${y - 12}" width="24" height="15" rx="3" fill="${kd === 'mil' ? '#e4e0d8' : '#fbf7ec'}" stroke="${kd === 'civ' ? '#c0392b' : '#8a8478'}" stroke-width="${kd === 'civ' ? 2 : 1}"${kd === 'eu' ? ' stroke-dasharray="3 2"' : ''}/><text x="46" y="${y}" font-size="13" font-weight="700" fill="#2b2a28">${esc(t || '')}</text>`; y += 22; });
      g += `<text x="${W / 2}" y="${y + 4}" font-size="13" font-weight="800" fill="#7a5a1e" text-anchor="middle">${esc(L[4] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 12}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a line of play: 5-3, the 3-3 double laid crosswise, 3-6, 6-1, 1-5; the ends are 5 and 5, and 10 is a multiple of five (All Fives)
    // (text: the story's figL.chain — [join matching numbers, doubles go crosswise, the score])
    dominoChain: () => { const L = ((st('domino').figL || {}).chain) || [], W = 300, s = 24, cy = 70; let g = '', x = 30;
      const PIP = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.27, .22], [.73, .22], [.27, .5], [.73, .5], [.27, .78], [.73, .78]] };
      const half = (hx, hy, n) => (PIP[n] || []).map(([a, b]) => `<circle cx="${(hx + a * s).toFixed(1)}" cy="${(hy + b * s).toFixed(1)}" r="2.6" fill="#1d1d1f"/>`).join('');
      const seq = [[5, 3], [3, 3], [3, 6], [6, 1], [1, 5]], joints = [];
      seq.forEach(([a, b], i) => { const dbl = a === b;
        if (dbl) { g += `<rect x="${x}" y="${cy - s}" width="${s}" height="${2 * s}" rx="4" fill="#fbf7ec" stroke="#7a5a2a" stroke-width="1.6"/><path d="M${x + 3} ${cy}h${s - 6}" stroke="#8a8478"/>` + half(x, cy - s, a) + half(x, cy, b); joints.push(x + s / 2); x += s + 4; }
        else { g += `<rect x="${x}" y="${cy - s / 2}" width="${2 * s}" height="${s}" rx="4" fill="#fbf7ec" stroke="#7a5a2a" stroke-width="1.6"/><path d="M${x + s} ${cy - s / 2 + 3}v${s - 6}" stroke="#8a8478"/>` + half(x, cy - s / 2, a) + half(x + s, cy - s / 2, b); x += 2 * s + 4; } });
      const x0 = 30, x1 = x - 4;
      g += `<circle cx="${x0 + s / 2}" cy="${cy}" r="${s / 2 + 5}" fill="none" stroke="#c0392b" stroke-width="2.4"/><circle cx="${x1 - s / 2}" cy="${cy}" r="${s / 2 + 5}" fill="none" stroke="#c0392b" stroke-width="2.4"/>`;
      g += `<text x="${x0 + s / 2}" y="${cy + 38}" font-size="14" font-weight="800" fill="#c0392b" text-anchor="middle">5</text><text x="${x1 - s / 2}" y="${cy + 38}" font-size="14" font-weight="800" fill="#c0392b" text-anchor="middle">5</text>`;
      g += `<path d="M${joints[0]} ${cy - s - 6}V${cy - s - 18}" stroke="#2a5a8a" stroke-width="1.6"/><text x="${joints[0]}" y="${cy - s - 22}" font-size="12.5" font-weight="700" fill="#2a5a8a" text-anchor="middle">${esc(L[1] || '')}</text>`;
      const ty = cy + 64; g += `<text x="14" y="${ty}" font-size="13" font-weight="700" fill="#2b2a28">① ${esc(L[0] || '')}</text><text x="14" y="${ty + 24}" font-size="13" font-weight="800" fill="#c0392b">② ${esc(L[2] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${ty + 34}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the route: 13th-century China → France 1762 → England, late 18th c. → American scoring games 1863–64 → the Caribbean and Latin America;
    // whether the game passed from China to Europe is dotted (text: the story's figL.route — {rows: [place, date, what] × 5, old})
    dominoRoute: () => { const F = (st('domino').figL || {}).route || {}, R = F.rows || [], C = ['#8a2a1e', '#2a3a52', '#5a3e78', '#2a5a8a', '#2f6a4a'], W = 300, RH = 62, top = 16; let g = '';
      R.forEach(([pl, dt, ds], k) => { const y = top + k * RH + (k ? 24 : 0), c = C[k % C.length];
        if (k === 1) g += `<path d="M24 ${y - RH - 14}V${y - 12}" stroke="#8a8478" stroke-width="2" stroke-dasharray="3 3"/><text x="44" y="${y - 34}" font-size="12.5" fill="#5a544a">${esc(F.old || '')}</text>`;
        else if (k > 1) g += `<path d="M24 ${y - RH + 12}V${y - 12}" stroke="#b8ad98" stroke-width="3"/>`;
        g += `<circle cx="24" cy="${y}" r="10" fill="${c}"/><text x="44" y="${y + 1}" font-size="14" font-weight="800" fill="${c}">${esc(pl || '')}</text><text x="${W - 12}" y="${y + 1}" font-size="12.5" font-weight="700" fill="${c}" text-anchor="end">${esc(dt || '')}</text><text x="44" y="${y + 20}" font-size="12.5" fill="#2b2a28">${esc(ds || '')}</text>`; });
      const H = top + (R.length - 1) * RH + 24 + 30;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // from chess to the map table, 1780–1913 (text: the story's figL.time — [year, what] × 7)
    kriegsTimeline: () => { const R = ((st('kriegsspiel').figL || {}).time) || [], C = ['#6a4a2a', '#6a4a2a', '#2a5a8a', '#2a5a8a', '#2a5a8a', '#5a3e78', '#2f6a4a'], W = 300, RH = 48, top = 16; let g = `<path d="M22 ${top}V${top + RH * (R.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      R.forEach(([y, t], k) => { const yy = top + k * RH, c = C[k % C.length];
        g += `<circle cx="22" cy="${yy}" r="8" fill="${c}"/><text x="40" y="${yy + 5}" font-size="14" font-weight="800" fill="${c}">${esc(y)}</text><text x="40" y="${yy + 23}" font-size="12.5" fill="#2b2a28">${esc(t)}</text>`; });
      return `<svg viewBox="0 0 ${W} ${top + RH * (R.length - 1) + 32}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a concept diagram: chessboard (64 squares, fixed moves) → Hellwig’s board (about 1,600 squares, coloured terrain) → Reisswitz’s map (free movement, dice, umpire)
    // (text: the story's figL.table — [name, what] × 3)
    kriegsTable: () => { const R = ((st('kriegsspiel').figL || {}).table) || [], W = 300, PH = 104, gx = 12, gw = 110; let g = '';
      R.forEach(([nm, ds], k) => { const y0 = 6 + k * (PH + 16);
        g += `<rect x="4" y="${y0}" width="${W - 8}" height="${PH}" rx="10" fill="#f6f1e4" stroke="#d8cfb8"/>`;
        if (k === 0) { const c = 11; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g += `<rect x="${gx + 9 + j * c}" y="${y0 + 8 + i * c}" width="${c}" height="${c}" fill="${(i + j) % 2 ? '#8a6a3a' : '#efe0c0'}"/>`; [[1, 1, 1], [3, 2, 1], [5, 6, 0], [6, 5, 0], [2, 4, 1], [6, 2, 0]].forEach(([j, i, w]) => { g += `<circle cx="${gx + 9 + j * c + c / 2}" cy="${y0 + 8 + i * c + c / 2}" r="4" fill="${w ? '#f7f4ec' : '#1d1d1f'}" stroke="#333" stroke-width=".8"/>`; }); }
        else if (k === 1) { const c = 5.5, T = (i, j) => { const x = j - 9, y = i - 8; if (x * x + y * y < 10) return '#8a6a4a'; if (Math.abs(i - (4 + j * .35)) < 1.2) return '#6aa0d0'; if (i > 12 && j < 6) return '#9aa860'; return (i + j) % 2 ? '#d8e4c0' : '#cfdcb4'; };
          for (let i = 0; i < 16; i++) for (let j = 0; j < 20; j++) g += `<rect x="${gx + j * c}" y="${y0 + 8 + i * c}" width="${c - .4}" height="${c - .4}" fill="${T(i, j)}"/>`;
          [[3, 3, '#2a5a8a'], [15, 12, '#c0392b'], [5, 12, '#2a5a8a'], [17, 5, '#c0392b']].forEach(([j, i, cl]) => { g += `<rect x="${gx + j * c - 1}" y="${y0 + 8 + i * c - 1}" width="${c + 2}" height="${c + 2}" fill="${cl}"/>`; }); }
        else { g += `<rect x="${gx}" y="${y0 + 8}" width="${gw}" height="88" fill="#eef0dc"/>`;
          [18, 28, 38].forEach(r => { g += `<ellipse cx="${gx + 80}" cy="${y0 + 36}" rx="${r}" ry="${r * .6}" fill="none" stroke="#b89a64" stroke-width="1"/>`; });
          g += `<path d="M${gx} ${y0 + 70}C${gx + 30} ${y0 + 60} ${gx + 50} ${y0 + 90} ${gx + gw} ${y0 + 76}" fill="none" stroke="#6aa0d0" stroke-width="4"/><ellipse cx="${gx + 26}" cy="${y0 + 30}" rx="16" ry="11" fill="#9ab870"/>`;
          g += `<rect x="${gx + 14}" y="${y0 + 48}" width="14" height="7" fill="#2a5a8a"/><rect x="${gx + 34}" y="${y0 + 52}" width="14" height="7" fill="#2a5a8a"/><rect x="${gx + 78}" y="${y0 + 56}" width="14" height="7" fill="#c0392b"/><rect x="${gx + 92}" y="${y0 + 18}" width="14" height="7" fill="#c0392b"/>`;
          g += `<rect x="${gx + 54}" y="${y0 + 14}" width="14" height="14" rx="3" fill="#fff" stroke="#333"/><circle cx="${gx + 58}" cy="${y0 + 18}" r="1.4" fill="#333"/><circle cx="${gx + 64}" cy="${y0 + 24}" r="1.4" fill="#333"/>`;
          g += `<circle cx="${gx + 62}" cy="${y0 + 70}" r="5" fill="#5a3e78"/><path d="M${gx + 55} ${y0 + 88}q7 -14 14 0z" fill="#5a3e78"/>`; }
        g += `<text x="${gx + gw + 14}" y="${y0 + 36}" font-size="14" font-weight="800" fill="#2b2a28">${esc(nm || '')}</text>` + String(ds || '').split(/\s*[,、，・·]\s*/).slice(0, 3).map((t, i) => `<text x="${gx + gw + 14}" y="${y0 + 58 + i * 18}" font-size="12.5" fill="#5a544a">${esc(t)}</text>`).join('');
        if (k < 2) g += `<path d="M${W / 2} ${y0 + PH + 2}v10" stroke="#8a8478" stroke-width="2" marker-end="url(#ktA)"/>`; });
      const H = 6 + 3 * (PH + 16) - 10;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="ktA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a8478"/></marker></defs>${g}</svg>`; },
    // chess with hidden pieces (Temple, 1899): White's board shows only White's pieces, Black's only Black's, the umpire's board all of them
    // (text: the story's figL.hidden — [White's board, umpire, Black's board, each sees own, only the umpire sees all, the announcements])
    kriegsHidden: () => { const L = ((st('kriegsspiel').figL || {}).hidden) || [], W = 300, c = 11, B = 8 * c, RH = B + 18;
      const WP = [[4, 7, 1], [3, 7, 0], [0, 7, 0], [5, 5, 0], [4, 4, 0], [3, 4, 0]], BP = [[4, 0, 1], [3, 0, 0], [2, 2, 0], [2, 3, 0], [4, 3, 0], [3, 2, 0]]; let g = '';
      const board = (x, y, w, b) => { let s = ''; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) s += `<rect x="${x + j * c}" y="${y + i * c}" width="${c}" height="${c}" fill="${(i + j) % 2 ? '#b89a64' : '#f1e4c8'}"/>`;
        if (w) WP.forEach(([j, i, k]) => { s += `<circle cx="${x + j * c + c / 2}" cy="${y + i * c + c / 2}" r="${k ? 4.6 : 3.8}" fill="#fffdf6" stroke="#333" stroke-width="1"/>`; });
        if (b) BP.forEach(([j, i, k]) => { s += `<circle cx="${x + j * c + c / 2}" cy="${y + i * c + c / 2}" r="${k ? 4.6 : 3.8}" fill="#1d1d1f"/>`; });
        return s + `<rect x="${x}" y="${y}" width="${B}" height="${B}" fill="none" stroke="#5a4636" stroke-width="1.4"/>`; };
      [[1, 0, L[0], L[3], '#5a544a'], [1, 1, L[1], L[4], '#5a3e78'], [0, 1, L[2], L[3], '#5a544a']].forEach(([w, b, nm, nt, col], k) => { const y = 8 + k * RH, x = 10;
        g += (k === 1 ? `<rect x="${x - 5}" y="${y - 5}" width="${W - 10}" height="${B + 10}" rx="8" fill="#efe8f4"/>` : '') + board(x, y, w || (k === 1), b || (k === 1));
        const t = String(nt || ''), sp = t.length > 22 ? [...t.matchAll(/ /g)].map(m => m.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0] : undefined, ln = sp === undefined ? [t] : [t.slice(0, sp), t.slice(sp + 1)];
        g += `<text x="${x + B + 14}" y="${y + B / 2 - 8}" font-size="14" font-weight="800" fill="${col}">${esc(nm || '')}</text>` + ln.map((l, i) => `<text x="${x + B + 14}" y="${y + B / 2 + 12 + i * 17}" font-size="12.5" fill="#2b2a28">${esc(l)}</text>`).join(''); });
      const fy = 8 + 3 * RH + 6; g += `<text x="${W / 2}" y="${fy}" font-size="12.5" font-weight="700" fill="#5a3e78" text-anchor="middle">${esc(L[5] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${fy + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the family tree of chess: solid lines for clear descent, dotted for disputed links
    // (text: the story's figL.tree — [name, place] × 9 in the order chaturanga, shatranj, sittuyin, makruk, chess, shatar, ouk, xiangqi, shogi; figL.leg — [solid, dotted])
    chessfamilyTree: () => { const F = st('chessfamily').figL || {}, N = F.tree || [], L = F.leg || [], W = 300, BW = 90, BH = 40;
      const P = [[150, 6], [52, 70], [150, 70], [248, 70], [52, 134], [150, 134], [248, 134], [101, 198], [200, 198]], C = ['#7a4a1a', '#2a5a8a', '#8a3a2a', '#2f6a4a', '#2a5a8a', '#2a5a8a', '#2f6a4a', '#6a6460', '#6a6460'];
      const top = k => [P[k][0], P[k][1]], bot = k => [P[k][0], P[k][1] + BH];
      const ln = (a, b, d) => `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${d ? '#8a8478' : '#4a4640'}" stroke-width="${d ? 2 : 2.4}" fill="none"${d ? ' stroke-dasharray="4 4"' : ''}/>`;
      let g = ln(bot(0), top(1)) + ln(bot(0), top(2)) + ln(bot(0), top(3)) + ln(bot(1), top(4)) + ln(bot(1), top(5)) + ln(bot(3), top(6));
      g += `<path d="M120 ${6 + BH}C101 ${6 + BH + 12} 101 ${6 + BH + 12} 101 ${6 + BH + 30}V198" stroke="#8a8478" stroke-width="2" fill="none" stroke-dasharray="4 4"/>`;
      g += `<path d="M230 ${70 + BH}C200 ${70 + BH + 12} 200 ${70 + BH + 12} 200 ${70 + BH + 30}V198" stroke="#8a8478" stroke-width="2" fill="none" stroke-dasharray="4 4"/>`;
      g += ln([146, 218], [155, 218], 1);
      N.forEach(([nm, pl], k) => { const [x, y] = P[k];
        g += `<rect x="${x - BW / 2}" y="${y}" width="${BW}" height="${BH}" rx="8" fill="#fbf8f0" stroke="${C[k]}" stroke-width="2"/><text x="${x}" y="${y + 17}" text-anchor="middle" font-size="13" font-weight="800" fill="${C[k]}">${esc(nm || '')}</text><text x="${x}" y="${y + 33}" text-anchor="middle" font-size="12" fill="#5a544a">${esc(pl || '')}</text>`; });
      g += `<path d="M10 260H44" stroke="#4a4640" stroke-width="2.4"/><text x="52" y="264" font-size="12" fill="#2b2a28">${esc(L[0] || '')}</text><path d="M10 282H44" stroke="#8a8478" stroke-width="2" stroke-dasharray="4 4"/><text x="52" y="286" font-size="12" fill="#2b2a28">${esc(L[1] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} 296" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // makruk's starting position: pieces numbered by kind, pawns (bia) on the 3rd and 6th ranks
    // (text: the story's figL.mk — [name, move] × 6 for khun, met, khon, ma, ruea, bia; figL.mkN — [pawn ranks, promotion])
    makrukStart: () => { const F = st('chessfamily').figL || {}, M = F.mk || [], NT = F.mkN || [], W = 300, c = 24, x0 = 54, y0 = 8, B = 8 * c;
      const back = [5, 4, 3, 1, 2, 3, 4, 5], backB = [5, 4, 3, 2, 1, 3, 4, 5]; let g = '';
      for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) g += `<rect x="${x0 + f * c}" y="${y0 + r * c}" width="${c}" height="${c}" fill="${r === 2 || r === 5 ? '#f3e2b8' : '#efe6d2'}" stroke="#b8a888" stroke-width=".8"/>`;
      for (let r = 0; r < 8; r++) g += `<text x="${x0 - 8}" y="${y0 + r * c + 16}" text-anchor="end" font-size="12" fill="#8a8478">${8 - r}</text>`;
      const pc = (f, r, n, w) => `<circle cx="${x0 + f * c + c / 2}" cy="${y0 + r * c + c / 2}" r="9.5" fill="${w ? '#fbf8f0' : '#2b2a28'}" stroke="#2b2a28" stroke-width="1.2"/><text x="${x0 + f * c + c / 2}" y="${y0 + r * c + c / 2 + 4.5}" text-anchor="middle" font-size="12" font-weight="800" fill="${w ? '#2b2a28' : '#fbf8f0'}">${n}</text>`;
      for (let f = 0; f < 8; f++) { g += pc(f, 0, backB[f], 0) + pc(f, 2, 6, 0) + pc(f, 5, 6, 1) + pc(f, 7, back[f], 1); }
      g += `<path d="M${x0 + B + 6} ${y0 + 2 * c + c / 2}h10M${x0 + B + 6} ${y0 + 5 * c + c / 2}h10" stroke="#b07a1a" stroke-width="2"/>`;
      let y = y0 + B + 22; g += `<text x="10" y="${y}" font-size="12" font-weight="700" fill="#8a5a10">${esc(NT[0] || '')}</text>`; y += 18; g += `<text x="10" y="${y}" font-size="12" fill="#5a544a">${esc(NT[1] || '')}</text>`; y += 12;
      M.forEach(([nm, mv], k) => { y += 30; g += `<circle cx="20" cy="${y - 5}" r="9.5" fill="#fbf8f0" stroke="#2b2a28" stroke-width="1.2"/><text x="20" y="${y - 0.5}" text-anchor="middle" font-size="12" font-weight="800" fill="#2b2a28">${k + 1}</text><text x="36" y="${y - 7}" font-size="13" font-weight="800" fill="#2b2a28">${esc(nm || '')}</text><text x="36" y="${y + 8}" font-size="12" fill="#5a544a">${esc(mv || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${y + 16}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // sittuyin at the start: staggered pawns, each side's free-setup camp, and the two promotion diagonals
    // (text: the story's figL.sy — [Red pawns, Black pawns, Red's camp, Black's camp, the diagonals, who sets up first])
    sittuyinSetup: () => { const L = ((st('chessfamily').figL || {}).sy) || [], W = 300, c = 28, x0 = 38, y0 = 8, B = 8 * c; let g = '';
      // rows from the top: r = 8 - rank. Red camp: files a–d ranks 1–2, e–h ranks 1–3; Black camp: a–d ranks 6–8, e–h ranks 7–8
      for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const rk = 8 - r, red = f < 4 ? rk <= 2 : rk <= 3, blk = f < 4 ? rk >= 6 : rk >= 7;
        g += `<rect x="${x0 + f * c}" y="${y0 + r * c}" width="${c}" height="${c}" fill="${red ? '#f6d4c8' : blk ? '#d8d4cc' : '#f3ecdc'}" stroke="#b8a888" stroke-width=".8"/>`; }
      g += `<path d="M${x0} ${y0}L${x0 + B} ${y0 + B}M${x0 + B} ${y0}L${x0} ${y0 + B}" stroke="#2f6a4a" stroke-width="2.2"/>`;
      for (let r = 0; r < 8; r++) g += `<text x="${x0 - 8}" y="${y0 + r * c + 18}" text-anchor="end" font-size="12" fill="#8a8478">${8 - r}</text>`;
      const pw = (f, rk, red) => `<circle cx="${x0 + f * c + c / 2}" cy="${y0 + (8 - rk) * c + c / 2}" r="9" fill="${red ? '#c0392b' : '#2b2a28'}" stroke="#fff" stroke-width="1.4"/>`;
      for (let f = 0; f < 8; f++) { g += pw(f, f < 4 ? 3 : 4, 1) + pw(f, f < 4 ? 5 : 6, 0); }
      let y = y0 + B + 10; const row = (sw, t, b) => { y += 22; return sw + `<text x="34" y="${y}" font-size="12"${b ? ' font-weight="700"' : ''} fill="#2b2a28">${esc(t || '')}</text>`; };
      g += row(`<circle cx="16" cy="${y + 18}" r="7" fill="#c0392b"/>`, L[0]) + row(`<circle cx="16" cy="${y + 18}" r="7" fill="#2b2a28"/>`, L[1]);
      g += row(`<rect x="8" y="${y + 10}" width="16" height="14" fill="#f6d4c8" stroke="#b8a888"/>`, L[2]) + row(`<rect x="8" y="${y + 10}" width="16" height="14" fill="#d8d4cc" stroke="#b8a888"/>`, L[3]);
      g += row(`<path d="M8 ${y + 24}L24 ${y + 10}" stroke="#2f6a4a" stroke-width="2.2"/>`, L[4]) + row('', L[5], 1);
      return `<svg viewBox="0 0 ${W} ${y + 12}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the three-in-a-row family: tic-tac-toe (placing only) and three men's morris, achi, picaria (place, then move)
    // (text: the story's figL.fam — [name, pieces] × 4; figL.famT — [place only, place then move])
    threerowFamily: () => { const F = st('threerow').figL || {}, N = F.fam || [], T = F.famT || [], W = 300, S = 96, CW = 150; let g = '';
      const pts = (x, y, n) => { const o = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) o.push([x + j * S / (n - 1), y + i * S / (n - 1)]); return o; };
      const ln = d => `<path d="${d}" stroke="#6a5a44" stroke-width="2" fill="none"/>`;
      const grid3 = (x, y, diag) => { let s = ''; for (let k = 0; k < 3; k++) s += ln(`M${x} ${y + k * S / 2}H${x + S}M${x + k * S / 2} ${y}V${y + S}`); if (diag) s += ln(`M${x} ${y}L${x + S} ${y + S}M${x + S} ${y}L${x} ${y + S}`); return s; };
      const st1 = (cx, cy, w) => `<circle cx="${cx}" cy="${cy}" r="9" fill="${w ? '#f7f2e6' : '#2b2a28'}" stroke="#2b2a28" stroke-width="1.6"/>`;
      [0, 1, 2, 3].forEach(k => { const x0 = (k % 2) * CW + (CW - S) / 2, y0 = 10 + Math.floor(k / 2) * 178;
        if (k === 0) { const c = S / 3; g += `<path d="M${x0 + c} ${y0}V${y0 + S}M${x0 + 2 * c} ${y0}V${y0 + S}M${x0} ${y0 + c}H${x0 + S}M${x0} ${y0 + 2 * c}H${x0 + S}" stroke="#2b2a28" stroke-width="3" stroke-linecap="round"/>`;
          const X = (i, j) => { const cx = x0 + j * c + c / 2, cy = y0 + i * c + c / 2; return `<path d="M${cx - 9} ${cy - 9}L${cx + 9} ${cy + 9}M${cx + 9} ${cy - 9}L${cx - 9} ${cy + 9}" stroke="#c0392b" stroke-width="3.4" stroke-linecap="round"/>`; }, O = (i, j) => `<circle cx="${x0 + j * c + c / 2}" cy="${y0 + i * c + c / 2}" r="10" fill="none" stroke="#2a5a8a" stroke-width="3.4"/>`;
          g += X(1, 1) + O(0, 1) + X(0, 0) + O(2, 2) + X(2, 0); }
        else if (k === 3) { g += grid3(x0, y0, 1); const h = S / 2; [[0, 0], [h, 0], [0, h], [h, h]].forEach(([a, b]) => { g += ln(`M${x0 + a} ${y0 + b + h}L${x0 + a + h} ${y0 + b}`); g += ln(`M${x0 + a} ${y0 + b}L${x0 + a + h} ${y0 + b + h}`); });
          pts(x0, y0, 3).forEach(([px, py]) => { g += `<circle cx="${px}" cy="${py}" r="3" fill="#6a5a44"/>`; }); [[h / 2, h / 2], [h * 1.5, h / 2], [h / 2, h * 1.5], [h * 1.5, h * 1.5]].forEach(([a, b]) => { g += `<circle cx="${x0 + a}" cy="${y0 + b}" r="3" fill="#6a5a44"/>`; });
          g += st1(x0, y0, 1) + st1(x0 + h * 1.5, y0 + h / 2, 0) + st1(x0 + S, y0 + h, 1) + st1(x0 + h / 2, y0 + h * 1.5, 0) + st1(x0 + h, y0 + S, 1) + st1(x0 + S, y0 + S, 0); }
        else { g += grid3(x0, y0, 1); const P = pts(x0, y0, 3); P.forEach(([px, py]) => { g += `<circle cx="${px}" cy="${py}" r="3" fill="#6a5a44"/>`; });
          const on = k === 1 ? [[0, 1], [2, 0], [4, 1], [5, 0], [6, 0], [8, 1]] : [[0, 1], [1, 0], [2, 1], [3, 0], [5, 1], [6, 0], [7, 1], [8, 0]]; on.forEach(([i, w]) => { g += st1(P[i][0], P[i][1], w); });
          if (k === 2) g += `<path d="M${P[4][0] - 30} ${P[4][1] + 30}l16 -16" stroke="#2f6a4a" stroke-width="2.4" marker-end="url(#trA)"/>`; }
        const [nm, ds] = N[k] || [], cx = (k % 2) * CW + CW / 2, ty = y0 + S + 24;
        g += `<text x="${cx}" y="${ty}" text-anchor="middle" font-size="13" font-weight="800" fill="#2b2a28">${esc(nm || '')}</text><text x="${cx}" y="${ty + 17}" text-anchor="middle" font-size="12" fill="#5a544a">${esc(ds || '')}</text>`;
        const tg = k === 0 ? T[0] : T[1], tc = k === 0 ? '#2a5a8a' : '#2f6a4a'; g += `<text x="${cx}" y="${ty + 34}" text-anchor="middle" font-size="12" font-weight="700" fill="${tc}">${esc(tg || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} 360" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="trA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6a4a"/></marker></defs>${g}</svg>`; },
    // why tic-tac-toe is a draw: three kinds of first move by symmetry, and a short forced line ending in a fork
    // (text: the story's figL.sym — [corner, edge, centre]; figL.symN; figL.line — three captions; figL.lineN — [draw, counts])
    threerowTree: () => { const F = st('threerow').figL || {}, SY = F.sym || [], LN = F.line || [], LNN = F.lineN || [], W = 300, c = 22, B = 3 * c; let g = '';
      const bd = (x, y) => `<rect x="${x}" y="${y}" width="${B}" height="${B}" fill="#fbf8f0"/><path d="M${x + c} ${y}V${y + B}M${x + 2 * c} ${y}V${y + B}M${x} ${y + c}H${x + B}M${x} ${y + 2 * c}H${x + B}" stroke="#2b2a28" stroke-width="2"/>`;
      const X = (x, y, q, col) => { const cx = x + (q % 3) * c + c / 2, cy = y + Math.floor(q / 3) * c + c / 2; return `<path d="M${cx - 6} ${cy - 6}L${cx + 6} ${cy + 6}M${cx + 6} ${cy - 6}L${cx - 6} ${cy + 6}" stroke="${col || '#c0392b'}" stroke-width="2.8" stroke-linecap="round"/>`; };
      const O = (x, y, q) => `<circle cx="${x + (q % 3) * c + c / 2}" cy="${y + Math.floor(q / 3) * c + c / 2}" r="6.5" fill="none" stroke="#2a5a8a" stroke-width="2.8"/>`;
      const hl = (x, y, q) => `<rect x="${x + (q % 3) * c + 1}" y="${y + Math.floor(q / 3) * c + 1}" width="${c - 2}" height="${c - 2}" fill="#f6d8a8"/>`;
      const xs = [18, 117, 216]; let y = 8;
      [[0, 2, 6, 8], [1, 3, 5, 7], [4]].forEach((qs, k) => { const x = xs[k]; g += bd(x, y); qs.forEach(q => { g += hl(x, y, q); }); g += `<path d="M${x + c} ${y}V${y + B}M${x + 2 * c} ${y}V${y + B}M${x} ${y + c}H${x + B}M${x} ${y + 2 * c}H${x + B}" stroke="#2b2a28" stroke-width="2"/>`; g += X(x, y, qs[0]);
        g += `<text x="${x + B / 2}" y="${y + B + 18}" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28">${esc(SY[k] || '')}</text>`; });
      y += B + 38; g += `<text x="150" y="${y}" text-anchor="middle" font-size="12" fill="#5a544a">${esc(F.symN || '')}</text>`;
      y += 14; g += `<path d="M10 ${y}H290" stroke="#d8cfb8" stroke-width="1.5"/>`; y += 12;
      const seq = [[['X', 4], ['O', 1]], [['X', 4], ['O', 1], ['X', 0], ['O', 8]], [['X', 4], ['O', 1], ['X', 0], ['O', 8], ['X', 6]]];
      seq.forEach((mv, k) => { const x = xs[k]; g += bd(x, y); if (k === 2) { g += `<path d="M${x + c / 2} ${y + 4}V${y + B - 4}M${x + B - 4} ${y + 4}L${x + 4} ${y + B - 4}" stroke="#f0a030" stroke-width="5" stroke-linecap="round" opacity=".55"/>`; }
        mv.forEach(([p, q], i) => { const last = i >= mv.length - (k === 0 ? 2 : k === 1 ? 2 : 1); g += p === 'X' ? X(x, y, q, last ? '#c0392b' : '#d89a90') : O(x, y, q); });
        g += `<text x="${x + B / 2}" y="${y + B + 16}" text-anchor="middle" font-size="12" font-weight="800" fill="#2b2a28">${k + 1}</text>`; });
      y += B + 22; LN.forEach((t, k) => { y += 18; g += `<text x="12" y="${y}" font-size="12" font-weight="800" fill="#2b2a28">${k + 1}</text><text x="158" y="${y}" text-anchor="middle" font-size="12" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(t || '')}</text>`; });
      y += 24; g += `<text x="150" y="${y}" text-anchor="middle" font-size="13" font-weight="800" fill="#2f6a4a">${esc(LNN[0] || '')}</text>`; y += 18; g += `<text x="150" y="${y}" text-anchor="middle" font-size="12" fill="#5a544a">${esc(LNN[1] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // MENACE (Michie, 1961), as a concept: one matchbox per position, bead colour = square, reward and punishment
    // (text: the story's figL.men — [box per position, colour = square, shake and play, win, draw, loss, result])
    threerowMenace: () => { const L = ((st('threerow').figL || {}).men) || [], W = 300, C = ['#c0392b', '#e67e22', '#d4ac0d', '#27ae60', '#16a085', '#2a7ab8', '#5a3e98', '#a0407a', '#6a5a44']; let g = '';
      // the box: a lid with a board position, an open tray with beads
      g += `<rect x="14" y="14" width="120" height="44" rx="4" fill="#d8b878" stroke="#8a6a3a" stroke-width="1.5"/><rect x="14" y="58" width="120" height="50" rx="4" fill="#efdcae" stroke="#8a6a3a" stroke-width="1.5"/>`;
      const bx = 52, by = 18, c = 12; for (let q = 0; q < 9; q++) g += `<rect x="${bx + (q % 3) * c}" y="${by + Math.floor(q / 3) * c}" width="${c}" height="${c}" fill="${[4, 1].includes(q) ? '#fbf8f0' : C[q]}" stroke="#5a4632" stroke-width=".8"/>`;
      g += `<path d="M${bx + c + 3} ${by + c + 3}l6 6m0 -6l-6 6" stroke="#c0392b" stroke-width="2"/><circle cx="${bx + c * 1.5}" cy="${by + c / 2}" r="3.6" fill="none" stroke="#2a5a8a" stroke-width="1.8"/>`;
      [[0, 26, 70], [2, 44, 80], [3, 62, 72], [5, 80, 84], [6, 98, 74], [7, 116, 86], [8, 34, 92], [0, 56, 96], [6, 76, 98], [2, 102, 96], [0, 120, 70]].forEach(([q, x, y]) => { g += `<circle cx="${x}" cy="${y}" r="5" fill="${C[q]}" stroke="#fff" stroke-width="1"/>`; });
      g += `<path d="M140 60h22" stroke="#8a8478" stroke-width="2" marker-end="url(#mnA)"/>`;
      const gx = 172, gc = 34; for (let q = 0; q < 9; q++) g += `<rect x="${gx + (q % 3) * gc}" y="${14 + Math.floor(q / 3) * gc}" width="${gc}" height="${gc}" fill="${C[q]}" opacity="${[4, 1].includes(q) ? .15 : .85}" stroke="#fff" stroke-width="2"/>`;
      g += `<path d="M${gx + gc + 8} ${14 + gc + 8}l18 18m0 -18l-18 18" stroke="#fff" stroke-width="3.4"/><circle cx="${gx + gc * 1.5}" cy="${14 + gc / 2}" r="10" fill="none" stroke="#fff" stroke-width="3.4"/>`;
      let y = 132; [0, 1, 2].forEach(k => { y += 20; g += `<text x="14" y="${y}" font-size="12" fill="#2b2a28">${esc(L[k] || '')}</text>`; });
      y += 14; const R = [['#2f6a4a', '+3', 3], ['#8a6a1a', '+1', 1], ['#a03030', '−', 0]];
      R.forEach(([col, sg, n], k) => { y += 34; g += `<rect x="10" y="${y - 22}" width="280" height="30" rx="6" fill="${col}" opacity=".1"/><text x="20" y="${y - 2}" font-size="15" font-weight="800" fill="${col}">${sg}</text>`;
        if (n) for (let i = 0; i < n; i++) g += `<circle cx="${50 + i * 13}" cy="${y - 7}" r="5" fill="#2a7ab8" stroke="#fff"/>`; else g += `<circle cx="50" cy="${y - 7}" r="5" fill="#2a7ab8" opacity=".35"/><path d="M43 ${y - 14}l14 14" stroke="#a03030" stroke-width="2"/>`;
        g += `<text x="${n === 3 ? 96 : 74}" y="${y - 2}" font-size="12" fill="#2b2a28">${esc(L[3 + k] || '')}</text>`; });
      y += 30; g += `<text x="150" y="${y}" text-anchor="middle" font-size="13" font-weight="800" fill="#2f6a4a">${esc(L[6] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 12}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="mnA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a8478"/></marker></defs>${g}</svg>`; },
    // a Japanese go board from above (slightly longer than wide) and from the side (gardenia legs, the hollow beneath)
    // (text: the story's figL.board — [across, length, line spacing, legs, hollow, from above, from the side])
    gocraftBoard: () => { const L = ((st('gocraft').figL || {}).board) || [], W = 300, bw = 168, bh = bw * 45.5 / 42.4, x0 = (W - bw) / 2, y0 = 26; let g = '';
      g += `<text x="${W / 2}" y="14" text-anchor="middle" font-size="12" font-weight="700" fill="#5a544a">${esc(L[5] || '')}</text>`;
      g += `<rect x="${x0}" y="${y0}" width="${bw}" height="${bh}" rx="3" fill="#e8c878" stroke="#a8803a" stroke-width="1.5"/>`;
      const m = 10, sx = (bw - 2 * m) / 18, sy = (bh - 2 * m) / 18;
      for (let i = 0; i < 19; i++) g += `<path d="M${x0 + m} ${y0 + m + i * sy}H${x0 + bw - m}M${x0 + m + i * sx} ${y0 + m}V${y0 + bh - m}" stroke="#5a4020" stroke-width=".7"/>`;
      [3, 9, 15].forEach(i => [3, 9, 15].forEach(j => { g += `<circle cx="${x0 + m + i * sx}" cy="${y0 + m + j * sy}" r="1.8" fill="#3a2a10"/>`; }));
      g += `<circle cx="${x0 + m + 9 * sx}" cy="${y0 + m + 15 * sy}" r="${sx * .46}" fill="#1d1d1f"/><circle cx="${x0 + m + 10 * sx}" cy="${y0 + m + 15 * sy}" r="${sx * .45}" fill="#f7f4ec" stroke="#888" stroke-width=".5"/>`;
      const by = y0 + bh; g += `<path d="M${x0} ${by + 12}H${x0 + bw}M${x0} ${by + 7}v10M${x0 + bw} ${by + 7}v10" stroke="#2a5a8a" stroke-width="1.5"/><text x="${W / 2}" y="${by + 28}" text-anchor="middle" font-size="12" fill="#2a5a8a">${esc(L[0] || '')}</text>`;
      g += `<path d="M${x0 + bw + 10} ${y0}V${by}M${x0 + bw + 5} ${y0}h10M${x0 + bw + 5} ${by}h10" stroke="#a03030" stroke-width="1.5"/>`;
      g += `<text x="${W / 2}" y="${by + 46}" text-anchor="middle" font-size="12" fill="#a03030">${esc(L[1] || '')}</text>`;
      g += `<text x="${W / 2}" y="${by + 64}" text-anchor="middle" font-size="12" fill="#2b2a28">${esc(L[2] || '')}</text>`;
      let y = by + 84; g += `<path d="M10 ${y}H290" stroke="#d8cfb8" stroke-width="1.5"/>`; y += 18;
      g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#5a544a">${esc(L[6] || '')}</text>`; y += 12;
      const sx0 = 50, sw = 200, th = 46, ty = y; g += `<rect x="${sx0}" y="${ty}" width="${sw}" height="${th}" rx="2" fill="#e8c878" stroke="#a8803a" stroke-width="1.5"/>`;
      g += `<rect x="${sx0 + sw / 2 - 26}" y="${ty + th - 14}" width="52" height="14" fill="#c8a860" stroke="#8a6a2a" stroke-dasharray="3 2"/>`;
      const leg = lx => { const ly = ty + th; return `<path d="M${lx - 12} ${ly}h24l-3 6q7 9 0 18l3 6h-24l3 -6q-7 -9 0 -18z" fill="#d8b468" stroke="#8a6a2a" stroke-width="1.2"/><path d="M${lx - 6} ${ly + 8}v14M${lx} ${ly + 7}v16M${lx + 6} ${ly + 8}v14" stroke="#8a6a2a" stroke-width=".8"/>`; };
      g += leg(sx0 + 24) + leg(sx0 + sw - 24);
      y = ty + th + 30 + 20; g += `<path d="M${sx0 + 24} ${ty + th + 31}V${y - 12}" stroke="#2f6a4a" stroke-width="1.2"/><text x="14" y="${y}" font-size="12" fill="#2f6a4a">${esc(L[3] || '')}</text>`;
      y += 20; g += `<path d="M${sx0 + sw / 2} ${ty + th - 4}V${y - 12}" stroke="#8a5a10" stroke-width="1.2" stroke-dasharray="2 2"/><text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" fill="#8a5a10">${esc(L[4] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // three kinds of go stone (clamshell white with stripes, nachiguro black, yunzi), and three thicknesses in side view
    // (text: the story's figL.stones — [name, what] × 3; figL.thick — three sizes; figL.stN)
    gocraftStones: () => { const F = st('gocraft').figL || {}, S = F.stones || [], T = F.thick || [], W = 300; let g = '<defs><radialGradient id="gcW" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e4ded0"/></radialGradient><radialGradient id="gcB" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#5a5a5e"/><stop offset="1" stop-color="#111114"/></radialGradient><radialGradient id="gcY" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#3c5a48"/><stop offset="1" stop-color="#141a16"/></radialGradient></defs>';
      const cx = [50, 150, 250], r = 34, cy = 46;
      g += `<circle cx="${cx[0]}" cy="${cy}" r="${r}" fill="url(#gcW)" stroke="#b8b0a0"/>`; for (let k = -4; k <= 4; k++) { const yy = cy + k * 7, h = Math.sqrt(Math.max(0, r * r - (k * 7) ** 2)) - 3; g += `<path d="M${cx[0] - h} ${yy}Q${cx[0]} ${yy - 3} ${cx[0] + h} ${yy}" stroke="#d8d0bc" stroke-width="1" fill="none"/>`; }
      g += `<circle cx="${cx[1]}" cy="${cy}" r="${r + 1}" fill="url(#gcB)"/>`;
      g += `<circle cx="${cx[2] - 12}" cy="${cy}" r="${r - 6}" fill="#f2efe6" stroke="#c8c0b0"/><circle cx="${cx[2] + 14}" cy="${cy + 4}" r="${r - 6}" fill="url(#gcY)"/><path d="M${cx[2] + 34} ${cy - 8}a28 28 0 0 1 -4 30" stroke="#6ab08a" stroke-width="2.5" fill="none" opacity=".8"/>`;
      S.forEach(([nm, ds], k) => { g += `<text x="${cx[k]}" y="${cy + r + 22}" text-anchor="middle" font-size="13" font-weight="800" fill="#2b2a28">${esc(nm || '')}</text><text x="${cx[k]}" y="${cy + r + 39}" text-anchor="middle" font-size="12" fill="#5a544a">${esc(ds || '')}</text>`; });
      let y = cy + r + 56; g += `<path d="M10 ${y}H290" stroke="#d8cfb8" stroke-width="1.5"/>`;
      const mm = 5.2, wd = 22 * mm / 2.2; y += 14;
      [7.0, 9.2, 10.1].forEach((t, k) => { const h = t * mm / 1.4, x = cx[k], top = y + 30 - h / 2; g += `<path d="M${x - wd / 2} ${y + 30}Q${x} ${y + 30 - h} ${x + wd / 2} ${y + 30}Q${x} ${y + 30 + h} ${x - wd / 2} ${y + 30}z" fill="${k === 1 ? '#1d1d1f' : '#f2efe6'}" stroke="#8a8478"/>`;
        g += `<text x="${x}" y="${y + 76}" text-anchor="middle" font-size="12" fill="#2b2a28">${esc(T[k] || '')}</text>`; });
      y += 102; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#2f6a4a">${esc(F.stN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a schematic map (not to scale) of where go materials come from: Hyūga, Kumano, Yunnan, Baja California
    // (text: the story's figL.map — [place, what] × 4; figL.sea)
    gocraftMap: () => { const F = st('gocraft').figL || {}, M = F.map || [], W = 300; let g = `<rect x="0" y="0" width="${W}" height="150" rx="8" fill="#dfeaf2"/>`;
      g += `<path d="M0 20Q40 10 80 26Q100 40 96 62Q104 84 90 104Q70 124 40 128Q18 132 0 126z" fill="#e8dcc0" stroke="#b8a888"/>`;
      g += `<path d="M118 38q14 -8 22 0q6 8 -2 16q8 10 4 22q-6 10 -16 8q-4 10 -12 8q-6 -4 -2 -12q-8 -4 -2 -12q10 -4 6 -14q-4 -8 2 -16z" fill="#e8dcc0" stroke="#b8a888"/>`;
      g += `<path d="M300 22Q268 26 258 44Q254 62 264 80Q276 96 300 100z" fill="#e8dcc0" stroke="#b8a888"/><path d="M262 40q-6 18 -2 34q4 10 8 4q-2 -16 0 -34z" fill="#e8dcc0" stroke="#b8a888"/>`;
      g += `<text x="200" y="128" text-anchor="middle" font-size="12" font-style="italic" fill="#5a7a92">${esc(F.sea || '')}</text>`;
      const P = [[124, 92], [138, 72], [56, 100], [264, 62]], C = ['#2a5a8a', '#1d1d1f', '#2f6a4a', '#a0602a'];
      g += `<path d="M262 62Q200 30 140 80" stroke="#a0602a" stroke-width="1.6" fill="none" stroke-dasharray="4 3"/>`;
      P.forEach(([x, y], k) => { g += `<circle cx="${x}" cy="${y}" r="9" fill="${C[k]}" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${k + 1}</text>`; });
      let y = 158; M.forEach(([pl, wh], k) => { y += 36; g += `<circle cx="18" cy="${y - 10}" r="9" fill="${C[k]}"/><text x="18" y="${y - 6}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${k + 1}</text><text x="34" y="${y - 12}" font-size="13" font-weight="800" fill="#2b2a28">${esc(pl || '')}</text><text x="34" y="${y + 4}" font-size="12" fill="#5a544a">${esc(wh || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${y + 12}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // who gave what to whom: solid arrows for recorded gifts, dashed for legends or inferences
    // (text: the story's figL.map — [from → to, what] × 6; figL.leg — [recorded, legend or inference])
    giftsMap: () => { const F = st('gifts').figL || {}, M = F.map || [], L = F.leg || [], W = 300, REC = [0, 1, 0, 1, 0, 1], C = ['#8a5a2a', '#2a5a8a', '#8a5a2a', '#6a3a5a', '#b0701a', '#2f6a4a']; let g = '', y = 6;
      g += `<path d="M12 ${y + 10}H40" stroke="#2b2a28" stroke-width="2.4" marker-end="url(#gfA)"/><text x="48" y="${y + 14}" font-size="12" fill="#2b2a28">${esc(L[0] || '')}</text>`;
      y += 20; g += `<path d="M12 ${y + 10}H40" stroke="#8a8478" stroke-width="2.4" stroke-dasharray="4 3" marker-end="url(#gfB)"/><text x="48" y="${y + 14}" font-size="12" fill="#2b2a28">${esc(L[1] || '')}</text>`;
      y += 30; g += `<path d="M10 ${y}H290" stroke="#d8cfb8" stroke-width="1.5"/>`; y += 6;
      M.forEach(([ft, wh], k) => { const r = REC[k], yy = y + k * 50;
        g += `<rect x="6" y="${yy}" width="288" height="44" rx="8" fill="${C[k]}" opacity=".08"/><rect x="6" y="${yy}" width="5" height="44" rx="2" fill="${C[k]}"/>`;
        g += `<path d="M18 ${yy + 30}H42" stroke="${r ? '#2b2a28' : '#8a8478'}" stroke-width="2.4"${r ? '' : ' stroke-dasharray="4 3"'} marker-end="url(#${r ? 'gfA' : 'gfB'})"/>`;
        g += `<text x="52" y="${yy + 18}" font-size="13" font-weight="800" fill="${C[k]}">${esc(ft || '')}</text><text x="52" y="${yy + 35}" font-size="12" fill="#2b2a28">${esc(wh || '')}</text>`; });
      y += M.length * 50;
      return `<svg viewBox="0 0 ${W} ${y + 4}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="gfA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2b2a28"/></marker><marker id="gfB" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a8478"/></marker></defs>${g}</svg>`; },
    // a three-game box: chess/draughts on the outer front, tables inside, morris on the outer back
    // (text: the story's figL.box — [where, games] × 3; figL.boxN)
    giftsBox: () => { const F = st('gifts').figL || {}, B = F.box || [], W = 300, PW = 112, PH = 112, px = 10; let g = '';
      B.forEach(([wh, gm], k) => { const y0 = 8 + k * (PH + 22);
        g += `<rect x="${px - 4}" y="${y0 - 4}" width="${PW + 8}" height="${PH + 8}" rx="6" fill="#4a2e18"/>`;
        if (k === 0) { const c = PH / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g += `<rect x="${px + j * c}" y="${y0 + i * c}" width="${c}" height="${c}" fill="${(i + j) % 2 ? '#2a1a10' : '#efe2c4'}"/>`; }
        else if (k === 1) { const hw = PW / 2; g += `<rect x="${px}" y="${y0}" width="${PW}" height="${PH}" fill="#c8a870"/><path d="M${px + hw} ${y0}V${y0 + PH}" stroke="#4a2e18" stroke-width="3"/>`;
          for (let h = 0; h < 2; h++) for (let i = 0; i < 6; i++) { const x = px + h * hw + 3 + i * (hw - 6) / 6, w = (hw - 6) / 6, col = i % 2 ? '#2a1a10' : '#efe2c4'; g += `<path d="M${x} ${y0 + 2}L${x + w / 2} ${y0 + PH * .42}L${x + w} ${y0 + 2}z" fill="${col}"/><path d="M${x} ${y0 + PH - 2}L${x + w / 2} ${y0 + PH * .58}L${x + w} ${y0 + PH - 2}z" fill="${i % 2 ? '#efe2c4' : '#2a1a10'}"/>`; }
          g += `<circle cx="${px + 22}" cy="${y0 + PH / 2}" r="5" fill="#fff" stroke="#333"/><circle cx="${px + 34}" cy="${y0 + PH / 2}" r="5" fill="#222"/><rect x="${px + hw + 14}" y="${y0 + PH / 2 - 6}" width="11" height="11" rx="2" fill="#fff" stroke="#333"/><circle cx="${px + hw + 19.5}" cy="${y0 + PH / 2 - .5}" r="1.4" fill="#333"/>`; }
        else { g += `<rect x="${px}" y="${y0}" width="${PW}" height="${PH}" fill="#d8bc84"/>`; [0, 1, 2].forEach(q => { const m = 8 + q * 18; g += `<rect x="${px + m}" y="${y0 + m}" width="${PW - 2 * m}" height="${PH - 2 * m}" fill="none" stroke="#2a1a10" stroke-width="2.4"/>`; });
          g += `<path d="M${px + PW / 2} ${y0 + 8}V${y0 + 44}M${px + PW / 2} ${y0 + PH - 8}V${y0 + PH - 44}M${px + 8} ${y0 + PH / 2}H${px + 44}M${px + PW - 8} ${y0 + PH / 2}H${px + PW - 44}" stroke="#2a1a10" stroke-width="2.4"/>`; }
        g += `<text x="${px + PW + 18}" y="${y0 + PH / 2 - 6}" font-size="12" fill="#5a544a">${esc(wh || '')}</text><text x="${px + PW + 18}" y="${y0 + PH / 2 + 13}" font-size="13" font-weight="800" fill="#2b2a28">${esc(gm || '')}</text>`; });
      const y = 8 + 3 * (PH + 22) + 6; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#6a4a24">${esc(F.boxN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // costly materials and where they were used (swatches)
    // (text: the story's figL.mat — [material, where used] × 6 for ivory, ebony, rock crystal, amber, silver, lacquer)
    giftsMaterials: () => { const M = ((st('gifts').figL || {}).mat) || [], W = 300; let g = '<defs><linearGradient id="gmS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f6"/><stop offset=".5" stop-color="#a8aab0"/><stop offset="1" stop-color="#e0e2e6"/></linearGradient><radialGradient id="gmA" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#b8560e"/></radialGradient><linearGradient id="gmC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c8dcea"/></linearGradient></defs>';
      const sw = [k => `<rect x="12" y="${k}" width="44" height="40" rx="6" fill="#f2e8d2" stroke="#c8b890"/><path d="M18 ${k + 10}q12 4 32 0M18 ${k + 22}q14 4 32 0" stroke="#e0d2b0" fill="none"/>`,
        k => `<rect x="12" y="${k}" width="44" height="40" rx="6" fill="#1e1612"/><path d="M16 ${k + 12}q14 -4 36 2M16 ${k + 28}q16 -3 36 1" stroke="#3a2a20" fill="none"/>`,
        k => `<path d="M34 ${k}L54 ${k + 12}L50 ${k + 36}L34 ${k + 40}L18 ${k + 36}L14 ${k + 12}z" fill="url(#gmC)" stroke="#8aa8c0"/><path d="M34 ${k}L34 ${k + 40}M14 ${k + 12}L54 ${k + 12}" stroke="#a8c0d4" stroke-width=".8"/>`,
        k => `<rect x="12" y="${k}" width="44" height="40" rx="6" fill="url(#gmA)"/>`,
        k => `<rect x="12" y="${k}" width="44" height="40" rx="6" fill="url(#gmS)" stroke="#8a8c92"/>`,
        k => `<rect x="12" y="${k}" width="44" height="40" rx="6" fill="#1a0e0c"/><path d="M18 ${k + 30}q8 -14 16 -6q8 8 16 -10" stroke="#d8b040" stroke-width="2" fill="none"/><rect x="12" y="${k}" width="44" height="6" rx="3" fill="#8a1a14"/>`];
      let y = 6; M.forEach(([nm, wh], k) => { g += (sw[k] || sw[0])(y) + `<text x="70" y="${y + 17}" font-size="13" font-weight="800" fill="#2b2a28">${esc(nm || '')}</text><text x="70" y="${y + 34}" font-size="12" fill="#5a544a">${esc(wh || '')}</text>`; y += 50; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a shogi piece: front (original) and back (promoted, red), the wedge seen from the side, and two pieces facing each other
    // (text: the story's figL.shape — [front, back, thick bottom thin top, side view, your piece, opponent's piece, the tip points at the opponent])
    komaShape: () => { const L = ((st('koma').figL || {}).shape) || [], W = 300; let g = '';
      const koma = (cx, by, w, h, rot, inner) => { const t = by - h, sh = h * .3; return `<g transform="rotate(${rot} ${cx} ${by - h / 2})"><path d="M${cx} ${t}L${cx + w * .4} ${t + sh}L${cx + w / 2} ${by}H${cx - w / 2}L${cx - w * .4} ${t + sh}z" fill="#e8c88a" stroke="#8a6a3a" stroke-width="1.6"/>${inner || ''}</g>`; };
      const ch = (cx, y, c, col, fs) => `<text x="${cx}" y="${y}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${col}" style="font-family:serif">${c}</text>`;
      g += koma(78, 120, 76, 96, 0, ch(78, 72, '歩', '#1d1d1f', 26) + ch(78, 104, '兵', '#1d1d1f', 26));
      g += koma(222, 120, 76, 96, 0, ch(222, 96, 'と', '#c0392b', 40));
      g += `<text x="78" y="142" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28">${esc(L[0] || '')}</text><text x="222" y="142" text-anchor="middle" font-size="12" font-weight="700" fill="#c0392b">${esc(L[1] || '')}</text>`;
      let y = 160; g += `<path d="M10 ${y}H290" stroke="#d8cfb8" stroke-width="1.5"/>`; y += 18;
      g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#5a544a">${esc(L[3] || '')}</text>`; y += 12;
      g += `<path d="M50 ${y + 86}L64 ${y + 86}L61 ${y}L56 ${y}z" fill="#e8c88a" stroke="#8a6a3a" stroke-width="1.6"/><path d="M74 ${y + 86}V${y}" stroke="#8a8478" stroke-width="1"/>`;
      g += `<text x="84" y="${y + 20}" font-size="12" fill="#2b2a28">${esc(L[2] || '')}</text>`;
      y += 104; g += `<path d="M10 ${y}H290" stroke="#d8cfb8" stroke-width="1.5"/>`; y += 10;
      g += `<rect x="40" y="${y}" width="220" height="150" fill="#e9c979" stroke="#a8803a"/>`; for (let i = 1; i < 3; i++) g += `<path d="M40 ${y + i * 50}H260" stroke="#5a4020" stroke-width=".8"/>`; for (let j = 1; j < 4; j++) g += `<path d="M${40 + j * 55} ${y}V${y + 150}" stroke="#5a4020" stroke-width=".8"/>`;
      g += koma(122, y + 140, 40, 46, 0, ch(122, y + 126, '歩', '#1d1d1f', 20)) + koma(178, y + 58, 40, 46, 180, ch(178, y + 44, '歩', '#1d1d1f', 20));
      g += `<path d="M122 ${y + 88}V${y + 64}" stroke="#2f6a4a" stroke-width="2" marker-end="url(#kmA)"/><path d="M178 ${y + 62}V${y + 86}" stroke="#a03030" stroke-width="2" marker-end="url(#kmB)"/>`;
      y += 168; g += `<text x="122" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#2f6a4a">${esc(L[4] || '')}</text><text x="214" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#a03030">${esc(L[5] || '')}</text>`;
      y += 20; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" fill="#2b2a28">${esc(L[6] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="kmA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6a4a"/></marker><marker id="kmB" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#a03030"/></marker></defs>${g}</svg>`; },
    // the four ways of applying the characters, as cross-sections through a stroke (wood, carving, lacquer)
    // (text: the story's figL.grades — [name, what] × 4; figL.gradeN)
    komaGrades: () => { const F = st('koma').figL || {}, G = F.grades || [], W = 300, x0 = 12, bw = 110, top = 22; let g = '';
      G.forEach(([nm, ds], k) => { const y0 = 8 + k * 74, s = y0 + top;
        g += `<rect x="${x0}" y="${s}" width="${bw}" height="36" fill="#e8c88a"/><path d="M${x0} ${s + 12}h${bw}M${x0} ${s + 24}h${bw}" stroke="#d6b070" stroke-width=".8"/>`;
        const gx = x0 + bw / 2 - 16, gw = 32, gd = 12;
        if (k === 0) g += `<rect x="${gx}" y="${s - 3}" width="${gw}" height="3" rx="1" fill="#1d1d1f"/>`;
        else { g += `<path d="M${gx} ${s}L${gx + 4} ${s + gd}H${gx + gw - 4}L${gx + gw} ${s}z" fill="#f4ead2"/>`;
          if (k === 1) g += `<path d="M${gx + 3} ${s + gd - 4}L${gx + 4} ${s + gd}H${gx + gw - 4}L${gx + gw - 3} ${s + gd - 4}z" fill="#1d1d1f"/>`;
          if (k >= 2) g += `<path d="M${gx} ${s}L${gx + 4} ${s + gd}H${gx + gw - 4}L${gx + gw} ${s}z" fill="#1d1d1f"/>`;
          if (k === 3) g += `<path d="M${gx - 1} ${s}Q${gx + gw / 2} ${s - 12} ${gx + gw + 1} ${s}z" fill="#1d1d1f"/>`; }
        g += `<path d="M${x0} ${s}H${x0 + bw}" stroke="#8a6a3a" stroke-width="1" opacity=".5"/>`;
        g += `<text x="${x0 + bw + 14}" y="${y0 + 28}" font-size="13" font-weight="800" fill="#2b2a28">${esc(nm || '')}</text><text x="${x0 + bw + 14}" y="${y0 + 46}" font-size="12" fill="#5a544a">${esc(ds || '')}</text>`; });
      const y = 8 + 4 * 74 + 6; g += `<path d="M${W - 14} 20V${y - 26}" stroke="#8a5a10" stroke-width="2" marker-end="url(#kmC)"/><text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#8a5a10">${esc(F.gradeN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="kmC" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a5a10"/></marker></defs>${g}</svg>`; },
    // piece sizes by rank, from king (largest) to pawn (smallest) — relative and approximate
    // (text: the story's figL.sizes — 8 piece names; figL.sizeN)
    komaSizes: () => { const F = st('koma').figL || {}, N = F.sizes || [], W = 300, S = [1, .96, .96, .93, .93, .9, .87, .83], K = ['玉将', '飛車', '角行', '金将', '銀将', '桂馬', '香車', '歩兵']; let g = '';
      S.forEach((s, k) => { const col = k % 4, row = Math.floor(k / 4), cx = 38 + col * 75, by = 98 + row * 140, w = 52 * s, h = 64 * s, t = by - h, sh = h * .28;
        g += `<path d="M${cx} ${t}L${cx + w * .4} ${t + sh}L${cx + w / 2} ${by}H${cx - w / 2}L${cx - w * .4} ${t + sh}z" fill="#e8c88a" stroke="#8a6a3a" stroke-width="1.4"/>`;
        g += `<text x="${cx}" y="${by - h * .52}" text-anchor="middle" font-size="${15 * s}" font-weight="800" fill="#1d1d1f" style="font-family:serif">${K[k][0]}</text><text x="${cx}" y="${by - h * .18}" text-anchor="middle" font-size="${15 * s}" font-weight="800" fill="#1d1d1f" style="font-family:serif">${K[k][1]}</text>`;
        g += `<path d="M${cx - 30} ${by + .5}H${cx + 30}" stroke="#b8a888" stroke-width="1"/><text x="${cx}" y="${by + 20}" text-anchor="middle" font-size="12" fill="#2b2a28">${esc(N[k] || '')}</text>`; });
      const y = 98 + 140 + 48; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#5a544a">${esc(F.sizeN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a mechanical chess clock: two dials, two linked buttons, and the flag on the running dial
    // (text: the story's figL.twin — [White's clock, Black's clock, flag, the buttons, the flag rule])
    clockTwin: () => { const L = ((st('clock').figL || {}).twin) || [], W = 300; let g = '';
      g += `<rect x="54" y="66" width="192" height="104" rx="12" fill="#6a4a2a" stroke="#3a2a14" stroke-width="2"/>`;
      g += `<rect x="78" y="44" width="40" height="22" rx="4" fill="#c8a870" stroke="#3a2a14" stroke-width="1.5"/><rect x="182" y="54" width="40" height="12" rx="3" fill="#c8a870" stroke="#3a2a14" stroke-width="1.5"/><path d="M118 56L182 60" stroke="#3a2a14" stroke-width="2" stroke-dasharray="3 3"/>`;
      const dial = (cx, cy, mh) => { let d = `<circle cx="${cx}" cy="${cy}" r="38" fill="#fbf8f0" stroke="#3a2a14" stroke-width="2"/>`; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; d += `<path d="M${cx + 31 * Math.sin(a)} ${cy - 31 * Math.cos(a)}L${cx + 35 * Math.sin(a)} ${cy - 35 * Math.cos(a)}" stroke="#3a2a14" stroke-width="${i % 3 ? 1 : 2}"/>`; }
        const a = mh * Math.PI / 30; d += `<path d="M${cx} ${cy}L${cx + 28 * Math.sin(a)} ${cy - 28 * Math.cos(a)}" stroke="#1d1d1f" stroke-width="2"/><path d="M${cx} ${cy}L${cx + 16 * Math.sin(5.2)} ${cy - 16 * Math.cos(5.2)}" stroke="#1d1d1f" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="2.5" fill="#1d1d1f"/>`; return d; };
      g += dial(98, 118, 20) + dial(202, 118, 56);
      g += `<path d="M197 84l6 -10l6 10z" fill="#c0392b" transform="rotate(-25 203 82)"/>`;
      g += `<text x="98" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28">${esc(L[0] || '')}</text><text x="202" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28">${esc(L[1] || '')}</text>`;
      g += `<path d="M230 76Q260 62 262 34" stroke="#c0392b" stroke-width="1.5" fill="none"/><text x="262" y="28" text-anchor="middle" font-size="12" font-weight="700" fill="#c0392b">${esc(L[2] || '')}</text>`;
      const wrap = t => { t = String(t || ''); if (t.length <= 34) return [t]; const m = t.length / 2, pick = re => { let b = -1; for (let i = 1; i < t.length - 1; i++) if (re.test(t[i]) && (b < 0 || Math.abs(i - m) < Math.abs(b - m))) b = i; return b; }; let best = pick(/[;；:：、,，،]/); if (best < 0) best = pick(/ /); return best < 0 ? [t] : [t.slice(0, best + 1).trim(), t.slice(best + 1).trim()]; };
      let y = 214; wrap(L[3]).forEach((ln, i) => { g += `<text x="28" y="${y + i * 16}" font-size="12" fill="#2b2a28">${esc(ln)}</text>`; }); g += `<circle cx="16" cy="${y - 4}" r="6" fill="#2f6a4a"/>`; y += wrap(L[3]).length * 16 + 10;
      g += `<path d="M10 ${y - 9}l6 -10l6 10z" fill="#c0392b"/>`; wrap(L[4]).forEach((ln, i) => { g += `<text x="28" y="${y + i * 16}" font-size="12" fill="#2b2a28">${esc(ln)}</text>`; }); y += (wrap(L[4]).length - 1) * 16;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="ckA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6a4a"/></marker></defs>${g}</svg>`; },
    // byo-yomi as a concept: the main time, then 30 seconds a move, counted aloud
    // (text: the story's figL.byo — [main time, byo-yomi, the count, move in time, count runs out])
    clockByoyomi: () => { const L = ((st('clock').figL || {}).byo) || [], W = 300; let g = '';
      g += `<rect x="12" y="30" width="150" height="26" rx="5" fill="#2a5a8a"/><text x="87" y="22" text-anchor="middle" font-size="12" font-weight="700" fill="#2a5a8a">${esc(L[0] || '')}</text>`;
      for (let i = 0; i < 4; i++) g += `<rect x="${170 + i * 30}" y="30" width="26" height="26" rx="4" fill="${i ? '#f0c060' : '#e08a20'}"/>`;
      g += `<text x="150" y="76" text-anchor="middle" font-size="12" font-weight="700" fill="#b0601a">${esc(L[1] || '')}</text>`;
      const cx = 72, cy = 130, R = 38; g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#fbf8f0" stroke="#b0601a" stroke-width="3"/>`;
      g += `<path d="M${cx} ${cy}L${cx} ${cy - R}A${R} ${R} 0 1 1 ${cx - R * Math.sin(Math.PI / 3)} ${cy - R * Math.cos(Math.PI / 3)}z" fill="#f0c060" opacity=".7"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="16" font-weight="800" fill="#2b2a28">30</text>`;
      g += `<path d="M128 104h150a8 8 0 0 1 8 8v28a8 8 0 0 1 -8 8h-142l-12 10l2 -10a8 8 0 0 1 -6 -8v-28a8 8 0 0 1 8 -8z" fill="#fff6e0" stroke="#b0601a"/>`;
      const q = String(L[2] || ''); let sp = -1; if (q.length > 14 && !/[\u0600-\u06FF]/.test(q)) { const m = q.length / 2; for (let i = 1; i < q.length - 1; i++) if (/[ 、,،]/.test(q[i]) && (sp < 0 || Math.abs(i - m) < Math.abs(sp - m))) sp = i; }
      if (sp > 0) g += `<text x="207" y="122" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(q.slice(0, sp + 1).trim())}</text><text x="207" y="140" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(q.slice(sp + 1).trim())}</text>`;
      else g += `<text x="207" y="131" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(q)}</text>`;
      let y = 196; g += `<path d="M12 ${y - 6}h22" stroke="#2f6a4a" stroke-width="3" marker-end="url(#ckB)"/><text x="44" y="${y}" font-size="12" fill="#2b2a28">${esc(L[3] || '')}</text>`;
      y += 26; g += `<path d="M14 ${y - 12}l14 12M28 ${y - 12}l-14 12" stroke="#a03030" stroke-width="3"/><text x="44" y="${y}" font-size="12" fill="#2b2a28">${esc(L[4] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="ckB" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6a4a"/></marker></defs>${g}</svg>`; },
    // the timing tools in order: sandglass, twin clock, flag, digital clock, increment
    // (text: the story's figL.tl — [year, tool] × 5)
    clockTimeline: () => { const T = ((st('clock').figL || {}).tl) || [], W = 300, RH = 64; let g = `<path d="M40 30V${30 + RH * 4}" stroke="#d8cfb8" stroke-width="4"/>`;
      const icon = (k, cx, cy) => [
        `<path d="M${cx - 12} ${cy - 18}h24M${cx - 12} ${cy + 18}h24" stroke="#6a4a2a" stroke-width="3"/><path d="M${cx - 9} ${cy - 16}Q${cx - 9} ${cy - 2} ${cx} ${cy}Q${cx + 9} ${cy - 2} ${cx + 9} ${cy - 16}zM${cx - 9} ${cy + 16}Q${cx - 9} ${cy + 2} ${cx} ${cy}Q${cx + 9} ${cy + 2} ${cx + 9} ${cy + 16}z" fill="#efe4c8" stroke="#6a4a2a" stroke-width="1.5"/><path d="M${cx - 7} ${cy + 15}Q${cx} ${cy + 6} ${cx + 7} ${cy + 15}z" fill="#c8a060"/>`,
        `<rect x="${cx - 22}" y="${cy - 12}" width="44" height="26" rx="5" fill="#6a4a2a"/><circle cx="${cx - 10}" cy="${cy + 1}" r="9" fill="#fbf8f0"/><circle cx="${cx + 10}" cy="${cy + 1}" r="9" fill="#fbf8f0"/><rect x="${cx - 15}" y="${cy - 18}" width="10" height="6" fill="#c8a870"/><rect x="${cx + 5}" y="${cy - 15}" width="10" height="3" fill="#c8a870"/>`,
        `<circle cx="${cx}" cy="${cy + 2}" r="15" fill="#fbf8f0" stroke="#3a2a14" stroke-width="2"/><path d="M${cx} ${cy + 2}V${cy - 10}" stroke="#1d1d1f" stroke-width="2"/><path d="M${cx - 2} ${cy - 14}l5 -9l5 9z" fill="#c0392b"/>`,
        `<rect x="${cx - 22}" y="${cy - 12}" width="44" height="26" rx="5" fill="#2b2a28"/><rect x="${cx - 18}" y="${cy - 6}" width="17" height="12" rx="2" fill="#7ae07a"/><rect x="${cx + 1}" y="${cy - 6}" width="17" height="12" rx="2" fill="#7ae07a"/>`,
        `<circle cx="${cx}" cy="${cy}" r="15" fill="#2f6a4a"/><path d="M${cx - 7} ${cy}h14M${cx} ${cy - 7}v14" stroke="#fff" stroke-width="3"/>`][k];
      T.forEach(([yr, nm], k) => { const yy = 30 + k * RH; g += `<circle cx="40" cy="${yy}" r="7" fill="#6a4a2a"/>` + icon(k, 92, yy) + `<text x="128" y="${yy - 4}" font-size="14" font-weight="800" fill="#6a4a2a">${esc(yr || '')}</text><text x="128" y="${yy + 14}" font-size="13" fill="#2b2a28">${esc(nm || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${30 + RH * 4 + 30}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // one move written four ways: chess algebraic and descriptive, shogi, go (the notation itself is shown as written)
    // (text: the story's figL.cmp — [system, what it means] × 4)
    notationCompare: () => { const C = ((st('notation').figL || {}).cmp) || [], W = 300, N = ['1. e4', '1. P–K4', '▲7六歩', 'B Q16'], K = ['#2a5a8a', '#5a3e78', '#8a5a10', '#2f6a4a']; let g = '';
      C.forEach(([sys, mean], k) => { const y0 = 6 + k * 70;
        g += `<rect x="6" y="${y0}" width="288" height="62" rx="8" fill="${K[k]}" opacity=".08"/><rect x="6" y="${y0}" width="5" height="62" rx="2" fill="${K[k]}"/>`;
        g += `<text x="20" y="${y0 + 22}" font-size="12" font-weight="700" fill="${K[k]}">${esc(sys || '')}</text>`;
        g += `<text x="20" y="${y0 + 49}" font-size="20" font-weight="800" fill="#1d1d1f" style="font-family:serif">${N[k]}</text><text x="122" y="${y0 + 46}" font-size="12" fill="#2b2a28">${esc(mean || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${6 + 4 * 70}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // how coordinates are assigned: chess (a1 bottom left), shogi (1一 top right), Western go (A–T without I, 1–19)
    // (text: the story's figL.coord — [game, note] × 3)
    notationCoords: () => { const C = ((st('notation').figL || {}).coord) || [], W = 300; let g = '', y = 6;
      const lab = (x, yy, t, a) => `<text x="${x}" y="${yy}" text-anchor="${a || 'middle'}" font-size="12" fill="#5a544a" style="font-family:serif">${t}</text>`;
      // chess
      { const c = 16, x0 = 40, y0 = y + 6; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g += `<rect x="${x0 + j * c}" y="${y0 + i * c}" width="${c}" height="${c}" fill="${(i + j) % 2 ? '#b88a5a' : '#f0dcb8'}"/>`;
        'abcdefgh'.split('').forEach((ch, j) => { g += lab(x0 + j * c + c / 2, y0 + 8 * c + 14, ch); }); for (let i = 0; i < 8; i++) g += lab(x0 - 8, y0 + i * c + 12, 8 - i);
        g += `<rect x="${x0}" y="${y0 + 7 * c}" width="${c}" height="${c}" fill="none" stroke="#c0392b" stroke-width="2.4"/><text x="${x0 + 8 * c + 14}" y="${y0 + 52}" font-size="13" font-weight="800" fill="#2b2a28">${esc((C[0] || [])[0] || '')}</text><text x="${x0 + 8 * c + 14}" y="${y0 + 72}" font-size="12" fill="#c0392b">${esc((C[0] || [])[1] || '')}</text>`; y = y0 + 8 * c + 30; }
      // shogi
      { const c = 14, x0 = 32, y0 = y + 18; g += `<rect x="${x0}" y="${y0}" width="${9 * c}" height="${9 * c}" fill="#e9c979"/>`; for (let i = 0; i <= 9; i++) g += `<path d="M${x0} ${y0 + i * c}h${9 * c}M${x0 + i * c} ${y0}v${9 * c}" stroke="#5a4020" stroke-width=".7"/>`;
        for (let j = 0; j < 9; j++) g += lab(x0 + j * c + c / 2, y0 - 5, 9 - j); '一二三四五六七八九'.split('').forEach((ch, i) => { g += lab(x0 + 9 * c + 9, y0 + i * c + 11, ch); });
        g += `<rect x="${x0 + 8 * c}" y="${y0}" width="${c}" height="${c}" fill="none" stroke="#c0392b" stroke-width="2.4"/><text x="${x0 + 9 * c + 28}" y="${y0 + 56}" font-size="13" font-weight="800" fill="#2b2a28">${esc((C[1] || [])[0] || '')}</text><text x="${x0 + 9 * c + 28}" y="${y0 + 76}" font-size="12" fill="#c0392b">${esc((C[1] || [])[1] || '')}</text>`; y = y0 + 9 * c + 14; }
      // go (19 lines, letters A–T without I)
      { const c = 7, x0 = 40, y0 = y + 8, L = 'ABCDEFGHJKLMNOPQRST'; g += `<rect x="${x0 - 4}" y="${y0 - 4}" width="${18 * c + 8}" height="${18 * c + 8}" fill="#e9c979"/>`; for (let i = 0; i < 19; i++) g += `<path d="M${x0} ${y0 + i * c}h${18 * c}M${x0 + i * c} ${y0}v${18 * c}" stroke="#5a4020" stroke-width=".5"/>`;
        [0, 7, 8, 18].forEach(j => { g += lab(x0 + j * c, y0 + 18 * c + (j === 8 ? 30 : 16), L[j]); }); [0, 18].forEach(i => { g += lab(x0 - 12, y0 + (18 - i) * c + 4, i + 1); });
        g += `<circle cx="${x0 + 15 * c}" cy="${y0 + 3 * c}" r="4" fill="#1d1d1f"/><text x="${x0 + 15 * c}" y="${y0 + 3 * c - 7}" text-anchor="middle" font-size="12" font-weight="700" fill="#1d1d1f">Q16</text>`;
        g += `<text x="${x0 + 18 * c + 18}" y="${y0 + 56}" font-size="13" font-weight="800" fill="#2b2a28">${esc((C[2] || [])[0] || '')}</text><text x="${x0 + 18 * c + 18}" y="${y0 + 76}" font-size="12" fill="#c0392b">${esc((C[2] || [])[1] || '')}</text>`; y = y0 + 18 * c + 40; }
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a timeline of game records and notation
    // (text: the story's figL.tl — [year, what] × 6)
    notationTimeline: () => { const T = ((st('notation').figL || {}).tl) || [], W = 300, RH = 46, C = ['#8a5a10', '#8a5a10', '#2a5a8a', '#2a5a8a', '#2f6a4a', '#2a5a8a']; let g = `<path d="M22 18V${18 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      T.forEach(([y, t], k) => { const yy = 18 + k * RH; g += `<circle cx="22" cy="${yy}" r="8" fill="${C[k % C.length]}"/><text x="40" y="${yy - 2}" font-size="13" font-weight="800" fill="${C[k % C.length]}">${esc(y || '')}</text><text x="40" y="${yy + 15}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${18 + RH * (T.length - 1) + 26}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the 15 puzzle: the solved position and the one with 14 and 15 swapped, which sliding can never reach
    // (text: the story's figL.fif — [solved, swapped, unreachable, parity note])
    puzzlesFifteen: () => { const L = ((st('puzzles').figL || {}).fif) || [], W = 300, c = 30; let g = '';
      const board = (x0, y0, sw) => { let b = `<rect x="${x0 - 4}" y="${y0 - 4}" width="${4 * c + 8}" height="${4 * c + 8}" rx="6" fill="#5a4026"/>`;
        for (let k = 0; k < 15; k++) { let n = k + 1; if (sw && n === 14) n = 15; else if (sw && n === 15) n = 14; const i = Math.floor(k / 4), j = k % 4, hl = sw && (n === 14 || n === 15);
          b += `<rect x="${x0 + j * c + 1}" y="${y0 + i * c + 1}" width="${c - 2}" height="${c - 2}" rx="4" fill="${hl ? '#f0c060' : '#efe2c4'}"/><text x="${x0 + j * c + c / 2}" y="${y0 + i * c + c / 2 + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="#2b2a28">${n}</text>`; }
        return b; };
      g += board(14, 26, 0) + board(162, 26, 1);
      g += `<text x="74" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#2f6a4a">${esc(L[0] || '')}</text><text x="222" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#a03030">${esc(L[1] || '')}</text>`;
      g += `<path d="M150 70v26" stroke="#a03030" stroke-width="2"/><path d="M142 80l16 8M158 80l-16 8" stroke="#a03030" stroke-width="2.4"/>`;
      let y = 26 + 4 * c + 30; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#a03030">${esc(L[2] || '')}</text>`;
      y += 22; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" fill="#2b2a28">${esc(L[3] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the seven tangram pieces cut from a square, with their areas
    // (text: the story's figL.tan — [piece, area] × 5: large triangles, medium triangle, small triangles, square, parallelogram)
    puzzlesTangram: () => { const T = ((st('puzzles').figL || {}).tan) || [], W = 300, s = 40, x0 = 70, y0 = 8, C = ['#c0392b', '#e08a20', '#2a7ab8', '#2f6a4a', '#5a3e98'];
      const P = [[[0, 0], [4, 0], [2, 2], 0], [[0, 0], [0, 4], [2, 2], 0], [[2, 4], [4, 4], [4, 2], 1], [[4, 0], [4, 2], [3, 1], 2], [[2, 2], [3, 3], [1, 3], 2], [[2, 2], [3, 1], [4, 2], [3, 3], 3], [[0, 4], [1, 3], [3, 3], [2, 4], 4]];
      let g = ''; P.forEach(p => { const k = p[p.length - 1], pts = p.slice(0, -1).map(([a, b]) => `${x0 + a * s},${y0 + b * s}`).join(' '); g += `<polygon points="${pts}" fill="${C[k]}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>`; });
      let y = y0 + 4 * s + 8; T.forEach(([nm, ar], k) => { y += 26; g += `<rect x="20" y="${y - 13}" width="16" height="16" rx="3" fill="${C[k]}"/><text x="46" y="${y}" font-size="12" font-weight="700" fill="#2b2a28">${esc(nm || '')}</text><text x="282" y="${y}" text-anchor="end" font-size="12" fill="#5a544a">${esc(ar || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${y + 12}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a timeline of solitary puzzles
    // (text: the story's figL.tl — [year, what] × 7)
    puzzlesTimeline: () => { const T = ((st('puzzles').figL || {}).tl) || [], W = 300, RH = 44, C = ['#5a3e78', '#c0392b', '#c0392b', '#2a5a8a', '#2a5a8a', '#2f6a4a', '#c0392b']; let g = `<path d="M22 18V${18 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      T.forEach(([y, t], k) => { const yy = 18 + k * RH; g += `<circle cx="22" cy="${yy}" r="8" fill="${C[k % C.length]}"/><text x="40" y="${yy - 2}" font-size="13" font-weight="800" fill="${C[k % C.length]}">${esc(y || '')}</text><text x="40" y="${yy + 15}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${18 + RH * (T.length - 1) + 26}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the dan ladder (9 dan = meijin … 1 dan, then the kyu below) and, under it, what a difference in rank meant at the board in professional go
    // (text: the story's figL — dan "{n}…" template, kyu template, names [9, 8, 7], hcH, hc [[difference, handicap]] × 5, hcN)
    ratingsLadder: () => { const F = st('ratings').figL || {}, W = 300, nm = F.names || [], dn = n => String(F.dan || '{n}').replace('{n}', n), ky = n => String(F.kyu || '{n}').replace('{n}', n); let g = '';
      const top = 16, sp = 21, L = 30, R = 62; let y = top;
      const rungs = []; for (let n = 9; n >= 1; n--) rungs.push([dn(n), nm[9 - n] || '', n >= 7 ? '#8a5a10' : '#4a3a5e']);
      rungs.push(null); for (let n = 1; n <= 3; n++) rungs.push([ky(n), '', '#7a7468']);
      const yEnd = top + (rungs.length - 1) * sp;
      g += `<path d="M${L} ${top - 8}V${yEnd + 8}M${R} ${top - 8}V${yEnd + 8}" stroke="#6a4a2a" stroke-width="3"/>`;
      rungs.forEach((r, k) => { const yy = top + k * sp; if (!r) { g += `<path d="M${L + 4} ${yy}H${R - 4}" stroke="#b8ad98" stroke-width="2" stroke-dasharray="3 3"/>`; return; }
        g += `<path d="M${L} ${yy}H${R}" stroke="#6a4a2a" stroke-width="2.5"/><text x="${R + 12}" y="${yy + 4}" font-size="12" font-weight="${r[1] ? 800 : 600}" fill="${r[2]}">${esc(r[0])}${r[1] ? ' — ' + esc(r[1]) : ''}</text>`; });
      y = yEnd + 34; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="13" font-weight="800" fill="#2b2a28">${esc(F.hcH || '')}</text>`; y += 8;
      (F.hc || []).forEach(([a, b], k) => { const ln = rtWrap(b, 176, 12); const h = Math.max(1, ln.length) * 15 + 9;
        g += `<rect x="8" y="${y}" width="${W - 16}" height="${h}" rx="4" fill="${k % 2 ? '#f4eee0' : '#ebe3d0'}"/><text x="16" y="${y + 17}" font-size="12" font-weight="700" fill="#4a3a5e">${esc(a || '')}</text>`;
        ln.forEach((t, i) => { g += `<text x="112" y="${y + 17 + i * 15}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += h + 3; });
      y += 14; const nl = rtWrap(F.hcN || '', 280, 12); nl.forEach((t, i) => { g += `<text x="${W / 2}" y="${y + i * 16}" text-anchor="middle" font-size="12" font-weight="700" fill="#8a5a10">${esc(t)}</text>`; }); y += Math.max(0, nl.length - 1) * 16;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the Elo expectation: the stronger player's expected score against the rating difference, 1 / (1 + 10^(-D/400)), with 100, 200 and 400 marked
    // (text: the story's figL.curve — [x-axis, y-axis, above expectation → up, below → down])
    ratingsCurve: () => { const C = ((st('ratings').figL || {}).curve) || [], W = 300, x0 = 40, x1 = 286, y0 = 172, y1 = 30, X = d => x0 + (x1 - x0) * d / 800, Y = p => y0 - (y0 - y1) * (p - 50) / 50, E = d => 100 / (1 + Math.pow(10, -d / 400)); let g = '';
      [50, 75, 100].forEach(p => { g += `<path d="M${x0} ${Y(p)}H${x1}" stroke="#e2d9c4" stroke-width="1"/><text x="${x0 - 6}" y="${Y(p) + 4}" text-anchor="end" font-size="12" fill="#5a544a">${p}%</text>`; });
      [0, 200, 400, 600, 800].forEach(d => { g += `<path d="M${X(d)} ${y0}v5" stroke="#5a544a"/><text x="${X(d)}" y="${y0 + 18}" text-anchor="middle" font-size="12" fill="#5a544a">${d}</text>`; });
      g += `<path d="M${x0} ${y0}H${x1}M${x0} ${y0}V${y1 - 6}" stroke="#5a544a" stroke-width="1.5"/>`;
      let d = ''; for (let k = 0; k <= 80; k++) { const v = k * 10; d += (k ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(E(v)).toFixed(1); } g += `<path d="${d}" fill="none" stroke="#4a3a5e" stroke-width="3"/>`;
      [[100, 64], [200, 76], [400, 91]].forEach(([v, p]) => { const cx = X(v), cy = Y(E(v)); g += `<path d="M${cx} ${cy}V${y0}" stroke="#c0392b" stroke-width="1" stroke-dasharray="3 3"/><circle cx="${cx}" cy="${cy}" r="4.5" fill="#c0392b"/><text x="${cx + 4}" y="${cy - 9}" text-anchor="middle" font-size="12" font-weight="800" fill="#c0392b">${p}%</text>`; });
      g += `<text x="${x0 - 30}" y="14" font-size="12" font-weight="700" fill="#2b2a28">${esc(C[1] || '')}</text>`;
      g += `<text x="${(x0 + x1) / 2}" y="${y0 + 36}" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28">${esc(C[0] || '')}</text>`;
      let y = y0 + 64; [[2, '#2f6a4a', 'M16 Y0l7 -10l7 10z'], [3, '#a03030', 'M16 Y1l7 10l7 -10z']].forEach(([k, col, sh]) => { const ln = rtWrap(C[k] || '', 252, 12);
        g += `<path d="${sh.replace('Y0', y - 1).replace('Y1', y - 11)}" fill="${col}"/>`; ln.forEach((t, i) => { g += `<text x="38" y="${y + i * 16}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += ln.length * 16 + 8; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // from the go houses' diplomas to the rating computed online, in seven steps (Japan in brown, chess in purple)
    // (text: the story's figL.tl — [year, what, 'a' (Japan) | 'c' (chess) | 'o' (online)] × 7)
    ratingsTimeline: () => { const T = ((st('ratings').figL || {}).tl) || [], W = 300, RH = 50; let g = '', y = 24; const ys = [];
      T.forEach(([yr, nm, k]) => { const col = k === 'a' ? '#8a5a10' : k === 'c' ? '#4a3a5e' : '#2f6a4a', ln = rtWrap(nm || '', 210, 12); ys.push(y);
        g += `<circle cx="40" cy="${y}" r="8" fill="${col}"/><text x="62" y="${y - 3}" font-size="14" font-weight="800" fill="${col}">${esc(yr || '')}</text>`;
        ln.forEach((t, i) => { g += `<text x="62" y="${y + 14 + i * 15}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += Math.max(RH, 22 + ln.length * 15 + 12); });
      return `<svg viewBox="0 0 ${W} ${y - 8}" role="img" style="font-family:inherit;direction:ltr"><path d="M40 24V${ys.length ? ys[ys.length - 1] : 24}" stroke="#d8cfb8" stroke-width="4"/>${g}</svg>`; },
    // the strategy-stealing argument for hex, in three steps and a conclusion
    // (text: the story's figL.st — [[line, line]] × 4: suppose, steal, extra stone, conclusion)
    solvedSteal: () => { const L = ((st('solved').figL || {}).st) || [], W = 300, RH = 84; let g = '';
      const hexes = (x0, y0, S) => { let b = ''; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = x0 + c * 17 + r * 8.5, y = y0 + r * 15, k = r * 4 + c, s = S[k];
          b += `<circle cx="${x}" cy="${y}" r="7.5" fill="${s === 1 ? '#c0392b' : s === 2 ? '#2a5a8a' : '#efe6d0'}" stroke="${s === 3 ? '#c0392b' : '#b8ab8c'}" stroke-width="${s === 3 ? 3 : 1}"/>`; if (s === 3) b += `<circle cx="${x}" cy="${y}" r="4" fill="#c0392b"/>`; }
        b += `<path d="M${x0 - 10} ${y0 - 9}h${3 * 17 + 20}" stroke="#c0392b" stroke-width="3"/><path d="M${x0 - 10 + 3 * 8.5} ${y0 + 3 * 15 + 9}h${3 * 17 + 20}" stroke="#c0392b" stroke-width="3"/>`;
        b += `<path d="M${x0 - 12} ${y0 - 6}l${3 * 8.5} ${3 * 15 + 12}" stroke="#2a5a8a" stroke-width="3"/><path d="M${x0 + 3 * 17 + 12} ${y0 - 6}l${3 * 8.5} ${3 * 15 + 12}" stroke="#2a5a8a" stroke-width="3"/>`; return b; };
      const S = [[0, 0, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], [3, 0, 0, 0, 0, 2, 1, 0, 0, 1, 2, 0, 0, 0, 0, 0], [3, 0, 0, 0, 0, 2, 1, 0, 0, 1, 2, 0, 1, 0, 0, 0]];
      for (let k = 0; k < 3; k++) { const y0 = 18 + k * RH, ln = L[k] || [];
        g += `<rect x="4" y="${y0 - 14}" width="${W - 8}" height="${RH - 10}" rx="8" fill="${k === 1 ? '#f8eee8' : '#f6f1e4'}"/>`;
        g += hexes(26, y0, S[k]);
        g += `<text x="122" y="${y0 + 14}" font-size="13" font-weight="800" fill="#2b2a28">${k + 1}</text>`;
        ln.forEach((t, i) => { g += `<text x="138" y="${y0 + 14 + i * 18}" font-size="12" font-weight="${i ? 400 : 700}" fill="#2b2a28">${esc(t || '')}</text>`; }); }
      let y = 18 + 3 * RH - 2; const C = L[3] || [];
      g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#a03030" style="unicode-bidi:plaintext">${esc(C[0] || '')}</text>`;
      y += 20; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="13" font-weight="800" fill="#a03030" style="unicode-bidi:plaintext">${esc(C[1] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // when games were solved, coloured by the answer
    // (text: the story's figL.key — [first player wins, draw, partly, unsolved]; figL.tl — [year, game] × 7)
    solvedYears: () => { const F = (st('solved').figL || {}), K = F.key || [], T = F.tl || [], W = 300, RH = 40, C = ['#c0392b', '#2f6a4a', '#2a5a8a', '#8a8478'], I = [0, 0, 0, 1, 1, 2, 3]; let g = '';
      const one = K.some(t => String(t || '').length > 16);   // long names: one column
      K.forEach((t, k) => { const x = one || k % 2 === 0 ? 14 : 160, y = 16 + (one ? k : Math.floor(k / 2)) * 20; g += `<circle cx="${x + 6}" cy="${y - 4}" r="6" fill="${C[k]}"/><text x="${x + 18}" y="${y}" font-size="12" font-weight="700" fill="#2b2a28">${esc(t || '')}</text>`; });
      const y0 = one ? 110 : 70; g += `<path d="M22 ${y0}V${y0 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      T.forEach(([yr, t], k) => { const yy = y0 + k * RH, c = C[I[k]]; g += `<circle cx="22" cy="${yy}" r="8" fill="${c}"/><text x="40" y="${yy - 2}" font-size="13" font-weight="800" fill="${c}">${esc(yr || '')}</text><text x="40" y="${yy + 15}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${y0 + RH * (T.length - 1) + 26}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // how many positions each game has: bars by the power of ten, with the atoms in the universe as a dashed line
    // (text: the story's figL.sz — five game names; figL.szN — [atoms in the universe, note])
    solvedSizes: () => { const F = (st('solved').figL || {}), N = F.sz || [], M = F.szN || [], W = 300, x0 = 16, sc = 1.55, RH = 46;
      const E = [3.74, 12.66, 20.7, 44.7, 170.3], V = [['5,478', ''], ['4.5×10', '12'], ['5×10', '20'], ['≈10', '44'], ['≈2×10', '170']], C = ['#2f6a4a', '#c0392b', '#7a4a2a', '#2a5a8a', '#5a3e78']; let g = '';
      const xa = x0 + 80 * sc;
      N.forEach((t, k) => { const y = 18 + k * RH; g += `<text x="${x0}" y="${y}" font-size="12" font-weight="700" fill="#2b2a28">${esc(t || '')}</text><text x="${W - 12}" y="${y}" text-anchor="end" font-size="13" font-weight="700" fill="${C[k]}">${V[k][0]}${V[k][1] ? `<tspan dy="-6" font-size="12">${V[k][1]}</tspan>` : ''}</text>`;
        g += `<rect x="${x0}" y="${y + 7}" width="${Math.max(4, E[k] * sc)}" height="16" rx="3" fill="${C[k]}"/>`; });
      const yb = 18 + N.length * RH - 6; N.forEach((t, k) => { const y = 18 + k * RH; g += `<path d="M${xa} ${y + 3}V${y + 27}" stroke="#a03030" stroke-width="1.8" stroke-dasharray="4 3"/>`; });
      g += `<text x="${xa}" y="${yb + 16}" text-anchor="middle" font-size="12" font-weight="700" fill="#a03030" style="unicode-bidi:plaintext">${esc(M[0] || '')} ≈10<tspan dy="-6" font-size="12">80</tspan></text>`;
      g += `<text x="${W / 2}" y="${yb + 38}" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(M[1] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${yb + 48}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 65) a 10×10 sea with coordinates: the five ships (5·4·3·3·2) and the record — dot = miss, × = hit, ring = sunk; the call "B7" is a hit
    // (text: the story's figL.grid — [miss, hit, sunk, the call])
    seaGrid: () => { const L = ((st('seabattle').figL || {}).grid) || [], W = 300, C = 22, X = 46, Y = 26; let g = '';
      for (let i = 0; i < 10; i++) g += `<text x="${X + i * C + C / 2}" y="${Y - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#3a5a6a">${'ABCDEFGHIJ'[i]}</text><text x="${X - 8}" y="${Y + i * C + C / 2 + 4}" text-anchor="end" font-size="12" font-weight="700" fill="#3a5a6a">${i + 1}</text>`;
      g += `<rect x="${X}" y="${Y}" width="${C * 10}" height="${C * 10}" fill="#eaf4f6"/>`;
      for (let i = 0; i <= 10; i++) g += `<path d="M${X + i * C} ${Y}V${Y + C * 10}M${X} ${Y + i * C}H${X + C * 10}" stroke="#9cc0cc" stroke-width="${i % 10 ? .8 : 1.5}"/>`;
      const ship = (c, r, n, v) => `<rect x="${X + c * C + 3}" y="${Y + r * C + 3}" width="${(v ? 1 : n) * C - 6}" height="${(v ? n : 1) * C - 6}" rx="${C / 2 - 3}" fill="#7d8c96" stroke="#4a5a64" stroke-width="1"/>`;
      g += ship(1, 1, 5, 0) + ship(8, 2, 4, 1) + ship(2, 7, 3, 0) + ship(1, 5, 3, 1) + ship(6, 9, 2, 0);
      const ctr = (c, r) => [X + c * C + C / 2, Y + r * C + C / 2], dot = (c, r) => { const [x, y] = ctr(c, r); return `<circle cx="${x}" cy="${y}" r="3" fill="#2a5a7a"/>`; },
        hit = (c, r) => { const [x, y] = ctr(c, r); return `<path d="M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12" stroke="#d0402a" stroke-width="3" stroke-linecap="round"/>`; };
      [[3, 3], [5, 6], [7, 1], [0, 2], [9, 8], [4, 8], [5, 9], [8, 9]].forEach(([c, r]) => { g += dot(c, r); });
      [[1, 5], [1, 6], [8, 3], [6, 9], [7, 9]].forEach(([c, r]) => { g += hit(c, r); });
      g += `<rect x="${X + 6 * C + 1}" y="${Y + 9 * C + 1}" width="${2 * C - 2}" height="${C - 2}" rx="${C / 2 - 1}" fill="none" stroke="#d0402a" stroke-width="2.5"/>`;
      g += `<rect x="${X + 1 * C}" y="${Y + 6 * C}" width="${C}" height="${C}" fill="none" stroke="#e0a020" stroke-width="3"/>`;
      const wrap = t => { t = String(t || ''); if (t.length <= 30) return [t]; const m = t.length / 2, pick = re => { let b = -1; for (let i = 1; i < t.length - 1; i++) if (re.test(t[i]) && (b < 0 || Math.abs(i - m) < Math.abs(b - m))) b = i; return b; }; let best = pick(/[;；:：、,，،→]/); if (best < 0) best = pick(/ /); return best < 0 ? [t] : [t.slice(0, best + 1).trim(), t.slice(best + 1).trim()]; };
      let y = Y + C * 10 + 26; const lx = [20, 120, 210];
      g += `<circle cx="${lx[0] + 6}" cy="${y - 4}" r="3.5" fill="#2a5a7a"/><text x="${lx[0] + 16}" y="${y}" font-size="12" fill="#2b2a28">${esc(L[0] || '')}</text>`;
      g += `<path d="M${lx[1]} ${y - 10}l12 12M${lx[1] + 12} ${y - 10}l-12 12" stroke="#d0402a" stroke-width="3" stroke-linecap="round"/><text x="${lx[1] + 18}" y="${y}" font-size="12" fill="#2b2a28">${esc(L[1] || '')}</text>`;
      g += `<rect x="${lx[2]}" y="${y - 11}" width="24" height="14" rx="7" fill="none" stroke="#d0402a" stroke-width="2.5"/><text x="${lx[2] + 30}" y="${y}" font-size="12" fill="#2b2a28">${esc(L[2] || '')}</text>`;
      y += 26; g += `<rect x="18" y="${y - 12}" width="14" height="14" fill="none" stroke="#e0a020" stroke-width="3"/>`;
      wrap(L[3]).forEach((ln, i) => { g += `<text x="40" y="${y + i * 16}" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(ln)}</text>`; }); y += (wrap(L[3]).length - 1) * 16;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 65) left: before any shot, how many ways the five ships (5·4·3·3·2) can cover each square — darker = more likely; right: the 50-square
    // checkerboard that every ship of 2 or more must touch (an example destroyer on it)
    // (text: the story's figL.heat — [left title, right title, note 1, note 2])
    seaHeat: () => { const L = ((st('seabattle').figL || {}).heat) || [], W = 300, C = 12, X0 = 14, X1 = 166, Y = 14; let g = '';
      const H = Array.from({ length: 10 }, () => Array(10).fill(0));
      [5, 4, 3, 3, 2].forEach(n => { for (let r = 0; r < 10; r++) for (let c = 0; c + n <= 10; c++) for (let k = 0; k < n; k++) { H[r][c + k]++; H[c + k][r]++; } });
      const mx = Math.max(...H.flat()), mn = Math.min(...H.flat()), mix = t => { const a = [234, 244, 246], b = [10, 74, 106]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`; };
      for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
        g += `<rect x="${X0 + c * C}" y="${Y + r * C}" width="${C}" height="${C}" fill="${mix((H[r][c] - mn) / (mx - mn))}" stroke="#fff" stroke-width=".6"/>`;
        g += `<rect x="${X1 + c * C}" y="${Y + r * C}" width="${C}" height="${C}" fill="${(r + c) % 2 ? '#eaf4f6' : '#2f7a8a'}" stroke="#fff" stroke-width=".6"/>`; }
      g += `<rect x="${X1 + 5 * C + 2}" y="${Y + 3 * C + 2}" width="${2 * C - 4}" height="${C - 4}" rx="4" fill="#e0a020" stroke="#7a5010" stroke-width="1"/>`;
      const wrap = (t, n) => { t = String(t || ''); if (t.length <= n) return [t]; const m = t.length / 2, pick = re => { let b = -1; for (let i = 1; i < t.length - 1; i++) if (re.test(t[i]) && (b < 0 || Math.abs(i - m) < Math.abs(b - m))) b = i; return b; }; let best = pick(/[ （(]/); if (best < 0) best = pick(/[、,，،]/); if (best < 0) best = Math.round(m); return [t.slice(0, best).trim(), t.slice(best).trim()]; };
      let y = Y + C * 10 + 18; const tl = wrap(L[0], 18), tr = wrap(L[1], 18);
      tl.forEach((ln, i) => { g += `<text x="${X0 + 60}" y="${y + i * 15}" text-anchor="middle" font-size="12" font-weight="700" fill="#0a4a6a" style="unicode-bidi:plaintext">${esc(ln)}</text>`; });
      tr.forEach((ln, i) => { g += `<text x="${X1 + 60}" y="${y + i * 15}" text-anchor="middle" font-size="12" font-weight="700" fill="#0a4a6a" style="unicode-bidi:plaintext">${esc(ln)}</text>`; });
      y += Math.max(tl.length, tr.length) * 15 + 12;
      [[L[2], `<rect x="14" y="Y0" width="16" height="10" fill="url(#sbG)"/>`], [L[3], `<rect x="14" y="Y0" width="16" height="10" rx="4" fill="#e0a020"/>`]].forEach(([t, ic]) => {
        const ls = wrap(t, 34); g += ic.replace('Y0', y - 9); ls.forEach((ln, i) => { g += `<text x="38" y="${y + i * 15}" font-size="12" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(ln)}</text>`; }); y += ls.length * 15 + 8; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><linearGradient id="sbG"><stop offset="0" stop-color="#eaf4f6"/><stop offset="1" stop-color="#0a4a6a"/></linearGradient></defs>${g}</svg>`; },
    // (story 65) the game's forms in order: pencil and squared paper, the printed pad, the plastic board with pegs, the electronic version, the probability analysis
    // (text: the story's figL.tl — [year, form] × 5)
    seaTimeline: () => { const T = ((st('seabattle').figL || {}).tl) || [], W = 300, RH = 64; let g = `<path d="M40 30V${30 + RH * 4}" stroke="#cfe0e6" stroke-width="4"/>`;
      const grid = (x, y, w, h, n, col) => { let s = ''; for (let i = 1; i < n; i++) s += `M${x + w * i / n} ${y}V${y + h}M${x} ${y + h * i / n}H${x + w}`; return `<path d="${s}" stroke="${col}" stroke-width=".7"/>`; };
      const icon = (k, cx, cy) => [
        `<rect x="${cx - 18}" y="${cy - 16}" width="30" height="32" fill="#fbfaf4" stroke="#8aa0aa"/>${grid(cx - 18, cy - 16, 30, 32, 5, '#b8ccd4')}<path d="M${cx + 20} ${cy - 18}L${cx - 2} ${cy + 12}" stroke="#e0a020" stroke-width="5" stroke-linecap="round"/><path d="M${cx - 2} ${cy + 12}l-2 5l4 -2z" fill="#2b2a28"/>`,
        `<rect x="${cx - 20}" y="${cy - 18}" width="40" height="36" fill="#fbfaf4" stroke="#6a8a96"/><rect x="${cx - 20}" y="${cy - 18}" width="40" height="8" fill="#2f7a8a"/>${grid(cx - 16, cy - 7, 32, 22, 6, '#9cc0cc')}<path d="M${cx - 12} ${cy + 2}l4 4M${cx - 8} ${cy + 2}l-4 4" stroke="#d0402a" stroke-width="1.5"/>`,
        `<path d="M${cx - 22} ${cy + 16}L${cx - 16} ${cy - 2}H${cx + 16}L${cx + 22} ${cy + 16}z" fill="#2f5a8a"/><rect x="${cx - 16}" y="${cy - 20}" width="32" height="18" fill="#3a6a9a"/>${grid(cx - 16, cy - 20, 32, 18, 5, '#8ab0d0')}<circle cx="${cx - 6}" cy="${cy + 8}" r="2.5" fill="#d0402a"/><circle cx="${cx + 6}" cy="${cy + 8}" r="2.5" fill="#fff"/><circle cx="${cx}" cy="${cy - 11}" r="2.2" fill="#fff"/>`,
        `<rect x="${cx - 22}" y="${cy - 14}" width="44" height="28" rx="5" fill="#2b2a28"/><rect x="${cx - 17}" y="${cy - 9}" width="20" height="18" fill="#123a4a"/>${grid(cx - 17, cy - 9, 20, 18, 4, '#3a8aa0')}<circle cx="${cx + 12}" cy="${cy - 4}" r="3" fill="#ff6a4a"/><circle cx="${cx + 12}" cy="${cy + 6}" r="3" fill="#7ae07a"/>`,
        `<rect x="${cx - 18}" y="${cy - 18}" width="36" height="36" fill="#eaf4f6"/>${[[0, 0, .2], [1, 0, .5], [2, 0, .2], [0, 1, .5], [1, 1, 1], [2, 1, .5], [0, 2, .2], [1, 2, .5], [2, 2, .2]].map(([a, b, t]) => `<rect x="${cx - 18 + a * 12}" y="${cy - 18 + b * 12}" width="12" height="12" fill="#0a4a6a" opacity="${t}" stroke="#fff" stroke-width=".6"/>`).join('')}`][k];
      T.forEach(([yr, nm], k) => { const yy = 30 + k * RH; g += `<circle cx="40" cy="${yy}" r="7" fill="#2f7a8a"/>` + icon(k, 92, yy) + `<text x="128" y="${yy - 4}" font-size="14" font-weight="800" fill="#0a4a6a" style="unicode-bidi:plaintext">${esc(yr || '')}</text><text x="128" y="${yy + 14}" font-size="13" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(nm || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${30 + RH * 4 + 30}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a folding games box (like the Rijksmuseum's and the Met's): closed, a chessboard on top and a morris board underneath; opened on its hinges, a tables board inside
    // (text: the story's figL.fold — [outside top, outside bottom, inside, hinge, note])
    travelFold: () => { const L = ((st('travel').figL || {}).fold) || [], W = 300; let g = '';
      const sq = (x, y, s) => { let d = `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#e8c88a" stroke="#5a3a24" stroke-width="3"/>`; const c = (s - 8) / 8; for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) if ((r + q) % 2) d += `<rect x="${x + 4 + q * c}" y="${y + 4 + r * c}" width="${c}" height="${c}" fill="#5a3a24"/>`; return d; };
      const mo = (x, y, s) => { let d = `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#e8c88a" stroke="#5a3a24" stroke-width="3"/>`; [.12, .29, .44].forEach(f => { d += `<rect x="${x + s * f}" y="${y + s * f}" width="${s * (1 - 2 * f)}" height="${s * (1 - 2 * f)}" fill="none" stroke="#5a3a24" stroke-width="2"/>`; }); d += `<path d="M${x + s / 2} ${y + s * .12}V${y + s * .44}M${x + s / 2} ${y + s * .56}V${y + s * .88}M${x + s * .12} ${y + s / 2}H${x + s * .44}M${x + s * .56} ${y + s / 2}H${x + s * .88}" stroke="#5a3a24" stroke-width="2"/>`; return d; };
      g += sq(22, 26, 110) + mo(168, 26, 110);
      g += `<text x="77" y="16" text-anchor="middle" font-size="12" font-weight="800" fill="#2b2a28">${esc(L[0] || '')}</text><text x="223" y="16" text-anchor="middle" font-size="12" font-weight="800" fill="#2b2a28">${esc(L[1] || '')}</text>`;
      const y0 = 176, w = 132, h = 96, x1 = 16, x2 = 16 + w + 4;
      g += `<path d="M150 146v20" stroke="#8a5a10" stroke-width="2" marker-end="url(#tvA)"/>`;
      [x1, x2].forEach(x => { g += `<rect x="${x}" y="${y0}" width="${w}" height="${h}" fill="#e8c88a" stroke="#5a3a24" stroke-width="3"/>`; for (let k = 0; k < 6; k++) { const px = x + 6 + k * (w - 12) / 6, pw = (w - 12) / 6; g += `<path d="M${px} ${y0 + 4}L${px + pw / 2} ${y0 + 40}L${px + pw} ${y0 + 4}z" fill="${k % 2 ? '#a03030' : '#2b2a28'}"/><path d="M${px} ${y0 + h - 4}L${px + pw / 2} ${y0 + h - 40}L${px + pw} ${y0 + h - 4}z" fill="${k % 2 ? '#2b2a28' : '#a03030'}"/>`; } });
      g += `<rect x="${x1 + w - 1}" y="${y0 + 18}" width="6" height="12" rx="1" fill="#8a5a10"/><rect x="${x1 + w - 1}" y="${y0 + h - 30}" width="6" height="12" rx="1" fill="#8a5a10"/>`;
      let y = y0 + h + 20; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="800" fill="#2b2a28">${esc(L[2] || '')}</text>`;
      y += 18; g += `<rect x="${W / 2 - 64}" y="${y - 11}" width="10" height="12" rx="1" fill="#8a5a10"/>`; const hl = rtWrap(L[3] || '', 200, 12); hl.forEach((t, i) => { g += `<text x="${W / 2 - 48}" y="${y + i * 16}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += Math.max(0, hl.length - 1) * 16;
      y += 24; const nl = rtWrap(L[4] || '', 280, 12); nl.forEach((t, i) => { g += `<text x="${W / 2}" y="${y + i * 16}" text-anchor="middle" font-size="12" font-weight="700" fill="#8a5a10">${esc(t)}</text>`; }); y += (nl.length - 1) * 16;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="tvA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a5a10"/></marker></defs>${g}</svg>`; },
    // three ways to keep pieces still on a journey, in cross-section: a peg in a hole, a flat piece slid into a slot, a magnet under the piece
    // (text: the story's figL.hold — [[name, how]] × 3)
    travelHold: () => { const H = ((st('travel').figL || {}).hold) || [], W = 300; let g = '', y = 8;
      const draw = [
        y0 => `<rect x="14" y="${y0 + 46}" width="104" height="18" fill="#c8a060" stroke="#5a3a24" stroke-width="1.5"/><rect x="58" y="${y0 + 46}" width="10" height="12" fill="#fbf8f0" stroke="#5a3a24"/><rect x="88" y="${y0 + 46}" width="10" height="12" fill="#fbf8f0" stroke="#5a3a24"/><path d="M52 ${y0 + 44}h22l-4 -20q-7 -8 -14 0z" fill="#efe4c8" stroke="#5a3a24" stroke-width="1.5"/><circle cx="63" cy="${y0 + 16}" r="6" fill="#efe4c8" stroke="#5a3a24" stroke-width="1.5"/><rect x="60" y="${y0 + 44}" width="6" height="12" fill="#efe4c8" stroke="#5a3a24"/><path d="M93 ${y0 + 4}v30" stroke="#2f6a4a" stroke-width="2" marker-end="url(#tvB)"/>`,
        y0 => `<rect x="14" y="${y0 + 46}" width="104" height="18" fill="#c8a060" stroke="#5a3a24" stroke-width="1.5"/><path d="M14 ${y0 + 46}h104" stroke="#5a3a24" stroke-width="1.5"/><rect x="24" y="${y0 + 36}" width="16" height="10" fill="#d8c8a8" stroke="#5a3a24"/><rect x="56" y="${y0 + 36}" width="16" height="10" fill="#d8c8a8" stroke="#5a3a24"/><rect x="88" y="${y0 + 36}" width="16" height="10" fill="#d8c8a8" stroke="#5a3a24"/><rect x="58" y="${y0 + 10}" width="12" height="32" rx="2" fill="#fbf8f0" stroke="#a03030" stroke-width="1.5"/><path d="M64 ${y0 + 2}v6" stroke="#2f6a4a" stroke-width="2" marker-end="url(#tvB)"/>`,
        y0 => `<rect x="14" y="${y0 + 46}" width="104" height="18" fill="#9aa4ae" stroke="#3a4048" stroke-width="1.5"/><path d="M52 ${y0 + 44}h22l-4 -20q-7 -8 -14 0z" fill="#2b2a28"/><circle cx="63" cy="${y0 + 16}" r="6" fill="#2b2a28"/><rect x="52" y="${y0 + 40}" width="22" height="5" fill="#a03030"/><text x="63" y="${y0 + 60}" text-anchor="middle" font-size="12" font-weight="800" fill="#fbf8f0">N S</text>`];
      H.forEach(([nm, ds], k) => { const ln = rtWrap(ds || '', 158, 12), h = Math.max(74, 22 + ln.length * 15 + 8);
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${h}" rx="6" fill="${k % 2 ? '#f4eee0' : '#ebe3d0'}"/>` + (draw[k] || (() => ''))(y + 4);
        g += `<text x="132" y="${y + 22}" font-size="13" font-weight="800" fill="#5a3a24">${esc(nm || '')}</text>`; ln.forEach((t, i) => { g += `<text x="132" y="${y + 40 + i * 15}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += h + 6; });
      return `<svg viewBox="0 0 ${W} ${y + 2}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="tvB" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6a4a"/></marker></defs>${g}</svg>`; },
    // the portable board through time, in seven steps
    // (text: the story's figL.tl — [year, what] × 7)
    travelTimeline: () => { const T = ((st('travel').figL || {}).tl) || [], W = 300, RH = 50; let g = '', y = 24; const ys = [];
      T.forEach(([yr, nm], k) => { const col = k < 3 ? '#5a3a24' : k < 6 ? '#8a5a10' : '#2f6a4a', ln = rtWrap(nm || '', 210, 12); ys.push(y);
        g += `<circle cx="40" cy="${y}" r="8" fill="${col}"/><text x="62" y="${y - 3}" font-size="14" font-weight="800" fill="${col}">${esc(yr || '')}</text>`;
        ln.forEach((t, i) => { g += `<text x="62" y="${y + 14 + i * 15}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += Math.max(RH, 22 + ln.length * 15 + 12); });
      return `<svg viewBox="0 0 ${W} ${y - 8}" role="img" style="font-family:inherit;direction:ltr"><path d="M40 24V${ys.length ? ys[ys.length - 1] : 24}" stroke="#d8cfb8" stroke-width="4"/>${g}</svg>`; },
    // (story 73) the 8×16 board with its middle line, then the pieces of each side: rounds n and n², triangles n(n+1) and (n+1)², squares
    // (n+1)(2n+1) and (2n+1)², and the pyramids 91 and 190 (sums of squares) — the even side from 2·4·6·8, the odd side from 3·5·7·9
    // (text: the story's figL.pieces — [even side, odd side, round, triangle, square, pyramid])
    rithmoBoard: () => { const L = ((st('rithmo').figL || {}).pieces) || [], W = 300, C = 17, X = 14, Y = 22; let g = '';
      const ev = '#f4ead2', od = '#3a3a5a', shp = (k, cx, cy, r, fill) => { const st = `fill="${fill}" stroke="#2b2a28" stroke-width="1.2"`; return k === 0 ? `<circle cx="${cx}" cy="${cy}" r="${r}" ${st}/>` : k === 1 ? `<path d="M${cx} ${cy - r}L${cx + r} ${cy + r * .8}H${cx - r}z" ${st}/>` : k === 2 ? `<rect x="${cx - r * .85}" y="${cy - r * .85}" width="${r * 1.7}" height="${r * 1.7}" ${st}/>` : `<path d="M${cx} ${cy - r}L${cx + r} ${cy + r * .8}H${cx - r}z" ${st}/><path d="M${cx - r * .5} ${cy + r * .1}H${cx + r * .5}M${cx - r * .75} ${cy + r * .45}H${cx + r * .75}" stroke="#2b2a28" stroke-width="1"/>`; };
      g += `<text x="${X + 4 * C}" y="${Y - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#6a5a2a" style="unicode-bidi:plaintext">${esc(L[0] || '')}</text><text x="${X + 12 * C}" y="${Y - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="${od}" style="unicode-bidi:plaintext">${esc(L[1] || '')}</text>`;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 16; c++) g += `<rect x="${X + c * C}" y="${Y + r * C}" width="${C}" height="${C}" fill="${(r + c) % 2 ? '#e2d4b0' : '#f2e8cc'}"/>`;
      g += `<rect x="${X}" y="${Y}" width="${16 * C}" height="${8 * C}" fill="none" stroke="#6a4a2a" stroke-width="2"/><path d="M${X + 8 * C} ${Y - 2}V${Y + 8 * C + 2}" stroke="#a03030" stroke-width="2.5"/>`;
      // a few pieces at each end, for the look only (not the full array)
      [[0, 2, 0], [0, 3, 0], [0, 4, 0], [0, 5, 0], [1, 1, 1], [1, 6, 1], [1, 2, 2], [1, 5, 2], [0, 1, 2], [0, 6, 2], [1, 3, 3]].forEach(([c, r, k]) => { g += shp(k, X + c * C + C / 2, Y + r * C + C / 2, 6, ev) + shp(k, X + (15 - c) * C + C / 2, Y + r * C + C / 2, 6, od); });
      const rows = [['2·4·6·8', '4·16·36·64', '3·5·7·9', '9·25·49·81'], ['6·20·42·72', '9·25·49·81', '12·30·56·90', '16·36·64·100'], ['15·45·91·153', '25·81·169·289', '28·66·120·190', '49·121·225·361'], ['91', '1²+2²+…+6²', '190', '4²+5²+…+8²']];
      let y = Y + 8 * C + 16; const c1 = X + 4 * C, c2 = X + 12 * C;
      rows.forEach((R, k) => { g += `<path d="M4 ${y - 2}H${W - 4}" stroke="#e0d6bc"/>` + shp(k, 14, y + 19, 8, '#fff');
        g += `<text x="${c1}" y="${y + 14}" text-anchor="middle" font-size="12" font-weight="700" fill="#6a5a2a">${R[0]}</text><text x="${c1}" y="${y + 32}" text-anchor="middle" font-size="12" fill="#6a5a2a">${R[1]}</text>`;
        g += `<text x="${c2}" y="${y + 14}" text-anchor="middle" font-size="12" font-weight="700" fill="${od}">${R[2]}</text><text x="${c2}" y="${y + 32}" text-anchor="middle" font-size="12" fill="${od}">${R[3]}</text>`; y += 44; });
      g += `<path d="M${X + 8 * C} ${Y + 8 * C + 12}V${y - 4}" stroke="#e0d6bc"/><path d="M4 ${y - 2}H${W - 4}" stroke="#e0d6bc"/>`; y += 16;
      [0, 1, 2, 3].forEach(k => { const lx = 14 + (k % 2) * 146, ly = y + Math.floor(k / 2) * 26; g += shp(k, lx, ly, 8, '#fff') + `<text x="${lx + 16}" y="${ly + 4}" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[2 + k] || '')}</text>`; });
      y += 2 * 26;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 73) the four ways to take: meeting (equal numbers), assault (the small number × the empty squares between = the larger), ambush
    // (two numbers add up to the piece between them), siege (shut in on four sides); the taken piece is ringed in red
    // (text: the story's figL.cap — [name, sum] × 4)
    rithmoCapture: () => { const L = ((st('rithmo').figL || {}).cap) || [], W = 300, C = 30; let g = '', y = 6;
      const pc = (c, x0, yy, n, odd, hit) => { const cx = x0 + c * C + C / 2, cy = yy + C / 2; return `<circle cx="${cx}" cy="${cy}" r="12" fill="${odd ? '#3a3a5a' : '#f4ead2'}" stroke="#2b2a28" stroke-width="1.2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="${odd ? '#fff' : '#2b2a28'}">${n}</text>` + (hit ? `<circle cx="${cx}" cy="${cy}" r="14.5" fill="none" stroke="#c0392b" stroke-width="2.5"/>` : ''); };
      const strip = (n, x0, yy) => { let s = ''; for (let i = 0; i < n; i++) s += `<rect x="${x0 + i * C}" y="${yy}" width="${C}" height="${C}" fill="${i % 2 ? '#e2d4b0' : '#f2e8cc'}" stroke="#c8b890" stroke-width=".8"/>`; return s; };
      const head = (k) => { g += `<text x="10" y="${y + 14}" font-size="13" font-weight="800" fill="#6a4a2a" style="unicode-bidi:plaintext">${esc(L[k * 2] || '')}</text><text x="${W - 10}" y="${y + 14}" text-anchor="end" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[k * 2 + 1] || '')}</text>`; y += 22; };
      head(0); g += strip(2, 120, y) + pc(0, 120, y, 16, 1, 0) + pc(1, 120, y, 16, 0, 1) + `<path d="M${120 + C - 6} ${y - 4}q6 -6 12 0" stroke="#c0392b" stroke-width="1.5" fill="none"/>`; y += C + 14;
      head(1); g += strip(6, 60, y) + pc(0, 60, y, 5, 1, 0) + pc(5, 60, y, 20, 0, 1); for (let i = 1; i <= 4; i++) g += `<text x="${60 + i * C + C / 2}" y="${y + C / 2 + 4}" text-anchor="middle" font-size="12" fill="#8a7a5a">${i}</text>`; y += C + 14;
      head(2); g += strip(3, 105, y) + pc(0, 105, y, 9, 1, 0) + pc(1, 105, y, 25, 0, 1) + pc(2, 105, y, 16, 1, 0); y += C + 14;
      head(3); const x0 = 105; g += strip(3, x0, y) + strip(3, x0, y + C) + strip(3, x0, y + 2 * C) + pc(1, x0, y, 7, 1, 0) + pc(0, x0, y + C, 3, 1, 0) + pc(1, x0, y + C, 36, 0, 1) + pc(2, x0, y + C, 9, 1, 0) + pc(1, x0, y + 2 * C, 5, 1, 0); y += 3 * C + 8;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 73) from Asilo's account to the chess-book appendix
    // (text: the story's figL.tl — [year, event] × 5)
    rithmoTimeline: () => { const T = ((st('rithmo').figL || {}).tl) || [], W = 300, RH = 64; let g = `<path d="M40 30V${30 + RH * 4}" stroke="#e0d6bc" stroke-width="4"/>`;
      const icon = (k, cx, cy) => [
        `<rect x="${cx - 14}" y="${cy - 18}" width="28" height="36" rx="2" fill="#f4ead2" stroke="#8a6a3a"/><path d="M${cx - 9} ${cy - 10}h18M${cx - 9} ${cy - 4}h18M${cx - 9} ${cy + 2}h14M${cx - 9} ${cy + 8}h18" stroke="#8a6a3a" stroke-width="1.2"/><path d="M${cx + 10} ${cy - 22}l6 6l-14 14l-6 0l0 -6z" fill="#3a3a5a"/>`,
        `<rect x="${cx - 24}" y="${cy - 10}" width="48" height="24" fill="#f2e8cc" stroke="#6a4a2a" stroke-width="1.5"/><path d="M${cx} ${cy - 12}V${cy + 16}" stroke="#a03030" stroke-width="2"/><circle cx="${cx - 14}" cy="${cy + 2}" r="4" fill="#f4ead2" stroke="#2b2a28"/><path d="M${cx + 14} ${cy - 4}l5 9h-10z" fill="#3a3a5a"/>`,
        `<path d="M${cx - 20} ${cy - 14}h18v30h-18zM${cx + 2} ${cy - 14}h18v30h-18z" fill="#fbf8f0" stroke="#6a4a2a"/><path d="M${cx - 16} ${cy - 6}h10M${cx - 16} ${cy}h10M${cx + 6} ${cy - 6}h10M${cx + 6} ${cy}h10" stroke="#8a7a5a"/><circle cx="${cx - 11}" cy="${cy + 8}" r="3" fill="#3a3a5a"/><rect x="${cx + 8}" y="${cy + 5}" width="6" height="6" fill="#3a3a5a"/>`,
        `<rect x="${cx - 20}" y="${cy - 16}" width="12" height="32" fill="#7a3a2a"/><rect x="${cx - 7}" y="${cy - 14}" width="12" height="30" fill="#2a4a6a"/><rect x="${cx + 6}" y="${cy - 18}" width="12" height="34" fill="#4a6a3a"/>`,
        `<rect x="${cx - 16}" y="${cy - 18}" width="32" height="36" fill="#fbf8f0" stroke="#6a4a2a"/><path d="M${cx - 12} ${cy - 14}h24v24h-24z" fill="#e2d4b0"/><path d="M${cx - 4} ${cy - 10}a4 4 0 1 1 8 0l2 10h-12z" fill="#2b2a28"/><text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="12" fill="#8a6a3a">+</text>`][k];
      T.forEach(([yr, nm], k) => { const yy = 30 + k * RH; g += `<circle cx="40" cy="${yy}" r="7" fill="#6a4a2a"/>` + icon(k, 92, yy) + `<text x="128" y="${yy - 4}" font-size="14" font-weight="800" fill="#6a4a2a" style="unicode-bidi:plaintext">${esc(yr || '')}</text><text x="128" y="${yy + 14}" font-size="13" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(nm || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${30 + RH * 4 + 30}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the three boards of a bridal trousseau (go, shogi, sugoroku), drawn as matching gold-on-black lacquer boards on legs
    // (text: the story's figL.set — [go, shogi, sugoroku, note])
    lacquerSet: () => { const L = ((st('lacquer').figL || {}).set) || [], W = 300; let g = '';
      const leg = (x, w, y) => `<rect x="${x + 6}" y="${y}" width="10" height="14" rx="2" fill="#1d1612"/><rect x="${x + w - 16}" y="${y}" width="10" height="14" rx="2" fill="#1d1612"/>`;
      const deco = (x, y, w, h) => { let d = ''; for (let k = 0; k < 5; k++) d += `<circle cx="${x + 8 + k * (w - 16) / 4}" cy="${y + h - 5}" r="2.2" fill="#d8b060"/>`; return d; };
      // go: 19 lines
      { const x = 8, y = 20, s = 86; g += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#2a1a12" stroke="#d8b060" stroke-width="2"/>`; const a = x + 8, b = s - 16; for (let k = 0; k < 19; k++) { const t = a + k * b / 18; g += `<path d="M${t} ${y + 8}V${y + 8 + b}M${a} ${y + 8 + k * b / 18}H${a + b}" stroke="#d8b060" stroke-width=".6"/>`; } g += `<rect x="${x}" y="${y + s}" width="${s}" height="14" fill="#3a2418" stroke="#d8b060" stroke-width="1"/>` + deco(x, y + s, s, 14) + leg(x, s, y + s + 14); }
      // shogi: 9×9
      { const x = 107, y = 26, s = 80; g += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#2a1a12" stroke="#d8b060" stroke-width="2"/>`; const a = x + 6, b = s - 12; for (let k = 0; k <= 9; k++) { g += `<path d="M${a + k * b / 9} ${y + 6}V${y + 6 + b}M${a} ${y + 6 + k * b / 9}H${a + b}" stroke="#d8b060" stroke-width=".9"/>`; } g += `<rect x="${x}" y="${y + s}" width="${s}" height="8" fill="#3a2418" stroke="#d8b060" stroke-width="1"/>` + leg(x, s, y + s + 8); }
      // sugoroku: a long box with 12 points a side
      { const x = 200, y = 34, w = 92, h = 64; g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#2a1a12" stroke="#d8b060" stroke-width="2"/><path d="M${x + w / 2} ${y + 4}V${y + h - 4}" stroke="#d8b060" stroke-width="1.5"/>`; for (let k = 0; k < 12; k++) { const px = x + 5 + k * (w - 10) / 12 + (k >= 6 ? 0 : 0), pw = (w - 10) / 12; g += `<path d="M${px + pw / 2} ${y + 5}v18M${px + pw / 2} ${y + h - 5}v-18" stroke="#d8b060" stroke-width="1.6"/>`; } g += `<rect x="${x}" y="${y + h}" width="${w}" height="20" fill="#3a2418" stroke="#d8b060" stroke-width="1"/>` + deco(x, y + h, w, 20) + leg(x, w, y + h + 20); }
      [[51, L[0]], [147, L[1]], [246, L[2]]].forEach(([x, t]) => { g += `<text x="${x}" y="${148}" text-anchor="middle" font-size="13" font-weight="800" fill="#2b2a28">${esc(t || '')}</text>`; });
      let y = 174; const nl = rtWrap(L[3] || '', 280, 12); nl.forEach((t, i) => { g += `<text x="${W / 2}" y="${y + i * 16}" text-anchor="middle" font-size="12" font-weight="700" fill="#8a5a10">${esc(t)}</text>`; }); y += (nl.length - 1) * 16;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // four ways to decorate lacquer, in cross-section: hiramaki-e, togidashi maki-e, takamaki-e, raden
    // (text: the story's figL.layers — [[name, how]] × 4; figL.legend — [wood, lacquer, gold, shell])
    lacquerLayers: () => { const F = st('lacquer').figL || {}, R = F.layers || [], G = F.legend || [], W = 300; let g = '', y = 8;
      const sec = (k, y0) => { const x = 10, w = 104; let d = `<rect x="${x}" y="${y0 + 30}" width="${w}" height="18" fill="#c8a060"/><rect x="${x}" y="${y0 + 22}" width="${w}" height="8" fill="#2a1a12"/>`;
        if (k === 0) for (let i = 0; i < 9; i++) d += `<circle cx="${x + 30 + i * 6}" cy="${y0 + 20}" r="2.2" fill="#e8c050"/>`;
        if (k === 1) { for (let i = 0; i < 9; i++) d += `<circle cx="${x + 30 + i * 6}" cy="${y0 + 24}" r="2.2" fill="#e8c050"/>`; d += `<path d="M${x} ${y0 + 22}H${x + w}" stroke="#4a3020" stroke-width="1"/>`; }
        if (k === 2) { d += `<path d="M${x + 24} ${y0 + 22}Q${x + 52} ${y0 + 2} ${x + 82} ${y0 + 22}z" fill="#4a3020"/>`; for (let i = 0; i < 9; i++) { const t = i / 8, cx = x + 26 + t * 54, cy = y0 + 22 - Math.sin(t * Math.PI) * 15; d += `<circle cx="${cx}" cy="${cy}" r="2.2" fill="#e8c050"/>`; } }
        if (k === 3) d += `<rect x="${x + 34}" y="${y0 + 18}" width="36" height="5" fill="#cfe6ee" stroke="#7aa8b8" stroke-width=".8"/>`;
        return d; };
      R.forEach(([nm, ds], k) => { const ln = rtWrap(ds || '', 162, 12), h = Math.max(58, 22 + ln.length * 15 + 6);
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${h}" rx="6" fill="${k % 2 ? '#f4eee0' : '#ebe3d0'}"/>` + sec(k, y + 2);
        g += `<text x="126" y="${y + 22}" font-size="13" font-weight="800" fill="#6a2a1a">${esc(nm || '')}</text>`; ln.forEach((t, i) => { g += `<text x="126" y="${y + 40 + i * 15}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += h + 6; });
      y += 10; const sw = ['#c8a060', '#2a1a12', '#e8c050', '#cfe6ee'];
      G.forEach((t, k) => { const x = 12 + (k % 2) * 146, yy = y + Math.floor(k / 2) * 20; g += `<rect x="${x}" y="${yy - 10}" width="12" height="12" fill="${sw[k]}" stroke="#5a544a" stroke-width=".6"/><text x="${x + 18}" y="${yy}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`; }); y += 22;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // decorated boards through time, coloured by where they were made (Japan, West and South Asia, Europe)
    // (text: the story's figL.tl — [year, what, 'a' | 'w' | 'e'] × 7)
    lacquerTimeline: () => { const T = ((st('lacquer').figL || {}).tl) || [], W = 300, RH = 50; let g = '', y = 24; const ys = [];
      T.forEach(([yr, nm, r]) => { const col = r === 'a' ? '#8a2a1a' : r === 'w' ? '#2a5a6a' : '#5a4a2a', ln = rtWrap(nm || '', 210, 12); ys.push(y);
        g += `<circle cx="40" cy="${y}" r="8" fill="${col}"/><text x="62" y="${y - 3}" font-size="14" font-weight="800" fill="${col}">${esc(yr || '')}</text>`;
        ln.forEach((t, i) => { g += `<text x="62" y="${y + 14 + i * 15}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += Math.max(RH, 22 + ln.length * 15 + 12); });
      return `<svg viewBox="0 0 ${W} ${y - 8}" role="img" style="font-family:inherit;direction:ltr"><path d="M40 24V${ys.length ? ys[ys.length - 1] : 24}" stroke="#d8cfb8" stroke-width="4"/>${g}</svg>`; },
    // counting a finished game of go two ways: territory + prisoners (Japan) and territory + stones (China)
    // (text: the story's figL.cnt — [Japanese method, Chinese method, black, white, margin, note])
    rulebooksCount: () => { const L = ((st('rulebooks').figL || {}).cnt) || [], W = 300, c = 24, x0 = 90, y0 = 12; let g = `<rect x="${x0 - 6}" y="${y0 - 6}" width="${4 * c + 12}" height="${4 * c + 12}" rx="4" fill="#e2c48a"/>`;
      for (let i = 0; i < 5; i++) g += `<path d="M${x0} ${y0 + i * c}h${4 * c}M${x0 + i * c} ${y0}v${4 * c}" stroke="#7a5a2a" stroke-width="1"/>`;
      for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) { const x = x0 + k * c, y = y0 + r * c;
        if (k === 2) g += `<circle cx="${x}" cy="${y}" r="10" fill="#222"/>`; else if (k === 3) g += `<circle cx="${x}" cy="${y}" r="10" fill="#fafafa" stroke="#555"/>`;
        else g += `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="${k < 2 ? '#222' : '#fafafa'}" stroke="#555" stroke-width="${k < 2 ? 0 : 1}"/>`; }
      let y = y0 + 4 * c + 30; const blk = (t, rows, col) => { g += `<text x="14" y="${y}" font-size="12" font-weight="800" fill="${col}" style="unicode-bidi:plaintext">${esc(t || '')}</text>`; y += 20;
        rows.forEach(([lab, ex], i) => { g += `<text x="28" y="${y}" font-size="12" font-weight="700" fill="#2b2a28">${esc(lab || '')}</text><text x="${W - 20}" y="${y}" text-anchor="end" font-size="13" font-weight="${i === 2 ? 800 : 400}" fill="#2b2a28">${ex}</text>`; y += 19; }); y += 10; };
      blk(L[0], [[L[2], '10 + 1 = 11'], [L[3], '5 + 1 = 6'], [L[4], '5']], '#a03030');
      blk(L[1], [[L[2], '10 + 5 = 15'], [L[3], '5 + 5 = 10'], [L[4], '5']], '#2a5a8a');
      g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(L[5] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // how komi (the points given to white for moving second) grew
    // (text: the story's figL.km — [year, what] × 6)
    rulebooksKomi: () => { const T = ((st('rulebooks').figL || {}).km) || [], W = 300, RH = 46, V = [5, 4.5, 5.5, 6.5, 7.5, 6.5], C = ['#8a8478', '#a03030', '#a03030', '#2f6a4a', '#c07a20', '#a03030'], bx = 186, k = 10; let g = '';
      g += `<path d="M${bx} 6V${10 + RH * T.length}" stroke="#d8cfb8" stroke-width="1.5"/>`;
      T.forEach(([yr, t], i) => { const y = 20 + i * RH;
        g += `<text x="14" y="${y}" font-size="13" font-weight="800" fill="${C[i]}">${esc(yr || '')}</text><text x="14" y="${y + 17}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`;
        g += `<rect x="${bx}" y="${y - 6}" width="${V[i] * k}" height="16" rx="3" fill="${C[i]}"/><text x="${bx + V[i] * k + 5}" y="${y + 7}" font-size="13" font-weight="800" fill="${C[i]}">${V[i]}</text>`; });
      return `<svg viewBox="0 0 ${W} ${16 + RH * T.length}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // castling three ways on white's back rank (e1 king, h1 rook): today's rule, Rome's free castling, and castling in two separate moves
    // (text: the story's figL.cs — [[title, note]] × 3; figL.csL — [king, rook])
    rulebooksCastle: () => { const F = (st('rulebooks').figL || {}), T = F.cs || [], K = F.csL || [], W = 300, s = 30, x0 = 30, RH = 118; let g = '';
      const king = (x, y, gh) => `<circle cx="${x}" cy="${y}" r="10" fill="${gh ? 'none' : '#c0392b'}" stroke="#c0392b" stroke-width="2" ${gh ? 'stroke-dasharray="3 2"' : ''}/><path d="M${x} ${y - 6}v12M${x - 5} ${y - 1}h10" stroke="${gh ? '#c0392b' : '#fff'}" stroke-width="2"/>`;
      const rook = (x, y, gh) => `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" rx="2" fill="${gh ? 'none' : '#2a5a8a'}" stroke="#2a5a8a" stroke-width="2" ${gh ? 'stroke-dasharray="3 2"' : ''}/><path d="M${x - 5} ${y - 9}v5M${x} ${y - 9}v5M${x + 5} ${y - 9}v5" stroke="${gh ? '#2a5a8a' : '#fff'}" stroke-width="1.6"/>`;
      g += king(24, 14, 0) + `<text x="40" y="19" font-size="12" font-weight="700" fill="#2b2a28">${esc(K[0] || '')}</text>` + rook(160, 14, 0) + `<text x="176" y="19" font-size="12" font-weight="700" fill="#2b2a28">${esc(K[1] || '')}</text>`;
      const M = [[['K', 4, 6], ['R', 7, 5]], [['K', 4, 7], ['R', 7, 5]], [['R', 7, 5, '1'], ['K', 4, 6, '2']]];
      T.forEach(([t, n], i) => { const y = 48 + i * RH, ry = y + 52, fin = M[i].map(m => m[2]);
        g += `<text x="14" y="${y}" font-size="12" font-weight="800" fill="#2b2a28">${esc(t || '')}</text><text x="14" y="${y + 16}" font-size="12" fill="#5a544a">${esc(n || '')}</text>`;
        for (let f = 0; f < 8; f++) g += `<rect x="${x0 + f * s}" y="${ry}" width="${s}" height="${s}" fill="${f % 2 ? '#efe2c4' : '#b89868'}"/><text x="${x0 + f * s + s / 2}" y="${ry + s + 14}" text-anchor="middle" font-size="12" fill="#8a8478">${'abcdefgh'[f]}</text>`;
        M[i].forEach(([p, a, b, lab]) => { const xa = x0 + a * s + s / 2, xb = x0 + b * s + s / 2, cy = ry + s / 2, up = p === 'K' ? 16 : 10;
          if (!fin.includes(a)) g += p === 'K' ? king(xa, cy, 1) : rook(xa, cy, 1);
          g += `<path d="M${xa} ${ry - 2}Q${(xa + xb) / 2} ${ry - up - 8} ${xb} ${ry - 2}" fill="none" stroke="${p === 'K' ? '#c0392b' : '#2a5a8a'}" stroke-width="1.8"/>`;
          if (lab) g += `<text x="${(xa + xb) / 2}" y="${ry - up - 8}" text-anchor="middle" font-size="12" font-weight="800" fill="${p === 'K' ? '#c0392b' : '#2a5a8a'}">${lab}</text>`; });
        M[i].forEach(([p, a, b]) => { const xb = x0 + b * s + s / 2, cy = ry + s / 2; g += p === 'K' ? king(xb, cy, 0) : rook(xb, cy, 0); }); });
      return `<svg viewBox="0 0 ${W} ${48 + RH * T.length - 18}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 76) a blindfold simultaneous display: the player sits apart and sees no board, a caller passes on "board 3: e4", the player answers aloud;
    // eight boards with their opponents
    // (text: the story's figL.simul — [player, caller, opponents, the call, the answer])
    blindSimul: () => { const L = ((st('blindfold').figL || {}).simul) || [], W = 300; let g = '';
      const board = (x, y, n) => { let b = `<rect x="${x}" y="${y}" width="26" height="26" fill="#f2e8cc" stroke="#6a4a2a" stroke-width="1.2"/>`; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) b += `<rect x="${x + 1 + i * 6}" y="${y + 1 + j * 6}" width="6" height="6" fill="#b89a6a"/>`; return b + `<text x="${x + 13}" y="${y - 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#6a4a2a">${n}</text>`; };
      const head = (x, y, c) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/><path d="M${x - 10} ${y + 20}q10 -14 20 0z" fill="${c}"/>`;
      // the hall: two rows of four boards, an opponent behind each
      for (let k = 0; k < 8; k++) { const col = k % 4, row = Math.floor(k / 4), x = 120 + col * 44, y = row ? 160 : 56; g += board(x, y, k + 1) + head(x + 13, row ? y + 44 : y - 36, '#7a8a9a'); }
      g += `<path d="M112 ${116}H${W - 6}" stroke="#d8cfb8" stroke-dasharray="4 3"/>`;
      // the caller between the hall and the player
      g += head(88, 104, '#2f6a4a');
      // the player, apart, behind a screen, with a band over the eyes
      g += `<rect x="40" y="50" width="6" height="150" fill="#8a6a3a"/>` + head(18, 116, '#3a3a5a') + `<rect x="10" y="112" width="16" height="4" fill="#c0392b"/>`;
      g += `<path d="M76 96Q60 82 30 104" stroke="#2f6a4a" stroke-width="1.8" fill="none" marker-end="url(#bsA)"/><path d="M30 130Q60 144 78 124" stroke="#3a3a5a" stroke-width="1.8" fill="none" marker-end="url(#bsB)"/>`;
      const t = (x, y, s, o) => `<text x="${x}" y="${y}" font-size="12" ${o || ''} fill="#2b2a28" style="unicode-bidi:plaintext">${esc(s || '')}</text>`;
      let y = 250; g += `<circle cx="16" cy="${y - 4}" r="6" fill="#3a3a5a"/><rect x="10" y="${y - 6}" width="12" height="3" fill="#c0392b"/>` + t(30, y, L[0], 'font-weight="700"');
      y += 22; g += `<circle cx="16" cy="${y - 4}" r="6" fill="#2f6a4a"/>` + t(30, y, L[1], 'font-weight="700"');
      y += 22; g += `<circle cx="16" cy="${y - 4}" r="6" fill="#7a8a9a"/>` + t(30, y, L[2], 'font-weight="700"');
      y += 26; g += `<path d="M8 ${y - 4}h16" stroke="#2f6a4a" stroke-width="2" marker-end="url(#bsA)"/>` + t(30, y, L[3]);
      y += 22; g += `<path d="M8 ${y - 4}h16" stroke="#3a3a5a" stroke-width="2" marker-end="url(#bsB)"/>` + t(30, y, L[4]);
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="bsA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6a4a"/></marker><marker id="bsB" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#3a3a5a"/></marker></defs>${g}</svg>`; },
    // (story 76) pieces recalled after a few seconds' look (approximate, after Simon & Chase 1973): a game position vs the same pieces at random
    // (text: the story's figL.recall — [game position, random, master, novice, the axis])
    blindRecall: () => { const L = ((st('blindfold').figL || {}).recall) || [], W = 300, H0 = 160, top = 30, sc = 4.6; let g = '';
      const bars = [[0, 25, '#2a5a8a'], [0, 8, '#9ab4cc'], [1, 3.5, '#2a5a8a'], [1, 3.5, '#9ab4cc']];
      g += `<path d="M20 ${top + H0}H${W - 10}" stroke="#b8ad98" stroke-width="1.5"/>`;
      [0, 10, 20].forEach(v => { const yy = top + H0 - v * sc * 1.3; g += `<path d="M20 ${yy}H${W - 10}" stroke="#ece4d0"/><text x="16" y="${yy + 4}" text-anchor="end" font-size="12" fill="#8a7a5a">${v}</text>`; });
      bars.forEach(([gi, v, c], k) => { const x = 40 + gi * 130 + (k % 2) * 46, h = v * sc * 1.3, yy = top + H0 - h; g += `<rect x="${x}" y="${yy}" width="40" height="${h}" rx="4" fill="${c}"/><text x="${x + 20}" y="${yy - 6}" text-anchor="middle" font-size="13" font-weight="800" fill="#2b2a28">${v === 3.5 ? '3–4' : '≈' + v}</text>`; });
      const wrap = (t, n) => { t = String(t || ''); if (t.length <= n) return [t]; const m = t.length / 2; let b = -1; for (let i = 1; i < t.length - 1; i++) if (/[ 、,，]/.test(t[i]) && (b < 0 || Math.abs(i - m) < Math.abs(b - m))) b = i; if (b < 0) b = Math.round(m); return [t.slice(0, b).trim(), t.slice(b).trim()]; };
      [0, 1].forEach(gi => { wrap(L[gi], 16).forEach((ln, i) => { g += `<text x="${40 + gi * 130 + 43}" y="${top + H0 + 18 + i * 15}" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(ln)}</text>`; }); });
      let y = top + H0 + 56;
      g += `<rect x="20" y="${y - 10}" width="12" height="12" rx="2" fill="#2a5a8a"/><text x="38" y="${y}" font-size="12" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[2] || '')}</text><rect x="150" y="${y - 10}" width="12" height="12" rx="2" fill="#9ab4cc"/><text x="168" y="${y}" font-size="12" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[3] || '')}</text>`;
      y += 22; wrap(L[4], 40).forEach((ln, i) => { g += `<text x="${W / 2}" y="${y + i * 15}" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(ln)}</text>`; }); y += wrap(L[4], 40).length * 15;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 76) blindfold play through time, with the number of boards
    // (text: the story's figL.tl — [year, event] × 5)
    blindTimeline: () => { const T = ((st('blindfold').figL || {}).tl) || [], W = 300, RH = 64, N = ['—', '3', '8', '45', '48']; let g = `<path d="M40 30V${30 + RH * 4}" stroke="#d8cfb8" stroke-width="4"/>`;
      const icon = (k, cx, cy) => { let s = `<circle cx="${cx}" cy="${cy}" r="20" fill="#3a3a5a"/><rect x="${cx - 20}" y="${cy - 5}" width="40" height="8" fill="#c0392b"/>`; return s + `<text x="${cx}" y="${cy + 30}" text-anchor="middle" font-size="12" font-weight="800" fill="#3a3a5a">${N[k]}</text>`; };
      T.forEach(([yr, nm], k) => { const yy = 30 + k * RH; g += `<circle cx="40" cy="${yy}" r="7" fill="#3a3a5a"/>` + icon(k, 92, yy - 6) + `<text x="128" y="${yy - 4}" font-size="14" font-weight="800" fill="#3a3a5a" style="unicode-bidi:plaintext">${esc(yr || '')}</text><text x="128" y="${yy + 14}" font-size="13" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(nm || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${30 + RH * 4 + 34}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the bowl game: six stones, one side blackened, bounced in a wooden bowl — what scores, and how often (if each side is equally likely)
    // (text: the story's figL.bowl — [[result, score]] × 3; figL.bowlN)
    bowlThrow: () => { const F = st('bowlgame').figL || {}, R = F.bowl || [], W = 300; let g = '';
      g += `<ellipse cx="150" cy="58" rx="96" ry="22" fill="#8a5a30"/><path d="M54 58Q60 104 150 108Q240 104 246 58" fill="#a8743e"/><ellipse cx="150" cy="58" rx="86" ry="17" fill="#6a4020"/>`;
      [[110, 52, 1], [132, 62, 0], [152, 50, 1], [172, 64, 1], [192, 54, 0], [146, 24, 1]].forEach(([x, y, b]) => { g += `<ellipse cx="${x}" cy="${y}" rx="8" ry="5.5" fill="${b ? '#1d1a18' : '#efe4c8'}" stroke="#3a2a1a" stroke-width="1"/>`; });
      g += `<path d="M146 34v8M140 40l6 6l6 -6" stroke="#c0392b" stroke-width="1.8" fill="none"/><path d="M40 120h220" stroke="#b8ad98" stroke-width="2"/>`;
      const rows = [[6, 0], [5, 1], [3, 3]], pr = ['2/64 ≈ 3%', '12/64 ≈ 19%', '50/64 ≈ 78%'], col = ['#2f6a4a', '#8a5a10', '#7a7468']; let y = 140;
      rows.forEach(([b, w], k) => { const r = R[k] || [], ln = rtWrap(r[1] || '', 110, 12);
        g += `<rect x="6" y="${y}" width="${W - 12}" height="46" rx="6" fill="${k % 2 ? '#f4eee0' : '#ebe3d0'}"/>`;
        for (let i = 0; i < 6; i++) { const blk = i < b; g += `<ellipse cx="${20 + i * 15}" cy="${y + 15}" rx="6" ry="4.5" fill="${blk ? '#1d1a18' : '#efe4c8'}" stroke="#3a2a1a" stroke-width=".8"/>`; }
        g += `<text x="14" y="${y + 38}" font-size="12" fill="#2b2a28">${esc(r[0] || '')}</text>`;
        ln.forEach((t, i) => { g += `<text x="182" y="${y + 19 + i * 15}" text-anchor="middle" font-size="13" font-weight="800" fill="${col[k]}">${esc(t)}</text>`; });
        g += `<text x="${W - 14}" y="${y + 38}" text-anchor="end" font-size="12" fill="#5a544a">${pr[k]}</text>`; y += 52; });
      const nl = rtWrap(F.bowlN || '', 280, 12); y += 10; nl.forEach((t, i) => { g += `<text x="${W / 2}" y="${y + i * 16}" text-anchor="middle" font-size="12" fill="#5a544a">${esc(t)}</text>`; }); y += (nl.length - 1) * 16;
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // four stick dice, one face marked: how many marked faces come up, out of 16 throws (each face equally likely)
    // (text: the story's figL.staves — [x label, y label, note])
    bowlStaves: () => { const L = ((st('bowlgame').figL || {}).staves) || [], W = 300, n = [1, 4, 6, 4, 1]; let g = '';
      for (let k = 0; k < 4; k++) { const x = 40 + k * 60, mk = k < 2; g += `<rect x="${x}" y="14" width="26" height="74" rx="11" fill="${mk ? '#c8945a' : '#e8d4ac'}" stroke="#5a3a2a" stroke-width="1.5"/>`; if (mk) g += `<path d="M${x + 6} 28l14 10l-14 10l14 10l-14 10" stroke="#5a1a14" stroke-width="2.2" fill="none"/>`; }
      g += `<text x="${W / 2}" y="108" text-anchor="middle" font-size="12" fill="#5a544a">${'2 / 4'}</text>`;
      const x0 = 30, bw = 36, gap = (W - 2 * x0 - 5 * bw) / 4, base = 230;
      n.forEach((v, i) => { const x = x0 + i * (bw + gap), h = v / 6 * 90; g += `<rect x="${x}" y="${base - h}" width="${bw}" height="${h}" rx="4" fill="${i === 2 ? '#5a3a2a' : '#b08a60'}"/><text x="${x + bw / 2}" y="${base - h - 6}" text-anchor="middle" font-size="12" font-weight="800" fill="#2b2a28">${v}</text><text x="${x + bw / 2}" y="${base + 18}" text-anchor="middle" font-size="13" font-weight="800" fill="#2b2a28">${i}</text>`; });
      g += `<path d="M20 ${base + .5}H${W - 20}" stroke="#b8ad98" stroke-width="1.5"/>`;
      let y = base + 40; [L[0], L[1]].forEach((t, k) => { rtWrap(t || '', 280, 12).forEach((s2, i) => { g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="${k ? 400 : 700}" fill="#2b2a28">${esc(s2)}</text>`; y += 16; }); });
      y += 6; rtWrap(L[2] || '', 280, 12).forEach(t => { g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#8a5a10">${esc(t)}</text>`; y += 16; });
      return `<svg viewBox="0 0 ${W} ${y - 4}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a counting circuit: forty pebbles in four groups of ten; two pieces ("horses"); landing on the other's place sends it back
    // (text: the story's figL.board — [the circuit, the pieces, the rule])
    bowlCount: () => { const L = ((st('bowlgame').figL || {}).board) || [], W = 300, cx = 150, cy = 136, R = 88; let g = '';
      for (let i = 0; i < 40; i++) { const grp = Math.floor(i / 10), a = -Math.PI / 2 + (i + grp * .9 + .45) / 43.6 * 2 * Math.PI, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${i % 10 === 0 ? '#8a7a60' : '#c8b898'}" stroke="#6a5a40" stroke-width=".8"/>`; }
      const P = i => { const grp = Math.floor(i / 10), a = -Math.PI / 2 + (i + grp * .9 + .45) / 43.6 * 2 * Math.PI; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
      const [ax, ay] = P(13), [bx, by] = P(0);
      g += `<path d="M${ax} ${ay - 10}l-6 -12h12z" fill="#2a5a8a"/><circle cx="${ax}" cy="${ay - 24}" r="6" fill="#2a5a8a"/>`;
      g += `<path d="M${bx} ${by - 10}l-6 -12h12z" fill="#a03030" opacity=".45"/><circle cx="${bx}" cy="${by - 24}" r="6" fill="#a03030" opacity=".45"/>`;
      const [tx, ty] = P(13); g += `<path d="M${tx - 14} ${ty + 12}Q${cx + 10} ${cy + 6} ${bx + 8} ${by + 14}" stroke="#a03030" stroke-width="2" fill="none" stroke-dasharray="4 3" marker-end="url(#bwA)"/>`;
      g += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="22" font-weight="800" fill="#6a5a40">40</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="12" fill="#6a5a40">10 × 4</text>`;
      let y = 252; L.forEach((t, k) => { const ln = rtWrap(t || '', 264, 12); g += k === 1 ? `<path d="M14 ${y - 2}l-5 -10h10z" fill="#2a5a8a"/><circle cx="14" cy="${y - 15}" r="4.5" fill="#2a5a8a"/>` : k === 2 ? `<path d="M6 ${y - 6}h16" stroke="#a03030" stroke-width="2" stroke-dasharray="4 3"/>` : `<circle cx="14" cy="${y - 5}" r="5" fill="#c8b898" stroke="#6a5a40"/>`;
        ln.forEach((s2, i) => { g += `<text x="30" y="${y + i * 16}" font-size="12" fill="#2b2a28">${esc(s2)}</text>`; }); y += ln.length * 16 + 10; });
      return `<svg viewBox="0 0 ${W} ${y - 4}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="bwA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#a03030"/></marker></defs>${g}</svg>`; },
    // (story 80) Exekias's scene as a diagram: two heroes bent over a low block, spears in hand; Achilles (left) keeps his helmet on and says
    // "four" (ΤΕΣΑΡΑ), Ajax (right), helmet set behind him, says "three" (ΤΡΙΑ)
    // (text: the story's figL.vase — [Achilles, Ajax, board, "four", "three"])
    petteiaVase: () => { const L = ((st('petteia').figL || {}).vase) || [], W = 300, O = '#d8703a', K = '#1d1a18'; let g = `<rect x="0" y="0" width="${W}" height="200" rx="10" fill="${O}"/>`;
      const hero = (x, dir, helm) => { const s = dir; let h = `<g transform="translate(${x} 0) scale(${s} 1)">`;
        h += `<path d="M0 150 L-8 110 Q-6 92 10 86 L34 98 L40 112 L22 112 L12 128 L18 150 Z" fill="${K}"/>`;   // bent body and legs
        h += `<circle cx="22" cy="80" r="11" fill="${K}"/>` + (helm ? `<path d="M10 78 Q22 58 36 72 L38 86 L30 84 Z" fill="${K}"/><path d="M14 66 Q20 46 34 54" stroke="${K}" stroke-width="4" fill="none"/>` : '');
        h += `<path d="M38 108 L66 118" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`;   // arm to the board
        h += `<path d="M-14 40 L30 168" stroke="${K}" stroke-width="2.5"/>`;   // spear
        return h + '</g>'; };
      g += hero(40, 1, 1) + hero(260, -1, 0);
      g += `<path d="M206 66 Q218 48 232 58 L234 72 Z" fill="${K}"/><ellipse cx="250" cy="118" rx="22" ry="34" fill="${K}" opacity=".85"/>`;   // Ajax's helmet on his shield behind him
      g += `<rect x="118" y="120" width="64" height="44" fill="${K}"/><rect x="112" y="116" width="76" height="6" fill="${K}"/>`;
      g += `<path d="M10 172H${W - 10}" stroke="${K}" stroke-width="3"/><path d="M10 180H${W - 10}" stroke="${K}" stroke-width="1.5" stroke-dasharray="6 4"/>`;
      g += `<text x="92" y="56" text-anchor="middle" font-size="12" font-weight="800" fill="${K}" letter-spacing="1">ΤΕΣΑΡΑ</text><text x="206" y="40" text-anchor="middle" font-size="12" font-weight="800" fill="${K}" letter-spacing="1">ΤΡΙΑ</text>`;
      let y = 222; const t = (x, s, a, w) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="12" font-weight="${w || 700}" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(s || '')}</text>`;
      g += t(70, L[0], 'middle') + t(150, L[2], 'middle') + t(230, L[1], 'middle');
      y += 20; g += t(70, (L[3] || '') + ' = ΤΕΣΑΡΑ', 'middle', 400) + t(230, (L[4] || '') + ' = ΤΡΙΑ', 'middle', 400);
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 80) capture by enclosure on a squared board (size only for illustration): before and after
    // (text: the story's figL.cap — [before, after, the rule, the caveat])
    petteiaCapture: () => { const L = ((st('petteia').figL || {}).cap) || [], W = 300, C = 22; let g = '';
      const grid = (x0, y0, ps) => { let s = ''; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) s += `<rect x="${x0 + c * C}" y="${y0 + r * C}" width="${C}" height="${C}" fill="#efe2c0" stroke="#b8a070" stroke-width=".8"/>`;
        ps.forEach(([c, r, k, x]) => { s += `<circle cx="${x0 + c * C + C / 2}" cy="${y0 + r * C + C / 2}" r="8" fill="${k ? '#2b2a28' : '#f8f4ea'}" stroke="#2b2a28" stroke-width="1.4"/>` + (x ? `<path d="M${x0 + c * C + 5} ${y0 + r * C + 5}l${C - 10} ${C - 10}M${x0 + c * C + C - 5} ${y0 + r * C + 5}l${-(C - 10)} ${C - 10}" stroke="#c0392b" stroke-width="2.5"/>` : ''); }); return s; };
      g += grid(14, 30, [[1, 2, 0], [2, 2, 1], [4, 2, 0], [2, 0, 1], [3, 4, 1]]) + `<path d="M${14 + 4 * C + 4} ${30 + 2 * C + C / 2}l-${C - 4} 0" stroke="#2f6a4a" stroke-width="2" marker-end="url(#ptA)"/>`;
      g += grid(166, 30, [[1, 2, 0], [2, 2, 1, 1], [3, 2, 0], [2, 0, 1], [3, 4, 1]]);
      g += `<path d="M138 ${30 + 2.5 * C}h22" stroke="#8a7a5a" stroke-width="2.5" marker-end="url(#ptB)"/>`;
      let y = 18; g += `<text x="${14 + 2.5 * C}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[0] || '')}</text><text x="${166 + 2.5 * C}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[1] || '')}</text>`;
      const wrap = (t, n) => { t = String(t || ''); if (t.length <= n) return [t]; const m = t.length / 2; let b = -1; for (let i = 1; i < t.length - 1; i++) if (/[ 、,，（(]/.test(t[i]) && (b < 0 || Math.abs(i - m) < Math.abs(b - m))) b = i; if (b < 0) b = Math.round(m); return [t.slice(0, b).trim(), t.slice(b).trim()]; };
      y = 30 + 5 * C + 24; [[L[2], '#2f6a4a', 700], [L[3], '#8a7a5a', 400]].forEach(([s, c, w]) => { wrap(s, 36).forEach((ln, i) => { g += `<text x="${W / 2}" y="${y + i * 16}" text-anchor="middle" font-size="12" font-weight="${w}" fill="${c}" style="unicode-bidi:plaintext">${esc(ln)}</text>`; }); y += wrap(s, 36).length * 16 + 6; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="ptA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6a4a"/></marker><marker id="ptB" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a7a5a"/></marker></defs>${g}</svg>`; },
    // (story 80) the five-line board: five parallel lines ending in circles, the middle one the "sacred line"; five pieces a side; dice
    // (text: the story's figL.lines — [sacred line, this side, other side, how pieces moved])
    petteiaLines: () => { const L = ((st('petteia').figL || {}).lines) || [], W = 300, x0 = 70, x1 = 230; let g = `<rect x="40" y="26" width="220" height="168" rx="6" fill="#e8dcc0" stroke="#a08a60"/>`;
      for (let i = 0; i < 5; i++) { const y = 46 + i * 32, sac = i === 2; g += `<path d="M${x0} ${y}H${x1}" stroke="${sac ? '#b03030' : '#6a5a3a'}" stroke-width="${sac ? 4 : 2.5}"/><circle cx="${x0}" cy="${y}" r="7" fill="none" stroke="${sac ? '#b03030' : '#6a5a3a'}" stroke-width="2"/><circle cx="${x1}" cy="${y}" r="7" fill="none" stroke="${sac ? '#b03030' : '#6a5a3a'}" stroke-width="2"/>`;
        g += `<circle cx="${x0}" cy="${y}" r="5" fill="#f8f4ea" stroke="#2b2a28"/><circle cx="${x1}" cy="${y}" r="5" fill="#2b2a28"/>`; }
      g += `<text x="150" y="${46 + 2 * 32 - 8}" text-anchor="middle" font-size="12" font-weight="800" fill="#b03030" style="unicode-bidi:plaintext">${esc(L[0] || '')}</text>`;
      g += `<text x="${x0}" y="214" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[1] || '')}</text><text x="${x1}" y="214" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[2] || '')}</text>`;
      const die = (x, y, n) => { const P = { 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]] }[n]; return `<rect x="${x}" y="${y}" width="22" height="22" rx="4" fill="#fbf8f0" stroke="#2b2a28" stroke-width="1.4"/>` + P.map(([a, b]) => `<circle cx="${x + a * 22}" cy="${y + b * 22}" r="2.2" fill="#2b2a28"/>`).join(''); };
      g += die(10, 232, 4) + die(36, 232, 3) + `<text x="68" y="248" font-size="12" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[3] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} 266" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the three pillars of Alfonso X's Book of Games: chess (wit), tables (wit and luck), dice (luck), and what else it holds
    // (text: the story's figL.parts — [[name, note]] × 3; figL.ax — [wit, luck]; figL.more — [line, line])
    alfonsoParts: () => { const F = (st('alfonso').figL || {}), P = F.parts || [], A = F.ax || [], M = F.more || [], W = 300, x0 = 150, bw = 136, RH = 52, V = [1, 0.5, 0]; let g = '';
      g += `<text x="${x0}" y="16" font-size="12" font-weight="800" fill="#2a5a8a">${esc(A[0] || '')}</text><text x="${x0 + bw}" y="16" text-anchor="end" font-size="12" font-weight="800" fill="#b0802a">${esc(A[1] || '')}</text>`;
      P.forEach(([n, t], k) => { const y = 44 + k * RH, w = bw * V[k];
        g += `<text x="14" y="${y}" font-size="13" font-weight="800" fill="#2b2a28">${esc(n || '')}</text><text x="14" y="${y + 17}" font-size="12" fill="#5a544a">${esc(t || '')}</text>`;
        g += `<rect x="${x0}" y="${y - 12}" width="${bw}" height="18" rx="4" fill="#e8c878"/>` + (w ? `<rect x="${x0}" y="${y - 12}" width="${w}" height="18" rx="4" fill="#2a5a8a"/>` : ''); });
      let y = 44 + 3 * RH; g += `<path d="M14 ${y - 16}H${W - 14}" stroke="#d8cfb8" stroke-width="1.5"/>`;
      M.forEach((t, i) => { g += `<text x="14" y="${y + i * 18}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`; });
      y += 18 * (M.length - 1);
      return `<svg viewBox="0 0 ${W} ${y + 12}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // four seasons chess: the four armies in the corners of an 8 × 8 board (green spring, red summer, black autumn, white winter)
    // (text: the story's figL.seasons — [spring, summer, autumn, winter]; figL.pcs — [king, rook, knight, bishop, pawn])
    alfonsoSeasons: () => { const F = (st('alfonso').figL || {}), S = F.seasons || [], N = F.pcs || [], W = 300, s = 26, x0 = 46, y0 = 30; let g = '';
      const C = { g: ['#3a7a3a', '#fff'], r: ['#c0392b', '#fff'], b: ['#2b2a28', '#fff'], w: ['#fafafa', '#2b2a28'] };
      const piece = (t, x, y, c) => { const [f, k] = C[c], st0 = `fill="${f}" stroke="${c === 'w' ? '#2b2a28' : f}" stroke-width="1.4"`;
        if (t === 'K') return `<circle cx="${x}" cy="${y}" r="9" ${st0}/><path d="M${x} ${y - 5}v10M${x - 4} ${y - 1}h8" stroke="${k}" stroke-width="1.8"/>`;
        if (t === 'R') return `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" rx="2" ${st0}/>`;
        if (t === 'N') return `<path d="M${x} ${y - 9}L${x + 9} ${y + 7}H${x - 9}Z" ${st0}/>`;
        if (t === 'B') return `<path d="M${x} ${y - 9}L${x + 8} ${y}L${x} ${y + 9}L${x - 8} ${y}Z" ${st0}/>`;
        return `<circle cx="${x}" cy="${y}" r="5" ${st0}/>`; };
      for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) g += `<rect x="${x0 + f * s}" y="${y0 + r * s}" width="${s}" height="${s}" fill="${(r + f) % 2 ? '#c8a870' : '#f0e2c0'}"/>`;
      // squares as [file 0–7, rank 1–8]; rank 8 is the top row
      const A = { r: [['K', 0, 1], ['R', 1, 1], ['N', 0, 2], ['B', 1, 2], ['P', 0, 3], ['P', 1, 3], ['P', 2, 1], ['P', 2, 2]],
        b: [['K', 7, 1], ['R', 6, 1], ['N', 7, 2], ['B', 6, 2], ['P', 6, 3], ['P', 7, 3], ['P', 5, 1], ['P', 5, 2]],
        w: [['K', 7, 8], ['R', 6, 8], ['N', 7, 7], ['B', 6, 7], ['P', 7, 6], ['P', 6, 6], ['P', 5, 8], ['P', 5, 7]],
        g: [['K', 0, 8], ['R', 1, 8], ['N', 0, 7], ['B', 1, 7], ['P', 0, 6], ['P', 1, 6], ['P', 2, 8], ['P', 2, 7]] };
      Object.keys(A).forEach(c => A[c].forEach(([t, f, r]) => { g += piece(t, x0 + f * s + s / 2, y0 + (8 - r) * s + s / 2, c); }));
      const lab = (t, x, y, a, c) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="12" font-weight="800" fill="${c}" style="unicode-bidi:plaintext">${esc(t || '')}</text>`;
      g += lab(S[0], x0, y0 - 8, 'start', '#3a7a3a') + lab(S[3], x0 + 8 * s, y0 - 8, 'end', '#5a544a') + lab(S[1], x0, y0 + 8 * s + 16, 'start', '#c0392b') + lab(S[2], x0 + 8 * s, y0 + 8 * s + 16, 'end', '#2b2a28');
      let y = y0 + 8 * s + 44; ['K', 'R', 'N', 'B', 'P'].forEach((t, i) => { const x = 22 + (i % 3) * 96, yy = y + Math.floor(i / 3) * 24; g += piece(t, x, yy - 4, 'b') + `<text x="${x + 14}" y="${yy}" font-size="12" fill="#2b2a28">${esc(N[i] || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${y + 34}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a timeline of Alfonso X and the Book of Games
    // (text: the story's figL.tl — [year, what] × 7)
    alfonsoTimeline: () => { const T = ((st('alfonso').figL || {}).tl) || [], W = 300, RH = 44, C = ['#5a3e78', '#2a5a8a', '#2a5a8a', '#c0392b', '#5a3e78', '#2f6a4a', '#8a6a2a']; let g = `<path d="M22 18V${18 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      T.forEach(([y, t], k) => { const yy = 18 + k * RH; g += `<circle cx="22" cy="${yy}" r="8" fill="${C[k % C.length]}"/><text x="40" y="${yy - 2}" font-size="13" font-weight="800" fill="${C[k % C.length]}">${esc(y || '')}</text><text x="40" y="${yy + 15}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${18 + RH * (T.length - 1) + 26}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 83) the mū tōrere board: an eight-pointed star, the eight kewai and the pūtahi in the middle; four pieces a side at the start
    // (text: the story's figL.board — [kewai, pūtahi, black, white])
    mutoBoard: () => { const L = ((st('mutorere').figL || {}).board) || [], W = 300, cx = 150, cy = 118, R = 92; let g = '';
      const P = k => [cx + R * Math.sin(k * Math.PI / 4), cy - R * Math.cos(k * Math.PI / 4)], Q = k => [cx + R * .42 * Math.sin((k + .5) * Math.PI / 4), cy - R * .42 * Math.cos((k + .5) * Math.PI / 4)];
      let star = ''; for (let k = 0; k < 8; k++) { const [x, y] = P(k), [a, b] = Q(k); star += (k ? 'L' : 'M') + x + ' ' + y + 'L' + a + ' ' + b; } g += `<path d="${star}Z" fill="#f2e6c8" stroke="#6a3a1e" stroke-width="2.5"/>`;
      for (let k = 0; k < 8; k++) { const [x, y] = P(k); g += `<path d="M${cx} ${cy}L${x} ${y}" stroke="#6a3a1e" stroke-width="1.5" stroke-dasharray="3 3"/>`; }
      for (let k = 0; k < 8; k++) { const [x, y] = P(k); g += `<circle cx="${x}" cy="${y}" r="13" fill="${k < 4 ? '#2b2a28' : '#f8f4ea'}" stroke="#2b2a28" stroke-width="1.6"/>`; }
      g += `<circle cx="${cx}" cy="${cy}" r="12" fill="none" stroke="#b03030" stroke-width="2.5" stroke-dasharray="4 3"/>`;
      let y = cy + R + 36; const t = (x, s, c, a) => `<text x="${x}" y="${y}" text-anchor="${a || 'start'}" font-size="12" font-weight="700" fill="${c}" style="unicode-bidi:plaintext">${esc(s || '')}</text>`;
      g += `<circle cx="18" cy="${y - 4}" r="6" fill="#f2e6c8" stroke="#6a3a1e" stroke-width="1.5"/>` + t(30, L[0], '#6a3a1e') + `<circle cx="162" cy="${y - 4}" r="6" fill="none" stroke="#b03030" stroke-width="2" stroke-dasharray="3 2"/>` + t(174, L[1], '#b03030');
      y += 22; g += `<circle cx="18" cy="${y - 4}" r="6" fill="#2b2a28"/>` + t(30, L[2], '#2b2a28') + `<circle cx="162" cy="${y - 4}" r="6" fill="#f8f4ea" stroke="#2b2a28" stroke-width="1.4"/>` + t(174, L[3], '#2b2a28');
      return `<svg viewBox="0 0 ${W} ${y + 10}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 83) left: Black to move with only the middle empty — the two black pieces next to a white one may enter (✓), the inner ones may not (×);
    // right: White holds the middle and both neighbours of the empty point, so Black cannot move and loses
    // (text: the story's figL.moves — [left title, right title, the middle rule, the loss])
    mutoMoves: () => { const L = ((st('mutorere').figL || {}).moves) || [], W = 300, R = 52; let g = '';
      const board = (cx, cy, pcs, mid, empty) => { const P = k => [cx + R * Math.sin(k * Math.PI / 4), cy - R * Math.cos(k * Math.PI / 4)]; let s = '';
        for (let k = 0; k < 8; k++) { const [x, y] = P(k); s += `<path d="M${cx} ${cy}L${x} ${y}" stroke="#a08060" stroke-width="1.2"/>`; }
        let ring = ''; for (let k = 0; k <= 8; k++) { const [x, y] = P(k % 8); ring += (k ? 'L' : 'M') + x + ' ' + y; } s += `<path d="${ring}" fill="none" stroke="#a08060" stroke-width="1.2"/>`;
        for (let k = 0; k < 8; k++) { const [x, y] = P(k); s += k === empty ? `<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#a08060" stroke-dasharray="2 2"/>` : `<circle cx="${x}" cy="${y}" r="9" fill="${pcs[k] ? '#2b2a28' : '#f8f4ea'}" stroke="#2b2a28" stroke-width="1.4"/>`; }
        s += mid == null ? `<circle cx="${cx}" cy="${cy}" r="9" fill="#fff" stroke="#b03030" stroke-dasharray="2 2"/>` : `<circle cx="${cx}" cy="${cy}" r="9" fill="${mid ? '#2b2a28' : '#f8f4ea'}" stroke="#2b2a28" stroke-width="1.4"/>`; return [s, P]; };
      const [a, PA] = board(78, 92, [1, 1, 1, 1, 0, 0, 0, 0], null, -1); g += a;
      const arrow = (k, ok) => { const [x, y] = PA(k), dx = 78 - x, dy = 92 - y, d = Math.hypot(dx, dy), x1 = x + dx / d * 12, y1 = y + dy / d * 12, x2 = 78 - dx / d * 12, y2 = 92 - dy / d * 12;
        return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${ok ? '#2f6a4a' : '#b03030'}" stroke-width="2.2" ${ok ? 'marker-end="url(#muA)"' : 'stroke-dasharray="3 3"'}/>` + `<text x="${(x1 + x2) / 2 + (ok ? 0 : 0)}" y="${(y1 + y2) / 2 - 5}" text-anchor="middle" font-size="13" font-weight="800" fill="${ok ? '#2f6a4a' : '#b03030'}">${ok ? '✓' : '×'}</text>`; };
      g += arrow(0, 1) + arrow(3, 1) + arrow(1, 0);
      const [b] = board(222, 92, [0, 0, 1, 1, 0, 1, 1, 0], 0, 0); g += b;
      g += `<text x="78" y="22" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[0] || '')}</text><text x="222" y="22" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(L[1] || '')}</text>`;
      const wrap = (t, n) => { t = String(t || ''); if (t.length <= n) return [t]; const m = t.length / 2; let bb = -1; for (let i = 1; i < t.length - 1; i++) if (/[ 、,，]/.test(t[i]) && (bb < 0 || Math.abs(i - m) < Math.abs(bb - m))) bb = i; if (bb < 0) bb = Math.round(m); return [t.slice(0, bb).trim(), t.slice(bb).trim()]; };
      let y = 172; [[L[2], '#2f6a4a'], [L[3], '#b03030']].forEach(([s, c]) => { wrap(s, 38).forEach((ln, i) => { g += `<text x="${W / 2}" y="${y + i * 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${c}" style="unicode-bidi:plaintext">${esc(ln)}</text>`; }); y += wrap(s, 38).length * 16 + 6; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="muA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6a4a"/></marker></defs>${g}</svg>`; },
    // (story 83) Māori board play in the records: draughts arrives, boards in every house, mū tōrere on the East Coast, Best's book, a teaching game
    // (text: the story's figL.tl — [year, event] × 5)
    mutoTimeline: () => { const T = ((st('mutorere').figL || {}).tl) || [], W = 300, RH = 64; let g = `<path d="M40 30V${30 + RH * 4}" stroke="#e0d0b0" stroke-width="4"/>`;
      const icon = (k, cx, cy) => { if (k === 2 || k === 4) { let s = ''; for (let i = 0; i < 8; i++) s += `<path d="M${cx} ${cy}L${cx + 18 * Math.sin(i * Math.PI / 4)} ${cy - 18 * Math.cos(i * Math.PI / 4)}" stroke="#6a3a1e" stroke-width="2"/>`; return s + `<circle cx="${cx}" cy="${cy}" r="4" fill="#b03030"/>`; }
        if (k === 3) return `<rect x="${cx - 14}" y="${cy - 18}" width="28" height="36" fill="#6a3a1e"/><rect x="${cx - 10}" y="${cy - 14}" width="20" height="28" fill="#f2e6c8"/>`;
        let s = `<rect x="${cx - 18}" y="${cy - 18}" width="36" height="36" fill="#f2e6c8" stroke="#6a3a1e"/>`; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) s += `<rect x="${cx - 18 + i * 9}" y="${cy - 18 + j * 9}" width="9" height="9" fill="#a07a50"/>`; return s; };
      T.forEach(([yr, nm], k) => { const yy = 30 + k * RH; g += `<circle cx="40" cy="${yy}" r="7" fill="#6a3a1e"/>` + icon(k, 92, yy) + `<text x="128" y="${yy - 4}" font-size="14" font-weight="800" fill="#6a3a1e" style="unicode-bidi:plaintext">${esc(yr || '')}</text><text x="128" y="${yy + 14}" font-size="13" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(nm || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${30 + RH * 4 + 30}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the touhu pot: mouth, two ears, and an arrow bouncing back; points in Sima Guang's rules
    // (text: the story's figL.pot — [mouth, ear, bounce]; figL.pts — [[what, points]] × 5; figL.ptN — note)
    touhuPot: () => { const F = (st('touhu').figL || {}), P = F.pot || [], T = F.pts || [], W = 300, cx = 150; let g = '';
      g += `<ellipse cx="${cx}" cy="142" rx="44" ry="38" fill="#8a6a3a"/><rect x="${cx - 9}" y="52" width="18" height="70" fill="#8a6a3a"/><rect x="${cx - 13}" y="46" width="26" height="8" rx="2" fill="#6a4a2a"/>`;
      [-1, 1].forEach(d => { g += `<rect x="${cx + d * 18 - 6}" y="60" width="12" height="26" rx="2" fill="#6a4a2a"/><rect x="${cx + d * 18 - 3}" y="60" width="6" height="4" fill="#2b2a28"/>`; });
      g += `<path d="M${cx} 10V58" stroke="#c0392b" stroke-width="3"/><path d="M${cx - 5} 14L${cx} 6L${cx + 5} 14" fill="none" stroke="#c0392b" stroke-width="2.4"/>`;
      g += `<path d="M${cx + 18} 22V70" stroke="#2a5a8a" stroke-width="3"/>`;
      g += `<path d="M${cx - 30} 40Q${cx - 70} 0 ${cx - 96} 54" fill="none" stroke="#b0802a" stroke-width="2.4" stroke-dasharray="5 3"/><path d="M${cx - 102} 46L${cx - 96} 56L${cx - 88} 48" fill="none" stroke="#b0802a" stroke-width="2.4"/>`;
      const lab = (t, x, y, a, c) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="12" font-weight="800" fill="${c}" style="unicode-bidi:plaintext">${esc(t || '')}</text>`;
      g += lab(P[0], cx + 10, 20, 'start', '#c0392b') + lab(P[1], cx + 30, 96, 'start', '#2a5a8a') + lab(P[2], 14, 80, 'start', '#b0802a');
      let y = 206; T.forEach(([a, b], k) => { g += `<text x="14" y="${y}" font-size="12" font-weight="700" fill="#2b2a28">${esc(a || '')}</text><text x="${W - 14}" y="${y}" text-anchor="end" font-size="12" font-weight="800" fill="#7a2a2a">${esc(b || '')}</text>`; y += 21; });
      g += `<text x="${W / 2}" y="${y + 4}" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(F.ptN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 14}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the banquet seen from above: host on the left, guest on the right, the pot two and a half arrows away, the master of ceremonies with counters
    // (text: the story's figL.seat — [host, guest, pot, master of ceremonies, distance]; figL.seatN — note)
    touhuSeat: () => { const F = (st('touhu').figL || {}), S = F.seat || [], W = 300; let g = '';
      g += `<rect x="10" y="10" width="${W - 20}" height="250" rx="10" fill="#f6f1e4"/>`;
      g += `<circle cx="150" cy="56" r="16" fill="#8a6a3a"/><circle cx="150" cy="56" r="6" fill="#2b2a28"/><circle cx="132" cy="56" r="4" fill="#6a4a2a"/><circle cx="168" cy="56" r="4" fill="#6a4a2a"/>`;
      g += `<text x="150" y="90" text-anchor="middle" font-size="12" font-weight="800" fill="#6a4a2a" style="unicode-bidi:plaintext">${esc(S[2] || '')}</text>`;
      [[90, '#2a5a8a', S[0]], [210, '#7a2a3a', S[1]]].forEach(([x, c, t]) => { g += `<rect x="${x - 34}" y="196" width="68" height="34" rx="4" fill="${c}" opacity=".18"/><circle cx="${x}" cy="208" r="9" fill="${c}"/><path d="M${x} 196V150" stroke="${c}" stroke-width="2" stroke-dasharray="4 3"/><text x="${x}" y="250" text-anchor="middle" font-size="12" font-weight="800" fill="${c}" style="unicode-bidi:plaintext">${esc(t || '')}</text>`; });
      g += `<path d="M150 100V188" stroke="#5a544a" stroke-width="1.6"/><path d="M145 106L150 98L155 106M145 182L150 190L155 182" fill="none" stroke="#5a544a" stroke-width="1.6"/>`;
      g += `<text x="204" y="136" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(S[4] || '')}</text>`;
      g += `<circle cx="262" cy="120" r="8" fill="#2f6a4a"/><path d="M250 136h24M250 141h24M250 146h24" stroke="#2f6a4a" stroke-width="2"/><text x="272" y="166" text-anchor="end" font-size="12" font-weight="800" fill="#2f6a4a" style="unicode-bidi:plaintext">${esc(S[3] || '')}</text>`;
      g += `<text x="${W / 2}" y="282" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(F.seatN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} 294" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a timeline of touhu
    // (text: the story's figL.tl — [year, what] × 7)
    touhuTimeline: () => { const T = ((st('touhu').figL || {}).tl) || [], W = 300, RH = 44, C = ['#7a2a2a', '#7a2a2a', '#2a5a8a', '#5a3e78', '#7a2a2a', '#5a3e78', '#2f6a4a']; let g = `<path d="M22 18V${18 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      T.forEach(([y, t], k) => { const yy = 18 + k * RH; g += `<circle cx="22" cy="${yy}" r="8" fill="${C[k % C.length]}"/><text x="40" y="${yy - 2}" font-size="13" font-weight="800" fill="${C[k % C.length]}">${esc(y || '')}</text><text x="40" y="${yy + 15}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${18 + RH * (T.length - 1) + 26}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a one-move tsume-shogi (atama-kin): the king on 5-1, a pawn on 5-3, a gold in hand — drop the gold on 5-2 (files 7..3 shown, ranks 1..4)
    // (text: the story's figL.shogi — [title, in hand, answer, why])
    probShogi: () => { const L = ((st('problems').figL || {}).shogi) || [], W = 300, x0 = 40, y0 = 34, c = 40, F = ['７', '６', '５', '４', '３'], R = ['一', '二', '三', '四']; let g = '';
      g += `<rect x="${x0}" y="${y0}" width="${c * 5}" height="${c * 4}" fill="#e8c88a" stroke="#6a4a2a" stroke-width="2"/>`;
      for (let i = 1; i < 5; i++) g += `<path d="M${x0 + i * c} ${y0}v${c * 4}" stroke="#6a4a2a" stroke-width="1"/>`; for (let j = 1; j < 4; j++) g += `<path d="M${x0} ${y0 + j * c}h${c * 5}" stroke="#6a4a2a" stroke-width="1"/>`;
      F.forEach((f, i) => { g += `<text x="${x0 + i * c + c / 2}" y="${y0 - 8}" text-anchor="middle" font-size="12" fill="#5a544a">${f}</text>`; }); R.forEach((r, j) => { g += `<text x="${x0 + c * 5 + 12}" y="${y0 + j * c + c / 2 + 4}" text-anchor="middle" font-size="12" fill="#5a544a" style="font-family:serif">${r}</text>`; });
      const koma = (col, row, ch, rev, hi) => { const cx = x0 + col * c + c / 2, cy = y0 + row * c + c / 2, w = 26, h = 32, t = rev ? -1 : 1; return `<g transform="translate(${cx} ${cy}) scale(1 ${t})"><path d="M0 ${-h / 2}L${w * .4} ${-h / 2 + 8}L${w / 2} ${h / 2}H${-w / 2}L${-w * .4} ${-h / 2 + 8}z" fill="${hi ? '#fff2c8' : '#f4dca0'}" stroke="${hi ? '#c0392b' : '#6a4a2a'}" stroke-width="${hi ? 2 : 1.2}"/></g><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="#1d1d1f" style="font-family:serif"${rev ? ` transform="rotate(180 ${cx} ${cy + 1})"` : ''}>${ch}</text>`; };
      g += koma(2, 0, '玉', true) + koma(2, 2, '歩', false) + `<rect x="${x0 + 2 * c + 3}" y="${y0 + c + 3}" width="${c - 6}" height="${c - 6}" rx="4" fill="none" stroke="#c0392b" stroke-width="2" stroke-dasharray="4 3"/>`;
      let y = y0 + c * 4 + 26; g += `<text x="${x0}" y="${y}" font-size="12" font-weight="700" fill="#2b2a28">${esc(L[1] || '')}</text>` + koma(0, 0, '金', false).replace(/translate\([^)]*\)/, `translate(${x0 + c * 5 - 20} ${y - 6}) `).replace(/<text x="[^"]*" y="[^"]*"/, `<text x="${x0 + c * 5 - 20}" y="${y}"`);
      y += 30; [L[2], L[3]].forEach((t, k) => { rtWrap(t || '', 280, 12).forEach(s2 => { g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="${k ? 400 : 800}" fill="${k ? '#2b2a28' : '#c0392b'}">${esc(s2)}</text>`; y += 16; }); });
      g += `<text x="${W / 2}" y="18" text-anchor="middle" font-size="13" font-weight="800" fill="#3a4a5e">${esc(L[0] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a mate in one: White Kg6, Ra1; Black Kh8 — 1. Ra8# (the top right corner of the board, files d–h, ranks 5–8, plus the rook's file)
    // (text: the story's figL.chess — [title, answer, why])
    probChess: () => { const L = ((st('problems').figL || {}).chess) || [], W = 300, c = 30, x0 = 30, y0 = 32; let g = '';
      for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) g += `<rect x="${x0 + f * c}" y="${y0 + r * c}" width="${c}" height="${c}" fill="${(r + f) % 2 ? '#b58863' : '#f0d9b5'}"/>`;
      g += `<rect x="${x0}" y="${y0}" width="${c * 8}" height="${c * 8}" fill="none" stroke="#5a3a2a" stroke-width="2"/>`;
      'abcdefgh'.split('').forEach((f, i) => { g += `<text x="${x0 + i * c + c / 2}" y="${y0 + c * 8 + 14}" text-anchor="middle" font-size="12" fill="#5a544a">${f}</text>`; }); for (let r = 0; r < 8; r++) g += `<text x="${x0 - 10}" y="${y0 + r * c + c / 2 + 4}" text-anchor="middle" font-size="12" fill="#5a544a">${8 - r}</text>`;
      const sq = (f, r) => [x0 + f * c + c / 2, y0 + (7 - r) * c + c / 2], pc = (f, r, ch, w) => { const [x, y] = sq(f, r); return `<text x="${x}" y="${y + 9}" text-anchor="middle" font-size="26" fill="${w ? '#fff' : '#1d1d1f'}" stroke="${w ? '#1d1d1f' : 'none'}" stroke-width="${w ? 1 : 0}" style="font-family:'DejaVu Sans','Segoe UI Symbol',serif">${ch}</text>`; };
      g += pc(6, 5, '♚', 1).replace('♚', '♔') + pc(0, 0, '♜', 1).replace('♜', '♖') + pc(7, 7, '♚', 0);
      const [ax, ay] = sq(0, 0), [bx, by] = sq(0, 7); g += `<path d="M${ax} ${ay - 14}V${by + 16}" stroke="#c0392b" stroke-width="3" marker-end="url(#pcA)"/>`;
      let y = y0 + c * 8 + 36; [L[1], L[2]].forEach((t, k) => { rtWrap(t || '', 280, 12).forEach(s2 => { g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="${k ? 400 : 800}" fill="${k ? '#2b2a28' : '#c0392b'}">${esc(s2)}</text>`; y += 16; }); });
      g += `<text x="${W / 2}" y="18" text-anchor="middle" font-size="13" font-weight="800" fill="#3a4a5e">${esc(L[0] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="pcA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>${g}</svg>`; },
    // a tsumego on the lower left corner: White has a straight three on the edge (c1–e1); Black plays the middle point d1 and White cannot make two eyes
    // (text: the story's figL.go — [title, answer, why])
    probGo: () => { const L = ((st('problems').figL || {}).go) || [], W = 300, c = 34, x0 = 42, cols = 7, rows = 4, yb = 42 + c * (rows - 1); let g = '';
      g += `<rect x="${x0 - 18}" y="26" width="${c * (cols - 1) + 36}" height="${c * (rows - 1) + 34}" fill="#e2b86a"/>`;
      for (let i = 0; i < cols; i++) g += `<path d="M${x0 + i * c} 42V${yb}" stroke="#4a3a20" stroke-width="${i === 0 ? 2.4 : 1}"/>`; for (let j = 0; j < rows; j++) g += `<path d="M${x0} ${42 + j * c}H${x0 + c * (cols - 1) + 18}" stroke="#4a3a20" stroke-width="${j === rows - 1 ? 2.4 : 1}"/>`;
      const P = (col, row) => [x0 + col * c, yb - (row - 1) * c], st2 = (col, row, b) => { const [x, y] = P(col, row); return `<circle cx="${x}" cy="${y}" r="${c * .45}" fill="${b ? '#1d1d1f' : '#f8f6f0'}" stroke="#1d1d1f" stroke-width="1.2"/>`; };
      [[1, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [5, 1]].forEach(([a, b]) => { g += st2(a, b, 0); });
      [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [6, 2], [6, 1]].forEach(([a, b]) => { g += st2(a, b, 1); });
      const [mx, my] = P(3, 1); g += `<circle cx="${mx}" cy="${my}" r="${c * .45}" fill="#1d1d1f" stroke="#c0392b" stroke-width="2.4"/><text x="${mx}" y="${my + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">1</text>`;
      let y = yb + 40; [L[1], L[2]].forEach((t, k) => { rtWrap(t || '', 280, 12).forEach(s2 => { g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" font-weight="${k ? 400 : 800}" fill="${k ? '#2b2a28' : '#c0392b'}">${esc(s2)}</text>`; y += 16; }); });
      g += `<text x="${W / 2}" y="16" text-anchor="middle" font-size="13" font-weight="800" fill="#3a4a5e">${esc(L[0] || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 85) the first women's world championship, London 1927: a 12-player round robin (a cross-table sketch, the winner's row marked)
    // (text: the story's figL.wc — [title, place and year, the format, the winner, held with the first Olympiad])
    womenWC: () => { const L = ((st('women').figL || {}).wc) || [], W = 300, C = 13, X = 72, Y = 52; let g = '';
      g += `<text x="${W / 2}" y="18" text-anchor="middle" font-size="13" font-weight="800" fill="#4a2a4a" style="unicode-bidi:plaintext">${esc(L[0] || '')}</text><text x="${W / 2}" y="36" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(L[1] || '')}</text>`;
      for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) g += `<rect x="${X + c * C}" y="${Y + r * C}" width="${C}" height="${C}" fill="${r === c ? '#4a2a4a' : r === 0 ? '#f0d890' : (r + c) % 2 ? '#f2ecf2' : '#e8dee8'}" stroke="#fff" stroke-width=".8"/>`;
      g += `<rect x="${X}" y="${Y}" width="${12 * C}" height="${C}" fill="none" stroke="#b08a20" stroke-width="2"/><path d="M${X - 6} ${Y + C / 2}h-14" stroke="#b08a20" stroke-width="2"/><path d="M${X - 34} ${Y + C / 2 - 8}l4 8l-4 8l10 -5l10 5l-4 -8l4 -8l-10 4z" fill="#d0a020"/>`;
      const wrap = (t, n) => { t = String(t || ''); const wd = s => [...s].reduce((a, ch) => a + (/[　-鿿가-힯＀-￯]/.test(ch) ? 2 : 1), 0); if (wd(t) <= n) return [t]; const m = t.length / 2; let b = -1; for (let i = 1; i < t.length - 1; i++) if (/[ 、,，،・]/.test(t[i]) && (b < 0 || Math.abs(i - m) < Math.abs(b - m))) b = i; if (b < 0) b = Math.round(m); return [t.slice(0, b + (t[b] === ' ' ? 0 : 1)).trim(), t.slice(b + 1).trim()]; };
      let y = Y + 12 * C + 22; [[L[2], 400, '#2b2a28'], [L[3], 800, '#8a6a10'], [L[4], 400, '#5a544a']].forEach(([s, w, c]) => { wrap(s, 44).forEach((ln, i) => { g += `<text x="${W / 2}" y="${y + i * 16}" text-anchor="middle" font-size="12" font-weight="${w}" fill="${c}" style="unicode-bidi:plaintext">${esc(ln)}</text>`; }); y += wrap(s, 44).length * 16 + 4; });
      return `<svg viewBox="0 0 ${W} ${y + 4}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 85) how women compete in chess, go and shogi — a rough summary, one row each
    // (text: the story's figL.sys — [[game, line 1, line 2] × 3])
    womenSystems: () => { const S = ((st('women').figL || {}).sys) || [], W = 300; let g = '', y = 8;
      const icon = (k, cx, cy) => [
        `<path d="M${cx - 9} ${cy + 14}h18l-3 -5h-12zM${cx - 5} ${cy + 9}l2 -10h6l2 10z" fill="#2b2a28"/><circle cx="${cx}" cy="${cy - 6}" r="6" fill="#2b2a28"/>`,
        `<circle cx="${cx - 6}" cy="${cy + 2}" r="9" fill="#2b2a28"/><circle cx="${cx + 7}" cy="${cy - 3}" r="9" fill="#f8f4ea" stroke="#2b2a28" stroke-width="1.4"/>`,
        `<path d="M${cx} ${cy - 15}L${cx + 11} ${cy - 8}L${cx + 13} ${cy + 15}H${cx - 13}L${cx - 11} ${cy - 8}z" fill="#e8c88a" stroke="#8a6a3a" stroke-width="1.4"/><text x="${cx}" y="${cy + 7}" text-anchor="middle" font-size="12" font-weight="800" fill="#1d1d1f" style="font-family:serif">歩</text>`][k];
      const wd = s => [...s].reduce((a, ch) => a + (/[　-鿿가-힯＀-￯]/.test(ch) ? 2 : 1), 0);
      const wrap = (t, n) => { t = String(t || ''); const out = []; while (wd(t) > n) { let cut = -1, acc = 0; for (let i = 0; i < t.length; i++) { acc += wd(t[i]); if (acc > n) break; if (/[ 、,，・]/.test(t[i])) cut = i; } if (cut < 1) { cut = 0; acc = 0; while (cut < t.length && acc + wd(t[cut]) <= n) { acc += wd(t[cut]); cut++; } cut--; } out.push(t.slice(0, cut + 1).trim()); t = t.slice(cut + 1).trim(); } out.push(t); return out; };
      S.forEach(([nm, a, b], k) => { const lines = [...wrap(a, 34), ...wrap(b, 34)], h = Math.max(56, 30 + lines.length * 17);
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${h}" rx="8" fill="${['#f4eef4', '#eef2f4', '#f6f0e4'][k]}"/>` + icon(k, 28, y + h / 2);
        g += `<text x="56" y="${y + 18}" font-size="13" font-weight="800" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(nm || '')}</text>`;
        lines.forEach((ln, i) => { g += `<text x="56" y="${y + 38 + i * 17}" font-size="12" fill="#3a3a3a" style="unicode-bidi:plaintext">${esc(ln)}</text>`; });
        y += h + 8; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 85) women and board games through time
    // (text: the story's figL.tl — [year, event] × 5)
    womenTimeline: () => { const T = ((st('women').figL || {}).tl) || [], W = 300, RH = 64; let g = `<path d="M40 30V${30 + RH * 4}" stroke="#e4d8e4" stroke-width="4"/>`;
      const icon = (k, cx, cy) => [
        `<circle cx="${cx}" cy="${cy}" r="18" fill="#f4ead2" stroke="#8a6a3a" stroke-width="2"/><circle cx="${cx - 6}" cy="${cy - 2}" r="3" fill="#8a6a3a"/><circle cx="${cx + 6}" cy="${cy - 2}" r="3" fill="#8a6a3a"/><rect x="${cx - 5}" y="${cy + 4}" width="10" height="6" fill="#8a6a3a"/>`,
        `<path d="M${cx} ${cy - 18}L${cx + 13} ${cy - 9}L${cx + 15} ${cy + 18}H${cx - 15}L${cx - 13} ${cy - 9}z" fill="#e8c88a" stroke="#8a6a3a" stroke-width="1.4"/><text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="13" font-weight="800" fill="#1d1d1f" style="font-family:serif">歩</text>`,
        `<rect x="${cx - 18}" y="${cy - 14}" width="36" height="28" rx="3" fill="#6a4a6a"/><path d="M${cx - 12} ${cy + 14}V${cy - 4}l12 -8l12 8V${cy + 14}" fill="#f4eef4"/><rect x="${cx - 4}" y="${cy + 4}" width="8" height="10" fill="#6a4a6a"/>`,
        `<path d="M${cx - 14} ${cy - 12}h28l-4 14a10 10 0 0 1 -20 0z" fill="#d0a020"/><rect x="${cx - 4}" y="${cy + 10}" width="8" height="6" fill="#d0a020"/><rect x="${cx - 10}" y="${cy + 15}" width="20" height="4" fill="#b08a20"/>`,
        `<rect x="${cx - 18}" y="${cy - 18}" width="36" height="36" fill="#f6f0e4" stroke="#8a6a3a"/><path d="M${cx - 18} ${cy - 6}h36M${cx - 18} ${cy + 6}h36M${cx - 6} ${cy - 18}v36M${cx + 6} ${cy - 18}v36" stroke="#c8b090"/><path d="M${cx} ${cy - 10}L${cx + 6} ${cy - 6}L${cx + 7} ${cy + 6}H${cx - 7}L${cx - 6} ${cy - 6}z" fill="#e8c88a" stroke="#8a6a3a"/>`][k];
      T.forEach(([yr, nm], k) => { const yy = 30 + k * RH; g += `<circle cx="40" cy="${yy}" r="7" fill="#6a4a6a"/>` + icon(k, 92, yy) + `<text x="128" y="${yy - 4}" font-size="14" font-weight="800" fill="#6a4a6a" style="unicode-bidi:plaintext">${esc(yr || '')}</text><text x="128" y="${yy + 14}" font-size="13" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(nm || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${30 + RH * 4 + 30}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the sunjang starting position: 8 black and 8 white stones on the fourth line, and Black's first move on the centre point
    // (text: the story's figL.bd — [black, white, first move]; figL.bdN — note)
    sunjangBoard: () => { const F = (st('sunjang').figL || {}), B = F.bd || [], W = 300, o = 30, c = 240 / 18; let g = `<rect x="${o - 16}" y="${o - 16}" width="${240 + 32}" height="${240 + 32}" rx="6" fill="#e2c48a"/>`;
      for (let i = 0; i < 19; i++) g += `<path d="M${o} ${o + i * c}H${o + 240}M${o + i * c} ${o}V${o + 240}" stroke="#5a4426" stroke-width="${i === 0 || i === 18 ? 1.4 : 0.7}"/>`;
      const P = (x, y, col, r) => `<circle cx="${o + x * c}" cy="${o + y * c}" r="${r || 6}" fill="${col ? '#1e1e1e' : '#fbfaf6'}" stroke="#1e1e1e" stroke-width="${col ? 0 : 1}"/>`;
      [[6, 3], [12, 3], [15, 3], [15, 9], [12, 15], [6, 15], [3, 15], [3, 9]].forEach(([x, y]) => { g += P(x, y, 1); });
      [[3, 3], [9, 3], [15, 6], [15, 12], [15, 15], [9, 15], [3, 12], [3, 6]].forEach(([x, y]) => { g += P(x, y, 0); });
      g += `<circle cx="${o + 9 * c}" cy="${o + 9 * c}" r="7" fill="#1e1e1e" stroke="#c0392b" stroke-width="2"/><text x="${o + 9 * c}" y="${o + 9 * c + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">1</text>`;
      let y = 306; [[1, B[0]], [0, B[1]], [2, B[2]]].forEach(([k, t]) => { g += k === 2 ? `<circle cx="24" cy="${y - 4}" r="7" fill="#1e1e1e" stroke="#c0392b" stroke-width="2"/>` : `<circle cx="24" cy="${y - 4}" r="6" fill="${k ? '#1e1e1e' : '#fbfaf6'}" stroke="#1e1e1e" stroke-width="${k ? 0 : 1}"/>`; g += `<text x="40" y="${y}" font-size="12" font-weight="700" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(t || '')}</text>`; y += 20; });
      g += `<text x="${W / 2}" y="${y + 4}" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(F.bdN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 14}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // games that begin with stones already on the board: China's zuozi (4 stones), Korea's sunjang (16 + the centre), Tibet's 17 × 17 game (12, drawn schematically)
    // (text: the story's figL.cmp — [name, board and stones, note] × 3; figL.cmpN — note)
    sunjangCompare: () => { const F = (st('sunjang').figL || {}), C = F.cmp || [], W = 300, S = 84, RH = 104, cols = ['#7a2a2a', '#2a4a7a', '#7a5a1a']; let g = '';
      const mini = (y0, n, stones, first) => { const s = S / (n - 1); let h = `<rect x="6" y="${y0 - 6}" width="${S + 12}" height="${S + 12}" rx="4" fill="#e2c48a"/>`;
        for (let i = 0; i < n; i++) h += `<path d="M12 ${y0 + i * s}H${12 + S}M${12 + i * s} ${y0}V${y0 + S}" stroke="#5a4426" stroke-width="0.5"/>`;
        stones.forEach(([x, y, b]) => { h += `<circle cx="${12 + x * s}" cy="${y0 + y * s}" r="4.4" fill="${b ? '#1e1e1e' : '#fbfaf6'}" stroke="#1e1e1e" stroke-width="${b ? 0 : 0.8}"/>`; });
        if (first) h += `<circle cx="${12 + first[0] * s}" cy="${y0 + first[1] * s}" r="4.8" fill="#1e1e1e" stroke="#c0392b" stroke-width="1.6"/>`; return h; };
      const zz = [[3, 3, 0], [15, 15, 0], [15, 3, 1], [3, 15, 1]];
      const sj = [[6, 3, 1], [12, 3, 1], [15, 3, 1], [15, 9, 1], [12, 15, 1], [6, 15, 1], [3, 15, 1], [3, 9, 1], [3, 3, 0], [9, 3, 0], [15, 6, 0], [15, 12, 0], [15, 15, 0], [9, 15, 0], [3, 12, 0], [3, 6, 0]];
      const tb = []; [2, 6, 10, 14].forEach((x, k) => { tb.push([x, 2, k % 2], [x, 14, (k + 1) % 2]); }); [6, 10].forEach((y, k) => { tb.push([2, y, (k + 1) % 2], [14, y, k % 2]); });
      [[19, zz], [19, sj, [9, 9]], [17, tb]].forEach(([n, st0, f], k) => { const y0 = 12 + k * RH, R = C[k] || []; g += mini(y0, n, st0, f);
        g += `<text x="112" y="${y0 + 18}" font-size="13" font-weight="800" fill="${cols[k]}" style="unicode-bidi:plaintext">${esc(R[0] || '')}</text><text x="112" y="${y0 + 42}" font-size="12" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(R[1] || '')}</text><text x="112" y="${y0 + 62}" font-size="12" fill="#2b2a28" style="unicode-bidi:plaintext">${esc(R[2] || '')}</text>`; });
      const y = 12 + 3 * RH; g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(F.cmpN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${y + 12}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a timeline of go on the Korean peninsula
    // (text: the story's figL.tl — [year, what] × 7)
    sunjangTimeline: () => { const T = ((st('sunjang').figL || {}).tl) || [], W = 300, RH = 44, C = ['#7a2a2a', '#2a4a7a', '#2a4a7a', '#5a3e78', '#2f6a4a', '#2f6a4a', '#7a5a1a']; let g = `<path d="M22 18V${18 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      T.forEach(([y, t], k) => { const yy = 18 + k * RH; g += `<circle cx="22" cy="${yy}" r="8" fill="${C[k % C.length]}"/><text x="40" y="${yy - 2}" font-size="13" font-weight="800" fill="${C[k % C.length]}">${esc(y || '')}</text><text x="40" y="${yy + 15}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${18 + RH * (T.length - 1) + 26}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },    // Caillois's four kinds of play, with some of the museum's board games placed in them (one way of seeing it)
    // (text: the story's figL.four — [name, gloss] × 4 (competition, chance, mimicry, vertigo); figL.g — [chess, go, dice, the goose game, backgammon, ludo]; figL.ex — [mimicry examples, vertigo examples]; figL.fourN — note)
    homoFour: () => { const F = (st('homoludens').figL || {}), R = F.four || [], G = F.g || [], E = F.ex || [], W = 300, C = ['#2a4a7a', '#7a2a2a', '#2f6a4a', '#6a3e78'], BG = ['#e6ecf5', '#f5e6e6', '#e6f2ea', '#efe8f5']; let g = '';
      const cell = [[6, 6, 142, 176], [152, 6, 142, 176], [6, 188, 142, 104], [152, 188, 142, 104]];
      cell.forEach(([x, y, w, h], k) => { const r = R[k] || []; g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${BG[k]}"/><text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" font-size="13" font-weight="800" fill="${C[k]}" style="unicode-bidi:plaintext">${esc(r[0] || '')}</text><text x="${x + w / 2}" y="${y + 40}" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(r[1] || '')}</text>`; });
      const chip = (t, x, y, c) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="${c}" stroke="#fff" stroke-width="4" paint-order="stroke" style="unicode-bidi:plaintext">${esc(t || '')}</text>`;
      g += chip(G[0], 77, 76, C[0]) + chip(G[1], 77, 98, C[0]) + chip(G[2], 223, 76, C[1]) + chip(G[3], 223, 98, C[1]);
      g += `<rect x="96" y="116" width="108" height="56" rx="10" fill="none" stroke="#7a5a1a" stroke-width="1.6" stroke-dasharray="4 3"/>` + chip(G[4], 150, 138, '#7a5a1a') + chip(G[5], 150, 160, '#7a5a1a');
      g += chip(E[0], 77, 256, C[2]) + chip(E[1], 223, 256, C[3]);
      g += `<text x="${W / 2}" y="312" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(F.fourN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} 324" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // Caillois's axis from paidia (free, improvised play) to ludus (play bound by rules), with examples along it
    // (text: the story's figL.ax — [[paidia, gloss], [ludus, gloss]]; figL.steps — 5 examples, freest first; figL.axN — note)
    homoAxis: () => { const F = (st('homoludens').figL || {}), A = F.ax || [], S = F.steps || [], W = 300, top = 54, step = 40; let g = '';
      const pa = A[0] || [], lu = A[1] || [], bot = top + step * (S.length - 1);
      g += `<text x="${W / 2}" y="18" text-anchor="middle" font-size="13" font-weight="800" fill="#b0802a" style="unicode-bidi:plaintext">${esc(pa[0] || '')}</text><text x="${W / 2}" y="35" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(pa[1] || '')}</text>`;
      g += `<path d="M32 ${top - 8}V${bot + 8}" stroke="#d8cfb8" stroke-width="6"/><path d="M24 ${bot + 2}L32 ${bot + 16}L40 ${bot + 2}" fill="#2a4a7a"/>`;
      S.forEach((t, k) => { const y = top + k * step, c = k < 2 ? '#b0802a' : k < 3 ? '#5a544a' : '#2a4a7a'; g += `<circle cx="32" cy="${y}" r="7" fill="${c}"/><text x="50" y="${y + 4}" font-size="12" font-weight="700" fill="#2b2a28">${esc(t || '')}</text>`; });
      g += `<text x="${W / 2}" y="${bot + 40}" text-anchor="middle" font-size="13" font-weight="800" fill="#2a4a7a" style="unicode-bidi:plaintext">${esc(lu[0] || '')}</text><text x="${W / 2}" y="${bot + 57}" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(lu[1] || '')}</text>`;
      g += `<text x="${W / 2}" y="${bot + 82}" text-anchor="middle" font-size="12" fill="#5a544a" style="unicode-bidi:plaintext">${esc(F.axN || '')}</text>`;
      return `<svg viewBox="0 0 ${W} ${bot + 94}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a timeline of thinking about play
    // (text: the story's figL.tl — [year, what] × 7)
    homoTimeline: () => { const T = ((st('homoludens').figL || {}).tl) || [], W = 300, RH = 44, C = ['#2a4a7a', '#2a4a7a', '#2a4a7a', '#2a4a7a', '#7a2a2a', '#7a2a2a', '#2f6a4a']; let g = `<path d="M22 18V${18 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      T.forEach(([y, t], k) => { const yy = 18 + k * RH; g += `<circle cx="22" cy="${yy}" r="8" fill="${C[k % C.length]}"/><text x="40" y="${yy - 2}" font-size="13" font-weight="800" fill="${C[k % C.length]}">${esc(y || '')}</text><text x="40" y="${yy + 15}" font-size="12" fill="#2b2a28">${esc(t || '')}</text>`; });
      return `<svg viewBox="0 0 ${W} ${18 + RH * (T.length - 1) + 26}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },    // four tetrahedral dice: how often each score comes (out of 16)
    // go words that Europe and America took straight from Japanese: the word, its kanji/kana, what it means
    // (text: the story's figL.terms — six meanings; figL.termsH — [word, meaning])
    gwTerms: () => { const F = st('gowest').figL || {}, M = F.terms || [], H = F.termsH || [], W = 300, K = [['atari', 'アタリ'], ['ko', 'コウ'], ['sente', '先手'], ['gote', '後手'], ['jōseki', '定石'], ['komi', 'コミ']]; let g = '', y = 8;
      g += `<text x="14" y="${y + 12}" font-size="12" font-weight="800" fill="#5a544a">${esc(H[0] || '')}</text><text x="112" y="${y + 12}" font-size="12" font-weight="800" fill="#5a544a">${esc(H[1] || '')}</text>`; y += 20;
      K.forEach(([w, j], k) => { const ln = rtWrap(M[k] || '', 178, 12), h = Math.max(42, 12 + ln.length * 15 + 8);
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${h}" rx="6" fill="${k % 2 ? '#eef2f4' : '#e2eaee'}"/><text x="14" y="${y + 19}" font-size="15" font-weight="800" fill="#2a4a5a" style="font-style:italic">${w}</text><text x="14" y="${y + 35}" font-size="12" fill="#5a544a">${j}</text>`;
        ln.forEach((t, i) => { g += `<text x="112" y="${y + 18 + i * 15}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += h + 5; });
      return `<svg viewBox="0 0 ${W} ${y + 2}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the route west, as a schematic: East Asia → Germany and Austria (c. 1880) → the rest of Europe → America (1930s)
    // (text: the story's figL.route — [East Asia, Germany/Austria, Europe, America, when 1, when 2, when 3])
    gwRoute: () => { const R = ((st('gowest').figL || {}).route) || [], W = 300; let g = '';
      const node = (x, y, col, t) => { let d = `<circle cx="${x}" cy="${y}" r="16" fill="${col}"/><circle cx="${x - 4}" cy="${y - 3}" r="5" fill="#1d1d1f"/><circle cx="${x + 5}" cy="${y + 3}" r="5" fill="#f8f6f0" stroke="#1d1d1f" stroke-width=".8"/>`; rtWrap(t || '', 110, 12).forEach((s2, i) => { d += `<text x="${x}" y="${y + 32 + i * 14}" text-anchor="middle" font-size="12" font-weight="800" fill="${col}">${esc(s2)}</text>`; }); return d; };
      const arr = (d, t, tx, ty, anc) => `<path d="${d}" stroke="#8a5a10" stroke-width="2.4" fill="none" marker-end="url(#gwA)"/><text x="${tx}" y="${ty}" text-anchor="${anc || 'middle'}" font-size="12" font-weight="700" fill="#8a5a10">${esc(t || '')}</text>`;
      g += arr('M220 40Q180 22 140 40', R[4], 180, 22) + arr('M96 64Q66 104 62 150', R[5], 20, 112, 'start') + arr('M140 66Q200 104 222 150', R[6], 290, 112, 'end');
      g += node(240, 48, '#8a2a1a', R[0]) + node(118, 48, '#2a4a5a', R[1]) + node(60, 170, '#3a6a7a', R[2]) + node(236, 170, '#2f6a4a', R[3]);
      return `<svg viewBox="0 0 ${W} 236" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="gwA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a5a10"/></marker></defs>${g}</svg>`; },
    // go in the West, in seven steps
    // (text: the story's figL.tl — [year, what] × 7)
    gwTimeline: () => { const T = ((st('gowest').figL || {}).tl) || [], W = 300, RH = 50; let g = '', y = 24; const ys = [];
      T.forEach(([yr, nm], k) => { const col = k < 2 ? '#7a7468' : k < 5 ? '#2a4a5a' : '#2f6a4a', ln = rtWrap(nm || '', 210, 12); ys.push(y);
        g += `<circle cx="40" cy="${y}" r="8" fill="${col}"/><text x="62" y="${y - 3}" font-size="14" font-weight="800" fill="${col}">${esc(yr || '')}</text>`;
        ln.forEach((t, i) => { g += `<text x="62" y="${y + 14 + i * 15}" font-size="12" fill="#2b2a28">${esc(t)}</text>`; }); y += Math.max(RH, 22 + ln.length * 15 + 12); });
      return `<svg viewBox="0 0 ${W} ${y - 8}" role="img" style="font-family:inherit;direction:ltr"><path d="M40 24V${ys.length ? ys[ys.length - 1] : 24}" stroke="#d8cfb8" stroke-width="4"/>${g}</svg>`; },
    // four tetrahedral dice: how often each score comes (out of 16)
    // the knucklebone's four sides: a bone seen from that side, its value, and how often it lands so (≈10 % / ≈40 %, approximate)
    // (text: the story's figL.talus — [side 1, side 3, side 4, side 6, '≈40 %', '≈10 %', the Venus throw, the dog])
    diceTalus: () => { const L = ((st('dice').figL || {}).talus) || [], W = 300, RH = 58, V = [1, 3, 4, 6], P = [.1, .4, .4, .1]; let g = '';
      const bone = (cx, cy, k) => { const broad = k === 1 || k === 2, w = broad ? 46 : 40, h = broad ? 26 : 18;
        let s = `<path d="M${cx - w / 2} ${cy - h / 2 + 3}q${w / 4} -6 ${w / 2} -2q${w / 4} -6 ${w / 2} 2v${h - 6}q${-w / 4} 6 ${-w / 2} 2q${-w / 4} 6 ${-w / 2} -2z" fill="#efe4c8" stroke="#7a5a2a" stroke-width="1.6"/>`;
        if (k === 2 || k === 3) s += `<ellipse cx="${cx}" cy="${cy}" rx="${w / 5}" ry="${h / 4}" fill="#c8b088"/>`; else s += `<ellipse cx="${cx}" cy="${cy}" rx="${w / 6}" ry="${h / 6}" fill="#fff8e6"/>`;
        return s; };
      V.forEach((v, k) => { const y = 10 + k * RH;
        g += bone(36, y + 22, k) + `<circle cx="84" cy="${y + 22}" r="15" fill="#7a3a2a"/><text x="84" y="${y + 27.5}" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">${v}</text>`;
        g += `<text x="110" y="${y + 16}" font-size="12" font-weight="700" fill="#2b2a28"${diceRtl(L[k])}>${esc(L[k] || '')}</text>`;
        const bw = P[k] * 260; g += `<rect x="110" y="${y + 24}" width="${bw}" height="10" rx="3" fill="${P[k] > .2 ? '#7a3a2a' : '#d0a080'}"/><text x="${116 + bw}" y="${y + 33}" font-size="12" fill="#5a544a"${diceRtl(L[4])}>${esc(L[P[k] > .2 ? 4 : 5] || '')}</text>`; });
      let y = 10 + 4 * RH + 12;
      [[6, '#a0482a'], [7, '#5a544a']].forEach(([i, col], n) => { const ln = diceWrap(L[i], 250, 12);
        g += n === 0 ? `<g fill="${col}">${[0, 1, 2, 3].map(j => `<rect x="${6 + j * 7}" y="${y - 9}" width="5" height="9" rx="1.5"/>`).join('')}</g>` : `<circle cx="16" cy="${y - 4}" r="6" fill="${col}"/>`;
        ln.forEach((t, j) => { g += `<text x="40" y="${y + j * 16}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += ln.length * 16 + 8; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // two dice unfolded: the sevens (1–6, 2–5, 3–4 opposite) and the medieval 'primes' (1–2, 3–4, 5–6); faces that meet opposite share a colour
    // (text: the story's figL.sev — [sevens, the medieval order, 'the same colour faces opposite', the note])
    diceSevens: () => { const L = ((st('dice').figL || {}).sev) || [], W = 300, S = 30, C = ['#f0c070', '#a8c8e0', '#c0dca0'];
      const PIP = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.27, .22], [.73, .22], [.27, .5], [.73, .5], [.27, .78], [.73, .78]] };
      // the cross: up, left, centre, right, down, bottom — opposite pairs (up, down), (left, right), (centre, bottom)
      const net = (x0, y0, f) => { const pos = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]], pair = [0, 1, 2, 1, 0, 2]; let s = '';
        pos.forEach(([c, r], i) => { const x = x0 + c * S, y = y0 + r * S; s += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${C[pair[i]]}" stroke="#5a4636" stroke-width="1.4"/>`;
          PIP[f[i]].forEach(([a, b]) => { s += `<circle cx="${x + a * S}" cy="${y + b * S}" r="2.8" fill="${f[i] === 1 ? '#a03020' : '#2b2a28'}"/>`; }); }); return s; };
      let g = net(30, 10, [2, 3, 1, 4, 5, 6]) + net(180, 10, [3, 5, 1, 6, 4, 2]);
      const sub = ['1+6 · 2+5 · 3+4', '1+2 · 3+4 · 5+6'];
      [75, 225].forEach((cx, k) => { const ln = diceWrap(L[k], 140, 13); ln.forEach((t, j) => { g += `<text x="${cx}" y="${10 + 4 * S + 20 + j * 16}" text-anchor="middle" font-size="13" font-weight="800" fill="#2b2a28"${diceRtl(t) ? ' direction="rtl"' : ''}>${esc(t)}</text>`; });
        g += `<text x="${cx}" y="${10 + 4 * S + 20 + ln.length * 16}" text-anchor="middle" font-size="12" fill="#7a3a2a" style="direction:ltr">${sub[k]}</text>`; });
      let y = 10 + 4 * S + 20 + 2 * 16 + 30;
      g += C.map((c, i) => `<rect x="${8 + i * 9}" y="${y - 10}" width="8" height="10" fill="${c}" stroke="#5a4636" stroke-width=".8"/>`).join('');
      diceWrap(L[2], 250, 12).forEach((t, j) => { g += `<text x="40" y="${y + j * 16}" font-size="12" fill="#2b2a28">${esc(t)}</text>` }); y += diceWrap(L[2], 250, 12).length * 16 + 8;
      g += `<path d="M10 ${y - 4}h20" stroke="#7a3a2a" stroke-width="3" marker-end="url(#dcA)"/>`; const ln = diceWrap(L[3], 250, 12); ln.forEach((t, j) => { g += `<text x="40" y="${y + j * 16}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += (ln.length - 1) * 16 + 10;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="dcA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#7a3a2a"/></marker></defs>${g}</svg>`; },
    // the tools of chance in order: knucklebone, throw stick, cube, tetrahedron, nut, dice tower, the medieval order, the sevens
    // (text: the story's figL.tl — [date, what] × 8)
    diceTimeline: () => { const T = ((st('dice').figL || {}).tl) || [], W = 300, RH = 52; let g = `<path d="M30 26V${26 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      const cube = (cx, cy, s, n) => `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="3" fill="#f4efe2" stroke="#5a4636" stroke-width="1.4"/>` + (n === 1 ? `<circle cx="${cx}" cy="${cy}" r="2.6" fill="#a03020"/>` : `<circle cx="${cx - s / 4}" cy="${cy - s / 4}" r="2" fill="#2b2a28"/><circle cx="${cx}" cy="${cy}" r="2" fill="#2b2a28"/><circle cx="${cx + s / 4}" cy="${cy + s / 4}" r="2" fill="#2b2a28"/>`);
      const icon = (k, cx, cy) => [
        `<path d="M${cx - 16} ${cy - 6}q8 -6 16 -2q8 -6 16 2v12q-8 6 -16 2q-8 6 -16 -2z" fill="#efe4c8" stroke="#7a5a2a" stroke-width="1.5"/>`,
        `<path d="M${cx - 20} ${cy + 8}L${cx + 18} ${cy - 8}" stroke="#7a5a2a" stroke-width="7" stroke-linecap="round"/><path d="M${cx - 20} ${cy + 8}L${cx + 18} ${cy - 8}" stroke="#f4efe2" stroke-width="3" stroke-linecap="round"/>`,
        cube(cx, cy, 24, 3),
        `<path d="M${cx} ${cy - 13}L${cx + 14} ${cy + 11}H${cx - 14}z" fill="#3a3a3a" stroke="#1d1d1f" stroke-width="1.2"/><circle cx="${cx}" cy="${cy - 9}" r="2.2" fill="#fff"/>`,
        `<ellipse cx="${cx}" cy="${cy}" rx="10" ry="13" fill="#8a6a3a" stroke="#5a4020" stroke-width="1.4"/><path d="M${cx} ${cy - 12}V${cy + 12}" stroke="#5a4020" stroke-width="1"/>`,
        `<rect x="${cx - 9}" y="${cy - 15}" width="18" height="30" fill="#b08040" stroke="#5a4020" stroke-width="1.4"/><path d="M${cx - 9} ${cy - 15}l3 -4h12l3 4M${cx - 9} ${cy - 4}l12 4M${cx + 9} ${cy + 3}l-12 4" stroke="#5a4020" stroke-width="1.2" fill="none"/>`,
        cube(cx - 7, cy + 2, 18, 1) + `<text x="${cx + 10}" y="${cy + 6}" font-size="12" font-weight="800" fill="#5a544a">2</text>`,
        cube(cx - 7, cy + 2, 18, 1) + `<text x="${cx + 10}" y="${cy + 6}" font-size="12" font-weight="800" fill="#7a3a2a">6</text>`][k];
      T.forEach(([yr, nm], k) => { const yy = 26 + k * RH; g += `<circle cx="30" cy="${yy}" r="6" fill="#7a3a2a"/>` + icon(k, 74, yy);
        g += `<text x="108" y="${yy - 5}" font-size="13" font-weight="800" fill="#7a3a2a"${diceRtl(yr)}>${esc(yr || '')}</text>`;
        diceWrap(nm, 186, 12).slice(0, 2).forEach((t, j) => { g += `<text x="108" y="${yy + 11 + j * 14}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); });
      return `<svg viewBox="0 0 ${W} ${26 + RH * (T.length - 1) + 40}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (2026-11-27, story 68) places where games gathered: a card each — an icon (coffee cup, letter, go board, xiangqi piece, park tree), the place, the time, what happened
    // (text: the story's figL.map — [place, time, what] × 7, in the order Istanbul, London, Paris, Edinburgh, Japan, China, New York)
    clubsMap: () => { const R = ((st('clubs').figL || {}).map) || [], K = ['cup', 'cup', 'cup', 'letter', 'go', 'xq', 'park'], C = ['#7a4a2a', '#2a4a6a', '#6a2a3a', '#3a5a3a', '#5a4a20', '#a03020', '#2a5a4a'], W = 300; let g = '', y = 6;
      const ic = (t, x, cy, c) => { let s = `<rect x="${x - 18}" y="${cy - 18}" width="36" height="36" rx="8" fill="#fbf6ea" stroke="${c}" stroke-width="1.4"/>`;
        if (t === 'cup') s += `<path d="M${x - 10} ${cy - 5}h16v7a8 8 0 0 1 -16 0z" fill="#f4efe2" stroke="${c}" stroke-width="1.6"/><path d="M${x + 6} ${cy - 2}a4 4 0 0 1 0 7" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M${x - 5} ${cy - 9}q2 -3 0 -6M${x} ${cy - 9}q2 -3 0 -6" stroke="${c}" stroke-width="1.2" fill="none"/><path d="M${x - 12} ${cy + 12}h20" stroke="${c}" stroke-width="1.6"/>`;
        else if (t === 'letter') s += `<rect x="${x - 12}" y="${cy - 8}" width="24" height="16" fill="#f4efe2" stroke="${c}" stroke-width="1.6"/><path d="M${x - 12} ${cy - 8}l12 9 12 -9" fill="none" stroke="${c}" stroke-width="1.4"/>`;
        else if (t === 'go') { s += `<rect x="${x - 12}" y="${cy - 12}" width="24" height="24" fill="#e2c48a" stroke="#8a6a3a"/>`; for (let i = 1; i < 4; i++) s += `<path d="M${x - 12 + i * 6} ${cy - 12}v24M${x - 12} ${cy - 12 + i * 6}h24" stroke="#7a5a2a" stroke-width=".7"/>`; [[-6, -6, 1], [0, -6, 0], [0, 0, 1], [6, 6, 0]].forEach(([a, b, w]) => { s += `<circle cx="${x + a}" cy="${cy + b}" r="2.7" fill="${w ? '#1d1d1f' : '#fbf8f0'}" stroke="#1d1d1f" stroke-width=".5"/>`; }); }
        else if (t === 'xq') s += `<circle cx="${x}" cy="${cy}" r="12" fill="#f0dcb0" stroke="${c}" stroke-width="1.6"/><circle cx="${x}" cy="${cy}" r="9" fill="none" stroke="${c}" stroke-width=".8"/><text x="${x}" y="${cy + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="${c}" style="font-family:serif">帥</text>`;
        else s += `<circle cx="${x - 5}" cy="${cy - 5}" r="8" fill="#6a9a5a"/><path d="M${x - 5} ${cy + 2}v9" stroke="#5a4020" stroke-width="2"/><rect x="${x + 1}" y="${cy + 1}" width="12" height="4" fill="#9a9a9a"/><path d="M${x + 3} ${cy + 5}v6M${x + 11} ${cy + 5}v6" stroke="#7a7a7a" stroke-width="1.5"/>`;
        return s; };
      R.forEach(([pl, tm, wh], k) => { const c = C[k], ln = diceWrap(wh, 228, 12), h = 34 + ln.length * 15;
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${h}" rx="10" fill="${c}" opacity=".08"/>` + ic(K[k], 28, y + h / 2, c);
        g += `<text x="56" y="${y + 19}" font-size="14" font-weight="800" fill="${c}"${diceRtl(pl)}>${esc(pl)}</text>`;
        g += `<text x="${W - 12}" y="${y + 19}" font-size="12" font-weight="700" fill="#5a544a"${diceRtl(tm) ? ' direction="rtl"' : ' text-anchor="end"'}>${esc(tm)}</text>`;
        ln.forEach((t, j) => { g += `<text x="56" y="${y + 37 + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; });
        y += h + 6; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // a room where games gather, imagined: the door where the seat fee is paid ①, tables with boards and clocks ②, the blitz table ③ with a ring of onlookers ④
    // (text: the story's figL.room — [① the door, ② boards and clocks, ③ the blitz table, ④ onlookers, the onlooker's rule])
    clubsRoom: () => { const L = ((st('clubs').figL || {}).room) || [], W = 300; let g = '';
      g += `<rect x="8" y="8" width="284" height="200" rx="6" fill="#f6efe0" stroke="#6a5a40" stroke-width="2"/><rect x="8" y="176" width="70" height="32" fill="#c8a870" stroke="#6a5a40" stroke-width="1.4"/><path d="M118 208h44" stroke="#f6efe0" stroke-width="4"/><path d="M118 208a22 22 0 0 1 22 -22" stroke="#6a5a40" stroke-width="1" fill="none" stroke-dasharray="3 2"/>`;
      const table = (cx, cy, hot) => { let s = `<rect x="${cx - 24}" y="${cy - 17}" width="48" height="34" rx="4" fill="#a8825a" stroke="#5a4636"/><rect x="${cx - 12}" y="${cy - 12}" width="24" height="24" fill="#f4e6c8"/>`;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) s += `<rect x="${cx - 12 + i * 6}" y="${cy - 12 + j * 6}" width="6" height="6" fill="#7a5a3a"/>`;
        s += `<rect x="${cx + 14}" y="${cy - 5}" width="9" height="10" rx="2" fill="${hot ? '#c0392b' : '#2b2a28'}"/><circle cx="${cx - 34}" cy="${cy}" r="7" fill="#7a8aa0"/><circle cx="${cx + 34}" cy="${cy}" r="7" fill="#7a8aa0"/>`; return s; };
      [[66, 52], [156, 52], [246, 52], [156, 134], [246, 134]].forEach(([x, yy]) => { g += table(x, yy, false); });
      g += table(66, 128, true); [[-30, -30], [-8, -36], [16, -34], [36, -26], [44, 14]].forEach(([a, b]) => { g += `<circle cx="${66 + a}" cy="${128 + b}" r="6" fill="#d0a060" stroke="#8a5a20"/>`; });
      const num = (n, x, yy) => `<circle cx="${x}" cy="${yy}" r="9" fill="#2f5f9e"/><text x="${x}" y="${yy + 4.5}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${n}</text>`;
      g += num(1, 140, 194) + num(2, 200, 92) + num(3, 92, 160) + num(4, 120, 96);
      let y = 234; [0, 1, 2, 3].forEach(i => { const ln = diceWrap(L[i], 254, 12); g += num(i + 1, 16, y - 4); ln.forEach((t, j) => { g += `<text x="34" y="${y + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += ln.length * 15 + 8; });
      const ln = diceWrap(L[4], 262, 12); g += `<path d="M8 ${y - 14}h284" stroke="#d8cfb8"/>`; y += 4; ln.forEach((t, j) => { g += `<text x="16" y="${y + j * 15}" font-size="12" font-weight="700" fill="#8a3a2a"${diceRtl(t)}>${esc(t)}</text>`; }); y += (ln.length - 1) * 15 + 10;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the places in time: Istanbul's coffeehouses, the Régence, Slaughter's, the letters between Edinburgh and London, Morphy in Paris, the Régence closes, chess on the internet, go on the internet
    // (text: the story's figL.tl — [year, what] × 8)
    clubsTimeline: () => { const T = ((st('clubs').figL || {}).tl) || [], W = 300, RH = 48, C = ['#7a4a2a', '#6a2a3a', '#2a4a6a', '#3a5a3a', '#6a2a3a', '#6a2a3a', '#2f5f9e', '#2f5f9e'];
      let g = `<path d="M30 24V${24 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      T.forEach(([yr, nm], k) => { const yy = 24 + k * RH; g += `<circle cx="30" cy="${yy}" r="8" fill="${C[k]}"/>`;
        g += `<text x="50" y="${yy - 4}" font-size="13" font-weight="800" fill="${C[k]}"${diceRtl(yr)}>${esc(yr || '')}</text>`;
        diceWrap(nm, 240, 12).slice(0, 2).forEach((t, j) => { g += `<text x="50" y="${yy + 12 + j * 14}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); });
      return `<svg viewBox="0 0 ${W} ${24 + RH * (T.length - 1) + 36}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the bagh-chal board at the start: the four tigers on the corners, the goats waiting beside the board (20, placed one by one)
    // (text: the story's figL.board — [the tigers, the goats, how pieces sit and move])
    huntBoard: () => { const L = ((st('hunt').figL || {}).board) || [], W = 300, C = 52, x0 = 46, y0 = 22; let g = `<rect x="${x0 - 30}" y="${y0 - 16}" width="${C * 4 + 60}" height="${C * 4 + 32}" rx="10" fill="#d8b878" stroke="#8a6a32" stroke-width="2"/>` + huntLattice(x0, y0, C, 5, '#5a3e1a');
      [[0, 0], [4, 0], [0, 4], [4, 4]].forEach(([c, r]) => { g += huntTiger(x0 + c * C, y0 + r * C, 13); });
      let y = y0 + C * 4 + 46;
      g += huntTiger(22, y - 4, 9) + `<text x="40" y="${y}" font-size="13" font-weight="800" fill="#6a3010">× 4</text>`;
      diceWrap(L[0], 200, 12).forEach((t, j) => { g += `<text x="82" y="${y + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += Math.max(1, diceWrap(L[0], 200, 12).length) * 15 + 12;
      g += huntGoat(22, y - 4, 9) + `<text x="40" y="${y}" font-size="13" font-weight="800" fill="#5a544a">× 20</text>`;
      diceWrap(L[1], 200, 12).forEach((t, j) => { g += `<text x="82" y="${y + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += Math.max(1, diceWrap(L[1], 200, 12).length) * 15 + 12;
      g += `<circle cx="22" cy="${y - 4}" r="3" fill="#5a3e1a"/><path d="M12 ${y - 4}h20" stroke="#5a3e1a" stroke-width="1.8"/>`;
      const ln = diceWrap(L[2], 250, 12); ln.forEach((t, j) => { g += `<text x="40" y="${y + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += (ln.length - 1) * 15 + 10;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // three small pieces of the lattice: ① the tiger jumps a goat to the empty point beyond and takes it; ② a goat with another behind it cannot be jumped;
    // ③ goats close every way out and the tiger cannot move — then the two ways to win
    // (text: the story's figL.jump — [①, ②, ③, the tigers win, the goats win])
    huntJump: () => { const L = ((st('hunt').figL || {}).jump) || [], W = 300, C = 32; let g = '', y = 8;
      const panel = (k, py) => { const x0 = 18, y0 = py + 14; let s = `<rect x="4" y="${py}" width="${C * 2 + 30}" height="${C * 2 + 28}" rx="8" fill="#ecd8a8"/>` + huntLattice(x0 + 1, y0, C, 3, '#7a5a32');
        const P = (c, r) => [x0 + 1 + c * C, y0 + r * C];
        if (k === 0) { s += huntTiger(...P(0, 2), 10) + huntGoat(...P(1, 1), 10, .45) + `<path d="M${P(0, 2)[0] + 6} ${P(0, 2)[1] - 14}Q${P(1, 1)[0] - 16} ${P(1, 1)[1] - 22} ${P(2, 0)[0] - 8} ${P(2, 0)[1] + 2}" fill="none" stroke="#c0392b" stroke-width="2.4" marker-end="url(#hjA)"/>` + `<circle cx="${P(2, 0)[0]}" cy="${P(2, 0)[1]}" r="10" fill="none" stroke="#c0392b" stroke-width="1.6" stroke-dasharray="3 2"/><path d="M${P(1, 1)[0] - 6} ${P(1, 1)[1] - 6}l12 12M${P(1, 1)[0] + 6} ${P(1, 1)[1] - 6}l-12 12" stroke="#c0392b" stroke-width="2.4"/>`; }
        if (k === 1) { s += huntTiger(...P(0, 1), 10) + huntGoat(...P(1, 1), 10) + huntGoat(...P(2, 1), 10) + `<path d="M${P(0, 1)[0] + 4} ${P(0, 1)[1] - 16}h${C * 2 - 8}" stroke="#7a7a7a" stroke-width="2" stroke-dasharray="4 3"/><path d="M${P(2, 1)[0] - 5} ${P(2, 1)[1] - 27}l10 10M${P(2, 1)[0] + 5} ${P(2, 1)[1] - 27}l-10 10" stroke="#c0392b" stroke-width="2.4"/>`; }
        if (k === 2) { s += huntTiger(...P(0, 0), 10); [[1, 0], [0, 1], [1, 1], [2, 0], [0, 2], [2, 2]].forEach(([c, r]) => { s += huntGoat(...P(c, r), 10); }); }
        return s + `<circle cx="${C * 2 + 34}" cy="${py + 12}" r="9" fill="#2f5f9e"/><text x="${C * 2 + 34}" y="${py + 16.5}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${k + 1}</text>`; };
      [0, 1, 2].forEach(k => { const h = C * 2 + 28; g += panel(k, y); const ln = diceWrap(L[k], W - C * 2 - 56, 12), ty = y + h / 2 - (ln.length - 1) * 7.5 + 4;
        ln.forEach((t, j) => { g += `<text x="${C * 2 + 50}" y="${ty + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += h + 10; });
      y += 10; [[3, 'tiger'], [4, 'goat']].forEach(([i, w]) => { g += w === 'tiger' ? huntTiger(16, y - 4, 8) : huntGoat(16, y - 4, 8); const ln = diceWrap(L[i], 254, 12); ln.forEach((t, j) => { g += `<text x="32" y="${y + j * 15}" font-size="12" font-weight="700" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += ln.length * 15 + 8; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="hjA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>${g}</svg>`; },
    // the family around the Bay of Bengal and beyond: a card each with the name, then the place and the animals, and a row of pieces (hunters, then prey)
    // (text: the story's figL.map — [name, place, animals] × 7 in the order of N below)
    huntMap: () => { const R = ((st('hunt').figL || {}).map) || [], N = [[4, 20], [3, 15], [2, 20], [3, 15], [2, 24], [5, 15], [1, 18]], C = ['#8a4a1a', '#6a3a5a', '#2a5a6a', '#3a5a3a', '#7a2a2a', '#2a4a7a', '#5a4a20'], W = 300; let g = '', y = 6;
      R.forEach(([nm, pl, an], k) => { const c = C[k], [a, b] = N[k] || [0, 0], ln = diceWrap(pl + ' · ' + an, 270, 12), h = 44 + ln.length * 15;
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${h}" rx="10" fill="${c}" opacity=".08"/>`;
        g += `<text x="14" y="${y + 19}" font-size="14" font-weight="800" fill="${c}"${diceRtl(nm)}>${esc(nm)}</text>`;
        ln.forEach((t, j) => { g += `<text x="14" y="${y + 36 + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; });
        const dy = y + h - 9; let x = 16; for (let i = 0; i < a; i++) { g += `<circle cx="${x}" cy="${dy}" r="4.2" fill="#d0782a" stroke="#6a3010"/>`; x += 10; } x += 6; for (let i = 0; i < b; i++) { g += `<circle cx="${x}" cy="${dy}" r="4" fill="#fbf6ea" stroke="#8a7a5a"/>`; x += 9.4; }
        y += h + 6; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (2026-11-27, story 75) the five throws of yut: four half-round sticks, flat side (light, with marks) or round side (dark) up;
    // steps, the animal, and how often each comes if a stick showed either side half the time (4, 6, 4, 1, 1 in 16 — real sticks differ a little)
    // (text: the story's figL.thr — [name, animal] × 5 in the order do, gae, geol, yut, mo; figL.thrN — the note)
    yutThrows: () => { const F = st('yut').figL || {}, R = F.thr || [], W = 300, RH = 50, N = [4, 6, 4, 1, 1], FL = [1, 2, 3, 4, 0]; let g = '';
      const stick = (x, y, flat) => flat ? `<rect x="${x}" y="${y}" width="9" height="34" rx="4" fill="#f2e2bc" stroke="#8a6a3a" stroke-width="1.2"/><path d="M${x + 2.5} ${y + 9}l4 4M${x + 6.5} ${y + 9}l-4 4M${x + 2.5} ${y + 21}l4 4M${x + 6.5} ${y + 21}l-4 4" stroke="#8a4a1a" stroke-width="1"/>` : `<rect x="${x}" y="${y}" width="9" height="34" rx="4.5" fill="#9a6a3a" stroke="#5a3a1a" stroke-width="1.2"/><path d="M${x + 3} ${y + 4}v26" stroke="#c89a68" stroke-width="1.4" opacity=".7"/>`;
      R.forEach(([nm, an], k) => { const y = 8 + k * RH; for (let i = 0; i < 4; i++) g += stick(10 + i * 13, y, i < FL[k]);
        g += `<circle cx="78" cy="${y + 17}" r="12" fill="#7a2a2a"/><text x="78" y="${y + 22}" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">${k + 1}</text>`;
        g += `<text x="98" y="${y + 13}" font-size="14" font-weight="800" fill="#2b2a28"${diceRtl(nm)}>${esc(nm || '')}</text><text x="98" y="${y + 30}" font-size="12" fill="#5a544a"${diceRtl(an)}>${esc(an || '')}</text>`;
        const bw = N[k] * 12; g += `<rect x="${W - 12 - 120}" y="${y + 11}" width="${bw}" height="12" rx="3" fill="${N[k] > 4 ? '#7a2a2a' : '#c08a6a'}"/><text x="${W - 12}" y="${y + 21}" text-anchor="end" font-size="12" font-weight="700" fill="#2b2a28">${N[k]}/16</text>`; });
      let y = 8 + 5 * RH + 10; diceWrap(F.thrN, 280, 12).forEach((t, j) => { g += `<text x="10" y="${y + j * 15}" font-size="12" fill="#5a544a"${diceRtl(t)}>${esc(t)}</text>`; }); y += diceWrap(F.thrN, 280, 12).length * 15;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the yut board: 29 points — 20 round the square (five a side) and two diagonals through the centre; pieces start and finish at the bottom-right corner,
    // go up the right side, and may cut in when they stop exactly on a corner or the centre
    // (text: the story's figL.board — [start and finish, the long way round, a short cut, the shortest way, stacking])
    yutBoard: () => { const L = ((st('yut').figL || {}).board) || [], W = 300, x0 = 50, y0 = 18, S = 200, st5 = S / 5; let g = '';
      const P = []; for (let i = 0; i <= 5; i++) { P.push([x0 + S, y0 + S - i * st5]); } for (let i = 1; i <= 5; i++) P.push([x0 + S - i * st5, y0]); for (let i = 1; i <= 5; i++) P.push([x0, y0 + i * st5]); for (let i = 1; i <= 4; i++) P.push([x0 + i * st5, y0 + S]);
      const c = [x0 + S / 2, y0 + S / 2], D = []; [[x0 + S, y0], [x0, y0], [x0, y0 + S], [x0 + S, y0 + S]].forEach(([cx, cy]) => { for (let t = 1; t <= 2; t++) D.push([cx + (c[0] - cx) * t / 3, cy + (c[1] - cy) * t / 3]); });
      g += `<rect x="${x0 - 22}" y="${y0 - 14}" width="${S + 44}" height="${S + 28}" rx="10" fill="#f0e0b8" stroke="#8a6a3a" stroke-width="1.5"/>`;
      g += `<path d="M${x0} ${y0}L${x0 + S} ${y0 + S}M${x0 + S} ${y0}L${x0} ${y0 + S}" stroke="#c8a870" stroke-width="1.5" stroke-dasharray="3 3"/>`;
      g += `<path d="M${x0 + S} ${y0 + S}V${y0}H${x0}V${y0 + S}H${x0 + S}" fill="none" stroke="#2f5f9e" stroke-width="3" opacity=".55" marker-end="url(#ytA)"/>`;
      g += `<path d="M${x0 + S} ${y0 + S}V${y0}L${c[0]} ${c[1]}L${x0 + S - 4} ${y0 + S - 4}" fill="none" stroke="#c0392b" stroke-width="3.2" marker-end="url(#ytB)"/>`;
      g += `<path d="M${x0 + S} ${y0}L${x0 + 6} ${y0 + S - 6}" fill="none" stroke="#2f8a4a" stroke-width="2.4" stroke-dasharray="6 4" opacity=".9"/>`;
      P.forEach(([x, y], i) => { const big = [0, 5, 10, 15].includes(i); g += `<circle cx="${x}" cy="${y}" r="${big ? 9 : 6}" fill="${big ? '#7a2a2a' : '#5a3a1a'}" stroke="#f0e0b8" stroke-width="1.5"/>`; });
      D.forEach(([x, y]) => { g += `<circle cx="${x}" cy="${y}" r="6" fill="#5a3a1a" stroke="#f0e0b8" stroke-width="1.5"/>`; }); g += `<circle cx="${c[0]}" cy="${c[1]}" r="9" fill="#7a2a2a" stroke="#f0e0b8" stroke-width="1.5"/>`;
      g += `<circle cx="${x0 + S}" cy="${y0 + S}" r="14" fill="none" stroke="#c0392b" stroke-width="2.4"/>`;
      // two stacked pieces riding together on the right side
      g += `<circle cx="${x0 + S + 2}" cy="${y0 + S - 2 * st5 + 3}" r="8" fill="#1d1d1f"/><circle cx="${x0 + S - 2}" cy="${y0 + S - 2 * st5 - 3}" r="8" fill="#1d1d1f" stroke="#f0e0b8" stroke-width="1.5"/>`;
      let y = y0 + S + 34; const leg = [`<circle cx="18" cy="${0}" r="8" fill="none" stroke="#c0392b" stroke-width="2.2"/>`, `<path d="M6 0h24" stroke="#2f5f9e" stroke-width="3" opacity=".55"/>`, `<path d="M6 0h24" stroke="#c0392b" stroke-width="3.2"/>`, `<path d="M6 0h24" stroke="#2f8a4a" stroke-width="2.4" stroke-dasharray="6 4"/>`, `<circle cx="16" cy="2" r="6" fill="#1d1d1f"/><circle cx="21" cy="-3" r="6" fill="#1d1d1f" stroke="#fff" stroke-width="1"/>`];
      L.forEach((t, i) => { const ln = diceWrap(t, 252, 12); g += `<g transform="translate(0 ${y - 4})">${leg[i] || ''}</g>`; ln.forEach((s, j) => { g += `<text x="40" y="${y + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(s)}>${esc(s)}</text>`; }); y += ln.length * 15 + 8; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="ytA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f5f9e"/></marker><marker id="ytB" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>${g}</svg>`; },
    // tools that count how many land face up: yut sticks, senet's throw sticks, the Ur tetrahedra, pachisi's cowries
    // (text: the story's figL.cmp — [name, place, the rule] × 4)
    yutCompare: () => { const R = ((st('yut').figL || {}).cmp) || [], W = 300; let g = '', y = 6;
      const ic = (k, x, cy) => { let s = '';
        if (k === 0) for (let i = 0; i < 4; i++) s += `<rect x="${x + i * 9}" y="${cy - 15}" width="7" height="30" rx="3.5" fill="${i < 2 ? '#f2e2bc' : '#9a6a3a'}" stroke="#5a3a1a"/>`;
        if (k === 1) for (let i = 0; i < 4; i++) s += `<rect x="${x + i * 9}" y="${cy - 15}" width="7" height="30" rx="1.5" fill="${i < 3 ? '#fbf8f0' : '#3a3a3a'}" stroke="#5a5040"/>`;
        if (k === 2) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const px = x + 4 + i * 16, py = cy - 12 + j * 14; s += `<path d="M${px + 6} ${py}L${px + 13} ${py + 12}H${px - 1}z" fill="#3a3a3a"/>` + ((i + j) % 2 ? `<circle cx="${px + 6}" cy="${py + 3}" r="1.8" fill="#fff"/>` : ''); }
        if (k === 3) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const px = x + 5 + i * 11, py = cy - 8 + j * 15; s += `<ellipse cx="${px}" cy="${py}" rx="5" ry="6.5" fill="#f4ecd8" stroke="#8a7a5a"/>` + ((i + j) % 2 ? `<path d="M${px} ${py - 5}v10" stroke="#8a7a5a" stroke-width="1.4"/>` : ''); }
        return s; };
      R.forEach(([nm, pl, ru], k) => { const ln = diceWrap(ru, 220, 12), h = Math.max(46, 30 + ln.length * 15);
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${h}" rx="10" fill="${k ? '#5a544a' : '#7a2a2a'}" opacity=".07"/>` + ic(k, 12, y + h / 2);
        g += `<text x="62" y="${y + 18}" font-size="13" font-weight="800" fill="${k ? '#2b2a28' : '#7a2a2a'}"${diceRtl(nm + pl)}>${esc(nm)} · ${esc(pl)}</text>`;
        ln.forEach((t, j) => { g += `<text x="62" y="${y + 35 + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += h + 6; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (2026-11-27, story 79) seega, 5 × 5: holes in the sand, twelve pieces a side placed two at a time, the centre left empty;
    // the first move goes into the centre, then pieces step across or down one hole
    // (text: the story's figL.board — [placing, the first move, how pieces move])
    seegaBoard: () => { const L = ((st('seega').figL || {}).board) || [], W = 300, C = 44, x0 = 62, y0 = 22; let g = `<rect x="${x0 - 30}" y="${y0 - 18}" width="${C * 4 + 60}" height="${C * 4 + 36}" rx="16" fill="#e8d2a2"/>`;
      const P = (c, r) => [x0 + c * C, y0 + r * C];
      // a filled board: 12 light, 12 dark, the centre empty (an arbitrary but even mix)
      const D = '1001100101100110000110011'.split('');
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const [x, y] = P(c, r); g += `<ellipse cx="${x}" cy="${y + 2}" rx="16" ry="14" fill="#b89058"/><ellipse cx="${x}" cy="${y}" rx="15" ry="12.5" fill="#9a7440"/>`;
        if (c === 2 && r === 2) { g += `<path d="M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12" stroke="#5a3a1a" stroke-width="2"/>`; continue; }
        const dark = D[r * 5 + c] === '1'; g += `<circle cx="${x}" cy="${y - 1}" r="11" fill="${dark ? '#2b2a28' : '#f4ecd8'}" stroke="${dark ? '#000' : '#8a7a5a'}" stroke-width="1.2"/>`; }
      const [cx, cy] = P(2, 2), [fx, fy] = P(2, 1); g += `<path d="M${fx + 15} ${fy + 4}Q${cx + 26} ${cy - 22} ${cx + 12} ${cy - 6}" fill="none" stroke="#c0392b" stroke-width="2.6" marker-end="url(#sgA)"/>`;
      let y = y0 + C * 4 + 40; const ic = [`<circle cx="14" cy="-4" r="7" fill="#f4ecd8" stroke="#8a7a5a"/><circle cx="26" cy="-4" r="7" fill="#2b2a28"/>`, `<path d="M8 -4h20" stroke="#c0392b" stroke-width="2.6" marker-end="url(#sgA)"/>`, `<path d="M18 -14v20M8 -4h20" stroke="#5a3a1a" stroke-width="2"/>`];
      L.forEach((t, i) => { const ln = diceWrap(t, 250, 12); g += `<g transform="translate(0 ${y})">${ic[i] || ''}</g>`; ln.forEach((s, j) => { g += `<text x="40" y="${y + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(s)}>${esc(s)}</text>`; }); y += ln.length * 15 + 8; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="sgA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>${g}</svg>`; },
    // capture by enclosing: ① a piece moves up and an enemy is caught between two (taken); ② a piece that moves in between two enemies is safe;
    // ③ one move can catch two at once (both sides)
    // (text: the story's figL.cap — [①, ②, ③])
    seegaCapture: () => { const L = ((st('seega').figL || {}).cap) || [], W = 300, C = 30; let g = '', y = 6;
      const panel = (k, py) => { const x0 = 20, y0 = py + 16; let s = `<rect x="4" y="${py}" width="${C * 4 + 32}" height="${C * 2 + 32}" rx="10" fill="#e8d2a2"/>`;
        for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) s += `<ellipse cx="${x0 + c * C}" cy="${y0 + r * C}" rx="10" ry="8.5" fill="#9a7440"/>`;
        const pc = (c, r, dark, op) => `<circle cx="${x0 + c * C}" cy="${y0 + r * C - 1}" r="8" fill="${dark ? '#2b2a28' : '#f4ecd8'}" stroke="${dark ? '#000' : '#8a7a5a'}" stroke-width="1.1"${op ? ` opacity="${op}"` : ''}/>`;
        const arrow = (c1, r1, c2, r2, col) => `<path d="M${x0 + c1 * C} ${y0 + r1 * C}L${x0 + c2 * C + (c1 - c2) * 9} ${y0 + r2 * C + (r1 - r2) * 9}" stroke="${col}" stroke-width="2.4" marker-end="url(#sgB)"/>`;
        const X = (c, r) => `<path d="M${x0 + c * C - 7} ${y0 + r * C - 8}l14 14M${x0 + c * C + 7} ${y0 + r * C - 8}l-14 14" stroke="#c0392b" stroke-width="2.4"/>`;
        if (k === 0) { s += pc(0, 1, 1) + pc(1, 1, 0, .45) + X(1, 1) + pc(2, 1, 1) + pc(2, 2, 1, .3) + arrow(2, 2, 2, 1, '#2b2a28'); }
        if (k === 1) { s += pc(1, 1, 0) + pc(3, 1, 0) + pc(2, 1, 1) + pc(2, 2, 1, .3) + arrow(2, 2, 2, 1, '#2f6a4a') + `<circle cx="${x0 + 2 * C}" cy="${y0 + C - 1}" r="12" fill="none" stroke="#2f6a4a" stroke-width="2"/>`; }
        if (k === 2) { s += pc(0, 1, 1) + pc(1, 1, 0, .45) + X(1, 1) + pc(3, 1, 0, .45) + X(3, 1) + pc(4, 1, 1) + pc(2, 1, 1) + pc(2, 2, 1, .3) + arrow(2, 2, 2, 1, '#2b2a28'); }
        return s + `<circle cx="${C * 4 + 30}" cy="${py + 12}" r="9" fill="#2f5f9e"/><text x="${C * 4 + 30}" y="${py + 16.5}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${k + 1}</text>`; };
      [0, 1, 2].forEach(k => { const h = C * 2 + 32; g += panel(k, y); const ln = diceWrap(L[k], W - C * 4 - 50, 12), ty = y + h / 2 - (ln.length - 1) * 7.5 + 4;
        ln.forEach((t, j) => { g += `<text x="${C * 4 + 46}" y="${ty + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += h + 10; });
      return `<svg viewBox="0 0 ${W} ${y - 4}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="sgB" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5a544a"/></marker></defs>${g}</svg>`; },
    // tâb: a board four rows wide, each side's pieces in its own outer row; four half-round sticks, counted by the white (flat) sides up:
    // 1 = tâb, 2, 3, 4, none = 6; tâb, 4 and 6 throw again
    // (text: the story's figL.tab — [your row, the other row, the middle rows, 'throw again', a piece starts only with a tâb])
    tabBoard: () => { const F = st('seega').figL || {}, L = F.tab || [], W = 300, n = 9, C = 28, x0 = 24, y0 = 14; let g = `<rect x="${x0 - 8}" y="${y0 - 8}" width="${C * n + 16}" height="${C * 4 + 16}" rx="8" fill="#e8d2a2"/>`;
      for (let r = 0; r < 4; r++) for (let c = 0; c < n; c++) g += `<rect x="${x0 + c * C + 1}" y="${y0 + r * C + 1}" width="${C - 2}" height="${C - 2}" rx="3" fill="${r === 0 || r === 3 ? '#c8a468' : '#d8bc84'}"/>`;
      for (let c = 0; c < n; c++) { g += `<circle cx="${x0 + c * C + C / 2}" cy="${y0 + C / 2}" r="8.5" fill="#2b2a28"/><circle cx="${x0 + c * C + C / 2}" cy="${y0 + 3 * C + C / 2}" r="8.5" fill="#f4ecd8" stroke="#8a7a5a"/>`; }
      let y = y0 + 4 * C + 26;
      [[0, '#f4ecd8'], [1, '#2b2a28'], [2, '#d8bc84']].forEach(([i, col]) => { g += `<rect x="10" y="${y - 11}" width="16" height="12" rx="2" fill="${col}" stroke="#8a7a5a"/>`; diceWrap(L[i], 250, 12).forEach((t, j) => { g += `<text x="34" y="${y + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += diceWrap(L[i], 250, 12).length * 15 + 6; });
      y += 8; const V = [[1, 1, true], [2, 2, false], [3, 3, false], [4, 4, true], [0, 6, true]];
      V.forEach(([wh, mv, again], k) => { const x = 10 + k * 58; for (let i = 0; i < 4; i++) g += `<rect x="${x + i * 9}" y="${y}" width="7" height="30" rx="3.5" fill="${i < wh ? '#fbf8f0' : '#8a6a3a'}" stroke="#5a3a1a"/>`;
        g += `<text x="${x + 17}" y="${y + 50}" text-anchor="middle" font-size="15" font-weight="800" fill="#7a2a2a">${mv}</text>` + (again ? `<path d="M${x + 33} ${y + 41}a6 6 0 1 1 -3 -5" fill="none" stroke="#2f6a4a" stroke-width="2" marker-end="url(#tbA)"/>` : ''); });
      y += 72; g += `<path d="M14 ${y - 9}a6 6 0 1 1 -3 -5" fill="none" stroke="#2f6a4a" stroke-width="2" marker-end="url(#tbA)"/>`; diceWrap(L[3], 260, 12).forEach((t, j) => { g += `<text x="30" y="${y + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); y += diceWrap(L[3], 260, 12).length * 15 + 6;
      const ln = diceWrap(L[4], 280, 12); ln.forEach((t, j) => { g += `<text x="10" y="${y + j * 15}" font-size="12" font-weight="700" fill="#7a2a2a"${diceRtl(t)}>${esc(t)}</text>`; }); y += (ln.length - 1) * 15 + 10;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="tbA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6a4a"/></marker></defs>${g}</svg>`; },
    // (2026-11-27, story 84) the boards to one scale, each square drawn from the same corner: 9, 12, 15, 19, 25 and 36 a side,
    // with the pieces of both sides together (40, 92, 130, 192, 354, 804)
    // (text: the story's figL.sizes — six names in that order; figL.pc — the note on the piece counts)
    bsSizes: () => { const F = st('bigshogi').figL || {}, N = F.sizes || [], W = 300, U = 7, x0 = 20, y0 = 14, S = [9, 12, 15, 19, 25, 36], P = [40, 92, 130, 192, 354, 804], C = ['#c0392b', '#d07a20', '#b0902a', '#4a8a4a', '#2a6a9a', '#5a3a8a']; let g = '';
      [...S].reverse().forEach((n, r) => { const k = S.length - 1 - r, s = n * U; g += `<rect x="${x0}" y="${y0}" width="${s}" height="${s}" fill="${k === S.length - 1 ? '#f4e6c8' : 'none'}" stroke="${C[k]}" stroke-width="${k ? 2 : 2.6}"/>`; });
      for (let i = 1; i < 9; i++) g += `<path d="M${x0 + i * U} ${y0}v${9 * U}M${x0} ${y0 + i * U}h${9 * U}" stroke="#c0392b" stroke-width=".5" opacity=".6"/>`;
      let y = y0 + 36 * U + 26;
      S.forEach((n, k) => { g += `<rect x="12" y="${y - 10}" width="12" height="12" fill="none" stroke="${C[k]}" stroke-width="2.4"/><text x="32" y="${y}" font-size="12" font-weight="800" fill="#2b2a28"${diceRtl(N[k])}>${esc(N[k] || '')}</text><text x="${W - 12}" y="${y}" text-anchor="end" font-size="12" fill="#5a544a" style="direction:ltr">${n}×${n} · ${P[k]}</text>`; y += 19; });
      diceWrap(F.pc, 280, 12).forEach((t, j) => { g += `<text x="12" y="${y + 4 + j * 15}" font-size="12" fill="#5a544a"${diceRtl(t)}>${esc(t)}</text>`; }); y += diceWrap(F.pc, 280, 12).length * 15 + 6;
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // the lion of chu shogi: any square within two (the eight next to it and the sixteen beyond), jumping if need be;
    // igui — take a piece next to it and come back without moving; two steps in one turn
    // (text: the story's figL.lion — [the next squares, the squares two away, igui, two moves in one, jitto])
    bsLion: () => { const L = ((st('bigshogi').figL || {}).lion) || [], W = 300, C = 30, x0 = 18, y0 = 10; let g = '';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const d = Math.max(Math.abs(r - 2), Math.abs(c - 2)); g += `<rect x="${x0 + c * C}" y="${y0 + r * C}" width="${C}" height="${C}" fill="${d === 0 ? '#e8c88a' : d === 1 ? '#c0392b' : '#f0b8a8'}" opacity="${d === 0 ? 1 : d === 1 ? .55 : .55}" stroke="#8a6a3a" stroke-width="1"/>`; }
      const cx = x0 + 2.5 * C, cy = y0 + 2.5 * C; g += `<path d="M${cx - 11} ${cy + 12}L${cx - 13} ${cy - 6}L${cx} ${cy - 14}L${cx + 13} ${cy - 6}L${cx + 11} ${cy + 12}z" fill="#f4e0b0" stroke="#5a3a1a" stroke-width="1.2"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="12" font-weight="800" fill="#1d1d1f" style="font-family:serif">獅</text>`;
      // igui on the right: the lion takes the piece next to it and stays where it is
      const ix = x0 + 5 * C + 30, iy = y0 + 1.5 * C; let s2 = '';
      for (let c = 0; c < 2; c++) s2 += `<rect x="${ix + c * C}" y="${iy}" width="${C}" height="${C}" fill="${c ? '#c0392b' : '#e8c88a'}" opacity="${c ? .55 : 1}" stroke="#8a6a3a"/>`;
      s2 += `<path d="M${ix + C / 2 - 9} ${iy + C / 2 + 10}L${ix + C / 2 - 11} ${iy + C / 2 - 4}L${ix + C / 2} ${iy + C / 2 - 11}L${ix + C / 2 + 11} ${iy + C / 2 - 4}L${ix + C / 2 + 9} ${iy + C / 2 + 10}z" fill="#f4e0b0" stroke="#5a3a1a"/>`;
      s2 += `<path d="M${ix + 1.5 * C - 7} ${iy + C / 2 - 7}l14 14M${ix + 1.5 * C + 7} ${iy + C / 2 - 7}l-14 14" stroke="#1d1d1f" stroke-width="2.4"/>`;
      s2 += `<path d="M${ix + C / 2 + 4} ${iy - 4}Q${ix + 1.5 * C} ${iy - 22} ${ix + 1.5 * C + 8} ${iy + 4}" fill="none" stroke="#2f5f9e" stroke-width="2" marker-end="url(#bsA)"/><path d="M${ix + 1.5 * C - 4} ${iy + C + 4}Q${ix + C / 2 + 4} ${iy + C + 22} ${ix + C / 2 - 4} ${iy + C - 2}" fill="none" stroke="#2f5f9e" stroke-width="2" marker-end="url(#bsA)"/>`;
      g += s2 + `<circle cx="${ix + C}" cy="${iy - 26}" r="9" fill="#2f5f9e"/><text x="${ix + C}" y="${iy - 21.5}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">3</text>`;
      let y = y0 + 5 * C + 24; const ic = [`<rect x="10" y="-10" width="14" height="12" fill="#c0392b" opacity=".55"/>`, `<rect x="10" y="-10" width="14" height="12" fill="#f0b8a8" opacity=".9"/>`, '@3@', `<path d="M8 -4h8l4 -6l4 6" fill="none" stroke="#2f5f9e" stroke-width="2"/>`, `<path d="M10 -4a6 6 0 1 1 12 0" fill="none" stroke="#5a544a" stroke-width="2" marker-end="url(#bsA)"/>`];
      L.forEach((t, i) => { const ln = diceWrap(t, 252, 12); g += ic[i] === '@3@' ? `<circle cx="17" cy="${y - 4}" r="8" fill="#2f5f9e"/><text x="17" y="${y + 0.5}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">3</text>` : `<g transform="translate(0 ${y})">${ic[i] || ''}</g>`; ln.forEach((s, j) => { g += `<text x="34" y="${y + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(s)}>${esc(s)}</text>`; }); y += ln.length * 15 + 7; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="bsA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f5f9e"/></marker></defs>${g}</svg>`; },
    // the big shogi in time (text: the story's figL.tl — [date, what] × 8)
    bsTimeline: () => { const T = ((st('bigshogi').figL || {}).tl) || [], W = 300, RH = 46; let g = `<path d="M24 22V${22 + RH * (T.length - 1)}" stroke="#d8cfb8" stroke-width="4"/>`;
      T.forEach(([yr, nm], k) => { const yy = 22 + k * RH; g += `<path d="M${24 - 7} ${yy + 6}L${24 - 8} ${yy - 2}L24 ${yy - 8}L${24 + 8} ${yy - 2}L${24 + 7} ${yy + 6}z" fill="#e8c88a" stroke="#8a6a3a" stroke-width="1.2"/>`;
        g += `<text x="44" y="${yy - 3}" font-size="13" font-weight="800" fill="#7a5a2a"${diceRtl(yr)}>${esc(yr || '')}</text>`;
        diceWrap(nm, 246, 12).slice(0, 2).forEach((t, j) => { g += `<text x="44" y="${yy + 13 + j * 14}" font-size="12" fill="#2b2a28"${diceRtl(t)}>${esc(t)}</text>`; }); });
      return `<svg viewBox="0 0 ${W} ${22 + RH * (T.length - 1) + 36}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    tetraOdds: () => { const n = [1, 4, 6, 4, 1], W = 300, H = 150, bw = 40, gap = (W - 40 - bw * 5) / 4; let g = '';
      n.forEach((v, i) => { const x = 20 + i * (bw + gap), h = v / 6 * 96, y = 112 - h;
        g += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="5" fill="${i === 2 ? '#2f4a6e' : '#8aa3c4'}"/><text x="${x + bw / 2}" y="${y - 6}" font-size="12" font-weight="800" fill="#2b2a28" text-anchor="middle">${v}/16</text><text x="${x + bw / 2}" y="132" font-size="14" font-weight="800" fill="#2b2a28" text-anchor="middle">${i}</text>`; });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" style="font-family:inherit"><line x1="10" y1="112.5" x2="${W - 10}" y2="112.5" stroke="#b8ad98" stroke-width="1.5"/>${g}</svg>`; },
    // (story 88, baghdad) the shatranj pieces: how the firz (one step diagonally) and the alfil (a jump two squares diagonally) moved, and a table of the six pieces against today's chess
    // (text: the story's figL.pcs — { t: title, f: firz label, a: alfil label, h: [3 column heads], r: [[shatranj, chess, move] × 6] })
    bgdPieces: () => { const L = ((st('baghdad').figL || {}).pcs) || {}, W = 300, c = 22; let g = '';
      const tx = (x, y, t, o) => `<text x="${x}" y="${y}" font-size="${o.fs || 12}" font-weight="${o.fw || 400}" fill="${o.fill || '#2b2a28'}"${o.mid ? ' text-anchor="middle"' : diceRtl(t)}>${esc(t)}</text>`;
      g += tx(W / 2, 18, L.t || '', { mid: 1, fs: 13, fw: 800, fill: '#5a2a3a' });
      const glyph = (x, y, ch) => `<text x="${x}" y="${y + 8}" text-anchor="middle" font-size="22" fill="#fff" stroke="#1d1d1f" stroke-width="1" style="font-family:'DejaVu Sans','Segoe UI Symbol',serif">${ch}</text>`;
      const board = (x0, y0, ch, T, jump) => { let s = '';
        for (let r = 0; r < 5; r++) for (let f = 0; f < 5; f++) { const on = T.some(([a, b]) => a === f && b === r); s += `<rect x="${x0 + f * c}" y="${y0 + r * c}" width="${c}" height="${c}" fill="${on ? '#e8a23a' : (r + f) % 2 ? '#c8a878' : '#f2e4c4'}" stroke="#8a6a3a" stroke-width=".5"/>`; }
        T.forEach(([a, b]) => { s += `<circle cx="${x0 + a * c + c / 2}" cy="${y0 + b * c + c / 2}" r="4" fill="#8a2a1a"/>`; if (jump) s += `<path d="M${x0 + 2.5 * c} ${y0 + 2.5 * c}L${x0 + (a + .5) * c} ${y0 + (b + .5) * c}" stroke="#8a2a1a" stroke-width="1.4" stroke-dasharray="3 2"/>`; });
        return s + `<rect x="${x0}" y="${y0}" width="${5 * c}" height="${5 * c}" fill="none" stroke="#5a3a2a" stroke-width="1.6"/>` + glyph(x0 + 2.5 * c, y0 + 2.5 * c, ch); };
      const y0 = 32; g += board(20, y0, '♛', [[1, 1], [3, 1], [1, 3], [3, 3]], 0) + board(170, y0, '♝', [[0, 0], [4, 0], [0, 4], [4, 4]], 1);
      let y = y0 + 5 * c + 18, h1 = 0; [[L.f, 75], [L.a, 225]].forEach(([t, cx]) => { const ln = rtWrap(t || '', 136, 12); ln.forEach((s, j) => { g += tx(cx, y + j * 15, s, { mid: 1, fw: 700, fill: '#8a2a1a' }); }); h1 = Math.max(h1, ln.length); });
      y += h1 * 15 + 10; const rtl = /[\u0600-\u06ff]/.test(L.t || ''), CW = [80, 80, 118], X = rtl ? [212, 128, 8] : [8, 92, 176], H = L.h || [], cx = i => X[i] + CW[i] / 2;   // (Arabic: the columns run right to left; every cell is centred)
      const HL = H.map((t, i) => rtWrap(t || '', CW[i] - 6, 12)), hn = Math.max(1, ...HL.map(a => a.length));
      g += `<rect x="4" y="${y - 14}" width="${W - 8}" height="${hn * 15 + 5}" rx="4" fill="#5a2a3a"/>`; HL.forEach((a, i) => a.forEach((s, j) => { g += tx(cx(i), y + j * 15, s, { mid: 1, fw: 800, fill: '#fff' }); })); y += 12 + (hn - 1) * 15;
      (L.r || []).forEach((row, k) => { const ls = row.map((t, i) => rtWrap(t || '', CW[i] - 6, 12)), n = Math.max(...ls.map(a => a.length)), h = n * 15 + 8;
        g += `<rect x="4" y="${y}" width="${W - 8}" height="${h}" fill="${k % 2 ? '#f6efe2' : '#efe4d0'}"/>`;
        ls.forEach((a, i) => a.forEach((s, j) => { g += tx(cx(i), y + 15 + j * 15, s, { mid: 1, fw: i ? 400 : 700, fill: i === 2 && (k === 1 || k === 2 || k === 5) ? '#8a2a1a' : '#2b2a28' }); })); y += h; });
      return `<svg viewBox="0 0 ${W} ${y + 6}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
    // (story 88) a tabiya, as a sketch: from the first array, each side builds a set formation without much regard to the other's moves (not one particular named tabiya)
    // (text: the story's figL.tab — [title, the first array, the built formation, the note])
    bgdTabiya: () => { const L = ((st('baghdad').figL || {}).tab) || [], W = 300, c = 24, x0 = 54; let g = '';
      const tx = (x, y, t, o) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${o.fs || 12}" font-weight="${o.fw || 400}" fill="${o.fill || '#2b2a28'}">${esc(t)}</text>`;
      const pc = (f, r, ch, y0) => `<text x="${x0 + f * c + c / 2}" y="${y0 + (4 - r) * c + c / 2 + 8}" text-anchor="middle" font-size="21" fill="#fff" stroke="#1d1d1f" stroke-width="1" style="font-family:'DejaVu Sans','Segoe UI Symbol',serif">${ch}</text>`;
      const half = (y0, P) => { let s = ''; for (let r = 0; r < 4; r++) for (let f = 0; f < 8; f++) s += `<rect x="${x0 + f * c}" y="${y0 + r * c}" width="${c}" height="${c}" fill="${(r + f) % 2 ? '#f2e4c4' : '#c8a878'}"/>`;
        s += `<rect x="${x0}" y="${y0}" width="${8 * c}" height="${4 * c}" fill="none" stroke="#5a3a2a" stroke-width="1.6"/>`; P.forEach(([f, r, ch]) => { s += pc(f, r, ch, y0); }); return s; };
      const back = '♖♘♗♕♔♗♘♖', A = [...back].map((ch, f) => [f, 1, ch]).concat([0, 1, 2, 3, 4, 5, 6, 7].map(f => [f, 2, '♙']));
      const B = [[0, 1, '♖'], [2, 1, '♗'], [3, 1, '♕'], [4, 1, '♔'], [5, 1, '♗'], [7, 1, '♖'], [3, 2, '♘'], [4, 2, '♘'], [0, 2, '♙'], [1, 2, '♙'], [6, 2, '♙'], [7, 2, '♙'], [2, 3, '♙'], [3, 3, '♙'], [4, 3, '♙'], [5, 3, '♙']];
      g += tx(W / 2, 18, L[0] || '', { fs: 13, fw: 800, fill: '#5a2a3a' });
      let y = 40; rtWrap(L[1] || '', 280, 12).forEach(s => { g += tx(W / 2, y, s, { fw: 700 }); y += 15; }); y -= 5;
      g += half(y, A); y += 4 * c + 8;
      g += `<path d="M${W / 2} ${y}v18" stroke="#8a2a1a" stroke-width="3" marker-end="url(#bgdA)"/>`; y += 40;
      rtWrap(L[2] || '', 280, 12).forEach(s => { g += tx(W / 2, y, s, { fw: 700, fill: '#8a2a1a' }); y += 15; }); y -= 5;
      g += half(y, B); y += 4 * c + 22;
      rtWrap(L[3] || '', 280, 12).forEach(s => { g += tx(W / 2, y, s, {}); y += 15; });
      return `<svg viewBox="0 0 ${W} ${y}" role="img" style="font-family:inherit;direction:ltr"><defs><marker id="bgdA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a2a1a"/></marker></defs>${g}</svg>`; },
    // (story 88) a timeline of the Baghdad masters and the two games' story
    // (text: the story's figL.tl — [year, what] × 6)
    bgdTimeline: () => { const T = ((st('baghdad').figL || {}).tl) || [], W = 300, C = ['#5a2a3a', '#2a5a8a', '#2a5a8a', '#2a5a8a', '#8a6a2a', '#2f6a4a']; let g = '', y = 18; const Y = [];
      T.forEach(([yr, t], k) => { const ln = rtWrap(t || '', 240, 12); Y.push(y); g += `<circle cx="22" cy="${y}" r="8" fill="${C[k % C.length]}"/><text x="40" y="${y + 4}" font-size="13" font-weight="800" fill="${C[k % C.length]}"${diceRtl(yr)}>${esc(yr || '')}</text>`;
        ln.forEach((s, j) => { g += `<text x="40" y="${y + 21 + j * 15}" font-size="12" fill="#2b2a28"${diceRtl(s)}>${esc(s)}</text>`; }); y += 30 + ln.length * 15; });
      g = `<path d="M22 18V${Y[Y.length - 1] || 18}" stroke="#d8cfb8" stroke-width="4"/>` + g;
      return `<svg viewBox="0 0 ${W} ${y - 4}" role="img" style="font-family:inherit;direction:ltr">${g}</svg>`; },
  };
  function figHtml(f, cap) {
    const c = cap ? `<figcaption>${esc(cap)}</figcaption>` : '';
    if (f.svg && DIAG[f.svg]) return `<figure class="rdfig dg">${DIAG[f.svg]().replace('role="img"', `role="img" aria-label="${esc(cap || '')}"`)}${c}</figure>`;
    const tag = f.ex ? `data-ex="${f.ex}"` : f.paint ? `data-paint="${f.paint}"` : '', name = f.ex ? exName(f.ex) : f.paint ? paintName(f.paint) : '';
    const img = `<img src="${src(f)}" alt="${esc(cap || name)}" loading="lazy">`;
    return `<figure class="rdfig">${tag ? `<button type="button" class="rdfb" ${tag} aria-label="${esc(name)}">${img}<span>${esc(name)} ›</span></button>` : img}${c}</figure>`;
  }
  function wire(el) {
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => ctx.open && ctx.open(b.dataset.g));
    el.querySelectorAll('[data-href]').forEach(b => b.onclick = () => { location.href = b.dataset.href; });   // (a game with its own page outside the Atlas)
    el.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => openEx(b.dataset.ex, b));
    el.querySelectorAll('[data-paint]').forEach(b => b.onclick = () => openPaint(b.dataset.paint, b));
    el.querySelectorAll('[data-room]').forEach(b => b.onclick = () => ctx.goRoom && ctx.goRoom(b.dataset.room));
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => window.AtlasMuseum.pickIn(b.dataset.pick, b.dataset.pg));
  }

  /* ---------- the shelf: the stamp card and the stories ---------- */
  // (2026-12-09 ユーザー: 地図→読み物は、記事のゲームで絞った一覧に — 絵画と同じ) a story's games: its cover's and its links' (the first is its own);
  // the shelf filters by region and by game with the paintings' pull-downs (AtlasMuseum.dd), and the map and the tree open it on one game
  const LS = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, SS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let gsel = LS('atlas-read-game', 'all');
  const gamesOf = s => [...new Set([s.cover && s.cover.g, ...(s.links || []).map(L => L.g)].filter(Boolean))];
  const gLabel = id => { const g = ((ctx && ctx.games) || []).find(q => q.id === id); if (g && ctx.gname) return ctx.gname(g); const s = STORIES.find(x => x.cover && x.cover.g === id); return (s && st(s.id).game) || id; };
  const countOf = g => STORIES.filter(s => gamesOf(s).includes(g)).length;
  function showGame(g) { gsel = countOf(g) ? g : 'all'; region = 'all'; SS('atlas-read-game', gsel); SS('atlas-read-region', 'all'); cur = null; if (host && host.isConnected && ctx) shelf(); }
  const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  function shelf() {
    cur = null; const S = stamps(), M = window.AtlasMuseum;
    if (M && M.ddShut) M.ddShut();
    // (2026-11-24 ユーザー: 地域別で) the map's regions; a chosen region or game keeps only its stories (the numbers stay the stories' own)
    const RG = ['all', ...((window.AtlasMap && AtlasMap.REG) || ['all', 'asia', 'europe', 'mea', 'americas']).filter(k => k !== 'all')], rl = k => window.AtlasMap && AtlasMap.label ? AtlasMap.label(k, lang) : k;
    const fit = (s, o) => (o.r === 'all' || s.region === o.r) && (o.g === 'all' || gamesOf(s).includes(o.g));
    if (gsel !== 'all' && !countOf(gsel)) gsel = 'all';
    const sel = { r: region, g: gsel }, n = o => STORIES.filter(s => fit(s, Object.assign({}, sel, o))).length;
    if (region !== 'all' && !n({ r: region })) region = sel.r = 'all';
    // the games, the most written-about first; with one game chosen, its own stories come first
    const gc = {}; STORIES.forEach(s => gamesOf(s).forEach(g => gc[g] = (gc[g] || 0) + 1));
    const GL = Object.keys(gc).sort((a, b) => gc[b] - gc[a] || gLabel(a).localeCompare(gLabel(b)));
    let L = STORIES.filter(s => fit(s, sel)); if (gsel !== 'all') L = [...L.filter(s => gamesOf(s)[0] === gsel), ...L.filter(s => gamesOf(s)[0] !== gsel)];
    const allL = rl('all'), ddb = (k, lb, v, vl) => `<button type="button" class="chip cat ptdd" data-dd="${k}" aria-haspopup="listbox" aria-expanded="false" aria-pressed="${v !== 'all'}"><span class="ptddk">${esc(lb)}</span><b>${esc(vl)}</b>${CHEV}</button>`;
    host.innerHTML = `<div class="rdx"><p class="chlead">${esc(fmt(u('lead'), { n: STORIES.length }))}</p>
      <div class="chips cats ptreg rdreg" role="group">${ddb('r', u('region'), region, region === 'all' ? allL : rl(region))}${ddb('g', u('game'), gsel, gsel === 'all' ? allL : gLabel(gsel))}</div>
      <div class="rdlist">${L.map(s => { const i = STORIES.indexOf(s), x = st(s.id);
        return `<button type="button" class="rdc" data-s="${s.id}" style="--c:${s.color}"><span class="rdci${ga(s.cover)}"><img src="${src(s.cover)}" alt="" loading="lazy"></span>
          <span class="rdct2"><em><span>${esc(fmt(u('no'), { n: i + 1 }))} · ${esc(fmt(u('mins'), { n: mins(s) }))}</span>${S[s.id] ? `<b class="rdok" title="${esc(u('stamped'))}"><span class="rdokt"> · ✓ ${esc(u('stamped'))}</span><i class="rdoks" aria-hidden="true">✓</i></b>` : ''}</em><b>${esc(x.title)}</b><small>${esc(x.lead)}</small></span></button>`; }).join('')}</div></div>`;
    host.querySelectorAll('[data-s]').forEach(b => b.onclick = () => story(b.dataset.s, true));
    const chips = host.querySelector('.rdreg'), re = k => { shelf(); requestAnimationFrame(() => { const c = host.querySelector(`.rdreg [data-dd="${k}"]`); if (c) c.focus({ preventScroll: true }); }); };
    if (M && M.dd) {
      chips.querySelector('[data-dd="r"]').onclick = e => M.dd(e.currentTarget, RG.filter(k => k === 'all' || n({ r: k }) || k === region).map(k => [k, k === 'all' ? allL : rl(k), n({ r: k })]), region, k => { region = k; SS('atlas-read-region', k); re('r'); });
      chips.querySelector('[data-dd="g"]').onclick = e => M.dd(e.currentTarget, [['all', allL, n({ g: 'all' })], ...GL.map(g => [g, gLabel(g), n({ g })])], gsel, k => { gsel = k; SS('atlas-read-game', k); re('g'); });
    }
    if (M && M.pager) M.pager(host.querySelector('.rdlist'), ['read', region, gsel].filter((x, i) => !i || x !== 'all').join('-'), { rows: { pc: 3, phone: 6 }, extra: chips });
  }

  /* ---------- a story ---------- */
  // (2026-11-24) the minutes a story takes, from its own text: ~500 characters a minute (CJK) or ~200 words (others)
  function mins(S) {
    const x = st(S.id); if (x.mins != null) return Math.max(S.mins || 1, x.mins);   // (the index's minutes, worked out by tools/museum-read-split.js)
    const t = [x.lead, ...(x.s || []), ...(x.kf || []), ...((x.more || []).flatMap(m => [m.h, ...m.p])), ...((x.tl || []).map(r => r.join(' ')))].join(' ');
    const cjk = (t.match(/[\u3000-\u9fff\uac00-\ud7af]/g) || []).length, words = t.replace(/[\u3000-\u9fff\uac00-\ud7af]/g, ' ').split(/\s+/).filter(Boolean).length;
    return Math.max(S.mins || 1, Math.round(cjk / 500 + words / 200));
  }
  // (2026-11-24 audit textKB, per screen) a story's whole text is its own file, museum/read-i18n/<lang>/<id>.js, loaded when the story opens
  // (the room loads only the index: titles, leads, minutes, names). need(id) → Promise<true|false>; a failed load can be tried again.
  const want = {};
  const has = id => Array.isArray((tx()[id] || {}).s);
  const readV = () => (window.AtlasMuseum && AtlasMuseum.readV) || 1;
  function need(id) {
    if (has(id)) return Promise.resolve(true);
    const k = lang + '/' + id; if (want[k]) return want[k];
    return (want[k] = new Promise(res => { const sc = document.createElement('script'); sc.src = `museum/read-i18n/${lang}/${id}.js?v=${readV()}`;
      sc.onload = () => { if (!has(id)) delete want[k]; res(has(id)); }; sc.onerror = () => { sc.remove(); delete want[k]; res(false); }; document.head.appendChild(sc); }));
  }
  const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500));
  function story(id, user) {
    const S = STORIES.find(s => s.id === id); if (!S) return Promise.resolve(); cur = S;
    if (user && ctx.hist) ctx.hist({ room: 'read', story: id });
    if (has(id)) { draw(S, user); return Promise.resolve(); }
    // the text is not here yet: a short loading line (with the way back), then the story; on failure a button to try again
    const i = STORIES.indexOf(S), h = host;
    h.innerHTML = `<article class="rda" style="--c:${S.color}"><button type="button" class="btn ghost sm rdback">← ${esc(u('back'))}</button>
      <div class="rdload" role="status" aria-live="polite"><p class="chlead">${esc(fmt(u('no'), { n: i + 1 }))} · ${esc(st(id).title || '')}</p><p class="chlead">${esc(u('loading'))}</p></div></article>`;
    h.querySelector('.rdback').onclick = () => { shelf(); top(); if (ctx.hist) ctx.hist({ room: 'read' }); };
    return need(id).then(ok => { if (cur !== S || host !== h || !h.querySelector('.rdload')) return;
      if (ok) { draw(S, user); return; }
      const box = h.querySelector('.rdload'); box.innerHTML = `<p class="chlead">${esc(u('loadErr'))}</p><button type="button" class="btn sun sm">${esc(u('loadRetry'))}</button>`;
      const b = box.querySelector('button'); b.onclick = () => story(id, false).then(() => { const a = h.querySelector('.rdback'); if (a && !h.querySelector('.rdload')) top(); }); b.focus({ preventScroll: true }); });
  }
  function draw(S, user) {
    const id = S.id, x = st(id), i = STORIES.indexOf(S);
    host.innerHTML = `<article class="rda" style="--c:${S.color}">
      <button type="button" class="btn ghost sm rdback">← ${esc(u('back'))}</button>
      <div class="rdh">${S.cover.s && !S.cover.g && !S.cover.ex && !S.cover.paint ? `<div class="rdhimg" style="cursor:default"><img src="${src(S.cover)}" alt=""></div>` : `<button type="button" class="rdhimg${ga(S.cover)}" ${S.cover.href && !((ctx.games || []).some(q => q.id === S.cover.g)) ? `data-href="${S.cover.href}"` : S.cover.g ? `data-g="${S.cover.g}"` : S.cover.ex ? `data-ex="${S.cover.ex}"` : `data-paint="${S.cover.paint}"`}><img src="${src(S.cover)}" alt=""><span>${esc(S.cover.g ? u('game') : S.cover.ex ? u('exhibit') : u('art'))} · ${esc(S.cover.g ? gName(S.cover.g) : S.cover.ex ? exName(S.cover.ex) : paintName(S.cover.paint))} ›</span></button>`}
        <div class="rdht"><em>${esc(fmt(u('no'), { n: i + 1 }))} · ${esc(fmt(u('mins'), { n: mins(S) }))}</em><h3>${esc(x.title)}</h3><p>${esc(x.lead)}</p></div></div>
      ${x.kf && x.kf.length ? `<aside class="rdkf"><h4>${esc(u('kfH'))}</h4><ul>${x.kf.map(k => `<li>${esc(k)}</li>`).join('')}</ul></aside>` : ''}
      ${(x.s || []).map((p, k) => { const im = S.sec[k], flip = im && S.sec.slice(0, k).filter(Boolean).length % 2;
        return `<section class="rds${im ? '' : ' np'}${flip ? ' fl' : ''}">${im && im.pic ? `<a class="rdimg" href="${picUrl(im.pic)}" target="_blank" rel="noopener" aria-label="${esc(picName(im.pic) + ' — ' + u('picLink'))}"><img src="${src(im)}" alt="" loading="lazy"><span>${esc(picName(im.pic))} ↗</span></a>` : im ? `<button type="button" class="rdimg" ${im.ex ? `data-ex="${im.ex}"` : `data-paint="${im.paint}"`} aria-label="${esc(im.ex ? exName(im.ex) : paintName(im.paint))}"><img src="${src(im)}" alt="" loading="lazy"><span>${esc(im.ex ? exName(im.ex) : paintName(im.paint))} ›</span></button>` : ''}<p>${esc(p)}</p></section>`; }).join('')}
      ${(x.more || []).map((m, k) => { const F = [].concat((S.figs || {})['m' + k] || []), cap = m.cap || [];
        return `<section class="rdm${F.length ? ' hf' : ''}"><h4>${esc(m.h)}</h4>${F.length ? `<div class="rdfigs n${F.length}">${F.map((f, j) => figHtml(f, cap[j])).join('')}</div>` : ''}${m.p.map(p => `<p>${esc(p)}</p>`).join('')}</section>`; }).join('')}
      ${x.tl && x.tl.length ? `<section class="rdtl"><h4>${esc(u('tlH'))}</h4><ol>${x.tl.map(([y, t]) => `<li><b>${esc(y)}</b><span>${esc(t)}</span></li>`).join('')}</ol></section>` : ''}
      <section class="rdq"><h4>${esc(u('quiz'))}</h4><div class="rdqs"></div></section>
      <div class="rdlinks"><h4>${esc(u('links'))}</h4><div>${S.links.map(linkHtml).join('')}${pickHtml(S)}</div></div>
      ${S.refs ? `<section class="rdref"><h4>${esc(u('refH'))}</h4><ul>${S.refs.map(r => `<li><bdi>${esc(r)}</bdi></li>`).join('')}</ul></section>` : ''}
      <nav class="rdnav">${i > 0 ? `<button type="button" class="btn ghost sm" data-go="${STORIES[i - 1].id}">‹ ${esc(st(STORIES[i - 1].id).title)}</button>` : '<span></span>'}${i < STORIES.length - 1 ? `<button type="button" class="btn ghost sm" data-go="${STORIES[i + 1].id}">${esc(st(STORIES[i + 1].id).title)} ›</button>` : ''}</nav>
    </article>`;
    host.querySelector('.rdback').onclick = () => { shelf(); top(); if (ctx.hist) ctx.hist({ room: 'read' }); };
    host.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { story(b.dataset.go, true); top(); });
    wire(host.querySelector('.rda'));
    quiz(S);
    if (user) top();
    idle(() => [STORIES[i + 1], STORIES[i - 1]].forEach(n => { if (n && cur === S) need(n.id); }));   // (the neighbours, for the ‹ › buttons)
  }
  const top = () => { const r = host.getBoundingClientRect(), y = r.top + scrollY - (innerWidth < 820 ? 70 : 90); if (Math.abs(scrollY - y) > 40 && scrollY > y) scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); };

  /* ---------- the quiz: three questions, the answers shuffled; all right → a stamp ---------- */
  function quiz(S) {
    const Q = st(S.id).quiz || [], box = host.querySelector('.rdqs');
    qs = { S, i: 0, miss: 0, order: Q.map(q => shuffle([1, 2, 3, 4].slice(0, q.length - 1))) };
    const show = () => {
      if (qs.i >= Q.length) {
        const ok = !qs.miss, had = !!stamps()[S.id]; if (ok) setStamp(S.id);
        box.innerHTML = `<div class="rdend ${ok ? 'ok' : ''}">${ok ? `<span class="rdstamp on big${ga(S.cover)}" style="--c:${S.color}"><img src="${src(S.cover)}" alt=""><i>✓</i></span>` : ''}<p><b>${esc(ok ? (had ? u('again') : u('got')) : fmt(u('missed'), { n: qs.miss }))}</b>${esc(ok ? u('gotSub') : u('retrySub'))}</p>
          <button type="button" class="btn ${ok ? 'ghost' : 'sun'} sm" data-k="retry">${esc(u('retry'))}</button></div>`;
        box.querySelector('[data-k="retry"]').onclick = () => quiz(S);
        if (ok && !had && ctx.confetti) try { ctx.confetti(40); } catch (e) {}
        return;
      }
      const q = Q[qs.i], ord = qs.order[qs.i];
      box.innerHTML = `<p class="rdqn">${esc(fmt(u('qn'), { n: qs.i + 1, of: Q.length }))}</p><p class="rdqq">${esc(q[0])}</p>
        <div class="rdqa">${ord.map(k => `<button type="button" data-a="${k}">${esc(q[k])}</button>`).join('')}</div><p class="rdqf" aria-live="polite"></p>`;
      box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
        if (box.dataset.lock) return; const right = +b.dataset.a === 1; box.dataset.lock = 1;
        b.classList.add(right ? 'ok' : 'ng'); if (!right) { qs.miss++; box.querySelector('[data-a="1"]').classList.add('ok'); }
        box.querySelector('.rdqf').textContent = right ? u('right') : u('wrong');
        setTimeout(() => { delete box.dataset.lock; qs.i++; show(); }, right ? 900 : 1700);
      });
    };
    show();
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function render(box, c) {
    ctx = c; lang = T()[c.lang] ? c.lang : 'en'; MK(Object.keys(stamps()).filter(k => STORIES.some(s => s.id === k)));
    if (window.AtlasMuseum && AtlasMuseum.catalog) AtlasMuseum.catalog('read', STORIES.map(s => ({ id: s.id, img: src(s.cover), t: st(s.id).title })));
    if (host !== box) { host = box; cur = null; }
    if (cur) story(cur.id, false); else shelf();
  }
  window.AtlasRead = { render, STORIES, V, load: id => need(id), open: id => story(id, true), show: id => story(id, false).then(top), showShelf: () => { shelf(); top(); }, countOf, showGame, current: () => (host && host.querySelector('.rda') && cur ? cur.id : null), _stamps: stamps };
})();
