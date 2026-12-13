import sys
from PIL import Image, ImageDraw
PAL = {
 'K':(26,18,22),
 'W':(252,250,244),'w':(216,220,230),'v':(156,162,188),'V':(96,98,132),
 'O':(255,186,80),'o':(238,112,30),'q':(176,62,32),'Q':(104,32,32),
 'M':(196,204,222),'m':(126,136,160),'n':(78,84,110),'N':(46,46,68),
 'S':(255,220,180),'s':(236,170,120),'z':(184,108,80),'Z':(112,58,56),
 'Y':(255,244,170),'y':(242,204,92),'h':(196,138,52),'H':(124,78,42),
 'P':(255,196,164),'A':(242,106,92),'a':(196,52,60),'c':(128,26,48),'C':(70,14,38),'L':(214,150,84),'l':(158,96,52),'r':(98,54,38),'X':(255,232,120),'E':(176,186,96),'e':(122,134,62),'f':(80,88,44),'F':(48,52,32),'T':(240,218,156),'t':(206,172,108),'u':(152,118,72),'U':(98,72,48),'j':(160,124,112),'G':(236,252,255),'g':(130,200,230),'B':(140,236,255),'b':(40,150,220),
}
def load(path):
    rows=[r.rstrip('\n') for r in open(path) if not r.startswith('#')]
    rows=[r for r in rows if r.strip()!='']
    w=max(len(r) for r in rows)
    im=Image.new('RGBA',(w,len(rows)),(0,0,0,0))
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c in PAL: im.putpixel((x,y),PAL[c]+(255,))
            elif c not in '. ': print('bad',repr(c),x,y)
    return im
if __name__=='__main__':
    im=load(sys.argv[1]); s=int(sys.argv[3]) if len(sys.argv)>3 else 10
    bg=Image.new('RGBA',im.size,(70,80,100,255)); bg.alpha_composite(im)
    big=bg.resize((im.width*s,im.height*s),Image.NEAREST)
    d=ImageDraw.Draw(big)
    for x in range(0,im.width,5): d.line([(x*s,0),(x*s,big.height)],fill=(90,100,120))
    for y in range(0,im.height,5): d.line([(0,y*s),(big.width,y*s)],fill=(90,100,120))
    big.save(sys.argv[2]); print(im.size)
