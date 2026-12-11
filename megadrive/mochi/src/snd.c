/* PETTANTAN! (Mega Drive) — sound: placeholder until the driver lands. */
#include "snd.h"
void snd_init(void) {}
void snd_vblank(void) {}
void snd_play(u8 song) { (void)song; }
void snd_stop(void) {}
void snd_sfx(u8 id) { (void)id; }
void snd_tempo(u16 t) { (void)t; }
void snd_pause(u8 on) { (void)on; }
u8 snd_playing(void) { return 0; }
