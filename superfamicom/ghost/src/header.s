; cartridge header and vectors
.p816
.import Reset, NmiVec, IrqVec, EmptyVec
.segment "HEADER"
  .byte "CC"                     ; $FFB0 maker
  .byte "GHTJ"                   ; $FFB2 game code
  .byte 0,0,0,0,0,0,0            ; $FFB6
  .byte 0                        ; $FFBD expansion RAM
  .byte 0                        ; $FFBE special version
  .byte 0                        ; $FFBF cart sub-type
  .byte "GHOST TRAIN          "  ; $FFC0 title (21)
  .byte $30                      ; $FFD5 LoROM, FastROM
  .byte $02                      ; $FFD6 ROM + RAM + battery
  .byte $0B                      ; $FFD7 ROM size 2 MB
  .byte $03                      ; $FFD8 SRAM 8 KB
  .byte $00                      ; $FFD9 Japan
  .byte $33                      ; $FFDA new licensee
  .byte $00                      ; $FFDB version
  .word $FFFF, $0000             ; $FFDC checksum complement, checksum (tools/fixsum.js)
.segment "VECTORS"
  .word 0, 0                     ; $FFE0 native
  .word .loword(EmptyVec)                 ; COP
  .word .loword(EmptyVec)                 ; BRK
  .word .loword(EmptyVec)                 ; ABORT
  .word .loword(NmiVec)                   ; NMI
  .word 0                        ; reserved
  .word .loword(IrqVec)                   ; IRQ
  .word 0, 0                     ; $FFF0 emulation
  .word .loword(EmptyVec)                 ; COP
  .word 0
  .word .loword(EmptyVec)                 ; ABORT
  .word .loword(EmptyVec)                 ; NMI
  .word .loword(Reset)                    ; RESET
  .word .loword(EmptyVec)                 ; IRQ/BRK
