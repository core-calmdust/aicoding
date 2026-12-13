import sys
def load(p):
    rows=[r.rstrip('\n') for r in open(p)]
    rows=[r for r in rows if r.strip()]
    w=max(len(r) for r in rows)
    return [list(r.ljust(w,'.')) for r in rows]
def save(g,p): open(p,'w').write('\n'.join(''.join(r) for r in g)+'\n')
def put(g,x,y,s):
    while y>=len(g): g.append(['.']*len(g[0]))
    for i,c in enumerate(s):
        if c==' ': continue
        while x+i>=len(g[y]):
            for r in g: r.append('.')
        g[y][x+i]=c
