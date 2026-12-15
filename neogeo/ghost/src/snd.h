/* GHOST TRAIN (NEOGEO) — music and sound effects: the Z80 plays them on the YM2610 (z80/), the 68000 sends it commands. */
#ifndef SND_H
#define SND_H
#include "md.h"
enum { SFX_JUMP, SFX_LAND, SFX_CLIMB, SFX_FAN, SFX_STUN, SFX_KICK, SFX_EFALL, SFX_DIE, SFX_ONEUP, SFX_ITEM, SFX_SPRING, SFX_THROW,
       SFX_BONK, SFX_WARN, SFX_MOVE, SFX_SELECT, SFX_COIN, SFX_PAUSE, SFX_TICK, SFX_MOON, SFX_DOOR, SFX_DANGO0,
       /* the scenes between stages (after the dango, in the order of bitbox/games/mochi/music.js) */
       SFX_STAMP = SFX_DANGO0 + 12, SFX_SLAM, SFX_PAID, SFX_BEAD, SFX_BRUSH, SFX_SCROLL, SFX_FLICK, SFX_FLUTTER, SFX_BURN, SFX_LAUGH,
       SFX_WHOOSH, SFX_LAUNCH, SFX_BOOM, N_SFX };
void snd_init(void);
void snd_vblank(void);           /* called every V-blank */
void snd_play(u8 song);          /* MU_* (stages.h) */
void snd_stop(void);
void snd_sfx(u8 id);
void snd_tempo(u16 t256);        /* 256 = normal */
void snd_pause(u8 on);
u8 snd_playing(void);
#endif
