; GHOST TRAIN (SFC) — RAM. Direct page ($00-$FF) for scratch and hot values, low RAM ($0100-$1DFF) for the rest
; that code reads by absolute address, $7E2000- / $7F for big buffers (read by long address or DMA).

.segment "ZEROPAGE"
t0: .res 2
t1: .res 2
t2: .res 2
t3: .res 2
t4: .res 2
t5: .res 2
t6: .res 2
t7: .res 2
p0: .res 4            ; long pointers (4 bytes: a word store to +2 is harmless)
p1: .res 4
p2: .res 4
nmi_count: .res 2
frame_ready: .res 2   ; main → NMI: this frame's uploads are queued
pad: .res 2           ; held
pad_new: .res 2       ; pressed this frame
pad_old: .res 2
frame: .res 2         ; game frames (S.frame)
rng: .res 4
vq_n: .res 2          ; VRAM queue: number of entries
nmi_vqe: .res 2       ; (NMI: the queue's end × 2)
vq_bytes: .res 2      ; bytes queued this frame
hd_set: .res 2        ; HDMA table set being built (0 / HDMA_SZ)
hd_show: .res 2       ; the set handed to NMI
hd6_show: .res 2      ; its channel 6: 0 = COLDATA, 1 = BG2's scroll (a stage card's caption)

.segment "BSS"
oam: .res 544         ; OAM shadow (512 + 32)
oam_n: .res 2         ; sprites used this frame
; VRAM upload queue (NMI): per entry vram word address, source (24 bit), length, VMAIN
VQ_MAX = 128
vq_addr: .res VQ_MAX*2
vq_src: .res VQ_MAX*2
vq_bank: .res VQ_MAX*2
vq_len: .res VQ_MAX*2
vq_mode: .res VQ_MAX*2
; CGRAM upload (whole palette slices)
cg_n: .res 2
cg_start: .res 8*2
cg_src: .res 8*2
cg_bank: .res 8*2
cg_len: .res 8*2
; PPU register shadows written in NMI
sh_inidisp: .res 2
sh_bg1h: .res 2
sh_bg2h: .res 2
sh_bg2v: .res 2
sh_bg1v: .res 2
hdma_buf: .res 2      ; 0/1: which HDMA table set the next frame uses
hdma_on: .res 2       ; channels to enable

.segment "HIBSS"
; HDMA tables, two sets (built by the game for the frame after next, shown by NMI)
HDMA_SZ = $400
hd_bg3: .res HDMA_SZ*2
hd_bg2: .res HDMA_SZ*2
hd_tm: .res HDMA_SZ*2
hd_back: .res HDMA_SZ*2
hd_win: .res HDMA_SZ*2
hd_col: .res HDMA_SZ*2
hd_win2: .res HDMA_SZ*2
CB_MAX = 80
colbuf: .res 64*CB_MAX  ; map column build buffers, one per column queued this frame (64 bytes: 32 rows)
rowbuf: .res 64*2     ; map row build buffer

; the frame's lateness (flow.s StepPlay): ld_nmi = nmi_count when the last wait ended; ld_shed > 0 for a while after a
; frame that ran late — the decorations that only twinkle (the wheels' sparks, half the burst sparks) rest meanwhile
ld_nmi = $7FDE80
ld_shed = $7FDE82
LD_SHED_T = 90
gx_half = $7FDE84             ; (enemy.s GxGo: $8000 + parity: half the frame's pieces, by turns; 0 all)

