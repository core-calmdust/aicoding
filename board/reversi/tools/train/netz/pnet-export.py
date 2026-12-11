#!/usr/bin/env python3
# pnet.py's network (out.pt) -> the blob of engine.c's test build (-DPNET; tools/pn-load.js, tools/edax-anchor.js --pnet):
#   python3 pnet-export.py out.pt out.bin [--bits 8|16] [--qa N] [--noext] [--mpc A,B,C] [--gz]
# --gz: gzip the blob (reversi/weights.bin.gz is this file: weights version 6)
# int32[16] 'PNET', D, H, NB, QA, rows, bytes per value, EG (copies of the table, one per band of phases), 1 = no extras, float32 A, B, C (Multi-ProbCut's sigma), 0…; the rows × D values (float × QA, rounded; 8 bits: clipped to
# ±127, QA 96 by default; 16 bits: QA 512); float32 L1 [NB][D][H], b1, L2, b2, SK, bs, bias[60].
import sys, numpy as np, torch
A=sys.argv[1:]
def opt(k,d): return type(d)(A[A.index('--'+k)+1]) if '--'+k in A else d
BITS=opt('bits',8); QA=opt('qa',96 if BITS==8 else 512)
st=torch.load(A[0],map_location='cpu'); g=lambda k: st[k].numpy()
emb=g('emb.weight'); PS,D=emb.shape; NB,H=g('l2.weight').shape; EG=PS//403718   # rows = EG copies of the table (pnet.py --eg)
q=np.round(emb*QA); lim=127 if BITS==8 else 32767
print('D %d H %d, %d-bit rows, QA %d: %.4f%% of the values clipped'%(D,H,BITS,QA,100*(np.abs(q)>lim).mean()))
q=np.clip(q,-lim,lim).astype(np.int8 if BITS==8 else np.int16).tobytes(); q+=b'\0'*(-len(q)%4)
NOEXT=int('--noext' in A)   # the network was trained with pnet.py --noext
MPC=[float(v) for v in opt('mpc','0,0,0').split(',')]   # Multi-ProbCut's sigma for this network (tools/pn-mpc.js): engine.js takes it from the blob
hdr=np.array([0x504E4554,D,H,NB,QA,PS,BITS//8,EG,NOEXT]+[0]*7,dtype=np.int32); hdr[9:12]=np.array(MPC,dtype=np.float32).view(np.int32)
fl=np.concatenate([g('l1.weight').reshape(NB,H,D).transpose(0,2,1).ravel(),g('l1.bias'),g('l2.weight').ravel(),g('l2.bias'),g('sk.weight').ravel(),g('sk.bias'),g('bias')]).astype(np.float32)
blob=hdr.tobytes()+q+fl.tobytes()
if '--gz' in A:
    import gzip; blob=gzip.compress(blob,9,mtime=0)
open(A[1],'wb').write(blob); print(A[1],'%.1f MB'%(len(blob)/1e6))
