// GHOST TRAIN (SFC): plays build/spc.bin's driver on LakeSnes's SPC700 + S-DSP alone (no 65816) and records it.
//   cc -O2 -I<LakeSnes> tools/spcrun.c <LakeSnes>/snes/{apu,spc,dsp,statehandler}.c -o spcrun
//   ./spcrun build/spc.bin out.wav < plan     plan lines: "c type arg" (a command), "f n" (n frames of 1/60 s)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "snes/apu.h"
#include "snes/spc.h"
#include "snes/dsp.h"
int main(int argc, char** argv) {
  FILE* f = fopen(argv[1], "rb"); static uint8_t img[0x10000]; int n = fread(img, 1, sizeof img, f); fclose(f);
  Apu* apu = apu_init(NULL); apu_reset(apu);
  memcpy(apu->ram + 0x200, img, n);
  apu->spc->pc = 0x200; apu->spc->resetWanted = false;
  int cap = 32000 * 600; int16_t* out = malloc(cap * 4); int ns = 0; uint16_t last = apu->dsp->sampleOffset;
  uint8_t seq = 0; char line[256]; uint64_t cyc = 0; int peak = 0, clip = 0;
  // let it start
  while (fgets(line, sizeof line, stdin)) {
    int a, b;
    if (sscanf(line, "c %d %d", &a, &b) == 2) { apu->inPorts[1] = a; apu->inPorts[2] = b; apu->inPorts[0] = ++seq; continue; }
    if (sscanf(line, "f %d", &a) == 1) {
      cyc += (uint64_t)a * 1024000 / 60;
      while (apu->cycles < cyc) {
        spc_runOpcode(apu->spc);
        while (last != apu->dsp->sampleOffset && ns < cap) {
          int16_t l = apu->dsp->sampleBuffer[(last & 0x7ff) * 2], r = apu->dsp->sampleBuffer[(last & 0x7ff) * 2 + 1];
          out[ns * 2] = l; out[ns * 2 + 1] = r; ns++; last++;
          int m = abs(l); if (m > peak) peak = m; if (m >= 32767) clip++;
        }
      }
    }
  }
  FILE* w = fopen(argv[2], "wb");
  int bytes = ns * 4; int rate = 32000;
  fwrite("RIFF", 1, 4, w); int v = 36 + bytes; fwrite(&v, 4, 1, w); fwrite("WAVEfmt ", 1, 8, w);
  v = 16; fwrite(&v, 4, 1, w); short s = 1; fwrite(&s, 2, 1, w); s = 2; fwrite(&s, 2, 1, w); fwrite(&rate, 4, 1, w);
  v = rate * 4; fwrite(&v, 4, 1, w); s = 4; fwrite(&s, 2, 1, w); s = 16; fwrite(&s, 2, 1, w);
  fwrite("data", 1, 4, w); fwrite(&bytes, 4, 1, w); fwrite(out, 4, ns, w); fclose(w);
  fprintf(stderr, "samples %d peak %d clipped %d out ports %02x %02x\n", ns, peak, clip, apu->outPorts[0], apu->outPorts[1]);
  return 0;
}
