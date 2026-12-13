import sys; sys.path.insert(0,'/tmp/hd')
import render
from PIL import Image
def parse(p):
    out={}; cur=None
    for line in open(p):
        line=line.rstrip('\n')
        if line.startswith('='):
            n,ax,ay=line[1:].split(); cur=n; out[n]={'ax':int(ax),'ay':int(ay),'rows':[]}
        elif cur and line.strip(): out[cur]['rows'].append(line)
    return out
def img(rows):
    w=max(len(r) for r in rows); im=Image.new('RGBA',(w,len(rows)),(0,0,0,0))
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c in render.PAL: im.putpixel((x,y),render.PAL[c]+(255,))
    return im
if __name__=='__main__':
    L=parse(sys.argv[1]); s=8
    o=Image.new('RGBA',(24*len(L),22),(70,80,100,255))
    for i,(n,d) in enumerate(L.items()):
        im=img(d['rows']); o.alpha_composite(im,(i*24+10-d['ax'],2))
    o.resize((o.width*s,o.height*s),Image.NEAREST).save(sys.argv[2])
