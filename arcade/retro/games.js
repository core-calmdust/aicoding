/* RETRO CONSOLE — the console versions (ROMs) that the player can run.
   sys: 'nes' (Famicom / NES, retro/nes/nes.js) or 'md' (Mega Drive / Genesis, retro/md/mdcore.wasm).
   pad: what the touch buttons are and what they do in the game (labels are i18n keys of RETRO_I18N).
   The ROM file is the same one the download button gives (it lives in the game's own folder).        */
window.RETRO_GAMES = [
  {
    id: 'pettantan-fc', sys: 'nes', rom: '../../famicom/mochi/pettantan.nes', file: 'pettantan.nes',
    title: { ja: 'ぺったんたん！', en: 'PETTANTAN! – Dango Collector' }, from: '../../bitbox/',
    art: 'images/pettantan-fc.webp?v=1',
    spec: 'iNES · Mapper 26 (Konami VRC6) · PRG 256KB · CHR 256KB · Battery RAM',
    pad: [['b', 'fan'], ['a', 'jump']], small: [['sel', 'select'], ['st', 'start']],
  },
  {
    id: 'pettantan-md', sys: 'md', rom: '../../megadrive/mochi/pettantan.bin', file: 'pettantan.bin',
    title: { ja: 'ぺったんたん！', en: 'PETTANTAN! – Dango Collector' }, from: '../../bitbox/',
    art: '../../images/bitbox.webp?v=4',
    spec: 'SEGA MEGA DRIVE · 3/6-button pad · SRAM',
    pad: [['a', 'fan'], ['b', 'jump']], small: [['st', 'start']],
  },
];
