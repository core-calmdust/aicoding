/* GHOST TRAIN (PC Engine): what every part of the ride calls — the light's reach, the score, the sparks and the
   floating words, the miss (game.js lamp, inBeam, addScore, sparks, die). Fixed bank. */
#include "play.h"
#include "snd.h"
#include "spr.h"
/* this frame's lamp and beam (course px; angles 8.8 byte-turns) */
s16 lamp_x, lamp_y, beam_len; u16 beam_half; u8 beam_on;


Spark fx[MAXFX] NOZP;
Pop pops[MAXPOP] NOZP;
/* the stubs: their arguments in these, then bank 8 */
s32 a_x, a_y; u16 a_n; u8 a_t, a_c; const char *a_s;
void svc_score(void); void svc_sparks(void); void svc_pop(void); void svc_die(void);
void add_score(u16 n, s32 x, s32 y, u8 c) { a_n = n; a_x = x; a_y = y; a_c = c; far(B_SVC, svc_score); }
void sparks(s32 x, s32 y, u8 n, u8 c) { a_n = n; a_x = x; a_y = y; a_c = c; far(B_SVC, svc_sparks); }
static char a_buf[12] NOZP;
/* (the words may be in the caller's bank: copied here first) */
void pop_add(s32 x, s32 y, u8 t, u8 c, const char *s) { u8 i = 0; while (s[i] && i < 11) { a_buf[i] = s[i]; i++; } a_buf[i] = 0; a_x = x; a_y = y; a_t = t; a_c = c; a_s = a_buf; far(B_SVC, svc_pop); }
void dbg_nodie(void); extern u8 front_res;
void die(u8 why) { a_n = why; if (front_res & 0x80) far(34, dbg_nodie); else far(B_SVC, svc_die); }   /* (the debug mode's NO MISS: debug2.c) */

/* a scratch buffer the overlays share (a sprite cell being drawn, the HUD's tile and its items) */
u8 scratch[32 + 12 * 10] NOZP;
