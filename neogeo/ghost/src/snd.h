/* GHOST TRAIN (NEOGEO) — music and sound effects: the Z80 plays them on the YM2610 (z80/), the 68000 sends it commands. */
#ifndef SND_H
#define SND_H
#include "md.h"
/* the sound effects, in the order of bitbox/games/ghost/music.js SFX (tools/ngmusic.js writes them in this order) */
enum { SFX_JUMP, SFX_LAND, SFX_CLACK, SFX_CLACK2, SFX_FORK, SFX_CLICK, SFX_DUD, SFX_HUM, SFX_LOW, SFX_FREEZE,
       SFX_CATCH0, SFX_CATCH1, SFX_CATCH2, SFX_CATCH3, SFX_CATCH4, SFX_BATTERY, SFX_ITEM, SFX_CP, SFX_TIER, SFX_ONEUP,
       SFX_BOING, SFX_FIZZ, SFX_TOSS, SFX_CAPE, SFX_HAT, SFX_BOSSHIT, SFX_BOSSDIE, SFX_ROAR, SFX_SPIT, SFX_CHOMP,
       SFX_THUD, SFX_CREAK, SFX_GLASS, SFX_SCREAM, SFX_FALL, SFX_TALLY, SFX_MOVE, SFX_SELECT, SFX_COIN, SFX_PAUSE,
       SFX_TICK, SFX_TK0, N_SFX = SFX_TK0 + 12 };
/* the songs, in the order of music.js songs */
enum { SONG_TITLE, SONG_STORY, SONG_START, SONG_ST1, SONG_ST2, SONG_ST3, SONG_ST4, SONG_ST5, SONG_BOSS, SONG_CLEAR,
       SONG_MISS, SONG_OVER, SONG_ENTRY, SONG_ENDING, SONG_LOGO, SONG_AGAIN, SONG_FIN, N_SONG };   /* SONG_LOGO: the BITBOX boot jingle (src/boot.c); SONG_AGAIN: the restart's (the start jingle's ending alone);
       SONG_FIN: the ending tune once, closing with the ending's two panels and THE END (the parade keeps SONG_ENDING's loop) */
#define SONG_OF(ms) ((ms) == MS_ENDING ? SONG_ENDING : SONG_ST1 + (ms))   /* a course's music (stages.h MS_*) */
void snd_init(void);
void snd_vblank(void);           /* called every V-blank */
void snd_play(u8 song);          /* MU_* (stages.h) */
void snd_stop(void);
void snd_sfx(u8 id);
void snd_tempo(u16 t256);        /* 256 = normal */
void snd_pause(u8 on);
u8 snd_playing(void);
#endif
