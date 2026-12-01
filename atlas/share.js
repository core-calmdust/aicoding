/* 結果のシェア (Share a result, 2026-12-01 — 改善提案 C7)
   A share card (a 1200×630 picture, the size the social sites show) for a game's result on the 3D table (#endc), the gacha's
   result sheet and a puzzle solved on the table (puzzles.js, its share button). The card: the game's art (or the gacha's prizes),
   the game's name, the result in big letters, one line under it (AI Lv · score), the player's avatar and name, and the
   site's address. A sheet shows the picture with: 共有する (phones and any browser that can share files — Web Share API, with
   the text and the link) · 画像を保存 · 画像をコピー (browsers that can put a picture on the clipboard) · テキストをコピー.
   Nothing is posted by the page itself: the player picks where it goes in the device's own share menu.
   Pictures inside SVG (avatars, prizes) are inlined as data URIs first, since an SVG drawn as an image loads nothing outside.
   Contract: AtlasShare.init(ctx) — ctx: { lang(), t(key), toast(s), avatar(size) → svg, name(), url(path) }
             AtlasShare.open(o) — o: { color, pic (an image URL), items ([svg, rarity label]), game, head, sub, tag, path }
             AtlasShare.btn() → the share button's HTML (a small pill, class .shbtn)   · AtlasShare.TX */
(() => {
  const TX = {
    ja: { btn: '結果をシェア', h: '結果をシェア', share: '共有する', save: '画像を保存', copy: '画像をコピー', copyT: 'テキストをコピー', copied: 'コピーしました', saved: '保存しました', gacha: 'ガチャの結果', pzOk: 'クリア！', you: 'プレイヤー' },
    en: { btn: 'Share result', h: 'Share your result', share: 'Share', save: 'Save image', copy: 'Copy image', copyT: 'Copy text', copied: 'Copied', saved: 'Saved', gacha: 'Gacha results', pzOk: 'Solved!', you: 'Player' },
    zh: { btn: '分享结果', h: '分享结果', share: '分享', save: '保存图片', copy: '复制图片', copyT: '复制文字', copied: '已复制', saved: '已保存', gacha: '扭蛋结果', pzOk: '解开了！', you: '玩家' },
    'zh-TW': { btn: '分享結果', h: '分享結果', share: '分享', save: '儲存圖片', copy: '複製圖片', copyT: '複製文字', copied: '已複製', saved: '已儲存', gacha: '扭蛋結果', pzOk: '解開了！', you: '玩家' },
    ko: { btn: '결과 공유', h: '결과 공유', share: '공유하기', save: '이미지 저장', copy: '이미지 복사', copyT: '텍스트 복사', copied: '복사했어요', saved: '저장했어요', gacha: '가챠 결과', pzOk: '클리어!', you: '플레이어' },
    es: { btn: 'Compartir', h: 'Comparte tu resultado', share: 'Compartir', save: 'Guardar imagen', copy: 'Copiar imagen', copyT: 'Copiar texto', copied: 'Copiado', saved: 'Guardado', gacha: 'Resultados del gacha', pzOk: '¡Resuelto!', you: 'Jugador' },
    fr: { btn: 'Partager', h: 'Partager votre résultat', share: 'Partager', save: "Enregistrer l'image", copy: "Copier l'image", copyT: 'Copier le texte', copied: 'Copié', saved: 'Enregistré', gacha: 'Résultats du gacha', pzOk: 'Résolu !', you: 'Joueur' },
    pt: { btn: 'Compartilhar', h: 'Compartilhe seu resultado', share: 'Compartilhar', save: 'Salvar imagem', copy: 'Copiar imagem', copyT: 'Copiar texto', copied: 'Copiado', saved: 'Salvo', gacha: 'Resultados do gacha', pzOk: 'Resolvido!', you: 'Jogador' },
    de: { btn: 'Teilen', h: 'Ergebnis teilen', share: 'Teilen', save: 'Bild speichern', copy: 'Bild kopieren', copyT: 'Text kopieren', copied: 'Kopiert', saved: 'Gespeichert', gacha: 'Gacha-Ergebnis', pzOk: 'Gelöst!', you: 'Spieler' },
    hi: { btn: 'नतीजा साझा करें', h: 'अपना नतीजा साझा करें', share: 'साझा करें', save: 'चित्र सहेजें', copy: 'चित्र कॉपी करें', copyT: 'टेक्स्ट कॉपी करें', copied: 'कॉपी हो गया', saved: 'सहेज लिया', gacha: 'गाचा के नतीजे', pzOk: 'हल हो गया!', you: 'खिलाड़ी' },
    ar: { btn: 'شارك النتيجة', h: 'شارك نتيجتك', share: 'مشاركة', save: 'حفظ الصورة', copy: 'نسخ الصورة', copyT: 'نسخ النص', copied: 'تم النسخ', saved: 'تم الحفظ', gacha: 'نتائج الغاتشا', pzOk: 'تم الحل!', you: 'لاعب' },
    ru: { btn: 'Поделиться', h: 'Поделиться результатом', share: 'Поделиться', save: 'Сохранить картинку', copy: 'Копировать картинку', copyT: 'Копировать текст', copied: 'Скопировано', saved: 'Сохранено', gacha: 'Результаты гачи', pzOk: 'Решено!', you: 'Игрок' },
    id: { btn: 'Bagikan hasil', h: 'Bagikan hasilmu', share: 'Bagikan', save: 'Simpan gambar', copy: 'Salin gambar', copyT: 'Salin teks', copied: 'Disalin', saved: 'Disimpan', gacha: 'Hasil gacha', pzOk: 'Terpecahkan!', you: 'Pemain' },
    tr: { btn: 'Sonucu paylaş', h: 'Sonucunu paylaş', share: 'Paylaş', save: 'Resmi kaydet', copy: 'Resmi kopyala', copyT: 'Metni kopyala', copied: 'Kopyalandı', saved: 'Kaydedildi', gacha: 'Gacha sonuçları', pzOk: 'Çözüldü!', you: 'Oyuncu' },
  };
  let C = null;
  const L = () => (C && C.lang && C.lang()) || 'ja', X = k => (TX[L()] || TX.en)[k] || TX.en[k];
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg>';
  const btn = () => `<button type="button" class="shbtn">${ICON}<span>${X('btn')}</span></button>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FONT = '"Zen Maru Gothic","Noto Sans Devanagari","Noto Sans Arabic",system-ui,sans-serif';

  // ---- pictures ----
  const load = src => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  const dataUri = url => fetch(url).then(r => r.ok ? r.blob() : Promise.reject()).then(b => new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }));
  async function svgImg(svg, size) {   // an SVG string → an image, its pictures inlined
    let s = String(svg || ''); if (!s) return null;
    if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    if (!/xmlns:xlink=/.test(s)) s = s.replace('<svg', '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
    s = s.replace(/<svg([^>]*?)\swidth="[^"]*"/, '<svg$1').replace(/<svg([^>]*?)\sheight="[^"]*"/, '<svg$1').replace('<svg', `<svg width="${size}" height="${size}"`);
    const urls = [...new Set([...s.matchAll(/(?:xlink:)?href="([^"#][^"]*)"/g)].map(m => m[1]).filter(u => !u.startsWith('data:')))];
    const map = {}; await Promise.all(urls.map(u => dataUri(new URL(u.replace(/&amp;/g, '&'), location.href).href).then(d => { map[u] = d; }, () => {})));
    s = s.replace(/((?:xlink:)?href=")([^"#][^"]*)"/g, (m, a, u) => map[u] ? a + map[u] + '"' : m);
    try { return await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)); } catch (e) { return null; }
  }
  // ---- the card ----
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fit(g, s, w, px, wt) { let n = px; do { g.font = `${wt} ${n}px ${FONT}`; if (g.measureText(s).width <= w) break; n -= 2; } while (n > 14); return n; }
  async function draw(o) {
    const W = 1200, H = 630, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), col = o.color || '#2fa36b';
    try { await Promise.all(['900 60px', '700 30px'].map(f => document.fonts.load(`${f} "Zen Maru Gothic"`))); } catch (e) {}
    // the backdrop: the game's colour, soft dots, and a white card
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, col); bg.addColorStop(1, '#fff3d6'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalAlpha = .12; g.fillStyle = '#fff'; for (let y = 20; y < H; y += 44) for (let x = (y / 44 % 2) * 22 + 10; x < W; x += 44) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 30; g.shadowOffsetY = 10; rr(g, 40, 40, W - 80, H - 80, 36); g.fillStyle = '#fffdf7'; g.fill(); g.restore();
    rr(g, 40, 40, W - 80, H - 80, 36); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
    const dir = L() === 'ar' ? 'rtl' : 'ltr'; g.direction = dir; g.textBaseline = 'alphabetic';
    let tx = 500, tw = W - 80 - tx;   // the text column (right of the picture)
    if (o.items && o.items.length) {   // the gacha: the prizes in a row (two rows for ten)
      const n = o.items.length, per = n > 5 ? 5 : n, rows = Math.ceil(n / per), sz = rows > 1 ? 132 : 170, gap = 24, x0 = (W - (per * sz + (per - 1) * gap)) / 2, y0 = rows > 1 ? 178 : 220;
      const ims = await Promise.all(o.items.map(([s]) => svgImg(s, sz * 2)));
      ims.forEach((im, i) => { const x = x0 + (i % per) * (sz + gap), y = y0 + Math.floor(i / per) * (sz + 40);
        rr(g, x, y, sz, sz, 26); g.fillStyle = '#f6efe0'; g.fill(); if (im) g.drawImage(im, x + 8, y + 8, sz - 16, sz - 16);
        const lb = o.items[i][1]; if (lb) { g.font = `900 22px ${FONT}`; g.textAlign = 'center'; g.fillStyle = o.items[i][2] || '#8a7a5a'; g.fillText(lb, x + sz / 2, y + sz + 27); } });
      tx = 90; tw = W - 180;
      g.textAlign = 'left'; g.fillStyle = col; fit(g, o.head, tw - 300, 64, 900); g.fillText(o.head, tx, 150);
    } else {
      const pic = o.pic ? await load(o.pic).catch(() => null) : null;
      if (pic) { const s = 380, r = Math.min(s / pic.width, s / pic.height), w = pic.width * r, h = pic.height * r; g.drawImage(pic, 80 + (s - w) / 2, 125 + (s - h) / 2, w, h); }
      g.textAlign = 'left';
      g.fillStyle = '#7a6f5c'; fit(g, o.tag || '', tw, 30, 700); g.fillText(o.tag || '', tx, 150);
      g.fillStyle = '#2b2b33'; fit(g, o.game || '', tw, 58, 900); g.fillText(o.game || '', tx, 225);
      g.fillStyle = col; fit(g, o.head || '', tw, 96, 900); g.fillText(o.head || '', tx, 340);
      if (o.sub) { g.fillStyle = '#6b6658'; fit(g, o.sub, tw, 36, 700); g.fillText(o.sub, tx, 400); }
    }
    // the player: avatar and name, bottom left of the text column (the gacha: top right)
    const av = C.avatar ? await svgImg(C.avatar(200), 200) : null, nm = (C.name && C.name()) || X('you');
    const gacha = !!(o.items && o.items.length), ax = gacha ? W - 90 - 84 - Math.min(260, (g.font = `700 32px ${FONT}`, g.measureText(nm).width)) - 16 : tx, ay = gacha ? 88 : 438;
    if (av) { g.save(); g.beginPath(); g.arc(ax + 42, ay + 42, 42, 0, 7); g.closePath(); g.fillStyle = '#efe6d2'; g.fill(); g.clip(); g.drawImage(av, ax, ay, 84, 84); g.restore(); }
    g.fillStyle = '#2b2b33'; g.textAlign = 'left'; fit(g, nm, 260, 32, 700); g.fillText(nm, ax + (av ? 100 : 0), ay + 54);
    // the site
    const brand = (C.t && C.t('title')) || '世界のボドゲ大百科', url = C.url(o.path || '').replace(/^https?:\/\//, '').replace(/#.*$/, '');
    g.textAlign = 'right'; g.fillStyle = '#3b8a5f'; g.font = `900 30px ${FONT}`; g.fillText(brand, W - 84, H - 72); const bw = g.measureText(brand).width;
    g.textAlign = 'left'; g.fillStyle = '#a39a86'; fit(g, url, W - 84 - bw - 40 - 84, 22, 700); g.fillText(url, 84, H - 74);
    return cv;
  }
  // ---- the sheet ----
  let ov = null, blob = null, text = '', link = '';
  const close = () => { if (ov) ov.classList.remove('on'); };
  function sheet() {
    if (ov) return ov;
    ov = document.createElement('div'); ov.className = 'shov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('on')) close(); });
    return ov;
  }
  async function open(o) {
    const el = sheet(), file = () => new File([blob], 'boardgame-atlas.png', { type: 'image/png' });
    const brand = (C.t && C.t('title')) || '世界のボドゲ大百科';
    link = C.url(o.path || ''); text = `${o.game ? o.game + ' — ' : ''}${o.head}${o.sub ? ' (' + o.sub + ')' : ''} #${brand.replace(/[\s・]+/g, '')}`;
    el.innerHTML = `<div class="shp"><div class="shh"><b>${esc(X('h'))}</b><button type="button" class="shx" aria-label="×">×</button></div><div class="shimg"><span class="shld"></span></div><div class="sha"></div></div>`;
    el.querySelector('.shx').onclick = close; requestAnimationFrame(() => el.classList.add('on'));
    let cv; try { cv = await draw(o); } catch (e) { close(); return; }
    blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) { close(); return; }
    const im = new Image(); im.alt = text; im.src = URL.createObjectURL(blob); el.querySelector('.shimg').replaceChildren(im);
    let canFiles = false; try { canFiles = !!(navigator.canShare && navigator.canShare({ files: [file()] })); } catch (e) {}
    const coarse = matchMedia('(pointer: coarse)').matches, canCopy = !!(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
    const B = [];
    if (canFiles) B.push(['share', X('share'), '']);
    B.push(['save', X('save'), canFiles ? 'ghost' : '']);
    if (canCopy && !coarse) B.push(['copy', X('copy'), 'ghost']);
    if (!canFiles) B.push(['copyT', X('copyT'), 'ghost']);
    const A = el.querySelector('.sha'); A.innerHTML = B.map(([k, l, c]) => `<button type="button" class="btn${c ? ' ' + c : ''}" data-k="${k}">${esc(l)}</button>`).join('');
    const toast = s => C.toast && C.toast(s);
    A.querySelectorAll('button').forEach(b => b.onclick = async () => {
      const k = b.dataset.k;
      try {
        if (k === 'share') await navigator.share({ files: [file()], text: text + '\n' + link });
        else if (k === 'save') { const a = document.createElement('a'); a.href = im.src; a.download = 'boardgame-atlas.png'; document.body.appendChild(a); a.click(); a.remove(); toast(X('saved')); }
        else if (k === 'copy') { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast(X('copied')); }
        else if (k === 'copyT') { await navigator.clipboard.writeText(text + '\n' + link); toast(X('copied')); }
      } catch (e) { if (e && e.name === 'AbortError') return; if (k === 'copyT') toast(link); }
    });
  }
  window.AtlasShare = { init(ctx) { C = ctx; }, open, btn, draw, TX };
})();
