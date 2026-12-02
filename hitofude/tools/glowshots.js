#!/usr/bin/env node
/* ひとふでライン — 試作 g1・g2（今の見た目＋ソフトグロー）の比較撮影。local server on 8931; → /home/claude/research/hitofude-look/raw-glow */
const path=require('path'),fs=require('fs');const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const out='/home/claude/research/hitofude-look/raw-glow';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const ctx=await b.newContext({viewport:{width:390,height:440},deviceScaleFactor:2});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const shot=async(q,name)=>{await p.goto('http://localhost:8931/hitofude/tools/look.html?'+q);await p.waitForFunction(()=>window.ready,null,{timeout:20000});await p.screenshot({path:path.join(out,name+'.png')});};
for(const look of ['','g1','g2']){const L=look||'now';
 await shot(`look=${look}&theme=night&stage=8-20&prog=.5`,`${L}-night-half`);
 await shot(`look=${look}&theme=night&stage=8-20&prog=1`,`${L}-night-clear`);
 await shot(`look=${look}&paper=1&theme=leaf&stage=8-20&prog=.5`,`${L}-light-half`);
 await shot(`look=${look}&paper=1&theme=leaf&stage=8-20&prog=1`,`${L}-light-clear`);
 await shot(`look=${look}&theme=night&stage=19-12&prog=.6`,`${L}-night-col`);
 await shot(`look=${look}&theme=night&var=warp&s=4&prog=.4`,`${L}-var-warp`);
 await shot(`look=${look}&theme=night&var=gate&s=4&prog=.4`,`${L}-var-gate`);
}
console.log('errors',errs);await b.close();})();
