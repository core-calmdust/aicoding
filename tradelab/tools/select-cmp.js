// paired comparison of select-exp.js results: node tradelab/tools/select-cmp.js <base> <variant>…  (mean difference ± standard error, * = beyond 2 SE; MF=<market> filters)
const fs=require('fs'); const [,, A, ...Bs]=process.argv; const L=n=>JSON.parse(fs.readFileSync(require('path').join(process.env.TL_OUT||require('os').tmpdir(),'tl_exp_'+n+'.json'))).rows;
const MF=process.env.MF; const a=L(A).filter(r=>!MF||r.m===MF); const key=r=>r.m+r.s+r.back+r.seed; const ma=new Map(a.map(r=>[key(r),r]));
for(const B of Bs){ const b=L(B).filter(r=>!MF||r.m===MF); const line=[B.padEnd(9)];
 for(const k of (process.env.KS||'t1,t5,ens,net,c1,c5,ce,cn').split(',')){ const d=[]; for(const r of b){const x=ma.get(key(r)); if(x) d.push(r[k]-x[k]);}
  const m=d.reduce((s,x)=>s+x,0)/d.length, sd=Math.sqrt(d.reduce((s,x)=>s+(x-m)**2,0)/(d.length-1)), se=sd/Math.sqrt(d.length);
  line.push(k+' '+(m>=0?'+':'')+m.toFixed(3)+'±'+se.toFixed(3)+(Math.abs(m)>2*se?'*':' ')); }
 console.log(line.join('  ')); }
