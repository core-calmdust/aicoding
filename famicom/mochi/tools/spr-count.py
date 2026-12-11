import json
S = json.load(open('/tmp/spr.json'))
def cells(rows):
    h=len(rows); w=len(rows[0]); out=[]
    for cx in range(0,w,8):
        for cy in range(0,h,16):
            c=tuple(''.join((rows[y][x] if y<h and x<w else '.') for x in range(cx,cx+8)) for y in range(cy,cy+16))
            if any(ch!='.' for r in c for ch in r): out.append(c)
    return out
groups = {
 'py':[k for k in S if k.startswith('py_')],
 'tg':[k for k in S if k.startswith('tg_')],
 'small':[k for k in S if k.split('_')[0].rstrip('01') in ('wisp','tanuki','kasa','crow')],
 'oni':['oni0','oni_s0','oni_s1','oni_b0','oni_b1'],
 'misc':['daruma0','daruma_side','daruma_back','onibi0','onibi1','stars','moon','kaki','momo','taiyaki','sakura','carrot','fan','fan_ico'],
 'mallet':['usu','usu_mochi','usu_mochi_flat','kine'],
}
for g,names in groups.items():
    allc=[]; 
    for n in names: allc+=cells(S[n])
    uniq=set()
    for c in allc:
        f=tuple(r[::-1] for r in c)
        if c in uniq or f in uniq: continue
        uniq.add(c)
    print(g,len(names),'cells',len(allc),'unique',len(uniq))
