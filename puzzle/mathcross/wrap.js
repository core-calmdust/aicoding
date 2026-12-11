/* さんすうクロス — 改行とはみ出しの手当て（2026-12-07、ユーザー「改行やらはみ出しやらがあるので修正してください」）
   1) 日本語（と中国語）の文は語（文節）の途中で折らない：Intl.Segmenter で語に分け、助詞・送りがな・句読点・閉じ括弧を前の語につなぎ、
      短い括弧書き「（2分）」は1つにまとめる。文節を <span class="jp"> に入れ（word-break:keep-all）、文節の間に <wbr> を置く。
      1文節が箱より長いときだけ overflow-wrap:break-word で折れる（はみ出させない）。
   2) 1行のボタン・札（.btn・.lv .go・.chip・.pill・タブ）は折らずに箱へ収める：入らなければ文字を 0.5px ずつ小さく（12px まで）。
   画面が変わるたび（MutationObserver）と、幅が変わったとき・フォントが読み込まれたときに動く。盤・キー・SVG には触らない。
   検査：node tools/mathcross-wrapcheck.js */
(() => {
'use strict';
const SKIP = 'svg, .board, #pad, .mural, script, style, textarea, input, select, [contenteditable], .jp, [data-wrapok]';
const FIT = '.btn, .lv .go, .chip, .pill, .htabs button > span, .seg button, .chtabs button, .hcbtns .btn, .megrid button, .top .logo b';
const CJK = /[぀-ヿ㐀-鿿]/;
const ATT = /^[ぁ-ゟー〜～、。，．,.！？!?：:・」』）)\]】％%…]+$/u;   // つなぐ：ひらがなだけ・句読点・閉じ括弧
const OPEN = /[「『（(\[【]$/;
const STOP = /[、。，．！？!?：:；]$/;
const SEG = {};
const seg = lg => SEG[lg] || (SEG[lg] = new Intl.Segmenter(lg, { granularity: 'word' }));
const ATT_ZH = /^[，。、；：！？,.;:!?）)」』】…·・%％]+$/u;   // 中国語：句読点・閉じ括弧だけつなぐ
function phrases(s, lg = 'ja') {
  const zh = /^zh/.test(lg), att = zh ? ATT_ZH : ATT;
  const out = []; let cur = '', paren = false;
  // 短い括弧書き「（2分）」（中身6文字まで）は丸ごと1つ。長い括弧書きは中でも文節で折る
  const shortParen = i => { const j = s.slice(i + 1).search(/[）)」』\]】]/); return j >= 0 && j <= 6; };
  for (const { segment: w, index } of seg(zh ? lg : 'ja').segment(s)) {
    if (paren) { cur += w; if (/[）)」』\]】]/.test(w)) paren = false; continue; }
    const glue = !cur ? false : /^\s+$/.test(w) || OPEN.test(cur) || (att.test(w) && !(STOP.test(cur) && !/^[、。，．,.！？!?：:・」』）)\]】]/.test(w))) ||
      (/[0-9０-９]$/.test(cur) && /^[0-9０-９A-Za-z\u3400-\u9fff\u30a0-\u30ff%％]/.test(w) && w.length <= 2) ||
      (/^目/.test(w) && /[0-9０-９][\u3400-\u9fff]$/.test(cur)) || (/[＋−×÷=＝+\-]$/.test(cur) && w.length <= 2) || /^[＋−×÷=＝+\-]$/.test(w);
    if (glue) cur += w; else { if (cur) out.push(cur); cur = w; }
    if (OPEN.test(w) && shortParen(index + w.length - 1)) paren = true;
  }
  if (cur) out.push(cur);
  return out;
}
function phraseNode(n) {
  const s = n.nodeValue; if (!s || s.trim().length < 5 || !CJK.test(s)) return;
  const p = n.parentElement; if (!p || p.closest(SKIP)) return;
  // 折らない箱（white-space:nowrap のボタンなど）には <wbr> を入れない（Chrome は nowrap でも <wbr> で折ってしまう）
  const nw = /nowrap|pre/.test(getComputedStyle(p).whiteSpace) || getComputedStyle(p).textWrapMode === 'nowrap';
  if (nw) return;
  const ps = phrases(s, document.documentElement.lang); if (ps.length < 2) { const sp = document.createElement('span'); sp.className = 'jp'; sp.textContent = s; n.replaceWith(sp); return; }
  const sp = document.createElement('span'); sp.className = 'jp';
  ps.forEach((x, i) => { if (i) sp.appendChild(document.createElement('wbr')); sp.appendChild(document.createTextNode(x)); });
  n.replaceWith(sp);
}
// 日本語以外：「Bravo !」の「!」、「… + و −」の最後の短い語、「10 personnages」の頭の数だけが1行になるのを防ぐ（ノーブレークスペースでつなぐ）
function glueNode(n) {
  const s = n.nodeValue; if (!s || s.trim().length < 4 || !/ /.test(s)) return;
  const p = n.parentElement; if (!p || p.closest(SKIP)) return;
  let t = s.replace(/ ([!?:;»%])/g, '\u00a0$1').replace(/(\S) (\S{1,2})\s*$/u, (m, a, b) => a + '\u00a0' + b).replace(/^(\s*\d{1,3}) (?=\p{L})/u, '$1\u00a0');
  if (t !== s) n.nodeValue = t;
}
function phraseIn(root) {
  const ja = /^(ja|zh)/.test(document.documentElement.lang || '') && window.Intl && Intl.Segmenter, fn = ja ? phraseNode : glueNode;   // 中国語も語の途中で折らない
  if (root.nodeType === 3) { fn(root); return; }
  if (root.nodeType !== 1 || root.closest(SKIP)) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
  for (let n; (n = tw.nextNode());) list.push(n);
  list.forEach(fn);
}
// 1行のボタン・札：入らなければ文字を小さく（12px か元の 80% まで）。それでも入らない札（省略記号「…」で切っていたもの）は折り返す
const CUT = '.pmode b, .pmode small, .lrow .lval b, .lpkg button b, .rk .nm, .hero-name b, .pstat small, .htabs button span, .pfn b, .pft span, .near b, .chs .nm, .gt b, .gt small, #zkTabs button, #stageCard .chb.art .cn, .vcard b, .rktabs button, .rk.rkw .nm b, .bkcont .bci > span, .bkc .tx b, .vk .tx b, .rb .rv small, .hci .hcd, .tl span';
// はみ出し：中身が箱より広い、または箱そのものが親の内側より広い
const inner = p => { const c = getComputedStyle(p); return c.display === 'inline' || !p.clientWidth ? 1e9 : p.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); };
const ovf = e => e.scrollWidth > e.clientWidth + .5 || (e.parentElement && e.getBoundingClientRect().width > inner(e.parentElement) + .5);
function fitAll() {
  const els = [...document.querySelectorAll(FIT + ', ' + CUT)].filter(e => e.offsetParent && !e.closest('svg'));
  els.forEach(e => { if (e.dataset.fit) { e.style.fontSize = ''; e.style.letterSpacing = ''; delete e.dataset.fit; } if (e.classList.contains('mxwrap')) e.classList.remove('mxwrap'); if (e.classList.contains('mxtight')) e.classList.remove('mxtight'); });
  const over = els.filter(ovf);
  over.forEach(e => {
    const cs = getComputedStyle(e);   // (折り返せる箱でも、1語が長くて入らなければ小さくする)
    let fs = parseFloat(cs.fontSize); const f0 = fs, lo = Math.max(e.matches('.htabs button > span, .tl span') ? 11 : 12, Math.round(f0 * .8 * 2) / 2);   // 下のタブ・道具の名前・ハンコは11px（メニューの名前の基準）
    while (ovf(e) && fs > lo) { fs = Math.max(lo, fs - .5); e.style.fontSize = fs + 'px'; }
    // まだ入らなければ字間を少しだけ詰める（-0.03em まで）
    for (let ls = -.01; ovf(e) && ls >= -.031; ls -= .01) { e.style.letterSpacing = ls.toFixed(2) + 'em'; e.dataset.fit = f0; }
    if (fs !== f0) e.dataset.fit = f0;
    // 印（▶ など）と文字のボタンで、まだ入らなければ印を外す
    if (ovf(e) && e.querySelector(':scope > svg') && e.textContent.trim()) { e.classList.add('mxtight'); e.dataset.fit = f0; }
    // それでも入らない「…」の札は折り返す（1語だけの欧文は除く。日本語は文節で折る）
    if (ovf(e) && e.matches(CUT) && (/\S\s+\S/.test(e.textContent.trim()) || CJK.test(e.textContent))) { e.classList.add('mxwrap'); phraseIn(e); }
  });
}
let pend = new Set(), raf = 0;
function flush() {
  raf = 0; const nodes = [...pend]; pend.clear();
  nodes.forEach(n => { if (n.isConnected) phraseIn(n); });
  fitAll();
}
const mo = new MutationObserver(ms => {
  let any = false;
  for (const m of ms) for (const n of m.addedNodes) {
    const el = n.nodeType === 1 ? n : n.parentElement; if (!el || el.closest('.board, #pad, .mural, .jp, #pTime, #fxl')) continue;
    pend.add(n); any = true;
  }
  // タブ・画面の切り替え（hidden・class）でも測り直す（隠れていた札は測れないので）
  for (const m of ms) if (m.type === 'attributes' && (m.attributeName === 'hidden' || m.target === document.body || m.target.matches('.hpanel, .view, #ov'))) any = true;
  if (any && !raf) raf = requestAnimationFrame(flush);
});
function start() {
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  phraseIn(document.body); fitAll();
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fitAll, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
window.MathCrossWrap = { phrases, fitAll, phraseIn };
})();
