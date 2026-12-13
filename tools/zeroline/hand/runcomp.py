import sys; sys.path.insert(0,'/tmp/hd'); sys.path.insert(0,'/tmp/hd/legs')
import render
from strip import parse, img
from PIL import Image
DARK={'P':'a','A':'a','a':'c','c':'C','W':'v','w':'v','v':'V','M':'m','m':'n','n':'N','O':'o','o':'q','q':'Q'}
def rows_img(rows, dark=False):
    if dark: rows=[''.join(DARK.get(c,c) for c in r) for r in rows]
    return img(rows)
def load_rows(p):
    return [r.rstrip('\n') for r in open(p) if r.strip()]
body=load_rows('/tmp/hd/nai/body.txt'); arm=load_rows('/tmp/hd/nai/arm_pistol_f.txt')
upper=body[:27]; hips=body[27:31]
L=parse('/tmp/hd/legs/legs.txt')
def frame(near, far, bob=0, armrows=arm):
    o=Image.new('RGBA',(48,48),(0,0,0,0))
    f=L[far]; o.alpha_composite(rows_img(f['rows'],True),(14-f['ax'],29+bob))
    o.alpha_composite(rows_img(hips),(0,27+bob))
    n=L[near]; o.alpha_composite(rows_img(n['rows']),(19-n['ax'],29+bob))
    o.alpha_composite(rows_img(upper),(0,bob))
    o.alpha_composite(rows_img(armrows[:27]),(0,bob))
    return o
if __name__=='__main__':
    fr=[]
    for i in range(8):
        fr.append(frame('L%d'%i,'L%d'%((i+4)%8), bob=1 if i in (1,5) else (-1 if i in (3,7) else 0)))
    s=6; W=48
    strip=Image.new('RGBA',(W*8,48),(70,80,100,255))
    for i,f in enumerate(fr): strip.alpha_composite(f,(i*W,0))
    strip.resize((strip.width*s,strip.height*s),Image.NEAREST).save('/tmp/hd/run_strip.png')
    gif=[]
    for f in fr:
        b=Image.new('RGBA',(W,48),(70,80,100,255)); b.alpha_composite(f); gif.append(b.resize((W*4,192),Image.NEAREST).convert('P'))
    gif[0].save('/tmp/hd/run.gif',save_all=True,append_images=gif[1:],duration=66,loop=0)
