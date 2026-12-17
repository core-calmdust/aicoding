# GHOST TRAIN — Super Famicom version (superfamicom/ghost/)

A Super Famicom / SNES ROM of BITBOX's GHOST TRAIN (`bitbox/games/ghost`, spec `bitbox-ghost-spec.md`). The ROM is built
from the browser game itself: tools run the game's own code in headless Chromium and convert what it draws (backgrounds,
sprites, the stage cards) and its numbers (courses, waves, items). When the browser game changes, re-running the tools
brings the ROM along. Status: in progress (see §12). Playable on the site's player at `arcade/retro/?g=ghost-sfc` (off the shelves: `dev`,
§13).

## 1. Build and test

- Assembler: ca65 / ld65 (apt `cc65`), 65816. No GPL code or libraries anywhere in the ROM or the tools.
- `NODE_PATH=$(npm root -g) node tools/extract.js` → `build/art/` (layers, worlds, courses from the browser game).
- `NODE_PATH=$(npm root -g) node tools/extract-cards.js` → `build/cards/` (the stage cards, §9).
- `node tools/pack.js [stage]` → `build/data.bin` + `build/data.inc` (data banks from $84). One stage only is quick for
  testing; all 16 take ~30 s and fill the 4 MB LoROM almost to the end (121 of 124 data banks).
- `sh build.sh` → `ghosttrain.sfc` (LoROM, FastROM, 4 MB). `DEFS="-D STAGE_TEST=n" sh build.sh` starts at stage n.
- Test runner: `tools/lakerun.c` = LakeSnes (MIT) with no window. `LAKE=<LakeSnes checkout> sh tools/run.sh plan.txt`.
  Plan lines: `frames buttons [png]` (buttons `BYESUDLRAXlr`, `-` none), `M <24-bit hex> <len> <file>` memory dump,
  `P <7Exxxx> <byte>` poke, `V <file>` VRAM+CGRAM+OAM dump (`tools/vview.js` draws a BG map from it). Labels for dumps are
  in `build/labels.txt`. `tools/dview.js` draws a packed layer straight from data.bin (checks the packing apart from the ROM).
- Timing check: write the V counter (`$2137` then `$213D` twice) to RAM at points of the main loop or the NMI and dump it.
  The CPU has only ~200 cycles a line; budget every per-frame loop.

## 2. Video memory

Screen 256×224: top HUD lines 0-15, world lines 16-214, separator 215, bottom HUD 216-223. Mode 1.

| VRAM (words) | Use |
|---|---|
| $0000-$0FFF | BG1-only tile slots 0-255 (slot 0 blank) |
| $1000-$1FFF | shared BG1/BG2 slots 256-511 (256 = BG2's blank tile 0) |
| $2000-$27FF | BG2 map 64×32 (rows 30-31 hold a stage card's caption) |
| $2800-$2FFF | shared slots 640-767 |
| $3000-$3FFF | shared slots 768-1023 |
| $4000-$4FFF | BG3 2bpp tiles: far + sky 1-415, HUD 416-511 |
| $5000-$57FF | BG1 map 64×32 |
| $5800-$5FFF | BG3 map 64×32 (rows 0-11 sky, 12-31 far; HUD in the right half's rows 0-2) |
| $6000-$7FFF | OBJ tiles 0-511 (8×8 / 16×16) |

OBJ tiles: 0-31 Stella, 32-63 cart, 64-95 arm, 96-127 ring slots, 128-287 ghost pool, 288-319 checkpoint, 320-377 small
tiles (pop font first), 384/386/388 the items' frames, 390-511 free.

CGRAM: 0-23 BG3 (6 palettes of 3), 24-31 HUD, 32-47 world (BG1), 48-127 BG2 (up to 5 palettes; 112-127 free unless
used), OBJ palettes 0-1 Stella, 2 cart, 3 arm, 4-5 ghosts (192-223, borrowed by a stage card), 6-7 items/effects/HUD.

## 3. Background layers (src/layer.s, tools/layers.js)

- A layer is cut into 8×8 tiles (deduped with flips) and stored per column: the rows that hold a tile. Only the columns
  on screen have their tiles in VRAM: a tile gets a slot from a free-slot stack when a column comes in (a count per slot,
  shared by every cell using it) and the slot is freed when the count drops to 0.
- World (BG1, one palette) scrolls with the camera; mid (BG2) at 0.35; far (BG3) at 0.15; sky (BG3 rows 0-11) fixed.
  The backdrop colour per line (the sky's bands) comes from HDMA (§5).
- The colour pass ① (こあ 2026-12-16): where the browser's skyBands lays flat bands with a 3-row dither between them, the
  backdrop goes through the bands' colours smoothly line by line (layers.js smoothSky: straight between the bands'
  middles, each line rounded to 5 bits; lines a theme painted over, and the indoor themes, keep theirs). What lies on
  the sky (layers.js reblendSky) is fitted to it: the faint pixels of a moon's halo are un-screened from the old band and
  screened onto the new line, drawn with the colours their 8×8 cell already has or left clear, ordered-dithered; the
  bands' dither leftovers and sky pixels of the old band's own colour are cleared. The scenery's mist uses the same
  gradient.
- The moon's halo (こあ 2026-12-17「月の周囲がモザイク状なのは治せますか？」; layers.js moonHalo, the moons of game.js):
  BG3 has 3 colours a tile, and the palettizer's nearest-of-its-own-colours made the halo blocks and stripes. Now three
  of BG3's six palettes are fixed for it: [h0 h1 h2] the outer halo, [h2 h3 D] the inner halo and the disc's edge cells,
  [h3 D E] the cells the disc fills (h0-h3: k-means of the halo; D, E: the disc's two colours). Each 8×8 cell takes the
  palette that suits it best, each pixel ordered-dithered (Bayer 4×4) between its two nearest (the clear backdrop is a
  shade too). The moon is moved by up to 4 px so the disc sits on whole cells (the grave's 16 px higher with the thin
  clouds right of x 140, so its disc stays above line 66 where the far strip, with its own parallax, takes the sky's
  rows over; the far strip gets the halo cut again on its own grid, 2 lines down). Pixels that are not the halo (per
  distance from the moon, far from the ring's median: bunting, clouds) are drawn on their nearest shade when it is
  close, else the cell is left to the palettizer. The palettizer keeps a block on a fixed palette there, and the tile
  merge (reduceTiles) weighs 2×2 means more than single pixels, so dithers of one shade merge first. OBJ VRAM is full,
  so no sprites for it.
  The halo fades out over the 16 lines above sky line 66 (ordered dither into the gradient) and has nothing below: below,
  the far strip's own parallax broke it off as the screen scrolled (こあ 2026-12-17「ズレ」; full-far stages need no cut).
  The grave's thin clouds across the moon (MOONS heal) came out as hard dark bars over a still disc: their pixels are
  taken back to the ring's light and the moon's face.
- The big top's canvas (tools/tent.js, こあ 2026-12-17「移植元と全く同じ背景じゃなくて良い…絵的に綺麗に」): the
  browser's fan of rays, fixed to the screen, did not fit BG3 (a seam where the scrolling far rows met the fixed sky, and
  the merge's red blocks). It is drawn again for the machine: upright stripes every 32 px (red with a lit and a shadowed
  fold, three tones by height; the dark ones clear for the backdrop's gradient), a valance of scallops with a gold rope,
  a few lamp dots, as one full far strip (stage flag 128, no fixed sky).
- The carousel of stage 2 (tools/carousel.js, こあ 2026-12-17「ボロく見えすぎる…SFCの絵として美しく」): baked from the
  browser into the full far strip it lost its colours to the merge (BG3: 3 of its 6 palettes are the moon's halo) and
  its haze became noise. It is drawn again in one fixed palette of its own (night, gold, red; pack.js gives it to the
  palettizer with the halo's): a red and gold cone of 12 wedges with dark seams, a scalloped valance, a row of lights,
  five golden horses with red manes on gold poles, the mirrored centre column, a skirt of bulbs; no haze. It stands at
  strip x 220, between the moon's two halos (a cell with both took one palette: a dark block), in front of the strip's
  trees. The helter-skelter is put on the same colours.
- A theme with no mid strip (mirror, circus) puts its far strip on BG2 at 4bpp with the far parallax (stage flag 4).
- The set pieces a ride passes (browser scenery.js, bitbox-ghost-spec §14.1; tools/extract-scenery.js takes each out as
  the browser draws it, mist and alpha included, into build/art): on those stages BG2 is one long strip (stage flag 8,
  ll_cyc 0), the 640-px mid picture repeated with the pieces baked in where the camera meets them. 'far' pieces go under
  the mid's picture, 'mid' (indoor) pieces over it; the mist's alpha is blended with the line's sky colour (or the mid's
  pixel) and dithered out where thin. A piece goes in only if BG1 + BG2 leave CONTINUE? / GAME OVER their 184 slots of
  stack 1 (575) at every camera place, merging alike tiles (reduceTiles, up to SCN_MAXE) where needed; the long mid uses
  BG palettes 3-6 (7 is the stage card's and the tally's). Today stages 7, 9-15 have all three, 16 (manor) none: its
  mid strip alone leaves no room. `SCN_DUMP=1 node tools/pack.js` writes build/art/<theme>-long.rgba to look at.
- `-D START_X=x -D START_RAIL=r` (test build) starts the cart at x on rail r.
- A column ahead (LayerAhead, every stage): a world column can take ~70 lines to bring in (a tile ~2.5: its slot, its
  upload queued), and two layers' in one frame dropped it. At the frame's end, with the time left (to line AH_END =
  206), the column after each layer's right edge comes in a few cells a frame (ah_c / ah_k, its map entries in ah_buf,
  queued whole when done); scrolling on then finds it in. At most 34 columns in (pack.js sizes the slots for 34). A
  column ahead that is no longer the next is taken out again (AhDrop: its first ah_k cells); the world's row window
  stepping updates its cells too, a jump drops it; the boss loop's shift needs nothing (its laps are copies).
- Worlds taller than the 32-row map (7 stages, up to 43 rows) keep a 32-row window around the camera: only rows
  `w_wt .. w_wt+31` are in the map; as the camera moves one row leaves and one comes in, across the resident columns
  (`RowWin`). A jump of 3+ rows drops and reloads the columns. Per map column RowWin keeps (bank $7F, $7FE100-$7FE4FF)
  the column's record (cp, its length) and the offsets of its first cell at or below the window's top and below its
  bottom, as of a window top: a step looks at one cell at each end instead of walking every cell (a tall column has
  40+; walking them took ~70% of a frame, こあ 2026-12-17「4連の敵などは遅延」). A column new to its map column, or
  numbers for another top, is counted once; RwInval forgets them all (a new world, the boss loop's shift). A step of one
  row waits for the frame's end when it has time (RowWinLate); two rows go at once.
- BG3's far and sky share one tile set, one lut and one pool (slots 1-415). Where the sky plus any 34-column far window
  would need more than 415 tiles, `reduceTiles` merges the most alike tiles (lossy; today clockwork, stars, storm and
  manor need it).
- An empty layer (no tiles) must not clear its lut (a loop of 0 would wipe bank $7F).
- Full far (stage flag 128, `<theme>-farfull` from extract.js): where the far picture reaches above the fixed sky's
  band and the sky is a wall, sky and far are one 640-px strip shown from the screen's top (map rows 4-31 = strip rows
  0-27; rows 0-3 are the HUD's; the sky layer keeps to rows 0-3; the sky band's HDMA entry gets the far's scroll,
  VOFS + 16). The wall is repeated by its own period (tunnel 32, halls 80, attic 320). The clockwork hall (browser PR
  6672/6682) lays in its great window (twice per 640), its gears (at parallax 0.08 / 0.12 in the browser: here placed
  at 640/600 and 640/760 of their spacing, still, the far ones at their 55 %), the well's pendulums and lanterns
  (`drawPit` at frame 0) and its dusty air. Before, these stages lost every far pixel above strip y 80 (the halls'
  windows, the tunnel's ribs, the attic's round window, the clock's window cut in two).
- The rides behind the far strip (browser drawWorld: drawFerris on the midway at parallax 0.08, the carousel's rides at
  0.13, the great wheel at 0.2, the cemetery gate at 0.25 in front of the far): extract.js bakes them still (frame 0)
  into the far strip at the far's 0.15, placed where the SFC's camera shows them mid-screen at the browser's camera
  (midway's wheel x 43, the carousel 180 and the helter-skelter 572 (the chair swing left out: the slots), the great
  wheel 141, the gate 187). The three that reach into the sky's band use a full far strip (stage flag 128) with the
  sky laid in by pack.js twice across the 640 (its moon's halo on the fixed shades, cut on the strip's grid): the sky
  and its moon drift at 0.15 there. Not in a lesson (stages 17-26 keep the fixed sky: the caption sits on it).
- The lake (browser PR 6670): the moon's road is drawn live in the browser (a soft column and glints, 'screen');
  extract.js bakes it into the sky at frame 150 (game.js's streak / softBlit / glow reached through page.js's source
  hook).
- The extract tools switch the text's canvas with `D.use` (BB.D.g is a getter: assigning it did nothing, and the
  fork signs' arrows were missing from the worlds).

## 4. Stage data (tools/pack.js)

Stage header, 64 bytes: 11 × 24-bit pointers (world, mid, far, sky, palettes, backdrop colours, rails, spawns,
checkpoints, items, waves), then words: 33 X0, 35 H, 37 goal, 39 x1, 41/43/45 cruise/fast/slow (8.8), 47 total ghosts,
49 flags (1 dark, 2 boss, 4 far strip on BG2, 8 long mid, bits 4-6 the boss, 128 full far), 51 bossX, 53 lap, 55 ghost kinds mask, 57 name (24-bit), 60 par.
Backdrop data: per entry CGADD, CGADD, colour (HDMA mode 3 indirect): black, the separator, 240 sky lines, then the
card caption band's colour '1' (offset 968).
The checkpoint list (a count, then x and rail y of each) is followed by the warning lamps by the broken rails (a count,
then x, y of each lamp's centre); `LampDraw` covers a lamp's head with the dark disc for the second half of each 32
frames (the world's picture is the lit lamp). Then the gaps (a count, x and x + w) and the BIG JUMP signs (a count,
x and y of the sign's foot: browser `L.dashes`, PR 6679).

BIG JUMP (browser PR 6679, stages 9-11): the wide gaps (80-88 px, `Track.big`) need → (full speed) and B held; the
course comes from the browser as it is, so nothing in the physics changed (checked on stage 9: holding → and taking
off from x 1107-1149 lands, as the browser's 1101-1146). The sign 200 px before the gap is in the world picture with
all its lights dark (extract.js copies a dark bulb / chevron over the ones frame 0 lights); `DashDraw` puts the lit
ones on as sprites: the marquee bulbs ((frame >> 2) + i) % 5 = 0 top and bottom (misc 'bulb', 2 × 1 '7') and the
chevron (frame >> 3) % 3 ('chev', 'l'). The sign's soft glow is baked at its mean (no pulse).

Wheel sparks (browser PR 6634): `WheelSparks` (play.s) when racing (vx > FAST − 0.15) or braking hard (←, vx > SLOW +
0.3) on the rail: 5 dots a wheel, born every 10 frames, the browser's paths; hsh from a 256-byte table. Colours '7',
'l', then 'm' (the browser's last 'n' is in no sprite palette); the wheels' glow is left out.

## 5. HDMA

Two table sets, built in the one not shown (`hd_set`) and handed over at NMI.

| Ch | Use |
|---|---|
| 1 | BG3 scroll per band (HUD, sky, far, HUD) |
| 2 | CGRAM writes: the bottom HUD's colours on lines 200-204; during a card palette 4 line by line |
| 3 | TM per band (HUD lines, world; a card's caption band) |
| 4 | backdrop colour per line (indirect into the stage's backdrop data) |
| 5 | window 1: the flashlight's cone |
| 6 | COLDATA (the flashlight's light); during a card BG2's scroll instead (the caption) |
| 7 | window 2: lets the HUD's sprites through on the HUD lines |

The flashlight (src/beam.s): the game's shapes (tools/beam.js encodeGame, 27 aims × 26 battery steps) hold per line a
window word (lo + 32, hi + 32) and the COLDATA pair already scaled for the browser's mean flicker (× 0.96). When the
whole cone is on screen across, a line is one 16-bit add of (lamp x − 32) × 257 plus a word copy (BeamBuild ~27 lines
for the longest beams, was ~115: the flashlight used to halve the frame rate); else each line is clamped. A dip of the
flicker (~3 % of frames) dims the copied colours through BEAM_DIP (m 31 → 27); the browser's slow ±3 % wobble (≤ 1
level) is left out.

NMI order matters: HUD colours (CGRAM 24-31), HDMA hand-over, CGRAM queue, OAM, VRAM queue. A CGRAM DMA still running
at line 0 is broken by channel 2/4's CGADD writes, so all CGRAM goes first. The VRAM budget per frame is 3000 bytes for
the layers less what a stage card queued.

NMI time (LakeSnes, `-D VPROF`): NMI starts at line 225, OAM is done by 230, and the VRAM queue costs about
0.42 line per entry (the CPU setting up each DMA) plus 1 line per 194 bytes; it must end by line ~259 or the top lines
of the next frame go black. So many small entries cost more than their bytes: the scenes (§9c, §9d) budget lines, not
bytes (cont.js NMI_LIM 27 lines). The queue loop runs with the direct page on $4300 (nmi_vqe = the end × 2, read
absolute). VMARK 20/21/23 mark the NMI's start, OAM's end and the queue's end; marks 16-19 are ScApply's.

## 6. Sprites

`SprPut` (t0 x, t1 y, t2 tile|attr, t3 size) for single sprites; `DrawFrame` for metasprites made by tools/sprpack.js
(16×16 pieces, a double row of 32 tiles per actor). 128 sprites, 32 per line, 34 8-pixel slivers per line: a card plus
the game's sprites stays within that on all stages (worst ~17 card sprites on a line).

CPU time (the main loop has ~254 lines, from ~232 after the NMI to 225): `DrawFrame` takes a fast way (no clipping,
no x bit 8, the size bits set a group of 4 at a time) when the actor is well inside the screen; `spr_m` says how far
its pieces reach (default 64: sprpack.js refuses pieces beyond −64 … +47; SPRM_16 the ghosts, SPRM_32 the cart; one
call). The HUD's sprites are copied from last frame's OAM entries while what they show is unchanged (hk_*). The ghosts'
bob uses the PPU's signed multiply (M7A/M7B, as the beam's Cross). Div16 uses the hardware divider for divisors < 256.
HUD (BG3) redraws only what changed: the battery bar is mixed from an empty and a full picture drawn at the stage's
start, numbers redraw only the changed characters (HudDiff, a neighbour each side for the dots that cross cells), and
the centre's HI-SCORE face is drawn and kept at the stage's start. Before these, holding the light lost ~3 % of frames
on a quiet stretch and 40 % with 12 ghosts, a checkpoint and sparks on screen; now 0 % and ~12 %.

## 7. Game rules

Follow the browser game (bitbox-ghost-spec.md). Extra lives at 50000, 250000, 500000, 750000 and 1000000, then no more (BCD in `LifeCheck`).

## 8. Flow

`StageBegin` (forced blank): load the stage, sprites, ghosts, items, HUD, the camera, then `ObjBackup` and
`CardStart(stage×2)`. A miss: forced blank, back to the checkpoint, `CardStart(stage×2+1)` (TRY AGAIN!). The intro lasts
the card's length + 19 frames (+60 after a miss), as the browser's 130 + E.

## 9. Stage cards (src/card.s, tools/cardcap.js, tools/cards.js)

- Capture: the browser's `drawIntro` is run frame by frame with a Proxy context that routes each drawing call to a group
  canvas by its line number in game.js: chain, board, peek, ticket, cond (the conductor), caption, plate. The groups'
  motions (drop, slide, out) are taken out and replayed by the ROM as offsets (`mot`).
- Conversion: each group is cut into 16×16 cells (sprites, palette 4 = board/ticket, 5 = chain/peek/conductor). Pieces
  that change are uploaded ahead of need into the borrowed sprite slots (`CARD_SLOTS`: ring slots, ghost pool, free
  rows, font row, spare pieces; the checkpoint's only for a stage's first card) with Belady eviction, ≤18 a frame.
- The marquee's bulbs are palette entries animated per frame (classes); palette 4 changes down the screen between the
  marquee's colours and the ticket's (channel 2, one colour a line).
- Caption: the browser's text in the G7 font as BG2 tiles on map rows 30-31 (two lines if wider than 240 px), shown in
  a band of colour '1' where TM shows only BG2's text lines (channel 6 sets BG2's scroll per line).
- Movie format: see the comment at `encode` in tools/cards.js (header 82 bytes).
- Drawing: only the shown cells (a list per group, kept by `CellSet`), with the data bank at $7E; ~100 sprites in ~40
  lines.
- After a card: the ghost palettes, the pool and the font are put back (a copy taken at the stage's start, $7FC000).
- The conductor's CLICK! (browser x 255-301, past the ROM's x 32-287) is moved left to end at 255 and down 10, under
  the conductor and over the ticket's corner (tools/cards.js clickIn).
- The NEW ghost plate (stages 5, 7, 10, 11, 13, 14, 15; tools/cards.js prepPlate, card.s). Beside the marquee, the
  ticket and the rest it would take ~165 sprites, so 9 frames before it rises the marquee, its chains, the peeking
  ghost and the conductor are wiped from the bottom (a row of cells a frame: their pieces the same) and the plate takes
  OBJ palette 5 from them (its 15 colours: the box's and letters' own keys, the portrait median-cut into the rest; set
  on the frame before it shows). 5 groups at most: the chains are the plate's group until it rises (re-cut on its grid,
  a few pieces). That group moves by a dy word a frame after the mot records (card.s card_pdy, group dx flag 2): the
  board's dy for the chains, then the plate's rise, the board's swing and exit and its own exit (+140 × out); its
  frames are put back at its resting place, and while it rises and fades in it shows its first still frame (no
  uploads). ROM: the new face in its window is a still (its frame furthest from the window's usual look; the NEW! tag
  keeps its blink) — animated it was ~290 KB of pieces, the ROM's last ~70 KB could not hold it; still ~48 KB. Placed 2 px in from the screen's edges and its rows from the box's top, under the ticket's last sprite row
  (the line's 34 tiles: ticket 28 + NEW! tag 6). The SFC's 256 holds 22 letters a line: the longer lines are put
  shorter in tools/cardcap.js (NWS, the same sense). The ghosts' palettes come back the frame after the card ends.
- Not yet: Japanese captions.

## 9b. Stage clear tally (src/tally.s, tools/tallycap.js, tools/tally.js, tools/extract-tally.js)

- tallycap.js records the browser's tally (sign frames, sheet, rows, stamps, conductor, slam pieces); tally.js turns it
  into a header (layout in tally.js), tiles, glyph pool and HDMA tables. Text is drawn in the ROM from a glyph pool
  (per colour), so the scores are real.
- The sheet is an overlay on BG2: map $7C00, char base $4000 (OBJ tile o = BG2 tile 512+o). While the tally is up
  (hd6_show=2) HDMA ch0 swaps BG2SC/BG12NBA per line, ch6 (indirect) sets BG2 scroll per segment, ch5 sets
  CGWSEL/CGADSUB, ch2 writes CGRAM. Tables are double buffered (tl_hb) and rebuilt only when their key changes.
- The world dims from t=24 (colour maths subtract, then half add of colour '1'); sprite palettes 0-3 are blended on the
  CPU over two frames.
- VRAM for the sheet is borrowed from the game in three areas (free from t=1, 16, 56); uploads are jobs (ring of 256,
  16 a frame), and jobs aimed at an area that isn't free yet wait in a deferred list.
- tools/rom.js places records first-fit over the data banks (the tally pushed a sequential pack past 124 banks; first
  fit packs it in 98). putBig's banks count as full, so a later record never lands on tile data.
- Check: build/labels.txt changes every build, so plans that poke RAM are generated from it. `-D VPROF` logs the V
  counter at the end of each frame to $7FF000.

## 9c. CONTINUE? (src/scene.s, tools/scenecap.js, tools/extract-cont.js, tools/cont.js)

- The browser's drawContinue is captured per frame (scenecap / extract-cont → build/cont/*.bin) and played back as a
  movie: the booth on BG2 (palettes 6-7, slots from stack 1), everything else as sprites (OBJ palettes 0-5, slots 0-71,
  the tickets at OBJ tile 384, the arrow 288). The beam is the game's flashlight (BeamBuild via SceneBeam, shapes per
  aim/length, CT_BMX lets the whole-on-screen case use BeamFast, about half the time a line).
- Set-up in the miss's last frames (mt 128-146, ScPrep): slots (CT_HDR+32 = 181 + CREDIT 2's 3; the worst stage seen,
  16, had 184 free on stack 1), alignment to BG2's scroll, BG2's map read back into sc_org (NMI, half a frame), and six
  dim levels made ahead into bank $7F (sky HDMA data at DIM_G, BG colours at DIM_P). The dim is a flip of the backdrop
  HDMA's bank/table and a CGRAM push per level (min(12, t) / 2).
- The booth rises in 16 frames: its picture at rest is kept in RAM (sc_ref row-major, sc_refc column-major) and written
  during the 8 pre frames; its tiles are pinned for t < 13 (PIN_T). While it moves each column goes down by DMA
  (VMAIN $81) from sc_refc, written straight into the VRAM queue per row group (CT_BCOL: r0, r1, k, columns).
- Records (CT_FR, 10-byte header): bg/sprite uploads, ref runs (bulbs), screen runs (cells | $8000 = the mid's own from
  sc_org), sprite list. `CT_STAT=1` prints the encoder's numbers, `CT_BGS=n` tries another slot count.
- YES: cont − 1, lives 3, score 0, the stage reloaded at the checkpoint (intro t=60, TRY AGAIN). NO / time out: the
  GAME OVER scene (§9d).
- The movie player is shared by the scenes: CT_HDR (64 bytes a scene, copied to sc_h at SceneStart(A = scene id)),
  CT_PAL (256 bytes a scene), CT_FR / CT_BCOL concatenated. cont.js encodes each scene twice: a dry run gives each frame's
  map and column entries, then the uploads get what is left of the frame's NMI lines (BG tiles and sprite pieces from
  one budget, what the frame shows first, then ahead; ScUpOnce's first three frames counted too, `c.up`). A tile that
  cannot be in VRAM in time keeps the frame before's look a frame longer (a sprite picture: all its pieces).
  `CT_STAT=1/3/4` print the NMI lines, the frames over, the late pictures.
- Timing (LakeSnes, `-D VPROF`, VMARK n logs the V counter to $7FE000+2n): every frame of the rise ends by line ~195.
- The HUD centre's two faces (STAGE n / name, HI-SCORE / number) are drawn once into hc_cache and copied back on the
  3-second swap (~20 lines instead of ~120, which dropped a frame); face 1 is redrawn only when its number changes.

## 9d. GAME OVER (src/scene.s, tools/extract-over.js, tools/cont.js buildOver)

- The browser's drawOver (300 frames) as scene 1 of the movie player: the sign drops from above (rise bias 128, R
  signed) in whole tiles, the left group (cart, Stella, stars, torch, ghosts, BOO!, grin, HA HA HA!) moved 28 px right
  (the browser's x 32-287 would put Stella and her round of light off the left edge). The CLOSED plate's swing is
  captured in steps of 0.03 rad (scenecap quant.swing) so its turned looks come back.
- From CONTINUE?'s NO (SceneStart 1; ScUpOver puts BG2's rows 2-26 back from sc_org in two frames) or straight on the
  last miss with no continue left. End: t ≥ 300, or A / START after t 60 → M_OVER, mt 300 → the title's restart.
- The dark (t ≥ 121): colour math subtracts COLDATA (BG1-3 and the backdrop; not OBJ) outside window 1 (the sign's box,
  CT_SGW) and window 2 (the round of light round Stella, an HDMA table a frame: CT_HOLE). COLDATA per channel is the
  '1' colour × lv / 16, so the browser's dim haze is taken off like its black dither does; the rail outside the round
  gets the browser's Bayer dither baked in its tiles.
- SCORE: 8×8 sprites (OBJ 384+) from CT_SCT (SCORE, first digits, digit pairs, the shadow cell) at t ≥ 71.
- Known differences: the torch's beam is left out in the dark (t ≥ 120); the dark is a smooth subtract (the browser
  dithers); the sign moves in 8 px steps; in the busiest frames (t ~175-215) some pictures are a frame late (NMI time).

## 10. Sound (src/spc/driver.spc, src/snd.s, tools/sound.js, tools/spcasm.js, tools/spcrun.c)

The browser's music.js / chip.js (the 2A03-style chip, PR 6610's title and story tunes included) are converted, not
re-composed. All 14 songs (st1-st5, boss, ending, story, start, clear, title, miss, over, entry) and the 53 sound
effects are rendered by tools/sound.js into a token stream per voice that the driver plays.

- Voices: the 8 DSP voices are the browser's P1 P2 T N D V1 V2 S. The sfx lines A / B / N take voices 6 / 7 / 3 only
  while they sound; the music under an effect is ducked 210/256.
- Timing: timer 0 at 120 Hz. Music and effects step on alternate half ticks with their own parity (the browser's
  60 Hz frame); token C4 sets a pitch for the half tick (fast arpeggios).
- Waves: one zero-mean BRR cycle per duty / triangle shape, peak to peak 16384, length 64, 32 or 16 (the longest
  whose top pitch fits) so P = f·L·4096/32000. Noise is the DSP noise at the rate nearest the NES one; the DPCM drums
  are Chip.SAMPLES resampled (windowed sinc) to one-shot BRR. Level 0-127 is direct GAIN, the per-wave VOL keeps the
  browser's loudness (+2.3 dB on noise). Vibrato is done in the driver (64-step sine table).
- Tokens: 00-7F level, 80-BF hold n+1, C0 off, C1 pitch delta, C2 pitch, C3 wave+level, C4 half pitch, C5 / D1-FF
  back references (LZ, 5 deep), C6 end (loop or stop), C7 vibrato, C8 vibrato phase, C9 level+delta, CA level+pitch,
  CB wave+level+pitch, CC drum. tools/sound.js decodes every stream back as the driver would and compares it with the
  browser's states before writing build/spc.bin and build/snd.inc (MUS_*, SFX_*).
- tools/spcasm.js is our own SPC700 assembler (no outside code). The image (driver, tables, data, sample directory,
  samples; about 50 KB from $0200) goes up through the IPL ROM at power on (about 1.3 s of black).
- CPU side (src/snd.s, CODE1): SndPlay / SndStop / SndSfx / SndPause / SndStopSfx queue a command; SndPump (in
  WaitFrame) sends one when the driver has echoed the last ($2141 type, $2142 argument, $2140 sequence). Macros MUS n
  and SFX n. START during play pauses (sound paused, screen dimmed, START again to go on).
- Hooks follow the browser's calls one for one (game.js, the bosses, the hazards, the ticket chain tk0-11 within 50
  frames, the battery hum and low warning, the cart's clacks and landings, the tally rows, the continue count).
- Check: tools/spcrun.c runs build/spc.bin on LakeSnes' APU alone (`cc -O2 -I<lake> tools/spcrun.c
  <lake>/snes/{apu,spc,dsp,statehandler}.c`, plan lines `c type arg` and `f frames`) to a WAV; the ROM run's plan line
  `W file.wav` records the game. Against the browser (60 s each): songs within +0.3..+1.2 dB and ±2 dB per octave
  band, jingles' envelopes correlate 0.98; the effects 0.93-0.999.

## 11. Known differences

- The set pieces (§3) cross at the mid's 0.35, not their own speed (0.22-0.44), their swings are still (frame 0) and their
  bulbs blink by palette (§22), a 'stay' piece does not stop at the left, and stage 16 (manor) has none (no VRAM to spare).
- The rides (the midway's wheel, the carousel and helter-skelter, the great wheel, the cemetery gate) stand still,
  baked into the far strip (§3); their bulbs do not chase.
- The other ambient effects of each theme (bells, fireworks, rain,
  mist, swan boats, the halls' and attic's moonlight shafts …) are not drawn yet; the clockwork hall's gears and
  pendulums and the lake's moon road are baked still (§3).
- The warning lamps blink but have no soft glow: an additive sprite glow would need the sub screen, which the
  flashlight's fixed-colour light already uses.
- Lossy BG3 tile merging softens the sky on stages 10, 12, 16.
- The big top is a striped tent wall, not the browser's fan of rays (§3).
- To keep the frame (こあ 2026-12-17「4連の敵などは遅延」): the wheels' sparks show half their dots a frame by turns,
  a firework's burst 8 of its 16 dots a frame by turns, an ember's tail every other frame; hazards far off the screen's
  sides are not drawn. KING CUCKOO's cog search steps 8 frames at a time before 1 (CogWhere).

## 12. To do

Set pieces and ambient effects per theme, dark stages, NEW plates, tier plaque, game over done (§9c, §9d), bosses done (§14), the missing ghost kinds done (§15), the title, opening and ending done (§16), the modes,
the cast and BEST 10 pages, name entry and SRAM done (§17); the mode select as the browser's ticket booth (select.js;
§17 has the plain one), EASY's THE END page (§19), the bonus stage (§20) and the tutorial (§21) done, the parade after the ending; sound done (§10); packed load-time data (§18). Then the colour pass (こあ 2026-12-16, after the game
plays through): the sky's bands as a smooth gradient line by line (backdrop HDMA), palettes swapped by HDMA between the
upper and lower parts of the screen (about twice the colours, less dither on the set pieces), then colour-math light and
mist where the flashlight does not need it, and palette tints per line. Richer colour, not more art (ROM and VRAM are
nearly full). The gradient is done (PR 6774); the split palettes and colour-math light were dropped (every HDMA channel
is in use, the flashlight owns colour math); こあ 2026-12-17 chose motion and light by palette instead (§22).

## 13. The site's player

`arcade/retro/`: `sfc.js` (the machine) over `sfc/sfccore.wasm` (LakeSnes for wasm32, `sfc/README.md`, `sfc/build.sh`).
`games.js` has the system `sfc` (its own cartridge shell: portal.js `cart: 'sfc'`, traced from こあ's photos of the
Japanese cartridge 2026-12-17: body 200 × 150, two seams top to bottom parting the side bands, the label sunk in the upper
half left of centre, edge slots in the bands beside it, the lower middle panel with the long three-part finger grip, two
screws; the box `form: 'sfc'` (portal.js sfcFront): slim 118 × 206, a colour band (`box.band`) with the series word and a
square badge on top, the painting, a foot band with © 2026 Archetypes Inc. / © 2026 CALMDUST over the product number on the left (こあ 2026-12-17), the genre and BATTERY BACKUP on the right; no bit count
anywhere for this system, こあ「16bitの文字は不要です」) and the game `ghost-sfc`, on the shelf as PRE-ALPHA since 2026-12-17 (こあ: card「PRE-ALPHA で棚に出す」),
with the series' box painting (images/box/ghost-ng.webp, the logo ghost-logo.webp) and five screen shots from LakeSnes
(images/ghost-sfc-1..5.webp, 2× nearest). Pad: B jump, Y (and A) the flashlight; keyboard Z / X
as in BITBOX (Z = B, X = A), A = Y.

Menu buttons as a modern pad (こあ 2026-12-17「現代っぽく箱コンの基準でOKです」): the bottom button (SFC B, a modern pad's A)
confirms with START, the right one (SFC A) goes back (mode select → title, the name entry's letter back); CONTINUE?:
B / START yes, A / Y no. The screens that only go on (story text, THE END, the tally, a lesson's card) take A or B.

Fixed 2026-12-17 (こあ's play on the site): StageLoad clears the blank tiles every empty cell shows (BG1 slot 0, BG2's
tile 0 = slot 256, BG3 slot 0), which the screen before (mode select, story, lesson caption) had left pictures in (the
"mesh" behind stage 1 and the lessons); StageLoad sets CGWSEL / CGADSUB back (the tally's channel 5 left them at $30 / 0:
no flashlight from stage 2 on); the mode select's cursor easing SL_OUT had 256 → 0 on its last frame (the cursor jumped
back one frame: the "afterimage"). The site's player drops run-ahead when two frames cost over 11 ms in play (app.js).

## 14. Bosses (all four done: MR. MIDNIGHT, KING CUCKOO, THUNDERHEAD, THE MANOR)

Plan (2026-12-16). The browser's bosses (game.js bossStart … bossDie, drawBoss): stages 4 ring (MR. MIDNIGHT), 8 clock
(KING CUCKOO), 12 storm (THUNDERHEAD), 16 manor (THE MANOR). Past bossX the course repeats every `lap`; while the boss
lives the browser slides everything back 2 laps when the cart passes bossX + 3 lap (shiftWorld), and once it is dead
skips ahead to the last lap (bossDie). 2·lap is a multiple of 8 on all four.

- The loop on SFC: the layers keep scrolling continuously. A per-layer offset (added to the scroll, taken off the source
  column) absorbs the jump: the world by exactly 2·lap (its laps are copies), the cyclic layers by anything (their
  picture repeats), a long mid strip by a whole number of its 640 px cycle. Objects shift by −2·lap with the camera.
- The art: the bosses are too big and too animated for resident OBJ tiles (MR. MIDNIGHT without his aura: ~155 8×8
  cells, of which the cape's hem and tail change every frame). Each boss is captured from the browser's own draw at
  quantised states (the flutter on a fixed loop of phases, the face states, the hat raised …), cut into 16×16 pieces on
  a grid fixed to the boss, de-duplicated; parts that move as a whole (the hat, the juggling balls, shots) are separate
  sprites. At run time a pose is a list of (cell, piece); a piece cache in OBJ VRAM (the ghost pool's spare double rows
  and 390-511) loads missing pieces within the NMI budget, showing the previous piece of a cell until its new one is in.
  The dark aura (a canvas haze) is left out: the colour math is the flashlight's.

Made (src/boss.s, CODE2, called with jsl, DB = $80):
- tools/extract-boss.js draws the boss in the browser (the flutter on a loop of NPH = 6 phases, the face states, the hat
  apart) → build/spr/boss-<k>.json and -sm.json (small parts: balls, the wind-up "!", the target mark, the battery's
  parachute). tools/bosspack.js cuts the poses into 16×16 pieces; pack.js writes BOSS_TAB (per boss: pieces, poses,
  palette, text tiles, the cells) and the body's cells: 16×16 places about the boss sorted by x (≤ 64), each with its
  own OBJ slot. A pose sets each cell's wanted piece (BodyPose); BossUpload loads up to BLOAD = 6 a frame in the NMI
  budget, and a cell shows its old piece until the new one is in. A boss coming in (CacheInit) has all its cells to
  load at once (MR. MIDNIGHT ~47): its body is not drawn until they are all in (bo_bwait, at most 40 frames), and
  meanwhile they load up to BL_MORE = 14 a frame while vq_bytes < BL_BUD (drawn as they came, his right half was seen
  missing for a quarter of a second). BodyDraw puts the cells from a list rebuilt only when
  their tiles change (VisBuild); BossPut writes OAM with a table for the high bits.
- The fight follows game.js stepRing/bossDie: the loop (WorldShift by −2·lap past bossX + 3·lap; dead: skips ahead by
  2·lap steps so the station is near), the throws only where a ball meets the cart on whole rail: the cart's path is a
  snapshot (PathStart at the wind-up, PathStep 12 frames a step, PathAt reads it k frames on, linear past its end).
- A boss whose BOSS_TAB entry is missing is no boss (BossLoad: bo_k = 0): the course runs on through its laps to the
  station, as before the bosses.
- Checked: the fight to BRAVO!, the station and STAGE CLEAR; with the light held ~2 % of frames late.

KING CUCKOO (stage 8, bo_k 2; ClockStep / ClockDraw / CogLaunch, shots kind 3 = the cogs):
- The body is the house (4 poses: eyes amber / red, door shut / open; 38 cells). Everything that moves is a small
  picture: the hands (12 angles each), the rod (12 slants, three 16 px stretches end to end), the bob (live with its
  dithered glow, wincing, flash, dark), the weights (one chain and one cone shared by both: the cone drawn 16 + d below
  the chain's top in front of it), the dancers, the twinkle, the cuckoo and its perch, the cogs (8 turns) and their
  light bars, "LIGHT IT!" and its pointer, "CUCKOO!". The ghostly glow ring round the house is left out (its cells do
  not fit beside the rest). A few colours are folded so that a small picture is one sprite: the chain's dark links and
  the dancers' feet (bosspack MERGE / LEAD / EXTRA; PERPOSE: each small picture on its own best grid phase).
- The hit flash: OBJ palette 5 swapped for BOSS_FLASH (colour 1 'E', the rest '7') every other 2 frames; the body's
  palette-A cells are drawn with palette 5 then (bo_fo), so the whole house goes white.
- Slots (every boss, MR. MIDNIGHT too: he used to wait for every ghost of the stage to be gone, his popcorn kind
  always wanted): besides the 21 of CacheInit, the pieces Stella's / the cart's / the arm's double rows never use (their frames
  are at most *_MAXP pieces, pack.js), and PoolSlots: each 16×16 slot of the ghost pool (and of the checkpoint's row,
  where the pool may run on) whose owner is no longer wanted — a kind's frames once none of it is about and no wave to
  come has it, a radius's full ring quadrants likewise, the checkpoint's own pieces once it is behind. The capture
  rings' row once no ghost is about. A piece stays in VRAM while there is room: SmallFree frees pieces not drawn for
  2 frames only when the misses outnumber the free slots. Pictures shown by turns (the blinking pointer, the bob's
  other state) are kept in by BossTouch.
- Speed: BossPose writes OAM directly (its OAM word kept per piece: pc_attr), the size bits of all the boss's sprites
  in one pass after them (HiBig; the shots, drawn before them and among the items' frames, set their own: ShPose —
  without it their 16×16 pieces showed as the top-left 8×8, the targets and the parachutes cut away), the bar's fill by the hardware divider and only its changed tiles (BarFill), the rod's
  and the weights' offsets without multiplies. BossUpload runs after the layers and loads one piece only when the frame
  is already past line 70; with a boss on the layers take about one column a frame (ll_vmax ≤ 1100).
- Checked: the swing, the chime with the cuckoo and the cogs (a cog kills the cart), the flash, the kill (15000,
  TIME'S UP!) and the run to the station. With the light held all the time on the boss: 38 of 290 frames late with 4
  stage ghosts about, ~30 without (most of what is left: a layer column coming in on the same frame as the boss's
  heaviest draws).
- (Fixed with the missing ghost kinds, §15: the pool no longer runs on into the checkpoint's row.)
- (Found on the way, all stages: the stage card's per-line colours of its last frame wrote palette 4 over the restored
  ghosts' colours; CardEnd now puts them back again for 2 frames after, card_rp.)

THUNDERHEAD (stage 12, bo_k 3; src/storm.s, CODE2: StormStep / StormDraw / StormCall; browser PRs 6675 and 6683 in):
- The body is the cloud (4 poses: drift, blink, charging with the glow, dead with the glow; 42 cells). Small pictures:
  the heart (2 turns of its 4 sparks), the flicker inside, the rain (8 drops, only while no strike is about), and per
  strike the column the bolt will fill (4 strengths, 16-line rows from the cloud down to the rail, at most 3, the top
  one ending on the rail by 4s), the cart's outline, the count, the post, the ring (3 radii, no turn), the charge's dots
  (they blink together: yy goes by 6, as in the browser), "← SLOW   FAST →" (nearest strike, first 2 rounds); the bolt
  as 8-line steps (11 slants × hot/cool) with forks, the burst and its 10 sparks. The browser's alpha (glow, column)
  is quantised in extract-boss.js (__quant: keys kept, partial alpha ordered-dithered, blends dithered between the best
  pair of a few colours). StrikesDraw draws the strikes before the body with room kept for it (bo_lim).
- The bolt: the screen flashes by the fixed colour added to everything (hdma.s, th_fla: CGWSEL / COLDATA, the beam's
  colour HDMA off meanwhile), counted down in FxStep every frame (also while the cart dies); the cloud's hit flash is
  OBJ palette 5 swapped for BOSS_FLASH + 64 (BOSS_FLASH is now 32 bytes per boss).
- stormCall rides the cart's three paces ~150 frames ahead: here that ride is made over SIM_D = 48 frames from a
  snapshot (SimRun: OnRail's physics with the slope table, 16 steps a frame, a third of that when the last frame ran
  late, none while a bolt falls), and the strike is called SIM_D frames on, only if the pace held then is still the
  snapshot's; a failed call tries again 12 frames later. The ride is x per frame in bank $7F at $9800 (sr_x).
- Checked: charge / drift as the browser, the calls (about as often as the browser with the same inputs), pairs when
  angry, the bolt kills (TRY AGAIN!, the boss keeps its hp), the death fade (18000), the run to the station and STAGE
  CLEAR. With the light held all the time: ~7 % of the fight's frames late, in bursts while two strikes, a bolt and a
  layer column come together (the frame's work is ~250 lines then: the boss ~80, the world's sprites and the beam ~75,
  the step ~26 + the ride). Next for it: ColIn spread over frames (all stages), BossPose's loop.
- Not done: the screen shake (S.shake) on all stages.
- (Found on the way, all bosses: the bar's fill divided by max >> 4 in the 8-bit divisor: a max over 255 (KING CUCKOO
  360, THUNDERHEAD 400) overflowed bo_bar into the body's cell list (missing / misplaced cells); both are halved now.
  BodyDraw ran on for ever when OAM was already full as it began (sta sets no flags).)

THE MANOR (stage 16, bo_k 4; src/manor.s, CODE2: ManorStep / ManorDraw / MnDoor / MnShot, shots kind 4 = furniture, 5 =
the eye's orbs; game.js stepManor, furnLaunch, drawBoss's manor part, drawShot / stepShots furn):
- enter (from behind, over the cart: smoothstep, a hop of sin × 76) → win (three windows open by turns; a lit open
  window's sheet is caught at 75, the window breaks (+2000, its sparks, shake); each break throws faster (MN_THR 170 /
  140 / 120), from the second the wardrobe too; a window lets a sheet ghost out at open = 60) → door (its eye opens:
  orbs 3 at a time, slow, towards the light; the eye lit costs core) → the house sinks with the palette fading.
- Art (tools/extract-boss.js, __mx: the house taken apart): the body is the house without windows, door, wheels' spokes,
  smoke and vane, 3 roof sways (wob −1.5 / 0 / 1.5: each step loads a dozen cells, 5 steps kept the loader busy) and the
  door open dark at bay ('wd'; 44 cells). Small pictures: panes (blink, open with its ghost, lit, broken), shutters,
  the capture bar (9), the mouth's band (2-16), the eye (white with its red ring, the pupil ±2 after the light), the
  spokes (8 turns, 4 used, kept by BossTouch), the dust (15), the vane (5 swings, with the roof's Math.round(wob)), the
  smoke (2 × 12), the furniture (chair / robe, 8 turns: 4-7 are 0-3 flipped both ways, bit 6-7 of the palette byte =
  OAM h / v flip), lit, lamps, orbs, pointer, LIGHT IT!, the battery's canopy. Colours folded so that one palette holds
  it (bosspack MERGE / BMERGE body only / KMERGE per picture / PIN 'q' at index 3, where the ghosts' palette B has it,
  so the sheet ghosts share OBJ palette 5; BOTTOM: the mouth and lit cut to end on the picture's bottom).
- The cart's lines: SFC draws 34 sprite slivers a line and drops the earliest OAM entries (the cart, drawn first) past
  that. The rims and the dark door are in the body, the mouth band ends above the wheels, the dust alternates wheels,
  the panes are one palette: the cart's lines keep ≤ 30.
- Checked against the browser (same start, light held): the same phases in game frames (windows 530 vs 542, door 1005
  vs 941; the throws and orbs as many). Late frames with the light held: was 20 %, now enter ~1 %, windows ~5 %, door
  ~7 % (the roof's 3 steps; a cell whose tile changes in place is patched in BodyDraw's list (bc_vi) instead of a
  rebuild; sparks: FxStep / FxDraw stop at the last slot in use (fx_hi), SprPut's 8×8 sprites left of x 256 skip the
  high table; the column ahead, §3).
- (Found on the way, all stages: RailOff kept its × 8 in t0, PickRail's candidate count: at a fork the count ran on
  for ever (stage 10 froze at x 1832). It keeps it on the stack now.)
- Not done: the ending after stage 16 (the game goes on to stage 1).

## 15. The other ghost kinds and the stages' hazards (src/enemy.s, tools/gx.js)

All of game.js's kinds now come: the peeker, the balloon, the splasher, the comet, the sitter (frame), the dangler
(spider), and the hazards: the cog (stage 7), the firework shell and its 7 embers (stage 11), the hand (stage 13). Their
moves follow stepGhosts / stepShots line by line (speeds in 8.8, y in 10.6); spawnWave's screen x minus 36 (§2).
- Pictures: drawGhost / drawShot's extras besides the face (the balloon and its string in 8 swings × lit, the comet's
  trail per vy, the portrait, the peeker's shimmer as a checkerboard of its face, the cog's 8 turns, the hand's glow
  dithered) are drawn by the browser itself (tools/sprites.js group 'gx', the face, text and soft glows left out); the
  plain ones (eyes, dots, the thread, the cog's bar, the rocket, the warning line, the embers, the cracks, the hand at
  each height) are made in gx.js. All cut into 8×8 tiles in palettes 4-7 and 3 (deduped with flips; the cog's shading
  posterized to its 4 colours). OBJ palette 3's 9 spare colours hold the extras' own (balloon, portrait, hand); palette
  3 is not lit by the flashlight's colour math.
- A frame: n, n × (dx, dy, attr, tile), m. Turning frames (the cog, the hand, the splasher's ripples) carry their own m
  tiles and go to a turning buffer (OBJ 480-495, 496-511; owned per hazard or ghost, freed when not shown a frame) when
  they change; the stages with them keep that run (gl_dyn). The ripples are one picture per t % 45 (30 dots as sprites
  would pass a line's 32).
- Tiles: every kind the stage has is loaded at its start (GxLoad) into runs: the pool (128-287, the ghosts' for good),
  then past it (390, 416-, 448-, 480-, the spare pieces of Stella's, the cart's and the arm's rows). Order (pack.js
  GK_ORDER): the boss's own kind first (ring: pop, manor: sheet), then by the last wave, latest first, so the kinds
  about when a boss comes are in the pool. A boss takes the runs past the pool at its start (EnBoss: what was there
  leaves, the hazards stop); PoolSlots counts the extras as their kind's. The stage card borrows past the pool: after
  it the same loading is played again, a kind a frame while the VRAM queue is short, sending only what is past the pool
  (GxCardEnd / GxFrame); until then, and from the tally's first frame, what is there is not drawn (gx_hiok).
- Draw order: the hazards, then per ghost its ring, its face, its extras (behind it). The peeker in the dark, the
  splasher under the water and the sitter in its frame are drawn their own way (EnPre).
- Time: the warning line is one frame; embers look for their rail every 8 frames. Stage 11 with the light held: 143
  late frames in 3800 (100 without the shells), stage 5 as before.
- Differs from the browser on purpose: a balloon lit as it comes down floats from there (the browser loses its by and
  it vanishes).


## 16. The title, the opening and the ending (src/story.s, tools/extract-story.js, tools/story.js)

Flow: reset → the title (game.js drawAttract, 660 frames) → the cast → BEST 10 → the title … (§17) → START → the mode
select (§17) → the opening (OPENING: park, train, lumi; START after t 10 skips it, A while typing shows all the text,
A after it the next panel, else the panel ends at full + 220) → the game. GAME OVER's end → the title. After the 16th
stage's STAGE CLEAR → the ending (ENDING: lights, party) → round + 1 from stage 1 (the browser's bonus parade is not
made; EASY: the name entry instead, §17). Test builds: `STAGE_TEST` skips the title as before; `STORY_TEST=n` starts at scene n (0 title, 1-3 the opening,
4 the ending).

Capture: `node tools/extract-story.js` (≈1.5 min) records each scene in the browser (tools/scenecap.js: groups of BG
cells and sprite pieces, the calls to storyBeam and drawFerris) → build/story/. Patches for a capture the SFC can hold:
the stage cards' pop scale in 0.05 steps at whole pixels, the CLOSED sign's swing in 0.03 rad, the title track's wave
on a 256-px period. The screen's place in the browser's 320 × 240: title / lumi / lights / party (32, 8), park (48, 8),
train (12, 8). The text is re-wrapped to 31 letters (the browser's lines are wider than 256): a box over the full width
at y 160, letters at x 4, START = SKIP right in the opening.

A scene is loaded in a forced blank with its own VRAM and CGRAM (one black frame between panels):
- BG3 (2bpp, tiles $4000, map $5C00): the sky's small things (low priority) and the text box / the title's lines (high
  priority). The sky's colour bands are the backdrop (HDMA channel 4, a colour a line from ROM).
- BG2 (4bpp, map $5000, 64 wide for the title): the front: the mid and what stands before it, changed by runs of map
  cells a frame; the title: the mid strip scrolled ⌊0.3 t⌋.
- BG1 (4bpp, maps $5800 / $4C00): the ferris wheel (drawFerris without its cars, drawn mirror-symmetric about its centre
  so that step 32 − s is step s flipped). A step of its turn every 377 / 32 frames: the next step's moving cells (≤ 84
  tiles) go into the tile bank and the map not shown, a part a frame, then BG1SC (NMI) shows them. The title's logo and
  its little track (rows 224-239, shown on the lines 192-207 by HDMA channel 1 on BG1's scroll at ⌊1.6 t⌋ + 32).
- Sprites: the movie (as §9c: 16×16 pieces in 127 slots, sent ahead within the NMI budget) and the wheel's 10 cars (8×8,
  priority 2: before the wheel, behind the mid; lit in the ending as (k + frame >> 5) % 3 = 0).
- The beam: the flashlight's window and per-line colour (beam.s through StoryBeam), shapes by (aim in 0.02 rad, length,
  half angle, lamp y), the part of each line at least 0.3 of its brightest.
- The title shows HI-SCORE (NORMAL's best, 6 digits at least) in place of the browser's NORMAL / ARCADE pair.
ROM ≈ 360 KB (the wheel ≈ 87 KB, the sprites' pieces ≈ 62 KB, the frames' records ≈ 100 KB).

## 17. The modes, the menus and the kept scores (src/mode.s, src/menu.s, tools/menu.js)

Modes (game.js): gm 0 NORMAL, 1 EASY, 2 ARCADE in bank $7F at $E700 (`DIF`, kept through the title). `DifInit`
(StageLoad, after the header) works out per stage: spd() (EASY 0.8, else 1 + 0.2 (round − 1) up to 2, ARCADE × 1.15),
capMul() (EASY 0.7, else 1 + 0.15 (round − 1)), the battery's drain (0.3 × (EASY 0.7, else 1 + 0.1 (round − 1))),
roundScale on the cart's speeds (1, 1.1, 1.2 from round 3; EASY: cruise 1.45), the ghosts' speeds × spd() (`SV`), the
capture times × capMul() (`KCAP`), and EASY's halved needs (`EZ`: cogs, embers, hands, MR. MIDNIGHT's balls, THE
MANOR's furniture; boss hits × 1.2 / 1.4, the windows' light 1.375 a frame) and `d_hard` (the bosses' extra throws,
popcorn, strikes, cogs and wardrobes only off EASY, and MR. MIDNIGHT's longer open hat on EASY). Boss HP: EASY its own,
ARCADE × 1.2 (`BossHpL`). ARCADE: a peekaboo every 420 frames (210 in), not with the boss about, 400 px or more before
the goal; the pools read the ARCADE kinds (GK_ORDER's second half: the peekaboo added). EASY: one round, then the name
entry. Test builds: `GM_TEST=n`, `ROUND_TEST=n`.

The menus (game.js drawAttract cast, scores / drawEntry, BBSel.entryClock): mode 1, BG1 a 4bpp canvas in
WRAM ($7F0000, 28 rows × 1024; the game's layer tables at other times) under palette 2 (3: the clock, 4: BEST 10's blinking row), BG3 the night's dots (a dot's twinkle class is its BG3 palette, the palettes
remade every 16 frames), sprites (tools/sprites.js menu1 / menu2: Stella, the faces, the shadows, '?'). The static
pages are drawn by tools/menu.js (the same font and shadow as D.text) and stored as their non-blank cells (deduped
tiles), sent to the canvas by DMA (a page is up in about 6 frames). What comes later (the cast's rows, its foot) is
kept off by the map (tile 0 blank). BEST 10's rows, the entry's letters, score and
clock are drawn by the ROM (the HUD's shifted font rows). Layout on 256 × 224: the browser's x − 32, y − 8; the cast's
lines start at 68 and two are shortened, the points end at the screen's edge, Stella's light is Y; the entry's clock at
(215, 4).

### 17b. The mode select: the park's ticket booth (src/select.s, tools/extract-select.js, tools/select.js)

The browser's select.js (the booth at night: the bulb sign, the tickets on the counter, Stella hopping from ticket to
ticket, the peep-show playing each mode's ride, the conductor punching the ticket) captured from the browser and played
back. The layout is made again for 256 × 224 by changing select.js's constants on the way in (extract-select.js XF):
the booth 170 wide with 4 tickets 140 × 31 (stub 18, 32 px apart: 4 tile rows each, not lifted when chosen, the
shadow 1 line shorter), the peep-show 70 wide (its ride 4 px to the left), the best and the continues on one line
under the booth (the tutorial's NEW! / CLEARED! there instead, sprites), the clock small at (226, 172). The tutorial's
ticket reads LESSONS / LEARN TO RIDE (TUTORIAL at size 2 is 127 px, too wide; its plate keeps TUTORIAL); its stub's
book becomes a check once the lessons are done (look 12 of SL_TK). Never played nor the tutorial done (SR_PLAYS 0,
SR_TUT 0): the select starts on the tutorial (game.js selectMode).
- BG2: the whole picture less the moving things as one map; tracks of map runs: the bulbs (24 phases of 4 frames: a
  step a frame when the VRAM queue is free), the hint (gone once chosen), the curtains (19 whole states: a new choice
  can come mid-swish), the plate (the mode's name). The frame and the curtains have the priority bit (inside the
  window only the curtains' cells): the ride's sprites (priority 2) go behind them.
- BG1 (64 × 32, the right half empty): the tickets off always there; the chosen one's look (on, then punched at go 7,
  torn at go 17) in two slots of tiles (on / torn, punched), its tiles and map sent in the frame of the change (the
  NMI ends by line 255). Each ticket's band of lines has its own scroll by HDMA (channel 1 on BG1HOFS/VOFS): the
  entry's slide (t 4 + 5i … 20 + 5i), the pop (back easing over 14 frames), the others leaving (go 2-22) and the
  torn one's flight (go 24-44, its band moved up with it). BG1 is hidden in window 2 (the peep-show's x 180-249):
  the tickets pass under the peep-show.
- BG palettes 0-7 (no BG3 here); the tickets' blocks weigh 72 in conv.js palettize's shared palettes (their letters and
  icons come out exact).
- Sprites: every picture's 8 × 8 pieces stay in VRAM (499 of 512 tiles: each picture's grid offset is chosen for the
  fewest pieces, dx / dy stored + 8; pieces of the same indices share a tile whatever the palette; the conductor is two
  pictures, the ghost with its cap and the punching arm): Stella (standing, jumping while the cursor
  slides, cheering on the go), the ride's loop (480 frames a mode, the old mode's until the curtains shut), the
  conductor with PUNCH! and the falling stub (53 frames a mode), the shine (modesel.js shine, 110 frames, drawn as
  pictures per frame; left out from x 174), the best's digits (SRAM board, 6-8 digits) and the continues (EASY 2,
  else contStock), the clock (20 s, ticks over the last 5, at 0 the cursor's mode is taken).
- The beam: the game's flashlight from the ride's records (StoryBeam with st_sel: SL_BEAM / SL_BMX), colour math in
  window 1 AND window 2.
- Entry: a 15-frame fade in with the tickets sliding in (the browser's sign, booth and peep-show slides are one layer
  here); the go's dark is the brightness (go 30-50). A / START after go 10 skips the rest, as the browser.
Test: press START on the title; `GM_TEST` / SRAM's last mode set the starting row.

Flow: title → cast (480 frames) → BEST 10 (480, the boards in turn: ARCADE, EASY, NORMAL) → title …; START anywhere →
the select (A / START after 6 frames, B back to the title) → the opening → the game. GAME OVER's end (EASY: the ending's)
→ `AfterGame`: a score over the board's 10th → the name entry (↑→ / ↓← the letter of ABC…Z.-♥★, A next, B back,
START done, 20 s with ticks over the last 5) → BEST 10 with the new row blinking → the title. Test build:
`ENTRY_TEST` (the entry after a game of 123450).

SRAM (8 KB, battery; $700000): 'GHST', version 1, plays (16 bit), the last mode, the last name, then 3 boards (gm) ×
10 × (name 3, 0, BCD score 4) from 14, a sum at 254 (bad → the browser's ten made-up scores). A game start counts a play,
keeps the mode for the select and sets the continues (EASY 2, else 1 + plays / 3 up to 2: contStock after the play is
counted) and hi_score (the mode's best).


## 18. Packed data (src/lz.s, tools/lz.js)

Data a screen loads once, in a forced blank at its start, is kept packed with our own LZ (こあ 2026-12-17: the ROM
stays 4 MB; where room still runs short, cut animation frames). Packed: the story scenes' BG3 tiles and map, BG1/BG2
tiles, BG2's and BG1's maps (§16; the title's HI-SCORE row is kept from the unpacked map in st_r16), the ticket booth's
SL_BGT, SL_M2, SL_OBJT (§17b) and the menus' dots (MN_DOTT, MN_DOTM). About 96 KB saved (data 122 → 119 of 124 banks).
- Format: u16 the unpacked length (≤ 24 KB), then groups of a flag byte (bit 0 first: 0 a literal, 1 a match) and its
  8 items. Match: b0 = n << 4 | hi, n = 1..15 → length n + 2, distance ((hi << 8) | b1) + 1 (≤ 4096); n = 0 → hi
  0..14: length hi + 3, hi 15: a byte e, length e + 18 (≤ 273); then distance − 1 as a word. Optimal parse; the packer
  checks the round trip.
- LzUnpack (p0 → $7F8000-$7FDFFF, Y = length; matches by MVN), LzVram (DmaVram's arguments, packed source). The buffer
  overlaps the game's layer tables, the boss paths and the card's sprite copy, so only screens outside the game use it
  (not the tally, CONTINUE? or GAME OVER, which run inside a game).
- The story scenes' frame records (tools/story.js, ST_FR): a scene's frames that come to 24 KB or less are one packed
  record (ST_FZ, per scene) that StLoad unpacks into LZBUF last; its ST_FR entries point into LZBUF (the park's 33 KB
  stay in the ROM). About 60 KB saved (124 → 123 banks).
- Not packed: what the game streams while it runs (layer tiles and columns, cards, sprite frames, courses, the wheel's
  steps): those are read piecemeal each frame.
- A layer's tile block of one bank or less (rom.js putTiles) goes first-fit into any bank's free tail; layer.s TileUp
  adds the block's low address. pack.js stops if the data passes 124 banks (it would make an 8 MB ROM). With the rides
  (§3) the data is 124 of 124 banks (about 41 KB left in the banks' tails, for records only).

## 19. EASY's THE END (story scene 6, SF_FIN)

After the ending, an EASY game shows game.js drawTheEnd before the name entry (tally.s → StoryTheEnd, music
'ending'). It is a story scene like §16, captured by tools/extract-story.js (`theend`, t 0-180; the browser's flicker
and the sweep are switched off in the capture and redone here), converted by tools/story.js:
- The sign: BG2 front; its bulbs are drawn in 6 colour classes, each its own CGRAM entry, and every 4 frames the
  chase's phase ((t >> 2) mod 3) writes them again (ST_END_BULB, one CgPush). The sweep (a letter hot each 3 frames
  from t 51, 17 steps) swaps that letter's cells between its plain and hot pictures (ST_END_SW, VqPush runs).
- The ticket (ADMIT ONE / THANKS FOR RIDING! / SCORE): BG2 rows 28-31, shown on lines 186-217 by an HDMA of BG2HOFS
  that slides it in over t 60-76 (ST_END_TKX, K.back); the score's digits are written into the map at load.
- The fireworks: 5 bursts on sprites, cycling as the browser's (place +113 / +41, colour +1 mod 5); each look is a
  quarter picture mirrored four ways (radius quantized: 22 looks, 38 pieces of 16 × 16), uploaded ≤ 2 bursts a frame
  into slots 108+; the rocket is one 8 × 8 tile; the palette per burst is OBJ palette 3 + b.
- From t 149 the movie loops t 149-180; the page ends with A / START after t 150, or by itself at t 900.
- Converter note: the front runs' tiles are made before dynFirst is fixed (all scenes), so lamp glows and other
  BG2 runs never overlap the wheel's slots.
- Test: `DEFS="-D STORY_TEST=6" sh build.sh` (THE END, then the game). The score is 0 there; poke 7E0E12-14 (BCD) to
  see digits.

## 20. The bonus stage GHOST PARADE (stage 16)

Between the ending and the next round (NORMAL and ARCADE; EASY goes to THE END, §19) the game plays stages.js
buildBonus as stage index 16 (tools/extract.js 16 → build/art/stage16.json and world16; the midway's layers are shared
by the ROM's put). tally.s: after stage 15 → StoryEnding → stage 16; after stage 16's tally → stage 0, round + 1.
- Rules (game.js stepBonus): nothing hurts (C.inv = 2 each frame), the battery drains 0.5 a frame lit, does not creep
  back when off, a catch gives +7; flat and off → OUT OF POWER! (pop kind PK_OUT, the font set D gains T F) and the
  tally 80 frames later (mode.s BonusStepL, DIF+24). The cart runs at round 1's speeds; the ghosts keep the round's.
  No ARCADE peekaboo; the kinds to load are GK_ORDER's row 32.
- The card: tools/extract-cards.js 16 (fresh only); BONUS STAGE is drawn at size 2 (301 px at the browser's size 3
  does not fit 256), its caption on whole cells (cards.js captionTiles snaps a caption over card_cslot's 32 tiles).
- The HUD: BONUS STAGE / GHOST PARADE in the centre, no clock, GHOSTS caught / total.
- The tally: PARADE OVER (its own sign movie, TL_SIGNF2 / TL_SIGNT2, tools/extract-tally.js), No.7, no TIME line,
  rows GHOSTS × 500 and PERFECT! 20000 (with its stamp, TL_SLAMT2) when every ghost was caught.
- Music: 'ending' (snd.s STAGE_MUS[16]).
- Not on the SFC: the fireworks over the park (drawAmbient; the game's sprite tiles are full).
- Test: `DEFS="-D STAGE_TEST=16" sh build.sh` (pack.js 16 packs it alone).

## 21. The tutorial (stages 17-26, src/tut.s, tools/tut.js)

The browser's ten lessons (stages.js TUT, game.js tut*) as stage indexes 17-26 (tools/extract.js 17-26 → build/art/
stage17-26.json and world17-26). The select's fourth ticket (§17b) → `TutStart` (flow.s: the game's set-up, then
TutBeginL and the stage loop); the last lesson's clear → SR_TUT set, the last mode NORMAL → `StoryAfterTut` (the
select again, on NORMAL, game.js tutDone).
- Room: the slope table is gone (cart.s RailSlope / RailSlopeL work the slope out from the rail's y), rom.js putBig
  keeps one copy of the same bytes (sha1), and stages 0, 16 and 17-26 (all the midway) share one set of world tiles
  (layers.js cutLayers: one palettize and one tile set over the images): the 27 stages take 121 of 124 banks.
- A lesson: its goal (tut.js TUT_TAB, game.js tutCheck: 0 reach the station, 1 catch n (of a kind or any), 2 a chain,
  3 the battery picked up, 4 the up rail), the ghosts it brings, no dying (Die returns once the lesson is OK), no tally, no jingles;
  OK! → the next lesson's card. State in $7FE7A0 (TUTB).
- The caption: the browser's English text ({J} = B, {F} = Y), wrapped at 29, drawn into BG3 tiles 336-415 (the
  lessons' sky and far stack is held to 1-335, pack.js checks) on the sky map's top rows with the priority bit,
  palette 7; it goes gold once OK. LESSON n: sprites from OBJ 448 (palettes 6 / 7 flashing); OK! / TRY AGAIN! pop
  from OBJ 480 (things.s PK_OK / PK_TRY).
- The HUD: TUTORIAL, the ten pips and n / 10 (TUT_HUD's top rows per lesson, OK or not), the battery as in play.
- The clear: TUTORIAL CLEAR! on BG3's right screen (rows 3-6, shown on lines 88-113 by an HDMA split), NOW PICK A MODE
  AND RIDE! as sprites, the sky put back, then the select.
- Bonus-stage checks are stage = 16 (not ≥ 16); GK_ORDER rows 33-42 are the lessons'; STAGE_MUS 17-26 MUS_ST1.
- Test: `DEFS="-D TUT_TEST=n" sh build.sh` (lesson n from 0); `node tools/pack.js 0,17,18` packs a list.

## 22. Motion and light by palette (src/lamps.s, src/beam.s StormSky / TopRun)

こあ 2026-12-17: rather than the split palettes, the stages' live effects done by palette writes and the colour window.

- **The storm's lightning (stage 12, index 11)**: browser drawAmbient flashes the top 120 lines with '4' at 35% when f % 211 < 10
  and (f % 211) % 4 < 2 (three short flashes). Here BeamBuild's tables (window 1 + COLDATA, the flashlight's) get, above
  the beam's first line, an entry lighting lines 16 to min(135, beam top) with COLDATA '4' × 0.35 (additive, CGWSEL's
  math inside window 1): the beam stays whole below. Not during THUNDERHEAD's own flash (th_fla).
- **The set pieces' bulbs**: tools/extract-scenery.js draws each piece's frames 1-255 and keeps the pixels with two
  looks (build/art/scenery-anim.json: x, y, the two colours, a 256-bit schedule). pack.js lampsOf picks the bulbs'
  cores (both opaque, the on look ≥ 140 luminance and ≥ 60 over the off, 2-9 pixels in a 2-3 px box, on 16-240 of 256
  frames), groups them by colour pair (1-2 schedules a pair, at most 6 entries a stage), and gives each class a colour of
  its own in the long mid's palettes (conv.js: entries 0x8000+ never merge with others; layers.js reduceTiles never
  merges tiles holding them). The halo pixels around a core are put to their dim look (a halo cannot blink). LAMPS: per
  stage a pointer to n, then per class on, off, the schedule (32 bytes), the CGRAM entries.
  lamps.s LampsStep (each game frame, not under the tally's palettes or CONTINUE?) writes a class's entries again
  (CgPush) when its bit for frame & 255 changes, only if the CGRAM queue (8) has room for them all, else next frame.
  The midway's string lights (browser drawAmbient 'midway', parallax 0.5): pack.js draws 7 strings across the mid's 640
  (at 0.35, strip y 42-55, empty there), their 3×3 bulbs on four pseudo colours by (i + k) % 4; the classes' pattern is
  the browser's chase ('l' when (i + k + (f >> 4)) % 4 = 0, else 'pmxC'), on stage 1, the bonus and the lessons.
  Stages with bulbs: 9 (ferris: the gate's flickering bulb and the lamp eyes, 2 classes) and 11 (pier: the strings of
  coloured lights, 6 classes, 8 entries). The others' live parts are swings, smooth glows or moving parts, not bulbs.

