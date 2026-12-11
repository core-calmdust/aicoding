/* RETRO CONSOLE — the console versions (ROMs) that the player can run.
   sys: 'nes' (Famicom / NES, retro/nes/nes.js) or 'md' (Mega Drive / Genesis, retro/md/mdcore.wasm).
   pad: what the touch buttons are and what they do in the game (labels are i18n keys of RETRO_I18N).
   padFace: which standard-gamepad buttons press the console's face buttons (0 bottom/A · 1 right/B · 2 left/X ·
     3 top/Y · 5 RB · 7 RT, Xbox names), when the game wants the arcade original's layout instead of the console's.
   The ROM file is the same one the download button gives (it lives in the game's own folder).        */
window.RETRO_GAMES = [
  {
    id: 'pettantan-fc', sys: 'nes', rom: '../../famicom/mochi/pettantan.nes', file: 'pettantan.nes',
    title: { ja: 'ぺったんたん！', en: 'PETTANTAN! – Dango Collector' }, from: '../../bitbox/',
    art: 'images/pettantan-fc.webp?v=1',
    spec: 'iNES · Mapper 26 (Konami VRC6) · PRG 256KB · CHR 256KB · Battery RAM',
    pad: [['b', 'fan'], ['a', 'jump']], small: [['sel', 'select'], ['st', 'start']],
    // like BITBOX ARCADE (こあ 2026-12-11): pad A・B jump, X・Y (and RB/RT) fan
    padFace: { a: [0, 1], b: [2, 3, 5, 7], show: [['a', 'A B'], ['b', 'X Y']] },
  },
  {
    id: 'pettantan-md', sys: 'md', rom: '../../megadrive/mochi/pettantan.bin', file: 'pettantan.bin',
    title: { ja: 'ぺったんたん！', en: 'PETTANTAN! – Dango Collector' }, from: '../../bitbox/',
    art: '../../images/bitbox.webp?v=3',
    spec: 'SEGA MEGA DRIVE · 3/6-button pad · SRAM',
    pad: [['a', 'fan'], ['b', 'jump']], small: [['st', 'start']],
  },
];
