#!/usr/bin/env node
/* ひとふでライン — 盤の見た目の試作（A ソフトグロー・B 手描きインク・C フェルト）の比較撮影。local server on 8931; → /home/claude/research/hitofude-look/raw */
const path=require('path'),fs=require('fs');const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const out='/home/claude/research/hitofude-look/raw';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const ctx=await b.newContext({viewport:{width:390,height:440},deviceScaleFactor:2});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const shot=async(q,name)=>{await p.goto('http://localhost:8931/hitofude/tools/look.html?'+q);await p.waitForFunction(()=>window.ready,null,{timeout:20000});await p.screenshot({path:path.join(out,name+'.png')});};
for(const look of ['','a','b','c']){const L=look||'now';
 for(const [tn,tq] of [['light','paper=1&theme=leaf'],['night','theme=night']]) for(const [pn,pr] of [['half','.5'],['clear','1']]) await shot(`look=${look}&${tq}&stage=8-20&prog=${pr}`,`${L}-${tn}-${pn}`);
 for(const v of ['warp','gate','str','hid']) await shot(`look=${look}&theme=night&var=${v}&s=4&prog=.4`,`${L}-var-${v}`);
 await shot(`look=${look}&paper=1&theme=leaf&stage=19-12&prog=.6`,`${L}-light-col`); await shot(`look=${look}&theme=night&stage=19-12&prog=.6`,`${L}-night-col`);
}
console.log('errors',errs);await b.close();})();
