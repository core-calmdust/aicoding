/* PETTANTAN! (NEOGEO) — what the drawing files share. */
#ifndef NGDRAW_H
#define NGDRAW_H
#include "md.h"
void fix_put(u8 col, u8 row, u16 w);   /* row 0..27: at the next V-blank */
void fix_clear_now(void);
void ng_init(void);
/* ov.c: banners, boxes, the stage card, the tutorial's box */
void ov_reset(void);
u8 ov_draw_front(void);                 /* 1: the tutorial's box is to go behind the actors (ov_draw_back) */
void ov_draw_back(void);
/* between.c: the screens between stages */
void draw_ambient(u8 th);   /* amb.c: the background's small life, drawn last */
void amb_init(void);
void bt_clear(void);
void bt_continue(void);
void bt_gameover(void);
#endif
