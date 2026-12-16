/* the C physics on one course with the inputs from a file: prints x y rail per frame (tools/physcheck.js) */
#include <stdio.h>
#include <stdlib.h>
#include "gt.h"
int main(int argc, char **argv) {
  int ci = atoi(argv[1]); FILE *f = fopen(argv[2], "rb"); const Course *L = &COURSE[ci]; Cart C; Inp in; int c, fr = 0;
  double x0 = atof(argv[3]);
  phys_new_cart(&C, L, (fx)(x0 * 65536));
  while ((c = fgetc(f)) != EOF) {
    u8 ev;
    in.l = c & 1; in.r = (c >> 1) & 1; in.u = (c >> 2) & 1; in.d = (c >> 3) & 1; in.jp = (c >> 4) & 1; in.jh = (c >> 5) & 1;
    ev = phys_step(&C, &in, L);
    printf("%d %.6f %.6f %d %d %.6f %.6f %d %d %d %d\n", fr++, C.x / 65536.0, C.y / 65536.0, C.rail, ev, C.vx / 65536.0, C.vy / 65536.0, C.coy, C.buf, C.jumping, C.air);
    if (C.y > FXI(L->H + 64)) break;
  }
  return 0;
}
