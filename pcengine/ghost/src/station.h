/* GHOST TRAIN (PC Engine): STAGE CLEAR's shared state (clear.c bank 14, ticket.c bank 16, tkitems.c bank 17). */
#pragma once
#include "play.h"
extern u16 tk_tc, tk_tcs; extern u8 tk_done, tk_ishow;      /* the tally's clock (play.c: it stops at 90 until the ticket has printed) */
extern u8 tally_n, tally_i; extern u16 tally_v[8], tally_c[8]; extern u8 tally_k[8];
enum { TR_TICKETS, TR_GHOSTS, TR_BATTERY, TR_TIME, TR_TIER, TR_ALLTK, TR_NOMISS, TR_BGHOSTS, TR_PERFECT, TR_TOVER };
/* the ticket: 270 × tk_th px (+ 2 of shadow), tk_rows tile rows of TCOLS from the world's column tk_wc0 and row tk_wr0
   (screen tk_x, tk_y); tk_pr rows printed */
#define TW 270
#define LX 62
#define RX (TW - 9)
#define TCOLS 34
extern u8 tk_rows, tk_pr, tk_wr0; extern u16 tk_th; extern s16 tk_wc0, tk_x, tk_y;
/* ticket.c tk_step: a step of drawing tile columns tk_c0..tk_c1 of row tk_r0 (tk_fin: done) */
extern u8 tk_c0, tk_c1, tk_r0, tk_r1;
void tk_step(void); extern u8 tk_fin, tk_defer, tk_lim;   /* (tk_defer: it would list a row's things past spent() tk_lim) */
/* the ticket drawn ahead, out of sight (tk_hid): its tiles from the pool (cells tk_pool[tk_ipool..tk_npool), then
   tk_ra.. tk_rn cells), its BAT words to the staging at VRAM tk_stg (row r at r * TCOLS); tk_full: the pool ran out */
extern u8 tk_hid, tk_full, tk_npool, tk_ipool, tk_rn; extern u16 tk_ra, tk_stg;
/* spares for tiles on show drawn again (ticket.c tk_back: rectangle tk_bc0..tk_bc1 x tk_br0..tk_br1 home again) */
extern u16 tk_sp0; extern u8 tk_spn, tk_bc0, tk_bc1, tk_br0, tk_br1; void tk_back(void);
/* the world's sprites off the ticket (signvram.c tk_clip; view.c keeps TK_NM entries from tk_m0 for its masks) */
#define TK_NM 8
extern u16 tk_mcell; extern u8 tk_m0; extern s16 tk_cr; void tk_clip(void);
/* tkitems.c items: the ticket's things in pixel rows by0 .. by1 - 1, into IT (bg.c's overlay om), strings in o1 */
typedef struct { u8 k; s16 x, y; u8 c; u16 a; u8 b; } Item;
enum { K_BOX, K_TXT, K_MASK, K_DOTS };
enum { MKI_DISC2, MKI_DISC3, MKI_RING2, MKI_RING3, MKI_RING4, MKI_RING5 };   /* (K_MASK's a: ticket.c's own copies) */
extern u8 om[], o1[];
#define IT ((Item *)om)
#define MAXIT (256 / sizeof(Item))
extern u8 nit; extern s16 by0, by1;
void items(void); void tally(void);
static inline u8 rows_y0(void) { return S.bonus ? 25 : 35; }
static inline u16 t_end(void) { return 90 + 24 * tally_n + 10; }
