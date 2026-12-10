/* =====================================================================
   The board picker at the start of a game (2026-11-10 carrom · crokinole, then botao and icereversi): a card per board —
   its picture, its name and a line on how it plays — 「はじめる」 and 「もどる」. Shared by atlas/games/carrom.js (which
   wraps it with the hand's wobble per board) and atlas/games/icereversi.js (the ice's slide per board).
   AtlasBoardPick(o): o = { lang, list: [look…], cur, name(look), thumb(look) / pick(look) (the picture), desc(look) (the
   line under the name), sub (the line under the title; default: the wobble's), color, click() (a sound), onPick(look),
   onStart(look), onBack(), opts: [{ id, name, desc, on } | { id, name, desc, choices: [{ v, name }], val }] (switches and rows of choices under the boards, side by side where they fit, e.g. icereversi's 2 ends and its palace, carrom's length), onOpt(id, on | v) } → { close, opt(id, { choices, val }) }
   ===================================================================== */
(function () {
  'use strict';
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PKTX = {
    title: ['盤を選ぶ', 'Choose a board', '选择棋盘', '選擇棋盤', '보드 선택', 'Elige un tablero', 'Choisis un plateau', 'Escolha um tabuleiro', 'Brett wählen', 'Выбери поле', 'Tahta seç', 'Pilih papan', 'बोर्ड चुनें', 'اختر اللوحة'],
    sub: ['盤ごとに、打つときの揺らぎ（手のぶれ）が少しずつちがうよ', 'Each board gives the flick’s wobble a character of its own', '每个棋盘出手时的晃动都略有不同', '每個棋盤出手時的晃動都略有不同', '보드마다 칠 때의 흔들림이 조금씩 달라', 'Cada tablero da su carácter al temblor del golpe', 'Chaque plateau donne son caractère au tremblé du tir', 'Cada tabuleiro dá seu jeito à oscilação do toque', 'Jedes Brett gibt dem Zittern beim Schnippen seinen Charakter', 'У каждого поля своя дрожь при щелчке', 'Her tahtanın vuruştaki titremesi biraz farklı', 'Tiap papan punya getaran pukulan sendiri', 'हर बोर्ड पर शॉट का कंपन थोड़ा अलग है', 'لكل لوحة طابع مختلف لاهتزاز الضربة'],
    go: ['はじめる', 'Start', '开始', '開始', '시작', 'Empezar', 'Commencer', 'Começar', 'Starten', 'Начать', 'Başla', 'Mulai', 'शुरू करें', 'ابدأ'],
    tBoard: ['盤', 'Board', '棋盘', '棋盤', '보드', 'Tablero', 'Plateau', 'Tabuleiro', 'Brett', 'Поле', 'Tahta', 'Papan', 'बोर्ड', 'اللوحة'],
    tOpt: ['オプション', 'Options', '选项', '選項', '옵션', 'Opciones', 'Options', 'Opções', 'Optionen', 'Опции', 'Seçenekler', 'Opsi', 'विकल्प', 'الخيارات'],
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
.bpk-o{display:flex;flex-wrap:wrap;gap:7px;margin-top:11px}.bpk-o>button{display:flex;align-items:center;gap:11px;flex:1 1 250px;min-width:0;text-align:left;border:2px solid #e6dcc6;border-radius:14px;background:#fff;padding:8px 12px;font:inherit;color:inherit;cursor:pointer}
.bpk-o .sw{flex:none;position:relative;width:44px;height:26px;border-radius:99px;background:#cfd3dc;transition:background .18s}.bpk-o .sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .18s}
.bpk-o>button[aria-checked=true]{border-color:var(--bpk,#2f6fd0)}.bpk-o>button[aria-checked=true] .sw{background:var(--bpk,#2f6fd0)}.bpk-o>button[aria-checked=true] .sw::after{transform:translateX(18px)}[dir=rtl] .bpk-o>button[aria-checked=true] .sw::after{transform:translateX(-18px)}
.bpk-o b{display:block;font-size:14.5px;font-weight:900}.bpk-o small{display:block;font-size:11.5px;font-weight:700;color:#5b6074;line-height:1.35}
.bpk-q{display:flex;flex-direction:column;gap:7px;flex:1 1 250px;min-width:0;border:2px solid #e6dcc6;border-radius:14px;background:#fff;padding:9px 12px 10px}.bpk-q>span{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 8px}
.bpk-q .bpk-sg{display:flex;gap:3px;padding:3px;border-radius:12px;background:#f0ece3}.bpk-q .bpk-sg button{flex:1 1 0;min-width:0;padding:7px 4px;border:0;border-radius:9px;background:transparent;font:inherit;font-size:13.5px;font-weight:900;color:#4a4f63;cursor:pointer;line-height:1.2;transition:background .15s,color .15s}
.bpk-q .qd{display:block;font-size:11.5px;font-weight:700;color:#5b6074;line-height:1.4;min-height:2.8em}.bpk-q .bpk-sg button[aria-pressed=true]{background:var(--bpk,#2f6fd0);color:#fff;box-shadow:0 2px 0 rgba(0,0,0,.18)}.bpk-q .bpk-sg button:not([aria-pressed=true]):hover{background:#e6e1d5}
@media (max-width:560px){.bpk-g small{display:none}.bpk-g .th{width:52px;height:38px}.bpk-g button{padding:6px 7px;gap:7px}}
.bpk-t{display:none}.bpk-cap{display:none}
@media (max-width:560px){.bpk-g{gap:8px}.bpk-g button{flex-direction:column;align-items:stretch;gap:5px;padding:6px 6px 8px;border-radius:15px}.bpk-g .th{width:100%;height:auto;aspect-ratio:2/1;border-radius:10px}.bpk-g .th img{transform:scale(1.3)}.bpk-g b{font-size:14px;line-height:1.25;text-align:center;padding:0 2px}
.bpk-cap{display:block;margin:9px 2px 0;padding:8px 11px;border-radius:12px;background:#f2f6fc;font-size:12.5px;font-weight:700;line-height:1.45;color:#3a4160;min-height:3.4em;box-sizing:border-box}.bpk-cap b{color:var(--bpk,#2f6fd0);margin-inline-end:6px}}
@media (max-width:560px) and (max-height:640px){.bpk-g .th{aspect-ratio:5/2}.bpk-g{gap:6px}.bpk .sub{margin-bottom:9px}}
@media (max-width:560px),(max-height:500px){.bpk.tb .bpk-t{display:flex;gap:4px;margin:0 0 11px;padding:4px;border-radius:99px;background:#ece9e2}
.bpk-t button{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:8px 6px;border:0;border-radius:99px;background:transparent;font:inherit;font-size:15px;font-weight:900;color:#5b6074;cursor:pointer;transition:background .15s,color .15s}
.bpk-t button[aria-selected=true]{background:#fff;color:var(--bpk,#2f6fd0);box-shadow:0 2px 6px rgba(20,30,60,.16)}
.bpk-t i{font-style:normal;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:99px;background:var(--bpk,#2f6fd0);color:#fff;font-size:12px;line-height:20px;text-align:center}.bpk-t i:empty{display:none}
.bpk.tb .bpk-p{display:grid}.bpk.tb .bpk-p>*{grid-area:1/1}.bpk.tb .bpk-p>[hidden]{visibility:hidden;pointer-events:none}.bpk.tb .bpk-pb[hidden]{display:block!important}.bpk.tb .bpk-o[hidden]{display:flex!important}
.bpk.tb .bpk-o{margin-top:0;flex-direction:column;gap:9px}.bpk.tb .bpk-o>button,.bpk.tb .bpk-q{flex:none;padding:12px 13px}.bpk.tb .bpk-q .bpk-sg button{padding:9px 4px;font-size:14.5px}.bpk.tb .bpk-o b{font-size:15.5px}.bpk.tb .bpk-o small{font-size:12.5px;margin-top:2px}}
@media (max-height:500px) and (min-width:561px){.bpk{padding:8px}.bpk-c{width:min(780px,100%);padding:10px 16px 10px;border-radius:22px}.bpk h2{font-size:19px}.bpk .sub{margin:1px 0 7px;font-size:12px}.bpk.tb .bpk-t{margin-bottom:8px;padding:3px}.bpk-t button{padding:5px 6px;font-size:14px}
.bpk-g{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.bpk-g .th{width:58px;height:40px}.bpk-g button{padding:5px 7px}.bpk-g b{font-size:13.5px}.bpk-g small{font-size:11px}
.bpk.tb .bpk-o{flex-direction:row;gap:7px;align-items:flex-start}.bpk.tb .bpk-o>button,.bpk.tb .bpk-q{flex:1 1 0;align-items:flex-start;padding:9px 10px}.bpk.tb .bpk-q{align-items:stretch}.bpk.tb .bpk-q .bpk-sg button{padding:6px 4px;font-size:13px}.bpk.tb .bpk-o .sw{margin-top:1px}.bpk.tb .bpk-o b{font-size:14px}.bpk.tb .bpk-o small{font-size:11.5px}.bpk-f{margin-top:9px}.bpk-f button{padding:8px;font-size:16px}}
@media (min-width:900px) and (min-height:600px) and (hover:hover){.bpk-c{width:min(1120px,82vw);padding:24px 30px 22px;border-radius:30px}.bpk h2{font-size:28px}.bpk .sub{font-size:15px;margin-bottom:16px}
.bpk-g{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.bpk-g button{flex-direction:column;align-items:stretch;gap:10px;padding:10px 10px 14px;border-radius:20px}
.bpk-g .th{width:100%;height:auto;aspect-ratio:16/9;border-radius:14px}.bpk-g .th img{transform:scale(1.3)}.bpk-g b{font-size:20px;padding:0 6px}.bpk-g small{font-size:14px;padding:0 6px}
.bpk-f{max-width:640px;margin:16px auto 0}.bpk-f button{font-size:21px;padding:15px}.bpk-o{max-width:820px;margin:14px auto 0}.bpk-o b{font-size:17px}.bpk-o small{font-size:13.5px}.bpk-q .bpk-sg button{font-size:15px;padding:8px 4px}}
@media (min-width:900px) and (min-height:600px) and (hover:hover){.bpk-g.n4{grid-template-columns:repeat(4,minmax(0,1fr))}.bpk-g.n4 .th{aspect-ratio:4/3}.bpk-g.n4 .th img{transform:scale(1.5)}}
@media (min-width:900px) and (max-height:820px) and (hover:hover){.bpk-g .th{aspect-ratio:2/1}.bpk-g{gap:12px}}`;
      document.head.appendChild(c);
    }
    let cur = o.cur;
    // phones (and short landscape screens): the boards and the switches under them are two tabs, 盤 | オプション
    // (2026-12-10 ユーザー「スマホは盤とオプションの2タブ構成にして見やすく」). Both panes share one grid cell so the card keeps
    // its height when the tab changes; the オプション tab carries the number of switches that are on. Wider screens show both, as before.
    const tabs = (o.opts || []).length > 0;
    // an option is a switch ({ on }) or a row of choices ({ choices: [{ v, name }], val }: the length of the match, golf's holes…)
    const segHtml = q => q.choices.map(c => `<button type="button" data-v="${esc(c.v)}" data-d="${esc(c.d || '')}" aria-pressed="${String(c.v) === String(q.val)}">${esc(c.name)}</button>`).join('');
    const qdOf = q => { const c = q.choices.find(x => String(x.v) === String(q.val)); return c && c.d ? c.d : ''; };   // (the chosen one's line under the row)
    const optHtml = q => q.choices ? `<div class="bpk-q" data-q="${esc(q.id)}" role="group" aria-label="${esc(q.name)}"><span><b>${esc(q.name)}</b>${q.desc ? `<small>${esc(q.desc)}</small>` : ''}</span><div class="bpk-sg">${segHtml(q)}</div>${q.choices.some(c => c.d) ? `<small class="qd">${esc(qdOf(q))}</small>` : ''}</div>`
      : `<button type="button" role="switch" data-o="${esc(q.id)}" aria-checked="${!!q.on}"><span class="sw"></span><span><b>${esc(q.name)}</b>${q.desc ? `<small>${esc(q.desc)}</small>` : ''}</span></button>`;
    const el = document.createElement('div'); el.className = 'bpk'; el.dir = o.lang === 'ar' ? 'rtl' : 'ltr'; if (o.color) el.style.setProperty('--bpk', o.color);
    el.innerHTML = `<div class="bpk-c" role="dialog" aria-label="${esc(pkT(PKTX.title, o.lang))}"><h2>${esc(pkT(PKTX.title, o.lang))}</h2><p class="sub">${esc(o.sub || pkT(PKTX.sub, o.lang))}</p>
      ${tabs ? `<div class="bpk-t" role="tablist"><button type="button" role="tab" data-t="b" aria-selected="true">${esc(pkT(PKTX.tBoard, o.lang))}</button><button type="button" role="tab" data-t="o" aria-selected="false">${esc(pkT(PKTX.tOpt, o.lang))}<i></i></button></div>` : ''}
      <div class="bpk-p"><div class="bpk-pb"><div class="bpk-g${o.list.length === 4 ? ' n4' : ''}">${o.list.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === cur}"><span class="th"><img src="${o.pick ? o.pick(k) : o.thumb(k)}" alt="" loading="lazy"></span><span><b>${esc(o.name(k))}</b><small>${esc(o.desc ? o.desc(k) : '')}</small></span></button>`).join('')}</div>${o.desc ? '<p class="bpk-cap"></p>' : ''}</div>
      ${tabs ? `<div class="bpk-o">${o.opts.map(optHtml).join('')}</div>` : ''}</div>
      <div class="bpk-f"><button type="button" class="bk">${esc(pkT(PKTX.back, o.lang))}</button><button type="button" class="go">${esc(pkT(PKTX.go, o.lang))} ▶</button></div></div>`;
    ['pointerdown', 'pointermove', 'pointerup'].forEach(k => el.addEventListener(k, e => e.stopPropagation()));
    if (tabs) el.classList.add('tb');
    // the picked board's line (phones hide it on the cards: it shows once, under the grid)
    const cap = () => { const c = el.querySelector('.bpk-cap'); if (c) c.innerHTML = `<b>${esc(o.name(cur))}</b>${esc(o.desc(cur))}`; };
    const count = () => { const i = el.querySelector('.bpk-t i'); if (i) { const n = el.querySelectorAll('[data-o][aria-checked=true]').length; i.textContent = n ? n : ''; } };
    let curTab = 'b';
    const mq = tabs ? matchMedia('(max-width:560px),(max-height:500px)') : null;
    // wide screens show both panes: [hidden] only applies while the tabs are on screen
    const panes = () => { const pb = el.querySelector('.bpk-pb'), po = el.querySelector('.bpk-o'), on = mq && mq.matches; if (pb) pb.hidden = on && curTab !== 'b'; if (po) po.hidden = on && curTab !== 'o'; };
    const tab = t => { curTab = t; el.querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-selected', x.dataset.t === t)); panes(); };
    el.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { if (b.dataset.t === curTab) return; try { o.click && o.click(); } catch (e) {} tab(b.dataset.t); }; });
    if (mq) { panes(); mq.addEventListener ? mq.addEventListener('change', panes) : mq.addListener(panes); }
    cap(); count();
    el.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { if (b.dataset.k === cur) return; cur = b.dataset.k; el.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === cur)); cap(); try { o.click && o.click(); } catch (e) {} o.onPick(cur); }; b.ondblclick = () => { close(); o.onStart(cur); }; });
    el.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); count(); try { o.click && o.click(); } catch (e) {} if (o.onOpt) o.onOpt(b.dataset.o, on); }; });
    const segWire = w => w.querySelectorAll('.bpk-sg [data-v]').forEach(b => { b.onclick = () => { if (b.getAttribute('aria-pressed') === 'true') return; w.querySelectorAll('.bpk-sg [data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); const qd = w.querySelector('.qd'); if (qd) qd.textContent = b.dataset.d || ''; try { o.click && o.click(); } catch (e) {} if (o.onOpt) o.onOpt(w.dataset.q, b.dataset.v); }; });
    el.querySelectorAll('[data-q]').forEach(segWire);
    // a choice whose list follows another (ボタンサッカー: the rule's own lengths): opt(id, { choices, val })
    const opt = (id, q) => { const w = [...el.querySelectorAll('[data-q]')].find(x => x.dataset.q === id); if (!w) return; q = Object.assign({ choices: [] }, q); w.querySelector('.bpk-sg').innerHTML = segHtml(q); const qd = w.querySelector('.qd'); if (qd) qd.textContent = qdOf(q); segWire(w); };
    // Esc = もどる (2026-12-09 user: Esc went back to the card while the picker stayed on screen — the portal's own Esc ran under it)
    const onKey = e => { if (e.key !== 'Escape' || !el.isConnected) return; e.preventDefault(); e.stopImmediatePropagation(); close(); o.onBack(); };
    const close = () => { el.remove(); removeEventListener('keydown', onKey, true); if (mq) mq.removeEventListener ? mq.removeEventListener('change', panes) : mq.removeListener(panes); };
    el.querySelector('.go').onclick = () => { close(); o.onStart(cur); };
    el.querySelector('.bk').onclick = () => { close(); o.onBack(); };
    addEventListener('keydown', onKey, true);
    document.body.appendChild(el);
    return { close, opt };
  }
  window.AtlasBoardPick = BoardPick;
  BoardPick.t = pkT;
})();
