/* 旅のパスポート (Travel Passport, 2026-12-01 — 改善提案 C2)
   Each game gets a stamp the first time it is played, on the page of the region where it was born (the map's four regions:
   アジア · ヨーロッパ · 中東・アフリカ · アメリカ, worldmap.js regionOf on the game's home pin). A full page wins that region's
   limited frame (art.js TRAVEL: f-trasia · f-treurope · f-trmea · f-tramericas — not in the gacha or the shop).
   Where it shows: the home's card (#sb, app.js renderSB → AtlasStamps.card), a button on the map's region chips (worldmap.js),
   a little stamp on the map's pins, and a banner (AtlasMissions.toast) when a stamp or a region is new.
   Saved in W (localStorage 'atlas-v1', synced with the account): W.st = { g: { <game id>: time first stamped }, r: { <region>: time won } }.
   Played = the missions' rule (missions.js ST().touched): P[id].touched or a play counted in W.plays.
   The regions are a fixed table (REG below, made from mapdata.js) so the home card needs no map data; a new game on the map
   needs adding here (a game missing from the table falls back to its pin once mapdata.js is loaded).
   Contract: AtlasStamps.init(ctx) (the same ctx as AtlasMissions) · sync() · open(region) · card(el) · has(id) · count() */
(() => {
  const REG = {
    asia: ['carrom', 'chaturaji', 'chess', 'floe', 'gallery', 'gbmj', 'go', 'golf', 'gomoku', 'guandan', 'hanafuda', 'hashi', 'icereversi', 'jailbreak', 'janggi', 'ludo', 'mines', 'molereversi', 'neonmirror', 'nobiru', 'pearl', 'riichi', 'samegame', 'shanghai', 'shogi', 'slither', 'speedsudoku', 'vanished', 'xiangqi'],
    europe: ['agon', 'potion', 'baccarat', 'blackhole', 'blackjack', 'camp', 'checkers', 'diamond', 'domino', 'dots', 'foxgeese', 'hex', 'hitofude', 'latrunculi', 'peg', 'quilt', 'reversi', 'solitaire', 'sudoku', 'tafl', 'ugolki', 'zeroone'],
    mea: ['alquerque', 'backgammon', 'fanorona', 'hitblow', 'mancala', 'morris', 'senet', 'ur'],
    americas: ['amazons', 'botao', 'breakthrough', 'bridge', 'connect4', 'crokinole', 'cube4', 'hearts', 'hockey', 'hotaru', 'konane', 'liarsdice', 'mathcross', 'patolli', 'poker', 'sumcross', 'uttt'],
  };
  const ORDER = ['asia', 'europe', 'mea', 'americas'];
  const COL = { asia: '#e8584a', europe: '#4a6ad8', mea: '#d8823c', americas: '#26a8b0' };
  const TX = {
    ja: { t: '旅のパスポート', sub: 'ゲームを初めて遊ぶと、そのゲームが生まれた地域のページにスタンプ。地域のスタンプを全部集めると限定フレーム！', st: 'スタンプ', nw: 'スタンプGET!', full: '{r}制覇！', rw: '全部集めると限定フレーム「{f}」', rwGot: '限定フレーム「{f}」をGET！ きせかえで付けられます', left: 'あと{n}', tap: 'まだのスタンプをタップすると、そのゲームを遊べます', map: '地図で見る', home: 'あと{n}個で{r}制覇', homeAll: 'ぜんぶのスタンプを集めた！' },
    en: { t: 'Travel Passport', sub: 'Play a game for the first time and the page of the region it comes from gets a stamp. Fill a region\'s page to win a limited frame!', st: 'stamps', nw: 'New stamp!', full: '{r} complete!', rw: 'Fill this page: limited frame “{f}”', rwGot: 'Limited frame “{f}” won! Wear it from Style', left: '{n} to go', tap: 'Tap a missing stamp to play that game', map: 'See on the map', home: '{n} more to complete {r}', homeAll: 'Every stamp collected!' },
    zh: { t: '旅行护照', sub: '第一次玩某款游戏，它诞生地区的那一页就会盖上印章。集齐一个地区的全部印章，即可获得限定头像框！', st: '印章', nw: '获得新印章！', full: '{r}全部集齐！', rw: '集齐本页：限定头像框「{f}」', rwGot: '已获得限定头像框「{f}」！可在装扮中佩戴', left: '还差{n}个', tap: '点击还没有的印章，就能玩那款游戏', map: '在地图上查看', home: '再集{n}个即可集齐{r}', homeAll: '全部印章已集齐！' },
    'zh-TW': { t: '旅行護照', sub: '第一次玩某款遊戲，它誕生地區的那一頁就會蓋上印章。集齊一個地區的全部印章，即可獲得限定頭像框！', st: '印章', nw: '獲得新印章！', full: '{r}全部集齊！', rw: '集齊本頁：限定頭像框「{f}」', rwGot: '已獲得限定頭像框「{f}」！可在裝扮中佩戴', left: '還差{n}個', tap: '點選還沒有的印章，就能玩那款遊戲', map: '在地圖上查看', home: '再集{n}個即可集齊{r}', homeAll: '全部印章已集齊！' },
    ko: { t: '여행 여권', sub: '게임을 처음 플레이하면 그 게임이 태어난 지역 페이지에 스탬프가 찍혀요. 한 지역의 스탬프를 모두 모으면 한정 프레임!', st: '스탬프', nw: '새 스탬프!', full: '{r} 완성!', rw: '이 페이지를 채우면: 한정 프레임 「{f}」', rwGot: '한정 프레임 「{f}」 획득! 꾸미기에서 장착할 수 있어요', left: '{n}개 남음', tap: '아직 없는 스탬프를 누르면 그 게임을 플레이할 수 있어요', map: '지도에서 보기', home: '{n}개 더 모으면 {r} 완성', homeAll: '모든 스탬프를 모았어요!' },
    es: { t: 'Pasaporte de viaje', sub: 'Juega a un juego por primera vez y la página de su región recibe un sello. ¡Completa una región y gana un marco limitado!', st: 'sellos', nw: '¡Nuevo sello!', full: '¡{r} completa!', rw: 'Completa esta página: marco limitado «{f}»', rwGot: '¡Marco limitado «{f}» conseguido! Póntelo en Estilo', left: 'faltan {n}', tap: 'Toca un sello que falte para jugar a ese juego', map: 'Ver en el mapa', home: '{n} más para completar {r}', homeAll: '¡Todos los sellos reunidos!' },
    fr: { t: 'Passeport de voyage', sub: 'Jouez à un jeu pour la première fois et la page de sa région reçoit un tampon. Remplissez une région pour gagner un cadre limité !', st: 'tampons', nw: 'Nouveau tampon !', full: '{r} : complet !', rw: 'Remplissez cette page : cadre limité « {f} »', rwGot: 'Cadre limité « {f} » obtenu ! À porter depuis Style', left: 'encore {n}', tap: 'Touchez un tampon manquant pour jouer à ce jeu', map: 'Voir sur la carte', home: 'Encore {n} pour compléter {r}', homeAll: 'Tous les tampons réunis !' },
    pt: { t: 'Passaporte de viagem', sub: 'Jogue um jogo pela primeira vez e a página da região dele ganha um carimbo. Complete uma região e ganhe uma moldura limitada!', st: 'carimbos', nw: 'Novo carimbo!', full: '{r} completa!', rw: 'Complete esta página: moldura limitada “{f}”', rwGot: 'Moldura limitada “{f}” conquistada! Use-a em Estilo', left: 'faltam {n}', tap: 'Toque num carimbo que falta para jogar esse jogo', map: 'Ver no mapa', home: 'Mais {n} para completar {r}', homeAll: 'Todos os carimbos reunidos!' },
    de: { t: 'Reisepass', sub: 'Spiele ein Spiel zum ersten Mal, und die Seite seiner Heimatregion bekommt einen Stempel. Fülle eine Region und gewinne einen limitierten Rahmen!', st: 'Stempel', nw: 'Neuer Stempel!', full: '{r} komplett!', rw: 'Fülle diese Seite: limitierter Rahmen „{f}“', rwGot: 'Limitierter Rahmen „{f}“ gewonnen! Unter Stil anlegen', left: 'noch {n}', tap: 'Tippe auf einen fehlenden Stempel, um das Spiel zu spielen', map: 'Auf der Karte ansehen', home: 'Noch {n} bis {r} komplett', homeAll: 'Alle Stempel gesammelt!' },
    hi: { t: 'यात्रा पासपोर्ट', sub: 'कोई खेल पहली बार खेलें, और उसके क्षेत्र के पन्ने पर स्टैम्प लग जाएगा। किसी क्षेत्र के सारे स्टैम्प जुटाएँ और सीमित फ़्रेम पाएँ!', st: 'स्टैम्प', nw: 'नया स्टैम्प!', full: '{r} पूरा!', rw: 'यह पन्ना भरें: सीमित फ़्रेम "{f}"', rwGot: 'सीमित फ़्रेम "{f}" मिला! इसे स्टाइल में पहनें', left: '{n} बाकी', tap: 'जो स्टैम्प नहीं है उसे छूकर वह खेल खेलें', map: 'नक्शे पर देखें', home: '{r} पूरा करने के लिए {n} और', homeAll: 'सारे स्टैम्प इकट्ठे हो गए!' },
    ar: { t: 'جواز السفر', sub: 'العب لعبة لأول مرة فتُختم صفحة المنطقة التي وُلدت فيها. أكمل صفحة منطقة لتربح إطارًا محدودًا!', st: 'أختام', nw: 'ختم جديد!', full: 'اكتملت {r}!', rw: 'أكمل هذه الصفحة: إطار محدود «{f}»', rwGot: 'ربحت الإطار المحدود «{f}»! ارتدِه من المظهر', left: 'بقي {n}', tap: 'المس ختمًا ناقصًا لتلعب تلك اللعبة', map: 'عرض على الخريطة', home: '{n} أخرى لإكمال {r}', homeAll: 'جمعت كل الأختام!' },
    ru: { t: 'Паспорт путешественника', sub: 'Сыграйте в игру впервые — и на странице её региона появится штамп. Соберите регион целиком и получите особую рамку!', st: 'штампов', nw: 'Новый штамп!', full: '{r}: собрано!', rw: 'Заполните страницу: особая рамка «{f}»', rwGot: 'Особая рамка «{f}» получена! Наденьте её в разделе «Стиль»', left: 'ещё {n}', tap: 'Нажмите на пустой штамп, чтобы сыграть в эту игру', map: 'Показать на карте', home: 'Ещё {n} — и {r} собрана', homeAll: 'Все штампы собраны!' },
    id: { t: 'Paspor Perjalanan', sub: 'Mainkan sebuah gim untuk pertama kali dan halaman wilayah asalnya mendapat cap. Penuhi satu wilayah untuk mendapat bingkai terbatas!', st: 'cap', nw: 'Cap baru!', full: '{r} lengkap!', rw: 'Penuhi halaman ini: bingkai terbatas “{f}”', rwGot: 'Bingkai terbatas “{f}” didapat! Pakai dari Gaya', left: 'kurang {n}', tap: 'Ketuk cap yang belum ada untuk memainkan gim itu', map: 'Lihat di peta', home: '{n} lagi untuk melengkapi {r}', homeAll: 'Semua cap terkumpul!' },
    tr: { t: 'Seyahat Pasaportu', sub: 'Bir oyunu ilk kez oyna, doğduğu bölgenin sayfasına damga basılsın. Bir bölgeyi doldur, sınırlı çerçeveyi kazan!', st: 'damga', nw: 'Yeni damga!', full: '{r} tamamlandı!', rw: 'Bu sayfayı doldur: sınırlı çerçeve “{f}”', rwGot: 'Sınırlı çerçeve “{f}” kazanıldı! Stil bölümünden tak', left: '{n} kaldı', tap: 'Eksik bir damgaya dokunup o oyunu oyna', map: 'Haritada gör', home: '{r} için {n} kaldı', homeAll: 'Tüm damgalar toplandı!' },
  };
  // the passport: a navy booklet with a gold globe
  const BOOK = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="6" width="42" height="54" rx="6" fill="#1f3a6e"/><rect x="10" y="4" width="42" height="54" rx="6" fill="#2f5aa8"/><rect x="10" y="4" width="7" height="54" rx="3" fill="#24498c"/>
    <circle cx="33" cy="27" r="11" fill="none" stroke="#ffd25a" stroke-width="2.6"/><ellipse cx="33" cy="27" rx="4.6" ry="11" fill="none" stroke="#ffd25a" stroke-width="2"/><path d="M22 27h22M24 21h18M24 33h18" stroke="#ffd25a" stroke-width="2" fill="none"/>
    <rect x="23" y="44" width="20" height="3.4" rx="1.7" fill="#ffd25a"/><circle cx="50" cy="50" r="9" fill="#ff6a5a" stroke="#fff" stroke-width="2.4"/><path d="M45.8 50.2l3 3 5.6-6" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : '');
  let C = null, ov = null, page = null, fresh = new Set(), mapP = null;
  const X = () => TX[C.lang()] || TX.en;
  const lang = () => (TX[C.lang()] ? C.lang() : 'en');
  const label = r => (window.AtlasMap && AtlasMap.label ? AtlasMap.label(r, C.lang()) : r);
  const fid = r => (window.AtlasArt && AtlasArt.TRAVEL && AtlasArt.TRAVEL[r]) || 'f-tr' + r;
  const fname = r => { const it = window.AtlasArt && AtlasArt.byId && AtlasArt.byId(fid(r)); return it ? (it.name[C.lang()] || it.name.en) : ''; };
  const fimg = r => `<img src="../images/atlas/frame/${fid(r).slice(2)}.webp?v=1" alt="">`;
  const G = id => C.games.find(g => g.id === id);
  const gn = id => { const g = G(id); return g ? C.gname(g) : id; };
  // the region of a game: the table, else its home pin (once mapdata.js is loaded)
  function regOf(id) {
    for (const r of ORDER) if (REG[r].includes(id)) return r;
    const d = window.ATLAS_MAP_DATA && ATLAS_MAP_DATA[id];
    return d && window.AtlasMap && AtlasMap.regionOf ? AtlasMap.regionOf(d.p[d.h]) : null;
  }
  // the games on each page (games of the portal only, in the order of their names)
  function pages() {
    const P = { asia: [], europe: [], mea: [], americas: [] };
    C.games.forEach(g => { const r = regOf(g.id); if (r && P[r]) P[r].push(g.id); });
    const L = C.lang();
    ORDER.forEach(r => P[r].sort((a, b) => gn(a).localeCompare(gn(b), L)));
    return P;
  }
  function data() { const W = C.W(); W.st = W.st || {}; W.st.g = W.st.g || {}; W.st.r = W.st.r || {}; return W.st; }
  const touched = id => { const W = C.W(), P = C.P() || {}; return !!(P[id] && P[id].touched) || !!(W.plays && W.plays[id] && W.plays[id].n > 0); };
  const has = id => { const W = C.W(); return !!(W.st && W.st.g && W.st.g[id]); };

  /* ---------- new stamps / full pages: saved, then a banner each (the missions' queue) ---------- */
  function sync() {
    if (!C) return;
    const W = C.W(), first = !W.st, D = data(), Pg = pages(), now = Date.now(), nw = [], full = [];
    ORDER.forEach(r => Pg[r].forEach(id => { if (!D.g[id] && touched(id)) { D.g[id] = now; nw.push(id); } }));
    ORDER.forEach(r => {
      if (D.r[r] || !Pg[r].length || !Pg[r].every(id => D.g[id])) return;
      D.r[r] = now; full.push(r);
      const f = fid(r); W.owned = W.owned || []; if (!W.owned.includes(f)) W.owned.push(f);
    });
    if (!nw.length && !full.length) return;
    C.save(W);
    if (!first) nw.forEach(id => fresh.add(id));   // (a new device / the first visit since 2026-12-01: what was played before is stamped quietly)
    if (ov && ov.classList.contains('on')) { render(); full.forEach(celebrate); return; }
    const x = X(), T = window.AtlasMissions && AtlasMissions.toast;
    if (T && !first) nw.slice(0, 3).forEach(id => { const r = regOf(id), n = Pg[r].filter(k => D.g[k]).length;
      T({ pic: `<span class="sbtp" style="--c:${COL[r]}">${C.art ? C.art(id) : ''}</span>`, k: '🛂 ' + x.nw, n: `${gn(id)} · ${label(r)} ${n}/${Pg[r].length}`, go: () => open(r) }); });
    if (T) full.forEach(r => T({ pic: fimg(r), k: '🎉 ' + fill(x.full, { r: label(r) }), n: fname(r), c: '🎁', go: () => open(r) }));
  }

  /* ---------- the book ---------- */
  function css() {
    if (document.getElementById('sbCss')) return;
    const s = document.createElement('style'); s.id = 'sbCss';
    s.textContent = `
.sbtp{display:block;width:100%;height:100%;border-radius:50%;border:3px double var(--c);background:color-mix(in srgb,var(--c) 12%,#fff);overflow:hidden}.sbtp img{width:100%;height:100%;object-fit:contain;transform:scale(1.12)}
/* ---- the book (2026-12-09 ユーザー「同じスタイルで旅のパスポートもテコ入れを」: the missions' style — one fixed size on every page,
   a colour per region, a hero band with the page's frame, big stamps on a passport page; two panes in a browser) ---- */
.sbov{position:fixed;inset:0;z-index:120;background:rgba(30,20,10,.46);display:grid;place-items:center;padding:12px;opacity:0;pointer-events:none;transition:opacity .2s}
.sbov.on{opacity:1;pointer-events:auto}
.sbp{--c:#e8584a;--c2:color-mix(in srgb,var(--c) 16%,#fff);position:relative;width:min(760px,100%);height:min(800px,calc(100dvh - 24px));display:flex;flex-direction:column;background:#fffaf0;border-radius:28px;border:3px solid #fff;box-shadow:0 30px 70px -20px rgba(60,30,0,.6);overflow:hidden;transform:translateY(20px) scale(.97);transition:transform .25s cubic-bezier(.3,1.4,.5,1);font-family:var(--font,sans-serif);color:var(--ink,#2b3044)}
.sbov.on .sbp{transform:none}
.sbx{position:absolute;z-index:6;top:12px;inset-inline-end:12px;width:40px;height:40px;border-radius:50%;border:0;background:#e3e9f6;font-size:18px;cursor:pointer;color:var(--ink,#2b3044);transition:transform .15s,background .15s}
.sbx:hover{transform:rotate(90deg);background:#d5def2}
.sbside{flex:none;display:flex;flex-direction:column;background:linear-gradient(180deg,#e6eeff,#fffaf0 92%)}
.sbhd{display:flex;align-items:center;gap:12px;padding:14px 60px 8px 16px}
.sbhd .pic{flex:none;width:58px;height:58px;filter:drop-shadow(0 4px 4px rgba(20,40,90,.25));animation:sbBob 3.4s ease-in-out infinite}.sbhd .pic svg{width:100%;height:100%}
@keyframes sbBob{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(3deg) translateY(-3px)}}
.sbhd .say{flex:1;min-width:0}.sbhd h3{margin:0;font-size:20px;font-weight:900}
.sbhd .say p{margin:2px 0 0;font-size:12.5px;font-weight:700;line-height:1.45;color:var(--ink2,#6b7085);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sbtabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:2px 14px 0;padding:4px;border-radius:20px;background:#e9e2d2}
.sbtabs button{--k:#888;position:relative;min-width:0;border:0;border-radius:16px;background:transparent;padding:5px 2px 6px;font:900 12px var(--font,sans-serif);color:#6b7085;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px;line-height:1.2;transition:background .2s,color .2s,transform .15s}
.sbtabs button:hover{color:var(--ink,#2b3044)}.sbtabs button:active{transform:scale(.97)}
.sbtabs .ti{position:relative;font-size:19px;line-height:1.15;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
.sbtabs .ti img{display:none}
.sbtabs .tl{min-width:0;max-width:100%;display:flex;flex-direction:column;align-items:center;gap:1px}.sbtabs .tl b{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sbtabs .tl em{font:900 13px var(--round,var(--font));font-style:normal;color:var(--k)}
.sbtabs .tp{display:contents}.sbtabs .tb{display:none}
.sbtabs button.done .tl em::before{content:'✓ '}
.sbtabs button.on{background:#fff;color:var(--ink,#2b3044);box-shadow:0 3px 0 color-mix(in srgb,var(--k) 45%,#e9e2d2)}.sbtabs button.on .ti{transform:scale(1.15) rotate(-6deg)}
.sbtot{display:none}
.sbhd .cnt{display:inline-block;margin-inline-start:8px;vertical-align:2px;font:900 14px var(--round,var(--font));color:#2f5aa8;background:#fff;border-radius:99px;padding:2px 9px;box-shadow:0 2px 0 #d6def2}
.sbmain{flex:1;min-height:0;display:flex;flex-direction:column}
/* the hero band: the region, its frame and how full the page is */
.sbhero{position:relative;flex:none;display:flex;align-items:center;gap:12px;margin:12px 14px 0;padding:10px 14px;border-radius:20px;overflow:hidden;background:linear-gradient(115deg,var(--c2),#fff 75%);border:2px solid color-mix(in srgb,var(--c) 28%,#fff);box-shadow:0 4px 0 color-mix(in srgb,var(--c) 22%,#efe3c8)}
.sbhero::before{content:'';position:absolute;inset:0;background:radial-gradient(circle,color-mix(in srgb,var(--c) 22%,transparent) 1.6px,transparent 2px) 0 0/16px 16px;-webkit-mask:linear-gradient(90deg,transparent 35%,#000);mask:linear-gradient(90deg,transparent 35%,#000);pointer-events:none}
[dir=rtl] .sbhero::before{-webkit-mask:linear-gradient(270deg,transparent 35%,#000);mask:linear-gradient(270deg,transparent 35%,#000)}
.sbhero>*{position:relative}
.sbhero .fr{flex:none;position:relative;width:62px;height:62px;border-radius:50%;background:radial-gradient(circle,#fff 58%,color-mix(in srgb,var(--c) 18%,#fff) 60%)}
.sbhero .fr .ic{position:absolute;inset:17%;display:grid;place-items:center;font-size:26px;border-radius:50%;background:color-mix(in srgb,var(--c) 10%,#fff)}
.sbhero .fr img{position:relative;width:100%;height:100%;display:block}
.sbhero.got .fr{animation:sbFr 3s ease-in-out infinite}
@keyframes sbFr{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg) scale(1.04)}}
.sbhero .ht{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.sbhero .ht>b{font-size:19px;font-weight:900;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sbhero .hk{font-size:12px;font-weight:900;line-height:1.35;color:color-mix(in srgb,var(--c) 60%,#4a3a28);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sbhero.got .hk{color:#b77800}
.sbhero .pg{display:flex;align-items:center;gap:8px}.sbhero .bar{flex:1;height:10px;border-radius:99px;background:#efe7d6;overflow:hidden;box-shadow:inset 0 1px 2px rgba(80,50,0,.12)}
.sbhero .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 65%,#fff),var(--c));box-shadow:inset 0 2px 0 rgba(255,255,255,.35)}
.sbhero .pg small{flex:none;font:900 13px var(--round,var(--font));color:var(--ink2,#6b7085);white-space:nowrap}
.sbhero .pg em{flex:none;font-style:normal;font-size:13px;font-weight:900;color:#fff;background:var(--c);border-radius:99px;padding:3px 10px}
.sbring{--p:0;flex:none;position:relative;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--c) calc(var(--p) * 1%),color-mix(in srgb,var(--c) 14%,#efe6d3) 0)}
.sbring::before{content:'';position:absolute;inset:6px;border-radius:50%;background:#fff}
.sbring b{position:relative;font:900 19px/1 var(--round,var(--font));transform:translateY(-5px)}.sbring small{position:absolute;bottom:10px;font:900 11.5px/1 var(--round,var(--font));color:#8a6a38}
.sbring.full{background:conic-gradient(#ffc928 0 100%);box-shadow:0 0 14px rgba(255,190,40,.6)}.sbring.full b{color:#e09a00}
/* the page: a passport page with its stamps */
.sbbd{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;margin:10px 14px 0;padding:12px 12px 6px;border-radius:18px 18px 0 0;border:2px solid color-mix(in srgb,var(--c) 14%,#efe3c8);border-bottom:0;background:radial-gradient(circle at 1px 1px,color-mix(in srgb,var(--c) 16%,transparent) 1px,transparent 1.6px) 0 0/14px 14px,linear-gradient(180deg,#fffdf6,color-mix(in srgb,var(--c) 5%,#fffaf0))}
.sbbd.in>*{animation:sbIn .35s cubic-bezier(.3,1.2,.5,1) both}
@keyframes sbIn{from{opacity:0;transform:translateY(10px)}}
.sbgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:12px 6px;margin:0 0 6px}
.sbs{position:relative;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 2px 6px;border:0;border-radius:18px;background:transparent;font:inherit;color:inherit;cursor:pointer;text-align:center;transition:background .15s,transform .15s}
@media (hover:hover){.sbs:hover{background:rgba(255,255,255,.85)}.sbs:hover .sbm{transform:rotate(0) scale(1.06)}.sbs:not(.on):hover .sbm::before{opacity:1}}
.sbs:active{transform:scale(.97)}
.sbm{position:relative;width:84px;height:84px;border-radius:50%;display:grid;place-items:center;transition:transform .2s}
.sbs.on .sbm{--ink:var(--sc);border:3px solid var(--ink);box-shadow:inset 0 0 0 3px #fffaf0,inset 0 0 0 5px var(--ink);background:color-mix(in srgb,var(--ink) 10%,#fffdf6);transform:rotate(var(--r))}
.sbs.on .sbm::after{content:'';position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 30% 70%,rgba(255,250,240,.55) 0 6%,transparent 7%),radial-gradient(circle at 75% 25%,rgba(255,250,240,.5) 0 4%,transparent 5%);pointer-events:none}
.sbs .sba{width:64px;height:64px;display:grid;place-items:center}.sbs .sba img{width:64px;height:64px;object-fit:contain;filter:drop-shadow(0 3px 2px rgba(0,0,0,.16))}
.sbs .sbd{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);font:900 11.5px/1 var(--round,var(--font));color:#fff;background:var(--ink);border-radius:5px;padding:3px 6px;white-space:nowrap;letter-spacing:.04em}
.sbs:not(.on) .sbm{border:2.5px dashed #cfc4ae;background:rgba(255,255,255,.6)}
.sbs:not(.on) .sba img{filter:grayscale(1) opacity(.32)}
.sbs:not(.on) .sbm::before{content:'▶';position:absolute;z-index:1;bottom:-4px;inset-inline-end:-2px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:11px;color:#fff;background:var(--sc);box-shadow:0 2px 0 color-mix(in srgb,var(--sc) 60%,#000 20%);opacity:.85;transition:opacity .15s}
.sbs b{font-size:12.5px;font-weight:900;line-height:1.25;max-width:100%;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere;margin-top:4px}
.sbs:not(.on) b{color:#9a927f}
.sbs small{font-size:11px;font-weight:700;color:var(--ink2,#6b7085);line-height:1.2;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:keep-all;overflow-wrap:anywhere;min-height:1.2em}
.sbs.pop .sbm{animation:sbPress .7s .25s cubic-bezier(.3,1.6,.5,1) both}
@keyframes sbPress{0%{transform:scale(1.9) rotate(calc(var(--r) - 25deg));opacity:0}55%{transform:scale(.92) rotate(var(--r));opacity:1}100%{transform:rotate(var(--r))}}
.sbtap{margin:4px 0 10px;text-align:center;font-size:12px;font-weight:700;color:var(--ink2,#6b7085)}
.sbft{flex:none;display:flex;justify-content:center;padding:10px 16px 12px;margin:0 14px 12px;border-radius:0 0 18px 18px;border:2px solid color-mix(in srgb,var(--c) 14%,#efe3c8);border-top:1px dashed color-mix(in srgb,var(--c) 25%,#efe3c8);background:color-mix(in srgb,var(--c) 5%,#fffaf0)}
.sbmap{border:0;border-radius:99px;background:#2b3044;color:#fff;font:900 14px var(--font,sans-serif);padding:10px 22px;cursor:pointer;box-shadow:0 3px 0 #11141f;transition:transform .15s}
.sbmap:hover{transform:translateY(-1px)}.sbmap:active{transform:translateY(2px);box-shadow:0 1px 0 #11141f}
.sbbig{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);z-index:7;display:flex;flex-direction:column;align-items:center;gap:6px;padding:16px 26px;border-radius:24px;background:#fffdf5;box-shadow:0 20px 40px -14px rgba(60,30,0,.5);animation:sbBig 2.4s ease both;pointer-events:none;text-align:center}
.sbbig img{width:96px;height:96px}.sbbig b{font-size:20px;font-weight:900;color:#b77800}
@keyframes sbBig{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}20%{transform:translate(-50%,-50%) scale(1)}85%{opacity:1}100%{opacity:0}}
@media (max-width:600px){
.sbov{padding:8px}.sbp{height:min(760px,calc(100dvh - 16px));border-radius:24px}
.sbhd{gap:10px;padding:10px 56px 6px 12px}.sbhd .pic{width:46px;height:46px}.sbhd h3{font-size:17px}.sbhd .say p{font-size:11.5px}.sbx{top:10px;width:36px;height:36px;font-size:16px}
.sbtabs{margin:2px 10px 0}.sbtabs button{font-size:11px}.sbtabs .tl b{white-space:normal;text-overflow:clip;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere;text-align:center;line-height:1.15}.sbtabs .ti{font-size:17px}
.sbhero{margin:10px 10px 0;padding:8px 10px;gap:10px;border-radius:18px}.sbhero .fr{width:52px;height:52px}.sbhero .fr .ic{font-size:21px}.sbhero .ht>b{font-size:16px}.sbhero .hk{font-size:11px}.sbring{width:56px;height:56px}.sbring::before{inset:5px}.sbring b{font-size:18px}.sbring small{bottom:9px;font-size:11px}
.sbbd{margin:8px 10px 0;padding:10px 6px 4px}.sbft{margin:0 10px 10px;padding:8px 12px 10px}.sbmap{font-size:13.5px;padding:9px 18px}
.sbgrid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 4px}
.sbm{width:76px;height:76px}.sbs .sba,.sbs .sba img{width:58px;height:58px}
}
/* a browser: two panes — the booklet, the region tabs and the whole count at the side; the page wide */
@media (min-width:900px) and (min-height:560px){
.sbov{padding:24px}
.sbx{top:24px;inset-inline-end:24px;width:46px;height:46px;font-size:20px}
.sbp{width:min(1180px,100%);height:min(780px,calc(100dvh - 48px));flex-direction:row;border-radius:32px}
/* (2026-12-09 ユーザー「右上の×のせいで中のボックスが短くなる」) the × sits ON the panel's corner, half outside: the page's band runs to the right edge */
.sbp{overflow:visible}.sbside{overflow:hidden;border-start-start-radius:29px;border-end-start-radius:29px}.sbmain{overflow:hidden;border-start-end-radius:29px;border-end-end-radius:29px}
.sbx{top:-18px;inset-inline-end:-18px;width:50px;height:50px;background:#fff;box-shadow:0 4px 0 rgba(120,90,40,.22),0 10px 22px -8px rgba(60,30,0,.55)}
.sbside{width:290px;padding:22px 16px 18px;background:linear-gradient(180deg,#e2ebff,#fffaf0 75%);border-inline-end:2px solid #ece5d6}
.sbhd{flex-direction:column;text-align:center;gap:6px;padding:0 0 14px}
.sbhd .pic{width:104px;height:104px}.sbhd .cnt{display:none}
.sbhd .say{display:flex;flex-direction:column;align-items:center;width:100%}.sbhd h3{font-size:25px;letter-spacing:.04em}
.sbhd .say p{position:relative;margin-top:10px;width:100%;padding:10px 12px;border-radius:16px;background:#fff;border:2px solid #d6e0f5;box-shadow:0 3px 0 #d6def2;font-size:12.5px;-webkit-line-clamp:4;box-sizing:border-box;color:var(--ink,#2b3044)}
.sbhd .say p::before{content:'';position:absolute;top:-9px;left:50%;margin-left:-8px;border:8px solid transparent;border-top:0;border-bottom:9px solid #d6e0f5}
.sbhd .say p::after{content:'';position:absolute;top:-6px;left:50%;margin-left:-6px;border:6px solid transparent;border-top:0;border-bottom:7px solid #fff}
.sbtabs{display:flex;flex-direction:column;gap:6px;margin:4px 0 0;padding:0;background:none;border-radius:0}
.sbtabs button{flex-direction:row;align-items:center;gap:12px;padding:9px 14px;border-radius:18px;background:rgba(255,255,255,.5);border:2px solid transparent;font-size:15px;text-align:start}
.sbtabs button:hover{background:#fff}
.sbtabs .ti{flex:none;width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:24px;background:color-mix(in srgb,var(--k) 14%,#fff)}
.sbtabs button.done .ti img{display:block;position:absolute;inset:-6px;width:54px;height:54px}
.sbtabs .tl{flex:1;align-items:stretch;gap:5px}
.sbtabs .tp{display:flex;align-items:center;gap:8px}.sbtabs .tb{display:block;flex:1;height:7px;border-radius:99px;background:#efe6d3;overflow:hidden}.sbtabs .tb i{display:block;height:100%;border-radius:99px;background:var(--k)}
.sbtabs .tl em{flex:none;font-size:16px}
.sbtabs button.on{background:#fff;border-color:color-mix(in srgb,var(--k) 55%,#fff);box-shadow:0 4px 0 color-mix(in srgb,var(--k) 40%,#efe3c8)}.sbtabs button.on .ti{transform:none;animation:sbWig 2.4s ease-in-out infinite}
@keyframes sbWig{0%,60%,100%{transform:none}70%{transform:rotate(-12deg) scale(1.08)}85%{transform:rotate(10deg) scale(1.08)}}
.sbtot{margin-top:auto;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:linear-gradient(120deg,#e9f0ff,#fff);border:2px solid #cfdcf5;box-shadow:0 4px 0 #c8d6f2}
.sbtot .sbring{--c:#2f5aa8;width:72px;height:72px}.sbtot .sbring::before{inset:7px}.sbtot .sbring b{font-size:24px;transform:translateY(-6px)}.sbtot .sbring small{bottom:12px;font-size:13px}
.sbtot .tt{display:flex;flex-direction:column;gap:4px;line-height:1.25}.sbtot .tt>small{font-size:13px;font-weight:900;color:#5a6a90}
.sbtot .fx{display:flex;flex-direction:row;gap:5px}.sbtot .fx i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:16px;background:#efe7d6;filter:grayscale(1);opacity:.55}.sbtot .fx i.on{background:#fff;filter:none;opacity:1;box-shadow:0 0 0 2px #ffc928}
.sbmain{min-width:0}
.sbhero{margin:22px 0 0;margin-inline:24px 24px;padding:14px 20px;gap:16px;border-radius:24px}
.sbhero .fr{width:84px;height:84px}.sbhero .fr .ic{font-size:34px}
.sbhero .ht>b{font-size:26px}.sbhero .hk{font-size:13.5px}
.sbring{width:84px;height:84px}.sbring::before{inset:7px}.sbring b{font-size:28px;transform:translateY(-7px)}.sbring small{bottom:14px;font-size:14px}
.sbbd{margin:14px 24px 0;padding:18px 18px 8px;scrollbar-gutter:stable}
.sbgrid{grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:16px 10px}
.sbm{width:108px;height:108px}.sbs .sba,.sbs .sba img{width:84px;height:84px}.sbs .sbd{font-size:13px;padding:4px 9px}
.sbs b{font-size:14px}.sbs small{font-size:12px}
.sbft{margin:0 24px 22px}.sbmap{font-size:15px;padding:11px 26px}
.sbbig img{width:120px;height:120px}.sbbig b{font-size:24px}}
/* a phone held sideways (low and wide): the two panes too, compact */
@media (min-width:640px) and (max-height:559px){
.sbov{padding:8px}.sbp{width:min(980px,100%);height:calc(100dvh - 16px);flex-direction:row;border-radius:22px}
.sbside{width:200px;padding:10px;border-inline-end:2px solid #ece5d6}
.sbhd{padding:0 0 8px;gap:8px}.sbhd .pic{width:38px;height:38px}.sbhd .say p{display:none}.sbhd h3{font-size:15px}
.sbtabs{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;background:none}
.sbtabs button{flex-direction:row;gap:8px;padding:6px 8px;border-radius:14px;background:rgba(255,255,255,.5);font-size:12.5px;text-align:start}.sbtabs .ti{font-size:18px}.sbtabs .tl{flex:1;flex-direction:row;justify-content:space-between;align-items:center;gap:4px}
.sbhero{margin:10px 0 0;margin-inline:12px 60px;padding:6px 10px}.sbhero .fr{width:40px;height:40px}.sbhero .fr .ic{font-size:16px}.sbhero .ht>b{font-size:15px}.sbhero .hk{-webkit-line-clamp:1}.sbring{width:48px;height:48px}.sbring::before{inset:4px}.sbring b{font-size:16px}.sbring small{bottom:7px;font-size:10px}
.sbbd{margin:8px 12px 0;padding:8px}.sbft{margin:0 12px 8px;padding:6px}.sbmap{padding:7px 16px;font-size:13px}
.sbgrid{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}.sbm{width:70px;height:70px}.sbs .sba,.sbs .sba img{width:54px;height:54px}}
@media (prefers-reduced-motion:reduce){.sbhd .pic,.sbhero.got .fr,.sbtabs button.on .ti{animation:none!important}.sbbd.in>*{animation:none}}
html.skdark .sbp{color:var(--ink,#2b3044)}
`;
    document.head.appendChild(s);
  }
  const rot = id => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return ((h % 17) - 8) + 'deg'; };
  const dstr = t => { const d = new Date(t); return (d.getMonth() + 1) + '.' + String(d.getDate()).padStart(2, '0'); };
  // the place each game was born (mapdata.js, loaded with the book the first time: worldmap.js's own file)
  const place = id => { const d = window.ATLAS_MAP_DATA && ATLAS_MAP_DATA[id]; if (!d || !d.pn) return ''; const p = d.pn[C.lang()] || d.pn.en; return (p && p[d.h]) || ''; };
  function needMap() {
    // (2026-12-01) the map's module comes in after the page (index.html AtlasMuseumLoad): fetched first when the book opens before it
    if (!window.AtlasMap && window.AtlasMuseumLoad) { if (!mapP) mapP = AtlasMuseumLoad().then(() => { mapP = null; needMap(); if (ov && ov.classList.contains('on')) render(); }); return; }
    if (window.ATLAS_MAP_DATA || mapP || !(window.AtlasMap && AtlasMap.data)) return;
    mapP = AtlasMap.data().then(() => { if (ov && ov.classList.contains('on')) render(); });
  }
  // (2026-12-09) one size on every page (CSS); a re-render keeps the page's scroll, a new page slides in
  const RIC = { asia: '🏯', europe: '🏰', mea: '🐪', americas: '🗽' };
  let lastPage = null;
  function render() {
    const b0 = ov && ov.querySelector('.sbbd'), keep = b0 && lastPage === page ? b0.scrollTop : 0;
    render0();
    const bd = ov && ov.querySelector('.sbbd');
    if (bd) { bd.scrollTop = keep; if (lastPage !== page) bd.classList.add('in'); }
    lastPage = page;
  }
  function render0() {
    if (!ov) return;
    const x = X(), esc = C.esc, D = data(), Pg = pages(), all = ORDER.reduce((a, r) => a + Pg[r].length, 0), got = ORDER.reduce((a, r) => a + Pg[r].filter(id => D.g[id]).length, 0);
    if (!page || !Pg[page]) page = ORDER.find(r => Pg[r].some(id => !D.g[id])) || 'asia';
    const L = Pg[page], n = L.filter(id => D.g[id]).length, won = !!D.r[page];
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    const ring = (a, b, cls = '') => `<span class="sbring ${cls}" style="--p:${pct(a, b)}" dir="ltr"><b>${a}</b><small>/ ${b}</small></span>`;
    const tabs = ORDER.map(r => { const k = Pg[r].filter(id => D.g[id]).length;
      return `<button type="button" role="tab" data-r="${r}" class="${r === page ? 'on' : ''}${D.r[r] ? ' done' : ''}" aria-selected="${r === page}" style="--k:${COL[r]}"><span class="ti">${RIC[r]}${D.r[r] ? fimg(r) : ''}</span><span class="tl"><b>${esc(label(r))}</b><span class="tp"><span class="tb"><i style="width:${pct(k, Pg[r].length)}%"></i></span><em dir="ltr">${k}/${Pg[r].length}</em></span></span></button>`; }).join('');
    const st = id => { const on = !!D.g[id], pl = place(id);
      return `<button type="button" class="sbs${on ? ' on' : ''}${on && fresh.has(id) ? ' pop' : ''}" data-g="${id}" style="--sc:${COL[page]};--r:${rot(id)}" aria-label="${esc(gn(id))}">
        <span class="sbm"><span class="sba">${C.art ? C.art(id) : ''}</span>${on ? `<span class="sbd" dir="ltr">${dstr(D.g[id])}</span>` : ''}</span>
        <b>${esc(gn(id))}</b><small>${esc(pl).replace(/・/g, '・<wbr>')}</small></button>`; };
    const fn = fname(page), full = n >= L.length && L.length;
    ov.innerHTML = `<div class="sbp" role="dialog" aria-modal="true" aria-label="${esc(x.t)}" style="--c:${COL[page]}">
      <aside class="sbside"><div class="sbhd"><span class="pic">${BOOK}</span><div class="say"><h3>${esc(x.t)}<span class="cnt" dir="ltr">${got} / ${all}</span></h3><p>${esc(x.sub)}</p></div></div>
      <div class="sbtabs" role="tablist">${tabs}</div>
      <div class="sbtot">${ring(got, all)}<span class="tt"><small>${esc(x.st)}</small><span class="fx">${ORDER.map(r => `<i class="${D.r[r] ? 'on' : ''}">${RIC[r]}</i>`).join('')}</span></span></div></aside>
      <section class="sbmain">
        <div class="sbhero${won ? ' got' : ''}"><span class="fr"><span class="ic">${RIC[page]}</span>${fimg(page)}</span><span class="ht"><b>${esc(label(page))}</b><span class="hk">${esc(fill(won ? x.rwGot : x.rw, { f: fn }))}</span>
          <span class="pg"><span class="bar"><i style="width:${pct(n, L.length)}%"></i></span>${won || full ? '' : `<em>${esc(fill(x.left, { n: L.length - n }))}</em>`}</span></span>${ring(n, L.length, full ? 'full' : '')}</div>
        <div class="sbbd"><div class="sbgrid">${L.map(st).join('')}</div>${n < L.length && C.play ? `<p class="sbtap">${esc(x.tap)}</p>` : ''}</div>
        ${C.go ? `<div class="sbft"><button type="button" class="sbmap" data-map="1">🗺️ ${esc(x.map)}</button></div>` : ''}
      </section>
      <button type="button" class="sbx" aria-label="close">✕</button></div>`;
    L.forEach(id => fresh.delete(id));
  }
  function celebrate(r) {
    if (!ov) return; const bd = ov.querySelector('.sbp'); if (!bd) return;
    const el = document.createElement('div'); el.className = 'sbbig';
    el.innerHTML = `${fimg(r)}<b>${C.esc(fill(X().full, { r: label(r) }))}</b><span>${C.esc(fname(r))}</span>`;
    bd.appendChild(el); try { C.sfx('coin'); } catch (e) {} try { C.confetti(120); } catch (e) {}
    setTimeout(() => el.remove(), 2500);
  }
  function open(r) {
    if (!C) return;
    css(); if (r && REG[r]) page = r; else page = null;
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'sbov'; document.body.appendChild(ov);
      ov.addEventListener('click', e => {
        if (e.target === ov || e.target.closest('.sbx')) return close();
        const tb = e.target.closest('[data-r]'); if (tb) { page = tb.dataset.r; try { C.sfx('tap'); } catch (x) {} render(); return; }
        const m = e.target.closest('[data-map]'); if (m && C.go) { close(); try { C.sfx('tap'); } catch (x) {} C.go('map', page); return; }
        const s = e.target.closest('[data-g]'); if (s && C.play) { close(); try { C.sfx('tap'); } catch (x) {} C.play(s.dataset.g); }
      });
      addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('on')) close(); });
    }
    needMap(); lastPage = null; render(); requestAnimationFrame(() => ov.classList.add('on'));
  }
  function close() { if (ov) ov.classList.remove('on'); }

  /* ---------- the home's card (app.js renderSB): the region nearest to full, its frame ---------- */
  function card(el) {
    if (!C || !el) return;
    const x = X(), esc = C.esc, D = data(), Pg = pages(), all = ORDER.reduce((a, r) => a + Pg[r].length, 0), got = ORDER.reduce((a, r) => a + Pg[r].filter(id => D.g[id]).length, 0);
    const open1 = ORDER.filter(r => !D.r[r] && Pg[r].length).map(r => [r, Pg[r].length - Pg[r].filter(id => D.g[id]).length]).sort((a, b) => a[1] - b[1] || ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]))[0];
    const r = open1 ? open1[0] : null, done = ORDER.filter(k => D.r[k]).length;
    el.hidden = !all; if (!all) return;
    el.style.setProperty('--c', r ? COL[r] : '#2f5aa8');
    el.innerHTML = `<span class="dqi sbi">${BOOK}</span>
      <span class="dqt"><span class="dqk"><span class="lbl">${esc(x.t)}</span>${done ? `<span class="dqs wl">🎁 ${done}/4</span>` : ''}</span>
        <b><span dir="ltr">${got} / ${all}</span> ${esc(x.st)}</b><small>${esc(r ? fill(x.home, { n: open1[1], r: label(r) }) : x.homeAll)}</small></span>
      <span class="wkf">${fimg(r || 'asia')}${r ? '' : '<em>✓</em>'}</span>`;
    el.setAttribute('aria-label', x.t + ': ' + got + ' / ' + all);
    el.onclick = () => { try { C.sfx('tap'); } catch (e) {} open(r); };
  }
  const count = () => { if (!C) return null; const D = data(), Pg = pages(), all = ORDER.reduce((a, r) => a + Pg[r].length, 0); return { got: ORDER.reduce((a, r) => a + Pg[r].filter(id => D.g[id]).length, 0), all, t: X().t }; };

  window.AtlasStamps = { init(ctx) { C = ctx; sync(); }, sync, open, card, has: id => !!C && has(id), count, REG };
})();
