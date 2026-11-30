# 立体四目並べ — the top page icon (images/icons/cube4.svg): python3 cube4/tools/icon_svg.py
def iso(x,y,z): return (48+(x-y)*10.4, 58+(x+y)*5.2-z)
o=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">',
'  <!-- 立体四目並べ (the game of the 16 posts, 2026-11-30): a plywood base seen from a corner, 16 posts, black and white beads\n       stacked on them and golden beads of a won line; on the game\'s deep violet -->',
'  <defs><clipPath id="c4-c"><rect width="96" height="96" rx="20"/></clipPath><radialGradient id="c4-bg" cx=".42" cy=".35" r=".9"><stop offset="0" stop-color="#8a45b8"/><stop offset=".55" stop-color="#6a2c91"/><stop offset="1" stop-color="#3e1660"/></radialGradient><radialGradient id="c4-k" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#5a5450"/><stop offset="1" stop-color="#121010"/></radialGradient><radialGradient id="c4-w" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e2cfa8"/></radialGradient><radialGradient id="c4-g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#f0a800"/></radialGradient></defs>',
'  <g clip-path="url(#c4-c)"><rect width="96" height="96" fill="url(#c4-bg)"/>']
a,b,c,d=iso(-.55,-.55,0),iso(3.55,-.55,0),iso(3.55,3.55,0),iso(-.55,3.55,0); t=5
o.append(f'  <path d="M{d[0]:.1f} {d[1]:.1f}L{c[0]:.1f} {c[1]:.1f}L{b[0]:.1f} {b[1]:.1f}L{b[0]:.1f} {b[1]+t:.1f}L{c[0]:.1f} {c[1]+t:.1f}L{d[0]:.1f} {d[1]+t:.1f}Z" fill="#a8743e"/>')
o.append(f'  <path d="M{a[0]:.1f} {a[1]:.1f}L{b[0]:.1f} {b[1]:.1f}L{c[0]:.1f} {c[1]:.1f}L{d[0]:.1f} {d[1]:.1f}Z" fill="#d9ae74" stroke="#f0d2a0" stroke-width=".8"/>')
S={(0,0):[1,2],(1,0):[2],(2,0):[1,2,1],(3,0):[2,1],(0,1):[2,1],(1,1):[3],(2,1):[2,1,2],(3,1):[1],(0,2):[1],(1,2):[2,3],(2,2):[1,2,3],(3,2):[],(0,3):[2],(1,3):[],(2,3):[1],(3,3):[2,1,2,3]}
for (x,y) in sorted(S,key=lambda p:(p[0]+p[1],p[0])):
    p0=iso(x,y,0); p1=iso(x,y,34)
    o.append(f'  <line x1="{p0[0]:.1f}" y1="{p0[1]:.1f}" x2="{p1[0]:.1f}" y2="{p1[1]:.1f}" stroke="#f3dcae" stroke-width="1.6" stroke-linecap="round"/>')
    for k,cl in enumerate(S[(x,y)]):
        q=iso(x,y,4+k*7.6); f={1:'url(#c4-k)',2:'url(#c4-w)',3:'url(#c4-g)'}[cl]; st={1:'#000',2:'#b89a6a',3:'#c88000'}[cl]
        o.append(f'  <ellipse cx="{q[0]:.1f}" cy="{q[1]:.1f}" rx="5" ry="4.2" fill="{f}" stroke="{st}" stroke-width=".6"/>')
o.append('  </g>\n</svg>\n')
import os; open(os.path.join(os.path.dirname(__file__), '..', '..', 'images', 'icons', 'cube4.svg'), 'w').write('\n'.join(o))
