// Türkçe: terimler i18n/tr.js ile aynı (chow・pung・kong, çift, Karakter・Daire・Bambu, onur taşı, hazır, bekleyiş, atılan taşla・kendi çekişi, puan, taş). «Sen» diye hitap, samimi ton.
// Taş adlarına (5m) ve fan adlarına ek getirmemek için «[5m] taşını», «Half Flush için» gibi kalıplar kullanılır.
module.exports = K => {
  const { F, t, tl, ts, list, cap } = K;
  const NW = ['', 'bir', 'iki', 'üç', 'dört'];
  const st = d => d <= 0 ? 'hazır' : `hazır olmaya ${NW[d]} taş`;               // parantez / iki nokta sonrası
  const kal = d => d <= 0 ? 'hazır olursun' : `hazır olmaya ${NW[d]} taş kalır`;  // «… için …»
  const kalir = d => d <= 0 ? 'hazırsın' : `hazır olmaya ${NW[d]} taş kalıyor`;
  const or = xs => list(xs.map(t), ' ya da '), and = xs => list(xs.map(t), ' ve ');
  const tT = x => `${t(x)} taşı`, orT = xs => or(xs) + ' taşı';
  const lc = s => /^(Karakter|Daire|Bambu)\b/.test(s) ? s : K.lc(s);   // (renk adları büyük harfle kalır)
  const KIND = ['Karakter', 'Daire', 'Bambu', 'rüzgâr', 'ejderha'];
  const gN = g => tl(g.ts) + ' ' + ({ pung: 'pung', chow: 'chow', pair: 'çifti', pp: 'çifti', ta: g.ry ? 'açık bekleyişi' : 'kenar bekleyişi', ka: 'kapalı bekleyişi' })[g.g];
  const gIn = g => tl(g.ts) + ' ' + ({ pung: "pungunda", chow: "chowunda", pair: 'çiftinde', pp: 'çiftinde', ta: g.ry ? 'açık bekleyişinde' : 'kenar bekleyişinde', ka: 'kapalı bekleyişinde' })[g.g];
  const gAcc = g => tl(g.ts) + ' ' + ({ pung: "pungunu", chow: "chowunu", pair: 'çiftini', pp: 'çiftini', ta: g.ry ? 'açık bekleyişini' : 'kenar bekleyişini', ka: 'kapalı bekleyişini' })[g.g];
  const rest = r => r && r.length ? ` (${tl(r)} gelirse tamamlanır)` : '';
  const isS = sd => ({ pung: () => `${tT(sd.J)} bir pungun parçası`, pair: () => `${tT(sd.J)} bir çiftin parçası`, mid: () => `${tT(sd.J)} ${tl(sd.ts)} chowunun ortası`, end: () => `${tT(sd.J)} ${tl(sd.ts)} chowunun bir ucu`,
    ry: () => `${tT(sd.J)} ${tl(sd.ts)} açık bekleyişinde`, pe: () => `${tT(sd.J)} ${tl(sd.ts)} kenar bekleyişinde`, ka: () => `${tT(sd.J)} ${tl(sd.ts)} kapalı bekleyişinde` })[sd.k]();
  const brk = sd => ({ pung: () => "pungu bozar", pair: () => 'çifti bozar', mid: () => "chowu ikiye böler", end: () => `geriye sadece ${tl(sd.rest || [])} bırakır`, ry: () => 'açık bekleyişi bozar', pe: () => 'kenar bekleyişini kaybettirir', ka: () => 'kapalı bekleyişi kaybettirir' })[sd.k]();
  const uk = (n, r) => r ? `${n} kazandıran taş` : `${n} işe yarar taş`;
  const keep = k => k.r ? `${orT(k.A)} atılırsa hazırsın` : `${orT(k.A)} atılırsa ${kalir(k.d)}`;
  const OP = ['Doğru!', 'Aynen öyle!', 'Tam isabet!', 'Harika!', 'İyi seçim!', 'Güzel oynadın!'];
  const W = ['Doğu', 'Güney', 'Batı', 'Kuzey'];
  const L = {
    cat: (...a) => a.filter(Boolean).join(' '),
    seat: (seat, round) => `${W[round]} turu, sen ${W[seat]}${seat === 0 ? ' (dağıtan)' : ''} oyuncususun.`,
    op: k => OP[k],
    open: k => ['f.qdPr', 'f.qdG', 'f.faster', 'f.more'].includes(k),
    planGood: (op, pl, fast, open, use, ends) => `${op} ${pl}${fast}${open ? use : cap(use)}. ${ends.join(' ')}`,
    pl: (f, reqs) => `${F(f)} için ${reqs.map(tl).join(' ')} dizilerini kur. `,
    'u.join': xs => xs.join('; '),
    'r.qd4': J => `Dört ${t(J)} taşın burada iki çift sayılır.`,
    'r.qdp': (J, q) => [`${t(J)} bir çift: yedi çiftinden biri.`, `${t(J)} zaten tamamlanmış bir çift.`, `İki ${t(J)} taşın şimdiden yedi çiftten birini oluşturuyor.`][q],
    'r.pung': J => `${t(J)} zaten tamamlanmış bir pung.`,
    'r.pp': J => `Bir ${t(J)} daha gelirse bu çift pung olur.`,
    'r.kind': (J, k) => `${tT(J)} elindeki tek ${KIND[k]} taşı.`,
    'r.kpair': (J, k, g, r) => `${tT(J)} ${KIND[k]} çiftin ${tl(g)} içinde${rest(r)}.`,
    'r.kset': (J, k, g, r) => `${tT(J)} ${KIND[k]} setin ${tl(g)} içinde${rest(r)}.`,
    'r.req': (J, f, g, r) => `${tT(J)} ${F(f)} dizilerinden ${tl(g)} içinde${rest(r)}.`,
    'r.grp': (J, g) => `${tT(J)} ${gIn(g)}.`,
    'r.hon': (J, f) => `${tT(J)} bir onur taşı; ${F(f)} bunu kullanabilir.`,
    'r.suit': (J, s) => `${tT(J)} topladığın ${KIND[s]} renginden.`,
    'r.dyw': J => `${tT(J)} 6–9 arası bir taş.`,
    c: (k, d, f, kind) => { const N = F(f);
      switch (k) {
        case 'req': return `Atarsan dizilerden biri bozulur: ${N} için ${kal(d)}.`;
        case 'set': return `Atarsan bir set bozulur: ${N} için ${kal(d)}.`;
        case 'pair': return `Çiftini kaybedersin: ${N} için ${kal(d)}.`;
        case 'pp2': return `Bir çift bozulur: ${N} için ${kal(d)}.`;
        case 'ta': return `Neredeyse hazır bir seti kaybedersin: ${N} için ${kal(d)}.`;
        case 'pung': return `Pungu bozarsan ${N} için ${kal(d)}.`;
        case 'pp': return `Olası bir pungu kaybedersin: ${N} için ${kal(d)}.`;
        case 'qdp': return `Birini atmak bir çifti götürür: ${N} için ${kal(d)}.`;
        case 'qd4': return `Onları bozmak bir çifti götürür: ${N} için ${kal(d)}.`;
        case 'kind': return `O tür elden gider: ${N} için ${kal(d)}.`;
        case 'kset': return `${cap(KIND[kind])} grubun bozulur: ${N} için ${kal(d)}.`;
      }
      return `Atarsan ${N} için ${kal(d)}.`; },
    'w.tie0': (J, f, d, p, ap, A) => `${tT(J)} atılsa da ${F(f)} için ${kal(d)}, ama onu ilerleten sadece ${p} taş var (${orT(A)} atılırsa ${ap}).`,
    'w.tie1': (d, p, f, ap, A) => `Mesafe aynı (${st(d)}), ama ${F(f)} hedefine yaklaştıran sadece ${p} taş var (${orT(A)} atılırsa ${ap}).`,
    'w.qdr': (J, w, n, m, A) => `${tT(J)} atılırsa ${ts(w)} üzerinde tek bekleyiş kalır ve sadece ${n} taş kalmıştır (${orT(A)} atılırsa ${m}).`,
    'w.qd0': (J, d, n, m, A) => `${tT(J)} atılsa da ${kalir(d)}, ama çift yapan sadece ${n} taş var (${orT(A)} atılırsa ${m}).`,
    'w.qd1': (J, d, n) => `Tek ${tT(J)} kalan 3 taştan herhangi biriyle çift olur. Atılırsa yine ${st(d)} ama elinde ${n} taş kalır.`,
    'w.qd2': (J, n, d) => `${tT(J)} atılırsa onunla çift yapacak 3 taş gider: ${n} taş kalır, durum yine ${st(d)}.`,
    'w.own': (raw, f, d) => `Atarsan el hazır görünür, ama dört ${ts(raw)} taşının hepsi kendi elinde: kazanamazsın. ${F(f)}: ${st(d)}.`,
    'w.cheap': (ws, rx, tx, f, d) => `Atarsan hazır olursun, ama ${ts(ws)} atılan taşla sadece ${rx} puan getirir (kendi çekişinle ${tx}). ${F(f)} için ${kal(d)}.`,
    'w.alt': (r, ar, A, f, d) => `Atarsan yine hazırsın, ama atılan taşla 8+ kazandıran sadece ${r} taş var (${orT(A)} atılırsa ${ar}). ${F(f)} için: ${st(d)}.`,
    'w.qdfast': c => `Dört set ve bir çift için oynasan atılacak taş buydu, ama ${lc(c)}`,
    'w.fast1': (s, c) => `Hızlı atış bu (${st(s)}), ama ${lc(c)}`,
    'w.fast2': (n, c) => `Bunu atmak en çok işe yarar taşı bırakır (${n}), ama ${lc(c)}`,
    'w.keep1': (s, c) => `Atsan da ${kalir(s)}, ama ${lc(c)}`,
    'w.keep2': (s, f, d) => `Elin geneli yine ${st(s)}, ama ${F(f)} için ${kal(d)}.`,
    'w.chowMid': (J, g, f, d) => `${tT(J)} ${tl(g)} chowunun ortası; o olmadan chow bölünür ve ${F(f)} için ${kal(d)}.`,
    'w.chowEnd': (J, g, r, f, d) => `${tT(J)} atılırsa ${tl(g)} chowu ${tl(r)} olarak kalır; ${F(f)} için ${kal(d)}.`,
    'w.reqMid': (J, g, f, d) => `${tT(J)}, ${F(f)} dizisi ${tl(g)} içinde ortadaki taş; o olmadan dizi ikiye bölünür ve ${kal(d)}.`,
    'w.reqEnd': (J, g, r, f, d) => `${tT(J)} atılırsa ${tl(g)} dizin ${tl(r)} olarak kalır; ${F(f)} için ${kal(d)}.`,
    'w.reqEnd2': (J, g, r, f, d) => `${tT(J)} olmadan ${tl(g)} dizin ${tl(r)} olarak kalır ve ${F(f)} için ${kal(d)}.`,
    'w.def': (J, c) => `${t(J)}: ${c}`,
    'u.qd3': x => `üçüncü ${tT(x)} fazla`,
    'u.qd1': x => `tek ${tT(x)} çift yapmaz`,
    'u.pph1': x => `tek ${tT(x)} pung yapmaz`,
    'u.wmq': (x, k, g, p) => `${tT(x)} fazla: ${KIND[k]} için tek bir ${tl(g)} ${p ? 'çifti' : 'seti'} yeter`,
    'u.used': (x, n, f) => `${n} ${t(x)} taşından biri ${F(f)} için fazla`,
    'u.chows': x => `${tT(x)} hiçbir diziye ya da sete girmiyor`,
    'u.suits': (x, f) => `${tT(x)} ${F(f)} için uygun ama hiçbir sete bağlanmıyor`,
    'u.none': (x, f) => `${tT(x)} ${F(f)} için işe yaramaz`,
    'u.pph2': A => `tek kalan ${and(A)} taşları pung yapmaz`,
    'u.pphRy': A => `${tl(A)} açık bekleyişini boz ve çiftleri tut: ikisi de pung yapmaz`,
    'u.qd2': (A, t3) => t3 ? `üçüncü ${and(A)} taşlarının ikisi de fazla` : `tek kalan ${and(A)} taşları çift yapmaz`,
    'f.tie': (T, d, f, p, a0, tp) => `${tT(T)} atılsa da ${F(f)} için ${st(d)} kalırsın, ama onu ilerleten sadece ${tp} taş var (${tT(a0)} atılırsa ${p}). `,
    'f.altA': (T, all, rx, tx) => `${tT(T)} atılırsa dört set ve bir çiftle hazır olursun (${all} bekleyiş taşı), ama atılan taşla sadece ${rx} puan getirir (kendi çekişinle ${tx}). `,
    'f.quad': T => `Dört ${t(T)} taşın iki çift sayılır, yani dördüncüsünü atmana gerek yok. `,
    'f.qdS': (T, raw, n2, a0, w, all) => `${tT(T)} atılırsa ${ts(raw)} üzerinde tek bekleyiş, ${n2} taş kalır; ${tT(a0)} atılırsa ${ts(w)} bekleyişi, ${all} taş. `,
    'f.qdPr': pr => pr ? 'Dört set ve bir çift için oynasan bir çifti bozardın. Ama ' : 'Dört set ve bir çift için oynasan başka bir taş atardın. Ama ',
    'f.qdG': (G, v) => `Dört set ve bir çift için oynasan ${tT(G)} giderdi. Ama `,
    'f.own': G => `${tT(G)} atılırsa hazır görünürsün, ama bütün bekleyişler kendi elinde. `,
    'f.cheap': (G, ws, rx, tx, v) => `${tT(G)} atılırsa hazır olurdun, ama ${ts(ws)} atılan taşla sadece ${rx} puan getirir (kendi çekişinle ${tx}). `,
    'f.alt': (G, r) => `${tT(G)} atılınca da hazırsın, ama atılan taşla 8+ kazandıran sadece ${r} taş var. `,
    'f.faster': (G, s) => `${tT(G)} atılırsa daha hızlı olurdu (${st(s)}), ama `,
    'f.more': (G, n, m) => `${tT(G)} atılırsa daha çok işe yarar taş kalır (${m} taşa karşı ${n}), ama `,
    'e.qd2': r => `Hangisini atarsan at hazırsın; tuttuğun taşı bekliyorsun (${r} taş kaldı).`,
    'e.bad': (w, g, f) => `Bekleyişler: ${ts(w)}; ${F(f)} ile 8+ kazandıran sadece ${ts(g)}.`,
    'e.r': (v, f, w, r, mx) => [`${F(f)} için hazırsın: ${ts(w)}, atılan taşla 8+ kazandıran ${r} taş var.`, `${F(f)} için ${ts(w)} bekleyişiyle hazırsın — ${mx} puana kadar.`, `${ts(w)} bekliyorsun — ${F(f)} ile bir kazanç.`][v],
    'e.ish': (v, f, d) => `${F(f)} için ${st(d)} (${d}-shanten).`,
    'e.plusR': (w, mx) => `Üstelik şimdiden ${ts(w)} ile hazırsın, atılan taşla ${mx} puana kadar.`,
    'e.plusR0': (w, rx, tx) => `El biçim olarak hazır, ama ${ts(w)} atılan taşla sadece ${rx} puan getirir (kendi çekişinle ${tx}).`,
    'b.wmq': 'Her türe bir set ya da çift. Gereğinden fazla taşı olan türü ara.',
    'b.qd': 'Tek kalan taşı ya da üçün üçüncüsünü ara; kalan taşı daha çok olan bekleyişi tut.',
    'b.pph': 'Çiftleri ve pungları tut; asla pung olmayacak taşı bul.',
    'b.blkX': f => `${F(f)} için dizileri belirle, sonra ihtiyacın olmayacak tekrar eden taşı bul.`,
    'b.blk': f => `${F(f)} için dizileri belirle, sonra hiçbir yere girmeyen taşı bul.`,
    'b.extra': f => `Eli ${F(f)} için böl ve artan taşı bul.`,
    'b.loose': f => `Bazı taşlar ${F(f)} için uygun ama hiçbir şeye bağlanmıyor — birini bul.`,
    'b.unfit': f => `${F(f)} için uymayan taşı bul.`,
    'y.first': (f, p) => `Hedef ${F(f)} (${p} puan). İhtiyacın olmayan taşı at.`,
    'y.hys': f => `${F(f)} için tek renge yöneliyorsun — ne gidiyor?`, 'y.qys': () => 'Tek renk topluyorsun — hangi taş gidiyor?', 'y.pph': () => 'Dört pung — hangi taş gereksiz?',
    'y.wmq': () => 'Beş türü de tutuyorsun — hangi taş gidiyor?', 'y.qd': () => 'Yedi çift — hangi taş gidiyor?', 'y.dyw': () => 'Sadece 6–9 — hangi taş gidiyor?',
    'y.chows': f => `${F(f)} için hangi diziler? Bir taş at.`,
    'y.s1': f => `Bu el de ${F(f)} hedefleyebilir. Hangi taş gidiyor?`, 'y.s2': f => `Hangi atış ${F(f)} hedefine en çok yaklaştırır?`, 'y.s3': f => `Eli ${F(f)} biçimine göre böl. Hangi taş artıyor?`, 'y.s4': f => `${F(f)} için hangi taş gereksiz?`,
    'z.s0': 'En az ihtiyacın olan taş hangisi? Onu at.', 'z.s1': 'Elini en hızlı ilerletecek taşı at.', 'z.s2': 'Bu elden ne gidiyor?', 'z.s3': 'Hangi atış seni hazır olmaya en yakın tutar?', 'z.s4': 'Burada ne atarsın?',
    'v.a': (sd, d, k) => `${isS(sd)}; atmak ${brk(sd)} ve ${kal(d)} (${keep(k)}).`,
    'v.b': (sd, d) => `${isS(sd)}; onu bırakmak ${brk(sd)}: ${st(d)}.`,
    'v.c': (sd, d) => `${t(sd.J)} taşını atmak ${brk(sd)} ve hazır olmayı uzaklaştırır (${st(d)}).`,
    'v.lone': (J, d, k) => `${tT(J)} yalnız görünür, ama atılırsa ${kal(d)} (${keep(k)}).`,
    'v.s0': (J, k, n, u) => `${tT(J)} atılsa da ${k.r ? 'hazırsın' : kalir(k.d)}, ama sadece ${uk(n, k.r)} kalır (${orT(k.A)} atılırsa ${u}).`,
    'v.s1': (sd, J, k, n, df) => `${sd ? isS(sd) + '. ' : `${t(J)}: `}Atsan da ${k.r ? 'hazırsın' : kalir(k.d)}, ama ${orT(k.A)} atılırsa ${df} taş daha fazla kalır.`,
    'm.same': (J, n, u, r) => `${tT(J)} da yakın, ama ${u} taşa karşı ${uk(n, r)} bırakır.`,
    'm.worse': (J, d) => `${tT(J)} atılırsa ${kal(d)}.`,
    'h.vw': (i, Kp, C, kn, f2) => { const KN = { d: 'bir ejderha', r: 'turun rüzgârı', s: 'kendi yer rüzgârın' }[kn];
      return [`${t(Kp)} ve ${t(C)} ikisi de tek onur taşı, ama ${tT(Kp)} ${KN}: pung olursa ${F(f2)} (2) getirir. ${tT(C)} misafir rüzgâr; pung olsa da sadece 1 eder, o yüzden önce o gider.`,
        `İşe yarar taş sayısı aynı, değer farklı: ${KN} olan ${t(Kp)} pung olunca ${F(f2)} (2) getirir, misafir rüzgâr ${t(C)} sadece 1. ${tT(Kp)} kalsın.`][i]; },
    'h.vwWhy': (Kp, kn, f2) => `${tT(Kp)} de tek, ama ${{ d: 'bir ejderha', r: 'turun rüzgârı', s: 'kendi yer rüzgârın' }[kn]}: pung olursa ${F(f2)} (2) ekler, o yüzden tut.`,
    'h.e1two': (A, v) => [`${and(A)} ikisi de tek onur taşı — hangisi giderse gitsin.`, `İki tek onur taşı: ${and(A)} için ikişer taş daha lazım, yani hangisi giderse aynı.`][v],
    'h.e1one': (T, v) => [`${tT(T)} tek bir onur taşı: set olması için iki aynısı daha gerekir.`, `Onur taşları dizi yapmaz, o yüzden tek ${tT(T)} en az işe yarar taş.`, `${tT(T)} hiçbir şeye bağlanmıyor. Eşini beklemek yerine bırak gitsin.`, `Sayı taşlarının komşuları vardır; ${t(T)} onur taşı ise yalnızca kendisiyle eşleşir.`][v],
    'h.e2mid': (J, pen, a0) => `Kenardaki ${t(J)} bile ${tl(pen)} kenar bekleyişini oluşturuyorsa değerlidir; tek ${tT(a0)} kadar boşta değil, bu yüzden bu sefer ortadaki gider.`,
    'm.e2': (J, n, a0, u, r) => `${tT(J)} atılırsa ${uk(n, r)} kalır (${tT(a0)} atılırsa ${u}).`,
    'h.e2pen': (a0, pen, need, J, nn, rs, v) => [`${tT(a0)} yalnızca tek tür taş bekleyen bir kenar bekleyişinin ucu; tek ${tT(J)} ise hâlâ ${nn} diziye girebilir (${rs.join(', ')}), o yüzden önce kenar gider.`, `Kenar bekleyişi bağlı olsa da dardır: ${tT(a0)} taşını at, ${nn} diziye girebilen ${tT(J)} kalsın.`][v],
    'h.e2lone': (a0, J, an, edge, tn, rs, nn, v) => [`${t(a0)} ve ${t(J)} ikisi de yalnız, ama ${an} sadece ${edge} dizisine girer; ${tn} ise ${rs.join(', ')} dizilerine girer.`, `Kenardaki ${t(a0)} sadece ${edge} olur; ${t(J)} ise ${rs.join(', ')} olabilir.`, `İki yalnız taştan önce kenardaki gider: ${t(a0)} sadece ${edge}, ${t(J)} ise ${rs.join(', ')}.`][v],
    'h.e3': (b, r, J, v) => [`${gAcc(b)} bozup ${gAcc(r)} tuttun. ${tT(J)} atılsaydı o açık bekleyiş bozulurdu.`, `${cap(gN(b))} yalnızca tek tür taş bekler; ${tT(J)} atılırsa iki tür taş bekleyen ${gN(r)} bozulur.`, `${tl(r.ts)} açık bekleyişi iki tür taş bekler; bu yüzden ${tT(J)} kalır, ${gN(b)} gider.`][v],
    'm.e3a': (a0, u, J, n, r) => `${tT(a0)} atılırsa ${uk(u, r)} kalır; ${tT(J)} atılırsa ${n}.`,
    'm.e3b': (a0, u, s0, n0, J, n, r) => `${tT(a0)} atılırsa ${uk(u, r)} kalır; sonraki en iyi ${t(s0)} ile ${n0}, açık bekleyişi bozan ${t(J)} ile ${n}.`,
    'h.e4r': (a0, sd, v) => [`Yalnız taş yok, ama tek tek sayınca ${tT(a0)} atılırsa hazırsın.`, `${sd ? isS(sd) : `${tT(a0)} bir biçimin içinde`}, yine de atılırsa hazırsın.`][v],
    'h.e4o': (a0, d, f, sd, v) => [`Burada yalnız taş yok, o yüzden shanten say: ${tT(a0)} atılsa da ${kalir(d)}.`, `${sd ? isS(sd) : `${tT(a0)} bir biçimin içinde`}, yine de atılsa ${kalir(d)}; başka her atış seni geriletir.`, `Tek tek say: sadece ${tT(a0)} atılınca ${kalir(d)}.`][v],
    'h.e4n': (a0, d, f, sd, v) => [`Burada yalnız taş yok, o yüzden shanten say: ${tT(a0)} atılsa da ${kalir(d)}.`, `${sd ? isS(sd) : `${tT(a0)} bir biçimin içinde`}, yine de atılsa ${kalir(d)}.`, `Tek tek say: ${tT(a0)} atılınca ${kalir(d)} ve en çok işe yarar taş kalır.`][v],
    'h.e5s': (sd, J, lost, more, a0, v) => { const Ls = ts(lost) + (more ? ' ve diğerleri' : '');
      return [`${isS(sd)}; bu yüzden ${tT(J)} atılırsa ${Ls} artık işe yaramaz. ${tT(a0)} atılırsa el daha geniş kalır.`, `Biçimlere bak: ${isS(sd)} ve ${Ls} bekliyor. Onu tut, ${tT(a0)} taşını at.`][v]; },
    'h.e5n': (a0, J, r, d, lost, more, nk, nkB, sd, v) => { const Ls = ts(lost) + (more ? ' ve diğerleri' : '');
      return [`${tT(a0)} de ${tT(J)} de atılsa durum ${st(d)}, ama ${tT(J)} olmadan ${Ls} artık işe yaramaz.`, `Mesafe aynı, o hâlde işe yarar taşları karşılaştır: ${tT(a0)} atılırsa ${nk} tür işe yarar, ${tT(J)} atılırsa sadece ${nkB}.`, `${sd ? isS(sd) + '; ' : ''}${Ls} taşlarını işe yarar kılan ${tT(J)}. Shanten aynı, ama ${tT(a0)} atılırsa el daha geniş kalır.`][v]; },
    'm.e5': (a0, u, J, n, v) => [`İşe yarar taşlar: ${tT(a0)} atılırsa ${u}, ${tT(J)} atılırsa ${n}.`, `${n} taşa karşı ${u} işe yarar taş — ${u - n} fazla.`][v],
    'n.low': (w, low) => `Bekleyişler: ${ts(w)}. Ama ${ts(low)} atılan taşla 8'in altında kalır — kendi çekişini ya da daha iyi bir biçimi bekle.`,
    'n.wait': (w, u) => `Hazırsın, ${ts(w)} bekliyorsun: ${u} taş.`,
    'n.i': (A, d, f, u, v) => [`${orT(A)} atılırsa ${kalir(d)}, ${uk(u, false)} var.`, `${orT(A)} atıldıktan sonra ${u} taş işe yarar.`, `${orT(A)} at: ${st(d)}, eli ilerleten ${u} taş var.`][v],
    'n.e4': (a0, u, v) => [`${tT(a0)} atıldıktan sonra ${u} taş işe yarar.`, `${tT(a0)} taşını at; eli ilerleten ${u} taş var.`][v],
    'n.short': d => `Durum: ${st(d)}.`,
    'p1.title': 'Half Flush hedefi', 'p1.point': 'Tek renk artı onur taşları: 6 puan',
    'p1.i0': 'Half Flush yalnızca tek renk ve onur taşlarıyla yapılır. 6 puan eder: 8\'e ulaşmak için bir Dragon Pung (2), Concealed Hand (2, atılan taşla) ya da Fully Concealed Hand (4, kendi çekişinle) ekle.',
    'p1.i1': 'Diğer renkler işe yaramaz. En çok tuttuğun rengi seç ve önce diğerlerini at.',
    'p2.title': 'Full Flush hedefi', 'p2.point': 'Sadece tek renk: 24 puan',
    'p2.i0': 'Full Flush tek bir renkle yapılır — onur taşı yok — ve tam 24 puan eder.', 'p2.i1': 'Diğer renkleri ve onur taşlarını at, tek bir rengi topla.',
    'p3.title': 'All Pungs hedefi', 'p3.point': 'Dört pung: 6 puan',
    'p3.i0': 'All Pungs: dört pung ve bir çift, chow yok. 6 puan — elinde çok çift varken bunu hedefle.', 'p3.i1': 'Çiftleri tut, yalnız taşları at.',
    'p4.title': 'All Types hedefi', 'p4.point': 'Karakter, Daire, Bambu, bir rüzgâr ve bir ejderha: 6 puan',
    'p4.i0': 'All Types beş türün hepsini kullanır: Karakter, Daire, Bambu, bir rüzgâr ve bir ejderha — her türde bir set ya da çift. 6 puan eder, yani 2 puan daha gerekir (bir Dragon Pung, Concealed Hand…).',
    'p4.i1': 'Bir türde tek taş varsa onu tut. Gereğinden fazla taşı olan türden at.',
    'p5.title': 'Mixed Triple Chow hedefi', 'p5.point': 'Üç renkte de aynı chow: 8 puan',
    'p5.i0': 'Mixed Triple Chow: üç renkte de aynı chow, örneğin [1m 2m 3m 1p 2p 3p 1s 2s 3s]. Tek başına 8 puan!', 'p5.i1': 'Hangi sayının en yakın olduğuna bak ve uymayanı at.',
    'p6.title': 'Mixed Straight hedefi', 'p6.point': 'Üç farklı renkte 123, 456, 789: 8 puan',
    'p6.i0': 'Mixed Straight: 123, 456 ve 789, her renkte bir tane. 8 puan!', 'p6.i1': 'Hangi rengin hangi diziyi alacağına karar ver ve kullanmayacağın taşları at.',
    'p7.title': 'Pure Straight hedefi', 'p7.point': 'Tek renkte 123, 456, 789: 16 puan',
    'p7.i0': 'Pure Straight: 123, 456 ve 789, hepsi aynı renkte. Tam 16 puan.', 'p7.i1': 'O renkte 1\'den 9\'a birer taş topla. Tekrar eden taşlarda, birini atmadan önce son setin ya da çiftin ona ihtiyacı var mı bak.',
    'p8.title': 'Seven Pairs hedefi', 'p8.point': 'Yedi çift: 24 puan',
    'p8.i0': 'Seven Pairs: yedi çift, 24 puan! Set gerekmez, o yüzden elinde çok çift varken bunu hedefle.', 'p8.i1': 'Çin resmî kurallarında dört aynı taş iki çift sayılır (riichi\'den farklı olarak). Yalnız taşlar fazladır, üçün üçüncüsü de öyle.',
    'p9.title': 'Mixed Shifted Chows hedefi', 'p9.point': 'Üç renkte, her biri bir basamak yukarı chow\'lar: 6 puan',
    'p9.i0': 'Mixed Shifted Chows: her renkte bir chow, her biri bir basamak yukarıda, örneğin [2m 3m 4m 3p 4p 5p 4s 5s 6s]. 6 puan eder — 8\'e ulaşmak için Concealed Hand (2) ya da All Chows (2) ekle.',
    'p9.i1': 'Mixed Triple Chow\'dan farklı olarak sayılar basamak basamak artar. En yakın üç chow\'u bul ve uymayanı at.',
    'p10.title': 'Pure Shifted Chows hedefi', 'p10.point': 'Tek renkte kaydırılmış üç chow: 16 puan',
    'p10.i0': 'Pure Shifted Chows: tek renkte üç chow, her biri bir (ya da iki) basamak yukarıda, örneğin [1m 2m 3m 2m 3m 4m 3m 4m 5m]. Tam 16 puan!',
    'p10.i1': 'Tekrar eden taşlar çoğu zaman üst üste binen chow\'lara aittir. Onları tut, uymayanı at.',
    'p11.title': 'Upper Four hedefi', 'p11.point': 'Sadece 6–9: 12 puan',
    'p11.i0': 'Upper Four yalnızca 6, 7, 8 ve 9 sayı taşlarını kullanır — onur taşı yok, 5 ve altı yok. 12 puan eder.', 'p11.i1': 'Renk fark etmez. 5 ve altındaki taşları ve onur taşlarını at.',
    'e1.title': 'Önce yalnız onur taşları', 'e1.point': 'Yalnız bir onur taşını kullanmak zordur', 'e1.bad': 'Elinde tek tane olan bir onur taşı ara.', 'e1.say': 'Yalnız onur taşı var mı? En az işe yarayan taşı at.',
    'e1.i0': 'Hangi fanı hedefleyeceğine karar vermeden önce eli ilerlet. Onur taşları dizi yapmaz, o yüzden yalnız bir onur taşı en az işe yarayan taştır.',
    'e1.i1': 'Hazır olmaya bir taş kalmasına "1-shanten", iki taş kalmasına "2-shanten" denir. Burada dört set ve bir çift için sayıyoruz.',
    'e2.title': 'Ortadan önce kenarlar', 'e2.point': '1 ya da 9 tek bir diziye girer', 'e2.bad': 'Yalnız sayı taşlarını karşılaştır ve 1 ya da 9\'u bul.', 'e2.say': 'İki yalnız sayı taşı. Önce hangisi gider?',
    'e2.i0': '1 ya da 9 tek bir diziye girer (123 ya da 789). İki yalnız taş varsa, ortadakinden önce kenardakini bırak.',
    'e3.title': 'Açık bekleyişleri tut', 'e3.point': 'Açık bekleyiş 8 taş alır, kapalı bekleyiş 4', 'e3.bad': 'Kapalı ya da kenar bir biçim bul ve daha az taş bekleyeni boz.', 'e3.say': 'Açık bekleyiş mi, kapalı mı — hangisini bozarsın?',
    'e3.i0': '[4p 5p] — açık bekleyiş — herhangi bir 3p ya da 6p ile chow olur: 8 taş. [4p 6p] ya da [1p 2p] yalnızca tek tür taş bekler: 4 taş. Daha geniş biçimleri tut.',
    'e4.title': 'Hazıra en yakın', 'e4.point': 'Shanten say', 'e4.bad': 'Her taş için, attıktan sonraki shanteni say.', 'e4.say': 'Burada yalnız taş yok. Shanteni say ve bir taş at.',
    'e4.i0': 'Hiçbir taş yalnız değilse, her taş bir biçimin içindedir. Her atıştan sonra shanteni (hazır olmaya kaç taş kaldığını) say ve onu en düşük tutanı seç.',
    'e5.title': 'Eşitlikte işe yarar taşa bak', 'e5.point': 'Kaç taşın işe yaradığını karşılaştır', 'e5.bad': 'Her atıştan sonra kaç tür ve kaç taşın seni ilerlettiğini karşılaştır.', 'e5.say': 'Her atış aynı mesafeyi bırakıyor. Hangisi en çok işe yarar taşı bırakır?',
    'e5.i0': 'Her atış aynı shanteni bırakıyorsa, seni kaç taşın ilerleteceğini karşılaştır.',
  };
  return L;
};
