; PETTANTAN! (Famicom) — variables
.segment "ZEROPAGE"
g_mode:    .res 1       ; flow.s
g_t:       .res 2
t0:        .res 1      ; scratch (main thread only)
t1:        .res 1
t2:        .res 1
t3:        .res 1
t4:        .res 1
t5:        .res 1
t6:        .res 1
t7:        .res 1
t8:        .res 1
t9:        .res 1
t10:       .res 1
t11:       .res 1
ptr:       .res 2
ptr2:      .res 2
far_ptr:   .res 2
frame:     .res 1      ; counts NMIs
nmi_ready: .res 1      ; main sets 1 when OAM/VRAM/scroll for the frame are ready; NMI clears it
nmi_mode:  .res 1      ; bit 7: rendering on
pad:       .res 1
pad_old:   .res 1
pad_new:   .res 1      ; pressed this frame
bank8:     .res 1      ; shadow of the $8000 bank (NMI restores it)
bankC:     .res 1
ppu_ctrl:  .res 1
ppu_mask:  .res 1
scroll_x:  .res 1
scroll_y:  .res 1
vb_len:    .res 1      ; bytes used in vbuf
vb_cost:   .res 1      ; its time in vblank (core.s vb_open)
pal_dirty: .res 1
vb_t:      .res 1
oam_i:     .res 1      ; next free OAM byte
rng0:      .res 1      ; 32-bit xorshift state
rng1:      .res 1
rng2:      .res 1
rng3:      .res 1
rtmp0:     .res 1
rtmp1:     .res 1
; sound driver scratch (NMI only)
s0:        .res 1
s1:        .res 1
s2:        .res 1
s3:        .res 1
sptr:      .res 2
sptr2:     .res 2
; Pyon (8.8 fixed point: lo = fraction, hi = pixel)
p_x:       .res 2
p_y:       .res 2
p_vx:      .res 2
p_vy:      .res 2
p_st:      .res 1      ; 0 ground, 1 air, 2 ladder, 3 pole
p_face:    .res 1      ; 1 right, $FF left
p_coy:     .res 1
p_buf:     .res 1
p_drop:    .res 1      ; floor y she dropped through ($FF none)
p_pole:    .res 1      ; pole index
p_ladc:    .res 1      ; ladder column
p_hop:     .res 1
p_spr:     .res 1      ; launched by a jump pad: its own softer gravity until she lands
p_airt:    .res 1
p_skid:    .res 1
p_grab:    .res 1
p_ev:      .res 1      ; events of the last step (bits, see player.s)
in_dx:     .res 1      ; -1 0 1
in_dy:     .res 1
in_bits:   .res 1      ; the pad bits the player step reads
in_new:    .res 1
ocr_p:     .res 2      ; core.s oam_clear_rest: the jump into its run of stores

.segment "OAM"
oam:       .res 256

.segment "BSS"
vbuf:      .res 160    ; VRAM updates: [len, hi, lo, data...] ... 0
pal_buf:   .res 32
chr_bank:  .res 8      ; R0-R7, written every NMI
irq_on:    .res 1      ; the picture split: arm the VRC6 scanline IRQ each NMI
irq_latch: .res 1
irq_bank:  .res 4      ; R0-R3 for the part below the split
