/* はじめての10ゲーム (First 10 Games, 2026-12-01 — 改善提案 C5)
   A beginners' course on the ゲーム tab: ten easy games, two from each of five families. A game counts once it has been played
   (the missions' rule: P[id].touched or a play in W.plays); the card's button opens the next one on its rules tour (the tour
   ends on 「あそぶ」, so the tour → the first game → the next game chain on). Both games of a family win its badge (¢100),
   all ten the course (¢500), into W.bonus with a banner each (AtlasMissions.toast). A course game played for the first time
   gets a banner that names the next one (tap → its rules tour).
   Saved in W (localStorage 'atlas-v1', synced with the account): W.f10 = { g: { <game id>: time first counted }, b: { <family>: time won }, d: time finished }.
   The first look on a device records what was already won quietly, with no coins (the course is for new players).
   Contract: AtlasFirst.init(ctx) (the missions' ctx + rules(id)) · sync() · card(el) · ids */
(() => {
  const FAM = [
    ['line', '#2fa36b', ['connect4', 'reversi']],
    ['action', '#e0563f', ['hockey', 'carrom']],
    ['race', '#d8902c', ['mancala', 'backgammon']],
    ['chess', '#4a6ad8', ['checkers', 'chess']],
    ['hist', '#9a6a3c', ['ur', 'senet']],
  ];
  const ORDER = ['connect4', 'hockey', 'mancala', 'checkers', 'ur', 'reversi', 'carrom', 'backgammon', 'senet', 'chess'];
  const BADGE = 100, DONE = 500;
  const famOf = id => FAM.find(f => f[2].includes(id));
  const TX = {
    ja: { h: 'はじめての10ゲーム', sub: 'ルールを見て1回遊ぶと1つクリア。同じ系統を2つでバッジ', next: '次は {g}', go: 'ルールから', play: 'あそぶ', badge: '{f}のバッジ', step: 'はじめての10ゲーム {n}/10', done: 'はじめての10ゲーム 修了！', doneN: '10ゲームすべて遊びました',
      f: { line: '石ならべ・陣取り', action: 'はじいて遊ぶ', race: 'すごろく・種まき', chess: '将棋・チェス系', hist: '古代のゲーム' } },
    en: { h: 'First 10 Games', sub: 'Watch the rules and play once to clear a game. Two of a family win its badge', next: 'Next: {g}', go: 'Start with the rules', play: 'Play', badge: '{f} badge', step: 'First 10 Games {n}/10', done: 'First 10 Games complete!', doneN: 'You have played all ten',
      f: { line: 'Line-up & Territory', action: 'Flick & Dexterity', race: 'Race & Sowing', chess: 'Chess & Checkers', hist: 'Ancient Games' } },
    zh: { h: '入门10款游戏', sub: '看完规则玩一局即可完成一款。同一类玩满2款得徽章', next: '下一款：{g}', go: '从规则开始', play: '开始玩', badge: '{f}徽章', step: '入门10款游戏 {n}/10', done: '入门10款游戏 全部完成！', doneN: '10款游戏都玩过了',
      f: { line: '连线・占地', action: '弹指游戏', race: '双陆・播棋', chess: '象棋・国际象棋类', hist: '古代游戏' } },
    'zh-TW': { h: '入門10款遊戲', sub: '看完規則玩一局即可完成一款。同一類玩滿2款得徽章', next: '下一款：{g}', go: '從規則開始', play: '開始玩', badge: '{f}徽章', step: '入門10款遊戲 {n}/10', done: '入門10款遊戲 全部完成！', doneN: '10款遊戲都玩過了',
      f: { line: '連線・佔地', action: '彈指遊戲', race: '雙陸・播棋', chess: '象棋・西洋棋類', hist: '古代遊戲' } },
    ko: { h: '처음 만나는 10게임', sub: '규칙을 보고 한 판 하면 1개 클리어. 같은 계열 2개로 배지', next: '다음은 {g}', go: '규칙부터', play: '플레이', badge: '{f} 배지', step: '처음 만나는 10게임 {n}/10', done: '처음 만나는 10게임 완료!', doneN: '10게임을 모두 해 봤어요',
      f: { line: '돌 놓기・땅 차지', action: '튕기기 게임', race: '주사위・씨뿌리기', chess: '장기・체스 계열', hist: '고대 게임' } },
    es: { h: 'Tus 10 primeros juegos', sub: 'Mira las reglas y juega una vez para completar un juego. Dos de una familia dan su insignia', next: 'Siguiente: {g}', go: 'Empezar por las reglas', play: 'Jugar', badge: 'Insignia de {f}', step: 'Tus 10 primeros juegos {n}/10', done: '¡Tus 10 primeros juegos completados!', doneN: 'Ya jugaste los diez',
      f: { line: 'Alineación y territorio', action: 'Habilidad y destreza', race: 'Carrera y siembra', chess: 'Ajedrez y damas', hist: 'Juegos antiguos' } },
    fr: { h: 'Vos 10 premiers jeux', sub: 'Regardez les règles et jouez une partie pour valider un jeu. Deux d’une famille donnent son badge', next: 'Ensuite : {g}', go: 'Commencer par les règles', play: 'Jouer', badge: 'Badge {f}', step: 'Vos 10 premiers jeux {n}/10', done: 'Vos 10 premiers jeux terminés !', doneN: 'Vous avez joué aux dix',
      f: { line: 'Alignement et territoire', action: 'Pichenette et adresse', race: 'Course et semailles', chess: 'Échecs et dames', hist: 'Jeux antiques' } },
    pt: { h: 'Seus 10 primeiros jogos', sub: 'Veja as regras e jogue uma vez para concluir um jogo. Dois de uma família dão o emblema', next: 'Próximo: {g}', go: 'Começar pelas regras', play: 'Jogar', badge: 'Emblema de {f}', step: 'Seus 10 primeiros jogos {n}/10', done: 'Seus 10 primeiros jogos concluídos!', doneN: 'Você jogou os dez',
      f: { line: 'Alinhamento e território', action: 'Peteleco e destreza', race: 'Corrida e semeadura', chess: 'Xadrez e damas', hist: 'Jogos antigos' } },
    de: { h: 'Deine ersten 10 Spiele', sub: 'Regeln ansehen und einmal spielen, dann ist ein Spiel geschafft. Zwei aus einer Familie bringen ihr Abzeichen', next: 'Als Nächstes: {g}', go: 'Mit den Regeln beginnen', play: 'Spielen', badge: 'Abzeichen {f}', step: 'Deine ersten 10 Spiele {n}/10', done: 'Deine ersten 10 Spiele geschafft!', doneN: 'Du hast alle zehn gespielt',
      f: { line: 'Reihen & Gebiet', action: 'Schnipp- & Geschick', race: 'Wettlauf & Säen', chess: 'Schach & Dame', hist: 'Antike Spiele' } },
    hi: { h: 'पहले 10 खेल', sub: 'नियम देखकर एक बार खेलें तो एक खेल पूरा। एक परिवार के दो खेलों पर बैज', next: 'अगला: {g}', go: 'नियमों से शुरू करें', play: 'खेलें', badge: '{f} बैज', step: 'पहले 10 खेल {n}/10', done: 'पहले 10 खेल पूरे!', doneN: 'आपने दसों खेल खेल लिए',
      f: { line: 'पंक्ति और क्षेत्र', action: 'उंगली से खेल', race: 'दौड़ और बीज-बुआई', chess: 'शतरंज और चेकर्स', hist: 'प्राचीन खेल' } },
    ar: { h: 'أول 10 ألعاب', sub: 'شاهد القواعد والعب مرة واحدة لإنهاء لعبة. لعبتان من عائلة واحدة تمنحان شارتها', next: 'التالية: {g}', go: 'ابدأ بالقواعد', play: 'العب', badge: 'شارة {f}', step: 'أول 10 ألعاب {n}/10', done: 'أكملت أول 10 ألعاب!', doneN: 'لعبت الألعاب العشر كلها',
      f: { line: 'الصف والأرض', action: 'ألعاب النقر', race: 'السباق والبذر', chess: 'الشطرنج والداما', hist: 'ألعاب قديمة' } },
    ru: { h: 'Первые 10 игр', sub: 'Посмотрите правила и сыграйте раз — игра пройдена. Две игры одного семейства дают значок', next: 'Дальше: {g}', go: 'Начать с правил', play: 'Играть', badge: 'Значок «{f}»', step: 'Первые 10 игр {n}/10', done: 'Первые 10 игр пройдены!', doneN: 'Вы сыграли во все десять',
      f: { line: 'Ряды и территория', action: 'Щелчки и ловкость', race: 'Гонки и посев', chess: 'Шахматы и шашки', hist: 'Древние игры' } },
    id: { h: '10 Game Pertama', sub: 'Lihat aturannya lalu main sekali untuk menyelesaikan satu game. Dua dari satu keluarga memberi lencananya', next: 'Berikutnya: {g}', go: 'Mulai dari aturan', play: 'Main', badge: 'Lencana {f}', step: '10 Game Pertama {n}/10', done: '10 Game Pertama selesai!', doneN: 'Kamu sudah memainkan kesepuluhnya',
      f: { line: 'Baris & Wilayah', action: 'Sentil & Ketangkasan', race: 'Balap & Menabur', chess: 'Catur & Dam', hist: 'Permainan Kuno' } },
    tr: { h: 'İlk 10 Oyun', sub: 'Kuralları izleyip bir kez oynayınca bir oyun tamam. Bir aileden iki oyun rozetini verir', next: 'Sıradaki: {g}', go: 'Kurallarla başla', play: 'Oyna', badge: '{f} rozeti', step: 'İlk 10 Oyun {n}/10', done: 'İlk 10 Oyun tamamlandı!', doneN: 'Onunu da oynadın',
      f: { line: 'Dizme ve Bölge', action: 'Fiske ve Beceri', race: 'Yarış ve Ekim', chess: 'Satranç ve Dama', hist: 'Antik Oyunlar' } },
  };
  const ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 9.2 12 4.5l9.5 4.7L12 14z" fill="#fff"/><path d="M6.5 11.4v4.3c0 1.6 2.5 2.9 5.5 2.9s5.5-1.3 5.5-2.9v-4.3L12 14z" fill="#fff" opacity=".85"/><path d="M21.5 9.2v5.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="21.5" cy="15.6" r="1.4" fill="#ffd25a"/></svg>`;
  const GLYPH = { line: '⚫', action: '🥏', race: '🎲', chess: '♞', hist: '🏺' };
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : '');
  let C = null;
  const X = () => TX[C.lang()] || TX.en;
  const G = id => C.games.find(g => g.id === id);
  const gn = id => { const g = G(id); return g ? C.gname(g) : id; };
  const ids = () => ORDER.filter(G);
  const touched = id => { const W = C.W(), P = C.P() || {}; return !!(P[id] && P[id].touched) || !!(W.plays && W.plays[id] && W.plays[id].n > 0); };
  function data() { const W = C.W(); W.f10 = W.f10 || {}; W.f10.b = W.f10.b || {}; W.f10.g = W.f10.g || {}; return W.f10; }
  const nextId = () => ids().find(id => !touched(id)) || null;
  const famDone = f => f[2].filter(G).every(touched);
  const coin = n => `<i>¢</i>+${n.toLocaleString()}`;
  const medal = (f, on) => `<span class="f10m${on ? ' on' : ''}" style="--c:${f[1]}" title="${C.esc(X().f[f[0]])}"><i>${GLYPH[f[0]]}</i></span>`;

  /* ---------- progress: badges, the course, and a banner for each new step ---------- */
  function sync() {
    if (!C) return;
    const W = C.W(), first = !W.f10, D = data(), now = Date.now(), x = X(), T = window.AtlasMissions && AtlasMissions.toast;
    const L = ids(), done = L.filter(touched), nw = done.filter(id => !D.g[id]);
    nw.forEach(id => { D.g[id] = now; });
    let amt = 0; const won = [];
    FAM.forEach(f => { if (!D.b[f[0]] && famDone(f)) { D.b[f[0]] = now; if (!first) { amt += BADGE; won.push(f); } } });
    let fin = false; if (!D.d && L.length && done.length === L.length) { D.d = now; if (!first) { amt += DONE; fin = true; } }
    if (amt) W.bonus = (W.bonus || 0) + amt;
    if (first || nw.length || amt) C.save(W);
    if (!T || first) return;
    if (nw.length && !fin) { const n = nextId(); T({ pic: `<span class="f10tp">${ICON}</span>`, k: '🎓 ' + fill(x.step, { n: done.length }), n: n ? fill(x.next, { g: gn(n) }) : '', go: n ? () => C.rules(n) : null }); }
    won.forEach(f => T({ pic: `<span class="f10tp" style="--c:${f[1]}">${medal(f, true)}</span>`, k: '🏅 ' + fill(x.badge, { f: x.f[f[0]] }), n: x.h, c: coin(BADGE) }));
    if (fin) { T({ pic: `<span class="f10tp">${ICON}</span>`, k: '🎉 ' + x.done, n: x.doneN, c: coin(DONE) }); try { C.confetti(80); } catch (e) {} }
    if (amt) { try { C.refresh(); } catch (e) {} }
  }

  /* ---------- the card on the ゲーム tab (hidden once the course is finished) ---------- */
  function css() {
    if (document.getElementById('f10Css')) return;
    const s = document.createElement('style'); s.id = 'f10Css';
    s.textContent = `
.f10tp{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:linear-gradient(160deg,#7a8cff,#5a62e0)}.f10tp svg{width:64%;height:64%}.f10tp .f10m{width:100%;height:100%}
.f10m{--c:#999;flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#efe9dd;border:2px solid #fff;box-shadow:0 2px 0 #ddd2bd;filter:grayscale(1);opacity:.55}
.f10m i{font-style:normal;font-size:15px;line-height:1}
.f10m.on{background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 45%,#fff),var(--c));box-shadow:0 2px 0 color-mix(in srgb,var(--c) 60%,#000 15%),0 0 0 2px color-mix(in srgb,var(--c) 30%,#fff);filter:none;opacity:1}
`;
    document.head.appendChild(s);
  }
  function card(el) {
    if (!el) return;
    if (!C) { el.hidden = true; return; }
    const D = data(), L = ids(), done = L.filter(touched), n = nextId();
    if (D.d || !L.length || !n) { el.hidden = true; el.innerHTML = ''; return; }
    css();
    const x = X(), esc = C.esc, ng = G(n), rules = C.hasRules(n);
    el.hidden = false; el.style.setProperty('--c', ng ? ng.color : '#5a62e0');
    el.innerHTML = `<div class="f10h"><span class="f10i">${ICON}</span><span class="f10t"><b>${esc(x.h)}</b><small>${esc(x.sub)}</small></span>
        <span class="f10bd" role="list">${FAM.map(f => `<span role="listitem">${medal(f, !!D.b[f[0]])}</span>`).join('')}</span>
        <span class="f10n"><b>${done.length}</b>/${L.length}</span></div>
      <div class="f10bar"><i style="width:${done.length / L.length * 100}%"></i></div>
      <ol class="f10l">${L.map((id, i) => { const ok = touched(id), f = famOf(id); return `<li><button type="button" class="f10g${ok ? ' ok' : ''}${id === n ? ' nx' : ''}" data-id="${id}" style="--f:${f ? f[1] : '#999'}"><span class="f10a">${C.art(id)}</span><span class="f10k">${ok ? '✓' : i + 1}</span><span class="f10nm">${esc(gn(id))}</span></button></li>`; }).join('')}</ol>
      <div class="f10go"><span class="f10bd f10bd2" aria-hidden="true">${FAM.map(f => medal(f, !!D.b[f[0]])).join('')}</span><span class="f10nx">${esc(fill(x.next, { g: '' }).trim())} <b>${esc(gn(n))}</b></span><button type="button" class="btn" data-go>${esc(rules ? x.go : x.play)} ▶</button></div>`;
    el.setAttribute('aria-label', x.h + ' ' + done.length + '/' + L.length);
    el.querySelectorAll('.f10g').forEach(b => b.onclick = () => { try { C.sfx('tap'); } catch (e) {} C.play(b.dataset.id); });
    el.querySelector('[data-go]').onclick = () => { try { C.sfx('tap'); } catch (e) {} C.rules(n); };
    const nx = el.querySelector('.f10g.nx'); if (nx) requestAnimationFrame(() => { const l = el.querySelector('.f10l'); if (l.scrollWidth > l.clientWidth) l.scrollLeft = Math.max(0, l.scrollLeft + nx.getBoundingClientRect().left - l.getBoundingClientRect().left - 34); });   // (the one before it peeks in)
  }
  window.AtlasFirst = { init(ctx) { C = ctx; sync(); }, sync, card, ids: ORDER, TX };
})();
