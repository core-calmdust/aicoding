// RuleTour — step-by-step, hands-on rules tutorial for the 世界のボドゲ大百科 games (common spec).
// Same look and flow as the Dots & Boxes rules: numbered steps on top, a heading and a short explanation,
// a small board where the player actually places / moves pieces to clear a task ("👉 …"), a ✓ / ✗ message,
// "try again", Prev / Close / Next, and a last page with "Play a game" / "Go to lessons".
// Only the basics needed to play belong here; tactics and openings are left to the lessons.
//
// Usage:
//   const tour = RuleTour.create({
//     mount: '#rulesBody',                  // container (inside the game's own dialog)
//     store: 'mygame-rules-v2',             // localStorage key for cleared steps
//     lang: () => LANG,
//     close: () => closeDialog(),
//     play: () => { closeDialog(); newGame(); },        // last page buttons (either may be omitted)
//     lessons: () => openLessons(),
//     pages: [
//       { id: 'place', title: () => t('ru.place.t'), body: () => t('ru.place.b'), task: () => t('ru.place.task'),
//         setup(api) {            // draw the mini board into api.board, wire clicks; called on every (re)start
//           draw(api.board, …); api.board.onclick = e => { … if (good) api.ok(t('…')); else api.ng(t('…')); };
//         } },
//       { id: 'info', title: …, body: …, html: () => '<figure>…</figure>' },   // a page without a task (read only)
//     ],
//   });
// title / body / task / html are inserted as HTML (not escaped): escape any user-supplied text yourself.
// Mini boards (common spec): the board has ONE fixed size per window size — the same on every page and before / after
// answering. RuleTour computes the board box (--rt-bw × --rt-bh on .rt) from the dialog only; pass aspect: w / h of the
// board (default 1). An svg put directly into api.board is stretched to the box (keep a viewBox; use
// RuleTour.svgPoint(svg, e) for click coordinates). Other boards size themselves from api.board.clientWidth / Height.
// The FIRST page of every tour is an intro page built with RuleTour.intro(...) (history / how to win / culture).
//   tour.open(i)  tour.render()  tour.stop()  tour.page  tour.visible()
//
// page option ownSize: true — this page's board is sized by its own text only (and the page is left out of the others' sizing)
// api (inside setup): board, ok(msg, {next, delay}) — ✓ then auto-advance to the next page after ~1.8 s, next(delay), ng(msg, {reset=true, delay=2400}), say(msg, cls), done(), reset(),
//   alive() (false once the page changed), sleep(ms) (resolves only while alive), timer(fn, ms), watch() (shows "watch…"),
//   setTask(html)
(function () {
'use strict';
// スマホ＝タップ、PC＝クリック (shared/tapword.js, loaded next to this file)
if (!window.TapWord && document.currentScript) { try { const sc = document.createElement('script'); sc.src = new URL('tapword.js?v=1', document.currentScript.src).href; document.head.appendChild(sc); } catch (e) {} }
const S = {
  ja: { left: 'あと {n} ページ', finT2: 'ルールのページはここまで', finB2: '課題の残っているページがあります。帯の空いているところから、いつでも戻れます。', rest: '残りのページへ', dn: '済み', prev: '前へ', next: '次へ', close: '閉じる', again: 'もう一度', watch: 'まず見てみましょう…', play: '対局してみる', lessons: 'レッスンへ進む', finT: 'これで遊べます！', finB: 'ルールはここまでです。まずはやさしいAIと対局してみましょう。上達のコツや作戦はレッスンで学べます。', step: 'ステップ {n}', ok: '正解！', ng: 'ちがいます' },
  en: { left: '{n} pages left', finT2: 'End of the rules pages', finB2: 'Some pages still have a task to try. Tap an empty part of the bar to go back any time.', rest: 'To the pages left', dn: 'Done', prev: 'Back', next: 'Next', close: 'Close', again: 'Try again', watch: 'Watch first…', play: 'Play a game', lessons: 'Go to the lessons', finT: 'You are ready to play!', finB: 'That is all the rules. Try a game against an easy AI first. Tips and strategy are in the lessons.', step: 'Step {n}', ok: 'Correct!', ng: 'Not quite' },
  zh: { left: '还剩 {n} 页', finT2: '规则页到此结束', finB2: '还有页面的练习没有完成。点进度条上空着的部分随时可以回去。', rest: '去未完成的页面', dn: '已完成', prev: '上一步', next: '下一步', close: '关闭', again: '再试一次', watch: '先看一遍…', play: '开始对局', lessons: '进入课程', finT: '可以开始玩了！', finB: '规则就是这些。先和简单的AI下一局吧。技巧和战术可以在课程中学习。', step: '第{n}步', ok: '正确！', ng: '不对哦' },
  ko: { left: '{n}페이지 남음', finT2: '규칙 페이지는 여기까지', finB2: '아직 과제가 남은 페이지가 있어요. 막대의 빈 칸을 누르면 언제든 돌아갈 수 있어요.', rest: '남은 페이지로', dn: '완료', prev: '이전', next: '다음', close: '닫기', again: '다시 하기', watch: '먼저 보세요…', play: '대국해 보기', lessons: '레슨으로', finT: '이제 플레이할 수 있어요!', finB: '규칙은 여기까지입니다. 먼저 쉬운 AI와 대국해 보세요. 요령과 작전은 레슨에서 배울 수 있습니다.', step: '단계 {n}', ok: '정답!', ng: '아니에요' },
  es: { left: 'Quedan {n} páginas', finT2: 'Fin de las reglas', finB2: 'Aún hay páginas con una tarea por hacer. Toca una parte vacía de la barra para volver cuando quieras.', rest: 'Ir a las pendientes', dn: 'Hechas', prev: 'Atrás', next: 'Siguiente', close: 'Cerrar', again: 'Otra vez', watch: 'Primero observa…', play: 'Jugar una partida', lessons: 'Ir a las lecciones', finT: '¡Ya puedes jugar!', finB: 'Esas son todas las reglas. Prueba primero contra una IA fácil. Los consejos y la estrategia están en las lecciones.', step: 'Paso {n}', ok: '¡Correcto!', ng: 'No exactamente' },
  fr: { left: 'Encore {n} pages', finT2: 'Fin des règles', finB2: 'Certaines pages ont encore un exercice à faire. Touchez une partie vide de la barre pour y revenir.', rest: 'Aux pages restantes', dn: 'Faites', prev: 'Retour', next: 'Suivant', close: 'Fermer', again: 'Réessayer', watch: 'Regardez d’abord…', play: 'Jouer une partie', lessons: 'Aller aux leçons', finT: 'Vous pouvez jouer !', finB: 'Ce sont toutes les règles. Essayez d’abord contre une IA facile. Conseils et stratégie se trouvent dans les leçons.', step: 'Étape {n}', ok: 'Correct !', ng: 'Pas tout à fait' },
  pt: { left: 'Faltam {n} páginas', finT2: 'Fim das regras', finB2: 'Ainda há páginas com uma tarefa por fazer. Toque numa parte vazia da barra para voltar quando quiser.', rest: 'Ir às que faltam', dn: 'Feitas', prev: 'Voltar', next: 'Próximo', close: 'Fechar', again: 'De novo', watch: 'Primeiro observe…', play: 'Jogar uma partida', lessons: 'Ir para as lições', finT: 'Você já pode jogar!', finB: 'Essas são todas as regras. Experimente primeiro contra uma IA fácil. Dicas e estratégia estão nas lições.', step: 'Passo {n}', ok: 'Correto!', ng: 'Não exatamente' },
  de: { left: 'Noch {n} Seiten', finT2: 'Ende der Regeln', finB2: 'Auf einigen Seiten wartet noch eine Aufgabe. Tippe auf eine leere Stelle der Leiste, um zurückzugehen.', rest: 'Zu den offenen Seiten', dn: 'Erledigt', prev: 'Zurück', next: 'Weiter', close: 'Schließen', again: 'Nochmal', watch: 'Erst zuschauen…', play: 'Eine Partie spielen', lessons: 'Zu den Lektionen', finT: 'Jetzt kannst du spielen!', finB: 'Das sind alle Regeln. Probiere zuerst eine Partie gegen eine leichte KI. Tipps und Strategie gibt es in den Lektionen.', step: 'Schritt {n}', ok: 'Richtig!', ng: 'Nicht ganz' },
  hi: { left: '{n} पेज बाकी', finT2: 'नियमों के पेज यहीं तक', finB2: 'कुछ पेजों का अभ्यास अभी बाकी है। पट्टी के खाली हिस्से पर टैप करके कभी भी लौट सकते हैं।', rest: 'बाकी पेजों पर', dn: 'पूरे', prev: 'पीछे', next: 'आगे', close: 'बंद करें', again: 'फिर से', watch: 'पहले देखिए…', play: 'एक खेल खेलें', lessons: 'पाठों पर जाएँ', finT: 'अब आप खेल सकते हैं!', finB: 'नियम बस इतने ही हैं। पहले आसान AI के साथ खेलकर देखें। तरकीबें और रणनीति पाठों में हैं।', step: 'चरण {n}', ok: 'सही!', ng: 'सही नहीं' },
  ar: { left: 'بقيت {n} صفحات', finT2: 'نهاية صفحات القواعد', finB2: 'ما زالت بعض الصفحات فيها مهمة. المس جزءًا فارغًا من الشريط للعودة في أي وقت.', rest: 'إلى الصفحات المتبقية', dn: 'تمّت', prev: 'السابق', next: 'التالي', close: 'إغلاق', again: 'أعد المحاولة', watch: 'شاهد أولاً…', play: 'العب مباراة', lessons: 'إلى الدروس', finT: 'أنت جاهز للعب!', finB: 'هذه كل القواعد. جرّب أولاً مباراة ضد ذكاء اصطناعي سهل. النصائح والاستراتيجية في الدروس.', step: 'الخطوة {n}', ok: 'صحيح!', ng: 'ليس تماماً' },
  ru: { left: 'Осталось страниц: {n}', finT2: 'Правила закончились', finB2: 'На некоторых страницах ещё есть задание. Нажмите на пустую часть полосы, чтобы вернуться.', rest: 'К оставшимся', dn: 'Пройдено', prev: 'Назад', next: 'Далее', close: 'Закрыть', again: 'Ещё раз', watch: 'Сначала посмотреть…', play: 'Сыграть партию', lessons: 'К урокам', finT: 'Вы готовы играть!', finB: 'Это все правила. Сначала сыграйте со слабым ИИ. Советы и стратегия — в уроках.', step: 'Шаг {n}', ok: 'Верно!', ng: 'Не совсем' },
  'zh-TW': { left: '還剩 {n} 頁', finT2: '規則頁到此結束', finB2: '還有頁面的練習沒有完成。點進度條上空著的部分隨時可以回去。', rest: '前往未完成的頁面', dn: '已完成', prev: '上一步', next: '下一步', close: '關閉', again: '再試一次', watch: '先看示範…', play: '開始對局', lessons: '前往課程', finT: '可以開始玩了！', finB: '規則就是這些。先和簡單的 AI 下一局吧。訣竅與戰術都在課程裡。', step: '第 {n} 步', ok: '答對了！', ng: '差一點' },
  id: { left: 'Sisa {n} halaman', finT2: 'Akhir halaman aturan', finB2: 'Masih ada halaman dengan tugas. Ketuk bagian kosong di bilah untuk kembali kapan saja.', rest: 'Ke halaman tersisa', dn: 'Selesai', prev: 'Kembali', next: 'Lanjut', close: 'Tutup', again: 'Coba lagi', watch: 'Tonton dulu…', play: 'Mulai bermain', lessons: 'Ke pelajaran', finT: 'Kamu siap bermain!', finB: 'Itulah semua aturannya. Coba main dulu melawan AI yang mudah. Tips dan strategi ada di pelajaran.', step: 'Langkah {n}', ok: 'Benar!', ng: 'Belum tepat' },
  tr: { left: '{n} sayfa kaldı', finT2: 'Kurallar burada bitiyor', finB2: 'Bazı sayfalarda hâlâ yapılacak bir görev var. Geri dönmek için çubuğun boş kısmına dokun.', rest: 'Kalan sayfalara', dn: 'Bitti', prev: 'Geri', next: 'İleri', close: 'Kapat', again: 'Tekrar dene', watch: 'Önce izle…', play: 'Oyun oyna', lessons: 'Derslere git', finT: 'Oynamaya hazırsın!', finB: 'Kuralların hepsi bu kadar. Önce kolay bir yapay zekâya karşı oyna. İpuçları ve strateji derslerde.', step: 'Adım {n}', ok: 'Doğru!', ng: 'Tam değil' },
};
const IL = {
  ja: { ov: '概要', hist: '歴史', win: '勝ち方', cult: '文化', origin: '発祥', players: '人数', time: '1局の目安' },
  en: { ov: 'Overview', hist: 'History', win: 'How to win', cult: 'Culture', origin: 'Origin', players: 'Players', time: 'Game length' },
  zh: { ov: '概览', hist: '历史', win: '胜利条件', cult: '文化', origin: '起源', players: '人数', time: '一局时长' },
  ko: { ov: '개요', hist: '역사', win: '승리 조건', cult: '문화', origin: '기원', players: '인원', time: '한 판 시간' },
  es: { ov: 'Resumen', hist: 'Historia', win: 'Cómo ganar', cult: 'Cultura', origin: 'Origen', players: 'Jugadores', time: 'Duración' },
  fr: { ov: 'Aperçu', hist: 'Histoire', win: 'Comment gagner', cult: 'Culture', origin: 'Origine', players: 'Joueurs', time: 'Durée' },
  pt: { ov: 'Visão geral', hist: 'História', win: 'Como vencer', cult: 'Cultura', origin: 'Origem', players: 'Jogadores', time: 'Duração' },
  de: { ov: 'Überblick', hist: 'Geschichte', win: 'So gewinnt man', cult: 'Kultur', origin: 'Herkunft', players: 'Spieler', time: 'Spieldauer' },
  hi: { ov: 'परिचय', hist: 'इतिहास', win: 'जीत कैसे', cult: 'संस्कृति', origin: 'उद्गम', players: 'खिलाड़ी', time: 'खेल की अवधि' },
  ar: { ov: 'نظرة عامة', hist: 'التاريخ', win: 'طريقة الفوز', cult: 'الثقافة', origin: 'الأصل', players: 'اللاعبون', time: 'مدة اللعب' },
  ru: { ov: 'Обзор', hist: 'История', win: 'Как победить', cult: 'Культура', origin: 'Происхождение', players: 'Игроки', time: 'Длительность' },
  'zh-TW': { ov: '概覽', hist: '歷史', win: '勝利條件', cult: '文化', origin: '起源', players: '人數', time: '對局時間' },
  id: { ov: 'Ringkasan', hist: 'Sejarah', win: 'Cara menang', cult: 'Budaya', origin: 'Asal', players: 'Pemain', time: 'Durasi' },
  tr: { ov: 'Genel bakış', hist: 'Tarih', win: 'Nasıl kazanılır', cult: 'Kültür', origin: 'Köken', players: 'Oyuncular', time: 'Süre' },
};
const CSS = `
/* ===== RuleTour v2 (2026-12-04 リデザイン：スマホで操作しやすく) =====================================================
   header: progress (count + segmented bar, every segment jumps to its page) and a × close button
   middle: .rt-main — board pages: a text card (title, text, the task card at its foot) and the fixed-size board
   footer: .rt-bar — Back (narrow) and Next (wide, primary; shows a time meter while it moves on by itself)
   Colours come from variables (game skin: --text / --muted / --accent / --line; the Atlas skin sets its own below), so the
   same tour looks at home in every game. Rules are written as ".rt:not(#_):not(#_) …" so the games' old per-id overrides of the
   previous template (.rt-steps / .rt-nav sizes) cannot shrink the controls. */
.modal:has(.rt){display:flex;flex-direction:column;overflow:hidden;height:min(900px, calc(100vh - 32px));height:min(900px, calc(100dvh - 32px));max-height:100%;margin-block:auto;box-sizing:border-box}
@media (max-width: 520px), (max-height: 560px){.modal:has(.rt){height:calc(100vh - 20px);height:calc(100dvh - 20px)}}
/* phones held sideways: the dialog takes the whole width (games cap their dialogs ~600px wide; the text column and the board need it) */
@media (max-height: 560px) and (max-width: 1000px){.modal:has(.rt){width:calc(100vw - 20px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px))!important;max-width:none!important}}
/* phones held sideways (2026-12-05): while the rules are open, the rows the game puts around them in the dialog (tabs Rules / Lessons …,
   notes) fold away, so the text and the board get the height. The tour's own × closes it; the lessons are on the game's menu. */
@media (max-height: 560px){.modal:has(.rt) > :not(:has(.rt)):not(.rt), .modal:has(.rt) :has(.rt) > :not(:has(.rt)):not(.rt){display:none!important}}
/* small phones upright (360×740 …): the same on the board pages only (the intro and the last page keep the game's tabs) */
@media (max-width: 520px) and (max-height: 760px){.modal:has(.rt-main.has-board) > :not(:has(.rt)):not(.rt), .modal:has(.rt-main.has-board) :has(.rt) > :not(:has(.rt)):not(.rt){display:none!important}}
/* (2026-12-05) touch screens: the game's own rows in the rules dialog (ルール／レッスン tabs, the rule-set pills of the card games) are
   44 px tall and the pills wrap onto a second line instead of running off the screen sideways */
@media (pointer: coarse){.modal:has(.rt) button:not(.rt *){min-height:44px}
  .modal:has(.rt) .rv-tabs{flex-wrap:wrap!important;overflow:visible!important;justify-content:center;row-gap:6px;column-gap:6px}
  .modal:has(.rt) .rv-tabs button{padding-block:0;padding-inline:12px;flex:0 1 auto;white-space:nowrap;margin-inline:0!important}}
/* (2026-12-05) narrow phones (≤ 380 px): on the board pages the dialog's outer margins and padding are trimmed so the board — the squares
   to tap, ≥ 44 px — gets the width (タフルのアード・リー 7×7 on 360 px) */
@media (max-width: 380px){.rt:not(#_):not(#_) .rt-main.has-board > .rt-side{padding:7px 10px}.rt:not(#_):not(#_) .rt-main.has-board .rt-task{padding:6px 10px 6px 9px;margin-top:4px}.rt:not(#_):not(#_) .rt-main.has-board h2.rt-title{margin-bottom:3px;line-height:1.25}.rt:not(#_):not(#_) .rt-main.has-board .rt-body{line-height:1.55}.rt:not(#_):not(#_) > .rt-hd{margin-bottom:4px}}
@media (max-width: 380px){:has(> .modal .rt-main.has-board){padding-inline:4px!important}.modal:has(.rt-main.has-board){width:calc(100vw - 8px)!important;max-width:none!important;margin-inline:auto!important;padding-inline:10px!important}}
/* (2026-12-05) the dialog never goes past the top of the screen (× stays on screen): it is no taller than the overlay that holds it
   (max-height:100%, some games make the overlay shorter than the window), centred with auto margins, below the notch */
.modal:has(.rt){max-height:calc(100% - env(safe-area-inset-top, 0px))}
.modal:has(.rt) > :has(.rt), .modal:has(.rt) > :has(.rt) > :has(.rt){flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.modal:has(.rt) > :not(:has(.rt)){flex:none}
.rt{
  --rt-ink:var(--text,#ece8df);--rt-sub:var(--muted,#aaa59b);--rt-acc:var(--accent,#e2c275);--rt-line:var(--line,rgba(255,255,255,.12));
  --rt-card:rgba(255,255,255,.035);--rt-card-bd:rgba(255,255,255,.08);--rt-call:color-mix(in srgb,var(--rt-acc) 13%,rgba(0,0,0,.18));--rt-call-bd:color-mix(in srgb,var(--rt-acc) 42%,transparent);--rt-call-ink:var(--rt-ink);
  --rt-ok:#8fe3b8;--rt-ng:#ff9b90;--rt-ok-bg:rgba(111,211,160,.13);--rt-ng-bg:rgba(255,120,105,.12);
  --rt-btn:rgba(255,255,255,.06);--rt-btn-bd:rgba(255,255,255,.14);--rt-btn-ink:var(--rt-ink);
  --rt-go:var(--rt-go-bg,linear-gradient(180deg,#f1efe9,#a6a297));--rt-go-ink2:var(--rt-go-ink,#121212);--rt-go-sh:0 6px 18px -10px rgba(0,0,0,.7);
  --rt-meter:var(--rt-acc);--rt-r:18px;--rt-br:14px;--rt-bw:min(320px, 86vw);
  position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column
}
html.atlas-skin .rt{
  --rt-ink:#2b3044;--rt-sub:#525a74;--rt-acc:#e0663f;--rt-line:#efe3c8;
  --rt-card:linear-gradient(180deg,#fffdf8,#fff8ea);--rt-card-bd:#efe3c8;--rt-call:#fff4d6;--rt-call-bd:#f6d98a;--rt-call-ink:#4d3700;
  --rt-ok:#23885a;--rt-ng:#c8413a;--rt-ok-bg:#e8f6ee;--rt-ng-bg:#fdeceb;
  --rt-btn:#fffdf8;--rt-btn-bd:#e9dcbd;--rt-btn-ink:#3c4258;
  --rt-go:var(--a-coral,#ff6b5e);--rt-go-ink2:#fff;--rt-go-sh:0 4px 0 var(--a-coral2,#d9483d);--rt-meter:rgba(255,255,255,.95)
}
.rt.rt-sliding{overflow:hidden;overflow-x:clip;overflow-y:visible}
/* ---- header ---- */
.rt:not(#_):not(#_) > .rt-hd{flex:none;display:flex;align-items:center;gap:10px;margin:0 0 8px;min-height:44px}
.rt:not(#_):not(#_) .rt-count{flex:none;font:700 15px/1 ui-rounded,'SF Pro Rounded',system-ui,sans-serif;font-variant-numeric:tabular-nums;color:var(--rt-ink);letter-spacing:.02em;white-space:nowrap;min-width:2.6em}
.rt:not(#_):not(#_) .rt-count small{font-size:14px;color:var(--rt-sub);font-weight:600;margin-inline-start:2px}
.rt:not(#_):not(#_) .rt-seg{flex:1 1 auto;min-width:0;display:flex;gap:0;direction:ltr;height:44px;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:10px;touch-action:manipulation}
html[lang=ar] .rt:not(#_):not(#_) .rt-seg{direction:rtl}
.rt:not(#_):not(#_) .rt-seg > span{flex:1 1 0;min-width:0;height:100%;position:relative;pointer-events:none}
.rt:not(#_):not(#_) .rt-seg > span::before{content:'';position:absolute;left:1.5px;right:1.5px;top:50%;height:5px;margin-top:-2.5px;border-radius:5px;background:var(--rt-line);transition:background .25s,height .25s,margin .25s}
.rt:not(#_):not(#_) .rt-seg > span.ok::before{background:color-mix(in srgb,var(--rt-acc) 55%,transparent)}
.rt:not(#_):not(#_) .rt-seg > span.cur::before{height:9px;margin-top:-4.5px;background:var(--rt-acc);box-shadow:0 0 0 2px color-mix(in srgb,var(--rt-acc) 22%,transparent)}
.rt:not(#_):not(#_) .rt-seg:focus-visible{outline:2px solid var(--rt-acc);outline-offset:1px}
.rt:not(#_):not(#_) .rt-x{flex:none;width:44px;height:44px;margin:0;padding:0;display:grid;place-items:center;border-radius:var(--rt-br,14px);border:1px solid var(--rt-btn-bd);background:var(--rt-btn);color:var(--rt-btn-ink);cursor:pointer;box-shadow:none}
.rt:not(#_):not(#_) .rt-x svg{width:18px;height:18px}
.rt:not(#_):not(#_).rt-nocount > .rt-hd .rt-count{display:none}
/* ---- middle ---- */
.rt-main{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;justify-content:safe center;padding:0 2px}
.rt-main > *{flex:none}
.rt:not(#_):not(#_) h2.rt-title{margin:0 0 8px;font-size:20px;line-height:1.32;font-weight:800;letter-spacing:.01em;color:var(--rt-ink);text-align:start}
.rt:not(#_):not(#_) h2.rt-title::after{display:none}
.rt:not(#_):not(#_) h2.rt-title small{font-size:max(12px, .66em)}
.rt:not(#_):not(#_) .rt-body{font-size:15.5px;line-height:1.7;color:var(--rt-sub)}
.rt:not(#_):not(#_) .rt-body p{margin:0 0 8px}
.rt:not(#_):not(#_) .rt-body b{color:var(--rt-ink);font-weight:800;background:linear-gradient(transparent 62%,color-mix(in srgb,var(--rt-acc) 30%,transparent) 62%)}
.rt-html{margin:10px 0}
.rt-board{display:flex;justify-content:center;margin:10px auto 8px;max-width:100%;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.rt-board > *{max-width:100%}
/* the task card: what to do, then ✓ / ✗ and 「もう一度」 inside the same card (the board never moves) */
.rt:not(#_):not(#_) .rt-task{position:relative;margin:10px 0 0;padding:11px 14px 11px 12px;border-radius:14px;background:var(--rt-call);border:1.5px solid var(--rt-call-bd);color:var(--rt-call-ink);font-size:15.5px;line-height:1.5;font-weight:700;text-align:start;transition:background .3s,border-color .3s}
.rt:not(#_):not(#_) .rt-task:not(:has(.rt-q)):has(.rt-msg.is-empty):has(.rt-again.is-idle):not(:has(.rt-extra)){display:none}
.rt:not(#_):not(#_) .rt-q{display:flex;gap:9px;align-items:flex-start;color:inherit;padding:0;background:none;border:0;border-radius:0;font-weight:inherit}
.rt:not(#_):not(#_) .rt-qi{flex:none;width:22px;height:22px;margin-top:1px;color:var(--rt-acc)}
.rt:not(#_):not(#_) .rt-qi svg{width:100%;height:100%;display:block}
.rt:not(#_):not(#_) .rt-qi .rp{transform-origin:12px 12px;animation:rtRing 2.4s ease-out infinite}
@keyframes rtRing{0%{transform:scale(.55);opacity:.9}70%,100%{transform:scale(1.15);opacity:0}}
.rt:not(#_):not(#_) .rt-fb{display:flex;align-items:center;gap:10px;margin:0;justify-content:space-between}
.rt:not(#_):not(#_) .rt-fb:has(.rt-msg.is-empty):has(.rt-again.is-idle){display:none}
.rt:not(#_):not(#_) .rt-msg{flex:1 1 auto;min-width:0;min-height:0;height:auto;max-height:none;width:auto;position:static;padding:0;background:none;border:0;margin-top:8px;font-size:14.5px;line-height:1.5;font-weight:700;color:var(--rt-sub);display:flex;gap:7px;align-items:flex-start}
.rt:not(#_):not(#_) .rt-msg.is-empty{display:none}
.rt:not(#_):not(#_) .rt-msg::before{content:none}
.rt:not(#_):not(#_) .rt-msg .rt-mi{flex:none;width:20px;height:20px;margin-top:1px}
.rt:not(#_):not(#_) .rt-msg .rt-mi svg{width:100%;height:100%;display:block}
.rt:not(#_):not(#_) .rt-msg.ok{color:var(--rt-ok)}.rt:not(#_):not(#_) .rt-msg.ng{color:var(--rt-ng)}
.rt:not(#_):not(#_) .rt-task[data-st=ok]{background:var(--rt-ok-bg);border-color:color-mix(in srgb,var(--rt-ok) 55%,transparent)}
.rt:not(#_):not(#_) .rt-task[data-st=ng]{background:var(--rt-ng-bg);border-color:color-mix(in srgb,var(--rt-ng) 50%,transparent);animation:rtNudge .36s cubic-bezier(.36,.07,.19,.97)}
.rt:not(#_):not(#_) .rt-task.rt-said > .rt-q{display:none}
.rt:not(#_):not(#_) .rt-task.rt-said{display:flex;flex-direction:column;justify-content:center}
.rt:not(#_):not(#_) .rt-task.rt-said .rt-msg{margin-top:0;font-size:inherit;line-height:1.45}
.rt:not(#_):not(#_) .rt-task.rt-said .rt-msg:not(.ok):not(.ng){color:inherit}
.rt:not(#_):not(#_) .rt-task.rt-said .rt-msg .rt-mi{width:22px;height:22px}
.rt:not(#_):not(#_) .rt-task.rt-said .rt-msg:not(.ok):not(.ng) .rt-mi{color:var(--rt-acc)}
.rt:not(#_):not(#_) .rt-task.rt-said .rt-again{margin-top:0;margin-bottom:0}
.rt:not(#_):not(#_) .rt-task[data-st=ok] .rt-qi,.rt:not(#_):not(#_) .rt-task[data-st=ng] .rt-qi{color:var(--rt-sub)}
.rt:not(#_):not(#_) .rt-task[data-st] .rt-qi .rp{animation:none;opacity:0}
@keyframes rtNudge{0%,100%{transform:none}25%{transform:translateX(-3px)}55%{transform:translateX(3px)}80%{transform:translateX(-1px)}}
.rt:not(#_):not(#_) .rt-msg.ok .rt-mi .ck{stroke-dasharray:24;stroke-dashoffset:24;animation:rtDraw .42s .05s ease-out forwards}
@keyframes rtDraw{to{stroke-dashoffset:0}}
.rt:not(#_):not(#_) .rt-again{flex:none;align-self:flex-end;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;min-height:44px;margin:6px 0 -3px;padding:0 16px;border-radius:12px;border:1px solid var(--rt-btn-bd);background:var(--rt-btn);color:var(--rt-btn-ink);font:inherit;font-size:14.5px;font-weight:700;cursor:pointer;box-shadow:none}
.rt:not(#_):not(#_) .rt-again svg{width:16px;height:16px}
.rt:not(#_):not(#_) .rt-again.is-idle{display:none}
/* ---- board pages: one fixed board size per window (layout()); the text card scrolls by itself if a text is long ---- */
.rt-main.has-board{display:grid;overflow:hidden;justify-content:stretch;align-content:stretch;gap:var(--rt-gap,8px)}
.rt-main.has-board .rt-text{min-height:0;overflow-y:auto;overscroll-behavior:contain}
.rt-main.has-board .rt-text > :last-child{margin-bottom:0}
.rt-main.has-board .rt-text.rt-more{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 22px),transparent)}
.rt-main.has-board > .rt-board{width:var(--rt-bw);height:var(--rt-bh);max-width:none;margin:0;justify-self:center;align-self:center;align-items:center;overflow:visible}
.rt-main.has-board > .rt-board > svg{width:100%;height:100%;max-width:none;max-height:none;display:block}
.rt:not(#_):not(#_) .rt-main.has-board > .rt-side{display:flex;flex-direction:column;min-height:0;min-width:0;padding:14px 14px 12px;border-radius:var(--rt-r);background:var(--rt-card);border:1px solid var(--rt-card-bd);box-shadow:none;align-self:stretch}
.rt:not(#_):not(#_) .rt-main.has-board .rt-text{flex:1 1 auto}
.rt:not(#_):not(#_) .rt-main.has-board .rt-task{flex:none}
/* column (phones upright): the text card is only as tall as its own text (no empty space inside it, 2026-12-05); the rest of the
   height is the board's row. The board keeps one fixed size on every page and sits at the foot of its row (near the thumb, and it does
   not move when a ✓/✗ message makes the card taller). Boards that draw into any height (o.grow: card tables …) take the whole row. */
.rt-col .rt-main.has-board{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,auto) minmax(var(--rt-bh),1fr)}
.rt-col .rt-main.has-board > .rt-side{grid-row:1;align-self:start;max-height:100%}
.rt-col .rt-main.has-board > .rt-board{grid-row:2;align-self:end}
.rt[data-rtv=b].rt-col .rt-main.has-board{grid-template-rows:minmax(var(--rt-bh),1fr) minmax(0,auto)}
.rt[data-rtv=b].rt-col .rt-main.has-board > .rt-board{align-self:start}
.rt[data-rtv=b].rt-col .rt-main.has-board > .rt-side{grid-row:2}
.rt[data-rtv=b].rt-col .rt-main.has-board > .rt-board{grid-row:1}
.rt-wide .rt-main.has-board{overflow:visible}.rt-wide .rt-main.has-board > .rt-board{margin-inline:calc(-1 * var(--rt-bx,0px))}
.rt-row .rt-main.has-board{grid-template-columns:minmax(0,1fr) var(--rt-bw);grid-template-rows:minmax(0,1fr);column-gap:var(--rt-cgap,24px)}
.rt-row .rt-main.has-board > .rt-board{align-self:center}
.rt:not(#_):not(#_).rt-row .rt-main.has-board > .rt-side{padding:22px 24px 20px;justify-content:flex-start;align-self:center;max-height:100%;max-width:100%;box-sizing:border-box;grid-column:1;grid-row:1}
.rt-row .rt-main.has-board > .rt-board{grid-column:2;grid-row:1}
.rt:not(#_):not(#_).rt-row .rt-main.has-board .rt-text{flex:0 1 auto}
.rt:not(#_):not(#_).rt-row .rt-main.has-board .rt-task{margin-top:16px}
/* ---- choices on a board page (2026-12-05): answers / options the player taps — at least 44px each way, colours from the variables.
   <div class="rt-choices"><button class="rt-choice" …>…</button>…</div>; .right / .wrong / .on mark them */
.rt-choices{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:stretch}
.rt-choices.col{flex-direction:column;align-items:stretch}
.rt:not(#_):not(#_) .rt-choice{min-height:48px;min-width:56px;margin:0;padding:6px 16px;display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:var(--rt-br,14px);border:1px solid var(--gob-rim2,var(--rt-btn-bd));background:color-mix(in srgb,var(--gob-face,var(--rt-btn)) 70%,rgba(0,0,0,.25));color:var(--rt-ink);font:inherit;font-size:16px;font-weight:800;letter-spacing:.04em;line-height:1.2;cursor:pointer;box-shadow:none;text-shadow:none;-webkit-tap-highlight-color:transparent;transition:border-color .15s,background-color .15s,transform .08s}
html.atlas-skin .rt:not(#_):not(#_) .rt-choice{background:#fffdf8;border:2px solid #e9dcbd;color:#3c4258}
.rt:not(#_):not(#_) .rt-choice:active{transform:translateY(1px)}
@media (hover: hover){.rt:not(#_):not(#_) .rt-choice:hover{border-color:var(--rt-acc)}}
.rt:not(#_):not(#_) .rt-choice.on{border-color:var(--rt-acc);box-shadow:inset 0 0 0 1px var(--rt-acc)}
.rt:not(#_):not(#_) .rt-choice.right{border-color:var(--rt-ok);background:var(--rt-ok-bg);color:var(--rt-ink)}
.rt:not(#_):not(#_) .rt-choice.wrong{border-color:var(--rt-ng);background:var(--rt-ng-bg);animation:rtNudge .36s cubic-bezier(.36,.07,.19,.97)}
/* touch screens: every button a game puts on its board / task card is at least 44 × 44 (answers, 「振る」, bets …) */
@media (pointer: coarse){.rt:not(#_) .rt-main > .rt-board button, .rt:not(#_) .rt-task .rt-extra button{min-height:44px;min-width:44px;box-sizing:border-box}}
/* (card games: a row of cards in the hand wraps to a second line on phones rather than shrinking the cards below 44px) */
@media (pointer: coarse){.rt-main > .rt-board .pkr-row{flex-wrap:wrap;justify-content:center;row-gap:6px}}
/* ---- read-only pages ---- */
.rt:not(#_):not(#_) .rt-main:not(.has-board):not(.rt-finpage) > h2.rt-title{text-align:center}
/* ---- last page ---- */
.rt .rt-main.rt-finpage{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;text-align:center!important}
.rt .rt-main.rt-finpage > *{margin-left:auto!important;margin-right:auto!important;text-align:center!important}
.rt:not(#_):not(#_) .rt-main.rt-finpage h2.rt-title{text-align:center;font-size:24px;margin-top:14px}
.rt .rt-main.rt-finpage .rt-body{max-width:520px}
.rt-fin-emb{width:96px;height:96px;color:var(--rt-acc)}
.rt-fin-emb svg{width:100%;height:100%;display:block;overflow:visible}
.rt-fin-emb .r0{fill:color-mix(in srgb,var(--rt-acc) 12%,transparent)}
.rt-fin-emb .r1{fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-dasharray:264;stroke-dashoffset:264;transform:rotate(-90deg);transform-origin:48px 48px;animation:rtDraw .8s .1s cubic-bezier(.4,0,.2,1) forwards}
.rt-fin-emb .ck{fill:none;stroke:currentColor;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:60;stroke-dashoffset:60;animation:rtDraw .4s .75s ease-out forwards}
.rt-fin-emb .sp{fill:currentColor;opacity:0;transform-origin:48px 48px;animation:rtSpark .9s 1s ease-out forwards}
@keyframes rtSpark{0%{opacity:0;transform:scale(.6)}40%{opacity:.7}100%{opacity:0;transform:scale(1.25)}}
.rt-fin-emb.part .r2{fill:none;stroke:currentColor;stroke-width:5;stroke-linecap:round;stroke-dasharray:264;transform:rotate(-90deg);transform-origin:48px 48px;transition:stroke-dashoffset .6s}
.rt-fin-emb.part .r0{fill:none;stroke:color-mix(in srgb,var(--rt-acc) 22%,transparent);stroke-width:5}
.rt-fin-emb.part text{fill:var(--rt-ink);font:800 21px/1 ui-rounded,'SF Pro Rounded',system-ui,sans-serif}
.rt:not(#_):not(#_) .rt-fin-rest{display:inline-flex;align-items:center;min-height:44px;margin:0 0 0 10px;padding:0 6px;border:0;background:none;color:var(--rt-acc);font:inherit;font-size:15px;font-weight:800;text-decoration:underline;text-underline-offset:3px;cursor:pointer;box-shadow:none}
.rt-fin-meta{margin-top:2px;font-size:14.5px;font-weight:700;color:var(--rt-sub);letter-spacing:.04em;font-variant-numeric:tabular-nums}
.rt:not(#_):not(#_) .rt-finish{display:flex;flex-direction:column;align-items:stretch;gap:10px;margin:20px auto 4px;width:min(320px,100%)}
/* ---- footer ---- */
.rt:not(#_):not(#_) > .rt-bar{flex:none;display:flex;gap:10px;margin:0;padding:12px 0 2px;border:0;position:relative;background:none;box-shadow:none}
.rt:not(#_):not(#_) :is(.rt-bar, .rt-finish) button{flex:1 1 0;min-width:0;min-height:50px;height:auto;margin:0;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:14px;border:1px solid var(--rt-btn-bd);background:var(--rt-btn);color:var(--rt-btn-ink);font:inherit;font-size:16px;font-weight:800;letter-spacing:.02em;white-space:nowrap;cursor:pointer;box-shadow:none;text-shadow:none;transition:transform .12s,opacity .2s;-webkit-tap-highlight-color:transparent}
.rt:not(#_):not(#_) .rt-bar button[data-rt-act=next]{flex:1.7 1 0}
.rt:not(#_):not(#_) :is(.rt-bar, .rt-finish) button.go{border:0;background:var(--rt-go);color:var(--rt-go-ink2);box-shadow:var(--rt-go-sh)}
.rt:not(#_):not(#_) :is(.rt-bar, .rt-finish) button:active:not(:disabled){transform:translateY(1px) scale(.985)}
.rt:not(#_):not(#_) .rt-bar button:disabled{opacity:.32;cursor:default;box-shadow:none}
.rt:not(#_):not(#_) .rt-bar button[hidden]{display:none}
.rt:not(#_):not(#_) .rt-bar:has(> button[hidden]) > button{flex:0 1 50%}
/* game skin (2D, not the Atlas): every button of the tour has the site's main-button shape (shared/gobtn.css, 案4c): corners 11px, a 1px rim,
   letter spacing .08em, no gradient. Next / Play = the matt face (gobtn.css); Back, ×, 「もう一度」, Lessons = no face, a thin rim of the table's hue */
html:not(.atlas-skin) .rt{--rt-br:11px}
html:not(.atlas-skin) .rt:not(#_):not(#_) :is(.rt-bar, .rt-finish) button:not(.go), html:not(.atlas-skin) .rt:not(#_):not(#_) :is(.rt-x, .rt-again){background:none;border:1px solid var(--gob-rim2,var(--rt-btn-bd));color:var(--gob-sub,var(--rt-btn-ink));letter-spacing:.08em}
html:not(.atlas-skin) .rt:not(#_):not(#_) :is(.rt-bar, .rt-finish) button{border-radius:11px}
html:not(.atlas-skin) .rt:not(#_):not(#_) .rt-again{border-radius:11px}
html:not(.atlas-skin) .rt:not(#_):not(#_) :is(.rt-bar, .rt-finish) button.go{letter-spacing:.08em}
@media (hover: hover){html:not(.atlas-skin) .rt:not(#_):not(#_) :is(.rt-bar, .rt-finish) button:not(.go):hover:not(:disabled), html:not(.atlas-skin) .rt:not(#_):not(#_) :is(.rt-x, .rt-again):hover{border-color:var(--gob-rim2-h,var(--rt-btn-bd));color:var(--gob-ink,var(--rt-ink));background:color-mix(in srgb,var(--gob-face,var(--rt-btn)) 35%,transparent)}}
html.atlas-skin .rt:not(#_):not(#_) .rt-again{border-radius:14px}
.rt:not(#_):not(#_) .rt-bar button svg{width:18px;height:18px;flex:none}
html[lang=ar] .rt:not(#_):not(#_) .rt-bar button svg{transform:scaleX(-1)}
/* moving on by itself after a correct answer: the time left as a meter on Next (common rule of the Atlas) */
.rt:not(#_):not(#_) .rt-bar button.rt-auto{position:relative;overflow:hidden;isolation:isolate}
.rt:not(#_):not(#_) .rt-bar button.rt-auto::before{content:'';position:absolute;inset:0;z-index:-1;background:rgba(255,255,255,.22);transform-origin:left;animation:rtMeter var(--rt-t,1.8s) linear forwards}
.rt:not(#_):not(#_) .rt-bar button.rt-auto::after{content:'';position:absolute;left:12px;right:12px;bottom:6px;height:4px;border-radius:4px;background:var(--rt-meter);transform-origin:left;animation:rtMeter var(--rt-t,1.8s) linear forwards}
html[lang=ar] .rt:not(#_):not(#_) .rt-bar button.rt-auto::before,html[lang=ar] .rt:not(#_):not(#_) .rt-bar button.rt-auto::after{transform-origin:right}
@keyframes rtMeter{from{transform:scaleX(0)}to{transform:scaleX(1)}}
/* ---- intro page ---- */
.rt-intro{display:grid;gap:12px;text-align:start}
.rt-intro-hero{display:flex;align-items:center;gap:16px}
.rt-intro-hero img{flex:none;width:104px;height:104px;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.3))}
.rt-intro-facts{display:flex;flex-wrap:wrap;gap:8px}
.rt-intro-facts span{display:inline-flex;flex-direction:column;gap:2px;padding:7px 12px;border-radius:12px;background:var(--rt-card,rgba(255,255,255,.05));border:1px solid var(--rt-card-bd,rgba(255,255,255,.12));font-size:14.5px;font-weight:700;color:var(--rt-ink,#eee)}
.rt-intro-facts small{font-size:13px;font-weight:700;color:var(--rt-sub,#9aa);letter-spacing:.04em}
.rt-intro-sec{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:start;align-content:start;padding:13px 15px;border-radius:16px;background:var(--rt-card,rgba(255,255,255,.035));border:1px solid var(--rt-card-bd,rgba(255,255,255,.1))}
.rt-intro-sec i{font-style:normal;width:26px;height:26px;grid-row:span 2;color:var(--rt-acc,#e2c275)}
.rt-intro-sec i svg{width:100%;height:100%;display:block}
.rt-intro-sec b{font-size:14.5px;color:var(--rt-ink,#eee);letter-spacing:.04em}
.rt-intro-sec p{margin:0;font-size:15px;line-height:1.72;color:var(--rt-sub,#ccc)}
.rt:not(#_):not(#_) .rt-intro-facts small{font-size:13px}   /* (floors for small print the games put in the pages: 12px at least) */
.rt:not(#_):not(#_) .rt-main table :is(th, td){font-size:13px}
html[lang=ar] .rt-intro{direction:rtl}
/* intro page that does not fit (phones …, 2026-12-05): one section at a time behind tabs (overview / history / how to win / culture),
   the open section scrolls by itself and fades at the foot while there is more — the page itself never scrolls */
.rt-main:has(> .rt-html > .rt-intro.rt-tabbed){justify-content:flex-start;overflow:hidden}
.rt-main > .rt-html:has(> .rt-intro.rt-tabbed){flex:1 1 auto;min-height:0;display:flex;flex-direction:column;margin-bottom:0}
.rt-main > .rt-html:has(> .rt-intro.rt-tabbed) > :not(.rt-intro){display:none}
.rt-intro.rt-tabbed{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:10px}
.rt-intro.rt-tabbed .rt-intro-sec{display:none}
.rt-intro.rt-tabbed .rt-intro-sec.on{display:block;flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 15px}
.rt-intro.rt-tabbed .rt-intro-sec.on > i, .rt-intro.rt-tabbed .rt-intro-sec.on > b{display:none}
.rt-intro.rt-tabbed .rt-intro-sec.rt-more{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),transparent)}
.rt-intro.rt-tabbed .rt-intro-sec.rt-intro-ov > *{margin:0}
.rt-intro.rt-tabbed .rt-intro-sec.rt-intro-ov.on{padding:0;background:none;border:0}   /* (the game's own overview card is the frame) */
.rt-intro-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:3px;border-radius:var(--rt-br,14px);background:var(--rt-card,rgba(255,255,255,.04));border:1px solid var(--rt-card-bd,rgba(255,255,255,.1))}
.rt:not(#_):not(#_) .rt-intro-tabs button{flex:1 1 auto;min-width:0;min-height:44px;margin:0;padding:0 6px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:0;border-radius:calc(var(--rt-br,14px) - 3px);background:none;color:var(--rt-sub);font:inherit;font-size:14.5px;font-weight:700;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;box-shadow:none;-webkit-tap-highlight-color:transparent}
.rt:not(#_):not(#_) .rt-intro-tabs button svg{flex:none;width:18px;height:18px;color:var(--rt-acc)}
.rt:not(#_):not(#_) .rt-intro-tabs button[aria-selected=true]{background:color-mix(in srgb,var(--rt-acc) 16%,transparent);color:var(--rt-ink);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--rt-acc) 45%,transparent)}
@media (max-width: 400px), (max-height: 560px){.rt:not(#_):not(#_) .rt-intro-tabs button svg{display:none}}
@media (max-width: 520px){.rt-intro.rt-tabbed .rt-intro-hero img{width:76px;height:76px}.rt-intro.rt-tabbed .rt-intro-hero{gap:12px}}
@media (max-width: 380px){.rt-intro.rt-tabbed .rt-intro-hero img{width:52px;height:52px}.rt-intro.rt-tabbed .rt-intro-hero{gap:10px}.rt-intro.rt-tabbed .rt-intro-facts{gap:4px}.rt-intro.rt-tabbed .rt-intro-facts span{padding:4px 9px}.rt-intro.rt-tabbed{gap:8px}}   /* (narrow phones, long languages: the intro page fits without scrolling) */
@media (max-height: 560px){
  .rt-intro.rt-tabbed{display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:8px 14px}
  .rt-intro.rt-tabbed .rt-intro-hero{grid-column:1;grid-row:1;gap:10px;align-items:flex-start;min-height:0;overflow:hidden}
  .rt-intro.rt-tabbed .rt-intro-hero img{display:none}
  .rt-intro.rt-tabbed .rt-intro-facts{gap:5px}.rt-intro.rt-tabbed .rt-intro-facts span{flex-direction:row;align-items:baseline;gap:6px;padding:3px 9px;font-size:13.5px;line-height:1.35}
  .rt-intro.rt-tabbed .rt-intro-tabs{grid-column:1;grid-row:2}
  .rt-intro.rt-tabbed .rt-intro-sec.on{grid-column:2;grid-row:1 / 3;align-self:stretch;max-height:100%}
  .rt:not(#_):not(#_) .rt-main:has(> .rt-html > .rt-intro.rt-tabbed) > h2.rt-title{margin-bottom:4px}
}
html[lang=ar] .rt-body,html[lang=ar] .rt h2.rt-title,html[lang=ar] .rt-task,html[lang=ar] .rt > .rt-hd,html[lang=ar] .rt > .rt-bar,html[lang=ar] .rt-side,html[lang=ar] .rt-finpage{direction:rtl}
/* ---- phones: a little tighter (still ≥ 15px text) ---- */
@media (max-width: 520px){
  .rt:not(#_):not(#_) h2.rt-title{font-size:18.5px;margin-bottom:5px}
  .rt:not(#_):not(#_) .rt-body{font-size:15px;line-height:1.62}
  .rt:not(#_):not(#_) .rt-body p{margin-bottom:3px}
  .rt:not(#_):not(#_) .rt-task{font-size:15px;padding:8px 11px 8px 10px;margin-top:6px}
  .rt:not(#_):not(#_) .rt-main.has-board > .rt-side{padding:9px 11px 9px;border-radius:16px}
  .rt:not(#_):not(#_) .rt-msg{font-size:14px;margin-top:6px}
  .rt:not(#_):not(#_) .rt-again{width:44px;padding:0;justify-content:center;border-radius:var(--rt-br,14px)}   /* phones: ↺ alone (the message gets the width) */
  .rt:not(#_):not(#_) .rt-again span{display:none}
  .rt:not(#_):not(#_) .rt-again svg{width:19px;height:19px}
}
/* phones held sideways / short windows */
@media (max-height: 560px){
  .rt:not(#_):not(#_) > .rt-hd{margin:0 0 4px;min-height:44px}
  .rt:not(#_):not(#_) > .rt-bar{padding-top:6px}
  .rt:not(#_):not(#_) :is(.rt-bar, .rt-finish) button{min-height:44px;font-size:15px}
  .rt:not(#_):not(#_).rt-row .rt-main.has-board > .rt-side{padding:8px 13px}
  .rt:not(#_):not(#_).rt-row .rt-main.has-board .rt-task{margin-top:8px}
  .rt:not(#_):not(#_) h2.rt-title{font-size:17.5px;margin-bottom:2px}
  .rt:not(#_):not(#_) .rt-body{font-size:15px;line-height:1.55}
  .rt:not(#_):not(#_) .rt-task{font-size:15px}
  .rt-fin-emb{width:64px;height:64px}
  .rt:not(#_):not(#_) .rt-finish{margin-top:10px}
  /* side by side on a short screen: Back / Next sit under the text card, so the board gets the full height */
  .rt:not(#_):not(#_).rt-row:has(> .rt-main.has-board) > .rt-bar{position:absolute;bottom:0;inset-inline-start:0;width:calc(100% - var(--rt-bw) - var(--rt-cgap,18px));padding:0}
  /* …and the step bar with × sits over the board column, so the text column gets the whole height (no cut, 2026-12-05) */
  .rt:not(#_):not(#_).rt-row:has(> .rt-main.has-board) > .rt-hd{position:absolute;top:0;inset-inline-end:0;width:calc(var(--rt-bw) + var(--rt-cgap,18px) - 8px);margin:0;z-index:2;gap:8px}
  /* (a page text too long for the card even then: Back / Next go under the board, the card takes the whole height) */
  .rt:not(#_):not(#_).rt-row.rt-barR:has(> .rt-main.has-board) > .rt-bar{inset-inline-start:auto;inset-inline-end:0;width:calc(var(--rt-bw) + var(--rt-cgap,18px) - 8px);gap:8px}
  .rt:not(#_):not(#_).rt-row.rt-barR > .rt-main.has-board > .rt-side{margin-bottom:0}
  .rt:not(#_):not(#_).rt-row.rt-barR > .rt-main.has-board > .rt-board{align-self:start;margin-top:50px}
  /* (long tours on a narrow board column: the count makes way so every step stays ≥ 11px wide to tap; the bar still shows where you are) */
  .rt:not(#_):not(#_).rt-row.rt-nocount:has(> .rt-main.has-board) > .rt-hd .rt-count{display:none}
  /* (still too narrow — a very long tour: the bar is only a picture of the progress; Back / Next and swiping move the pages) */
  .rt:not(#_):not(#_).rt-row.rt-segthin > .rt-hd .rt-seg{pointer-events:none}
  .rt:not(#_):not(#_).rt-row.rt-segthin > .rt-hd .rt-seg > span::before{left:.5px;right:.5px}
  .rt:not(#_):not(#_) .rt-main.has-board > .rt-side.rt-more{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),transparent)}
  .rt:not(#_):not(#_).rt-row > .rt-main.has-board > .rt-board{align-self:end}
  .rt:not(#_):not(#_).rt-row > .rt-main.has-board > .rt-side{align-self:stretch;margin-bottom:54px}
  /* read-only pages with a picture (.tour-pic, 2026-12-05): text on the left, the picture on the right as tall as the page — it was
     cut by Back / Next below the text */
  .rt:not(#_):not(#_) .rt-main:not(.has-board):has(> .rt-html > .tour-pic){display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr);column-gap:20px;align-content:stretch;overflow:hidden}
  .rt:not(#_):not(#_) .rt-main:not(.has-board):has(> .rt-html > .tour-pic) > h2.rt-title{grid-column:1;grid-row:1;text-align:start;align-self:end}
  .rt:not(#_):not(#_) .rt-main:not(.has-board):has(> .rt-html > .tour-pic) > .rt-body{grid-column:1;grid-row:2;align-self:start;min-height:0;overflow-y:auto}
  .rt:not(#_):not(#_) .rt-main:not(.has-board):has(> .rt-html > .tour-pic) > .rt-html{grid-column:2;grid-row:1 / 3;margin:0;min-height:0;height:100%;display:flex;align-items:center;justify-content:center}
  .rt:not(#_):not(#_) .rt-main:not(.has-board) > .rt-html > .tour-pic{height:100%;max-height:100%;min-height:0;display:flex;align-items:center;justify-content:center;gap:8px}
  .rt:not(#_):not(#_) .rt-main:not(.has-board) > .rt-html > .tour-pic > svg{height:100%;width:auto;max-width:48vw;max-height:100%}
  /* (2026-12-05 v3) the task card always stays in sight (a ✓/✗ takes the task line's place, so it never grows): a text too long for the
     card scrolls by itself above it, with a fade at its foot; ↺ is a square icon button */
  .rt:not(#_):not(#_) .rt-main.has-board > .rt-side{overflow:hidden}
  .rt:not(#_):not(#_) .rt-main.has-board .rt-text, .rt:not(#_):not(#_).rt-row .rt-main.has-board .rt-text{flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
  .rt:not(#_):not(#_) .rt-again{width:44px;padding:0;justify-content:center;border-radius:var(--rt-br,14px);margin-top:4px}
  .rt:not(#_):not(#_) .rt-again span{display:none}
  .rt:not(#_):not(#_) .rt-msg{margin-top:4px;font-size:14px;line-height:1.42}
}
/* PC: big text, the board as big as the height allows */
@media (hover: hover) and (pointer: fine) and (min-width: 820px){
  .rt{--rt-bw:clamp(340px, calc(100vh - 420px), 600px)}
  .rt:not(#_):not(#_) .rt-count{font-size:17px}
  .rt:not(#_):not(#_) h2.rt-title{font-size:26px;margin-bottom:12px}
  .rt:not(#_):not(#_) .rt-body{font-size:17px;line-height:1.8}
  .rt:not(#_):not(#_) .rt-task{font-size:17.5px;padding:14px 18px 14px 14px}
  .rt:not(#_):not(#_) .rt-qi{width:24px;height:24px}
  .rt:not(#_):not(#_) .rt-msg{font-size:16px}
  .rt:not(#_):not(#_) > .rt-bar{justify-content:center}
  .rt:not(#_):not(#_) .rt-bar button{flex:0 1 180px}
  .rt:not(#_):not(#_) .rt-bar button[data-rt-act=next]{flex:0 1 260px}
  .rt:not(#_):not(#_) .rt-seg{max-width:620px;margin-inline:auto}
  .rt-intro{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
  .rt-intro-hero{grid-column:1 / -1;justify-content:center;gap:22px}
  .rt-intro-hero img{width:128px;height:128px}
  .rt-intro-facts span{font-size:16.5px;padding:9px 16px}.rt-intro-facts small{font-size:14px}
  .rt-intro-sec{grid-template-columns:1fr;gap:8px;padding:18px 20px}
  .rt-intro-sec i{grid-row:auto;width:30px;height:30px}
  .rt-intro-sec b{font-size:17px}.rt-intro-sec p{font-size:16px;line-height:1.8}
}
@media (hover: hover) and (pointer: fine) and (min-width: 820px) and (max-height: 820px){
  .rt-intro{gap:12px}.rt-intro-hero img{width:92px;height:92px}
  .rt-intro-sec{padding:12px 16px;gap:4px}.rt-intro-sec p{font-size:15.5px;line-height:1.7}
}
@media (prefers-reduced-motion: reduce){.rt *, .rt *::before, .rt *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition:none!important}}
`;
const IC = {
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  task: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="rp" cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="6.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/></svg>',
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".16"/><path class="ck" d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ng: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".16"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".14"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="7.5" cy="12" r="1.6" fill="currentColor"/><circle cx="16.5" cy="12" r="1.6" fill="currentColor"/></svg>',
  again: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6.5 3.5v4h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fin: '<svg viewBox="0 0 96 96" aria-hidden="true"><circle class="r0" cx="48" cy="48" r="42"/><circle class="r1" cx="48" cy="48" r="42"/><path class="ck" d="M31 49.5l11.5 11.5L66 37.5"/><g class="sp"><circle cx="48" cy="1" r="2.4"/><circle cx="93" cy="34" r="2"/><circle cx="83" cy="86" r="2.4"/><circle cx="12" cy="85" r="2"/><circle cx="4" cy="32" r="2.4"/></g></svg>',
  hist: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h10.5a2 2 0 0 1 2 2V19a1.5 1.5 0 0 1-1.5 1.5H7.5A2.5 2.5 0 0 1 5 18V4.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.5 8h6.5M8.5 11.5h6.5M8.5 15h4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  win: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 4h9v4.5a4.5 4.5 0 0 1-9 0z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4M12 13v3.5M8.5 20h7M10 16.5h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cult: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 12h17M12 3.5c2.6 2.3 3.8 5.2 3.8 8.5s-1.2 6.2-3.8 8.5c-2.6-2.3-3.8-5.2-3.8-8.5S9.4 5.8 12 3.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
};
function injectCss() { if (!document.getElementById('rtCss')) { const st = document.createElement('style'); st.id = 'rtCss'; st.textContent = CSS; document.head.appendChild(st); } }
function create(o) {
  injectCss();
  const mount = () => typeof o.mount === 'string' ? document.querySelector(o.mount) : o.mount;
  const L = () => { const l = o.lang ? o.lang() : 'ja'; return S[l] ? l : 'en'; };
  const tx = (k, v) => { let s = S[L()][k]; if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => v[x]); return s; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TW = x => window.TapWord ? TapWord.fix(x, o.lang ? o.lang() : undefined) : x;
  const val = x => TW(typeof x === 'function' ? x() : x);
  const pages = o.pages.concat([{ id: '_finish', finish: true }]);
  const get = () => { try { return JSON.parse(localStorage.getItem(o.store) || '{}'); } catch (e) { return {}; } };
  const mark = id => { const d = get(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(o.store, JSON.stringify(d)); } catch (e) {} const m = mount(); const b = m && m.querySelector(`.rt-seg [data-rs="${pages.findIndex(x => x.id === id)}"]`); if (b) b.classList.add('ok'); if (o.onMark) o.onMark(id); };
  let gen = 0, timers = [];
  const tour = { page: 0 };
  function stop() { gen++; timers.forEach(clearTimeout); timers = []; const P = pages[tour.page]; if (P && P.teardown) try { P.teardown(); } catch (e) {} }
  function render() {
    stop();
    const m = mount(); if (!m) return;
    const P = pages[tour.page], n = pages.length, done = get();
    const v = o.variant || (() => { try { return localStorage.getItem('rt-variant'); } catch (e) { return null; } })() || 'a';
    let h = `<div class="rt" data-rtv="${esc(v)}"><div class="rt-hd"><div class="rt-count" aria-live="polite">${tour.page + 1}<small>/ ${n}</small></div>` +
      // (2026-12-05) one control 44 px tall (not a row of thin buttons): a tap at a part of it opens that page; with the keyboard it takes the
      // focus (Tab) and ← → / Home / End move through the pages
      `<div class="rt-seg" role="slider" tabindex="0" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${tour.page + 1}" aria-label="${esc(tx('step', { n: tour.page + 1 }))}">${pages.map((x, j) => `<span data-rs="${j}" class="${j === tour.page ? 'cur' : ''} ${done[x.id] ? 'ok' : ''}"></span>`).join('')}</div>` +
      `<button type="button" class="rt-x" data-rt-act="close" aria-label="${esc(tx('close'))}">${IC.x}</button></div><div class="rt-main${P.setup ? ' has-board' : ''}${P.finish ? ' rt-finpage' : ''}">`;
    if (P.finish) {
      // all the tasks cleared: the big check and 「これで遊べます！」. Not yet: a ring filled as far as done, how many pages are left
      // and a quiet link to the first page still to do (2026-12-05)
      const tot = n - 1, dn = Math.min(pages.filter(x => !x.finish && done[x.id]).length, tot), all = dn >= tot, left = pages.findIndex(x => !x.finish && !done[x.id]);
      const ring = all ? IC.fin : `<svg viewBox="0 0 96 96" aria-hidden="true"><circle class="r0" cx="48" cy="48" r="42"/><circle class="r2" cx="48" cy="48" r="42" style="stroke-dashoffset:${(264 * (1 - dn / Math.max(1, tot))).toFixed(1)}"/><text x="48" y="56" text-anchor="middle">${dn}/${tot}</text></svg>`;
      h += `<div class="rt-fin-emb${all ? '' : ' part'}">${ring}</div><h2 class="rt-title">${esc(tx(all ? 'finT' : 'finT2'))}</h2><div class="rt-body"><p>${all ? finLines(tx('finB')) : esc(tx('finB2'))}</p></div>` +
        `<div class="rt-fin-meta">${all ? `${esc(tx('dn'))} ${dn} / ${tot}` : `${esc(tx('left', { n: tot - dn }))}<button type="button" class="rt-fin-rest" data-rt="${left}">${esc(tx('rest'))}</button>`}</div><div class="rt-finish">` +
        (o.play ? `<button type="button" class="go" data-rt-act="play">${esc(tx('play'))}</button>` : '') +
        (o.lessons ? `<button type="button" class="${o.play ? 'rt-sub' : 'go'}" data-rt-act="lessons">${esc(tx('lessons'))}</button>` : '') + `</div>`;
    } else {
      const tx0 = `<h2 class="rt-title">${val(P.title)}</h2><div class="rt-body">${val(P.body) || ''}</div>` + (P.html ? `<div class="rt-html">${val(P.html)}</div>` : '');
      // board pages: title / text in .rt-text (scrolls by itself), then the fixed-size board and the task (see layout())
      h += P.setup ? `<div class="rt-side"><div class="rt-text">${tx0}</div><div class="rt-task"></div></div><div class="rt-board"></div>` : tx0;
    }
    h += `</div><div class="rt-bar"><button type="button" data-rt-act="prev" ${tour.page === 0 ? 'disabled' : ''}>${IC.prev}<span>${esc(tx('prev'))}</span></button><button type="button" class="go" data-rt-act="next" ${tour.page === n - 1 ? 'disabled' : ''}><span>${esc(tx('next'))}</span>${IC.next}</button></div></div>`;
    const segF = !!(document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('rt-seg') && m.contains(document.activeElement));
    m.innerHTML = h;
    if (segF) { const s2 = m.querySelector('.rt-seg'); if (s2) s2.focus({ preventScroll: true }); }   // (moving with ← → on the step bar keeps the focus there)
    if (!layout() && P.setup) {   // the dialog is not laid out yet (still hidden): draw again once it has its size
      const my = gen; let k = 0;
      const again = () => { if (gen !== my + 1 && gen !== my) return; const mm = mount(), mn = mm && mm.querySelector('.rt-main'); if (mn && mn.clientWidth > 40 && mn.clientHeight > 40) render(); else if (++k < 60) requestAnimationFrame(again); };
      requestAnimationFrame(again);
    }
    if (P.finish || !P.setup) mark(P.id);
    if (P.setup) start(); else { fit(); requestAnimationFrame(fit); }
    if (P.finish) { const sk = m.querySelector('.rt-bar [data-rt-act=next]'); if (sk) sk.hidden = true; }   // read-only pictures are fitted too
  }
  // last page text: line break before the final sentence (「…対局してみましょう。」／「上達のコツや作戦は…」)
  function finLines(str) {
    const m = String(str).trim().match(/^(.*[。．.!?！？।؟])\s*([^。．.!?！？।؟]+[。．.!?！？।؟]?)$/);
    return m ? esc(m[1]) + '<br>' + esc(m[2]) : esc(str);
  }
  function start() {
    const m = mount(), P = pages[tour.page], my = ++gen;
    const board = m.querySelector('.rt-board'), task = m.querySelector('.rt-task');
    const st = { msg: '', cls: '', done: false, extra: '' };
    const alive = () => gen === my && pages[tour.page] === P;
    const drawTask = () => {
      if (!alive()) return;
      const q = val(P.task);
      // the ✓/✗ line and the 「もう一度」 button always keep their space (empty / hidden until used),
      // so a message never pushes the board around or makes it shrink
      const mi = st.cls === 'ok' ? IC.ok : st.cls === 'ng' ? IC.ng : IC.info;
      // (2026-12-05) a ✓/✗ verdict takes the place of the task line in the same card (the card keeps its height), so it never pushes the
      // page text up under the card (upright) or out of sight below Back / Next (held sideways)
      // (a hint the page says — 「今です！…」「まず見てみましょう…」 — takes the same place: it is the task's next step)
      const said = !!st.msg, h0 = said && !task.classList.contains('rt-said') ? task.offsetHeight : 0;
      if (st.msg && (st.cls === 'ok' || st.cls === 'ng')) task.dataset.st = st.cls; else delete task.dataset.st;
      task.classList.toggle('rt-said', said); if (!said) task.style.minHeight = '';
      task.innerHTML = (q ? `<div class="rt-q"><i class="rt-qi">${IC.task}</i><span>${q}</span></div>` : '') + (st.extra ? `<div class="rt-extra">${st.extra}</div>` : '') + `<div class="rt-fb"><div class="rt-msg ${st.msg ? st.cls : 'is-empty'}" aria-live="polite">${st.msg ? `<i class="rt-mi">${mi}</i><span>${TW(st.msg)}</span>` : ''}</div>` +
        `<button type="button" class="rt-again${st.done && !st.adv ? '' : ' is-idle'}" data-rt-act="again" title="${esc(tx('again'))}" aria-label="${esc(tx('again'))}"${st.done && !st.adv ? '' : ' tabindex="-1" aria-hidden="true" disabled'}>${IC.again}<span>${esc(tx('again'))}</span></button></div>`;
      if (h0) task.style.minHeight = h0 + 'px';
      if (st.msg) { const sd = task.closest('.rt-side'); if (sd && sd.scrollHeight > sd.clientHeight + 1) { const d = task.getBoundingClientRect().bottom - sd.getBoundingClientRect().bottom + 12; if (d > 0) sd.scrollTop += d; } }
    };
    board.innerHTML = '';
    const api = {
      board, alive, state: st,
      say(msg, cls) { st.msg = msg || ''; st.cls = cls || ''; drawTask(); },
      setTask(html) { st.extra = html || ''; drawTask(); },
      watch() { st.msg = esc(tx('watch')); st.cls = ''; drawTask(); },
      // correct: mark, show ✓, then move on to the next page automatically (common spec).
      // opt.next === false keeps the page (e.g. an animation still has to play: call api.next() when it is done);
      // opt.delay changes the wait (default 1800 ms, or o.nextDelay).
      ok(msg, opt) {
        if (!alive()) return; opt = opt || {};
        st.done = true; st.adv = opt.next !== false && o.autoNext !== false; st.msg = msg || esc(tx('ok')); st.cls = 'ok'; mark(P.id); drawTask(); if (o.sound) o.sound('ok');
        if (opt.next !== false && o.autoNext !== false) api.next(opt.delay);
      },
      next(delay) {
        const ms = delay == null ? (o.nextDelay || 1800) : delay;
        const nb = m.querySelector('.rt-bar [data-rt-act=next]');   // the time left, as a meter on Next
        if (nb && !nb.disabled && ms > 300) { nb.style.setProperty('--rt-t', ms + 'ms'); nb.classList.remove('rt-auto'); void nb.offsetWidth; nb.classList.add('rt-auto'); }
        api.timer(() => go(tour.page + 1), ms);
      },
      done() { if (!alive()) return; st.done = true; mark(P.id); drawTask(); },
      ng(msg, opt) {
        if (!alive()) return; opt = opt || {};
        st.msg = msg || esc(tx('ng')); st.cls = 'ng'; drawTask(); if (o.sound) o.sound('ng');
        if (opt.reset !== false) api.timer(() => render(), opt.delay || 2400);
        else { const m0 = st.msg; api.timer(() => { if (st.msg === m0 && st.cls === 'ng') { st.msg = ''; st.cls = ''; drawTask(); } }, opt.delay || 3200); }   // (the board stays: the task line comes back)
      },
      reset() { render(); },
      timer(fn, ms) { const id = setTimeout(() => { if (alive()) fn(); }, ms); timers.push(id); return id; },
      sleep(ms) { return new Promise(res => { const id = setTimeout(() => { if (alive()) res(); }, ms); timers.push(id); }); },
    };
    drawTask(); grow();
    try { P.setup(api); } catch (e) { console.error(e); }
    const tt = m.querySelector('.rt-text'); requestAnimationFrame(() => more(tt));
  }
  // fixed board size (common spec): computed from the size of .rt-main only, so it is the same on every page and does not
  // change when a ✓/✗ message appears; only a window resize / rotation changes it
  // the tallest title + text of all board pages at a given width (column layout): the board is sized so that the text of
  // every page fits without scrolling when there is room (the board stays one fixed size on every page)
  const tnCache = {};
  // web fonts arriving later change the text size: measure again and re-lay out
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { for (const k in tnCache) delete tnCache[k]; if (visible()) fit(); });
  function textNeed(w, full, only) {   // full: title + text + the whole task card (side by side); only: this page alone
    const m = mount(), main = m && m.querySelector('.rt-main'); if (!main) return 0;
    // (2026-12-05) a page with P.ownSize (a long text over a smaller board — タフルのアード・リー…) gets its own board size from its own
    // text, and is left out of the others' (their board keeps one size and is not made small for it)
    const cur = only || pages[tour.page], own = !!only || !!(cur && cur.setup && val(cur.ownSize)), list = own ? [cur] : pages.filter(P => !val(P.ownSize));
    textNeed.own = own;
    const key = Math.round(w) + '|' + document.documentElement.lang + '|' + innerWidth + (full ? '|f' : '') + (own ? '|' + cur.id : ''); if (tnCache[key] != null) return tnCache[key];
    const pr = document.createElement('div'); pr.className = 'rt-text';
    pr.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:${w}px;height:auto;max-height:none;overflow:visible;-webkit-mask-image:none;mask-image:none`;
    // (2026-12-05) …plus whatever a long task line (3 lines and more) needs past the 2 lines box2() keeps for it, so the text of such
    // a page does not run under the task card
    const tq = document.createElement('div'); tq.className = 'rt-task';
    tq.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:${w}px;box-sizing:border-box;height:auto`;
    main.appendChild(pr); main.appendChild(tq); let mx = 0;
    const fs = parseFloat(getComputedStyle(tq).fontSize) || 15, base = fs * 1.5 * 2 + parseFloat(getComputedStyle(tq).paddingTop) + parseFloat(getComputedStyle(tq).paddingBottom) + 3;
    for (const P of list) {
      if (!P.setup || P.finish) continue;
      let ex = 0; try { const q = val(P.task); if (q) { tq.innerHTML = `<div class="rt-q"><i class="rt-qi"></i><span>${q}</span></div>`; ex = full ? tq.offsetHeight + (parseFloat(getComputedStyle(tq).marginTop) || 0) : Math.max(0, tq.offsetHeight - base); } } catch (e) {}
      // P.measure: other texts the page may show in its body (e.g. after a tap) — room is kept for them too
      for (const bd of [val(P.body) || ''].concat(P.measure ? val(P.measure) || [] : [])) {
        try { pr.innerHTML = `<h2 class="rt-title">${val(P.title)}</h2><div class="rt-body">${bd}</div>` + (P.html ? `<div class="rt-html">${val(P.html)}</div>` : ''); mx = Math.max(mx, pr.scrollHeight + ex); } catch (e) {}
      }
    }
    pr.remove(); tq.remove();
    return (tnCache[key] = Math.ceil(mx) + 4);
  }
  function layout() {
    const m = mount(), rt = m && m.querySelector('.rt'), main = rt && rt.querySelector('.rt-main');
    if (!main) return false;
    let needFn = textNeed, b = box2(main, val(o.aspect), textNeed);
    // (2026-12-05) a page whose own text does not fit the room the shared board size leaves (a long language — de・ru …) gets its own,
    // smaller board on that page only, so its text is never cut (phones upright)
    if (b && !b.row && b.tcol != null && !matchMedia(PCQ).matches) { const cur = pages[tour.page];
      if (cur && cur.setup && !val(cur.ownSize)) { const one = (w, f) => textNeed(w, f, cur); one.own = true; const cs = getComputedStyle(main), W = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        if (one(W - 24) > b.tcol + 2) { const b1 = box2(main, val(o.aspect), one); if (b1) { b = b1; needFn = one; } } } }
    if (!b) return false;
    for (let k2 = 0; k2 < 2; k2++) {   // (side by side on a short screen the buttons leave the flow: main grows, so measure once more)
      const was = rt.classList.contains('rt-row');
      rt.classList.toggle('rt-row', b.row); rt.classList.toggle('rt-col', !b.row); rt.classList.toggle('rt-wide', !!b.wide); rt.classList.toggle('rt-barR', !!b.barR); rt.dataset.room = b.room; rt.dataset.roomW = b.roomW;   // (the room the board's row / column has: tools/ruletour-audit.js)
      for (const k in b.vars) rt.style.setProperty(k, b.vars[k]);
      rt.dataset.bh0 = b.bh;
      if (was === b.row && k2) break;
      const b2 = box2(main, val(o.aspect), needFn); if (!b2 || (b2.row === b.row && b2.bw === b.bw && b2.bh === b.bh && b2.barR === b.barR)) break; b = b2;
    }
    { const hd = rt.querySelector('.rt-hd'), n = pages.length; rt.classList.remove('rt-nocount', 'rt-segthin');
      if (hd && !matchMedia(PCQ).matches && !(b.row && innerHeight <= 560)) { const sg = hd.querySelector('.rt-seg'); if (sg && sg.clientWidth / n < 11) rt.classList.add('rt-nocount'); }   // (phones upright, long tours: the count makes way)
      if (b.row && !matchMedia(PCQ).matches && innerHeight <= 560 && hd) { const sg = hd.querySelector('.rt-seg');
        if (sg && sg.clientWidth / n < 11) { rt.classList.add('rt-nocount'); if (sg.clientWidth / n < 11) { rt.classList.remove('rt-nocount'); rt.classList.add('rt-segthin'); } } } }
    { const sd = main.querySelector('.rt-side'); if (sd) { if (getComputedStyle(sd).overflowY !== 'visible') more(sd); else sd.classList.remove('rt-more'); } }
    more(main.querySelector('.rt-text'));
    if (main.querySelector('.rt-task')) grow();   // (a relayout — fonts arriving, resize — gives the grown board its height again)
    return true;
  }
  // o.grow (phones upright): the board also takes the height the text card of this page leaves free (card tables, dominoes …:
  // boards that draw into any box from api.board.clientWidth / Height). Room for one ✓/✗ line is kept, so the board does not
  // change when the message appears; its width stays the same on every page.
  function grow() {
    const g = typeof o.grow === 'function' ? o.grow() : o.grow;
    const m = mount(), rt = m && m.querySelector('.rt'), main = rt && rt.querySelector('.rt-main.has-board');
    if (!g || !main || !rt.classList.contains('rt-col') || matchMedia(PCQ).matches) return;
    const side = main.querySelector('.rt-side'); if (!side) return;
    const bh0 = +rt.dataset.bh0 || parseFloat(rt.style.getPropertyValue('--rt-bh')) || 0, bw = parseFloat(rt.style.getPropertyValue('--rt-bw')) || 0;
    rt.style.setProperty('--rt-bh', bh0 + 'px');   // measure the card against the plain board size
    const gap = parseFloat(getComputedStyle(main).rowGap) || 8;
    const free = Math.floor(main.clientHeight - side.offsetHeight - gap - 30);
    const bh = Math.max(bh0, Math.min(free, Math.round(bw * 1.6)));
    if (bh > bh0) rt.style.setProperty('--rt-bh', bh + 'px');
  }
  // read-only pages with a picture (no task): if the page overflows, shrink the picture (--rt-bw) so it fits without scrolling
  function fit() {
    const m = mount(), rt = m && m.querySelector('.rt'), main = rt && rt.querySelector('.rt-main');
    if (!main || main.classList.contains('has-board')) { layout(); return; }
    introTabs(main);
    const bd = main.querySelector('.rt-html .tour-pic');
    layout();
    if (!bd || !main.clientHeight) return;
    for (let k = 0; k < 3; k++) {
      const over = main.scrollHeight - main.clientHeight; if (over <= 1) break;
      const el = bd.firstElementChild || bd, w = el.getBoundingClientRect().width, h = el.getBoundingClientRect().height || w;
      if (!w) break;
      rt.style.setProperty('--rt-bw', Math.max(220, Math.floor(w - (over + 2) * w / h)) + 'px');
    }
  }
  // the intro page (RuleTour.intro): when it does not fit, show one section at a time behind tabs (the game's overview block, if
  // any, becomes the first tab). Built after layout, only if the page overflows: PC windows with room keep the three columns.
  function introTabs(main) {
    const it = main.querySelector('.rt-main > .rt-html > .rt-intro'); if (!it) return;
    if (!it.classList.contains('rt-tabbed')) {
      if (main.scrollHeight <= main.clientHeight + 3 && !it.dataset.tabs) return;
      const hero = it.querySelector('.rt-intro-hero'), html = it.parentElement;
      const pre = [...html.children].filter(x => x !== it && (x.compareDocumentPosition(it) & Node.DOCUMENT_POSITION_FOLLOWING));
      if (pre.length) { const ov = document.createElement('div'); ov.className = 'rt-intro-sec rt-intro-ov'; ov.dataset.k = 'ov'; pre.forEach(x => ov.appendChild(x)); it.insertBefore(ov, hero ? hero.nextSibling : it.firstChild); }
      const secs = [...it.querySelectorAll(':scope > .rt-intro-sec')]; if (secs.length < 2) return;
      const lab = IL[o.lang && IL[o.lang()] ? o.lang() : 'en'] || IL.en;
      const tabs = document.createElement('div'); tabs.className = 'rt-intro-tabs'; tabs.setAttribute('role', 'tablist'); tabs.dataset.noswipe = '';
      tabs.innerHTML = secs.map((x, j) => { const k = x.dataset.k || ['hist', 'win', 'cult'].find(c => x.classList.contains(c)) || 'k' + j; x.dataset.k = k;
        const ic = x.querySelector(':scope > i'); return `<button type="button" role="tab" data-rt-intro="${k}">${ic ? ic.innerHTML : ''}<span>${esc(k === 'ov' ? lab.ov : (x.querySelector(':scope > b') || {}).textContent || '')}</span></button>`; }).join('');
      it.insertBefore(tabs, hero ? hero.nextSibling : it.firstChild);
      it.classList.add('rt-tabbed'); it.dataset.tabs = '1';
    }
    const ks = [...it.querySelectorAll('.rt-intro-tabs button')].map(b => b.dataset.rtIntro);
    const k = ks.includes(tour.introTab) ? tour.introTab : ks[0];
    it.querySelectorAll('.rt-intro-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.rtIntro === k));
    it.querySelectorAll(':scope > .rt-intro-sec').forEach(x => { const on = x.dataset.k === k; x.classList.toggle('on', on); if (on) more(x); });
  }
  let lyT = 0; window.addEventListener('resize', () => { clearTimeout(lyT); lyT = setTimeout(fit, 60); });
  // page change with a slide: the old page slides out, the new one slides in from the side it is heading to (mirrored in ar).
  // from = the finger's current offset (px) when the change comes from a swipe, so the motion continues from there.
  function go(i, from) {
    if (i < 0 || i >= pages.length) return;
    const d = Math.sign(i - tour.page), m = mount(), old = d && m && visible() ? m.querySelector('.rt-main') : null;
    let ghost = null, W = 0;
    if (old) { W = old.clientWidth; ghost = old.cloneNode(true); ghost.style.cssText += `;position:absolute;left:${old.offsetLeft}px;top:${old.offsetTop}px;width:${old.offsetWidth}px;height:${old.offsetHeight}px;margin:0;pointer-events:none`; }
    tour.page = i; render();
    if (!ghost) return;
    const rt = m.querySelector('.rt'), main = m.querySelector('.rt-main'); if (!rt || !main) return;
    const sx = d * (document.documentElement.lang === 'ar' ? -1 : 1), f = from || 0, gap = W + 24;
    rt.classList.add('rt-sliding'); rt.appendChild(ghost);
    const opt = { duration: f ? 220 : 280, easing: 'cubic-bezier(.22,.7,.25,1)' };
    const a = ghost.animate([{ transform: `translateX(${f}px)`, opacity: 1 }, { transform: `translateX(${-sx * gap}px)`, opacity: .4 }], opt);
    main.animate([{ transform: `translateX(${sx * gap + f}px)` }, { transform: 'none' }], opt);
    const end = () => { ghost.remove(); rt.classList.remove('rt-sliding'); };
    a.onfinish = end; a.oncancel = end;
  }
  function onClick(e) {
    const m = mount(); if (!m || !m.contains(e.target)) return;
    const sg = e.target.closest('.rt-seg'); if (sg && m.contains(sg)) { const sp = [...sg.children], r = sg.getBoundingClientRect(), rtl = getComputedStyle(sg).direction === 'rtl';
      let x = (e.clientX - r.left) / r.width; if (rtl) x = 1 - x; return go(Math.max(0, Math.min(sp.length - 1, Math.floor(x * sp.length)))); }
    const b = e.target.closest('[data-rt],[data-rt-act],[data-rt-intro]'); if (!b || !m.contains(b)) return;
    if (b.dataset.rt !== undefined) return go(+b.dataset.rt);
    if (b.dataset.rtIntro !== undefined) { tour.introTab = b.dataset.rtIntro; const mn = m.querySelector('.rt-main'); if (mn) introTabs(mn); return; }
    const a = b.dataset.rtAct;
    if (a === 'prev') go(tour.page - 1);
    else if (a === 'next') go(tour.page + 1);
    else if (a === 'again') render();
    else if (a === 'close') { stop(); o.close && o.close(); }
    else if (a === 'play') { stop(); o.play && o.play(); }
    else if (a === 'lessons') { stop(); o.lessons && o.lessons(); }
  }
  document.addEventListener('click', onClick);
  function visible() {   // really on screen: games hide their dialogs with opacity 0 (still laid out), so check that too
    const m = mount(); if (!(m && m.offsetParent && m.querySelector('.rt'))) return false;
    for (let x = m; x && x !== document.body; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.opacity === '0' || cs.visibility === 'hidden') return false; if (x.classList.contains('overlay') && !x.classList.contains('show') && !x.classList.contains('on')) return false; }   // (花札など .on で開くダイアログも)
    return true;
  }
  document.addEventListener('keydown', e => {
    if (!visible() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    const rtl = document.documentElement.lang === 'ar';
    // (2026-12-05 ユーザー「キーボードが効かない」) a button of the tour that has the focus (Tab: steps, ×, an answer on the board, ↺ …) is
    // pressed by Enter / Space as usual; Enter with the focus elsewhere = next (not a re-press of the button that opened the rules)
    const ae = document.activeElement, mt = mount();
    // Tab stays inside the rules dialog (it went on to the game behind it): from the last control back to the first, and in from outside
    if (e.key === 'Tab' && mt) {
      const root = mt.closest('.modal') || mt, vis = el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
      const fs = [...root.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(el => !el.closest('[inert], [aria-hidden="true"]') && vis(el));
      if (!fs.length) return;
      const i = fs.indexOf(ae), out = i < 0;
      if (out || (e.shiftKey && i === 0) || (!e.shiftKey && i === fs.length - 1)) { e.preventDefault(); e.stopImmediatePropagation(); (e.shiftKey ? fs[fs.length - 1] : fs[0]).focus(); }
      return;
    }
    const focBtn = ae && mt && mt.contains(ae) && (ae.tagName === 'BUTTON' || ae.tagName === 'A' || /^(button|tab|option|radio|checkbox)$/.test(ae.getAttribute('role') || ''));
    if (ae && ae.classList && ae.classList.contains('rt-seg') && mt && mt.contains(ae) && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); e.stopImmediatePropagation(); go(e.key === 'Home' ? 0 : pages.length - 1); return; }
    if (e.key === 'Enter' && focBtn) return;
    if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); if (ae) ae.blur(); go(tour.page + 1); return; }
    if (e.key === 'PageDown') { e.preventDefault(); e.stopImmediatePropagation(); go(tour.page + 1); return; }
    if (e.key === 'PageUp') { e.preventDefault(); e.stopImmediatePropagation(); go(tour.page - 1); return; }
    // Esc closes the rules with the tour's own × (some games' dialogs had no Esc)
    if (e.key === 'Escape' && !e.defaultPrevented) { const x = mt && mt.querySelector('.rt-x'); if (x) { e.preventDefault(); e.stopImmediatePropagation(); x.click(); } return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(tour.page + (rtl ? -1 : 1)); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(tour.page + (rtl ? 1 : -1)); }
  }, true);
  // phones: swipe left = next, right = prev (reversed in ar). The page follows the finger and slides on (go) or springs back.
  // Swipes starting on the board / buttons are ignored so moves still work.
  let sw = null;
  const swMain = () => { const m = mount(); return m && m.querySelector('.rt-main'); };
  const swTarget = dx => tour.page + ((dx < 0) !== (document.documentElement.lang === 'ar') ? 1 : -1);
  document.addEventListener('touchstart', e => {
    sw = null; const m = mount();
    if (e.touches.length > 1 || !m || !m.contains(e.target) || !visible()) return;
    if (e.target.closest('.rt-board, input, textarea, select, [data-noswipe]')) return;
    const t = e.touches[0]; sw = { x: t.clientX, y: t.clientY, t: Date.now(), on: false, dx: 0 };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!sw || e.touches.length > 1) return;
    const t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    if (!sw.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.6) return; sw.on = true; }
    const ok = swTarget(dx) >= 0 && swTarget(dx) < pages.length, mn = swMain(); if (!mn) return;
    sw.dx = ok ? dx : dx * .25;   // no page that way: rubber band
    mn.style.transform = `translateX(${sw.dx}px)`;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!sw) return; const s0 = sw; sw = null;
    const t = e.changedTouches[0], dx = t.clientX - s0.x, dy = t.clientY - s0.y, dt = Date.now() - s0.t, mn = swMain();
    if (mn) mn.style.transform = '';
    const W = mn ? mn.clientWidth : 360, j = swTarget(dx), can = j >= 0 && j < pages.length;
    const flick = dt < 900 && Math.abs(dx) >= 56 && Math.abs(dx) >= Math.abs(dy) * 1.6;
    if (can && (flick || (s0.on && Math.abs(dx) > W * .3))) { go(j, s0.on ? s0.dx : 0); return; }
    if (s0.on && mn && s0.dx) mn.animate([{ transform: `translateX(${s0.dx}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.22,.7,.25,1)' });
  }, { passive: true });
  document.addEventListener('touchcancel', () => { const mn = sw && sw.on && swMain(); if (mn) mn.style.transform = ''; sw = null; }, { passive: true });
  Object.assign(tour, {
    open(i) { tour.page = Math.max(0, Math.min(pages.length - 1, i | 0)); render(); },
    render() { if (visible()) { const P = pages[tour.page]; if (P && P.setup && P.relabel) { P.relabel(); return; } render(); } },
    stop, visible, pages, mark, t: tx, fit, layout,
    progress() { const d = get(); return { done: pages.filter(p => d[p.id]).length, total: pages.length }; },
  });
  return tour;
}
// The fixed board box for a rules page: main = the element between the step dots and the nav bar (its size must not
// depend on the page's content), aspect = board width / height (default 1). Returns { row, bw, bh, vars } or null.
const PCQ = '(hover: hover) and (pointer: fine) and (min-width: 820px)';
function box2(main, aspect, need) {
  const cs = getComputedStyle(main);
  const W = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = main.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (W < 40 || H < 40) return null;
  const fill = aspect === 'fill', ar = +aspect > 0 ? +aspect : 1, pc = matchMedia(PCQ).matches, short = innerHeight < 700;   // 'fill': the game draws into any box (phones: all the free space)
  const fit = (w, h) => { w = Math.max(60, w); h = Math.max(60, h); return w / h > ar ? [h * ar, h] : [w, w / ar]; };
  const tk = main.querySelector('.rt-task, .ru-task'), fs = tk ? parseFloat(getComputedStyle(tk).fontSize) || 15 : 15;   // same on every board page
  // v2 (2026-12-04): the text card (.rt-side) holds the text and, at its foot, the task card; the board has its own row / column.
  // th = the card's own padding + the task card (2 lines), tmin = the smallest room left for the title and text
  const gap = pc ? 14 : 10, th = pc ? Math.max(120, Math.round(fs * 3.2 + 62)) : Math.round(fs * 3 + 45), tmin = pc ? 150 : short ? 56 : 84;
  const cgap = pc ? 40 : 18, tw = pc ? 360 : 250;                                        // side by side: gap / smallest text column
  // phones, upright: the board reaches a little past the text card on each side (out into the dialog's padding, never touching
  // the screen's edge), so it is as big as the width allows
  let bx = 0;
  const dlg = main.closest('.modal') || main.parentElement;   // widths only (positions move while a page slides)
  if (!pc) bx = Math.max(0, Math.min(16, Math.floor((dlg.clientWidth - main.clientWidth) / 2 - 8)));
  const WB = W + 2 * bx;
  // column: leave room for the tallest page text (need(width)), but keep the board at least ~88% of the width
  let tcol = tmin;
  if (need && !pc) { const nd = need(W - 24); if (nd > tmin) { const minB = need.own ? Math.min(WB, Math.max(150, WB * .48)) : Math.min(WB, Math.max(240, WB * .8)), cap0 = fit(WB, H - th - tmin - gap); tcol = Math.min(nd, Math.max(tmin, H - th - gap - Math.min(cap0[1], minB / ar, ar < 1 ? (H - th - gap) * .62 : 1e9))); } }   // (tall boards — セネト: the floor is on the height)
  const col = fit(WB, H - th - tcol - gap);
  const hdR = !pc && innerHeight <= 560 ? 50 : 0;   // (held sideways: the step bar sits over the board column)
  const row = fit(Math.min(W - tw - cgap, W * .66), H - hdR - (pc ? 16 : 0));   // (PC: a clear gap between the board and Back / Next)
  let isRow = W - row[0] - cgap >= tw * .9 && row[0] * row[1] > col[0] * col[1] * 1.05;   // room for the text column
  let [bw, bh] = isRow ? row : col, barR = false;
  // phones held sideways, one above the other (wide boards — mancala): the board makes room for the page text the same way; when
  // even that is not enough, side by side with a narrower board (the text column gets the height)
  if (!isRow && !pc && need && innerHeight <= 560) {
    const ok = () => need(W - 24) + th + gap <= H - bh;
    for (let k = 0; k < 14; k++) { if (ok() || bw < WB * .55) break; bw *= .95; bh *= .95; }
    if (!ok() && W - tw - cgap > 160) { isRow = true; [bw, bh] = fit(W - tw - cgap, H - hdR); }
  }
  if (isRow) bx = 0;
  // phones side by side (held sideways): the text column must show the longest page text whole (no cut, 2026-12-05) — narrow the
  // board a step at a time until it does (never below 60% of the height)
  if (isRow && !pc && need) {
    // (measured: title + text + the task card of each page; + the card's padding / border, + Back / Next under the card)
    const barH = innerHeight <= 560 ? 54 : 0, pad = 28, sideV = 20;
    const fits = (w, room) => need(Math.max(160, W - w - cgap - pad), true) + sideV + room <= H;
    // (2026-12-05 v3) the board never goes below 90% of its column (the squares of big boards — ヤンギ・タフル… — stay as large as the
    // screen allows); the text that still does not fit scrolls inside its card (a fade at its foot shows there is more)
    const floor = (H - hdR) * .9;
    for (let k = 0; k < 14; k++) { if (fits(bw, barH) || bh * .95 < floor) break; bw *= .95; bh *= .95; }
    // still too long (a page with a long text and a list): Back / Next move under the board, so the text card has the whole height —
    // only when the text then fits whole
    if (barH && !fits(bw, barH)) { const [w2, h2] = fit(Math.min(W - tw - cgap, W * .66), H - hdR - 58); if (fits(w2, 0)) { barR = true; bw = w2; bh = h2; } }
  }
  const room = isRow ? H - hdR - (barR ? 58 : 0) : H - th - tcol - gap, roomW = isRow ? Math.min(W - tw - cgap, W * .66) : WB;
  if (isRow) bx = 0;
  else if (!pc && fill) { const fh = H - th - tcol - gap; bw = WB; bh = Math.max(bh, Math.min(fh, bw * 1.25)); }
  const cap = pc ? 640 : 560; if (Math.max(bw, bh) > cap) { const k = cap / Math.max(bw, bh); bw *= k; bh *= k; }
  bw = Math.floor(bw); bh = Math.floor(bh);
  if (bw <= W) bx = 0; else bx = Math.ceil((bw - W) / 2);
  return { row: isRow, barR, tcol: isRow ? null : tcol, room: Math.floor(room), roomW: Math.floor(roomW), bw, bh, wide: bx > 0, vars: { '--rt-bx': bx + 'px', '--rt-bw': bw + 'px', '--rt-bh': bh + 'px', '--rt-th': th + 'px', '--rt-gap': gap + 'px', '--rt-cgap': cgap + 'px' } };
}
// the previous template's board box (kept for games with their own rules screen: board/dots/learn.js)
function box(main, aspect, need) {
  const cs = getComputedStyle(main);
  const W = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = main.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (W < 40 || H < 40) return null;
  const fill = aspect === 'fill', ar = +aspect > 0 ? +aspect : 1, pc = matchMedia(PCQ).matches, short = innerHeight < 700;   // 'fill': the game draws into any box (phones: all the free space)
  const fit = (w, h) => { w = Math.max(60, w); h = Math.max(60, h); return w / h > ar ? [h * ar, h] : [w, w / ar]; };
  const tk = main.querySelector('.rt-task, .ru-task'), fs = tk ? parseFloat(getComputedStyle(tk).fontSize) || 14.5 : 14.5;   // same on every board page
  const gap = pc ? 12 : 8, th = pc ? Math.max(126, Math.round(fs * 6.7)) : Math.max(84, Math.round(fs * 6)), tmin = pc ? 150 : short ? 84 : 104;   // task area (2 lines + ✓/✗ 2 lines) / smallest text area (column)
  const cgap = pc ? 40 : 20, tw = pc ? 360 : 230;                                        // side by side: gap / smallest text column
  // column: leave room for the tallest page text (need(width)), but keep the board at least ~68% of the width (still easy to tap)
  let tcol = tmin;
  if (need && !pc) { const nd = need(W); if (nd > tmin) { const minB = Math.min(W, Math.max(230, W * .68)), cap0 = fit(W, H - th - tmin - 2 * gap); tcol = Math.min(nd, Math.max(tmin, H - th - 2 * gap - Math.min(cap0[1], minB / ar))); } }
  const col = fit(W, H - th - tcol - 2 * gap);
  const row = fit(Math.min(W - tw - cgap, W * .66), H);
  const isRow = W - row[0] - cgap >= tw * .9 && row[0] * row[1] > col[0] * col[1] * 1.05;   // room for the text column
  let [bw, bh] = isRow ? row : col;
  // phones, wide boards (backgammon …): use the full width so the points are easy to tap, even if the page text then scrolls a little
  // (out to the dialog's edges: --rt-bx is how far the board reaches past the text column on each side)
  let bx = 0;
  if (!pc && !isRow && (ar >= 1.2 || fill)) {
    const dlg = main.closest('.modal') || main.parentElement;   // widths only (positions move while a page slides)
    bx = Math.max(0, Math.min(24, Math.floor((dlg.clientWidth - main.clientWidth) / 2 - 6)));
    const fh = H - th - tcol - 2 * gap;   // still leaves room for the page text
    if (fill) { bw = W + 2 * bx; bh = Math.max(bh, Math.min(fh, bw * 1.25)); } else [bw, bh] = fit(W + 2 * bx, Math.max(bh, fh));
  }
  const cap = pc ? 640 : 560; if (Math.max(bw, bh) > cap) { const k = cap / Math.max(bw, bh); bw *= k; bh *= k; }
  bw = Math.floor(bw); bh = Math.floor(bh);
  return { row: isRow, bw, bh, wide: bx > 0, vars: { '--rt-bx': bx + 'px', '--rt-bw': bw + 'px', '--rt-bh': bh + 'px', '--rt-th': th + 'px', '--rt-gap': gap + 'px', '--rt-cgap': cgap + 'px' } };
}
// a text area that scrolls fades out at the bottom while there is more to read
function more(el) {
  if (!el) return;
  const upd = () => el.classList.toggle('rt-more', el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  upd(); el.onscroll = upd;
}
// a pointer event on a mini-board svg → viewBox coordinates (correct even when the svg is letterboxed in the board box)
function svgPoint(svg, e) {
  const ctm = svg.getScreenCTM(); if (!ctm) return [0, 0];
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
  return [p.x, p.y];
}
// Intro page (common spec: the first page of every rules tutorial introduces the game — history, how to win, culture).
// RuleTour.intro({ img: '../images/atlas/chess.webp', origin, players, time, history, win, culture, lang }) -> HTML for a page's html.
// Texts are HTML (escape user text yourself); pass already-translated strings.
function intro(o) {
  injectCss();
  const l = IL[o.lang] ? o.lang : 'en', T = IL[l];
  const fact = (k, v) => v ? `<span><small>${T[k]}</small>${v}</span>` : '';
  const sec = (cls, ico, k, v) => v ? `<div class="rt-intro-sec ${cls}"><i>${ico}</i><b>${T[k]}</b><p>${v}</p></div>` : '';
  return `<div class="rt-intro"><div class="rt-intro-hero">${o.img ? `<img src="${o.img}" alt="">` : ''}<div class="rt-intro-facts">${fact('origin', o.origin)}${fact('players', o.players)}${fact('time', o.time)}</div></div>` +
    sec('hist', IC.hist, 'hist', o.history) + sec('win', IC.win, 'win', o.win) + sec('cult', IC.cult, 'cult', o.culture) + '</div>';
}
// redraw a small board without the flash (2026-11-19): the new SVG replaces the old one, but every <image> whose picture is
// already shown is moved over from the old tree (so it does not load / decode again and blink for a frame)
function paint(host, html) {
  const old = host.firstElementChild && host.firstElementChild.tagName.toLowerCase() === 'svg' ? host.firstElementChild : null;
  if (!old) { host.innerHTML = html; return; }
  const tpl = document.createElement('template'); tpl.innerHTML = html.trim();
  const neu = tpl.content.firstElementChild;
  if (!neu) { host.innerHTML = html; return; }
  const pool = new Map();
  old.querySelectorAll('image').forEach(im => { const k = im.getAttribute('href') || im.getAttribute('xlink:href'); if (!pool.has(k)) pool.set(k, []); pool.get(k).push(im); });
  neu.querySelectorAll('image').forEach(im => {
    const k = im.getAttribute('href') || im.getAttribute('xlink:href'), L = pool.get(k);
    if (!L || !L.length) return;
    const keep = L.shift();
    for (const a of [...keep.attributes]) if (!im.hasAttribute(a.name)) keep.removeAttribute(a.name);
    for (const a of [...im.attributes]) keep.setAttribute(a.name, a.value);
    im.replaceWith(keep);
  });
  host.replaceChildren(...tpl.content.childNodes);
}
window.RuleTour = { create, intro, box, box2, more, svgPoint, PCQ, S, IL, paint };
})();
