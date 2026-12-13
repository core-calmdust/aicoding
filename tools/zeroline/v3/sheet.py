from PIL import Image, ImageDraw
import figs
from kit import flipx
OUT='/mnt/project-files/bitbox/rungun/zeroline/'
def fig(k,**p):
    im,_=figs.figure(k,p); return im
N,T=figs.NAIRA,figs.TROOP
run=dict(near=(40,14,0),far=(-36,18,-6),lean=16,wind=0.9,tail=1,lift=1,nh=(9.5,8.5))
run2=dict(near=(-20,18,-4),far=(-6,112,70),lean=16,wind=0.8,tail=2.4,nh=(9.5,8.5))
ims=[fig(N),fig(N,**run),fig(N,**run2),fig(N,head='blink',near=(60,70,0),far=(-10,60,20),lean=18,nh=(9.5,8)),fig(T),fig(T,near=(34,20,0),far=(-30,30,10),lean=12),fig(T,aim=0,nh=(11,3),lean=14,near=(40,40,0),far=(-30,20,0))]
# ---- in the game
bg=Image.open('/tmp/zl_h3/f701.png').convert('RGBA')
FL=223
def put(im,x,flip=False):
    if flip: im=flipx(im); bg.alpha_composite(im,(x-(96-figs.OX),FL-figs.OY))
    else: bg.alpha_composite(im,(x-figs.OX,FL-figs.OY))
put(ims[1],62); put(ims[4],188,True); put(ims[6],222,True)
bg.resize((1280,960),Image.NEAREST).convert('RGB').save(OUT+'v4-cool-ingame.png')
# ---- line-up
Z=6
old=Image.open('/tmp/zl_h3/f2103.png').convert('RGBA')
o1=old.crop((116,160,160,214)); o2=old.crop((244,160,292,214))
sh=Image.new('RGBA',(1280,2*62*Z+40),(70,84,98,255))
d=ImageDraw.Draw(sh)
x=10
for o in (o1,o2):
    sh.alpha_composite(o.resize((o.width*Z,o.height*Z),Image.NEAREST),(x,30*Z)); x+=o.width*Z+10
for row,sel in enumerate(([0,1,2,3],[4,5,6])):
    x=560 if row==0 else 560
    for i in sel:
        c=ims[i].crop((10,22,82,84)); sh.alpha_composite(c.resize((c.width*Z//1,c.height*Z),Image.NEAREST),(x-380 if row else x-380+0,row*62*Z+30)) if False else None
# simpler grid
sh=Image.new('RGBA',(4*64*Z+20,2*60*Z+20),(70,84,98,255))
for row,sel in enumerate(([0,1,2,3],[4,5,6])):
    for j,i in enumerate(sel):
        c=ims[i].crop((12,24,76,84)); sh.alpha_composite(c.resize((c.width*Z,c.height*Z),Image.NEAREST),(10+j*64*Z,10+row*60*Z))
c=Image.new('RGBA',(96,60),(52,62,74,255)); c.alpha_composite(o1,(2,4)); c.alpha_composite(o2,(46,4))
sh.alpha_composite(c.resize((96*4,60*4),Image.NEAREST),(10+3*64*Z-10,10+60*Z+60))
sh.convert('RGB').save(OUT+'v4-cool-lineup.png')
