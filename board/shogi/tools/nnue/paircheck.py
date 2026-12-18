#!/usr/bin/env python3
"""paircheck (2026-12-18): does the engine evaluate a form-pair net (NUEP / NUEX: gtrain.py --form pair, any --bucket / --head / --threat)
as the trainer does? For the first n positions of a PSV file (kptool gen's: no position in check), the trainer's float output
(from <net>.ckpt) x 600 beside the engine's integer evaluation (kptool evalpos), and the bucket of both (kptool bucket).

    python3 paircheck.py net.bin data.psv [n] [kptool]      (kptool: default build-kp.sh's build in /tmp/paircheck)

Passes when every bucket agrees and the evaluations differ by quantization only (a few points)."""
import os, subprocess, sys
import numpy as np, torch
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gtrain

net_path, data = sys.argv[1], sys.argv[2]; n = int(sys.argv[3]) if len(sys.argv) > 3 else 3000
hd = np.fromfile(net_path, '<i4', 12)
if hd[0] not in (0x5045554E, 0x5845554E): sys.exit('not a NUEP / NUEX net')
kings, dense, tmode, T = (bool(hd[8]), bool(hd[9]), int(hd[10]), int(hd[11])) if hd[0] == 0x5845554E else (False, False, 0, 0)
H, N1, N2, OB = int(hd[1]), int(hd[4]), int(hd[5]), int(hd[7])
tool = sys.argv[4] if len(sys.argv) > 4 else subprocess.run(['bash', os.path.join(gtrain.HERE, 'build-kp.sh'), '/tmp/paircheck', net_path], capture_output=True, text=True, check=True).stdout.split()[-1]
gtrain.BMODE, gtrain.TMODE = int(kings), tmode
net = gtrain.PairNet(H, OB, N1, N2, dense, kings, tmode, T); net.load_state_dict(torch.load(net_path + '.ckpt', map_location='cpu')['net'])
c = gtrain.Data([data], n, 1, limit=n).get(); bk = c[5]; L = lambda a: torch.from_numpy(a.astype(np.int64))
with torch.no_grad(): o = net(L(c[0]), L(c[1]), L(bk), 'gather', *[L(x) for x in c[6:]]).numpy() * 600
run = lambda cmd: np.array(subprocess.run([tool, cmd, net_path, data, str(n)], capture_output=True, text=True, check=True).stdout.split(), float)
e, b = run('evalpos'), run('bucket').astype(int)
m = min(len(e), len(o)); d = np.abs(e[:m] - o[:m])
print(f'{m} positions; buckets used {sorted(set(b[:m].tolist()))}; bucket mismatches {(b[:m] != bk[:m]).sum()}')
print(f'evaluation: spread {o[:m].std():.1f}; |engine - trainer| mean {d.mean():.2f} max {d.max():.2f}; correlation {np.corrcoef(e[:m], o[:m])[0, 1]:.6f}')
