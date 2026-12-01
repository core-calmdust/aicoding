/* World Board Game Atlas — 博物館の「描かれたゲーム」 (paintings room, 2026-11-24).
   Games as people painted, carved and printed them, 3,300 years of them: a wall of framed works; one opens in a viewer that can be zoomed
   and dragged, with numbered details to tap and the museum's record beside it, and links to the game or the piece of the collection.
   Pictures: The Metropolitan Museum of Art, The Cleveland Museum of Art and The Art Institute of Chicago and the Rijksmuseum, Open Access (CC0 — free for any use, commercial included); each record keeps its object number.
   Files images/atlas/paint/<id>.webp (≤ 2048 px) and <id>-t.webp (the wall). Texts: museum/paint-i18n.js (MUSEUM_PAINT_T[lang]).
   Facts and sources: claude/museum-spec.md (描かれたゲーム).
   AtlasPaint.render(box, ctx) — the museum (atlas/museum.js) calls it; ctx.open(gameId), ctx.goEx(exhibitId), ctx.goRoom(room). */
(function () {
  'use strict';
  const V = 2, IMG = '../images/atlas/paint/';
  /* the works, oldest first. w, h: the picture's size (px) · bg: the wall card's mat · spots: [x, y] on the picture (0–1), the texts say what
     each one is · links: the Atlas's games (g), the collection (ex), a room (room) · met: the Met's object id (its page) */
  const WORKS = [
    { id: 'nefertari', w: 1885, h: 1758, met: 548355, no: '30.4.145', bg: '#d9b25c', spots: [[.6, .56], [.53, .51], [.71, .64], [.65, .34], [.88, .5]], links: [{ g: 'senet' }, { ex: 'senet' }, { room: 'chance' }] },
    { id: 'hydria', w: 1739, h: 2001, met: 254887, no: '56.171.29', bg: '#2a2420', spots: [[.5, .56], [.37, .57], [.61, .57], [.5, .675], [.5, .43]], links: [{ room: 'chance' }] },
    { id: 'liubo', w: 1312, h: 700, met: 44732, no: '1992.165.23a, b', bg: '#c9c4bc', spots: [[.5, .63], [.16, .42], [.82, .3], [.33, .66], [.22, .86]], links: [{ ex: 'liubo' }, { room: 'chance' }] },
    { id: 'shahnama', w: 1384, h: 2048, met: 452180, no: '1970.301.71', bg: '#2c3e64', spots: [[.645, .69], [.31, .41], [.55, .66], [.63, .1], [.86, .62]], links: [{ g: 'chess' }, { ex: 'nishapur' }, { g: 'backgammon' }] },
    { id: 'chaupar', w: 1985, h: 1281, met: 37942, no: '57.185.2', bg: '#e0a52a', spots: [[.56, .68], [.535, .6], [.38, .5], [.7, .58], [.5, .78]], links: [{ g: 'ludo' }, { room: 'chance' }] },
    { id: 'shogi', w: 1489, h: 2001, met: 42564, no: 'JP2773', bg: '#9fb58a', spots: [[.37, .75], [.31, .86], [.16, .33], [.6, .77], [.5, .08]], links: [{ g: 'shogi' }, { ex: 'kofukuji' }] },
    { id: 'sugoroku', w: 2048, h: 1500, met: 56804, no: 'JP2401', bg: '#e6c77a', spots: [[.5, .66], [.6, .575], [.44, .835], [.38, .12], [.505, .3]], links: [{ g: 'backgammon' }, { ex: 'sugoroku' }] },
    { id: 'eakins', w: 2048, h: 1493, met: 10813, no: '81.14', bg: '#3a2a20', spots: [[.47, .575], [.515, .3], [.62, .44], [.45, .665], [.42, .14], [.875, .9]], links: [{ g: 'chess' }] },
    // (2026-11-24) a carved-lacquer dish with immortals at go, and a Morris & Co. cabinet painted with backgammon players
    { id: 'weiqi', w: 2002, h: 1500, met: 40217, no: '2015.500.1.33', bg: '#4a4744', spots: [[.506, .549], [.444, .534], [.628, .571], [.579, .356], [.5, .393], [.411, .8]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    { id: 'webb', w: 1542, h: 2003, met: 195456, no: '26.54', bg: '#a7aab0', spots: [[.476, .324], [.375, .3], [.62, .344], [.317, .444], [.69, .233], [.505, .161]], links: [{ g: 'backgammon' }, { ex: 'ottoman' }] },
    { id: 'liberale', w: 2049, h: 1721, met: 436884, no: '43.98.8', bg: '#6b5a48', spots: [[.542, .541], [.344, .297], [.6, .288], [.447, .209], [.146, .2], [.893, .209]], links: [{ g: 'chess' }, { ex: 'lewis' }] },
    // The Cleveland Museum of Art, Open Access (CC0) — cma: its accession number (its page)
    // The Art Institute of Chicago, public-domain works (images CC0) — aic: its object id (its page), no: its reference number
    { id: 'mirror', w: 2048, h: 2043, cma: '1940.1200', bg: '#5a5650', spots: [[.49, .564], [.404, .291], [.621, .321], [.681, .574], [.147, .402]], links: [{ g: 'chess' }, { ex: 'lewis' }] },
    { id: 'morris', w: 2048, h: 2008, cma: '1923.247', bg: '#d8d2c4', spots: [[.5, .494], [.188, .176], [.321, .312], [.5, .242], [.5, .1], [.084, .222]], links: [{ g: 'morris' }] },
    { id: 'leifeng', w: 1959, h: 2048, cma: '2025.105', bg: '#b8463a', spots: [[.062, .617], [.414, .897], [.157, .897], [.194, .444], [.531, .353], [.499, .509]], links: [{ ex: 'goose' }, { g: 'ludo' }] },
    { id: 'tutinama', w: 1330, h: 2048, cma: '1962.279.32.b', bg: '#c9a56a', spots: [[.313, .736], [.142, .686], [.258, .776], [.391, .565], [.874, .625], [.5, .15]], links: [{ g: 'chess' }, { ex: 'nishapur' }] },
    { id: 'teniers', w: 2048, h: 1497, cma: '1943.377', bg: '#4a3a2c', spots: [[.325, .69], [.19, .66], [.256, .596], [.066, .37], [.224, .21], [.608, .42]], links: [{ g: 'backgammon' }, { ex: 'ottoman' }] },
    { id: 'imari', w: 2048, h: 2048, cma: '1964.260', bg: '#2e2e30', spots: [[.547, .66], [.44, .627], [.653, .573], [.5, .373], [.16, .467]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    { id: 'shoei', w: 2048, h: 941, cma: '1979.46.1', bg: '#b89a5a', spots: [[.62, .654], [.704, .589], [.87, .71], [.873, .567], [.425, .725], [.61, .177]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    // (2026-11-24) four more from Cleveland: a Muromachi stable screen (go and shogi), a Goryeo celadon pitcher (go), a Kangra drawing (chaupar), Vuillard (checkers)
    { id: 'umaya', w: 2048, h: 919, cma: '1934.373.1', bg: '#b8964a', spots: [[.421, .764], [.393, .71], [.562, .777], [.615, .72], [.705, .7], [.421, .54]], links: [{ g: 'shogi' }, { g: 'go' }, { ex: 'kofukuji' }] },
    { id: 'goryeo', w: 2048, h: 1923, cma: '1917.356', bg: '#7f948a', spots: [[.496, .645], [.418, .61], [.563, .6], [.441, .47], [.3, .6], [.63, .38]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    { id: 'kangra', w: 1394, h: 2048, cma: '1936.683', bg: '#d9cbb2', spots: [[.47, .7], [.36, .5], [.668, .5], [.13, .3], [.94, .29], [.65, .37]], links: [{ g: 'ludo' }, { room: 'chance' }] },
    { id: 'vuillard', w: 1687, h: 2048, cma: '1951.65.2', bg: '#6e3a4c', spots: [[.5, .76], [.332, .547], [.696, .605], [.598, .415], [.29, .34], [.07, .968]], links: [{ g: 'checkers' }] },
    // (2026-11-24) The Art Institute of Chicago: an early photograph (chess), a Netherlandish roundel (dice), a benizuri-e (sugoroku)
    { id: 'pvl', w: 1686, h: 1648, aic: 267692, no: '2023.52', bg: '#bdb6a8', spots: [[.617, .483], [.544, .428], [.36, .26], [.522, .25], [.69, .24], [.261, .822]], links: [{ room: 'chance' }] },
    { id: 'kiyohiro', w: 1387, h: 2048, aic: 19696, no: '1925.1907', bg: '#c9b48a', spots: [[.5, .709], [.367, .498], [.639, .566], [.622, .272], [.877, .573], [.966, .716]], links: [{ g: 'backgammon' }, { ex: 'sugoroku' }] },
    { id: 'talbot', w: 1591, h: 2048, aic: 27083, no: '1967.158', bg: '#5a4a3a', spots: [[.479, .583], [.307, .356], [.664, .456], [.771, .278], [.879, .711]], links: [{ g: 'chess' }] },
    // (2026-11-24) the Met: Ingram after Boucher — xiangqi as 18th-century Paris imagined it
    { id: 'ingram', w: 1552, h: 2252, met: 394687, no: '66.628.4(1)', bg: '#a89a7e', spots: [[.6, .53], [.47, .515], [.55, .4], [.73, .5], [.72, .19], [.5, .905]], links: [{ g: 'xiangqi' }] },
    // (2026-11-24) Chicago: Posada's Game of the Goose (Mexico) — the rules printed in the middle
    { id: 'posada', w: 1686, h: 1239, aic: 52048, no: '1944.945', bg: '#cfc6a6', spots: [[.45, .417], [.325, .848], [.294, .733], [.294, .61], [.15, .72], [.647, .468]], links: [{ ex: 'goose' }, { g: 'ludo' }] },
    // (2026-11-24) the Met: a Jin-dynasty relief tile, two women at a board (probably go)
    { id: 'jintile', w: 1432, h: 1576, met: 65099, no: '2002.462', bg: '#6a625a', spots: [[.5, .56], [.42, .55], [.27, .42], [.6, .4], [.55, .18], [.5, .73]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    // (2026-11-24) Cleveland: Kawanabe Kyōsai's sketch album — a go game blown away
    { id: 'kyosai', w: 2048, h: 1618, cma: '1991.125.k', bg: '#d6cdb8', spots: [[.33, .6], [.77, .32], [.62, .32], [.85, .47], [.75, .72], [.4, .75]], links: [{ g: 'go' }] },
    // (2026-11-24) Chicago: a Yokuts gambling tray, woven with its own dice game
    { id: 'yokuts', w: 1686, h: 1262, aic: 132674, no: '1994.312a-b', bg: '#cfcac2', spots: [[.415, .125], [.43, .287], [.325, .587], [.52, .507], [.7, .53], [.45, .43]], links: [{ room: 'chance' }] },
    // (2026-11-24) Chicago: Hokkei's surimono — Benkei beaten at sugoroku
    { id: 'hokkei', w: 1686, h: 1924, aic: 81008, no: '1954.524', bg: '#8a7a3e', spots: [[.66, .62], [.48, .41], [.65, .31], [.19, .08], [.82, .09], [.91, .83]], links: [{ g: 'backgammon' }, { ex: 'sugoroku' }] },
    // (2026-11-24) Chicago: Vorsterman after De Coster — backgammon by candlelight
    { id: 'vorsterman', w: 991, h: 768, aic: 21398, no: '1935.146', bg: '#3a332c', spots: [[.42, .68], [.605, .55], [.11, .36], [.2, .55], [.84, .5], [.08, .955]], links: [{ g: 'backgammon' }, { ex: 'ottoman' }] },
    // (2026-11-24) Chicago: Zorn's etching of chess players (the sheet trimmed to the plate and signature)
    { id: 'zorn', w: 911, h: 1319, aic: 41624, no: '1927.1839', bg: '#4a4640', spots: [[.7, .68], [.33, .24], [.6, .42], [.75, .22], [.3, .6], [.68, .89]], links: [{ g: 'chess' }] },
    // (2026-11-24) Chicago: Harunobu's surimono — three young women at sugoroku
    { id: 'harunobu-sugoroku', w: 1686, h: 2263, aic: 88979, no: '1928.904', bg: '#d8cbb0', spots: [[.47, .78], [.33, .56], [.71, .6], [.64, .38], [.3, .12], [.86, .27]], links: [{ g: 'backgammon' }, { ex: 'sugoroku' }] },
    // (2026-11-24) Cleveland: a Kota shrine painting — a pachisi board laid out for Krishna
    { id: 'kota', w: 1530, h: 2048, cma: '1978.71', bg: '#7a2a2a', spots: [[.5, .746], [.455, .718], [.485, .665], [.52, .56], [.3, .51], [.47, .32]], links: [{ g: 'ludo' }, { room: 'chance' }] },
    // (2026-11-25) Chicago: the Mexican Game of the Coyote — hens hem in a coyote, like fox and geese
    { id: 'coyote', w: 1686, h: 2143, aic: 52331, no: '1944.1047', bg: '#c9ccbe', spots: [[.47, .36], [.5, .58], [.45, .88], [.5, .07], [.17, .73], [.84, .2]], links: [{ g: 'foxgeese' }] },
    // (2026-11-25) the Rijksmuseum (public domain) — rijks: its object number (its page): a 1709 satire played as trictrac for the town of Mons
    { id: 'mons', w: 1057, h: 2048, rijks: 'RP-P-OB-83.374', bg: '#c8c2b4', spots: [[.65, .2], [.665, .13], [.775, .17], [.45, .14], [.2, .12], [.45, .62]], links: [{ g: 'backgammon' }, { ex: 'ottoman' }] },
    // (2026-11-25) the Rijksmuseum: a political game of the goose, 1867 (64 squares, ending in Insulinde)
    { id: 'stembus', w: 2048, h: 1565, rijks: 'RP-P-OB-89.857', bg: '#d8c89a', spots: [[.1, .12], [.27, .48], [.63, .53], [.905, .9], [.5, .88], [.63, .88]], links: [{ ex: 'goose' }] },
    // (2026-11-25) the Rijksmuseum: Koreans round a board (probably go), from Siebold's Nippon
    { id: 'koorai', w: 2048, h: 1402, rijks: 'RP-P-1939-1474', bg: '#d9d2bf', spots: [[.504, .554], [.367, .666], [.29, .4], [.64, .3], [.575, .5], [.5, .775]], links: [{ g: 'go' }, { g: 'janggi' }] },
    // (2026-11-25) the Rijksmuseum: a Cairo street photograph — men round a board (probably chess)
    { id: 'cairo', w: 2048, h: 1375, rijks: 'RP-F-F20042', bg: '#8fa3b0', spots: [[.56, .46], [.47, .14], [.26, .57], [.43, .66], [.69, .4], [.075, .5]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: Vanmour's Armenians at cards in Istanbul — the room's first card game
    { id: 'vanmour', w: 2048, h: 1538, rijks: 'SK-A-2010', bg: '#3a2a22', spots: [[.69, .67], [.655, .5], [.115, .56], [.955, .63], [.31, .58], [.5, .66]], links: [{ g: 'poker' }, { g: 'solitaire' }] },
    // (2026-11-25) the Rijksmuseum: an Algiers studio photograph — two men at a rimmed board (probably backgammon)
    { id: 'algiers', w: 1461, h: 2048, rijks: 'RP-F-00-12306', bg: '#c9b994', spots: [[.4, .625], [.466, .28], [.23, .455], [.67, .48], [.43, .705], [.56, .6]], links: [{ g: 'backgammon' }, { ex: 'ottoman' }] },
    // (2026-11-25) the Art Institute of Chicago: a Mexican street-sheet dice game, the circus with squares 2–12
    { id: 'circo', w: 1686, h: 1244, aic: 52020, no: '1944.922', bg: '#cdbf9c', spots: [[.49, .55], [.14, .075], [.38, .19], [.115, .45], [.745, .41], [.86, .9]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Art Institute of Chicago: Posada's lotería sheet — 38 named pictures for the calling game
    { id: 'loteria', w: 1686, h: 1274, aic: 51998, no: '1944.912', bg: '#c9b48e', spots: [[.5, .77], [.095, .18], [.55, .18], [.21, .655], [.44, .655], [.325, .82]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: a 10×10 draughts board sheet, 'jeu polonais'
    { id: 'jeupol', w: 2048, h: 1655, rijks: 'RP-P-OB-203.257', bg: '#e8e4da', spots: [[.557, .021], [.743, .021], [.086, .513], [.93, .51], [.507, .513], [.5, .3]], links: [{ g: 'checkers' }] },
    // (2026-11-25) the Rijksmuseum: Brepols sheet of 28 dominoes and 32 cards to cut out
    { id: 'dkaart', w: 2048, h: 1723, rijks: 'RP-P-OB-201.901', bg: '#e6e1d4', spots: [[.27, .062], [.27, .156], [.45, .838], [.55, .237], [.655, .237], [.455, .938]], links: [{ g: 'solitaire' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Quirin Boel after Teniers: two monkeys at trictrac
    { id: 'apen', w: 2048, h: 1505, rijks: 'RP-P-BI-1933', bg: '#ddd8cc', spots: [[.5, .65], [.2, .55], [.42, .41], [.686, .3], [.4, .8], [.236, .914]], links: [{ g: 'backgammon' }, { ex: 'ottoman' }] },
    // (2026-11-25) the Rijksmuseum: anonymous stereograph, men playing dominoes ('Het dominospel')
    { id: 'dstereo', w: 2048, h: 970, rijks: 'RP-F-F09942', bg: '#d9cfb8', spots: [[.26, .5], [.41, .33], [.34, .22], [.15, .37], [.045, .6], [.7, .55]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: hand-coloured photograph, two women at a go board (from a Manila travel album)
    { id: 'gojo', w: 1692, h: 1234, rijks: 'RP-F-F01161-K', bg: '#c9c6bd', spots: [[.52, .6], [.42, .59], [.28, .33], [.69, .38], [.5, .8], [.49, .27]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    // (2026-11-25) the Art Institute of Chicago: Meade brothers daguerreotype, two men at chess
    { id: 'meade', w: 1686, h: 1403, aic: 250084, no: '2019.462', bg: '#3a2a24', spots: [[.5, .66], [.4, .43], [.64, .38], [.66, .57], [.52, .77], [.1, .5]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Art Institute of Chicago: hanging scroll attributed to Dai Jin, Daoist immortals playing weiqi
    { id: 'weiqidai', w: 1189, h: 2048, aic: 150406, no: '1998.148', bg: '#5d5640', spots: [[.47, .79], [.37, .73], [.58, .76], [.25, .8], [.475, .72], [.955, .34]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    // (2026-11-25) the Rijksmuseum: 'Die Reise um die Welt' — a round dice race game, spaces 1–41, rules in four languages
    { id: 'reise', w: 1611, h: 2048, rijks: 'RP-P-OB-200.986', bg: '#e7e3d8', spots: [[.5, .42], [.5, .71], [.836, .59], [.727, .25], [.25, .28], [.5, .87]], links: [{ ex: 'goose' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Jan van Huchtenburg, prisoners casting dice on a drum for their lives
    { id: 'huchten', w: 2048, h: 1795, rijks: 'SK-A-2675', bg: '#2f2a22', spots: [[.49, .8], [.48, .62], [.7, .7], [.85, .5], [.89, .08], [.14, .21]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: 'Spel der Deugd / Le jeu de la vertu' (1798), a two-dice betting game of virtues and vices
    { id: 'vertu', w: 1486, h: 2048, rijks: 'RP-P-1905-6651', bg: '#e4dfd2', spots: [[.5, .135], [.5, .46], [.21, .45], [.48, .62], [.12, .66], [.25, .85]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Art Institute of Chicago: Posada, 'Los Charros Contrabandistas' — a three-dice race game
    { id: 'charros', w: 1686, h: 1235, aic: 52038, no: '1944.940', bg: '#4a4740', spots: [[.5, .07], [.85, .25], [.24, .8], [.6, .65], [.2, .2], [.47, .84]], links: [{ ex: 'goose' }, { room: 'chance' }] },
    // (2026-11-25) the Art Institute of Chicago: Qing snuff bottle painted with two old men at a weiqi board
    { id: 'snuffwq', w: 1595, h: 2048, aic: 87724, no: '1961.1233', bg: '#8d8f94', spots: [[.55, .58], [.37, .59], [.67, .66], [.33, .48], [.64, .47], [.51, .24]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    // (2026-11-25) the Rijksmuseum: Adriaen van Ostade etching, trictrac players in an inn
    { id: 'ostade', w: 1930, h: 2048, rijks: 'RP-P-OB-12.729', bg: '#d8d4c8', spots: [[.31, .66], [.15, .53], [.37, .53], [.34, .41], [.7, .56], [.6, .38]], links: [{ g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: follower of Mathieu Le Nain, dice players at a round table
    { id: 'lenain', w: 2048, h: 1576, rijks: 'SK-A-3099', bg: '#4a4237', spots: [[.48, .49], [.27, .3], [.63, .24], [.51, .2], [.075, .25], [.86, .68]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Antwerp World's Fair 1894, Tunisian section: card game outside an Arab café
    { id: 'tunisie', w: 2048, h: 1538, rijks: 'RP-F-2001-7-1494-48', bg: '#e6dfcf', spots: [[.483, .6], [.264, .541], [.702, .6], [.475, .67], [.63, .225], [.5, .87]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: caids near Laghouat, Algeria, laying out tiles (probably dominoes)
    { id: 'laghouat', w: 2048, h: 1592, rijks: 'RP-F-F01088-AN', bg: '#cdbb98', spots: [[.506, .624], [.53, .78], [.38, .81], [.34, .2], [.8, .15], [.65, .75]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Cleveland Museum of Art: detail of 'Palace Ladies' (copy after Qiu Ying): court ladies at a weiqi board
    { id: 'hangong', w: 1904, h: 1706, cma: '1954.369', bg: '#6b5a33', spots: [[.61, .35], [.555, .28], [.7, .27], [.205, .33], [.645, .49], [.235, .73]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    // (2026-11-25) the Cleveland Museum of Art: Winslow Homer, 'Backgammon', wood engraving
    { id: 'homerbg', w: 2048, h: 1609, cma: '1942.1484', bg: '#e4e1d8', spots: [[.6, .49], [.4, .26], [.67, .26], [.1, .47], [.3, .72], [.45, .955]], links: [{ g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: coloured stereograph 'The Chess Players', man and woman at chess
    { id: 'chessst', w: 2048, h: 1033, rijks: 'RP-F-F10541', bg: '#d8cdb5', spots: [[.37, .71], [.395, .6], [.314, .31], [.181, .25], [.366, .12], [.75, .5]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Art Institute of Chicago: Posada, 'Corrida de Toros' (1898) — a spiral dice race game of the bullfight
    { id: 'corrida', w: 1544, h: 2048, aic: 52044, no: '1944.943', bg: '#d9d3bf', spots: [[.5, .07], [.47, .42], [.46, .82], [.84, .11], [.12, .81], [.3, .95]], links: [{ ex: 'goose' }, { room: 'chance' }] },
    // (2026-11-25) the Art Institute of Chicago: American ambrotype (1865), three men playing cards
    { id: 'ambrocards', w: 1651, h: 2048, aic: 250224, no: '2019.603', bg: '#3b2c24', spots: [[.47, .5], [.275, .39], [.51, .38], [.72, .4], [.135, .56], [.03, .5]], links: [{ g: 'poker' }, { g: 'solitaire' }] },
    // (2026-11-25) the Cleveland Museum of Art: Winslow Homer, 'Paul Morphy, The Chess Champion', wood engraving, 1859
    { id: 'morphy', w: 1504, h: 2048, cma: '1942.1472', bg: '#e2ded4', spots: [[.114, .538], [.21, .597], [.47, .2], [.52, .33], [.6, .69], [.5, .975]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Cleveland Museum of Art: Johann Zoffany, the Dutton family at cards, Sherborne Park
    { id: 'dutton', w: 2048, h: 1631, cma: '2023.122', bg: '#3e5a5a', spots: [[.35, .66], [.287, .48], [.17, .72], [.553, .48], [.68, .5], [.9, .58]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: 'The X.mas Academics: A Combination Game at Whist' (1773), satire on Cambridge academics
    { id: 'whist', w: 2048, h: 1390, rijks: 'RP-P-2022-211-63', bg: '#ddd9cf', spots: [[.53, .6], [.46, .42], [.69, .3], [.23, .36], [.52, .22], [.85, .73]], links: [{ g: 'solitaire' }] },
    // (2026-11-25) the Rijksmuseum: Paul Hey, three old men at chess in a café
    { id: 'hey', w: 2048, h: 1388, rijks: 'RP-P-OB-16.717', bg: '#e2dccc', spots: [[.45, .74], [.28, .4], [.58, .38], [.75, .3], [.63, .73], [.26, .77]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: coloured stereograph 'The artful card, or, one too many for granny. Hearts are trumps!'
    { id: 'artful', w: 2048, h: 1000, rijks: 'RP-F-F10570', bg: '#d9cfb6', spots: [[.212, .565], [.171, .44], [.396, .498], [.328, .536], [.289, .648], [.396, .297]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Art Institute of Chicago: Cézanne, watercolour study for The Card Players
    { id: 'cezcards', w: 1686, h: 1271, aic: 133136, no: '475.1983', bg: '#e8d2c6', spots: [[.38, .27], [.62, .5], [.58, .68], [.09, .5], [.25, .6], [.72, .6]], links: [{ g: 'poker' }, { g: 'solitaire' }] },
    // (2026-11-25) the Art Institute of Chicago: Vuillard, 'The Game of Checkers' (1899), colour lithograph
    { id: 'vuillardck', w: 1663, h: 2048, aic: 22735, no: '1936.199', bg: '#b8925a', spots: [[.42, .79], [.3, .56], [.6, .42], [.45, .22], [.15, .82], [.29, .31]], links: [{ g: 'checkers' }] },
    // (2026-11-25) the Art Institute of Chicago: Cruikshank after Marryat, 'Game of Chess' (1814)
    { id: 'cruikchess', w: 1686, h: 1198, aic: 90197, no: '1928.1507d', bg: '#c9c79a', spots: [[.48, .55], [.46, .37], [.21, .25], [.66, .27], [.47, .86], [.5, .95]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Art Institute of Chicago: American photograph (c. 1898), woman and child playing dominoes
    { id: 'domino98', w: 1686, h: 1350, aic: 63559, no: '1981.651', bg: '#5e5440', spots: [[.47, .51], [.33, .45], [.62, .38], [.49, .39], [.85, .3], [.73, .88]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Albert Glaser and friends playing cards on a boat, Langkat, Sumatra
    { id: 'langkat', w: 2048, h: 1578, rijks: 'RP-F-2003-107', bg: '#dcd6c6', spots: [[.513, .717], [.388, .452], [.217, .452], [.757, .452], [.708, .657], [.54, .41]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: Indian miniature, two women playing chaturanga
    { id: 'chatur', w: 1400, h: 2048, rijks: 'RP-T-1993-306', bg: '#7a2a22', spots: [[.56, .73], [.39, .59], [.705, .59], [.25, .48], [.2, .38], [.05, .54]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: Indian miniature, four women at chaupar/pachisi on a festival night
    { id: 'shabbarat', w: 1554, h: 2048, rijks: 'RP-T-1993-195', bg: '#7d7d80', spots: [[.462, .625], [.545, .666], [.53, .533], [.86, .54], [.595, .44], [.73, .25]], links: [{ g: 'ludo' }] },
    // (2026-11-25) the Rijksmuseum: Chinese famille-rose vase (1724), women playing go, seal 'Tang Jintang'
    { id: 'govase', w: 1480, h: 2048, rijks: 'AK-NM-6352-B', bg: '#d6d6d4', spots: [[.467, .721], [.353, .6], [.587, .658], [.653, .552], [.38, .48], [.36, .726]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    // (2026-11-25) the Rijksmuseum: surimono (1822): Xuanzong and Yang Guifei playing ban-sugoroku
    { id: 'yokihi', w: 1835, h: 2048, rijks: 'RP-P-1991-545', bg: '#e5e1d6', spots: [[.544, .55], [.265, .375], [.6, .25], [.33, .15], [.865, .31], [.85, .85]], links: [{ g: 'backgammon' }, { ex: 'sugoroku' }] },
    // (2026-11-25) the Rijksmuseum: Disdéri & Cie carte de visite, men in old-fashioned costume playing cards
    { id: 'disderi', w: 1573, h: 1071, rijks: 'RP-F-F01031-12-2', bg: '#e6e0d2', spots: [[.45, .47], [.45, .28], [.32, .33], [.6, .34], [.578, .718], [.9, .5]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: Oortman after Stoopendaal, a 74-space spiral goose game
    { id: 'gans', w: 2048, h: 1785, rijks: 'RP-P-1906-150', bg: '#e4e0d4', spots: [[.6, .45], [.075, .91], [.317, .915], [.494, .68], [.3, .57], [.7, .33]], links: [{ ex: 'goose' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Claudine Stella after Jacques Stella, putti playing merelle (nine men's morris) and flying a kite
    { id: 'merelle', w: 2048, h: 1682, rijks: 'RP-P-2023-61-18', bg: '#ddd8cb', spots: [[.12, .73], [.17, .09], [.77, .45], [.83, .78], [.5, .42], [.5, .865]], links: [{ g: 'morris' }] },
    // (2026-11-25) the Rijksmuseum: stereograph, card party at an outdoor table (Feldbrugge & Co., Groningen stamp)
    { id: 'feldcards', w: 2048, h: 1015, rijks: 'RP-F-F10030', bg: '#d8ccb0', spots: [[.199, .33], [.258, .491], [.309, .512], [.428, .299], [.392, .237], [.21, .7]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: 'De Tempel van 't Geluk' (1816), a spiral dice race game, spaces 1–74
    { id: 'tempel', w: 2048, h: 1816, rijks: 'KOG-ZG-1-35-14', bg: '#cfc6b2', spots: [[.59, .47], [.08, .86], [.36, .92], [.22, .11], [.65, .9], [.71, .6]], links: [{ ex: 'goose' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: miniature verkeer board (1690–1710), probably from Petronella Oortman's dolls' house
    { id: 'verkeer', w: 2048, h: 1478, rijks: 'BK-NM-1010-276', bg: '#cfcfcd', spots: [[.32, .49], [.6, .4], [.36, .57], [.27, .35], [.5, .5], [.18, .4]], links: [{ g: 'backgammon' }, { g: 'chess' }, { g: 'morris' }] },
    // (2026-11-25) the Rijksmuseum: silver miniature draughts/morris board by Frederik van Strant II (1739)
    { id: 'silverbd', w: 2048, h: 1532, rijks: 'BK-15111', bg: '#e2e2e0', spots: [[.36, .71], [.42, .25], [.88, .63], [.45, .5], [.47, .44], [.12, .37]], links: [{ g: 'checkers' }, { g: 'morris' }] },
    // (2026-11-25) the Rijksmuseum: German boxwood chess set (1550) with mounted kings and queens
    { id: 'schaak1550', w: 2048, h: 595, rijks: 'BK-NM-7402', bg: '#d9d8d6', spots: [[.45, .42], [.56, .5], [.92, .38], [.08, .4], [.33, .75], [.68, .8]], links: [{ g: 'chess' }, { ex: 'lewis' }] },
    // (2026-11-25) the Rijksmuseum: family album photo, a backgammon box board and dice cups in a living room
    { id: 'kraaij', w: 2048, h: 1492, rijks: 'RP-F-F01010-C', bg: '#4a3a2c', spots: [[.485, .727], [.412, .652], [.603, .708], [.453, .576], [.486, .113], [.869, .446]], links: [{ g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: Ferdinand De Braekeleer, an old couple playing draughts
    { id: 'braekel', w: 1511, h: 2048, rijks: 'RP-P-1909-2550', bg: '#d9cfb8', spots: [[.4, .63], [.41, .46], [.69, .48], [.25, .8], [.33, .93], [.3, .2]], links: [{ g: 'checkers' }] },
    // (2026-11-25) the Rijksmuseum: after Bunbury, 'Billiards' (1780)
    { id: 'billiard', w: 2048, h: 1430, rijks: 'RP-P-2022-211-36', bg: '#e3dccb', spots: [[.3, .53], [.47, .45], [.44, .31], [.65, .39], [.53, .27], [.75, .33]], links: [{ g: 'carrom' }] },
    // (2026-11-25) the Rijksmuseum: detail of Xu Yanghong's 'One Hundred Children' handscroll: children at a go board
    { id: 'baizi', w: 1580, h: 1119, rijks: 'AK-RAK-2020-3', bg: '#d8d2bc', spots: [[.56, .78], [.42, .8], [.69, .7], [.48, .32], [.88, .55], [.09, .5]], links: [{ g: 'go' }, { ex: 'shosoin' }] },
    // (2026-11-25) the Rijksmuseum: Pieter Schenk II chinoiserie etching: two Chinese women playing cards
    { id: 'schenkcards', w: 2048, h: 1279, rijks: 'RP-P-2013-9-32', bg: '#ece6d6', spots: [[.384, .528], [.233, .366], [.463, .366], [.824, .528], [.095, .735], [.564, .32]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: Chinese famille-rose saucer (1725–35), figures playing go
    { id: 'gosaucer', w: 2048, h: 2003, rijks: 'AK-NM-13689', bg: '#d9d9d6', spots: [[.543, .606], [.4, .54], [.657, .54], [.53, .32], [.386, .22], [.75, .47]], links: [{ g: 'go' }] },
    // (2026-11-25) the Rijksmuseum: Cheetham family album, 'a little card-party' in Russia
    { id: 'cheetham', w: 2048, h: 1615, rijks: 'RP-F-F01050-BH', bg: '#cdb48c', spots: [[.273, .519], [.493, .51], [.652, .52], [.584, .46], [.455, .73], [.5, .96]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: coloured stereograph 'The Problem', a chess game in 18th-century costume
    { id: 'problem', w: 2048, h: 961, rijks: 'RP-F-F10674', bg: '#d6cbb0', spots: [[.24, .532], [.226, .356], [.356, .372], [.213, .795], [.199, .152], [.75, .5]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: ten cards from a Bolognese tarot pack (1660–1718), suit of coins VI–X
    { id: 'tarocco', w: 2048, h: 1403, rijks: 'KOG-ZG-1-34-29', bg: '#efe7d6', spots: [[.16, .25], [.33, .25], [.49, .25], [.66, .25], [.16, .69], [.83, .69]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: field of 48 Delft tiles with children's games (1680–1730)
    { id: 'kindtegel', w: 1565, h: 2048, rijks: 'BK-1955-328-A', bg: '#dfe3e2', spots: [[.25, .07], [.415, .44], [.08, .19], [.04, .02], [.5, .5], [.92, .94]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: miniature walnut board for draughts and mill (1740–60)
    { id: 'dammolen', w: 2048, h: 1971, rijks: 'BK-NM-5783-21', bg: '#cdcdcb', spots: [[.45, .42], [.52, .5], [.27, .45], [.3, .57], [.45, .68], [.6, .33]], links: [{ g: 'checkers' }, { g: 'morris' }] },
    // (2026-11-25) the Rijksmuseum: Nuremberg boxwood draughtsman with Charlemagne's portrait (1525–75)
    { id: 'karelpiece', w: 2048, h: 2048, rijks: 'BK-NM-3213', bg: '#c9c6c1', spots: [[.5, .45], [.5, .65], [.7, .22], [.25, .3], [.45, .19], [.5, .86]], links: [{ g: 'checkers' }, { g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: Pieter van den Berge, 'Le jeu hollandois, la belle vie!' — devils winning a card player's money
    { id: 'vdberge', w: 1307, h: 2048, rijks: 'RP-P-1890-A-15893', bg: '#e1d9c6', spots: [[.36, .36], [.57, .56], [.12, .36], [.66, .68], [.5, .18], [.5, .89]], links: [{ g: 'solitaire' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Giuseppe Maria Crespi, children playing dice in the street
    { id: 'crespi', w: 1346, h: 2048, rijks: 'RP-P-1959-652', bg: '#e6e3da', spots: [[.66, .79], [.43, .6], [.58, .5], [.78, .55], [.7, .42], [.5, .89]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Pellerin & Cie, Épinal: 'Grand jeu de l'oie / Ganzenbord' with rules and counters
    { id: 'epinal', w: 2048, h: 1386, rijks: 'RP-P-OB-201.586', bg: '#e7dfc9', spots: [[.45, .62], [.5, .42], [.08, .3], [.5, .04], [.2, .87], [.13, .045]], links: [{ ex: 'goose' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Jacob Matham, an elegant couple playing tric-trac for money (1621)
    { id: 'matham', w: 2048, h: 1833, rijks: 'RP-P-OB-27.054', bg: '#dcd8cd', spots: [[.43, .62], [.6, .45], [.58, .53], [.5, .28], [.47, .69], [.5, .95]], links: [{ g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: French amateur album: three men playing cards at a garden table, an onlooker
    { id: 'jardin', w: 2048, h: 1430, rijks: 'RP-F-F01164-8-5', bg: '#cfc3a6', spots: [[.483, .51], [.148, .106], [.45, .2], [.711, .29], [.221, .29], [.85, .75]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: album snapshot: family playing cards under an oil lamp
    { id: 'lamplight', w: 1337, h: 945, rijks: 'RP-F-2002-101-3-2', bg: '#2a241e', spots: [[.623, .52], [.6, .14], [.164, .46], [.336, .31], [.479, .36], [.85, .19]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: embroidered top of a folding card table with a card party (1700–25)
    { id: 'borduur', w: 2048, h: 1756, rijks: 'BK-15995-A', bg: '#3a2e24', spots: [[.49, .54], [.33, .55], [.48, .43], [.67, .54], [.47, .27], [.1, .15]], links: [{ g: 'poker' }, { g: 'solitaire' }] },
    // (2026-11-25) the Rijksmuseum: linen cloth printed with a piquet game, purse and counters (1725–50)
    { id: 'piquet', w: 2048, h: 1784, rijks: 'BK-1968-81', bg: '#ece8df', spots: [[.5, .45], [.4, .3], [.8, .45], [.5, .04], [.75, .27], [.78, .8]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: wheel-engraved goblet with two chess players (1815–30)
    { id: 'schaakglas', w: 1655, h: 2048, rijks: 'BK-1978-33', bg: '#dcdcdc', spots: [[.48, .445], [.4, .37], [.585, .38], [.5, .36], [.53, .43], [.675, .36]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: 'Arlequin's Lotto-Spel' (Mindermann & Co.), board in the shape of Harlequin
    { id: 'arlequin', w: 1493, h: 2048, rijks: 'KOG-ZG-1-34-40', bg: '#e9e3d2', spots: [[.65, .1], [.26, .79], [.45, .23], [.54, .6], [.5, .92], [.77, .5]], links: [{ ex: 'goose' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Photo-Club de Paris plate 'La partie du Vicaire' (René Gayant)
    { id: 'vicaire', w: 2048, h: 1414, rijks: 'RP-F-2001-7-1107A-3', bg: '#d8d2c4', spots: [[.65, .594], [.75, .45], [.465, .362], [.575, .39], [.32, .362], [.38, .13]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: Isaac Israels pastel, chess players
    { id: 'israels', w: 2048, h: 1398, rijks: 'SK-A-2912', bg: '#8d8576', spots: [[.5, .64], [.3, .32], [.66, .4], [.53, .3], [.1, .25], [.88, .6]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: Verhoeven-Ball, Louis XI and Anne of Beaujeu at chess (1866)
    { id: 'louisxi', w: 2048, h: 1743, rijks: 'RP-P-1889-A-14606', bg: '#e6dedb', spots: [[.5, .48], [.41, .38], [.57, .37], [.55, .73], [.21, .3], [.5, .85]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: Tieleman Cato Bruining, monks at draughts with Death and a devil
    { id: 'bruining', w: 1614, h: 2048, rijks: 'RP-P-1878-A-705', bg: '#ece9dc', spots: [[.5, .56], [.31, .42], [.57, .41], [.48, .49], [.68, .53], [.22, .745]], links: [{ g: 'checkers' }] },
    // (2026-11-25) the Rijksmuseum: Jan van Vliet, tric-trac players by candlelight (Leiden)
    { id: 'vanvliet', w: 1804, h: 2048, rijks: 'RP-P-1904-2260', bg: '#2e2b26', spots: [[.4, .6], [.33, .37], [.55, .4], [.79, .2], [.81, .45], [.15, .15]], links: [{ g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: François Hermans carte de visite, two women and a girl at a chessboard
    { id: 'hermans', w: 746, h: 1328, rijks: 'RP-F-F00753-G', bg: '#d8cdb6', spots: [[.474, .578], [.395, .544], [.395, .489], [.632, .456], [.494, .856], [.909, .367]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: boxwood draughtsman with a view of Nuremberg (1690)
    { id: 'norimberg', w: 2048, h: 2048, rijks: 'BK-KOG-2643', bg: '#c9c6c1', spots: [[.5, .5], [.28, .33], [.5, .73], [.45, .27], [.62, .38], [.9, .5]], links: [{ g: 'checkers' }, { g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: 'De Toovenaar' (1856), a goose-type spiral race game, spaces 1–63
    { id: 'toovenaar', w: 2048, h: 1695, rijks: 'KOG-ZG-1-34-66', bg: '#ece6d6', spots: [[.42, .6], [.52, .3], [.32, .57], [.95, .14], [.5, .13], [.33, .65]], links: [{ ex: 'goose' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: ivory box with gaming counters by Mariaval le Jeune (1725)
    { id: 'fichesdoos', w: 2048, h: 1609, rijks: 'BK-NM-624-A', bg: '#cfcfcd', spots: [[.43, .4], [.64, .69], [.63, .36], [.36, .3], [.4, .75], [.45, .25]], links: [{ g: 'poker' }, { g: 'solitaire' }] },
    // (2026-11-25) the Art Institute of Chicago: Vuillard, pastel of the artist's mother playing checkers (c. 1890–91)
    { id: 'vuilmere', w: 1686, h: 2038, aic: 86259, no: '1956.35', bg: '#c3c0b5', spots: [[.47, .48], [.58, .28], [.29, .45], [.76, .52], [.4, .2], [.8, .85]], links: [{ g: 'checkers' }] },
    // (2026-11-25) the Rijksmuseum: Adrien de Witte, two men at chess (1877)
    { id: 'dewitte', w: 1558, h: 1691, rijks: 'RP-P-1913-4386', bg: '#5c564c', spots: [[.4, .49], [.55, .43], [.25, .25], [.72, .3], [.3, .62], [.06, .38]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: Charles Rolls after W. Gill, 'The Orphans' playing draughts
    { id: 'orphans', w: 1080, h: 1588, rijks: 'RP-P-1905-6028', bg: '#cfc4ad', spots: [[.48, .54], [.33, .47], [.6, .45], [.55, .33], [.4, .71], [.5, .965]], links: [{ g: 'checkers' }] },
    // (2026-11-25) the Rijksmuseum: Reckleben, Louis XIII and Richelieu at chess (1850)
    { id: 'richelieu', w: 2048, h: 1829, rijks: 'RP-P-1907-4831', bg: '#c9c3b5', spots: [[.45, .49], [.3, .42], [.58, .42], [.07, .32], [.8, .33], [.5, .97]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: after Adam de Coster, tric-trac players by candlelight
    { id: 'coster', w: 2048, h: 1575, rijks: 'RP-P-1960-204', bg: '#2b2824', spots: [[.38, .66], [.6, .58], [.25, .5], [.42, .35], [.13, .33], [.86, .45]], links: [{ g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: Hans Watzek, 'Kiebitz' (1894), halftone in 'La Photographie est-elle un Art?'
    { id: 'kiebitz', w: 1710, h: 1538, rijks: 'RP-F-2001-7-162-18', bg: '#d9d2c2', spots: [[.76, .45], [.64, .27], [.33, .42], [.56, .6], [.9, .06], [.5, .97]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: Esaias van de Velde drawing, tric-trac players in a castle garden (1630)
    { id: 'evdvelde', w: 2048, h: 1258, rijks: 'RP-T-00-280', bg: '#dcdad2', spots: [[.7, .52], [.6, .38], [.8, .45], [.85, .3], [.25, .6], [.12, .82]], links: [{ g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: Leendert van der Cooghen, two men at tric-trac with a monkey in the window (1666)
    { id: 'cooghen', w: 2048, h: 1339, rijks: 'RP-P-BI-6200', bg: '#e6e2d6', spots: [[.48, .6], [.3, .32], [.36, .5], [.22, .2], [.53, .39], [.71, .27]], links: [{ g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: Ferdinand Roybet, 'Le joueur d'échecs' (1875)
    { id: 'roybet', w: 1532, h: 2048, rijks: 'RP-P-1991-247', bg: '#e6e2d8', spots: [[.25, .53], [.55, .27], [.33, .46], [.85, .57], [.2, .32], [.5, .95]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: Le Charivari 1838, 'St. Pierre, mon ami, vous êtes capot!' — artist and model at cards
    { id: 'capot', w: 1451, h: 2048, rijks: 'RP-P-OB-40.891', bg: '#e3e0da', spots: [[.6, .52], [.42, .38], [.76, .35], [.3, .2], [.3, .75], [.5, .93]], links: [{ g: 'solitaire' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: King of Clubs from a 1900 deck with photographs of Native Americans (Vroman / Lazarus & Melzer)
    { id: 'ziacard', w: 1502, h: 2048, rijks: 'RP-F-2020-40-13', bg: '#d9d4c6', spots: [[.107, .16], [.44, .31], [.66, .32], [.5, .55], [.51, .83], [.9, .8]], links: [{ g: 'solitaire' }, { g: 'poker' }] },
    // (2026-11-25) the Rijksmuseum: hand-coloured Japanese photograph, two women and an old man playing go
    { id: 'gothink', w: 1973, h: 1238, rijks: 'RP-F-2001-7-1557B-22', bg: '#d8d2c2', spots: [[.49, .64], [.41, .61], [.645, .32], [.467, .31], [.374, .85], [.543, .775]], links: [{ g: 'go' }] },
    // (2026-11-25) the Rijksmuseum: Francis A. Place, 'Juvenile Gamblers': four boys shooting dice on a crate
    { id: 'craps', w: 1425, h: 2048, rijks: 'RP-F-2001-7-1106C-1', bg: '#cdb9a0', spots: [[.47, .682], [.425, .663], [.595, .536], [.23, .7], [.61, .955], [.47, .8]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Jan Baptist Weenix (possibly), study of a man playing knucklebones, chalk on blue paper (1642-47)
    { id: 'bikkel', w: 1383, h: 2048, rijks: 'RP-T-1899-A-4239', bg: '#c9d0d4', spots: [[.77, .19], [.7, .5], [.8, .78], [.45, .85], [.53, .44], [.18, .45]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Anonymous French design for chessmen, Western and Eastern sides (1850-75)
    { id: 'stukken', w: 1594, h: 2048, rijks: 'RP-T-2020-114', bg: '#b9c8c8', spots: [[.12, .3], [.29, .3], [.47, .27], [.63, .37], [.12, .68], [.63, .73]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: Moolenyzer, 'Bloemenhof of Vermakelijke Roze Tempel', dice game board (1792-1847)
    { id: 'rozetempel', w: 1686, h: 2048, rijks: 'RP-P-2019-2954', bg: '#e9e1cc', spots: [[.5, .08], [.5, .41], [.5, .56], [.37, .38], [.83, .41], [.5, .96]], links: [{ ex: 'goose' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Claudine Stella after Jacques Stella, 'Le Brelan', putti playing cards (1657)
    { id: 'brelan', w: 2048, h: 1757, rijks: 'RP-P-2023-61-32', bg: '#e2dccb', spots: [[.45, .55], [.32, .73], [.22, .3], [.86, .58], [.8, .17], [.51, .83]], links: [{ g: 'poker' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Master PW of Cologne, round playing card, six of parrots (1470-1500)
    { id: 'pwkarte', w: 1998, h: 2048, rijks: 'RP-P-OB-987', bg: '#ece8dc', spots: [[.47, .14], [.61, .86], [.27, .27], [.75, .54], [.47, .74], [.5, .46]], links: [{ g: 'solitaire' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: J. E. Nilson, 'Das Bretspiel': draughts and tocadille in a Rococo frame
    { id: 'nilson', w: 2048, h: 1405, rijks: 'RP-P-1964-2876', bg: '#ece6d8', spots: [[.44, .48], [.68, .6], [.59, .47], [.77, .5], [.28, .45], [.5, .88]], links: [{ g: 'checkers' }, { g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: Joullain after Coypel, 'Les Châteaux de cartes' (1725)
    { id: 'chateau', w: 1399, h: 2048, rijks: 'RP-P-OB-43.810', bg: '#ebe3d3', spots: [[.37, .42], [.12, .47], [.43, .29], [.7, .23], [.22, .79], [.53, .89]], links: [{ g: 'solitaire' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Pugillus facetiarum iconographicarum: ruined young man with dice and an elegant woman (1608-18)
    { id: 'pugillus', w: 2048, h: 1398, rijks: 'RP-P-1996-2', bg: '#e8e4da', spots: [[.25, .3], [.32, .18], [.72, .25], [.7, .55], [.71, .84], [.75, .93]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Cornelis Dusart, the Grootebroek lottery prizes brought home (1694)
    { id: 'grootebroek', w: 1602, h: 2048, rijks: 'RP-P-OB-17.043', bg: '#d8d4cc', spots: [[.42, .4], [.6, .4], [.7, .22], [.13, .27], [.9, .45], [.5, .92]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Caspar Merian after Holbein, two fools dicing (Praise of Folly)
    { id: 'narren', w: 790, h: 728, rijks: 'RP-P-OB-21.869', bg: '#ece2d4', spots: [[.4, .53], [.27, .25], [.44, .09], [.65, .21], [.88, .44], [.52, .86]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Bendorp, 'Vaderlandsch Historiespel', Dutch history goose-type board (1816)
    { id: 'historiespel', w: 2048, h: 1591, rijks: 'RP-P-1908-2540', bg: '#e4e0d6', spots: [[.13, .88], [.5, .5], [.5, .57], [.42, .65], [.49, .31], [.5, .97]], links: [{ ex: 'goose' }] },
    // (2026-11-25) the Rijksmuseum: Daumier, 'Tout ce qu'on voudra' no. 12, draughts players (Le Charivari 1847)
    { id: 'daumier', w: 1543, h: 2048, rijks: 'RP-P-OB-41.043', bg: '#e6e1d6', spots: [[.55, .47], [.4, .43], [.52, .37], [.67, .4], [.3, .24], [.5, .9]], links: [{ g: 'checkers' }] },
    // (2026-11-25) the Rijksmuseum: Valentin after Gérôme, 'Arnautes jouant aux dames' (Goupil)
    { id: 'arnauts', w: 2048, h: 1550, rijks: 'RP-P-1892-A-17724', bg: '#e6e2d8', spots: [[.56, .6], [.3, .41], [.33, .49], [.61, .3], [.64, .49], [.06, .43]], links: [{ g: 'checkers' }] },
    // (2026-11-25) the Rijksmuseum: Jan Luyken for Cornelis de Bruyn's travels (1698): Turks smoking and playing chess
    { id: 'luyken', w: 2048, h: 1664, rijks: 'RP-P-1896-A-19368-1206', bg: '#e4e0d6', spots: [[.6, .71], [.83, .51], [.45, .62], [.14, .43], [.5, .96], [.17, .18]], links: [{ g: 'chess' }, { ex: 'ottoman' }] },
    // (2026-11-25) the Rijksmuseum: Master of the Amsterdam Cabinet, Card Players, drypoint (1483-87)
    { id: 'kabinet', w: 1949, h: 2048, rijks: 'RP-P-OB-937', bg: '#ece8de', spots: [[.45, .3], [.5, .6], [.32, .32], [.25, .84], [.66, .82], [.92, .2]], links: [{ g: 'solitaire' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Jan Lievens, Quarrelling Card Players and Death (1638)
    { id: 'lievens', w: 2048, h: 1555, rijks: 'RP-P-OB-12.544', bg: '#e2ddd2', spots: [[.56, .25], [.62, .07], [.44, .24], [.72, .28], [.47, .76], [.25, .95]], links: [{ g: 'solitaire' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Cornelis Anthonisz., Sorgheloos series 4/6: the game of chance (1541)
    { id: 'sorgheloos', w: 1943, h: 2048, rijks: 'RP-P-1932-121D', bg: '#e8e1d0', spots: [[.39, .59], [.48, .41], [.33, .41], [.2, .54], [.64, .53], [.85, .5]], links: [{ room: 'chance' }, { g: 'solitaire' }] },
    // (2026-11-25) the Rijksmuseum: 'Alea Belli': satire on the Northern War, Swede and Dane at tric-trac (1656)
    { id: 'aleabelli', w: 2048, h: 1646, rijks: 'RP-P-OB-81.843', bg: '#e4e0d6', spots: [[.47, .52], [.45, .61], [.47, .09], [.84, .65], [.45, .83], [.95, .07]], links: [{ g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: Kubota Shunman surimono: Hyakunin isshu poem cards and their box (1806)
    { id: 'shunman', w: 2048, h: 1480, rijks: 'RP-P-1995-287', bg: '#efe9dc', spots: [[.71, .63], [.52, .73], [.3, .86], [.38, .28], [.87, .33], [.86, .8]], links: [{ g: 'solitaire' }] },
    // (2026-11-25) the Rijksmuseum: G. M. Mitelli, 'Gioco de mestieri', dice game of twenty trades (1698)
    { id: 'mitelli', w: 2048, h: 1535, rijks: 'RP-P-2015-26-1606', bg: '#e8e3d6', spots: [[.51, .03], [.06, .09], [.49, .17], [.89, .17], [.45, .88], [.91, .98]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: William Hogarth, 'The Lottery' (1721)
    { id: 'hogarth', w: 2048, h: 1681, rijks: 'RP-P-OB-18.741', bg: '#e4dfd2', spots: [[.26, .29], [.78, .29], [.5, .24], [.49, .52], [.78, .65], [.5, .89]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: G. D. Matthieu, ladies playing draughts by candlelight (1765)
    { id: 'matthieu', w: 2048, h: 1680, rijks: 'RP-P-1999-31', bg: '#e4e0d8', spots: [[.4, .67], [.49, .29], [.45, .8], [.36, .33], [.67, .25], [.79, .97]], links: [{ g: 'checkers' }] },
    // (2026-11-25) the Rijksmuseum: Canot after Pillement, Chinese children's games: house of cards (1759)
    { id: 'pillement', w: 1324, h: 2048, rijks: 'RP-P-1887-A-12359', bg: '#eee8de', spots: [[.53, .25], [.41, .27], [.66, .19], [.5, .8], [.38, .85], [.5, .99]], links: [{ g: 'solitaire' }, { room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Gebroeders Koster, 'Het skating-rink spel', goose-type board (1870)
    { id: 'skating', w: 2048, h: 1533, rijks: 'RP-P-OB-201.529', bg: '#ece3d0', spots: [[.5, .45], [.52, .73], [.39, .07], [.18, .72], [.08, .2], [.45, .96]], links: [{ ex: 'goose' }] },
    // (2026-11-25) the Rijksmuseum: Gavarni in Le Charivari 1837: a wife watching her husband and lover at a board game
    { id: 'gavarni', w: 1371, h: 2048, rijks: 'RP-P-OB-40.831', bg: '#e8ddcd', spots: [[.16, .32], [.39, .49], [.63, .32], [.81, .16], [.93, .16], [.51, .95]], links: [{ g: 'checkers' }, { g: 'backgammon' }] },
    // (2026-11-25) the Rijksmuseum: Bernard Picart, lottery on a stage (Great Mirror of Folly, 1720)
    { id: 'picart', w: 2048, h: 1293, rijks: 'RP-P-OB-51.357X', bg: '#e6e2d8', spots: [[.57, .47], [.68, .46], [.32, .73], [.62, .8], [.94, .86], [.07, .95]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: Goose game satirising the bull Unigenitus (1724)
    { id: 'unigenitus', w: 2048, h: 1626, rijks: 'RP-P-1970-479', bg: '#e8e3d6', spots: [[.5, .13], [.5, .4], [.1, .11], [.89, .11], [.1, .45], [.56, .82]], links: [{ ex: 'goose' }] },
    // (2026-11-25) the Rijksmuseum: David Bles, study of a man playing chess (1876)
    { id: 'bles', w: 2048, h: 1578, rijks: 'RP-T-1941-47(R)', bg: '#d9d2c4', spots: [[.58, .35], [.48, .22], [.25, .6], [.85, .65], [.08, .77], [.82, .93]], links: [{ g: 'chess' }] },
    // (2026-11-25) the Rijksmuseum: Visscher, 'Het nieuw en vermaeckelyck Ghanse-spel' with rules (1612-52)
    { id: 'visscher', w: 2048, h: 1785, rijks: 'RP-P-1893-A-18144', bg: '#e6e1d4', spots: [[.62, .42], [.33, .37], [.71, .72], [.45, .78], [.24, .32], [.12, .62]], links: [{ ex: 'goose' }] },
    // (2026-11-25) the Rijksmuseum: Gavarni, 'Une tombola' (La Caricature 1840): Pierrots hold a carnival lottery
    { id: 'tombola', w: 1407, h: 2048, rijks: 'RP-P-1898-A-21391', bg: '#e8e0d2', spots: [[.32, .19], [.54, .28], [.8, .28], [.57, .44], [.37, .56], [.5, .96]], links: [{ room: 'chance' }] },
    // (2026-11-25) the Rijksmuseum: 'Nêerlands Staatkundich Werp Spel', anti-Patriot board game (1793)
    { id: 'patriotten', w: 2048, h: 1604, rijks: 'RP-P-1888-A-12939', bg: '#ebe7de', spots: [[.52, .5], [.54, .36], [.52, .11], [.36, .42], [.36, .82], [.71, .8]], links: [{ ex: 'goose' }, { room: 'chance' }] },
  ];
  // (2026-11-24 ユーザー: 読み物と同じく地域で絞る) each work's region — the world map's four (asia / europe / mea / americas). A new work: add it here.
  const REGION = { nefertari: 'mea', shahnama: 'mea', hydria: 'europe', liberale: 'europe', mirror: 'europe', morris: 'europe', teniers: 'europe', webb: 'europe', vuillard: 'europe',
    talbot: 'europe', pvl: 'europe', ingram: 'europe', liubo: 'asia', chaupar: 'asia', shogi: 'asia', sugoroku: 'asia', weiqi: 'asia', leifeng: 'asia', tutinama: 'asia', imari: 'asia',
    shoei: 'asia', umaya: 'asia', goryeo: 'asia', kangra: 'asia', kiyohiro: 'asia', eakins: 'americas' };
  // (2026-11-27) the works added 11-24…27 (made in → region; a print made in Europe of a far-off scene stays 'europe', as ingram does)
  Object.assign(REGION, {posada: 'americas', jintile: 'asia', kyosai: 'asia', yokuts: 'americas', hokkei: 'asia', vorsterman: 'europe', zorn: 'europe', kota: 'asia', coyote: 'americas', mons: 'europe', stembus: 'europe', koorai: 'europe', cairo: 'mea', vanmour: 'mea', algiers: 'mea', circo: 'americas', loteria: 'americas', jeupol: 'europe', dkaart: 'europe', apen: 'europe', dstereo: 'europe', gojo: 'asia', meade: 'americas', weiqidai: 'asia', reise: 'europe', huchten: 'europe', vertu: 'europe', charros: 'americas', snuffwq: 'asia', ostade: 'europe', lenain: 'europe', tunisie: 'europe', laghouat: 'mea', hangong: 'asia', homerbg: 'americas', chessst: 'europe', corrida: 'americas', ambrocards: 'americas', morphy: 'americas', dutton: 'europe', whist: 'europe', hey: 'europe', artful: 'europe', cezcards: 'europe', vuillardck: 'europe', cruikchess: 'europe', domino98: 'americas', langkat: 'asia', chatur: 'asia', shabbarat: 'asia', govase: 'asia', yokihi: 'asia', disderi: 'europe', gans: 'europe', merelle: 'europe', feldcards: 'europe', tempel: 'europe', verkeer: 'europe', silverbd: 'europe', schaak1550: 'europe', kraaij: 'europe', braekel: 'europe', billiard: 'europe', baizi: 'asia', schenkcards: 'europe', gosaucer: 'asia', cheetham: 'europe', problem: 'europe', tarocco: 'europe', kindtegel: 'europe', dammolen: 'europe', karelpiece: 'europe', vdberge: 'europe', crespi: 'europe', epinal: 'europe', matham: 'europe', jardin: 'europe', lamplight: 'europe', borduur: 'europe', piquet: 'europe', schaakglas: 'europe', arlequin: 'europe', vicaire: 'europe', israels: 'europe', louisxi: 'europe', bruining: 'europe', vanvliet: 'europe', hermans: 'europe', norimberg: 'europe', toovenaar: 'europe', fichesdoos: 'europe', vuilmere: 'europe', dewitte: 'europe', orphans: 'europe', richelieu: 'europe', coster: 'europe', kiebitz: 'europe', evdvelde: 'europe', cooghen: 'europe', roybet: 'europe', capot: 'europe', ziacard: 'americas', gothink: 'asia', craps: 'americas', bikkel: 'europe', stukken: 'europe', rozetempel: 'europe', brelan: 'europe', pwkarte: 'europe', nilson: 'europe', chateau: 'europe', pugillus: 'europe', grootebroek: 'europe', narren: 'europe', historiespel: 'europe', daumier: 'europe', arnauts: 'europe', luyken: 'europe', kabinet: 'europe', lievens: 'europe', sorgheloos: 'europe', aleabelli: 'europe', shunman: 'asia', mitelli: 'europe', hogarth: 'europe', matthieu: 'europe', pillement: 'europe', skating: 'europe', gavarni: 'europe', picart: 'europe', unigenitus: 'europe', bles: 'europe', visscher: 'europe', tombola: 'europe', patriotten: 'europe' });
  let region = (() => { try { return localStorage.getItem('atlas-paint-region') || 'all'; } catch (e) { return 'all'; } })();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let host = null, ctx = null, lang = 'ja', el = {}, cur = null;
  const zl = i => { const Z = window.AtlasZoomT || {}; return (Z[lang] || Z.en || ['+', '−', '⤢'])[i]; };   // (the zoom buttons' spoken names, from worldmap.js)
  const T = () => window.MUSEUM_PAINT_T || {};
  const tx = () => T()[lang] || T().en || {};
  const u = k => (tx().ui && tx().ui[k]) || ((T().en || {}).ui || {})[k] || k;
  const wt = id => Object.assign({}, (T().en || {})[id] || {}, tx()[id] || {});   // (a language may leave out the record's fields that read the same: size, credit line)

  /* ---------- the wall ---------- */
  // (2026-11-27 ユーザー: ゲーム別・時代別でも絞る) the game a work shows (its links' games, then the chance room), the period (from its date)
  const LS = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, SS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let gsel = LS('atlas-paint-game', 'all'), esel = LS('atlas-paint-era', 'all');
  const gamesOf = W => { const a = W.links.filter(L => L.g).map(L => L.g); if (W.links.some(L => L.room === 'chance')) a.push('@chance'); return a; };
  const yearOf = W => { const d = ((T().en || {})[W.id] || {}).date || ''; const bc = /BCE|\bBC\b/.test(d); let m = d.match(/\d{3,4}/); if (m) return bc ? -m[0] : +m[0];
    m = d.match(/(\d{1,2})(?:st|nd|rd|th)\b[^0-9]*century/i); return m ? (bc ? -1 : 1) * (m[1] * 100 - 50) : null; };
  const ERAS = ['e0', 'e1', 'e2', 'e3', 'e4'];
  const eraOf = W => { const y = yearOf(W); return y == null ? null : y < 1500 ? 'e0' : y < 1700 ? 'e1' : y < 1800 ? 'e2' : y < 1900 ? 'e3' : 'e4'; };
  const fit = (W, o) => (o.r === 'all' || REGION[W.id] === o.r) && (o.g === 'all' || gamesOf(W).includes(o.g)) && (o.e === 'all' || eraOf(W) === o.e);
  const gName = g => g === '@chance' ? u('room_chance') : (() => { const q = (ctx.games || []).find(x => x.id === g); return q && ctx.gname ? ctx.gname(q) : g; })();
  const allL = () => window.AtlasMap && AtlasMap.label ? AtlasMap.label('all', lang) : 'All';
  const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  let ddl = null;
  function shutDD(back) { if (!ddl) return; const b = ddl._b; ddl.remove(); ddl = null; removeEventListener('pointerdown', outDD, true); removeEventListener('resize', shutDD); removeEventListener('scroll', onScr, true);
    if (b) { b.setAttribute('aria-expanded', 'false'); if (back) b.focus(); } }
  const outDD = e => { if (ddl && !ddl.contains(e.target) && e.target !== ddl._b && !ddl._b.contains(e.target)) shutDD(); };
  const onScr = e => { if (ddl && !ddl.contains(e.target)) shutDD(); };
  // the portal's pull-down (no system <select>): a chip that shows the choice; its list floats under it (on a phone held upright, a sheet at the bottom)
  function openDD(b, items, cur, pick) {
    if (ddl && ddl._b === b) { shutDD(true); return; } shutDD();
    const l = document.createElement('div'); l.className = 'ptddl'; l.setAttribute('role', 'listbox'); l._b = b; ddl = l;
    l.innerHTML = items.map(([k, nm, n]) => `<button type="button" role="option" data-k="${esc(k)}" aria-selected="${k === cur}"${n ? '' : ' disabled'}><span>${esc(nm)}</span><em>${n}</em></button>`).join('');
    document.body.appendChild(l); b.setAttribute('aria-expanded', 'true');
    const sheet = matchMedia('(max-width:640px)').matches; l.classList.toggle('sheet', sheet); const r = b.getBoundingClientRect();
    // the floor: the page's own bars along the bottom (the news line, the phone's tab bar) — the list stops above them
    let fl = innerHeight; for (const e of document.elementsFromPoint(Math.min(innerWidth - 10, Math.max(10, r.left + 20)), innerHeight - 3)) { if (l.contains(e)) continue; const ps = getComputedStyle(e).position; if (ps === 'fixed' || ps === 'sticky') fl = Math.min(fl, e.getBoundingClientRect().top); }
    if (fl < innerHeight / 2) fl = innerHeight;
    if (sheet) { l.style.bottom = (innerHeight - fl + 8) + 'px'; l.style.maxHeight = Math.min(520, (fl - 16) * .75) + 'px'; }
    else { const w = l.offsetWidth, rtl = getComputedStyle(b).direction === 'rtl';
      let x = rtl ? r.right - w : r.left; x = Math.max(8, Math.min(x, innerWidth - w - 8)); const below = fl - r.bottom - 12, above = r.top - 12;
      if (below >= Math.min(l.scrollHeight, 220) || below >= above) { l.style.top = (r.bottom + 6) + 'px'; l.style.maxHeight = Math.max(160, below) + 'px'; } else { l.style.bottom = (innerHeight - r.top + 6) + 'px'; l.style.maxHeight = Math.max(160, above) + 'px'; }
      l.style.left = x + 'px'; }
    l.onclick = e => { const o = e.target.closest('button[data-k]'); if (!o || o.disabled) return; shutDD(true); pick(o.dataset.k); };
    l.onkeydown = e => { const os = [...l.querySelectorAll('button:not([disabled])')], i = os.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); shutDD(true); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = os[(i + (e.key === 'ArrowDown' ? 1 : -1) + os.length) % os.length]; if (n) n.focus(); } };
    setTimeout(() => { addEventListener('pointerdown', outDD, true); addEventListener('resize', shutDD); addEventListener('scroll', onScr, true); }, 0);
    const on = l.querySelector('[aria-selected=true]') || l.querySelector('button:not([disabled])'); if (on) { on.focus({ preventScroll: true }); on.scrollIntoView({ block: 'nearest' }); }
  }
  function wall() {
    el.lead.textContent = u('lead'); shutDD();
    const RG = ((window.AtlasMap && AtlasMap.REG) || ['all', 'asia', 'europe', 'mea', 'americas']), rl = k => window.AtlasMap && AtlasMap.label ? AtlasMap.label(k, lang) : k;
    const st = { r: region, g: gsel, e: esel };
    const n = o => WORKS.filter(W => fit(W, Object.assign({}, st, o))).length;
    if (gsel !== 'all' && !WORKS.some(W => gamesOf(W).includes(gsel))) gsel = st.g = 'all';
    if (region !== 'all' && !n({ r: region })) region = st.r = 'all';
    // the games, the most painted first (the chance room last); the periods in time order
    const gc = {}; WORKS.forEach(W => gamesOf(W).forEach(g => gc[g] = (gc[g] || 0) + 1));
    const GL = Object.keys(gc).sort((a, b) => (a === '@chance') - (b === '@chance') || gc[b] - gc[a] || gName(a).localeCompare(gName(b)));
    const chips = document.createElement('div'); chips.className = 'chips cats ptreg'; chips.setAttribute('role', 'group');
    const ddb = (k, lb, v, vl) => `<button type="button" class="chip cat ptdd" data-dd="${k}" aria-haspopup="listbox" aria-expanded="false" aria-pressed="${v !== 'all'}"><span class="ptddk">${esc(lb)}</span><b>${esc(vl)}</b>${CHEV}</button>`;
    // (2026-11-27 ユーザー: 描かれたゲームのレイアウトが崩れている — 5 region chips + 2 pull-downs ran onto a second line) the region is a
    // pull-down too: search · 地域 · ゲーム · 時代 in one line, the same three controls everywhere
    chips.innerHTML = ddb('r', u('region'), region, region === 'all' ? allL() : rl(region)) + ddb('g', u('game'), gsel, gsel === 'all' ? allL() : gName(gsel)) + ddb('e', u('era'), esel, esel === 'all' ? allL() : u('era_' + esel));
    const re = (k, v) => { wall(); requestAnimationFrame(() => { const c = document.querySelector(`.ptreg [data-${k}="${v}"]`); if (c) c.focus({ preventScroll: true }); }); };
    chips.querySelector('[data-dd="r"]').onclick = e => openDD(e.currentTarget, RG.filter(k => k === 'all' || n({ r: k }) || k === region).map(k => [k, rl(k), n({ r: k })]), region, k => { region = k; SS('atlas-paint-region', k); re('dd', 'r'); });
    chips.querySelector('[data-dd="g"]').onclick = e => openDD(e.currentTarget, [['all', allL(), n({ g: 'all' })], ...GL.map(g => [g, gName(g), n({ g })])], gsel, k => { gsel = k; SS('atlas-paint-game', k); re('dd', 'g'); });
    chips.querySelector('[data-dd="e"]').onclick = e => openDD(e.currentTarget, [['all', allL(), n({ e: 'all' })], ...ERAS.map(k => [k, u('era_' + k), n({ e: k })])], esel, k => { esel = k; SS('atlas-paint-era', k); re('dd', 'e'); });
    el.grid.innerHTML = WORKS.filter(W => fit(W, st)).map(W => { const x = wt(W.id);
      return `<button type="button" class="ptc" data-w="${W.id}" style="--mat:${W.bg}"><span class="ptf"><img src="${IMG}${W.id}-t.webp?v=${V}" alt="${esc(x.title)}" loading="lazy" width="${W.w}" height="${W.h}"></span>
        <span class="ptl"><b>${esc(x.title)}</b><small>${esc(x.date)} · ${esc(x.place)}</small><em>${esc(x.game || '')}</em></span></button>`; }).join('');
    el.grid.querySelectorAll('[data-w]').forEach(b => b.onclick = () => openWork(b.dataset.w));
    if (window.AtlasMuseum && AtlasMuseum.pager) AtlasMuseum.pager(el.grid, ['paint', region, gsel, esel].filter((x, i) => !i || x !== 'all').join('-'), { rows: { pc: 3, phone: 4 }, extra: chips });
    el.credit.innerHTML = esc(u('credit'));
    if (window.AtlasMuseum && AtlasMuseum.catalog) AtlasMuseum.catalog('paint', WORKS.map(W => ({ id: W.id, img: `${IMG}${W.id}-t.webp?v=${V}`, t: wt(W.id).title })));
  }
  // (2026-11-27) from a game's card (the map): the works that show it — how many, and the wall shown with only them
  const countOf = g => WORKS.filter(W => gamesOf(W).includes(g)).length;
  function showGame(g) { gsel = countOf(g) ? g : 'all'; esel = 'all'; region = 'all'; SS('atlas-paint-game', gsel); SS('atlas-paint-era', 'all'); SS('atlas-paint-region', 'all'); if (host && host.isConnected && ctx) wall(); }

  /* ---------- the viewer ---------- */
  // 番号を隠す (2026-11-24 ユーザー): one switch for the numbered spots, shared with the other room ('atlas-museum-nospots')
  const NOSP = 'atlas-museum-nospots', SPT = { ja: '番号を隠す', en: 'Hide numbers', zh: '隐藏编号', 'zh-TW': '隱藏編號', ko: '번호 숨기기', es: 'Ocultar números', fr: 'Masquer les numéros', pt: 'Ocultar números', de: 'Nummern ausblenden', ru: 'Скрыть номера', tr: 'Numaraları gizle', id: 'Sembunyikan nomor', hi: 'नंबर छिपाएँ', ar: 'إخفاء الأرقام' };
  const noSpots = () => { try { return localStorage.getItem(NOSP) === '1'; } catch (e) { return false; } };
  let ov = null, vs = null;   // the overlay; the view: { s (scale), x, y (translation, px), W, H (the picture at s = 1), fit }
  const MK = (r, ids, n) => { try { if (window.AtlasMuseum && AtlasMuseum.mark) AtlasMuseum.mark(r, ids, n); } catch (e) {} };   // (館内スタンプ帳)
  let ret = null;
  function openWork(id, n, keep) {
    const W = WORKS.find(w => w.id === id); if (!W) return; MK('paint', id, WORKS.length); const was = !!cur; cur = W;
    if (!was) ret = document.activeElement;   // (focus goes back here when the viewer closes)
    if (!keep && !was) try { history.pushState({ ptv: 1 }, ''); } catch (e) {}   // (the back button closes the viewer)
    if (!ov) build();
    const x = wt(W.id);
    // (2026-12-01) phones open the half-size copy <id>-h.webp (≤ 1024 px, about a quarter of the bytes); the full picture comes when zoomed past it (apply → sharpen)
    const im = ov.querySelector('.ptvimg'); im.dataset.full = '';
    im.src = SMALL() ? `${IMG}${W.id}-h.webp?v=${V}` : `${IMG}${W.id}.webp?v=${V}`; im.dataset.full = SMALL() ? '' : '1'; im.alt = x.title || '';
    ov.querySelector('.ptvh').textContent = x.title || '';
    ov.querySelector('.ptvsub').textContent = [x.artist, x.date, x.place].filter(Boolean).join(' · ');
    ov.querySelector('.ptvbody').innerHTML = (x.p || []).map(p => `<p>${esc(p)}</p>`).join('');
    const sp = x.spots || [];
    ov.querySelector('.ptvspl').innerHTML = W.spots.map((_, i) => `<li><button type="button" data-n="${i}"><i>${i + 1}</i><span><b>${esc((sp[i] || [])[0] || '')}</b>${esc((sp[i] || [])[1] || '')}</span></button></li>`).join('');
    ov.querySelector('.ptvspots').innerHTML = W.spots.map((p, i) => `<button type="button" class="ptsp" data-n="${i}" style="left:${p[0] * 100}%;top:${p[1] * 100}%" aria-label="${i + 1}">${i + 1}</button>`).join('');
    const games = ctx.games || [];
    ov.querySelector('.ptvlinks').innerHTML = W.links.map(L => {
      if (L.g) { const g = games.find(q => q.id === L.g); return g ? `<button type="button" class="chlk" data-g="${L.g}"><i>${esc(u('game'))}</i>${esc(ctx.gname ? ctx.gname(g) : L.g)}</button>` : ''; }
      if (L.ex) { const mu = (window.ATLAS_MU || {})[L.ex], nm = (mu && mu.n && (mu.n[lang] || mu.n.en)) || (tx().ex || {})[L.ex] || ((T().en || {}).ex || {})[L.ex] || L.ex; return `<button type="button" class="chlk ex" data-ex="${L.ex}"><i>${esc(u('exhibit'))}</i>${esc(nm)}</button>`; }
      return `<button type="button" class="chlk rm" data-room="${L.room}"><i>${esc(u('room'))}</i>${esc(u('room_' + L.room))}</button>`; }).join('');
    ov.querySelector('.ptvrec').innerHTML = [[u('r_artist'), x.artist], [u('r_date'), x.date], [u('r_place'), x.place], [u('r_medium'), x.medium], [u('r_size'), x.size],
      [u('r_museum'), W.rijks ? u('rijks') + ' ' + W.rijks : W.aic ? u('aic') + ' ' + W.no : W.cma ? u('cma') + ' ' + W.cma : u('met') + ' ' + W.no], [u('r_credit'), x.credit], [u('r_rights'), u('cc0')]].filter(r => r[1]).map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')
      + `<dt></dt><dd><a href="${W.rijks ? 'https://www.rijksmuseum.nl/en/collection/' + W.rijks : W.aic ? 'https://www.artic.edu/artworks/' + W.aic : W.cma ? 'https://www.clevelandart.org/art/' + W.cma : 'https://www.metmuseum.org/art/collection/search/' + W.met}" target="_blank" rel="noopener">${esc(u('metlink'))} ↗</a></dd>`;
    ov.querySelector('.ptvlinks').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { window.AtlasPaint.onClose = null; close(true); ctx.open && ctx.open(b.dataset.g); });
    ov.querySelector('.ptvlinks').querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { window.AtlasPaint.onClose = null; close(true); ctx.goEx && ctx.goEx(b.dataset.ex); });
    ov.querySelector('.ptvlinks').querySelectorAll('[data-room]').forEach(b => b.onclick = () => { window.AtlasPaint.onClose = null; close(true); ctx.goRoom && ctx.goRoom(b.dataset.room); });
    ov.querySelectorAll('[data-n]').forEach(b => b.onclick = e => { e.stopPropagation(); spot(+b.dataset.n); });
    ov.querySelector('.ptvlinksh').textContent = u('links'); ov.querySelector('.ptvsph').textContent = u('details'); ov.querySelector('.ptvrech').textContent = u('record');
    ov.querySelector('.ptvhint').textContent = u('hint');
    const idx = WORKS.indexOf(W);
    ov.querySelector('[data-k="prev"]').disabled = idx === 0; ov.querySelector('[data-k="next"]').disabled = idx === WORKS.length - 1;
    ov.querySelector('.ptvcount').textContent = `${idx + 1} / ${WORKS.length}`;
    ov.querySelector('.ptvside').scrollTop = 0;
    ov.classList.add('on'); document.documentElement.classList.add('ptv-open');
    vs = { s: 1, x: 0, y: 0, W: 0, H: 0, fit: 1 }; hiSpot(-1);
    requestAnimationFrame(() => { fitView(); if (n != null) spot(n); if (!was) { const x = ov.querySelector('[data-k="x"]'); if (x) x.focus({ preventScroll: true }); } });
  }
  function close(nohist) { if (!ov || !ov.classList.contains('on')) return; ov.classList.remove('on'); document.documentElement.classList.remove('ptv-open'); cur = null; if (!nohist) try { if (history.state && history.state.ptv) history.back(); } catch (e) {}
    // (2026-11-24 audit: back where you were) a room that opened the viewer from elsewhere (a story's figure) takes the reader back; otherwise focus returns to what opened it
    const f = window.AtlasPaint && AtlasPaint.onClose; if (window.AtlasPaint) AtlasPaint.onClose = null; const r0 = ret; ret = null;
    if (f) f(); else if (r0 && r0.isConnected && r0.offsetParent) r0.focus({ preventScroll: true }); }
  function fitView() {
    if (!cur) return; const st = ov.querySelector('.ptvstage'), sw = st.clientWidth, sh = st.clientHeight, pad = innerWidth < 820 ? 12 : 28;
    const k = Math.min((sw - pad * 2) / cur.w, (sh - pad * 2) / cur.h);
    vs.W = cur.w * k; vs.H = cur.h * k; vs.fit = 1; vs.s = 1; vs.x = (sw - vs.W) / 2; vs.y = (sh - vs.H) / 2; apply(false);
  }
  function clamp() { const st = ov.querySelector('.ptvstage'), sw = st.clientWidth, sh = st.clientHeight, w = vs.W * vs.s, h = vs.H * vs.s;
    vs.x = w <= sw ? (sw - w) / 2 : Math.min(0, Math.max(sw - w, vs.x)); vs.y = h <= sh ? (sh - h) / 2 : Math.min(0, Math.max(sh - h, vs.y)); }
  const SMALL = () => innerWidth < 820 || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function sharpen() {   // the half-size copy is shown larger than its own pixels: fetch the full picture, swap when it has come
    const im = ov.querySelector('.ptvimg'), W = cur; if (!W || im.dataset.full) return;
    const hw = W.w * Math.min(1, 1024 / Math.max(W.w, W.h));
    if (vs.W * vs.s * (window.devicePixelRatio || 1) <= hw * 1.25) return;
    im.dataset.full = '1'; const src = `${IMG}${W.id}.webp?v=${V}`, pre = new Image();
    pre.onload = () => { if (cur === W) im.src = src; }; pre.src = src;
  }
  function apply(anim) {
    const f = ov.querySelector('.ptvframe'); f.classList.toggle('anim', !!anim); clamp();
    f.style.width = vs.W + 'px'; f.style.height = vs.H + 'px'; f.style.transform = `translate(${vs.x}px,${vs.y}px) scale(${vs.s})`;
    sharpen();
    f.style.setProperty('--is', 1 / vs.s); ov.querySelector('[data-k="out"]').disabled = vs.s <= 1.001; ov.querySelector('[data-k="in"]').disabled = vs.s >= 5.99;
  }
  function zoomAt(k, cx, cy, anim) { const s1 = Math.max(1, Math.min(6, vs.s * k)), r = s1 / vs.s; vs.x = cx - (cx - vs.x) * r; vs.y = cy - (cy - vs.y) * r; vs.s = s1; apply(anim); }
  function center() { const st = ov.querySelector('.ptvstage'); return [st.clientWidth / 2, st.clientHeight / 2]; }
  let hi = -1;
  function hiSpot(n) { hi = n; ov.querySelectorAll('.ptsp').forEach(b => b.classList.toggle('on', +b.dataset.n === n)); ov.querySelectorAll('.ptvspl button').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
    const cap = ov.querySelector('.ptvcap'), sp = (wt(cur.id).spots || [])[n];
    if (n < 0 || !sp) { cap.classList.remove('on'); return; } cap.innerHTML = `<i>${n + 1}</i><span><b>${esc(sp[0])}</b>${esc(sp[1])}</span><button type="button" aria-label="×">×</button>`; cap.classList.add('on');
    cap.querySelector('button').onclick = e => { e.stopPropagation(); hiSpot(-1); }; }
  // a detail: zoom in on it (2.6×) and show its words
  function spot(n) {
    if (!cur) return; if (hi === n) { hiSpot(-1); return; } const p = cur.spots[n], st = ov.querySelector('.ptvstage'), sw = st.clientWidth, sh = st.clientHeight;
    const s1 = Math.max(vs.s, 2.6); vs.s = s1; vs.x = sw / 2 - p[0] * vs.W * s1; vs.y = sh * (innerWidth < 820 ? .42 : .5) - p[1] * vs.H * s1; apply(true); hiSpot(n);
    const li = ov.querySelector(`.ptvspl button[data-n="${n}"]`); if (li && innerWidth >= 820) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function build() {
    ov = document.createElement('div'); ov.className = 'ptv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `<div class="ptvstage"><div class="ptvframe"><img class="ptvimg" alt="" draggable="false"><div class="ptvspots"></div></div>
        <div class="ptvtools" dir="ltr"><button type="button" data-k="prev" aria-label="←">‹</button><span class="ptvcount"></span><button type="button" data-k="next" aria-label="→">›</button>
          <span class="sep"></span><button type="button" data-k="out" aria-label="${zl(1)}">−</button><button type="button" data-k="fit" aria-label="${zl(2)}">⤢</button><button type="button" data-k="in" aria-label="${zl(0)}">+</button><span class="sep"></span><button type="button" data-k="spots" class="ptvnum" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="sl" d="M4 4l16 16"/></svg></button></div>
        <div class="ptvcap"></div><p class="ptvhint"></p><button type="button" class="ptvx" data-k="x" aria-label="×">×</button></div>
      <aside class="ptvside"><h3 class="ptvh"></h3><p class="ptvsub"></p><div class="ptvbody"></div>
        <h4 class="ptvsph"></h4><ol class="ptvspl"></ol><h4 class="ptvlinksh"></h4><div class="ptvlinks"></div><h4 class="ptvrech"></h4><dl class="ptvrec"></dl></aside>`;
    document.body.appendChild(ov);
    const st = ov.querySelector('.ptvstage');
    ov.querySelector('[data-k="x"]').onclick = () => close();
    ov.querySelector('[data-k="prev"]').onclick = () => { const i = WORKS.indexOf(cur); if (i > 0) openWork(WORKS[i - 1].id, null, true); };
    ov.querySelector('[data-k="next"]').onclick = () => { const i = WORKS.indexOf(cur); if (i < WORKS.length - 1) openWork(WORKS[i + 1].id, null, true); };
    ov.querySelector('[data-k="in"]').onclick = () => { const [cx, cy] = center(); zoomAt(1.6, cx, cy, true); };
    ov.querySelector('[data-k="out"]').onclick = () => { const [cx, cy] = center(); zoomAt(1 / 1.6, cx, cy, true); };
    ov.querySelector('[data-k="fit"]').onclick = () => { fitView(); hiSpot(-1); };
    const sb = ov.querySelector('[data-k="spots"]'), setSp = off => { ov.classList.toggle('nospots', off); sb.setAttribute('aria-pressed', off); const l = SPT[lang] || SPT.en; sb.setAttribute('aria-label', l); sb.title = l; if (off) hiSpot(-1); };
    sb.onclick = () => { const off = !ov.classList.contains('nospots'); try { localStorage.setItem(NOSP, off ? '1' : '0'); } catch (e) {} setSp(off); };
    setSp(noSpots());
    st.addEventListener('wheel', e => { e.preventDefault(); const r = st.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top, false); }, { passive: false });
    // drag with one pointer, pinch with two; a quick double tap zooms in (or back out)
    const P = new Map(); let g = null, lastTap = 0;
    st.addEventListener('pointerdown', e => { ov.querySelector('.ptvhint').classList.add('off'); if (e.target.closest('button')) return; st.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]);
      g = P.size === 1 ? { x: vs.x, y: vs.y, p: [e.clientX, e.clientY], m: 0 } : { pinch: true, d: dist(), s: vs.s, c: mid(), x: vs.x, y: vs.y }; });
    const dist = () => { const a = [...P.values()]; return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); };
    const mid = () => { const a = [...P.values()], r = st.getBoundingClientRect(); return [(a[0][0] + a[1][0]) / 2 - r.left, (a[0][1] + a[1][1]) / 2 - r.top]; };
    st.addEventListener('pointermove', e => { if (!P.has(e.pointerId) || !g) return; P.set(e.pointerId, [e.clientX, e.clientY]);
      if (g.pinch && P.size >= 2) { const s1 = Math.max(1, Math.min(6, g.s * dist() / g.d)), c = mid(), r = s1 / g.s; vs.s = s1; vs.x = c[0] - (g.c[0] - g.x) * r; vs.y = c[1] - (g.c[1] - g.y) * r; apply(false); return; }
      const dx = e.clientX - g.p[0], dy = e.clientY - g.p[1]; g.m = Math.max(g.m, Math.hypot(dx, dy)); if (g.m > 4) { vs.x = g.x + dx; vs.y = g.y + dy; apply(false); } });
    const up = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); const tap = g && !g.pinch && g.m <= 4;
      if (tap) { const now = performance.now(), r = st.getBoundingClientRect(); if (now - lastTap < 320) { if (vs.s > 1.2) fitView(); else zoomAt(2.4, e.clientX - r.left, e.clientY - r.top, true); lastTap = 0; } else lastTap = now; }
      g = P.size === 1 ? { x: vs.x, y: vs.y, p: [...P.values()][0], m: 99 } : null; };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    addEventListener('keydown', e => { if (!ov.classList.contains('on')) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') ov.querySelector('[data-k="prev"]').click(); else if (e.key === 'ArrowRight') ov.querySelector('[data-k="next"]').click(); });
    addEventListener('popstate', () => { if (ov.classList.contains('on')) close(true); });
    addEventListener('resize', () => { if (cur) fitView(); });
  }

  function render(box, c) {
    ctx = c; lang = T()[c.lang] ? c.lang : 'en'; MK('paint', null, WORKS.length);
    if (host !== box || !box.querySelector('.ptx')) { host = box; box.innerHTML = `<div class="ptx"><p class="chlead ptlead"></p><div class="ptgrid"></div><p class="ptcredit"></p></div>`;
      el = { lead: box.querySelector('.ptlead'), grid: box.querySelector('.ptgrid'), credit: box.querySelector('.ptcredit') }; }
    wall();
  }
  window.AtlasPaint = { render, WORKS, V, open: openWork, close: () => close(), _view: () => vs, countOf, showGame };
})();
