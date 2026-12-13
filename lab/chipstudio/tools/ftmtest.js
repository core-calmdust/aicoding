// .ftm reader check: FamiTracker text modules (the hand-written sample and every BITBOX game exported to text) are
// written out as binary modules in two layouts — FamiTracker 0.4.6 (file 0x0440) and Dn-FamiTracker (0x0450, the
// 0.5.0 effect order, sparse DPCM keys, compact effect columns, grooves) — then read back with CS.ftm.read and walked
// with CS.ft.importD: the songs must come out the same as from the text. Real modules were checked by ear-free means
// against their authors' NSF / audio (chroma match), see claude/chipstudio-spec.md; pass more .ftm paths to read them.
//   node lab/chipstudio/tools/ftmtest.js [file.ftm …]
const L = require('./load.js'), CS = L.load(), fs = require('fs'), path = require('path');
let fail = 0;

// ---- a minimal binary writer (the test's own, from the same file layout the reader follows)
const EFF = ['', 'F', 'B', 'D', 'C', 'E', '3', '', 'H', 'I', '0', '4', '7', 'P', 'G', 'Z', '1', '2', 'V', 'Y', 'Q', 'R', 'A', 'S', 'X', 'M', 'H', 'I', 'J', 'W', 'H', 'I', 'J', 'W', 'H', 'I', 'L', 'O', 'T', 'Z', 'E', 'Z', '=', 'K', 'N'];
const TO_050 = (() => { const b = EFF.map((_, i) => i); for (const [a, c] of [[33, 36], [34, 37], [35, 38], [36, 39], [37, 40], [38, 41], [39, 33], [40, 34], [41, 35]]) b[c] = a; return b; })();
function effNo(letter, kind) {
  const o = { FDS: { H: 26, I: 27, J: 28, E: 40, Z: 41 }, '5B': { H: 30, I: 31, J: 32, W: 33 }, VRC7: { H: 34, I: 35 }, N163: { Z: 39 }, dpcm: { W: 29 } }[kind] || {};
  if (o[letter] != null) return o[letter];
  const g = { L: 36, O: 37, T: 38 }[letter]; if (g) return g;
  return EFF.indexOf(letter);
}
function W() {
  const a = [];
  return { a, u8: v => a.push(v & 255), i32: v => { for (let k = 0; k < 4; k++) a.push((v >> (8 * k)) & 255); }, str: (s, n) => { const b = Buffer.from(s || '', 'latin1'); for (let k = 0; k < n; k++) a.push(k < b.length ? b[k] : 0); }, cstr: s => { for (const c of Buffer.from(s || '', 'latin1')) a.push(c); a.push(0); }, bytes: b => { for (const c of b) a.push(c); } };
}
function encode(D, dn) {
  const out = W(), blocks = [];
  const block = (id, v, fn) => { const w = W(); fn(w); blocks.push([id, v, w.a]); };
  const exp = D.exp, nN = (exp & 16) ? Math.max(1, D.n163 || 1) : 0;
  const kinds = ['2A03', '2A03', '2A03', 'noise', 'dpcm'];
  if (exp & 1) kinds.push('VRC6', 'VRC6', 'VRC6'); if (exp & 8) kinds.push('MMC5', 'MMC5');
  for (let i = 0; i < nN; i++) kinds.push('N163'); if (exp & 4) kinds.push('FDS');
  if (exp & 2) for (let i = 0; i < 6; i++) kinds.push('VRC7'); if (exp & 32) kinds.push('5B', '5B', '5B');
  const NCH = kinds.length, T = D.tracks;
  block('PARAMS', dn ? 9 : 6, w => {
    w.u8(exp); w.i32(NCH); w.i32(D.machine);
    if (dn) { w.i32(D.rate ? 1 : 0); w.i32(D.rate ? Math.round(1000000 / D.rate) : 0); } else w.i32(D.rate);
    w.i32(1); if (dn) w.i32(1); else { w.i32(4); w.i32(16); }
    if (nN) w.i32(nN); w.i32(D.split); if (dn) { w.u8(0); w.u8(0); }
  });
  block('INFO', 1, w => { w.str(D.title, 32); w.str(D.author, 32); w.str(D.copyright, 32); });
  block('HEADER', dn ? 4 : 3, w => {
    w.u8(T.length - 1); for (const t of T) w.cstr(t.name);
    for (let c = 0; c < NCH; c++) { w.u8(c); for (const t of T) w.u8(Math.max(0, (t.cols[c] || 1) - 1)); }
    if (dn) for (const t of T) { w.u8(4); w.u8(16); }
  });
  const IV = dn ? 9 : 6;
  block('INSTRUMENTS', IV, w => {
    const ids = Object.keys(D.insts).map(Number); w.i32(ids.length);
    for (const i of ids) {
      const I = D.insts[i]; w.i32(i); w.u8([null, 'INST2A03', 'INSTVRC6', 'INSTVRC7', 'INSTFDS', 'INSTN163', 'INSTS5B'].indexOf(I.type));
      const seqs = () => { w.i32(5); for (let k = 0; k < 5; k++) { const x = I.seq[k]; w.u8(x >= 0 ? 1 : 0); w.u8(x >= 0 ? x : 0); } };
      if (I.type === 'INST2A03') {
        seqs(); const key = k => { w.u8(k ? k.sample + 1 : 0); w.u8(k ? (k.pitch | (k.loop ? 0x80 : 0)) : 0); w.u8(k ? (k.delta >= 0 ? k.delta : 0xFF) : 0xFF); };
        if (IV >= 7) { w.i32(I.keys.length); for (const k of I.keys) { w.u8(k.oct * 12 + k.note); key(k); } }
        else for (let o = 0; o < 8; o++) for (let n = 0; n < 12; n++) key(I.keys.find(k => k.oct === o && k.note === n));
      } else if (I.type === 'INSTVRC6' || I.type === 'INSTS5B') seqs();
      else if (I.type === 'INSTN163') { seqs(); w.i32(I.wsize); w.i32(I.wpos); if (IV >= 8) w.i32(0); w.i32(I.wcount); for (let k = 0; k < I.wcount; k++) for (let j = 0; j < I.wsize; j++) w.u8((I.waves[k] || [])[j] | 0); }
      else if (I.type === 'INSTVRC7') { w.i32(I.patch); for (let k = 0; k < 8; k++) w.u8(I.custom[k] | 0); }
      else if (I.type === 'INSTFDS') {
        for (let k = 0; k < 64; k++) w.u8((I.wave || [])[k] | 0); for (let k = 0; k < 32; k++) w.u8((I.modtab || [])[k] | 0);
        w.i32(I.mod.speed); w.i32(I.mod.depth); w.i32(I.mod.delay);
        for (let k = 0; k < 3; k++) { const m = I.fm[k] || { v: [], loop: -1, rel: -1, set: 0 }; w.u8(m.v.length); w.i32(m.loop); w.i32(m.rel); w.i32(m.set); for (const x of m.v) w.u8(x); }
      }
      w.i32((I.name || '').length); w.str(I.name, (I.name || '').length);
    }
  });
  const seqBlock = (key, id, inline) => {
    const list = Object.entries(D.macros).filter(([k]) => k.split(':')[0] === key).map(([k, m]) => { const [, t, i] = k.split(':'); return { t: +t, i: +i, m }; });
    if (!list.length && key !== 'MACRO') return;
    block(id, inline ? 1 : 6, w => {
      w.i32(list.length);
      for (const { t, i, m } of list) { w.i32(i); w.i32(t); w.u8(m.v.length); w.i32(m.loop); if (inline) { w.i32(m.rel); w.i32(m.set); } for (const x of m.v) w.u8(x); }
      if (!inline) for (const { m } of list) { w.i32(m.rel); w.i32(m.set); }
    });
  };
  seqBlock('MACRO', 'SEQUENCES'); seqBlock('MACROVRC6', 'SEQUENCES_VRC6'); seqBlock('MACRON163', 'SEQUENCES_N163', true); seqBlock('MACROS5B', 'SEQUENCES_S5B', true);
  block('FRAMES', 3, w => { for (const t of T) { w.i32(t.orders.length); w.i32(t.speed); w.i32(t.tempo); w.i32(t.len); for (const o of t.orders) for (let c = 0; c < NCH; c++) w.u8(o[c] | 0); } });
  block('PATTERNS', dn ? 6 : 5, w => {
    T.forEach((t, ti) => { for (const [pat, chs] of Object.entries(t.pats)) for (const [ch, rows] of Object.entries(chs)) {
      const rs = Object.entries(rows); w.i32(ti); w.i32(+ch); w.i32(+pat); w.i32(rs.length);
      const kind = kinds[+ch];
      for (const [row, cell] of rs) {
        if (dn) w.u8(+row); else w.i32(+row);
        const nt = cell[0]; let note = 0, oct = 0;
        if (nt === '===') note = 13; else if (nt === '---') note = 14;
        else if (nt[0] === '^') { note = 15; oct = +nt[2]; }
        else if (nt !== '...') {
          if (kind === 'noise') { const x = parseInt(nt[0], 16); note = (x % 12) + 1; oct = Math.floor(x / 12); }
          else { note = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'].indexOf(nt.slice(0, 2)) + 1; oct = +nt[2]; }
        }
        w.u8(note); w.u8(oct); w.u8(cell[1] === '..' ? 64 : cell[1] === '&&' ? 255 : parseInt(cell[1], 16)); w.u8(cell[2] === '.' ? 16 : parseInt(cell[2], 16));
        const fx = cell.slice(3), n = dn ? 4 : (t.cols[+ch] || 1);
        for (let k = 0; k < n; k++) {
          const e = fx[k]; if (!e || e === '...') { w.u8(0); if (!dn) w.u8(0); continue; }
          w.u8(TO_050[effNo(e[0].toUpperCase(), kind)]); w.u8(parseInt(e.slice(1), 16));   // both layouts store the 0.5.0 order (only 0CC's own 0x0450 files do not)
        }
      }
    } });
  });
  block('DPCM SAMPLES', 1, w => { const s = D.dpcm.map((x, i) => [i, x]).filter(x => x[1]); w.u8(s.length); for (const [i, x] of s) { w.u8(i); w.i32(x.name.length); w.str(x.name, x.name.length); w.i32(x.data.length); w.bytes(x.data); } });
  if (Object.keys(D.grooves).length) block('GROOVES', 1, w => { const g = Object.entries(D.grooves); w.u8(g.length); for (const [i, a] of g) { w.u8(+i); w.u8(a.length); for (const x of a) w.u8(x); } w.u8(T.length); T.forEach((_, i) => w.u8(D.useGroove.has(i) ? 1 : 0)); });
  out.bytes(Buffer.from(dn ? 'Dn-FamiTracker Module' : 'FamiTracker Module', 'latin1')); out.i32(dn ? 0x0450 : 0x0440);
  for (const [id, v, a] of blocks) { out.str(id, 16); out.i32(v); out.i32(a.length); out.bytes(a); }
  out.str('END', 3);
  return new Uint8Array(out.a);
}

const strip = r => JSON.stringify(r.proj.songs) + JSON.stringify(r.proj.insts) + JSON.stringify(r.proj.samples) + JSON.stringify(r.proj.chips);
function check(name, text) {
  const ref = CS.ft.importText(text), D = CS.ft.parse(text);
  for (const dn of [false, true]) {
    const bin = encode(D, dn), D2 = CS.ftm.read(bin), got = CS.ft.importD(D2);
    const left = D2.blocks.filter(b => / LEFT /.test(b));
    const same = strip(ref) === strip(got) && !left.length;
    if (!same) fail++;
    console.log((same ? 'same ' : 'DIFF ') + name.padEnd(12) + (dn ? ' Dn 0x0450' : ' FT 0x0440') + '  ' + bin.length + ' bytes' + (left.length ? '  ' + left.join(', ') : ''));
  }
}
const files = process.argv.slice(2);
if (files.length) {
  for (const f of files) {
    const u = new Uint8Array(fs.readFileSync(f)), D = CS.ftm.read(u), r = CS.ft.importD(D);
    const left = D.blocks.filter(b => / LEFT /.test(b)); if (left.length) fail++;
    console.log((left.length ? 'LEFT ' : 'ok   ') + path.basename(f) + '  v' + D.ftmVersion.toString(16) + (D.dn ? ' Dn' : '') + '  ' + r.proj.songs.length + ' songs, ' + r.proj.songs.reduce((a, s) => a + Object.values(s.tracks).reduce((b, t) => b + t.notes.length, 0), 0) + ' notes  [' + D.blocks.join(', ') + ']' + (r.warn.length ? '  notes: ' + r.warn.join(' ') : ''));
  }
} else {
  check('sample', fs.readFileSync(path.join(__dirname, 'ft-sample.txt'), 'utf8'));
  for (const g of CS.BB_GAMES) { const { M, Chip } = L.game(g[0]); const p = CS.normalize(CS.bitbox.importGame(M, Chip, g).proj); check(g[0], CS.ft.exportText(p).text); }
  // every FT effect letter on a row, both layouts (the 0.5.0 order moves L / O / T / Z / W / H / I)
  const fx = fs.readFileSync(path.join(__dirname, 'ft-sample.txt'), 'utf8').replace('ROW 05 : ... .. . ... : ... .. . ... : ... .. . ... : ... .. . ... : ... .. . ... : ... .. . ... : ... .. . ... : ... .. . ...',
    'ROW 05 : ... .. . A12 : ... .. . P84 : ... .. . ... : ... .. . X04 : ... .. . Y02 : ... .. . Q31 : ... .. . ... : ... .. . R22');
  check('effects', fx);
  // a mangled module must fail with a message, not hang or throw something else
  const bad = encode(CS.ft.parse(fs.readFileSync(path.join(__dirname, 'ft-sample.txt'), 'utf8')), true).slice(0, 300);
  let msg = ''; try { CS.ftm.read(bad); } catch (e) { msg = e.message; }
  const okBad = /^FTM:/.test(msg); if (!okBad) fail++; console.log((okBad ? 'ok   ' : 'FAIL ') + 'a cut-off module is refused: ' + msg);
  let msg2 = ''; try { CS.ftm.read(new Uint8Array(Buffer.from('not a module at all, sorry'))); } catch (e) { msg2 = e.message; }
  const okBad2 = /^FTM:/.test(msg2); if (!okBad2) fail++; console.log((okBad2 ? 'ok   ' : 'FAIL ') + 'something else is refused: ' + msg2);
}
console.log(fail ? fail + ' failed' : 'all ok'); process.exit(fail ? 1 : 0);
