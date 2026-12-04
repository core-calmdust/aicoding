// print stage candidates as text: node nobiru/tools/show.js file [n]
const J = require(process.argv[2]); const n = +process.argv[3] || 4;
J.slice(0, n).forEach(j => { console.log(`${j.w}x${j.h} q=${j.q}`, JSON.stringify(j.m)); for (let y = 0; y < j.h; y++) console.log('  ' + [...j.g.slice(y * j.w, y * j.w + j.w)].map((c, x) => y * j.w + x === j.s ? 'S' : c).join(' ')); });
