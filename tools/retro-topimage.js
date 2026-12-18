#!/usr/bin/env node
/* BITBOX CONSOLE — the top page's picture of it (images/retro.webp, 1200 × 750; index.html thumb of id 'retro').
   こあ2 2026-12-18「TOPページのSSもゲーム画面やカセット・箱が並ぶ豪華な画像にして欲しい」: the portal's own packages (the
   boxes in CSS 3D and the cartridges, exactly as arcade/retro/ draws them) stand in a row on the portal's paper, the cube's
   stripes behind them, the logo at the top left, and under them a strip of real screens, one per title (the shots on the
   backs of the boxes, taken from the ROMs in their emulators), each framed with its console's chip.
   Run from the repository root with a static server on it:
     npx http-server -p 8123 -s -c-1 . &
     NODE_PATH=$(npm root -g) CHROME=/usr/bin/google-chrome node tools/retro-topimage.js
   A new title on the shelves: add it to SHOW (package order, left to right) and SHOTS (its screen), then run again and bump
   retro.webp?v= in index.html. */
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const sharp = (() => { try { return require('sharp'); } catch (e) { return null; } })();
const BASE = process.env.BASE || 'http://localhost:8123/';
const OUT = path.join(__dirname, '..', 'images', 'retro.webp');
// the packages, left to right (the big NEOGEO case in the middle) and how much each is turned
const SHOW = ['pettantan-fc', 'pettantan-md', 'pettantan-ng', 'ghost-sfc', 'ghost-ng'];
// one screen each, under the packages (arcade/retro/images, 640 × 448 from the emulators)
const SHOTS = [['pettantan-fc', 'pettantan-fc-2'], ['pettantan-md', 'pettantan-md-4'], ['pettantan-ng', 'pettantan-ng-5'], ['ghost-sfc', 'ghost-sfc-1'], ['ghost-ng', 'ghost-ng-2']];

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1200, height: 750 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem('aicoding-lang', 'en'); localStorage.setItem('retro-tab', '"all"'); });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('page error:', e.message));
  await p.goto(BASE + 'arcade/retro/'); await p.waitForTimeout(2500);
  await p.evaluate(({ SHOW, SHOTS }) => {
    const css = `
      #tp{position:fixed;inset:0;z-index:999;overflow:hidden;font-family:var(--ui);color:#1d140c;
        background:radial-gradient(circle at 1px 1px,rgba(29,20,12,.10) 1.2px,transparent 1.8px) 0 0/14px 14px,linear-gradient(180deg,#f8f9fb,#e9ebf1)}
      #tp .stripe{position:absolute;left:-10%;right:-10%;top:250px;height:190px;transform:rotate(-12deg);
        background:linear-gradient(180deg,#ffd23f 0 30%,transparent 30% 35%,#ff3d6e 35% 65%,transparent 65% 70%,#22b8e8 70%)}
      #tp .floor{position:absolute;left:4%;right:4%;top:522px;height:34px;border-radius:50%;background:radial-gradient(closest-side,rgba(29,20,12,.28),transparent)}
      #tp .hd{position:absolute;left:40px;top:40px;display:flex;align-items:center;gap:20px}
      #tp .hd .lg{height:82px}#tp .hd .cw{height:38px;filter:drop-shadow(3.5px 3.5px 0 #ff3d6e)}
      #tp .tag{position:absolute;left:44px;top:150px;display:flex;gap:10px}
      #tp .tag span{font-family:'Fredoka',var(--ui);font-weight:700;font-size:17px;letter-spacing:.06em;padding:4px 15px 3px;border-radius:999px;border:2.5px solid #1d140c;box-shadow:0 3px 0 #1d140c;background:#fff}
      #tp .tag span:nth-child(1){background:#ffd23f}#tp .tag span:nth-child(2){background:#22b8e8}
      #tp .row.rack{position:absolute;left:0;right:0;top:0;height:470px;display:block;overflow:visible}
      #tp .pk.slot{position:absolute;bottom:0;display:block;background:none;border:0;box-shadow:none;overflow:visible;border-radius:0;transition:none}
      #tp .pk{position:absolute;bottom:0}
      #tp .pk .pkg{position:relative!important;left:auto!important;bottom:auto!important;transform:none!important}
      #tp .shots{position:absolute;left:22px;right:22px;bottom:20px;display:flex;gap:16px}
      #tp figure{flex:1;margin:0;position:relative;border-radius:12px;border:3px solid #1d140c;box-shadow:0 4px 0 #1d140c;overflow:hidden;background:#000}
      #tp figure img{display:block;width:100%;aspect-ratio:640/448;object-fit:cover;image-rendering:pixelated}
      #tp figure b{position:absolute;left:8px;top:8px;padding:0 9px;border-radius:999px;border:2px solid #1d140c;background:var(--sc);font-family:'Fredoka',var(--ui);font-weight:700;font-size:12px;letter-spacing:.06em;line-height:1.6}`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const tp = document.createElement('div'); tp.id = 'tp';
    const sysOf = (id) => RETRO_SYSTEMS.find((s) => s.id === RETRO_GAMES.find((g) => g.id === id).sys);
    tp.innerHTML = `<i class="stripe"></i><i class="floor"></i>
      <div class="hd"><img class="lg" src="../../bitbox/logo.svg?v=6"><img class="cw" src="images/console-word-ink.svg?v=1"></div>
      <div class="tag"><span>REAL ROMs</span><span>PLAY IN THE BROWSER</span><span>DOWNLOAD</span></div>
      <div class="row rack"></div>
      <div class="shots">${SHOTS.map(([id, f]) => { const S = sysOf(id); return `<figure style="--sc:${S.color}"><img src="images/${f}.webp?v=1"><b>${S.tab}</b></figure>`; }).join('')}</div>`;
    document.body.appendChild(tp);
    // the packages as the portal drew them on its tiles, scaled to one size, standing on a line
    const row = tp.querySelector('.row'), k0 = 1.0;
    const pk = SHOW.map((id) => { const slot = document.querySelector(`.slot[data-id="${id}"]`); const w = document.createElement('div'); w.className = 'pk slot s-' + sysOf(id).id; w.setAttribute('style', slot.getAttribute('style')); w.appendChild(slot.querySelector('.pkg').cloneNode(true)); row.appendChild(w); return w; });
    // scale so the row (with the carts hanging off) fills the width
    const span = pk.map((w) => { const r = w.getBoundingClientRect(); return r.width * (1 + parseFloat(w.style.getPropertyValue('--ov'))); });
    // each pair overlaps the next a little (F); the row's whole width is the steps plus the last pair
    const F = 0.8, ext = span.slice(0, -1).reduce((a, b) => a + b * F, 0) + span[span.length - 1];
    const s = Math.min(1.9, (1200 - 40) / ext), base = 750 - 172 - 36;
    let x = 600 - (ext * s) / 2;
    pk.forEach((w, i) => { w.style.left = x + 'px'; w.style.bottom = (470 - base) + 'px'; w.style.transformOrigin = '0 100%'; w.style.transform = `scale(${s})`; w.style.zIndex = i === 2 ? 5 : (i < 2 ? i + 1 : 5 - i); x += span[i] * s * F; });
  }, { SHOW, SHOTS });
  await p.waitForTimeout(2500);
  const png = await p.screenshot({ type: 'png' });
  await b.close();
  if (sharp) { await sharp(png).resize(1200, 750, { kernel: 'lanczos3' }).webp({ quality: 88 }).toFile(OUT); }
  else { require('fs').writeFileSync(OUT.replace(/\.webp$/, '.png'), png); console.log('(no sharp: wrote a PNG beside it)'); }
  console.log('wrote', OUT);
})();
