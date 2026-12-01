/* shared/skins/skins.js — 共通スキン（まいにち数独・すぴーど数独・さんすうクロス・ひとふでライン、2026-12）。仕様：claude/shared-chars-spec.md「スキン」。
   スキン＝ホームの背景（フェルトの情景）。盤・カード・文字は各ゲームのまま。1つのスキンを3作で共通に使う。
   絵：shared/skins/img/<id>.webp（R はくり返しのタイル 512px、SR 以上は横 1920×1200）と <id>-p.webp（縦 1080×1920）、サムネ t/<id>.webp。
   動く部品（SSR・UR）はここで DOM に重ねる（transform / opacity だけ。隠れたら止める、動きを減らす設定では出さない）。
   持ち物：まいにち数独の保存 D.sk・D.set.skin が正。ほかのゲームは台帳の sk・skin（SharedChars.applyLedger）。
   API：
     SharedSkins.list / info(id) / name(id, lang) / rarity(id) / thumb(id)
     SharedSkins.layer(el, id)        el の中にスキンの背景（＋動く部品）を描く（'' で空に）
     SharedSkins.openGacha(ctx)        スキンガチャ（キャラとは別のガチャ）。引いたら「着てみる」で試着
     SharedSkins.openPicker(ctx)       持っているスキンから選ぶ（設定から）
     ctx = { lang, pts(), pay(n) → bool, refund(n), owned() → {id:1}, add(ids), worn() → id, wear(id), preview(id), cost, cost10, dup: {R,SR,SSR,UR}, onChange() } */
(function () {
  'use strict';
  const BASE = (() => { try { return new URL('./', document.currentScript.src).href; } catch (e) { return '../shared/skins/'; } })();
  const V = 1;   // bump when the pictures are redrawn
  const RAR = ['N', 'R', 'SR', 'SSR', 'UR'];
  // id: [rarity 1 R … 4 UR, tile?, page colour, dark?, moving part, [names in 14 languages]]
  const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const D = {
    grid: [1, 1, '#eef4fb', 0, '', ['方眼のフェルト', 'Grid felt', '方格毛毡', '方格毛氈', '모눈 펠트', 'Fieltro cuadriculado', 'Feutre quadrillé', 'Feltro quadriculado', 'Kariertes Filz', 'Фетр в клетку', 'Kareli keçe', 'Flanel kotak-kotak', 'ग्रिड फेल्ट', 'لباد مربعات']],
    polka: [1, 1, '#fde8ee', 0, '', ['水玉のアップリケ', 'Polka-dot appliqué', '波点贴布', '波點貼布', '물방울 아플리케', 'Aplique de lunares', 'Appliqué à pois', 'Aplique de bolinhas', 'Punkte-Applikation', 'Аппликация в горошек', 'Puantiyeli aplike', 'Aplikasi polkadot', 'पोल्का डॉट एप्लिक', 'رقع منقطة']],
    gingham: [1, 1, '#fff8ec', 0, '', ['ギンガムチェック', 'Gingham', '格子布', '格子布', '깅엄 체크', 'Vichy', 'Vichy', 'Xadrez vichy', 'Vichy-Karo', 'Клетка виши', 'Pötikare', 'Kotak gingham', 'गिंगहैम चेक', 'قماش مربعات']],
    knit: [1, 1, '#cfe9d9', 0, '', ['しましまの毛糸', 'Striped knit', '条纹毛线', '條紋毛線', '줄무늬 털실', 'Punto a rayas', 'Tricot rayé', 'Tricô listrado', 'Streifenstrick', 'Полосатое вязание', 'Çizgili örgü', 'Rajutan bergaris', 'धारीदार बुनाई', 'حياكة مخططة']],
    numbers: [1, 1, '#f7f1ff', 0, '', ['数字のスタンプ', 'Number stamps', '数字印章', '數字印章', '숫자 도장', 'Sellos de números', 'Tampons chiffres', 'Carimbos de números', 'Zahlenstempel', 'Штампы с цифрами', 'Sayı damgaları', 'Stempel angka', 'अंकों की मुहरें', 'أختام الأرقام']],
    stars: [1, 1, '#2f3566', 1, '', ['夜の星もよう', 'Night stars', '夜晚星星', '夜晚星星', '밤의 별무늬', 'Estrellas nocturnas', 'Étoiles de nuit', 'Estrelas da noite', 'Nachtsterne', 'Ночные звёзды', 'Gece yıldızları', 'Bintang malam', 'रात के तारे', 'نجوم الليل']],
    patch: [1, 1, '#ffd6c8', 0, '', ['パッチワーク', 'Patchwork', '拼布', '拼布', '패치워크', 'Patchwork', 'Patchwork', 'Patchwork', 'Patchwork', 'Пэчворк', 'Kırkyama', 'Kain perca', 'पैचवर्क', 'الرقع المتنوعة']],
    marks: [1, 1, '#fffdf6', 0, '', ['ペンシルマーク', 'Pencil marks', '候选数标记', '候選數標記', '연필 메모', 'Marcas a lápiz', 'Notes au crayon', 'Marcas a lápis', 'Bleistiftnotizen', 'Карандашные пометки', 'Kurşun kalem notları', 'Catatan pensil', 'पेंसिल निशान', 'علامات القلم']],
    oneline: [1, 1, '#eafaf3', 0, '', ['ひとふでの線', 'One-stroke lines', '一笔画线条', '一筆畫線條', '한붓 선', 'Líneas de un trazo', 'Lignes d’un trait', 'Linhas de um traço', 'Linien in einem Zug', 'Линии одним росчерком', 'Tek çizgiler', 'Garis satu goresan', 'एक लकीर की रेखाएँ', 'خطوط بخط واحد']],
    checker: [1, 1, '#fff4e2', 0, '', ['チェッカー盤', 'Checkerboard', '跳棋盘', '跳棋盤', '체커판', 'Tablero de damas', 'Damier', 'Tabuleiro de damas', 'Damebrett', 'Шашечная доска', 'Dama tahtası', 'Papan dam', 'चेकर बोर्ड', 'رقعة الداما']],
    spring: [2, 0, '#fff4f7', 0, '', ['春のさくらの丘', 'Spring blossom hill', '春日樱花丘', '春日櫻花丘', '봄 벚꽃 언덕', 'Colina de cerezos', 'Colline des cerisiers', 'Colina das cerejeiras', 'Kirschblütenhügel', 'Весенний холм сакуры', 'Bahar kiraz tepesi', 'Bukit sakura musim semi', 'वसंत की चेरी पहाड़ी', 'تلة أزهار الربيع']],
    summer: [2, 0, '#e6f7ff', 0, '', ['夏の海と入道雲', 'Summer sea', '夏日大海', '夏日大海', '여름 바다', 'Mar de verano', 'Mer d’été', 'Mar de verão', 'Sommermeer', 'Летнее море', 'Yaz denizi', 'Laut musim panas', 'गर्मियों का समुद्र', 'بحر الصيف']],
    autumn: [2, 0, '#fff6e6', 0, '', ['秋の紅葉の森', 'Autumn woods', '秋日红叶林', '秋日紅葉林', '가을 단풍 숲', 'Bosque de otoño', 'Forêt d’automne', 'Bosque de outono', 'Herbstwald', 'Осенний лес', 'Sonbahar ormanı', 'Hutan musim gugur', 'पतझड़ का जंगल', 'غابة الخريف']],
    winter: [2, 0, '#f4f8ff', 0, '', ['冬の雪の村', 'Winter village', '冬日雪村', '冬日雪村', '겨울 눈 마을', 'Pueblo nevado', 'Village enneigé', 'Vila de inverno', 'Winterdorf', 'Зимняя деревня', 'Kış köyü', 'Desa musim dingin', 'सर्दियों का गाँव', 'قرية الشتاء']],
    library: [2, 0, '#3a3156', 1, '', ['夜の図書室', 'Library at night', '夜晚的图书室', '夜晚的圖書室', '밤의 도서실', 'Biblioteca de noche', 'Bibliothèque la nuit', 'Biblioteca à noite', 'Bibliothek bei Nacht', 'Ночная библиотека', 'Gece kütüphanesi', 'Perpustakaan malam', 'रात का पुस्तकालय', 'المكتبة ليلًا']],
    rain: [2, 0, '#d8e4f2', 0, '', ['雨の日のかさ', 'Rainy day', '雨天的伞', '雨天的傘', '비 오는 날', 'Día de lluvia', 'Jour de pluie', 'Dia de chuva', 'Regentag', 'Дождливый день', 'Yağmurlu gün', 'Hari hujan', 'बारिश का दिन', 'يوم ممطر']],
    sweets: [2, 0, '#ffe8f2', 0, '', ['数のおかし屋さん', 'Number sweet shop', '数字糖果店', '數字糖果店', '숫자 과자 가게', 'Dulcería de números', 'Confiserie des chiffres', 'Doceria dos números', 'Zahlen-Süßwarenladen', 'Лавка цифровых сладостей', 'Sayı şekercisi', 'Toko permen angka', 'अंकों की मिठाई दुकान', 'متجر حلوى الأرقام']],
    nightsky: [2, 0, '#1f2350', 1, '', ['星座の夜空', 'Constellation sky', '星座夜空', '星座夜空', '별자리 밤하늘', 'Cielo de constelaciones', 'Ciel de constellations', 'Céu de constelações', 'Sternbildhimmel', 'Небо созвездий', 'Takımyıldız gökyüzü', 'Langit rasi bintang', 'तारामंडल का आकाश', 'سماء الأبراج']],
    balloons: [3, 0, '#bfe6ff', 0, 'balloons', ['ふわふわ風船の空', 'Balloon sky', '气球天空', '氣球天空', '풍선 하늘', 'Cielo de globos', 'Ciel de ballons', 'Céu de balões', 'Ballonhimmel', 'Небо воздушных шаров', 'Balon gökyüzü', 'Langit balon', 'गुब्बारों का आकाश', 'سماء البالونات']],
    snowvillage: [3, 0, '#a9bde8', 0, 'snow', ['雪のふる数独村', 'Snowy sudoku village', '下雪的数独村', '下雪的數獨村', '눈 내리는 스도쿠 마을', 'Pueblo sudoku nevado', 'Village sudoku sous la neige', 'Vila sudoku na neve', 'Verschneites Sudoku-Dorf', 'Снежная деревня судоку', 'Karlı sudoku köyü', 'Desa sudoku bersalju', 'बर्फ़ीला सुडोकू गाँव', 'قرية السودوكو المثلجة']],
    fireflies: [3, 0, '#1c2a3a', 1, 'fireflies', ['ほたるの夜', 'Firefly night', '萤火虫之夜', '螢火蟲之夜', '반딧불이의 밤', 'Noche de luciérnagas', 'Nuit des lucioles', 'Noite de vaga-lumes', 'Glühwürmchennacht', 'Ночь светлячков', 'Ateş böceği gecesi', 'Malam kunang-kunang', 'जुगनुओं की रात', 'ليلة اليراعات']],
    shooting: [3, 0, '#2a2560', 1, 'meteors', ['流れ星の丘', 'Shooting-star hill', '流星之丘', '流星之丘', '별똥별 언덕', 'Colina de estrellas fugaces', 'Colline des étoiles filantes', 'Colina das estrelas cadentes', 'Sternschnuppenhügel', 'Холм падающих звёзд', 'Kayan yıldız tepesi', 'Bukit bintang jatuh', 'टूटते तारों की पहाड़ी', 'تلة الشهب']],
    constellation: [4, 0, '#151a40', 1, 'constellation', ['ひとふでの星座', 'One-stroke constellations', '一笔画星座', '一筆畫星座', '한붓 별자리', 'Constelaciones de un trazo', 'Constellations d’un trait', 'Constelações de um traço', 'Sternbilder in einem Zug', 'Созвездия одним росчерком', 'Tek çizgi takımyıldızları', 'Rasi bintang satu goresan', 'एक लकीर के तारामंडल', 'أبراج بخط واحد']],
    fireworks: [4, 0, '#1a1d48', 1, 'fireworks', ['数字の花火大会', 'Number fireworks', '数字烟花大会', '數字煙火大會', '숫자 불꽃놀이', 'Fuegos artificiales de números', 'Feux d’artifice des chiffres', 'Fogos de números', 'Zahlenfeuerwerk', 'Цифровой фейерверк', 'Sayı havai fişekleri', 'Kembang api angka', 'अंकों की आतिशबाज़ी', 'ألعاب نارية بالأرقام']],
  };
  const list = Object.keys(D);
  const ok = id => !!D[id];
  const rarity = id => ok(id) ? RAR[D[id][0]] : 'R';
  const name = (id, lang) => ok(id) ? D[id][5][Math.max(0, L.indexOf(lang))] : '';
  const thumb = id => BASE + 'img/t/' + id + '.webp?v=' + V;
  const pic = (id, portrait) => BASE + 'img/' + id + (portrait && !D[id][1] ? '-p' : '') + '.webp?v=' + V;
  const info = id => ok(id) ? { id, r: rarity(id), tile: !!D[id][1], page: D[id][2], dark: !!D[id][3], fx: D[id][4] } : null;
  const pool = r => list.filter(id => rarity(id) === r);
  const T = (k, lang, v) => (window.SharedCharsI18n ? SharedCharsI18n.t(k, lang, v) : k);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  /* ---------------- styles (once) ---------------- */
  let styled = false;
  function style() {
    if (styled) return; styled = true;
    const css = `
.ssk-bg{position:absolute;inset:0;background-position:center bottom;background-size:cover;background-repeat:no-repeat;pointer-events:none}
.ssk-bg.tile{background-size:256px 256px;background-repeat:repeat;background-position:0 0}
.ssk-bg::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.18),transparent 30%,transparent 70%,rgba(255,255,255,.12))}
.ssk-bg.dark::after{background:linear-gradient(180deg,rgba(10,10,30,.25),transparent 30%,transparent 70%,rgba(10,10,30,.2))}
.ssk-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.ssk-fx i{position:absolute;display:block;will-change:transform,opacity}
html.ssk-paused .ssk-fx i,html.ssk-paused .ssk-fx svg *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.ssk-fx{display:none}}
html.lite .ssk-fx{display:none}
@keyframes sskRise{from{transform:translate(0,0)}to{transform:translate(var(--dx,0),-125vh)}}
@keyframes sskSway{0%,100%{margin-left:-14px}50%{margin-left:14px}}
@keyframes sskFall{from{transform:translate(0,-10vh)}to{transform:translate(var(--dx,0),110vh)}}
@keyframes sskFly{0%{transform:translate(0,0);opacity:0}15%{opacity:1}50%{transform:translate(var(--dx),var(--dy));opacity:.9}85%{opacity:1}100%{transform:translate(0,0);opacity:0}}
@keyframes sskGlow{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes sskMeteor{0%,70%{transform:translate(0,0) rotate(-30deg);opacity:0}72%{opacity:1}86%{transform:translate(-55vw,32vw) rotate(-30deg);opacity:0}100%{opacity:0}}
@keyframes sskTwinkle{0%,100%{transform:scale(.7);opacity:.5}50%{transform:scale(1.15);opacity:1}}
@keyframes sskDraw{0%{stroke-dashoffset:1}60%,85%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
@keyframes sskBurst{0%,8%{transform:scale(.05);opacity:0}12%{opacity:1}45%{transform:scale(1);opacity:.95}70%,100%{transform:scale(1.15);opacity:0}}
.ssk-ov{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(40,30,70,.45);font-family:inherit;padding:12px}
.ssk-sheet{background:#fffaf2;color:#3a2d4d;border-radius:22px;max-width:640px;width:100%;max-height:calc(100dvh - 24px);overflow:auto;box-shadow:0 14px 40px rgba(40,30,70,.3);padding:18px 18px 16px;position:relative}
.ssk-sheet h3{margin:0 0 4px;font-size:19px;text-align:center}
.ssk-sheet .ssk-note{font-size:12.5px;color:#6b5f80;text-align:center;margin:0 0 10px;line-height:1.5}
.ssk-x{position:absolute;top:10px;right:12px;width:36px;height:36px;border-radius:50%;border:0;background:#f1eadf;color:#3a2d4d;font-size:20px;cursor:pointer}
[dir=rtl] .ssk-x{right:auto;left:12px}
.ssk-tabs{display:flex;gap:6px;justify-content:center;margin:2px 0 12px}
.ssk-tabs button{border:0;border-radius:999px;padding:8px 18px;font-weight:700;font-size:14px;background:#efe7f7;color:#5b4a7a;cursor:pointer}
.ssk-tabs button.on{background:#7a62c9;color:#fff}
.ssk-show{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:4px 0 12px}
.ssk-show img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:12px;box-shadow:0 3px 8px rgba(40,30,70,.15)}
.ssk-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.ssk-btn{border:0;border-radius:16px;padding:11px 18px;font-weight:700;font-size:15px;background:#7a62c9;color:#fff;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;min-width:132px;box-shadow:0 4px 0 #5a46a0}
.ssk-btn small{font-size:12px;opacity:.9;font-weight:600}
.ssk-btn.ghost{background:#efe7f7;color:#5b4a7a;box-shadow:0 4px 0 #d7cbe8}
.ssk-btn:disabled{opacity:.45;cursor:default}
.ssk-rates{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;font-size:12.5px;margin-top:12px;color:#6b5f80}
.ssk-rar{display:inline-block;border-radius:6px;padding:1px 6px;font-size:11px;font-weight:800;color:#fff;background:#8ec3f0}
.ssk-rar.SR{background:#a9a9c9}.ssk-rar.SSR{background:linear-gradient(135deg,#ffcf5a,#f0a020)}.ssk-rar.UR{background:linear-gradient(135deg,#ff9ad0,#9a7ae0)}
.ssk-res{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;margin:8px 0 12px}
.ssk-card{background:#fff;border-radius:14px;padding:6px;text-align:center;box-shadow:0 3px 10px rgba(40,30,70,.12);position:relative;animation:sskPop .45s cubic-bezier(.3,1.5,.5,1) both}
@keyframes sskPop{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}
.ssk-card img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:10px;display:block}
.ssk-card b{display:block;font-size:12.5px;margin:4px 0 2px;line-height:1.3}
.ssk-card .ssk-new{position:absolute;top:2px;left:2px;background:#ff6f8f;color:#fff;font-size:10px;font-weight:800;border-radius:6px;padding:1px 5px}
.ssk-card .ssk-dup{font-size:11px;color:#8a7f9a}
.ssk-card button{margin-top:4px;border:0;border-radius:10px;padding:5px 8px;font-size:12px;font-weight:700;background:#efe7f7;color:#5b4a7a;cursor:pointer;width:100%}
.ssk-card.r-SSR{box-shadow:0 0 0 2px #ffcf5a,0 3px 10px rgba(240,160,32,.3)}.ssk-card.r-UR{box-shadow:0 0 0 2px #c89af0,0 3px 14px rgba(154,122,224,.45)}
.ssk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}
.ssk-pick{border:0;background:#fff;border-radius:14px;padding:6px;cursor:pointer;text-align:center;box-shadow:0 3px 10px rgba(40,30,70,.12);font:inherit;color:inherit}
.ssk-pick img,.ssk-pick .ssk-none{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:10px;display:block;background:linear-gradient(135deg,#fff4ea,#eef4fb)}
.ssk-pick span{display:block;font-size:12px;font-weight:700;margin-top:4px;line-height:1.3}
.ssk-pick.on{box-shadow:0 0 0 3px #7a62c9}
.ssk-pick.lock img{filter:grayscale(1) brightness(1.1);opacity:.45}
.ssk-pick.lock{cursor:default}
.ssk-try{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 18px);transform:translateX(-50%);z-index:9001;background:#fffaf2;border-radius:20px;padding:10px 12px;display:flex;gap:8px;align-items:center;box-shadow:0 10px 30px rgba(40,30,70,.35);width:min(520px,calc(100vw - 24px))}
.ssk-try b{flex:1;min-width:0;font-size:13px;color:#3a2d4d;padding:0 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssk-try .ssk-btn{flex:none;min-width:0;padding:9px 14px;font-size:14px;white-space:nowrap}
@media (max-width:760px){.ssk-try{bottom:calc(env(safe-area-inset-bottom) + 78px)}}
.ssk-btns .ssk-btn{white-space:nowrap}
@media (max-width:420px){.ssk-btns .ssk-btn{min-width:0;flex:1}.ssk-res{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}}`;
    const s = document.createElement('style'); s.id = 'ssk-css'; s.textContent = css; document.head.appendChild(s);
    document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('ssk-paused', document.hidden));
  }
  /* ---------------- moving parts ---------------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const balloonSvg = c => `<svg viewBox="0 0 40 60" width="100%" height="100%"><path d="M20 40q-4 10 2 20" stroke="#a89fc8" stroke-width="1.5" fill="none"/><ellipse cx="20" cy="20" rx="15" ry="18" fill="${c}"/><ellipse cx="20" cy="20" rx="12" ry="15" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 2.5"/><ellipse cx="14" cy="12" rx="4" ry="6" fill="#fff" opacity=".45"/><path d="M17 37h6l-3 4z" fill="${c}"/></svg>`;
  function fx(host, kind) {
    const L = document.createElement('div'); L.className = 'ssk-fx'; let h = '';
    if (kind === 'balloons') for (let i = 0; i < 9; i++) { const c = ['#ff9eb8', '#ffe08a', '#9fd8f0', '#c7b3f2', '#9fe0b4'][i % 5], w = rnd(34, 58); h += `<i style="left:${rnd(2, 94)}%;bottom:-90px;width:${w}px;height:${w * 1.5}px;--dx:${rnd(-80, 80)}px;animation:sskRise ${rnd(16, 26)}s linear ${-rnd(0, 26)}s infinite">${balloonSvg(c)}</i>`; }
    if (kind === 'snow') for (let i = 0; i < 46; i++) { const r = rnd(4, 10); h += `<i style="left:${rnd(0, 100)}%;top:0;width:${r}px;height:${r}px;border-radius:50%;background:#fff;opacity:${rnd(.6, .95).toFixed(2)};box-shadow:0 0 3px rgba(255,255,255,.8);--dx:${rnd(-60, 60)}px;animation:sskFall ${rnd(9, 18)}s linear ${-rnd(0, 18)}s infinite"></i>`; }
    if (kind === 'fireflies') for (let i = 0; i < 26; i++) { const r = rnd(5, 9); h += `<i style="left:${rnd(4, 96)}%;top:${rnd(40, 92)}%;width:${r}px;height:${r}px;border-radius:50%;background:#fff7a0;box-shadow:0 0 10px 4px rgba(255,240,120,.55);--dx:${rnd(-70, 70)}px;--dy:${rnd(-60, 40)}px;animation:sskFly ${rnd(7, 13)}s ease-in-out ${-rnd(0, 13)}s infinite"></i>`; }
    if (kind === 'meteors') for (let i = 0; i < 4; i++) h += `<i style="left:${rnd(55, 100)}%;top:${rnd(2, 30)}%;width:160px;height:3px;border-radius:3px;background:linear-gradient(90deg,#fff,rgba(255,255,255,0));animation:sskMeteor ${rnd(6, 10)}s ease-in ${-rnd(0, 10)}s infinite"></i>`;
    if (kind === 'constellation') {
      const P = [[18, 30], [27, 18], [38, 26], [47, 14], [58, 24], [66, 36], [76, 22], [84, 32]];
      h += `<svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><path d="M${P.map(p => p.join(' ')).join('L')}" pathLength="1" fill="none" stroke="#ffe08a" stroke-width=".35" stroke-linecap="round" stroke-dasharray="1" style="animation:sskDraw 9s ease-in-out infinite"/>${P.map(([x, y], k) => `<circle cx="${x}" cy="${y}" r=".9" fill="#fff3c8" style="transform-origin:${x}px ${y}px;animation:sskTwinkle ${rnd(2, 3.5).toFixed(2)}s ease-in-out ${-k * .4}s infinite"/>`).join('')}</svg>`;
      for (let i = 0; i < 18; i++) { const r = rnd(3, 6); h += `<i style="left:${rnd(0, 100)}%;top:${rnd(0, 70)}%;width:${r}px;height:${r}px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff;animation:sskTwinkle ${rnd(1.8, 4)}s ease-in-out ${-rnd(0, 4)}s infinite"></i>`; }
    }
    if (kind === 'fireworks') for (let i = 0; i < 6; i++) { const c = ['#ff9eb8', '#ffe08a', '#9fd8f0', '#c7b3f2', '#9fe0b4', '#ffb36b'][i], s = rnd(140, 230), d = rnd(4.5, 6.5); h += `<i style="left:${rnd(8, 80)}%;top:${rnd(6, 40)}%;width:${s}px;height:${s}px;animation:sskBurst ${d}s ease-out ${-rnd(0, d)}s infinite"><svg viewBox="-50 -50 100 100" width="100%" height="100%">${[...Array(14).keys()].map(k => { const a = k / 14 * Math.PI * 2; return `<path d="M${(Math.cos(a) * 14).toFixed(1)} ${(Math.sin(a) * 14).toFixed(1)}L${(Math.cos(a) * 44).toFixed(1)} ${(Math.sin(a) * 44).toFixed(1)}" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="5 4"/><circle cx="${(Math.cos(a) * 46).toFixed(1)}" cy="${(Math.sin(a) * 46).toFixed(1)}" r="3" fill="${c}"/>`; }).join('')}<text x="0" y="8" font-size="22" font-weight="800" text-anchor="middle" fill="${c}" font-family="Fredoka,sans-serif">${'123456789'[Math.floor(Math.random() * 9)]}</text></svg></i>`; }
    L.innerHTML = h; host.appendChild(L);
  }
  /* draw a skin into el (position:fixed/absolute host). '' empties it */
  function layer(el, id) {
    if (!el) return; style();
    el.querySelectorAll('.ssk-bg,.ssk-fx').forEach(x => x.remove());
    if (!ok(id)) return;
    const I = info(id), portrait = innerHeight > innerWidth * 1.15;
    const b = document.createElement('div'); b.className = 'ssk-bg' + (I.tile ? ' tile' : '') + (I.dark ? ' dark' : '');
    b.style.backgroundColor = I.page; b.style.backgroundImage = `url(${pic(id, portrait)})`;
    el.appendChild(b);
    if (I.fx) fx(el, I.fx);
  }
  /* ---------------- the skin gacha ---------------- */
  const RATES = [['UR', .02], ['SSR', .08], ['SR', .3], ['R', .6]];
  function roll(minSR) { const rs = minSR ? RATES.filter(([r]) => r !== 'R') : RATES; let x = Math.random() * rs.reduce((a, [, p]) => a + p, 0); for (const [r, p] of rs) { if (x < p) { const P = pool(r); return P[Math.floor(Math.random() * P.length)]; } x -= p; } const P = pool('R'); return P[0]; }
  let ov = null;
  function close() { if (ov) { ov.remove(); ov = null; } }
  function sheet(html, ctx) {
    style(); close();
    ov = document.createElement('div'); ov.className = 'ssk-ov'; ov.setAttribute('dir', ctx.lang === 'ar' ? 'rtl' : 'ltr');
    ov.innerHTML = `<div class="ssk-sheet" role="dialog">${html}<button class="ssk-x" aria-label="close">×</button></div>`;
    ov.addEventListener('click', e => { if (e.target === ov || e.target.classList.contains('ssk-x')) { close(); ctx.onClose && ctx.onClose(); } });
    document.body.appendChild(ov); return ov;
  }
  const coin = '<svg viewBox="0 0 24 24" width="14" height="14" style="vertical-align:-2px"><circle cx="12" cy="12" r="10" fill="#ffcf3f" stroke="#d08a10" stroke-width="1.2"/><path d="M12 7.2l1.4 2.9 3.2.5-2.3 2.2.5 3.2-2.8-1.5-2.8 1.5.5-3.2-2.3-2.2 3.2-.5z" fill="#fff"/></svg>';
  const fmt = n => Math.round(n).toLocaleString('en');
  function openGacha(ctx) {
    const lg = ctx.lang, own = ctx.owned(), have = list.filter(id => own[id]).length;
    const sample = ['fireworks', 'snowvillage', 'spring'];
    sheet(`${ctx.tabs ? `<div class="ssk-tabs"><button data-t="ch">${esc(T('sk.tab.ch', lg))}</button><button class="on" data-t="sk">${esc(T('sk.tab.sk', lg))}</button></div>` : ''}
      <h3>${esc(T('sk.title', lg))}</h3><p class="ssk-note">${esc(T('sk.note', lg))}</p>
      <div class="ssk-show">${sample.map(id => `<img src="${thumb(id)}" alt="${esc(name(id, lg))}">`).join('')}</div>
      <p class="ssk-note">${coin} ${fmt(ctx.pts())} · ${esc(T('sk.owned', lg, { n: have, m: list.length }))}</p>
      <div class="ssk-btns"><button class="ssk-btn" data-n="1" ${ctx.pts() < ctx.cost ? 'disabled' : ''}>${esc(T('sk.one', lg))}<small>${coin} ${fmt(ctx.cost)}</small></button><button class="ssk-btn" data-n="10" ${ctx.pts() < ctx.cost10 ? 'disabled' : ''}>${esc(T('sk.ten', lg))}<small>${coin} ${fmt(ctx.cost10)}</small></button><button class="ssk-btn ghost" data-pick>${esc(T('sk.picker', lg))}</button></div>
      <p class="ssk-note" style="margin-top:8px">${esc(T('sk.tennote', lg))}</p>
      <div class="ssk-rates">${RATES.map(([r, p]) => `<span><span class="ssk-rar ${r}">${r}</span> ${(p * 100).toFixed(0)}%</span>`).join('')}</div>`, ctx);
    ov.querySelectorAll('[data-t=ch]').forEach(b => b.onclick = () => { close(); ctx.toChars && ctx.toChars(); });
    ov.querySelector('[data-pick]').onclick = () => openPicker(ctx);
    ov.querySelectorAll('[data-n]').forEach(b => b.onclick = () => pull(ctx, +b.dataset.n));
  }
  function pull(ctx, n) {
    const cost = n === 10 ? ctx.cost10 : ctx.cost; if (!ctx.pay(cost)) return;
    const own = Object.assign({}, ctx.owned()), res = [];
    for (let k = 0; k < n; k++) res.push(roll(false));
    if (n === 10 && !res.some(id => rarity(id) !== 'R')) res[9] = roll(true);
    let back = 0; const out = res.map(id => { const isNew = !own[id]; own[id] = 1; const rf = isNew ? 0 : (ctx.dup[rarity(id)] || 0); back += rf; return { id, isNew, rf }; });
    ctx.add(res); if (back) ctx.refund(back); ctx.onChange && ctx.onChange();
    const lg = ctx.lang;
    sheet(`<h3>${esc(T('sk.title', lg))}</h3><p class="ssk-note">${esc(T('sk.trynote', lg))}</p><div class="ssk-res">${out.map((o, k) => `<div class="ssk-card r-${rarity(o.id)}" style="animation-delay:${k * .07}s">${o.isNew ? `<span class="ssk-new">NEW</span>` : ''}<img src="${thumb(o.id)}" alt=""><span class="ssk-rar ${rarity(o.id)}">${rarity(o.id)}</span><b>${esc(name(o.id, lg))}</b>${o.isNew ? '' : `<span class="ssk-dup">${coin} +${fmt(o.rf)}</span>`}<button data-try="${o.id}">${esc(T('sk.try', lg))}</button></div>`).join('')}</div>
      <div class="ssk-btns"><button class="ssk-btn ghost" data-again>${esc(T('sk.again', lg))}</button><button class="ssk-btn" data-ok>OK</button></div>`, ctx);
    ov.querySelectorAll('[data-try]').forEach(b => b.onclick = () => tryOn(ctx, b.dataset.try));
    ov.querySelector('[data-again]').onclick = () => openGacha(ctx);
    ov.querySelector('[data-ok]').onclick = () => { close(); ctx.onClose && ctx.onClose(); };
  }
  /* try a skin on: the page behind shows it; a bar asks to keep it or go back */
  function tryOn(ctx, id) {
    close(); ctx.preview(id);
    const old = document.querySelector('.ssk-try'); if (old) old.remove();
    const bar = document.createElement('div'); bar.className = 'ssk-try'; bar.setAttribute('dir', ctx.lang === 'ar' ? 'rtl' : 'ltr');
    bar.innerHTML = `<b>${esc(name(id, ctx.lang))}</b><button class="ssk-btn ghost" data-b>${esc(T('sk.back', ctx.lang))}</button><button class="ssk-btn" data-w>${esc(T('sk.wear', ctx.lang))}</button>`;
    document.body.appendChild(bar);
    bar.querySelector('[data-b]').onclick = () => { bar.remove(); ctx.preview(ctx.worn()); };
    bar.querySelector('[data-w]').onclick = () => { bar.remove(); ctx.wear(id); };
  }
  function openPicker(ctx) {
    const lg = ctx.lang, own = ctx.owned(), cur = ctx.worn();
    sheet(`<h3>${esc(T('sk.picker', lg))}</h3><p class="ssk-note">${esc(T('sk.note', lg))}</p><div class="ssk-grid"><button class="ssk-pick ${!cur ? 'on' : ''}" data-id=""><span class="ssk-none"></span><span>${esc(T('sk.none', lg))}</span></button>${list.slice().sort((a, b) => (own[b] ? 1 : 0) - (own[a] ? 1 : 0)).map(id => `<button class="ssk-pick ${own[id] ? '' : 'lock'} ${id === cur ? 'on' : ''}" data-id="${id}" ${own[id] ? '' : 'disabled'}><img src="${thumb(id)}" alt="" loading="lazy"><span><span class="ssk-rar ${rarity(id)}">${rarity(id)}</span> ${own[id] ? esc(name(id, lg)) : '？？？'}</span></button>`).join('')}</div>
      <div class="ssk-btns" style="margin-top:12px"><button class="ssk-btn ghost" data-ga>${esc(T('sk.title', lg))}</button></div>`, ctx);
    ov.querySelectorAll('.ssk-pick:not([disabled])').forEach(b => b.onclick = () => { ctx.wear(b.dataset.id); openPicker(ctx); });
    ov.querySelector('[data-ga]').onclick = () => openGacha(ctx);
  }
  /* the collection's skin tab (each game's 図鑑): every skin, owned ones in colour, the worn one ringed; tap = wear (again = the usual) */
  function bookHtml(ctx) {
    style(); const lg = ctx.lang, own = ctx.owned(), cur = ctx.worn(), have = list.filter(id => own[id]).length;
    const order = ['UR', 'SSR', 'SR', 'R'];
    return `<p class="ssk-note">${esc(T('sk.note', lg))} · ${esc(T('sk.owned', lg, { n: have, m: list.length }))}</p><div class="ssk-grid"><button class="ssk-pick ${!cur ? 'on' : ''}" data-skw=""><span class="ssk-none"></span><span>${esc(T('sk.none', lg))}</span></button>${list.slice().sort((a, b) => (own[b] ? 1 : 0) - (own[a] ? 1 : 0) || order.indexOf(rarity(a)) - order.indexOf(rarity(b))).map(id => `<button class="ssk-pick ${own[id] ? '' : 'lock'} ${id === cur ? 'on' : ''}" data-skw="${id}" ${own[id] ? '' : 'disabled'}><img src="${thumb(id)}" alt="" loading="lazy"><span><span class="ssk-rar ${rarity(id)}">${rarity(id)}</span> ${own[id] ? esc(name(id, lg)) : '？？？'}</span></button>`).join('')}</div>`;
  }
  function wireBook(host, ctx, redraw) { host.querySelectorAll('[data-skw]:not([disabled])').forEach(b => b.onclick = () => { ctx.wear(b.dataset.skw); redraw && redraw(); }); }
  // the worn skin, mirrored for the first paint of any of the games
  const MIRROR = 'shared-skin';
  const mirror = id => { try { localStorage.setItem(MIRROR, id || ''); } catch (e) {} };
  window.SharedSkins = { list, info, name, rarity, thumb, pic, pool, layer, openGacha, openPicker, tryOn, close, mirror, bookHtml, wireBook, style, RATES, V };
})();
