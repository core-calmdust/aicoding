/* World Board Game Atlas — ボドゲ地図 (Atlas map tab): every game pinned where it was born on a world dot map.
   Drag / wheel / pinch to move around, region chips fly the view, tapping a pin draws that game's journey
   (the same route as its ヒストリア origin chapter) and opens its card with a ▶ button into the board view.
   Data: mapdata.js (generated from historia/s + historia/<lang>, see tools note at the top of that file),
   land: historia/map.js (coarse, first paint) → historia/map-fine.js (sharper dots once loaded).
   app.js calls AtlasMap.render(section, ctx) whenever the tab is shown or the language changes. */
(function () {
  'use strict';
  const V = 25;
  const UI = {
    ja: { more: 'もっと読む', less: '閉じる', hist: 'ヒストリア', title: '地図', sub: '世界のどこで生まれたゲーム？ ピンをタップすると、そのゲームの旅をたどれます。', all: 'すべて', asia: 'アジア', europe: 'ヨーロッパ', mea: '中東・アフリカ', americas: 'アメリカ', play: '遊ぶ', born: '発祥', era: '年代', route: 'ゲームの旅', hint: 'ドラッグで移動・ホイール／ピンチで拡大・矢印キーで選択', pick: 'ピンを選ぶと、ここにゲームの物語が出ます', reset: '全体を表示', n: '{n}タイトル', load: '地図をひらいています…' },
    en: { more: 'Read more', less: 'Show less', hist: 'Historia', title: 'Atlas', sub: 'Where in the world was each game born? Tap a pin to follow its journey.', all: 'All', asia: 'Asia', europe: 'Europe', mea: 'Middle East & Africa', americas: 'Americas', play: 'Play', born: 'Born in', era: 'Era', route: 'Its journey', hint: 'Drag to move · wheel / pinch to zoom · arrow keys to pick', pick: 'Pick a pin to read the story of that game', reset: 'Whole world', n: '{n} games', load: 'Unfolding the map…' },
    zh: { more: '展开全文', less: '收起', hist: '历史', title: '地图', sub: '每款游戏诞生在世界的哪里？点击图钉，追寻它的旅程。', all: '全部', asia: '亚洲', europe: '欧洲', mea: '中东・非洲', americas: '美洲', play: '开始', born: '发源地', era: '年代', route: '游戏之旅', hint: '拖动移动・滚轮／双指缩放', pick: '选择图钉，这里会显示游戏的故事', reset: '显示全图', n: '{n}款', load: '正在展开地图…' },
    ko: { more: '더 보기', less: '접기', hist: '히스토리아', title: '지도', sub: '각 게임은 세계 어디에서 태어났을까요? 핀을 누르면 그 게임의 여정을 따라갈 수 있어요.', all: '전체', asia: '아시아', europe: '유럽', mea: '중동・아프리카', americas: '아메리카', play: '플레이', born: '발상지', era: '연대', route: '게임의 여정', hint: '드래그로 이동・휠／핀치로 확대', pick: '핀을 고르면 여기에 게임 이야기가 나와요', reset: '전체 보기', n: '{n}개', load: '지도를 펼치는 중…' },
    es: { more: 'Leer más', less: 'Ver menos', hist: 'Historia', title: 'Atlas', sub: '¿En qué parte del mundo nació cada juego? Toca un pin para seguir su viaje.', all: 'Todo', asia: 'Asia', europe: 'Europa', mea: 'Oriente Medio y África', americas: 'América', play: 'Jugar', born: 'Origen', era: 'Época', route: 'Su viaje', hint: 'Arrastra para mover · rueda / pellizca para ampliar', pick: 'Elige un pin para leer la historia del juego', reset: 'Todo el mundo', n: '{n} juegos', load: 'Desplegando el mapa…' },
    fr: { more: 'Lire la suite', less: 'Réduire', hist: 'Historia', title: 'Atlas', sub: 'Où chaque jeu est-il né ? Touchez une épingle pour suivre son voyage.', all: 'Tout', asia: 'Asie', europe: 'Europe', mea: 'Moyen-Orient et Afrique', americas: 'Amériques', play: 'Jouer', born: 'Origine', era: 'Époque', route: 'Son voyage', hint: 'Glisser pour déplacer · molette / pincer pour zoomer', pick: 'Choisissez une épingle pour lire l’histoire du jeu', reset: 'Monde entier', n: '{n} jeux', load: 'Dépliage de la carte…' },
    pt: { more: 'Ler mais', less: 'Mostrar menos', hist: 'Historia', title: 'Atlas', sub: 'Onde nasceu cada jogo? Toque num pino para seguir a viagem dele.', all: 'Todos', asia: 'Ásia', europe: 'Europa', mea: 'Oriente Médio e África', americas: 'Américas', play: 'Jogar', born: 'Origem', era: 'Época', route: 'A viagem', hint: 'Arraste para mover · roda / pinça para ampliar', pick: 'Escolha um pino para ler a história do jogo', reset: 'Mundo todo', n: '{n} jogos', load: 'Abrindo o mapa…' },
    de: { more: 'Mehr lesen', less: 'Weniger', hist: 'Historia', title: 'Atlas', sub: 'Wo auf der Welt ist jedes Spiel entstanden? Tippe auf eine Nadel und folge seiner Reise.', all: 'Alle', asia: 'Asien', europe: 'Europa', mea: 'Nahost & Afrika', americas: 'Amerika', play: 'Spielen', born: 'Herkunft', era: 'Zeit', route: 'Seine Reise', hint: 'Ziehen zum Bewegen · Rad / Pinch zum Zoomen', pick: 'Wähle eine Nadel, um die Geschichte des Spiels zu lesen', reset: 'Ganze Welt', n: '{n} Spiele', load: 'Karte wird entfaltet…' },
    hi: { more: 'और पढ़ें', less: 'कम दिखाएँ', hist: 'हिस्टोरिया', title: 'एटलस', sub: 'हर खेल दुनिया में कहाँ जन्मा? पिन पर टैप करके उसकी यात्रा देखें।', all: 'सभी', asia: 'एशिया', europe: 'यूरोप', mea: 'मध्य पूर्व व अफ़्रीका', americas: 'अमेरिका', play: 'खेलें', born: 'जन्मस्थान', era: 'काल', route: 'खेल की यात्रा', hint: 'खींचकर घुमाएँ · व्हील / पिंच से ज़ूम', pick: 'पिन चुनें, यहाँ खेल की कहानी दिखेगी', reset: 'पूरी दुनिया', n: '{n} खेल', load: 'नक्शा खुल रहा है…' },
    ar: { more: 'اقرأ المزيد', less: 'عرض أقل', hist: 'هيستوريا', title: 'الأطلس', sub: 'أين وُلدت كل لعبة في العالم؟ المس دبوسًا لتتبع رحلتها.', all: 'الكل', asia: 'آسيا', europe: 'أوروبا', mea: 'الشرق الأوسط وأفريقيا', americas: 'الأمريكتان', play: 'العب', born: 'المنشأ', era: 'الحقبة', route: 'رحلتها', hint: 'اسحب للتحريك · العجلة / القرص للتكبير', pick: 'اختر دبوسًا لتقرأ قصة اللعبة', reset: 'العالم كله', n: '{n} ألعاب', load: 'جارٍ فتح الخريطة…' },
    ru: { more: 'Подробнее', less: 'Свернуть', hist: 'История', title: 'Карта', sub: 'Где родилась каждая игра? Нажмите на метку, чтобы проследить её путь.', all: 'Все', asia: 'Азия', europe: 'Европа', mea: 'Ближний Восток и Африка', americas: 'Америка', play: 'Играть', born: 'Родина', era: 'Эпоха', route: 'Её путь', hint: 'Тяните — двигать · колесо / щипок — масштаб · стрелки — выбор', pick: 'Выберите метку, чтобы прочитать историю игры', reset: 'Весь мир', n: 'Игр: {n}', load: 'Разворачиваем карту…' },
    'zh-TW': { more: '閱讀更多', less: '收合', hist: '歷史館', title: '地圖', sub: '每款遊戲誕生在世界的哪裡？點選圖釘追尋它的旅程。', all: '全部', asia: '亞洲', europe: '歐洲', mea: '中東・非洲', americas: '美洲', play: '開始玩', born: '發源地', era: '年代', route: '流傳路線', hint: '拖曳移動・滾輪／雙指縮放・方向鍵選擇', pick: '選擇圖釘，閱讀那款遊戲的故事', reset: '全世界', n: '{n}款遊戲', load: '展開地圖中…' },
    id: { more: 'Selengkapnya', less: 'Lebih sedikit', hist: 'Historia', title: 'Peta', sub: 'Di mana setiap permainan lahir? Ketuk pin untuk mengikuti perjalanannya.', all: 'Semua', asia: 'Asia', europe: 'Eropa', mea: 'Timur Tengah & Afrika', americas: 'Amerika', play: 'Main', born: 'Lahir di', era: 'Era', route: 'Perjalanannya', hint: 'Seret untuk geser · roda / cubit untuk zoom · tombol panah untuk memilih', pick: 'Pilih pin untuk membaca kisah permainan itu', reset: 'Seluruh dunia', n: '{n} permainan', load: 'Membentangkan peta…' },
    tr: { more: 'Devamı', less: 'Daha az', hist: 'Historia', title: 'Harita', sub: 'Her oyun dünyanın neresinde doğdu? Yolculuğunu izlemek için bir iğneye dokun.', all: 'Tümü', asia: 'Asya', europe: 'Avrupa', mea: 'Orta Doğu ve Afrika', americas: 'Amerika', play: 'Oyna', born: 'Doğduğu yer', era: 'Dönem', route: 'Yolculuğu', hint: 'Taşımak için sürükle · yakınlaştırmak için tekerlek / çimdik · seçmek için ok tuşları', pick: 'O oyunun hikâyesini okumak için bir iğne seç', reset: 'Tüm dünya', n: '{n} oyun', load: 'Harita açılıyor…' },
  };
  const REG = ['all', 'asia', 'europe', 'mea', 'americas'];
  const W0 = 360, H0 = 128.5;   // map units: 1 = 1° of longitude, equirectangular 72.5°N…56°S
  const LAT0 = 72.5;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const load = src => new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s); });
  let dataP = null, fineP = null, want = null;
  const ensure = () => dataP || (dataP = Promise.all([window.ATLAS_MAP_DATA ? 0 : load('mapdata.js?v=' + V), window.HISTORIA_MAP ? 0 : load('historia/map.js?v=6')]));
  const masks = {};
  function mask(M, key) {
    if (!M) return null; if (masks[key]) return masks[key];
    const rows = M.rows.split('|'), nc = Math.round(360 / M.step), g = new Uint8Array(nc * rows.length);
    rows.forEach((row, y) => { let x = 0; row.split('.').forEach((v, i) => { const n = parseInt(v, 36); if (i & 1) g.fill(1, y * nc + x, y * nc + x + n); x += n; }); });
    return masks[key] = { g, nc, nr: rows.length, step: M.step, lat0: M.lat0 };
  }
  const regionOf = ([lon, lat]) => lon < -30 ? 'americas' : lon >= 60 ? 'asia' : lat >= 36 ? 'europe' : 'mea';
  const toU = ([lon, lat]) => [lon + 180, LAT0 - lat];

  // module state survives re-renders (language change, coming back to the tab)
  // (2026-11-24 rubric vagueName) the zoom buttons' spoken names, shared with the museum's tree and paintings
  const ZT = window.AtlasZoomT = {"ja": ["拡大", "縮小", "全体を表示"], "en": ["Zoom in", "Zoom out", "Show all"], "zh": ["放大", "缩小", "显示全部"], "zh-TW": ["放大", "縮小", "顯示全部"], "ko": ["확대", "축소", "전체 보기"], "es": ["Acercar", "Alejar", "Ver todo"], "fr": ["Zoomer", "Dézoomer", "Tout afficher"], "pt": ["Aproximar", "Afastar", "Ver tudo"], "de": ["Vergrößern", "Verkleinern", "Alles zeigen"], "ru": ["Увеличить", "Уменьшить", "Показать всё"], "tr": ["Yakınlaştır", "Uzaklaştır", "Tümünü göster"], "id": ["Perbesar", "Perkecil", "Tampilkan semua"], "hi": ["बड़ा करें", "छोटा करें", "सब दिखाएँ"], "ar": ["تكبير", "تصغير", "عرض الكل"]};
  const zl = (l, i) => (ZT[l] || ZT.en)[i];
  let ctx = null, lang = 'ja', host = null, el = {}, view = null, sel = null, reg = 'all', anim = 0, ro = null, raf = 0;
  const u = k => (UI[lang] || UI.en)[k] || UI.en[k];
  const PAINT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="1"/><path d="M3.5 16l5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="9" r="1.4"/></svg>';
  const READ_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h9l3 3v13H6z"/><path d="M9 10h6M9 13h6M9 16h4"/></svg>';
  const D = id => window.ATLAS_MAP_DATA && window.ATLAS_MAP_DATA[id];
  const games = () => ctx.games.filter(g => D(g.id));
  const home = g => { const d = D(g.id); return d.p[d.h]; };
  const hasH = id => !!(window.Historia && Historia.has && Historia.has(id));
  const pick = (o, l) => o ? (o[l] != null ? o[l] : o.en) : '';

  /* ---------- view: centre (map units) + zoom (px per unit), clamped so the map always covers the box ---------- */
  function box() { return { w: el.map.clientWidth || 1, h: el.map.clientHeight || 1 }; }
  const zMin = () => box().w / W0;   // the whole world fits the width (the box is a little taller than the map: sea above and below)
  const zMax = () => zMin() * 9;
  function clamp(v) {
    const b = box(), z = Math.max(zMin(), Math.min(zMax(), v.z)), hw = b.w / 2 / z, hh = b.h / 2 / z;
    // an axis where the world is smaller than the box can still be dragged, as long as the world stays inside the box
    // (phones: zoomed in a little, the map moves up/down as well as sideways); bigger than the box: it always covers it
    // plus some slack past the world's edges (a quarter of the box), so a game near the top / an edge can be brought
    // toward the middle — tafl's Scandinavia, for one — instead of stopping hard at the edge
    const ax = (c, h, L, m) => h * 2 >= L ? Math.max(L - h - m, Math.min(h + m, c)) : Math.max(h - m, Math.min(L - h + m, c));
    // (2026-11-27 ユーザー: 地図は水平方向なら永久ループ、負荷を増やさずに) east–west the world goes round: x is kept in 0…W0 and the dots,
    // pins and routes are drawn from it modulo the world's width — the same number of dots and one pin per game, as before
    return { x: ((v.x % W0) + W0) % W0, y: ax(v.y, hh, H0, hh * .5), z };
  }
  const sx = (v, x) => (x - v.x) * v.z + box().w / 2, sy = (v, y) => (y - v.y) * v.z + box().h / 2;
  const near = (x, to) => x + W0 * Math.round((to - x) / W0);   // the copy of a longitude nearest another (the world repeats east–west)
  // the view that frames a set of points with a margin (pins near the edge still fit with their icon)
  // (pts: [lon, lat]; or, with inU, points already in map units — a journey laid out east–west by routeU, which may run past 0…W0)
  function fit(pts, pad = 1.6, inU = false) {
    const b = box(); if (!pts.length) return clamp({ x: W0 / 2, y: H0 / 2 - 8, z: 0 });
    const U = inU ? pts : pts.map(toU), x0 = Math.min(...U.map(p => p[0])), x1 = Math.max(...U.map(p => p[0])), y0 = Math.min(...U.map(p => p[1])), y1 = Math.max(...U.map(p => p[1]));
    const w = Math.max(26, (x1 - x0) * pad + 14), h = Math.max(16, (y1 - y0) * pad + 12);
    return clamp({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(b.w / w, b.h / h) });
  }
  // (2026-12-09 ユーザー: プリズマティカ・フリックリンクスなどで地図の位置が合わない) a game's journey in map units, each stop
  // the short way (east or west, across the date line too) from the stop the route reaches it from, starting at the home
  // stop — so the view that frames it (select → fit) and the arcs drawn (routeSvg) follow the same way round the world.
  // Before, the view framed the raw longitudes: a journey that crosses the Pacific (America → Japan) was framed as the
  // whole world with its home at the edge, and an arc joining two stops that were not next to each other in the list
  // could run the long way round. Stops no route reaches sit by the home stop's copy of the world.
  function routeU(d) {
    const U = d.p.map(toU), h = d.h || 0, E = d.r && d.r.length ? d.r : U.slice(1).map((_, i) => [i, i + 1]), done = new Set([h]), q = [h];
    while (q.length) { const a = q.shift(); E.forEach(([x, y]) => { const n = x === a ? y : y === a ? x : -1; if (n < 0 || done.has(n) || !U[n]) return; U[n] = [near(U[n][0], U[a][0]), U[n][1]]; done.add(n); q.push(n); }); }
    const R = U.map((p, i) => done.has(i) ? p : [near(p[0], U[h][0]), p[1]]), xs = R.map(p => p[0]);
    if (Math.max(...xs) - Math.min(...xs) <= W0 * .8) return R;
    // a journey all the way round the world (数独: Switzerland → America → Japan → Britain) can't be shown whole that way:
    // cut the world at the widest stretch of it no stop is in instead, so every stop is on screen at once
    const o = R.map(p => (((p[0] - R[h][0]) % W0) + W0) % W0).sort((a, b) => a - b);
    let cut = o[0] + W0, gap = W0 - o[o.length - 1];   // (the gap that wraps from the last stop round to the first)
    o.forEach((a, i) => { if (i && a - o[i - 1] > gap) { gap = a - o[i - 1]; cut = a; } });   // cut: the first stop east of the widest gap
    return R.map(([x, y]) => { let k = (((x - R[h][0]) % W0) + W0) % W0; if (k >= cut) k -= W0; return [R[h][0] + k, y]; });
  }
  function fly(to, ms = 650) {
    cancelAnimationFrame(anim); const from = { ...view }, t0 = performance.now(); to = { ...to, x: near(to.x, from.x) };
    // zoom travels in log space so a big zoom-in doesn't rush at the start
    const step = now => { const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      view = clamp({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, z: Math.exp(Math.log(from.z) + (Math.log(to.z) - Math.log(from.z)) * e) });
      draw(); if (k < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };

  // the starting view: the whole world on wide screens; on phones (a tall, narrow box) the part of it that holds the pins
  const home0 = () => box().w < 520 ? fit(games().map(home), 1.12) : fit([], 0);
  /* ---------- drawing ---------- */
  // the land dots' colour: worldmap.css --mapdot (atlas/skinui.js re-hues it to the worn skin, 2026-12-08)
  let dotK = null, dotC = '#e3cf9f';
  const dotCol = () => { const k = document.documentElement.dataset.skin || ''; if (k !== dotK && host) { dotK = k; dotC = getComputedStyle(host).getPropertyValue('--mapdot').trim() || '#e3cf9f'; } return dotC; };
  function draw() {
    if (!host || !host.isConnected || !el.map) return;
    const b = box(), v = view, dpr = Math.min(2, window.devicePixelRatio || 1), cv = el.cv;
    if (cv.width !== Math.round(b.w * dpr) || cv.height !== Math.round(b.h * dpr)) { cv.width = Math.round(b.w * dpr); cv.height = Math.round(b.h * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, b.w, b.h);
    const M = mask(window.HISTORIA_MAP_FINE, 'f') || mask(window.HISTORIA_MAP, 'c');
    if (M) {
      // dots stay the same size on screen; zooming in shows more of them (sharper coastlines with the fine mask)
      const P = b.w < 520 ? 7 : 8, r = P * .32;
      const x0 = v.x - b.w / 2 / v.z, y0 = v.y - b.h / 2 / v.z, ox = ((-x0 * v.z) % P + P) % P, oy = ((-y0 * v.z) % P + P) % P;
      g.fillStyle = dotCol(); g.beginPath();
      for (let y = oy + P / 2; y < b.h; y += P) {
        const lat = LAT0 - (y0 + y / v.z), row = Math.floor((M.lat0 - lat) / M.step); if (row < 0 || row >= M.nr) continue;
        for (let x = ox + P / 2; x < b.w; x += P) { const wx = x0 + x / v.z, col = Math.floor((((wx % W0) + W0) % W0) / M.step); if (col < M.nc && M.g[row * M.nc + col]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); } }
      }
      g.fill();
    }
    placePins();
  }
  // pins: one per game at its home, pushed apart in screen space when they crowd (a short leader line keeps the true spot)
  function placePins() {
    const v = view, b = box(), list = games(), S = b.w < 520 ? 34 : 46;
    const A = list.map(g => { const [x, y] = toU(home(g)); return { g, ax: sx(v, near(x, v.x)), ay: sy(v, y) }; });
    // crowded spots (three or more games within about a pin's width) become one bubble with the count; tapping it zooms in.
    // The picked game always keeps its own pin.
    // zoomed well in, every game gets its own pin again (games from the same city fan out round it, joined by short lines)
    const noClu = v.z >= zMax() * .45;
    const C = [], R2 = (S * 1.05) ** 2, free = A.filter(p => p.g.id !== sel);
    free.sort((p, q) => p.ax - q.ax);
    const used = new Set();
    free.forEach(p => {
      if (used.has(p)) return;
      const grp = free.filter(q => !used.has(q) && (q.ax - p.ax) ** 2 + (q.ay - p.ay) ** 2 < R2);
      if (grp.length < 3 || noClu) return;
      // grow once from the group's centre so the bubble takes its whole neighbourhood
      const cx = grp.reduce((s, q) => s + q.ax, 0) / grp.length, cy = grp.reduce((s, q) => s + q.ay, 0) / grp.length;
      const all = free.filter(q => !used.has(q) && (q.ax - cx) ** 2 + (q.ay - cy) ** 2 < R2 * 1.3);
      all.forEach(q => { used.add(q); q.clu = C.length; });
      C.push({ m: all, ax: all.reduce((s, q) => s + q.ax, 0) / all.length, ay: all.reduce((s, q) => s + q.ay, 0) / all.length });
    });
    const P = A.filter(p => p.clu == null).concat(C.map(c => ({ c, ax: c.ax, ay: c.ay })));
    P.forEach(p => { p.x = p.ax; p.y = p.ay - S * .62; });
    // (zoomed in without bubbles: more rounds and a weaker pull home, so neighbours fully clear each other)
    const IT = noClu ? 140 : 40, PULL = noClu ? .012 : .04, NEED = noClu ? 1.32 : .94;
    for (let it = 0; it < IT; it++) {
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const p = P[i], q = P[j]; let dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); const need = S * NEED;
        if (d >= need) continue; if (d < .01) { dx = (i % 2 ? 1 : -1) * .7; dy = .7; d = 1; }
        const k = (need - d) / 2 / d; p.x -= dx * k; p.y -= dy * k; q.x += dx * k; q.y += dy * k;
      }
      P.forEach(p => { p.x += (p.ax - p.x) * PULL; p.y += (p.ay - S * .62 - p.y) * PULL; });
    }
    // the bubbles
    const cl = el.clu; while (cl.children.length > C.length) cl.lastChild.remove();
    while (cl.children.length < C.length) { const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'amclu'; cl.appendChild(bt); }
    P.filter(p => p.c).forEach((p, k) => {
      const bt = cl.children[k], m = p.c.m, key = m.map(q => q.g.id).join(',');
      if (bt.dataset.k !== key) { bt.dataset.k = key; bt.innerHTML = m.slice(0, 2).map((q, i) => `<span class="ci i${i}" style="--c:${q.g.color}">${ctx.art(q.g)}</span>`).join('') + `<b>${m.length}</b>`;
        bt.setAttribute('aria-label', m.map(q => ctx.gname(q.g)).join(', ')); bt.title = m.map(q => ctx.gname(q.g)).join(' · '); }
      const dim = !!sel || (reg !== 'all' && m.every(q => regionOf(home(q.g)) !== reg));
      bt.classList.toggle('dim', dim);
      bt.style.transform = `translate(${(p.x - S / 2).toFixed(1)}px,${(p.y - S / 2).toFixed(1)}px)`;
      bt._pts = m.map(q => home(q.g));
    });
    A.forEach(p => { if (p.clu == null) return; const e = el.pins.querySelector(`[data-g="${p.g.id}"]`); if (e) e.style.visibility = 'hidden'; });
    { const keep = P.filter(p => !p.c); A.length = 0; keep.forEach(p => A.push(p)); }
    let lines = '';
    A.forEach(p => {
      const e = el.pins.querySelector(`[data-g="${p.g.id}"]`); if (!e) return;
      const out = p.x < -S || p.x > b.w + S || p.y < -S || p.y > b.h + S;
      e.style.transform = `translate(${(p.x - S / 2).toFixed(1)}px,${(p.y - S / 2).toFixed(1)}px)`; e.style.visibility = out ? 'hidden' : '';
      const dim = (reg !== 'all' && regionOf(home(p.g)) !== reg) || (!!sel && sel !== p.g.id);
      e.classList.toggle('dim', dim && sel !== p.g.id); e.classList.toggle('on', sel === p.g.id);
      if (!out) lines += `<line x1="${p.ax.toFixed(1)}" y1="${p.ay.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${(p.y + S * .42).toFixed(1)}" class="${dim ? 'dim' : ''}"/><circle cx="${p.ax.toFixed(1)}" cy="${p.ay.toFixed(1)}" r="3" class="${dim ? 'dim' : ''}" style="--c:${p.g.color}"/>`;
    });
    el.svg.setAttribute('viewBox', `0 0 ${b.w} ${b.h}`);
    const R = routeSvg(P.filter(p => p.x > -S && p.x < b.w + S).map(p => [p.x - S / 2 - 2, p.y - S / 2 - 2, p.x + S / 2 + 2, p.y + S / 2 + 10]), b);
    el.svg.innerHTML = R.under + `<g class="lead">${lines}</g>`;
    el.svg2.setAttribute('viewBox', `0 0 ${b.w} ${b.h}`); el.svg2.innerHTML = R.over; if (hotN != null) el.svg2.querySelectorAll(`.num[data-n="${hotN}"]`).forEach(n => n.classList.add('hot'));
  }
  // the selected game's journey: arcs between the stops, numbered dots and their names
  // the stops' names are set above the pins, each in the first spot around its dot that covers no pin, no other name
  // and stays inside the map (right, left, below, above, then the diagonals, then farther out)
  let mctx = null, hotN = null;   // hotN: the journey chip under the pointer (its stop stays lit through redraws)
  const fs = () => box().w < 520 ? 14 : 16;   // the stop names' size (matches --amFs in worldmap.css)
  const textW = s => { if (!mctx) { mctx = document.createElement('canvas').getContext('2d'); } mctx.font = '900 ' + fs() + 'px ' + (getComputedStyle(el.map).getPropertyValue('--font') || 'sans-serif'); return mctx.measureText(s).width; };
  function routeSvg(rects, b) {
    const d = sel && D(sel); if (!d) return { under: '', over: '' };
    const g = ctx.games.find(x => x.id === sel), v = view, P = (() => { const U = routeU(d), h = d.h || 0, o = near(U[h][0], v.x) - U[h][0];   // (the home stop where its pin is; the others the short way along the route)
      return U.map(([x, y]) => [sx(v, x + o), sy(v, y)]); })();
    const pins = pick(d.pn, lang) || [];
    const arcs = (d.r && d.r.length ? d.r : P.slice(1).map((_, i) => [i, i + 1])).map(([a, b]) => {
      const A = P[a], B = P[b]; if (!A || !B) return '';
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, k = .22 * L;
      return `<path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)}Q${(mx - dy / L * k).toFixed(1)} ${(my + dx / L * k - .1 * L).toFixed(1)} ${B[0].toFixed(1)} ${B[1].toFixed(1)}"/>`;
    }).join('');
    const hit = (r, q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1];
    const busy = rects.slice(), dots = [], lbl = [];
    // numbered stops (the numbers match the journey chips in the card); the home stop's number sits on its pin's corner
    P.forEach((p, i) => { const R = 9, home = i === d.h, x = home ? p[0] + 15 : p[0], y = home ? p[1] - 15 : p[1];
      dots.push(`<g class="num${home ? ' h' : ''}" data-n="${i}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R}"/><text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${i + 1}</text></g>`);
      if (!home) busy.push([p[0] - R - 1, p[1] - R - 1, p[0] + R + 1, p[1] + R + 1]); });
    P.forEach((p, i) => {
      const s = pins[i]; if (i === d.h || !s) return;
      const w = textW(s) + 8, h = fs() + 6, G = 10;
      let best = null;
      for (const e of [0, 22, 46]) {
        for (const [ox, oy] of [[G + e, -h / 2], [-G - e - w, -h / 2], [-w / 2, G + e], [-w / 2, -G - e - h], [G * .7 + e, G * .7 + e], [G * .7 + e, -G * .7 - e - h], [-G * .7 - e - w, G * .7 + e], [-G * .7 - e - w, -G * .7 - e - h]]) {
          const r = [p[0] + ox, p[1] + oy, p[0] + ox + w, p[1] + oy + h];
          if (r[0] < 4 || r[1] < 4 || r[2] > b.w - 52 || r[3] > b.h - 4) continue;
          if (busy.some(q => hit(r, q))) continue;
          best = { r, e }; break;
        }
        if (best) break;
      }
      if (!best) best = { r: [p[0] + G, p[1] - h / 2, p[0] + G + w, p[1] + h / 2], e: 0 };
      busy.push(best.r);
      const [x0, y0, x1, y1] = best.r, cx = Math.max(x0, Math.min(x1, p[0])), cy = Math.max(y0, Math.min(y1, p[1]));
      lbl.push((best.e ? `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}"/>` : '') +
        `<text x="${(x0 + 4).toFixed(1)}" y="${(y0 + fs() + 1).toFixed(1)}">${esc(s)}</text>`);
    });
    const st = `style="--c:${g ? g.color : '#c48a4a'}"`;
    return { under: `<g class="route" ${st}>${arcs}</g>`, over: `<g class="route lbl" ${st}>${lbl.join('')}${dots.join('')}</g>` };
  }

  /* ---------- the side card ---------- */
  function info() {
    const g = sel && ctx.games.find(x => x.id === sel), d = g && D(g.id);
    if (!g || !d) { el.info.innerHTML = `<div class="amempty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg><p>${esc(u('pick'))}</p></div>`; return; }
    const pins = pick(d.pn, lang) || [], order = d.p.map((_, i) => i);
    el.info.innerHTML = `<span class="amart ph" style="--c:${g.color}" aria-hidden="true">${ctx.art(g)}</span><div class="amtop" style="--c:${g.color}"><span class="amart">${ctx.art(g)}</span><div><small class="round">${esc(ctx.no(g))}</small><b>${esc(ctx.gname(g))}</b></div></div>
      <div class="amfacts"><span><i>${esc(u('born'))}</i><b>${esc(pins[d.h] || '')}</b></span><span><i>${esc(u('era'))}</i><b>${esc(pick(d.era, lang))}</b></span></div>
      <div class="amstory"><h3>${esc(pick(d.t, lang))}</h3><p class="amd">${esc(pick(d.d, lang))}</p><button type="button" class="ammore" aria-expanded="false" hidden>${esc(u('more'))}</button></div>
      ${pins.length > 1 ? `<div class="amjour" style="--c:${g.color}"><i>${esc(u('route'))}</i><div>${order.map(i => `<span class="${i === d.h ? 'h' : ''}" data-n="${i}"><u>${i + 1}</u>${esc(pins[i] || '')}</span>`).join('<em>›</em>')}</div></div>` : ''}
      <div class="amacts"><button type="button" class="btn amplay" style="--c:${g.color}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>${esc(u('play'))}</button>
      ${hasH(g.id) ? `<button type="button" class="amhist" style="--c:${g.color}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5.7 1.5 1.5z"/></svg>${esc(u('hist'))}</button>` : ''}</div>`;
    el.info.querySelector('.amplay').onclick = () => { const im = [...el.info.querySelectorAll('.amart img')].find(i => i.offsetParent); ctx.open(g.id, im); };
    const hb = el.info.querySelector('.amhist'); if (hb) hb.onclick = () => window.Historia.open(g.id);   // (opens the board view first, then the history over it)
    { const M = window.AtlasMuseum, rn = M && M.readList ? M.readList(g.id).length : 0, acts = el.info.querySelector('.amacts');   // (2026-11-24 ユーザー: 読み物とのつながり)
      // (2026-12-09 ユーザー: 特定の記事ではなく、記事のゲームで絞った一覧に — 絵画と同じ) the stories room filtered to this game, with how many there are
      if (rn && acts && host.closest('#pg-museum')) { acts.insertAdjacentHTML('beforeend', `<button type="button" class="amhist amread" aria-label="${esc(M.rname('read') + ' ' + rn)}" style="--c:${g.color}">${READ_SVG}<span>${esc(M.rname('read'))}</span><em>${rn}</em></button>`); acts.querySelector('.amread').onclick = () => M.openRead(g.id); }
      // (2026-11-27 ユーザー: このゲームが描かれた作品へ) the paintings room, filtered to this game — only when at least one work shows it
      if (M && M.paintOf && acts && host.closest('#pg-museum')) { const gid = g.id; M.paintOf(gid).then(n => { if (!n || sel !== gid || !acts.isConnected || acts.querySelector('.ampaint')) return;
        acts.insertAdjacentHTML('beforeend', `<button type="button" class="amhist ampaint" title="${esc(M.rname('paint'))}" aria-label="${esc(M.rname('paint') + ' ' + n)}" style="--c:${g.color}">${PAINT_SVG}<span>${esc(M.rname('paintP'))}</span><em>${n}</em></button>`); acts.querySelector('.ampaint').onclick = () => M.openPaint(gid); }); } }
    // the journey chips: hovering (or touching) one lights its numbered stop on the map
    el.info.querySelectorAll('.amjour [data-n]').forEach(ch => {
      const lit = on => { hotN = on ? ch.dataset.n : null; el.map.querySelectorAll(`.num[data-n="${ch.dataset.n}"]`).forEach(n => n.classList.toggle('hot', on)); };
      ch.addEventListener('pointerenter', () => lit(true)); ch.addEventListener('pointerleave', () => lit(false));
      ch.addEventListener('pointerdown', () => { lit(true); setTimeout(() => lit(false), 1200); });
    });
    // the story is cut to two lines; when it runs on, a toggle opens the card to the whole text
    if (el.info._amT) { clearTimeout(el.info._amT); el.info._amT = 0; } el.info.style.height = el.info.style.overflow = el.info.style.transition = '';
    el.info.classList.remove('open');
    const mb = el.info.querySelector('.ammore'), pd = el.info.querySelector('.amd');
    const lh = pd ? parseFloat(getComputedStyle(pd).lineHeight) || 24 : 24;
    if (mb && pd.scrollHeight > pd.clientHeight + 2 && pd.scrollHeight <= lh * 4 + 2) el.info.classList.add('open');   // up to 4 lines: the whole text, no toggle (2026-11-06)
    else if (mb && pd.scrollHeight > pd.clientHeight + 2) {
      mb.hidden = false;
      mb.onclick = () => {   // the card grows / shrinks smoothly (2026-11-06): its height animates between the two layouts
        const card = el.info, o = !card.classList.contains('open');
        mb.textContent = u(o ? 'less' : 'more'); mb.setAttribute('aria-expanded', o);
        if (card._amT) { clearTimeout(card._amT); card.style.height = card.style.overflow = card.style.transition = ''; }
        const h0 = card.offsetHeight;
        card.classList.toggle('open', o); const h1 = card.offsetHeight;   // (closing: measured shut, then held open while it shrinks)
        if (!o) card.classList.add('open');
        if (Math.abs(h1 - h0) < 2) { card.classList.toggle('open', o); return; }
        card.style.overflow = 'hidden'; card.style.height = h0 + 'px'; void card.offsetHeight;
        card.style.transition = 'height .34s cubic-bezier(.22,.72,.2,1)'; card.style.height = h1 + 'px';
        card._amT = setTimeout(() => { card._amT = 0; card.classList.toggle('open', o); card.style.height = card.style.overflow = card.style.transition = ''; }, 360);
      };
    }
  }
  // a bubble: fly in until its games stand apart (at least twice as close)
  function openClu(pts) { const f = fit(pts, 2.2), z = Math.max(f.z, view.z * 2.4, zMax() * .5); fly(clamp({ x: f.x, y: f.y, z })); }
  function select(id, flyTo = true) {
    sel = id; info(); renderList();
    if (id && flyTo) { const d = D(id); fly(fit(routeU(d), 1.35, true)); } else redraw();
    if (id && innerWidth < 820) {   // phones: keep the picked game's chip in view in the strip, and the card on screen
      const c = el.list.querySelector('.amrow.on'); if (c) el.list.scrollTo({ left: c.offsetLeft - 16, behavior: 'smooth' });
      const r = el.info.getBoundingClientRect(); if (r.bottom > innerHeight - 70) el.info.scrollIntoView({ behavior: 'smooth', block: 'end' }); }
  }
  function setReg(k) {
    reg = k; if (sel && k !== 'all' && regionOf(home(ctx.games.find(g => g.id === sel))) !== k) { sel = null; info(); }
    renderChips(); renderList();
    const pts = games().filter(g => k === 'all' || regionOf(home(g)) === k).map(home);
    fly(k === 'all' ? home0() : fit(pts, 1.25));
  }

  /* ---------- chips + list ---------- */
  function renderChips() {
    const n = k => games().filter(g => k === 'all' || regionOf(home(g)) === k).length;
    // (2026-12-01) 旅のパスポート (stamps.js): its button at the end of the chips, the stamps collected / all
    const sb = window.AtlasStamps && AtlasStamps.count ? AtlasStamps.count() : null;
    el.chips.innerHTML = REG.map(k => `<button type="button" class="chip cat" data-r="${k}" aria-pressed="${reg === k}">${esc(u(k))}<em>${n(k)}</em></button>`).join('')
      + (sb && sb.all ? `<button type="button" class="chip amsb" data-sb="1"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5" fill="#2f5aa8"/><circle cx="12" cy="10.5" r="3.6" fill="none" stroke="#ffd25a" stroke-width="1.5"/><path d="M8.4 10.5h7.2M12 6.9v7.2" stroke="#ffd25a" stroke-width="1.2"/><rect x="9" y="16.2" width="6" height="1.5" rx=".75" fill="#ffd25a"/></svg>${esc(sb.t)}<em dir="ltr">${sb.got}/${sb.all}</em></button>` : '');
    el.chips.querySelectorAll('[data-r]').forEach(b => b.onclick = () => setReg(b.dataset.r));
    const sbb = el.chips.querySelector('[data-sb]'); if (sbb) sbb.onclick = () => AtlasStamps.open(reg === 'all' ? null : reg);
  }
  function renderList() {
    const list = games().filter(g => reg === 'all' || regionOf(home(g)) === reg)
      .sort((a, b) => home(a)[0] - home(b)[0]);   // west → east, like reading the map
    el.list.innerHTML = list.map(g => { const d = D(g.id), pins = pick(d.pn, lang) || [];
      return `<button type="button" class="amrow${sel === g.id ? ' on' : ''}" data-g="${g.id}" style="--c:${g.color}"><span class="amart">${ctx.art(g)}</span><span class="tx"><b>${esc(ctx.gname(g))}</b><small>${esc(pins[d.h] || '')} · ${esc(pick(d.era, lang))}</small></span></button>`; }).join('');
    el.list.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { select(b.dataset.g); });
  }

  /* ---------- input: drag, wheel, pinch, double-tap; a short tap on a pin selects it ---------- */
  function bind() {
    const m = el.map, pts = new Map(); let st = null, moved = 0;
    const at = e => { const r = m.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const zoomAt = (px, py, k, v0 = view) => { const b = box(), nz = Math.max(zMin(), Math.min(zMax(), v0.z * k)), mx = v0.x + (px - b.w / 2) / v0.z, my = v0.y + (py - b.h / 2) / v0.z;
      return clamp({ x: mx - (px - b.w / 2) / nz, y: my - (py - b.h / 2) / nz, z: nz }); };
    m.addEventListener('pointerdown', e => {
      if (e.target.closest('.amzoom')) return;
      cancelAnimationFrame(anim); pts.set(e.pointerId, at(e)); moved = 0;
      const a = [...pts.values()], was = st; st = { v: { ...view }, a: a.map(p => p.slice()), d: a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0, t0: a.length > 1 && was ? was.t0 : performance.now(), multi: a.length > 1 || !!(was && was.multi) };
      m.classList.add('grab');
    });
    m.addEventListener('pointermove', e => {
      if (!st || !pts.has(e.pointerId)) return; pts.set(e.pointerId, at(e));
      const a = [...pts.values()];
      if (a.length > 1 && st.a.length > 1) {
        const d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), c0 = [(st.a[0][0] + st.a[1][0]) / 2, (st.a[0][1] + st.a[1][1]) / 2], c = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2];
        const v = zoomAt(c0[0], c0[1], d / (st.d || 1), st.v); view = clamp({ x: v.x - (c[0] - c0[0]) / v.z, y: v.y - (c[1] - c0[1]) / v.z, z: v.z }); moved = 99;
      } else {
        const dx = a[0][0] - st.a[0][0], dy = a[0][1] - st.a[0][1]; moved = Math.max(moved, Math.hypot(dx, dy));
        if (moved > 4) { m.setPointerCapture && m.setPointerCapture(e.pointerId); view = clamp({ x: st.v.x - dx / st.v.z, y: st.v.y - dy / st.v.z, z: st.v.z }); }
      }
      redraw();
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); m.classList.remove('grab');
      if (moved <= 4 && !pts.size) { const c = e.target.closest && e.target.closest('.amclu'); if (c && c._pts) { openClu(c._pts); } const p = e.target.closest && e.target.closest('.ampin'); if (p) select(p.dataset.g === sel ? null : p.dataset.g, p.dataset.g !== sel);
        // a clean tap on empty map (one finger, no drag, no pinch, not a long press) lets go of the picked game
        else if (!c && sel && st && !st.multi && performance.now() - st.t0 < 450) select(null); }
      if (!pts.size) st = null; else { const a = [...pts.values()]; st = { v: { ...view }, a, d: 0, t0: st ? st.t0 : 0, multi: true }; }
    };
    m.addEventListener('pointerup', up); m.addEventListener('pointercancel', up);
    m.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(anim); const [x, y] = at(e); view = zoomAt(x, y, Math.exp(-e.deltaY * .0016)); redraw(); }, { passive: false });
    m.addEventListener('dblclick', e => { if (e.target.closest('.ampin,.amzoom')) return; const [x, y] = at(e); fly(zoomAt(x, y, 2), 380); });
    // keyboard: +/- zoom while the map has focus (arrow keys pick pins: see the document listener below)
    m.addEventListener('keydown', e => {
      const k = e.key, b = box();
      if (k === 'Enter' && e.target.closest('.ampin')) { const id = e.target.closest('.ampin').dataset.g; select(id === sel ? null : id, id !== sel); e.preventDefault(); return; }
      if (k === '+' || k === '=') { fly(zoomAt(b.w / 2, b.h / 2, 1.6), 260); e.preventDefault(); }
      else if (k === '-') { fly(zoomAt(b.w / 2, b.h / 2, 1 / 1.6), 260); e.preventDefault(); }
    });
    el.zoom.querySelector('[data-z="in"]').onclick = () => { const b = box(); fly(zoomAt(b.w / 2, b.h / 2, 1.7), 320); };
    el.zoom.querySelector('[data-z="out"]').onclick = () => { const b = box(); fly(zoomAt(b.w / 2, b.h / 2, 1 / 1.7), 320); };
    el.zoom.querySelector('[data-z="all"]').onclick = () => { sel = null; info(); renderList(); reg = 'all'; renderChips(); renderList(); fly(home0()); };
  }

  /* ---------- arrow keys: move the selection to the nearest game in that direction (on the map, by the pins' true spots) ---------- */
  function stepSel(dx, dy) {
    const list = games().filter(g => reg === 'all' || regionOf(home(g)) === reg); if (!list.length) return;
    const at = g => toU(home(g));
    if (!sel || !list.some(g => g.id === sel)) {
      // nothing picked yet: start from the game nearest the middle of what is on screen
      const c = [view.x, view.y]; list.sort((a, b) => Math.hypot(at(a)[0] - c[0], at(a)[1] - c[1]) - Math.hypot(at(b)[0] - c[0], at(b)[1] - c[1])); select(list[0].id); return;
    }
    const p = at(list.find(g => g.id === sel)); let best = null, bs = Infinity;
    list.forEach(g => { if (g.id === sel) return; const q = at(g), vx = q[0] - p[0], vy = q[1] - p[1], along = vx * dx + vy * dy;
      if (along <= 0.01) return; const side = Math.abs(vx * dy - vy * dx), s = along + side * 2.2;
      if (s < bs) { bs = s; best = g; } });
    if (!best) {   // nothing further that way: the same spot (shared city) counts, in list order
      const same = list.filter(g => g.id !== sel && Math.hypot(at(g)[0] - p[0], at(g)[1] - p[1]) < .01); if (same.length && (dx > 0 || dy > 0)) best = same[0];
    }
    if (best) select(best.id);
  }
  document.addEventListener('keydown', e => {
    if (!host || !host.isConnected || !host.classList.contains('on') || !el.map) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const bv = document.getElementById('bv'); if ((bv && bv.classList.contains('on')) || (window.Historia && Historia.on)) return;
    const t = e.target; if (t && (t.closest('input,textarea,select,[contenteditable]') || (t.closest('.ov') && t.closest('.ov').classList.contains('on')))) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) { e.preventDefault(); stepSel(d[0], d[1]); return; }
    if (e.key === 'Enter' && sel && !(t && t.closest('button,a'))) { e.preventDefault(); const b = el.info.querySelector('.amplay'); if (b) b.click(); }
    else if (e.key === 'Escape' && sel) { select(null, false); }
  });

  /* ---------- entry ---------- */
  function render(sec, c) {
    ctx = c; lang = UI[c.lang] ? c.lang : 'en';
    if (host !== sec || !sec.querySelector('.ammap')) {
      host = sec;
      sec.innerHTML = `<div class="amhead"><h2 class="h" id="amTtl"></h2><p class="amsub" id="amSub"></p></div>
        <div class="chips cats amreg" id="amReg"></div>
        <div class="amwrap"><div class="card ammap" id="amMap" dir="ltr" tabindex="0"><canvas></canvas><svg class="amsvg" aria-hidden="true"></svg><div class="ampins"></div><div class="amclus"></div><svg class="amsvg amsvg2" aria-hidden="true"></svg>
          <div class="amzoom"><button type="button" data-z="in" aria-label="${zl(lang, 0)}">+</button><button type="button" data-z="out" aria-label="${zl(lang, 1)}">−</button><button type="button" data-z="all" aria-label="${zl(lang, 2)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5z"/></svg></button></div>
          <p class="amhint" id="amHint"></p><p class="amload" id="amLoad"></p></div>
          <aside class="card aminfo" id="amInfo" aria-live="polite"></aside></div>
        <div class="amlist" id="amList"></div>`;
      el = { map: sec.querySelector('#amMap'), cv: sec.querySelector('#amMap canvas'), svg: sec.querySelector('.amsvg'), svg2: sec.querySelector('.amsvg2'), pins: sec.querySelector('.ampins'), clu: sec.querySelector('.amclus'), zoom: sec.querySelector('.amzoom'),
        info: sec.querySelector('#amInfo'), chips: sec.querySelector('#amReg'), list: sec.querySelector('#amList') };
      bind();
      if (ro) ro.disconnect(); ro = new ResizeObserver(() => { if (view) { view = clamp(view); draw(); } }); ro.observe(el.map);
    }
    sec.querySelector('#amTtl').textContent = u('title'); sec.querySelector('#amSub').textContent = u('sub');
    sec.querySelector('#amHint').textContent = u('hint'); sec.querySelector('[data-z="all"]').setAttribute('aria-label', u('reset')); sec.querySelector('[data-z="all"]').title = u('reset');
    const ld = sec.querySelector('#amLoad'); ld.textContent = u('load'); ld.hidden = !!window.ATLAS_MAP_DATA;
    ensure().then(() => {
      if (!host || !host.isConnected) return; ld.hidden = true;
      const stp = id => window.AtlasStamps && AtlasStamps.has(id);   // (旅のパスポート: a played game's pin wears a little stamp)
      el.pins.innerHTML = games().map(g => `<button type="button" class="ampin${stp(g.id) ? ' st' : ''}" data-g="${g.id}" style="--c:${g.color}" aria-label="${esc(ctx.gname(g))}" title="${esc(ctx.gname(g))}">${ctx.art(g)}</button>`).join('');
      if (!view) { view = home0(); }
      if (want && REG.includes(want)) { reg = want; sel = null; }   // (the passport's 地図で見る: open on its page's region)
      view = clamp(view); renderChips(); renderList(); info(); draw();
      if (want) { const k = want; want = null; if (k !== 'all') setReg(k); }
      if (!fineP) fineP = load('historia/map-fine.js?v=6').then(redraw);
    });
  }
  window.AtlasMap = { render, regionOf, REG,
    label: (k, l) => (UI[l] || UI.en)[k] || UI.en[k],   // (the region chips' names, for the stories' shelf)
    pick: id => { if (!host || !host.isConnected || !D(id)) return false; select(id); return true; },   // (another room asks: show this game)
    region: k => { want = k; },   // (the next time the map opens: on this region — 旅のパスポート's 地図で見る)
    data: () => window.ATLAS_MAP_DATA ? Promise.resolve() : (ensure(), dataP) };   // (the games' places, for 旅のパスポート)
})();
