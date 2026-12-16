// GHOST TRAIN (NEOGEO): the screens' pictures and frames (tools/ngscr.js) into sprite tiles and the tables src/scr.c reads.
// A picture is a row of 16 px columns; a column (its first drawn row, its tiles) is kept once however many pictures
// share it (a sign whose letters light one by one is a few new columns a frame, not a new picture's worth). A frame of a
// screen is a list of entries, front first: a picture at (x, y), a text (src/scr.c writes it), a letter in a style.
//   const SD = require('./ngscrdat.js')(Q, A); SD.add(name, rec, oy); …  (after Q.solve) SD.emit() -> { c, h }
'use strict';
module.exports = function (Q, A) {
  const groups = {};   // the palette groups: 'ovl' (over the ride: palettes 5-15, free beside the fix layer's 0-4)
  // 'front': the screens with no ride behind (the title, the select, the story…): the backdrop's palettes 128-254, loaded
  // in place of the stage's while one is shown (src/main.c)
  const grp = k => groups[k] || (groups[k] = k === 'ovl' ? Q.group('scr_ovl', 11, 5) : k === 'front' ? Q.group('scr_front', 127, 128) : null);
  // the pictures, the screens, the words and pairs of each set: 'ovl' (in the first P ROM, data/scrdat.c) and 'front' (in
  // P ROM bank 1, data/bank1/scrfront.c: src/ngsys.c bank_set; its own tables, names FB_ for SC_)
  const SETS = { ovl: { P: 'SC_', pics: [], map: new Map(), screens: [], words: [], pairs: {} }, front: { P: 'FB_', pics: [], map: new Map(), screens: [], words: [], pairs: {} } };
  const raw = new Map();   // the page's pictures by its id (one recorder for every screen: a picture two screens share is sent once)
  const picOf = (id, group) => { const S = SETS[group]; let i = S.map.get(id); if (i == null) { const im = raw.get(id); i = S.pics.length; S.pics.push({ cols: pic({ w: im.w, h: im.h, d: Buffer.from(im.d) }, grp(group)) }); S.map.set(id, i); } return i; };
  const TXC = '7mxCphls8n2qrj9B';
  // the texts the NEOGEO writes on the screens, as pictures in each ink (no shadow): whole words, and the pairs of the
  // characters of numbers (two to a 16 px column: a run of them is a number of any length)
  // a style: its ink, and '.' and its shadow's colour when it has one, ':2' twice the size
  const STYLES = ['r', 'F', 'f', 'E', 'u', 'n', 'q', 'A', 'm.f', '7.1', 'x.0', 'm.0', 'E.0', 'n.0', '6.0', '7.0', 'm.1', 'm.0:2', '7.0:2', '9'], PAIRC = '0123456789 X/-:.', NP = PAIRC.length;
  const sName = k => k.replace(/^([A-Z])/, '$1_').replace('.', '_').replace(':', '_');
  const consts = {};
  function addTexts(list, baked, group) {
    group = group || 'ovl'; const S = SETS[group];
    for (const im of baked.imgs) raw.set(im.id, im);
    list.forEach((it, i) => { const e = baked.out[i], pe = e ? [picOf(e[0], group), e[1], e[2]] : null;
      if (it.pair) { (S.pairs[it.ink] = S.pairs[it.ink] || [])[it.k] = pe; }
      else S.words.push({ s: it.s, st: STYLES.indexOf(it.ink), pe }); });
  }
  // what to bake: words [[str, style, extra]], the styles that write numbers
  function textList(ws, pinks) {
    const l = ws.map(([s, ink, ex]) => ({ s, ink, ex }));
    for (const ink of pinks) for (let i = 0; i < NP; i++) for (let j = 0; j < NP; j++) l.push({ s: PAIRC[i] + PAIRC[j], ink, pair: 1, k: i * NP + j });
    for (const it of l) { if (STYLES.indexOf(it.ink) < 0) throw new Error('text style ' + it.ink); const [cs, sc] = it.ink.split(':'); [it.c, it.sh] = cs.split('.'); it.sc = +sc || 1; }
    return l;
  }
  function pic(im, G) {
    A.solidAlpha(im.d, im.w, im.h);
    const cols = [];
    for (let c = 0; c < Math.ceil(im.w / 16); c++) {
      const rows = [];
      for (let r = 0; r < Math.ceil(im.h / 16); r++) {
        const t = Buffer.alloc(1024); let any = false;
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const sx = c * 16 + x, sy = r * 16 + y; if (sx >= im.w || sy >= im.h) continue; const o = (sy * im.w + sx) * 4; if (im.d[o + 3]) { im.d.copy(t, (y * 16 + x) * 4, o, o + 4); any = true; } }
        rows.push(any ? G.tile(t) : null);
      }
      let a = 0, b = rows.length; while (a < b && !rows[a]) a++; while (b > a && !rows[b - 1]) b--;
      // each 8 px half's first and last drawn row (from the column's top): what of the HUD it hides (src/scr.c)
      const hv = [0, 1].map(hh => { let t = 255, e = 255; for (let y = 0; y < im.h; y++) for (let x = c * 16 + hh * 8; x < Math.min(im.w, c * 16 + hh * 8 + 8); x++) if (im.d[(y * im.w + x) * 4 + 3]) { if (t === 255) t = y - a * 16; e = y - a * 16; break; } return t === 255 ? [255, 255] : [Math.max(0, t), Math.min(254, e)]; });
      cols.push(a === b ? null : { dy: a * 16, refs: rows.slice(a, b).map(r => r || { t: 0, pal: 0, fl: 0 }), hv });
    }
    return cols;
  }
  // a recorded screen (tools/ngscr.js record): its pictures, its variants; oy: the NEOGEO's y of the browser's row 0
  function add(name, rec, oy, group) {
    group = group || 'ovl'; grp(group);
    for (const im of rec.imgs) raw.set(im.id, im);
    const P = id => picOf(id, group);
    const gl = rec.glyphs ? rec.glyphs.map(st => st.map(e => e ? [P(e[0]), e[1], e[2]] : null)) : null;
    if (rec.consts) Object.assign(consts, rec.consts);
    SETS[group].screens.push({ name, oy, gl, vars: rec.vars.map(v => ({ name: v.name, t0: v.t0, frames: v.frames.map(f => ({ dim: f.dim, ents: f.e.map(e => e[0] === 0 ? [0, P(e[1]), e[2], e[3] + oy] : e[0] === 2 ? [2, e[1], e[2], e[3] + oy] : [1, e[1], e[2], e[3] + oy, e[4], e[5], e[6], e[7]]) })) })) });
  }
  // after Q.solve: the C tables
  function emitSet(S, textTag) {
    let c = '', h = ''; const PF = S.P, pics = S.pics, screens = S.screens, words = S.words, pairs = S.pairs;
    const ent = r => [r.t & 0xFFFF, Q.attr(r)];
    const E = [], eAt = new Map(), COL = ['{0,0,0,{255,255,255,255}}'], colAt = new Map(), CI = [], FR = [];
    const eOf = refs => { const e = refs.flatMap(ent), k = e.join(','); let o = eAt.get(k); if (o == null) { o = E.length; E.push(...e); eAt.set(k, o); } return o; };
    for (const p of pics) {
      const ids = p.cols.map(col => { if (!col) return 0; const o = eOf(col.refs), hv = `{${col.hv[0][0]},${col.hv[0][1]},${col.hv[1][0]},${col.hv[1][1]}}`, k = col.dy + ':' + col.refs.length + ':' + o + ':' + hv; let id = colAt.get(k); if (id == null) { id = COL.length; COL.push(`{${col.dy},${col.refs.length},${PF}E+${o},${hv}}`); colAt.set(k, id); } return id; });
      let a = 0; while (a < ids.length && !ids[a]) a++; const tr = ids.slice(a); while (tr.length && !tr[tr.length - 1]) tr.pop();
      const o = CI.length; CI.push(...tr); FR.push(`{${a * 16},${tr.length},${PF}CI+${o}}`);
    }
    c += `static const u16 ${PF}E[${Math.max(1, E.length)}] = {${E.join(',') || 0}};\n`;
    c += `const ScCol ${PF}COL[${COL.length}] = {${COL.join(',')}};\n`;
    c += `static const u16 ${PF}CI[${Math.max(1, CI.length)}] = {${CI.join(',') || 0}};\n`;
    c += `const ScFrame ${PF}FR[${Math.max(1, FR.length)}] = {${FR.join(',') || '{0,0,0}'}};\n`;
    if (PF === 'SC_') h += 'typedef struct { s16 dy; u16 n; const u16 *e; u8 hv[4]; } ScCol;   /* a screen picture\'s 16 px column: n tiles from dy, e = (tile, attr) × n; hv: its halves\' first, last drawn rows from dy (255 none) */\n';
    if (PF === 'SC_') h += 'typedef struct { s16 dx; u16 nc; const u16 *c; } ScFrame;   /* a screen picture: nc columns from dx (SC_COL ids, 0 none) */\n';
    if (PF === 'SC_') h += 'typedef struct { const u16 *at; const u8 *dim; const u16 *dl; const s16 *tri; u16 nt; s16 t0; } ScVar;   /* a screen variant: frame t - t0 is the list dl + at[t - t0]: n, then n entries (tri + 3 × each) */\n';
    h += `extern const ScCol ${PF}COL[]; extern const ScFrame ${PF}FR[];\n`;
    // the lists: n, then front first: a picture (id, x, y), a text (0x8000 | align << 12 | ink << 8 | tag, x, y), a
    // letter (0x4000 | style, x, y)
    for (const S of screens) {
      const DL = [], dlAt = new Map(), N = S.name.toUpperCase(), TRI = [], triAt = new Map();
      const tri = (a, b, c) => { const k = a + ',' + b + ',' + c; let i = triAt.get(k); if (i == null) { i = TRI.length / 3; TRI.push(a, b, c); triAt.set(k, i); } return i; };
      const vs = S.vars.map((v, vi) => {
        const at = [], dim = [];
        for (const f of v.frames) {
          const l = [f.ents.length];
          for (const e of f.ents.slice().reverse()) {
            if (e[0] === 0) l.push(tri(e[1], e[2], e[3]));
            else if (e[0] === 2) l.push(tri(0x4000 | e[1], e[2], e[3]));
            else { const st = STYLES.indexOf((e[6] ? e[4] + '.' + e[6] : e[4]) + (e[7] > 1 ? ':' + e[7] : '')), tag = textTag(S.name, e[1]);
              if (st < 0 && e[1] !== 'round') throw new Error(S.name + ': text ' + e[1] + ' in ' + e[4] + '/' + e[6]);
              l.push(tri(0x8000 | (e[5] << 13) | ((st < 0 ? 63 : st) << 7) | tag, e[2], e[3])); }
          }
          const k = l.join(','); let o = dlAt.get(k); if (o == null) { o = DL.length; DL.push(...l); dlAt.set(k, o); }
          at.push(o); dim.push(f.dim);
        }
        c += `static const u16 sc_${S.name}_${vi}_at[${at.length}] = {${at.join(',')}};\n`;
        const nd = dim.some(d => d) ? `sc_${S.name}_${vi}_dim` : '0';
        if (nd !== '0') c += `static const u8 ${nd}[${dim.length}] = {${dim.join(',')}};\n`;
        return `{sc_${S.name}_${vi}_at,${nd},sc_${S.name}_dl,sc_${S.name}_tri,${at.length},${v.t0}}`;
      });
      c = c.replace(`static const u16 sc_${S.name}_0_at`, `static const u16 sc_${S.name}_dl[${Math.max(1, DL.length)}];\nstatic const s16 sc_${S.name}_tri[${Math.max(1, TRI.length)}];\nstatic const u16 sc_${S.name}_0_at`);
      c += `static const u16 sc_${S.name}_dl[${Math.max(1, DL.length)}] = {${DL.join(',') || 0}};\n`;
      c += `static const s16 sc_${S.name}_tri[${Math.max(1, TRI.length)}] = {${TRI.map(v => v > 32767 ? v - 65536 : v).join(',') || 0}};\n`;
      c += `const ScVar SCV_${N}[${vs.length}] = {${vs.join(',')}};\n`;
      h += `extern const ScVar SCV_${N}[${vs.length}];\n`;
      S.vars.forEach((v, vi) => { h += `#define SCV_${N}_${v.name.toUpperCase().replace(/\W/g, '_')} ${vi}\n`; });
      if (S.gl) { c += `const u16 SCG_${N}[${S.gl.length}][10][3] = {${S.gl.map(st => '{' + st.map(e => e ? `{${e[0]},${e[1] & 0xFFFF},${e[2] & 0xFFFF}}` : '{0,0,0}').join(',') + '}').join(',')}};\n`; h += `extern const u16 SCG_${N}[${S.gl.length}][10][3];   /* the letters 0-9 in each style: picture, dx, dy */\n`; }
      console.log('screen', S.name, S.vars.length, 'variants,', S.vars.reduce((a, v) => a + v.frames.length, 0), 'frames,', DL.length * 2 >> 10, 'KB of lists,', TRI.length * 2 >> 10, 'KB of entries');
    }
    // the words (st, the string, its picture) and the pairs
    c += `const ScWord ${PF}WORD[${Math.max(1, words.length)}] = {${words.map(w => `{"${w.s.replace(/"/g, '\\"').replace(/★/g, '*').replace(/♥/g, '&')}",${w.st},${w.pe ? w.pe[0] : 0xFFFF},${w.pe ? w.pe[1] : 0},${w.pe ? w.pe[2] : 0}}`).join(',') || '{"",0,0,0,0}'}};\n`;
    if (PF === 'SC_') h += 'typedef struct { const char *s; u8 st; u16 pic; s16 dx, dy; } ScWord;   /* a word in a style (SCS_*), its picture at (dx, dy) from its left top */\n';
    h += `extern const ScWord ${PF}WORD[${Math.max(1, words.length)}];\n#define ${PF}NWORD ${words.length}\n`;
    if (PF === 'SC_') { h += STYLES.map((k, i) => `#define SCS_${sName(k)} ${i}`).join('\n') + '\n'; h += `#define SC_PAIRC "${PAIRC}"\n#define SC_NPC ${NP}\n#define SC_NSTYLE ${STYLES.length}\n`; }
    for (const ink of Object.keys(pairs)) { const P = pairs[ink], st = STYLES.indexOf(ink);
      c += `const s16 ${PF}PAIR_${st}[${NP * NP}][3] = {${P.map(e => e ? `{${e[0]},${e[1]},${e[2]}}` : '{-1,0,0}').join(',')}};\n`; h += `extern const s16 ${PF}PAIR_${st}[${NP * NP}][3];\n`; }
    h += `#define ${PF}PAIRS {${STYLES.map((k, i) => pairs[k] ? `${PF}PAIR_${i}` : '0').join(',')}}\n`;
    console.log(PF, 'screens:', pics.length, 'pictures,', COL.length, 'columns,', ((E.length * 2 + COL.length * 8 + CI.length * 2 + FR.length * 8) >> 10), 'KB of picture tables');
    return { c, h };
  }
  function emit(textTag) {
    const a = emitSet(SETS.ovl, textTag), b = emitSet(SETS.front, textTag);
    let c = a.c, h = a.h + b.h;
    for (const k in consts) { c += `const s16 ${k}[${consts[k].length}] = {${consts[k].join(',')}};\n`; h += `extern const s16 ${k}[${consts[k].length}];\n`; }
    // the front screens' palettes (loaded at BG_PAL0 in place of the stage's)
    if (groups.front) { const w = []; for (let i = 0; i < 127; i++) { const P = groups.front.pals[i] || []; w.push(0); for (let k = 0; k < 15; k++) w.push(P[k] != null ? Q.ngWord(P[k]) : 0); }
      c += `const u16 SC_FRONT_PAL[${w.length}] = {${w.join(',')}};\n`; h += `extern const u16 SC_FRONT_PAL[${w.length}];\n`; }
    return { c, cb: b.c, h };
  }
  return { add, emit, addTexts, textList };
};
