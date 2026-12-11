// Audit of the opening book with another program as the judge (Egaroucid for Console: its own large book where it has the
// position, else its search). The judge is only run here, on the developer's machine; nothing of it goes into the site.
// Guide: BOOK.md「定石の採点（book-audit.js）」.
//   EGAROUCID_DIR=~/Egaroucid/bin node tools/book-audit.js [book.bin] [level 16] [--games 3000] [--margin 0.8] [--threads 2] [--list 3]
//     [--early 0.8,12]: that margin before that ply, --margin from it on (a wider choice early only)
//     [--cache file.json]: the judge's values are kept there and only new positions are judged — the same book and level only
// Plays `games` games inside the book as the AI does (a random move within `margin` discs of the best, both sides), has the
// judge value every listed move of every position on the way and the positions where the book ends, and prints: the mean
// loss of a pick by side and ply, the loss per game by side, and the judge's value for black where the book ends.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const RV=path.join(__dirname,'..'), E=require(path.join(RV,'engine.js'));
const ARGS=process.argv.slice(2), POSA=ARGS.filter((a,i)=>!a.startsWith('--')&&!(i>0&&ARGS[i-1].startsWith('--')));
const opt=(k,d)=>{ const i=ARGS.indexOf('--'+k); return i>=0?+ARGS[i+1]:d; };
const GAMES=opt('games',3000), MARGIN=opt('margin',0.8), THREADS=opt('threads',2);
const sopt=k=>{ const i=ARGS.indexOf('--'+k); return i>=0?ARGS[i+1]:null; };
const EARLY=sopt('early')?sopt('early').split(',').map(Number):null, CACHE=sopt('cache'), marginAt=ply=>EARLY&&ply<EARLY[1]?EARLY[0]:MARGIN;
const EGA=process.env.EGAROUCID_DIR; if(!EGA){ console.error('set EGAROUCID_DIR to the folder of Egaroucid_for_Console (with its resources/)'); process.exit(1); }
const EXE=fs.existsSync(path.join(EGA,'Egaroucid_for_Console.out'))?'./Egaroucid_for_Console.out':'./Egaroucid_for_Console.exe';
E.setBook(new Uint8Array(fs.readFileSync(path.resolve(POSA[0]||path.join(RV,'book.bin')))));
let s0=12345; const rnd=()=>{ s0^=s0<<13; s0>>>=0; s0^=s0>>17; s0^=s0<<5; s0>>>=0; return s0/4294967296; };
const str=p=>{ let s=''; for(let q=0;q<64;q++){ const lo=q<32, b=1<<(q&31); s+=((lo?p[0]:p[1])&b)?'X':((lo?p[2]:p[3])&b)?'O':'-'; } return s+' X'; };
const nodes=new Map(), exits=new Map(), games=[];
for(let g=0;g<GAMES;g++){ let p=[0x10000000,0x8,0x08000000,0x10], ply=0; const line=[];
  for(;;){ const bk=E.bookLookup(p[0],p[1],p[2],p[3]); const legal=E.legalList(p[0],p[1],p[2],p[3]);
    if(!bk||!bk.length||!legal.length){ exits.set(str(p),ply); line.exit=str(p); line.exitPly=ply; break; }
    const top=bk[0].score, c=bk.filter(x=>x.score>=top-marginAt(ply)&&legal.includes(x.move)); const k=str(p);
    if(!nodes.has(k)) nodes.set(k,{ply,p:p.slice(),list:bk.filter(x=>legal.includes(x.move)),cand:c.map(x=>x.move)});
    const pick=c[Math.floor(rnd()*c.length)]; line.push([k,pick.move]); const ch=E.childOf(p[0],p[1],p[2],p[3],pick.move); p=[ch[0],ch[1],ch[2],ch[3]]; ply++; }
  games.push(line); }
console.error('book nodes visited',nodes.size,'exits',exits.size);
// judge every listed child of every visited node + exits
const q=new Map(); const add=s=>{ if(!q.has(s)) q.set(s,null); };
for(const [k,n] of nodes) for(const x of n.list){ const ch=E.childOf(n.p[0],n.p[1],n.p[2],n.p[3],x.move); x.cs=str([ch[0],ch[1],ch[2],ch[3]]); add(x.cs); }
for(const k of exits.keys()) add(k);
const TMP=path.join(require('os').tmpdir(),'rv-book-audit-'+process.pid+'.txt');
const cache=CACHE&&fs.existsSync(CACHE)?JSON.parse(fs.readFileSync(CACHE,'utf8')):{};
const src=new Map(); let nb=0;
for(const k of q.keys()) if(cache[k]){ q.set(k,cache[k][0]); src.set(k,!!cache[k][1]); }
const keys=[...q.keys()].filter(k=>!cache[k]);
console.error('positions to judge',keys.length,'(from the cache: '+(q.size-keys.length)+')');
for(let i=0;i<keys.length;i+=2000){ const part=keys.slice(i,i+2000); fs.writeFileSync(TMP,part.join('\n')+'\n');   // (in parts: the cache is saved after each)
  const out=cp.execFileSync(EXE,['-solve',TMP,'-l',String(POSA[1]||16),'-t',String(THREADS)],{cwd:EGA,maxBuffer:1<<28}).toString(); fs.unlinkSync(TMP);
  const rows=out.split('\n').filter(l=>l.startsWith('|')&&!l.includes('Level')).map(l=>l.split('|').map(c=>c.trim()));
  if(rows.length!==part.length) throw new Error('rows '+rows.length+' keys '+part.length);
  rows.forEach((r,j)=>{ q.set(part[j],+r[4]); src.set(part[j],r[1]==='Book'); cache[part[j]]=[+r[4],r[1]==='Book'?1:0]; });
  if(CACHE) fs.writeFileSync(CACHE,JSON.stringify(cache)); console.error('judged',Math.min(keys.length,i+2000),'/',keys.length); }
for(const k of q.keys()) if(src.get(k)) nb++;
console.log('judged',q.size,'by Egaroucid book:',nb,'by search:',q.size-nb);
// per node: loss of each candidate against the best listed move (judge)
const B={}; for(const [k,n] of nodes){ if(n.list.length<1) continue; const jv=m=>-q.get(n.list.find(x=>x.move===m).cs); const best=Math.max(...n.list.map(x=>jv(x.move)));
  const side=n.ply%2?'white':'black', bk=n.ply<10?'ply 0-9':n.ply<18?'ply 10-17':'ply 18+'; const key=side+' '+bk; const b=B[key]||(B[key]={n:0,loss:0,worst:0,big:0});
  const ls=n.cand.map(m=>best-jv(m)); b.n++; b.loss+=ls.reduce((a,c)=>a+c,0)/ls.length; b.worst+=Math.max(...ls); b.big+=Math.max(...ls)>=3; n.loss=new Map(n.cand.map((m,i)=>[m,ls[i]])); }
console.log('side/ply        nodes  mean loss of a pick   mean worst pick   nodes with a pick losing >=3');
for(const k of Object.keys(B).sort()){ const b=B[k]; console.log(k.padEnd(16),String(b.n).padStart(5),(b.loss/b.n).toFixed(2).padStart(12),(b.worst/b.n).toFixed(2).padStart(18),(100*b.big/b.n).toFixed(1).padStart(14)+'%'); }
// --list 3: every visited node where a pick loses at least that many discs by the judge (the position, then each listed move: ours / the judge's value, B = from its book)
if(ARGS.includes('--list')){ const TH=opt('list',3), sq=m=>'abcdefgh'[m&7]+((m>>3)+1); for(const [k,n] of nodes){ if(!n.loss||Math.max(...n.loss.values())<TH) continue;
  console.log(`ply ${n.ply} ${k}  `+n.list.map(x=>`${sq(x.move)}${n.cand.includes(x.move)?'*':''} ${x.score.toFixed(2)}/${(-q.get(x.cs)).toFixed(0)}${src.get(x.cs)?'B':''}`).join('  ')); } }
// per game: total loss by side, exit value for black
let lb=0,lw=0,ev=0,ep=0,s2=0; const dist=new Set(), d20=new Set(); for(const g of games){ let gl=0; dist.add(g.map(x=>x[1]).join(',')); if(g.length>20) d20.add(g[20][0]); g.forEach(([k,m],i)=>{ const l=nodes.get(k).loss.get(m)||0; gl+=l; if(i%2) lw+=l; else lb+=l; }); s2+=gl*gl; const v=q.get(g.exit); ev+=g.exitPly%2?-v:v; ep+=g.exitPly; }
// --top 10: the nodes that cost the most over these games (visits x the loss of the move picked there), with every listed move: ours / the judge's
if(ARGS.includes('--top')){ const sq=m=>'abcdefgh'[m&7]+((m>>3)+1), T=new Map(); for(const g of games) for(const [k,m] of g){ const l=nodes.get(k).loss.get(m)||0; const t=T.get(k)||{v:0,l:0}; t.v++; t.l+=l; T.set(k,t); }
  for(const [k,t] of [...T].sort((a,b)=>b[1].l-a[1].l).slice(0,opt('top',10))){ const n=nodes.get(k); console.log(`ply ${n.ply} ${n.ply%2?'white':'black'} visits ${t.v} loss ${(t.l/games.length).toFixed(2)}/game  ${k}\n    `+n.list.map(x=>`${sq(x.move)}${n.cand.includes(x.move)?'*':''} ${x.score.toFixed(2)}/${(-q.get(x.cs)).toFixed(0)}${src.get(x.cs)?'B':''}`).join('  ')); } }
// --bias: by ply, the book's value of a node (its best move, for the side to move) minus the judge's (the best child by the judge), over the games' visits
if(ARGS.includes('--bias')){  const B=new Map(); for(const g of games) for(const [k] of g){ const n=nodes.get(k); if(!n.list.length) continue; const o=Math.max(...n.list.map(x=>x.score)), j=Math.max(...n.list.map(x=>-q.get(x.cs))); const b=B.get(n.ply)||{n:0,o:0,j:0,q:0,c:0}; b.n++; b.o+=o; b.j+=j; { const sg=n.ply%2?-1:1, c=E.bookShown(o,60-n.ply,n.ply%2?2:1)-j; b.q+=(o-j)*(o-j); b.c+=c*c; } B.set(n.ply,b); }
  console.log('ply side visits  book(for black)  judge(for black)  book-judge  rms  rms after the display correction'); for(const [p,b] of [...B].sort((x,y)=>x[0]-y[0])){ const sg=p%2?-1:1; console.log(`${String(p).padStart(3)} ${p%2?'W':'B'} ${String(b.n).padStart(6)}  ${(sg*b.o/b.n).toFixed(2).padStart(7)}  ${(sg*b.j/b.n).toFixed(2).padStart(7)}  ${(sg*(b.o-b.j)/b.n).toFixed(2).padStart(7)}  ${Math.sqrt(b.q/b.n).toFixed(2)}  ${Math.sqrt(b.c/b.n).toFixed(2)}`); } }
if(sopt('dump')){ const o=[]; for(const [k,n] of nodes){ if(!n.list.length) continue; const sg=n.ply%2?-1:1; const bo=Math.max(...n.list.map(x=>x.score)); o.push([n.ply,sg*bo,sg*Math.max(...n.list.map(x=>-q.get(x.cs))),sg*E.bookShown(bo,60-n.ply,n.ply%2?2:1)]); } fs.writeFileSync(sopt('dump'),JSON.stringify(o)); }
// --bias-search MS: the same, for the engine's own search without the book (MS a position, up to --per positions a ply)
if(ARGS.includes('--bias-search')){ const MS=opt('bias-search',700), PER=opt('per',24); const zlib=require('zlib'); const wf=path.join(RV,'weights.bin');
  { const b=new Uint8Array(zlib.gunzipSync(fs.readFileSync(wf+'.gz'))); E.setWeights(new Int16Array(b.buffer,0,b.length>>1),30); }
  const by=new Map(); for(const [k,n] of nodes){ if(!n.list.length) continue; const a=by.get(n.ply)||[]; if(a.length<PER){ a.push(n); by.set(n.ply,a); } }
  console.log('ply side positions  search(for black)  judge(for black)  search-judge  sd'); for(const [p,a] of [...by].sort((x,y)=>x[0]-y[0])){ let so=0,sj=0,sq=0; for(const n of a){ const cells=[]; for(let i=0;i<64;i++){ const lo=i<32,b=1<<(i&31); cells.push(((lo?n.p[0]:n.p[1])&b)?1:((lo?n.p[2]:n.p[3])&b)?2:0); }
      const r=E.analyze(cells,1,{noBook:true,time:MS,exact:0}); const o=Math.max(...r.map(x=>x.score)), j=Math.max(...n.list.map(x=>-q.get(x.cs))); const sg=p%2?-1:1; so+=sg*o; sj+=sg*j; sq+=(o-j)*(o-j); }
    const m=a.length; console.log(`${String(p).padStart(3)} ${p%2?'W':'B'} ${String(m).padStart(4)}  ${(so/m).toFixed(2).padStart(7)}  ${(sj/m).toFixed(2).padStart(7)}  ${((so-sj)/m).toFixed(2).padStart(7)}  ${Math.sqrt(sq/m).toFixed(2)}`); } }
{ const n=games.length, m=(lb+lw)/n; console.log(`both sides ${m.toFixed(2)} discs a game ± ${(1.96*Math.sqrt(Math.max(0,s2/n-m*m)/n)).toFixed(2)} (95%); different games ${dist.size}, different positions at ply 20: ${d20.size}`); }
console.log(`per game (${games.length} book games): black loses ${(lb/games.length).toFixed(2)} discs in the book, white ${(lw/games.length).toFixed(2)}; exit at ply ${(ep/games.length).toFixed(1)}, judge value at the exit for black ${(ev/games.length).toFixed(2)}`);
