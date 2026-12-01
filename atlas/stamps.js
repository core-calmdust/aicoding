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
    asia: ['carrom', 'chess', 'go', 'gomoku', 'janggi', 'ludo', 'samegame', 'shanghai', 'shogi', 'speedsudoku', 'xiangqi'],
    europe: ['agon', 'baccarat', 'blackjack', 'checkers', 'dots', 'foxgeese', 'hex', 'latrunculi', 'peg', 'reversi', 'solitaire', 'sudoku', 'tafl', 'ugolki'],
    mea: ['alquerque', 'backgammon', 'fanorona', 'hitblow', 'mancala', 'morris', 'senet', 'ur'],
    americas: ['amazons', 'botao', 'connect4', 'crokinole', 'cube4', 'hockey', 'jailbreak', 'konane', 'patolli', 'poker'],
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
.sbov{position:fixed;inset:0;z-index:120;background:rgba(30,20,10,.42);display:grid;place-items:center;padding:16px;opacity:0;pointer-events:none;transition:opacity .2s}
.sbov.on{opacity:1;pointer-events:auto}
.sbp{--c:#e8584a;width:min(760px,100%);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;background:#fffaf0;border-radius:26px;border:3px solid #fff;box-shadow:0 30px 60px -20px rgba(60,30,0,.55);overflow:hidden;transform:translateY(20px) scale(.97);transition:transform .25s cubic-bezier(.3,1.4,.5,1);font-family:var(--font,sans-serif);color:var(--ink,#2b3044)}
.sbov.on .sbp{transform:none}
.sbhd{display:flex;align-items:center;gap:12px;padding:14px 16px 10px;background:linear-gradient(180deg,#e6eeff,#fffaf0)}
.sbhd .pic{flex:none;width:58px;height:58px;filter:drop-shadow(0 3px 3px rgba(20,40,90,.25))}.sbhd .pic svg{width:100%;height:100%}
.sbhd .say{flex:1;min-width:0}.sbhd h3{margin:0;font-size:20px;font-weight:900}.sbhd p{margin:2px 0 0;font-size:13.5px;font-weight:700;line-height:1.45;color:var(--ink2,#6b7085)}
.sbhd .cnt{flex:none;font:900 15px var(--round,var(--font));color:#2f5aa8;background:#fff;border-radius:99px;padding:6px 12px;box-shadow:0 2px 0 #d6def2;white-space:nowrap}.sbhd .cnt b{font-size:20px}
.sbx{flex:none;width:40px;height:40px;border-radius:50%;border:0;background:#e3e9f6;font-size:18px;cursor:pointer;color:var(--ink,#2b3044)}
.sbtabs{display:flex;gap:4px;margin:0 16px;padding:4px;border-radius:18px;background:#ece5d6}
.sbtabs button{--c:#888;position:relative;flex:1 1 auto;min-width:0;max-width:38%;border:0;border-radius:14px;background:transparent;padding:7px 4px 6px;font:900 13.5px var(--font,sans-serif);color:#6b7085;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px;line-height:1.2}
.sbtabs button span{max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-align:center;overflow-wrap:anywhere}
.sbtabs button em{font:800 11.5px var(--round,var(--font));font-style:normal;color:var(--c)}
.sbtabs button.on{background:#fff;color:var(--ink,#2b3044);box-shadow:0 3px 0 color-mix(in srgb,var(--c) 45%,#fff)}
.sbtabs button.done em::before{content:'✓ '}
.sbbd{flex:1;min-height:0;overflow:auto;padding:12px 16px 4px;background:radial-gradient(circle at 1px 1px,color-mix(in srgb,var(--c) 14%,transparent) 1px,transparent 1.6px) 0 0/14px 14px}
.sbrw{display:flex;align-items:center;gap:12px;padding:8px 14px 8px 8px;border-radius:18px;background:#fff;box-shadow:0 3px 0 color-mix(in srgb,var(--c) 35%,#fff)}
.sbrw .fr{flex:none;width:62px;height:62px;border-radius:50%;background:radial-gradient(circle,#fff 58%,color-mix(in srgb,var(--c) 16%,#fff) 60%)}.sbrw .fr img{width:100%;height:100%;display:block}
.sbrw .md{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.sbrw b{font-size:14.5px;font-weight:900;line-height:1.35}
.sbrw .pg{display:flex;align-items:center;gap:8px}.sbrw .bar{flex:1;height:10px;border-radius:99px;background:#efe7d6;overflow:hidden}.sbrw .bar i{display:block;height:100%;border-radius:99px;background:var(--c)}
.sbrw small{font:800 12.5px var(--round,var(--font));color:var(--ink2,#6b7085);white-space:nowrap}
.sbrw.got{background:linear-gradient(90deg,#fff8d8,#fff)}.sbrw.got b{color:#b77800}
.sbgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:12px 8px;margin:14px 0 6px}
.sbs{position:relative;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 2px;border:0;border-radius:16px;background:transparent;font:inherit;color:inherit;cursor:pointer;text-align:center}
@media (hover:hover){.sbs:hover{background:rgba(255,255,255,.7)}}
.sbm{position:relative;width:84px;height:84px;border-radius:50%;display:grid;place-items:center}
.sbs.on .sbm{--ink:var(--sc);border:3px solid var(--ink);box-shadow:inset 0 0 0 3px #fffaf0,inset 0 0 0 5px var(--ink);background:color-mix(in srgb,var(--ink) 10%,#fffdf6);transform:rotate(var(--r))}
.sbs.on .sbm::after{content:'';position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 30% 70%,rgba(255,250,240,.55) 0 6%,transparent 7%),radial-gradient(circle at 75% 25%,rgba(255,250,240,.5) 0 4%,transparent 5%);pointer-events:none}
.sbs .sba{width:64px;height:64px;display:grid;place-items:center}.sbs .sba img{width:64px;height:64px;object-fit:contain;filter:drop-shadow(0 3px 2px rgba(0,0,0,.16))}
.sbs .sbd{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);font:900 10.5px/1 var(--round,var(--font));color:#fff;background:var(--ink);border-radius:5px;padding:3px 6px;white-space:nowrap;letter-spacing:.04em}
.sbs:not(.on) .sbm{border:2.5px dashed #cfc4ae;background:rgba(255,255,255,.6)}
.sbs:not(.on) .sba img{filter:grayscale(1) opacity(.32)}
.sbs b{font-size:12.5px;font-weight:900;line-height:1.25;max-width:100%;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere;margin-top:4px}
.sbs:not(.on) b{color:#9a927f}
.sbs small{font-size:11px;font-weight:700;color:var(--ink2,#6b7085);line-height:1.2;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:keep-all;overflow-wrap:anywhere;min-height:1.2em}
.sbs.pop .sbm{animation:sbPress .7s .25s cubic-bezier(.3,1.6,.5,1) both}
@keyframes sbPress{0%{transform:scale(1.9) rotate(calc(var(--r) - 25deg));opacity:0}55%{transform:scale(.92) rotate(var(--r));opacity:1}100%{transform:rotate(var(--r))}}
.sbtap{margin:2px 0 10px;text-align:center;font-size:12.5px;font-weight:700;color:var(--ink2,#6b7085)}
.sbft{display:flex;justify-content:center;padding:10px 16px 14px;border-top:1px solid #efe4cc;background:#fffaf0}
.sbmap{border:0;border-radius:99px;background:#2b3044;color:#fff;font:900 14.5px var(--font,sans-serif);padding:11px 22px;cursor:pointer;box-shadow:0 3px 0 #11141f}
.sbbig{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);z-index:3;display:flex;flex-direction:column;align-items:center;gap:6px;padding:16px 26px;border-radius:24px;background:#fffdf5;box-shadow:0 20px 40px -14px rgba(60,30,0,.5);animation:sbBig 2.4s ease both;pointer-events:none;text-align:center}
.sbbig img{width:96px;height:96px}.sbbig b{font-size:20px;font-weight:900;color:#b77800}
@keyframes sbBig{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}20%{transform:translate(-50%,-50%) scale(1)}85%{opacity:1}100%{opacity:0}}
@media (max-width:600px){
  .sbov{padding:8px;align-items:end}.sbp{max-height:calc(100dvh - 16px);border-radius:24px}
  .sbhd{gap:10px;padding:12px 12px 8px}.sbhd .pic{width:46px;height:46px}.sbhd h3{font-size:18px}.sbhd p{font-size:12.5px}.sbhd .cnt{padding:4px 9px;font-size:13px}.sbhd .cnt b{font-size:17px}.sbx{width:36px;height:36px}
  .sbhd .say p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  .sbtabs{margin:0 10px}.sbtabs button{font-size:12px;padding:6px 2px 5px}
  .sbbd{padding:10px 10px 4px}.sbgrid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 4px}
  .sbm{width:76px;height:76px}.sbs .sba,.sbs .sba img{width:58px;height:58px}
}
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
  function render() {
    if (!ov) return;
    const x = X(), esc = C.esc, D = data(), Pg = pages(), all = ORDER.reduce((a, r) => a + Pg[r].length, 0), got = ORDER.reduce((a, r) => a + Pg[r].filter(id => D.g[id]).length, 0);
    if (!page || !Pg[page]) page = ORDER.find(r => Pg[r].some(id => !D.g[id])) || 'asia';
    const L = Pg[page], n = L.filter(id => D.g[id]).length, won = !!D.r[page];
    const tabs = ORDER.map(r => { const k = Pg[r].filter(id => D.g[id]).length;
      return `<button type="button" role="tab" data-r="${r}" class="${r === page ? 'on' : ''}${D.r[r] ? ' done' : ''}" aria-selected="${r === page}" style="--c:${COL[r]}"><span>${esc(label(r))}</span><em dir="ltr">${k}/${Pg[r].length}</em></button>`; }).join('');
    const st = id => { const on = !!D.g[id], g = G(id), pl = place(id);
      return `<button type="button" class="sbs${on ? ' on' : ''}${on && fresh.has(id) ? ' pop' : ''}" data-g="${id}" style="--sc:${COL[page]};--r:${rot(id)}" aria-label="${esc(gn(id))}">
        <span class="sbm"><span class="sba">${C.art ? C.art(id) : ''}</span>${on ? `<span class="sbd" dir="ltr">${dstr(D.g[id])}</span>` : ''}</span>
        <b>${esc(gn(id))}</b><small>${esc(pl).replace(/・/g, '・<wbr>')}</small></button>`; };
    const fn = fname(page);
    ov.innerHTML = `<div class="sbp" role="dialog" aria-modal="true" aria-label="${esc(x.t)}" style="--c:${COL[page]}">
      <div class="sbhd"><span class="pic">${BOOK}</span><div class="say"><h3>${esc(x.t)}</h3><p>${esc(x.sub)}</p></div><span class="cnt" dir="ltr"><b>${got}</b> / ${all}</span><button type="button" class="sbx" aria-label="close">✕</button></div>
      <div class="sbtabs" role="tablist">${tabs}</div>
      <div class="sbbd">
        <div class="sbrw${won ? ' got' : ''}"><span class="fr">${fimg(page)}</span><span class="md"><b>${esc(fill(won ? x.rwGot : x.rw, { f: fn }))}</b>
          <span class="pg"><span class="bar"><i style="width:${Math.round(n / Math.max(1, L.length) * 100)}%"></i></span><small dir="ltr">${n} / ${L.length}</small>${won || n >= L.length ? '' : `<small>${esc(fill(x.left, { n: L.length - n }))}</small>`}</span></span></div>
        <div class="sbgrid">${L.map(st).join('')}</div>
        ${n < L.length && C.play ? `<p class="sbtap">${esc(x.tap)}</p>` : ''}
      </div>
      ${C.go ? `<div class="sbft"><button type="button" class="sbmap" data-map="1">🗺️ ${esc(x.map)}</button></div>` : ''}</div>`;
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
        const tb = e.target.closest('[data-r]'); if (tb) { page = tb.dataset.r; try { C.sfx('tap'); } catch (x) {} render(); const g = ov.querySelector('.sbbd'); if (g) g.scrollTop = 0; return; }
        const m = e.target.closest('[data-map]'); if (m && C.go) { close(); try { C.sfx('tap'); } catch (x) {} C.go('map', page); return; }
        const s = e.target.closest('[data-g]'); if (s && C.play) { close(); try { C.sfx('tap'); } catch (x) {} C.play(s.dataset.g); }
      });
      addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('on')) close(); });
    }
    needMap(); render(); requestAnimationFrame(() => ov.classList.add('on'));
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
