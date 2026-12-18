/* BITBOX CONSOLE — the catalogue: the consoles (racks) and the software on them. The portal (portal.js) is drawn
   entirely from these two lists, so a new console or a new ROM is one entry here (+ its art in images/box/).

   RETRO_SYSTEMS — one per console, in tab order.
     id: the key games use in `sys` · tab: the label on the rack's tab (こあ 2026-12-12「ファミコン＝FC / NES、メガドラ＝
     MD / GEN、ネオジオ＝AES / MVS 表記」) · bits: printed on the box · color: the console's accent (tab, spine, chips)
     box: the package's size in mm-ish units (w × h × depth; form 'card' = the landscape card box of the 8-bit era), cart: which cartridge shell portal.js draws (fc / md / aes)
     emu: false while the site has no emulator for it (then the rack shows, the play button does not) · dev: true keeps the
       rack itself off the shelves (?dev=1 shows it)
   RETRO_GAMES — one per ROM.
     id · sys · series: the same game across consoles shares it (the detail card links the other versions)
     title: { ja, en, … } (missing languages fall back to en) · sortKey: { ja: reading } for sorting by title
     genre: a key of RETRO_I18N (g_<genre>) · players · released: the day the ROM went up (sort: new first)
     code: the product number on the box and the cartridge · mbit: ROM size printed on the box
     box: { key: front art (portrait 960×1280; also the cartridge label), wide: the landscape painting of a 'card' box
       (1600×870), color: that box's frame colour, logo: { ja, en } (en is used for every non-ja language), y: how far down the art the label
       crops (0..1) } · cart: { color, ink } the shell's plastic · shots: pictures for the back of the box
     arcade: the original in BITBOX ARCADE · tags: words a search also matches
     dev: true keeps a title off the shelves while it is being made (?dev=1 shows it; ?g=<id> always plays it)
   The player (app.js) also reads: rom, file (download name), spec, pad, small, padFace.
     pad: what the touch buttons are and what they do in the game (labels are i18n keys of RETRO_I18N).
     padFace: which standard-gamepad buttons press the console's face buttons (0 bottom/A · 1 right/B · 2 left/X ·
       3 top/Y · 5 RB · 7 RT, Xbox names), when the game wants the arcade original's layout instead of the console's.
   The ROM file is the same one the download button gives (it lives in the game's own folder).        */
window.RETRO_SYSTEMS = [
  // (shelf / tab order: こあ 2026-12-17「コンソールのカテゴリ：FC/SFC/MD/PCE/AESの順で」; the console sort and the other-version buttons follow it too)
  { id: 'nes', tab: 'FC / NES', bits: 8, color: '#ff4f5e', box: { w: 175, h: 120, d: 25, form: 'card' }, cart: 'fc', emu: true },
  // (no bit count on the Super Famicom: こあ 2026-12-17「16bitの文字は不要です（任天堂はビット云々はニンテンドー64まであまり
  // 押し出してないんです）」; its box is the slim Japanese one, portal.js sfcFront)
  { id: 'sfc', tab: 'SFC / SNES', bits: 0, color: '#9b8cd8', box: { w: 118, h: 206, d: 32, form: 'sfc' }, cart: 'sfc', emu: true },
  { id: 'md', tab: 'MD / GEN', bits: 16, color: '#3b8cff', box: { w: 144, h: 204, d: 28 }, cart: 'md', emu: true },
  // the PC Engine: its card in the Japanese jewel case (the CD case, a little wider than tall, the printed insert under
  // its lid: portal.js huFront, こあ 2026-12-17「パッケージはCDケースと同じ」) and the card itself (cart 'hu'); no bit count, as the Super Famicom's
  { id: 'pce', tab: 'PCE / TG16', bits: 0, color: '#ff7a1a', box: { w: 142, h: 125, d: 10, form: 'hu' }, cart: 'hu', emu: true },
  { id: 'neogeo', tab: 'AES / MVS', bits: 24, color: '#e8b84a', box: { w: 182, h: 222, d: 46, form: 'case' }, cart: 'aes', emu: true },
];
window.RETRO_GAMES = [
  {
    id: 'pettantan-fc', sys: 'nes', series: 'pettantan', rom: '../../famicom/mochi/pettantan.nes', file: 'pettantan.nes',
    title: { ja: 'ぺったんたん！', en: 'PETTANTAN! – Dango Collector' }, sortKey: { ja: 'ぺったんたん' },
    genre: 'action', players: 1, released: '2026-12-11', code: 'BBC-F001', mbit: 4,
    box: { key: 'images/box/pettantan-fc.webp?v=2', wide: 'images/box/pettantan-fc-wide.webp?v=3', hero: [0.5, 0.5], cast: 'images/box/pettantan-fc-cast.webp?v=2', color: '#f3efe6', logo: { ja: 'images/box/pettantan-logo-ja.webp?v=3', en: 'images/box/pettantan-logo-en.webp?v=3' }, y: 0.42 },
    cart: { color: '#f3eadb', ink: '#c23a52' }, shots: ['images/pettantan-fc-1.webp?v=1', 'images/pettantan-fc-2.webp?v=1', 'images/pettantan-fc-3.webp?v=1', 'images/pettantan-fc-5.webp?v=1'],
    arcade: '../../bitbox/?g=mochi', tags: ['mochi', 'dango', 'yokai', 'tsukimi', '団子', '妖怪'],
    spec: 'iNES · Mapper 26 (VRC6) · PRG 256KB · CHR 256KB · Battery RAM',
    // touch: the halves of the screen (left: a lever with nothing drawn, right: jump), the buttons see-through (app.js half)
    touchHalf: true,
    // the ROM's mark for the lever: 1 at a ladder or a pole, where up / down turn more readily (app.js readNear; the
    // build writes it, tools/retro-near.js)
    nearRam: 0x0569,
    pad: [['b', 'fan'], ['a', 'jump']], small: [['sel', 'select'], ['st', 'start']],
    // like BITBOX ARCADE (こあ 2026-12-11): pad A・B jump, X・Y (and RB/RT) fan
    padFace: { a: [0, 1], b: [2, 3, 5, 7], show: [['a', 'A B'], ['b', 'X Y']] },
    // keyboard like BITBOX ARCADE: X jumps, Z fans (こあ2 2026-12-14; the Mega Drive version is already so: X = B = jump)
    keys: { KeyX: 'a', KeyZ: 'b' },
  },
  {
    id: 'pettantan-md', sys: 'md', series: 'pettantan', rom: '../../megadrive/mochi/pettantan.bin', file: 'pettantan.bin',
    title: { ja: 'ぺったんたん！', en: 'PETTANTAN! – Dango Collector' }, sortKey: { ja: 'ぺったんたん' },
    genre: 'action', players: 1, released: '2026-12-11', code: 'BBC-M001', mbit: 16,
    box: { key: 'images/box/pettantan-md.webp?v=3', cast: 'images/box/pettantan-fc-cast.webp?v=2', logo: { ja: 'images/box/pettantan-logo-ja.webp?v=3', en: 'images/box/pettantan-logo-en.webp?v=3' }, y: 0.46 },
    cart: { color: '#2a2a31', ink: '#3b8cff' }, shots: ['images/pettantan-md-1.webp?v=1', 'images/pettantan-md-2.webp?v=1', 'images/pettantan-md-3.webp?v=1', 'images/pettantan-md-4.webp?v=1', 'images/pettantan-md-5.webp?v=1'],
    arcade: '../../bitbox/?g=mochi', tags: ['mochi', 'dango', 'yokai', 'tsukimi', '団子', '妖怪'],
    spec: 'MEGA DRIVE · 3-button pad · SRAM',
    // touch: the halves of the screen (left: a lever with nothing drawn, right: jump), the buttons see-through (app.js half)
    touchHalf: true,
    // the ROM's mark for the lever: 1 at a ladder or a pole, where up / down turn more readily (app.js readNear; the
    // build writes it, tools/retro-near.js)
    nearRam: 0xc6dc,
    pad: [['a', 'fan'], ['b', 'jump']], small: [['st', 'start']],
  },
  {
    id: 'pettantan-ng', sys: 'neogeo', series: 'pettantan', rom: '../../neogeo/mochi/pettantan.neo', file: 'pettantan.neo',
    title: { ja: 'ぺったんたん！', en: 'PETTANTAN! – Dango Collector' }, sortKey: { ja: 'ぺったんたん' },
    genre: 'action', players: 1, released: '2026-12-13', code: 'BBC-N001', mbit: 51,
    box: { key: 'images/box/pettantan-ng.webp?v=2', sleeve: 'images/box/pettantan-ng-case.webp?v=3', cast: 'images/box/pettantan-fc-cast.webp?v=2', logo: { ja: 'images/box/pettantan-logo-ja.webp?v=3', en: 'images/box/pettantan-logo-en.webp?v=3' }, y: 0.51 },
    cart: { color: '#17151a', ink: '#e8b84a' }, shots: ['images/pettantan-ng-1.webp?v=1', 'images/pettantan-ng-2.webp?v=1', 'images/pettantan-ng-3.webp?v=1', 'images/pettantan-ng-4.webp?v=1', 'images/pettantan-ng-5.webp?v=1'],
    arcade: '../../bitbox/?g=mochi', tags: ['mochi', 'dango', 'yokai', 'tsukimi', '団子', '妖怪', 'neo geo', 'ネオジオ'],
    spec: 'NEOGEO AES · .neo (P · S · M · V · C) · memory card · CALMDUST BIOS',
    // A / C jump, B / D fan; on a pad like the arcade original: A B jump, X Y (and RB / RT) fan
    // touch: the halves of the screen (left: a lever with nothing drawn, right: jump), the buttons see-through (app.js half)
    touchHalf: true,
    // the ROM's mark for the lever: 1 at a ladder or a pole, where up / down turn more readily (app.js readNear; the
    // build writes it, tools/retro-near.js)
    nearRam: 0x0000,
    pad: [['b', 'fan'], ['a', 'jump']], small: [['sel', 'select'], ['st', 'start']],
    padFace: { a: [0, 1], b: [2, 3, 5, 7], c: [], x: [], show: [['a', 'A B'], ['b', 'X Y']] }, lbl: { c: 'jump', x: 'fan' },
    keys: { KeyX: 'a', KeyZ: 'b' },   // X jumps, Z fans, as on BITBOX ARCADE and the Mega Drive version (こあ2 2026-12-14)
    // the cartridge's own test mode, coins and soft DIP, as on an MVS (こあ2 2026-12-15): F2 / the menu's テストモード
    test: true,
  },
  {
    // PRE-ALPHA (こあ 2026-12-16「登録すればOKの段階であれば登録してください」「Pre-Alphaで」): on the shelf with the PRE-ALPHA
    // mark (pre: true, portal.js); the ROM is built from the browser version's own drawing (neogeo/ghost/, claude/neogeo-ghost-spec.md)
    id: 'ghost-ng', sys: 'neogeo', series: 'ghost', rom: '../../neogeo/ghost/ghosttrain.neo', file: 'ghosttrain.neo', pre: true,
    title: { ja: 'ゴーストトレイン', en: 'GHOST TRAIN' }, sortKey: { ja: 'ごーすとれいん' },
    genre: 'action', players: 1, released: '2026-12-16', code: 'BBC-N002', mbit: 155,
    box: { key: 'images/box/ghost-ng.webp?v=1', sleeve: 'images/box/ghost-ng-case.webp?v=1', logo: { ja: 'images/box/ghost-logo.webp?v=1', en: 'images/box/ghost-logo.webp?v=1' }, y: 0.42 },
    cart: { color: '#17151a', ink: '#e8b84a' }, shots: ['images/ghost-ng-1.webp?v=1', 'images/ghost-ng-2.webp?v=1', 'images/ghost-ng-3.webp?v=1', 'images/ghost-ng-4.webp?v=1', 'images/ghost-ng-5.webp?v=1'],
    arcade: '../../bitbox/?g=ghost', tags: ['ghost', 'train', 'coaster', 'flashlight', 'おばけ', 'ゴースト', 'neo geo', 'ネオジオ'],
    spec: 'NEOGEO AES · .neo (P · S · M · V · C) · memory card · CALMDUST BIOS',
    // A / C jump, B / D the flashlight (src/ngsys.c pad_read); on a pad like the arcade original (こあ 2026-12-16「操作系を
    // アーケードと同じにしたい」): A B jump, X Y (and RB / RT) light, as BITBOX ARCADE (bitbox/js/menus.js padDef) and the
    // NEOGEO PETTANTAN!
    pad: [['b', 'light'], ['a', 'jump']], small: [['sel', 'select'], ['st', 'start']],
    padFace: { a: [0, 1], b: [2, 3, 5, 7], c: [], x: [], show: [['a', 'A B'], ['b', 'X Y']] }, lbl: { c: 'jump', x: 'light' },
    keys: { KeyX: 'a', KeyZ: 'b' },   // X jumps, Z lights, as on BITBOX ARCADE (こあ 2026-12-18「Zでライト、Xでジャンプ」)
    // the cartridge's own test mode, coins and soft DIP, as the NEOGEO PETTANTAN!'s (こあ 2026-12-16「ゴーストのコインオペ指針も
    // ぺったんと同じに」): F2 / the menu's テストモード
    test: true,
  },
  {
    // PRE-ALPHA (こあ 2026-12-17 card「PRE-ALPHA で棚に出す」): the whole game plays through (superfamicom/ghost/,
    // claude/sfc-ghost-spec.md); the box's painting is the series' (tools/retro-boxart-ghost.html)
    id: 'ghost-sfc', sys: 'sfc', series: 'ghost', rom: '../../superfamicom/ghost/ghosttrain.sfc', file: 'ghosttrain.sfc', pre: true,
    title: { ja: 'ゴーストトレイン', en: 'GHOST TRAIN' }, sortKey: { ja: 'ごーすとれいん' },
    genre: 'action', players: 1, released: '2026-12-17', code: 'BBC-S001', mbit: 32,
    box: { key: 'images/box/ghost-ng.webp?v=1', logo: { ja: 'images/box/ghost-logo.webp?v=1', en: 'images/box/ghost-logo.webp?v=1' }, y: 0.42, band: '#4a2c8c' },
    cart: { color: '#bdb9c6', ink: '#9b8cd8' }, shots: ['images/ghost-sfc-1.webp?v=2', 'images/ghost-sfc-2.webp?v=1', 'images/ghost-sfc-3.webp?v=1', 'images/ghost-sfc-4.webp?v=1', 'images/ghost-sfc-5.webp?v=1'],
    arcade: '../../bitbox/?g=ghost', tags: ['ghost', 'train', 'coaster', 'flashlight', 'おばけ', 'ゴースト', 'スーファミ', 'super famicom', 'snes'],
    spec: 'SUPER FAMICOM · LoROM FastROM · Battery RAM',
    // B jumps, Y (and A) the flashlight, as the ROM reads them (src/play.s PAD_JUMP / PAD_LIGHT)
    pad: [['y', 'light'], ['b', 'jump']], small: [['sel', 'select'], ['st', 'start']], lbl: { a: 'light' },
    keys: { KeyX: 'b', KeyZ: 'a' },   // X jumps, Z lights, as on BITBOX ARCADE (こあ 2026-12-18); the pad is unchanged
  },
  {
    // PRE-ALPHA, as the other consoles' GHOST TRAIN: the whole game plays through, the records in the backup RAM
    // (pcengine/ghost/, claude/pce-ghost-spec.md); a 20 Mbit card (the Street Fighter II mapper)
    id: 'ghost-pce', sys: 'pce', series: 'ghost', rom: '../../pcengine/ghost/ghosttrain.pce', file: 'ghosttrain.pce', pre: true,
    title: { ja: 'ゴーストトレイン', en: 'GHOST TRAIN' }, sortKey: { ja: 'ごーすとれいん' },
    genre: 'action', players: 1, released: '2026-12-17', code: 'BBC-P001', mbit: 20,
    box: { key: 'images/box/ghost-ng.webp?v=1', logo: { ja: 'images/box/ghost-logo.webp?v=1', en: 'images/box/ghost-logo.webp?v=1' }, y: 0.42, band: '#e8541c' },
    cart: { color: '#e9e6ee', ink: '#ff7a1a' }, shots: ['images/ghost-pce-1.webp?v=1', 'images/ghost-pce-2.webp?v=1', 'images/ghost-pce-3.webp?v=2', 'images/ghost-pce-4.webp?v=3', 'images/ghost-pce-5.webp?v=1'],
    arcade: '../../bitbox/?g=ghost', tags: ['ghost', 'train', 'coaster', 'flashlight', 'おばけ', 'ゴースト', 'PCエンジン', 'pc engine', 'turbografx', 'hucard'],
    spec: 'PC ENGINE · HuCARD (SF2 mapper) · backup RAM',
    // I jumps, II the flashlight (src/play.c, as the arcade original's jump / light); on a pad like the arcade original: A B
    // jump, X Y (and RB / RT) light, as the NEOGEO GHOST TRAIN
    pad: [['ii', 'light'], ['i', 'jump']], small: [['sel', 'select'], ['st', 'run']],
    padFace: { i: [0, 1], ii: [2, 3, 5, 7], show: [['i', 'A B'], ['ii', 'X Y']] },
    keys: { KeyX: 'i', KeyZ: 'ii' },   // X jumps, Z lights, as on BITBOX ARCADE (こあ 2026-12-18)
  },
];
