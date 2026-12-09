/* 実績・キャラ図鑑の2ペイン（ポータルのミッションの作り直しと同じ形）— パズルの共通部品（2026-12-09）
   ユーザー「他のパズルゲームなども同様のレイアウトで実績や図鑑を作り直して欲しい。テーマはもちろんそのゲームの特色を引き継いで」
   PC: 左に見出し（アバター・ゲーム名・題・数）と種類のリスト（色タイル＋バー）と受け取れるコイン、右に選んだ種類の帯（大きなタイル・
   メダルの点・コイン・輪）と同じ高さのカード。× はPCでは枠の角に半分はみ出す（案1）。スマホ: 同じ部品を縦に、種類はタイルの横並び。
   色と飾りはゲームのもの：テーマ色（--acc / --acc2 / --card / --soft / --text / --mute）と、帯の模様（o.motif：そのゲームの盤の形）。
   AxBook.ach(o) / AxBook.zk(o) / AxBook.book(o)（ガチャの景品の図鑑：キャラ・スタンプ・床など）：o はゲーム側の部品（openModal・t・medal・achList など。下の各関数の先頭を参照）。見た目は axbook.css。 */
(function () {
'use strict';
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const W = {
  wait: ['受け取れるコイン', 'Coins to claim', '可领取的金币', '可領取的金幣', '받을 수 있는 코인', 'Monedas por recoger', 'Pièces à récupérer', 'Moedas para resgatar', 'Abholbereite Münzen', 'Монеты к получению', 'Alınacak jetonlar', 'Koin yang bisa diambil', 'लेने लायक सिक्के', 'عملات للاستلام'],
  mine: ['もってる', 'Owned', '已拥有', '已擁有', '보유', 'Tengo', 'Obtenus', 'Tenho', 'Besitz', 'Есть', 'Sahip', 'Dimiliki', 'मेरे पास', 'لديّ'],
  chars: ['キャラ', 'Characters', '角色', '角色', '캐릭터', 'Personajes', 'Personnages', 'Personagens', 'Figuren', 'Персонажи', 'Karakterler', 'Karakter', 'किरदार', 'الشخصيات'],
  claim: ['受け取る', 'Claim', '领取', '領取', '받기', 'Recoger', 'Récupérer', 'Resgatar', 'Abholen', 'Забрать', 'Al', 'Ambil', 'लें', 'استلم'],
  claimAll: ['まとめて受け取る', 'Claim all', '全部领取', '全部領取', '모두 받기', 'Recoger todo', 'Tout récupérer', 'Resgatar tudo', 'Alle abholen', 'Забрать всё', 'Hepsini al', 'Ambil semua', 'सब लें', 'استلم الكل'],
  soon: ['もうすぐ達成', 'Almost there', '即将达成', '即將達成', '곧 달성', 'Casi lo tienes', 'Presque', 'Quase lá', 'Fast geschafft', 'Почти готово', 'Az kaldı', 'Hampir tercapai', 'लगभग पूरा', 'اقتربت'],
  use: ['使う', 'Use', '使用', '使用', '사용', 'Usar', 'Utiliser', 'Usar', 'Benutzen', 'Использовать', 'Kullan', 'Pakai', 'इस्तेमाल करें', 'استخدم'],
  using: ['使用中', 'In use', '使用中', '使用中', '사용 중', 'En uso', 'Utilisé', 'Em uso', 'In Benutzung', 'Используется', 'Kullanımda', 'Dipakai', 'इस्तेमाल में', 'قيد الاستخدام'],
  all: ['すべて', 'All', '全部', '全部', '전체', 'Todo', 'Tout', 'Tudo', 'Alle', 'Все', 'Tümü', 'Semua', 'सभी', 'الكل'],
  none: ['まだ持っていません', 'None yet', '还没有', '還沒有', '아직 없어요', 'Aún no hay', 'Rien pour l’instant', 'Nada ainda', 'Noch nichts', 'Пока нет', 'Henüz yok', 'Belum ada', 'अभी कुछ नहीं', 'لا شيء بعد'],
  lineup: ['ラインナップ', 'Lineup', '奖品阵容', '獎品陣容', '라인업', 'Premios', 'Les lots', 'Prêmios', 'Die Preise', 'Призы', 'Ödüller', 'Daftar hadiah', 'इनाम', 'الجوائز'],
  got2: ['集めた数', 'Collected', '已收集', '已收集', '모은 수', 'Conseguidos', 'Obtenus', 'Coletados', 'Gesammelt', 'Собрано', 'Toplanan', 'Terkumpul', 'जमा किए', 'المجموعة'],
  rates: ['出る確率', 'Drop rates', '出现概率', '出現機率', '등장 확률', 'Probabilidades', 'Probabilités', 'Probabilidades', 'Chancen', 'Шансы', 'Çıkma oranları', 'Peluang', 'मिलने की संभावना', 'نسب الظهور'],
  got: ['受け取り済み', 'Claimed', '已领取', '已領取', '받음', 'Recogido', 'Récupéré', 'Resgatado', 'Abgeholt', 'Получено', 'Alındı', 'Sudah diambil', 'ले लिया', 'تم الاستلام'],
};
const wt = (k, lang) => { const L = W[k]; let i = LANGS.indexOf(lang); if (i < 0) i = LANGS.indexOf(String(lang).split('-')[0]); return L[i < 0 ? 1 : i]; };

// the kinds' colours: the same meaning in every game (stages = the game's own colour)
const COL = { c: 'var(--acc)', s: '#e9a91c', p: '#e9a91c', l: '#ef7d3a', d: '#3a8fe0', k: '#ec5a4a', t: '#17a9b8', e: '#17a9b8', coll: '#9a6ff0' };
const RCOL = { UR: '#b07ad6', SSR: '#e09b12', SR: '#8f9bb0', R: '#3f9ee6', N: '#7d9488', SP: '#20a8bf' };
const TIER = ['#c98d4f', '#9fa9b8', '#e2b235', '#9a6ff0'];

// the band's pattern: each game's own board, drawn once as a mask (the colour comes from the kind)
const MOTIF = {
  hito: '<g fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round"><path d="M14 84C30 22 62 18 78 54S124 98 150 30" stroke-width="7"/><path d="M150 30 172 14" stroke-width="3" stroke-dasharray="1 9"/></g><g><circle cx="14" cy="84" r="8"/><circle cx="46" cy="33" r="5"/><circle cx="78" cy="54" r="5"/><circle cx="116" cy="80" r="5"/><circle cx="150" cy="30" r="8"/></g>',
  hashi: '<g stroke="#000" stroke-linecap="round" fill="none"><path d="M40 24H112M40 32H112" stroke-width="4"/><path d="M28 40V84" stroke-width="4"/><path d="M128 40V72M136 40V72" stroke-width="4"/><path d="M44 96H118" stroke-width="4"/></g><g fill="none" stroke="#000" stroke-width="5"><circle cx="28" cy="28" r="12"/><circle cx="132" cy="28" r="12"/><circle cx="28" cy="96" r="12"/><circle cx="132" cy="86" r="12"/></g>',
  loop: '<g>' + [0, 1, 2, 3, 4, 5, 6].map(x => [0, 1, 2, 3, 4].map(y => `<circle cx="${12 + x * 26}" cy="${8 + y * 26}" r="3.2"/>`).join('')).join('') + '</g><path d="M38 8H90V34H142V86H64V60H38Z" fill="none" stroke="#000" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>',
  hive: (() => { let s = ''; const h = (x, y, f) => { const r = 15, p = [...Array(6)].map((_, i) => { const a = Math.PI / 180 * (60 * i - 30); return (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1); }).join(' '); s += `<polygon points="${p}" ${f ? 'fill="#000"' : 'fill="none" stroke="#000" stroke-width="3.6"'}/>`; };
    [[28, 20, 0], [54, 20, 0], [80, 20, 1], [106, 20, 0], [41, 43, 0], [67, 43, 1], [93, 43, 0], [119, 43, 0], [28, 66, 0], [54, 66, 0], [80, 66, 0], [106, 66, 1], [132, 66, 0], [67, 89, 0], [93, 89, 0], [119, 89, 0]].forEach(([x, y, f]) => h(x, y, f)); return s; })(),
  bars: '<g fill="#000"><rect x="6" y="18" width="168" height="9" rx="3"/><rect x="6" y="86" width="168" height="9" rx="3"/>' + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${12 + i * 24}" y="4" width="8" height="104" rx="4"/>`).join('') + '</g><g fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"><circle cx="160" cy="56" r="9"/><path d="M160 65v30M160 80h8M160 89h6"/></g>',
  pop: (() => { let s = ''; [[0, 0, 1], [1, 0, 1], [2, 0, 0], [3, 0, 1], [4, 0, 1], [5, 0, 0], [0, 1, 1], [1, 1, 0], [2, 1, 1], [3, 1, 1], [4, 1, 0], [5, 1, 1], [0, 2, 1], [1, 2, 1], [2, 2, 1], [3, 2, 0], [4, 2, 1], [5, 2, 1]]
    .forEach(([x, y, f]) => { if (f) s += `<rect x="${8 + x * 28}" y="${10 + y * 32}" width="24" height="26" rx="7"/>`; }); return s + '<g fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"><path d="M64 8l-5-6M80 8l5-6M72 5V0M148 8l-5-6M164 8l5-6M156 5V0"/></g>'; })(),
  cross: (() => { const C = 20, P = 22, X = 26, Y = 2, g = ['N+N=N', '+ - +', 'N-N=N', '= = =', 'N+N=N']; let s = '';   // a little math cross: boxes, + − =
    g.forEach((row, y) => [...row].forEach((ch, x) => { const cx = X + x * P, cy = Y + y * P, m = cx + C / 2, n = cy + C / 2;
      if (ch === 'N') s += (x + y) % 3 === 1 ? `<rect x="${cx}" y="${cy}" width="${C}" height="${C}" rx="5"/>` : `<rect x="${cx + 1.5}" y="${cy + 1.5}" width="${C - 3}" height="${C - 3}" rx="4.5" fill="none" stroke="#000" stroke-width="3"/>`;
      else if (ch === '+') s += `<path d="M${m - 6} ${n}h12M${m} ${n - 6}v12" stroke="#000" stroke-width="3.6" stroke-linecap="round"/>`;
      else if (ch === '-') s += `<path d="M${m - 6} ${n}h12" stroke="#000" stroke-width="3.6" stroke-linecap="round"/>`;
      else if (ch === '=') s += `<path d="M${m - 6} ${n - 3.5}h12M${m - 6} ${n + 3.5}h12" stroke="#000" stroke-width="3.4" stroke-linecap="round"/>`; }));
    return s; })(),
  sudoku: (() => { let s = '<rect x="40" y="4" width="104" height="104" rx="8" fill="none" stroke="#000" stroke-width="4.5"/><path d="M74.7 4v104M109.3 4v104M40 38.7h104M40 73.3h104" stroke="#000" stroke-width="2.2"/>';   // a 3×3 box: digits as pencil dots, one cell filled
    [[0, 0, 1], [2, 0, 3], [1, 1, 5], [0, 2, 2], [2, 2, 4]].forEach(([x, y, n]) => { for (let k = 0; k < n; k++) s += `<circle cx="${51 + x * 34.7 + (k % 3) * 6.5}" cy="${15 + y * 34.7 + ((k / 3) | 0) * 7}" r="2.3"/>`; });
    return s + '<rect x="79" y="77.5" width="26" height="26" rx="4"/>'; })(),
  speed: '<g fill="#000"><rect x="6" y="22" width="40" height="6" rx="3"/><rect x="18" y="44" width="30" height="6" rx="3"/><rect x="2" y="66" width="44" height="6" rx="3"/><rect x="22" y="88" width="24" height="6" rx="3"/></g><g fill="none" stroke="#000"><rect x="62" y="8" width="96" height="96" rx="8" stroke-width="4.5"/><path d="M110 8v96M62 56h96" stroke-width="4"/><path d="M86 8v96M134 8v96M62 32h96M62 80h96" stroke-width="2"/></g><g><rect x="90" y="12" width="16" height="16" rx="3"/><rect x="138" y="60" width="16" height="16" rx="3"/><rect x="66" y="84" width="16" height="16" rx="3"/></g><path d="M126 14 112 40h11l-4 22 17-30h-11z" stroke="#000" stroke-width="2" stroke-linejoin="round"/>',   // a 4×4 grid racing by
  void: '<g fill="none" stroke="#000"><circle cx="98" cy="58" r="16" stroke-width="7"/><circle cx="98" cy="58" r="30" stroke-width="2.4"/><circle cx="98" cy="58" r="46" stroke-width="1.6" stroke-dasharray="3 6"/></g><circle cx="98" cy="58" r="7"/><g><path d="M24 22l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4z"/><path d="M150 96l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z"/><circle cx="40" cy="92" r="2.4"/><circle cx="160" cy="20" r="2"/><circle cx="16" cy="60" r="1.8"/></g>',
  neon: '<g stroke="#000" stroke-linecap="round" fill="none"><path d="M6 30H56L56 88H118L118 22H170" stroke-width="4.5" stroke-linejoin="round"/><path d="M46 20 66 40M46 98 66 78M108 98 128 78M108 12 128 32" stroke-width="7"/></g><circle cx="6" cy="30" r="6"/><circle cx="170" cy="22" r="7" fill="none" stroke="#000" stroke-width="3"/>',
};
const moCache = {};
function motifUrl(k) {
  if (!MOTIF[k]) return 'none';
  return moCache[k] || (moCache[k] = `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 112">${MOTIF[k]}</svg>`)}')`);   // (single quotes: it goes in a style attribute)
}
function ring(f) {   // a smooth ring, the done part in the kind's colour
  const r = 25, c = 2 * Math.PI * r, d = Math.max(0, Math.min(1, f)) * c;
  return `<svg class="axrg" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="${r}" class="b"/><circle cx="30" cy="30" r="${r}" class="v" stroke-dasharray="${d.toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 30 30)"/></svg>`;
}
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg>';
const tile = (ic, big) => `<i class="axti${big ? ' axbig' : ''}">${/^\s*<svg/.test(ic) ? ic : `<svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>`}</i>`;   // (the inside of a 24×24 line icon, or a whole svg)
const st = {};   // the chosen tab, by game
const avH = o => (typeof o.av === 'function' ? o.av() : o.av) || '';   // (a function: redrawn after the icon changes in the book)

/* o: open(html, cls), $, $$, esc, t, lang, game (its name), av (avatar html), motif, groups (ACH_GROUPS), tabIc(k) → svg inside,
   list(), owed(a), claimed(a), medal(a, big), name(a), COIN, fmtN, coinPill(), claim(ids, el), after(), tap(), tab (optional),
   extra(tab) → html above the cards, cards(tab) → false to show only the extra (a kind whose medals sit in the extra's own rows),
   col(k) → the kind's colour, tabProg(k) → [done, total] for a kind without achievements, noCoin (no coins to claim: side() in their place, bandSum(mine) in the band, rw(a) the card's reward) */
function ach(o) {
  const { $, $$, esc, t } = o, key = o.motif || 'x', A0 = o.list();
  if (o.tab) st[key] = o.tab;
  if (!st[key]) { const p = A0.find(a => o.owed(a) > 0); st[key] = p ? o.groups.find(g => g[1].includes(p.g))[0] : o.groups[0][0]; }
  o.open(`<div class="axw"><aside class="axside"><div class="axhd"><span class="axav pav" id="axAv">${avH(o)}</span><div class="axht"><small>${esc(o.game || '')}</small><h3>${esc(t('a.title'))}</h3><span class="axhc"><span class="axcnt num" id="achCnt"></span><span id="achPill"></span></span></div></div>
      <div class="axtabs" id="achTabs" role="tablist"></div><div class="axwt" id="achWait"></div></aside>
    <section class="axmain"><div class="axhero" id="achHero"></div><div class="axbody" id="achBody"></div></section></div>`, 'ach axb' + (o.cls ? ' ' + o.cls : ''));
  const draw = () => {
    const A = o.list(), pend = A.filter(a => o.owed(a) > 0), tab = st[key], G = o.groups.find(g => g[0] === tab)[1], mine = A.filter(a => G.includes(a.g)), cof = k => (o.col && o.col(k)) || COL[k] || 'var(--acc)', col = cof(tab);
    $('#achCnt').innerHTML = `${A.filter(a => a.done).length}<small>/${A.length}</small>`;
    $('#achTabs').style.setProperty('--cols', o.groups.length <= 4 ? o.groups.length : Math.ceil(o.groups.length / 2));
    $('#achTabs').innerHTML = o.groups.map(([k, gs]) => { const n0 = A.filter(a => gs.includes(a.g)), pg = o.tabProg && o.tabProg(k), n = pg ? { length: pg[1] } : n0, d = pg ? pg[0] : n0.filter(a => a.done).length, dot = n0.some(a => o.owed(a) > 0);
      return `<button type="button" role="tab" data-k="${k}" class="axtab${k === tab ? ' on' : ''}" style="--pc:${cof(k)}" aria-selected="${k === tab}" title="${esc(t('at.' + k))}">${tile(o.tabIc(k))}<span class="axtl"><b>${esc(t('at.' + k))}</b><span class="axtb"><span class="axbar"><i style="width:${(d / Math.max(1, n.length) * 100).toFixed(1)}%"></i></span><small class="num">${d}/${n.length}</small></span></span>${dot ? '<i class="dot"></i>' : ''}</button>`; }).join('');
    const sum = pend.reduce((s, a) => s + o.owed(a), 0);
    $('#achWait').innerHTML = o.noCoin ? (o.side ? o.side() : '') : `<button type="button" class="axwait${pend.length ? ' on' : ''}" id="achAll"${pend.length ? '' : ' disabled'}>${o.COIN}<span><small>${esc(wt('wait', o.lang()))}</small><b class="num">+${o.fmtN(sum)}</b></span>${pend.length ? `<em>${esc(t('a.claimAll'))}</em>` : ''}</button>`;
    $('#achPill').innerHTML = o.coinPill ? o.coinPill() : '';
    const pg = o.tabProg && o.tabProg(tab), d = pg ? pg[0] : mine.filter(a => a.done).length, nT = pg ? pg[1] : mine.length, coins = mine.reduce((s, a) => s + a.coins, 0);
    $('#achHero').innerHTML = `<div class="axband" style="--pc:${col};--mo:${motifUrl(o.motif)}">${tile(o.tabIc(tab), true)}<div class="axbt"><b>${esc(t('at.' + tab))}</b>
        <span class="axdots">${mine.length > 40 ? '' : mine.map(a => `<i style="--tc:${TIER[Math.min(3, a.tier | 0)]}" class="${a.done ? 'on' : ''}"></i>`).join('')}</span>${o.noCoin ? (o.bandSum ? o.bandSum(mine) : '') : `<span class="axsum">${o.COIN}<b class="num">${o.fmtN(coins)}</b></span>`}</div>
        <span class="axring">${ring(d / Math.max(1, nT))}<b class="num">${d}<small>/${nT}</small></b></span></div>`;
    const soon = mine.filter(a => !a.done).sort((x, y) => y.v / y.n - x.v / x.n)[0];
    const order = mine.slice().sort((x, y) => (r => r(y) - r(x))(a => o.owed(a) > 0 ? 3 : a === soon ? 2 : !a.done ? 1 : 0));
    const sc = $('#achBody').scrollTop;
    $('#achBody').innerHTML = `${o.extra ? o.extra(tab) || '' : ''}${o.cards && !o.cards(tab) ? '' : `<div class="axgrid">${order.map(a => card(o, a, a === soon)).join('')}</div>`}<p class="axnote">${esc(t('a.coinNote'))}</p>`;
    $('#achBody').scrollTop = sc;
    $$('#achTabs button').forEach(b => b.onclick = () => { if (st[key] === b.dataset.k) return; st[key] = b.dataset.k; if (o.tap) o.tap(); draw(); $('#achBody').scrollTop = 0; });
    $$('#achWait [data-k], #achBody [data-k]').forEach(b => b.onclick = () => { if (!o.groups.some(g => g[0] === b.dataset.k)) return; st[key] = b.dataset.k; if (o.tap) o.tap(); draw(); $('#achBody').scrollTop = 0; });
    $$('#achBody [data-claim]').forEach(b => b.onclick = () => { o.claim([b.dataset.claim], b); draw(); o.after(); });
    const all = $('#achAll'); if (all && pend.length) all.onclick = () => { o.claim(o.list().filter(a => o.owed(a) > 0).map(a => a.id), all); draw(); o.after(); };
  };
  draw();
}
// one achievement as a card: the medal, its name, the bar, then the reward (or the claim button)
function card(o, a, soon) {
  const { esc, t } = o, ready = o.owed(a) > 0, got = a.done && o.claimed(a);
  return `<div class="axc${a.done ? ' done' : ' lock'}${ready ? ' ready' : ''}${got ? ' got' : ''}${soon ? ' axsn' : ''}">${soon ? `<em class="axsoon">${esc(t('a.soon'))}</em>` : ''}${got ? `<i class="axgot" title="${esc(t('a.got'))}">${CHECK}</i>` : ''}
    <span class="axmd">${o.medal(a, true)}</span><b class="axn">${esc(o.name(a))}</b>
    <span class="axp">${a.done ? '' : `<span class="axbar"><i style="width:${Math.max(2, a.v / a.n * 100).toFixed(1)}%"></i></span><small class="num">${a.v}/${a.n}</small>`}</span>
    ${ready ? `<button type="button" class="btn go sm axclaim" data-claim="${a.id}">${o.COIN}<span>${esc(t('a.claim'))}</span><b class="num">+${o.fmtN(o.owed(a))}</b></button>` : o.rw ? o.rw(a) : `<span class="axrw${got ? ' got' : ''}">${got ? esc(t('a.got')) : `${o.COIN}<b class="num">${o.fmtN(a.coins)}</b>`}</span>`}</div>`;
}

/* o: as for ach (open, $, $$, esc, t, lang, game, av, motif, COIN, fmtN, coinPill, claim, owed, claimed, medal, after) and
   SC, RORD, rarityOf(i), ownedMap(), myIcon(), chImg(i, cls), rar(r), talk(i, el), gacha() (opens it), list() (the achievements),
   skin: null or { thumb(id), name(id), worn(), owned(), count, title, note, book(el, redraw) }, icons: { chars, skin } (svg inside) */
const zs = {};
function zk(o) {
  const { $, $$, esc, t, SC } = o, key = o.motif || 'x', s = zs[key] || (zs[key] = { mode: 'prof', rar: 'all', sel: -1 }), lang = o.lang();
  o.open(`<div class="axw"><aside class="axside"><div class="axhd"><span class="axav pav" id="axAv">${avH(o)}</span><div class="axht"><small>${esc(o.game || '')}</small><h3>${esc(t('zk.title'))}</h3><span class="axhc"><span class="axcnt num" id="zkCnt"></span>${o.coinPill()}</span></div></div>
      <div class="axtabs" id="zkTabs" role="tablist"></div><div class="axwt"><button type="button" class="btn go axga" id="zkGa">${esc(t('ga.btn'))}</button></div></aside>
    <section class="axmain"><div class="axhero" id="zkHero"></div><div class="axbody" id="zkBody"></div></section></div>`, 'axb zkx' + (o.cls ? ' ' + o.cls : ''));
  $('#zkGa').onclick = () => o.gacha();
  const draw = () => {
    const own = o.ownedMap(), cur = o.myIcon(), RO = SC.list;
    if (s.mode !== 'skin' || !o.skin) s.mode = 'prof';
    const all = RO.map((d, i) => i).filter(i => o.rarityOf(i) !== 'SP'), have = all.filter(i => own[i]).length;
    const sk = o.skin, skOwn = sk ? sk.owned() : {}, skHave = sk ? Object.keys(skOwn).filter(id => skOwn[id]).length : 0;
    const tabs = [['prof', wt('chars', lang), o.icons.chars, '#9a6ff0', have, all.length], ...(sk ? [['skin', sk.title, o.icons.skin, 'var(--acc)', skHave, sk.count]] : [])];
    { const av = $('#axAv'), h = avH(o); if (av && av._h !== h) { av._h = h; av.innerHTML = h; } }
    $('#zkCnt').innerHTML = s.mode === 'skin' ? `${skHave}<small>/${sk.count}</small>` : `${have}<small>/${all.length}</small>`;
    $('#zkTabs').style.setProperty('--cols', tabs.length);
    $('#zkTabs').innerHTML = tabs.map(([k, l, ic, col, d, n]) => `<button type="button" role="tab" data-k="${k}" class="axtab${k === s.mode ? ' on' : ''}" style="--pc:${col}" aria-selected="${k === s.mode}">${tile(ic)}<span class="axtl"><b>${esc(l)}</b><span class="axtb"><span class="axbar"><i style="width:${(d / Math.max(1, n) * 100).toFixed(1)}%"></i></span><small class="num">${d}/${n}</small></span></span></button>`).join('');
    $$('#zkTabs button').forEach(b => b.onclick = () => { if (s.mode === b.dataset.k) return; s.mode = b.dataset.k; draw(); $('#zkBody').scrollTop = 0; });
    if (s.mode === 'skin') {
      const wi = sk.worn();
      $('#zkHero').innerHTML = `<div class="axband zkb" style="--pc:var(--acc);--mo:${motifUrl(o.motif)}"><span class="zkpic sk">${sk.thumb(wi)}</span><div class="axbt"><b>${esc(sk.name(wi))}</b><span class="zkdesc">${esc(sk.note)}</span></div>
        <span class="axring">${ring(skHave / Math.max(1, sk.count))}<b class="num">${skHave}<small>/${sk.count}</small></b></span></div>`;
      sk.book($('#zkBody'), draw); return;
    }
    let ids = s.rar === 'all' || s.rar === 'mine' ? RO.map((d, i) => i).filter(i => o.rarityOf(i) !== 'SP' || own[i]) : SC.byRarity(s.rar);
    if (s.rar === 'mine') ids = ids.filter(i => own[i]).sort((x, y) => o.RORD.indexOf(o.rarityOf(x)) - o.RORD.indexOf(o.rarityOf(y)) || x - y);
    if (s.sel < 0 || !own[s.sel]) s.sel = cur >= 0 ? cur : (ids.find(i => own[i]) ?? -1);
    const sel = s.sel, sr = sel >= 0 ? o.rarityOf(sel) : 'N', scol = RCOL[sr] || RCOL.N;
    $('#zkHero').innerHTML = sel >= 0 && own[sel] ? `<div class="axband zkb r-${sr}" style="--pc:${scol};--mo:${motifUrl(o.motif)}"><span class="zkpic">${o.chImg(sel, 'big')}</span><div class="axbt"><span class="zkmeta">${o.rar(sr)}<small class="num">No.${String(sel + 1).padStart(3, '0')} · ×${own[sel]}</small></span><b>${esc(SC.name(sel, lang))}</b><em class="zkttl">${esc(SC.title(sel, lang))}</em><span class="zkdesc">${esc(SC.desc(sel, lang))}</span></div>
        <span class="zkset">${cur === sel ? `<span class="zknow">${CHECK}${esc(t('zk.current'))}</span>` : `<button type="button" class="btn go sm" id="zkSet">${esc(t('ga.set'))}</button>`}</span></div>`
      : `<div class="axband zkb" style="--pc:#9a6ff0;--mo:${motifUrl(o.motif)}">${tile(o.icons.chars, true)}<div class="axbt"><b>${esc(t('zk.title'))}</b><span class="zkdesc">${esc(t('zk.none'))}</span></div></div>`;
    const cnt = r => { const L = r === 'mine' ? all.filter(i => own[i]) : r === 'all' ? all : SC.byRarity(r).filter(i => o.rarityOf(i) !== 'SP'); return r === 'mine' ? `${L.length}` : `${L.filter(i => own[i]).length}/${L.length}`; };
    const rew = o.list().filter(a => a.g === 'coll' && /^(ic|rar)/.test(a.id)).map(a => card(o, a, false)).join('');
    const sc = $('#zkBody').scrollTop;
    $('#zkBody').innerHTML = `<div class="zkchips">${['mine', 'all', ...o.RORD].map(r => `<button type="button" data-r="${r}" class="zkc${r === s.rar ? ' on' : ''}" style="--pc:${RCOL[r] || 'var(--acc)'}"><b>${r === 'mine' ? esc(wt('mine', lang)) : r === 'all' ? esc(t('zk.all')) : r}</b><small class="num">${cnt(r)}</small></button>`).join('')}</div>
      ${ids.length ? `<div class="zkg">${ids.map(i => own[i] ? `<button type="button" data-i="${i}" class="zkcell r-${o.rarityOf(i)}${i === cur ? ' eq' : ''}${i === sel ? ' sel' : ''}" style="--pc:${RCOL[o.rarityOf(i)] || RCOL.N}" title="${esc(SC.name(i, lang))}">${o.chImg(i)}<span class="zkr">${o.rarityOf(i)}</span>${own[i] > 1 ? `<span class="cnt num">×${own[i]}</span>` : ''}${i === cur ? `<i class="zkeq">${CHECK}</i>` : ''}</button>` : `<button type="button" disabled class="zkcell sil">${o.chImg(i)}<span class="no num">${i + 1}</span></button>`).join('')}</div>` : `<p class="axnote zkempty">${esc(t('zk.none'))}</p>`}
      <div class="zkrw"><h4 class="zkrh">${esc(t('zk.rew'))}</h4><div class="axgrid">${rew}</div></div>`;
    $('#zkBody').scrollTop = sc;
    { const zi = $('#zkHero .zkpic'); if (zi && sel >= 0 && own[sel]) { zi.style.cursor = 'pointer'; zi.onclick = () => o.talk(sel, zi); } }
    $$('#zkBody .zkchips button').forEach(b => b.onclick = () => { s.rar = b.dataset.r; draw(); $('#zkBody').scrollTop = 0; });
    $$('#zkBody .zkg button[data-i]').forEach(b => b.onclick = () => { s.sel = +b.dataset.i; draw(); });
    $$('#zkBody [data-claim]').forEach(b => b.onclick = () => { o.claim([b.dataset.claim], b); draw(); o.after(); });
    const set = $('#zkSet'); if (set) set.onclick = () => { SC.setIcon(sel); draw(); o.after(); };
  };
  draw();
}
/* the collection (gacha prizes by kind: characters, stamps, floors, backgrounds…) in the same two panes.
   o: open, $, $$, esc, t, lang, game, av, motif, cls, title, coinPill() (optional), gacha {label, go} (optional), tab (optional),
   tabs() → [{k, label, ic, col, sil (unowned shown as a silhouette), items: [{id, n (how many owned, 0 = not yet), r (rarity), img(big), name, no}]}],
   rars: [[label, colour]] by r, act(k, it) → null | {on, go()} (use it: icon / floor / background) */
const bs = {};
function book(o) {
  const { $, $$, esc, t } = o, key = o.motif || 'x', s = bs[key] || (bs[key] = { k: null, rar: 'all', sel: {} }), lang = o.lang();
  if (o.tab) s.k = o.tab;
  o.open(`<div class="axw"><aside class="axside"><div class="axhd"><span class="axav pav" id="axAv">${avH(o)}</span><div class="axht"><small>${esc(o.game || '')}</small><h3>${esc(o.title)}</h3><span class="axhc"><span class="axcnt num" id="bkCnt"></span>${o.coinPill ? o.coinPill() : ''}</span></div></div>
      <div class="axtabs" id="bkTabs" role="tablist"></div><div class="axwt">${o.gacha ? `<button type="button" class="btn go axga" id="bkGa">${esc(o.gacha.label)}</button>` : ''}</div></aside>
    <section class="axmain"><div class="axhero" id="bkHero"></div><div class="axbody" id="bkBody"></div></section></div>`, 'axb zkx bkx' + (o.cls ? ' ' + o.cls : ''));
  if (o.gacha) $('#bkGa').onclick = () => o.gacha.go();
  const R = r => o.rars[r] || o.rars[0];
  const draw = () => {
    const T = o.tabs(); if (!T.some(x => x.k === s.k)) s.k = T[0].k;
    const tb = T.find(x => x.k === s.k), its = tb.items, has = it => it.n > 0, nHave = x => x.items.filter(has).length;
    { const av = $('#axAv'), h = avH(o); if (av && av._h !== h) { av._h = h; av.innerHTML = h; } }
    $('#bkCnt').innerHTML = `${T.reduce((a, x) => a + nHave(x), 0)}<small>/${T.reduce((a, x) => a + x.items.length, 0)}</small>`;
    $('#bkTabs').style.setProperty('--cols', T.length);
    $('#bkTabs').innerHTML = T.map(x => { const d = nHave(x), n = x.items.length; return `<button type="button" role="tab" data-k="${x.k}" class="axtab${x.k === s.k ? ' on' : ''}" style="--pc:${x.col}" aria-selected="${x.k === s.k}">${tile(x.ic)}<span class="axtl"><b>${esc(x.label)}</b><span class="axtb"><span class="axbar"><i style="width:${(d / Math.max(1, n) * 100).toFixed(1)}%"></i></span><small class="num">${d}/${n}</small></span></span></button>`; }).join('');
    $$('#bkTabs button').forEach(b => b.onclick = () => { if (s.k === b.dataset.k) return; s.k = b.dataset.k; s.rar = 'all'; draw(); $('#bkBody').scrollTop = 0; });
    const actOf = it => o.act ? o.act(s.k, it) : null;
    let sel = its.find(it => it.id === s.sel[s.k] && has(it)) || its.find(it => has(it) && (actOf(it) || {}).on) || its.find(has);
    const d = nHave(tb), n = its.length, rg = `<span class="axring">${ring(d / Math.max(1, n))}<b class="num">${d}<small>/${n}</small></b></span>`;
    if (sel) {
      const a = actOf(sel), [rl, rc] = R(sel.r);
      $('#bkHero').innerHTML = `<div class="axband zkb bkb" style="--pc:${rc};--mo:${motifUrl(o.motif)}"><span class="zkpic bkpic">${sel.img(true)}</span><div class="axbt"><span class="zkmeta"><span class="zkr bkr">${esc(rl)}</span><small class="num">${esc(sel.no || '')}${sel.n > 1 ? ` · ×${sel.n}` : ''}</small></span><b>${esc(sel.name || '')}</b>
        ${a ? `<span class="zkset">${a.on ? `<span class="zknow">${CHECK}${esc(wt('using', lang))}</span>` : `<button type="button" class="btn go sm" id="bkUse">${esc(wt('use', lang))}</button>`}</span>` : ''}</div>${rg}</div>`;
      const u = $('#bkUse'); if (u) u.onclick = () => { a.go(); draw(); };
    } else $('#bkHero').innerHTML = `<div class="axband zkb bkb" style="--pc:${tb.col};--mo:${motifUrl(o.motif)}">${tile(tb.ic, true)}<div class="axbt"><b>${esc(tb.label)}</b><span class="zkdesc">${esc(wt('none', lang))}</span></div>${rg}</div>`;
    const rs = [...new Set(its.map(it => it.r))].sort((x, y) => y - x);
    if (s.rar !== 'all' && s.rar !== 'mine' && !rs.includes(+s.rar)) s.rar = 'all';
    const pick = r => r === 'all' ? its : r === 'mine' ? its.filter(has) : its.filter(it => it.r === +r);
    const L = pick(s.rar).slice().sort((x, y) => s.rar === 'mine' ? y.r - x.r || 0 : 0);
    const sc = $('#bkBody').scrollTop;
    $('#bkBody').innerHTML = `<div class="zkchips">${['mine', 'all', ...rs].map(r => { const P = pick(r); return `<button type="button" data-r="${r}" class="zkc${String(r) === String(s.rar) ? ' on' : ''}" style="--pc:${typeof r === 'number' ? R(r)[1] : 'var(--acc)'}"><b>${r === 'mine' ? esc(wt('mine', lang)) : r === 'all' ? esc(wt('all', lang)) : esc(R(r)[0])}</b><small class="num">${r === 'mine' ? P.length : `${P.filter(has).length}/${P.length}`}</small></button>`; }).join('')}</div>
      ${L.length ? `<div class="zkg bkg bk-${s.k}">${L.map(it => { if (!has(it)) return `<button type="button" disabled class="zkcell sil${tb.sil ? ' shade' : ''}">${tb.sil ? it.img(false) : '<b class="bkq">?</b>'}<span class="no num">${esc(it.no || '')}</span></button>`;
        const [rl, rc] = R(it.r), on = (actOf(it) || {}).on; return `<button type="button" data-i="${esc(String(it.id))}" class="zkcell${on ? ' eq' : ''}${sel && it.id === sel.id ? ' sel' : ''}" style="--pc:${rc}" title="${esc(it.name || '')}">${it.img(false)}<span class="zkr">${esc(rl)}</span>${it.n > 1 ? `<span class="cnt num">×${it.n}</span>` : ''}${on ? `<i class="zkeq">${CHECK}</i>` : ''}</button>`; }).join('')}</div>` : `<p class="axnote zkempty">${esc(wt('none', lang))}</p>`}`;
    $('#bkBody').scrollTop = sc;
    $$('#bkBody .zkchips button').forEach(b => b.onclick = () => { s.rar = b.dataset.r; draw(); $('#bkBody').scrollTop = 0; });
    $$('#bkBody .zkg button[data-i]').forEach(b => b.onclick = () => { s.sel[s.k] = its.find(it => String(it.id) === b.dataset.i).id; draw(); });
  };
  draw();
}
/* the gacha (2026-12-09 ユーザー「パズルゲームのガチャ画面も今回テコ入れしたような雰囲気にあうリッチなUIにして欲しい」): the same two panes.
   The side: who + the machine on a stage (the band's pattern behind it) + the game's own pull buttons; the main: the lineup band
   (the top prizes, a silhouette until owned, the collected ring), the rates as rows (chip · % · a bar of the chance · collected of
   that rarity), the kinds (characters / skins / stamps …) and the notes. The pulls and the reveal stay the game's (same ids).
   o: open(html, cls), $, $$, esc, t, lang, game, av, motif, cls, title, coinPill(), machine (html), btns (html: #ga1 / #ga10 …),
   note10, rates [[r, p]], rcol(r) (colour), rar(r) (chip html), prog(r) → [have, total] (or null), total() → [have, total],
   feat() → [{ img, r, own, name, sil? (html instead of a silhouette of img) }] (the lineup, up to 6), kinds() → [{ label, have, total, ic? }], notes [text], zk { label, go } */
let gLast = null;
function gacha(o) {
  const { $, $$, esc, t } = o, lang = o.lang();
  o.open(`<div class="axw axgw"><aside class="axside"><div class="axhd"><span class="axav pav" id="axAv">${avH(o)}</span><div class="axht"><small>${esc(o.game || '')}</small><h3>${esc(o.title)}</h3><span class="axhc"><span class="axcnt num" id="gaCnt"></span><span id="gaPill"></span></span></div></div>
      <div class="axgst" style="--mo:${motifUrl(o.motif)}"><i class="axgsh"></i>${o.machine || ''}</div>
      <div class="axgbx">${o.btns || ''}${o.note10 ? `<p class="axgn">${o.note10}</p>` : ''}</div></aside>
    <section class="axmain"><div class="axhero" id="gaHero"></div><div class="axbody"><div id="gaRes" class="axgres"></div><div id="gaList"></div></div></section></div>`, 'axb axgacha' + (o.cls ? ' ' + o.cls : ''));
  if (o.opened) o.opened();
  const draw = () => {
    if (!$('#gaHero')) return;
    const [h, n] = o.total(), RC = r => (o.rcol && o.rcol(r)) || RCOL[r] || 'var(--acc)';
    { const av = $('#axAv'), x = avH(o); if (av && av._h !== x) { av._h = x; av.innerHTML = x; } }
    $('#gaCnt').innerHTML = `${h}<small>/${n}</small>`;
    $('#gaPill').innerHTML = o.coinPill ? o.coinPill() : '';
    const F = o.feat ? o.feat() : [];
    $('#gaHero').innerHTML = `<div class="axband axgband" style="--pc:var(--acc);--mo:${motifUrl(o.motif)}"><div class="axbt"><b>${esc(wt('lineup', lang))}</b>
        <span class="axgfl">${F.map((f, k) => `<span class="axgf${f.own ? '' : ' sil'}" style="--rc:${RC(f.r)};animation-delay:${k * .06}s" title="${esc(f.own ? f.name || '' : '？？？')}">${!f.own && f.sil ? f.sil : f.img}<em>${f.r}</em></span>`).join('')}</span></div>
        <span class="axring">${ring(h / Math.max(1, n))}<b class="num">${h}<small>/${n}</small></b></span></div>`;
    const top = Math.max(...o.rates.map(([, p]) => p));
    const rows = o.rates.map(([r, p]) => { const pg = o.prog ? o.prog(r) : null;
      return `<div class="axgr" style="--rc:${RC(r)}"><span class="axgrc">${o.rar ? o.rar(r) : `<span class="axgrar">${esc(r)}</span>`}</span><b class="num axgp">${(p * 100).toFixed(p < .01 ? 1 : 1)}<small>%</small></b>
        <span class="axgch"><i style="width:${Math.max(3, Math.sqrt(p / top) * 100).toFixed(1)}%"></i></span>
        ${pg ? `<span class="axgh"><span class="axbar" style="--pc:${RC(r)}"><i style="width:${(pg[0] / Math.max(1, pg[1]) * 100).toFixed(1)}%"></i></span><small class="num">${pg[0]}/${pg[1]}</small></span>` : ''}</div>`; }).join('');
    const K = o.kinds ? o.kinds() : [];
    $('#gaList').innerHTML = `<h4 class="axgt">${esc(o.ratesLabel || wt('rates', lang))}<small>${esc(wt('got2', lang))}</small></h4><div class="axgrs">${rows}</div>
      ${K.length ? `<div class="axgk">${K.map(k => `<div class="axgki">${k.ic ? tile(k.ic) : ''}<span><small>${esc(k.label)}</small><b class="num">${k.have}<small>/${k.total}</small></b></span><span class="axbar"><i style="width:${(k.have / Math.max(1, k.total) * 100).toFixed(1)}%"></i></span></div>`).join('')}</div>` : ''}
      ${(o.notes || []).filter(Boolean).map(x => `<p class="axnote">${x}</p>`).join('')}
      ${o.zk ? `<button type="button" class="btn ghost sm axgzk" id="gaZk">${esc(typeof o.zk.label === 'function' ? o.zk.label() : o.zk.label)}</button>` : ''}`;
    const z = $('#gaZk'); if (z && o.zk) z.onclick = () => o.zk.go();
  };
  gLast = draw; draw();
}
// after a pull (the reveal closed): the counts, the lineup, the ring
const gachaUpdate = () => { if (gLast) try { gLast(); } catch (e) {} };
window.AxBook = { ach, zk, book, gacha, gachaUpdate, motifUrl, ring, COL, RCOL, TIER, word: wt };
})();
