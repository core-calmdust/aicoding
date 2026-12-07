/* shared/sharecard.js — 結果のシェア for the puzzle pages (2026-12-07 ユーザー「共有ボタンが欲しい」, すうじループ first).
   The same share card and sheet as the 大百科's atlas/share.js (AtlasShare), made a part any game page can load: atlas/share.js
   itself is tied to the portal (its styles live in atlas/home.css, its text is "game — result #世界のボドゲ大百科", its link is the
   portal's game page and its card goes to the portal's share Worker), so this file takes its words (TX), its social sites and its
   drawing, and lets the page give the share text and the link itself (a daily puzzle: a short Wordle-like line that gives nothing
   of the answer away).
   (2026-12-07 ユーザー「リンクのプレビューを画像にする」) As the 大百科 does, the card drawn here is sent to the share Worker
   (workers/atlas-share/, the same CFG as atlas/share.js) with a Turnstile token; the link it gives back (…/g/<game>/<id>) has
   this very card as its preview, and sends a person who opens it on to the game's page. While it is on its way the buttons that
   carry the link (the sites, 共有する, テキストをコピー) wait, dimmed; when it fails (no network, the free plan's 1,000 a day used
   up) the link stays the game's page. The player still picks where it goes.
   - the card: 1200×630 (the size the social sites show) — the game's picture, its name, the result in big letters, one line under
     it, a tag line over it, the player's avatar and name, the site's name and address
   - the sheet: the picture, the social sites' row (X, LINE, Threads, Bluesky, Facebook, … by language), 共有する (Web Share with the
     picture, where the browser can share files) · 画像を保存 · 画像をコピー (PC) · テキストをコピー. Its own styles (injected once; the overlay's class is shcv — 2026-12-07: not scov, which すぴーど数独's board cover uses).
   Contract: ShareCard.open(o) — o: { id (the game's id for the Worker: slither, mines …), lang, color, pic (image URL), game, tag,
             head, sub, name, avatar (svg string, or html holding an <svg> or an <img>), text, url, file, brand, toast(s) }   · ShareCard.draw(o) → canvas   · ShareCard.btn(label, cls) → a button's HTML   · ShareCard.TX
   Load:  */
(() => {
  if (window.ShareCard) return;
  const TX = {
    ja: { sns: 'SNSでシェア', snsT: '画像をコピーしました。投稿に貼り付けできます', btn: '結果をシェア', h: '結果をシェア', share: '共有する', save: '画像を保存', copy: '画像をコピー', copyT: 'テキストをコピー', copied: 'コピーしました', saved: '保存しました', gacha: 'ガチャの結果', pzOk: 'クリア！', you: 'プレイヤー' },
    en: { sns: 'Share on social media', snsT: 'Image copied — paste it into your post', btn: 'Share result', h: 'Share your result', share: 'Share', save: 'Save image', copy: 'Copy image', copyT: 'Copy text', copied: 'Copied', saved: 'Saved', gacha: 'Gacha results', pzOk: 'Solved!', you: 'Player' },
    zh: { sns: '分享到社交平台', snsT: '图片已复制，可粘贴到帖子中', btn: '分享结果', h: '分享结果', share: '分享', save: '保存图片', copy: '复制图片', copyT: '复制文字', copied: '已复制', saved: '已保存', gacha: '扭蛋结果', pzOk: '解开了！', you: '玩家' },
    'zh-TW': { sns: '分享到社群平台', snsT: '圖片已複製，可貼到貼文中', btn: '分享結果', h: '分享結果', share: '分享', save: '儲存圖片', copy: '複製圖片', copyT: '複製文字', copied: '已複製', saved: '已儲存', gacha: '扭蛋結果', pzOk: '解開了！', you: '玩家' },
    ko: { sns: 'SNS에 공유', snsT: '이미지를 복사했어요. 게시물에 붙여넣을 수 있어요', btn: '결과 공유', h: '결과 공유', share: '공유하기', save: '이미지 저장', copy: '이미지 복사', copyT: '텍스트 복사', copied: '복사했어요', saved: '저장했어요', gacha: '가챠 결과', pzOk: '클리어!', you: '플레이어' },
    es: { sns: 'Compartir en redes', snsT: 'Imagen copiada: pégala en tu publicación', btn: 'Compartir', h: 'Comparte tu resultado', share: 'Compartir', save: 'Guardar imagen', copy: 'Copiar imagen', copyT: 'Copiar texto', copied: 'Copiado', saved: 'Guardado', gacha: 'Resultados del gacha', pzOk: '¡Resuelto!', you: 'Jugador' },
    fr: { sns: 'Partager sur les réseaux', snsT: 'Image copiée : collez-la dans votre publication', btn: 'Partager', h: 'Partager votre résultat', share: 'Partager', save: "Enregistrer l'image", copy: "Copier l'image", copyT: 'Copier le texte', copied: 'Copié', saved: 'Enregistré', gacha: 'Résultats du gacha', pzOk: 'Résolu !', you: 'Joueur' },
    pt: { sns: 'Compartilhar nas redes', snsT: 'Imagem copiada: cole na sua publicação', btn: 'Compartilhar', h: 'Compartilhe seu resultado', share: 'Compartilhar', save: 'Salvar imagem', copy: 'Copiar imagem', copyT: 'Copiar texto', copied: 'Copiado', saved: 'Salvo', gacha: 'Resultados do gacha', pzOk: 'Resolvido!', you: 'Jogador' },
    de: { sns: 'In sozialen Netzwerken teilen', snsT: 'Bild kopiert – füge es in deinen Beitrag ein', btn: 'Teilen', h: 'Ergebnis teilen', share: 'Teilen', save: 'Bild speichern', copy: 'Bild kopieren', copyT: 'Text kopieren', copied: 'Kopiert', saved: 'Gespeichert', gacha: 'Gacha-Ergebnis', pzOk: 'Gelöst!', you: 'Spieler' },
    hi: { sns: 'सोशल मीडिया पर साझा करें', snsT: 'चित्र कॉपी हो गया — इसे अपनी पोस्ट में पेस्ट करें', btn: 'नतीजा साझा करें', h: 'अपना नतीजा साझा करें', share: 'साझा करें', save: 'चित्र सहेजें', copy: 'चित्र कॉपी करें', copyT: 'टेक्स्ट कॉपी करें', copied: 'कॉपी हो गया', saved: 'सहेज लिया', gacha: 'गाचा के नतीजे', pzOk: 'हल हो गया!', you: 'खिलाड़ी' },
    ar: { sns: 'شارك على وسائل التواصل', snsT: 'تم نسخ الصورة — الصقها في منشورك', btn: 'شارك النتيجة', h: 'شارك نتيجتك', share: 'مشاركة', save: 'حفظ الصورة', copy: 'نسخ الصورة', copyT: 'نسخ النص', copied: 'تم النسخ', saved: 'تم الحفظ', gacha: 'نتائج الغاتشا', pzOk: 'تم الحل!', you: 'لاعب' },
    ru: { sns: 'Поделиться в соцсетях', snsT: 'Картинка скопирована — вставьте её в пост', btn: 'Поделиться', h: 'Поделиться результатом', share: 'Поделиться', save: 'Сохранить картинку', copy: 'Копировать картинку', copyT: 'Копировать текст', copied: 'Скопировано', saved: 'Сохранено', gacha: 'Результаты гачи', pzOk: 'Решено!', you: 'Игрок' },
    id: { sns: 'Bagikan ke media sosial', snsT: 'Gambar disalin — tempel ke postinganmu', btn: 'Bagikan hasil', h: 'Bagikan hasilmu', share: 'Bagikan', save: 'Simpan gambar', copy: 'Salin gambar', copyT: 'Salin teks', copied: 'Disalin', saved: 'Disimpan', gacha: 'Hasil gacha', pzOk: 'Terpecahkan!', you: 'Pemain' },
    tr: { sns: 'Sosyal medyada paylaş', snsT: 'Resim kopyalandı — gönderine yapıştır', btn: 'Sonucu paylaş', h: 'Sonucunu paylaş', share: 'Paylaş', save: 'Resmi kaydet', copy: 'Resmi kopyala', copyT: 'Metni kopyala', copied: 'Kopyalandı', saved: 'Kaydedildi', gacha: 'Gacha sonuçları', pzOk: 'Çözüldü!', you: 'Oyuncu' },
  };
  let O = {};
  // the card's corner label: the series' name in the player's language (2026-12-07 ユーザー「右下の青い文字は全部世界のボドゲ大百科でOK」;
  // the names are atlas/i18n.js 'title'). A game's own o.brand is not used for it any more.
  const SERIES = { ja: '世界のボドゲ大百科', en: 'World Board Game Atlas', zh: '世界桌游大全', 'zh-TW': '世界桌遊大百科', ko: '세계의 보드게임 대전',
    es: 'Atlas Mundial de Juegos de Mesa', fr: 'Atlas mondial des jeux de société', pt: 'Atlas Mundial de Jogos de Tabuleiro', de: 'Welt-Brettspielatlas',
    hi: 'विश्व बोर्ड गेम एटलस', ar: 'أطلس ألعاب الطاولة', ru: 'Атлас настольных игр', id: 'Atlas Permainan Papan Dunia', tr: 'Dünya Masa Oyunları Atlası' };
  const L = () => O.lang || 'ja', X = k => (TX[L()] || TX.en)[k] || TX.en[k];
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const btn = (label, cls, lang) => { if (lang) O.lang = lang; return `<button type="button" class="${cls || 'scbtn'}">${ICON}<span>${esc(label || X('btn'))}</span></button>`; };
  // the share Worker (workers/atlas-share/README.md) — the same as atlas/share.js CFG; both empty = nothing is sent
  const CFG = { api: 'https://atlas-share.boardgameatlas.workers.dev', sitekey: '0x4AAAAAAGbIvb3sJlR1Bw9X' };
  const FONT = '"Zen Maru Gothic","Jost","Noto Sans JP","Noto Sans Devanagari","Noto Sans Arabic",system-ui,sans-serif';
  const CSS = `
.shcv{position:fixed;inset:0;z-index:420;display:flex;align-items:center;justify-content:center;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom));background:rgba(12,14,22,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:opacity .2s}
.shcv.on{opacity:1;pointer-events:auto}
.scp{width:min(640px,100%);max-height:100%;overflow:auto;display:flex;flex-direction:column;gap:14px;padding:16px 18px 20px;background:var(--sc-card,#fffdf7);color:var(--sc-ink,#23262f);border-radius:26px;box-shadow:0 30px 70px rgba(0,0,0,.4);transform:translateY(14px) scale(.98);transition:transform .24s cubic-bezier(.2,.9,.3,1.2)}
.shcv.on .scp{transform:none}
.sch{display:flex;align-items:center;justify-content:space-between;gap:10px}.sch b{font-weight:800;font-size:19px}
.scx{width:44px;height:44px;flex:none;border-radius:50%;border:0;background:color-mix(in srgb,currentColor 10%,transparent);color:inherit;font-size:24px;line-height:1;cursor:pointer}
.scimg{aspect-ratio:1200/630;border-radius:16px;overflow:hidden;background:color-mix(in srgb,currentColor 8%,transparent);display:flex;align-items:center;justify-content:center}
.scimg img{width:100%;height:100%;display:block}
.scld{width:34px;height:34px;border-radius:50%;border:4px solid color-mix(in srgb,currentColor 20%,transparent);border-top-color:currentColor;animation:scspin .8s linear infinite}
@keyframes scspin{to{transform:rotate(360deg)}}
.scsns{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.scsn{width:46px;height:46px;flex:none;display:grid;place-items:center;border-radius:50%;background:var(--c);box-shadow:0 3px 0 rgba(0,0,0,.22);transition:transform .12s}
.scsn svg{width:22px;height:22px}.shcv .scsn svg,.shcv .scsn svg path{fill:#fff!important;stroke:none!important}   /* (a page's own svg rules never tint the logos) */
.scsn:hover{transform:translateY(-2px)}.scsn:active{transform:translateY(1px)}
.scsn:focus-visible{outline:3px solid currentColor;outline-offset:2px}
@media (max-width:420px){.scsns{gap:8px}.scsn{width:44px;height:44px}.scsn svg{width:20px;height:20px}}
.sca{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}.sca button{flex:1 1 150px;min-width:0;min-height:46px;white-space:nowrap;border-radius:999px;border:0;font:inherit;font-weight:700;font-size:16px;padding:0 18px;cursor:pointer;background:var(--sc-go,#2fa36b);color:var(--sc-goink,#fff)}
.scw .scsn,.scw .sca [data-k=share],.scw .sca [data-k=copyT]{opacity:.4;pointer-events:none;animation:scwp 1.2s ease-in-out infinite}
@keyframes scwp{50%{opacity:.6}}
.scts{height:0;overflow:hidden;margin-top:-14px}.scts.on{height:auto;overflow:visible;margin-top:0;display:flex;justify-content:center}
.sca button.ghost{background:transparent;color:inherit;box-shadow:inset 0 0 0 2px color-mix(in srgb,currentColor 25%,transparent)}
@media (prefers-reduced-motion:reduce){.shcv,.scp{transition:none}.scld,.scw .scsn,.scw .sca button{animation:none}}`;
  const st = document.createElement('style'); st.id = 'sharecard-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
  // ---- pictures ----
  const load = src => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  async function svgImg(svg, size) {
    let s = String(svg || ''); if (!s) return null;
    // a character bust comes as <img src="…"> (the games' avatarHtml): that picture is drawn (2026-12-07); else the first <svg>
    const im = /<svg[\s\S]*<\/svg>/.exec(s) ? null : /<img[^>]*\ssrc="([^"]+)"/.exec(s);
    if (im) { try { return await load(im[1].replace(/&amp;/g, '&')); } catch (e) { return null; } }
    const sv = /<svg[\s\S]*<\/svg>/.exec(s); if (!sv) return null; s = sv[0];
    if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    s = s.replace(/<svg([^>]*?)\swidth="[^"]*"/, '<svg$1').replace(/<svg([^>]*?)\sheight="[^"]*"/, '<svg$1').replace('<svg', `<svg width="${size}" height="${size}"`);
    try { return await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)); } catch (e) { return null; }
  }
  // ---- the card (the layout of atlas/share.js draw(): the picture left, the lines and the player right, the site at the foot) ----
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fit(g, s, w, px, wt) { let n = px; do { g.font = `${wt} ${n}px ${FONT}`; if (g.measureText(s).width <= w) break; n -= 2; } while (n > 14); return n; }
  async function draw(o) {
    O = Object.assign({}, O, o);
    const W = 1200, H = 630, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), col = o.color || '#2fa36b';
    try { await document.fonts.ready; } catch (e) {}
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, col); bg.addColorStop(1, o.color2 || '#fff3d6'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalAlpha = .12; g.fillStyle = '#fff'; for (let y = 20; y < H; y += 44) for (let x = (y / 44 % 2) * 22 + 10; x < W; x += 44) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 30; g.shadowOffsetY = 10; rr(g, 40, 40, W - 80, H - 80, 36); g.fillStyle = '#fffdf7'; g.fill(); g.restore();
    rr(g, 40, 40, W - 80, H - 80, 36); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
    g.direction = L() === 'ar' ? 'rtl' : 'ltr'; g.textBaseline = 'alphabetic';
    const tx = 500, tw = W - 80 - tx, MID = 282;
    const rowsT = [o.tag && ['#7a6f5c', o.tag, 30, 700, 20], o.game && ['#2b2b33', o.game, 58, 900, 22], ['', o.head || '', 96, 900, 14], o.sub && ['#6b6658', o.sub, 36, 700, 30]].filter(Boolean);
    const blk = rowsT.reduce((a, r) => a + r[2] + r[4], 0) + 84; let y = Math.round(MID - blk / 2);
    const pic = o.pic ? await load(o.pic).catch(() => null) : null;
    if (pic) { const s = 380, r = Math.min(s / pic.width, s / pic.height), w = pic.width * r, h = pic.height * r; g.drawImage(pic, 80 + (s - w) / 2, MID - s / 2 + (s - h) / 2, w, h); }
    g.textAlign = 'left';
    rowsT.forEach(([c, t, px, wt, gap]) => { g.fillStyle = c || col; fit(g, t, tw, px, wt); g.fillText(t, tx, y + Math.round(px * .88)); y += px + gap; });
    const av = o.avatar ? await svgImg(o.avatar, 200) : null, nm = o.name || X('you');
    if (av) { g.save(); g.beginPath(); g.arc(tx + 42, y + 42, 42, 0, 7); g.closePath(); g.fillStyle = '#efe6d2'; g.fill(); g.clip(); const aw = av.naturalWidth || av.width, ah = av.naturalHeight || av.height, k = 84 / Math.min(aw, ah); g.drawImage(av, tx + (84 - aw * k) / 2, y + (84 - ah * k) / 2 * (ah > aw ? 0 : 1), aw * k, ah * k); g.restore(); }
    g.fillStyle = '#2b2b33'; fit(g, nm, 260, 32, 700); g.fillText(nm, tx + (av ? 100 : 0), y + 54);
    const brand = SERIES[L()] || SERIES.en, url = String(o.url || location.href).replace(/^https?:\/\//, '').replace(/[?#].*$/, '');
    g.textAlign = 'right'; g.fillStyle = o.brandColor || col; g.font = `900 30px ${FONT}`; g.fillText(brand, W - 84, H - 66); const bw = g.measureText(brand).width;
    g.textAlign = 'left'; g.fillStyle = '#a39a86'; fit(g, url, W - 84 - bw - 40 - 84, 22, 700); g.fillText(url, 84, H - 68);
    return cv;
  }
  const SNS = {
    x: ['X', '#000', 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'],
    line: ['LINE', '#06C755', 'M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314'],
    threads: ['Threads', '#000', 'M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z'],
    bluesky: ['Bluesky', '#0285FF', 'M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z'],
    facebook: ['Facebook', '#0866FF', 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z'],
    whatsapp: ['WhatsApp', '#25D366', 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z'],
    telegram: ['Telegram', '#26A5E4', 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z'],
    weibo: ['Weibo', '#E6162D', 'M10.098 20.323c-3.977.391-7.414-1.406-7.672-4.02-.259-2.609 2.759-5.047 6.74-5.441 3.979-.394 7.413 1.404 7.671 4.018.259 2.6-2.759 5.049-6.737 5.439l-.002.004zM9.05 17.219c-.384.616-1.208.884-1.829.602-.612-.279-.793-.991-.406-1.593.379-.595 1.176-.861 1.793-.601.622.263.82.972.442 1.592zm1.27-1.627c-.141.237-.449.353-.689.253-.236-.09-.313-.361-.177-.586.138-.227.436-.346.672-.24.239.09.315.36.18.601l.014-.028zm.176-2.719c-1.893-.493-4.033.45-4.857 2.118-.836 1.704-.026 3.591 1.886 4.21 1.983.64 4.318-.341 5.132-2.179.8-1.793-.201-3.642-2.161-4.149zm7.563-1.224c-.346-.105-.57-.18-.405-.615.375-.977.42-1.804 0-2.404-.781-1.112-2.915-1.053-5.364-.03 0 0-.766.331-.571-.271.376-1.217.315-2.224-.27-2.809-1.338-1.337-4.869.045-7.888 3.08C1.309 10.87 0 13.273 0 15.348c0 3.981 5.099 6.395 10.086 6.395 6.536 0 10.888-3.801 10.888-6.82 0-1.822-1.547-2.854-2.915-3.284v.01zm1.908-5.092c-.766-.856-1.908-1.187-2.96-.962-.436.09-.706.511-.616.932.09.42.511.691.932.602.511-.105 1.067.044 1.442.465.376.421.466.977.316 1.473-.136.406.089.856.51.992.405.119.857-.105.992-.512.33-1.021.12-2.178-.646-3.035l.03.045zm2.418-2.195c-1.576-1.757-3.905-2.419-6.054-1.968-.496.104-.812.587-.706 1.081.104.496.586.813 1.082.707 1.532-.331 3.185.15 4.296 1.383 1.112 1.246 1.429 2.943.947 4.416-.165.48.106 1.007.586 1.157.479.165.991-.104 1.157-.586.675-2.088.241-4.478-1.338-6.235l.03.045z'],
    vk: ['VK', '#0077FF', 'm9.489.004.729-.003h3.564l.73.003.914.01.433.007.418.011.403.014.388.016.374.021.36.025.345.03.333.033c1.74.196 2.933.616 3.833 1.516.9.9 1.32 2.092 1.516 3.833l.034.333.029.346.025.36.02.373.025.588.012.41.013.644.009.915.004.98-.001 3.313-.003.73-.01.914-.007.433-.011.418-.014.403-.016.388-.021.374-.025.36-.03.345-.033.333c-.196 1.74-.616 2.933-1.516 3.833-.9.9-2.092 1.32-3.833 1.516l-.333.034-.346.029-.36.025-.373.02-.588.025-.41.012-.644.013-.915.009-.98.004-3.313-.001-.73-.003-.914-.01-.433-.007-.418-.011-.403-.014-.388-.016-.374-.021-.36-.025-.345-.03-.333-.033c-1.74-.196-2.933-.616-3.833-1.516-.9-.9-1.32-2.092-1.516-3.833l-.034-.333-.029-.346-.025-.36-.02-.373-.025-.588-.012-.41-.013-.644-.009-.915-.004-.98.001-3.313.003-.73.01-.914.007-.433.011-.418.014-.403.016-.388.021-.374.025-.36.03-.345.033-.333c.196-1.74.616-2.933 1.516-3.833.9-.9 2.092-1.32 3.833-1.516l.333-.034.346-.029.36-.025.373-.02.588-.025.41-.012.644-.013.915-.009ZM6.79 7.3H4.05c.13 6.24 3.25 9.99 8.72 9.99h.31v-3.57c2.01.2 3.53 1.67 4.14 3.57h2.84c-.78-2.84-2.83-4.41-4.11-5.01 1.28-.74 3.08-2.54 3.51-4.98h-2.58c-.56 1.98-2.22 3.78-3.8 3.95V7.3H10.5v6.92c-1.6-.4-3.62-2.34-3.71-6.92Z'],
  };
  const enc = encodeURIComponent;
  const SNSURL = {
    x: (t, l) => `https://x.com/intent/post?text=${enc(t)}&url=${enc(l)}`,
    line: (t, l) => `https://social-plugins.line.me/lineit/share?url=${enc(l)}&text=${enc(t)}`,
    threads: (t, l) => `https://www.threads.com/intent/post?text=${enc(t + '\n' + l)}`,
    bluesky: (t, l) => `https://bsky.app/intent/compose?text=${enc(t + '\n' + l)}`,
    facebook: (t, l) => `https://www.facebook.com/sharer/sharer.php?u=${enc(l)}`,
    whatsapp: (t, l) => `https://wa.me/?text=${enc(t + '\n' + l)}`,
    telegram: (t, l) => `https://t.me/share/url?url=${enc(l)}&text=${enc(t)}`,
    weibo: (t, l) => `https://service.weibo.com/share/share.php?url=${enc(l)}&title=${enc(t)}`,
    vk: (t, l) => `https://vk.com/share.php?url=${enc(l)}&title=${enc(t)}`
  };
  const SNSBY = { ja: 'x line threads bluesky facebook whatsapp', 'zh-TW': 'line x facebook threads bluesky whatsapp', ko: 'x facebook threads line bluesky whatsapp',
    zh: 'weibo x telegram whatsapp facebook bluesky', ru: 'vk telegram x whatsapp facebook bluesky', _: 'x whatsapp facebook threads bluesky telegram' };
  const snsRow = () => (SNSBY[L()] || SNSBY._).split(' ').map(k => { const [n, c, d] = SNS[k]; return `<a class="scsn" data-s="${k}" href="#" target="_blank" rel="noopener noreferrer" style="--c:${c}" title="${n}" aria-label="${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></a>`; }).join('');
  // ---- the card's own link (the Worker; as atlas/share.js send()) ----
  let tsP = null;
  const tsLoad = () => tsP || (tsP = new Promise((res, rej) => { if (window.turnstile) return res(window.turnstile);
    const sc = document.createElement('script'); sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async = true;
    sc.onload = () => window.turnstile ? res(window.turnstile) : rej(); sc.onerror = () => { tsP = null; rej(); }; document.head.appendChild(sc); }));
  const tsToken = box => tsLoad().then(ts => new Promise((res, rej) => { let id = null;
    const done = f => v => { box.classList.remove('on'); try { if (id != null) ts.remove(id); } catch (e) {} f(v); };
    id = ts.render(box, { sitekey: CFG.sitekey, action: 'share', appearance: 'interaction-only', language: L() === 'zh' ? 'zh-cn' : L() === 'zh-TW' ? 'zh-tw' : L(),
      'before-interactive-callback': () => box.classList.add('on'), 'after-interactive-callback': () => box.classList.remove('on'),
      callback: done(res), 'error-callback': done(rej), 'expired-callback': done(rej), 'timeout-callback': done(rej) }); }));
  const jpg = (cv, q) => new Promise(r => cv.toBlob(r, 'image/jpeg', q));
  async function send(cv, o, el, my) {
    const box = el.querySelector('.scts');
    let b = await jpg(cv, .86); if (b && b.size > 290 * 1024) b = await jpg(cv, .7); if (!b || b.size > 290 * 1024 || my !== seq) return null;
    const tok = await tsToken(box); if (my !== seq) return null;
    const meta = { g: o.id, p: 1, l: L(), t: `${o.game ? o.game + ' — ' : ''}${o.head || ''}`, d: [o.tag, o.sub, SERIES[L()] || SERIES.en].filter(Boolean).join(' · '), n: o.name || '' };
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
    try {
      const r = await fetch(CFG.api.replace(/\/$/, '') + '/up', { method: 'POST', body: b, signal: ac.signal, headers: { 'content-type': b.type, 'x-turnstile': tok, 'x-share-meta': encodeURIComponent(JSON.stringify(meta)) } });
      if (!r.ok) return null; const d = await r.json(); return d && typeof d.url === 'string' && d.url.startsWith(CFG.api.replace(/\/$/, '') + '/g/') ? d.url : null;
    } finally { clearTimeout(tm); }
  }
  // ---- the sheet ----
  let ov = null, blob = null, seq = 0;
  const close = () => { if (ov) { ov.classList.remove('on'); seq++; if (O.onClose) try { O.onClose(); } catch (e) {} } };
  function sheet() {
    if (ov) return ov;
    ov = document.createElement('div'); ov.className = 'shcv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('on')) { e.stopImmediatePropagation(); close(); } }, true);
    return ov;
  }
  async function open(o) {
    O = Object.assign({}, o); const el = sheet(), fname = o.file || 'result.png', file = () => new File([blob], fname, { type: 'image/png' });
    const text = o.text || `${o.game || ''} ${o.head || ''}`.trim(); let link = o.url || location.href.replace(/[?#].*$/, '');
    el.dir = L() === 'ar' ? 'rtl' : 'ltr';
    el.innerHTML = `<div class="scp"><div class="sch"><b>${esc(X('h'))}</b><button type="button" class="scx" aria-label="×">×</button></div><div class="scimg"><span class="scld"></span></div><div class="scsns" role="group" aria-label="${esc(X('sns'))}">${snsRow()}</div><div class="sca"></div>${CFG.api && CFG.sitekey && o.id ? '<div class="scts"></div>' : ''}</div>`;
    el.querySelector('.scx').onclick = close;
    const P = el.querySelector('.scp'); let wait = !!(CFG.api && CFG.sitekey && o.id); P.classList.toggle('scw', wait);
    const hrefs = () => { el.dataset.link = link; el.querySelectorAll('.scsn').forEach(a => { a.href = SNSURL[a.dataset.s](text, link); }); }; hrefs();
    el.querySelectorAll('.scsn').forEach(a => { a.onclick = e => { if (wait) { e.preventDefault(); return; } if (blob && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write && !matchMedia('(pointer: coarse)').matches) navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(() => o.toast && o.toast(X('snsT')), () => {}); }; });
    requestAnimationFrame(() => el.classList.add('on'));
    blob = null; const my = ++seq;
    let cv; try { cv = await draw(o); } catch (e) { close(); return; }
    blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob || my !== seq) return;
    const ready = () => { if (my !== seq || !wait) return; wait = false; P.classList.remove('scw'); };
    const late = () => { if (my !== seq || !wait) return; if (el.querySelector('.scts.on')) setTimeout(late, 2000); else ready(); };
    if (wait) { send(cv, o, el, my).then(u => { if (u && my === seq) { link = u; hrefs(); } ready(); }, ready); setTimeout(late, 10000); }   // (the card's own link, when the Worker answers)
    const im = new Image(); im.alt = text.replace(/\n/g, ' '); im.src = URL.createObjectURL(blob); el.querySelector('.scimg').replaceChildren(im);
    let canFiles = false; try { canFiles = !!(navigator.canShare && navigator.canShare({ files: [file()] })); } catch (e) {}
    const coarse = matchMedia('(pointer: coarse)').matches, canCopy = !!(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
    const B = [];
    if (canFiles) B.push(['share', X('share'), '']);
    B.push(['save', X('save'), canFiles ? 'ghost' : '']);
    if (canCopy && !coarse) B.push(['copy', X('copy'), 'ghost']);
    B.push(['copyT', X('copyT'), 'ghost']);
    const A = el.querySelector('.sca'); A.innerHTML = B.map(([k, l, c]) => `<button type="button" class="${c}" data-k="${k}">${esc(l)}</button>`).join('');
    const toast = s => o.toast && o.toast(s);
    A.querySelectorAll('button').forEach(b => b.onclick = async () => {
      const k = b.dataset.k; if (wait && (k === 'share' || k === 'copyT')) return;
      try {
        if (k === 'share') await navigator.share({ files: [file()], text: text + '\n' + link });
        else if (k === 'save') { const a = document.createElement('a'); a.href = im.src; a.download = fname; document.body.appendChild(a); a.click(); a.remove(); toast(X('saved')); }
        else if (k === 'copy') { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast(X('copied')); }
        else if (k === 'copyT') { await navigator.clipboard.writeText(text + '\n' + link); toast(X('copied')); }
      } catch (e) { if (e && e.name === 'AbortError') return; if (k === 'copyT') toast(text); }
    });
  }
  window.ShareCard = { open, draw, btn, close, TX, CFG, get isOpen() { return !!(ov && ov.classList.contains('on')); }, get link() { return ov && ov.dataset.link || ''; } };
})();
