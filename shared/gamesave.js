/* GameSave — 途中セーブ（全ゲーム共通・2026-12-10 ユーザー「途中でやめる時にこのまま止めるか、セーブするか出るようにして、
   プレー中でもセーブできるようにしたい」）。レート戦・オンライン・パズル・レッスンは対象外。
   - ゲームごとにセーブデータは1つ（localStorage、キーはゲーム側で決める）。新しくセーブすると上書き。
   - やめるとき：GameSave.ask() → 'save'（セーブしてやめる）/ 'quit'（セーブせずにやめる）/ null（キャンセル＝続ける）
   - プレー中：「セーブ」ボタン → GameSave.put() → GameSave.toast()
   - セーブから再開した対局が終わったら、そのセーブデータは消す（sid が同じとき）。
     <script src="../shared/gamesave.js?v=1"></script>
     GameSave.get(key) / put(key, data) / clear(key) / ask({ lang, over }) / confirmDel({ lang }) / tx(k, lang) / when(at, lang) / icon */
(function () {
'use strict';
const T = {
  ja: { none: 'まだセーブできるところがありません', btn: 'セーブ', q: 'ゲームをやめますか？', sub: 'セーブすると、次に「続きから」で再開できます。', over: '前のセーブデータは上書きされます。', save: 'セーブしてやめる', quit: 'セーブせずにやめる', cancel: 'キャンセル', saved: 'セーブしました', resume: '続きから', data: 'セーブデータ', del: 'セーブデータを消す', delQ: 'セーブデータを消しますか？', delSub: '消したセーブデータは元に戻せません。', yes: '消す', no: 'キャンセル', ply: '{n}手まで', overQ: 'セーブデータを上書きしますか？', overSub: '前のセーブデータは消えて、今の局面に置きかわります。', overYes: '上書き', auto: '自動保存', autoGo: '中断したところから' },
  en: { none: 'Nothing to save yet', btn: 'Save', q: 'Quit this game?', sub: 'Save it and you can pick it up again with “Continue”.', over: 'Your earlier save will be replaced.', save: 'Save and quit', quit: 'Quit without saving', cancel: 'Cancel', saved: 'Game saved', resume: 'Continue', data: 'Saved game', del: 'Delete saved game', delQ: 'Delete the saved game?', delSub: 'A deleted save cannot be brought back.', yes: 'Delete', no: 'Cancel', ply: '{n} moves', overQ: 'Overwrite your saved game?', overSub: 'The earlier save is replaced by this position.', overYes: 'Overwrite', auto: 'Autosave', autoGo: 'Pick up where you left off' },
  zh: { none: '还没有可以存档的进度', btn: '存档', q: '要退出游戏吗？', sub: '存档后，下次可以用“继续”接着玩。', over: '之前的存档会被覆盖。', save: '存档并退出', quit: '不存档退出', cancel: '取消', saved: '已存档', resume: '继续', data: '存档', del: '删除存档', delQ: '要删除存档吗？', delSub: '删除后无法恢复。', yes: '删除', no: '取消', ply: '{n}手', overQ: '要覆盖存档吗？', overSub: '之前的存档将被当前局面替换。', overYes: '覆盖', auto: '自动保存', autoGo: '从中断处继续' },
  'zh-TW': { none: '還沒有可以存檔的進度', btn: '存檔', q: '要離開遊戲嗎？', sub: '存檔後，下次可以用「繼續」接著玩。', over: '之前的存檔會被覆蓋。', save: '存檔並離開', quit: '不存檔離開', cancel: '取消', saved: '已存檔', resume: '繼續', data: '存檔', del: '刪除存檔', delQ: '要刪除存檔嗎？', delSub: '刪除後無法復原。', yes: '刪除', no: '取消', ply: '{n}手', overQ: '要覆蓋存檔嗎？', overSub: '之前的存檔將被目前的局面取代。', overYes: '覆蓋', auto: '自動保存', autoGo: '從中斷處繼續' },
  ko: { none: '아직 저장할 진행이 없습니다', btn: '저장', q: '게임을 그만두시겠습니까?', sub: '저장해 두면 다음에 ‘이어하기’로 다시 시작할 수 있습니다.', over: '이전 저장 데이터는 덮어씁니다.', save: '저장하고 그만두기', quit: '저장하지 않고 그만두기', cancel: '취소', saved: '저장했습니다', resume: '이어하기', data: '저장 데이터', del: '저장 데이터 삭제', delQ: '저장 데이터를 삭제할까요?', delSub: '삭제한 저장 데이터는 되돌릴 수 없습니다.', yes: '삭제', no: '취소', ply: '{n}수', overQ: '저장 데이터를 덮어쓸까요?', overSub: '이전 저장 데이터가 지금 국면으로 바뀝니다.', overYes: '덮어쓰기', auto: '자동 저장', autoGo: '중단한 곳부터' },
  es: { none: 'Aún no hay nada que guardar', btn: 'Guardar', q: '¿Salir de la partida?', sub: 'Si la guardas, podrás retomarla con «Continuar».', over: 'Se reemplazará la partida guardada anterior.', save: 'Guardar y salir', quit: 'Salir sin guardar', cancel: 'Cancelar', saved: 'Partida guardada', resume: 'Continuar', data: 'Partida guardada', del: 'Borrar partida guardada', delQ: '¿Borrar la partida guardada?', delSub: 'No se podrá recuperar.', yes: 'Borrar', no: 'Cancelar', ply: '{n} jugadas', overQ: '¿Sobrescribir la partida guardada?', overSub: 'La partida anterior se sustituye por esta posición.', overYes: 'Sobrescribir', auto: 'Autoguardado', autoGo: 'Seguir donde lo dejaste' },
  fr: { none: 'Rien à sauvegarder pour l’instant', btn: 'Sauver', q: 'Quitter la partie ?', sub: 'Sauvegardez-la pour la reprendre avec « Continuer ».', over: 'La sauvegarde précédente sera remplacée.', save: 'Sauvegarder et quitter', quit: 'Quitter sans sauvegarder', cancel: 'Annuler', saved: 'Partie sauvegardée', resume: 'Continuer', data: 'Partie sauvegardée', del: 'Supprimer la sauvegarde', delQ: 'Supprimer la sauvegarde ?', delSub: 'Une sauvegarde supprimée ne peut pas être récupérée.', yes: 'Supprimer', no: 'Annuler', ply: '{n} coups', overQ: 'Écraser la sauvegarde ?', overSub: 'La sauvegarde précédente est remplacée par cette position.', overYes: 'Écraser', auto: 'Sauvegarde auto', autoGo: 'Reprendre là où vous étiez' },
  pt: { none: 'Ainda não há nada para salvar', btn: 'Salvar', q: 'Sair do jogo?', sub: 'Salve para retomar depois com “Continuar”.', over: 'O jogo salvo anterior será substituído.', save: 'Salvar e sair', quit: 'Sair sem salvar', cancel: 'Cancelar', saved: 'Jogo salvo', resume: 'Continuar', data: 'Jogo salvo', del: 'Apagar jogo salvo', delQ: 'Apagar o jogo salvo?', delSub: 'Não será possível recuperá-lo.', yes: 'Apagar', no: 'Cancelar', ply: '{n} lances', overQ: 'Substituir o jogo salvo?', overSub: 'O jogo salvo anterior é trocado por esta posição.', overYes: 'Substituir', auto: 'Salvamento automático', autoGo: 'Voltar de onde parou' },
  de: { none: 'Noch nichts zu speichern', btn: 'Sichern', q: 'Spiel beenden?', sub: 'Speichere es, dann geht es mit „Fortsetzen“ weiter.', over: 'Der frühere Spielstand wird ersetzt.', save: 'Speichern und beenden', quit: 'Ohne Speichern beenden', cancel: 'Abbrechen', saved: 'Spiel gespeichert', resume: 'Fortsetzen', data: 'Spielstand', del: 'Spielstand löschen', delQ: 'Spielstand löschen?', delSub: 'Ein gelöschter Spielstand lässt sich nicht zurückholen.', yes: 'Löschen', no: 'Abbrechen', ply: '{n} Züge', overQ: 'Spielstand überschreiben?', overSub: 'Der frühere Spielstand wird durch diese Stellung ersetzt.', overYes: 'Überschreiben', auto: 'Autospeicherung', autoGo: 'Dort weitermachen, wo du warst' },
  hi: { none: 'अभी सेव करने को कुछ नहीं है', btn: 'सेव', q: 'खेल छोड़ें?', sub: 'सेव करेंगे तो अगली बार “जारी रखें” से फिर शुरू कर सकेंगे।', over: 'पिछला सेव बदल जाएगा।', save: 'सेव करके छोड़ें', quit: 'बिना सेव किए छोड़ें', cancel: 'रद्द करें', saved: 'खेल सेव हो गया', resume: 'जारी रखें', data: 'सेव किया खेल', del: 'सेव मिटाएँ', delQ: 'सेव किया खेल मिटाएँ?', delSub: 'मिटाया गया सेव वापस नहीं आएगा।', yes: 'मिटाएँ', no: 'रद्द करें', ply: '{n} चालें', overQ: 'सेव बदलें?', overSub: 'पिछला सेव इस स्थिति से बदल जाएगा।', overYes: 'बदलें', auto: 'ऑटो-सेव', autoGo: 'जहाँ रुके थे वहीं से' },
  ar: { none: 'لا يوجد ما يُحفظ بعد', btn: 'حفظ', q: 'هل تريد الخروج من اللعبة؟', sub: 'احفظها لتكملها لاحقًا من «متابعة».', over: 'سيُستبدل الحفظ السابق.', save: 'احفظ واخرج', quit: 'اخرج دون حفظ', cancel: 'إلغاء', saved: 'تم حفظ اللعبة', resume: 'متابعة', data: 'لعبة محفوظة', del: 'حذف الحفظ', delQ: 'هل تحذف اللعبة المحفوظة؟', delSub: 'لا يمكن استعادة الحفظ المحذوف.', yes: 'حذف', no: 'إلغاء', ply: '{n} نقلات', overQ: 'هل تستبدل الحفظ السابق؟', overSub: 'سيحل هذا الوضع محل الحفظ السابق.', overYes: 'استبدال', auto: 'حفظ تلقائي', autoGo: 'تابِع من حيث توقفت' },
  ru: { none: 'Пока нечего сохранять', btn: 'Сохр.', q: 'Выйти из игры?', sub: 'Сохраните, чтобы потом продолжить кнопкой «Продолжить».', over: 'Прежнее сохранение будет заменено.', save: 'Сохранить и выйти', quit: 'Выйти без сохранения', cancel: 'Отмена', saved: 'Игра сохранена', resume: 'Продолжить', data: 'Сохранение', del: 'Удалить сохранение', delQ: 'Удалить сохранение?', delSub: 'Удалённое сохранение не вернуть.', yes: 'Удалить', no: 'Отмена', ply: 'ходов: {n}', overQ: 'Перезаписать сохранение?', overSub: 'Прежнее сохранение заменится этой позицией.', overYes: 'Перезаписать', auto: 'Автосохранение', autoGo: 'С места, где прервались' },
  id: { none: 'Belum ada yang bisa disimpan', btn: 'Simpan', q: 'Keluar dari permainan?', sub: 'Simpan dulu agar bisa dilanjutkan lewat “Lanjutkan”.', over: 'Simpanan sebelumnya akan ditimpa.', save: 'Simpan lalu keluar', quit: 'Keluar tanpa menyimpan', cancel: 'Batal', saved: 'Permainan disimpan', resume: 'Lanjutkan', data: 'Simpanan', del: 'Hapus simpanan', delQ: 'Hapus permainan yang disimpan?', delSub: 'Simpanan yang dihapus tidak bisa dikembalikan.', yes: 'Hapus', no: 'Batal', ply: '{n} langkah', overQ: 'Timpa simpanan?', overSub: 'Simpanan sebelumnya diganti dengan posisi ini.', overYes: 'Timpa', auto: 'Simpan otomatis', autoGo: 'Lanjut dari yang terhenti' },
  tr: { none: 'Henüz kaydedilecek bir şey yok', btn: 'Kaydet', q: 'Oyundan çıkılsın mı?', sub: 'Kaydedersen sonra “Devam et” ile sürdürebilirsin.', over: 'Önceki kayıt değiştirilecek.', save: 'Kaydet ve çık', quit: 'Kaydetmeden çık', cancel: 'İptal', saved: 'Oyun kaydedildi', resume: 'Devam et', data: 'Kayıtlı oyun', del: 'Kaydı sil', delQ: 'Kayıtlı oyun silinsin mi?', delSub: 'Silinen kayıt geri getirilemez.', yes: 'Sil', no: 'İptal', ply: '{n} hamle', overQ: 'Kaydın üzerine yazılsın mı?', overSub: 'Önceki kayıt bu konumla değiştirilir.', overYes: 'Üzerine yaz', auto: 'Otomatik kayıt', autoGo: 'Kaldığın yerden devam' },
};
const L = l => { l = String(l || document.documentElement.lang || 'ja'); if (T[l]) return l; if (/^zh-(tw|hk|mo|hant)/i.test(l)) return 'zh-TW'; l = l.slice(0, 2).toLowerCase(); return T[l] ? l : 'en'; };
const tx = (k, lang, v) => { let s = (T[L(lang)] || T.en)[k]; if (s == null) s = T.en[k] || ''; if (v) for (const q in v) s = s.split('{' + q + '}').join(v[q]); return s; };
// a floppy disk
const icon = '<svg viewBox="0 0 24 24"><path d="M5 3.5h11.2L20.5 7.8V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5z"/><path d="M7.5 3.5v5h8v-5"/><path d="M7 20.5v-6.5h10v6.5"/></svg>';
const get = key => { try { const d = JSON.parse(localStorage.getItem(key) || 'null'); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } };
const put = (key, d) => { try { localStorage.setItem(key, JSON.stringify(Object.assign({}, d, { at: Date.now() }))); return true; } catch (e) { return false; } };
const clear = key => { try { localStorage.removeItem(key); } catch (e) {} };
const sid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// 「12/10 09:12」— the save's date and time in the page's language (today: the time alone)
function when(at, lang) {
  if (!at) return '';
  const d = new Date(at), n = new Date(), loc = L(lang) === 'zh-TW' ? 'zh-TW' : L(lang);
  const tm = d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === n.toDateString()) return tm;
  return d.toLocaleDateString(loc, { month: 'numeric', day: 'numeric' }) + ' ' + tm;
}
const CSS = `
.gsv-ov{position:fixed;inset:0;z-index:210;display:grid;place-items:center;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);opacity:0;transition:opacity .15s}
.gsv-ov.show{opacity:1}
.gsv-box{width:min(400px,calc(100vw - 40px));padding:22px 20px 18px;border-radius:18px;background:var(--panel,#1a1f26);color:var(--text,#eee);border:1px solid var(--line,rgba(255,255,255,.14));box-shadow:0 24px 60px rgba(0,0,0,.5);text-align:center;transform:translateY(8px) scale(.98);transition:transform .15s}
.gsv-ov.show .gsv-box{transform:none}
.gsv-ic{width:44px;height:44px;margin:0 auto 10px;border-radius:50%;display:grid;place-items:center;background:rgba(90,160,255,.16);color:#7fb4ff}
.gsv-ic svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.gsv-q{font-size:19px;font-weight:700;margin:0 0 6px}
.gsv-sub{font-size:13.5px;line-height:1.6;text-wrap:balance;word-break:auto-phrase;color:var(--muted,#9aa);margin:0 0 18px;white-space:pre-line}
.gsv-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gsv-btns button{min-width:0;padding:12px 8px;border-radius:12px;font:inherit;font-size:14.5px;font-weight:700;line-height:1.3;cursor:pointer;border:1px solid var(--line,rgba(255,255,255,.16));background:rgba(255,255,255,.06);color:var(--text,#eee)}
.gsv-btns button.gsv-save{border:0;background:linear-gradient(180deg,#5aa0ff,#2f6fd6);color:#fff}
.gsv-btns button.gsv-del{border:0;background:linear-gradient(180deg,#ff7a6a,#d9483a);color:#fff}
.gsv-btns button.gsv-cancel{grid-column:1/-1;margin-top:2px;padding:9px 8px;font-size:13.5px;background:transparent;border-color:transparent;color:var(--muted,#9aa)}
.gsv-btns button:focus-visible{outline:2px solid var(--accent,#e2c275);outline-offset:2px}
.gsv-btns button.gsv-on{outline:2px solid var(--accent,#e2c275);outline-offset:2px}
/* PC (a mouse, a wide window): one size up — 2026-12-10 ユーザー「UIをもう少し大きめに＠PC」 */
@media (hover:hover) and (pointer:fine) and (min-width:760px){.gsv-box{width:min(500px,calc(100vw - 48px));padding:30px 28px 22px;border-radius:22px}.gsv-ic{width:58px;height:58px;margin-bottom:14px}.gsv-ic svg{width:30px;height:30px}.gsv-q{font-size:24px;margin-bottom:9px}.gsv-sub{font-size:15.5px;margin-bottom:24px}.gsv-btns{gap:14px}.gsv-btns button{padding:16px 10px;font-size:17px;border-radius:14px}.gsv-btns button.gsv-cancel{padding:11px 8px;font-size:15.5px}.gsv-toast{padding:13px 24px;font-size:16px;gap:10px}.gsv-toast svg{width:21px;height:21px}}
@media (max-width:420px){.gsv-btns{grid-template-columns:1fr;gap:9px}.gsv-btns button.gsv-save{order:-1}.gsv-btns button{padding:13px 8px}}
html[lang=ar] .gsv-box{direction:rtl}
/* the Atlas's and the full games' light look (html.atlas-skin; the portal sets html.gsv-light) */
html.atlas-skin .gsv-box,html.gsv-light .gsv-box{background:#fffdf7;color:#2b3044;border:2px solid #ead9b6;box-shadow:0 6px 0 #efe3c8,0 24px 60px rgba(0,0,0,.35)}
html.atlas-skin .gsv-sub,html.gsv-light .gsv-sub{color:#6a7088}
html.atlas-skin .gsv-ic,html.gsv-light .gsv-ic{background:rgba(47,111,214,.12);color:#2f6fd6}
html.atlas-skin .gsv-btns button:not(.gsv-save):not(.gsv-del):not(.gsv-cancel),html.gsv-light .gsv-btns button:not(.gsv-save):not(.gsv-del):not(.gsv-cancel){background:#fff;color:#2b3044;border:2px solid #ead9b6;box-shadow:0 3px 0 #efe3c8}
html.atlas-skin .gsv-btns button.gsv-save,html.gsv-light .gsv-btns button.gsv-save{background:#3b82e8;box-shadow:0 3px 0 #2a63b8}
html.atlas-skin .gsv-btns button.gsv-del,html.gsv-light .gsv-btns button.gsv-del{background:#ff5d5d;box-shadow:0 3px 0 #d93c3c}
html.atlas-skin .gsv-btns button.gsv-cancel,html.gsv-light .gsv-btns button.gsv-cancel{color:#6a7088}
.gsv-toast{position:fixed;left:50%;bottom:calc(var(--tbclear,24px) + 16px);z-index:220;transform:translate(-50%,10px);display:flex;align-items:center;gap:8px;padding:10px 18px;border-radius:99px;background:rgba(20,26,36,.92);color:#fff;font-weight:700;font-size:14px;box-shadow:0 10px 28px rgba(0,0,0,.35);opacity:0;transition:opacity .2s,transform .2s;pointer-events:none}
.gsv-toast.show{opacity:1;transform:translate(-50%,0)}
.gsv-toast svg{width:18px;height:18px;fill:none;stroke:#8fc0ff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
`;
function css() { if (document.getElementById('gsvCss')) return; const st = document.createElement('style'); st.id = 'gsvCss'; st.textContent = CSS; document.head.appendChild(st); }
let open = null;
// buttons: [{ k: value, label, cls }] — the first one that is not cancel gets the focus last (the safe default is cancel)
function dialog(o, buttons) {
  if (open) return open;
  css();
  const ov = document.createElement('div'); ov.className = 'gsv-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = `<div class="gsv-box"><div class="gsv-ic">${o.icon || icon}</div><p class="gsv-q"></p><p class="gsv-sub"></p><div class="gsv-btns"></div></div>`;
  ov.querySelector('.gsv-q').textContent = o.q; ov.querySelector('.gsv-sub').textContent = o.sub || '';
  if (!o.sub) ov.querySelector('.gsv-sub').style.display = 'none';
  const bx = ov.querySelector('.gsv-btns');
  buttons.forEach(b => { const e = document.createElement('button'); e.type = 'button'; e.className = b.cls || ''; e.textContent = b.label; e.dataset.k = b.k == null ? '' : b.k; bx.appendChild(e); });
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('show'));
  open = new Promise(res => {
    let raf = 0;
    const done = v => { document.removeEventListener('keydown', key, true); cancelAnimationFrame(raf); ov.classList.remove('show'); setTimeout(() => ov.remove(), 160); open = null; res(v); };
    // arrow keys and a gamepad (the d-pad or the stick) walk the buttons by where they sit on screen, so every layout
    // (two side by side and キャンセル under them, one column on a phone, right to left in Arabic) moves the way it looks
    const cur = () => { const a = document.activeElement; return a && a.tagName === 'BUTTON' && bx.contains(a) ? a : null; };
    const mark = b => { if (!b) return; bx.querySelectorAll('button').forEach(x => x.classList.toggle('gsv-on', x === b)); b.focus({ focusVisible: true }); };
    const move = (dx, dy) => {
      const c = cur() || bx.querySelector('.gsv-cancel') || bx.querySelector('button');
      if (!c || !c.classList.contains('gsv-on')) return mark(c);   // the first press shows where the choice is
      const r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let best = null, bd = Infinity;
      bx.querySelectorAll('button').forEach(b => {
        if (b === c) return;
        const q = b.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy;
        const along = dx ? x * dx : y * dy, side = dx ? Math.abs(y) : Math.abs(x);
        if (along > 1 && along + side * 2 < bd) { bd = along + side * 2; best = b; }
      });
      if (best) mark(best);
    };
    const pick = () => { const c = cur(); done(c ? c.dataset.k || null : null); };
    const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done(null); }
      else if (ARROW[e.key]) { e.preventDefault(); e.stopImmediatePropagation(); move(...ARROW[e.key]); }
      else if ((e.key === 'Enter' || e.key === ' ') && cur()) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) pick(); }
    };
    // gamepad: A・B (bottom/right) or START choose, X・Y (left/top) or SELECT cancel — as in the games. A button held as the
    // box opens (the press that chose やめる) counts only once it has been let go, and a choice is taken as the button comes
    // up, so the game under the box never sees that press as a new one
    let pv = null; const arm = {};
    const padLoop = () => {
      raf = requestAnimationFrame(padLoop);
      const now = { l: 0, r: 0, u: 0, d: 0, a: 0, b: 0 };
      for (const p of (navigator.getGamepads ? navigator.getGamepads() : [])) {
        if (!p || !p.connected) continue;
        const b = i => !!(p.buttons[i] && p.buttons[i].pressed), ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        now.l |= ax < -0.5 || b(14); now.r |= ax > 0.5 || b(15); now.u |= ay < -0.5 || b(12); now.d |= ay > 0.5 || b(13);
        now.a |= b(0) || b(1) || b(9); now.b |= b(2) || b(3) || b(8);
      }
      if (pv) {
        if (now.l && !pv.l) move(-1, 0); if (now.r && !pv.r) move(1, 0); if (now.u && !pv.u) move(0, -1); if (now.d && !pv.d) move(0, 1);
        for (const k of ['a', 'b']) if (now[k] && !pv[k]) arm[k] = true;
        if (arm.a && !now.a && pv.a) { pv = now; return pick(); }
        if (arm.b && !now.b && pv.b) { pv = now; return done(null); }
      }
      pv = now;
    };
    raf = requestAnimationFrame(padLoop);
    bx.addEventListener('click', e => { const b = e.target.closest('button'); if (b) done(b.dataset.k || null); });
    ov.addEventListener('click', e => { if (e.target === ov) done(null); });
    document.addEventListener('keydown', key, true);
    // with a gamepad plugged in, the choice is shown from the start (there is no pointer to aim with)
    const padIn = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].some(p => p && p.connected);
    setTimeout(() => { const c = bx.querySelector('.gsv-cancel') || bx.querySelector('button'); if (!c) return; if (padIn()) mark(c); else c.focus({ focusVisible: false }); }, 30);
  });
  return open;
}
// やめるとき：［セーブせずにやめる］［セーブしてやめる］＋［キャンセル］。o.over: a different saved game is there (it will be replaced)
function ask(o) {
  o = o || {}; const l = o.lang;
  return dialog({ q: tx('q', l), sub: tx('sub', l) + (o.over ? '\n' + tx('over', l) : '') }, [
    { k: 'quit', label: tx('quit', l) }, { k: 'save', label: tx('save', l), cls: 'gsv-save' }, { k: '', label: tx('cancel', l), cls: 'gsv-cancel' }]).then(v => v || null);
}
function confirmDel(o) {
  o = o || {}; const l = o.lang;
  return dialog({ q: tx('delQ', l), sub: tx('delSub', l) }, [{ k: '', label: tx('no', l) }, { k: 'yes', label: tx('yes', l), cls: 'gsv-del' }]).then(v => v === 'yes');
}
function confirmOver(o) {
  o = o || {}; const l = o.lang;
  return dialog({ q: tx('overQ', l), sub: tx('overSub', l) }, [{ k: '', label: tx('cancel', l) }, { k: 'yes', label: tx('overYes', l), cls: 'gsv-save' }]).then(v => v === 'yes');
}
// (phones, 2026-12-10 ユーザー「スマホ:オートセーブマークはスペース取るのでいらない」「セーブする時＝やめるの時なので、やめるに一本化でよい」)
// no セーブ button while playing on a phone: やめる asks ［セーブしてやめる］ as everywhere
const phone = () => !!(window.matchMedia && matchMedia('(max-width: 560px), (max-height: 500px) and (pointer: coarse)').matches);
let toastT = 0;
function toast(msg, lang) {
  css();
  let el = document.getElementById('gsvToast'); if (!el) { el = document.createElement('div'); el.id = 'gsvToast'; el.className = 'gsv-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.innerHTML = icon + '<span></span>'; el.querySelector('span').textContent = msg || tx('saved', lang);
  requestAnimationFrame(() => el.classList.add('show')); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800);
}
/* page(o) — a game's own full page (2D / the full version, <game>/index.html): the menu's セーブ, the question when a link leaves the
   page in the middle of a game, and the save the portal's card resumes. The page keeps its game in localStorage itself (o.keys,
   written on every move); a save is a copy of those values, so 続きから writes them back and opens the page, which shows the game.
     GameSave.page({ id: 'uttt',            // the Atlas id: the save is 'atlas-save-<id>' (one per game, shared with the 3D table)
       keys: [STORE],                       // the page's own keys holding the game in progress (copied as they are; { k, p }: only the
                                            //   entry p of the JSON in key k — a key that also holds the player's records)
       flush: save,                         // (optional) writes them now
       lang: () => LANG,
       can: () => …,                        // a game that may be saved: vs the AI or two players — not rated, online, AI vs AI, a puzzle or lesson
       live: () => …,                       // a saveable game is going on: can(), at least one move, not over
       ply: () => moves.length,
       info: () => ({ mode: settings.mode, level: settings.level }),   // the card's words (AI Lv.N / 二人で対戦)
       drop: () => { … },                   // (optional) セーブせずにやめる: the page's own game in progress is cleared (the next visit starts anew)
       showPly: false })                    // (optional) the card shows no 「N手まで」 (card games)
   A page opened from 続きから (sessionStorage 'gsv-run:<id>' = the save's sid) goes on with that sid: played to its end, the save goes. */
function page(o) {
  const K = 'atlas-save-' + o.id, RUN = 'gsv-run:' + o.id;
  const f = (fn, d) => { try { return fn ? fn() : d; } catch (e) { return d; } };
  const lang = () => f(o.lang, '') || document.documentElement.lang || 'ja';
  const can = () => !!f(o.can, false), live = () => can() && !!f(o.live, false) && (f(o.ply, 0) | 0) > 0;
  let cur = null; try { cur = sessionStorage.getItem(RUN); sessionStorage.removeItem(RUN); } catch (e) {}
  if (!cur) cur = sid();
  function snap() {
    f(o.flush);
    const keys = {}, parts = {};
    for (const k of o.keys || []) {
      if (typeof k === 'string') { let v = null; try { v = localStorage.getItem(k); } catch (e) {} if (v != null) keys[k] = v; }
      else if (k && k.k && k.p) { try { const d = JSON.parse(localStorage.getItem(k.k) || 'null'); if (d && d[k.p] != null) parts[k.k] = { p: k.p, v: JSON.stringify(d[k.p]) }; } catch (e) {} }   // (one entry of a key that holds more — the player's records beside the game: only the game is copied)
    }
    const inf = f(o.info, {}) || {};
    return { v: 1, full: 1, sid: cur, mode: inf.mode === 'pvp' ? 'pvp' : 'ai', level: inf.level || 0, keys, parts, snap: { ply: o.showPly === false ? 0 : f(o.ply, 0) | 0 } };   // (showPly false: a card game — its count of hands and plays is no 「N手まで」)
  }
  const write = () => put(K, snap());
  const other = () => { const d = get(K); return !!(d && d.sid !== cur); };
  function saveNow() {
    const l = lang();
    if (!live()) { toast(tx('none', l), l); return; }
    const go = () => { if (live() && write()) toast(tx('saved', l), l); };
    if (other()) confirmOver({ lang: l }).then(ok => { if (ok) go(); }); else go();
  }
  // the menu's セーブ: after 投了 (o.after), in the same look as its neighbours
  let btn = null;
  function mkBtn() {
    const a = document.querySelector(o.after || '#btnResign'); if (!a || !a.parentNode || document.getElementById('btnSave')) return;
    btn = document.createElement('button'); btn.type = 'button'; btn.id = 'btnSave'; btn.className = (a.className || 'btn').replace(/\b(primary|on|active)\b/g, '').trim();
    btn.innerHTML = icon + '<span></span>'; btn.onclick = saveNow; a.after(btn); label();
  }
  // a menu laid out as a grid of as many columns as it had buttons (将棋: 7): one more column, rather than セーブ pushing the last
  // button alone onto a second row. A layout of rows (4 columns for 8 buttons on a phone) is left as it is.
  function fitCols() {
    const c = btn && btn.parentNode; if (!c) return;
    c.style.removeProperty('grid-template-columns');
    const cs = getComputedStyle(c); if (cs.display !== 'grid') return;
    const cols = cs.gridTemplateColumns.split(' ').filter(Boolean).length, n = [...c.children].filter(e => e.getClientRects().length).length;
    if (n === cols + 1) c.style.setProperty('grid-template-columns', 'repeat(' + n + ', minmax(0, 1fr))', 'important');
  }
  function label() { if (!btn) return; const l = lang(); btn.lastChild.textContent = tx('btn', l); btn.title = tx('btn', l); btn.setAttribute('aria-label', tx('btn', l)); }
  // the game's state, looked at now and then: a new game (no moves) is a new sid; the resumed game come to its end takes its save away
  // (a game cleared, or one far shorter than a moment ago — a new game whose AI has already moved — is another game: an undo of a move or two is not)
  let was = false, lastN = 0;
  function tick() {
    if (btn) { const h = !can() || phone(); if (btn.hidden !== h) { btn.hidden = h; fitCols(); } }
    const n = f(o.ply, 0) | 0, on = live();
    if (lastN > 0 && (n === 0 || n < lastN - 2)) cur = sid();
    else if (was && !on && can() && n > 0) { const d = get(K); if (d && d.sid === cur) clear(K); }
    was = on; lastN = n;
  }
  // a link that leaves the page (Home, the portal's logo …) in the middle of a game asks first
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    let u; try { u = new URL(a.href, location.href); } catch (er) { return; }
    if (u.origin !== location.origin || u.pathname === location.pathname || !live()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const href = a.href;
    ask({ lang: lang(), over: other() }).then(k => {
      if (!k) return;
      if (k === 'save') write();
      else {
        window.__gsvQuit = true;   // (atlas/skin/common.js: no 続きから on the portal's home for this game)
        try { const m = JSON.parse(localStorage.getItem('atlas-resume') || '{}') || {}, fd = (location.pathname.match(/([^/]+)\/(?:index\.html)?$/) || [])[1]; if (fd && m[fd]) { delete m[fd]; localStorage.setItem('atlas-resume', JSON.stringify(m)); } } catch (er) {}
        f(o.drop);
      }
      location.href = href;
    });
  }, true);
  const go = () => { mkBtn(); tick(); fitCols(); setInterval(tick, 700); addEventListener('resize', fitCols); addEventListener('load', fitCols); try { new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  return (window.GameSave.cur = { save: saveNow, live, snap, sid: () => cur });   // (GameSave.cur: the page's, for checks)
}
window.GameSave = { get, put, clear, sid, ask, phone, confirmDel, confirmOver, toast, tx, when, icon, T, page };
})();
