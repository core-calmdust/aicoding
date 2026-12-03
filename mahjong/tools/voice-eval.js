// 雀華：タッチ台詞の書き分けの自動評価（2026-12-04）。姉妹ごとに、台詞を1つずつ「残りの台詞から作った各キャラの文字の並びの癖」と比べて誰の台詞か当てる。
// 使い方：node mahjong/tools/voice-eval.js [姉妹…]（V=1 で姉妹内の同じ台詞、V=<id> で外れた台詞を表示）。合格ライン：姉妹平均80%以上・全員65%以上・同じ台詞0
// distinctiveness eval: leave-one-out nearest-centroid on char 1-3grams (tf-idf) within each family
const fs=require('fs');const fams=process.argv.slice(2).length?process.argv.slice(2):fs.readdirSync(require('path').join(__dirname,'..','touch')).map(f=>f.replace('.js',''));
const W={f:10,k:6,c:10,h:8,t:6,l:6,n:12,b:12,d:12,m:10};
const norm=s=>s.replace(/[　\s]/g,'');const dn=s=>s.replace(/[　\s。、！？!?…〜ー・「」『』（）()♡☆♪,.]/g,'');
let all={};
for(const fam of fams){const D={};global.MJTouch={add:(id,n,o)=>{D[id]={note:n,L:o}},more:(id,k,v)=>{D[id].L[k]=v}};
 require(require('path').join(__dirname,'..','touch',fam+'.js')); all[fam]=D;}
const grams=s=>{s=norm(s);const g={};for(let n=1;n<=3;n++)for(let i=0;i+n<=s.length;i++){const k=s.substr(i,n);g[k]=(g[k]||0)+1}return g};
let rep=[];
for(const fam in all){const D=all[fam];const ids=Object.keys(D);
 const lines=[];for(const id of ids)for(const k in D[id].L)for(const l of D[id].L[k].split('|'))lines.push({id,k,l,g:grams(l)});
 const df={};for(const x of lines)for(const t in x.g)df[t]=(df[t]||0)+1;const N=lines.length;
 const vec=g=>{const v={};let s=0;for(const t in g){const w=(1+Math.log(g[t]))*Math.log(N/df[t]);v[t]=w;s+=w*w}s=Math.sqrt(s)||1;for(const t in v)v[t]/=s;return v};
 for(const x of lines)x.v=vec(x.g);
 const sum={};for(const id of ids)sum[id]={};
 for(const x of lines)for(const t in x.v)sum[x.id][t]=(sum[x.id][t]||0)+x.v[t];
 // exact dup lines
 const seen={};let dups=0;for(const x of lines){const n=dn(x.l);if(n.length>=4){if(seen[n]&&seen[n]!==x.id){dups++;if(process.env.V)console.log('DUP',seen[n],x.id,x.l)}seen[n]=seen[n]||x.id}}
 const acc={};for(const id of ids)acc[id]=[0,0];
 for(const x of lines){let best=null,bs=-1;for(const id of ids){const c=sum[id];let dot=0,nn=0;const self=id===x.id;
   // centroid minus self
   for(const t in c){const w=c[t]-(self?(x.v[t]||0):0);nn+=w*w}nn=Math.sqrt(nn)||1;
   for(const t in x.v){const w=(c[t]||0)-(self?x.v[t]:0);dot+=w*x.v[t]}const s=dot/nn;if(s>bs){bs=s;best=id}}
  acc[x.id][1]++;if(best===x.id)acc[x.id][0]++;else if(process.env.V==x.id)console.log('MISS',x.k,best,x.l)}
 const per=ids.map(id=>[id,acc[id][0]/acc[id][1]]);const mean=per.reduce((a,b)=>a+b[1],0)/per.length;
 rep.push({fam,mean,min:Math.min(...per.map(p=>p[1])),dups,per});
}
for(const r of rep){console.log(`${r.fam.padEnd(9)} mean ${(r.mean*100).toFixed(0)}% min ${(r.min*100).toFixed(0)}% dupLines ${r.dups}`);console.log('   '+r.per.sort((a,b)=>a[1]-b[1]).map(p=>p[0]+':'+(p[1]*100).toFixed(0)).join(' '))}
