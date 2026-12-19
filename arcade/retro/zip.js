/* BITBOX CONSOLE — the download: one ZIP per title with the ROM, pictures of its package and cartridge, and the credits
   (こあ2 2026-12-19「ROMデータはZIPにして、パッケージ・カセットの画像、簡単なクレジットテキストみたいなのを入れてください」).
   The ZIP is made in the browser when the link is pressed, so it always holds the ROM the site serves now:
     <id>/<rom file>                 the ROM, as before
     <id>/images/box.png             the box turned a little (tools/retro-packshots.js draws these from the portal itself;
     <id>/images/box-front.png       kept as WebP in images/pack/, ja or en by the page's language, turned into PNG here)
     <id>/images/box-back.png
     <id>/images/cart.png
     <id>/CREDITS.txt                the title, the console, the ROM, where to play, who made it (Japanese and English)
   Any link with data-zip="<game id>" makes it; the link's own href (the bare ROM) is the fallback if anything fails.
   The console is named by its short name only (claude/bitbox-console-spec.md 機種の呼び方). */
(function () {
'use strict';
const PACK_V = 3;   // bump when tools/retro-packshots.js has drawn the pictures again
const SHOTS = [['box', 'box'], ['box-front', 'box-front'], ['box-back', 'box-back'], ['cart', 'cart']];

/* ---- the ZIP file (stored or deflated entries, one central directory; UTF-8 names) ---- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
async function deflate(u8) {
  if (typeof CompressionStream === 'undefined') return null;
  try { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { return null; }
}
async function makeZip(files) {   // files: [{ name, data: Uint8Array, pack: bool }]
  const enc = new TextEncoder(), parts = [], dir = [];
  const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data);
    let body = f.data, method = 0;
    if (f.pack) { const z = await deflate(f.data); if (z && z.length < f.data.length) { body = z; method = 8; } }
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true);
    h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true);
    h.setUint32(18, body.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    parts.push(h, name, body);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true);
    c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, body.length, true); c.setUint32(24, f.data.length, true);
    c.setUint16(28, name.length, true); c.setUint32(38, f.name.endsWith('/') ? 0x10 : 0, true); c.setUint32(42, off, true);
    dir.push(c, name);
    off += 30 + name.length + body.length;
  }
  const size = dir.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...dir, e], { type: 'application/zip' });
}

/* ---- what goes in ---- */
async function bytes(url) { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(url + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()); }
async function png(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const bm = await createImageBitmap(await r.blob()), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
  c.getContext('2d').drawImage(bm, 0, 0); if (bm.close) bm.close();
  const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); return new Uint8Array(await b.arrayBuffer());
}
function credits(g, S, files) {
  const I = window.RETRO_I18N, ja = I.ja, en = I.en, site = new URL('./', location.href.split('#')[0].split('?')[0]).href;
  const tJ = g.title.ja || g.title.en, tE = g.title.en || g.title.ja, play = site + '?g=' + g.id, arc = g.arcade ? new URL(g.arcade, site).href : '';
  const rom = `${g.mbit} Mbit · ${g.spec}`, line = '─'.repeat(52), y = (g.released || '2026').slice(0, 4);
  const list = (jp) => files.map(([n, j, e]) => `  ${n.padEnd(22)} ${jp ? j : e}`).join('\r\n');
  return [
    `${tE}`, `${tJ}`, `BITBOX CONSOLE SERIES · ${S.tab} · ${g.code}`, line, '',
    '■ このZIPについて', list(true), '',
    `  機種       ${ja[g.sys + 'Sys'] || S.tab}`, `  型番       ${g.code}`, `  公開日     ${g.released || '—'}`, `  ROM        ${rom}`, '',
    '■ あそびかた', `  ブラウザでそのまま：${play}`, `  ${ja.dlNote.replace(/^.*?。/, '')}`, '',
    '■ クレジット', '  制作　CALMDUST / Archetypes Inc.', arc ? `  原作　BITBOX ARCADE「${tJ}」 ${arc}` : null, `  BITBOX のロゴは Tilt Warp（SIL Open Font License 1.1）をもとにしています。`, '',
    line, '',
    '■ About this ZIP', list(false), '',
    `  Console    ${en[g.sys + 'Sys'] || S.tab}`, `  Code       ${g.code}`, `  Released   ${g.released || '—'}`, `  ROM        ${rom}`, '',
    '■ How to play', `  Right in the browser: ${play}`, `  ${en.dlNote.replace(/^.*?\. /, '')}`, '',
    '■ Credits', '  Made by CALMDUST / Archetypes Inc.', arc ? `  Original: BITBOX ARCADE "${tE}" ${arc}` : null, '  The BITBOX logo is based on Tilt Warp (SIL Open Font License 1.1).', '',
    line, `© ${y} Archetypes Inc. · © ${y} CALMDUST`, `BITBOX CONSOLE · ${site}`, '',
  ].filter((x) => x !== null).join('\r\n');
}

async function build(g) {
  const S = window.RETRO_SYSTEMS.find((s) => s.id === g.sys), L = document.documentElement.lang === 'ja' ? 'ja' : 'en', dir = g.id + '/';
  const [rom, ...pics] = await Promise.all([bytes(new URL(g.rom, location.href).href), ...SHOTS.map(([k]) => png(`images/pack/${g.id}-${L}-${k}.webp?v=${PACK_V}`))]);
  const list = [[g.file, 'ROM', 'the ROM'], ['images/box.png', '外箱', 'the box'], ['images/box-front.png', '外箱（表）', 'the box, front'], ['images/box-back.png', '外箱（裏）', 'the box, back'],
    [`images/${S.cart === 'hu' ? 'card' : 'cart'}.png`, S.cart === 'hu' ? 'カード' : 'カセット', S.cart === 'hu' ? 'the card' : 'the cartridge'], ['CREDITS.txt', 'このファイル', 'this file']];
  const txt = new TextEncoder().encode('\ufeff' + credits(g, S, list));
  return makeZip([
    { name: dir, data: new Uint8Array(0) },
    { name: dir + g.file, data: rom, pack: true },
    { name: dir + 'CREDITS.txt', data: txt, pack: true },
    { name: dir + 'images/', data: new Uint8Array(0) },
    ...SHOTS.map(([, n], i) => ({ name: dir + 'images/' + (n === 'cart' && S.cart === 'hu' ? 'card' : n) + '.png', data: pics[i] })),
  ]);
}

let busy = false;
document.addEventListener('click', async (e) => {
  const a = e.target.closest && e.target.closest('a[data-zip]'); if (!a || a.getAttribute('aria-disabled') === 'true') return;
  e.preventDefault(); e.stopPropagation();
  if (busy) return;
  const g = window.RETRO_GAMES.find((x) => x.id === a.dataset.zip); if (!g) return;
  busy = true; a.classList.add('busy'); a.setAttribute('aria-busy', 'true');
  const lb = a.querySelector('.zl'), was = lb ? lb.textContent : '';
  const T = window.RETRO_I18N[document.documentElement.lang] || window.RETRO_I18N.en;
  if (lb) lb.textContent = T.zipMk || window.RETRO_I18N.en.zipMk;
  try {
    const blob = await build(g), url = URL.createObjectURL(blob), d = document.createElement('a');
    d.href = url; d.download = g.id + '.zip'; document.body.appendChild(d); d.click(); d.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    console.warn('ZIP failed, the bare ROM instead:', err);
    const d = document.createElement('a'); d.href = a.href; d.download = g.file; document.body.appendChild(d); d.click(); d.remove();
  } finally { busy = false; a.classList.remove('busy'); a.removeAttribute('aria-busy'); if (lb) lb.textContent = was; }
}, true);
window.RetroZip = { build };
})();
