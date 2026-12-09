/* =====================================================================
   The board picker at the start of a game (2026-11-10 carrom · crokinole, then botao and icereversi): a card per board —
   its picture, its name and a line on how it plays — 「はじめる」 and 「もどる」. Shared by atlas/games/carrom.js (which
   wraps it with the hand's wobble per board) and atlas/games/icereversi.js (the ice's slide per board).
   AtlasBoardPick(o): o = { lang, list: [look…], cur, name(look), thumb(look) / pick(look) (the picture), desc(look) (the
   line under the name), sub (the line under the title; default: the wobble's), color, click() (a sound), onPick(look),
   onStart(look), onBack(), opts: [{ id, name, desc, on }] (switches under the boards, side by side where they fit, e.g. icereversi's 2 ends and its palace), onOpt(id, on) } → { close }
   ===================================================================== */
(function () {
  'use strict';
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PKTX = {
    title: ['盤を選ぶ', 'Choose a board', '选择棋盘', '選擇棋盤', '보드 선택', 'Elige un tablero', 'Choisis un plateau', 'Escolha um tabuleiro', 'Brett wählen', 'Выбери поле', 'Tahta seç', 'Pilih papan', 'बोर्ड चुनें', 'اختر اللوحة'],
    sub: ['盤ごとに、打つときの揺らぎ（手のぶれ）が少しずつちがうよ', 'Each board gives the flick’s wobble a character of its own', '每个棋盘出手时的晃动都略有不同', '每個棋盤出手時的晃動都略有不同', '보드마다 칠 때의 흔들림이 조금씩 달라', 'Cada tablero da su carácter al temblor del golpe', 'Chaque plateau donne son caractère au tremblé du tir', 'Cada tabuleiro dá seu jeito à oscilação do toque', 'Jedes Brett gibt dem Zittern beim Schnippen seinen Charakter', 'У каждого поля своя дрожь при щелчке', 'Her tahtanın vuruştaki titremesi biraz farklı', 'Tiap papan punya getaran pukulan sendiri', 'हर बोर्ड पर शॉट का कंपन थोड़ा अलग है', 'لكل لوحة طابع مختلف لاهتزاز الضربة'],
    go: ['はじめる', 'Start', '开始', '開始', '시작', 'Empezar', 'Commencer', 'Começar', 'Starten', 'Начать', 'Başla', 'Mulai', 'शुरू करें', 'ابدأ'],
    back: ['もどる', 'Back', '返回', '返回', '돌아가기', 'Volver', 'Retour', 'Voltar', 'Zurück', 'Назад', 'Geri', 'Kembali', 'वापस', 'رجوع'],
  };
  const PKL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const pkT = (a, l) => a[Math.max(0, PKL.indexOf(l))] || a[1];
  // o: { lang, list: [look…], cur, feel: { look: type }, name(look), thumb(look), color, onPick(look), onStart(look), onBack() }
  function BoardPick(o) {
    if (!document.getElementById('bpkCss')) {
      const c = document.createElement('style'); c.id = 'bpkCss';
      c.textContent = `.bpk{position:fixed;inset:0;z-index:96;display:flex;align-items:center;justify-content:center;background:rgba(10,12,22,.5);padding:14px;-webkit-user-select:none;user-select:none}
.bpk-c{background:#fffdf7;border-radius:26px;box-shadow:0 0 0 4px var(--bpk,#2f6fd0),0 18px 50px rgba(0,0,0,.45);padding:16px 16px 14px;width:min(640px,100%);max-height:100%;overflow:auto;color:#1d2133}
.bpk h2{margin:0;font-size:22px;font-weight:900;text-align:center;color:var(--bpk,#2f6fd0)}.bpk .sub{margin:4px 0 12px;font-size:12.5px;font-weight:700;color:#5b6074;text-align:center}
.bpk-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.bpk-g button{display:flex;align-items:center;gap:10px;text-align:left;border:2px solid #e6dcc6;border-radius:16px;background:#fff;padding:7px 9px;font:inherit;cursor:pointer;color:inherit;box-shadow:0 3px 0 #e6dcc6;transition:transform .12s}
.bpk-g button:hover{transform:translateY(-2px)}.bpk-g button[aria-pressed=true]{border-color:var(--bpk,#2f6fd0);box-shadow:0 3px 0 var(--bpk,#2f6fd0);background:#f4f8ff}
.bpk-g .th{flex:none;width:66px;height:46px;border-radius:10px;overflow:hidden;background:#e9dfca}.bpk-g .th img{width:100%;height:100%;object-fit:cover;transform:scale(1.25);display:block}
.bpk-g b{display:block;font-size:14.5px;font-weight:900}.bpk-g small{display:block;font-size:11.5px;font-weight:700;color:#5b6074;line-height:1.35;margin-top:2px}
.bpk-f{display:flex;gap:10px;margin-top:12px}.bpk-f button{flex:1;padding:12px;border:0;border-radius:99px;font:inherit;font-size:17px;font-weight:900;cursor:pointer}
.bpk-f .bk{flex:1;background:#ece6d8;color:#3a3f52;box-shadow:0 3px 0 #d4ccb8}.bpk-f .go{background:#ff5d5d;color:#fff;box-shadow:0 3px 0 #c23b3b}
.bpk-o{display:flex;flex-wrap:wrap;gap:7px;margin-top:11px}.bpk-o button{display:flex;align-items:center;gap:11px;flex:1 1 250px;min-width:0;text-align:left;border:2px solid #e6dcc6;border-radius:14px;background:#fff;padding:8px 12px;font:inherit;color:inherit;cursor:pointer}
.bpk-o .sw{flex:none;position:relative;width:44px;height:26px;border-radius:99px;background:#cfd3dc;transition:background .18s}.bpk-o .sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .18s}
.bpk-o button[aria-checked=true]{border-color:var(--bpk,#2f6fd0)}.bpk-o button[aria-checked=true] .sw{background:var(--bpk,#2f6fd0)}.bpk-o button[aria-checked=true] .sw::after{transform:translateX(18px)}[dir=rtl] .bpk-o button[aria-checked=true] .sw::after{transform:translateX(-18px)}
.bpk-o b{display:block;font-size:14.5px;font-weight:900}.bpk-o small{display:block;font-size:11.5px;font-weight:700;color:#5b6074;line-height:1.35}
@media (max-width:560px){.bpk-g small{display:none}.bpk-g .th{width:52px;height:38px}.bpk-g button{padding:6px 7px;gap:7px}}
@media (min-width:900px) and (min-height:600px) and (hover:hover){.bpk-c{width:min(1120px,82vw);padding:24px 30px 22px;border-radius:30px}.bpk h2{font-size:28px}.bpk .sub{font-size:15px;margin-bottom:16px}
.bpk-g{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.bpk-g button{flex-direction:column;align-items:stretch;gap:10px;padding:10px 10px 14px;border-radius:20px}
.bpk-g .th{width:100%;height:auto;aspect-ratio:16/9;border-radius:14px}.bpk-g .th img{transform:scale(1.3)}.bpk-g b{font-size:20px;padding:0 6px}.bpk-g small{font-size:14px;padding:0 6px}
.bpk-f{max-width:640px;margin:16px auto 0}.bpk-f button{font-size:21px;padding:15px}.bpk-o{max-width:820px;margin:14px auto 0}.bpk-o b{font-size:17px}.bpk-o small{font-size:13.5px}}
@media (min-width:900px) and (min-height:600px) and (hover:hover){.bpk-g.n4{grid-template-columns:repeat(4,minmax(0,1fr))}.bpk-g.n4 .th{aspect-ratio:4/3}.bpk-g.n4 .th img{transform:scale(1.5)}}
@media (min-width:900px) and (max-height:820px) and (hover:hover){.bpk-g .th{aspect-ratio:2/1}.bpk-g{gap:12px}}`;
      document.head.appendChild(c);
    }
    let cur = o.cur;
    const el = document.createElement('div'); el.className = 'bpk'; el.dir = o.lang === 'ar' ? 'rtl' : 'ltr'; if (o.color) el.style.setProperty('--bpk', o.color);
    el.innerHTML = `<div class="bpk-c" role="dialog" aria-label="${esc(pkT(PKTX.title, o.lang))}"><h2>${esc(pkT(PKTX.title, o.lang))}</h2><p class="sub">${esc(o.sub || pkT(PKTX.sub, o.lang))}</p>
      <div class="bpk-g${o.list.length === 4 ? ' n4' : ''}">${o.list.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === cur}"><span class="th"><img src="${o.pick ? o.pick(k) : o.thumb(k)}" alt="" loading="lazy"></span><span><b>${esc(o.name(k))}</b><small>${esc(o.desc ? o.desc(k) : '')}</small></span></button>`).join('')}</div>
      ${(o.opts || []).length ? `<div class="bpk-o">${o.opts.map(q => `<button type="button" role="switch" data-o="${esc(q.id)}" aria-checked="${!!q.on}"><span class="sw"></span><span><b>${esc(q.name)}</b>${q.desc ? `<small>${esc(q.desc)}</small>` : ''}</span></button>`).join('')}</div>` : ''}
      <div class="bpk-f"><button type="button" class="bk">${esc(pkT(PKTX.back, o.lang))}</button><button type="button" class="go">${esc(pkT(PKTX.go, o.lang))} ▶</button></div></div>`;
    ['pointerdown', 'pointermove', 'pointerup'].forEach(k => el.addEventListener(k, e => e.stopPropagation()));
    el.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { if (b.dataset.k === cur) return; cur = b.dataset.k; el.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === cur)); try { o.click && o.click(); } catch (e) {} o.onPick(cur); }; b.ondblclick = () => { close(); o.onStart(cur); }; });
    el.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); try { o.click && o.click(); } catch (e) {} if (o.onOpt) o.onOpt(b.dataset.o, on); }; });
    // Esc = もどる (2026-12-09 user: Esc went back to the card while the picker stayed on screen — the portal's own Esc ran under it)
    const onKey = e => { if (e.key !== 'Escape' || !el.isConnected) return; e.preventDefault(); e.stopImmediatePropagation(); close(); o.onBack(); };
    const close = () => { el.remove(); removeEventListener('keydown', onKey, true); };
    el.querySelector('.go').onclick = () => { close(); o.onStart(cur); };
    el.querySelector('.bk').onclick = () => { close(); o.onBack(); };
    addEventListener('keydown', onKey, true);
    document.body.appendChild(el);
    return { close };
  }
  window.AtlasBoardPick = BoardPick;
  BoardPick.t = pkT;
})();
