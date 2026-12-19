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
  lbT: ['ログインボーナス', 'Login bonus', '登录奖励', '登入獎勵', '로그인 보너스', 'Bono diario', 'Bonus de connexion', 'Bônus diário', 'Login-Bonus', 'Бонус за вход', 'Giriş ödülü', 'Bonus login', 'लॉगिन बोनस', 'مكافأة الدخول'],
  lbDay: ['{n}日目', 'Day {n}', '第{n}天', '第{n}天', '{n}일째', 'Día {n}', 'Jour {n}', 'Dia {n}', 'Tag {n}', 'День {n}', '{n}. gün', 'Hari {n}', 'दिन {n}', 'اليوم {n}'],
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
  zeroone: (() => { const D = ['010110', '101001', '011010', '100101']; let s = ''; D.forEach((r, y) => [...r].forEach((d, x) => { const X = 10 + x * 26, Y = 6 + y * 26; s += d === '1' ? `<rect x="${X}" y="${Y}" width="20" height="20" rx="5"/>` : `<rect x="${X + 1.8}" y="${Y + 1.8}" width="16.4" height="16.4" rx="4" fill="none" stroke="#000" stroke-width="3.6"/>`; })); return '<g>' + s + '</g>'; })(),
  // なみまのしまじま: a corner of the sea chart, solved: rounded sea cells with a curl of foam, numbered islands and dots of land
  shima: '<g fill="none" stroke="#000" stroke-width="1.2" opacity=".45"><path d="M12 4V108"/><path d="M38 4V108"/><path d="M64 4V108"/><path d="M90 4V108"/><path d="M116 4V108"/><path d="M142 4V108"/><path d="M168 4V108"/><path d="M12 4H168"/><path d="M12 30H168"/><path d="M12 56H168"/><path d="M12 82H168"/><path d="M12 108H168"/></g><g><circle cx="25" cy="17" r="9.5" fill="none" stroke="#000" stroke-width="2.6"/><text x="25" y="22" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="13">2</text><circle cx="51" cy="17" r="2.6"/><rect x="66" y="6" width="22" height="22" rx="5" opacity=".6"/><path d="M70 18q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="92" y="6" width="22" height="22" rx="5" opacity=".6"/><path d="M96 18q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="118" y="6" width="22" height="22" rx="5" opacity=".6"/><path d="M122 18q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="155" cy="17" r="9.5" fill="none" stroke="#000" stroke-width="2.6"/><text x="155" y="22" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="13">1</text><rect x="14" y="32" width="22" height="22" rx="5" opacity=".6"/><path d="M18 44q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="40" y="32" width="22" height="22" rx="5" opacity=".6"/><path d="M44 44q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="66" y="32" width="22" height="22" rx="5" opacity=".6"/><path d="M70 44q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="103" cy="43" r="9.5" fill="none" stroke="#000" stroke-width="2.6"/><text x="103" y="48" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="13">3</text><rect x="118" y="32" width="22" height="22" rx="5" opacity=".6"/><path d="M122 44q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="144" y="32" width="22" height="22" rx="5" opacity=".6"/><path d="M148 44q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="25" cy="69" r="9.5" fill="none" stroke="#000" stroke-width="2.6"/><text x="25" y="74" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="13">1</text><rect x="40" y="58" width="22" height="22" rx="5" opacity=".6"/><path d="M44 70q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="77" cy="69" r="2.6"/><circle cx="103" cy="69" r="2.6"/><rect x="118" y="58" width="22" height="22" rx="5" opacity=".6"/><path d="M122 70q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="155" cy="69" r="9.5" fill="none" stroke="#000" stroke-width="2.6"/><text x="155" y="74" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="13">2</text><rect x="14" y="84" width="22" height="22" rx="5" opacity=".6"/><path d="M18 96q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="40" y="84" width="22" height="22" rx="5" opacity=".6"/><path d="M44 96q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="66" y="84" width="22" height="22" rx="5" opacity=".6"/><path d="M70 96q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="92" y="84" width="22" height="22" rx="5" opacity=".6"/><path d="M96 96q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="118" y="84" width="22" height="22" rx="5" opacity=".6"/><path d="M122 96q3.5-4 7 0t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="155" cy="95" r="2.6"/></g>',
  // まぜまぜポーション: three bottles with layers of potion, one corked
  potion: '<g fill="none" stroke="#000" stroke-width="4" stroke-linejoin="round"><path d="M26 14h16M28 14v10c-8 3-12 9-12 16v52a6 6 0 0 0 6 6h24a6 6 0 0 0 6-6V40c0-7-4-13-12-16V14"/><path d="M80 30h16M82 30v8c-7 3-10 8-10 14v40a6 6 0 0 0 6 6h20a6 6 0 0 0 6-6V52c0-6-3-11-10-14v-8"/><path d="M132 22h16M134 22v10c-8 3-12 9-12 16v44a6 6 0 0 0 6 6h24a6 6 0 0 0 6-6V48c0-7-4-13-12-16V22"/></g><g><path d="M16 70h36v22a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6z"/><path d="M16 52h36v10H16z"/><path d="M72 76h34v16a6 6 0 0 1-6 6H78a6 6 0 0 1-6-6z"/><path d="M122 56h36v36a6 6 0 0 1-6 6h-24a6 6 0 0 1-6-6z"/><rect x="131" y="10" width="18" height="12" rx="3"/></g>',
  // パールめぐり: a loop of cord through the grid, white pearls on its straights and black pearls on its corners
  pearl: '<path d="M24 20H96V56H156V96H60V72H24Z" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/><g fill="#fff" stroke="#000" stroke-width="4"><circle cx="60" cy="20" r="9"/><circle cx="126" cy="56" r="9"/><circle cx="108" cy="96" r="9"/><circle cx="24" cy="46" r="9"/></g><g><circle cx="96" cy="20" r="10"/><circle cx="156" cy="96" r="10"/><circle cx="60" cy="72" r="10"/></g>',
  // ほしぬいキルト: stitched patches, a seam and stars
  quilt: '<g fill="none" stroke="#000" stroke-width="2.4" stroke-dasharray="5 4" stroke-linecap="round"><path d="M12 4V108"/><path d="M38 4V108"/><path d="M64 4V108"/><path d="M90 4V108"/><path d="M116 4V108"/><path d="M142 4V108"/><path d="M168 4V108"/><path d="M12 4H168"/><path d="M12 30H168"/><path d="M12 56H168"/><path d="M12 82H168"/><path d="M12 108H168"/></g><g fill="none" stroke="#000" stroke-width="5"><path d="M12 30H64V82H116V56H168"/></g><g fill="#000"><path d="M25.0 8.0 27.4 13.7 33.6 14.2 28.9 18.3 30.3 24.3 25.0 21.1 19.7 24.3 21.1 18.3 16.4 14.2 22.6 13.7Z"/><path d="M77.0 34.0 79.4 39.7 85.6 40.2 80.9 44.3 82.3 50.3 77.0 47.0 71.7 50.3 73.1 44.3 68.4 40.2 74.6 39.7Z"/><path d="M155.0 8.0 157.4 13.7 163.6 14.2 158.9 18.3 160.3 24.3 155.0 21.1 149.7 24.3 151.1 18.3 146.4 14.2 152.6 13.7Z"/><path d="M51.0 86.0 53.4 91.7 59.6 92.2 54.9 96.3 56.3 102.3 51.0 99.0 45.7 102.3 47.1 96.3 42.4 92.2 48.6 91.7Z"/><path d="M129.0 60.0 131.4 65.7 137.6 66.2 132.9 70.3 134.3 76.3 129.0 73.0 123.7 76.3 125.1 70.3 120.4 66.2 126.6 65.7Z"/><path d="M103.0 86.0 105.4 91.7 111.6 92.2 106.9 96.3 108.3 102.3 103.0 99.0 97.7 102.3 99.1 96.3 94.4 92.2 100.6 91.7Z"/></g>',
  // ともしびギャラリー: a corner of the gallery floor — walls (one with its number plate), brass lamps and the light they throw
  gallery: (() => { const D = ['.Lx..2', '....L.', 'x1.x..', '.L...x']; let s = '<g fill="none" stroke="#000" stroke-width="1.2" opacity=".45">';
    for (let i = 0; i <= 6; i++) s += `<path d="M${12 + i * 26} 4V108"/>`; for (let j = 0; j <= 4; j++) s += `<path d="M12 ${4 + j * 26}H168"/>`; s += '</g><g>';
    D.forEach((r, y) => [...r].forEach((d, x) => { const X = 12 + x * 26, Y = 4 + y * 26, cx = X + 13, cy = Y + 13;
      if (d === 'x') s += `<rect x="${X + 1.5}" y="${Y + 1.5}" width="23" height="23" rx="3"/>`;
      else if (/\d/.test(d)) s += `<rect x="${X + 2.8}" y="${Y + 2.8}" width="20.4" height="20.4" rx="3" fill="none" stroke="#000" stroke-width="3"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="16">${d}</text>`;
      else if (d === 'L') s += `<circle cx="${cx}" cy="${cy}" r="6.5"/><g stroke="#000" stroke-width="2.4" stroke-linecap="round">${[0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k * .785, c = Math.cos(a), n = Math.sin(a); return `<path d="M${(cx + c * 8.5).toFixed(1)} ${(cy + n * 8.5).toFixed(1)}L${(cx + c * 11).toFixed(1)} ${(cy + n * 11).toFixed(1)}"/>`; }).join('')}</g>`;
    })); return s + '</g>'; })(),
  // もりのキャンプ場: a corner of the meadow — trees, the tent pitched beside each, and the crosses between
  camp: (() => { const D = ['.T^..T', 'x.T.^.', '^...x.', 'T.^T..']; let s = '<g fill="none" stroke="#000" stroke-width="1.2" opacity=".45">';
    for (let i = 0; i <= 6; i++) s += `<path d="M${12 + i * 26} 4V108"/>`; for (let j = 0; j <= 4; j++) s += `<path d="M12 ${4 + j * 26}H168"/>`; s += '</g><g>';
    D.forEach((r, y) => [...r].forEach((d, x) => { const X = 12 + x * 26, Y = 4 + y * 26, cx = X + 13;
      if (d === 'T') s += `<path d="M${cx} ${Y + 3}L${cx + 8} ${Y + 15}H${cx + 4}L${cx + 9} ${Y + 21}H${cx - 9}L${cx - 4} ${Y + 15}H${cx - 8}Z"/><rect x="${cx - 1.6}" y="${Y + 20}" width="3.2" height="4"/>`;
      else if (d === '^') s += `<path d="M${cx} ${Y + 4}L${cx + 10} ${Y + 22}H${cx - 10}Z"/><path d="M${cx} ${Y + 11}L${cx + 3.4} ${Y + 22}H${cx - 3.4}Z" fill="#fff"/>`;
      else if (d === 'x') s += `<path d="M${X + 8} ${Y + 8}L${X + 18} ${Y + 18}M${X + 18} ${Y + 8}L${X + 8} ${Y + 18}" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"/>`; }));
    return s + '</g>'; })(),
  // サムクロス: a corner of the grid — clue blocks cut by the diagonal, the white cells as outlines
  sumcross: (() => { const D = ['KKKKKK', 'KWWKKW', 'KWWWWW', 'KKWWKW']; let s = ''; D.forEach((r, y) => [...r].forEach((d, x) => { const X = 10 + x * 27, Y = 4 + y * 27;
    s += d === 'K' ? `<path d="M${X + 5} ${Y}h17v17Z"/><path d="M${X} ${Y + 5}v17h17Z"/>` : `<rect x="${X + 1.8}" y="${Y + 1.8}" width="18.4" height="18.4" rx="4" fill="none" stroke="#000" stroke-width="3.6"/>`; })); return '<g>' + s + '</g>'; })(),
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
   skin: null or { thumb(id), name(id), worn(), owned(), count, title, note, book(el, redraw) }, icons: { chars, skin } (svg inside),
   more: optional extra tabs after the skins [{ k, title, ic (svg inside), col, have(), count, hero() → band html, book(el, redraw) }]
   (2026-12-11 まいにち数独: its own home backgrounds) */
const zs = {};
function zk(o) {
  const { $, $$, esc, t, SC } = o, key = o.motif || 'x', s = zs[key] || (zs[key] = { mode: 'prof', rar: 'all', sel: -1 }), lang = o.lang();
  o.open(`<div class="axw"><aside class="axside"><div class="axhd"><span class="axav pav" id="axAv">${avH(o)}</span><div class="axht"><small>${esc(o.game || '')}</small><h3>${esc(t('zk.title'))}</h3><span class="axhc"><span class="axcnt num" id="zkCnt"></span>${o.coinPill()}</span></div></div>
      <div class="axtabs" id="zkTabs" role="tablist"></div><div class="axwt"><button type="button" class="btn go axga" id="zkGa">${esc(t('ga.btn'))}</button></div></aside>
    <section class="axmain"><div class="axhero" id="zkHero"></div><div class="axbody" id="zkBody"></div></section></div>`, 'axb zkx' + (o.cls ? ' ' + o.cls : ''));
  $('#zkGa').onclick = () => o.gacha();
  const draw = () => {
    const own = o.ownedMap(), cur = o.myIcon(), RO = SC.list;
    const MO = o.more || [], mo = MO.find(x => x.k === s.mode);
    if (!(s.mode === 'skin' && o.skin) && !mo) s.mode = 'prof';
    const all = RO.map((d, i) => i).filter(i => o.rarityOf(i) !== 'SP'), have = all.filter(i => own[i]).length;
    const sk = o.skin, skOwn = sk ? sk.owned() : {}, skHave = sk ? Object.keys(skOwn).filter(id => skOwn[id]).length : 0;
    const tabs = [['prof', wt('chars', lang), o.icons.chars, '#9a6ff0', have, all.length], ...(sk ? [['skin', sk.title, o.icons.skin, 'var(--acc)', skHave, sk.count]] : []), ...MO.map(x => [x.k, x.title, x.ic, x.col || 'var(--acc)', x.have(), x.count])];
    { const av = $('#axAv'), h = avH(o); if (av && av._h !== h) { av._h = h; av.innerHTML = h; } }
    $('#zkCnt').innerHTML = mo ? `${mo.have()}<small>/${mo.count}</small>` : s.mode === 'skin' ? `${skHave}<small>/${sk.count}</small>` : `${have}<small>/${all.length}</small>`;
    $('#zkTabs').style.setProperty('--cols', tabs.length);
    $('#zkTabs').innerHTML = tabs.map(([k, l, ic, col, d, n]) => `<button type="button" role="tab" data-k="${k}" class="axtab${k === s.mode ? ' on' : ''}" style="--pc:${col}" aria-selected="${k === s.mode}">${tile(ic)}<span class="axtl"><b>${esc(l)}</b><span class="axtb"><span class="axbar"><i style="width:${(d / Math.max(1, n) * 100).toFixed(1)}%"></i></span><small class="num">${d}/${n}</small></span></span></button>`).join('');
    $$('#zkTabs button').forEach(b => b.onclick = () => { if (s.mode === b.dataset.k) return; s.mode = b.dataset.k; draw(); $('#zkBody').scrollTop = 0; });
    if (mo) { $('#zkHero').innerHTML = mo.hero(); mo.book($('#zkBody'), draw); return; }
    if (s.mode === 'skin') {
      const wi = sk.worn();
      // (2026-12-11 ユーザー「いつもの背景の上側の表示がおかしい」) the usual background (no skin worn, id ''): its picture is the page's
      // own background as it is now, its name 「いつもの背景」 — an adapter's thumb / name only know the skins' ids
      const defPic = () => { const cs = getComputedStyle(document.body), q = v => String(v).replace(/"/g, "'");
        return `<span class="zkdef" style="background-color:${q(cs.backgroundColor)};background-image:${q(cs.backgroundImage)};background-size:${q(cs.backgroundSize)};background-position:${q(cs.backgroundPosition)}"></span>`; };
      const nm = wi ? sk.name(wi) : sk.none || (window.SharedCharsI18n ? SharedCharsI18n.t('sk.none', lang) : '');
      $('#zkHero').innerHTML = `<div class="axband zkb" style="--pc:var(--acc);--mo:${motifUrl(o.motif)}"><span class="zkpic sk">${wi ? sk.thumb(wi) : sk.defThumb ? sk.defThumb() : defPic()}</span><div class="axbt"><b>${esc(nm)}</b><span class="zkdesc">${esc(sk.note)}</span></div>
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
/* the stamp book (ログインボーナス, 2026-12-09 ユーザー「スタンプも今回作り直したようにテーマに沿って作り直してください」): seven days
   on the game's own paper (its board as a watermark), each day a stamp of the game's world in its own ink, the days to come as faint
   outlines, the links between the days drawn the game's way (one stroke / bridges / a loop / a star map …), today pressed in.
   o: theme (the motif key), days ([coins × 7]), k (today, 0–6), label(i) → "1日目", COIN (html), fmtN, done (k is already stamped) */
const SW = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const S7 = {
  // ひとふでライン: one-stroke figures; the start and the end of the stroke are dots
  hito: ['M20 5 24.5 15.5 36 16.5 27 24 30 35.5 20 29 10 35.5 13 24 4 16.5 15.5 15.5Z', 'M20 33C8 25 4 17 8 11s11-5 12 2c1-7 8-8 12-2s0 14-12 22Z', 'M5 21c7-9 19-10 26 0-7 9-19 9-26 0Zm26 0 5-6v12Z', 'M9 33V11l6 6h10l6-6v22Z', 'M7 34V18L20 7l13 11v16H24v-9h-8v9Z', 'M20 35V19c-8 0-12-5-12-12 8 0 12 5 12 12 0-7 4-11 11-11 0 7-4 11-11 11', 'M5 31 9 11l7 8 4-12 4 12 7-8 4 20Z']
    .map((d, i) => { const m = d.match(/^M([\d.]+)[ ,]([\d.]+)/); return `<path d="${d}" ${SW}/><circle cx="${m[1]}" cy="${m[2]}" r="3.2" fill="currentColor"/>`; }),
  // 橋をかけろ: an island with the day's number, bridges to the next day; the seventh a lighthouse island
  hashi: [1, 2, 3, 4, 5, 6].map(n => `<circle cx="20" cy="20" r="14" ${SW} stroke-width="3"/><text x="20" y="26.5" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="18" fill="currentColor">${n}</text>`)
    .concat(['<circle cx="20" cy="26" r="11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 26V12l4-5 4 5v14M14.5 12h11M17 17h6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M8 9l6 3M32 9l-6 3M20 3v2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>']),
  // ゼロイチならべ: the day counted in 0 and 1 on three tiles (001 … 110); the seventh 111 under a crown
  zeroone: [1, 2, 3, 4, 5, 6, 7].map(n => [...n.toString(2).padStart(3, '0')].map((d, i) => { const x = 3 + i * 11.6, y = n === 7 ? 15 : 12;
    // the 1 is cut out of the filled tile (evenodd), so it shows whatever colour the stamp is drawn in (a white text vanished on a white stamp)
    const c = x + 5.2, f = v => v.toFixed(1); return d === '1' ? `<path fill="currentColor" fill-rule="evenodd" d="M${f(x + 3)} ${y}h4.4a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-4.4a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3ZM${f(c + 1.3)} ${f(y + 3)}V${f(y + 12)}H${f(c - 1.1)}V${f(y + 6)}L${f(c - 3)} ${f(y + 7)}V${f(y + 4.8)}L${f(c - .6)} ${f(y + 3)}Z"/>`
      : `<rect x="${x + .9}" y="${y + .9}" width="8.6" height="13.2" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="${x + 5.2}" y="${y + 11.6}" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="11" fill="currentColor">0</text>`; }).join('')
    + (n === 7 ? '<path d="M12 11 13.5 4l4 4 2.5-5 2.5 5 4-4 1.5 7Z" fill="currentColor"/>' : '')),
  // なみまのしまじま: a sand island with the day's number over a curl of wave; the seventh an island with its palm, under a crown
  shima: [1, 2, 3, 4, 5, 6].map(n => `<path d="M8 22c0-7.5 5.5-12 12-12s12 4.5 12 12c0 3.6-5 5.4-12 5.4S8 25.6 8 22Z" ${SW}/><text x="20" y="25" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="13" fill="currentColor">${n}</text><path d="M4 33.5c3-2.4 6-2.4 9 0s6 2.4 9 0 6-2.4 9 0 3 1.6 5 .8" ${SW} stroke-width="2"/>`)
    .concat(['<path d="M6 31c2-4.6 7-6.6 14-6.6S32 26.4 34 31Z" fill="currentColor"/><path d="M19.5 25c.4-4.4 1.6-7.6 3.4-10.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M23 14.6c-3-1.6-6.4-1-8.4 1.4M23 14.6c2.8-1.8 6.2-1.4 8 .8M23 14.6c-.6-2.6.8-4.8 3-5.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M4 36c3-2 6-2 9 0s6 2 9 0 6-2 9 0 3 1.4 5 .6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10 9 11.4 3l3.6 3.4L17.4 2l2.4 4.4L23.4 3 24.8 9Z" fill="currentColor"/>']),
  // まぜまぜポーション: a bottle filling a layer a day; the seventh full, corked, under a star
  potion: [1, 2, 3, 4, 5, 6, 7].map(n => { const lv = Math.min(4, Math.ceil(n * 4 / 7)); let g = `<path d="M16 6h8M17 6v5c-4 2-6 4.5-6 8v13a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V19c0-3.5-2-6-6-8V6" ${SW} stroke-width="2.2" stroke-linejoin="round"/>`;
    for (let k = 0; k < lv; k++) g += `<rect x="12.4" y="${28.6 - k * 4.6}" width="15.2" height="3.8" rx="${k ? 0 : 1.6}" fill="currentColor" opacity="${(.55 + k * .15).toFixed(2)}"/>`;
    return g + (n === 7 ? '<rect x="15.5" y="2" width="9" height="5.4" rx="1.5" fill="currentColor"/><path d="M33 4l1.1 2.4 2.6.3-1.9 1.8.5 2.6-2.3-1.3-2.3 1.3.5-2.6-1.9-1.8 2.6-.3z" fill="currentColor"/>' : ''); }),
  // パールめぐり: a ring of cord gathering a pearl each day; the seventh a full necklace under a crown
  pearl: [1, 2, 3, 4, 5, 6, 7].map(n => { const cy = n === 7 ? 23 : 20, r = n === 7 ? 11 : 13; let g = `<circle cx="20" cy="${cy}" r="${r}" ${SW} stroke-width="2"/>`;
    for (let i = 0; i < 6; i++) { const a = (i / 6 - .25) * Math.PI * 2, x = (20 + r * Math.cos(a)).toFixed(1), y = (cy + r * Math.sin(a)).toFixed(1);
      g += i < n ? `<circle cx="${x}" cy="${y}" r="3.9" fill="currentColor"/>` : `<circle cx="${x}" cy="${y}" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".55"/>`; }
    return g + (n === 7 ? '<path d="M13 9.5 14.5 3l4 3.6L20 2l1.5 4.6 4-3.6 1.5 6.5Z" fill="currentColor"/>' : ''); }),
  // ほしぬいキルト: a stitched patch with a star each day; the seventh a little quilt of two stars
  quilt: [0, 1, 2, 3, 4, 5].map(() => '<rect x="5" y="5" width="30" height="30" rx="5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="4 3" stroke-linecap="round"/><path d="M20.0 11.0 22.6 17.4 29.5 17.9 24.3 22.4 25.9 29.1 20.0 25.5 14.1 29.1 15.7 22.4 10.5 17.9 17.4 17.4Z" fill="currentColor"/>')
    .concat(['<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="4 3" stroke-linecap="round"><rect x="4" y="4" width="32" height="32" rx="5"/><path d="M20 4V36M4 20H36"/></g><path d="M12.0 6.5 13.6 10.3 17.7 10.6 14.6 13.3 15.5 17.4 12.0 15.2 8.5 17.4 9.4 13.3 6.3 10.6 10.4 10.3Z" fill="currentColor"/><path d="M28.0 22.5 29.6 26.3 33.7 26.6 30.6 29.3 31.5 33.4 28.0 31.2 24.5 33.4 25.4 29.3 22.3 26.6 26.4 26.3Z" fill="currentColor"/>']),
  // ともしびギャラリー: a little brass lamp that throws one more ray of light each day; the seventh a framed painting lit by its lamp, under a crown
  gallery: [1, 2, 3, 4, 5, 6].map(n => `<path d="M13 34h14l-2-4H15Z" fill="currentColor"/><path d="M16.2 30c-2.8-3-2.8-8.6 0-11.6h7.6c2.8 3 2.8 8.6 0 11.6Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 27.4c-2.2-1.8-2.4-4.6 0-7.8 2.4 3.2 2.2 6 0 7.8Z" fill="currentColor"/><path d="M17 18.4v-2.2h6v2.2" fill="none" stroke="currentColor" stroke-width="2"/>`
    + [...Array(n)].map((_, k) => { const a = Math.PI * (1.08 + k * .168), c = Math.cos(a), m = Math.sin(a); return `<path d="M${(20 + c * 11).toFixed(1)} ${(21 + m * 11).toFixed(1)}L${(20 + c * 16.5).toFixed(1)} ${(21 + m * 16.5).toFixed(1)}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`; }).join(''))
    .concat(['<rect x="6" y="12" width="28" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="10.5" y="16.5" width="19" height="13" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M12 28l5-6 3.5 3.5 2.5-2.5 5 5Z" fill="currentColor"/><circle cx="24.5" cy="20.5" r="1.8" fill="currentColor"/><path d="M12 10 13.5 3.5l4 4 2.5-5 2.5 5 4-4 1.5 6.5Z" fill="currentColor"/>']),
  // もりのキャンプ場: a little tent that gains a tree beside it each day; the seventh a tent and its campfire under a crown
  camp: [1, 2, 3, 4, 5, 6].map(n => `<path d="M20 12 30 31H10Z" ${SW}/><path d="M20 19 23.4 31h-6.8Z" fill="currentColor"/><path d="M6 33h28" ${SW} stroke-width="2"/>`
    + [[5, 21], [35, 21], [5, 10], [35, 10], [12, 5], [28, 5]].slice(0, n).map(([x, y]) => `<path d="M${x} ${y - 4.5}l3.4 6.2h-1.9l2.4 4h-7.8l2.4-4h-1.9Z" fill="currentColor"/>`).join(''))
    .concat(['<path d="M14 11 24 28H4Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M14 18l3 10h-6Z" fill="currentColor"/><path d="M31 21c-3.4 2.4-3.6 5.2-1.4 7.4-3.8-.4-5.2-4.6-2-7.8.4 1.6 1.4 2 2 1.6-.4-1.6.4-3.2 1.4-1.2Z" fill="currentColor"/><path d="M25 31.5h10M26.5 29.5l7 4M33.5 29.5l-7 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3 34h34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M13 8.5 14.5 2l4 3.6L20 1l1.5 4.6 4-3.6 1.5 6.5Z" fill="currentColor"/>']),
  // サムクロス: the day's digit in a white cell, a clue corner cut by the diagonal; the seventh a whole clue block under a crown
  sumcross: [1, 2, 3, 4, 5, 6].map(n => `<rect x="5" y="5" width="30" height="30" rx="6" ${SW}/><path d="M9 9h8l-8 8Z" fill="currentColor"/><text x="22" y="29" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="19" fill="currentColor">${n}</text>`)
    .concat([`<rect x="5" y="10" width="30" height="26" rx="6" ${SW}/><path d="M7.5 12.5 32.5 33.5" ${SW} stroke-width="2"/><text x="27" y="22" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="10" fill="currentColor">15</text><text x="13" y="32.5" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="10" fill="currentColor">7</text><path d="M12 9 13.5 3l4 3.5 2.5-4.5 2.5 4.5 4-3.5 1.5 6Z" fill="currentColor"/>`]),
  // すうじループ: a 4×4 field of dots and a loop that grows day by day
  loop: ['M7 7H16V16H7Z', 'M7 7H25V16H7Z', 'M7 7H25V25H7Z', 'M7 7H25V25H16V16H7Z', 'M7 7H34V16H25V25H16V16H7Z', 'M7 7H34V34H25V16H16V34H7Z', 'M7 34V7L13 16 20.5 7 28 16 34 7V34Z']
    .map(d => `<g fill="currentColor" opacity=".35">${[7, 16, 25, 34].map(x => [7, 16, 25, 34].map(y => `<circle cx="${x}" cy="${y}" r="1.4"/>`).join('')).join('')}</g><path d="${d}" ${SW} stroke-width="3"/>`),
  // はちみつスイーパー: a hexagon with the hive's things
  hive: ['<ellipse cx="20" cy="23" rx="8" ry="6"/><path d="M17 17.5v11M21.5 17v12" stroke-width="2.2"/><ellipse cx="15" cy="14" rx="4.5" ry="3.2"/><ellipse cx="25" cy="14" rx="4.5" ry="3.2"/>',
    '<circle cx="20" cy="20" r="3.6"/>' + [0, 1, 2, 3, 4].map(k => { const a = k * 1.2566 - 1.57; return `<circle cx="${(20 + Math.cos(a) * 8).toFixed(1)}" cy="${(20 + Math.sin(a) * 8).toFixed(1)}" r="4.2"/>`; }).join(''),
    '<path d="M20 9c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15Z"/><path d="M16 25a4 4 0 0 0 4 4" stroke-width="2"/>',
    '<path d="M11 29c0-10 6-17 18-18 0 12-7 18-17 18Zm0 0 8-8"/>',
    '<circle cx="20" cy="20" r="6"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k * .785; return `<path d="M${(20 + Math.cos(a) * 9.5).toFixed(1)} ${(20 + Math.sin(a) * 9.5).toFixed(1)}L${(20 + Math.cos(a) * 13).toFixed(1)} ${(20 + Math.sin(a) * 13).toFixed(1)}"/>`; }).join(''),
    '<path d="M13 15h14l-1 15a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3Z"/><path d="M12 12h16M16 21h8"/>',
    '<path d="M11 17h18l-1.5 14a3 3 0 0 1-3 2.7h-9a3 3 0 0 1-3-2.7Z"/><path d="M10 14h20M24 14l3-7"/><path d="M14 24c3 2 9 2 12 0" stroke-width="2"/><path d="M14 9l2-3 2 3 2-3 2 3" stroke-width="2"/>']
    .map(s => `<polygon points="20,2.5 35.2,11.3 35.2,28.7 20,37.5 4.8,28.7 4.8,11.3" fill="none" stroke="currentColor" stroke-width="2" opacity=".55"/><g transform="translate(20 20) scale(.72) translate(-20 -20)" ${SW}>${s}</g>`),
  // ヴォイドスコープ: the sky's things; the seventh the black hole
  void: ['<circle cx="20" cy="20" r="8"/><ellipse cx="20" cy="20" rx="16" ry="5" transform="rotate(-20 20 20)"/>', '<circle cx="27" cy="13" r="5"/><path d="M23 17 7 33M24.5 18.5 12 31M21.5 15.5 9 28"/>', '<path d="M26 7a13 13 0 1 0 7 20A11 11 0 0 1 26 7Z"/>',
    '<path d="M20 4l3.2 12.8L36 20l-12.8 3.2L20 36l-3.2-12.8L4 20l12.8-3.2Z"/>', '<path d="M20 20c0-4 6-4 6 0 0 7-12 7-12 0 0-10 18-10 18 0 0 13-24 13-24 0"/>', '<path d="M20 5c6 5 8 12 6 21h-12c-2-9 0-16 6-21Z"/><circle cx="20" cy="15" r="2.6"/><path d="M14 26l-4 6h6M26 26l4 6h-6"/>',
    '<circle cx="20" cy="20" r="6" fill="currentColor"/><circle cx="20" cy="20" r="11"/><circle cx="20" cy="20" r="16" stroke-dasharray="2 4"/>'].map(s => `<g ${SW}>${s}</g>`),
  // さんすうクロス: the day's digit in a box, a little sum in the corner
  cross: [1, 2, 3, 4, 5, 6].map((n, i) => `<rect x="5" y="5" width="30" height="30" rx="8" ${SW}/><text x="20" y="28" text-anchor="middle" font-family="Jost,sans-serif" font-weight="800" font-size="21" fill="currentColor">${n}</text><path d="${['M30 9v6M27 12h6', 'M27 12h6', 'M27 10.5h6M27 13.5h6'][i % 3]}" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`)
    .concat([`<rect x="5" y="9" width="30" height="26" rx="8" ${SW}/><path d="M13 19h14M13 25h14" ${SW} stroke-width="3"/><path d="M11 9 13 3l4 4 3-5 3 5 4-4 2 6" ${SW} stroke-width="2"/>`]),
  // まいにち数独: a 3×3 box that fills a little more each day; the seventh with a heart in the middle
  sudoku: [1, 2, 3, 4, 5, 6, 9].map(n => { const O = [4, 0, 8, 2, 6, 1, 7, 3, 5]; return `<rect x="5" y="5" width="30" height="30" rx="5" ${SW}/><path d="M15 5v30M25 5v30M5 15h30M5 25h30" stroke="currentColor" stroke-width="1.4" opacity=".6"/>` + O.slice(0, n).map(c => `<rect x="${6.8 + (c % 3) * 10}" y="${6.8 + ((c / 3) | 0) * 10}" width="6.4" height="6.4" rx="1.6" fill="currentColor"/>`).join('') + (n === 9 ? '<path d="M20 25.5c-4-2.6-5-4.6-3.6-6.2 1.2-1.3 3-.8 3.6.6.6-1.4 2.4-1.9 3.6-.6 1.4 1.6.4 3.6-3.6 6.2Z" fill="#fff"/>' : ''); }),
  // さめが〜め POP!: the comic's sound words in a burst
  pop: ['POP!', 'ZAP!', 'BAM!', 'WOW!', 'BOOM!', 'KA-POW!', 'WHAAM!!'].map((w, i) => { const P = [...Array(16)].map((_, k) => { const a = k * Math.PI / 8 + i * .2, r = k % 2 ? 11 : 18; return (20 + Math.cos(a) * r).toFixed(1) + ',' + (20 + Math.sin(a) * r * .86).toFixed(1); }).join(' ');
    return `<polygon points="${P}" fill="currentColor" opacity=".2"/><polygon points="${P}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><text x="20" y="${w.length > 5 ? 22.5 : 24}" text-anchor="middle" font-family="Bangers,Impact,sans-serif" font-weight="900" font-size="${w.length > 5 ? 8.5 : 11}" fill="currentColor" transform="rotate(-8 20 20)">${w}</text>`; }),
  // だつごくスライダー！: the days scratched on the cell wall (tally marks); the seventh, the key
  bars: [1, 2, 3, 4, 5, 6].map(n => { let s = ''; for (let k = 0; k < Math.min(n, 4); k++) s += `<path d="M${10 + k * 6.5} ${9 + (k % 2)}l-1 ${21 - (k % 2)}"/>`; if (n >= 5) s += '<path d="M6 26 32 12"/>'; if (n === 6) s += '<path d="M31 9l-1 22"/>'; return `<g ${SW} stroke-width="3">${s}</g>`; })
    .concat([`<g ${SW} stroke-width="3"><circle cx="13" cy="20" r="7"/><path d="M20 20h15M29 20v6M34 20v4"/></g><circle cx="13" cy="20" r="2.4" fill="currentColor"/>`]),
};
// each day's ink (the game's colours); the 7th is gold in every book
const INK = {
  hito: ['#2fb5a8', '#f0698a', '#4f8ff0', '#9a6ff0', '#ef8a3a', '#3fae5c', '#e0a41c'], hashi: ['#3a8fe0', '#17a9b8', '#3fae5c', '#ef8a3a', '#e5533f', '#9a6ff0', '#e0a41c'],
  zeroone: ['#2f9c8a', '#e0825f', '#3d86c6', '#8a73d6', '#3fae5c', '#e5533f', '#e0a41c'],
  loop: ['#5b8def', '#2fb5a8', '#9a6ff0', '#f0698a', '#ef8a3a', '#3fae5c', '#e0a41c'], hive: ['#e9a91c', '#ef7d3a', '#d9a514', '#5aa84a', '#f2b51e', '#c9792a', '#e0a41c'],
  void: ['#8a7bff', '#58c4ff', '#c9b6ff', '#ffd76a', '#ff7fc8', '#6ef0d2', '#e0a41c'], cross: ['#ef7d6a', '#f0a43a', '#e9c43a', '#5cc28a', '#4aa8e8', '#8f7ee8', '#e0a41c'],
  sudoku: ['#f07aa0', '#e8668f', '#d8577f', '#c94b74', '#b84a7c', '#a8508a', '#e0a41c'], pop: ['#e5533f', '#3a7fd0', '#e9b52c', '#3aa86a', '#e5533f', '#7b4fc9', '#e0a41c'],
  sumcross: ['#d0543d', '#e0825f', '#3d86c6', '#3fae5c', '#8a73d6', '#c94b74', '#e0a41c'],
  quilt: ['#c98712', '#d9603b', '#5b8a5a', '#3e6aa8', '#c0587a', '#8a6bb5', '#e0a41c'],
  gallery: ['#d9822b', '#c0563a', '#4f7fa8', '#5f9a4a', '#8a5fc0', '#a8834f', '#e0a41c'],
  camp: ['#4e8a3a', '#6f9a3a', '#e0702e', '#3f8a6a', '#9a6a3c', '#2f6e8a', '#e0a41c'],
  pearl: ['#a8545f', '#c27a5a', '#6f8f86', '#4f6fa0', '#9a5f8f', '#b0866a', '#e0a41c'],
  shima: ['#2f7f9a', '#5fb6c9', '#e0a24a', '#5f9a4e', '#3f6fb0', '#c97a4a', '#e0a41c'],
  potion: ['#a05cc9', '#e0483e', '#2f9e5c', '#3b5bd3', '#f08c27', '#22b3ab', '#e0a41c'],
  bars: ['#5f584d', '#5f584d', '#5f584d', '#5f584d', '#5f584d', '#5f584d', '#d39612'],
};
// how the days are linked: the game's own line
const LINK = { hito: 'line', hashi: 'bridge', quilt: 'dash', pearl: 'dots', potion: 'dots', shima: 'zig', gallery: 'dots', camp: 'dash', zeroone: 'dots', sumcross: 'plus', loop: 'dash', hive: 'dots', void: 'stars', cross: 'plus', sudoku: 'dash', pop: 'zig', bars: 'none' };
function stamps(o) {
  const th = S7[o.theme] ? o.theme : 'hito', S = S7[th], C = INK[th], k = o.k;
  const cell = (c, i) => { const st = i < k ? 'done' : i === k ? (o.done ? 'done now' : 'now') : 'later';
    return `<div class="sbc ${st}${i === 6 ? ' sb7' : ''}" style="--sbi:${C[i]}"><small>${o.label(i)}</small><span class="sbm"><svg viewBox="0 0 40 40" aria-hidden="true">${S[i]}</svg></span><span class="sbv">${o.COIN}<b class="num">${o.fmtN(c)}</b></span>${i < 6 && i !== 3 ? `<i class="sbl sbl-${LINK[th]}${i < k ? ' on' : ''}"></i>` : ''}</div>`; };
  return `<div class="sbk sbk-${th}" style="--mo:${motifUrl(MO[th] || th)}"><svg class="sbf" aria-hidden="true"><filter id="sbkInk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.3" result="d"/><feComponentTransfer in="n" result="m"><feFuncA type="discrete" tableValues="1 1 1 1 1 0 1 1 1 1 1 1"/></feComponentTransfer><feComposite in="d" in2="m" operator="in"/></filter></svg>${o.days.map(cell).join('')}</div>`;
}
const MO = { hito: 'hito', hashi: 'hashi', quilt: 'quilt', pearl: 'pearl', potion: 'potion', shima: 'shima', gallery: 'gallery', camp: 'camp', zeroone: 'zeroone', sumcross: 'sumcross', loop: 'loop', hive: 'hive', void: 'void', cross: 'cross', sudoku: 'sudoku', pop: 'pop', bars: 'bars' };

/* ランキング（2026-12-11 ユーザー「ポータルのランキングボックスが他と比べると貧弱なので、デザイン性が高い物にしてください」）
   実績と同じ2ペイン：左に見出し・タブ（色タイル＋自分の順位）・「あなた」の札（名前がまだなら参加の欄）、右に選んだタブの帯
   （大きなタイル・日付・自分の順位のメダル）と、上位3人の表彰台＋4位からの列。読み込み中は同じ形の影、記録なしは空の表彰台。
   箱の大きさは何が来ても変えない（2026-12-10）。
   o: open(html, cls), $, $$, esc, t（rk.title rk.loading rk.none rk.err rk.prep rk.name rk.join rk.me rk.th s.nameph）, lang(), game, av() (my
   avatar), motif, tab, tabs: [{ k, label, col?, ic?, sub? }]（e/m/h/s は色と絵が決まっている）, available, avatar(i) → html or '',
   joined(), name(), join(name) → Promise/any（名前を保存して記録を送る）, load(k) → Promise<{ rows: [{ n, i, v, me }], mine: { rank, v, i } | null }>
   （v は表示する値の文字）, title (optional), tap()
   日付を行き来するゲーム用（2026-12-11 ユーザー「3本もそろえて」：まいにち数独・すぴーど数独・さんすうクロス）：cols（スマホのタブの列数）,
   key(k)（読み込みの区別：日付など）, nav(k) → { label, prev, next } | null と step(k, ±1)（帯の日付送り）, sel(k) → { v, opts: [{ v, label, g }] } | null
   と pick(k, v)（帯の選択欄）, note(k)（一覧の上の注意書き）。行の s は名前の下の小さな字。タブの label は関数でもよく、col/ic は RKC/RKI の名前でもよい。
   t に rk.me / rk.th が無いゲームは W2 の言葉を使う。 */
const W2 = {
  today: ['今日の問題', 'Today’s puzzle', '今日谜题', '今日謎題', '오늘의 문제', 'Reto de hoy', 'Défi du jour', 'Desafio de hoje', 'Heutiges Rätsel', 'Задача дня', 'Bugünün bulmacası', 'Teka-teki hari ini', 'आज की पहेली', 'لغز اليوم'],
  all: ['これまでの合計', 'All-time total', '累计', '累計', '누적 합계', 'Total histórico', 'Total cumulé', 'Total acumulado', 'Gesamtsumme', 'Всего за всё время', 'Tüm zamanlar', 'Total sepanjang waktu', 'अब तक का कुल', 'المجموع الكلي'],
  me: ['あなた', 'You', '你', '你', '나', 'Tú', 'Vous', 'Você', 'Du', 'Вы', 'Sen', 'Kamu', 'आप', 'أنت'],
  th: ['位', '', '名', '名', '위', '', '', '', '', '', '', '', '', ''],
  top: ['上位 {n}人', 'Top {n}', '前 {n} 名', '前 {n} 名', '상위 {n}명', 'Top {n}', 'Top {n}', 'Top {n}', 'Top {n}', 'Топ {n}', 'İlk {n}', '{n} teratas', 'शीर्ष {n}', 'أفضل {n}'],
};
const w2 = (k, lang) => { const L = W2[k]; let i = LANGS.indexOf(lang); if (i < 0) i = LANGS.indexOf(String(lang).split('-')[0]); return L[i < 0 ? 1 : i]; };
const MED = ['#e2b235', '#a7b1c0', '#c98d4f'];
const RKC = { e: '#ff9b5e', m: '#7f9cf0', h: '#e9b23a', s: 'var(--acc)', mo: '#5fb397', col: '#c08ad6' };
const bars = n => [['M6 19v-4', 1], ['M12 19v-8', 2], ['M18 19V6', 3]].map(([d, k]) => `<path d="${d}"${k > n ? ' opacity=".3"' : ''}/>`).join('');
const RKI = { e: bars(1), m: bars(2), h: bars(3), s: '<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
  t: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3.5h4M18 7l1.4-1.4"/>',
  mo: '<rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path d="M8 14h2M14 14h2M8 17h2"/>',
  col: '<path d="M5 5.5c2.4-1.3 4.8-1.3 7 0v14c-2.2-1.3-4.6-1.3-7 0zM12 5.5c2.2-1.3 4.6-1.3 7 0v14c-2.4-1.3-4.8-1.3-7 0z"/>',
  sum: '<path d="M7 4h10v3.5c0 3-2.2 5.5-5 5.5s-5-2.5-5-5.5zM12 13v4M8.5 20h7M7 6H4.5c0 2.6 1.2 4 3 4.3M17 6h2.5c0 2.6-1.2 4-3 4.3"/>' };
const CROWN = '<svg viewBox="0 0 40 28" aria-hidden="true"><path d="M4 24 2.5 7l10 7.5L20 2l7.5 12.5 10-7.5L36 24z" fill="currentColor"/><path d="M4 24h32" stroke="rgba(0,0,0,.18)" stroke-width="3"/><circle cx="2.5" cy="7" r="2.5" fill="currentColor"/><circle cx="20" cy="2.6" r="2.6" fill="currentColor"/><circle cx="37.5" cy="7" r="2.5" fill="currentColor"/></svg>';
const LAUREL = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M22 54C9 47 6 31 12 18"/><path d="M42 54c13-7 16-23 10-36"/></g><g fill="currentColor"><ellipse cx="9" cy="24" rx="3.2" ry="6.5" transform="rotate(-20 9 24)"/><ellipse cx="9" cy="35" rx="3.2" ry="6.5" transform="rotate(-48 9 35)"/><ellipse cx="14" cy="45" rx="3.2" ry="6.5" transform="rotate(-70 14 45)"/><ellipse cx="55" cy="24" rx="3.2" ry="6.5" transform="rotate(20 55 24)"/><ellipse cx="55" cy="35" rx="3.2" ry="6.5" transform="rotate(48 55 35)"/><ellipse cx="50" cy="45" rx="3.2" ry="6.5" transform="rotate(70 50 45)"/></g></svg>';
const rkS = {};   // the chosen tab, by game
function rank(o) {
  const { $, $$, esc } = o, key = 'rk' + (o.motif || 'x'), lang = () => o.lang(), T = o.tabs;
  const t = k => { const v = o.t(k); return (k === 'rk.me' || k === 'rk.th') && (v == null || v === k) ? w2(k.slice(3), lang()) : v; };
  const ck = k => k + '|' + (o.key ? o.key(k) : ''), lab = x => typeof x.label === 'function' ? x.label() : x.label;
  rkS[key] = o.tab && T.some(x => x.k === o.tab) ? o.tab : rkS[key] && T.some(x => x.k === rkS[key]) ? rkS[key] : T[0].k;
  const D = {}, P = {};   // the loaded boards, and the loads under way
  const th = n => { const s = t('rk.th'); return s ? `${n}<small>${esc(s)}</small>` : `<small>#</small>${n}`; };
  const colOf = x => RKC[x.col] || x.col || RKC[x.k] || 'var(--acc)', icOf = x => RKI[x.ic] || x.ic || RKI[x.k] || RKI.t;
  const lav = (r, sz) => { const a = r && o.avatar ? o.avatar(r.i) : ''; if (a) return a; const n = Array.from((r && r.n) || '?')[0] || '?', h = [...String(r && r.n || '')].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 360, 17);
    return `<span class="rkla" style="--h:${h}">${esc(n.toUpperCase())}</span>`; };
  o.open(`<div class="axw rkw"><aside class="axside"><div class="axhd"><span class="axav pav">${avH(o)}</span><div class="axht"><small>${esc(o.game || '')}</small><h3>${esc(o.title || t('rk.title'))}</h3></div></div>
      <div class="axtabs rkt" id="rkTabs" role="tablist" style="--cols:${o.cols || T.length}"></div></aside>
    <section class="axmain"><div class="axhero" id="rkHero"></div><div class="axbody rkb" id="rkBody"></div></section>
    <div class="rkmw" id="rkMe"></div></div>`, 'rank axb axrk' + (o.cols && o.cols < T.length ? ' rk2r' : '') + (o.cls ? ' ' + o.cls : ''));
  const tabsDraw = () => {
    const cur = rkS[key];
    $('#rkTabs').innerHTML = T.map(x => { const d = D[ck(x.k)], m = d && d.mine;
      return `<button type="button" role="tab" data-k="${x.k}" class="axtab${x.k === cur ? ' on' : ''}" style="--pc:${colOf(x)}" aria-selected="${x.k === cur}">${tile(icOf(x))}<span class="axtl"><b>${esc(lab(x))}</b><small class="rkmy num${m ? '' : ' no'}">${m ? th(m.rank) : '—'}</small></span>${m && m.rank <= 3 ? `<i class="rkdot" style="--mc:${MED[m.rank - 1]}"></i>` : ''}</button>`; }).join('');
    $$('#rkTabs button').forEach(b => b.onclick = () => { if (rkS[key] === b.dataset.k) return; rkS[key] = b.dataset.k; if (o.tap) o.tap(); draw(); });
  };
  const meDraw = () => {
    const el = $('#rkMe'); if (!el) return;
    if (!o.available) { el.innerHTML = ''; return; }
    if (!o.joined()) { if (!$('#rName')) { el.innerHTML = `<div class="rkme rkjoin"><span class="rkjt">${esc(t('rk.name'))}</span><span class="rkjr"><input id="rName" maxlength="12" autocomplete="nickname" placeholder="${esc(t('s.nameph'))}"><button type="button" class="btn go sm" id="rJoin">${esc(t('rk.join'))}</button></span></div>`;
        $('#rJoin').onclick = async () => { const v = $('#rName').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!v) { $('#rName').focus(); return; } $('#rJoin').disabled = true; try { await o.join(v); } catch (e) {} setTimeout(() => { Object.keys(D).forEach(k => delete D[k]); Object.keys(P).forEach(k => delete P[k]); meDraw(); draw(); }, 600); };
        $('#rName').onkeydown = e => { if (e.key === 'Enter') $('#rJoin').click(); }; }
      return; }
    const d = D[ck(rkS[key])], m = d && d.mine, med = m && m.rank <= 3 ? MED[m.rank - 1] : '';
    el.innerHTML = `<div class="rkme${m ? '' : ' pend'}"${med ? ` style="--mc:${med}"` : ''}><span class="rkmav">${avH(o)}</span><span class="rkmn"><small>${esc(t('rk.me'))}</small><b>${esc(o.name() || '')}</b></span><span class="rkmr"><b class="num">${m ? th(m.rank) : '—'}</b><small class="num">${m ? esc(m.v) : '—'}</small></span></div>`;
  };
  const get = k => { const c = ck(k); return P[c] || (P[c] = Promise.resolve().then(() => o.load(k)).then(d => { D[c] = d || { rows: [], mine: null }; }, () => { D[c] = { err: 1 }; }).then(() => { if (!$('#rkTabs')) return; tabsDraw(); if (c === ck(rkS[key])) { body(); meDraw(); band(); } })); };
  const band = () => {
    const x = T.find(y => y.k === rkS[key]), d = D[ck(x.k)], m = d && d.mine, med = m && m.rank <= 3 ? MED[m.rank - 1] : '';
    const nv = o.nav && o.nav(x.k), sl = o.sel && o.sel(x.k);
    const sub = x.sub != null ? x.sub : x.k === 's' ? w2('all', lang()) : (() => { try { return new Intl.DateTimeFormat(lang(), { month: 'long', day: 'numeric', weekday: 'short' }).format(new Date()) + ' · ' + w2('today', lang()); } catch (e) { return w2('today', lang()); } })();
    $('#rkHero').innerHTML = `<div class="axband rkband" style="--pc:${colOf(x)};--mo:${motifUrl(o.motif)}">${tile(icOf(x), true)}<div class="axbt"><b>${esc(lab(x))}</b>${nv ? `<span class="rknav"><button type="button" class="rknb" data-n="-1"${nv.prev ? '' : ' disabled'} aria-label="‹"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><small class="rksub num">${esc(nv.label)}</small><button type="button" class="rknb" data-n="1"${nv.next ? '' : ' disabled'} aria-label="›"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></span>` : sl ? `<select class="rksel" id="rkSel">${(() => { let g = null, h = ''; sl.opts.forEach(z => { if (z.g !== g) { if (g != null) h += '</optgroup>'; g = z.g; if (g != null) h += `<optgroup label="${esc(g)}">`; } h += `<option value="${esc(z.v)}"${z.v === sl.v ? ' selected' : ''}>${esc(z.label)}</option>`; }); return h + (g != null ? '</optgroup>' : ''); })()}</select>` : `<small class="rksub">${esc(sub)}</small>`}</div>
      <span class="rkbadge${m ? '' : ' no'}${med ? ' med' : ''}"${med ? ` style="--mc:${med}"` : ''}><i>${LAUREL}</i><b class="num">${m ? th(m.rank) : '—'}</b><small>${esc(t('rk.me'))}</small></span></div>`;
    $$('#rkHero .rknb').forEach(b => b.onclick = () => { if (b.disabled) return; o.step(x.k, +b.dataset.n); if (o.tap) o.tap(); draw(); });
    const se = $('#rkSel'); if (se) se.onchange = () => { o.pick(x.k, se.value); if (o.tap) o.tap(); draw(); };
  };
  const pod = (r, p, me) => r ? `<div class="rkpo p${p}${me ? ' me' : ''}" style="--mc:${MED[p - 1]};--d:${[1, 0, 2][p - 1]}">${p === 1 ? `<i class="rkcr">${CROWN}</i>` : ''}<span class="rkpa">${lav(r)}</span>${me ? `<em class="rkyou">${esc(t('rk.me'))}</em>` : ''}<b class="rkpn">${esc(r.n)}</b><span class="rkpv num">${esc(r.v)}</span><span class="rkst"><b>${p}</b></span></div>`
    : `<div class="rkpo p${p} empty" style="--mc:${MED[p - 1]};--d:${[1, 0, 2][p - 1]}"><span class="rkpa"></span><b class="rkpn">—</b><span class="rkpv">&nbsp;</span><span class="rkst"><b>${p}</b></span></div>`;
  const body = () => {
    const B = $('#rkBody'), k = rkS[key], d = D[ck(k)];
    if (!o.available) { B.innerHTML = `<div class="rkpod">${[2, 1, 3].map(p => pod(null, p)).join('')}</div><p class="rkmsg">${esc(t('rk.prep'))}</p>`; return; }
    if (!d) { B.innerHTML = `<div class="rkpod sk">${[2, 1, 3].map(p => pod(null, p)).join('')}</div><ol class="rkl sk">${[0, 1, 2, 3, 4].map(i => `<li style="--d:${i}"><span class="rkn"></span><span class="rkav"></span><span class="rknm"></span><span class="rkv"></span></li>`).join('')}</ol><p class="rkmsg ld">${esc(t('rk.loading'))}</p>`; return; }
    if (d.err) { B.innerHTML = `<div class="rkpod">${[2, 1, 3].map(p => pod(null, p)).join('')}</div><p class="rkmsg">${esc(t('rk.err'))}</p>`; return; }
    const R = d.rows || [], me = r => !!r.me, m = d.mine, inTop = R.some(me);
    const rows = R.slice(3).map((r, i) => `<li class="${me(r) ? 'me' : ''}" style="--d:${Math.min(i, 12)}"><span class="rkn num">${i + 4}</span><span class="rkav">${lav(r)}</span><span class="rknm"><span class="rknt">${esc(r.n)}${me(r) ? `<em>${esc(t('rk.me'))}</em>` : ''}</span>${r.s ? `<small>${esc(r.s)}</small>` : ''}</span><b class="rkv num">${esc(r.v)}</b></li>`).join('');
    const tail = m && !inTop && m.rank > R.length ? `<li class="gap" aria-hidden="true">⋮</li><li class="me" style="--d:0"><span class="rkn num">${m.rank}</span><span class="rkav">${lav({ n: o.name(), i: m.i })}</span><span class="rknm"><span class="rknt">${esc(o.name() || '')}<em>${esc(t('rk.me'))}</em></span>${m.s ? `<small>${esc(m.s)}</small>` : ''}</span><b class="rkv num">${esc(m.v)}</b></li>` : '';
    B.innerHTML = `<div class="rkpod">${[2, 1, 3].map(p => pod(R[p - 1], p, R[p - 1] && me(R[p - 1]))).join('')}</div>${R.length ? `<div class="rkhd"><span>${esc(w2('top', lang()).replace('{n}', R.length))}</span></div>` : ''}${o.note && o.note(k) ? `<p class="rknote">${esc(o.note(k))}</p>` : ''}${rows || tail ? `<ol class="rkl">${rows}${tail}</ol>` : ''}${R.length ? '' : `<p class="rkmsg">${esc(t('rk.none'))}</p>`}`;
    const mine = B.querySelector('li.me'); if (mine && R.length > 8) requestAnimationFrame(() => { const top = mine.offsetTop - B.clientHeight / 2; if (top > 0) B.scrollTop = top; });
  };
  const draw = () => { tabsDraw(); band(); meDraw(); $('#rkBody').scrollTop = 0; body(); if (o.available) get(rkS[key]).then(() => T.reduce((p, x) => p.then(() => $('#rkTabs') ? get(x.k) : 0), Promise.resolve())); };
  draw();
}

/* 設定の2ペイン（2026-12-11 ユーザー「設定パネルのデザイン性が貧弱（他のパズルゲームも）なのでデザイン性を高めてください」）
   実績・図鑑・ランキングと同じ形：PC は左に見出し（アバター・ゲーム名・設定）と項目の種類（見た目・あそび・音と振動・全般）、
   右に種類ごとの箱（色タイルのアイコン・名前・説明・スイッチ等）。左の種類を押すとその箱へ送り、読んでいる箱の種類が光る。
   スマホは縦に積み、種類は横並びのタイル。スイッチ・切り替え・入力・行のボタンは共通の形（.sxsw / .sxseg / .sxin / .sxgo、クラスは sx で始まる：ゲームのCSSの .stg / .sth / .stb と衝突しないため）。
   o: open(html, cls), $, $$, esc, lang(), game, av, motif, title,
      groups: [{ k: 'look'|'play'|'sound'|'gen', rows: [row] }]（k の名前・色・アイコンは共通。label / col / ic で上書き可）
      row: { ic（SIC の名前か24×24の中身）, l（名前）, d（説明・省略可）, c（右側の部品の html）, id, attrs, btn（行ぜんたいがボタン）,
             go（行のボタンに › を付ける）, val（› の前の値の文字）, wide（スマホでは部品を下の段に）, full（いつも下の段に：色の見本の並びなど）, sync（ゲームの同期の箱 html をそのまま）, skin（今のスキンの絵を出す） }
      foot（最下部の html：記録を消す など）, cls
   部品のつなぎ（onclick 等）はゲーム側がいつも通り id / data-k で付ける。スイッチの行は行のどこを押しても切り替わる。 */
const W3 = {
  look: ['見た目', 'Look', '外观', '外觀', '화면', 'Aspecto', 'Apparence', 'Aparência', 'Darstellung', 'Вид', 'Görünüm', 'Tampilan', 'रूप', 'المظهر'],
  play: ['あそび', 'Play', '玩法', '玩法', '플레이', 'Juego', 'Jeu', 'Jogo', 'Spiel', 'Игра', 'Oyun', 'Permainan', 'खेल', 'اللعب'],
  sound: ['音と振動', 'Sound & haptics', '声音与振动', '聲音與震動', '소리와 진동', 'Sonido y vibración', 'Son et vibrations', 'Som e vibração', 'Ton & Vibration', 'Звук и вибрация', 'Ses ve titreşim', 'Suara & getar', 'ध्वनि और कंपन', 'الصوت والاهتزاز'],
  gen: ['全般', 'General', '通用', '一般', '일반', 'General', 'Général', 'Geral', 'Allgemein', 'Общие', 'Genel', 'Umum', 'सामान्य', 'عام'],
  def: ['いつもの背景', 'Usual background', '默认背景', '預設背景', '기본 배경', 'Fondo habitual', 'Fond habituel', 'Fundo padrão', 'Standard-Hintergrund', 'Обычный фон', 'Varsayılan arka plan', 'Latar biasa', 'सामान्य पृष्ठभूमि', 'الخلفية المعتادة'],
};
const w3 = (k, lang) => { const L = W3[k]; let i = LANGS.indexOf(lang); if (i < 0) i = LANGS.indexOf(String(lang).split('-')[0]); return L[i < 0 ? 1 : i]; };
const STC = { look: '#9a6ff0', play: 'var(--acc)', sound: '#3a8fe0', gen: '#20a98b' };
const SIC = {
  look: '<path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.3 0 2.1-.9 2.1-2 0-1.1-.9-1.6-.9-2.6 0-1.1.9-1.9 2-1.9h2.1a3.9 3.9 0 0 0 3.9-3.9C21.2 6.4 17.1 3.2 12 3.2z"/><circle cx="7.6" cy="11.2" r="1.15"/><circle cx="10.2" cy="7.4" r="1.15"/><circle cx="14.8" cy="7.5" r="1.15"/>',
  play: '<path d="M5 9.2h3.1a2.4 2.4 0 1 1 4.6 0h3.1v3.1a2.4 2.4 0 1 1 0 4.6v3.1H5z"/><path d="M8.4 4.6h7.4"/>',
  sound: '<path d="M4 9.5h3.6L12 5.6v12.8l-4.4-3.9H4z"/><path d="M15.6 9.2a4.2 4.2 0 0 1 0 5.6M18.2 6.6a8 8 0 0 1 0 10.8"/>',
  gen: '<path d="M4 7.5h9M17.5 7.5H20M4 16.5h2.5M11 16.5h9"/><circle cx="15.2" cy="7.5" r="2.2"/><circle cx="8.8" cy="16.5" r="2.2"/>',
  skin: '<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><path d="M3.8 16.2l4.9-4.4 4 3.4 2.9-2.4 4.6 3.9"/><circle cx="15.6" cy="9.4" r="1.6"/>',
  tod: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3.2v2M12 18.8v2M3.2 12h2M18.8 12h2M5.8 5.8l1.4 1.4M16.8 16.8l1.4 1.4M5.8 18.2l1.4-1.4M16.8 7.2l1.4-1.4"/>',
  moon: '<path d="M18.8 14.6A7.6 7.6 0 0 1 9.4 5.2a7.6 7.6 0 1 0 9.4 9.4z"/>',
  motion: '<path d="M3.5 9h10.6a2.9 2.9 0 1 0-2.9-2.9M3.5 15h14.2a2.9 2.9 0 1 1-2.9 2.9M3.5 12h6.5"/>',
  hq: '<path d="M11 3.8l1.9 4.9 4.9 1.9-4.9 1.9L11 17.4l-1.9-4.9-4.9-1.9 4.9-1.9z"/><path d="M18.2 14.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  ax: '<rect x="7.5" y="7.5" width="9" height="9" rx="2"/><path d="M4 4.5v.01M12 3.8v.01M20 4.5v.01M3.8 12h.01M20.2 12h.01M4 19.5v.01M12 20.2v.01M20 19.5v.01"/>',
  guide: '<circle cx="5.8" cy="18.2" r="2"/><circle cx="18.2" cy="5.8" r="2"/><path d="M8 18.2h5.2a3 3 0 0 0 0-6h-2.4a3 3 0 0 1 0-6H16" stroke-dasharray="2.2 2.6"/>',
  dim: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" opacity=".35"/>',
  auto: '<path d="M4.5 6.5l6.5 5.5-6.5 5.5zM12.5 6.5l6.5 5.5-6.5 5.5z"/>',
  tap: '<path d="M9.2 11.5V5.8a1.6 1.6 0 0 1 3.2 0v5.2m0-1.4a1.6 1.6 0 0 1 3.2 0V11m0-.4a1.6 1.6 0 0 1 3.2 0v4.2a6.2 6.2 0 0 1-6.2 6.2h-.5a6 6 0 0 1-5-2.7l-2.6-3.9a1.6 1.6 0 0 1 2.6-1.8l2.1 2.4"/>',
  clean: '<path d="M4.2 16.3l8.9-8.9a2 2 0 0 1 2.8 0l2.7 2.7a2 2 0 0 1 0 2.8l-6 6H6.4z"/><path d="M8.8 11.7l5 5M12.6 18.9h7.2"/>',
  press: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.6" stroke-dasharray="3 2.7"/>',
  hl: '<rect x="4" y="4" width="16" height="16" rx="2.6"/><path d="M4 10h16M4 14h16M10 4v16M14 4v16" opacity=".55"/><rect x="10" y="10" width="4" height="4" fill="currentColor" stroke="none"/>',
  timer: '<circle cx="12" cy="13.2" r="7.2"/><path d="M12 9.6v3.6l2.5 1.6M9.6 3.2h4.8M18.4 6.6l1.3-1.3"/>',
  flick: '<circle cx="12" cy="12" r="2.2"/><path d="M12 7.5V3.8M12 16.5v3.7M7.5 12H3.8M16.5 12h3.7M10.3 5.4 12 3.8l1.7 1.6M18.6 10.3l1.6 1.7-1.6 1.7"/>',
  input: '<rect x="4.5" y="3.5" width="15" height="17" rx="2.6"/><path d="M8.6 8h.01M12 8h.01M15.4 8h.01M8.6 12h.01M12 12h.01M15.4 12h.01M8.6 16h.01M12 16h3.4"/>',
  slots: '<rect x="3.5" y="6.5" width="7.2" height="11" rx="1.8"/><rect x="13.3" y="6.5" width="7.2" height="11" rx="1.8"/><path d="M6.2 10.2 7.5 9v5.6M15.4 10.3a1.5 1.5 0 0 1 3 .3c0 1.3-3 2.4-3 4.1h3"/>',
  mist: '<circle cx="12" cy="12" r="8"/><path d="M9.3 9.3l5.4 5.4M14.7 9.3l-5.4 5.4"/>',
  eqok: '<circle cx="12" cy="12" r="8"/><path d="M8.4 12.3l2.5 2.5 4.8-5.2"/>',
  same: '<circle cx="8.2" cy="12" r="4.2"/><circle cx="15.8" cy="12" r="4.2"/>',
  board: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 12h16M12 4v16"/>',
  snd: '<path d="M4 9.5h3.6L12 5.6v12.8l-4.4-3.9H4z"/><path d="M15.6 9.2a4.2 4.2 0 0 1 0 5.6M18.2 6.6a8 8 0 0 1 0 10.8"/>',
  bgm: '<path d="M9 17.6V6.2l10-2.2v11.4"/><circle cx="6.6" cy="17.6" r="2.4"/><circle cx="16.6" cy="15.4" r="2.4"/>',
  vib: '<rect x="8" y="4" width="8" height="16" rx="2.2"/><path d="M4.6 8.6v6.8M19.4 8.6v6.8M11 16.6h2"/>',
  lang: '<circle cx="12" cy="12" r="8.4"/><path d="M3.6 12h16.8M12 3.6c2.3 2.4 3.4 5.2 3.4 8.4s-1.1 6-3.4 8.4c-2.3-2.4-3.4-5.2-3.4-8.4S9.7 6 12 3.6z"/>',
  name: '<circle cx="12" cy="8.8" r="3.6"/><path d="M5.4 19.6c.8-3.4 3.4-5.2 6.6-5.2s5.8 1.8 6.6 5.2"/>',
  sync: '<path d="M7.2 18.6h9.9a4 4 0 0 0 .6-8 6 6 0 0 0-11.5 1.7 3.2 3.2 0 0 0 1 6.3z"/><path d="M10 13.6l2-2 2 2M12 11.6v4.4"/>',
  fx: '<path d="M4.2 19.8l3.9-10.9 7 7z"/><path d="M13.6 4.2v2.2M19.8 10.4h-2.2M17.6 6.4l1.6-1.6M12.4 10.6c1.2-1.2 3-1.2 4.2 0"/>',
  mark: '<circle cx="7.5" cy="7.5" r="3.2"/><rect x="13.3" y="4.3" width="6.4" height="6.4" rx="1.2"/><path d="M7.5 13.6l3.4 6.1H4.1zM14 14l5.4 5.4M19.4 14 14 19.4"/>',
  palette: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.6"/>',
  reset: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7M10.2 10.5v5.4M13.8 10.5v5.4"/>',
};
const CHEV = '<svg class="sxch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const stS = {};   // the group last looked at, by game
function settings(o) {
  const { $, $$, esc } = o, lang = o.lang(), key = 'st' + (o.motif || 'x');
  const G = o.groups.filter(g => g && g.rows && g.rows.filter(Boolean).length);
  const col = g => g.col || STC[g.k] || 'var(--acc)', icon = ic => SIC[ic] || ic || SIC.gen;
  const skinPic = () => {   // the skin worn now (the shared mirror of every game), or the page's own background
    const S = window.SharedSkins; let id = ''; try { id = localStorage.getItem('shared-skin') || ''; } catch (e) {}
    if (S && id && S.info(id)) return `<span class="sxpv"><img src="${S.thumb(id)}" alt=""></span><span class="sxpn">${esc(S.name(id, lang))}</span>`;
    const cs = getComputedStyle(document.body), q = v => String(v).replace(/"/g, "'");
    return `<span class="sxpv"><span style="background-color:${q(cs.backgroundColor)};background-image:${q(cs.backgroundImage)};background-size:cover;background-position:center"></span></span><span class="sxpn">${esc(w3('def', lang))}</span>`;
  };
  const row = r => {
    if (r.sync != null) return r.sync ? `<div class="sxr sxsy"><i class="sxic"><svg viewBox="0 0 24 24" aria-hidden="true">${SIC.sync}</svg></i><div class="sxsyb">${r.sync}</div></div>` : '';
    const tag = r.btn ? 'button' : 'div', tail = r.btn && (r.go || r.val != null || r.skin) ? `${r.val != null ? `<span class="sxval">${r.val}</span>` : ''}${CHEV}` : '';
    return `<${tag}${r.btn ? ' type="button"' : ''} class="sxr${r.wide ? ' wide' : ''}${r.full ? ' full' : ''}${r.btn ? ' sxb' : ''}${r.skin ? ' sxsk' : ''}${r.cls ? ' ' + r.cls : ''}"${r.id ? ` id="${r.id}"` : ''}${r.attrs || ''}>`
      + `<i class="sxic"><svg viewBox="0 0 24 24" aria-hidden="true">${icon(r.ic)}</svg></i><span class="sxl"><b>${esc(r.l)}</b>${r.d ? `<small>${esc(r.d)}</small>` : ''}</span>`
      + `${r.skin ? `<span class="sxskp">${skinPic()}</span>` : ''}${r.c != null && r.c !== '' ? `<span class="sxx">${r.c}</span>` : ''}${tail}</${tag}>`;
  };
  const grp = g => `<section class="sxg" id="stg-${g.k}" data-k="${g.k}" style="--pc:${col(g)}"><h4 class="sxh"><i class="sxgi"><svg viewBox="0 0 24 24" aria-hidden="true">${icon(g.ic || g.k)}</svg></i><span>${esc(g.label || w3(g.k, lang))}</span></h4><div class="sxc">${g.rows.filter(Boolean).map(row).join('')}</div></section>`;
  const sum = g => g.rows.filter(r => r && r.l).map(r => r.l).join(' · ');
  o.open(`<div class="axw sxw" style="--mo:${motifUrl(o.motif)}"><aside class="axside"><div class="axhd"><span class="axav pav">${avH(o)}</span><div class="axht"><small>${esc(o.game || '')}</small><h3>${esc(o.title || '')}</h3></div></div>
      <div class="axtabs sxtabs" id="stTabs" role="tablist" style="--cols:${G.length}">${G.map(g => `<button type="button" role="tab" data-k="${g.k}" class="axtab" style="--pc:${col(g)}">${tile(icon(g.ic || g.k))}<span class="axtl"><b>${esc(g.label || w3(g.k, lang))}</b><small class="sxsum">${esc(sum(g))}</small></span></button>`).join('')}</div></aside>
    <section class="axmain"><div class="axbody sxbody" id="stBody">${G.map(grp).join('')}${o.foot ? `<div class="sxfoot">${o.foot}</div>` : ''}</div></section></div>`, 'axb axset' + (o.cls ? ' ' + o.cls : ''));
  const body = $('#stBody'), tabs = $$('#stTabs .axtab');
  const scroller = el => { for (let e = el.parentElement; e; e = e.parentElement) { const y = getComputedStyle(e).overflowY; if ((y === 'auto' || y === 'scroll') && e.scrollHeight > e.clientHeight + 2) return e; } return null; };
  const mark = k => { stS[key] = k; tabs.forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); };
  tabs.forEach(b => b.onclick = () => { const s = $('#stg-' + b.dataset.k); if (!s) return; mark(b.dataset.k); if (o.tap) o.tap();
    // (only the box that scrolls: PC the right pane, phones the sheet — scrollIntoView also moved the sheet's frame on a phone)
    const sc = scroller(s); if (sc) sc.scrollTo({ top: sc.scrollTop + s.getBoundingClientRect().top - sc.getBoundingClientRect().top - 10, behavior: 'smooth' });
    s.classList.remove('sxfl'); void s.offsetWidth; s.classList.add('sxfl'); });
  let lock = 0;
  body.addEventListener('scroll', () => { if (lock) return; lock = requestAnimationFrame(() => { lock = 0; const y = body.scrollTop + 40; let k = G[0].k;
    $$('#stBody .sxg').forEach(s => { if (s.offsetTop - body.offsetTop <= y) k = s.dataset.k; });
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4) k = G[G.length - 1].k;
    mark(k); }); }, { passive: true });
  mark(G[0].k);
  // the whole row of a switch is the switch (44px or more to tap)
  $$('#stBody .sxr').forEach(r => { if (r.tagName === 'BUTTON') return; const sw = r.querySelector('.sxsw'); if (!sw) return; r.classList.add('sxsr');
    r.addEventListener('click', e => { if (!e.target.closest('button,input,select,a,label')) sw.click(); }); });
}
window.AxBook = { ach, rank, zk, book, gacha, gachaUpdate, stamps, settings, motifUrl, ring, COL, RCOL, TIER, word: wt };
})();
