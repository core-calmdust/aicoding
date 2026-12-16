/* GHOST TRAIN (PC Engine): music and sound effects. The driver (sndrv.s) runs from the timer interrupt; these ask it. */
#include "snd.h"
#include "game.h"
#include "../build/dataaddr.h"
extern u8 snd_q[4], snd_qn, snd_req, snd_pause, snd_mb;
void snd_reset(void);
void sfx(u8 id) { __asm__ volatile("sei"); if (snd_qn < 4) snd_q[snd_qn++] = id; __asm__ volatile("cli"); }
void music(u8 id) { snd_req = id + 1; }
void music_stop(void) { snd_req = 0xFF; }
void music_pause(u8 on) { snd_pause = on; }
void snd_init(void) {   /* (interrupts off) */
  snd_mb = D_MUSIC_BANK;
  far(10, snd_reset);
  TMR_CTL = 0; TMR_CNT = 57; TMR_CTL = 1;
}
