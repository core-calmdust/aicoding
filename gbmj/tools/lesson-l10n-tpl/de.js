// Deutsch: Begriffe wie i18n/de.js (Chow・Pung・Kong, Paar, Zeichen・Kreise・Bambus, Ehrensteine, bereit, „noch N bis bereit“, Ablegen/Selbst gezogen, Punkte). Du-Form, freundlich.
// Wartformen: offene Wartestellung, Randwartestellung, Lückenwartestellung (feminin; Nominativ = Akkusativ).
module.exports = K => {
  const { F, t, tl, ts, list, cap } = K;
  const P = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const st = n => P(n, 'Stein', 'Steine');
  const NW = ['', 'einen Stein', 'zwei Steine', 'drei Steine', 'vier Steine'];   // (Zahlen als Wort wie im Englischen)
  const sh = d => d <= 0 ? 'bereit' : `noch ${NW[d]} bis „Bereit“`;
  const or = xs => list(xs.map(t), ' oder '), and = xs => list(xs.map(t), ' und ');
  const KIND = ['Zeichen', 'Kreise', 'Bambus', 'Winde', 'Drachen'];
  const KADJ = ['Zeichen-', 'Kreis-', 'Bambus-', 'Wind-', 'Drachen-'];
  const gN = g => ({ pung: 'der Pung', chow: 'der Chow', pair: 'das Paar', pp: 'das Paar', ta: g.ry ? 'die offene Wartestellung' : 'die Randwartestellung', ka: 'die Lückenwartestellung' })[g.g] + ' ' + tl(g.ts);   // Nominativ
  const gA = g => gN(g).replace(/^der /, 'den ');   // (die/das bleiben)   // Akkusativ
  const gD = g => ({ pung: 'im Pung', chow: 'im Chow', pair: 'im Paar', pp: 'im Paar', ta: g.ry ? 'in der offenen Wartestellung' : 'in der Randwartestellung', ka: 'in der Lückenwartestellung' })[g.g] + ' ' + tl(g.ts);   // in + Dativ
  const rest = r => r && r.length ? ` (fertig mit ${tl(r)})` : '';
  const isS = sd => ({ pung: () => `${t(sd.J)} steckt in einem Pung`, pair: () => `${t(sd.J)} gehört zu einem Paar`, mid: () => `${t(sd.J)} ist die Mitte des Chows ${tl(sd.ts)}`, end: () => `${t(sd.J)} ist ein Ende des Chows ${tl(sd.ts)}`,
    ry: () => `${t(sd.J)} steckt in der offenen Wartestellung ${tl(sd.ts)}`, pe: () => `${t(sd.J)} steckt in der Randwartestellung ${tl(sd.ts)}`, ka: () => `${t(sd.J)} steckt in der Lückenwartestellung ${tl(sd.ts)}` })[sd.k]();
  // nach „Wirfst du ihn ab,“ (Verb zuerst, dann Subjekt)
  const brk = sd => ({ pung: () => 'zerbricht ein Pung', pair: () => 'zerbricht ein Paar', mid: () => 'zerfällt der Chow', end: () => `bleibt nur ${tl(sd.rest || [])} übrig`, ry: () => 'zerbricht eine offene Wartestellung', pe: () => 'geht eine Randwartestellung verloren', ka: () => 'geht eine Lückenwartestellung verloren' })[sd.k]();
  const uk = (n, r) => r ? P(n, 'Gewinnstein', 'Gewinnsteine') : P(n, 'nützlicher Stein', 'nützliche Steine');
  const ukD = (n, r) => r ? P(n, 'Gewinnstein', 'Gewinnsteinen') : P(n, 'nützlichem Stein', 'nützlichen Steinen');   // mit + Dativ
  const keep = k => k.r ? `mit ${or(k.A)} bist du bereit` : `mit ${or(k.A)} bist du ${sh(k.d)}`;
  const OP = ['Richtig!', 'Genau!', 'Volltreffer!', 'Gut gemacht!', 'Gute Wahl!', 'Stark gespielt!'];
  const W = ['Ost', 'Süd', 'West', 'Nord'];
  const L = {
    cat: (...a) => a.filter(Boolean).join(' '),
    seat: (seat, round) => `${W[round]}-Runde, du bist ${W[seat]}${seat === 0 ? ' (Geber)' : ''}.`,
    op: k => OP[k],
    open: k => ['f.qdPr', 'f.qdG', 'f.faster', 'f.more'].includes(k),
    planGood: (op, pl, fast, open, use, ends) => `${op} ${pl}${fast}${open ? use : cap(use)}. ${ends.join(' ')}`,
    pl: (f, reqs) => `Bau ${F(f)} aus ${reqs.map(tl).join(' ')}. `,
    'u.join': xs => xs.join('; '),
    'r.qd4': J => `Deine vier ${t(J)} zählen hier als zwei Paare.`,
    'r.qdp': (J, q) => [`${t(J)} ist ein Paar – eins deiner sieben.`, `${t(J)} ist schon ein fertiges Paar.`, `Deine zwei ${t(J)} bilden schon eins der sieben Paare.`][q],
    'r.pung': J => `${t(J)} ist schon ein fertiger Pung.`,
    'r.pp': J => `Noch ein ${t(J)}, und aus dem Paar wird ein Pung.`,
    'r.kind': (J, k) => `${t(J)} ist dein einziger Stein der Sorte ${KIND[k]}.`,
    'r.kpair': (J, k, g, r) => `${t(J)} steckt in deinem ${KADJ[k]}Paar ${tl(g)}${rest(r)}.`,
    'r.kset': (J, k, g, r) => `${t(J)} steckt in deinem ${KADJ[k]}Satz ${tl(g)}${rest(r)}.`,
    'r.req': (J, f, g, r) => `${t(J)} gehört zu ${tl(g)}, einem der Chows für ${F(f)}${rest(r)}.`,
    'r.grp': (J, g) => `${t(J)} steckt ${gD(g)}.`,
    'r.hon': (J, f) => `${t(J)} ist ein Ehrenstein, und den kann ${F(f)} brauchen.`,
    'r.suit': (J, s) => `${t(J)} gehört zu den ${KIND[s]}, die du sammelst.`,
    'r.dyw': J => `${t(J)} ist ein Stein von 6 bis 9.`,
    c: (k, d, f, kind) => { const D = sh(d), N = F(f);
      switch (k) {
        case 'req': return `Dabei zerbricht einer der Chows: Für ${N} bist du dann ${D}.`;
        case 'set': return `Dabei zerbricht ein Satz: Für ${N} bist du dann ${D}.`;
        case 'pair': return `Dein Paar wäre weg: Für ${N} bist du dann ${D}.`;
        case 'pp2': return `Das zerbricht ein Paar: Für ${N} bist du dann ${D}.`;
        case 'ta': return `Dir ginge ein Fast-Satz verloren: Für ${N} bist du dann ${D}.`;
        case 'pung': return `Brichst du den Pung auf, bist du für ${N} ${D}.`;
        case 'pp': return `Dir ginge ein künftiger Pung verloren: Für ${N} bist du dann ${D}.`;
        case 'qdp': return `Dabei ist ein Paar weg: Für ${N} bist du dann ${D}.`;
        case 'qd4': return `Brichst du sie auf, ist ein Paar weg: Für ${N} bist du dann ${D}.`;
        case 'kind': return `Diese Sorte wäre weg: Für ${N} bist du dann ${D}.`;
        case 'kset': return `Das zerbricht deine ${KADJ[kind]}Gruppe: Für ${N} bist du dann ${D}.`;
      }
      return `Dann bist du für ${N} ${D}.`; },
    'w.tie0': (J, f, d, p, ap, A) => `Mit dem Abwurf von ${t(J)} bist du für ${F(f)} weiter ${sh(d)}, aber nur ${st(p)} bringen dich voran (${ap} mit Abwurf von ${or(A)}).`,
    'w.tie1': (d, p, f, ap, A) => `Du bist genauso ${sh(d)}, aber nur ${st(p)} bringen dich näher an ${F(f)} (${ap}, wenn du ${or(A)} abwirfst).`,
    'w.qdr': (J, w, n, m, A) => `Wirfst du ${t(J)} ab, wartest du einzeln auf ${ts(w)}, und nur ${n} ${n === 1 ? 'ist' : 'sind'} übrig (${m}, wenn du ${or(A)} abwirfst).`,
    'w.qd0': (J, d, n, m, A) => `Mit dem Abwurf von ${t(J)} bist du weiter ${sh(d)}, aber nur ${st(n)} ergeben ein Paar (${m} mit ${or(A)}).`,
    'w.qd1': (J, d, n) => `Der einzelne ${t(J)} wird mit jedem von 3 Steinen zum Paar. Wirfst du ihn ab, bist du weiter ${sh(d)}, aber es bleiben nur ${n}.`,
    'w.qd2': (J, n, d) => `Wirfst du ${t(J)} ab, verlierst du seine 3 Paarsteine: ${n} bleiben, und du bist weiter ${sh(d)}.`,
    'w.own': (raw, f, d) => `Wirfst du ihn ab, siehst du bereit aus, aber alle vier ${ts(raw)} liegen in deiner eigenen Hand – kein Sieg. ${F(f)}: ${sh(d)}.`,
    'w.cheap': (ws, rx, tx, f, d) => `Wirfst du ihn ab, bist du bereit, aber ${ts(ws)} ${ws.length > 1 ? 'bringen' : 'bringt'} auf Abwurf nur ${rx} (${tx} selbst gezogen). Für ${F(f)} bist du dann ${sh(d)}.`,
    'w.alt': (r, ar, A, f, d) => `Wirfst du ihn ab, bist du auch bereit, aber nur ${st(r)} ${r === 1 ? 'gewinnt' : 'gewinnen'} auf Abwurf mit 8 oder mehr (${ar} mit ${or(A)}). Für ${F(f)}: ${sh(d)}.`,
    'w.qdfast': c => `Spielst du auf vier Sätze und ein Paar, wäre er dran – aber ${K.lc(c)}`,
    'w.fast1': (s, c) => `Er ist der schnelle Abwurf (${sh(s)}), aber ${K.lc(c)}`,
    'w.fast2': (n, c) => `Sein Abwurf lässt die meisten nützlichen Steine (${n}), aber ${K.lc(c)}`,
    'w.keep1': (s, c) => `Wirfst du ihn ab, bist du weiter ${sh(s)}, aber ${K.lc(c)}`,
    'w.keep2': (s, f, d) => `Die Hand bleibt ${sh(s)}, aber für ${F(f)} bist du dann ${sh(d)}.`,
    'w.chowMid': (J, g, f, d) => `${t(J)} ist die Mitte des Chows ${tl(g)}; ohne ihn zerfällt der Chow, und für ${F(f)} bist du dann ${sh(d)}.`,
    'w.chowEnd': (J, g, r, f, d) => `Wirf ${t(J)} ab, und der Chow ${tl(g)} schrumpft auf ${tl(r)}: Für ${F(f)} bist du dann ${sh(d)}.`,
    'w.reqMid': (J, g, f, d) => `${t(J)} ist die Mitte von ${tl(g)}, einem Chow für ${F(f)}; ohne ihn zerfällt er in zwei Teile, und du bist ${sh(d)}.`,
    'w.reqEnd': (J, g, r, f, d) => `Wirf ${t(J)} ab, und dein Chow ${tl(g)} schrumpft auf ${tl(r)}: Für ${F(f)} bist du dann ${sh(d)}.`,
    'w.reqEnd2': (J, g, r, f, d) => `Ohne ${t(J)} schrumpft dein Chow ${tl(g)} auf ${tl(r)}, und für ${F(f)} bist du dann ${sh(d)}.`,
    'w.def': (J, c) => `${t(J)}: ${c}`,
    'u.qd3': x => `der dritte ${t(x)} ist übrig`,
    'u.qd1': x => `der einzelne ${t(x)} wird kein Paar`,
    'u.pph1': x => `der einzelne ${t(x)} wird kein Pung`,
    'u.wmq': (x, k, g, p) => `${t(x)} ist übrig: ${p ? 'ein Paar' : 'ein Satz'} ${tl(g)} reicht für die ${KIND[k]}`,
    'u.used': (x, n, f) => `einer deiner ${n} ${t(x)} ist für ${F(f)} übrig`,
    'u.chows': x => `${t(x)} passt in keinen Chow und keinen Satz`,
    'u.suits': (x, f) => `${t(x)} passt zu ${F(f)}, gehört aber zu keinem Satz`,
    'u.none': (x, f) => `${t(x)} nützt ${F(f)} nichts`,
    'u.pph2': A => `die einzelnen ${and(A)} werden kein Pung`,
    'u.pphRy': A => `brich die offene Wartestellung ${tl(A)} auf und behalte die Paare: keiner der beiden wird ein Pung`,
    'u.qd2': (A, t3) => t3 ? `die dritten ${and(A)} sind beide übrig` : `die einzelnen ${and(A)} werden kein Paar`,
    'f.tie': (T, d, f, p, a0, tp) => `Auch mit dem Abwurf von ${t(T)} bist du für ${F(f)} ${sh(d)}, aber nur ${st(tp)} bringen dich voran (${p} ohne ${t(a0)}). `,
    'f.altA': (T, all, rx, tx) => `Wirfst du ${t(T)} ab, bist du mit vier Sätzen und einem Paar bereit (${P(all, 'Wartestein', 'Wartesteine')}), aber das bringt auf Abwurf nur ${rx} (${tx} selbst gezogen). `,
    'f.quad': T => `Deine vier ${t(T)} zählen als zwei Paare, also musst du den vierten nicht abwerfen. `,
    'f.qdS': (T, raw, n2, a0, w, all) => `Wirfst du ${t(T)} ab, wartest du einzeln auf ${ts(raw)} mit ${n2} übrig; wirfst du ${t(a0)} ab, wartest du auf ${ts(w)} mit ${all}. `,
    'f.qdPr': pr => pr ? 'Spielst du auf vier Sätze und ein Paar, würdest du ein Paar aufbrechen. Aber ' : 'Spielst du auf vier Sätze und ein Paar, würdest du etwas anderes abwerfen. Aber ',
    'f.qdG': (G, v) => `Spielst du auf vier Sätze und ein Paar, flöge ${t(G)} raus. Aber `,
    'f.own': G => `Mit dem Abwurf von ${t(G)} siehst du bereit aus, aber alle Wartesteine liegen in deiner eigenen Hand. `,
    'f.cheap': (G, ws, rx, tx, v) => `Mit ${t(G)} wärst du bereit, aber ${ts(ws)} ${ws.length > 1 ? 'bringen' : 'bringt'} auf Abwurf nur ${rx} (${tx} selbst gezogen). `,
    'f.alt': (G, r) => `Auch mit ${t(G)} bist du bereit, aber nur ${st(r)} ${r === 1 ? 'gewinnt' : 'gewinnen'} auf Abwurf mit 8 oder mehr. `,
    'f.faster': (G, s) => `Mit ${t(G)} wärst du schneller (${sh(s)}), aber `,
    'f.more': (G, n, m) => `Mit ${t(G)} bleiben mehr nützliche Steine (${n} gegen ${m}), aber `,
    'e.qd2': r => `So oder so bist du bereit und wartest auf den, den du behältst (${r} übrig).`,
    'e.bad': (w, g, f) => `Wartesteine: ${ts(w)}; nur ${ts(g)} gewinnt mit ${F(f)} für 8 oder mehr.`,
    'e.r': (v, f, w, r, mx) => [`Du bist bereit für ${F(f)}: ${ts(w)}, mit ${r} ${r === 1 ? 'Stein, der' : 'Steinen, die'} auf Abwurf für 8 oder mehr ${r === 1 ? 'gewinnt' : 'gewinnen'}.`, `Bereit für ${F(f)} auf ${ts(w)} – bis zu ${mx} Punkte.`, `Du wartest auf ${ts(w)} – ein Sieg mit ${F(f)}.`][v],
    'e.ish': (v, f, d) => `Für ${F(f)} bist du ${sh(d)} (${d}-Shanten).`,
    'e.plusR': (w, mx) => `Und du bist schon bereit auf ${ts(w)}, bis zu ${mx} auf Abwurf.`,
    'e.plusR0': (w, rx, tx) => `Der Form nach ist die Hand bereit, aber ${ts(w)} bringt auf Abwurf nur ${rx} (${tx} selbst gezogen).`,
    'b.wmq': 'Pro Sorte ein Satz oder das Paar. Such eine Sorte mit mehr Steinen, als sie braucht.',
    'b.qd': 'Such einen Einzelstein oder den dritten von dreien – und behalte die Wartestellung mit mehr übrigen Steinen.',
    'b.pph': 'Behalte die Paare und Pungs; finde den Stein, der nie ein Pung wird.',
    'b.blkX': f => `Leg die Chows für ${F(f)} fest und such dann den doppelten Stein, den du nicht brauchst.`,
    'b.blk': f => `Leg die Chows für ${F(f)} fest und such dann den Stein, der nirgends passt.`,
    'b.extra': f => `Teil die Hand für ${F(f)} auf und finde den übrigen Stein.`,
    'b.loose': f => `Manche Steine passen zu ${F(f)} und gehören doch zu nichts – finde einen.`,
    'b.unfit': f => `Finde den Stein, der nicht zu ${F(f)} passt.`,
    'y.first': (f, p) => `Ziel: ${F(f)} (${p} Pkt.). Wirf den Stein ab, den du nicht brauchst.`,
    'y.hys': f => `Du setzt für ${F(f)} auf eine Farbe – was fliegt?`, 'y.qys': () => 'Du sammelst eine einzige Farbe – welcher Stein fliegt?', 'y.pph': () => 'Vier Pungs – welcher Stein wird nicht gebraucht?',
    'y.wmq': () => 'Alle fünf Sorten behalten – welcher Stein fliegt?', 'y.qd': () => 'Sieben Paare – welcher Stein fliegt?', 'y.dyw': () => 'Nur 6 bis 9 – welcher Stein fliegt?',
    'y.chows': f => `Welche Chows ergeben ${F(f)}? Wirf einen Stein ab.`,
    'y.s1': f => `Auch diese Hand kann auf ${F(f)} gehen. Welcher Stein fliegt?`, 'y.s2': f => `Welcher Abwurf bringt dich ${F(f)} am nächsten?`, 'y.s3': f => `Teil die Hand nach ${F(f)} auf. Welcher Stein ist übrig?`, 'y.s4': f => `Welchen Stein braucht ${F(f)} nicht?`,
    'z.s0': 'Welchen Stein brauchst du am wenigsten? Wirf ihn ab.', 'z.s1': 'Wirf den Stein ab, der deine Hand am schnellsten voranbringt.', 'z.s2': 'Was fliegt aus dieser Hand?', 'z.s3': 'Welcher Abwurf hält dich am nächsten an bereit?', 'z.s4': 'Was wirfst du hier ab?',
    'v.a': (sd, d, k) => `${isS(sd)}; wirfst du ihn ab, ${brk(sd)}, und du bist ${sh(d)} (${keep(k)}).`,
    'v.b': (sd, d) => `${isS(sd)}; gibst du ihn her, ${brk(sd)}: ${sh(d)}.`,
    'v.c': (sd, d) => `Wirfst du ${t(sd.J)} ab, ${brk(sd)}, und bereit rückt weiter weg (${sh(d)}).`,
    'v.lone': (J, d, k) => `${t(J)} wirkt allein, aber wirfst du ihn ab, bist du ${sh(d)} (${keep(k)}).`,
    'v.s0': (J, k, n, u) => `Mit ${t(J)} bist du weiter ${sh(k.d)}, aber mit nur ${ukD(n, k.r)} (${u} mit Abwurf von ${or(k.A)}).`,
    'v.s1': (sd, J, k, n, df) => `${sd ? isS(sd) + '. ' : `${t(J)}: `}Wirfst du ihn ab, bist du weiter ${sh(k.d)}, aber ${or(k.A)} lässt ${df} mehr.`,
    'm.same': (J, n, u, r) => `${t(J)} liegt nah dran, lässt aber nur ${uk(n, r)} gegen ${u}.`,
    'm.worse': (J, d) => `Wirfst du ${t(J)} ab, bist du ${sh(d)}.`,
    'h.vw': (i, Kp, C, kn, f2) => { const KN = { d: 'ein Drache', r: 'der Rundenwind', s: 'dein Platzwind' }[kn];
      return [`${t(Kp)} und ${t(C)} sind beide einzelne Ehrensteine, aber ${t(Kp)} ist ${KN}: Als Pung bringt er ${F(f2)} (2). ${t(C)} ist ein Gastwind, als Pung nur 1 wert, also fliegt er zuerst.`,
        `Gleich viele nützliche Steine, anderer Wert: ${t(Kp)} als ${{ d: 'Drache', r: 'Rundenwind', s: 'dein Platzwind' }[kn]} bringt als Pung ${F(f2)} (2), der Gastwind ${t(C)} nur 1. Behalte ${t(Kp)}.`][i]; },
    'h.vwWhy': (Kp, kn, f2) => `${t(Kp)} ist genauso allein, aber ${{ d: 'ein Drache', r: 'der Rundenwind', s: 'dein Platzwind' }[kn]}: Ein Pung brächte ${F(f2)} (2), also behalte ihn.`,
    'h.e1two': (A, v) => [`${and(A)} sind beide einzelne Ehrensteine – jeder darf gehen.`, `Zwei einzelne Ehrensteine: ${and(A)} brauchen je zwei weitere, also darf jeder gehen.`][v],
    'h.e1one': (T, v) => [`${t(T)} ist ein einzelner Ehrenstein: Er braucht zwei gleiche, um einen Satz zu bilden.`, `Ehrensteine bilden keine Chows, also ist der einzelne ${t(T)} der nutzloseste Stein.`, `${t(T)} verbindet sich mit nichts. Lass ihn gehen, statt auf einen zweiten zu warten.`, `Ein Zahlenstein hat Nachbarn; der Ehrenstein ${t(T)} passt nur zu sich selbst.`][v],
    'h.e2mid': (J, pen, a0) => `Sogar der Randstein ${t(J)} zählt, wenn er die Randwartestellung ${tl(pen)} bildet; er bringt mehr als der einzelne ${t(a0)}, also fliegt diesmal der mittlere Stein.`,
    'm.e2': (J, n, a0, u, r) => `Wirfst du ${t(J)} ab, bleiben ${uk(n, r)} (${u} mit Abwurf von ${t(a0)}).`,
    'h.e2pen': (a0, pen, need, J, nn, rs, v) => [`${t(a0)} ist das Ende einer Randwartestellung, die nur eine Sorte annimmt; der einzelne ${t(J)} passt noch in ${nn} Chows (${rs.join(', ')}), also fliegt zuerst der Rand.`, `Eine Randwartestellung ist eng, auch wenn sie verbunden ist: Wirf ${t(a0)} ab und behalte ${t(J)}, der in ${nn} Chows passt.`][v],
    'h.e2lone': (a0, J, an, edge, tn, rs, nn, v) => [`${t(a0)} und ${t(J)} sind beide allein, aber die ${an} passt nur in ${edge}, die ${tn} dagegen in ${rs.join(', ')}.`, `Der Randstein ${t(a0)} ergibt nur ${edge}; ${t(J)} kann ${rs.join(', ')} ergeben.`, `Von zwei Einzelsteinen fliegt zuerst der Rand: ${t(a0)} passt nur in ${edge}, ${t(J)} in ${rs.join(', ')}.`][v],
    'h.e3': (b, r, J, v) => [`Du hast ${gA(b)} aufgelöst und ${gA(r)} behalten. Der Abwurf von ${t(J)} würde diese offene Wartestellung zerbrechen.`, `${cap(gN(b))} nimmt nur eine Sorte an; der Abwurf von ${t(J)} würde ${gA(r)} zerbrechen, die zwei annimmt.`, `Die offene Wartestellung ${tl(r.ts)} nimmt zwei Sorten an, also bleibt ${t(J)}, und ${gN(b)} fliegt.`][v],
    'm.e3a': (a0, u, J, n, r) => `Wirfst du ${t(a0)} ab, bleiben ${uk(u, r)}; bei ${t(J)} nur ${n}.`,
    'm.e3b': (a0, u, s0, n0, J, n, r) => `Wirfst du ${t(a0)} ab, bleiben ${uk(u, r)}; der Nächstbeste, ${t(s0)}, lässt ${n0}, und ${t(J)} (der die offene Wartestellung zerbricht) ${n}.`,
    'h.e4r': (a0, sd, v) => [`Keine Einzelsteine, aber Stein für Stein gezählt macht dich ${t(a0)} bereit.`, `${sd ? isS(sd) : `${t(a0)} steckt in einer Form`}, und trotzdem macht dich sein Abwurf bereit.`][v],
    'h.e4o': (a0, d, f, sd, v) => [`Hier gibt es keine Einzelsteine, also zähl die Shanten: Mit dem Abwurf von ${t(a0)} bist du weiter ${sh(d)}.`, `${sd ? isS(sd) : `${t(a0)} steckt in einer Form`}, und trotzdem bist du nach seinem Abwurf weiter ${sh(d)}; jeder andere Abwurf wirft dich zurück.`, `Zähl Stein für Stein: Nur mit ${t(a0)} bist du weiter ${sh(d)}.`][v],
    'h.e4n': (a0, d, f, sd, v) => [`Hier gibt es keine Einzelsteine, also zähl die Shanten: Mit dem Abwurf von ${t(a0)} bist du weiter ${sh(d)}.`, `${sd ? isS(sd) : `${t(a0)} steckt in einer Form`}, und trotzdem bist du nach seinem Abwurf weiter ${sh(d)}.`, `Zähl Stein für Stein: Mit ${t(a0)} bist du weiter ${sh(d)} und hast die meisten nützlichen Steine.`][v],
    'h.e5s': (sd, J, lost, more, a0, v) => { const m = lost.length > 1 || more, Ls = ts(lost) + (more ? ' und weitere' : '');
      return [`${isS(sd)}, also ${m ? 'helfen' : 'hilft'} dir ${Ls} nach dem Abwurf von ${t(J)} nicht mehr. Der Abwurf von ${t(a0)} hält die Hand breiter.`, `Schau auf die Formen: ${isS(sd)} und wartet auf ${Ls}. Behalte ihn und wirf ${t(a0)} ab.`][v]; },
    'h.e5n': (a0, J, r, d, lost, more, nk, nkB, sd, v) => { const m = lost.length > 1 || more, Ls = ts(lost) + (more ? ' und weitere' : '');
      return [`Mit ${t(a0)} wie mit ${t(J)} bist du ${sh(d)}, aber ohne ${t(J)} ${m ? 'helfen' : 'hilft'} ${Ls} nicht mehr.`, `Gleicher Abstand, also vergleich die nützlichen Steine: Der Abwurf von ${t(a0)} lässt ${nk} nützliche Sorten, der von ${t(J)} nur ${nkB}.`, `${sd ? isS(sd) + ' und ist der Stein' : `${t(J)} ist der Stein`}, der ${Ls} nützlich macht. Gleiche Shanten, aber der Abwurf von ${t(a0)} hält die Hand breiter.`][v]; },
    'm.e5': (a0, u, J, n, v) => [`Nützliche Steine: ${u} ohne ${t(a0)}, ${n} ohne ${t(J)}.`, `${P(u, 'nützlicher Stein', 'nützliche Steine')} gegen ${n} – ${u - n} mehr.`][v],
    'n.low': (w, low) => `Wartesteine: ${ts(w)}. Aber ${ts(low)} bleibt auf Abwurf unter 8 – warte auf einen selbst gezogenen Stein oder eine bessere Form.`,
    'n.wait': (w, u) => `Du bist bereit und wartest auf ${ts(w)}: ${st(u)}.`,
    'n.i': (A, d, f, u, v) => [`Mit dem Abwurf von ${or(A)} bist du weiter ${sh(d)}, mit ${ukD(u, false)}.`, `Nach dem Abwurf von ${or(A)} ${u === 1 ? 'hilft' : 'helfen'} ${st(u)}.`, `Wirf ${or(A)} ab: Du bist ${sh(d)}, und ${st(u)} bringen dich voran.`][v],
    'n.e4': (a0, u, v) => [`Nach dem Abwurf von ${t(a0)} ${u === 1 ? 'hilft' : 'helfen'} ${st(u)}.`, `Wirf ${t(a0)} ab, und ${st(u)} bringen dich voran.`][v],
    'n.short': d => `Du bist ${sh(d)}.`,
    'p1.title': 'Auf Half Flush spielen', 'p1.point': 'Eine Farbe plus Ehrensteine: 6 Punkte',
    'p1.i0': 'Half Flush nutzt nur eine Farbe plus Ehrensteine. Das sind 6 Punkte: Mit einem Dragon Pung (2), Concealed Hand (2, auf Abwurf) oder Fully Concealed Hand (4, selbst gezogen) kommst du auf 8.',
    'p1.i1': 'Andere Farben nützen nichts. Nimm die Farbe, von der du am meisten hast, und wirf zuerst die anderen ab.',
    'p2.title': 'Auf Full Flush spielen', 'p2.point': 'Nur eine Farbe: 24 Punkte',
    'p2.i0': 'Full Flush nutzt eine einzige Farbe – keine Ehrensteine – und bringt satte 24 Punkte.', 'p2.i1': 'Wirf die anderen Farben und die Ehrensteine ab und sammle eine Farbe.',
    'p3.title': 'Auf All Pungs spielen', 'p3.point': 'Vier Pungs: 6 Punkte',
    'p3.i0': 'All Pungs: vier Pungs und ein Paar, keine Chows. 6 Punkte – spiel darauf, wenn du viele Paare hast.', 'p3.i1': 'Behalte die Paare und wirf die Einzelsteine ab.',
    'p4.title': 'Auf All Types spielen', 'p4.point': 'Zeichen, Kreise, Bambus, ein Wind und ein Drache: 6 Punkte',
    'p4.i0': 'All Types nutzt alle fünf Sorten: Zeichen, Kreise, Bambus, einen Wind und einen Drachen – in jeder Sorte ein Satz oder das Paar. Es sind 6 Punkte, du brauchst also 2 mehr (einen Dragon Pung, Concealed Hand …).',
    'p4.i1': 'Hat eine Sorte nur einen Stein, behalte ihn. Wirf aus einer Sorte ab, die mehr hat, als sie braucht.',
    'p5.title': 'Auf Mixed Triple Chow spielen', 'p5.point': 'Derselbe Chow in allen drei Farben: 8 Punkte',
    'p5.i0': 'Mixed Triple Chow: derselbe Chow in allen drei Farben, etwa [1m 2m 3m 1p 2p 3p 1s 2s 3s]. Allein das sind 8 Punkte!', 'p5.i1': 'Schau, welche Zahl am nächsten ist, und wirf ab, was nicht dazugehört.',
    'p6.title': 'Auf Mixed Straight spielen', 'p6.point': '123, 456, 789 in drei verschiedenen Farben: 8 Punkte',
    'p6.i0': 'Mixed Straight: 123, 456 und 789, je eine Folge in jeder Farbe. 8 Punkte!', 'p6.i1': 'Leg fest, welche Farbe welche Folge bekommt, und wirf die Steine ab, die du nicht brauchst.',
    'p7.title': 'Auf Pure Straight spielen', 'p7.point': '123, 456, 789 in einer Farbe: 16 Punkte',
    'p7.i0': 'Pure Straight: 123, 456 und 789, alle in einer Farbe. Satte 16 Punkte.', 'p7.i1': 'Sammle in dieser Farbe je einen Stein von 1 bis 9. Bei doppelten Steinen prüf erst, ob der letzte Satz oder das Paar sie braucht, bevor du einen abwirfst.',
    'p8.title': 'Auf Seven Pairs spielen', 'p8.point': 'Sieben Paare: 24 Punkte',
    'p8.i0': 'Seven Pairs: sieben Paare, 24 Punkte wert! Du brauchst keine Sätze, also spiel darauf, wenn du viele Paare hast.', 'p8.i1': 'In den offiziellen chinesischen Regeln zählen vier gleiche Steine als zwei Paare (anders als bei Riichi). Einzelsteine sind übrig, ebenso der dritte von dreien.',
    'p9.title': 'Auf Mixed Shifted Chows spielen', 'p9.point': 'Chows in drei Farben, jeder eins höher: 6 Punkte',
    'p9.i0': 'Mixed Shifted Chows: ein Chow in jeder Farbe, jeder eine Stufe höher, etwa [2m 3m 4m 3p 4p 5p 4s 5s 6s]. Das sind 6 Punkte – mit Concealed Hand (2) oder All Chows (2) kommst du auf 8.',
    'p9.i1': 'Anders als bei Mixed Triple Chow steigen die Zahlen stufenweise. Finde die drei nächstgelegenen Chows und wirf ab, was nicht dazugehört.',
    'p10.title': 'Auf Pure Shifted Chows spielen', 'p10.point': 'Drei versetzte Chows in einer Farbe: 16 Punkte',
    'p10.i0': 'Pure Shifted Chows: drei Chows in einer Farbe, jeder eine (oder zwei) Stufen höher, etwa [1m 2m 3m 2m 3m 4m 3m 4m 5m]. Satte 16 Punkte!',
    'p10.i1': 'Doppelte Steine gehören oft zu den überlappenden Chows. Behalte sie und wirf ab, was nicht passt.',
    'p11.title': 'Auf Upper Four spielen', 'p11.point': 'Nur 6 bis 9: 12 Punkte',
    'p11.i0': 'Upper Four nutzt nur die Zahlensteine 6, 7, 8 und 9 – keine Ehrensteine, nichts bis 5. Das sind 12 Punkte.', 'p11.i1': 'Die Farben sind egal. Wirf Steine bis 5 und Ehrensteine ab.',
    'e1.title': 'Zuerst einzelne Ehrensteine', 'e1.point': 'Ein einzelner Ehrenstein ist schwer zu nutzen', 'e1.bad': 'Such einen Ehrenstein, den du nur einmal hast.', 'e1.say': 'Einzelne Ehrensteine da? Wirf den nutzlosesten Stein ab.',
    'e1.i0': 'Bevor du dich für einen Fan entscheidest, bring die Hand einfach voran. Ehrensteine bilden keine Chows, also ist ein einzelner Ehrenstein der nutzloseste Stein.',
    'e1.i1': 'Einen Stein vor bereit nennt man „1-Shanten“, zwei Steine „2-Shanten“. Hier zählen wir für vier Sätze und ein Paar.',
    'e2.title': 'Ränder vor der Mitte', 'e2.point': 'Eine 1 oder 9 passt nur in einen Chow', 'e2.bad': 'Vergleich die einzelnen Zahlensteine und finde die 1 oder 9.', 'e2.say': 'Zwei einzelne Zahlensteine. Welcher fliegt zuerst?',
    'e2.i0': 'Eine 1 oder 9 passt nur in einen Chow (123 oder 789). Bei zwei Einzelsteinen lass den Randstein vor dem mittleren gehen.',
    'e3.title': 'Offene Wartestellungen behalten', 'e3.point': 'Offene Wartestellung nimmt 8 Steine an, Lückenwartestellung 4', 'e3.bad': 'Such eine Lücken- oder Randform und brich die auf, die weniger Steine annimmt.', 'e3.say': 'Offene Wartestellung oder Lückenwartestellung – was brichst du auf?',
    'e3.i0': '[4p 5p] – eine offene Wartestellung – wird mit jeder 3p oder 6p zum Chow: 8 Steine. [4p 6p] oder [1p 2p] nehmen nur eine Sorte an: 4 Steine. Behalte die breiteren Formen.',
    'e4.title': 'Am nächsten an bereit', 'e4.point': 'Shanten zählen', 'e4.bad': 'Zähl für jeden Stein die Shanten nach seinem Abwurf.', 'e4.say': 'Keine Einzelsteine hier. Zähl die Shanten und wirf einen ab.',
    'e4.i0': 'Wenn kein Stein allein steht, steckt jeder in einer Form. Zähl nach jedem Abwurf die Shanten (Steine bis bereit) und nimm den, der sie am niedrigsten hält.',
    'e5.title': 'Bei Gleichstand zählen die nützlichen Steine', 'e5.point': 'Vergleichen, wie viele Steine helfen', 'e5.bad': 'Vergleich, wie viele Sorten und Steine dich nach jedem Abwurf voranbringen.', 'e5.say': 'Jeder Abwurf hält denselben Abstand. Welcher lässt die meisten nützlichen Steine?',
    'e5.i0': 'Wenn jeder Abwurf dieselben Shanten lässt, vergleich, wie viele nützliche Steine dich voranbringen würden.',
  };
  return L;
};
