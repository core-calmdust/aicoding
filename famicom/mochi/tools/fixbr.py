# turn out-of-range branches (from ca65's "Range error" lines) into an inverted branch over a jmp
import re, subprocess, sys, os
INV = {'beq': 'bne', 'bne': 'beq', 'bcc': 'bcs', 'bcs': 'bcc', 'bmi': 'bpl', 'bpl': 'bmi', 'bvc': 'bvs', 'bvs': 'bvc'}
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
for it in range(20):
    out = subprocess.run(['sh', 'build.sh'], capture_output=True, text=True)
    errs = re.findall(r'(src/[\w/.]+)\((\d+)\): Error: Range error', out.stdout + out.stderr)
    if not errs: print('ok'); break
    byfile = {}
    for f, l in errs: byfile.setdefault(f, set()).add(int(l))
    n = 0
    for f, lines in byfile.items():
        L = open(f).read().split('\n')
        for ln in sorted(lines, reverse=True):
            s = L[ln - 1]; m = re.match(r'^(\s*)(b(eq|ne|cc|cs|mi|pl|vc|vs))\s+(\S+)(.*)$', s)
            if not m: print('cannot fix', f, ln, s); continue
            ind, op, _, tgt, rest = m.groups()
            lab = '@far%d' % (ln * 10 + it)
            L[ln - 1:ln] = ['%s%s %s' % (ind, INV[op], lab), '%sjmp %s%s' % (ind, tgt, rest), lab + ':']
            n += 1
        open(f, 'w').write('\n'.join(L))
    print('fixed', n)
