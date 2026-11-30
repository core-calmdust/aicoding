// Bahasa Indonesia: istilah seperti i18n/id.js (chow・pung・kong, pasangan, Karakter・Bulatan・Bambu, ubin kehormatan, siap, tunggu, dari buangan・ambil sendiri, poin, ubin). Sapaan «kamu», nada ramah.
module.exports = K => {
  const { F, t, tl, ts, list, cap } = K;
  const ub = n => `${n} ubin`;
  const NW = ['', 'satu', 'dua', 'tiga', 'empat'];
  const st = d => d <= 0 ? 'siap' : `${NW[d]} lagi menuju siap`;
  const or = xs => list(xs.map(t), ' atau '), and = xs => list(xs.map(t), ' dan ');
  const KIND = ['Karakter', 'Bulatan', 'Bambu', 'angin', 'naga'];
  const gN = g => ({ pung: 'pung', chow: 'chow', pair: 'pasangan', pp: 'pasangan', ta: g.ry ? 'tunggu terbuka' : 'tunggu tepi', ka: 'tunggu tertutup' })[g.g] + ' ' + tl(g.ts);
  const rest = r => r && r.length ? ` (lengkap kalau ${tl(r)} datang)` : '';
  const isS = sd => ({ pung: () => `${t(sd.J)} ada di sebuah pung`, pair: () => `${t(sd.J)} bagian dari sebuah pasangan`, mid: () => `${t(sd.J)} adalah tengah chow ${tl(sd.ts)}`, end: () => `${t(sd.J)} adalah ujung chow ${tl(sd.ts)}`,
    ry: () => `${t(sd.J)} ada di tunggu terbuka ${tl(sd.ts)}`, pe: () => `${t(sd.J)} ada di tunggu tepi ${tl(sd.ts)}`, ka: () => `${t(sd.J)} ada di tunggu tertutup ${tl(sd.ts)}` })[sd.k]();
  const brk = sd => ({ pung: () => 'memecah pung', pair: () => 'memecah pasangan', mid: () => 'membelah chow', end: () => `hanya menyisakan ${tl(sd.rest || [])}`, ry: () => 'memecah tunggu terbuka', pe: () => 'menghilangkan tunggu tepi', ka: () => 'menghilangkan tunggu tertutup' })[sd.k]();
  const uk = (n, r) => r ? `${n} ubin pemenang` : `${n} ubin berguna`;
  const keep = k => k.r ? `dengan ${or(k.A)} kamu tetap siap` : `dengan ${or(k.A)} kamu tetap ${st(k.d)}`;
  const OP = ['Benar!', 'Tepat!', 'Pas sekali!', 'Bagus!', 'Pilihan jitu!', 'Main yang hebat!'];
  const W = ['Timur', 'Selatan', 'Barat', 'Utara'];
  const L = {
    cat: (...a) => a.filter(Boolean).join(' '),
    seat: (seat, round) => `Ronde ${W[round]}, kamu ${W[seat]}${seat === 0 ? ' (bandar)' : ''}.`,
    op: k => OP[k],
    open: k => ['f.qdPr', 'f.qdG', 'f.faster', 'f.more'].includes(k),
    planGood: (op, pl, fast, open, use, ends) => `${op} ${pl}${fast}${open ? use : cap(use)}. ${ends.join(' ')}`,
    pl: (f, reqs) => `Bangun ${F(f)} dari ${reqs.map(tl).join(' ')}. `,
    'u.join': xs => xs.join('; '),
    'r.qd4': J => `Empat ${t(J)}-mu di sini dihitung sebagai dua pasangan.`,
    'r.qdp': (J, q) => [`${t(J)} adalah pasangan — salah satu dari tujuh pasanganmu.`, `${t(J)} sudah jadi pasangan.`, `Dua ${t(J)}-mu sudah membentuk salah satu dari tujuh pasangan.`][q],
    'r.pung': J => `${t(J)} sudah jadi pung.`,
    'r.pp': J => `Satu ${t(J)} lagi dan pasangan ini jadi pung.`,
    'r.kind': (J, k) => `${t(J)} adalah satu-satunya ubin ${KIND[k]} milikmu.`,
    'r.kpair': (J, k, g, r) => `${t(J)} ada di pasangan ${KIND[k]}-mu ${tl(g)}${rest(r)}.`,
    'r.kset': (J, k, g, r) => `${t(J)} ada di set ${KIND[k]}-mu ${tl(g)}${rest(r)}.`,
    'r.req': (J, f, g, r) => `${t(J)} termasuk ${tl(g)}, salah satu chow untuk ${F(f)}${rest(r)}.`,
    'r.grp': (J, g) => `${t(J)} ada di ${gN(g)}.`,
    'r.hon': (J, f) => `${t(J)} adalah ubin kehormatan, yang bisa dipakai ${F(f)}.`,
    'r.suit': (J, s) => `${t(J)} termasuk ${KIND[s]} yang sedang kamu kumpulkan.`,
    'r.dyw': J => `${t(J)} adalah ubin 6 sampai 9.`,
    c: (k, d, f, kind) => { const D = st(d), N = F(f);
      switch (k) {
        case 'req': return `Membuangnya memecah salah satu chow: untuk ${N} kamu jadi ${D}.`;
        case 'set': return `Membuangnya memecah sebuah set: untuk ${N} kamu jadi ${D}.`;
        case 'pair': return `Pasanganmu hilang: untuk ${N} kamu jadi ${D}.`;
        case 'pp2': return `Itu memecah pasangan: untuk ${N} kamu jadi ${D}.`;
        case 'ta': return `Calon set hilang: untuk ${N} kamu jadi ${D}.`;
        case 'pung': return `Memecah pung membuatmu ${D} untuk ${N}.`;
        case 'pp': return `Calon pung hilang: untuk ${N} kamu jadi ${D}.`;
        case 'qdp': return `Membuang satu menghilangkan pasangan: untuk ${N} kamu jadi ${D}.`;
        case 'qd4': return `Memecahnya menghilangkan pasangan: untuk ${N} kamu jadi ${D}.`;
        case 'kind': return `Jenis itu akan hilang: untuk ${N} kamu jadi ${D}.`;
        case 'kset': return `Itu memecah kelompok ${KIND[kind]}-mu: untuk ${N} kamu jadi ${D}.`;
      }
      return `Membuangnya membuatmu ${D} untuk ${N}.`; },
    'w.tie0': (J, f, d, p, ap, A) => `Membuang ${t(J)} membuatmu tetap ${st(d)} untuk ${F(f)}, tapi hanya ${ub(p)} yang memajukannya (${ap} dengan ${or(A)}).`,
    'w.tie1': (d, p, f, ap, A) => `Jaraknya sama (${st(d)}), tapi hanya ${ub(p)} yang mendekatkan ${F(f)} (${ap} kalau membuang ${or(A)}).`,
    'w.qdr': (J, w, n, m, A) => `Membuang ${t(J)} menyisakan tunggu tunggal di ${ts(w)} dan hanya tersisa ${n} (${m} kalau membuang ${or(A)}).`,
    'w.qd0': (J, d, n, m, A) => `Membuang ${t(J)} membuatmu tetap ${st(d)}, tapi hanya ${ub(n)} yang membentuk pasangan (${m} dengan ${or(A)}).`,
    'w.qd1': (J, d, n) => `${t(J)} yang sendirian bisa berpasangan dengan salah satu dari 3 ubin. Kalau dibuang kamu tetap ${st(d)}, tapi sisanya ${n}.`,
    'w.qd2': (J, n, d) => `Membuang ${t(J)} menghilangkan 3 ubin pasangannya: sisa ${n}, dan kamu masih ${st(d)}.`,
    'w.own': (raw, f, d) => `Membuangnya membentuk tangan siap, tapi keempat ${ts(raw)} ada di tanganmu sendiri — tidak bisa menang. ${F(f)}: ${st(d)}.`,
    'w.cheap': (ws, rx, tx, f, d) => `Membuangnya membuatmu siap, tapi ${ts(ws)} dari buangan hanya bernilai ${rx} (${tx} kalau ambil sendiri). Untuk ${F(f)} kamu jadi ${st(d)}.`,
    'w.alt': (r, ar, A, f, d) => `Membuangnya juga membuatmu siap, tapi hanya ${ub(r)} yang menang dari buangan dengan 8+ (${ar} dengan ${or(A)}). Untuk ${F(f)}: ${st(d)}.`,
    'w.qdfast': c => `Kalau main empat set dan satu pasang, ubin ini yang dibuang — tapi ${K.lc(c)}`,
    'w.fast1': (s, c) => `Ini buangan tercepat (${st(s)}), tapi ${K.lc(c)}`,
    'w.fast2': (n, c) => `Membuangnya menyisakan ubin berguna terbanyak (${n}), tapi ${K.lc(c)}`,
    'w.keep1': (s, c) => `Membuangnya tetap membuatmu ${st(s)}, tapi ${K.lc(c)}`,
    'w.keep2': (s, f, d) => `Tanganmu tetap ${st(s)}, tapi untuk ${F(f)} kamu jadi ${st(d)}.`,
    'w.chowMid': (J, g, f, d) => `${t(J)} adalah tengah chow ${tl(g)}; tanpanya chow terbelah dan untuk ${F(f)} kamu jadi ${st(d)}.`,
    'w.chowEnd': (J, g, r, f, d) => `Buang ${t(J)} dan chow ${tl(g)} menyusut jadi ${tl(r)}, jadi untuk ${F(f)} kamu ${st(d)}.`,
    'w.reqMid': (J, g, f, d) => `${t(J)} adalah tengah ${tl(g)}, chow untuk ${F(f)}; tanpanya chow terbelah dua dan kamu jadi ${st(d)}.`,
    'w.reqEnd': (J, g, r, f, d) => `Buang ${t(J)} dan chow ${tl(g)}-mu menyusut jadi ${tl(r)}, jadi untuk ${F(f)} kamu ${st(d)}.`,
    'w.reqEnd2': (J, g, r, f, d) => `Tanpa ${t(J)}, chow ${tl(g)}-mu menyusut jadi ${tl(r)}, dan untuk ${F(f)} kamu jadi ${st(d)}.`,
    'w.def': (J, c) => `${t(J)}: ${c}`,
    'u.qd3': x => `${t(x)} yang ketiga berlebih`,
    'u.qd1': x => `${t(x)} yang sendirian tidak membentuk pasangan`,
    'u.pph1': x => `${t(x)} yang sendirian tidak membentuk pung`,
    'u.wmq': (x, k, g, p) => `${t(x)} berlebih: satu ${p ? 'pasangan' : 'set'} ${tl(g)} sudah cukup untuk ${KIND[k]}`,
    'u.used': (x, n, f) => `satu dari ${n} ${t(x)}-mu berlebih untuk ${F(f)}`,
    'u.chows': x => `${t(x)} tidak masuk ke chow atau set mana pun`,
    'u.suits': (x, f) => `${t(x)} cocok untuk ${F(f)} tapi tidak tersambung ke set mana pun`,
    'u.none': (x, f) => `${t(x)} tidak berguna untuk ${F(f)}`,
    'u.pph2': A => `${and(A)} yang sendirian tidak membentuk pung`,
    'u.pphRy': A => `pecah tunggu terbuka ${tl(A)} dan simpan pasangannya: keduanya tidak membentuk pung`,
    'u.qd2': (A, t3) => t3 ? `${and(A)} yang ketiga sama-sama berlebih` : `${and(A)} yang sendirian tidak membentuk pasangan`,
    'f.tie': (T, d, f, p, a0, tp) => `Membuang ${t(T)} juga membuatmu tetap ${st(d)} untuk ${F(f)}, tapi hanya ${ub(tp)} yang memajukannya (${p} tanpa ${t(a0)}). `,
    'f.altA': (T, all, rx, tx) => `Membuang ${t(T)} membentuk tangan siap empat set dan satu pasang (${all} ubin tunggu), tapi nilainya hanya ${rx} dari buangan (${tx} kalau ambil sendiri). `,
    'f.quad': T => `Empat ${t(T)}-mu dihitung dua pasangan, jadi tidak perlu membuang yang keempat. `,
    'f.qdS': (T, raw, n2, a0, w, all) => `Membuang ${t(T)} menyisakan tunggu tunggal di ${ts(raw)} dengan sisa ${n2}; membuang ${t(a0)} menyisakan ${ts(w)} dengan ${all}. `,
    'f.qdPr': pr => pr ? 'Kalau main empat set dan satu pasang, kamu akan memecah pasangan. Tapi ' : 'Kalau main empat set dan satu pasang, kamu akan membuang ubin lain. Tapi ',
    'f.qdG': (G, v) => `Kalau main empat set dan satu pasang, ${t(G)} yang dibuang. Tapi `,
    'f.own': G => `Membuang ${t(G)} tampak siap, tapi semua tunggunya ada di tanganmu sendiri. `,
    'f.cheap': (G, ws, rx, tx, v) => `Dengan ${t(G)} kamu siap, tapi ${ts(ws)} dari buangan hanya bernilai ${rx} (${tx} kalau ambil sendiri). `,
    'f.alt': (G, r) => `Dengan ${t(G)} kamu juga siap, tapi hanya ${ub(r)} yang menang dari buangan dengan 8+. `,
    'f.faster': (G, s) => `Dengan ${t(G)} kamu lebih cepat (${st(s)}), tapi `,
    'f.more': (G, n, m) => `Dengan ${t(G)} ubin berguna lebih banyak (${n} lawan ${m}), tapi `,
    'e.qd2': r => `Buang yang mana pun, kamu siap dan menunggu ubin yang kamu simpan (sisa ${r}).`,
    'e.bad': (w, g, f) => `Tunggu: ${ts(w)}; hanya ${ts(g)} yang menang dengan ${F(f)} untuk 8+.`,
    'e.r': (v, f, w, r, mx) => [`Kamu siap untuk ${F(f)}: ${ts(w)}, dengan ${ub(r)} yang menang dari buangan untuk 8+.`, `Siap untuk ${F(f)} di ${ts(w)} — sampai ${mx} poin.`, `Menunggu ${ts(w)} — menang dengan ${F(f)}.`][v],
    'e.ish': (v, f, d) => `Untuk ${F(f)} kamu ${st(d)} (${d}-shanten).`,
    'e.plusR': (w, mx) => `Dan kamu sudah siap di ${ts(w)}, sampai ${mx} dari buangan.`,
    'e.plusR0': (w, rx, tx) => `Bentuk tangannya siap, tapi ${ts(w)} hanya bernilai ${rx} dari buangan (${tx} kalau ambil sendiri).`,
    'b.wmq': 'Satu set atau pasangan untuk tiap jenis. Cari jenis yang ubinnya lebih banyak dari yang dibutuhkan.',
    'b.qd': 'Cari ubin yang sendirian, atau yang ketiga dari tiga — dan simpan tunggu yang sisa ubinnya lebih banyak.',
    'b.pph': 'Simpan pasangan dan pung; cari ubin yang tak akan pernah jadi pung.',
    'b.blkX': f => `Tetapkan chow untuk ${F(f)}, lalu cari ubin ganda yang tidak kamu perlukan.`,
    'b.blk': f => `Tetapkan chow untuk ${F(f)}, lalu cari ubin yang tidak masuk ke mana pun.`,
    'b.extra': f => `Bagi tangan untuk ${F(f)} dan cari ubin yang berlebih.`,
    'b.loose': f => `Ada ubin yang cocok untuk ${F(f)} tapi tidak tersambung ke apa pun — cari satu.`,
    'b.unfit': f => `Cari ubin yang tidak cocok untuk ${F(f)}.`,
    'y.first': (f, p) => `Kejar ${F(f)} (${p} poin). Buang ubin yang tidak kamu perlukan.`,
    'y.hys': f => `Condong ke satu jenis untuk ${F(f)} — apa yang dibuang?`, 'y.qys': () => 'Mengumpulkan satu jenis — ubin mana yang dibuang?', 'y.pph': () => 'Empat pung — ubin mana yang tidak perlu?',
    'y.wmq': () => 'Menjaga kelima jenis — ubin mana yang dibuang?', 'y.qd': () => 'Tujuh pasangan — ubin mana yang dibuang?', 'y.dyw': () => 'Hanya 6 sampai 9 — ubin mana yang dibuang?',
    'y.chows': f => `Chow mana yang membentuk ${F(f)}? Buang satu ubin.`,
    'y.s1': f => `Tangan ini juga bisa mengejar ${F(f)}. Ubin mana yang dibuang?`, 'y.s2': f => `Buangan mana yang paling mendekatkan ${F(f)}?`, 'y.s3': f => `Bagi tangan ke bentuk ${F(f)}. Ubin mana yang berlebih?`, 'y.s4': f => `Ubin mana yang tidak diperlukan ${F(f)}?`,
    'z.s0': 'Ubin mana yang paling tidak kamu perlukan? Buang.', 'z.s1': 'Buang ubin yang paling cepat memajukan tanganmu.', 'z.s2': 'Apa yang dibuang dari tangan ini?', 'z.s3': 'Buangan mana yang membuatmu paling dekat ke siap?', 'z.s4': 'Apa yang kamu buang di sini?',
    'v.a': (sd, d, k) => `${isS(sd)}; membuangnya ${brk(sd)} dan membuatmu ${st(d)} (${keep(k)}).`,
    'v.b': (sd, d) => `${isS(sd)}, jadi melepasnya ${brk(sd)}: ${st(d)}.`,
    'v.c': (sd, d) => `Membuang ${t(sd.J)} ${brk(sd)} dan menjauhkanmu dari siap (${st(d)}).`,
    'v.lone': (J, d, k) => `${t(J)} tampak sendirian, tapi membuangnya membuatmu ${st(d)} (${keep(k)}).`,
    'v.s0': (J, k, n, u) => `Dengan ${t(J)} kamu tetap ${st(k.d)}, tapi hanya dengan ${uk(n, k.r)} (${u} dengan ${or(k.A)}).`,
    'v.s1': (sd, J, k, n, df) => `${sd ? isS(sd) + '. ' : `${t(J)}: `}Membuangnya membuatmu tetap ${st(k.d)}, tapi ${or(k.A)} menyisakan ${df} lebih banyak.`,
    'm.same': (J, n, u, r) => `${t(J)} hampir sama, tapi menyisakan ${uk(n, r)} lawan ${u}.`,
    'm.worse': (J, d) => `Membuang ${t(J)} membuatmu ${st(d)}.`,
    'h.vw': (i, Kp, C, kn, f2) => { const KN = { d: 'naga', r: 'angin ronde', s: 'angin kursimu' }[kn];
      return [`${t(Kp)} dan ${t(C)} sama-sama ubin kehormatan tunggal, tapi ${t(Kp)} adalah ${KN}: sebagai pung nilainya ${F(f2)} (2). ${t(C)} angin tamu, sebagai pung hanya 1, jadi dibuang lebih dulu.`,
        `Ubin bergunanya sama, nilainya beda: ${KN} ${t(Kp)} memberi ${F(f2)} (2) sebagai pung, angin tamu ${t(C)} hanya 1. Simpan ${t(Kp)}.`][i]; },
    'h.vwWhy': (Kp, kn, f2) => `${t(Kp)} sama-sama sendirian, tapi ia ${{ d: 'naga', r: 'angin ronde', s: 'angin kursimu' }[kn]}: pung-nya menambah ${F(f2)} (2), jadi simpan.`,
    'h.e1two': (A, v) => [`${and(A)} sama-sama ubin kehormatan tunggal — yang mana pun boleh dibuang.`, `Dua ubin kehormatan tunggal: ${and(A)} masing-masing butuh dua lagi, jadi yang mana pun boleh dibuang.`][v],
    'h.e1one': (T, v) => [`${t(T)} adalah ubin kehormatan tunggal: butuh dua yang sama lagi untuk jadi set.`, `Ubin kehormatan tidak bisa jadi chow, jadi ${t(T)} yang sendirian adalah ubin paling tak berguna.`, `${t(T)} tidak tersambung ke apa pun. Lepaskan saja daripada menunggu kembarannya.`, `Ubin angka punya tetangga; ubin kehormatan ${t(T)} hanya berpasangan dengan dirinya sendiri.`][v],
    'h.e2mid': (J, pen, a0) => `Bahkan ubin tepi ${t(J)} berguna kalau membentuk tunggu tepi ${tl(pen)}; ia lebih bermanfaat daripada ${t(a0)} yang sendirian, jadi kali ini ubin tengah yang dibuang.`,
    'm.e2': (J, n, a0, u, r) => `Membuang ${t(J)} menyisakan ${uk(n, r)} (${u} dengan ${t(a0)}).`,
    'h.e2pen': (a0, pen, need, J, nn, rs, v) => [`${t(a0)} adalah ujung tunggu tepi yang hanya menerima satu jenis; ${t(J)} yang sendirian masih masuk ke ${nn} chow (${rs.join(', ')}), jadi ubin tepi dibuang lebih dulu.`, `Tunggu tepi itu sempit meski tersambung: buang ${t(a0)} dan simpan ${t(J)}, yang masuk ke ${nn} chow.`][v],
    'h.e2lone': (a0, J, an, edge, tn, rs, nn, v) => [`${t(a0)} dan ${t(J)} sama-sama sendirian, tapi ${an} hanya masuk ke ${edge}, sedangkan ${tn} masuk ke ${rs.join(', ')}.`, `Ubin tepi ${t(a0)} hanya bisa jadi ${edge}; ${t(J)} bisa jadi ${rs.join(', ')}.`, `Di antara dua ubin sendirian, yang di tepi dibuang dulu: ${t(a0)} hanya masuk ke ${edge}, ${t(J)} masuk ke ${rs.join(', ')}.`][v],
    'h.e3': (b, r, J, v) => [`Kamu memecah ${gN(b)} dan menyimpan ${gN(r)}. Membuang ${t(J)} akan memecah tunggu terbuka itu.`, `${cap(gN(b))} hanya menerima satu jenis; membuang ${t(J)} akan memecah ${gN(r)}, yang menerima dua.`, `Tunggu terbuka ${tl(r.ts)} menerima dua jenis, jadi ${t(J)} disimpan dan ${gN(b)} yang dibuang.`][v],
    'm.e3a': (a0, u, J, n, r) => `Membuang ${t(a0)} menyisakan ${uk(u, r)}; membuang ${t(J)}, ${n}.`,
    'm.e3b': (a0, u, s0, n0, J, n, r) => `Membuang ${t(a0)} menyisakan ${uk(u, r)}; terbaik berikutnya, ${t(s0)}, menyisakan ${n0}, dan ${t(J)} (yang memecah tunggu terbuka) ${n}.`,
    'h.e4r': (a0, sd, v) => [`Tidak ada ubin sendirian, tapi kalau dihitung satu per satu, membuang ${t(a0)} membuatmu siap.`, `${sd ? isS(sd) : `${t(a0)} ada di dalam sebuah bentuk`}, tapi membuangnya tetap membuatmu siap.`][v],
    'h.e4o': (a0, d, f, sd, v) => [`Di sini tidak ada ubin sendirian, jadi hitung shanten: membuang ${t(a0)} membuatmu tetap ${st(d)}.`, `${sd ? isS(sd) : `${t(a0)} ada di dalam sebuah bentuk`}, tapi membuangnya tetap membuatmu ${st(d)}; buangan lain membuatmu mundur.`, `Hitung satu per satu: hanya ${t(a0)} yang membuatmu tetap ${st(d)}.`][v],
    'h.e4n': (a0, d, f, sd, v) => [`Di sini tidak ada ubin sendirian, jadi hitung shanten: membuang ${t(a0)} membuatmu tetap ${st(d)}.`, `${sd ? isS(sd) : `${t(a0)} ada di dalam sebuah bentuk`}, tapi membuangnya tetap membuatmu ${st(d)}.`, `Hitung satu per satu: dengan ${t(a0)} kamu tetap ${st(d)} dan ubin bergunanya paling banyak.`][v],
    'h.e5s': (sd, J, lost, more, a0, v) => { const Ls = ts(lost) + (more ? ' dan lainnya' : '');
      return [`${isS(sd)}, jadi kalau ${t(J)} dibuang, ${Ls} tidak berguna lagi. Membuang ${t(a0)} menjaga tangan lebih lebar.`, `Lihat bentuknya: ${isS(sd)}, menunggu ${Ls}. Simpan itu dan buang ${t(a0)}.`][v]; },
    'h.e5n': (a0, J, r, d, lost, more, nk, nkB, sd, v) => { const Ls = ts(lost) + (more ? ' dan lainnya' : '');
      return [`Dengan ${t(a0)} maupun ${t(J)} kamu tetap ${st(d)}, tapi tanpa ${t(J)}, ${Ls} tidak berguna lagi.`, `Jaraknya sama, jadi bandingkan ubin berguna: membuang ${t(a0)} menyisakan ${nk} jenis yang berguna, membuang ${t(J)} hanya ${nkB}.`, `${sd ? isS(sd) + ', dan itulah ubin' : `${t(J)} adalah ubin`} yang membuat ${Ls} berguna. Shanten sama, tapi membuang ${t(a0)} menjaga tangan lebih lebar.`][v]; },
    'm.e5': (a0, u, J, n, v) => [`Ubin berguna: ${u} kalau ${t(a0)} dibuang, ${n} kalau ${t(J)} dibuang.`, `${u} ubin berguna lawan ${n} — ${u - n} lebih banyak.`][v],
    'n.low': (w, low) => `Tunggu: ${ts(w)}. Tapi ${ts(low)} dari buangan di bawah 8 — tunggu ambil sendiri atau bentuk yang lebih baik.`,
    'n.wait': (w, u) => `Kamu siap, menunggu ${ts(w)}: ${ub(u)}.`,
    'n.i': (A, d, f, u, v) => [`Membuang ${or(A)} membuatmu tetap ${st(d)}, dengan ${uk(u, false)}.`, `Setelah membuang ${or(A)}, ${ub(u)} berguna.`, `Buang ${or(A)}: kamu ${st(d)}, dan ${ub(u)} memajukan tanganmu.`][v],
    'n.e4': (a0, u, v) => [`Setelah membuang ${t(a0)}, ${ub(u)} berguna.`, `Buang ${t(a0)} dan ${ub(u)} memajukan tanganmu.`][v],
    'n.short': d => `Kamu ${st(d)}.`,
    'p1.title': 'Mengejar Half Flush', 'p1.point': 'Satu jenis plus ubin kehormatan: 6 poin',
    'p1.i0': 'Half Flush hanya memakai satu jenis plus ubin kehormatan. Nilainya 6 poin: tambahkan Dragon Pung (2), Concealed Hand (2, dari buangan), atau Fully Concealed Hand (4, ambil sendiri) untuk mencapai 8.',
    'p1.i1': 'Jenis lain tidak berguna. Pilih jenis yang paling banyak kamu pegang dan buang jenis lain lebih dulu.',
    'p2.title': 'Mengejar Full Flush', 'p2.point': 'Satu jenis saja: 24 poin',
    'p2.i0': 'Full Flush hanya memakai satu jenis — tanpa ubin kehormatan — dan bernilai besar, 24 poin.', 'p2.i1': 'Buang jenis lain dan ubin kehormatan, lalu kumpulkan satu jenis.',
    'p3.title': 'Mengejar All Pungs', 'p3.point': 'Empat pung: 6 poin',
    'p3.i0': 'All Pungs: empat pung dan satu pasangan, tanpa chow. 6 poin — kejar ini saat pasanganmu banyak.', 'p3.i1': 'Simpan pasangan dan buang ubin yang sendirian.',
    'p4.title': 'Mengejar All Types', 'p4.point': 'Karakter, Bulatan, Bambu, angin, dan naga: 6 poin',
    'p4.i0': 'All Types memakai kelima jenis: Karakter, Bulatan, Bambu, angin, dan naga — satu set atau pasangan di tiap jenis. Nilainya 6, jadi kamu butuh 2 lagi (Dragon Pung, Concealed Hand…).',
    'p4.i1': 'Kalau sebuah jenis hanya punya satu ubin, simpan. Buang dari jenis yang ubinnya lebih dari yang dibutuhkan.',
    'p5.title': 'Mengejar Mixed Triple Chow', 'p5.point': 'Chow yang sama di ketiga jenis: 8 poin',
    'p5.i0': 'Mixed Triple Chow: chow yang sama di ketiga jenis, misalnya [1m 2m 3m 1p 2p 3p 1s 2s 3s]. Itu saja sudah 8 poin!', 'p5.i1': 'Lihat angka mana yang paling dekat, lalu buang yang tidak cocok.',
    'p6.title': 'Mengejar Mixed Straight', 'p6.point': '123, 456, 789 di tiga jenis berbeda: 8 poin',
    'p6.i0': 'Mixed Straight: 123, 456, dan 789, satu di tiap jenis. 8 poin!', 'p6.i1': 'Tentukan jenis mana mendapat urutan mana, lalu buang ubin yang tidak akan dipakai.',
    'p7.title': 'Mengejar Pure Straight', 'p7.point': '123, 456, 789 di satu jenis: 16 poin',
    'p7.i0': 'Pure Straight: 123, 456, dan 789, semuanya di satu jenis. Besar, 16 poin.', 'p7.i1': 'Kumpulkan masing-masing satu dari 1 sampai 9 di jenis itu. Untuk ubin ganda, cek dulu apakah set terakhir atau pasangan membutuhkannya sebelum membuang satu.',
    'p8.title': 'Mengejar Seven Pairs', 'p8.point': 'Tujuh pasangan: 24 poin',
    'p8.i0': 'Seven Pairs: tujuh pasangan, bernilai 24! Tidak perlu set, jadi kejar ini saat pasanganmu banyak.', 'p8.i1': 'Dalam aturan resmi Tiongkok, empat ubin sama dihitung dua pasangan (berbeda dari riichi). Ubin yang sendirian berlebih, begitu juga yang ketiga dari tiga.',
    'p9.title': 'Mengejar Mixed Shifted Chows', 'p9.point': 'Chow di tiga jenis, masing-masing naik satu: 6 poin',
    'p9.i0': 'Mixed Shifted Chows: satu chow di tiap jenis, masing-masing naik satu langkah, misalnya [2m 3m 4m 3p 4p 5p 4s 5s 6s]. Nilainya 6 — tambahkan Concealed Hand (2) atau All Chows (2) untuk mencapai 8.',
    'p9.i1': 'Berbeda dari Mixed Triple Chow, angkanya naik bertahap. Cari tiga chow terdekat dan buang yang tidak cocok.',
    'p10.title': 'Mengejar Pure Shifted Chows', 'p10.point': 'Tiga chow bergeser di satu jenis: 16 poin',
    'p10.i0': 'Pure Shifted Chows: tiga chow di satu jenis, masing-masing naik satu (atau dua) langkah, misalnya [1m 2m 3m 2m 3m 4m 3m 4m 5m]. Besar, 16 poin!',
    'p10.i1': 'Ubin ganda sering milik chow yang saling tumpang tindih. Simpan, dan buang yang tidak cocok.',
    'p11.title': 'Mengejar Upper Four', 'p11.point': 'Hanya 6 sampai 9: 12 poin',
    'p11.i0': 'Upper Four hanya memakai ubin angka 6, 7, 8, dan 9 — tanpa ubin kehormatan, tanpa yang 5 ke bawah. Nilainya 12.', 'p11.i1': 'Jenis apa pun boleh. Buang ubin 5 ke bawah dan ubin kehormatan.',
    'e1.title': 'Ubin kehormatan tunggal dulu', 'e1.point': 'Ubin kehormatan tunggal sulit dipakai', 'e1.bad': 'Cari ubin kehormatan yang hanya kamu pegang satu.', 'e1.say': 'Ada ubin kehormatan tunggal? Buang ubin yang paling tak berguna.',
    'e1.i0': 'Sebelum menentukan fan, majukan saja tanganmu. Ubin kehormatan tidak bisa jadi chow, jadi ubin kehormatan tunggal adalah ubin paling tak berguna.',
    'e1.i1': 'Kurang satu ubin menuju siap disebut "1-shanten", kurang dua "2-shanten". Di sini kita menghitung untuk empat set dan satu pasangan.',
    'e2.title': 'Tepi sebelum tengah', 'e2.point': '1 atau 9 hanya masuk satu chow', 'e2.bad': 'Bandingkan ubin angka yang sendirian dan cari 1 atau 9.', 'e2.say': 'Dua ubin angka sendirian. Mana yang dibuang dulu?',
    'e2.i0': '1 atau 9 hanya masuk satu chow (123 atau 789). Kalau ada dua ubin sendirian, lepaskan yang di tepi sebelum yang di tengah.',
    'e3.title': 'Simpan tunggu terbuka', 'e3.point': 'Tunggu terbuka menerima 8 ubin, tunggu tertutup 4', 'e3.bad': 'Cari bentuk tertutup atau tepi dan pecah yang menerima lebih sedikit ubin.', 'e3.say': 'Tunggu terbuka atau tertutup — mana yang kamu pecah?',
    'e3.i0': '[4p 5p] — tunggu terbuka — jadi chow dengan 3p atau 6p mana pun: 8 ubin. [4p 6p] atau [1p 2p] hanya menerima satu jenis: 4 ubin. Simpan bentuk yang lebih lebar.',
    'e4.title': 'Paling dekat ke siap', 'e4.point': 'Hitung shanten', 'e4.bad': 'Untuk tiap ubin, hitung shanten setelah membuangnya.', 'e4.say': 'Tidak ada ubin sendirian di sini. Hitung shanten dan buang satu.',
    'e4.i0': 'Kalau tidak ada ubin yang sendirian, setiap ubin ada di dalam suatu bentuk. Hitung shanten (berapa ubin lagi menuju siap) setelah tiap buangan, dan pilih yang membuatnya paling rendah.',
    'e5.title': 'Seri? Hitung ubin berguna', 'e5.point': 'Bandingkan berapa ubin yang membantu', 'e5.bad': 'Bandingkan berapa jenis dan berapa ubin yang memajukanmu setelah tiap buangan.', 'e5.say': 'Setiap buangan menyisakan jarak yang sama. Mana yang menyisakan ubin berguna terbanyak?',
    'e5.i0': 'Kalau setiap buangan menyisakan shanten yang sama, bandingkan berapa ubin berguna yang akan memajukanmu.',
  };
  return L;
};
