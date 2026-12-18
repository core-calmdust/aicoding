/* GHOST TRAIN (SFC) check: a miss after the boss fell must start again just before the station (claude/sfc-ghost-spec.md §24).
   Build with DEFS="-D STAGE_TEST=<stage index> -D BOSS_KILL=60" (the boss falls 60 frames into the fight), then
     cc -O2 -I$LAKE/snes -o bossmiss tools/bossmiss.c $LAKE/snes/*.c -lm
     MODE=.. CX=.. CY=.. BON=.. GOAL=.. BX=.. LAP=.. RAIL=.. CPX=.. (addresses of mode c_x c_y bo_on st_goal st_bossx st_lap
     c_rail cp_x from build/labels.txt) AFTER=<frames after the fall> ./bossmiss ghosttrain.sfc
   It rides with the debug mode's NO MISS until the boss falls, AFTER frames later drops the cart off the rail, and prints
   where it starts again and how many frames to STAGE CLEAR (about 300; the old bug rode every boss lap again, ~5000). */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include "snes.h"
static unsigned A(const char*n){return strtoul(getenv(n),0,16);}
static int r16(Snes*s,unsigned a){return s->ram[a]|(s->ram[a+1]<<8);}
int main(int c,char**v){
  FILE*f=fopen(v[1],"rb");fseek(f,0,2);long n=ftell(f);fseek(f,0,0);uint8_t*rom=malloc(n);fread(rom,1,n,f);fclose(f);
  Snes*s=snes_init();snes_loadRom(s,rom,n);
  unsigned MODE=A("MODE"),CX=A("CX"),CY=A("CY"),BON=A("BON"),GOAL=A("GOAL"),BX=A("BX"),LAP=A("LAP"),RAIL=A("RAIL"),CPX=A("CPX");
  int after=atoi(getenv("AFTER")?getenv("AFTER"):"60"); int deadAt=-1,missAt=-1,phase=0,maxf=atoi(getenv("MAXF")?getenv("MAXF"):"30000");
  for(int fr=0;fr<maxf;fr++){
    if(phase!=2&&phase!=25) s->ram[0x1DE0A]=1; /* dbg_inv: no misses, auto jump */
    snes_runFrame(s);
    int mode=r16(s,MODE),bon=r16(s,BON),cx=(int16_t)r16(s,CX+1);
    if(phase==0&&bon==2){deadAt=fr;phase=1;printf("boss dead f%d x%d goal%d bossx%d lap%d\n",fr,cx,r16(s,GOAL),r16(s,BX),r16(s,LAP));}
    if(phase==1&&fr==deadAt+after&&mode==1){phase=2;s->ram[0x1DE0A]=0;s->ram[CY]=0xff;s->ram[CY+1]=0x7f;s->ram[RAIL]=0xff;s->ram[RAIL+1]=0xff;missAt=fr;printf("forced fall f%d x%d\n",fr,cx);}
    if(phase==1&&fr>deadAt+after&&mode==1&&missAt<0){phase=2;s->ram[0x1DE0A]=0;s->ram[CY]=0xff;s->ram[CY+1]=0x7f;s->ram[RAIL]=0xff;s->ram[RAIL+1]=0xff;missAt=fr;printf("forced fall f%d x%d\n",fr,cx);}
    if(phase>=2&&fr%120==0)printf("  f%d mode%d x%d cp%d bon%d\n",fr-missAt,mode,cx,(int16_t)r16(s,CPX),bon);
    if(phase==2&&mode!=2&&mode!=0){s->ram[CY]=0xff;s->ram[CY+1]=0x7f;s->ram[RAIL]=0xff;s->ram[RAIL+1]=0xff;}
    if(phase==2&&mode==2){phase=25;printf("dying f+%d x%d\n",fr-missAt,cx);}
    if(phase==25&&mode==1){phase=3;printf("respawn f+%d x%d cp%d\n",fr-missAt,cx,(int16_t)r16(s,CPX));}
    if(mode==3){printf("CLEAR f%d (%d after miss)\n",fr,missAt<0?-1:fr-missAt);return 0;}
    if(mode==2&&phase==3){printf("MISS AGAIN f+%d x%d\n",fr-missAt,cx);return 1;}
  }
  printf("TIMEOUT\n");return 2;
}
