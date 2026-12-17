/* GHOST TRAIN (PC Engine): the mode select's state, in the game's RAM for its objects (o0, om, o1: nothing of the game
   runs meanwhile, a stage's start makes them again); shared by select.c (bank 64), select2.c + selecta.s (65) and
   select3.c (66): code in the card's page 0 (tools/packall.py pcode, tools/rom.py), with the select's data (SEL_BANK ..). */
#pragma once
extern u8 o0[], om[], o1[], cur_page;
#define SB(b) (SEL_BANK + (b))
#define SAT3(o) ((const u8 *)(0x6000 + (o)))
#define SAT2(o) ((const u8 *)(0x4000 + (o)))
static inline const u8 *at3(u8 b, u16 o) { map3(SB(b)); return SAT3(o); }
static inline const u8 *at2(u8 b, u16 o) { map2(SB(b)); return SAT2(o); }
#define R16(p) ((u16)((p)[0] | ((p)[1] << 8)))
#define SATB0 0x7E00
#define SATB1 0x7F00
#define BK_MAIN 64
#define BK_TILE 65
#define BK_SPR 66
#define BK_WIN 67

/* the slots of the ride's things and the others (select3.c): a look in each, its cells from SC_* */
enum { SL_STELLA, SL_CLUMI, SL_CART, SL_LAMP, SL_G0, SL_G1, SL_G2, SL_G3, SL_G4, SL_G5, SL_CAP, SL_CG, SL_PROMPT, SL_PUNCH, SL_STUB, SL_BCAP, SL_BCG, NSLOT };

typedef struct {
  u16 f, t;                 /* the frame from the start; the browser's (SL_T0 + f) */
  u16 clk;                  /* the clock's frames (modesel.js selClk) */
  u8 sel, old, since;       /* the choice, the one before, frames since it changed (255: long ago) */
  u16 cur, from;            /* the cursor's row (8.8: it slides, modesel.js cur), and where it slid from */
  u8 go, done, forced;      /* the go's frame (0: none); 1 picked, 2 back; the clock ran out */
  u8 lv, lv_shown;          /* the fade (0 lit .. 16 black), the one in the palettes */
  /* the tickets: what shows this frame (tk.c), the sets */
  u8 tset;                  /* the set the BAT shows (0, 1) */
  u8 own_in[2], pop_in[2];  /* each set's: the ticket whose own tiles, the pop's shift whose tiles (255, 0: none) */
  u8 tk_s, tk_d, tk_look;   /* the chosen ticket, its pop's shift (0 none, 1-4), its look (0 on, 1 punched, 2 torn) */
  u8 tk_clear;              /* a ticket's rows to put back to all off (255: none) */
  u8 slide, fcol, frow;     /* the go: the others' columns moved; the chosen one's columns right and rows up */
  u8 go_full;               /* the go's moves: the whole area written (each frame from its first move) */
  u8 sh_n[2];               /* each set's sheen cells (ZS) */
  u8 oset;                  /* the set whose own and pop tiles the BAT shows (the sheen's: tset) */
  u8 k_s, k_look, k_d, k_own;      /* the look in the cache (SL_TKC); tk_full: the BAT's rows to be all rewritten from it */
  u8 tk_full;
  /* the peep-show's window */
  u8 wstate;                /* the curtains (0-17 swishing, 18 at rest) */
  u8 ws_shown, w_dirty;      /* the curtains' state in the BAT (255 none); the window's words to write */
  u8 wset, wn[2];           /* the window set shown; each set's lit cells (ZW) */
  u8 show;                  /* the ride shown */
  s16 cart_x; u8 aim;       /* its cart, its lamp's aim (the mode's shape): as its beam shows them */
  s16 cx_t; u8 aim_t;       /* where they are going (ride_step) */
  u8 bj_on, bj_R, bj_mode, bj_aim, bj_ws, bj_i, bj_b; s16 bj_x; u16 bj_q, bj_o;   /* the beam being made (win_prepare): its row, its shape's row and place */
  u8 bm_mode, bm_aim; s16 bm_x;   /* the beam in the set to show (255: none made) */
  /* the plate */
  u8 plate, blink;          /* the plate shown (mode × 2 + blink); 255 none */
  u8 rec_best[3][3];        /* the best scores (BCD, 6 digits) of EASY, NORMAL, ARCADE */
  u8 rec_cont[3];           /* their continues */
  u8 tutdone;
  u8 nm_want, nm_k, nm_set, nm_wait;   /* the numbers being made (mode, 255 none; its next tile, 18 done) into the set not shown */
  /* sprites */
  u16 sat; u8 nspr;         /* the sprite table being filled; its entries */
  u8 slot[NSLOT];           /* the look in each slot (255: none) */
  u8 wh_shown, wh_next, wh_dec;   /* the wheel's step shown, the one unpacking, whether that is under way */
  u16 wh_acc, wh_t; u8 wh_k;   /* round(t × 100 / SL_FP100): its remainder, at t; the step (wheel_step) */
  u8 ck_sec, ck_red, ck_bar, ck_do;   /* the clock as its cells have it; what to make (1 number, 2 bar, 4 box) */
} Sel;
#define Z (*(Sel *)o0)
_Static_assert(sizeof(Sel) <= 128, "Sel over o0's first part");
#define ZS ((u8 *)(o0 + 128))          /* [2][16]: each set's sheen cells (the ticket's rows: row × 22 + column) */
#define ZW ((u8 *)(o0 + 160))          /* [2][32] × 2: each set's lit window cells (row × 12 + column, its tile) */
#define ZR ((u16 *)(o0 + 288))         /* a ticket row's words (22): tk_row */
#define ZT ((u8 *)(o0 + 336))          /* a tile's 32 bytes (the sheen, the digits) */
#define ZP ((u8 *)(o0 + 460))          /* the slots' look requests: n, then (slot, look) */
#define ZG ((u8 *)om)                  /* the background's groups: per group its phase (u16), the patch's offset (u16), k */
#define ZBM (om + 48)                  /* the beam's masks of a tile row: 12 columns × 8 lines × 2 (selecta.s) */
#define FZ_LZ (om + 240)               /* (selecta.s sl_lzr: src, dst, words left) */
#define ZA (om + 246)                  /* parameters to the asm */

/* select2.c, selecta.s (bank 65; the window, the numbers, the fade: select4.c, 67) */
void sl_load_vram(void);
void tk_prepare(void);       /* the hidden set: own tiles, pop's, the sheen (Z.tk_*) */
void tk_bat(void);           /* the ticket area's words for this frame (in the blank, ahead of the raster) */
void win_prepare(void);      /* the hidden window set: the beam */
void win_bat(void);
void nums_job(void);         /* the plate's numbers into the set not shown, a few tiles a frame */
void nums_show(void);        /* that set's words over the plate's (when nm_k is NUM_NB + NUM_NC) */
void fade_pals(void);        /* the palettes at Z.lv */
void wheel_go(void);         /* the wheel's step unpacking, a part (select3.c asks) */
void slots_upload(void);     /* the looks asked for, into their slots */
/* select3.c (bank 66) */
void spr_frame(void);        /* the ride, Stella, the conductor, the stub, the clock: their looks, the sprite table */
void clock_cells(void);
void ride_step(void);
