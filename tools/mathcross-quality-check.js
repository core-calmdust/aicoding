/* さんすうクロス — puzzle quality check (2026-12-02, claude/mathcross-puzzle-quality.md)
   node tools/mathcross-quality-check.js [--stages FILE] [--daily FILE] [--before STAGES_FILE] [--out DIR] [--from YYYY-MM-DD] [--fast]
   · every puzzle: the strict uniqueness audit (same as tools/mathcross-audit.js; --fast skips it) and the quality metrics
   · every chapter: neighbour rule (no two in a row sharing 2+ of shape / operators / techniques), similarity caps,
     "too basic" only in the first 3 stages and never two in a row, a rising difficulty curve with "think a bit" bumps
   · daily: per level, day after day (from --from, default 2026-12-03; earlier days are published and kept): neighbour rule, not basic
   · with --out: report.md (tables), chapters.csv, curve.png, similarity.png, and with --before also
     thumbs-first-before.png / thumbs-first-after.png (chapter 1 as small boards) and compare-first.png
   · (2026-12-02) stages 26-100 of every chapter (puzzle/mathcross/stages/<id>.json): neighbour rule, no basic puzzles, similarity within
     any 25 in a row; and the 変わり種 files: the rule's audit (variants.js), neighbour rule, scores. With --vout DIR: variants.md,
     a sheet of boards per variant (variant-<id>.png) and the counts.
   Exit 1 if anything fails. */
const fs = require('fs'), path = require('path');
const E = require('../puzzle/mathcross/engine.js'), PL = require('../puzzle/mathcross/pools.js'), Q = require('./mathcross-qlib.js'), V = require('../puzzle/mathcross/variants.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.join(__dirname, '..');
const STAGES = arg('--stages', path.join(ROOT, 'puzzle/mathcross/stages.json')), DAILY = arg('--daily', path.join(ROOT, 'puzzle/mathcross/daily.json'));
const VOUT = arg('--vout', null), BEFORE = arg('--before', null), OUT = arg('--out', null), FROMD = arg('--from', '2026-12-03'), FAST = process.argv.includes('--fast');
const load = f => JSON.parse(fs.readFileSync(f, 'utf8'));

function chapters(file, unique) {
  const J = load(file);
  return J.chapters.map((ch, c) => { const ms = ch.map(x => Q.metrics(E.decode(x), { unique })); return { id: PL.CHAPTERS[c].id, ms, r: Q.sequenceReport(ms) }; });
}
let fail = 0;
const now = chapters(STAGES, !FAST), before = BEFORE ? chapters(BEFORE, false) : null;
const line = (x) => `| ${x.id} | ${x.r.nbMean} | ${x.r.nbMax} | ${x.r.sameRuns} | ${x.r.pairMax} | ${x.r.basic} | ${x.r.basicRun} | ${x.r.techKinds} | ${x.r.techMean} | ${x.r.shapes} | ${x.r.opKeys} | ${x.r.rho} | ${x.r.bumps.length} | ${x.r.funMean} | ${x.r.viol.length} |`;
const HEAD = '| 章 | 隣の類似度 平均 | 隣の類似度 最大 | 2軸以上同じ隣 | 章内の最大類似度 | 初級すぎる問題 | その連続 | 手筋の種類 | 1問の手筋 | 盤の構造 | 演算の組 | 難易度の順位相関 | ちょっと考える山 | 面白さ 平均 | 違反 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|';
let md = '# さんすうクロス 問題の品質チェック\n\n';
if (before) md += '## 変更前（stages.json の旧版）\n\n' + HEAD + '\n' + before.map(line).join('\n') + '\n\n';
md += '## ' + (before ? '変更後' : '現在') + '\n\n' + HEAD + '\n' + now.map(line).join('\n') + '\n\n';
now.forEach(x => { if (x.r.viol.length) { fail += x.r.viol.length; console.log(`[${x.id}] ` + x.r.viol.join(' / ')); } });

// daily
const DJ = load(DAILY), d0 = Date.parse(DJ.from + 'T00:00:00Z'), dl = { e: [], m: [], h: [] };
DJ.days.forEach((d, k) => { const ds = new Date(d0 + k * 864e5).toISOString().slice(0, 10); ['e', 'm', 'h'].forEach((lv, j) => dl[lv].push({ ds, m: Q.metrics(E.decode(d[j]), { unique: !FAST }) })); });
md += '## 今日の問題（' + FROMD + ' 以降、段ごとに前日との比較）\n\n| 段 | 日数 | 隣の類似度 平均 | 最大 | 2軸以上同じ日 | 初級すぎる | 一意でない | 面白さ 平均 | 最低 |\n|---|---|---|---|---|---|---|---|---|\n';
for (const lv of ['e', 'm', 'h']) {
  const L = dl[lv], idx = L.map((x, i) => x.ds >= FROMD ? i : -1).filter(i => i >= 0);
  const sims = idx.filter(i => i > 0).map(i => Q.sim(L[i - 1].m, L[i].m)), same = idx.filter(i => i > 0 && Q.sameAxes(L[i - 1].m, L[i].m) >= 2).length;
  const basic = idx.filter(i => L[i].m.basic).length, nu = L.filter(x => x.m.unique === false).length, fun = idx.map(i => L[i].m.fun);
  const over = sims.filter(s => s > Q.LIMIT.neighbourSim).length;
  md += `| ${lv} | ${idx.length} | ${(sims.reduce((a, b) => a + b, 0) / sims.length).toFixed(3)} | ${Math.max(...sims).toFixed(3)} | ${same} | ${basic} | ${nu} | ${Math.round(fun.reduce((a, b) => a + b, 0) / fun.length)} | ${Math.min(...fun)} |\n`;
  if (same || basic || nu || over) { fail++; console.log(`[daily ${lv}] same ${same} basic ${basic} not unique ${nu} over-similar ${over}`); }
}
// stages 26-100 per chapter
const MX = path.join(ROOT, 'puzzle', 'mathcross'), more = [];
md += '## 26〜100問目（章ごと、同じレベルの練習）\n\n| 章 | 問題数 | 隣の類似度 平均 | 最大 | 2軸以上同じ隣 | 初級すぎる | 25問内の最大類似度 | 盤の構造 | 面白さ 平均 | 違反 |\n|---|---|---|---|---|---|---|---|---|---|\n';
for (const ch of PL.CHAPTERS) {
  let L; try { L = load(path.join(MX, 'stages', ch.id + '.json')).list; } catch (e) { continue; }
  const ms = L.map(x => Q.metrics(E.decode(x), { unique: false })), r = Q.sequenceReport(ms, { curve: false, window: 25 }), ex = ms.slice(PL.COURSE);
  const basicMore = ex.filter(m => m.basic).length; if (basicMore) r.viol.push('basic in 26-100: ' + basicMore);
  more.push({ id: ch.id, n: L.length, r });
  md += `| ${ch.id} | ${L.length} | ${r.nbMean} | ${r.nbMax} | ${r.sameRuns} | ${basicMore} | ${r.pairMax} | ${new Set(ex.map(m => m.shape)).size} | ${Math.round(ex.reduce((a, m) => a + m.fun, 0) / ex.length)} | ${r.viol.length} |\n`;
  if (r.viol.length) { fail += r.viol.length; console.log(`[${ch.id} 1-100] ` + r.viol.slice(0, 4).join(' / ')); }
}
// variants
const vres = [];
md += '\n## 変わり種\n\n| ルール | 問題数 | 一意でない（ルール込み） | 隣の類似度 平均 | 最大 | 2軸以上同じ隣 | 盤の構造 | ルールが必要な問題 | 面白さ 平均 |\n|---|---|---|---|---|---|---|---|---|\n';
for (const v of V.LIST) {
  let J; try { J = load(path.join(MX, 'variants', v.id + '.json')); } catch (e) { continue; }
  const Ps = J.list.map(it => V.decode(it, v.id)), bad = FAST ? 0 : Ps.filter(P => V.audit(P) !== 'ok').length;
  const ms = Ps.map(P => { const m = Q.metrics(P, { unique: false }); m.need = !E.chain(E.model(P), P.ops, P.given, {}).solved; return m; });
  const r = Q.sequenceReport(ms, { curve: false, window: 25 });
  vres.push({ v, Ps, ms, r, bad });
  md += `| ${v.id} | ${Ps.length} | ${bad} | ${r.nbMean} | ${r.nbMax} | ${r.sameRuns} | ${r.shapes} | ${ms.filter(m => m.need).length} | ${r.funMean} |\n`;
  if (bad || r.sameRuns) { fail += bad + r.sameRuns; console.log(`[variant ${v.id}] not unique ${bad}, same2 ${r.sameRuns}`); }
}
const nSt = more.reduce((a, x) => a + x.n, 0), nV = vres.reduce((a, x) => a + x.Ps.length, 0);
md += `\n合計：ステージ ${nSt}（旧 200）＋変わり種 ${nV} ＝ ${nSt + nV}問\n`;
console.log(md);

// ---------- pictures ----------
async function pictures() {
  if (!OUT) return;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'report.md'), md);
  const csv = ['set,chapter,stage,shape,ops,techniques,blanks,waves,first,maxN,D,fun,basic,neighbourSim,sameAxes'];
  const dump = (tag, list) => list.forEach(x => x.ms.forEach((m, i) => csv.push([tag, x.id, i + 1, m.shape, m.opKey, m.techKey, m.blanks, m.waves, m.first, m.maxN, m.D, m.fun, m.basic ? 1 : 0, i ? Q.sim(x.ms[i - 1], m) : '', i ? Q.sameAxes(x.ms[i - 1], m) : ''].join(','))));
  if (before) dump('before', before); dump('after', now);
  fs.writeFileSync(path.join(OUT, 'chapters.csv'), csv.join('\n'));
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
  const br = await chromium.launch(), pg = await br.newPage({ deviceScaleFactor: 2 });
  const shot = async (html, file, w, h) => { await pg.setViewportSize({ width: w, height: h }); await pg.setContent(`<!doctype html><meta charset=utf-8><style>body{margin:0;font:13px system-ui,sans-serif;background:#fbf8f1;color:#2a2c3a}h2{font-size:16px;margin:8px 12px}.g{display:flex;flex-wrap:wrap;gap:10px;padding:8px 12px}.c{background:#fff;border:1px solid #ddd5c4;border-radius:8px;padding:6px;width:180px}.c b{font-size:12px}.c small{display:block;color:#666;font-size:10.5px;line-height:1.35}.basic{outline:3px solid #d0543d}</style>${html}`); await pg.screenshot({ path: path.join(OUT, file), fullPage: true }); console.log('wrote', path.join(OUT, file)); };
  // difficulty curves: one small chart per chapter, before (grey) and after (indigo)
  const chart = (x, b) => {
    const W = 300, H = 150, P = 26, all = x.r.D.concat(b ? b.r.D : []), lo = Math.min(...all) - .3, hi = Math.max(...all) + .3;
    const X = i => P + i * (W - P - 8) / 24, Y = v => H - 20 - (v - lo) / (hi - lo) * (H - 34);
    const pl = (D, col, wd) => `<polyline fill="none" stroke="${col}" stroke-width="${wd}" points="${D.map((v, i) => X(i) + ',' + Y(v)).join(' ')}"/>`;
    const tr = Q.trend(x.r.D);
    return `<svg width="${W}" height="${H}" style="background:#fff;border:1px solid #ddd5c4;border-radius:8px"><text x="8" y="14" font-size="12" font-weight="700">${x.id}</text><text x="${W - 8}" y="14" font-size="10" text-anchor="end" fill="#666">ρ ${b ? b.r.rho + ' → ' : ''}${x.r.rho} · 山 ${x.r.bumps.length}</text>${b ? pl(b.r.D, '#b9b4a8', 1.5) : ''}<polyline fill="none" stroke="#5b6abf" stroke-dasharray="3 3" stroke-width="1" points="${X(0)},${Y(tr[0])} ${X(24)},${Y(tr[24])}"/>${pl(x.r.D, '#5b6abf', 2)}${x.ms.map((m, i) => `<circle cx="${X(i)}" cy="${Y(m.D)}" r="${x.r.bumps.includes(i + 1) ? 4 : 2.4}" fill="${m.basic ? '#d0543d' : x.r.bumps.includes(i + 1) ? '#e0a020' : '#5b6abf'}"/>`).join('')}<text x="${P}" y="${H - 5}" font-size="9" fill="#888">1</text><text x="${X(24)}" y="${H - 5}" font-size="9" fill="#888" text-anchor="end">25</text></svg>`;
  };
  await shot(`<h2>難易度曲線（藍＝変更後、灰＝変更前、赤い点＝初級すぎる問題、金の点＝ちょっと考える山、点線＝傾向）</h2><div class="g">${now.map((x, c) => chart(x, before && before[c])).join('')}</div>`, 'curve.png', 1300, 400);
  // neighbour similarity per chapter
  const simChart = (x, b) => {
    const W = 300, H = 130, P = 26, X = i => P + (i - 1) * (W - P - 8) / 23, Y = v => H - 18 - v * (H - 34);
    const pl = (r, col) => `<polyline fill="none" stroke="${col}" stroke-width="1.8" points="${r.nb.map(n => X(n.i) + ',' + Y(n.sim)).join(' ')}"/>`;
    return `<svg width="${W}" height="${H}" style="background:#fff;border:1px solid #ddd5c4;border-radius:8px"><text x="8" y="14" font-size="12" font-weight="700">${x.id}</text><text x="${W - 8}" y="14" font-size="10" text-anchor="end" fill="#666">平均 ${b ? b.r.nbMean + ' → ' : ''}${x.r.nbMean}</text><line x1="${P}" x2="${W - 8}" y1="${Y(Q.LIMIT.neighbourSim)}" y2="${Y(Q.LIMIT.neighbourSim)}" stroke="#d0543d" stroke-dasharray="4 3"/>${b ? pl(b.r, '#b9b4a8') : ''}${pl(x.r, '#5b6abf')}${x.r.nb.concat(b ? [] : []).map(n => n.same >= 2 ? `<circle cx="${X(n.i)}" cy="${Y(n.sim)}" r="3" fill="#d0543d"/>` : '').join('')}${b ? b.r.nb.map(n => n.same >= 2 ? `<circle cx="${X(n.i)}" cy="${Y(n.sim)}" r="2.5" fill="none" stroke="#d0543d"/>` : '').join('') : ''}</svg>`;
  };
  await shot(`<h2>となりどうしの類似度（藍＝変更後、灰＝変更前、赤の点線＝上限 ${Q.LIMIT.neighbourSim}、赤い印＝形・演算・手筋のうち2つ以上が同じ）</h2><div class="g">${now.map((x, c) => simChart(x, before && before[c])).join('')}</div>`, 'similarity.png', 1300, 360);
  if (!before) { await br.close(); return; }
  // chapter 1 thumbnails
  const board = code => {
    const P = E.decode(code), B = E.model(P), s = 11, cells = new Map();
    B.eqs.forEach((e, k) => e.cells.forEach(([r, c], t) => { const key = r + ',' + c; if (t % 2 === 0) cells.set(key, { n: e.nodes[t / 2] }); else if (!cells.has(key)) cells.set(key, { o: t === 2 * e.n - 3 ? '=' : E.OPS_TXT[P.ops[k][(t - 1) / 2]] }); }));
    let g = '';
    for (const [key, x] of cells) { const [r, c] = key.split(',').map(Number), X = c * s, Y = r * s;
      if (x.o) g += `<text x="${X + s / 2}" y="${Y + s * .78}" font-size="${s * .8}" text-anchor="middle" fill="#5b6abf">${x.o}</text>`;
      else { const v = P.given[x.n], blank = v == null; g += `<rect x="${X + .5}" y="${Y + .5}" width="${s - 1}" height="${s - 1}" rx="1.5" fill="${blank ? '#fff' : '#efe9dc'}" stroke="#2a2c3a" stroke-width=".8"/>${blank ? '' : `<text x="${X + s / 2}" y="${Y + s * .76}" font-size="${v >= 10 ? s * .55 : s * .7}" text-anchor="middle" font-weight="700">${v}</text>`}`; } }
    return `<svg width="${B.W * s}" height="${B.H * s}">${g}</svg>`;
  };
  const thumbs = (x, title) => `<h2>${title}</h2><div class="g">${x.ms.map((m, i) => `<div class="c${m.basic ? ' basic' : ''}"><b>${i + 1}</b><div style="padding:4px 0">${board(m.code)}</div><small>${m.shape} · ${m.opKey}<br>${m.techs.map(t => Q.TECH_NAME[t]).join('・')}<br>空欄${m.blanks} · 段数${m.waves} · 難${m.D}${i ? ' · 隣' + Q.sim(x.ms[i - 1], m) : ''}</small></div>`).join('')}</div>`;
  await shot(thumbs(before[0], 'はじめの一歩 — 変更前（赤枠＝初級すぎる問題）'), 'thumbs-first-before.png', 1000, 800);
  await shot(thumbs(now[0], 'はじめの一歩 — 変更後（赤枠＝初級すぎる問題）'), 'thumbs-first-after.png', 1000, 800);
  await shot(`<div style="display:flex;gap:0"><div style="width:50%">${thumbs(before[0], '変更前')}</div><div style="width:50%;border-left:3px solid #5b6abf">${thumbs(now[0], '変更後')}</div></div>`.replace(/width:180px/g, ''), 'compare-first.png', 1960, 800);
  await br.close();
}
async function vpictures() {
  if (!VOUT) return;
  fs.mkdirSync(VOUT, { recursive: true }); fs.writeFileSync(path.join(VOUT, 'variants.md'), md);
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
  const br = await chromium.launch(), pg = await br.newPage({ deviceScaleFactor: 2 });
  const OPT = { '+': '+', '-': '−', '*': '×', '/': '÷' };
  const board = P => {
    const B = E.model(P), s = 12, cells = new Map();
    B.eqs.forEach((e, k) => e.cells.forEach(([r, c], t) => { const key = r + ',' + c; if (t % 2 === 0) cells.set(key, { n: e.nodes[t / 2] }); else if (!cells.has(key)) { const ot = (t - 1) / 2, bl = P.opb && P.opb.some(([a, b]) => a === k && b === ot); cells.set(key, { o: t === 2 * e.n - 3 ? '=' : bl ? '?' : OPT[P.ops[k][ot]], bl }); } }));
    let g = '';
    for (const [key, x] of cells) { const [r, c] = key.split(',').map(Number), X = c * s, Y = r * s;
      if (x.o) g += (x.bl ? `<rect x="${X + 1}" y="${Y + 1}" width="${s - 2}" height="${s - 2}" fill="#e8ebfa" stroke="#5b6abf" stroke-dasharray="2 1.5" stroke-width=".7"/>` : '') + `<text x="${X + s / 2}" y="${Y + s * .78}" font-size="${s * .75}" text-anchor="middle" fill="${x.bl ? '#d0543d' : '#5b6abf'}">${x.o}</text>`;
      else { const v = P.given[x.n], blank = v == null; g += `<rect x="${X + .5}" y="${Y + .5}" width="${s - 1}" height="${s - 1}" rx="1.5" fill="${blank ? '#fff' : '#efe9dc'}" stroke="#2a2c3a" stroke-width=".8"/>${blank ? '' : `<text x="${X + s / 2}" y="${Y + s * .74}" font-size="${v >= 100 ? s * .42 : v >= 10 ? s * .55 : s * .7}" text-anchor="middle" font-weight="700">${v}</text>`}`; } }
    return `<svg width="${B.W * s}" height="${B.H * s}">${g}</svg>`;
  };
  for (const x of vres) {
    const html = `<!doctype html><meta charset=utf-8><style>body{margin:0;font:13px system-ui,sans-serif;background:#fbf8f1;color:#2a2c3a}h2{font-size:16px;margin:10px 14px}.g{display:flex;flex-wrap:wrap;gap:10px;padding:8px 14px}.c{background:#fff;border:1px solid #ddd5c4;border-radius:8px;padding:6px;width:200px}.c small{display:block;color:#666;font-size:10.5px;line-height:1.35}</style><h2>変わり種「${x.v.id}」 ${x.Ps.length}問（先頭16問）— 一意でない ${x.bad}・ルールが必要 ${x.ms.filter(m => m.need).length}</h2><div class="g">${x.Ps.slice(0, 16).map((P, i) => `<div class="c"><b>${i + 1}</b><div style="padding:4px 0">${board(P)}</div><small>${x.ms[i].shape} · ${x.ms[i].opKey} · 空欄${x.ms[i].blanks}${P.opb ? ' · 記号の空欄' + P.opb.length : ''}${P.rule === 'palette' ? '<br>タイル: ' + P.tiles.join(' ') : ''}${P.limit ? ' · 制限' + P.limit / 1000 + '秒' : ''}${x.ms[i].need ? ' · ルールが必要' : ''}</small></div>`).join('')}</div>`;
    await pg.setViewportSize({ width: 1000, height: 700 }); await pg.setContent(html); await pg.screenshot({ path: path.join(VOUT, 'variant-' + x.v.id + '.png'), fullPage: true });
  }
  await br.close(); console.log('wrote variant sheets to', VOUT);
}
pictures().then(vpictures).then(() => { console.log(fail ? `FAIL: ${fail}` : 'all checks passed'); process.exit(fail ? 1 : 0); }).catch(e => { console.error(e); process.exit(2); });
