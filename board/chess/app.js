'use strict';
// Chess — page logic (board, input, AI flow, lessons, puzzles, review, share). Rules and search live in engine.js.
const E = window.ChessEngine, MATE = E.MATE, MATET = E.MATET;
const P1 = 1, P2 = 2;                         // P1 = White, P2 = Black
const mFrom = m => m & 127, mTo = m => (m >> 7) & 127, mPromo = m => (m >> 14) & 7, mFlag = m => m >> 17;
const PT = ' PNBRQK', PVAL = [0, 1, 3, 3, 5, 9, 0];
let startFen = null;           // lesson / puzzle start (null = normal start)
let net = null;                // online game in progress or being watched (see the online section)
let moves = [];                // game record (engine move ints)
let cur = 0;                   // number of moves shown
const keyOf = i => (startFen || '') + '|' + moves.slice(0, i).join(',');
let posCache = { key: '' };
function posAt(i) {
  const key = keyOf(i);
  if (posCache.key === key) return posCache;
  if (lesson && lesson.drill) {
    const pos = drillPos(startFen);
    for (const m of moves.slice(0, i)) { pos.make(m); pos.side = 0; pos.ep = -1; }
    posCache = { key, pos, hashes: [pos.h1], legal: drillLegal(pos, lesson.stage.safe) };
    return posCache;
  }
  const r = E.replay(startFen, moves.slice(0, i));
  posCache = { key, pos: r.pos, hashes: r.hashes, legal: r.pos.legal() };
  return posCache;
}
const sideP = pos => pos.side ? P2 : P1;
function statusAt(i) {
  if (lesson && lesson.drill) return { over: false };
  if (!inStudy()) {
    if (localOver && localOver.mv === moves && i === moves.length && !lesson && !puzzle && !net) return localOver;
    if (net && net.over && i === moves.length && !lesson && !puzzle) return net.over;
    if (rgame && rgame.over && i === moves.length && !lesson && !puzzle) return rgame.over;
  }
  const { pos, hashes, legal } = posAt(i);
  if (!legal.length) return pos.inCheck() ? { over: true, winner: pos.side ? P1 : P2, why: 'mate' } : { over: true, winner: 0, draw: true, why: 'stalemate' };
  if (lesson || puzzle) return { over: false };   // (2026-11-22 ユーザー：レッスンのチェックの問題（キング＋ビショップ対キング）で進行不能 — レッスン・パズルでは駒不足・50手・千日手で終わらせない)
  if (pos.half >= 100) return { over: true, winner: 0, draw: true, why: 'fifty' };
  if (pos.insufficient()) return { over: true, winner: 0, draw: true, why: 'material' };
  let c = 0; for (const h of hashes) if (h === pos.h1) c++;
  if (c >= 3) return { over: true, winner: 0, draw: true, why: 'rep' };
  return { over: false };
}
const toMoveAt = i => sideP(posAt(i).pos);
const sanCache = new Map();
function sanOf(i) {   // SAN of move i (0-based)
  const k = keyOf(i + 1); if (sanCache.has(k)) return sanCache.get(k);
  const { pos, legal } = posAt(i), s = pos.san(moves[i], legal);
  sanCache.set(k, s); return s;
}
function sanAt(pos, m) { return pos.san(m); }
// pieces of `color` attacked by the opponent and either undefended or attacked by something cheaper
// ---------------------------------------------------------------- drills (beginner course): white pieces only, black pieces stand still
const DSENT = 0x08;   // off-board square used as "no king"
function drillPos(fen) {
  const pos = E.Pos.fromFEN(fen);
  for (const c of [0, 1]) if (pos.b[pos.ksq[c]] !== (6 | (c ? 8 : 0))) pos.ksq[c] = DSENT;
  const at = pos.attacked.bind(pos); pos.attacked = (s, by) => s === DSENT ? false : at(s, by);
  return pos;
}
function drillPseudo(pos) {
  const buf = new Int32Array(256), n = pos.gen(buf, false), out = [];
  for (let i = 0; i < n; i++) if (pos.make(buf[i])) { pos.unmake(buf[i]); out.push(buf[i]); }
  return out;
}
function drillDanger(pos, s) { const f = pos.b[s]; pos.b[s] = 0; const a = pos.attacked(s, 1); pos.b[s] = f; return a; }
function drillLegal(pos, safe) {
  const all = drillPseudo(pos);
  if (!safe) return all;
  return all.filter(m => { const f = mFrom(m), p = pos.b[f]; pos.b[f] = 0; const a = drillDanger(pos, mTo(m)); pos.b[f] = p; return !a; });
}
function drillStarsLeft() {
  const st = lesson.stage, seen = new Set(moves.slice(0, cur).map(m => E.sqName(mTo(m))));
  return st.stars.filter(q => !seen.has(q));
}
function hanging(pos, color) {
  const out = [], b = pos.b, them = color ^ 1, atk = new Map();
  const flip = pos.side !== them; if (flip) pos.makeNull();
  const buf = new Int32Array(256), n = pos.gen(buf, true);
  if (flip) pos.unmakeNull();
  for (let i = 0; i < n; i++) { const m = buf[i], t = mTo(m), f = mFrom(m); if (!b[t] || (b[t] >> 3) !== color) continue; const v = PVAL[b[f] & 7] || 100; if (!atk.has(t) || v < atk.get(t)) atk.set(t, v); }
  for (const [s, av] of atk) { const t = b[s] & 7; if (t === 6) continue; if (!pos.attacked(s, color) || av < PVAL[t]) out.push(s); }
  return out;
}

// ====================================================================== state
const STORE = 'aicoding-chess';
const settings = { lvV17: 1, mode: 'ai', color: 1, level: 12, level2: 12, lvv: 2, style: '', anim: true, sound: true, hint: false, eval: true, last: true, threat: false, lang: '', flip: false, skin: 'classic', pcs: 'std', coach: true };
const SUPPORTED = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
function detectLang() { const n = (navigator.language || 'ja').toLowerCase(); if (/^zh-(tw|hk|mo|hant)/.test(n)) return 'zh-TW'; return ['ja', 'zh', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'].find(c => n.split('-')[0] === c) || 'en'; }
let LANG = detectLang();

// 2026-11-12 (shogi's online look for every game): the two panels' titles, 「ロビーに戻る」 — their own small dictionary
const OLX = {
  paneRated: { ja: 'レート戦', en: 'Rated game', zh: '等级分对局', ko: '레이팅전', es: 'Partida puntuada', fr: 'Partie classée', pt: 'Partida ranqueada', de: 'Gewertete Partie', hi: 'रेटेड खेल', ar: 'مباراة مصنّفة', ru: 'Рейтинговая партия', 'zh-TW': '積分對局', id: 'Permainan berperingkat', tr: 'Puanlı oyun' },
  paneRatedSub: { ja: '近いレートの相手と自動で対局', en: 'Matched automatically with a player near your rating', zh: '自动匹配等级分相近的对手', ko: '비슷한 레이팅의 상대와 자동 매칭', es: 'Emparejamiento automático con un rival de nivel parecido', fr: 'Appariement automatique avec un joueur de niveau proche', pt: 'Pareamento automático com alguém de rating próximo', de: 'Automatisch gegen einen Gegner mit ähnlicher Wertung', hi: 'मिलती-जुलती रेटिंग वाले खिलाड़ी से अपने-आप मुकाबला', ar: 'مطابقة تلقائية مع لاعب قريب من تصنيفك', ru: 'Автоподбор соперника близкого рейтинга', 'zh-TW': '自動配對積分相近的對手', id: 'Dipasangkan otomatis dengan pemain berperingkat mirip', tr: 'Yakın puanlı bir rakiple otomatik eşleşme' },
  paneRoom: { ja: '部屋で対戦', en: 'Play in a room', zh: '房间对局', ko: '방에서 대국', es: 'Jugar en una sala', fr: 'Jouer dans un salon', pt: 'Jogar em uma sala', de: 'In einem Raum spielen', hi: 'कमरे में खेलें', ar: 'اللعب في غرفة', ru: 'Игра в комнате', 'zh-TW': '房間對局', id: 'Main di ruang', tr: 'Odada oyna' },
  paneRoomSub: { ja: '友達と・レート変動なし', en: 'With friends · no rating change', zh: '和朋友 · 不计等级分', ko: '친구와 · 레이팅 변동 없음', es: 'Con amigos · sin cambio de puntuación', fr: 'Entre amis · sans effet sur le classement', pt: 'Com amigos · sem mudar o rating', de: 'Mit Freunden · ohne Wertung', hi: 'दोस्तों के साथ · रेटिंग में बदलाव नहीं', ar: 'مع الأصدقاء · دون تغيير التصنيف', ru: 'С друзьями · без изменения рейтинга', 'zh-TW': '和朋友 · 不計積分', id: 'Dengan teman · peringkat tetap', tr: 'Arkadaşlarla · puan değişmez' },
  rulesMore: { ja: 'マッチングとレートのしくみ', en: 'How matching and rating work', zh: '匹配与等级分说明', ko: '매칭과 레이팅 안내', es: 'Cómo funcionan el emparejamiento y la puntuación', fr: 'Appariement et classement', pt: 'Como funcionam o pareamento e o rating', de: 'So funktionieren Zuordnung und Wertung', hi: 'मिलान और रेटिंग कैसे काम करते हैं', ar: 'كيف تعمل المطابقة والتصنيف', ru: 'Как работают подбор и рейтинг', 'zh-TW': '配對與積分說明', id: 'Cara kerja pencocokan dan peringkat', tr: 'Eşleşme ve puan nasıl işler' },
  toLobby: { ja: 'ロビーに戻る', en: 'Back to lobby', zh: '返回大厅', ko: '로비로 돌아가기', es: 'Volver al vestíbulo', fr: 'Retour au salon', pt: 'Voltar ao saguão', de: 'Zurück zur Lobby', hi: 'लॉबी पर लौटें', ar: 'العودة إلى الردهة', ru: 'В лобби', 'zh-TW': '返回大廳', id: 'Kembali ke lobi', tr: 'Lobiye dön' },
};
const olx = k => { const L = typeof LANG === 'string' ? LANG : (document.documentElement.lang || 'en'); return (OLX[k] && (OLX[k][L] || OLX[k].en)) || k; };
// result reason for a resigned game (投了)
{ const RW = { ja: '投了', en: 'Resignation', zh: '认输', ko: '기권', es: 'Abandono', fr: 'Abandon', pt: 'Desistência', de: 'Aufgabe', hi: 'हार मान ली', ar: 'استسلام', ru: 'Сдача', 'zh-TW': '認輸', id: 'Menyerah', tr: 'Terk' };
  for (const l in RW) if (I18N[l] && I18N[l]['res.why.resign'] === undefined) I18N[l]['res.why.resign'] = RW[l]; }
// 引分提案 (offer a draw to the AI): button label, result reason, answers
{ const DR = {
    ja: { btn: '引分提案', agree: '合意による引き分け', wait: '引き分けの提案は少し指してからにしてください', accepted: 'AIが引き分けに同意しました', declined: 'AIは引き分けを断りました（まだ勝負を続けたいようです）' },
    en: { btn: 'Offer draw', agree: 'Draw by agreement', wait: 'Make a few more moves before offering again', accepted: 'The AI agreed to a draw', declined: 'The AI declined the draw (it wants to play on)' },
    zh: { btn: '提和', agree: '双方同意和棋', wait: '请再走几步后再提议', accepted: 'AI同意和棋', declined: 'AI拒绝和棋（它还想继续下）' },
    ko: { btn: '무승부 제안', agree: '합의에 의한 무승부', wait: '몇 수 더 둔 뒤에 다시 제안하세요', accepted: 'AI가 무승부에 동의했습니다', declined: 'AI가 무승부를 거절했습니다 (계속 두고 싶어 합니다)' },
    es: { btn: 'Ofrecer tablas', agree: 'Tablas por acuerdo', wait: 'Juega unas jugadas más antes de volver a ofrecer', accepted: 'La IA aceptó las tablas', declined: 'La IA rechazó las tablas (quiere seguir)' },
    fr: { btn: 'Proposer nulle', agree: "Nulle d'un commun accord", wait: 'Jouez encore quelques coups avant de reproposer', accepted: "L'IA a accepté la nulle", declined: "L'IA a refusé la nulle (elle veut continuer)" },
    pt: { btn: 'Propor empate', agree: 'Empate por acordo', wait: 'Faça mais alguns lances antes de propor de novo', accepted: 'A IA aceitou o empate', declined: 'A IA recusou o empate (quer continuar)' },
    de: { btn: 'Remis anbieten', agree: 'Remis durch Einigung', wait: 'Spiele erst noch ein paar Züge, bevor du erneut anbietest', accepted: 'Die KI hat das Remis angenommen', declined: 'Die KI hat das Remis abgelehnt (sie will weiterspielen)' },
    hi: { btn: 'ड्रॉ प्रस्ताव', agree: 'सहमति से ड्रॉ', wait: 'दोबारा प्रस्ताव से पहले कुछ और चालें चलें', accepted: 'AI ड्रॉ के लिए राज़ी हो गया', declined: 'AI ने ड्रॉ ठुकरा दिया (वह खेलना जारी रखना चाहता है)' },
    ar: { btn: 'عرض تعادل', agree: 'تعادل بالاتفاق', wait: 'العب بضع نقلات أخرى قبل عرض التعادل مجددًا', accepted: 'وافق الذكاء الاصطناعي على التعادل', declined: 'رفض الذكاء الاصطناعي التعادل (يريد المتابعة)' },
    ru: { btn: 'Ничья?', agree: 'Ничья по соглашению', wait: 'Сделайте ещё несколько ходов, прежде чем предлагать снова', accepted: 'ИИ согласился на ничью', declined: 'ИИ отклонил ничью (хочет играть дальше)' },
    'zh-TW': { btn: '提和', agree: '協議和棋', wait: '請再下幾步棋後再提和', accepted: 'AI 同意和棋', declined: 'AI 拒絕和棋（似乎還想繼續下）' },
    id: { btn: 'Tawarkan remis', agree: 'Remis atas kesepakatan', wait: 'Mainkan beberapa langkah lagi sebelum menawarkan lagi', accepted: 'AI menerima remis', declined: 'AI menolak remis (ingin terus bermain)' },
    tr: { btn: 'Berabere?', agree: 'Anlaşmayla beraberlik', wait: 'Tekrar teklif etmeden önce birkaç hamle daha yapın', accepted: 'Yapay zekâ beraberliği kabul etti', declined: 'Yapay zekâ beraberliği reddetti (oynamaya devam etmek istiyor)' } };
  for (const l in DR) if (I18N[l]) { const d = DR[l], L = I18N[l]; if (L['dr.btn'] === undefined) L['dr.btn'] = d.btn; if (L['res.why.agree'] === undefined) L['res.why.agree'] = d.agree; for (const k of ['wait', 'accepted', 'declined']) if (L['dr.' + k] === undefined) L['dr.' + k] = d[k]; } }
// 引分提案 in online games: confirmation, the opponent's dialog, answers
{ const OD = {
    ja: { q: '相手に引き分けを提案しますか？（相手が断るか次の手を指すと取り消されます）', yes: '提案する', sent: '引き分けを提案しました…', head: '引き分けの提案', got: '相手が引き分けを提案しています。受けますか？', acc: '受ける', dec: '断る', declined: '相手は引き分けを断りました', pending: '引き分けの提案に対する返事を待っています' },
    en: { q: 'Offer your opponent a draw? (It lapses if they decline or make their next move.)', yes: 'Offer draw', sent: 'Draw offered…', head: 'Draw offer', got: 'Your opponent offers a draw. Accept?', acc: 'Accept', dec: 'Decline', declined: 'Your opponent declined the draw', pending: 'Waiting for the answer to your draw offer' },
    zh: { q: '要向对手提和吗？（对手拒绝或走下一步后即失效）', yes: '提和', sent: '已提和…', head: '提和', got: '对手提议和棋。接受吗？', acc: '接受', dec: '拒绝', declined: '对手拒绝了和棋', pending: '正在等待对手对提和的答复' },
    ko: { q: '상대에게 무승부를 제안할까요? (상대가 거절하거나 다음 수를 두면 취소됩니다)', yes: '제안하기', sent: '무승부를 제안했습니다…', head: '무승부 제안', got: '상대가 무승부를 제안했습니다. 수락할까요?', acc: '수락', dec: '거절', declined: '상대가 무승부를 거절했습니다', pending: '무승부 제안에 대한 답을 기다리는 중입니다' },
    es: { q: '¿Ofrecer tablas a tu rival? (Se anula si las rechaza o hace su siguiente jugada.)', yes: 'Ofrecer tablas', sent: 'Tablas ofrecidas…', head: 'Oferta de tablas', got: 'Tu rival ofrece tablas. ¿Aceptas?', acc: 'Aceptar', dec: 'Rechazar', declined: 'Tu rival rechazó las tablas', pending: 'Esperando la respuesta a tu oferta de tablas' },
    fr: { q: 'Proposer la nulle à votre adversaire ? (La proposition tombe s\'il refuse ou joue son coup suivant.)', yes: 'Proposer nulle', sent: 'Nulle proposée…', head: 'Proposition de nulle', got: 'Votre adversaire propose la nulle. Accepter ?', acc: 'Accepter', dec: 'Refuser', declined: 'Votre adversaire a refusé la nulle', pending: 'En attente de la réponse à votre proposition de nulle' },
    pt: { q: 'Propor empate ao adversário? (A proposta cai se ele recusar ou fizer o próximo lance.)', yes: 'Propor empate', sent: 'Empate proposto…', head: 'Proposta de empate', got: 'Seu adversário propõe empate. Aceitar?', acc: 'Aceitar', dec: 'Recusar', declined: 'Seu adversário recusou o empate', pending: 'Aguardando a resposta à sua proposta de empate' },
    de: { q: 'Deinem Gegner Remis anbieten? (Das Angebot verfällt, wenn er ablehnt oder seinen nächsten Zug macht.)', yes: 'Remis anbieten', sent: 'Remis angeboten…', head: 'Remisangebot', got: 'Dein Gegner bietet Remis an. Annehmen?', acc: 'Annehmen', dec: 'Ablehnen', declined: 'Dein Gegner hat das Remis abgelehnt', pending: 'Warte auf die Antwort auf dein Remisangebot' },
    hi: { q: 'प्रतिद्वंद्वी को ड्रॉ का प्रस्ताव दें? (उनके मना करने या अगली चाल चलने पर यह रद्द हो जाएगा)', yes: 'प्रस्ताव दें', sent: 'ड्रॉ का प्रस्ताव भेजा…', head: 'ड्रॉ प्रस्ताव', got: 'प्रतिद्वंद्वी ड्रॉ का प्रस्ताव दे रहे हैं। स्वीकारें?', acc: 'स्वीकारें', dec: 'मना करें', declined: 'प्रतिद्वंद्वी ने ड्रॉ ठुकरा दिया', pending: 'ड्रॉ प्रस्ताव के जवाब की प्रतीक्षा है' },
    ar: { q: 'هل تعرض التعادل على خصمك؟ (يسقط العرض إذا رفضه أو لعب نقلته التالية)', yes: 'اعرض التعادل', sent: 'تم عرض التعادل…', head: 'عرض تعادل', got: 'خصمك يعرض التعادل. هل تقبل؟', acc: 'قبول', dec: 'رفض', declined: 'رفض خصمك التعادل', pending: 'بانتظار الرد على عرض التعادل' },
    ru: { q: 'Предложить сопернику ничью? (Предложение отменяется, если он откажется или сделает следующий ход.)', yes: 'Предложить', sent: 'Ничья предложена…', head: 'Предложение ничьей', got: 'Соперник предлагает ничью. Принять?', acc: 'Принять', dec: 'Отклонить', declined: 'Соперник отклонил ничью', pending: 'Ждём ответа на предложение ничьей' },
    'zh-TW': { q: '要向對手提和嗎？（對手拒絕或下了下一步後即失效）', yes: '提和', sent: '已提和…', head: '提和', got: '對手提議和棋。要接受嗎？', acc: '接受', dec: '拒絕', declined: '對手拒絕了和棋', pending: '正在等待對手回覆提和' },
    id: { q: 'Tawarkan remis kepada lawan? (Tawaran batal jika lawan menolak atau melangkah berikutnya.)', yes: 'Tawarkan', sent: 'Remis ditawarkan…', head: 'Tawaran remis', got: 'Lawan menawarkan remis. Terima?', acc: 'Terima', dec: 'Tolak', declined: 'Lawan menolak remis', pending: 'Menunggu jawaban atas tawaran remis' },
    tr: { q: 'Rakibinize beraberlik teklif edilsin mi? (Reddederse veya sıradaki hamlesini yaparsa geçersiz olur.)', yes: 'Teklif et', sent: 'Beraberlik teklif edildi…', head: 'Beraberlik teklifi', got: 'Rakibiniz beraberlik teklif ediyor. Kabul ediyor musunuz?', acc: 'Kabul et', dec: 'Reddet', declined: 'Rakibiniz beraberliği reddetti', pending: 'Beraberlik teklifinize yanıt bekleniyor' } };
  for (const l in OD) if (I18N[l]) for (const k in OD[l]) if (I18N[l]['od.' + k] === undefined) I18N[l]['od.' + k] = OD[l][k]; }
function t(k, v) { let x = (I18N[LANG] || I18N.en)[k]; if (x === undefined) x = I18N.en[k]; if (x === undefined) x = I18N.ja[k]; if (x === undefined) return k; if (v && typeof x === 'string') x = x.replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : ''); return x; }
const pname = p => t(p === P1 ? 'p1' : 'p2');
const AIW = () => ({ ru: 'ИИ', tr: 'YZ' })[LANG] || 'AI'; // the word "AI" in player labels (ru / tr use their own abbreviation)
// 天上 (2026-11-17, common rule: claude/game-conventions-addendum.md「天上レベル」): Lv.1–25 are the levels people play (steps
// added between the old ones), the levels above are 天上 — the old top levels, beyond what people beat (no rewards). LVX: each
// level → the engine's own level(s): [a] = that level, [a, b, p] = between a and b (each move the AI plays as b with chance p).
const LVX = [[1], [2], [3], [3, 4, 0.5], [4], [4, 5, 0.5], [5], [5, 6, 0.5], [6], [6, 7, 0.5], [7], [7, 8, 0.5], [8], [8, 9, 0.5], [9], [10], [11], [12], [12, 13, 0.5], [13], [14], [15], [16], [16, 17, 0.5], [17], [18], [19], [20], [21], [22], [23], [24], [25]], LV_HUMAN = 25, LV_MIG = [1, 2, 3, 5, 7, 9, 11, 13, 15, 16, 17, 18, 20, 21, 22, 23, 25, 26, 27, 28, 29, 30, 31, 32, 33];   // LV_MIG: an old level → the new one (saved settings)
const engLv = n => { const s = LVX[(n | 0) - 1]; return !s ? n : s.length === 1 ? s[0] : Math.random() < s[2] ? s[1] : s[0]; };
const lvOld = n => { const s = LVX[(n | 0) - 1]; return s ? s[0] : n; };
const lvMixName = (n, nm) => { const s = LVX[(n | 0) - 1] || [n]; if (s.length < 3) return nm(s[0]); const a = nm(s[0]); return /\+$/.test(a) ? nm(s[1]) + '−' : a + '+'; };   // a step between two: lower+ (or upper− when the lower already ends in +)
const TENJO_W = {"ja": "天上", "en": "Celestial", "zh": "天上", "zh-TW": "天上", "ko": "천상", "es": "Celestial", "fr": "Céleste", "pt": "Celestial", "de": "Himmlisch", "hi": "दिव्य", "ar": "سماوي", "ru": "Небесный", "id": "Surgawi", "tr": "Semavi"};
const tenjoName = (n, l) => (TENJO_W[l] || TENJO_W.en) + (/^(ja|zh|zh-TW)$/.test(l) ? 'ⅠⅡⅢⅣⅤⅥⅦⅧ'[n - LV_HUMAN - 1] : ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][n - LV_HUMAN - 1]);
const LV = i => i > LV_HUMAN ? tenjoName(i, LANG) : lvMixName(i, k => t('lv')[k]);
// level description: how the AI plays + its rating on this site's scale (RT_LV)
function LVD(i) {
  const L = E.LEVELS[lvOld(i)] || {}, nf = n => n.toLocaleString(LANG === 'ar' || LANG === 'hi' ? 'en' : LANG);
  const how = L.blunder >= 0.1 ? t('lvd.blunder') : L.noise !== undefined ? t('lvd.ply', { n: L.d }) : L.wnodes ? t('lvd.nodes', { n: nf(L.wnodes) }) : t('lvd.sec', { n: (L.ms / 1000).toLocaleString(LANG === 'ar' || LANG === 'hi' ? 'en' : LANG) });
  return how + ' · ' + t('lvd.r', { r: RT_LV[i] });
}
// settings / records saved in the 10-level era (no lvv) map onto the 20 levels
const lvMap = v => (v >= 1 && v <= 10 ? E.OLD_LEVEL[v | 0] : v) || 12;
const $ = s => document.querySelector(s);
function applyI18n() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG;
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
  { const b = document.getElementById('btnResign'); if (b && window.Resign) { b.innerHTML = Resign.icon + '<span></span>'; b.lastChild.textContent = Resign.label(LANG); b.title = Resign.label(LANG); } }
  const sel = document.getElementById('langSel'); if (sel) sel.value = LANG;
  document.title = t('meta.title');
  try { accRender(); } catch (e) {}   // the Google chip / account box are built in JS
  try { $('#pcCredit').textContent = PIECE_SETS[settings.pcs] ? t('pcs.credit', { a: PIECE_SETS[settings.pcs] }) : ''; } catch (e) {}
  try { designNow(); } catch (e) {}
}
let humanColor = P1;
let reviewing = false;
let evals = [];
let busyToken = 0;
let lesson = null, puzzle = null;
let gameOverShown = false;
let localOver = null;      // a resigned AI / 2-player game: { over, winner, why: 'resign', mv: the moves array it belongs to }
let sel = null;            // { from }
let thinking = 0, animating = false;
function validMoves(list, fen) { try { E.replay(fen || null, list); return true; } catch (e) { return false; } }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE) || 'null'); if (!d) return false;
    Object.assign(settings, d.settings || {});
    const oldLv = !d.settings || d.settings.lvv !== 2;
    if (oldLv) { settings.level = lvMap(settings.level); settings.level2 = lvMap(settings.level2); settings.lvv = 2; if (d.rated && d.rated.lv) d.rated.lv = lvMap(d.rated.lv); }
    if (d.settings && !d.settings.lvV17) {   // (2026-11-17: the levels were renumbered — 天上)
      ['level', 'level2'].forEach(k => { if (settings[k] >= 1) settings[k] = LV_MIG[settings[k] - 1] || settings[k]; });
      settings.lvV17 = 1; try { d.settings = Object.assign({}, d.settings, { level: settings.level, level2: settings.level2, lvV17: 1 }); localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {}
    }
    if (settings.mode === 'online') settings.mode = 'ai';
    if (Array.isArray(d.moves) && validMoves(d.moves)) {
      moves = d.moves; humanColor = d.humanColor || 1; evals = Array.isArray(d.evals) ? d.evals : [];
      rgame = d.rated && d.rated.id ? d.rated : null;
      // a rated game restored on page load: its clock stays stopped (no time signal) until the next move is played
      if (rgame && !rgame.over) rgame.hold = true;
      localOver = d.resigned && d.resigned.winner ? { over: true, winner: d.resigned.winner, why: 'resign', mv: moves } : d.resigned && d.resigned.why === 'agree' ? { over: true, winner: 0, draw: true, why: 'agree', mv: moves } : null;
      cur = moves.length; gameOverShown = statusAt(cur).over; return true;
    }
  } catch (e) {}
  return false;
}
function save() {
  if (inStudy()) return;
  if (settings.mode === 'online') { try { const d = JSON.parse(localStorage.getItem(STORE) || '{}'); d.settings = Object.assign({}, settings, { mode: 'pvp', flip: false }); localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} return; }   // an online game is not kept as the local game
  if (lesson || puzzle) { try { const d = JSON.parse(localStorage.getItem(STORE) || '{}'); d.settings = settings; localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} return; }
  try { localStorage.setItem(STORE, JSON.stringify({ settings, moves, humanColor, evals: evals.slice(0, moves.length + 1), rated: rgame, resigned: localOver && localOver.mv === moves ? (localOver.why === 'agree' ? { winner: 0, why: 'agree' } : { winner: localOver.winner }) : null })); } catch (e) {}
}

// ====================================================================== workers
// search speed of the last engine search (nodes per second), shown quietly at the end of the info line under the moves
let lastNps = 0;
const npsText = () => lastNps ? '  ·  ' + (lastNps >= 1e6 ? (lastNps / 1e6).toFixed(1) + 'M' : Math.round(lastNps / 1e3) + 'k') + ' nps' : '';
function noteNps(nodes, ms) {
  if (!(nodes > 50000 && ms > 20)) return;
  lastNps = nodes / ms * 1000;
  const el = document.getElementById('infoLine'); if (el && el.dataset.base !== undefined) el.textContent = el.dataset.base + npsText();
}
let jobId = 0;
function makeWorker() {
  const w = new Worker('engine.js?v=20261209s10'); w.jobs = new Map();
  w.onmessage = e => { const m = e.data, j = w.jobs.get(m.id); if (!j) return; if (m.type === 'progress') { j.onProgress && j.onProgress(m); return; } w.jobs.delete(m.id); noteNps(m.nodes, performance.now() - j.t0); j.resolve(m); };
  return w;
}
let aiW = makeWorker(), anaW = makeWorker();
// multi-threaded search (shared/mtengine.js; common rule 2026-11-08): analysis, hints, coach, the review box and the strongest
// timed AI levels outside rated games go to the pool of threads when it is free; rated games and the node-limited levels stay
// on the one-thread workers (the same moves as before)
const MTP = window.MTEngine ? MTEngine.use({
  wasm: 'engine_mt.wasm?v=8', lead: 'engine.js?v=20261209s10&mt=1', helper: 'mt-helper.js?v=4', slot: 2 << 20, initial: 1152, maximum: 16384,   // maximum = engine_mt.wasm's (1 GiB)
  imports: mem => ({ env: { memory: mem, now: () => performance.now(), progress: () => {} } }),
  help: m => { const p = E.Pos.fromFEN(m.fen || E.START), u = []; for (const x of m.moves || []) { u.push(p.uci(x)); p.make(x); } return { setup: (m.fen || E.START) + (u.length ? ' moves ' + u.join(' ') : '') }; },
}) : null;
function mtWants(which, msg) {
  if (msg.type === 'analyze' || msg.type === 'multipv' || msg.type === 'mpvLoop') return true;
  if (msg.type !== 'think') return false;   // (rated games too: the user's decision 2026-11-08, device differences accepted)
  if (msg.cfg) return msg.cfg.threads > 1 || !!msg.cfg.ponder;   // (ponder: the AI's own search on the pool too — its table is the one pondering filled) PRO: its own thread count with any limit (time, depth or nodes — the lead's limit; the helpers fill the shared table)   // PRO: its own thread count (mtThreads)
  const L = E.LEVELS[msg.level]; return !!L && !L.wnodes && L.noise === undefined && L.ms > 0;   // the timed levels 18–25
}
function request(which, msg, onProgress) {
  // the AI's top levels (21–25, 1.25–20 s) just after the page opened: wait for the threads once (up to 4 s) instead of one thread
  if (which === 'ai' && MTP && !msg.cfg && !msg.mtWait && msg.level >= 21 && mtWants(which, msg) && !MTP.pool('ai'))
    return Promise.race([MTP.ready(), sleep(4000)]).then(() => request(which, { ...msg, mtWait: 1 }, onProgress));
  const mp = MTP && mtWants(which, msg) && MTP.pool(which === 'ai' ? 'ai' : null);
  if (mp) { const t0 = performance.now(), fen = startFen; return mp.run({ fen, ...msg, ...(msg.cfg ? { mtThreads: msg.cfg.threads } : {}) }, onProgress, which).then(r => { if (r) noteNps(r.nodes, performance.now() - t0); return r === undefined ? requestW(which, { fen, ...msg }, onProgress) : r; }); }
  return requestW(which, msg, onProgress);
}
function requestW(which, msg, onProgress) {   // (the one-thread workers)
  const w = which === 'ai' ? aiW : anaW;
  return new Promise(resolve => { const id = ++jobId; w.jobs.set(id, { resolve, onProgress, t0: performance.now() }); w.postMessage({ fen: startFen, ...msg, id }); });
}
function cancelWorker(which) {
  if (MTP) MTP.cancel(which);
  const w = which === 'ai' ? aiW : anaW;
  if (!w.jobs.size) return;
  w.terminate(); w.jobs.forEach(j => j.resolve(null));
  if (which === 'ai') aiW = makeWorker(); else anaW = makeWorker();
}
const anaCache = new Map();
// PRO's 先読み (ponder, shared/ponder.js): on the human's turn the threads read on — after the reply the AI expects, else here
let aiReply = null;   // { key: the position after the AI's move, reply: UCI }
const pdAI = () => humanColor === P1 ? P2 : P1;
const PONDER = window.Ponder && MTP ? Ponder.attach({ mtp: MTP,
  want: () => { if (settings.mode !== 'ai' || rgame || lesson || puzzle || reviewing || thinking || inStudy() || cur !== moves.length || isAIColor(toMoveAt(cur)) || gameOver(cur)) return false; const c = proCfg(levelFor(pdAI())); return !!(c && c.ponder); },
  key: () => keyOf(cur),
  job: cap => {
    const pc = proCfg(levelFor(pdAI())); if (!pc || pc.noise !== undefined) return null;   // (not for the root-scoring weak steps)
    const cfg = Object.assign({}, pc, { d: 64, ms: cap, book: false }); delete cfg.wnodes; delete cfg.noise; delete cfg.blunder;
    let mv = moves.slice(0, cur), target = null;
    if (aiReply && aiReply.key === keyOf(cur) && aiReply.reply) {
      try { const p = E.replay(startFen, mv).pos, m = p.fromUci(aiReply.reply); if (m && p.legal().includes(m) && E.replay(startFen, mv.concat([m])).pos.legal().length) { mv = mv.concat([m]); target = keyOf(cur) + (cur ? ',' : '') + m; } } catch (e) {}
    }
    return { msg: { type: 'think', fen: startFen, moves: mv, level: engLv(levelFor(pdAI())), cfg, mtThreads: pc.threads }, target };
  } }) : null;

// ====================================================================== sound
let actx = null;
function ctx() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
function noise(a, t0, dur, vol, freq, q, type) {
  const len = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const n = a.createBufferSource(); n.buffer = buf; const f = a.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
  const g = a.createGain(); g.gain.value = vol; n.connect(f).connect(g).connect(a.destination); n.start(t0);
}
function tone(a, t0, f0, f1, dur, vol, type) {
  const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.7);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
function sMove() { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime; tone(a, t0, 320, 140, 0.09, 0.3); noise(a, t0, 0.03, 0.35, 2400, 1.4); }
function sCapture() { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime; tone(a, t0, 220, 90, 0.16, 0.42); noise(a, t0, 0.05, 0.4, 1500, 0.9); noise(a, t0 + 0.05, 0.04, 0.2, 2600, 1.2); }
function sCheck() { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + 0.05; tone(a, t0, 880, 0, 0.25, 0.08, 'triangle'); tone(a, t0 + 0.08, 1174.7, 0, 0.3, 0.07, 'triangle'); }
function playChime(win) {
  if (!settings.sound) return; const a = ctx(); if (!a) return;
  const t0 = a.currentTime + 0.05, notes = win ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 349.23, 311.13, 261.63];
  notes.forEach((fr, i) => tone(a, t0 + i * (win ? 0.1 : 0.16), fr, 0, 0.7, 0.16, win ? 'triangle' : 'sine'));
}
function playTick() { if (!settings.sound) return; const a = ctx(); if (!a) return; tone(a, a.currentTime, 880, 0, 0.06, 0.04, 'triangle'); }

// ====================================================================== board
const boardEl = $('#board'), piecesEl = $('#pieces'), fxEl = $('#fx'), sqEl = $('#squares');
const reduceMotion = false /* site rule: animations are never skipped for the OS reduce-motion setting */;
const animOn = () => settings.anim && !reduceMotion;
let flipped = false;
function orient() { const base = puzzle ? puzzle.me === P2 : lesson ? lesson.me === P2 : settings.mode === 'online' ? !!(net && net.me === P2) : settings.mode === 'ai' ? humanColor === P2 : false; flipped = base !== !!(window.FlipBtn && FlipBtn.on()); }   // + the 盤面反転 button (shared/flipbtn.js)
const sqX = s => flipped ? 7 - (s & 7) : (s & 7), sqY = s => flipped ? (s >> 4) : 7 - (s >> 4);
function placeAt(el, s) { el.style.left = sqX(s) * 12.5 + '%'; el.style.top = sqY(s) * 12.5 + '%'; if (el.classList && el.classList.contains('pc')) el.style.zIndex = IS3D(settings.pcs) ? 1 + sqY(s) : ''; }   // 3D sprites: nearer rows over the ones behind
// image piece sets (pieces/README.md: lichess sets under MIT / Apache 2.0 / CC BY 4.0 / CC0); 'std' = the drawn set below, coloured by the board skin
const PIECE_SETS = { lux3d: 'World Board Game Atlas 3D', wood3d: 'World Board Game Atlas 3D', celtic: 'Maurizio Monge (MIT)', fantasy: 'Maurizio Monge (MIT)', chessnut: 'Alexis Luengas (Apache 2.0)', papercut: 'Nikolay Anzarov (CC BY 4.0)', rhosgfx: 'RhosGFX (CC0)' };
// 3D sets (tools/gen_3d2d.py: the 3D page's pieces, rendered 3/4 from the front): sprites 1 × 1.6 squares standing up out of the square
const IS3D = set => set === 'lux3d' || set === 'wood3d';
const pieceImg = (set, p) => `pieces/${set}/${p & 8 ? 'b' : 'w'}${PT[p & 7]}.${IS3D(set) ? 'webp' : 'svg'}?v=1`;
function pieceSVG(p) {
  if (IS3D(settings.pcs)) return `<img class="a3d" src="${pieceImg(settings.pcs, p)}" alt="" draggable="false">`;
  if (PIECE_SETS[settings.pcs]) return `<svg viewBox="0 0 100 100" class="${p & 8 ? 'pb' : 'pw'} pimg"><image href="${pieceImg(settings.pcs, p)}" x="5" y="5" width="90" height="90"/></svg>`;
  return `<svg viewBox="0 0 100 100" class="${p & 8 ? 'pb' : 'pw'}"><use href="#s${PT[p & 7]}"/></svg>`;
}
function drawSquares() {
  let s = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s += `<rect x="${x}" y="${y}" width="1.002" height="1.002" class="${(x + y) & 1 ? 'd' : 'l'}"/>`;
  for (let y = 0; y < 8; y++) { const r = flipped ? y + 1 : 8 - y; s += `<text x=".06" y="${y + .2}" class="${y & 1 ? 'on-d' : 'on-l'}">${r}</text>`; }
  for (let x = 0; x < 8; x++) { const f = 'abcdefgh'[flipped ? 7 - x : x]; s += `<text x="${x + .84}" y="7.94" class="${(x + 7) & 1 ? 'on-d' : 'on-l'}">${f}</text>`; }
  sqEl.innerHTML = s;
}
const pcEls = new Map();      // square -> element
let shownKey = '';
function newPiece(p) { const el = document.createElement('div'); el.className = 'pc'; el.dataset.p = p; el.innerHTML = pieceSVG(p); return el; }
function syncPieces(b) {
  for (const [s, el] of pcEls) if (+el.dataset.p !== b[s]) { el.remove(); pcEls.delete(s); }
  for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } if (b[s] && !pcEls.has(s)) { const el = newPiece(b[s]); piecesEl.appendChild(el); pcEls.set(s, el); } }
  for (const [s, el] of pcEls) { placeAt(el, s); el.getAnimations && el.getAnimations().forEach(a => a.cancel()); el.classList.remove('drag', 'ghost', 'dim'); el.style.transform = ''; }
}
function flipFrom(el, from, dur) {
  if (!el.animate) return;
  const to = el.getBoundingClientRect(), dx = from.left - to.left, dy = from.top - to.top;
  if (!dx && !dy) return;
  el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: dur || 260, easing: 'cubic-bezier(.3,.7,.3,1)' });
}
function moveDur() { return animOn() ? 280 : 30; }
function animateMove(m, before) {
  const f = mFrom(m), tt = mTo(m), fl = mFlag(m), pr = mPromo(m);
  const el = pcEls.get(f); if (!el) return false;
  const capSq = fl & 2 ? (before.side ? tt + 16 : tt - 16) : tt;
  const vel = pcEls.get(capSq);
  if (vel && vel !== el) { pcEls.delete(capSq); if (vel.animate) { const a = vel.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 220, delay: 140, fill: 'forwards' }); a.onfinish = () => vel.remove(); } else vel.remove(); }
  pcEls.delete(f);
  const r0 = el.getBoundingClientRect(); placeAt(el, tt); el.style.transform = ''; flipFrom(el, r0);
  pcEls.set(tt, el);
  if (fl & 4) {
    const rf = tt > f ? f + 3 : f - 4, rt = tt > f ? f + 1 : f - 1, rel = pcEls.get(rf);
    if (rel) { pcEls.delete(rf); const r1 = rel.getBoundingClientRect(); placeAt(rel, rt); flipFrom(rel, r1, 320); pcEls.set(rt, rel); }
  }
  if (pr) { const np = pr | (before.side ? 8 : 0); setTimeout(() => { el.dataset.p = np; el.innerHTML = pieceSVG(np); }, 200); el.dataset.p = np; }
  return true;
}
function renderReserves(pos) {
  if (lesson && lesson.drill) { $('#resTop').innerHTML = ''; $('#resBot').innerHTML = ''; return; }
  // captured pieces next to the player who took them; material balance
  const cnt = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]], init = [0, 8, 2, 2, 2, 1, 1];
  let mat = [0, 0];
  for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = pos.b[s]; if (!p) continue; cnt[p >> 3][p & 7]++; mat[p >> 3] += PVAL[p & 7]; }
  const bottom = flipped ? 1 : 0;
  for (const [id, c] of [['#resBot', bottom], ['#resTop', bottom ^ 1]]) {
    const o = c ^ 1; let html = '';
    for (const tp of (startFen ? [] : [5, 4, 3, 2, 1])) {
      let k = Math.max(0, init[tp] - cnt[o][tp]); if (!k) continue;
      html += '<span class="grp">' + Array.from({ length: k }, () => `<span class="cp">${pieceSVG(tp | (o ? 8 : 0))}</span>`).join('') + '</span>';
    }
    const adv = mat[c] - mat[o];
    if (adv > 0) html += `<span class="adv">+${adv}</span>`;
    const p = c ? P2 : P1, n = playerName(p);
    html += `<span class="who"><span class="pdisc p${p}" style="width:12px;height:12px"></span>${n ? n + ' · ' : ''}${pname(p)}</span>`;
    const el = $(id); el.innerHTML = html; el.classList.toggle('turn', !statusAt(cur).over && sideP(pos) === p);
  }
}
function renderBoard(anim) {
  const { pos } = posAt(cur), key = keyOf(cur), prev = shownKey; shownKey = key;
  const m = cur > 0 ? moves[cur - 1] : 0;
  let done = false;
  if (anim && cur > 0 && prev === keyOf(cur - 1)) {
    const before = posAt(cur - 1).pos;
    const cap = before.b[mTo(m)] || (mFlag(m) & 2);
    if (animOn()) {
      done = animateMove(m, before);
      if (done) for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } if (!!pos.b[s] !== pcEls.has(s)) { done = false; break; } }
    }
    if (pos.inCheck()) setTimeout(sCheck, 60); else if (cap) sCapture(); else sMove();
  }
  if (!done) syncPieces(pos.b);
  boardEl.classList.toggle('hide-last', !settings.last);
  renderReserves(pos);
  renderFx();
  boardEl.classList.toggle('can', canHumanPlay());
}

// ---------------------------------------------------------------- fx
let hintList = null, lessonMarks = [], labelList = null;
const NS = 'http://www.w3.org/2000/svg';
function hlDiv(cls, s) { const d = document.createElement('div'); d.className = 'hl ' + cls; placeAt(d, s); fxEl.appendChild(d); return d; }
function fxSvg() { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'fxsvg'); s.setAttribute('viewBox', '0 0 8 8'); fxEl.appendChild(s); return s; }
function arrow(svg, f, tt, cls) {
  const x1 = sqX(f) + .5, y1 = sqY(f) + .5, x2 = sqX(tt) + .5, y2 = sqY(tt) + .5;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, px = -uy, py = ux;
  const w = .09, hw = .23, hl = .38, sx = x1 + ux * .28, sy = y1 + uy * .28, ex = x2 - ux * .12, ey = y2 - uy * .12, bx = ex - ux * hl, by = ey - uy * hl;
  const pts = [[sx + px * w, sy + py * w], [bx + px * w, by + py * w], [bx + px * hw, by + py * hw], [ex, ey], [bx - px * hw, by - py * hw], [bx - px * w, by - py * w], [sx - px * w, sy - py * w]];
  const p = document.createElementNS(NS, 'polygon'); p.setAttribute('points', pts.map(q => q[0].toFixed(3) + ',' + q[1].toFixed(3)).join(' ')); p.setAttribute('class', 'arrow ' + (cls || '')); svg.appendChild(p);
}
function renderFx() {
  fxEl.innerHTML = '';
  const { pos, legal } = posAt(cur), st = statusAt(cur), m = cur > 0 ? moves[cur - 1] : 0;
  for (const [, el] of pcEls) el.classList.remove('dim');
  if (m && settings.last) { hlDiv('last', mFrom(m)); hlDiv('last', mTo(m)); }
  if (pos.inCheck()) hlDiv('check', pos.ksq[pos.side]);
  if (st.over && st.winner) for (const [s, el] of pcEls) if (((pos.b[s] >> 3) ? P2 : P1) !== st.winner) el.classList.add('dim');
  if (settings.threat && !st.over && !lesson && !puzzle) for (const c of [0, 1]) for (const s of hanging(pos, c)) hlDiv('hang', s);
  const svg = fxSvg();
  if (sel) {
    hlDiv('sel', sel.from);
    const seen = new Set();
    for (const x of legal) if (mFrom(x) === sel.from && !seen.has(mTo(x))) { seen.add(mTo(x)); const d = document.createElement('div'); d.className = 'dot' + (pos.b[mTo(x)] || (mFlag(x) & 2) ? ' cap' : ''); placeAt(d, mTo(x)); fxEl.appendChild(d); }
  }
  for (const k of lessonMarks) { if (k.arrow) arrow(svg, k.arrow[0], k.arrow[1], k.cls); else hlDiv(k.cls, k.at); }
  if (lesson && lesson.drill) {
    if (lesson.stage.safe) for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } if ((!pos.b[s] || (pos.b[s] >> 3) === 0) && drillDanger(pos, s)) hlDiv('danger', s); }
    for (const q of drillStarsLeft()) { const d = document.createElement('div'); d.className = 'star'; d.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>'; placeAt(d, E.sqOf(q)); fxEl.appendChild(d); }
  }
  if (labelList) drawLabels(labelList);
  else if (!drawRvbFx(svg) && !drawReviewFx(svg) && hintList && !st.over) drawHints(hintList, svg);
  if (!labelList && window.ChessCoach) ChessCoach.drawFx(svg);   // coach (coach.js): revealed / hovered candidates
}
function valLabel(v) {
  if (v > MATET) return { cls: 'win', big: t('lb.win', { n: (MATE - v + 1) >> 1 }) };
  if (v < -MATET) return { cls: 'loss', big: t('lb.loss', { n: (MATE + v) >> 1 }) };
  const x = v / 100; return { cls: x < -0.05 ? 'neg' : '', big: (x > 0.05 ? '+' : '') + (Math.abs(x) < 0.05 ? '0.0' : x.toFixed(1)) };
}
function drawHints(list, svg) {
  let L = list.slice().sort((a, b) => b.v - a.v);
  if (sel) L = L.filter(e => mFrom(e.m) === sel.from);
  const top = L.slice(0, sel ? 8 : 3), seen = new Set();
  top.forEach((e, i) => {
    if (!sel || i === 0) arrow(svg, mFrom(e.m), mTo(e.m), i === 0 ? '' : i === 1 ? 'a2' : 'a3');
    if (seen.has(mTo(e.m))) return; seen.add(mTo(e.m));
    const lb = valLabel(e.v), d = document.createElement('div'); d.className = 'hintlbl ' + lb.cls + (i === 0 ? ' best' : ''); placeAt(d, mTo(e.m));
    d.innerHTML = `<b>${e.kind === 'ub' ? '≤' : ''}${lb.big}</b>`; fxEl.appendChild(d);
  });
}
function drawLabels(list) { for (const L of list) { const d = document.createElement('div'); d.className = 'hintlbl ' + L.cls; placeAt(d, L.at); d.innerHTML = `<b>${L.big}</b>`; fxEl.appendChild(d); } }
function sOfV(v) { return v > MATET ? 0.9 + 0.1 * Math.min(1, 6 / (MATE - v + 1)) : v < -MATET ? -(0.9 + 0.1 * Math.min(1, 6 / (MATE + v + 1))) : Math.tanh(v / 420) * 0.85; }
function evalFromList(list, mover) {
  if (!list || !list.length) return null;
  let best = -Infinity; for (const e of list) best = Math.max(best, e.v);
  const sign = mover === P1 ? 1 : -1;
  if (best > MATET) return { s: sOfV(best) * sign, kind: 'mate', side: mover, n: (MATE - best + 1) >> 1 };
  if (best < -MATET) return { s: sOfV(best) * sign, kind: 'mate', side: 3 - mover, n: (MATE + best) >> 1 };
  return { s: sOfV(best) * sign, kind: 'cp', cp: best * sign };
}
function evalText(ev) {
  if (!ev) return '—';
  if (ev.kind === 'final') return ev.side ? t('ev.won', { c: pname(ev.side) }) : t('res.draw');
  if (ev.kind === 'mate') return t('ev.mateIn', { c: pname(ev.side), n: ev.n });
  const a = Math.abs(ev.s), c = pname(ev.s > 0 ? P1 : P2), num = ev.cp !== undefined ? ` (${ev.cp > 0 ? '+' : ''}${(ev.cp / 100).toFixed(1)})` : '';
  return (a < 0.08 ? t('ev.even') : t(a < 0.25 ? 'ev.slight' : a < 0.5 ? 'ev.adv' : 'ev.sup', { c })) + num;
}

// ====================================================================== panel
function isAIColor(p) { return settings.mode === 'watch' || (settings.mode === 'ai' && p !== humanColor); }
function levelFor(p) { if (rgame && settings.mode === 'ai') return rgame.lv; return settings.mode === 'watch' ? (p === P1 ? settings.level : settings.level2) : settings.level; }
function gameOver(i) { return statusAt(i).over; }
function canHumanPlay() {
  if (gameOver(cur) || animating) return false;
  if (inStudy()) return true;
  if (puzzle) return puzzle.state === 'play' && !puzzle.busy && toMoveAt(cur) === puzzle.me;
  if (lesson) return window.SeqPrac && SeqPrac.active() ? SeqPrac.state().waiting : !lesson.answered;
  if (reviewing) return false;
  if (settings.mode === 'online') return olLive() && !!net.game && net.game.status === 'play' && !net.pending && cur === moves.length && toMoveAt(cur) === net.me;
  return !isAIColor(toMoveAt(cur)) && !thinking;
}
function playerName(p) {
  if (puzzle) return p === puzzle.me ? t('you') : t('defender');
  if (lesson || settings.mode === 'pvp') return '';
  if (settings.mode === 'online') { const g = net && net.game; return !g ? '' : !net.spectate && p === net.me ? t('you') : p === P1 ? g.wn : g.bn; }
  if (settings.mode === 'watch') return `${AIW()} ${LV(levelFor(p))}${proCfg(levelFor(p), p) ? ' PRO' : ''}`;
  if (rgame) return p === humanColor ? t('you') + ' · R' + rgame.my : `${AIW()} ${rtLvName(rgame.lv)} · R${rgame.or}`;
  return p === humanColor ? t('you') : `${AIW()} ${LV(settings.level)}${proCfg(settings.level) ? ' PRO' : ''}`;
}
function material(pos, c) { let m = 0; for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = pos.b[s]; if (p && (p >> 3) === c) m += PVAL[p & 7]; } return m; }
function renderInfo() {
  const { pos } = posAt(cur), st = statusAt(cur), tm = sideP(pos);
  for (const p of [P1, P2]) {
    const c = p - 1;
    if (settings.mode === 'online' && !lesson && !puzzle) { /* clocks: olClocks() below */ }
    else if (rgame && !lesson && !puzzle && settings.mode === 'ai') { $('#count' + p).textContent = fmtClock(rtClockLeft(c)); $('#hand' + p).textContent = t('rt.clock'); }
    else { $('#count' + p).textContent = material(pos, c); $('#hand' + p).textContent = t('mat'); }
    const nmEl = $('#name' + p);
    if (settings.mode === 'online' && !lesson && !puzzle) olPName(nmEl, p);
    else { const n = playerName(p); nmEl.classList.remove('pn'); nmEl.removeAttribute('title'); nmEl.textContent = n ? n + ' · ' + pname(p) : pname(p); }
    const el = $('#pl' + p);
    el.classList.toggle('active', !st.over && tm === p); el.classList.toggle('won', st.winner === p); el.classList.toggle('thinking', thinking === p);
    $('#status' + p).textContent = st.winner === p ? t('st.win') : thinking === p ? t('thinking') : (!st.over && tm === p ? (pos.inCheck() ? t('st.check') : '') : '');
  }
  if (settings.mode === 'online' && !lesson && !puzzle) olClocks(); else olClocksOff();
  $('#btnResign').disabled = !canResign();
  $('#evalCard').classList.toggle('hidden', !settings.eval && !rtLive() && settings.mode !== 'online');
  document.body.classList.toggle('rated-live', rtLive()); $('#evalCard').dataset.rtnote = t('rt.noEval');
  let ev = st.over ? { s: st.winner === P1 ? 1 : st.winner === P2 ? -1 : 0, kind: 'final', side: st.winner } : evals[cur];
  if (!ev && cur > 0 && evals[cur - 1]) ev = evals[cur - 1];
  $('#evalText').textContent = evalText(ev);
  $('#evalFill').style.width = (50 + 50 * (ev ? ev.s : 0)) + '%';
  renderGraph(); renderKifu(); hbInfo(pos, st, ev);
  $('#btnUndo').disabled = settings.mode === 'watch' || !canUndo();
  wpRender();
  $('#btnHint').classList.toggle('on', settings.hint);
  $('#btnSound').classList.toggle('on', settings.sound);
  renderReview(); rvbRender();
  if (window.ChessCoach) ChessCoach.render();
  { const il = $('#infoLine'); il.dataset.base = `${t('info.moves', { n: moves.length })}  ·  ${settings.mode === 'ai' ? AIW() + ' Lv.' + levelFor(0) + ' ' + LV(levelFor(0)) + (rgame ? ' · ' + t('ng.rated') : proCfg(levelFor(0), 0) ? ' · PRO' : '') : settings.mode === 'watch' ? `Lv.${settings.level} vs Lv.${settings.level2}` : t('ng.pvp')}  ·  ← → ${t('info.browse')}`; il.textContent = il.dataset.base + npsText(); }
}
// PC header bar: side to move, move number, evaluation (hidden in rated / online games), opening name
let HB = null;   // set at boot (shared/headerbar.js)
const hbEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let hbOpenKey = '', hbOpenName = '';
function hbOpening() {
  if (startFen || lesson || puzzle || !OPEN || !cur) return '';
  const key = moves.slice(0, cur).join(',');
  if (key === hbOpenKey) return hbOpenName;
  hbOpenKey = key; hbOpenName = '';
  const u = ucisOf(moves.slice(0, cur)).join(' ') + ' ';
  let best = null;
  for (const g of OPEN.sets) if (u.startsWith(g.prefix + ' ') && (!best || g.prefix.length > best.prefix.length)) best = g;
  if (best) hbOpenName = LL(best.title);
  return hbOpenName;
}
function hbInfo(pos, st, ev) {
  if (!HB || !HB.on) return;
  const tm = sideP(pos);
  let h = `<span class="hb-chip"><i class="hb-pd p${st.over ? (st.winner || tm) : tm}"></i><b>${hbEsc(st.over ? (st.winner ? t('ev.won', { c: pname(st.winner) }) : t('res.draw')) : t('hb.turn', { c: pname(tm) }))}</b>${!st.over && pos.inCheck() ? ' · ' + hbEsc(t('hb.check')) : ''}</span>`;
  h += `<span class="hb-chip">${hbEsc(t('hb.move', { n: pos.full }))}</span>`;
  if (settings.eval && ev && !rtLive() && settings.mode !== 'online' && !lesson && !puzzle) h += `<span class="hb-chip">${hbEsc(evalText(ev))}</span>`;
  const op = hbOpening(); if (op) h += `<span class="hb-chip">${hbEsc(op)}</span>`;
  HB.setInfo(h);
}
function evalAt(i) { const st = statusAt(i); if (st.over) return st.winner === P1 ? 1 : st.winner === P2 ? -1 : 0; return evals[i] ? evals[i].s : null; }
function renderGraph() {
  if (inStudy()) return;
  const svg = $('#graph'), W = 300, H = 74, n = Math.max(moves.length + 1, 40);
  const pts = []; let last = 0;
  for (let i = 0; i <= moves.length; i++) { let v = evalAt(i); if (v == null) v = last; last = v; pts.push([i / (n - 1) * W, H / 2 - v * (H / 2 - 4)]); }
  let path = '', area = '';
  if (pts.length) { path = 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L'); area = path + `L${pts[pts.length - 1][0].toFixed(1)},${H / 2}L0,${H / 2}Z`; }
  const cx = cur / (n - 1) * W;
  svg.innerHTML = `<defs><clipPath id="ctop"><rect x="0" y="0" width="${W}" height="${H / 2}"/></clipPath><clipPath id="cbot"><rect x="0" y="${H / 2}" width="${W}" height="${H / 2}"/></clipPath></defs>
    <path d="${area}" fill="rgba(229,195,108,.45)" clip-path="url(#ctop)"/><path d="${area}" fill="rgba(120,128,140,.45)" clip-path="url(#cbot)"/>
    <line class="zero" vector-effect="non-scaling-stroke" x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}"/>
    <path d="${path}" fill="none" stroke="rgba(240,230,200,.85)" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
    <line class="cur" x1="${cx}" x2="${cx}" y1="0" y2="${H}" vector-effect="non-scaling-stroke"/>`;
}
function renderKifu() {
  if (inStudy()) return;
  const k = $('#kifu');
  if (!moves.length) { k.innerHTML = `<div class="empty">${t('kifu.empty')}</div>`; return; }
  const p0 = E.replay(startFen, []).pos; let full = p0.full, side = p0.side, html = '';
  for (let i = 0; i < moves.length; i++) {
    if (side === 0 || i === 0) { html += `<em>${full}.</em>`; if (side === 1) html += '<span></span>'; }
    const j = rvOpen && rv && !rv.running ? rvJudge(i) : null, qc = j && j.q ? (j.q === 'bad' ? ' q-bad' : ' q-dub') : '';
    html += `<button data-i="${i + 1}" class="${i + 1 === cur ? 'cur' : ''}${qc}" title="${j && j.q ? t('q.' + j.q) : ''}"><i class="p${side ? 2 : 1}"></i>${sanOf(i)}</button>`;
    if (side === 1) full++;
    side ^= 1;
  }
  k.innerHTML = html;
  const c = k.querySelector('.cur'); if (c) { const top = c.offsetTop - k.offsetTop; if (top < k.scrollTop || top > k.scrollTop + k.clientHeight - 24) k.scrollTop = top - k.clientHeight / 2; }
}
$('#kifu').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; if (rv && !rv.running && rv.key === gameKey() && !rvOpen) rvOpen = true; viewAt(+b.dataset.i); renderReview(); });
(() => {
  const g = $('#graph'); let dragging = false;
  const idxAt = x => { const r = g.getBoundingClientRect(), n = Math.max(moves.length + 1, 40); return Math.max(0, Math.min(moves.length, Math.round((x - r.left) / r.width * (n - 1)))); };
  const go = x => { const i = idxAt(x); if (i !== cur) viewAt(i); };
  g.addEventListener('pointerdown', e => { if (lesson || puzzle) return; dragging = true; try { g.setPointerCapture(e.pointerId); } catch (_) {} go(e.clientX); e.preventDefault(); });
  g.addEventListener('pointermove', e => { if (dragging) go(e.clientX); });
  const end = e => { dragging = false; try { g.releasePointerCapture(e.pointerId); } catch (_) {} };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
})();
let toastTimer = 0;
function toast(msg, ms = 1500, big) { const el = $('#toast'); el.textContent = msg; el.classList.toggle('big', !!big); el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms); }
function update(anim) { if (!anim) { sel = null; closePromo(); } renderBoard(anim); renderInfo(); stSync(); document.body.classList.toggle('ai-live', aiGameLive()); if (window.DrawOffer) DrawOffer.sync(); }

// ====================================================================== input: tap or drag
function squareAt(cx, cy) {
  const r = boardEl.getBoundingClientRect(), x = Math.floor((cx - r.left) / r.width * 8), y = Math.floor((cy - r.top) / r.height * 8);
  if (x < 0 || x > 7 || y < 0 || y > 7) return -1;
  const f = flipped ? 7 - x : x, rk = flipped ? y : 7 - y;
  return rk * 16 + f;
}
let drag = null;     // { from, el, x0, y0, moved, pid }
boardEl.addEventListener('pointerdown', e => {
  ctx(); if (e.button > 0) return;
  const s = squareAt(e.clientX, e.clientY); if (s < 0) return;
  if (!canHumanPlay()) { if (reviewing && !lesson && !puzzle) { if (settings.mode === 'online') viewAt(moves.length); else rsOpen(); } return; }
  if (promoEl) { closePromo(true); sel = null; renderFx(); return; }
  const { pos, legal } = posAt(cur), p = pos.b[s];
  if (p && (p >> 3) === pos.side && legal.some(m => mFrom(m) === s)) {
    const wasSel = sel && sel.from === s;
    if (!wasSel) { sel = { from: s }; renderFx(); playTick(); }
    drag = { from: s, el: pcEls.get(s), x0: e.clientX, y0: e.clientY, moved: false, pid: e.pointerId, wasSel };
    try { boardEl.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
    return;
  }
  onSquare(s);
});
boardEl.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.moved && Math.hypot(dx, dy) < 6) return;
  drag.moved = true;
  if (drag.el) { drag.el.classList.add('drag'); drag.el.style.transform = `translate(${dx}px,${dy}px) scale(1.12)`; }
});
function endDrag(e, cancel) {
  if (!drag || e.pointerId !== drag.pid) return;
  const d = drag; drag = null;
  try { boardEl.releasePointerCapture(e.pointerId); } catch (_) {}
  if (d.el) { d.el.classList.remove('drag'); }
  if (!d.moved) { if (d.wasSel) { if (d.el) d.el.style.transform = ''; sel = null; renderFx(); } return; }
  const s = cancel ? -1 : squareAt(e.clientX, e.clientY);
  const ok = s >= 0 && s !== d.from && tryMove(d.from, s, true);
  if (!ok && d.el) {
    // snap back
    const r0 = d.el.getBoundingClientRect(); d.el.style.transform = ''; flipFrom(d.el, r0, 180);
  }
}
boardEl.addEventListener('pointerup', e => endDrag(e, false));
boardEl.addEventListener('pointercancel', e => endDrag(e, true));
function onSquare(s) {
  const { pos } = posAt(cur);
  if (sel) {
    if (tryMove(sel.from, s, false)) return;
    sel = null; renderFx(); return;
  }
  const p = pos.b[s];
  if (p && (p >> 3) !== pos.side && !lesson && !puzzle) toast(t('pick.own'));
}
// returns true when a move (or the promotion picker) was started
function tryMove(from, to, dragged) {
  const { legal } = posAt(cur);
  const c = legal.filter(m => mFrom(m) === from && mTo(m) === to);
  if (!c.length) { illegalHint(from, to); return false; }
  // a dropped piece already stands on its target square (still keyed by `from`), so the move does not slide it again
  if (dragged) { const el = pcEls.get(from); if (el) { el.style.transform = ''; placeAt(el, to); } }
  if (c.length > 1) { openPromo(c, to); return true; }
  commit(c[0], dragged);
  return true;
}
function illegalHint(from, to) {
  const { pos } = posAt(cur), p = pos.b[from];
  if (!p || (p >> 3) !== pos.side) return;
  const buf = new Int32Array(256), n = pos.gen(buf, false);
  let pseudo = false; for (let i = 0; i < n; i++) if (mFrom(buf[i]) === from && mTo(buf[i]) === to) pseudo = true;
  if (!pseudo) return;
  if (lesson && lesson.drill) { if (lesson.stage.safe) toast(t('dr.danger'), 2200); return; }
  toast(t(pos.inCheck() ? 'ill.inCheck' : 'ill.self'), 2600);
}
let promoEl = null;
function openPromo(cands, to) {
  closePromo();
  const color = posAt(cur).pos.side;
  promoEl = document.createElement('div'); promoEl.className = 'promo';
  const x = sqX(to), y = sqY(to), down = y < 4;
  promoEl.style.left = x * 12.5 + '%';
  if (down) promoEl.style.top = y * 12.5 + '%'; else promoEl.style.bottom = (7 - y) * 12.5 + '%';
  for (const tp of [5, 2, 4, 3]) {
    const m = cands.find(q => mPromo(q) === tp); if (!m) continue;
    const b = document.createElement('button'); b.innerHTML = pieceSVG(tp | (color ? 8 : 0));
    b.addEventListener('pointerdown', e => { e.stopPropagation(); }); b.addEventListener('click', e => { e.stopPropagation(); closePromo(); commit(m, false); });
    promoEl.appendChild(b);
  }
  boardEl.appendChild(promoEl);
}
function closePromo(resync) { if (promoEl) { promoEl.remove(); promoEl = null; if (resync) syncPieces(posAt(cur).pos.b); } }
function commit(m, dragged) {
  sel = null; closePromo();
  if (inStudy()) return studyMove(m);
  if (lesson && lesson.drill) return drillMove(m);
  if (lesson) return lessonAnswer(m);
  if (puzzle) return puzzleMove(m);
  if (settings.mode === 'online') return netMove(m);
  playMove(m);
}

// ====================================================================== flow
function newGame(rated) {
  studyEnd(true);
  if (net) leaveOnlineGame();
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = 0; animating = false; wpPaused = false;
  startFen = null;
  if (settings.mode === 'ai') humanColor = settings.color === 0 ? (Math.random() < 0.5 ? P1 : P2) : settings.color;
  rgame = null; coachQ = new Map(); settings.rsNoRec = false;
  if (rated) { humanColor = Math.random() < 0.5 ? P1 : P2; rgame = Object.assign(rated, { ct: [RT_CLOCK.base, RT_CLOCK.base], t: Date.now() }); }
  moves = []; cur = 0; reviewing = false; evals = []; hintList = null; gameOverShown = false; sel = null;
  hideOverlay('#resultOverlay');
  orient(); drawSquares(); shownKey = ''; syncPieces(new Int8Array(128));
  update(false); save(); afterPosition();
}
// ---------------------------------------------------------------- coach: grades your moves in games against the AI
let coachQ = new Map(), anaLast = null, coachTimer = 0;   // coachQ: ply index -> { q, list, m }
function coachOn() { return settings.coach && settings.mode === 'ai' && !rgame && !lesson && !puzzle; }
function gradeMove(list, m) {
  const mine = list.find(e => e.m === m); if (!mine) return null;
  let best = list[0]; for (const e of list) if (e.v > best.v) best = e;
  const loss = sOfV(best.v) - sOfV(mine.v);
  if ((best.v > MATET && mine.v <= MATET) || (best.v >= -MATET && mine.v < -MATET) || loss >= 0.3) return 'bad';
  if (loss >= 0.12) return 'dubious';
  if (m === best.m || (mine.v >= best.v - 15 && mine.kind !== 'ub')) return 'best';
  return 'good';
}
function coachShow(q) { const el = $('#coach'); el.className = 'coach show q-' + q; el.textContent = t('cq.' + q); clearTimeout(coachTimer); coachTimer = setTimeout(() => el.classList.remove('show'), 1700); }
function coachMove(idx, m) {
  if (!coachOn() || toMoveAt(idx) !== humanColor) return;
  const key = keyOf(idx), list = anaCache.get(key) || (anaLast && anaLast.key === key ? anaLast.list : null);
  if (!list || !list.length) return;
  let q = gradeMove(list, m); if (!q) return;
  if ((q === 'dubious' || q === 'bad') && window.ChessCoach && ChessCoach.isBook(idx, m)) q = 'good';   // a book move is never called a mistake
  coachQ.set(idx, { q, list, m }); coachShow(q);
}
function playMove(m) {
  coachMove(cur, m);
  if (rtLive() && rgame.hold) { rgame.hold = false; rgame.t = Date.now(); }   // first move after a restore: the clocks start now
  if (rtLive()) { const side = toMoveAt(moves.length) - 1, now = Date.now(); rgame.ct[side] = Math.max(0, rgame.ct[side] - (now - rgame.t)) + RT_CLOCK.inc; rgame.t = now; }
  moves = moves.slice(0, cur); moves.push(m); cur = moves.length; reviewing = false;
  evals.length = moves.length; hintList = null;
  animating = animOn(); setTimeout(() => { animating = false; boardEl.classList.toggle('can', canHumanPlay()); }, moveDur());
  update(true); save();
  const st = statusAt(cur), mv = moves;
  // (the dialog only for this game: not when a lesson / puzzle / another game was opened in the meantime)
  if (st.over) setTimeout(() => { if (moves === mv && !lesson && !puzzle) onGameEnd(st); }, moveDur() + 450);
  afterPosition();
}
function afterPosition() { const tok = ++busyToken; analyzeCurrent(tok); maybeAI(tok); }
async function maybeAI(tok) {
  if (lesson || puzzle || reviewing || wpPaused || inStudy() || gameOver(cur)) return;
  const p = toMoveAt(cur); if (!isAIColor(p)) return;
  thinking = p; renderInfo(); boardEl.classList.remove('can');
  const t0 = Date.now();
  let res = null;
  if (settings.mode === 'ai' && !rgame && settings.style && !startFen) {
    await openReady;
    const u = styleMove(E.uciSeq(moves.slice(0, cur)));
    if (u) { const pos = E.replay(null, moves.slice(0, cur)).pos; res = { move: pos.fromUci(u), book: true }; }
  }
  if (!res) res = await request('ai', { type: 'think', moves: moves.slice(0, cur), level: engLv(levelFor(p)), cfg: proCfg(levelFor(p), p) });
  if (!res || tok !== busyToken) { if (tok === busyToken) { thinking = 0; renderInfo(); } return; }
  const wait = (settings.mode === 'watch' ? 650 : animating ? moveDur() : 0) - (Date.now() - t0);   // AIの着手は即時：前の手のアニメが終わるのを待つだけ（定跡・作戦の手も同じ。観戦だけ間を取る）
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  if (tok !== busyToken) return;
  if (settings.mode === 'watch' && res.move) {   // AI同士: 千日手模様なら不利な方が投了する
    const loser = await watchRepLoser(p, res, tok);
    if (tok !== busyToken) return;
    if (loser) { thinking = 0; watchResign(loser); return; }
  }
  thinking = 0;
  if (settings.mode === 'watch' && res && typeof res.v === 'number' && !evals[cur]) { const ev = evalFromList([{ v: res.v }], p); if (ev) { evals[cur] = ev; renderInfo(); } }   // AI同士: the AI's own value as the 形勢 when the analysis gave none (2026-11-14)
  if (!res.move) { renderInfo(); return; }
  aiReply = res.reply ? { key: keyOf(cur) + (cur ? ',' : '') + res.move, reply: res.reply } : null;
  playMove(res.move);
  if (PONDER) PONDER.kick();
}
// AI同士の対局で千日手模様（今の局面か、指そうとしている手の後の局面が前にも出ている）のとき、
// はっきり不利な側（評価 1ポーン以上の差）を返す。互角なら 0（そのまま千日手の引き分けへ）。
const WATCH_REP_CP = 100;
async function watchRepLoser(p, res, tok) {
  if (lesson || puzzle || inStudy()) return 0;
  const { pos, hashes } = posAt(cur), seen = h => hashes.reduce((c, x) => c + (x === h ? 1 : 0), 0);
  let near = seen(pos.h1) >= 2;
  if (!near) { try { near = seen(E.replay(startFen, moves.slice(0, cur).concat([res.move])).pos.h1) >= 2; } catch (e) {} }
  if (!near) return 0;
  let v = res.v;
  if (typeof v !== 'number') {   // (弱いレベルの手は評価値を返さないので、強めの探索で形勢を測る)
    const r2 = await request('ai', { type: 'think', moves: moves.slice(0, cur), level: 16 });
    if (tok !== busyToken) return 0;
    v = r2 && r2.v;
  }
  if (typeof v !== 'number' || Math.abs(v) < WATCH_REP_CP) return 0;
  return v < 0 ? p : (p === P1 ? P2 : P1);   // v は手番側から見た値
}
function watchResign(loser) {
  busyToken++; cancelWorker('ai'); animating = false;
  localOver = Object.assign({ mv: moves }, { over: true, winner: loser === P1 ? P2 : P1, why: 'resign' });
  cur = moves.length; reviewing = false; hintList = null; sel = null; closePromo();
  save(); update(false); onGameEnd(statusAt(moves.length));
}
async function analyzeCurrent(tok) {
  const idx = cur, key = keyOf(idx);
  if (gameOver(idx) || lesson || puzzle) { hintList = null; return; }
  if (rtLive() || settings.mode === 'online') { hintList = null; return; }
  if (!settings.eval && !settings.hint && !(coachOn() && toMoveAt(idx) === humanColor) && !(window.ChessCoach && ChessCoach.active() && (settings.mode === 'pvp' || toMoveAt(idx) === humanColor))) return;
  const mover = toMoveAt(idx);
  const apply = list => {
    if (keyOf(idx) !== key || !list || !list.length) return;
    anaLast = { key, list };
    const ev = evalFromList(list.filter(e => e.kind !== 'ub'), mover); if (ev) evals[idx] = ev;
    if (cur === idx) { hintList = settings.hint ? list : null; renderFx(); renderInfo(); }
  };
  if (anaCache.has(key)) { apply(anaCache.get(key)); coachDeep(idx, key, apply); return; }
  cancelWorker('ana');
  const res = await request('ana', { type: 'analyze', moves: moves.slice(0, idx), time: settings.hint ? 1800 : 1100 }, m => apply(m.list));
  if (!res || res.error) return;
  anaCache.set(key, res.list); apply(res.list); save();
  coachDeep(idx, key, apply);
}
// coach: a second, deeper pass. The all-moves analysis above is quick but shallow (its first choice lost to the
// stronger AI levels), so the coach then runs the strongest AI's own search and puts that move at the top.
const COACH_DEEP = 21;   // engine LEVELS: about 1.25 s (the old Lv.19 was 1.5 s)
async function coachDeep(idx, key, apply) {
  const list = anaCache.get(key);
  if (!list || list.deep || !(window.ChessCoach && ChessCoach.active() && (settings.mode === 'pvp' || toMoveAt(idx) === humanColor))) return;
  const r = await request('ana', { type: 'think', moves: moves.slice(0, idx), level: COACH_DEEP });
  if (!r || r.error || !r.move || r.book || keyOf(idx) !== key || anaCache.get(key) !== list) return;
  const out = deepTop(list, r.move, e => e.v > MATET, r.v); out.deep = true;
  anaCache.set(key, out); apply(out); save();
}
// the deep search's move first, valued as the best (or its own value when higher); a forced win in the list stays first
function deepTop(list, m, won, v) {
  let top = list[0]; for (const e of list) if (e.v > top.v) top = e;
  if (won(top)) return list.slice();
  const i = list.findIndex(e => e.m === m), e = Object.assign({}, i >= 0 ? list[i] : top, { m, v: typeof v === 'number' && v > top.v ? v : top.v }, top.kind !== undefined ? { kind: top.kind } : {});
  return [e].concat(list.filter((x, k) => k !== i));
}
function onGameEnd(st) {
  recordGame(st);
  if (settings.mode === 'online' || lesson || puzzle) return;   // the result dialog only for a game that has just ended on the board          // online: the result dialog comes from finishOnline()
  if (moves.length !== cur || gameOverShown) return;
  gameOverShown = true;
  const youWin = settings.mode === 'ai' && st.winner === humanColor, aiWin = settings.mode === 'ai' && st.winner && st.winner !== humanColor;
  playChime(!aiWin);
  if (youWin || (settings.mode === 'pvp' && st.winner)) confetti();
  $('#resultDisc').innerHTML = st.winner ? `<div class="pdisc p${st.winner}"></div>` : '';
  $('#resultTitle').textContent = st.draw ? t('res.draw') : youWin ? t('res.youWin') : aiWin ? t('res.aiWin') : t('res.pWin', { c: pname(st.winner) });
  let sub = t('res.why.' + st.why) + '<br>' + t('res.sub', { n: Math.ceil(moves.length / 2) });
  if (rgame) {
    const rx = rtSettle(st);
    if (rx) sub += `<br>${rx.pl ? Placement.resHtml(rx.pl) : `<span class="rt-res">R ${rx.old} → <b>${rx.now}</b> (${rtD(rx.d)})</span>`} · ${rtRank(rx.now)}<br><small style="color:var(--muted)">${t('rt.opp', { lv: rtLvName(rgame.lv), r: rgame.or })}</small>`;
  } else if (settings.mode === 'ai') sub += '<br>' + t('res.vs', { name: LV(settings.level), lv: settings.level });
  $('#resultSub').innerHTML = sub;
  const mk = settings.mode === 'ai' ? mistakeProblems() : [];
  $('#btnMistakes').classList.toggle('hidden', !mk.length); $('#btnMistakes').textContent = t('mk.btn', { n: mk.length });
  setTimeout(() => showOverlay('#resultOverlay'), 700);
}
// 勝敗記録 (shared/record.js): games against the AI (free / rated); online games are recorded in finishOnline()
let recordedMv = null;
function recordGame(st) {
  if (!window.GameRecord || settings.mode !== 'ai' || settings.rsNoRec || lesson || puzzle || net || recordedMv === moves || !st || !st.over) return;
  if (st.why === 'resign' && moves.length < 2) return;   // resigning before playing is not a game
  recordedMv = moves;
  const lv = levelFor(3 - humanColor), pro = !rgame && proCfg(lv), opp = rgame ? AIW() + ' ' + rtLvName(rgame.lv) : AIW() + ' Lv.' + lv + ' ' + LV(lv) + (pro ? ' PRO' : '');
  GameRecord.add({ mode: rgame ? 'rated' : 'ai', res: !st.winner ? 'd' : st.winner === humanColor ? 'w' : 'l', side: humanColor - 1, opp, key: (rgame ? 'rt:' + rgame.lv : pro ? 'ai:pro' : 'ai:' + lv), n: Math.ceil(moves.length / 2), why: t('res.why.' + st.why) });
}
function canUndo() {
  if (lesson || puzzle || rgame || settings.mode === 'online') return false;
  if (settings.mode === 'pvp') return cur > 0;
  if (settings.mode === 'ai') { for (let i = cur - 1; i >= 0; i--) if (toMoveAt(i) === humanColor) return true; return false; }
  return false;
}
// AI同士 (watch): the 待った button is 停止 / 再開 (shared/watchpause.js); Ctrl+Z toggles it too
var wpPaused = false;
function wpActive() { return settings.mode === 'watch' && !lesson && !puzzle && !inStudy(); }
function wpRender() {
  if (settings.mode !== 'watch') wpPaused = false;
  const over = gameOver(moves.length), on = wpActive() && (!over || cur < moves.length), b = $('#btnUndo');   // a finished game can be continued from an earlier position
  if (window.WatchPause) WatchPause.set(b, on ? (wpPaused || over ? 'resume' : 'pause') : null, LANG);
  if (on) b.disabled = false;
}
function wpToggle() {
  const over = gameOver(moves.length);
  if (!wpActive() || (over && cur >= moves.length)) return;
  if (!wpPaused && !over) { wpPaused = true; busyToken++; cancelWorker('ai'); thinking = 0; renderInfo(); return; }
  if (cur < moves.length && window.WatchPause) { if (typeof stopPlay === 'function') stopPlay(); WatchPause.ask({ lang: LANG, n: moves.length - cur, latest: over ? null : wpLatest, here: wpHere }); return; }   // an earlier position is shown: ask where to resume from
  wpLatest();
}
function wpLatest() { wpPaused = false; cur = moves.length; reviewing = false; hintList = null; update(false); afterPosition(); }   // resume from the latest position
function wpHere() {   // resume from the shown position: the later moves, their evals and any result are dropped (the kifu's この局面から再開 path)
  if (!wpActive() || cur >= moves.length) { wpLatest(); return; }
  wpPaused = false; reviewing = true; hideOverlay('#resultOverlay'); resumeHere();
}
function undo() {
  if (wpActive()) { wpToggle(); return; }
  studyEnd();
  if (!canUndo()) return;
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false;
  let i = cur - 1;
  if (settings.mode === 'ai') { while (i > 0 && toMoveAt(i) !== humanColor) i--; }
  moves = moves.slice(0, i); cur = i; reviewing = false; evals.length = i + 1; hintList = null; gameOverShown = false; localOver = null;
  hideOverlay('#resultOverlay'); update(false); save(); afterPosition();
}
function viewAt(i) {
  studyEnd();
  if (lesson || puzzle) return;
  i = Math.max(0, Math.min(moves.length, i)); if (i === cur) return;
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false;
  const step = i === cur + 1;
  cur = i; reviewing = i !== moves.length; hintList = null;
  update(step); afterPosition();
}
function resumeHere() { studyEnd(); if (!reviewing) return; if (rgame) { viewAt(moves.length); return; } moves = moves.slice(0, cur); evals.length = cur + 1; reviewing = false; gameOverShown = false; update(false); save(); afterPosition(); }
function showOverlay(s) { $(s).classList.add('show'); }
function hideOverlay(s) { $(s).classList.remove('show'); }
function confetti() {
  if (!animOn()) return;
  const cols = ['#e6cd8c', '#fff6dc', '#c8ced8', '#ffffff', '#b39249'];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement('div'); c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
    c.style.setProperty('--dx', (Math.random() - 0.5) * 200 + 'px'); c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    c.style.animationDuration = 1.8 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 4200);
  }
}

// ====================================================================== controls
$('#btnNew').onclick = () => (lesson || puzzle) ? openNewDialog() : rsOpen();
$('#btnUndo').onclick = undo;
// 投了 (common spec, shared/resign.js): ends the game as your loss after "投了しますか？" → はい
function canResign() {
  if (lesson || puzzle || inStudy()) return false;
  if (settings.mode === 'online') return olLive() && !!net.game && net.game.status === 'play';
  if (settings.mode === 'watch') return false;
  if (rtLive()) return true;
  return moves.length > 0 && !gameOver(moves.length);
}
function resignGame() {
  if (!canResign()) return;
  if (settings.mode === 'online') { Online.resign(net.gid).catch(e => { console.warn(e); toast(t('ol.error'), 2000); }); return; }
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false;
  const loser = settings.mode === 'ai' ? humanColor : toMoveAt(moves.length);   // 2-player: the side to move resigns
  const st = { over: true, winner: loser === P1 ? P2 : P1, why: 'resign' };
  if (rgame && settings.mode === 'ai') rgame.over = st; else localOver = Object.assign({ mv: moves }, st);
  cur = moves.length; reviewing = false; hintList = null; sel = null; closePromo();
  save(); update(false); onGameEnd(statusAt(moves.length));
}
$('#btnResign').onclick = () => { if (canResign()) Resign.confirm({ lang: LANG }).then(ok => { if (ok) resignGame(); }); };
// 引分提案: offer the AI a draw (it accepts when it is not better and the game has quietened down); rated games too, not lessons / puzzles / online
let drawAsked = -99;   // ply of the last offer, so offers are not repeated every move
function aiGameLive() { return settings.mode === 'ai' && !net && !lesson && !puzzle && !inStudy() && cur === moves.length && !gameOver(moves.length); }
function playerDraw() {
  if (!aiGameLive()) return;
  if (drawAsked <= moves.length && moves.length - drawAsked < 6) { toast(t('dr.wait'), 1800); return; }
  drawAsked = moves.length;
  const ai = 3 - humanColor, pos = posAt(moves.length).pos;
  let ev = null; for (let i = moves.length; i >= 0 && !ev; i--) ev = evals[i] || null;
  const v = !ev ? 0 : ev.kind === 'mate' ? (ev.side === ai ? 99999 : -99999) : (ev.cp !== undefined ? ev.cp : ev.s * 1000) * (ai === P1 ? 1 : -1);   // the AI's view, centipawns
  let n = 0; for (let sq = 0; sq < 128; sq++) if (!(sq & 0x88) && pos.b[sq]) n++;
  const ok = moves.length >= 30 && v <= 30 && (n <= 12 || pos.half >= 30 || v <= -150);
  if (!ok) { toast(t('dr.declined'), 2000); return; }
  toast(t('dr.accepted'), 1600);
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false;
  const st = { over: true, winner: 0, draw: true, why: 'agree' };
  if (rgame) rgame.over = st; else localOver = Object.assign({ mv: moves }, st);
  reviewing = false; hintList = null; sel = null; closePromo();
  save(); update(false); onGameEnd(statusAt(moves.length));
}
// 引分提案 in an online game (Online.offerDraw / answerDraw): one pending offer at a time, again only after a few moves;
// the opponent answers in a dialog [断る][受ける] (a move also declines it); accepted = status 'draw' (reason 'agree')
function olDrawLive() { return olLive() && !!net.game && net.game.status === 'play'; }
function olDrawOffer() {
  if (!olDrawLive()) return;
  const g = net.game;
  if (g.offer && g.offer.by) { toast(t(g.offer.by === Online.uid ? 'od.pending' : 'od.got'), 1800); return; }
  if (net.odAt != null && moves.length - net.odAt < 6) { toast(t('dr.wait'), 1800); return; }
  olConfirm(t('od.q'), t('od.yes'), () => {
    if (!olDrawLive()) return;
    const gid = net.gid, n = moves.length;
    Online.offerDraw(gid).then(r => { if (net && net.gid === gid && r && r.committed) { net.odAt = n; toast(t('od.sent'), 1600); } }).catch(e => { console.warn(e); toast(t('ol.error'), 2000); });
  });
}
function olDrawAnswer(yes) {
  hideOverlay('#olDrawDlg');
  if (!olDrawLive()) return;
  Online.answerDraw(net.gid, yes).catch(e => { console.warn(e); toast(t('ol.error'), 2000); });
}
// after every game update: the header button, the opponent's dialog, "declined" for the offerer
function olDrawSync() {
  const g = net && net.game, live = olDrawLive(), by = live && g.offer && g.offer.by ? g.offer.by : null;
  document.body.classList.toggle('ol-draw', live);
  const b = $('#btnDraw'); if (b) b.classList.toggle('pend', by === Online.uid);
  if (net) {
    if (by === Online.uid && typeof g.offer.n === 'number') net.odAt = g.offer.n;
    if (net.odBy === Online.uid && !by && live) toast(t('od.declined'), 2200);      // my offer was removed by the opponent (answer or move)
    const key = by && by !== Online.uid ? net.gid + ':' + g.offer.n : null;
    if (key && net.odKey !== key) { $('#olDrawHead').textContent = t('od.head'); $('#olDrawText').textContent = t('od.got'); showOverlay('#olDrawDlg'); }
    net.odKey = key; net.odBy = by;
  }
  if (!by || by === Online.uid) hideOverlay('#olDrawDlg');
}
$('#olDrawNo').onclick = () => olDrawAnswer(false);
$('#olDrawYes').onclick = () => olDrawAnswer(true);
$('#btnDraw').onclick = () => { if (settings.mode === 'online') olDrawOffer(); else playerDraw(); };
// 同じ端末の2人対局でも引き分け（合意）をメニューから（shared/drawoffer.js）。AI 対局は上の playerDraw
function drawLiveKind() { if (aiGameLive()) return 'ai'; return settings.mode === 'pvp' && !net && !lesson && !puzzle && !inStudy() && cur === moves.length && !gameOver(moves.length) ? 'pvp' : ''; }
function drawAgree() {
  if (drawLiveKind() !== 'pvp') return;
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false;
  localOver = Object.assign({ mv: moves }, { over: true, winner: 0, draw: true, why: 'agree' });
  reviewing = false; hintList = null; sel = null; closePromo();
  save(); update(false); onGameEnd(statusAt(moves.length));
}
if (window.DrawOffer) DrawOffer.init({ btn: '#btnDraw', lang: () => LANG, live: drawLiveKind, online: () => settings.mode === 'online', ai: () => playerDraw(), agree: drawAgree });
$('#btnHint').onclick = () => {
  if (rtLive()) { toast(t('rt.noEval')); return; }
  if (settings.mode === 'online') return;
  settings.hint = !settings.hint; save();
  if (!settings.hint) { hintList = null; renderFx(); renderInfo(); }
  else { const k = keyOf(cur); if (anaCache.has(k)) { hintList = anaCache.get(k); renderFx(); } else analyzeCurrent(busyToken); renderInfo(); }
};
$('#btnSound').onclick = () => { settings.sound = !settings.sound; try { localStorage.setItem('atlas-sfx', settings.sound ? '1' : '0'); } catch (e) {} save(); renderInfo(); if (settings.sound) playTick(); };
function flipRedraw() { orient(); drawSquares(); shownKey = ''; syncPieces(posAt(cur).pos.b); renderBoard(false); renderInfo(); }   // 盤面反転 (shared/flipbtn.js: button + F key)
$('#btnLesson').onclick = () => openLessons();
$('#btnPuzzle').onclick = () => openPuzzles();
$('#btnRules').onclick = () => openRules('move');
function selTab(v) { document.querySelectorAll('.ls-tabs').forEach(g => g.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === v))); }
document.querySelectorAll('.ls-tabs').forEach(g => g.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const inst = on => ['#lessonOverlay', '#puzzleOverlay', '#rulesOverlay'].forEach(x => $(x).classList.toggle('instant', on));
  inst(true);
  const v = b.dataset.v;
  if (v !== 'rules' && $('#rulesOverlay').classList.contains('show')) { if (window.ChessRules) ChessRules.stop(); $('#rulesOverlay').classList.remove('show'); }
  if (v === 'rules' && !$('#rulesOverlay').classList.contains('show')) { $('#lessonOverlay').classList.remove('show'); $('#puzzleOverlay').classList.remove('show'); openRules('move'); }
  if (v === 'puzzle' && !$('#puzzleOverlay').classList.contains('show')) { $('#lessonOverlay').classList.remove('show'); openPuzzles(); }
  if (v === 'lesson') { $('#puzzleOverlay').classList.remove('show'); openLessons(); }
  if (v === 'open') { $('#puzzleOverlay').classList.remove('show'); openOpenings(); }
  setTimeout(() => inst(false), 150);
}));
$('#btnResume').onclick = () => { if (rgame || net || lesson || puzzle || !reviewing) { resumeHere(); return; } openNewDialog(true); };
$('#btnLatest').onclick = () => viewAt(moves.length);
$('#btnReview').onclick = () => hideOverlay('#resultOverlay');
$('#btnAgain').onclick = () => {
  if (net) {     // online: in a room game ask for a rematch (or accept the opponent's request); otherwise back to the online menu
    const g = net.done && net.game;
    if (olRoomGame(g) && !g.post && !g.next) { if (!(g.again && g.again.by === Online.uid)) Online.requestRematch(net.gid).catch(err => { console.warn(err); toast(t('ol.error'), 2000); }); return; }
    hideOverlay('#resultOverlay'); openOnline(); return;
  }
  hideOverlay('#resultOverlay'); if (rgame) rtStart(); else newGame();
};
function pgnText() {   // PGN export: Seven Tag Roster (+ SetUp / FEN for a set-up start), SAN movetext wrapped at 80 columns
  const st = statusAt(moves.length), res = st.over ? (st.winner === P1 ? '1-0' : st.winner === P2 ? '0-1' : '1/2-1/2') : '*';
  const p0 = E.replay(startFen, []).pos; let full = p0.full, side = p0.side; const tk = [];
  for (let i = 0; i < moves.length; i++) { if (side === 0) tk.push(full + '.'); else if (i === 0) tk.push(full + '...'); tk.push(sanOf(i)); if (side === 1) full++; side ^= 1; }
  tk.push(res);
  const d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  const q = v => String(v == null ? '' : v).replace(/["\\]/g, '');
  const wn = net && net.game ? net.game.wn : settings.mode === 'ai' ? (humanColor === P1 ? 'You' : 'AI Lv.' + settings.level) : (pgnName(P1) || '?');
  const bn = net && net.game ? net.game.bn : settings.mode === 'ai' ? (humanColor === P2 ? 'You' : 'AI Lv.' + settings.level) : (pgnName(P2) || '?');
  return `[Event "${net ? 'World Board Game Atlas online' : 'World Board Game Atlas'}"]\n[Site "core-calmdust.github.io/aicoding/board/chess"]\n[Date "${date}"]\n[Round "-"]\n[White "${q(wn)}"]\n[Black "${q(bn)}"]\n[Result "${res}"]\n${startFen ? `[SetUp "1"]\n[FEN "${startFen}"]\n` : ''}\n${RecordExport.lines(tk)}\n`;
}
function pgnName(p) { try { return playerName(p); } catch (e) { return ''; } }
$('#btnCopy').onclick = async () => {
  if (!moves.length) { toast(t('nokifu')); return; }
  const txt = pgnText();
  try { await navigator.clipboard.writeText(txt); toast(t('copied')); } catch (e) { toast(t('copyFail'), 2000); }
};
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && ![...document.querySelectorAll('.overlay.show')].some(o => o.id !== 'resultOverlay')) { e.preventDefault(); undo(); return; }
  if (document.querySelector('.overlay.show')) { if (e.key === 'Escape') document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); return; }
  if (e.key === 'Escape') { sel = null; closePromo(); renderFx(); return; }
});

// ---------------------------------------------------------------- illustrated rules
// small board: pieces = {sq: piece char like 'N' / 'p'}, dots = squares, arrows = [[from,to]]
function miniBoard(pieces, o) {
  o = o || {};
  const u = 26, W = u * 8 + 8;
  let s = `<svg viewBox="0 0 ${W} ${W}"><rect width="${W}" height="${W}" rx="6" fill="#1a130d" stroke="rgba(201,169,97,.5)"/>`;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) s += `<rect x="${4 + f * u}" y="${4 + (7 - r) * u}" width="${u}" height="${u}" fill="${(r + f) & 1 ? '#e3cfa8' : '#9c7349'}"/>`;
  const XY = n => [4 + (n.charCodeAt(0) - 97) * u, 4 + (7 - (n.charCodeAt(1) - 49)) * u];
  for (const n of o.hl || []) { const [x, y] = XY(n); s += `<rect x="${x}" y="${y}" width="${u}" height="${u}" fill="rgba(255,90,70,.55)"/>`; }
  for (const n in pieces) { const [x, y] = XY(n), ch = pieces[n], p = ' PNBRQK'.indexOf(ch.toUpperCase()) | (ch === ch.toLowerCase() ? 8 : 0); s += `<svg x="${x}" y="${y}" width="${u}" height="${u}" viewBox="0 0 100 100" class="${p & 8 ? 'pb' : 'pw'}"><use href="#s${PT[p & 7]}"/></svg>`; }
  for (const n of o.dots || []) { const [x, y] = XY(n); s += `<circle cx="${x + u / 2}" cy="${y + u / 2}" r="${u * 0.16}" fill="rgba(20,14,8,.5)"/>`; }
  for (const [a, b] of o.arrows || []) {
    const [x1, y1] = XY(a), [x2, y2] = XY(b), cx1 = x1 + u / 2, cy1 = y1 + u / 2, cx2 = x2 + u / 2, cy2 = y2 + u / 2;
    const L = Math.hypot(cx2 - cx1, cy2 - cy1), ux = (cx2 - cx1) / L, uy = (cy2 - cy1) / L, ex = cx2 - ux * 5, ey = cy2 - uy * 5, h = 7;
    s += `<path d="M${cx1 + ux * 6},${cy1 + uy * 6}L${ex},${ey}M${ex - ux * h - uy * h * .7},${ey - uy * h + ux * h * .7}L${ex},${ey}L${ex - ux * h + uy * h * .7},${ey - uy * h - ux * h * .7}" stroke="rgba(255,220,120,.95)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  return s + '</svg>';
}
// squares a piece can reach on an otherwise empty board (for the move diagrams)
function reach(ch, at, blockers) {
  const pos = E.Pos.fromFEN('8/8/8/8/8/8/8/8 w - - 0 1'), s0 = E.sqOf(at), p = ' PNBRQK'.indexOf(ch);
  pos.b[s0] = p; for (const b in blockers || {}) pos.b[E.sqOf(b)] = ' PNBRQK'.indexOf(blockers[b].toUpperCase()) | (blockers[b] === blockers[b].toLowerCase() ? 8 : 0);
  pos.ksq[0] = p === 6 ? s0 : 0; const buf = new Int32Array(256), n = pos.gen(buf, false), out = [];
  for (let i = 0; i < n; i++) if (mFrom(buf[i]) === s0) out.push(E.sqName(mTo(buf[i])));
  return [...new Set(out)];
}
const RULE_TABS = ['move', 'special', 'end'];
function ruleItems(tab) {
  const it = (h, svg, p) => `<div class="rl-item"><h4>${t(h)}</h4>${svg}<p>${t(p)}</p></div>`;
  if (tab === 'move') return [
    it('rl.K.h', miniBoard({ e4: 'K' }, { dots: reach('K', 'e4') }), 'rl.K'),
    it('rl.Q.h', miniBoard({ d4: 'Q' }, { dots: reach('Q', 'd4') }), 'rl.Q'),
    it('rl.R.h', miniBoard({ d4: 'R' }, { dots: reach('R', 'd4') }), 'rl.R'),
    it('rl.B.h', miniBoard({ d4: 'B' }, { dots: reach('B', 'd4') }), 'rl.B'),
    it('rl.N.h', miniBoard({ d4: 'N', d5: 'p', e4: 'P' }, { dots: reach('N', 'd4', { d5: 'p', e4: 'P' }).filter(x => x !== 'e4') }), 'rl.N'),
    it('rl.P.h', miniBoard({ e2: 'P', c5: 'P', d6: 'p', b6: 'n', c6: 'p' }, { dots: ['e3', 'e4', 'd6', 'b6'] }), 'rl.P'),
  ].join('');
  if (tab === 'special') return [
    it('rl.castle.h', miniBoard({ e1: 'K', h1: 'R', a1: 'R', f2: 'P', g2: 'P', h2: 'P' }, { arrows: [['e1', 'g1'], ['h1', 'f1']] }), 'rl.castle'),
    it('rl.ep.h', miniBoard({ e5: 'P', d5: 'p' }, { arrows: [['e5', 'd6']], hl: ['d5'] }), 'rl.ep'),
    it('rl.promo.h', miniBoard({ e7: 'P', b8: 'q' }, { arrows: [['e7', 'e8']] }), 'rl.promo'),
    it('rl.check.h', miniBoard({ e8: 'k', e1: 'R', a1: 'K' }, { hl: ['e8'] }), 'rl.check'),
  ].join('');
  return [
    it('rl.mate.h', miniBoard({ g8: 'k', f7: 'p', g7: 'p', h7: 'p', d8: 'R', g1: 'K' }, { hl: ['g8'] }), 'rl.mate'),
    it('rl.stale.h', miniBoard({ h8: 'k', f7: 'Q', g6: 'K' }), 'rl.stale'),
    it('rl.draw.h', miniBoard({ e4: 'K', e6: 'k', c3: 'N' }), 'rl.draw'),
    it('rl.value.h', miniBoard({ a1: 'P', b1: 'N', c1: 'B', d1: 'R', e1: 'Q' }), 'rl.value'),
  ].join('');
}
let rulesTab = 'move';
// the rules dialog is the hands-on tutorial of rules.js (shared/ruletour.js); the old illustrated tabs are kept below as a fallback
function openRules(tab) { selTab('rules'); showOverlay('#rulesOverlay'); if (window.ChessRules) { ChessRules.open(0); return; } rulesTab = RULE_TABS.includes(tab) ? tab : 'move'; renderRules(); }
function renderRules() {
  if (window.ChessRules) { ChessRules.render(); return; }
  $('#rulesTabs').innerHTML = RULE_TABS.map(r => `<button data-r="${r}" class="${r === rulesTab ? 'sel' : ''}">${t('rl.tab.' + r)}</button>`).join('');
  $('#rulesBody').innerHTML = `<p class="rl-lead">${t('rl.lead.' + rulesTab)}</p><div class="rl-grid">${ruleItems(rulesTab)}</div>`;
}
$('#rulesTabs').onclick = e => { const b = e.target.closest('button[data-r]'); if (b) { rulesTab = b.dataset.r; renderRules(); } };
$('#rulesClose').onclick = () => { if (window.ChessRules) ChessRules.stop(); hideOverlay('#rulesOverlay'); };

// ---------------------------------------------------------------- new game dialog
let draft = {};
function levelLabelHTML(v) { return `Lv.${v} ${LV(v)}<small>${LVD(v)}</small>`; }
function segSync() {
  document.querySelectorAll('#segMode button').forEach(b => b.classList.toggle('sel', b.dataset.v === draft.mode));
  document.querySelectorAll('#segColor button').forEach(b => b.classList.toggle('sel', +b.dataset.v === draft.color));
  const m = draft.mode, game = m === 'ai' || m === 'pvp' || m === 'watch', ol = m === 'online';
  $('#fRatedInfo').classList.toggle('hidden', m !== 'rated');
  if (m === 'rated') $('#rtStats').innerHTML = rtStatsHtml();
  $('#fColor').classList.toggle('hidden', m !== 'ai');
  $('#fLevel').classList.toggle('hidden', !(m === 'ai' || m === 'watch'));
  $('#fLevel2').classList.toggle('hidden', m !== 'watch');
  $('#fStyle').classList.toggle('hidden', m !== 'ai');
  styleFill();
  $('#fDisplay').classList.toggle('hidden', !game);
  $('#fInfo').classList.toggle('hidden', game || m === 'rated');
  $('#fInfoText').textContent = m === 'lesson' ? t('ls.desc') : m === 'puzzle' ? t('pz.desc') : ol ? t('ol.desc') : '';
  $('#btnStart').textContent = m === 'lesson' ? t('ng.toLessons') : m === 'puzzle' ? t('ng.toPuzzles') : m === 'rated' ? t('rt.start') : ol ? t('ng.toOnline') : t('start');
  $('#levelLabel').textContent = m === 'watch' ? t('ng.level1') : t('ng.level');
  $('#levelRange').value = draft.level; $('#levelName').innerHTML = levelLabelHTML(draft.level);
  $('#levelRange2').value = draft.level2; $('#levelName2').innerHTML = levelLabelHTML(draft.level2);
}
function openNewDialog(resume) {
  draft = { mode: lesson ? 'lesson' : puzzle ? 'puzzle' : rgame && settings.mode === 'ai' ? 'rated' : net ? 'online' : settings.mode, color: settings.color, level: settings.level, level2: settings.level2, style: settings.style || '' };
  if (resume) { draft.resume = true; if (!['ai', 'pvp', 'watch'].includes(draft.mode)) draft.mode = 'ai'; draft.color = humanColor; }   // 「ここから再開」: the same dialog, only what fits going on from this position
  $('#optEval').checked = settings.eval; $('#optLast').checked = settings.last; $('#optAnim').checked = settings.anim; $('#optThreat').checked = settings.threat; $('#optCoach').checked = settings.coach;
  if (window.ResumeNG) { if (resume) ResumeNG.open({ modes: ['ai', 'pvp', 'watch'], hide: '#fStyle' }); else ResumeNG.close(); }
  segSync(); showOverlay('#newOverlay');
}
// 「ここから再開」 with the chosen settings: the position and the moves up to it are kept, who is to move stays
function resumeWith() {
  const pm = settings.mode, ph = humanColor;
  Object.assign(settings, { mode: draft.mode, color: draft.color, level: draft.level, level2: draft.level2, eval: $('#optEval').checked, last: $('#optLast').checked, anim: $('#optAnim').checked, threat: $('#optThreat').checked, coach: $('#optCoach').checked, flip: false });
  studyEnd(); stopPlay(); busyToken++; cancelWorker('ai'); thinking = 0; animating = false; wpPaused = false; sel = null;
  if (settings.mode === 'ai') humanColor = settings.color === 0 ? (Math.random() < 0.5 ? P1 : P2) : settings.color;
  if (settings.mode === 'ai' && (pm !== 'ai' || ph !== humanColor)) { settings.rsNoRec = true; coachQ = new Map(); }   // taken over midway: not a game of the player's for the record
  if (reviewing) { moves = moves.slice(0, cur); evals.length = cur + 1; localOver = null; }
  cur = moves.length; reviewing = false; hintList = null; gameOverShown = false;
  hideOverlay('#resultOverlay');
  orient(); drawSquares(); shownKey = ''; update(false); save(); afterPosition();
}
$('#segMode').onclick = e => { const b = e.target.closest('button'); if (b) { draft.mode = b.dataset.v; segSync(); } };
$('#segColor').onclick = e => { const b = e.target.closest('button'); if (b) { draft.color = +b.dataset.v; const d = styleDef(draft.style); if (d && draft.color !== (d.side === 'w' ? P2 : P1)) draft.style = ''; segSync(); } };
$('#styleSel').onchange = e => { draft.style = e.target.value; const d = styleDef(draft.style); if (d) draft.color = d.side === 'w' ? P2 : P1; segSync(); };
$('#levelRange').oninput = e => { draft.level = +e.target.value; segSync(); };
$('#levelRange2').oninput = e => { draft.level2 = +e.target.value; segSync(); };
$('#btnCancelNew').onclick = () => hideOverlay('#newOverlay');
// PRO mode (shared/proset.js; common rule「対局設定の Pro モード」): advanced settings for the AI beside the level — never in rated
// games. The changed values make a level of their own (engine.js: think with cfg, the same keys as LEVELS).
const PRO_DEF = lv => { const L = E.LEVELS[lvOld(lv)] || E.LEVELS[12];
  return { limit: L.noise !== undefined ? { k: 'depth', v: L.d } : L.wnodes ? { k: 'nodes', v: L.wnodes } : { k: 'time', v: L.ms / 1000 },
    threads: !L.wnodes && L.noise === undefined && L.ms > 0 ? ProSet.defThreads() : 1, ponder: false, book: !!L.book, var: L.noise === undefined ? 0 : L.noise >= 100 ? 2 : 1, eval: 'nnue' }; };
var PRO = window.ProSet ? ProSet.init({ game: 'chess', lang: () => LANG, level: () => draft.level || settings.level, show: () => draft.mode === 'ai' || draft.mode === 'watch',
  store: { get: () => settings.pro, set: v => { settings.pro = v; } }, defaults: PRO_DEF,
  params: [{ key: 'limit', kinds: { time: [0.1, 60], depth: [1, 30], nodes: [1000, 1e8] } }, { key: 'threads' }, { key: 'ponder' },
    { key: 'book' }, { key: 'var' }, { key: 'eval' }] }) : null;
// AI同士: the second AI has a PRO of its own beside its level (#fLevel2), as reversi / shogi (2026-11-14)
var PRO2 = window.ProSet ? ProSet.init({ game: 'chess-w2', field: '#fLevel2', lang: () => LANG, level: () => draft.level2 || settings.level2, show: () => draft.mode === 'watch',
  store: { get: () => settings.pro, set: v => { settings.pro2 = v; } }, defaults: PRO_DEF,
  params: [{ key: 'limit', kinds: { time: [0.1, 60], depth: [1, 30], nodes: [1000, 1e8] } }, { key: 'threads' }, { key: 'ponder' },
    { key: 'book' }, { key: 'var' }, { key: 'eval' }] }) : null;
// the PRO level for an AI side (null: the level as it is; never in rated / online games)
function proCfg(lv, p) { const PRO = settings.mode === 'watch' && p !== undefined && p !== P1 && window.PRO2 ? window.PRO2 : window.PRO;
  if (!PRO || rgame || !(settings.mode === 'ai' || settings.mode === 'watch')) return null;
  const e = PRO.get(lv); if (!e) return null;
  const L = E.LEVELS[lvOld(lv)] || E.LEVELS[12], c = { book: !!e.book, d: 64 };
  if (e.limit.k === 'depth') c.d = e.limit.v; else if (e.limit.k === 'nodes') c.wnodes = e.limit.v; else c.ms = Math.round(e.limit.v * 1000);
  if (e.var) { if (!e.changed.includes('var') && L.noise !== undefined) { c.noise = L.noise; if (L.blunder) c.blunder = L.blunder; } else c.noise = e.var === 1 ? 25 : 70; }
  if (e.eval === 'hand') c.hand = 1;
  c.threads = e.threads || 1;
  if (e.ponder) c.ponder = 1;
  return c;
}
$('#btnStart').onclick = () => {
  hideOverlay('#newOverlay');
  if (draft.mode === 'online') { openOnline(); return; }
  if (draft.mode === 'lesson') { openLessons(); return; }
  if (draft.mode === 'puzzle') { openPuzzles(); return; }
  if (draft.resume) { resumeWith(); return; }
  exitSpecial();
  if (draft.mode === 'rated') { rtStart(); return; }
  Object.assign(settings, { mode: draft.mode, color: draft.color, level: draft.level, level2: draft.level2, style: draft.mode === 'ai' ? draft.style || '' : settings.style, eval: $('#optEval').checked, last: $('#optLast').checked, anim: $('#optAnim').checked, threat: $('#optThreat').checked, coach: $('#optCoach').checked, flip: false });
  newGame();
};

// ====================================================================== the AI's opening (new-game dialog)
// The AI follows the chosen opening while the game stays in it: the main line(s) first, then the moves strong players chose
// in that opening's positions (openings.json problems, weighted by frequency). Out of the opening, it plays normally.
const STYLE_X = [
  { id: 'qg', side: 'w', lines: ['d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6 e2e3', 'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5 e1g1', 'd2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3'] },
  { id: 'scotch', side: 'w', lines: ['e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 f8c5 c1e3 d8f6 c2c3'] },
  { id: 'kgambit', side: 'w', lines: ['e2e4 e7e5 f2f4 e5f4 g1f3 g7g5 h2h4 g5g4 f3e5', 'e2e4 e7e5 f2f4 e5f4 g1f3 d7d6 d2d4 g7g5 h2h4', 'e2e4 e7e5 f2f4 d7d5 e4d5 e5f4 g1f3', 'e2e4 e7e5 f2f4 f8c5 g1f3 d7d6 c2c3'] },
  { id: 'vienna', side: 'w', lines: ['e2e4 e7e5 b1c3 g8f6 f2f4 d7d5 f4e5 f6e4 g1f3', 'e2e4 e7e5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 d2d3', 'e2e4 e7e5 b1c3 f8c5 g1f3 d7d6 d2d4'] },
  { id: 'reti', side: 'w', lines: ['g1f3 d7d5 c2c4 e7e6 g2g3 g8f6 f1g2 f8e7 e1g1 e8g8', 'g1f3 d7d5 c2c4 d5d4 e2e3 b8c6 e3d4', 'g1f3 g8f6 c2c4 g7g6 g2g3 f8g7 f1g2 e8g8 e1g1', 'g1f3 c7c5 c2c4 b8c6 b1c3'] },
  { id: 'open', side: 'b', lines: ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6', 'e2e4 e7e5 b1c3 g8f6', 'e2e4 e7e5 f2f4 e5f4'] },
  { id: 'petrov', side: 'b', lines: ['e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5 f1d3 b8c6', 'e2e4 e7e5 g1f3 g8f6 d2d4 f6e4 f1d3 d7d5 f3e5', 'e2e4 e7e5 g1f3 g8f6 b1c3 b8c6'] },
  { id: 'pirc', side: 'b', lines: ['e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7 f1e2 e8g8 e1g1 c7c6', 'e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 f2f4 f8g7 g1f3 e8g8', 'e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 c1e3 c7c6'] },
  { id: 'alekhine', side: 'b', lines: ['e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3 c8g4 f1e2 e7e6 e1g1 f8e7', 'e2e4 g8f6 b1c3 d7d5 e4d5 f6d5', 'e2e4 g8f6 d2d3 e7e5'] },
  { id: 'dutch', side: 'b', lines: ['d2d4 f7f5 g2g3 g8f6 f1g2 e7e6 g1f3 f8e7 e1g1 e8g8 c2c4 d7d6', 'd2d4 f7f5 c2c4 g8f6 b1c3 e7e6', 'd2d4 f7f5 g1f3 g8f6 g2g3 g7g6', 'd2d4 f7f5 c1g5 g7g6', 'g1f3 f7f5', 'c2c4 f7f5'] },
  { id: 'grunfeld', side: 'b', lines: ['d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7 g1f3 c7c5', 'd2d4 g8f6 c2c4 g7g6 g1f3 f8g7 g2g3 d7d5', 'd2d4 g8f6 c2c4 g7g6 b1c3 d7d5 g1f3 f8g7', 'd2d4 g8f6 g1f3 g7g6'] },
  { id: 'qga', side: 'b', lines: ['d2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5 e1g1 a7a6', 'd2d4 d7d5 c2c4 d5c4 e2e4 e7e5 g1f3 e5d4', 'd2d4 d7d5 c2c4 d5c4 e2e3 e7e5'] },
];
function styleDefs() {
  const out = [];
  if (OPEN) OPEN.sets.forEach(g => out.push({ key: 'o:' + g.id, side: g.side, name: LL(g.title), lines: [g.study.steps.map(x => x[0]), g.prefix.split(' ')], probs: g.problems || [] }));
  STYLE_X.forEach(x => out.push({ key: 'x:' + x.id, side: x.side, name: t('style.x.' + x.id), lines: x.lines.map(l => l.split(' ')), probs: [] }));
  return out;
}
function styleDef(key) { return key ? styleDefs().find(d => d.key === key) || null : null; }
function styleFill() {
  const sel = $('#styleSel'); if (!sel) return;
  const defs = styleDefs(), grp = side => defs.filter(d => d.side === side).sort((a, b) => a.name.localeCompare(b.name, LANG)).map(d => `<option value="${d.key}">${d.name}</option>`).join('');
  sel.innerHTML = `<option value="">${t('style.auto')}</option><optgroup label="${t('style.grpW')}">${grp('w')}</optgroup><optgroup label="${t('style.grpB')}">${grp('b')}</optgroup>`;
  if (draft.style && !defs.some(d => d.key === draft.style)) { if (OPEN) draft.style = ''; else { sel.insertAdjacentHTML('beforeend', `<option value="${draft.style}">…</option>`); } }
  sel.value = draft.style || '';
}
// the AI's next move from the chosen opening, or '' (ucis: the game so far)
function styleMove(ucis) {
  const d = styleDef(settings.style); if (!d || ucis.length >= 40) return '';
  const aiSide = ucis.length % 2 ? 'b' : 'w'; if (aiSide !== d.side) return '';
  const nexts = [];
  for (const L of d.lines) if (L.length > ucis.length && ucis.every((u, i) => L[i] === u)) nexts.push(L[ucis.length]);
  const pos = E.Pos.fromFEN(E.START); for (const u of ucis) pos.make(pos.fromUci(u));
  const ok = u => !!pos.fromUci(u);
  const line = nexts.filter(ok);
  if (line.length) return line[Math.floor(Math.random() * line.length)];
  const key = pos.fen().split(' ').slice(0, 4).join(' ');
  const pr = d.probs.find(p => p.fen.split(' ').slice(0, 4).join(' ') === key);
  if (pr && pr.cand && pr.cand.length) {
    const c = pr.cand.filter(x => ok(x[0])), tot = c.reduce((a, x) => a + x[1], 0);
    let r = Math.random() * tot; for (const x of c) { r -= x[1]; if (r <= 0) return x[0]; }
  }
  return '';
}

// ====================================================================== rated games against the AI (local Elo)
// Each AI level has a rating measured against Stockfish's UCI_Elo scale (MODEL_CARD.md); the opponent is picked around the
// player's rating (mostly close, sometimes clearly stronger or weaker). 10 min + 5 s per move; leaving a game in progress loses it.
let rgame = null;
const RT_STORE = STORE + '-rated', RT_START = 1000, RT_CLOCK = { base: 600000, inc: 5000 };
const RT_LV = [0, 100, 245, 385, 460, 530, 600, 675, 770, 865, 985, 1105, 1180, 1250, 1345, 1440, 1535, 1635, 1730, 1850, 1970, 2105, 2195, 2300, 2400, 2500, 2700, 2800, 2900, 3000, 3100, 3200, 3300, 3400];   // 13–25 raised 2026-11-09 for the new NNUE (about 0.5× its self-play gain over the old net; MODEL_CARD.md「評価関数 v2」). 18–25 (2026-11-08, re-spaced to about twice the time per step): interpolated from the Stockfish measurements of Lv.17 / the old 0.5 s level, then the time-doubling matches (MODEL_CARD.md「最上位レベル」)
function rtLoad() {
  let s = null; try { s = JSON.parse(localStorage.getItem(RT_STORE) || 'null'); } catch (e) {}
  if (!s || typeof s.r !== 'number' || !isFinite(s.r)) s = { r: RT_START, n: 0, w: 0, l: 0, d: 0, hist: [] };
  if (!Array.isArray(s.hist)) s.hist = [];
  if (s.lvv !== 2) { s.hist.forEach(h => { h.lv = lvMap(h.lv); }); s.lvv = 2; }
  return s;
}
function rtStore(s) { try { localStorage.setItem(RT_STORE, JSON.stringify(s)); } catch (e) {} }
const RT_CLASS = [800, 1200, 1600, 2000, 2400, 2700];
function rtRank(r) { let k = 0; while (k < RT_CLASS.length && r >= RT_CLASS[k]) k++; return t('rt.class' + (k + 1)); }
const rtD = d => (d >= 0 ? '+' : '−') + Math.abs(d);
const rtLvName = lv => `Lv.${lv} ${LV(lv)}`;
function rtPick(r) {
  { const S0 = rtLoad(); if (Placement.on(S0)) return Placement.pick(S0, RT_LV.map((x, i) => [i, x]).slice(1)); }
  const u = Math.random(), v = Math.random();
  const off = u < 0.1 ? 150 + v * 150 : u < 0.2 ? -(150 + v * 150) : (v * 2 - 1) * 100, target = r + off;
  let lv = 1; for (let i = 1; i < RT_LV.length; i++) if (Math.abs(RT_LV[i] - target) < Math.abs(RT_LV[lv] - target)) lv = i;
  const diff = RT_LV[lv] - r;
  return { lv, or: RT_LV[lv], tag: diff > 150 ? 'up' : diff < -150 ? 'down' : 'even' };
}
function rtLive() { return !!(rgame && !rgame.over && !gameOverRaw() && !lesson && !puzzle && settings.mode === 'ai'); }
function gameOverRaw() { const st = statusAtRaw(moves.length); return st.over; }
function statusAtRaw(i) { const keep = rgame; rgame = null; try { return statusAt(i); } finally { rgame = keep; } }
function rtClockLeft(c) {   // c: 0 white, 1 black
  if (!rgame || !rgame.ct) return 0;
  let v = rgame.ct[c];
  if (rtLive() && !rgame.hold && toMoveAt(moves.length) - 1 === c) v -= Date.now() - rgame.t;
  return Math.max(0, v);
}
function fmtClock(ms) { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); }
let rtTickPly = -1;
setInterval(() => {
  if (!rtLive() || rgame.hold) return;
  const c = toMoveAt(moves.length) - 1, left = rtClockLeft(c);
  const el = $('#count' + (c + 1)); if (el) el.textContent = fmtClock(left);
  // time signal: only for my own clock while it is running (a new countdown each move)
  if (window.CountTick) { if (rtTickPly !== moves.length) { rtTickPly = moves.length; CountTick.reset('rt'); } if (c + 1 === humanColor) CountTick.feed(left, 'rt'); }
  if (left <= 0) { rgame.over = { over: true, winner: c ? P1 : P2, why: 'time' }; busyToken++; cancelWorker('ai'); thinking = 0; save(); update(false); onGameEnd(rgame.over); }
}, 250);
// the result of a finished rated game is applied once (the game id is kept in the history, so a reload never counts twice)
function rtSettle(st) {
  const R = rgame; if (!R || !st || !st.over) return null;
  if (R.done) return R.done;
  const S = rtLoad(), prev = S.hist.find(h => h.id === R.id);
  if (prev) { R.done = { old: prev.r - prev.d, now: prev.r, d: prev.d }; return R.done; }
  const sc = st.draw || !st.winner ? 0.5 : st.winner === humanColor ? 1 : 0;
  const old = S.r, pl = Placement.on(S) ? Placement.record(S, R.or, sc) : null;   // 予備選: the first 3 games set the rating
  const K = S.n < 10 ? 48 : 24, Ex = 1 / (1 + Math.pow(10, (R.or - old) / 400));
  const now = pl ? pl.r : Math.max(0, Math.round(old + K * (sc - Ex)));
  S.r = now; S.n++; if (sc === 1) S.w++; else if (sc === 0) S.l++; else S.d++;
  S.hist.push({ id: R.id, t: Date.now(), lv: R.lv, or: R.or, s: sc, d: now - old, r: now, why: st.why, pl: pl ? pl.k : undefined });
  if (S.hist.length > 100) S.hist = S.hist.slice(-100);
  rtStore(S); R.done = { old, now, d: now - old, pl }; if (pl && pl.final) Placement.reveal(S, rtRank(now)); if (!R.over) R.over = st; save();
  return R.done;
}
function rtForfeit() {
  if (!rtLive()) return null;
  busyToken++; cancelWorker('ai'); thinking = 0;
  rgame.over = { over: true, winner: humanColor === P1 ? P2 : P1, why: 'abandon' };
  const x = rtSettle(rgame.over); save();
  if (x) toast(t('rt.abandoned', { o: x.old, n: x.now, d: rtD(x.d) }), 3200);
  return x;
}
function rtStart() {
  if (Placement.gate(rtLoad(), rtStore, () => rtStart())) return;
  const S = rtLoad(), pk = rtPick(S.r);
  exitSpecial();
  settings.mode = 'ai';
  newGame({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), lv: pk.lv, or: pk.or, my: S.r, tag: pk.tag });
  toast(t('rt.vs', { lv: rtLvName(pk.lv), r: pk.or, tag: t('rt.' + pk.tag) }), 4000);
}
function rtStatsHtml() {
  const S = rtLoad(), h = S.hist.slice(-10).reverse();
  let html = `<div class="rt-card"><div class="rt-head"><span class="rt-lbl">${t('rt.title')}</span><b class="rt-r">R ${S.r}</b><span class="rt-rank">${rtRank(S.r)}</span>${Placement.on(S) ? Placement.badge(S) : S.n < 10 ? `<span class="rt-prov">${t('rt.prov')}</span>` : ''}</div>`;
  html += `<div class="rt-rec">${S.n ? t('rt.rec', { n: S.n, w: S.w, l: S.l, d: S.d }) : t('rt.none')}</div>`;
  html += Placement.note(S);
  let rsH = (window.Placement ? Placement.resetBtn({ key: RT_STORE, start: RT_START, html: rtStatsHtml, live: rtLive }) : '');
  const sp = S.hist.slice(-30);
  if (sp.length >= 2) {
    const pts = [sp[0].r - sp[0].d].concat(sp.map(x => x.r)), lo = Math.min(...pts) - 10, hi = Math.max(...pts) + 10, W = 300, H = 34;
    const y = v => (H - 3 - (v - lo) / (hi - lo) * (H - 6)).toFixed(1);
    html += `<svg class="rt-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" x2="${W}" y1="${y(pts[0])}" y2="${y(pts[0])}" vector-effect="non-scaling-stroke"/><polyline vector-effect="non-scaling-stroke" points="${pts.map((v, i) => (i / (pts.length - 1) * W).toFixed(1) + ',' + y(v)).join(' ')}"/></svg>`;
    html += rsH; rsH = '';   // (リセットは折れ線の右下 2026-12-10)
  }
  if (h.length) html += `<div class="rt-lbl2">${t('rt.recent')}</div><div class="rt-hist">` + h.map(x => { const c = x.s === 1 ? 'w' : x.s === 0 ? 'l' : 'd'; return `<span class="rt-chip ${c}" title="${rtLvName(x.lv)} · R${x.or}"><i>${t('rt.' + c.toUpperCase())}</i><b>${rtD(x.d)}</b></span>`; }).join('') + '</div>';
  return html + rsH + '</div>';   // (レートのリセット 2026-12-09)
}
// buttons that leave a rated game in progress ask first (the game is then lost)
const RT_GUARD = '#btnNew, #btnLesson, #btnPuzzle, #btnStart, #dkAuto, .dk-join, .dk-watch, #olAuto, #olJoin, #btnPaste';
let rtPass = false;
document.addEventListener('click', e => {
  if (rtPass || !rtLive()) return;
  const b = e.target.closest && e.target.closest(RT_GUARD); if (!b || b.disabled) return;
  if (b.id === 'btnNew') { e.preventDefault(); e.stopImmediatePropagation(); rtConfirm(() => { update(false); onGameEnd(rgame.over); }); return; }
  e.preventDefault(); e.stopImmediatePropagation();
  rtConfirm(() => { gameOverShown = true; rtPass = true; try { b.click(); } finally { rtPass = false; } });
}, true);
function rtConfirm(after) {
  $('#rtConfirmHead').textContent = t('ng.rated'); $('#rtConfirmText').textContent = t('rt.abandonQ'); $('#rtConfirmYes').textContent = t('rt.abandonYes');
  showOverlay('#rtConfirm');
  $('#rtConfirmYes').onclick = () => { hideOverlay('#rtConfirm'); const x = rtForfeit(); renderInfo(); if (x) after(); };
}

// ====================================================================== lessons (20 points per problem, 75 to pass)
let LESSONS = null;
const lessonsReady = fetch('lessons.json?v=20261204pr1').then(r => r.json()).then(d => (LESSONS = d)).catch(() => null);
const LS_STORE = STORE + '-lessons', PZ_STORE = STORE + '-puzzles';
function lsProgress() { try { return JSON.parse(localStorage.getItem(LS_STORE) || '{}'); } catch (e) { return {}; } }
function pzProgress() { try { return JSON.parse(localStorage.getItem(PZ_STORE) || '{}'); } catch (e) { return {}; } }
let introIdx = 0, savedGame = null;
function stashGame() { studyEnd(true); olDetach(); if (!lesson && !puzzle) savedGame = { moves, cur, evals: evals.slice(), humanColor }; }
function exitSpecial() {
  if (window.SeqPrac) SeqPrac.stop();
  if (!lesson && !puzzle) return;
  lesson = null; puzzle = null; lessonMarks = []; labelList = null;
  document.body.classList.remove('in-lesson', 'in-puzzle');
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = 0; animating = false;
  startFen = null;
  if (savedGame) { moves = savedGame.moves; cur = savedGame.cur; evals = savedGame.evals; humanColor = savedGame.humanColor; savedGame = null; }
  else { moves = []; cur = 0; evals = []; }
  orient(); drawSquares(); shownKey = ''; syncPieces(new Int8Array(128));
  reviewing = cur !== moves.length; hintList = null; gameOverShown = gameOver(moves.length);
}
function quitSpecial() { exitSpecial(); update(false); afterPosition(); }
function showLessonView(v) { ['lessonListView', 'lessonIntroView', 'lessonDoneView'].forEach(id => $('#' + id).classList.toggle('hidden', id !== v)); if (v === 'lessonDoneView') lsDoneLabel(); }
// lesson / opening lists (same layout as Gomoku): big category tabs, a banner card, item cards with a board picture
const LX_STORE = STORE + '-lxtab';
function lxTab(kind, v) { try { const o = JSON.parse(localStorage.getItem(LX_STORE) || '{}'); if (v === undefined) return o[kind]; o[kind] = v; localStorage.setItem(LX_STORE, JSON.stringify(o)); } catch (e) { } }
const lxPlain = html => String(html || '').replace(/<br\s*\/?>|<\/p>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const lxBar = (p, ok) => `<span class="lx-bar${ok ? ' ok' : ''}"><i style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></i></span>`;
// a piece drawn as a tab / banner icon
const lxPiece = (ch, dark) => `<svg viewBox="0 0 100 100" class="${dark ? 'pb' : 'pw'}" aria-hidden="true"><use href="#s${ch}"/></svg>`;
// cats: [{key, icon, tab, name, desc, items:[{html, done}]}]
function lxRender(kind, cats, foot) {
  let cur = lxTab(kind);
  if (!cats.some(c => c.key === cur)) cur = (cats.find(c => c.items.some(x => !x.done)) || cats[0]).key;
  const list = $('#lessonList'); list.classList.add('lx-on');
  const c = cats.find(x => x.key === cur), n = c.items.filter(x => x.done).length, m = c.items.length;
  list.innerHTML = `<div class="lx">` +
    (cats.length > 1 ? `<div class="lx-tabs" role="tablist">${cats.map(x => { const k = x.items.filter(y => y.done).length; return `<button role="tab" data-lx="${x.key}" class="${x.key === cur ? 'sel' : ''}"><span class="ic">${x.icon}</span><span class="nm"><bdi>${x.tab}</bdi></span><span class="ct${k === x.items.length ? ' ok' : ''}">${k}/${x.items.length}</span></button>`; }).join('')}</div>` : '') +
    `<div class="lx-banner"><span class="ic">${c.icon}</span><span class="tx"><b>${c.name}</b><small>${c.desc}</small></span><span class="pg"><small>${t('lx.prog', { n, m })}</small>${lxBar(m ? n / m : 0, true)}</span></div>` +
    `<div class="lx-grid">${c.items.map(x => x.html).join('')}</div>${foot || ''}</div>`;
  list.querySelectorAll('[data-lx]').forEach(b => b.onclick = () => { lxTab(kind, b.dataset.lx); lxRender(kind, cats, foot); list.scrollTop = 0; });
}
// thumbnails: zoom each piece a little so it stays readable at small sizes
const lxBoard = svg => svg.replace(/viewBox="0 0 100 100"/g, 'viewBox="8 6 84 84"');
// o = {attr, board, no, st:{text, cls}, title, small, sub, desc, badge, p (0..1), done}
function lxCard(o) {
  return `<button class="lesson-item lx-card${o.done ? ' done' : ''}" ${o.attr}><span class="lx-th">${lxBoard(o.board)}</span><span class="lx-tx">` +
    `<span class="lx-top"><span class="lx-no">${o.no}</span>${o.badge || ''}<span class="lx-st ${o.st.cls || ''}">${o.st.text}</span></span>` +
    `<b class="lx-t">${o.title}${o.small ? `<small>${o.small}</small>` : ''}</b>${o.sub ? `<span class="lx-sub">${o.sub}</span>` : ''}` +
    `<span class="lx-desc">${o.desc}</span>${lxBar(o.p, o.done)}</span></button>`;
}
// (pieces use viewBox "0,0,100,100" so lxBoard's zoom leaves them alone — the size comes from the scale below)
// lesson cards that teach how a piece moves get a move icon (5×5 cut-out, the piece drawn large, moves as arrows / dots)
// instead of a position diagram. Board squares a1..e5. Keyed by lesson id; lessons not listed keep the mini board.
// pc: pieces, big: the piece to enlarge, ar: arrows [from,to,'dash'?], lp: bent arrow through points, dot: move dots,
// tint: highlighted squares, bad: attacked squares (red), good: safe square (green), x: capture targets (red ring), ghost: faded piece (promotion)
const LX_MOVE_ICON = {
  b_rook: { pc: { c3: 'R' }, big: 'c3', ar: [['c3', 'c5'], ['c3', 'c1'], ['c3', 'a3'], ['c3', 'e3']] },
  b_bishop: { pc: { c3: 'B' }, big: 'c3', ar: [['c3', 'a5'], ['c3', 'e5'], ['c3', 'a1'], ['c3', 'e1']] },
  b_queen: { pc: { c3: 'Q' }, big: 'c3', ar: [['c3', 'c5'], ['c3', 'c1'], ['c3', 'a3'], ['c3', 'e3'], ['c3', 'a5'], ['c3', 'e5'], ['c3', 'a1'], ['c3', 'e1']] },
  b_king: { pc: { c3: 'K' }, big: 'c3', k: 1.95, tint: ['b2', 'c2', 'd2', 'b3', 'd3', 'b4', 'c4', 'd4'], dot: ['b2', 'c2', 'd2', 'b3', 'd3', 'b4', 'c4', 'd4'] },
  b_knight: { pc: { c3: 'N' }, big: 'c3', dot: ['b1', 'd1', 'a2', 'e2', 'a4', 'e4', 'b5'], lp: ['c3', 'c5', 'd5'], tint: ['d5'] },
  b_pawn: { pc: { c2: 'P', b3: 'p', d3: 'p' }, big: 'c2', k: 2, ar: [['c2', 'c4']], x: ['b3', 'd3'] },
  b_capture: { pc: { c2: 'R', c5: 'n' }, big: 'c2', k: 2.1, ar: [['c2', 'c5']], x: ['c5'] },
  b_safety: { pc: { b4: 'b', d2: 'R' }, big: 'd2', k: 2.1, bad: ['a5', 'c5', 'a3', 'c3', 'd2', 'e1'], ar: [['d2', 'd4']], good: ['d4'] },
  b_special: { pc: { b2: 'K', e2: 'R', b4: 'P' }, big: '', ghost: { b5: 'Q' }, ar: [['b4', 'b5']], lp2: [['b2', 'd2', -1], ['e2', 'c2', 1]] },
};
function lxMoveIcon(o) {
  const n = 5, u = 41.6, W = u * n + 8, A = 'rgba(255,214,110,1)', OUT = 'rgba(28,18,8,.75)';
  const XY = q => [4 + (q.charCodeAt(0) - 97) * u + u / 2, 4 + (n - 1 - (q.charCodeAt(1) - 49)) * u + u / 2];
  let s = `<svg viewBox="0 0 ${W} ${W}"><rect width="${W}" height="${W}" rx="6" fill="#1a130d" stroke="rgba(201,169,97,.5)"/>`;
  for (let r = 0; r < n; r++) for (let f = 0; f < n; f++) s += `<rect x="${4 + f * u}" y="${4 + (n - 1 - r) * u}" width="${u}" height="${u}" fill="${(r + f) & 1 ? '#e3cfa8' : '#9c7349'}"/>`;
  const sq = (q, fill) => { const [x, y] = XY(q); return `<rect x="${x - u / 2}" y="${y - u / 2}" width="${u}" height="${u}" fill="${fill}"/>`; };
  for (const q of o.tint || []) s += sq(q, 'rgba(255,205,90,.42)');
  for (const q of o.bad || []) s += sq(q, 'rgba(235,70,50,.5)');
  for (const q of o.good || []) s += sq(q, 'rgba(90,200,140,.6)');
  const piece = (q, ch, k, extra) => { if (q[1] === '5') k = Math.min(k, 1.2); const [x, y] = XY(q), w = u * k, p = ' PNBRQK'.indexOf(ch.toUpperCase()) | (ch === ch.toLowerCase() ? 8 : 0); return `<svg x="${x - w / 2}" y="${y - w / 2 - (k > 1.6 ? w * .05 : 0)}" width="${w}" height="${w}" viewBox="0,0,100,100" class="${p & 8 ? 'pb' : 'pw'}"${extra || ''}><use href="#s${PT[p & 7]}"/></svg>`; };
  // arrow: dark outline under a bright stroke, filled head; dashed = optional first-move step
  const head = (x, y, ux, uy, h) => `M${x},${y}L${x - ux * h - uy * h * .62},${y - uy * h + ux * h * .62}L${x - ux * h + uy * h * .62},${y - uy * h - ux * h * .62}Z`;
  const arrow = (pts, dash, fromBig, stop) => {
    const P = pts.map(XY), [x0, y0] = P[0], [x1, y1] = P[1], L0 = Math.hypot(x1 - x0, y1 - y0), off = fromBig ? u * .62 : u * .3;
    P[0] = [x0 + (x1 - x0) / L0 * off, y0 + (y1 - y0) / L0 * off];
    const [ax, ay] = P[P.length - 2], [bx, by] = P[P.length - 1], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
    const ext = stop ? -u * .5 : u * .12, tip = [bx + ux * ext, by + uy * ext], end = [tip[0] - ux * 12, tip[1] - uy * 12];
    const d = 'M' + P.slice(0, -1).map(p => p.join(',')).join('L') + 'L' + end.join(',');
    const da = dash ? ' stroke-dasharray="9 7"' : '';
    return `<path d="${d}" stroke="${OUT}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"${da}/><path d="${head(tip[0], tip[1], ux, uy, 19)}" fill="${A}" stroke="${OUT}" stroke-width="3.5" stroke-linejoin="round"/>` +
      `<path d="${d}" stroke="${A}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"${da}/>`;
  };
  // castling: two arcs on the same rank (king above, rook below)
  const arc = (a, b, side) => {
    const [x0, y0] = XY(a), [x1, y1] = XY(b), dir = Math.sign(x1 - x0), sx = x0 + dir * u * .3, ex = x1 - dir * u * .05, cy = y0 + side * u * .78, ey = y0 + side * u * .28;
    const ux = dir * .55, uy = -side * .83, tip = [ex, ey], end = [ex - ux * 10, ey - uy * 10];
    const d = `M${sx},${y0 + side * u * .28}C${sx},${cy} ${ex},${cy} ${end[0]},${end[1]}`;
    return `<path d="${d}" stroke="${OUT}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="${head(tip[0], tip[1], ux, uy, 18)}" fill="${A}" stroke="${OUT}" stroke-width="3.5" stroke-linejoin="round"/><path d="${d}" stroke="${A}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  };
  for (const q in o.ghost || {}) s += piece(q, o.ghost[q], 1.5, ' opacity=".6"') + (() => { const [x, y] = XY(q); return `<circle cx="${x}" cy="${y}" r="${u * .47}" fill="none" stroke="${A}" stroke-width="3.5" stroke-dasharray="6 5"/>`; })();
  for (const q in o.pc) if (q !== o.big) s += piece(q, o.pc[q], 1.5);
  for (const q of o.x || []) { const [x, y] = XY(q); s += `<circle cx="${x}" cy="${y}" r="${u * .46}" fill="none" stroke="${OUT}" stroke-width="8"/><circle cx="${x}" cy="${y}" r="${u * .46}" fill="none" stroke="#ff6b5b" stroke-width="4.5"/>`; }
  for (const q of o.dot || []) { const [x, y] = XY(q); s += `<circle cx="${x}" cy="${y}" r="${u * .2}" fill="${A}" stroke="${OUT}" stroke-width="3.5"/>`; }
  for (const [a, b, side] of o.lp2 || []) s += arc(a, b, side);
  for (const [a, b, dash] of o.ar || []) s += arrow([a, b], !!dash, a === o.big, (o.x || []).includes(b));
  if (o.lp) s += arrow(o.lp, false, true);
  if (o.big) s += piece(o.big, o.pc[o.big], o.k || 2.5);
  return s + '</svg>';
}
const LX_ICON = { basics: lxPiece('P'), tactics: lxPiece('N'), e4: lxPiece('K'), d4: lxPiece('Q'), other: lxPiece('N') };
async function openLessons() {
  await lessonsReady; selTab('lesson');
  $('#lsListTitle').textContent = t('ls.title'); $('#lsListDesc').textContent = t('ls.desc');
  if (!LESSONS) { toast(t('ls.fail')); return; }
  const pr = lsProgress(), cats = [];
  LESSONS.steps.forEach((s, i) => {
    const r = pr[s.id], key = s.course || 'tactics';
    let c = cats.find(x => x.key === key);
    if (!c) cats.push(c = { key, icon: LX_ICON[key] || lxPiece('P'), tab: t('course.' + key), name: t('course.' + key), desc: t('course.' + key + '.sub'), items: [] });
    const drill = s.kind === 'drill', max = drill ? s.stages.length * 3 : 100;
    const score = r ? (drill ? '★' + r.best + '/' + max : t('u.pt', { n: r.best })) : '';
    const d = s.diagram || { fen: (s.stages || s.problems)[0].fen };
    const board = LX_MOVE_ICON[s.id] ? lxMoveIcon(LX_MOVE_ICON[s.id]) : miniBoard(fenPieces(d.fen), { arrows: d.arrows || [], hl: d.hl || [], dots: d.dots || [] });
    const st = r ? (r.clear ? { text: '✓ ' + t('ls.clear'), cls: 'ok' } : { text: score }) : { text: t('ls.notyet'), cls: 'new' };
    c.items.push({ done: !!(r && r.clear), html: lxCard({ attr: `data-i="${i}"`, board, no: 'STEP ' + (c.items.length + 1), st, title: t('ls.' + s.id + '.title'), sub: t('ls.' + s.id + '.sub'), desc: lxPlain(t('ls.' + s.id + '.intro')), p: r ? r.best / max : 0, done: !!(r && r.clear) }) });
  });
  lxRender('lesson', cats);
  showLessonView('lessonListView'); showOverlay('#lessonOverlay');
}
$('#lessonList').onclick = e => { const b = e.target.closest('.lesson-item'); if (!b) return; if (b.dataset.o !== undefined) openOpeningChoice(+b.dataset.o); else openIntro(+b.dataset.i); };
function fenPieces(fen) { const out = {}; const rows = fen.split(' ')[0].split('/'); rows.forEach((row, i) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) { f += +ch; continue; } out['abcdefgh'[f] + (8 - i)] = ch; f++; } }); return out; }
function openIntro(i) {
  introIdx = i; const s = LESSONS.steps[i]; openChoiceIdx = -1; $('#btnLessonStart').classList.remove('hidden');
  const d = s.diagram, step = t('course.' + (s.course || 'tactics')) + ' · STEP ' + stepNo(i), title = t('ls.' + s.id + '.title');
  const fig = d ? `<div class="mini">${miniBoard(fenPieces(d.fen), { arrows: d.arrows || [], hl: d.hl || [], dots: d.dots || [] })}</div>` : '';
  // the common lesson page (shared/luxintro.js, 2026-11-11): the board, the facts in a row, then goal · how to think · tips · trivia · how it works
  if (window.LuxIntro) {
    LuxIntro.load('lux.json?v=1').then(X => {
      if (introIdx !== i || openChoiceIdx >= 0) return;
      const U = LL((X.ui) || {}) || {}, x = (X.lessons || {})[s.id] || {}, H = k => LuxIntro.head(k, LANG), f = (k, v) => (U[k] || '').replace('{n}', v);
      const drill = s.kind === 'drill', n = (s.stages || s.problems || []).length, goal = LL(x.goal) || (t('ls.' + s.id + '.goal') !== 'ls.' + s.id + '.goal' ? t('ls.' + s.id + '.goal') : '');
      const tips = LL(x.tips), tr = LL(x.trivia);
      LuxIntro.lesson({ step, title, fig, cap: U.figL,
        chips: [[U.kind, f(drill ? 'stages' : 'probs', n)], [U.pass, drill ? U.passDrill : U.passPts]],
        secs: [goal && { h: H('goal'), html: goal }, { h: H('think'), html: t('ls.' + s.id + '.intro') }, tr && { h: H('trivia'), html: tr, cls: 'lx-trivia' }].filter(Boolean) });   // (as much as shogi's page: no tips / how-to — the facts row says it, 2026-11-11)
    });
    $('#liStep').textContent = step; $('#liTitle').textContent = title;
    showLessonView('lessonIntroView'); return;
  }
  $('#liStep').textContent = step;
  $('#liTitle').textContent = title;
  $('#liBody').innerHTML = fig + t('ls.' + s.id + '.intro');
  showLessonView('lessonIntroView');
}
$('#btnLessonBack').onclick = () => openChoiceIdx >= 0 ? openOpenings() : openLessons();
$('#btnLessonClose').onclick = () => hideOverlay('#lessonOverlay');
$('#btnLessonStart').onclick = () => startLesson(introIdx);
// finished screen: 「レッスンに戻る」/「定跡に戻る」 ends the lesson and reopens the list it came from, on its tab, scrolled to the item
// (mistakes practice from a game review keeps 「対局に戻る」)
const lsDoneSrc = () => !lesson || !lesson.virt ? 'lesson' : lesson.virt.id === 'mk' ? 'game' : 'open';
function lsDoneLabel() { const b = $('#btnLessonQuit2'), k = { lesson: 'ls.toList', open: 'ls.toOpen', game: 'ls.toGame' }[lsDoneSrc()]; b.dataset.i18n = k; b.textContent = t(k); }
function lxReveal(sel) { const L = $('#lessonList'); let el = L.querySelector(sel); if (!el) for (const b of L.querySelectorAll('[data-lx]')) { b.click(); if ((el = L.querySelector(sel))) break; } if (el) el.scrollIntoView({ block: 'center' }); }
$('#btnLessonQuit2').onclick = async () => {
  const L = lesson, src = lsDoneSrc();
  if (src === 'game') { hideOverlay('#lessonOverlay'); quitSpecial(); return; }
  quitSpecial();
  if (src === 'open') { await openOpenings(); lxReveal(`[data-o="${L.gi}"]`); }
  else { await openLessons(); if (L) lxReveal(`[data-i="${L.step}"]`); }
};
$('#btnLessonRetry').onclick = () => { if (lesson && lesson.virt && lesson.virt.id === 'mk') { hideOverlay('#lessonOverlay'); lesson = { step: 0, virt: lesson.virt, i: 0, results: [], answered: false, hinted: false, me: P1 }; document.body.classList.add('in-lesson'); loadLessonProblem(); return; } if (lesson && lesson.virt) startPractice(lesson.gi); else startLesson(lesson ? lesson.step : introIdx); };
$('#btnLessonNextStep').onclick = () => { const n = (lesson ? lesson.step : introIdx) + 1; if (n < LESSONS.steps.length) openIntro(n); else { hideOverlay('#lessonOverlay'); quitSpecial(); } };
function enterSpecial(fen) {
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = 0; animating = false; stopPlay();
  startFen = fen; moves = []; cur = 0; reviewing = false; hintList = null; lessonMarks = []; labelList = null; evals = [];
  orient(); drawSquares(); shownKey = ''; syncPieces(new Int8Array(128));
}
function startLesson(step) {
  hideOverlay('#lessonOverlay');
  stashGame(); puzzle = null; document.body.classList.remove('in-puzzle');
  lesson = { step, i: 0, results: [], answered: false, hinted: false, me: P1 };
  document.body.classList.add('in-lesson');
  const R = LESSONS.steps[step].ramp;
  if (R && R.length) { lesson.ramp = R; lesson.ri = 0; loadRamp(); return; }
  loadLessonProblem();
}
// ---- warm-up ramp before a lesson's scored problems (lessons.json step.ramp, built by tools/ramps.js; not scored)
//   explain: read-only board with arrows / frames + a short explanation (次へ); try: a guided position (any move in ok)
const RU = (k, v) => { let x = LL(LESSONS.rampUi && LESSONS.rampUi[k]) || ''; if (v) x = x.replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : ''); return x; };
function rampItem() { return lesson.ramp[lesson.ri]; }
function rampMarks(it) {
  const out = [];
  for (const [q, c] of it.hl || []) out.push({ at: E.sqOf(q), cls: c });
  for (const [a, b, c] of it.ar || []) out.push({ arrow: [E.sqOf(a), E.sqOf(b)], cls: c || '' });
  return out;
}
function loadRamp() {
  const it = rampItem();
  lesson.me = it.fen.split(' ')[1] === 'b' ? P2 : P1;
  enterSpecial(it.fen);
  lesson.rh = 0; lesson.rok = false; lesson.answered = it.k === 'explain';
  lessonMarks = it.k === 'explain' ? rampMarks(it) : [];
  update(false); renderLessonCard();
  $('#lsFb').innerHTML = it.k === 'explain' ? '' : `<small style="color:var(--dim)">${RU('note')}</small>`;
}
function renderRampCard() {
  const it = rampItem(), n = lesson.ramp.length, last = lesson.ri + 1 >= n;
  $('#lsStep').textContent = RU('step', { i: lesson.ri + 1, n });
  $('#lsTitle').textContent = t('ls.' + curStep().id + '.title');
  const skip = `<button type="button" class="ls-skip" style="margin-top:6px;font-size:12px;background:none;border:0;color:var(--dim);text-decoration:underline;cursor:pointer;padding:0">${RU('skip')} »</button>`;
  $('#lsPrompt').innerHTML = it.k === 'explain'
    ? `<div class="ls-goal"><span>💡</span><span><b>${LL(it.t)}</b></span></div><div class="ls-explain">${LL(it.b)}</div>${skip}`
    : `<div class="ls-goal"><span class="pdisc p${lesson.me}"></span><span>${t('ls.turn', { c: pname(lesson.me) })} ${LL(it.g)}</span></div>${skip}`;
  const sk = $('#lsPrompt').querySelector('.ls-skip'); if (sk) sk.onclick = rampDone;
  $('#lsDots').innerHTML = lesson.ramp.map((_, i) => `<i class="${i < lesson.ri ? 'ok' : ''} ${i === lesson.ri ? 'cur' : ''}"></i>`).join('');
  $('#lsHint').textContent = t('ls.hint'); $('#lsHint').disabled = it.k === 'explain' || lesson.answered;
  $('#lsNext').textContent = last ? RU('main') : RU('next');
  $('#lsNext').disabled = !(it.k === 'explain' || lesson.rok);
}
function rampDone() { if (!lesson || !lesson.ramp) return; lesson.ramp = null; lesson.i = 0; lesson.results = []; loadLessonProblem(); }
function rampHint() {
  const it = rampItem(), { pos } = posAt(0); if (it.k !== 'try' || lesson.answered) return;
  lesson.rh = Math.min(3, lesson.rh + 1);
  const best = pos.fromUci(it.ok[0]);
  if (lesson.rh === 1) { $('#lsFb').innerHTML = LL(it.h); lessonMarks = []; }
  else if (lesson.rh === 2) { $('#lsFb').innerHTML = LL(it.h) + '<br>' + RU('look'); lessonMarks = (it.look || []).map(q => ({ at: E.sqOf(q), cls: 'ok' })); }
  else { $('#lsFb').innerHTML = RU('ans', { m: pos.san(best) }); lessonMarks = [{ arrow: [mFrom(best), mTo(best)], cls: '' }, { at: mFrom(best), cls: 'ok' }]; }
  renderFx();
}
function rampMove(m) {
  const L = lesson, it = rampItem(), ri = L.ri, { pos } = posAt(0), u = pos.uci(m);
  L.answered = true;
  if (it.ok.includes(u)) {
    L.rok = true;
    $('#lsFb').innerHTML = `<b class="ok">✓</b> ${LL(it.y)}`;
    playChime(true); playMove2(m); lessonMarks = []; renderLessonCard();
    return;
  }
  $('#lsFb').innerHTML = `<b class="ng">✗</b> ${RU('ng')}`;
  playChime(false); playMove2(m); renderLessonCard();
  const tok = busyToken;
  setTimeout(() => {
    if (lesson !== L || !L.ramp || L.ri !== ri || tok !== busyToken) return;
    moves = []; cur = 0; sel = null; L.answered = false; update(false); renderLessonCard();
  }, moveDur() + 1100);
}
function stepNo(i) { const c = LESSONS.steps[i].course || 'tactics'; let n = 0; for (let k = 0; k <= i; k++) if ((LESSONS.steps[k].course || 'tactics') === c) n++; return n; }
const curStep = () => lesson.virt || LESSONS.steps[lesson.step];
function lessonProblem() { return curStep().problems[lesson.i]; }
function loadLessonProblem() {
  const s = curStep();
  if (s.kind === 'drill') {
    const st = s.stages[lesson.i];
    lesson.drill = true; lesson.stage = st; lesson.used = 0; lesson.me = P1;
    enterSpecial(st.fen + ' w - - 0 1');
    lesson.answered = false; lesson.hinted = false;
    update(false); renderLessonCard(); $('#lsFb').innerHTML = t('dr.start', { p: st.par });
    // a single piece: select it right away so the reachable squares are shown
    const { pos } = posAt(0), mine = []; for (let q = 0; q < 128; q++) { if (q & 0x88) { q += 7; continue; } if (pos.b[q] && !(pos.b[q] >> 3)) mine.push(q); }
    if (mine.length === 1) { sel = { from: mine[0] }; renderFx(); }
    return;
  }
  lesson.drill = false;
  const P = lessonProblem();
  lesson.me = P.fen.split(' ')[1] === 'b' ? P2 : P1;
  enterSpecial(P.fen);
  // the stored moves are UCI strings: convert once for this position
  const pos = posAt(0).pos;
  if (P.cand) { P._freq = new Map(P.cand.map(([u, c]) => [pos.fromUci(u), c])); P._acc = P.acc ? new Set(P.acc.map(u => pos.fromUci(u))) : null; P._best = pos.fromUci(P.cand[0][0]); P._sc = null; P._ok = null; }
  else if (P.ok) { P._ok = new Set(P.ok.map(u => pos.fromUci(u))); P._best = pos.fromUci(P.ok[0]); P._sc = null; }
  else { P._sc = P.sc.map(([u, v]) => [pos.fromUci(u), v]); P._best = pos.fromUci(P.best); }
  lesson.answered = false; lesson.hinted = false;
  if (window.SeqPrac) SeqPrac.stop();
  update(false); renderLessonCard(); $('#lsFb').innerHTML = '';
  if (lesson.virt && P.cand && s.id !== 'mk' && window.SeqPrac) seqStart(P);
}
function renderLessonCard() {
  if (lesson && lesson.ramp) return renderRampCard();
  const s = curStep(), n = s.kind === 'drill' ? s.stages.length : s.problems.length;
  const mk = lesson.virt && s.id === 'mk';
  $('#lsStep').textContent = lesson.virt ? t(mk ? 'mk.step' : 'op.practiceStep', { i: lesson.i + 1, n }) : t('ls.stepq', { s: stepNo(lesson.step), i: lesson.i + 1, n });
  $('#lsTitle').textContent = mk ? t('mk.title') : lesson.virt ? LL(s.title) : t('ls.' + s.id + '.title');
  if (s.kind === 'drill') {
    $('#lsPrompt').innerHTML = `<div class="ls-goal"><span class="dstar">★</span><span>${t('ls.' + s.id + '.goal')} ${t('dr.par', { p: lesson.stage.par })}</span></div>`;
    $('#lsDots').innerHTML = s.stages.map((_, i) => { const r = lesson.results[i]; return `<i class="${r === undefined ? '' : r >= 2 ? 'ok' : 'mid'} ${i === lesson.i ? 'cur' : ''}"></i>`; }).join('');
    $('#lsHint').textContent = t('dr.reset'); $('#lsHint').disabled = false;
  } else {
    $('#lsPrompt').innerHTML = `<div class="ls-goal"><span class="pdisc p${lesson.me}"></span><span>${t('ls.turn', { c: pname(lesson.me) })} ${lesson.virt ? t(mk ? 'mk.goal' : 'op.goal') : t('ls.' + s.id + '.goal')}</span></div>`;
    $('#lsDots').innerHTML = s.problems.map((_, i) => { const r = lesson.results[i]; return `<i class="${r === undefined ? '' : r >= 16 ? 'ok' : r >= 10 ? 'mid' : 'ng'} ${i === lesson.i ? 'cur' : ''}"></i>`; }).join('');
    $('#lsHint').textContent = t('ls.hint'); $('#lsHint').disabled = lesson.answered;
  }
  $('#lsNext').textContent = lesson.i + 1 < n ? t('ls.next') : t('ls.result');
  $('#lsNext').disabled = !lesson.answered;
}
function problemPoints(P, m) {
  if (P._freq) { if (P._acc && P._acc.has(m)) return 20; const c = P._freq.get(m) || 0, top = P.cand[0][1]; return c >= top ? 20 : c ? Math.max(4, Math.round(20 * Math.sqrt(c / top))) : 0; }
  if (P._ok) return P._ok.has(m) ? 20 : 0;
  const val = new Map(P._sc), best = Math.max(...P._sc.map(e => e[1])), mine = val.has(m) ? val.get(m) : -MATE;
  if (best > MATET && mine > MATET) return mine >= best ? 20 : 16;
  if (mine >= best - 10) return 20;
  if (best > MATET) return mine > 150 ? 8 : mine > -60 ? 4 : 0;
  if (mine < -MATET) return 0;
  const loss = sOfV(best) - sOfV(mine);
  return Math.max(0, Math.round(20 * (1 - loss / 0.45)));
}
// a solved problem moves on to the next one by itself after a short success beat (shared/cardbar.js; any tap cancels it).
// The last problem of a lesson / drill keeps the usual 結果 button.
function lsAuto(good, ms) {
  const L = lesson; if (!good || !L || L.study || !window.CardBar || !CardBar.autoNext) return;
  const i = L.i; if (i + 1 >= (curStep().kind === 'drill' ? curStep().stages.length : curStep().problems.length)) return;
  CardBar.autoNext({ ms: Math.max(1300, ms || 0), ok: () => lesson === L && L.i === i && L.answered });
}
function lessonAnswer(m) {
  if (lesson.ramp) return rampMove(m);
  if (window.SeqPrac && SeqPrac.active()) { const { pos } = posAt(cur); SeqPrac.move(pos.uci(m)); return; }
  const P = lessonProblem(), s = curStep(), { pos } = posAt(0);
  lesson.answered = true;
  if (P._freq) return openingAnswer(P, m, pos);
  const pts = problemPoints(P, m); lesson.results[lesson.i] = pts; renderLessonCard();
  const best = P._best, lbl = pts === 20 ? 'fb.perfect' : pts >= 16 ? 'fb.good' : pts >= 10 ? 'fb.ng' : 'fb.bad';
  const bs = pos.san(best), ms = pos.san(m), val = new Map(P._sc || []), fmt = v => valLabel(v).big;
  let fb = `<span class="pts ${pts >= 16 ? 'ok' : pts >= 10 ? 'mid' : 'ng'}">+${t('u.pt', { n: pts })}</span> ` + (P._ok ? '' : `<b class="${pts >= 16 ? 'ok' : 'ng'}">${t(lbl)}</b> `);
  if (P._ok) fb += pts ? t('ls.' + s.id + '.why', { m: ms, x: ms }) : t('ls.' + s.id + '.ng', { m: bs, x: ms });
  else {
    fb += s.id === 'mk' ? t('mk.why', { m: bs, x: pos.san(pos.fromUci(P.played)), q: t('q.' + P.q) }) : t('ls.' + s.id + '.why', { m: bs, x: ms });
    fb += `<br><small style="color:var(--dim)">${t('fb.values', { a: fmt(val.has(m) ? val.get(m) : -MATE), b: fmt(val.get(best)), x: ms })}</small>`;
  }
  $('#lsFb').innerHTML = fb;
  playChime(pts >= 16);
  playMove2(m);
  lsAuto(P._ok ? pts > 0 : pts >= 16, moveDur() + 1100);
  const tok = busyToken;
  setTimeout(() => {
    if (!lesson || tok !== busyToken) return;
    moves = []; cur = 0; sel = null; lessonMarks = [];
    lessonMarks.push({ arrow: [mFrom(best), mTo(best)], cls: '' }, { at: mTo(best), cls: 'ok' });
    if (m !== best && !(P._ok && P._ok.has(m))) lessonMarks.push({ arrow: [mFrom(m), mTo(m)], cls: 'ng' }, { at: mTo(m), cls: 'ng' });
    if (P._ok) { if (P._ok.has(m)) lessonMarks = [{ arrow: [mFrom(m), mTo(m)], cls: '' }, { at: mTo(m), cls: 'ok' }]; update(false); return; }
    const sorted = P._sc.slice().sort((a, b) => b[1] - a[1]).slice(0, 4), seen = new Set();
    labelList = [];
    for (const [mm, v] of sorted) { if (seen.has(mTo(mm))) continue; seen.add(mTo(mm)); const L = valLabel(v); labelList.push({ at: mTo(mm), big: L.big, cls: L.cls + (mm === best ? ' best' : '') }); }
    if (!seen.has(mTo(m)) && val.has(m)) { const L = valLabel(val.get(m)); labelList.push({ at: mTo(m), big: L.big, cls: L.cls }); }
    update(false);
  }, moveDur() + 800);
}
$('#lsHint').onclick = () => {
  if (lesson && lesson.study) { if (lesson.i > 0) { lesson.i--; showStudy(false); } return; }
  if (lesson && lesson.ramp) { rampHint(); return; }
  if (lesson && lesson.drill) { loadLessonProblem(); return; }
  if (!lesson || lesson.answered) return;
  lesson.hinted = true;
  const s = curStep(), { pos } = posAt(cur), me = pos.side, op = me ^ 1;
  if (lesson.virt) { const P = lessonProblem(); lessonMarks = [{ at: mFrom(P._best), cls: 'ok' }]; $('#lsFb').innerHTML = t(s.id === 'mk' ? 'mk.hint' : 'op.hint'); renderFx(); return; }
  $('#lsFb').innerHTML = t('ls.' + s.id + '.hint');
  lessonMarks = [];
  if (s.id === 'capture') for (const q of hanging(pos, op)) lessonMarks.push({ at: q, cls: 'hang' });
  if (s.id === 'escape') for (const q of hanging(pos, me)) lessonMarks.push({ at: q, cls: 'hang' });
  if (s.id === 'mate1' || s.id === 'mate2') lessonMarks.push({ at: pos.ksq[op], cls: 'hang' });
  if (s.id === 'fork' || s.id === 'pin') { const P = lessonProblem(); lessonMarks.push({ at: mFrom(P._best), cls: 'ok' }); }
  if (s.id === 'b_special') { const P = lessonProblem(); lessonMarks.push({ at: mFrom(P._best), cls: 'ok' }); }
  if (s.id === 'promote') for (const q of new Set(pos.legal().map(mFrom))) if ((pos.b[q] & 7) === 1) lessonMarks.push({ at: q, cls: 'ok' });   // (2026-12-04 担当A4: every own pawn that can move — which one runs home)
  if (s.id === 'b_check' || s.id === 'b_mate' || s.id === 'b_draw') lessonMarks.push({ at: pos.ksq[op], cls: 'hang' });
  if (s.id === 'b_escape') { lessonMarks.push({ at: pos.ksq[me], cls: 'hang' }); for (let q = 0; q < 128; q++) { if (q & 0x88) { q += 7; continue; } const p = pos.b[q]; if (!p || (p >> 3) !== op) continue; const b2 = pos.b.slice(); for (let z = 0; z < 128; z++) if (!(z & 0x88) && z !== q && pos.b[z] && (pos.b[z] >> 3) === op && (pos.b[z] & 7) !== 6) pos.b[z] = 0; const a = pos.attacked(pos.ksq[me], op); pos.b.set(b2); if (a) lessonMarks.push({ at: q, cls: 'ng' }); } }
  renderFx();
};
$('#lsNext').onclick = () => {
  if (lesson && lesson.study) { if (lesson.i < lesson.g.study.steps.length) { lesson.i++; showStudy(true); } else startPractice(lesson.gi); return; }
  if (lesson && lesson.ramp) { if (!(rampItem().k === 'explain' || lesson.rok)) return; if (lesson.ri + 1 < lesson.ramp.length) { lesson.ri++; loadRamp(); } else rampDone(); return; }
  if (!lesson || !lesson.answered) return;
  const s = curStep(), total = s.kind === 'drill' ? s.stages.length : s.problems.length;
  if (lesson.i + 1 < total) { lesson.i++; loadLessonProblem(); return; }
  const n = lesson.results.reduce((a, b) => a + b, 0), pass = s.kind === 'drill' ? true : n >= 75;
  if (lesson.virt) {
    const mk = s.id === 'mk', full = total * 20, ok = mk ? n >= full * 0.75 : pass;
    if (!mk) { const op = opProg(), old = op[s.id] || { best: 0, pass: false }; op[s.id] = { best: Math.max(old.best, n), pass: old.pass || pass }; try { localStorage.setItem(OP_STORE, JSON.stringify(op)); } catch (e) {} }
    $('#ldTitle').textContent = mk ? t(ok ? 'mk.good' : 'mk.done') : t(pass ? 'op.pass' : n + 20 >= 75 ? 'ls.failed' : 'ls.failedFar');
    $('#ldSub').innerHTML = `<div class="ld-score ${ok ? 'ok' : 'ng'}">${t('u.pt', { n })}<small> / ${full}</small></div>` + lesson.results.map((x, k) => `${k + 1}: ${t('u.pt', { n: x })}`).join('　') + (ok || mk ? '' : `<br>${t('ls.needPass')}`);
    $('#btnLessonPlay').classList.add('hidden'); $('#btnLessonNextStep').classList.add('hidden');
    showLessonView('lessonDoneView'); showOverlay('#lessonOverlay');
    if (ok) confetti();
    return;
  }
  const pr = lsProgress(), old = pr[s.id] || { best: 0, clear: false };
  pr[s.id] = { best: Math.max(old.best, n), clear: old.clear || pass };
  try { localStorage.setItem(LS_STORE, JSON.stringify(pr)); } catch (e) {}
  $('#ldTitle').textContent = t(pass ? 'ls.passed' : n + 20 >= 75 ? 'ls.failed' : 'ls.failedFar');
  if (s.kind === 'drill') $('#ldSub').innerHTML = `<div class="ld-score ok">★ ${n}<small> / ${total * 3}</small></div>` + lesson.results.map((x, k) => `${k + 1}: ${'★'.repeat(x)}${'☆'.repeat(3 - x)}`).join('　') + `<br><small style="color:var(--dim)">${t('dr.more')}</small>`;
  else $('#ldSub').innerHTML = `<div class="ld-score ${pass ? 'ok' : 'ng'}">${t('u.pt', { n })}<small> / 100</small></div>` + lesson.results.map((x, k) => `${k + 1}: ${t('u.pt', { n: x })}`).join('　') + (pass ? '' : `<br>${t('ls.needPass')}`);
  const lastBasic = s.course === 'basics' && !(LESSONS.steps[lesson.step + 1] && LESSONS.steps[lesson.step + 1].course === 'basics');
  if (lastBasic && pass) $('#ldSub').innerHTML += `<p class="ls-grad">${t('course.graduate')}</p>`;
  $('#btnLessonPlay').classList.toggle('hidden', !(lastBasic && pass));
  $('#btnLessonNextStep').classList.toggle('hidden', lesson.step + 1 >= LESSONS.steps.length);
  showLessonView('lessonDoneView'); showOverlay('#lessonOverlay');
  if (pass) confetti();
};
$('#lsQuit').onclick = () => quitSpecial();
$('#lsList').onclick = () => { if (!lesson) return; if (lesson.study || lesson.virt) openOpenings(); else openLessons(); };
$('#btnLessonPlay').onclick = () => {
  hideOverlay('#lessonOverlay'); savedGame = null; exitSpecial();
  Object.assign(settings, { mode: 'ai', color: P1, level: 3, style: '' });
  newGame();
};
function drillMove(m) {
  const L = lesson; if (!L || L.answered) return;
  const before = drillStarsLeft().length;
  moves = moves.slice(0, cur); moves.push(m); cur = moves.length; L.used++;
  update(true);
  const left = drillStarsLeft();
  if (left.length < before) playTick();
  if (!left.length) {
    L.answered = true;
    const par = L.stage.par, k = L.used, st = k <= par ? 3 : k <= par + 2 ? 2 : 1;
    L.results[L.i] = st;
    setTimeout(() => playChime(true), 150);
    lsAuto(true, moveDur() + 1300);
    $('#lsFb').innerHTML = `<b class="ok">${t('dr.clear')}</b> <span class="dstars">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span><br>${t('dr.used', { n: k, p: par })}` + (st < 3 ? ` ${t('dr.tryPar')}` : '');
    renderLessonCard();
  } else $('#lsFb').innerHTML = t('dr.progress', { n: L.used, left: left.length });
}

// ====================================================================== openings: study a main line, then practice the moves strong players choose
let OPEN = null, openChoiceIdx = -1;
const openReady = fetch('openings.json?v=20261126o2').then(r => r.json()).then(d => (OPEN = d)).catch(() => null)
  .then(() => { if (!OPEN) document.querySelectorAll('.ls-tabs button[data-v=open]').forEach(b => b.remove()); });
const OP_STORE = STORE + '-open';
function opProg() { try { return JSON.parse(localStorage.getItem(OP_STORE) || '{}'); } catch (e) { return {}; } }
const LL = o => o ? (o[LANG] !== undefined ? o[LANG] : o.en !== undefined ? o.en : o.ja) : '';
async function openOpenings() {
  await openReady; selTab('open');
  if (!OPEN) { toast(t('ls.fail')); return; }
  $('#lsListTitle').textContent = t('op.title'); $('#lsListDesc').textContent = t('op.desc');
  const pr = opProg(), cats = [];
  OPEN.sets.forEach((g, i) => {
    const r = pr[g.id], pre = g.prefix.split(' '), first = pre[0], last = pre[pre.length - 1];
    const key = first === 'e2e4' ? 'e4' : first === 'd2d4' ? 'd4' : 'other';
    let c = cats.find(x => x.key === key);
    if (!c) cats.push(c = { key, icon: LX_ICON[key], tab: t('lx.tab.' + key), name: t('op.grp.' + key), desc: t('lx.grp.' + key + '.d'), items: [] });
    const board = miniBoard(lineAfter(pre), { arrows: [[last.slice(0, 2), last.slice(2, 4)]] });
    const badge = `<span class="lx-side ${g.side}"><i></i>${t(g.side === 'w' ? 'op.forWhite' : 'op.forBlack')}</span>`;
    const st = r ? (r.pass ? { text: '✓ ' + t('u.pt', { n: r.best }), cls: 'ok' } : { text: t('u.pt', { n: r.best }) }) : { text: t('ls.notyet'), cls: 'new' };
    c.items.push({ done: !!(r && r.pass), html: lxCard({ attr: `data-o="${i}"`, board, no: `<bdi>${LL(g.label)}</bdi>`, badge, st, title: LL(g.title), sub: LL(g.short), desc: lxPlain((LL(g.intro) || []).join(' ')), p: r ? r.best / 100 : 0, done: !!(r && r.pass) }) });
  });
  const order = ['e4', 'd4', 'other']; cats.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  lxRender('open', cats, `<p class="lx-credit">${LL(OPEN.credit)}</p>`);
  showLessonView('lessonListView'); showOverlay('#lessonOverlay');
}
function lineAfter(uciList) { const pos = E.Pos.fromFEN(E.START); const pcs = {}; for (const u of uciList) pos.make(pos.fromUci(u)); for (let q = 0; q < 128; q++) { if (q & 0x88) { q += 7; continue; } const p = pos.b[q]; if (p) pcs[E.sqName(q)] = ' PNBRQK'[p & 7][p & 8 ? 'toLowerCase' : 'toUpperCase'](); } return pcs; }
function openOpeningChoice(i) {
  openChoiceIdx = i; const g = OPEN.sets[i], pre = g.prefix.split(' ');
  $('#liStep').textContent = t('op.title') + ' · ' + t(g.side === 'w' ? 'op.forWhite' : 'op.forBlack');
  $('#liTitle').textContent = LL(g.title);
  const last = pre[pre.length - 1];
  // the common opening page (shared/luxintro.js, 2026-11-11): the board, the lead, the two ways in, then plans · history · players · trivia
  if (window.LuxIntro) {
    const fig = `<div class="mini">${miniBoard(lineAfter(pre), { arrows: [[last.slice(0, 2), last.slice(2, 4)]], hl: [], dots: [] })}</div>`;
    LuxIntro.load('lux.json?v=1').then(X => {
      if (openChoiceIdx !== i) return;
      const U = LL((X.ui) || {}) || {}, x = (X.openings || {})[g.id] || {}, H = k => LuxIntro.head(k, LANG);
      LuxIntro.opening({ step: $('#liStep').textContent, title: LL(g.title), fig, cap: U.figO, lead: LL(g.intro),
        choices: [{ ic: '📖', b: t('op.study'), small: t('op.studyDesc', { n: g.study.steps.length }), attrs: 'data-study="1"' }, { ic: '✎', b: t('op.practice'), small: t('op.practiceDesc'), attrs: 'data-practice="1"' }],
        secs: [LL(x.hist) && { h: H('hist'), html: [LL(x.hist), LL(x.trivia)].filter(Boolean) }, LL(x.who) && { h: H('who'), html: LL(x.who) }].filter(Boolean) });   // (shogi's two sections: history with the trivia, the players)
    });
    $('#btnLessonStart').classList.add('hidden');
    showLessonView('lessonIntroView'); showOverlay('#lessonOverlay'); return;
  }
  $('#liBody').innerHTML = `<div class="mini">${miniBoard(lineAfter(pre), { arrows: [[last.slice(0, 2), last.slice(2, 4)]], hl: [], dots: [] })}</div>` + LL(g.intro).map(x => `<p>${x}</p>`).join('') +
    `<div class="op-choice"><button class="lesson-item" data-study="1"><span class="no">📖</span><span class="tx"><b>${t('op.study')}</b><small>${t('op.studyDesc', { n: g.study.steps.length })}</small></span></button>` +
    `<button class="lesson-item" data-practice="1"><span class="no">✎</span><span class="tx"><b>${t('op.practice')}</b><small>${t('op.practiceDesc')}</small></span></button></div>`;
  $('#btnLessonStart').classList.add('hidden');
  showLessonView('lessonIntroView'); showOverlay('#lessonOverlay');
}
$('#liBody').addEventListener('click', e => {
  const b = e.target.closest('.lesson-item'); if (!b || openChoiceIdx < 0) return;
  hideOverlay('#lessonOverlay');
  if (b.dataset.study) startStudy(openChoiceIdx); else startPractice(openChoiceIdx);
});
function startStudy(gi) {
  const g = OPEN.sets[gi];
  stashGame(); puzzle = null; document.body.classList.remove('in-puzzle');
  lesson = { study: true, gi, g, i: 0, results: [], answered: true, me: g.side === 'b' ? P2 : P1 };
  document.body.classList.add('in-lesson');
  enterSpecial(null);
  const pos = E.Pos.fromFEN(E.START); lesson.line = g.study.steps.map(st => { const m = pos.fromUci(st[0]); pos.make(m); return m; });
  showStudy(false);
}
function showStudy(anim) {
  const L = lesson, g = L.g, st = g.study, i = L.i, N = st.steps.length;
  moves = L.line.slice(0, i); cur = i; lessonMarks = []; labelList = null; hintList = null;
  update(anim);
  $('#lsStep').textContent = `${t('op.study')} · ${i}/${N}`;
  $('#lsTitle').textContent = LL(g.title);
  $('#lsDots').innerHTML = `<span class="study-bar"><span style="width:${Math.round(i * 100 / N)}%"></span></span>`;
  let pr, fb = '';
  if (i === 0) { pr = t('op.studyStart'); fb = LL(g.intro).join('<br>'); }
  else {
    const [, pct, win] = st.steps[i - 1], no = Math.floor((i - 1) / 2) + 1, dots = (i - 1) % 2 ? '…' : '.';
    pr = `<b style="font-size:16px"><bdi>${no}${dots} ${sanOf(i - 1)}</bdi></b> <span class="op-meta">${t('op.pct', { p: pct, w: win })}</span>`;
    const note = st.notes && st.notes[i - 1]; fb = note ? LL(note) : '';
  }
  if (i === N) fb += (fb ? '<br>' : '') + `<b style="color:var(--brass)">${t('op.studyEnd')}</b>`;
  fb += `<br><button class="op-play" id="lsPlayHere">${t('op.playHere')}</button>`;
  $('#lsPrompt').innerHTML = `<div class="ls-goal"><span>${pr}</span></div>`; $('#lsFb').innerHTML = fb;
  // keep the card from shrinking while stepping through the line (a shorter note would pull the page up on phones)
  { const c = $('#lessonCard'); lesson.cardMin = Math.max(lesson.cardMin || 0, c.offsetHeight); c.style.minHeight = lesson.cardMin + 'px'; }
  $('#lsHint').textContent = t('op.prev'); $('#lsHint').disabled = i === 0;
  $('#lsNext').textContent = i === N ? t('op.toPractice') : t('op.next'); $('#lsNext').disabled = false;
  stSync();
}
// ---- opening study: compact step bar (phones) + autoplay (about one move every 1.2 s; any tap / key stops it)
var stTimer = 0;
function stStop() { if (stTimer) { clearInterval(stTimer); stTimer = 0; } stSync(); }
function stTo(to) {
  const N = lesson.g.study.steps.length;
  if (to < 0 || to > N || to === lesson.i) return;
  const one = to === lesson.i + 1; lesson.i = to; showStudy(one);
}
function stGo(what) {
  if (!lesson || !lesson.study) return;
  const N = lesson.g.study.steps.length;
  if (what === 'auto') {
    if (stTimer) { stStop(); return; }
    if (lesson.i >= N) { lesson.i = 0; showStudy(false); }
    const L0 = lesson;
    stTimer = setInterval(() => { if (lesson !== L0 || !lesson.study || lesson.i >= N) { stStop(); return; } stTo(lesson.i + 1); if (lesson.i >= N) stStop(); }, 1200);
    stSync(); return;
  }
  if (stTimer) stStop();
  stTo(what === 'first' ? 0 : what === 'last' ? N : what === 'prev' ? lesson.i - 1 : lesson.i + 1);
}
function stSync() {
  const on = !!(lesson && lesson.study), nav = document.getElementById('stNav'), au = document.getElementById('lsAuto');
  if (!nav || !au) return;
  document.body.classList.toggle('in-study', on);
  au.classList.toggle('hidden', !on);
  if (!on) { document.body.classList.remove('st-end'); const lc = document.getElementById('lessonCard'); if (lc) lc.style.minHeight = ''; if (stTimer) { clearInterval(stTimer); stTimer = 0; } return; }
  const N = lesson.g.study.steps.length, i = lesson.i, q = k => nav.querySelector('[data-sn="' + k + '"]');
  document.body.classList.toggle('st-end', i >= N);
  document.getElementById('stPos').textContent = i + ' / ' + N;
  q('first').disabled = q('prev').disabled = i === 0;
  q('next').disabled = q('last').disabled = i >= N;
  for (const b of [q('auto'), au]) { b.classList.toggle('on', !!stTimer); b.title = t('op.auto'); b.setAttribute('aria-label', t('op.auto')); }
  for (const k of ['first', 'prev', 'next', 'last']) q(k).title = t('nav.' + k);
}
$('#stNav').addEventListener('click', e => { const b = e.target.closest('button[data-sn]'); if (b) stGo(b.dataset.sn); });
$('#lsAuto').onclick = () => stGo('auto');
document.addEventListener('click', e => { if (stTimer && !e.target.closest('[data-sn="auto"],#lsAuto')) stStop(); }, true);

$('#lsFb').addEventListener('click', e => {
  if (!e.target.closest('#lsPlayHere') || !lesson || !lesson.study) return;
  const mv = lesson.line.slice(0, lesson.i), side = mv.length % 2 === 0 ? P1 : P2;
  savedGame = null; exitSpecial();
  busyToken++; cancelWorker('ai'); cancelWorker('ana');
  Object.assign(settings, { mode: 'ai' }); humanColor = side;
  moves = mv; cur = mv.length; evals = []; reviewing = false; gameOverShown = false;
  orient(); drawSquares(); shownKey = ''; syncPieces(new Int8Array(128)); update(false); save(); afterPosition();
  toast(t('op.playing'));
});
function startPractice(gi) {
  const g = OPEN.sets[gi], shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // (2026-11-24 第2期・担当B) the verified problems (openings.json drill, chess/tools/op_curate.js) in their easy → hard order
  const pool = g.drill ? shuffle(g.drill.slice()).slice(0, 5).sort((a, b) => g.drill.indexOf(a) - g.drill.indexOf(b)).map(i => g.problems[i]) : shuffle(g.problems);
  hideOverlay('#lessonOverlay');
  stashGame(); puzzle = null; document.body.classList.remove('in-puzzle');
  lesson = { step: 0, gi, virt: { id: g.id, title: g.title, problems: pool.slice(0, 5) }, i: 0, results: [], answered: false, hinted: false, me: P1 };
  document.body.classList.add('in-lesson');
  loadLessonProblem();
}
function openingAnswer(P, m, pos) {
  const pts = problemPoints(P, m); lesson.results[lesson.i] = pts; renderLessonCard();
  const tot = P.cand.reduce((a, c) => a + c[1], 0), pc = c => Math.round(c * 100 / tot);
  const ms = pos.san(m), top = P.cand.slice(0, 3).map(([u, c]) => `<bdi>${pos.san(pos.fromUci(u))}</bdi> ${pc(c)}%`).join(' · ');
  const c = P._freq.get(m) || 0, lbl = pts === 20 ? 'fb.perfect' : pts >= 16 ? 'fb.good' : 'fb.bad';   // (追3: 「惜しい」 only for a move worth 16 points or more)
  $('#lsFb').innerHTML = `<span class="pts ${pts >= 16 ? 'ok' : pts >= 10 ? 'mid' : 'ng'}">+${t('u.pt', { n: pts })}</span> <b class="${c ? 'ok' : 'ng'}">${t(lbl)}</b> ` + (c ? t('op.yourPct', { m: ms, p: pc(c) }) : t('op.rare', { m: ms })) + `<br><small style="color:var(--dim)">${t('op.top')}: ${top}</small>`;
  playChime(pts >= 10); playMove2(m);
  lsAuto(pts >= 16, moveDur() + 1100);   // (追3: only a right move goes on by itself)
  const tok = busyToken;
  setTimeout(() => {
    if (!lesson || tok !== busyToken) return;
    moves = []; cur = 0; sel = null; lessonMarks = [];
    labelList = [];
    P.cand.slice(0, 3).forEach(([u, cc], k) => { const mm = pos.fromUci(u); lessonMarks.push({ arrow: [mFrom(mm), mTo(mm)], cls: k ? 'a' + Math.min(3, k + 1) : '' }); labelList.push({ at: mTo(mm), big: pc(cc) + '%', cls: k ? '' : 'best' }); });
    if (!c) lessonMarks.push({ arrow: [mFrom(m), mTo(m)], cls: 'ng' });
    update(false);
  }, moveDur() + 800);
}

// ---- the opening practice in the shogi style (shared/seqprac.js, 2026-11-10): 3 moves in a row from the problem position against
// the book / the engine, each rated in the coach box, then the correct opening line (振り返り). The book: every position of
// openings.json (the practice positions of all the openings, with the moves strong players chose there)
let opBookM = null;
const fenKey = f => f.split(' ').slice(0, 4).join(' ');
function opBook() {
  if (opBookM) return opBookM; opBookM = new Map();
  for (const g of (OPEN && OPEN.sets) || []) for (const P of g.problems || []) { const k = fenKey(P.fen), e = opBookM.get(k); if (!e || (P.n || 0) > e.n) opBookM.set(k, { n: P.n || 0, cand: P.cand }); }
  return opBookM;
}
function seqStart(P) {
  const g = lesson.virt && OPEN.sets.find(x => x.id === lesson.virt.id), model = new Map();
  if (g && g.study) { const z = E.Pos.fromFEN(E.START); for (const [u] of g.study.steps) { model.set(fenKey(z.fen()), u); const m = z.fromUci(u); if (!m) break; z.make(m); } }
  const at = line => { const pos = E.Pos.fromFEN(P.fen), ms = []; for (const u of line) { const m = pos.fromUci(u); if (!m) break; ms.push(m); pos.make(m); } return { pos, ms }; };
  const L0 = lesson, Pz = P;
  SeqPrac.start({
    lang: () => LANG,
    book: line => { if (!line.length) return P.cand.map(([u, c]) => ({ u, c })); const e = opBook().get(fenKey(at(line).pos.fen())); return e ? e.cand.map(([u, c]) => ({ u, c })) : null; },
    analyze: async line => { const { pos, ms } = at(line), r = await request('ana', { type: 'analyze', moves: ms, time: 1500 }); return ((r && r.list) || []).map(e => ({ u: pos.uci(e.m), wr: (sOfV(e.v) + 1) / 2 })).sort((a, b) => b.wr - a.wr); },
    think: async line => { const { pos, ms } = at(line), r = await request('ai', { type: 'think', moves: ms, level: 16 }); return r && r.move ? pos.uci(r.move) : null; },
    name: (line, u) => { const { pos } = at(line), m = pos.fromUci(u); if (!m) return u; const f = pos.fen().split(' '); return (f[1] === 'w' ? f[5] + '.' : f[5] + '…') + pos.san(m); },
    over: line => { const { pos, ms } = at(line); return ms.length < line.length || !pos.legal().length; },
    show: (line, anim) => { if (lesson !== L0) return; moves = at(line).ms; cur = moves.length; sel = null; lessonMarks = []; labelList = null; update(anim); },
    mark: u => { const { pos } = at(SeqPrac.state().line), m = pos.fromUci(u); if (!m) return; lessonMarks = [{ at: mFrom(m), cls: 'ok' }]; renderFx(); },
    model: line => model.get(fenKey(at(line).pos.fen())) || null,
    changed: () => { if (lesson !== L0 || lessonProblem() !== Pz) return; renderLessonCard(); $('#lsFb').innerHTML = SeqPrac.status(); },
    done: total => { if (lesson !== L0) return; lesson.results[lesson.i] = total; lesson.answered = true; renderLessonCard(); playChime(total >= 16); },
  });
}

// ====================================================================== puzzles: mate in N
let PUZZLES = null;
const puzzlesReady = fetch('puzzles.json?v=20261021f').then(r => r.json()).then(d => (PUZZLES = d)).catch(() => null);
let pzLevel = 0;
// progress: { "level-index": stars 0..3 } (old saves stored true = solved, read as ★3)
const pzKey = (i, j) => `${i}-${j}`;
const starVal = x => x === true ? 3 : (+x || 0);
// puzzles replaced on 2026-10-21 (fun refresh, tools/refresh_fun.js): PUZZLES.old["L-j"] keeps the previous puzzle of the slot.
// A player who already has a record for the slot (stars under "L-j") keeps the old puzzle; records of the new one go to "L-j~2".
// The daily puzzle keeps the old one for dates up to PUZZLES.cut.
function pzSlot(i, j, pr, date) {
  const k = pzKey(i, j), o = PUZZLES.old && PUZZLES.old[k];
  if (!o) return { P: PUZZLES.levels[i].puzzles[j], rk: k };
  pr = pr || pzProgress();
  return pr[k] != null || (date && date <= PUZZLES.cut) ? { P: o, rk: k } : { P: PUZZLES.levels[i].puzzles[j], rk: k + '~2' };
}
function pzRecs(i, pr) { pr = pr || pzProgress(); return PUZZLES.levels[i].puzzles.map((_, j) => starVal(pr[pzSlot(i, j, pr).rk])); }
// card colour from difficulty: mate length (1..4) or the tactics rating band
function themeTier(L) { if (L.kind === 'line') { const m = (L.band[0] + L.band[1]) / 2; return Math.max(0, Math.min(5, Math.floor((m - 700) / 300))); } return Math.max(0, Math.min(5, Math.round(((L.n || 1) - 1) * 1.4))); }
function showPzView(v) { ['pzListView', 'pzGridView'].forEach(id => $('#' + id).classList.toggle('hidden', id !== v)); }
// collection home (the layout of 詰めオセロ, PZBook.home): hero → daily → tabs 詰めチェス / 戦術問題 → theme cards with the position
const PZ_LAST = STORE + '-pz-last';
const pzKind = i => PUZZLES.levels[i].kind === 'line' ? 'tac' : 'mate';
const pzShowJ = i => { const r = pzRecs(i), j = PZBook.nextIndex(r); return j >= 0 ? j : r.length - 1; };
const pzBadge = i => `<b class="gl">${pzNo(i)}</b>`;
function pzThumbOf(i, j, date) { const P = PUZZLES.levels[i].puzzles[j] && pzSlot(i, j, null, date).P; if (!P) return { board: '', tm: '' }; const th = pzThumb(P); return { board: th.svg, tm: th.black ? 'b' : 'w' }; }
async function openPuzzles() {
  await puzzlesReady; selTab('puzzle');
  if (!PUZZLES) { toast(t('ls.fail')); return; }
  const pr = pzProgress(), dl = dailyPick(), di = dailyInfo(); PZBook.setLang(LANG);
  const Ls = PUZZLES.levels, idx = Ls.map((_, i) => i), cats = ['mate', 'tac'].filter(k => idx.some(i => pzKind(i) === k));
  let cur = lxTab('pzcat'); if (!cats.includes(cur)) cur = cats[0];
  const cont = PZBook.resume(idx.map(i => ({ key: i, recs: pzRecs(i, pr), cat: pzKind(i) })), PZ_LAST);
  const box = $('#pzLevels'); box.className = 'pz-home';
  box.innerHTML = PZBook.home({
    title: t('pz.title'), lead: t('pz.desc'), all: idx.map(i => pzRecs(i, pr)),
    cont: cont && { key: cont.key + ':' + cont.j, no: cont.j + 1, name: pzName(cont.key) },
    daily: dl ? [{ key: '1', board: pzThumbOf(dl.L, dl.j, dl.date).board, title: '★ ' + t('daily.title'), date: dl.date.slice(5).replace('-', '/'), done: di.today, go: t('daily.go'),
      sub: `${pzName(dl.L)} · ${Ls[dl.L].kind === 'line' ? pzSub(dl.L) : t('pz.winIn', { n: Ls[dl.L].n })} · 🔥 ${t('daily.streak', { n: di.streak })}${di.best > 1 ? ' · ' + t('daily.best', { n: di.best }) : ''}` }] : [],
    cats: cats.map(k => { const r = idx.filter(i => pzKind(i) === k).map(i => pzRecs(i, pr)).flat(); return { key: k, icon: PZBook.icon(k === 'mate' ? 'crown' : 'bolt'), name: t(k === 'mate' ? 'pz.mateHead' : 'pz.tacHead'), done: r.filter(x => x > 0).length, total: r.length }; }),
    cur, catDesc: t(cur === 'mate' ? 'pz.mateHeadSub' : 'pz.tacHeadSub'),
    cards: idx.filter(i => pzKind(i) === cur).map(i => Object.assign({ key: i, badge: pzBadge(i), name: pzName(i), desc: pzSub(i), recs: pzRecs(i, pr), tier: themeTier(Ls[i]) }, pzThumbOf(i, pzShowJ(i)))),
    foot: cur === 'tac' ? `<p class="pz-credit">${t('pz.credit')}</p>` : '',
  });
  PZBook.bindHome(box, {
    cat: k => { lxTab('pzcat', k); openPuzzles(); },
    cont: v => { const [i, j] = v.split(':').map(Number); startPuzzle(i, j); },
    daily: () => { const d = dailyPick(); if (d) startPuzzle(d.L, d.j, d.date); },
    card: v => openPzGrid(+v),
  });
  showPzView('pzListView'); showOverlay('#puzzleOverlay');
}
function pzNo(i) { const L = PUZZLES.levels[i]; let k = 0; for (let q = 0; q <= i; q++) if ((PUZZLES.levels[q].kind || 'mate') === (L.kind || 'mate')) k++; return k; }
function pzName(i) { const L = PUZZLES.levels[i]; return L.kind === 'line' ? t('pz.tlevel' + pzNo(i)) : t('pz.level' + (i + 1)); }
function pzSub(i) { const L = PUZZLES.levels[i]; return L.kind === 'line' ? t('pz.tsub', { a: L.band[0], b: L.band[1] }) : t('pz.levelSub', { n: L.n }); }
function openPzGrid(i, cur) {
  pzLevel = i; const L = PUZZLES.levels[i]; PZBook.setLang(LANG);
  $('#pzLevelHead').innerHTML = PZBook.ghead({ badge: pzBadge(i), name: pzName(i), desc: pzSub(i), chips: [t(L.kind === 'line' ? 'pz.tacHead' : 'pz.mateHead'), PZBook.t('count', { n: L.puzzles.length })], tier: themeTier(L) });
  const g = $('#pzGrid'); g.innerHTML = PZBook.grid({ recs: pzRecs(i), cur });
  // each tile shows the position to solve (a small board, seen from the solver's side) under its number and stars
  const pr = pzProgress();
  g.querySelectorAll('.pb-tile[data-j]').forEach(el => { const P = L.puzzles[+el.dataset.j] && pzSlot(i, +el.dataset.j, pr).P; if (!P) return; const th = pzThumb(P); el.insertAdjacentHTML('afterbegin', `<span class="th">${th.svg}</span>`); el.classList.toggle('wt', !th.black); el.classList.add('hasth'); });
  showPzView('pzGridView'); showOverlay('#puzzleOverlay');
  const c = g.querySelector('.pb-tile.cur') || g.querySelector('.pb-tile.next'); if (c && c.offsetTop > g.parentNode.clientHeight * 0.6) c.scrollIntoView({ block: 'center' });
}
// puzzle thumbnail: the position you face (tactics: after the opponent's first move, shown with an arrow), rotated when Black is to move
function pzThumb(P) {
  let pcs = fenPieces(P.fen), black = P.fen.split(' ')[1] === 'b', arrows = [];
  if (P.line) { try { const u = P.line[0]; pcs = lineAfterFen(P.fen, [u]); arrows = [[u.slice(0, 2), u.slice(2, 4)]]; black = !black; } catch (e) { } }
  if (black) { const R = n => 'abcdefgh'[7 - (n.charCodeAt(0) - 97)] + (9 - +n[1]), q = {}; for (const n in pcs) q[R(n)] = pcs[n]; pcs = q; arrows = arrows.map(a => a.map(R)); }
  return { svg: lxBoard(miniBoard(pcs, { arrows })), black };
}
function lineAfterFen(fen, ucis) { const pos = E.Pos.fromFEN(fen); const pcs = {}; for (const u of ucis) pos.make(pos.fromUci(u)); for (let q = 0; q < 128; q++) { if (q & 0x88) { q += 7; continue; } const p = pos.b[q]; if (p) pcs[E.sqName(q)] = ' PNBRQK'[p & 7][p & 8 ? 'toLowerCase' : 'toUpperCase'](); } return pcs; }
$('#pzGrid').onclick = e => {
  const b = e.target.closest('button[data-j]'); if (!b) return;
  if (b.getAttribute('aria-disabled')) { toast(PZBook.t('locked')); return; }
  startPuzzle(pzLevel, +b.dataset.j);
};
$('#pzBack').onclick = () => openPuzzles();
$('#pzClose').onclick = () => hideOverlay('#puzzleOverlay');
function startPuzzle(L, j, daily) {
  hideOverlay('#puzzleOverlay');
  stashGame(); lesson = null; document.body.classList.remove('in-lesson');
  const { P, rk } = pzSlot(L, j, null, daily);
  if (!daily) PZBook.lastSet(PZ_LAST, L);
  if (P.line) {
    // tactics: the opponent's last move is shown first, then you play the solution line
    const me = P.fen.split(' ')[1] === 'b' ? P1 : P2;
    puzzle = { L, j, P, rk, me, n: P.line.length >> 1, line: true, k: 1, state: 'play', busy: true, used: 0, daily: daily || null, hinted: false, failed: false, answered: false };
    document.body.classList.add('in-puzzle');
    enterSpecial(P.fen);
    update(false); renderPuzzleCard(); pzStatus(t('pz.tStart'));
    const Pz = puzzle;
    setTimeout(() => { if (puzzle !== Pz) return; playMove2(posAt(0).pos.fromUci(P.line[0])); setTimeout(() => { if (puzzle !== Pz) return; Pz.busy = false; renderPuzzleCard(); boardEl.classList.toggle('can', canHumanPlay()); pzPrefetch(Pz); }, moveDur()); }, 450);
    return;
  }
  puzzle = { L, j, P, rk, me: P.fen.split(' ')[1] === 'b' ? P2 : P1, n: PUZZLES.levels[L].n, state: 'play', busy: false, used: 0, daily: daily || null, hinted: false, failed: false, answered: false };
  document.body.classList.add('in-puzzle');
  enterSpecial(P.fen);
  update(false); renderPuzzleCard(); pzStatus(t('pz.start'));
}
const THEMES = ['mateIn1', 'mateIn2', 'mateIn3', 'fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'sacrifice', 'deflection', 'attraction', 'hangingPiece', 'trappedPiece', 'backRankMate', 'smotheredMate', 'promotion', 'xRayAttack', 'intermezzo', 'quietMove', 'clearance', 'interference', 'capturingDefender', 'zugzwang', 'exposedKing', 'defensiveMove', 'endgame'];
function themeText(P) { return (P.th || []).filter(x => THEMES.includes(x)).map(x => t('th.' + x)).join(' · '); }
// ---------------------------------------------------------------- puzzles v2 (common spec): keep playing up to the puzzle's move count
// Mate in N (N >= 2): a move that does not force mate is not failed at once — the defender answers with the engine's best
//   defence and you may play on until the N moves are used ("N moves left" in the status). Mating earlier (or with another
//   line inside the count) is a solution. Obvious mistakes are flagged at once (blunder + failed):
//     - after the move the opponent can mate in one,
//     - the move stalemates (a draw),
//     - after the move the attacker no longer has the material to mate at all (lone king, king + one minor piece).
// Tactics (best line, 2+ own moves): a move other than the main line may continue only while it keeps the advantage the
//   puzzle aims at (engine values, from the mover's side; best = value of the best move before the move, mine = value after it):
//     keep  : best is a mate and mine is still a mate or >= +6.00, otherwise mine >= +2.00 and mine >= best - max(1.50, 40% of best)
//             -> the opponent answers with the engine's best reply; finishing the count while still keeping it solves the
//                puzzle as ★★ (not the main line), mating on the way solves it too.
//     lost  : below that -> failed (the answer is shown).
//     blunder: the opponent can now force mate, or mine <= -1.50 and at least 4.00 below best (material given away for
//             nothing) -> "clear mistake" + failed.
// Puzzles with a single own move (mate in 1, one-move tactics) are judged at once as before.
const pzAnswerSan = Pz => { const p0 = posAt(0).pos, u = Pz.line ? Pz.P.line[1] : Pz.P.answer; if (Pz.line) { const q = E.replay(startFen, [p0.fromUci(Pz.P.line[0])]).pos; return q.san(q.fromUci(u)); } return p0.san(p0.fromUci(u)); };
// a failed puzzle never shows the answer by itself (2026-11-10): only the 「答え」 button plays it — the message points there
const PZ_SEE = { ja: '「答え」で正解手順を見られます。', en: 'Tap “Answer” to see the solution.', zh: '点“答案”可查看正解手顺。', 'zh-TW': '點「答案」可查看正解。', ko: '「정답」을 누르면 정답 수순을 볼 수 있어요.',
  es: 'Pulsa «Solución» para ver la respuesta.', fr: 'Touchez « Solution » pour voir la réponse.', pt: 'Toque em “Solução” para ver a resposta.', de: 'Tippe auf „Lösung“, um sie zu sehen.',
  hi: 'हल देखने के लिए “उत्तर” दबाएँ।', ar: 'اضغط «الحل» لرؤية الإجابة.', ru: 'Нажмите «Ответ», чтобы увидеть решение.', id: 'Ketuk “Jawaban” untuk melihat solusinya.', tr: 'Çözümü görmek için “Çözüm”e dokunun.' };
function pzAnswerWas(Pz) { return ' ' + (PZ_SEE[LANG] || PZ_SEE.en); }
function pzRewindFail(Pz, m, best, html) {   // take the last move back, show it in red (the right move is not shown: 「答え」 plays it)
  moves = moves.slice(0, cur - 1); cur = moves.length; Pz.used--; Pz.busy = false; Pz.state = 'fail'; Pz.failed = true;
  lessonMarks = [];
  lessonMarks.push({ arrow: [mFrom(m), mTo(m)], cls: 'ng' });
  update(false); playChime(false); pzStatus(html); renderPuzzleCard();
}
function pzOutOfMoves(Pz) {
  Pz.state = 'fail'; Pz.failed = true; Pz.busy = false; playChime(false);
  pzStatus(`<b class="ng">${t('pz.fail')}</b> ${PZBook.t('outOfMoves', { n: Pz.n })}${pzAnswerWas(Pz)}`); renderPuzzleCard();
}
const pzAna = () => request('ana', { type: 'analyze', moves: moves.slice(0, cur), time: 900 });
function pzPrefetch(Pz) { if (Pz.line && Pz.n > 1 && Pz.state === 'play') Pz.pre = pzAna(); }
const topOf = r => { let b = null; for (const e of (r && r.list) || []) if (!b || e.v > b.v) b = e; return b; };
async function linePuzzleMove(m) {
  const Pz = puzzle, P = Pz.P, { pos } = posAt(cur), exp = Pz.off ? 0 : pos.fromUci(P.line[Pz.k]), ms = pos.san(m), es = exp ? pos.san(exp) : '';
  const pre = Pz.pre; Pz.pre = null;
  Pz.busy = true; lessonMarks = [];
  playMove2(m); Pz.used++;
  const st = statusAt(cur), last = Pz.used >= Pz.n;
  renderPuzzleCard();
  if (st.over && st.winner === Pz.me) { setTimeout(() => puzzleSolved(), moveDur() + 300); return; }
  if (m !== exp && Pz.n === 1) {   // one-move puzzle: judged at once
    await sleep(moveDur() + 400); if (puzzle !== Pz) return;
    pzRewindFail(Pz, m, exp, `<b class="ng">${t('pz.fail')}</b> ${PZBook.t('outOfMoves', { n: Pz.n })}${pzAnswerWas(Pz)}`); return;
  }
  if (m !== exp) {
    // off the main line: judge with the engine
    const tok = busyToken; pzStatus(t('pz.checking'));
    const before = (pre && await pre) || null;
    if (puzzle !== Pz || tok !== busyToken) return;
    let bestV = topOf(before) ? topOf(before).v : null;
    if (bestV === null) { const b2 = await request('ana', { type: 'analyze', moves: moves.slice(0, cur - 1), time: 900 }); if (puzzle !== Pz) return; bestV = topOf(b2) ? topOf(b2).v : 300; }
    const after = st.over ? null : await pzAna();
    if (puzzle !== Pz || tok !== busyToken) return;
    const opp = topOf(after), mine = st.over ? 0 : opp ? -opp.v : 0;
    let verdict;
    if (opp && opp.v > MATET) verdict = 'mated';
    else if (mine <= -150 && mine <= bestV - 400) verdict = 'loses';
    else if (bestV > MATET) verdict = mine > MATET || mine >= 600 ? 'keep' : 'lost';
    else verdict = mine >= 200 && mine >= bestV - Math.max(150, bestV * 0.4) ? 'keep' : 'lost';
    if (verdict === 'mated' || verdict === 'loses') {
      await sleep(250); if (puzzle !== Pz) return;
      pzRewindFail(Pz, m, exp, `<b class="ng">${PZBook.t('blunder')}</b> ${t(verdict === 'mated' ? 'pz2.tMated' : 'pz2.tLoses', { m: ms })}${pzAnswerWas(Pz)}`); return;
    }
    if (verdict === 'lost') {
      await sleep(250); if (puzzle !== Pz) return;
      if (exp) pzRewindFail(Pz, m, exp, `<b class="ng">${t('pz.fail')}</b>${pzAnswerWas(Pz)}`);
      else pzRewindFail(Pz, m, 0, `<b class="ng">${t('pz.fail')}</b>${pzAnswerWas(Pz)}`);
      return;
    }
    // keeps the advantage: play on with the engine's replies
    Pz.off = true; Pz.failed = true;
    if (last) { setTimeout(() => puzzleSolved(), moveDur() + 200); return; }
    pzStatus(t('pz2.tCont', { m: ms }));
    await sleep(moveDur() + 350); if (puzzle !== Pz) return;
    if (!opp) { puzzleSolved(); return; }
    playMove2(opp.m);
    await sleep(moveDur()); if (puzzle !== Pz) return;
    if (statusAt(cur).over) { pzOutOfMoves(Pz); return; }
    Pz.busy = false; renderPuzzleCard(); boardEl.classList.toggle('can', canHumanPlay());
    pzStatus(PZBook.t('movesLeft', { n: Pz.n - Pz.used })); pzPrefetch(Pz);
    return;
  }
  if (last) { setTimeout(() => puzzleSolved(), moveDur() + 300); return; }
  pzStatus(t('pz.tGood'));
  await sleep(moveDur() + 350); if (puzzle !== Pz) return;
  playMove2(posAt(cur).pos.fromUci(P.line[Pz.k + 1])); Pz.k += 2;
  await sleep(moveDur()); if (puzzle !== Pz) return;
  Pz.busy = false; renderPuzzleCard(); boardEl.classList.toggle('can', canHumanPlay());
  pzStatus(t('pz.tYourMove', { n: Pz.n - Pz.used })); pzPrefetch(Pz);
}
function renderPuzzleCard() {
  const Pz = puzzle, L = PUZZLES.levels[Pz.L]; PZBook.setLang(LANG);
  $('#pzStep').textContent = Pz.daily ? `★ ${t('daily.title')} · ${Pz.daily.slice(5).replace('-', '/')}` : `${pzName(Pz.L)} · ${PZBook.t('stage', { n: Math.floor(Pz.j / PZBook.STAGE) + 1 })} · No.${Pz.j + 1}`;
  $('#pzTitle').textContent = Pz.line ? t('pz.tTitle') : t('pz.winIn', { n: Pz.n });
  $('#pzGoal').innerHTML = `<span class="pdisc p${Pz.me}"></span><span>${Pz.line ? t('pz.tGoal', { c: pname(Pz.me), n: Pz.n }) : t('pz.goal', { c: pname(Pz.me), n: Pz.n })}</span>`;
  $('#pzDots').innerHTML = Array.from({ length: Pz.n }, (_, i) => `<i class="${i < Pz.used ? 'ok' : ''} ${i === Pz.used && Pz.state === 'play' ? 'cur' : ''}"></i>`).join('');
  $('#pzNext').disabled = !!Pz.daily || Pz.j + 1 >= L.puzzles.length || !PZBook.isOpen(pzRecs(Pz.L), Pz.j + 1);
  $('#pzHint').disabled = Pz.state !== 'play'; $('#pzAnswer').disabled = Pz.busy;
  renderInfo(); pzBar();
}
// the puzzle card laid out like the shogi tsume card (2026-11-10): the step and a small quit pill on the head row, 「n/N問目」 beside
// the title, the goal as plain text, icon buttons with a small caption (ヒント・やり直し・答え・一覧 — the same order as the shogi tsume card) and a wide 「次の問題」
const PZB_CAP = {   // list, hint, retry, answer, quit
  ja: ['一覧', 'ヒント', 'やり直し', '答え', 'やめる'], en: ['List', 'Hint', 'Retry', 'Answer', 'Quit'], zh: ['列表', '提示', '重试', '答案', '退出'], 'zh-TW': ['列表', '提示', '重試', '答案', '退出'],
  ko: ['목록', '힌트', '다시', '정답', '그만'], es: ['Lista', 'Pista', 'Otra vez', 'Solución', 'Salir'], fr: ['Liste', 'Indice', 'Rejouer', 'Solution', 'Quitter'], pt: ['Lista', 'Dica', 'De novo', 'Solução', 'Sair'],
  de: ['Liste', 'Tipp', 'Nochmal', 'Lösung', 'Beenden'], hi: ['सूची', 'संकेत', 'फिर से', 'उत्तर', 'छोड़ें'], ar: ['القائمة', 'تلميح', 'أعد', 'الحل', 'خروج'], ru: ['Список', 'Подсказка', 'Ещё раз', 'Ответ', 'Выйти'],
  id: ['Daftar', 'Petunjuk', 'Ulangi', 'Jawaban', 'Keluar'], tr: ['Liste', 'İpucu', 'Tekrar', 'Çözüm', 'Çık'] };
function pzBar() {
  const card = $('#puzzleCard'), bar = card && card.querySelector('.cb-bar'), Pz = puzzle; if (!bar || !Pz) return;
  card.classList.add('pz-compact');
  let hd = $('#pzHead'); const ti = $('#pzTitle');
  if (!hd && ti) { hd = document.createElement('div'); hd.id = 'pzHead'; ti.before(hd); hd.appendChild(ti); const n = document.createElement('span'); n.id = 'pzNo'; hd.appendChild(n); }
  const L = PUZZLES.levels[Pz.L], NO = { ja: '{k}/{n}問目', zh: '第{k}/{n}题', 'zh-TW': '第{k}/{n}題', ko: '{k}/{n}번째' };
  $('#pzNo').textContent = Pz.daily || !L ? '' : (NO[LANG] || '{k}/{n}').replace('{k}', Pz.j + 1).replace('{n}', L.puzzles.length);
  const q = $('#pzQuit'), lh = card.querySelector(':scope > .lh'); if (q && lh && q.parentElement !== lh) lh.appendChild(q);
  const tools = bar.querySelector('.cb-tools');
  ['pzHint', 'pzRetry', 'pzAnswer', 'pzList', 'pzPrev'].forEach(id => { const b = $('#' + id); if (b && tools && b.parentElement === tools) tools.appendChild(b); });
  const C = PZB_CAP[LANG] || PZB_CAP.en; [['pzList', 0], ['pzHint', 1], ['pzRetry', 2], ['pzAnswer', 3], ['pzQuit', 4]].forEach(([id, i]) => { const b = $('#' + id); if (b) b.dataset.cap = C[i]; });
}
function pzStatus(html) { $('#pzStatus').innerHTML = html; }
function mateReq(n, defend) { return request('ai', { type: 'mate', moves: moves.slice(0, cur), n, defend: !!defend, maxNodes: 3e7 }).then(r => r && r.list); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
function pickAttack(list, left) { let best = null; for (const e of list) if (e.need && e.need <= left && (!best || e.need < best.need)) best = e; return best && best.m; }
// mate puzzles: is the move an obvious mistake? (see the rules above) -> reason html, or '' to play on
async function pzMateBlunder(Pz, ms) {
  const st = statusAt(cur);
  if (st.over) return st.draw ? (st.why === 'stalemate' ? t('rl.stale.h') + ' — ' : '') + t('res.draw') : '';
  if (!canMate(Pz.me)) return t('pz2.noMate', { m: ms });
  const ol = await mateReq(1);   // the opponent is to move: can they mate at once?
  if (puzzle !== Pz) return '';
  const mm = ol && ol.find(x => x.need === 1);
  return mm ? t('pz2.mateThreat', { m: ms, r: posAt(cur).pos.san(mm.m) }) : '';
}
// the defender's reply: longest resistance; if the proof search gives up (big trees after a stray move), the engine's move
// among replies that resist equally long, the one the engine values best (not the first in move order, which could drop
// material for nothing — the same fix as board/checkers/, 2026-11-04; tools/audit_puzzles.js)
async function pzTieBreak(list) {
  if (!list.length) return 0;
  const sc = e => e.need ? e.need : 99, top = Math.max(...list.map(sc)), tied = list.filter(e => sc(e) === top);
  if (tied.length < 2) return tied[0].m;
  const r = await request('ai', { type: 'analyze', moves: moves.slice(0, cur), time: 500 });
  const L = (r && r.list) || [], v = m => { const e = L.find(x => x.m === m); return e ? e.v : -1e9; };
  return tied.reduce((a, b) => v(b.m) > v(a.m) ? b : a).m;
}
async function pzDefend(left) {
  const dl = await mateReq(left, true);
  if (dl && dl.length) return pzTieBreak(dl);
  if (dl && !dl.length) return 0;
  const r = await request('ai', { type: 'think', moves: moves.slice(0, cur), level: 16 });
  return r && r.move || 0;
}
async function puzzleMove(m) {
  if (puzzle.line) return linePuzzleMove(m);
  const Pz = puzzle; Pz.busy = true; lessonMarks = [];
  const left = Pz.n - Pz.used, tok = busyToken, { pos } = posAt(cur), ms = pos.san(m);
  pzStatus(t('pz.checking'));
  const list = (await mateReq(left)) || [];   // null = the proof search gave up: treated as "no forced mate known"
  if (puzzle !== Pz || tok !== busyToken) return;
  playMove2(m); Pz.used++; renderPuzzleCard();
  if (statusAt(cur).winner === Pz.me) { setTimeout(() => puzzleSolved(), moveDur() + 300); return; }
  const e = list.find(x => x.m === m);
  const good = list.filter(x => x.need && x.need <= left).sort((a, b) => a.need - b.need);
  const stray = !e || !e.need || e.need > left;
  if (stray && Pz.n === 1) {   // mate in one: judged at once
    await sleep(moveDur() + 400); if (puzzle !== Pz) return;
    pzRewindFail(Pz, m, good[0] && good[0].m, `<b class="ng">${t('pz.fail')}</b> ${PZBook.t('outOfMoves', { n: Pz.n })}${pzAnswerWas(Pz)}`);
    return;
  }
  // mate puzzles never judge a move mid-way (2026-11-10): no 「良い手」, no 「正解手順とは違う」, no instant 「悪手」 — only the
  // moves left; the result is told only when the moves are used up (or the game is over)
  if (stray) {
    Pz.failed = true; Pz.strayed = true;
    if (Pz.used >= Pz.n) { await sleep(moveDur() + 200); if (puzzle === Pz) pzOutOfMoves(Pz); return; }
  }
  pzStatus(PZBook.t('movesLeft', { n: Pz.n - Pz.used }));
  const r = await pzDefend(Pz.n - Pz.used);
  if (puzzle !== Pz || tok !== busyToken) return;
  await sleep(moveDur() + 300); if (puzzle !== Pz) return;
  if (!r) { if (statusAt(cur).winner === Pz.me) puzzleSolved(); else pzOutOfMoves(Pz); return; }
  playMove2(r);
  await sleep(moveDur()); if (puzzle !== Pz) return;
  if (statusAt(cur).over) { pzOutOfMoves(Pz); return; }
  Pz.busy = false; renderPuzzleCard(); boardEl.classList.toggle('can', canHumanPlay());
  pzStatus(PZBook.t('movesLeft', { n: Pz.n - Pz.used }));
}
function playMove2(m) { moves = moves.slice(0, cur); moves.push(m); cur = moves.length; hintList = null; update(true); }
function puzzleSolved() {
  const Pz = puzzle; if (!Pz) return;
  Pz.state = 'solved'; Pz.busy = false;
  const pr = pzProgress(), k = Pz.rk || pzKey(Pz.L, Pz.j), stars = PZBook.starsFor(Pz);
  const before = pzRecs(Pz.L, pr);
  pr[k] = Math.max(starVal(pr[k]), stars);
  try { localStorage.setItem(PZ_STORE, JSON.stringify(pr)); } catch (e) {}
  const after = pzRecs(Pz.L, pr), ev = PZBook.events(before, after, Pz.j);
  if (Pz.daily) dailySolved(Pz.daily, Pz.hinted);
  PZBook.setLang(LANG);
  const th = Pz.line ? themeText(Pz.P) : '';
  pzStatus(`<b class="ok">${t('pz.solved')}</b> ${Pz.line ? (Pz.off ? t('pz2.tKept') + ' ' : '') + t('pz.tSolved', { r: Pz.P.r }) : t('pz.solvedSub', { n: Pz.used })}` + (th ? `<br><small style="color:var(--dim)">${t('pz.theme')}: ${th}</small>` : '') + (Pz.daily ? `<br>🔥 ${t('daily.streak', { n: dailyInfo().streak })}` : '') + PZBook.solved({ stars, recs: after, j: Pz.j, events: ev }));
  playChime(true); confetti(); if (ev.length) setTimeout(confetti, 600); renderPuzzleCard();
}
$('#pzRetry').onclick = () => { if (puzzle) { const { hinted: h, failed: f, answered: a } = puzzle; startPuzzle(puzzle.L, puzzle.j, puzzle.daily); Object.assign(puzzle, { hinted: h, failed: f || puzzle.state !== 'play', answered: a }); } };
$('#pzNext').onclick = () => {
  if (!puzzle || puzzle.daily) return;
  const { L, j } = puzzle;
  if (j + 1 < PUZZLES.levels[L].puzzles.length && PZBook.isOpen(pzRecs(L), j + 1)) startPuzzle(L, j + 1);
};
$('#pzList').onclick = () => { if (!puzzle) return; if (puzzle.daily) openPuzzles(); else openPzGrid(puzzle.L, puzzle.j); };
$('#pzQuit').onclick = () => quitSpecial();
$('#pzHint').onclick = async () => {
  const Pz = puzzle; if (!Pz || Pz.state !== 'play' || Pz.busy) return;
  if (Pz.line && Pz.off) { const pre = Pz.pre || (Pz.pre = pzAna()), r = await pre; if (puzzle !== Pz || !topOf(r)) return; Pz.hinted = true; lessonMarks = [{ at: mFrom(topOf(r).m), cls: 'ok' }]; renderFx(); pzStatus(t('pz.hintText')); return; }
  if (Pz.line) { Pz.hinted = true; const m = posAt(cur).pos.fromUci(Pz.P.line[Pz.k]); lessonMarks = [{ at: mFrom(m), cls: 'ok' }]; renderFx(); pzStatus(t('pz.hintText')); return; }
  const left = Pz.n - Pz.used, list = await mateReq(left); if (puzzle !== Pz || !list) return;
  Pz.hinted = true;
  lessonMarks = list.filter(x => x.need && x.need <= left).map(g => ({ at: mFrom(g.m), cls: 'ok' }));
  renderFx(); pzStatus(t('pz.hintText'));
};
$('#pzAnswer').onclick = async () => {
  const Pz = puzzle; if (!Pz || Pz.busy) return;
  Pz.busy = true; Pz.state = 'answer'; Pz.hinted = true; Pz.answered = true; Pz.off = false; Pz.strayed = false; lessonMarks = []; hintList = null;
  moves = []; cur = 0; Pz.used = 0; update(false); renderPuzzleCard(); pzStatus(t('pz.showing'));
  if (Pz.line) {
    for (let k = 0; k < Pz.P.line.length; k++) { await sleep(k ? 700 : 300); if (puzzle !== Pz) return; playMove2(posAt(cur).pos.fromUci(Pz.P.line[k])); if (k & 1) Pz.used++; renderPuzzleCard(); }
    const th = themeText(Pz.P);
    Pz.busy = false; renderPuzzleCard(); pzStatus(t('pz.answerDone') + (th ? `<br><small style="color:var(--dim)">${t('pz.theme')}: ${th}</small>` : '')); return;
  }
  for (let step = 0; step < 12; step++) {
    if (puzzle !== Pz || statusAt(cur).over) break;
    const att = toMoveAt(cur) === Pz.me, left = Pz.n - Pz.used;
    let m;
    if (att && step === 0) m = posAt(0).pos.fromUci(Pz.P.answer);
    else { const list = await mateReq(left, !att); if (puzzle !== Pz || !list) return; m = att ? pickAttack(list, left) : ((await pzTieBreak(list)) || null); if (puzzle !== Pz) return; }
    if (!m) break;
    await sleep(700); if (puzzle !== Pz) return;
    playMove2(m); if (att) Pz.used++; renderPuzzleCard(); await sleep(moveDur());
  }
  Pz.busy = false; renderPuzzleCard(); pzStatus(t('pz.answerDone'));
};

// ====================================================================== post-game review
const RV_WORKERS = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
let rv = null, rvOpen = false;
const gameKey = () => keyOf(moves.length);
function rvCancel() { if (rv && rv.ws) { rv.ws.forEach(w => { w.terminate(); w.jobs.forEach(j => j.resolve(null)); }); rv.ws = null; } if (rv && rv.running) rv = null; }
async function runReview() {
  studyEnd();
  if (lesson || puzzle) return;
  if (rtLive()) { toast(t('rt.noEval')); return; }
  if (net && !net.done) return;   // (a finished online game can be analysed, 2026-11-12)
  if (moves.length < 1) { toast(t('nokifu')); return; }
  if (rv && rv.key === gameKey() && (rv.running || rv.done === rv.total)) { rvOpen = true; renderReview(); rvbRender(); revealReview(); return; }   // (the box under the board comes back too)
  rvCancel();
  const game = moves.slice(), key = gameKey(), fen = startFen;
  const run = rv = { key, list: [], done: 0, total: game.length, running: true, ws: [] };
  for (let k = 0; k < RV_WORKERS; k++) run.ws.push(makeWorker());
  rvOpen = true; renderReview(); revealReview();
  let next = 0;
  const loop = async w => {
    while (next < game.length && rv === run) {
      const i = next++, pk = (fen || '') + '|' + game.slice(0, i).join(',');
      let list = anaCache.get(pk);
      if (!list) {
        const res = await new Promise(resolve => { const id = ++jobId; w.jobs.set(id, { resolve }); w.postMessage({ type: 'analyze', fen, moves: game.slice(0, i), time: i < 8 ? 500 : 900, id }); });
        if (rv !== run || !res) return;
        list = res.list; anaCache.set(pk, list);
      }
      run.list[i] = list;
      if (gameKey() === key && (!evals[i] || evals[i].kind === 'cp')) { const ev = evalFromList(list.filter(e => e.kind !== 'ub'), toMoveAt(i)); if (ev) evals[i] = ev; }
      run.done++; renderReview(); renderGraph(); renderKifu();
    }
  };
  await Promise.all(run.ws.map(loop));
  if (rv !== run) return;
  run.ws.forEach(w => w.terminate()); run.ws = null; run.running = false;
  if (gameKey() === key) save();
  renderInfo(); renderFx(); toast(t('rv.done'), 1200);
}
function revealReview() { if (!matchMedia(window.HeaderBar ? HeaderBar.MEDIA : '(hover: hover) and (pointer: fine) and (min-width: 1040px) and (min-aspect-ratio: 3/4)').matches) setTimeout(() => $('#reviewCard').scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); }
function rvJudge(i) {
  if (!rv || rv.key !== gameKey()) return null;
  const L = rv.list[i]; if (!L || !L.length) return null;
  const m = moves[i], mine = L.find(e => e.m === m); if (!mine) return null;
  let best = L[0]; for (const e of L) if (e.v > best.v) best = e;
  const loss = sOfV(best.v) - sOfV(mine.v);
  let q = null, desc = '';
  const word = v => t(v > MATET ? 'rv.win' : v < -MATET ? 'rv.loss' : 'rv.even');
  if ((best.v > MATET && mine.v <= MATET) || (best.v >= -MATET && mine.v < -MATET)) { q = 'bad'; desc = `${word(best.v)}→${word(mine.v)}`; }
  else if (loss >= 0.3) { q = 'bad'; desc = t('rv.eval', { l: ((best.v - mine.v) / 100).toFixed(1) }); }
  else if (loss >= 0.12) { q = 'dubious'; desc = t('rv.eval', { l: ((best.v - mine.v) / 100).toFixed(1) }); }
  const ok = !q && mine.v >= best.v - 15 && mine.kind !== 'ub';
  return { q, ok, desc, best: best.m, m, loss, plain: q ? plainWhy(best, mine, toMoveAt(i), posAt(i).pos) : '' };
}
// the reason in plain words: lost win / walked into mate / how much material it was worth
function plainWhy(best, mine, mover, pos) {
  const b = pos.san(best.m), nb = (MATE - best.v + 1) >> 1, nl = (MATE + mine.v) >> 1;
  if (best.v > MATET && mine.v < -MATET) return t('rx.winToLoss', { b, n: nb, k: nl });
  if (best.v > MATET) return t('rx.missWin', { b, n: nb });
  if (mine.v < -MATET) return t('rx.toLoss', { b, k: nl });
  const d = (best.v - mine.v) / 100;
  const amt = d >= 7 ? t('rx.amtQ') : d >= 4 ? t('rx.amtR') : d >= 2.5 ? t('rx.amtN') : t('rx.amtP', { x: d.toFixed(1) });
  const word = v => { const x = sOfV(v); return t(x > 0.5 ? 'rx.s4' : x > 0.25 ? 'rx.s3' : x > 0.08 ? 'rx.s2' : x >= -0.08 ? 'rx.s0' : x >= -0.25 ? 'rx.s-2' : x >= -0.5 ? 'rx.s-3' : 'rx.s-4'); };
  const sa = word(best.v), sb = word(mine.v);
  return t('rx.cp', { b, a: amt }) + (sa !== sb ? ' ' + t('rx.flow', { c: sideLabel(mover), x: sa, y: sb }) : '');
}
function sideLabel(p) { return settings.mode === 'ai' ? (p === humanColor ? t('you') : AIW()) : pname(p); }
// the move at the current position only (like shogi): what the best move was and why
function rvExplainHtml() {
  if (!rv || rv.running || cur >= moves.length) return '';
  const j = rvJudge(cur); if (!j) return '';
  const ps = posAt(cur).pos, no = `${Math.floor(cur / 2) + 1}${ps.side ? '…' : '.'}`;
  const tag = j.q ? `<span class="tag ${j.q}">${t('q.' + j.q)}</span>` : '';
  let h = `<div class="rv-ex"><div class="rv-ex-h"><span>${no} <i class="p${ps.side ? 2 : 1}"></i><b>${sanOf(cur)}</b></span>${tag}</div>`;
  if (j.best === j.m) h += `<p>${t('rv.ex.same')}</p>`;
  else if (!j.q) h += `<p>${t('rv.ex.alt', { m: `<b class="bm">${ps.san(j.best)}</b>` })}</p>`;
  else h += `<p>${t('rv.ex.best', { m: `<b class="bm">${ps.san(j.best)}</b>` })} <span class="ls">${j.desc}</span></p><p class="why">${j.plain}</p>` + (window.ChessTip ? ChessTip.html(ps, j.m, rv.list[cur], rv.list[cur + 1], j.q) : '');   // 💡 tip (rvtip.js)
  return h + '</div>';
}
function renderReview() {
  if (inStudy()) return;
  const card = $('#reviewCard');
  if (rv && !lesson && !puzzle && rv.key !== gameKey()) { rvCancel(); rv = null; rvOpen = false; }
  const show = !lesson && !puzzle && rvOpen && rv;
  card.classList.toggle('show', !!show);
  if (!show) return;
  let html;
  if (rv.running) html = `<div style="font-size:12px;color:var(--muted)">${t('rv.running', { a: rv.done, b: rv.total })}</div><div class="rv-prog"><i style="width:${rv.total ? rv.done / rv.total * 100 : 0}%"></i></div>`;
  else {
    const st = { 1: { n: 0, ok: 0, bad: 0, dubious: 0 }, 2: { n: 0, ok: 0, bad: 0, dubious: 0 } }, list = [];
    for (let i = 0; i < moves.length; i++) { const j = rvJudge(i); if (!j) continue; const s = st[toMoveAt(i)]; s.n++; if (j.ok) s.ok++; if (j.q) { s[j.q]++; list.push({ i, ...j }); } }
    const row = p => { const s = st[p]; return `<span class="who"><span class="pdisc p${p}"></span>${sideLabel(p)}</span><span><b>${s.n ? Math.round(s.ok / s.n * 100) : 0}%</b></span><span class="rv-chips"><span class="bad">${t('q.bad')} ${s.bad}</span><span class="dubious">${t('q.dubious')} ${s.dubious}</span></span>`; };
    html = (rvbShow() && RVB.pc() ? '' : rvExplainHtml()) + `<div class="rv-sum"><span></span><span class="h">${t('rv.acc')}</span><span></span>${row(P1)}${row(P2)}</div>`;
    const shown = list.length > 10 ? list.slice().sort((a, b) => (b.q === 'bad') - (a.q === 'bad') || b.loss - a.loss).slice(0, 10).sort((a, b) => a.i - b.i) : list;
    if (shown.length) html += `<div class="rv-list">${shown.map(x => { const ps = posAt(x.i).pos; return `<button data-i="${x.i}" class="${cur === x.i ? 'cur' : ''}"><span class="tag ${x.q}">${t('q.' + x.q)}</span><span class="mv">${Math.floor(x.i / 2) + 1}${ps.side ? '…' : '.'} <i class="p${ps.side ? 2 : 1}"></i>${sanOf(x.i)} → ${ps.san(x.best)}</span><span class="ls">${x.desc}</span></button>`; }).join('')}</div>`;
    else html += `<div class="rv-note" style="color:#8fe3b8">${t('rv.clean')}</div>`;
    html += `<div class="rv-note" style="color:var(--dim);font-size:11px;line-height:1.6">${t('rv.note')}</div>`;
  }
  $('#rvBody').innerHTML = html;
}
function drawReviewFx(svg) {
  if (lesson || puzzle || !rvOpen || !rv || rv.running || rv.key !== gameKey() || cur >= moves.length || sel) return false;
  const L = rv.list[cur]; if (!L) return false;
  drawHints(L, svg);
  const j = rvJudge(cur), m = moves[cur];
  hlDiv('played' + (j && j.q ? ' ' + j.q : ''), mTo(m)); arrow(svg, mFrom(m), mTo(m), 'pl');
  return true;
}
$('#rvBody').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) viewAt(+b.dataset.i); });
$('#rvClose').onclick = () => { rvOpen = false; if (rv && rv.running) rvCancel(); renderReview(); renderFx(); renderKifu(); rvbRender(); };   // (閉じる also closes the box under the board, as in every game)
$('#btnAnalyze').onclick = () => runReview();
// strongest analysis (pro/, several threads): the current position in a new tab (that page is cross-origin isolated)
$('#btnPro').onclick = () => {
  const p = E.Pos.fromFEN(startFen || E.START), us = [];
  for (const m of moves.slice(0, cur)) { us.push(p.uci(m)); p.make(m); }
  const q = new URLSearchParams(); if (startFen) q.set('fen', startFen); if (us.length) q.set('moves', us.join(','));
  window.open('pro/' + (q.toString() ? '?' + q : ''), '_blank', 'noopener');
};
$('#btnResAnalyze').onclick = () => { hideOverlay('#resultOverlay'); runReview(); };
// your dubious moves and blunders against the AI (graded by the coach) become practice problems
function mistakeProblems() {
  const out = [];
  for (const [idx, c] of [...coachQ.entries()].sort((a, b) => a[0] - b[0])) {
    if ((c.q !== 'dubious' && c.q !== 'bad') || idx >= moves.length || moves[idx] !== c.m) continue;
    const { pos } = posAt(idx); let best = c.list[0]; for (const e of c.list) if (e.v > best.v) best = e;
    out.push({ fen: pos.fen(), best: pos.uci(best.m), sc: c.list.map(e => [pos.uci(e.m), e.v]), played: pos.uci(c.m), q: c.q });
  }
  return out.slice(-10);
}
function startMistakes(probs) {
  stashGame(); puzzle = null; document.body.classList.remove('in-puzzle');
  lesson = { step: 0, virt: { id: 'mk', problems: probs }, i: 0, results: [], answered: false, hinted: false, me: P1 };
  document.body.classList.add('in-lesson');
  loadLessonProblem();
}
$('#btnMistakes').onclick = () => { const p = mistakeProblems(); if (!p.length) return; hideOverlay('#resultOverlay'); startMistakes(p); };

// ---------------------------------------------------------------- PC review box (rvbox.js): commentary, candidate moves with lines, study mode
// study mode: `moves` is swapped for a copy of the game up to the studied position (the game itself is kept in rvStudy);
// the record, graph and review card are not redrawn meanwhile, nothing is saved, and "back to game" puts everything back.
var rvStudy = null, rvbHover = null, rvbW = null, RVB = null;
function inStudy() { return !!(rvStudy && moves === rvStudy.line); }
function rvbGameKey() { return inStudy() ? (startFen || '') + '|' + rvStudy.orig.join(',') : gameKey(); }
function rvbShow() {
  if (!RVB || lesson || puzzle || (net && !net.done) || (settings.mode === 'online' && !(net && net.done)) || rtLive() || !rvOpen || !rv || rv.running || rv.key !== rvbGameKey()) return false;
  return true;   // 分析を押したら手数・対局中かどうかに関係なく下の検討ボックスを出す（共通・2026-11-06）
}
function rvbStart() {
  if (inStudy() || !rvbShow()) return false;
  stopPlay(); busyToken++; cancelWorker('ai'); thinking = 0; animating = false; sel = null; closePromo();
  rvStudy = { orig: moves, cur, evals, reviewing, gameOverShown, base: cur };
  moves = moves.slice(0, cur); rvStudy.line = moves; evals = evals.slice(0, cur + 1); reviewing = false; hintList = null;
  update(false); afterPosition();
  return true;
}
function studyMove(m) {
  moves.length = cur; moves.push(m); cur = moves.length; evals.length = cur; hintList = null; rvbHover = null;
  animating = animOn(); setTimeout(() => { animating = false; boardEl.classList.toggle('can', canHumanPlay()); }, moveDur());
  update(true); afterPosition();
}
function studyBack() {
  if (!inStudy() || cur <= rvStudy.base) return;
  busyToken++; animating = false; moves.length = cur - 1; cur = moves.length; evals.length = cur + 1; hintList = null; rvbHover = null;
  update(false); afterPosition();
}
// back to the game position (quiet: the caller redraws)
function studyEnd(quiet) {
  if (!rvStudy) return;
  const S = rvStudy; rvStudy = null; rvbHover = null;
  if (moves !== S.line) return;   // the game was replaced meanwhile: nothing to restore
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false; sel = null; closePromo();
  moves = S.orig; cur = S.cur; evals = S.evals; reviewing = S.reviewing; gameOverShown = S.gameOverShown; hintList = null;
  if (!quiet) { shownKey = ''; update(false); afterPosition(); }
}
function rvbWorker() { if (!rvbW) rvbW = makeWorker(); return rvbW; }
function rvbCands(push, done) {
  const id = ++jobId, mv = moves.slice(0, cur), fen = startFen, idx = cur;
  const played = !inStudy() && idx < moves.length ? moves[idx] : 0;
  const conv = list => (list || []).map(e => {
    const lb = valLabel(e.v), p = E.replay(fen, mv).pos, parts = [];
    for (let j = 0; j < e.pv.length && j < 10; j++) {
      const m = e.pv[j], san = p.san(m);
      if (j) parts.push((p.side === 0 ? `${p.full}.` : j === 1 ? `${p.full}…` : '') + san);
      p.make(m);
    }
    const p0 = E.replay(fen, mv).pos;
    return { id: e.m, move: hbEsc(p0.san(e.m)), val: lb.big, cls: e.v > 25 ? 'pos' : e.v < -25 ? 'neg' : '', pv: hbEsc(parts.join(' ')), played: e.m === played, ref: { m: e.m, pv: e.pv, idx, key: keyOf(idx) } };
  });
  const info = m => ({ depth: m.depth || 0, nodes: m.nodes || 0, partial: !!m.partial });
  const mp = MTP && MTP.pool();   // (the threads when free)
  if (mp) {
    mp.run({ type: 'mpvLoop', fen, moves: mv, n: 4, depth: 60 }, m => push(conv(m.list), info(m)), 'rvb').then(r => done(r && r.list ? conv(r.list) : null, r ? info(r) : {}));
    return () => MTP.cancel('rvb');
  }
  const w = rvbWorker();
  w.jobs.set(id, { resolve: r => done(r && r.list ? conv(r.list) : null, r ? info(r) : {}), onProgress: m => push(conv(m.list), info(m)) });
  w.postMessage({ type: 'mpvLoop', fen, moves: mv, n: 4, depth: 60, id });   // continuous analysis: RVB terminates it to stop
  return () => { if (rvbW === w) { w.terminate(); w.jobs.forEach(j => j.resolve(null)); rvbW = null; } };
}
function rvbSummary() {
  const st = statusAt(moves.length), out = [];
  const res = st.over ? (st.winner ? t('ev.won', { c: pname(st.winner) }) : t('res.draw')) + (st.why ? ` (${t('res.why.' + st.why)})` : '') : '';
  if (res) out.push(`<p><b>${res}</b></p>`);
  const n = { 1: { n: 0, ok: 0, bad: 0, dubious: 0 }, 2: { n: 0, ok: 0, bad: 0, dubious: 0 } };
  for (let i = 0; i < moves.length; i++) { const j = rvJudge(i); if (!j) continue; const s = n[toMoveAt(i)]; s.n++; if (j.ok) s.ok++; if (j.q) s[j.q]++; }
  for (const p of [P1, P2]) { const s = n[p]; out.push(`<p>${sideLabel(p)} (${pname(p)}): ${t('rv.acc')} <b>${s.n ? Math.round(s.ok / s.n * 100) : 0}%</b> · ${t('q.bad')} ${s.bad} · ${t('q.dubious')} ${s.dubious}</p>`); }
  return out.join('');
}
function rvbRender() {
  if (!RVB) return;
  if (rvStudy && !inStudy()) { rvStudy = null; rvbHover = null; }
  if (!rvbShow()) { RVB.render({ show: false }); return; }
  const key = keyOf(cur), over = gameOver(cur), pos = posAt(cur).pos;
  let head, explain = '';
  if (inStudy()) {
    const k = cur - rvStudy.base, last = k ? `${hbEsc(sanOf(cur - 1))}` : '';
    head = `${hbEsc(RVB.T('from', { n: rvStudy.base, k }))}${last ? ` · <span>${last}</span>` : ''}`;
    const ev = over ? null : evals[cur];
    explain = over ? `<p><b>${hbEsc(statusAt(cur).winner ? t('ev.won', { c: pname(statusAt(cur).winner) }) : t('res.draw'))}</b></p>` : `<p>${hbEsc(t('hb.turn', { c: pname(sideP(pos)) }))}${ev ? ' · ' + hbEsc(evalText(ev)) : ''}</p>`;
  } else if (cur < moves.length) {
    const no = `${pos.full}${pos.side ? '…' : '.'}`, j = rvJudge(cur);
    const q = !j ? '' : j.q || (j.best === j.m ? 'best' : 'good');
    head = `<b>${no} ${hbEsc(sanOf(cur))}</b>${q ? `<span class="tag ${q}">${hbEsc(t('cq.' + q))}</span>` : ''}`;
    explain = rvExplainHtml().replace(/<div class="rv-ex-h">[\s\S]*?<\/div>/, '');
  } else { head = hbEsc(RVB.T(gameOver(moves.length) ? 'final' : 'now')); explain = rvbSummary(); }
  RVB.render({ show: true, study: inStudy(), canBack: inStudy() && cur > rvStudy.base, head, explain, unit: RVB.T('unit'), key: over ? '' : key, start: over ? null : rvbCands });
}
// the hovered candidate on the board: its arrow, the reply fainter
function drawRvbFx(svg) {
  const h = rvbHover; if (!h || !RVB || !RVB.on || h.key !== keyOf(cur)) return false;
  const pv = h.pv && h.pv.length ? h.pv : [h.m];
  pv.slice(0, 3).forEach((m, i) => arrow(svg, mFrom(m), mTo(m), i === 0 ? '' : i === 1 ? 'a3 rvb-reply' : 'a3 rvb-reply2'));
  hlDiv('sel', mFrom(pv[0]));
  return true;
}
if (window.RvBox && window.HeaderBar && !document.documentElement.classList.contains('atlas-skin')) RVB = RvBox.create({
  app: document.querySelector('.app'), media: HeaderBar.MEDIA, lang: () => LANG, boardWrap: $('#frame'), boardRing: $('#board'),
  refresh: () => { renderFx(); rvbRender(); },
  onStudy: () => rvbStart(),
  onRestore: () => studyEnd(),
  onBack: () => studyBack(),
  onHover: ref => { rvbHover = ref; renderFx(); },
  onPick: ref => {
    if (!ref || ref.key !== keyOf(cur)) return;
    if (!inStudy() && !rvbStart()) return;
    if (posAt(cur).legal.includes(ref.m) && canHumanPlay()) studyMove(ref.m);
  },
});

// ====================================================================== share / load (PGN, FEN, UCI, URL)
function parseGameText(v) {
  v = (v || '').trim(); if (!v) return null;
  const h = v.match(/#(.*)$/);
  if (h) {
    const q = new URLSearchParams(h[1]); if (!q.has('k') && !q.has('fen')) return null;
    const fen = q.get('fen') || null, toks = (q.get('k') || '').split('.').filter(Boolean);
    const pos = E.Pos.fromFEN(fen || E.START), list = [];
    for (let k = 0; k < toks.length; k++) { const m = pos.fromUci(toks[k]); if (!m) return { bad: k + 1 }; pos.make(m); list.push(m); }
    const n = q.has('n') ? parseInt(q.get('n'), 10) : undefined;
    return { fen, list, n };
  }
  // FEN only
  if (/^[1-8pnbrqkPNBRQK\/]+ [wb] [KQkq-]+ [a-h1-8-]+( \d+ \d+)?$/.test(v)) { try { const p = E.Pos.fromFEN(v); if (p.legal().length || true) return { fen: v.split(' ').length === 4 ? v + ' 0 1' : v, list: [] }; } catch (e) { return null; } }
  let fen = null; const fm = v.match(/\[FEN\s+"([^"]+)"\]/); if (fm) fen = fm[1];
  let body = v.replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
  while (/\([^()]*\)/.test(body)) body = body.replace(/\([^()]*\)/g, ' ');
  body = body.replace(/\$\d+/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, ' ');
  const toks = body.split(/\s+/).filter(Boolean);
  if (!toks.length) return null;
  let pos; try { pos = E.Pos.fromFEN(fen || E.START); } catch (e) { return null; }
  const list = [];
  for (let k = 0; k < toks.length; k++) { const m = pos.fromSan(toks[k]); if (!m) return { bad: k + 1 }; pos.make(m); list.push(m); }
  return { fen, list };
}
function openLoaded(fen, list, n) {
  studyEnd(true);
  ['#resultOverlay', '#newOverlay', '#lessonOverlay', '#puzzleOverlay', '#pasteOverlay'].forEach(hideOverlay);
  if (lesson || puzzle) { savedGame = null; exitSpecial(); }
  if (net) leaveOnlineGame();
  rtForfeit(); rgame = null;
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); rvCancel(); rv = null; rvOpen = false; thinking = 0; animating = false;
  settings.mode = 'pvp'; startFen = fen || null;
  moves = list; evals = []; hintList = null;
  cur = n === undefined || isNaN(n) ? moves.length : Math.max(0, Math.min(moves.length, n));
  reviewing = cur !== moves.length; gameOverShown = gameOver(moves.length);
  orient(); drawSquares(); shownKey = ''; syncPieces(new Int8Array(128));
  update(false); save(); afterPosition();
}
function loadText(v) {
  const r = parseGameText(v);
  if (!r) { toast(t('paste.invalid'), 2200); return false; }
  if (r.bad) { toast(t('paste.bad', { n: r.bad }), 2500); return false; }
  openLoaded(r.fen, r.list, r.n); toast(t('paste.loaded', { n: r.list.length }), 1800);
  return true;
}
function loadFromHash() {
  const h = location.hash.slice(1); if (!h) return false;
  const q = new URLSearchParams(h); if (!q.has('k') && !q.has('fen')) return false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return loadText('#' + h);
}
window.addEventListener('hashchange', () => { if (/[#&](k|fen)=/.test(location.hash)) loadFromHash(); });
function shareUrl() {
  const p = E.Pos.fromFEN(startFen || E.START), us = []; for (const m of moves) { us.push(p.uci(m)); p.make(m); }
  return location.origin + location.pathname + '#' + (startFen ? 'fen=' + encodeURIComponent(startFen) + '&' : '') + 'k=' + us.join('.') + (cur < moves.length ? '&n=' + cur : '');
}
// 共有: PGN / FEN / URL and a printed-style diagram (shared/export.js)
async function chessDiagram(mode) {
  const RX = RecordExport, S = 58, B = S * 8, pos = posAt(cur).pos;
  await RX.fonts();
  const img = {}; await Promise.all(['K', 'Q', 'R', 'B', 'N', 'P'].flatMap(k => ['w', 'b'].map(async c => { img[c + k] = await RX.loadImg(`pieces/cburnett/${c}${k}.svg?v=1`); })));
  let cap = RX.tx('start');
  if (cur) { const p0 = E.replay(startFen, []).pos, n = p0.full + ((cur - 1 + p0.side) >> 1), blk = ((cur - 1 + p0.side) & 1); cap = `${n}${blk ? '...' : '.'} ${sanOf(cur - 1)}`; }
  const st = statusAt(cur), tm = pos.side ? t('p2') : t('p1');
  cap += '　' + (st.over ? (st.winner === P1 ? '1-0' : st.winner === P2 ? '0-1' : '½-½') : RX.tx('toMove', { s: tm }));
  const tokens = []; if (mode === 'moves') { const p0 = E.replay(startFen, []).pos; let full = p0.full, side = p0.side; for (let i = 0; i < cur; i++) { if (side === 0) tokens.push(full + '.'); else if (i === 0) tokens.push(full + '...'); tokens.push(sanOf(i)); if (side) full++; side ^= 1; } }
  const pl = [P1, P2].map(p => ({ name: (p === P1 ? t('p1') : t('p2')) + (RX.name(p - 1, pgnName(p)) ? ' ' + RX.name(p - 1, pgnName(p)) : ''), swatch: (g, x, y, r) => { g.fillStyle = p === P1 ? '#fff' : '#111'; g.strokeStyle = '#111'; g.lineWidth = 1.4; g.fillRect(x - r, y - r, r * 2, r * 2); g.strokeRect(x - r, y - r, r * 2, r * 2); } }));
  const lastTo = cur ? mTo(moves[cur - 1]) : -1, lastFrom = cur ? mFrom(moves[cur - 1]) : -1;
  return RX.sheet({ bw: B + 60, bh: B + 34, title: t('meta.title').split(/[|｜—–-]/)[0].trim() || 'Chess', caption: cap, players: pl, moves: tokens, path: 'chess', font: "'Shippori Mincho B1','Zen Kaku Gothic New',serif", titleFont: "'Shippori Mincho B1',serif", draw: (g, x0, y0) => {
    const ox = x0 + 26, oy = y0 + 4;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const s = r * 16 + f, x = ox + f * S, y = oy + (7 - r) * S;
      g.fillStyle = (r + f) & 1 ? '#ffffff' : '#b7b7b7'; g.fillRect(x, y, S, S);
      if (s === lastTo || s === lastFrom) { g.fillStyle = 'rgba(214,182,96,.38)'; g.fillRect(x, y, S, S); }
      const pc = pos.b[s]; if (pc) g.drawImage(img[(pc & 8 ? 'b' : 'w') + PT[pc & 7]], x + 1, y + 1, S - 2, S - 2);
    }
    g.strokeStyle = '#111'; g.lineWidth = 2.4; g.strokeRect(ox - 1.2, oy - 1.2, B + 2.4, B + 2.4);
    g.fillStyle = '#333'; g.font = `600 14px 'Shippori Mincho B1',Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) { g.fillText('abcdefgh'[i], ox + i * S + S / 2, oy + B + 15); g.fillText(String(8 - i), ox - 13, oy + i * S + S / 2); }
    // side to move: a small square beside the board (white below, black above), as in printed diagrams
    const bx = ox + B + 10, by = pos.side ? oy + 2 : oy + B - 14;
    g.fillStyle = pos.side ? '#111' : '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1.3; g.fillRect(bx, by, 12, 12); g.strokeRect(bx, by, 12, 12);
  } });
}
RecordExport.attach({ btn: '#btnShare', key: 'chess', title: t('meta.title'), lang: () => LANG, toast: m => toast(m, 1500), show: o => o.classList.add('show'), hide: o => o.classList.remove('show'),
  empty: () => !moves.length || !!lesson || !!puzzle, emptyMsg: () => t('nokifu'),
  formats: () => [{ id: 'pgn', label: 'PGN', ext: 'pgn', text: pgnText }, { id: 'fen', label: 'FEN', ext: 'fen', meta: false, text: () => posAt(cur).pos.fen() + '\n' }],
  sides: () => [{ label: t('p1'), name: pgnName(P1), tag: 'White' }, { label: t('p2'), name: pgnName(P2), tag: 'Black' }],
  url: shareUrl, image: { modes: ['board', 'moves'], draw: chessDiagram } });
$('#btnPaste').onclick = () => { $('#pasteText').value = ''; showOverlay('#pasteOverlay'); setTimeout(() => $('#pasteText').focus(), 50); };
$('#pasteCancel').onclick = () => hideOverlay('#pasteOverlay');
$('#pasteOk').onclick = () => { const v = $('#pasteText').value; if (!v.trim()) { toast(t('nokifu')); return; } loadText(v); };
$('#pasteText').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('#pasteOk').click(); } else if (e.key === 'Escape') hideOverlay('#pasteOverlay'); });

// ====================================================================== daily puzzle
const DAILY_STORE = STORE + '-daily';
let daily = { last: '', streak: 0, best: 0, days: {} };
try { Object.assign(daily, JSON.parse(localStorage.getItem(DAILY_STORE) || '{}')); } catch (e) {}
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dailyPick() {
  if (!PUZZLES || PUZZLES.levels.length < 4) return null;
  const now = new Date(), date = ymd(now), day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const wd = now.getDay(), T = PUZZLES.levels.map((x, i) => x.kind === 'line' ? i : -1).filter(i => i >= 0);
  const L = T.length >= 5 ? [3, T[0], T[1], T[2], T[2], T[3], T[4]][wd] : (wd >= 1 && wd <= 2 ? 1 : wd >= 3 && wd <= 4 ? 2 : 3);
  const n = PUZZLES.levels[L].puzzles.length;
  let h = Math.imul(day, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
  return { date, L, j: (h >>> 0) % n };
}
function dailyInfo() { const today = ymd(new Date()), y = new Date(); y.setDate(y.getDate() - 1); const alive = daily.last === today || daily.last === ymd(y); return { streak: alive ? daily.streak : 0, best: daily.best || 0, today: !!daily.days[today] }; }
function dailySolved(date, hinted) {
  if (daily.days[date]) return;
  const y = new Date(date + 'T12:00:00'); y.setDate(y.getDate() - 1);
  daily.streak = daily.last === ymd(y) ? daily.streak + 1 : 1; daily.last = date; daily.best = Math.max(daily.best || 0, daily.streak); daily.days[date] = hinted ? 'h' : 1;
  try { localStorage.setItem(DAILY_STORE, JSON.stringify(daily)); } catch (e) {}
}

// ====================================================================== online play (UI; backend in online.js — ported from the Shogi page)
// net = active online game: {gid, game, me (P1 / P2, 0 spectator), opp, unsub, timer, done, pending, over, spectate, saved}
let olView = 'menu', olSearch = null, olRoom = null, olList = [];
const olEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const olX = olEsc;
const olOn = () => !!(window.Online && Online.available);
const olLive = () => !!(net && !net.done && !net.spectate);
function olFmtWait(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function ucisOf(list) { const p = E.Pos.fromFEN(E.START), out = []; for (const m of list) { out.push(p.uci(m)); p.make(m); } return out; }
// ---- time control (chosen before searching / creating a room; remembered per browser)
const OL_TC_KEY = 'chess-online-tc';
function olTc() { try { const v = localStorage.getItem(OL_TC_KEY); if (Online.TC[v]) return v; } catch (e) {} return Online.DEF_TC; }
function olSetTc(v) {
  if (!Online.TC[v]) return;
  try { localStorage.setItem(OL_TC_KEY, v); } catch (e) {}
  document.querySelectorAll('.ol-tc button').forEach(b => { b.classList.toggle('sel', b.dataset.tc === v); b.setAttribute('aria-checked', String(b.dataset.tc === v)); });
}
const tcName = id => t('ol.tc.' + (window.Online && Online.TC[id] ? id : Online.DEF_TC));
const tcTag = id => t('ol.tcn.' + (window.Online && Online.TC[id] ? id : Online.DEF_TC)) + ' ' + t('ol.tcd.' + (window.Online && Online.TC[id] ? id : Online.DEF_TC));
function olTcSel(cls) {
  const cur = olTc();
  return `<div class="ol-tc ${cls || ''}" role="radiogroup" aria-label="${olEsc(t('ol.tc'))}">` + Online.TC_IDS.map(id => `<button type="button" role="radio" data-tc="${id}" class="${id === cur ? 'sel' : ''}" aria-checked="${id === cur}" title="${olEsc(t('ol.tc.' + id))}"><b>${t('ol.tcn.' + id)}</b><small>${t('ol.tcd.' + id)}</small></button>`).join('') + '</div>';
}
document.addEventListener('click', e => { const b = e.target.closest('.ol-tc button'); if (b) olSetTc(b.dataset.tc); });
function olTcToast(g, extra) {
  const nm = tcName(g.tc);
  toast((extra ? extra + ' · ' : '') + (g.rated && Online.TC[g.tc] && g.tc !== olTc() ? t('ol.tcCross', { tc: nm }) : t('ol.tcStart', { tc: nm })), 3200);
}
function olSearchTc(s) {
  return `<small class="ol-tcinfo">${t('ol.tcStart', { tc: tcName(s.tc || olTc()) })}</small><small>${s.crossIn > 0 || s.crossIn == null ? t('ol.crossIn', { s: Math.ceil((s.crossIn == null ? Online.CROSS_WAIT : s.crossIn) / 1000) }) : t('ol.crossOn')}</small>`;
}
// ---- room type: open (listed under open rooms, anyone joins with one tap) / closed (not listed, joined with the key = room code)
const OL_RK_KEY = 'chess-room-type', OL_TITLE_KEY = 'chess-room-title';
function olTitleSaved() { try { return localStorage.getItem(OL_TITLE_KEY) || ''; } catch (e) { return ''; } }
function olTitle() { const el = document.getElementById('olRoomTitle'); const v = (el ? el.value : olTitleSaved()).replace(/\s+/g, ' ').trim().slice(0, 24); try { localStorage.setItem(OL_TITLE_KEY, v); } catch (e) {} return v; }
function olRk() { try { const v = localStorage.getItem(OL_RK_KEY); if (v === 'open' || v === 'key') return v; } catch (e) {} return 'open'; }
function olRkSel() {
  const cur = olRk();
  return `<div class="ol-rk" role="radiogroup" aria-label="${olEsc(t('ol.newRoom'))}">` + ['open', 'key'].map(id => `<button type="button" role="radio" data-rk="${id}" class="${id === cur ? 'sel' : ''}" aria-checked="${id === cur}"><b>${id === 'open' ? '🔓' : '🔒'} ${t('ol.rk.' + id)}</b><small>${t('ol.rkd.' + id)}</small></button>`).join('') + '</div>';
}
document.addEventListener('click', e => {
  const b = e.target.closest('.ol-rk button'); if (!b) return;
  try { localStorage.setItem(OL_RK_KEY, b.dataset.rk); } catch (_) {}
  document.querySelectorAll('.ol-rk button').forEach(x => { x.classList.toggle('sel', x.dataset.rk === b.dataset.rk); x.setAttribute('aria-checked', String(x.dataset.rk === b.dataset.rk)); });
  const c = $('#olCreate'); if (c) c.textContent = t(b.dataset.rk === 'key' ? 'ol.createKey' : 'ol.createOpen');
});
// open rooms (live; shown in the online menu and the dock / phone online tab), own room marked
let olRooms = [], olRoomsUnsub = null;
function olRoomRows(list) {
  const me = Online.uid;
  return list.length ? list.map(r => {
    const tl = r.title ? `<b class="ol-rtitle">${olEsc(r.title)}</b> ` : '';
    if (!r.game) return `<div class="ol-r2${r.host === me ? ' me' : ''}"><span><span class="ol-r2a">${tl}${olEsc(r.name)}</span><small class="ol-r2b">R ${r.rating} · ${olEsc(tcTag(r.tc))}</small></span>${r.host === me ? `<small>${t('ol.yourRoom')}</small>` : `<button class="dk-join" data-code="${olEsc(r.id)}">${t('ol.join')}</button>`}</div>`;
    const mine = r.host === me || r.guest === me, watching = !!(net && net.spectate && net.game && net.game.room === r.id && net.gid === r.game);
    return `<div class="ol-r2 ingame${mine ? ' me' : ''}"><span><span class="ol-r2a">${tl}${olEsc(r.name)}${r.gname ? ' <small>vs</small> ' + olEsc(r.gname) : ''}</span><small class="ol-ing ol-r2b">${t('ol.st.play')} · ${olEsc(tcTag(r.tc))}</small></span>${mine ? `<small>${t(r.host === me ? 'ol.yourRoom' : 'ol.st.play')}</small>` : `<button class="dk-watch" data-code="${olEsc(r.id)}"${watching ? ' disabled' : ''}>${t(watching ? 'ol.st.watch' : 'ol.watch')}</button>`}</div>`;
  }).join('') : `<div class="ol-note small">${t('ol.noRooms')}</div>`;
}
function olRoomsRender() { const el = $('#olRooms'); if (el) el.innerHTML = olRoomRows(olRooms); }
function olWatchRooms() { if (!olRoomsUnsub && window.Online && Online.uid) olRoomsUnsub = Online.watchRooms(l => { olRooms = l; olRoomsRender(); }); }
async function olJoin(code, btn) {
  if (btn) btn.disabled = true;
  let gid = null; try { gid = await Online.joinRoom(code); } catch (e) { console.warn(e); }
  if (gid) { mtab('game'); startOnlineGame(gid); return true; }
  toast(t('ol.noRoom'), 2200); if (btn) btn.disabled = false; return false;
}
async function openOnline(joinCode) {
  showOverlay('#onlineOverlay');
  if (!olOn()) { olRender('setup'); return; }
  olRender('loading');
  try { await Online.init(); } catch (e) { console.warn(e); olRender('error'); return; }
  if (joinCode) {
    let gid = null; try { gid = await Online.joinRoom(joinCode); } catch (e) { console.warn(e); }
    if (gid) { startOnlineGame(gid); return; }
    toast(t('ol.noRoom'), 2200);
  }
  olRender('menu');
}
function olRender(view) {
  olView = view || olView;
  const Pr = window.Online && Online.profile, B = $('#olBody');
  if (olView === 'setup') { B.innerHTML = `<div class="ol-setup"><span class="ol-setup-ic">♞</span><p class="ol-note">${t('ol.setup')}</p><p class="ol-note small">${t('ol.desc')}</p></div>`; return; }
  if (olView === 'loading') { B.innerHTML = `<div class="ol-wait"><div class="ol-spin"></div><small>${t('ol.loading')}</small></div>`; return; }
  if (olView === 'error' || !Pr) { B.innerHTML = `<p class="ol-note">${t('ol.error')}</p>`; return; }
  if (olView === 'menu') {
    B.innerHTML = `
      <p class="ol-note" style="margin:-8px 0 14px">${t('ol.desc')}</p>
      <div class="ol-me"><input id="olName" maxlength="16" value="${olEsc(Pr.name)}" aria-label="name"><span class="ol-r">R <b>${Pr.rating}</b><small>${t('ol.record', { g: Pr.games || 0, w: Pr.wins || 0, l: Pr.losses || 0, d: Pr.draws || 0 })}</small></span></div>
      <div class="ol-grid ol-lux"><section class="ol-col ol-pane">
      <h3 class="ol-ph">${olx('paneRated')}<small>${olx('paneRatedSub')}</small></h3>
      <div class="ol-tcbox"><div class="ol-tcl">${t('ol.tc')}</div>${olTcSel()}</div>
      <details class="ol-rulesd"><summary>${olx('rulesMore')}</summary><p class="ol-note small">${t('ol.rules')}</p></details>
      <div class="ol-sub">${t('ol.ranking')}</div><div class="ol-list" id="olRank"><div class="ol-note small">…</div></div>
      <div class="ol-acts ol-bot"><button class="mbtn go" id="olAuto">${t('ol.auto')}</button></div>
      </section><section class="ol-col ol-pane">
      <h3 class="ol-ph">${olx('paneRoom')}<small>${olx('paneRoomSub')}</small></h3>
      <div class="ol-sub">${t('ol.rooms')}</div><div class="ol-list ol-rooms" id="olRooms">${olRoomRows(olRooms)}</div>
      <div class="ol-sub">${t('ol.joinKey')}</div>
      <div class="ol-join"><input id="olCode" maxlength="5" placeholder="${t('ol.codePh')}" autocapitalize="characters"><button class="mbtn" id="olJoin">${t('ol.join')}</button></div>
      ${olMyRoomHtml()}
      </section></div>`;
    $('#olName').onchange = async e => { try { e.target.value = await Online.setName(e.target.value); syncTouch(); dockRender(); } catch (_) {} };
    $('#olAuto').onclick = olStartSearch;
    olWatchRooms();
    const cr = $('#olCreate'); if (cr) cr.onclick = olCreateRoom;
    $('#olJoin').onclick = async () => {
      const c = $('#olCode').value; olRender('loading');
      let gid = null; try { gid = await Online.joinRoom(c); } catch (e) { console.warn(e); }
      if (gid) startOnlineGame(gid); else { toast(t('ol.noRoom'), 2200); olRender('menu'); }
    };
    $('#olCode').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('#olJoin').click(); };
    Online.topPlayers(10).then(list => { const el = $('#olRank'); if (!el) return; el.innerHTML = list.length ? list.map((p, i) => `<div class="${p.me ? 'me' : ''}"><span>${i + 1}. ${olEsc(p.name)}</span><b>${p.rating}</b></div>`).join('') : `<div class="ol-note small">${t('ol.noRank')}</div>`; }).catch(() => {});
    return;
  }
  if (olView === 'search') {
    const s = olSearch || {};
    B.innerHTML = `<div class="ol-wait"><div class="ol-spin"></div><b>${t('ol.searching')}</b><small>${t('ol.searchInfo', { n: s.waiting || 0, w: s.window || 100, t: olFmtWait(s.wait || 0) })}</small>${olSearchTc(s)}</div>
      <div class="ol-sub">${t('ol.lobby', { n: olList.length })}</div>
      <div class="ol-list">${olList.map(p => `<div class="${p.me ? 'me' : ''}"><span>${olEsc(p.name)} <small>${olEsc(tcTag(p.tc))}</small>${p.game ? ' <small>' + t('ol.matched') + '</small>' : ''}</span><b>${p.rating}</b></div>`).join('')}</div>
      <div class="ol-acts"><button class="mbtn" id="olCancel">${t('ol.cancel')}</button></div>`;
    $('#olCancel').onclick = async () => { await Online.leaveLobby(); olRender('menu'); };
    return;
  }
  if (olView === 'room') {
    const R = Online.room; if (!R) { olView = 'menu'; olRender(); return; }
    olRoom = R.code;
    const url = location.origin + location.pathname + '?room=' + olRoom + (Online.mock ? '&mock=1' : '');
    const priv = Online.roomPriv;
    B.innerHTML = `<div class="ol-wait ${priv ? 'ol-closed' : 'ol-open'}"><span class="ol-lock">${t(priv ? 'ol.keyRoom' : 'ol.openRoom')}</span>${R.title ? `<b class="ol-rtitle">${olEsc(R.title)}</b>` : ''}<small>${t(priv ? 'ol.roomKey' : 'ol.roomCode')}</small><div class="ol-code" id="olRoomCode">${olRoom}</div><small class="ol-tcinfo">${t('ol.tcStart', { tc: tcName(Online.roomTc) })}</small><small>${t(priv ? 'ol.roomInfoKey' : 'ol.roomInfoOpen')}</small><small>${t('ol.roomKeep')} <b class="ol-left">${olLeftText()}</b></small></div>
      <div class="ol-acts ol-racts"><button class="mbtn" id="olBack">${t('ol.back')}</button><button class="mbtn warn" id="olCloseRoom">${t('ol.closeRoom')}</button><button class="mbtn" id="olCopy">${t('ol.copyLink')}</button></div>`;
    $('#olCopy').onclick = async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Chess', url }); else { await navigator.clipboard.writeText(url); toast(t('ol.linkCopied'), 1400); } } catch (e) {} };
  }
}
async function olStartSearch() {
  olSearch = { waiting: 0, window: 100, wait: 0, tc: olTc() }; olList = [];
  olRender('search');
  try {
    await Online.enterLobby({
      onList: list => { olList = list; if (olView === 'search') olRender(); },
      onStatus: s => { olSearch = s; if (olView === 'search') olRender(); },
      onMatched: gid => startOnlineGame(gid),
      tc: olTc(),
    });
  } catch (e) { console.warn(e); olRender('error'); }
}
async function olCreateRoom() {
  const title = olTitle();
  olRender('loading');
  try { olRoom = await Online.createRoom({ onMatched: olRoomMatched, priv: olRk() === 'key', tc: olTc(), title }); olRender('room'); }
  catch (e) { console.warn(e); toast(t('ol.error'), 2000); olRender('menu'); }
}
// closing the dialog cancels a rated-game search, but the own room stays open (closed with "close room", by a join, or after Online.ROOM_TTL)
$('#olClose').onclick = async () => { hideOverlay('#onlineOverlay'); if (olOn() && Online.uid) { try { await Online.leaveLobby(); } catch (e) {} dockRender(); } };
window.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#onlineOverlay').classList.contains('show')) { e.stopImmediatePropagation(); $('#olClose').click(); } }, true);
// ---- the own room (kept while the dialog is closed)
function olLeftText() { const r = olOn() && Online.room; return r ? (r.game ? t('ol.st.play') : t('ol.roomLeft', { t: fmtClock(r.left) })) : ''; }
function olMyRoomHtml() {
  const r = Online.room;
  if (!r) return `<div class="ol-sub">${t('ol.newRoom')}</div>${olRkSel()}<label class="ol-title"><small>${t('ol.roomTitle')}</small><input id="olRoomTitle" maxlength="24" placeholder="${olEsc(t('ol.roomTitlePh'))}" value="${olEsc(olTitleSaved())}"></label><div class="ol-acts"><button class="mbtn" id="olCreate">${t(olRk() === 'key' ? 'ol.createKey' : 'ol.createOpen')}</button></div>`;
  return `<div class="ol-sub">${t('ol.myRoom')}</div><div class="ol-myroom ${r.priv ? 'ol-closed' : 'ol-open'}"><span class="ol-lock">${t(r.priv ? 'ol.keyRoom' : 'ol.openRoom')}</span>${r.title ? `<b class="ol-rtitle">${olEsc(r.title)}</b>` : ''}<b class="ol-mcode">${r.code}</b><small>${olEsc(tcTag(r.tc))} · <span class="ol-left">${olLeftText()}</span></small></div>
    <p class="ol-note small">${t('ol.roomKeep')}</p><div class="ol-acts"><button class="mbtn go" id="olShowRoom">${t('ol.showRoom')}</button><button class="mbtn warn" id="olCloseRoom">${t('ol.closeRoom')}</button></div>`;
}
async function olShowRoom() { if (!Online.room) return; Online.extendRoom().catch(() => {}); olRender('room'); }
async function olCloseRoomNow() { if (!Online.room) return; try { await Online.closeRoom(); } catch (e) { console.warn(e); } }
$('#olBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('dk-join')) olJoin(b.dataset.code, b);
  else if (b.id === 'olShowRoom') olShowRoom();
  else if (b.id === 'olCloseRoom') olCloseRoomNow();
  else if (b.id === 'olBack') olRender('menu');
});
// someone joined the own room: start the game even when the dialog is closed (an AI game / lesson / puzzle in progress is left)
function olRoomMatched(gid) {
  const away = !$('#onlineOverlay').classList.contains('show');
  document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
  const again = net && net.done && net.game && net.game.post === 'again';
  startOnlineGame(gid, again ? t('ol.againGo') : away ? t('ol.roomJoined') : null);
}
function olOnRoom(ev, r, g) {
  if (ev === 'reopen') { toast(g ? olPostText(Object.assign({}, g, { host: Online.uid })) : t('ol.pReopen'), 3800); dockRender(); olRoomTick(); return; }
  if (ev === 'expired') toast(t('ol.roomExpired'), 3600);
  else if (ev === 'closed' && olView !== 'search' && olView !== 'loading') toast(t('ol.roomClosed'), 1800);
  else if (ev === 'gone') toast(t('ol.roomClosed'), 1800);
  if ((ev === 'closed' || ev === 'expired' || ev === 'gone') && $('#onlineOverlay').classList.contains('show') && (olView === 'menu' || olView === 'room')) olRender('menu');
  dockRender(); olRoomTick();
}
// remaining time of the own room (menu, room view, dock chip)
function olRoomTick() {
  const r = olOn() && Online.room, chip = $('#dkMyRoom'), btn = $('#dkRoom');
  if (btn) { const k = r ? 'ol.closeRoom' : 'ol.create'; if (btn.dataset.i18n !== k || btn.dataset.l !== LANG) { btn.dataset.i18n = k; btn.dataset.l = LANG; btn.textContent = t(k); btn.classList.toggle('warn', !!r); } }
  if (chip) { chip.classList.toggle('hidden', !r); if (r) { chip.textContent = (r.priv ? '🔒 ' : '🔓 ') + r.code + ' · ' + tcTag(r.tc) + ' · ' + (r.game ? t('ol.st.play') : fmtClock(r.left)); chip.title = t('ol.showRoom'); } }
  if (r) document.querySelectorAll('.ol-left').forEach(el => { el.textContent = olLeftText(); });
}
if (olOn()) { Online.onRoom(olOnRoom); setInterval(olRoomTick, 1000); }
// a reload during an online game keeps it: rejoin (and put the own room back) until the game is over
const OL_LIVE = 'chess-online-live';
function olLiveSave(gid) { try { const r = olOn() && Online.room; localStorage.setItem(OL_LIVE, JSON.stringify({ gid, room: r && r.game === gid ? { code: r.code, tc: r.tc, priv: r.priv, title: r.title } : null })); } catch (e) {} }
function olLiveClear() { try { localStorage.removeItem(OL_LIVE); } catch (e) {} }
setTimeout(async () => {
  let s = null; try { s = JSON.parse(localStorage.getItem(OL_LIVE) || 'null'); } catch (e) {}
  if (!s || !s.gid || !olOn()) return;
  try {
    await Online.init();
    const g = await Online.getGame(s.gid);
    if (!g || g.status !== 'play' || (g.b !== Online.uid && g.w !== Online.uid)) { olLiveClear(); return; }
    if (s.room) await Online.resumeRoom(Object.assign({ gid: s.gid }, s.room), { onMatched: olRoomMatched }).catch(e => console.warn(e));
    ['#newOverlay', '#resumeOverlay'].forEach(hideOverlay);
    startOnlineGame(s.gid, t('ol.resumed'));
  } catch (e) { console.warn(e); }
}, 0);

// the local game on the board (put back after spectating)
function olSnap() { return { moves: moves.slice(), cur, evals: evals.slice(), humanColor, mode: settings.mode, rgame, rs: localOver && localOver.mv === moves ? localOver.winner : 0 }; }
function olRestoreLocal(sv) {
  if (!sv || sv.mode === 'online') { newGame(); return; }
  settings.mode = sv.mode; moves = sv.moves; cur = sv.cur; evals = sv.evals; humanColor = sv.humanColor; rgame = sv.rgame || null;
  localOver = sv.rs ? { over: true, winner: sv.rs, why: 'resign', mv: moves } : null;
  if (rgame && !rgame.over) rgame.t = Date.now();
  startFen = null; reviewing = cur !== moves.length; hintList = null; sel = null; gameOverShown = gameOver(moves.length);
  orient(); drawSquares(); shownKey = ''; syncPieces(new Int8Array(128)); update(false); save(); afterPosition();
}
// stop following the online game before something else takes the board (spectators get their local game back)
function olDetach() { if (!net) return; if (net.spectate) olWatchStop(); else leaveOnlineGame(); }
// spec = room code: watch the game read-only (spectator) instead of playing it
function startOnlineGame(gid, intro, spec) {
  if (net && net.gid === gid) return;
  ['#onlineOverlay', '#resultOverlay', '#newOverlay', '#resumeOverlay', '#lessonOverlay', '#puzzleOverlay', '#rtConfirm'].forEach(hideOverlay);
  if (lesson || puzzle) exitSpecial();
  rtForfeit();
  const saved = spec ? (net ? (net.spectate ? net.saved : null) : olSnap()) : null;
  const keepFlip = !!(spec && net && net.spectate && settings.flip);
  leaveOnlineGame();
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); rvCancel(); rv = null; rvOpen = false; stopPlay(); thinking = 0; animating = false;
  rgame = null; settings.mode = 'online'; settings.flip = keepFlip;
  startFen = null; moves = []; cur = 0; reviewing = false; evals = []; hintList = null; gameOverShown = false; sel = null; closePromo();
  net = { gid, game: null, me: spec ? 0 : P1, opp: null, done: false, first: true, intro, spectate: !!spec, code: spec || null, saved, watchers: 0 };
  if (!spec) olLiveSave(gid);
  document.body.classList.add('in-online'); document.body.classList.remove('ol-over'); document.body.classList.toggle('in-watch', !!spec);
  net.unsub = spec ? Online.spectate(gid, onNetGame) : Online.watchGame(gid, onNetGame);
  net.wUnsub = Online.watchCount(gid, n => { if (net && net.gid === gid) { net.watchers = n; olWatchRender(); } });
  net.timer = setInterval(netTick, 250);
  orient(); drawSquares(); shownKey = ''; syncPieces(new Int8Array(128)); update(false);
  if (!spec) { toast(intro || t('ol.start'), intro ? 3200 : 1400); playChime(true); }
  mtab('game'); olWatchRender(); dockRender();
}
function leaveOnlineGame() {
  { const lb = document.getElementById('btnLobby'); if (lb) lb.classList.add('hidden'); }
  if (!net) return;
  if (!net.spectate) olLiveClear();
  net.unsub && net.unsub(); net.wUnsub && net.wUnsub(); clearInterval(net.timer);
  const wasOver = net.over;
  net = null; document.body.classList.remove('in-online', 'in-watch', 'ol-over'); olWatchRender(); olDrawSync();
  if (settings.mode === 'online') settings.mode = 'pvp';
  gameOverShown = gameOver(moves.length) || !!wasOver;
  if (olOn() && Online.uid) { const r = Online.room; Online.setPresence(r && !r.game ? 'room' : 'idle', { room: r && !r.game && !r.priv ? r.code : null }).catch(() => {}); }
  renderInfo(); save();
}
// leaving a live online game (another game, lessons, puzzles, a new search…) = resigning it
function olResignLeave() {
  if (!olLive()) return;
  const gid = net.gid, g = net.game;
  Online.resign(gid).then(() => g && Online.applyResult(gid, g, 0)).catch(e => console.warn(e));
  leaveOnlineGame(); update(false);
}
// server state changed: append the opponent's moves (checked with the engine), detect the end of the game
function onNetGame(g) {
  if (!net || !g) return;
  net.game = g;
  const spec = net.spectate, me = spec ? 0 : g.w === Online.uid ? P1 : P2, first = net.first;
  net.first = false;
  net.me = me; net.opp = spec ? null : me === P1 ? g.b : g.w;
  if (first) {
    if (!spec) { humanColor = me; orient(); drawSquares(); shownKey = ''; syncPieces(posAt(cur).pos.b); }
    olTcToast(g, spec ? net.intro || t('ol.watchStart') : (net.intro ? net.intro + ' · ' : '') + t('ol.youAre', { c: pname(me) }));
  }
  const ms = String(g.moves || '').split(' ').filter(Boolean), mine = ucisOf(moves);
  let reset = false;
  for (let i = 0; i < Math.min(ms.length, mine.length); i++) if (ms[i] !== mine[i]) { reset = true; break; }
  if (reset || (moves.length > ms.length && !net.pending)) { moves = []; evals = []; cur = 0; reviewing = false; reset = true; }
  const before = moves.length;
  for (const u of ms.slice(before)) {
    const m = Online.UCI_RE.test(u) ? posAt(moves.length).pos.fromUci(u) : 0;
    if (!m) { if (!net.warned) { net.warned = true; toast(t('ol.illegal'), 2500); } console.warn('illegal online move', u); break; }
    moves.push(m);
  }
  const added = moves.length - before;
  if (added || reset || first) {
    if (!reviewing) cur = moves.length;
    const anim = added === 1 && !reviewing && !first && !reset;
    if (anim) { animating = animOn(); setTimeout(() => { animating = false; boardEl.classList.toggle('can', canHumanPlay()); }, moveDur()); }
    update(anim);
  } else renderInfo();
  if (!spec && g.status === 'play' && ms.length === moves.length) netMarkOver();
  if (g.status !== 'play' && !net.done) finishOnline(g);
  olDrawSync();
  if (net && net.done) olAfter();
}
// a finished position on the board (mate, stalemate, repetition, 50 moves, material) is reported by either player
function netMarkOver() {
  if (!net || net.spectate || net.marking || net.done) return;
  const st = statusAt(moves.length); if (!st.over) return;
  net.marking = true;
  Online.markOver(net.gid, st.winner || 0, st.why, moves.length).catch(e => console.warn(e)).finally(() => { if (net) net.marking = false; });
}
const olSideToMove = g => (Online.moveCount(g.moves) % 2 ? 'b' : 'w');
// can this colour (1 / 2) still checkmate? (lone king, or king + one minor piece, cannot)
function canMate(p) {
  const { pos } = posAt(moves.length), c = p - 1; let minors = 0;
  for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const x = pos.b[s]; if (!x || (x >> 3) !== c) continue; const k = x & 7; if (k === 1 || k === 4 || k === 5) return true; if (k === 2 || k === 3) minors++; }
  return minors >= 2;
}
function olClocks() {
  if (!net) return;
  const g = net.game, live = !!(g && g.status === 'play' && !net.done), stm = g ? olSideToMove(g) : 'w', now = Online.now(), tc = Online.tcOf(g);
  for (const p of [P1, P2]) {
    const side = p === P1 ? 'w' : 'b', k = g ? Online.clockOf(g, side, live && side === stm && !net.pending, now) : { main: tc.main, left: tc.main, moving: false };
    const el = $('#count' + p), txt = fmtClock(Math.max(0, k.left));
    if (el.textContent !== txt) el.textContent = txt;
    el.classList.toggle('ol-clk', true); el.classList.toggle('ol-move', !!k.moving); el.classList.toggle('ol-low', !!k.moving && k.left <= 20000);
    // time signal: my own clock while it runs (not when watching); a new countdown every time it starts again
    if (window.CountTick && !net.spectate && p === net.me) { if (k.moving) CountTick.feed(k.left, 'ol'); else CountTick.reset('ol'); }
    const h = $('#hand' + p), lbl = '+' + Math.round(tc.inc / 1000) + 's';
    if (h.textContent !== lbl) h.textContent = lbl;
  }
}
function olClocksOff() { [1, 2].forEach(p => { const el = $('#count' + p); if (el) el.classList.remove('ol-clk', 'ol-move', 'ol-low'); }); }
function netTick() {
  olWatchRender();
  if (net && net.done) { olAfter(); return; }
  if (!net || !net.game) return;
  olClocks();
  const g = net.game; if (g.status !== 'play') return;
  const stm = olSideToMove(g), mine = net.me === P1 ? 'w' : 'b';
  // the opponent ran out of time (with a little grace for latency): claim the win (a draw if I cannot mate)
  if (!net.spectate && stm !== mine && !net.pending && !net.claiming && Online.clockOf(g, stm, true).left < -Online.GRACE) {
    net.claiming = true; Online.claimTimeout(net.gid, net.opp, !canMate(net.me)).catch(() => {}).finally(() => { if (net) net.claiming = false; });
  }
}
function netMove(m) {
  if (!olLive() || !net.game || net.game.status !== 'play' || net.pending || cur !== moves.length || toMoveAt(cur) !== net.me) { update(false); return; }
  const n = moves.length, uci = posAt(n).pos.uci(m);
  net.pending = true;
  playMove(m);
  const gid = net.gid;
  Online.sendMove(gid, n, uci).then(ok => {
    if (!net || net.gid !== gid) return; net.pending = false;
    if (!ok) { onNetGame(net.game); return; }      // rejected (race / flag fell / game over): resync with the server
    netMarkOver(); renderInfo();
  }).catch(e => { console.warn(e); if (!net) return; net.pending = false; toast(t('ol.error'), 2200); onNetGame(net.game); });
}
async function finishOnline(g) {
  net.done = true; document.body.classList.add('ol-over'); try { const _O = typeof ON !== 'undefined' && ON ? ON : window.Online; if (_O && _O.setPresence && net && !net.spectate && !net.spec) { const r = _O.room; _O.setPresence(r && !r.game ? 'room' : 'idle', { room: r && !r.game && !r.priv ? r.code : null }).catch(() => {}); } } catch (e) {}   // (2026-11-12: the game is over — 分析 opens, and the players list stops showing 対局中)
  if (!net.spectate) olLiveClear();
  const W = g.w, bst = statusAt(moves.length);
  let winner, why;
  if (g.status === 'resign') { winner = g.loser === W ? P2 : P1; why = 'resign'; }
  else if (g.status === 'timeout') { winner = g.draw ? 0 : g.loser === W ? P2 : P1; why = g.draw ? 'timeDraw' : 'time'; }
  else if (g.status === 'draw') { winner = 0; why = 'agree'; }          // draw offer accepted
  else { winner = typeof g.win === 'number' ? g.win : bst.over ? bst.winner || 0 : 0; why = g.reason || bst.why || 'mate'; }
  net.over = { over: true, winner, draw: !winner, why };
  gameOverShown = true; sel = null; closePromo();
  update(false); olClocks();
  const nameOf = p => (p === P1 ? g.wn : g.bn);
  const whyTxt = mine => why === 'resign' ? (mine ? t(g.loser === Online.uid ? 'ol.youResigned' : 'ol.oppResigned') : t('ol.wResign'))
    : why === 'time' ? (mine ? t(g.loser === Online.uid ? 'ol.youTimeout' : 'ol.oppTimeout') : t('ol.wTime'))
    : why === 'timeDraw' ? t('ol.timeDraw') : t('res.why.' + why);
  if (net.spectate) {        // spectators: who won and why (no rating change, no result dialog, nothing written)
    net.result = (winner ? t('ol.wWin', { c: pname(winner), n: nameOf(winner) }) : t('res.draw')) + ' · ' + whyTxt(false);
    toast(net.result, 4200); playChime(true); olWatchRender(); dockRender();
    return;
  }
  const score = !winner ? 0.5 : winner === net.me ? 1 : 0, gid = net.gid;
  try { if (window.GameRecord && moves.length) GameRecord.add({ mode: 'online', res: score === 1 ? 'w' : score === 0 ? 'l' : 'd', side: net.me - 1, opp: (net.me === P1 ? g.bn : g.wn) + ' (' + (net.me === P1 ? g.br : g.wr) + ')', key: 'ol:' + (net.me === P1 ? g.bn : g.wn), n: Math.ceil(moves.length / 2), why: whyTxt(true) }); } catch (e) {}
  // my own view of a game that ended on the board (null: the board is not finished here → the end is disputed, no rating change)
  const own = bst.over ? (!(bst.winner || 0) ? 0.5 : bst.winner === net.me ? 1 : 0) : null;
  let r = { old: Online.profile.rating, now: Online.profile.rating, rated: !!g.rated };
  try { r = await Online.applyResult(gid, g, score, own); } catch (e) { console.warn(e); }
  if (!net || net.gid !== gid) return;
  $('#resultDisc').innerHTML = winner ? `<div class="pdisc p${winner}"></div>` : '';
  $('#resultTitle').textContent = t(score === 1 ? 'res.youWin' : score === 0 ? 'ol.lose' : 'res.draw');
  { const lb = document.getElementById('btnLobby'); if (lb) { lb.textContent = olx('toLobby'); lb.classList.remove('hidden'); } }
  const diff = r.now - r.old;
  $('#resultSub').innerHTML = olEsc(whyTxt(true)) + '<br>' + t('res.sub', { n: Math.ceil(moves.length / 2) }) + '<br>' + (r.rated ? `<span class="rt-res">R ${r.old} → <b>${r.now}</b> (${rtD(diff)})</span>` : olEsc(r.note ? Online.secMsg(r.note) : t('ol.unrated')));
  showOverlay('#resultOverlay');
  playChime(score >= 0.5); if (score === 1) confetti();
  dockRender(); syncTouch();
}
// side-panel name: "you" tag + name (cut with … when long) + rating (always visible)
function olPName(el, p) {
  const g = net && net.game;
  if (!g) { el.classList.remove('pn'); el.textContent = '… · ' + pname(p); return; }
  const nm = p === P1 ? g.wn : g.bn, r = p === P1 ? g.wr : g.br, you = !net.spectate && p === net.me;
  const h = (you ? `<span class="pn-you">${olX(t('you'))}</span>` : '') + `<span class="pn-n">${olX(nm)}</span><span class="pn-r">${olX(r)}</span>`;
  el.classList.add('pn'); el.title = (you ? t('you') + ' · ' : '') + nm + ' (' + r + ') · ' + pname(p);
  if (el.innerHTML !== h) el.innerHTML = h;
}
$('#btnOnline').onclick = () => openOnline();
// a small yes / no dialog (shared with the rated-game confirmation)
function olConfirm(text, yes, fn) {
  $('#rtConfirmHead').textContent = t('ol.title'); $('#rtConfirmText').textContent = text; $('#rtConfirmYes').textContent = yes;
  showOverlay('#rtConfirm');
  $('#rtConfirmYes').onclick = () => { hideOverlay('#rtConfirm'); fn(); };
}
// buttons that leave a live online game ask first (the game is then resigned)
const OL_GUARD = '#btnNew, #btnLesson, #btnPuzzle, #btnStart, #dkAuto, .dk-join, #olAuto, #olJoin, #btnPaste';
let olPass = false;
document.addEventListener('click', e => {
  if (olPass || !olLive()) return;
  const b = e.target.closest && e.target.closest(OL_GUARD); if (!b || b.disabled) return;
  e.preventDefault(); e.stopImmediatePropagation();
  olConfirm(t('ol.leaveQ'), t('ol.leaveYes'), () => {
    olResignLeave();
    if (b.id === 'btnNew') { openNewDialog(); return; }
    olPass = true; try { b.click(); } finally { olPass = false; }
  });
}, true);

// ====================================================================== online dock (PC: bar at the bottom / phone: "online" tab)
const dock = { on: false, open: false, players: [], rooms: [], lobby: [], rank: [], unsub: [] };
const OL_ST = { idle: 'ol.st.idle', lobby: 'ol.st.lobby', room: 'ol.st.room', play: 'ol.st.play', watch: 'ol.st.watch' };
function dockRender() {
  if (window.ChessSync) accRender();     // (defined further down; not before the page script has run)
  if (!dock.on) return;
  const me = Online.profile;
  $('#dkStat').textContent = t('ol.dockStat', { n: dock.players.length, w: dock.lobby.length, r: dock.rooms.length });
  $('#mtCount').textContent = dock.players.length ? String(dock.players.length) : '';
  const tcEl = $('#dkTc'); if (tcEl.dataset.l !== LANG) tcEl.outerHTML = olTcSel('dk-tc').replace('class="ol-tc dk-tc"', 'class="ol-tc dk-tc" id="dkTc" data-l="' + LANG + '"');
  if (!dock.editing) $('#dkMe').innerHTML = me ? `<button class="dk-name" title="${olEsc(t('ol.rename'))}">${olEsc(me.name)} <span>✎</span></button> <b>R ${me.rating}</b>` + (net && net.spectate ? ` · ${t('ol.st.watch')}` : net && !net.done && net.game ? ` · ${t('ol.st.play')}` : olView === 'search' && $('#onlineOverlay').classList.contains('show') ? ` · ${t('ol.st.lobby')}` : Online.room ? ` · ${t('ol.st.room')}` : '') : '';
  $('#dkPlayers').innerHTML = dock.players.length ? dock.players.map(p => `<div class="${p.me ? 'me' : ''}"><span>${olEsc(p.name)} <small class="st st-${olEsc(p.st || 'idle')}">${t(OL_ST[p.st] || 'ol.st.idle')}</small></span><b>${p.rating ?? ''}</b></div>`).join('') : `<div class="ol-note small">${t('ol.nobody')}</div>`;
  $('#dkRooms').innerHTML = olRoomRows(dock.rooms);
  $('#dkRank').innerHTML = dock.rank.length ? dock.rank.map((p, i) => `<div class="${p.me ? 'me' : ''}"><span>${i + 1}. ${olEsc(p.name)}</span><b>${p.rating}</b></div>`).join('') : `<div class="ol-note small">${t('ol.noRank')}</div>`;
}
async function dockStart() {
  if (dock.on || !olOn()) return;
  try { await Online.init(); } catch (e) { console.warn(e); $('#dkStat').textContent = t('ol.error'); return; }
  if (dock.on) return;
  dock.on = true;
  Online.setPresence(net && net.spectate ? 'watch' : net && !net.done ? 'play' : 'idle').catch(() => {});
  dock.unsub.push(Online.watchPresence(l => { dock.players = l; dockRender(); }));
  dock.unsub.push(Online.watchRooms(l => { dock.rooms = l; dockRender(); }));
  dock.unsub.push(Online.watchLobby(l => { dock.lobby = l; dockRender(); }));
  const rk = () => Online.topPlayers(10).then(l => { dock.rank = l; dockRender(); }).catch(() => {});
  rk(); setInterval(rk, 60000);
  dockRender();
}
function dockToggle(open) { dock.open = open ?? !dock.open; document.body.classList.toggle('dock-open', dock.open); $('#dkToggle').textContent = dock.open ? '▼' : '▲'; }
$('#dkToggle').onclick = () => dockToggle();
$('#dkMe').addEventListener('click', e => {
  const b = e.target.closest('.dk-name'); if (!b || !Online.profile) return;
  e.stopPropagation();
  dock.editing = true;
  $('#dkMe').innerHTML = `<input class="dk-input" maxlength="16" value="${olEsc(Online.profile.name)}" aria-label="name"><button class="dk-btn dk-ok">${t('ol.save')}</button>`;
  const inp = $('#dkMe .dk-input'); inp.focus(); inp.select();
  const done = async ok => {
    if (!dock.editing) return; dock.editing = false;
    if (ok) { try { const n = await Online.setName(inp.value); syncTouch(); toast(t('ol.renamed', { n }), 1400); const f = $('#olName'); if (f) f.value = n; } catch (_) {} }
    dockRender();
  };
  inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') done(true); else if (ev.key === 'Escape') done(false); });
  inp.addEventListener('click', ev => ev.stopPropagation());
  $('#dkMe .dk-ok').addEventListener('click', ev => { ev.stopPropagation(); done(true); });
  inp.addEventListener('blur', () => setTimeout(() => { if (dock.editing && document.activeElement !== $('#dkMe .dk-ok')) done(true); }, 150));
});
$('#dock .dock-bar').addEventListener('click', e => { if (!e.target.closest('button') && !e.target.closest('input')) dockToggle(); });
$('#dkAuto').onclick = async () => { await openOnline(); if (olOn() && Online.uid) olStartSearch(); };
$('#dkRoom').onclick = async () => {
  if (olOn() && Online.room) { olCloseRoomNow(); return; }
  await openOnline(); const c = $('#olCreate'); if (c) c.scrollIntoView({ block: 'center' });
};
$('#dkMyRoom').onclick = async () => { await openOnline(); if (Online.room) olShowRoom(); };
$('#dock').addEventListener('click', e => { const b = e.target.closest('.dk-join'); if (b) olJoin(b.dataset.code, b); });
// phone tabs
function mtab(v) { document.body.classList.toggle('mtab-online', v === 'online'); $('#mtabs').querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.t === v)); if (v === 'online') dockStart(); }
$('#mtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mtab(b.dataset.t); });
if (!olOn()) document.body.classList.add('no-online');   // the dock connects after a moment (see the Google link section)
$('#langSel').addEventListener('change', () => { olRoomTick(); dockRender(); chatRender(); if ($('#onlineOverlay').classList.contains('show')) olRender(); });

// ---- after a room game: either player may ask for a rematch (the other has Online.REMATCH_MS to answer); otherwise the guest
// leaves (declined / no answer / left the result screen) and the host's room takes entrants again. Rated games are not affected.
function olRoomGame(g) { return !!(g && g.room && !g.rated); }
function olPostText(g) {        // why the guest left, from the point of view of this player
  const me = Online.uid, host = g.host === me;
  const by = g.post === 'no' ? ((g.again && g.again.by === me) ? 'opp' : 'me') : null;
  if (host) return (g.post === 'no' ? t(by === 'me' ? 'ol.pNoMe' : 'ol.pNoOpp') + ' · ' : g.post === 'timeout' ? t('ol.pTimeout') + ' · ' : g.post === 'left' ? t('ol.pLeft') + ' · ' : '') + t('ol.pReopen');
  return (g.post === 'no' ? t(by === 'me' ? 'ol.pNoMe' : 'ol.pNoOpp') + ' · ' : g.post === 'timeout' ? t('ol.pTimeout') + ' · ' : g.post === 'host' ? t('ol.pHost') + ' · ' : '') + t('ol.pOut');
}
function olAfter() {
  const box = $('#olAgain'), btn = $('#btnAgain');
  const g = net && net.done && net.game;
  if (net && net.spectate) {      // spectator: follow the rematch, or stay on the final position
    box.classList.add('hidden');
    if (!g) return;
    if (g.next) { if (net.gid !== g.next) startOnlineGame(g.next, t('ol.watchNext'), net.code); return; }
    if (g.post && g.post !== 'again' && !net.note) { net.note = t('ol.watchEnd'); toast(net.note, 3200); olWatchRender(); }
    return;
  }
  if (!olRoomGame(g)) { box.classList.add('hidden'); btn.disabled = false; return; }
  const me = Online.uid, gid = net.gid;
  if (g.next) { if (net.gid !== g.next) startOnlineGame(g.next, t('ol.againGo')); return; }
  if (g.post && g.post !== 'again' && !net.postSeen) {
    net.postSeen = true;
    if (g.host !== me) { toast(olPostText(g), 3800); Online.setPresence(Online.room ? 'room' : 'idle', { room: Online.room && !Online.room.priv ? Online.room.code : null }).catch(() => {}); }
  }
  const pending = g.again && !g.post;
  const left = pending ? Math.max(0, Math.ceil((Online.REMATCH_MS - (Online.now() - g.again.t)) / 1000)) : 0;
  if (pending && left <= 0 && !net.expiring) { net.expiring = true; Online.expireRematch(gid).catch(() => {}).finally(() => { if (net) net.expiring = false; }); }
  let h = '', muted = false;
  if (g.post === 'again') h = `<span>${olX(t('ol.againGo'))}</span>`;
  else if (g.post) { h = `<span>${olX(olPostText(g))}</span>`; muted = true; }
  else if (pending && g.again.by === me) h = `<span>${olX(t('ol.againWait', { s: '\u0001' })).replace('\u0001', `<b class="cd">${left}</b>`)}</span>`;
  else if (pending) h = `<span>${olX(t('ol.againAsk', { s: '\u0001' })).replace('\u0001', `<b class="cd">${left}</b>`)}</span><button class="mbtn" id="olAgainNo">${olX(t('ol.againNo'))}</button><button class="mbtn go" id="olAgainYes">${olX(t('ol.againYes'))}</button>`;
  box.classList.toggle('hidden', !h); box.classList.toggle('muted', muted);
  if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; }
  btn.disabled = !!(pending && g.again.by === me) || g.post === 'again';
}
$('#olAgain').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !net || !net.done) return;
  if (b.id === 'olAgainYes' || b.id === 'olAgainNo') { b.disabled = true; Online.answerRematch(net.gid, b.id === 'olAgainYes').catch(() => {}); }
});
// leaving the result screen of a room game in any way (view board, outside click, Esc, new game, …): the guest leaves the room,
// the host stays in it but offers no rematch (the guest is told and leaves)
new MutationObserver(() => {
  const shown = $('#resultOverlay').classList.contains('show');
  if (shown) { if (net && net.done) net.resShown = true; else { $('#olAgain').classList.add('hidden'); $('#btnAgain').disabled = false; } return; }
  const g = net && net.done && net.resShown && !net.spectate && net.game;
  if (!olRoomGame(g) || g.post || g.next) return;
  Online.setPost(net.gid, g.host === Online.uid ? 'host' : 'left').catch(() => {});
}).observe($('#resultOverlay'), { attributes: true, attributeFilter: ['class'] });

// ---- spectating the game of an OPEN room (read-only; follows rematches). net.spectate: no moves, no result / rating / rematch / room
// writes, no resume after a reload. The only write is the spectator count (Online.spectate); players see "N watching" as well.
function olWatchRender() {
  const el = $('#olWatch'); if (!el) return;
  const n = (net && net.watchers) || 0, spec = !!(net && net.spectate);
  let h = '';
  if (spec) {
    h = (net.result || net.note ? `<span class="wr">${olX(net.result || '')}${net.note ? `<small>${olX(net.note)}</small>` : ''}</span>` : '')
      + `<span class="wl">👁 ${olX(t('ol.st.watch'))}</span><span class="wi">${n ? olX(t('ol.watchers', { n })) : ''}</span>`
      + `<button type="button" id="olWatchFlip">${olX(t('ol.flip'))}</button>`
      + `<button type="button" class="warn" id="olWatchStop">${olX(t('ol.watchStop'))}</button>`;
  } else if (net && n) h = `<span class="wi">👁 ${olX(t('ol.watchers', { n }))}</span>`;
  el.classList.toggle('hidden', !h); el.classList.toggle('pl', !!h && !spec);
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
}
async function olWatchRoom(code, btn) {
  if (olLive()) { toast(t('ol.watchBusy'), 2200); return; }
  if (btn) btn.disabled = true;
  let gid = null; try { await Online.init(); gid = await Online.roomGameOf(code); } catch (e) { console.warn(e); }
  if (btn) btn.disabled = false;
  if (!gid) { toast(t('ol.noWatch'), 2200); return; }
  mtab('game');
  if (net && net.spectate && net.gid === gid) { hideOverlay('#onlineOverlay'); return; }
  startOnlineGame(gid, null, code);
}
// "stop watching": back to the local game that was on the board before watching
function olWatchStop() {
  if (!net || !net.spectate) return;
  const sv = net.saved; settings.flip = false; leaveOnlineGame(); olRestoreLocal(sv);
  dockRender();
}
document.addEventListener('click', e => {
  const b = e.target.closest('.dk-watch, #olWatchStop, #olWatchFlip'); if (!b) return;
  e.stopPropagation();
  if (b.id === 'olWatchStop') olWatchStop();
  else if (b.id === 'olWatchFlip') { if (window.FlipBtn) FlipBtn.toggle(); }
  else olWatchRoom(b.dataset.code, b);
}, true);

// ---- public chat: one room shared by everyone online in this game (latest Online.CHAT_N messages; no private messages)
const chat = { list: [], seen: -1, unsub: null };
const olCoarse = () => matchMedia('(pointer: coarse)').matches;
function chatVisible() { return document.body.classList.contains('mtab-online') || !olCoarse(); }
function chatShown() { return dock.on && !document.body.classList.contains('no-online') && (!olCoarse() || document.body.classList.contains('mtab-online')); }
function chatStart() {
  if (chat.unsub || !window.Online || !Online.uid) return;
  chat.unsub = Online.watchChat(l => {
    const top = l.length ? l[l.length - 1].n : 0;
    chat.list = l;
    if (chat.seen < 0 || chatVisible()) chat.seen = top;      // history present on arrival is not "unread"
    chatRender();
  });
}
function chatTime(ts) { if (typeof ts !== 'number') return ''; const d = new Date(ts); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }
function chatRender() {
  const el = $('#dkChat'), inp = $('#dkChatIn'); if (!el || !olOn()) return;
  if (inp && inp.dataset.l !== LANG) { inp.dataset.l = LANG; inp.placeholder = matchMedia('(hover: hover) and (pointer: fine)').matches ? t('ol.chatPh') : t('ol.chatPh').split(' · ')[0]; inp.setAttribute('aria-label', t('ol.chat')); $('#dkChatSend').textContent = t('ol.chatSend'); $('#dkChatHead').title = t('ol.chatNote'); }
  const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  const h = chat.list.length ? chat.list.map(m => `<div class="cm${m.me ? ' me' : ''}"><b>${olX(m.name)}</b><span>${olX(m.text)}</span><time>${chatTime(m.t)}</time></div>`).join('')
    : `<div class="ol-note small">${olX(t('ol.chatEmpty'))}<br>${olX(t('ol.chatNote'))}</div>`;
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; if (bottom || chat.toBottom) el.scrollTop = el.scrollHeight; chat.toBottom = false; }
  const n = chat.list.filter(m => m.n > chat.seen && !m.me).length, badge = $('#dkUnread'), mt = $('#mtChat');
  badge.classList.toggle('hidden', !n); badge.querySelector('b').textContent = n > 9 ? '9+' : String(n);
  const last = chat.list[chat.list.length - 1]; badge.title = last ? last.name + ': ' + last.text : '';
  if (mt) mt.textContent = n ? '💬' + (n > 9 ? '9+' : n) : '';
  const st = $('#mtStrip');
  if (st) { const hs = chat.list.length ? chat.list.slice(-2).map(m => `<div class="${m.me ? 'me' : ''}"><b>${olX(m.name)}</b>${olX(m.text)}</div>`).join('') : `<div class="empty">💬 ${olX(t('ol.chat'))} · ${olX(t('ol.chatEmpty'))}</div>`; if (st.dataset.h !== hs) { st.dataset.h = hs; st.innerHTML = hs; } }
}
function chatSeen() { if (chatVisible() && chat.list.length) { const top = chat.list[chat.list.length - 1].n; if (top !== chat.seen) { chat.seen = top; chatRender(); } } }
new MutationObserver(chatSeen).observe(document.body, { attributes: true, attributeFilter: ['class'] });
// open the chat (PC: unfold the dock, phone: online tab) and put the cursor in the input
function chatOpen(focus) {
  if (olCoarse()) { if (!document.body.classList.contains('mtab-online')) mtab('online'); }
  else if (!dock.open) dockToggle(true);
  chatStart();
  const el = $('#dkChat'); chat.toBottom = true; el.scrollTop = el.scrollHeight;
  if (focus) { const inp = $('#dkChatIn'); inp.focus({ preventScroll: true }); chatKeep(); }
  else if (olCoarse()) $('#dkChatForm').scrollIntoView({ block: 'end', behavior: 'smooth' });
}
// phones: keep the input above the on-screen keyboard
function chatKeep() {
  if (!olCoarse()) return;
  const vv = window.visualViewport;
  document.body.style.setProperty('--kb', vv ? Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px' : '0px');
  setTimeout(() => { if (document.activeElement === $('#dkChatIn')) $('#dkChatForm').scrollIntoView({ block: 'end' }); }, 250);
}
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (document.activeElement === $('#dkChatIn')) chatKeep(); else document.body.style.setProperty('--kb', '0px'); });
async function chatSend() {
  const inp = $('#dkChatIn'), v = inp.value;
  if (!v.trim()) return false;
  if (!Online.uid) { try { await Online.init(); } catch (e) { toast(t('ol.error'), 1600); return false; } }
  const r = await Online.sendChat(v);
  if (r.ok) { inp.value = ''; chat.toBottom = true; return true; }
  toast(t(r.why === 'rate' ? 'ol.chatWait' : 'ol.error'), 1600);
  return false;
}
// Enter on an empty chat field closes the online box (PC) / leaves the field (phone)
$('#dkChatForm').addEventListener('submit', e => { e.preventDefault(); const inp = $('#dkChatIn'); if (!inp.value.trim()) { inp.value = ''; inp.blur(); if (!olCoarse()) dockToggle(false); return; } chatSend(); if (olCoarse()) inp.focus({ preventScroll: true }); });
$('#dkChatIn').addEventListener('keydown', e => {
  e.stopPropagation();                        // typing never reaches the board / record shortcuts
  if (e.key === 'Escape') { e.preventDefault(); e.target.blur(); return; }
  if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
  e.preventDefault();
  if (!e.target.value.trim() && !olCoarse()) { e.target.blur(); dockToggle(false); return; }   // empty: fold the online box away again
  chatSend(); if (!olCoarse()) e.target.blur();   // back to the board: game keys work again
});
$('#dkChatIn').addEventListener('focus', () => { chatStart(); chatKeep(); });
$('#dkChatIn').addEventListener('blur', () => document.body.style.setProperty('--kb', '0px'));
$('#mtStrip').addEventListener('click', () => chatOpen(true));
$('#dkUnread').addEventListener('click', e => { e.stopPropagation(); chatOpen(!olCoarse()); });
// Enter anywhere (not in a field, no dialog open) = type in the chat
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  const tg = e.target; if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable="true"]')) return;
  if (document.querySelector('.overlay.show') || !chatShown()) return;
  e.preventDefault(); chatOpen(true);
});
if (olOn()) setInterval(() => { if (dock.on) chatStart(); }, 1000);
// a different account (Google switch / sign-out) is a different "me"
if (olOn()) Online.onAuth(() => { if (chat.unsub) { chat.unsub(); chat.unsub = null; } chatStart(); });

// ====================================================================== Google link (ported from Dots & Boxes): account box in the dock / online tab
const GLOGO = '<svg class="glogo" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>';
{ const s = $('#pfGoogle .glogo-slot'); if (s) s.outerHTML = GLOGO; }
const olOk = () => {};
// Google sign-in errors in words the user can act on
function authErrText(e) {
  const c = (e && (e.code || e.message)) || '';
  if (/unauthorized-domain/.test(c)) return t('err.domain', { d: location.hostname });
  if (/operation-not-allowed|admin-restricted-operation/.test(c)) return t('err.provider');
  if (/referer|referrer|API_KEY_HTTP_REFERRER_BLOCKED|requests-from-referer/i.test(c)) return t('err.referrer', { d: location.origin });
  if (/api-key-not-valid|invalid-api-key/.test(c)) return t('err.apikey');
  if (/network-request-failed|load https/.test(c)) return t('err.network');
  if (/popup-blocked/.test(c)) return t('err.popup');
  if (/not-configured/.test(c)) return t('ol.setup');
  if (/configuration-not-found/.test(c)) return t('err.config');
  return t('sync.err') + (c ? ' (' + c + ')' : '');
}
const authCancelled = e => e && /popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(e.code || '');
function mtabIfPhone() { if (olCoarse()) mtab('online'); }
function accRender() {
  if (!olOn()) return;
  const acc = Online.account(), box = $('#dkAcc'), g = $('#dkG');
  const gh = acc ? `${GLOGO}<span>✓ ${olEsc(acc.email || acc.name)}</span>` : `${GLOGO}<span>${olEsc(t('sync.link'))}</span>`;
  if (g.dataset.h !== gh) { g.dataset.h = gh; g.innerHTML = gh; }
  g.classList.toggle('on', !!acc); g.title = acc ? t('sync.on', { e: acc.email || acc.name }) : t('sync.desc');
  const h = acc
    ? `<p class="ol-note">${olEsc(t('sync.on', { e: acc.email || acc.name }))}${acc.name && acc.email ? '<br><small>' + olEsc(acc.name) + '</small>' : ''}</p><p class="ol-note small" id="accLast">${olEsc(syncLastText())}</p><div class="ol-acts"><button class="dk-btn" id="accNow">${olEsc(t('sync.now'))}</button><button class="dk-btn warn" id="accOut">${olEsc(t('sync.logout'))}</button></div>`
    : `<p class="ol-note">${olEsc(t('sync.desc'))}</p><div class="ol-acts"><button class="dk-btn gbtn" id="accIn">${GLOGO}${olEsc(t('sync.google'))}</button></div>`;
  if (box.dataset.h === h) return;
  box.dataset.h = h; box.innerHTML = h;
  const a = $('#accIn'); if (a) a.onclick = () => googleLink();
  const n = $('#accNow'); if (n) n.onclick = () => syncNow(false);
  const o = $('#accOut'); if (o) o.onclick = () => olConfirm(t('sync.logoutQ'), t('sync.logout'), async () => {
    if (olLive()) olResignLeave();
    await syncPush(); try { await Online.logout(); } catch (e) { console.warn(e); }
    olAfterAuth(); toast(t('sync.out'), 1800);
  });
}
$('#dkG').onclick = e => { e.stopPropagation(); if (Online.account()) { dockToggle(true); mtabIfPhone(); } else googleLink(); };
// after a Google switch / sign-out: this page is a different player now (presence, dock, open dialog)
function olAfterAuth() {
  if (dock.on) Online.setPresence(net && net.spectate ? 'watch' : 'idle', { room: null }).catch(() => {});
  dock.rank = []; if (dock.on) Online.topPlayers(10).then(l => { dock.rank = l; dockRender(); }).catch(() => {});
  if ($('#onlineOverlay').classList.contains('show') && (olView === 'menu' || olView === 'room' || olView === 'search')) olRender('menu');
  dockRender();
}
let gBusy = false;
async function googleLink() {
  if (!olOn() || gBusy) return false;
  if (olLive()) { toast(t('sync.notNow'), 2000); return false; }
  gBusy = true;
  try {
    const r = await Online.google();
    await syncNow(true);
    toast(r.switched ? t('sync.switched') : t('sync.linked'), 2200);
    dockStart(); olAfterAuth();
    return true;
  } catch (e) {
    if (!authCancelled(e)) { console.warn(e); olConfirm(authErrText(e), 'OK', olOk); }
    return false;
  } finally { gBusy = false; dockRender(); }
}

// ====================================================================== cloud sync of local progress (sync/<uid> = {d, t}), as on the Dots & Boxes page
// d = JSON of a snapshot: ls lessons {id: {best, clear}}, pz puzzles {key: stars}, op openings {id: {best, pass}}, ru rules seen,
// dy daily puzzle {last, streak, best, days{date: 1 | 'h'}}, rd rated games vs the AI {r, n, w, l, d, hist, pl},
// set settings (+ setT), nm online name (+ nmT), rt online rating (+ rtT; the server record itself is carried by Online.google()).
// Not synced: the game on the board, a live online game (chess-online-live), room / time-control choices, mock data.
// Merge: progress is united (best = max, clear / pass = or, stars = max), daily days united and the streak recomputed,
// rated record: the one with the newer last game (else more games), settings / name: newest change wins.
const ChessSync = (() => {
  const META = 'chess-sync-meta', RU_KEY = 'aicoding-chess-rules-seen';
  const SET_KEYS = ['anim', 'sound', 'hint', 'eval', 'last', 'threat', 'skin', 'pcs', 'coach', 'level', 'level2', 'lvv', 'style', 'color', 'lang', 'pro'];
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const prevDay = s => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() - 1); return ymd(d); };
  const setOf = () => { const o = {}; SET_KEYS.forEach(k => { if (settings[k] !== undefined) o[k] = settings[k]; }); o.lang = LANG; return o; };
  // the current local state; a value that changed since the last snapshot gets the current time
  function snapshot(now) {
    now = now || Date.now();
    let m = get(META, null);
    const fresh = !m; m = m || {};
    const set = setOf();
    const nm = (Online.profile && Online.profile.name) || Online.localName() || '';
    const rt = Online.profile ? Online.profile.rating : null;
    const stamp = (key, val) => { const h = JSON.stringify(val); if (m[key + 'H'] !== h) { m[key + 'H'] = h; m[key + 'T'] = fresh ? 1 : now; } return m[key + 'T'] || 1; };
    let ru = false; try { ru = !!localStorage.getItem(RU_KEY); } catch (e) {}
    const d = {
      v: 1,
      ls: get(LS_STORE, {}), pz: get(PZ_STORE, {}), op: get(OP_STORE, {}), ru,
      dy: get(DAILY_STORE, { last: '', streak: 0, best: 0, days: {} }),
      rd: get(RT_STORE, null),
      set, setT: stamp('set', set), nm, nmT: stamp('nm', nm), rt, rtT: stamp('rt', rt),
    };
    put(META, m);
    return d;
  }
  function mergeRec(a, b) {        // {id: {best, clear | pass}}
    const o = Object.assign({}, a || {});
    for (const k in (b || {})) {
      const x = o[k], y = b[k];
      if (!x || typeof x !== 'object') { o[k] = y; continue; }
      if (!y || typeof y !== 'object') continue;
      const z = Object.assign({}, x, y, { best: Math.max(+x.best || 0, +y.best || 0) });
      if ('clear' in x || 'clear' in y) z.clear = !!(x.clear || y.clear);
      if ('pass' in x || 'pass' in y) z.pass = !!(x.pass || y.pass);
      o[k] = z;
    }
    return o;
  }
  function mergeStars(a, b) { const o = Object.assign({}, a || {}); for (const k in (b || {})) o[k] = Math.max(starVal(o[k]), starVal(b[k])); return o; }
  function mergeDaily(a, b) {
    a = a || {}; b = b || {};
    const days = Object.assign({}, a.days || {});
    for (const k in (b.days || {})) days[k] = days[k] === 1 || b.days[k] === 1 ? 1 : (days[k] || b.days[k]);
    const last = [a.last || '', b.last || '', ...Object.keys(days)].sort().pop() || '';
    let streak = 0;
    if (last) { for (let d = last; days[d]; d = prevDay(d)) streak++; }
    if (a.last === last) streak = Math.max(streak, a.streak || 0);
    if (b.last === last) streak = Math.max(streak, b.streak || 0);
    return { last, streak, best: Math.max(a.best || 0, b.best || 0, streak), days };
  }
  const rdTime = x => { const h = x && Array.isArray(x.hist) ? x.hist : []; const l = h[h.length - 1]; return (l && +l.t) || 0; };
  const rdGames = x => (x && (+x.n || 0)) || 0;
  function mergeRated(a, b) {
    if (!a || typeof a.r !== 'number') return b && typeof b.r === 'number' ? b : (a || null);
    if (!b || typeof b.r !== 'number') return a;
    const ta = rdTime(a), tb = rdTime(b);
    if (ta || tb) return tb > ta ? b : a;
    return rdGames(b) > rdGames(a) ? b : a;
  }
  const newer = (a, b, key) => ((b[key + 'T'] || 0) > (a[key + 'T'] || 0) ? b : a);
  function merge(L, C) {
    if (!C) return L; if (!L) return C;
    const s = newer(L, C, 'set'), n = newer(L, C, 'nm'), r = newer(L, C, 'rt');
    return {
      v: 1,
      ls: mergeRec(L.ls, C.ls), pz: mergeStars(L.pz, C.pz), op: mergeRec(L.op, C.op), ru: !!(L.ru || C.ru),
      dy: mergeDaily(L.dy, C.dy), rd: mergeRated(L.rd, C.rd),
      set: Object.assign({}, s.set), setT: s.setT || 0,
      nm: n.nm || L.nm || C.nm || '', nmT: n.nmT || 0,
      rt: r.rt != null ? r.rt : (L.rt != null ? L.rt : C.rt), rtT: r.rtT || 0,
    };
  }
  // write a merged snapshot back to this device
  function apply(d) {
    put(LS_STORE, d.ls || {}); put(PZ_STORE, d.pz || {}); put(OP_STORE, d.op || {});
    if (d.ru) { try { localStorage.setItem(RU_KEY, '1'); } catch (e) {} }
    if (d.dy) { put(DAILY_STORE, d.dy); daily.last = d.dy.last || ''; daily.streak = d.dy.streak || 0; daily.best = d.dy.best || 0; daily.days = Object.assign({}, d.dy.days || {}); }
    if (d.rd) put(RT_STORE, d.rd);
    const m = get(META, null) || {};
    const langWas = LANG;
    if (d.set) {
      SET_KEYS.forEach(k => { if (k !== 'lang' && d.set[k] !== undefined) settings[k] = d.set[k]; });
      if (d.set.lvv !== 2) { settings.level = lvMap(settings.level); settings.level2 = lvMap(settings.level2); settings.lvv = 2; }
      let lang = d.set.lang && SUPPORTED.includes(d.set.lang) ? d.set.lang : LANG;
      m.setH = JSON.stringify(Object.assign(setOf(), { lang })); m.setT = d.setT || 1;
      if (lang !== langWas) { const sel = $('#langSel'); sel.value = lang; sel.dispatchEvent(new Event('change')); }
      applySkin();
    }
    if (d.nm) { m.nmH = JSON.stringify(d.nm); m.nmT = d.nmT || 1; if (Online.ready && Online.profile.name !== d.nm) Online.setName(d.nm).then(() => dockRender()).catch(() => {}); else { try { localStorage.setItem('chess-online-name', d.nm); } catch (e) {} } }
    m.rtH = JSON.stringify(d.rt); m.rtT = d.rtT || 1;
    put(META, m);
    save(); renderInfo();
  }
  return { snapshot, merge, apply, mergeDaily, mergeRated };
})();
window.ChessSync = ChessSync;
let syncing = false, lastPushed = '', syncLast = 0;
const signedIn = () => !!(olOn() && Online.ready && Online.account());
const syncStrip = d => JSON.stringify(Object.assign({}, d, { t: undefined }));
function syncLastText() { return syncLast ? t('sync.last', { t: new Date(syncLast).toLocaleTimeString(LANG, { hour: '2-digit', minute: '2-digit' }) }) : ''; }
async function syncPush() {
  if (!signedIn()) return;
  const d = ChessSync.snapshot(), s = syncStrip(d);
  try { await Online.push(JSON.stringify(d)); lastPushed = s; syncLast = Date.now(); } catch (e) { console.warn(e); }
}
async function syncNow(quiet) {
  if (!signedIn() || syncing) return;
  syncing = true;
  try {
    const local = ChessSync.snapshot();
    const c = await Online.pull();
    let merged = local;
    if (c && c.d) { try { merged = ChessSync.merge(local, JSON.parse(c.d)); } catch (e) { console.warn(e); } }
    ChessSync.apply(merged);
    syncing = false;
    await syncPush();
    if (!quiet) toast(t('sync.done'), 1400);
  } catch (e) { console.warn(e); if (!quiet) olConfirm(authErrText(e), 'OK', olOk); }
  syncing = false;
  accRender();
}
// local changes are pushed a few seconds later (polling keeps the rest of the page untouched)
let syncT = 0;
function syncTouch() { clearTimeout(syncT); syncT = setTimeout(() => { if (signedIn() && !syncing && syncStrip(ChessSync.snapshot()) !== lastPushed) syncPush(); }, 3000); }
if (olOn()) {
  setInterval(syncTouch, 20000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) syncPush(); else if (signedIn()) syncNow(true); });
  Online.onAuth(() => dockRender());
}

// ====================================================================== first visit: online name + optional Google link (only while online play is available)
const PF_KEY = 'chess-profile-asked';
const pfAsked = () => { try { return !!(localStorage.getItem(PF_KEY) || localStorage.getItem('atlas-profile-asked')); } catch (e) { return true; } };   // (asked once for all the games of the site)
const pfDone = () => { try { localStorage.setItem(PF_KEY, String(Date.now())); localStorage.setItem('atlas-profile-asked', String(Date.now())); } catch (e) {} };
function pfOpen() { $('#pfName').value = Online.localName() || Online.defaultName(); showOverlay('#profOverlay'); }
async function pfSaveName() {
  const n = Online.cleanName($('#pfName').value);
  try { localStorage.setItem('chess-online-name', n); } catch (e) {}
  if (Online.ready) { try { await Online.setName(n); } catch (e) { console.warn(e); } }
  const f = $('#olName'); if (f) f.value = n;
  syncTouch(); dockRender();
}
$('#pfLater').onclick = () => { pfDone(); pfSaveName(); hideOverlay('#profOverlay'); };
$('#pfGoogle').onclick = async () => { pfDone(); await pfSaveName(); hideOverlay('#profOverlay'); await Online.init().catch(e => { olConfirm(authErrText(e), 'OK', olOk); }); if (Online.ready) googleLink(); };
$('#pfName').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('#pfLater').click(); else if (e.key === 'Escape') { e.preventDefault(); $('#pfLater').click(); } });
window.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#profOverlay').classList.contains('show')) { e.stopImmediatePropagation(); $('#pfLater').click(); } }, true);
// shown once, only while nothing else is on screen (no dialog, no lesson / puzzle, no online game)
const pfTimer = setInterval(() => {
  if (!olOn() || pfAsked()) { clearInterval(pfTimer); return; }
  if (document.hidden || document.querySelector('.overlay.show') || lesson || puzzle || net || document.body.classList.contains('mtab-online')) return;
  clearInterval(pfTimer); pfOpen();
}, 1200);
if (olOn()) { accRender(); setTimeout(() => { dockStart().then(() => { if (signedIn()) syncNow(true); }); }, 800); }

// ====================================================================== boot
const hadSave = load();
try { const sp = localStorage.getItem('atlas-sfx'); if (sp === '0' || sp === '1') settings.sound = sp === '1'; } catch (e) {} // サイト共通のサウンド設定（トップページと連動）
// board & piece skin: applied immediately, kept with the settings
const SKINS = ['lux3d', 'wood3d', 'classic', 'grain', 'metal', 'ink', 'marble', 'tourney', 'ocean', 'rosewood'];
let pcsShown = 'std';
function applySkin() {
  if (!SKINS.includes(settings.skin)) settings.skin = 'classic';
  if (!PIECE_SETS[settings.pcs]) settings.pcs = 'std';
  SKINS.forEach(k => { if (k !== 'classic') document.body.classList.toggle('skin-' + k, settings.skin === k); });
  $('#segSkin').querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === settings.skin));
  $('#segPcs').querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === settings.pcs));
  $('#pcCredit').textContent = PIECE_SETS[settings.pcs] ? t('pcs.credit', { a: PIECE_SETS[settings.pcs] }) : '';
  designThumbs();
  if (pcsShown !== settings.pcs) {   // redraw the pieces on the board, the captured pieces and the promotion picker
    pcsShown = settings.pcs;
    try { for (const [sq, el] of pcEls) { el.innerHTML = pieceSVG(+el.dataset.p); placeAt(el, sq); } } catch (e) {}
    try { renderReserves(posAt(cur).pos); } catch (e) {}
  }
}
// ---- design pickers: a few squares of each board with the current pieces, and each piece set on the current board
const DSG_SKIN = {
  lux3d: { l: ['#efe3c4', '#e2d3ae'], d: ['#6b6c6a', '#4a4b49'], fr: ['#8d8e8b', '#5e5f5c'], ring: 'rgba(240,228,200,.8)', cl: '#4a4b49', cd: '#efe3c4', img: 'img/bd-lux3d.webp' },
  wood3d: { l: ['#f4ebd6', '#e8dcc0'], d: ['#9a5a26', '#6e3a12'], fr: ['#b0703a', '#5a2a0c'], ring: 'rgba(40,20,8,.8)', cl: '#6e3a12', cd: '#f4ebd6', img: 'img/bd-wood3d.webp' },
  classic: { l: ['#ead8b3', '#d9c194'], d: ['#a77c50', '#8a6440'], fr: ['#1d1813', '#0c0a08'], ring: 'rgba(201,169,97,.45)', cl: '#8a6440', cd: '#ecdcbc', tex: 'fine' },
  grain: { l: ['#f3d7a0', '#dfb977'], d: ['#8e5a2a', '#6c401b'], fr: ['#3a2414', '#1f130a'], ring: 'rgba(201,169,97,.45)', cl: '#7a4a20', cd: '#f3d7a0', tex: 'grain' },
  metal: { l: ['#dfe4e8', '#b9c1c8'], d: ['#77828c', '#545e67'], fr: ['#3b4248', '#1d2226'], ring: 'rgba(200,210,220,.4)', cl: '#545e67', cd: '#e6eaed', tex: 'brushed',
    w: ['#ffffff', '#dde2e6', '#9ba4ac', '#3e464d'], b: ['#5c6670', '#2b3238', '#0c0f12', '#d2d9df'] },
  ink: { l: ['#57504a', '#433d37'], d: ['#1c1a18', '#100f0e'], fr: ['#141414', '#070707'], ring: 'rgba(212,175,85,.6)', cl: '#d4af55', cd: '#b8954a',
    w: ['#fff3c8', '#e7c46a', '#a47a26', '#4a3410'], b: ['#8a2a22', '#5a120e', '#2a0605', '#d4af55'] },
  marble: { l: ['#f3f0ea', '#dcd7cd'], d: ['#7f8d89', '#57635f'], fr: ['#3c4241', '#1b1f1e'], ring: 'rgba(220,226,222,.4)', cl: '#57635f', cd: '#f3f0ea', tex: 'marble' },
  tourney: { l: ['#f0f0d6', '#e6e6c6'], d: ['#7a9a5a', '#688a4a'], fr: ['#1f2b1b', '#0e140c'], ring: 'rgba(170,200,140,.4)', cl: '#688a4a', cd: '#f0f0d6' },
  ocean: { l: ['#e6eef4', '#cfdce6'], d: ['#6489a6', '#476f8e'], fr: ['#1a2a3b', '#0a121b'], ring: 'rgba(150,190,220,.45)', cl: '#476f8e', cd: '#e6eef4' },
  rosewood: { l: ['#f2d7ad', '#ddb986'], d: ['#71382a', '#4b2016'], fr: ['#33190f', '#170905'], ring: 'rgba(214,160,110,.45)', cl: '#71382a', cd: '#f2d7ad', tex: 'grain2' },
};
const DSG_PW = ['#fff8e4', '#ecd7a0', '#b8954d', '#6b5126'], DSG_PB = ['#5d636d', '#2a2e35', '#0f1114', '#b9c1cc'];
let dsgUid = 0;
function dsgPiece(set, p, x, y, w, S, id) {
  if (IS3D(set)) return `<image href="${pieceImg(set, p)}" x="${x + w * .08}" y="${y - w * .4}" width="${w * .84}" height="${w * 1.344}"/>`;
  if (PIECE_SETS[set]) return `<image href="${pieceImg(set, p)}" x="${x + w * .02}" y="${y + w * .02}" width="${w * .96}" height="${w * .96}"/>`;
  const C = p & 8 ? S.b || DSG_PB : S.w || DSG_PW, k = p & 8 ? 'b' : 'w';
  return `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 100 100" style="fill:url(#${id}${k});stroke:${C[3]};stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round;color:${C[3]}"><use href="#s${PT[p & 7]}"/></svg>`;
}
// kind 'pc': a white king and a black knight on two big squares, drawn exactly as on the board (the same symbols / images);
// kind 'bd': a square-ish a1 corner of the board with its frame, coordinates and a few pieces
function dsgThumb(kind, set, skin) {
  const S = DSG_SKIN[skin] || DSG_SKIN.classic, id = 'cdsg' + (++dsgUid);
  const W = S.w || DSG_PW, B = S.b || DSG_PB;
  let defs = `<linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${S.l[0]}"/><stop offset="1" stop-color="${S.l[1]}"/></linearGradient>`
    + `<linearGradient id="${id}d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${S.d[0]}"/><stop offset="1" stop-color="${S.d[1]}"/></linearGradient>`
    + `<linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${S.fr[0]}"/><stop offset="1" stop-color="${S.fr[1]}"/></linearGradient>`
    + `<linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${W[0]}"/><stop offset=".45" stop-color="${W[1]}"/><stop offset="1" stop-color="${W[2]}"/></linearGradient>`
    + `<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${B[0]}"/><stop offset=".5" stop-color="${B[1]}"/><stop offset="1" stop-color="${B[2]}"/></linearGradient>`
    + `<filter id="${id}s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1" stdDeviation=".8" flood-color="#000" flood-opacity=".5"/></filter>`;
  const tex = { fine: ['fractalNoise', '.03 .8', '0 0 0 0 .45 0 0 0 0 .3 0 0 0 0 .15 0 0 0 .9 0', .22, ''],
    grain: ['fractalNoise', '.012 .2', '0 0 0 0 .42 0 0 0 0 .24 0 0 0 0 .06 0 0 0 1.6 -.15', .5, ''],
    grain2: ['fractalNoise', '.012 .2', '0 0 0 0 .3 0 0 0 0 .12 0 0 0 0 .05 0 0 0 1.6 -.15', .42, ''],
    marble: ['turbulence', '.012 .021', '0 0 0 0 .3 0 0 0 0 .34 0 0 0 0 .33 -2.2 0 0 0 1', .55, '<feComponentTransfer><feFuncA type="gamma" amplitude="1" exponent="2.4" offset="0"/></feComponentTransfer>'] }[S.tex];
  if (tex) defs += `<filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="${tex[0]}" baseFrequency="${tex[1]}" numOctaves="4" seed="3"/><feColorMatrix values="${tex[2]}"/>${tex[4]}</filter>`;
  if (S.tex === 'brushed') defs += `<pattern id="${id}h" width="1.2" height="4" patternUnits="userSpaceOnUse"><rect width=".6" height="4" fill="rgba(255,255,255,.14)"/></pattern>`;
  // kind 'pc': 120×90, two big squares (and the edges of the rows above and below); kind 'bd': 120×100, the a1 corner, 4 files × 3⅓ ranks
  const bd = kind === 'bd', VW = 120, VH = bd ? 100 : 90, fr = bd ? 8 : 0, q = bd ? 28 : 60, off = bd ? 0 : 15;
  const sqY = r => VH - fr - off - (r + 1) * q;   // r: rank from the bottom (0 = the 1st rank; -1 / 3 = cut off by the edge)
  let s = `<svg viewBox="0 0 ${VW} ${VH}" aria-hidden="true" style="font-style:normal"><defs>${defs}</defs>`;
  if (fr) s += `<rect width="${VW}" height="${VH}" fill="url(#${id}f)"/>`;
  const cols = bd ? 4 : 2, r0 = bd ? 0 : -1, r1 = bd ? 3 : 1;
  // a1 (bottom-left) is dark
  for (let r = r0; r <= r1; r++) for (let c = 0; c < cols; c++) s += `<rect x="${fr + c * q}" y="${sqY(r)}" width="${q + .05}" height="${q + .05}" fill="url(#${id}${(c + r) % 2 ? 'l' : 'd'})"/>`;
  if (tex) s += `<rect x="${fr}" y="0" width="${VW - fr}" height="${VH - fr}" filter="url(#${id}n)" opacity="${tex[3]}"/>`;
  if (S.img) s += `<image href="${S.img}" x="${fr}" y="${VH - fr - off - 8 * q}" width="${8 * q}" height="${8 * q}"/>`;   // the 3D board's real squares (a1 at the bottom left)
  if (S.tex === 'brushed') s += `<rect x="${fr}" y="0" width="${VW - fr}" height="${VH - fr}" fill="url(#${id}h)"/>`;
  if (fr) s += `<path d="M${fr} 0V${VH - fr}H${VW}" fill="none" stroke="${S.ring}" stroke-width="1"/>`;
  const g = (p, c, r, k) => `<g filter="url(#${id}s)">${dsgPiece(set, p, fr + c * q + q * (1 - k) / 2, sqY(r) + q * (1 - k) / 2, q * k, S, id)}</g>`;
  if (bd) {
    const tf = `font-family="'JetBrains Mono',monospace" font-weight="700" font-size="6" font-style="normal"`;
    for (let c = 0; c < cols; c++) s += `<text x="${fr + (c + 1) * q - 1.5}" y="${VH - fr - 1.8}" text-anchor="end" ${tf} fill="${c % 2 ? S.cl : S.cd}">${'abcdefgh'[c]}</text>`;
    for (let r = 0; r < 3; r++) s += `<text x="${fr + 1.5}" y="${sqY(r) + 6.6}" ${tf} fill="${r % 2 ? S.cl : S.cd}">${r + 1}</text>`;
    s += g(4, 0, 0, .9) + g(1, 1, 1, .9) + g(2, 2, 0, .9) + g(10, 3, 2, .9);   // Ra1 Pb2 Nc1 / nd3
  } else s += g(6, 0, 0, .96) + g(10, 1, 0, .96);   // white king, black knight
  return s + '</svg>';
}
function designThumbs() {
  dsgUid = 0;
  document.querySelectorAll('#segPcs button[data-v] > .th.cpth').forEach(e => { e.innerHTML = dsgThumb('pc', e.parentNode.dataset.v, settings.skin); });
  document.querySelectorAll('#segSkin button[data-v] > .th').forEach(e => { e.innerHTML = dsgThumb('bd', settings.pcs, e.parentNode.dataset.v); });
  designNow();
}
// the chosen names next to the labels (phones show only the pictures)
function designNow() {
  const cur = id => { const x = document.querySelector(`#${id} button.sel .nm`); return x ? x.textContent : ''; };
  const a = $('#pcNow'), b = $('#skNow'); if (a) a.textContent = cur('segPcs'); if (b) b.textContent = cur('segSkin');
}
$('#segSkin').onclick = e => { const b = e.target.closest('button'); if (!b) return; settings.skin = b.dataset.v; applySkin(); save(); };
$('#segPcs').onclick = e => { const b = e.target.closest('button'); if (!b) return; settings.pcs = b.dataset.v; applySkin(); save(); };
applySkin();
if (settings.lang && SUPPORTED.includes(settings.lang)) LANG = settings.lang;
try { const g = localStorage.getItem('aicoding-lang'); if (SUPPORTED.includes(g)) LANG = g; } catch (e) {}
{ const q = new URLSearchParams(location.search).get('lang'); if (SUPPORTED.includes(q)) { LANG = q; try { localStorage.setItem('aicoding-lang', q); } catch (e) {} } }
applyI18n();
if (window.FlipBtn) FlipBtn.init({ game: 'chess', lang: () => LANG, onChange: flipRedraw });
orient(); drawSquares();
// PC header bar: title left, menu (new > undo > hint > rules > lessons > puzzles) + icons right, game info in between
if (window.GameRecord) GameRecord.init({ game: 'chess', lang: () => LANG, menu: '.controls', sides: () => [pname(P1), pname(P2)] });   // 勝敗記録: menu button before the header bar takes the menu
if (window.ChessCoach) ChessCoach.init();   // coach (coach.js): the switch goes into the icon set before the header bar takes it
HB = window.HeaderBar ? HeaderBar.init({ order: ['#btnNew', '#btnUndo', '#btnResign', '#btnHint', '#btnRules', '#btnLesson', '#btnPuzzle'], lang: () => LANG }) : null;
// 途中セーブ (shared/gamesave.js page(), 2026-12-10): the menu's セーブ, the question on leaving in the middle of a game, the portal's 続きから
if (window.GameSave) GameSave.page({ id: 'chess', keys: [STORE], flush: save, lang: () => LANG,
  can: () => !lesson && !puzzle && !rgame && !inStudy() && (settings.mode === 'ai' || settings.mode === 'pvp'),
  live: () => canResign(), ply: () => moves.length, info: () => ({ mode: settings.mode, level: settings.level }),
  drop: () => { moves = []; cur = 0; save(); } });
if (HB) HB.onChange(() => renderInfo());
openReady.then(() => { if (HB && HB.on) renderInfo(); });
// time-signal beeps (last 5 seconds) follow the sound setting
if (window.CountTick) CountTick.setMuted(() => !settings.sound);
$('#langSel').onchange = e => {
  LANG = e.target.value; settings.lang = LANG; save(); applyI18n();
  try { localStorage.setItem('aicoding-lang', LANG); } catch (_) {}
  renderInfo(); renderBoard(false);
  if ($('#newOverlay').classList.contains('show')) segSync();
  if ($('#rulesOverlay').classList.contains('show')) renderRules();
  if (HB) HB.relabel();
  if (window.ChessCoach) ChessCoach.relabel();
  if (window.GameRecord) GameRecord.relabel();
  if (lesson) renderLessonCard(); if (puzzle) renderPuzzleCard();
  if ($('#lessonOverlay').classList.contains('show')) {
    const tab = ($('#lessonListView .ls-tabs button.sel') || {}).dataset;
    if (!$('#lessonListView').classList.contains('hidden')) { if (tab && tab.v === 'open') openOpenings(); else openLessons(); }
    else if (!$('#lessonIntroView').classList.contains('hidden')) { if (openChoiceIdx >= 0) openOpeningChoice(openChoiceIdx); else openIntro(introIdx); }
  }
  if ($('#puzzleOverlay').classList.contains('show')) { if (!$('#pzListView').classList.contains('hidden')) openPuzzles(); else openPzGrid(pzLevel); }
};
// ---- the portal's 3D view card opens this page at a part of it (2026-11-10): ?mode=puzzle|lesson|rated|online &sub=… &tc=…
// (the 3D skin calls it from its start(); the plain 2D page on load, below). null: not ready yet (called again)
window.AtlasDeep = function (mode, sub, tc) {
  if (typeof openPuzzles !== 'function' || typeof openNewDialog !== 'function' || !$('#btnStart')) return null;
  const click = (sel, n = 0) => { const b = document.querySelector(sel); if (b) b.click(); else if (n < 30) setTimeout(() => click(sel, n + 1), 150); };
  if (mode === 'puzzle') {
    Promise.resolve(openPuzzles()).then(() => { if (sub === 'd1') click('#pzLevels [data-pbh-daily]'); else if (sub === 'cont') { const b = document.querySelector('#pzLevels [data-pbh-cont]'); if (b) b.click(); } });
    return true;
  }
  if (mode === 'lesson') { if (sub === 'open') openOpenings(); else openLessons(); return true; }
  if (mode === 'online') {
    if (!window.Online || !$('#dkAuto')) return null;
    if (tc && typeof olSetTc === 'function') olSetTc(tc);
    $('#dkAuto').click(); return true;
  }
  if (mode === 'rated') { openNewDialog(); draft.mode = 'rated'; segSync(); $('#btnStart').click(); return true; }
  return false;
};
{ const q = new URLSearchParams(location.search), m = q.get('mode');
  if (m && /^(puzzle|lesson|rated|online)$/.test(m) && q.get('skin') !== 'atlas') {   // the plain 2D page opened at a part of it
    let n = 0; const go = () => { const r = window.AtlasDeep(m, q.get('sub'), q.get('tc')); if (r === null && ++n < 60) return setTimeout(go, 200);
      ['mode', 'sub', 'tc'].forEach(k => q.delete(k)); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); };
    if (document.readyState === 'complete') setTimeout(go, 1200); else addEventListener('load', () => setTimeout(go, 1200));   // (after the page's own start-up, which closes its dialogs)
  }
}
const olRoomQ = (new URLSearchParams(location.search).get('room') || (location.hash.match(/room=([A-Za-z0-9]{5})/) || [])[1] || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
if (loadFromHash()) { /* shared game opened */ }
else if (!hadSave) { update(false); if (!olRoomQ) afterPosition(); }   // no saved game: the starting position waits (the new-game dialog opens from the menu)
else { update(false); afterPosition(); }
// ?room=CODE (or #room=CODE): join a friend's online room
if (olRoomQ) {
  try { const u = new URL(location.href); u.searchParams.delete('room'); if (/room=/.test(u.hash)) u.hash = ''; history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {}
  openOnline(olRoomQ);
}
window.__ch = { get net() { return net; }, get moves() { return moves; }, get cur() { return cur; }, settings, get rv() { return rv; }, rvJudge, dailyPick, parseGameText, statusAt, posAt, newGame, sanOf, tryMove, onSquare, get lesson() { return lesson; }, get puzzle() { return puzzle; }, get sel() { return sel; }, startLesson, startPuzzle, openPuzzles, openPzGrid, pzSlot, lessonsReady, puzzlesReady, get LESSONS() { return LESSONS; }, get PUZZLES() { return PUZZLES; }, commit };

function dismissOverlay(o) {
  const OUTSIDE = { newOverlay: '#btnCancelNew', resultOverlay: '#btnReview', pasteOverlay: '#pasteCancel', puzzleOverlay: '#pzClose', rulesOverlay: '#rulesClose', onlineOverlay: '#olClose', profOverlay: '#pfLater' };
  if (o.id === 'lessonOverlay') { const done = $('#lessonDoneView'); if (done && !done.classList.contains('hidden')) $('#btnLessonQuit2').click(); else $('#btnLessonClose').click(); return; }
  const b = OUTSIDE[o.id] && $(OUTSIDE[o.id]); if (b) b.click(); else o.classList.remove('show');
}
document.querySelectorAll('.overlay').forEach(o => {
  let down = false;
  o.addEventListener('pointerdown', e => { down = e.target === o; });
  o.addEventListener('click', e => { if (e.target !== o || !down) return; down = false; dismissOverlay(o); });
});
function backToBoard() { document.querySelectorAll('.overlay.show').forEach(o => dismissOverlay(o)); if (lesson || puzzle) quitSpecial(); if (document.body.classList.contains('mtab-online')) mtab('game'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
(() => { const h = $('.brand h1.to-board'); if (!h) return; h.addEventListener('click', backToBoard); h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); backToBoard(); } }); })();
function rsInProgress() { return !lesson && !puzzle && moves.length > 0 && !gameOver(moves.length); }
function rsViewing() { return !lesson && !puzzle && reviewing; }
function rsOpen() {
  studyEnd();
  if (net) { openNewDialog(); return; }
  if (!rsInProgress() && !rsViewing()) { openNewDialog(); return; }
  $('#rsText').textContent = rsViewing() ? t('rs.viewing', { n: cur }) : t('rs.playing', { n: moves.length });
  $('#resumeOverlay').classList.add('show');
}
$('#rsCancel').onclick = () => $('#resumeOverlay').classList.remove('show');
$('#rsRestart').onclick = () => { $('#resumeOverlay').classList.remove('show'); openNewDialog(); };
$('#rsResume').onclick = () => { $('#resumeOverlay').classList.remove('show'); if (rgame || settings.mode === 'online') { if (reviewing) resumeHere(); return; } openNewDialog(true); };   // the settings dialog in resume mode (rated games go on as they are)
let playTimer = 0;
function stopPlay() { clearInterval(playTimer); playTimer = 0; const b = $('#navPlay'); if (b) b.classList.remove('playing'); }
function navGo(what) {
  if (lesson || puzzle) return;
  if (inStudy()) studyEnd();
  const N = moves.length;
  if (what === 'play') {
    if (playTimer) { stopPlay(); return; }
    if (cur >= N) viewAt(0);
    $('#navPlay').classList.add('playing');
    playTimer = setInterval(() => { if (lesson || puzzle || cur >= moves.length) { stopPlay(); return; } viewAt(cur + 1); }, 900);
    return;
  }
  stopPlay();
  const to = what === 'first' ? 0 : what === 'last' ? N : what === 'prev' ? cur - 1 : cur + 1;
  if (to < 0 || to > N || to === cur) return;
  viewAt(to);
}
$('#navBar').addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) navGo(b.dataset.n); });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
  if (document.querySelector('.overlay.show')) return;
  // opening study: the arrow keys step through the line like the kifu (← → one move, ↓ ↑ first / last)
  if (lesson && lesson.study) {
    const k = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowDown: 'first', ArrowUp: 'last', ' ': 'auto' }[e.key];
    if (k === undefined) return;
    e.preventDefault(); if (tg && tg.blur && tg !== document.body) tg.blur();
    stGo(k);
    return;
  }
  if (lesson || puzzle) return;
  const k = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'last', ArrowDown: 'first', ' ': 'play' }[e.key];
  if (!k) return;
  if (inStudy()) { e.preventDefault(); return; }
  e.preventDefault(); if (tg && tg.blur && tg !== document.body) tg.blur();
  navGo(k);
});
window.addEventListener('resize', () => renderFx());

// first-time banner in the new-game dialog → illustrated rules
if (window.RulesOffer) RulesOffer.init({ game: 'chess', lang: () => LANG, open: () => openRules('move'), watch: '#rulesOverlay' });
// 「ロビーに戻る」 (online games): leave the finished game, the online panel opened (2026-11-12)
{ const lb = document.getElementById('btnLobby'); if (lb) lb.onclick = () => { hideOverlay('#resultOverlay'); if (net) leaveOnlineGame(); if (typeof dockToggle === 'function' && !matchMedia('(pointer: coarse)').matches) dockToggle(true); else if (typeof mtab === 'function') mtab('online'); if (typeof dockRender === 'function') dockRender(); }; }
