// Español: términos de i18n/es.js (chow・pung・kong, pareja, Caracteres・Círculos・Bambúes, honores, lista, esperas, descarte・autorrobo, puntos). Tuteo, voz amable.
module.exports = K => {
  const { F, t, tl, ts, list, cap } = K;
  const P = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const fi = n => P(n, 'ficha', 'fichas');
  const NW = ['', 'una', 'dos', 'tres', 'cuatro'];
  const st = d => d <= 0 ? 'lista' : `a ${NW[d]} ${d === 1 ? 'ficha' : 'fichas'} de estar lista`;              // estado: «tu mano queda lista» / «quedas a 2 de estar lista»
  const or = xs => list(xs.map(t), ' o '), and = xs => list(xs.map(t), ' y ');
  const KIND = ['Caracteres', 'Círculos', 'Bambúes', 'vientos', 'dragones'];
  const KIND1 = ['de Caracteres', 'de Círculos', 'de Bambúes', 'de vientos', 'de dragones'];
  const grp = g => ({ pung: 'el pung', chow: 'el chow', pair: 'la pareja', pp: 'la pareja', ta: g.ry ? 'la espera abierta' : 'la espera de borde', ka: 'la espera cerrada' })[g.g] + ' ' + tl(g.ts);
  const rest = r => r && r.length ? ` (${tl(r)} lo completa)` : '';
  const isS = sd => ({ pung: () => `${t(sd.J)} está en un pung`, pair: () => `${t(sd.J)} forma parte de una pareja`, mid: () => `${t(sd.J)} es el centro del chow ${tl(sd.ts)}`, end: () => `${t(sd.J)} es un extremo del chow ${tl(sd.ts)}`,
    ry: () => `${t(sd.J)} está en la espera abierta ${tl(sd.ts)}`, pe: () => `${t(sd.J)} está en la espera de borde ${tl(sd.ts)}`, ka: () => `${t(sd.J)} está en la espera cerrada ${tl(sd.ts)}` })[sd.k]();
  const brk = sd => ({ pung: () => 'rompe un pung', pair: () => 'rompe una pareja', mid: () => 'parte el chow', end: () => `deja solo ${tl(sd.rest || [])}`, ry: () => 'rompe una espera abierta', pe: () => 'pierde una espera de borde', ka: () => 'pierde una espera cerrada' })[sd.k]();
  const uk = (n, r) => r ? P(n, 'ficha ganadora', 'fichas ganadoras') : P(n, 'ficha útil', 'fichas útiles');
  const keep = k => k.r ? `con ${or(k.A)} tu mano sigue lista` : `con ${or(k.A)} tu mano sigue ${st(k.d)}`;
  const OP = ['¡Correcto!', '¡Exacto!', '¡Justo eso!', '¡Muy bien!', '¡Buena elección!', '¡Bien jugado!'];
  const L = {
    cat: (...a) => a.filter(Boolean).join(' '),
    seat: (seat, round) => `Ronda ${['Este', 'Sur', 'Oeste', 'Norte'][round]}: eres ${['Este', 'Sur', 'Oeste', 'Norte'][seat]}${seat === 0 ? ' (repartidor)' : ''}.`,
    op: k => OP[k],
    open: k => ['f.qdPr', 'f.qdG', 'f.faster', 'f.more'].includes(k),
    planGood: (op, pl, fast, open, use, ends) => `${op} ${pl}${fast}${open ? use : cap(use)}. ${ends.join(' ')}`,
    pl: (f, reqs) => `Arma ${F(f)} con ${reqs.map(tl).join(' ')}. `,
    'u.join': xs => xs.join('; '),
    'r.qd4': J => `Tus cuatro ${t(J)} cuentan aquí como dos parejas.`,
    'r.qdp': (J, q) => [`${t(J)} es una pareja: una de tus siete.`, `${t(J)} ya es una pareja hecha.`, `Tus dos ${t(J)} ya forman una de las siete parejas.`][q],
    'r.pung': J => `${t(J)} ya es un pung hecho.`,
    'r.pp': J => `Con otra ${t(J)}, esta pareja se vuelve pung.`,
    'r.kind': (J, k) => `${t(J)} es tu única ficha ${KIND1[k]}.`,
    'r.kpair': (J, k, g, r) => `${t(J)} está en tu pareja ${KIND1[k]} ${tl(g)}${rest(r)}.`,
    'r.kset': (J, k, g, r) => `${t(J)} está en tu combinación ${KIND1[k]} ${tl(g)}${rest(r)}.`,
    'r.req': (J, f, g, r) => `${t(J)} pertenece a ${tl(g)}, uno de los chows de ${F(f)}${rest(r)}.`,
    'r.grp': (J, g) => `${t(J)} está en ${grp(g)}.`,
    'r.hon': (J, f) => `${t(J)} es un honor, y ${F(f)} puede usarlo.`,
    'r.suit': (J, s) => `${t(J)} es de los ${KIND[s]} que estás juntando.`,
    'r.dyw': J => `${t(J)} es una ficha del 6 al 9.`,
    c: (k, d, f, kind) => { const D = st(d), N = F(f);
      switch (k) {
        case 'req': return `Si la descartas, rompes uno de los chows: para ${N} tu mano queda ${D}.`;
        case 'set': return `Si la descartas, rompes una combinación: para ${N} tu mano queda ${D}.`;
        case 'pair': return `Perderías tu pareja: para ${N} tu mano queda ${D}.`;
        case 'pp2': return `Rompe una pareja: para ${N} tu mano queda ${D}.`;
        case 'ta': return `Perderías una casi-combinación: para ${N} tu mano queda ${D}.`;
        case 'pung': return `Si rompes el pung, para ${N} tu mano queda ${D}.`;
        case 'pp': return `Perderías un futuro pung: para ${N} tu mano queda ${D}.`;
        case 'qdp': return `Descartar una pierde una pareja: para ${N} tu mano queda ${D}.`;
        case 'qd4': return `Romperlas pierde una pareja: para ${N} tu mano queda ${D}.`;
        case 'kind': return `Esa clase desaparecería: para ${N} tu mano queda ${D}.`;
        case 'kset': return `Rompe tu grupo ${KIND1[kind]}: para ${N} tu mano queda ${D}.`;
      }
      return `Si la descartas, para ${N} tu mano queda ${D}.`; },
    'w.tie0': (J, f, d, p, ap, A) => `Descartando ${t(J)} tu mano sigue ${st(d)} para ${F(f)}, pero solo ${fi(p)} lo hacen avanzar (${ap} si descartas ${or(A)}).`,
    'w.tie1': (d, p, f, ap, A) => `Tu mano sigue ${st(d)}, pero solo ${fi(p)} te acercan a ${F(f)} (${ap} si descartas ${or(A)}).`,
    'w.qdr': (J, w, n, m, A) => `Descartar ${t(J)} deja una espera única en ${ts(w)} con solo ${n} ${n === 1 ? 'restante' : 'restantes'} (${m} si descartas ${or(A)}).`,
    'w.qd0': (J, d, n, m, A) => `Descartando ${t(J)} tu mano sigue ${st(d)}, pero solo ${fi(n)} forman pareja (${m} con ${or(A)}).`,
    'w.qd1': (J, d, n) => `La ${t(J)} suelta forma pareja con cualquiera de 3 fichas. Si la descartas tu mano sigue ${st(d)}, pero te ${n === 1 ? 'queda' : 'quedan'} ${n}.`,
    'w.qd2': (J, n, d) => `Descartar ${t(J)} pierde sus 3 fichas de pareja: ${n === 1 ? 'queda' : 'quedan'} ${n} y tu mano sigue ${st(d)}.`,
    'w.own': (raw, f, d) => `Descartarla da forma de lista, pero las cuatro ${ts(raw)} están en tu propia mano: no hay victoria. ${F(f)}: ${st(d)}.`,
    'w.cheap': (ws, rx, tx, f, d) => `Descartarla deja tu mano lista, pero ${ts(ws)} con descarte vale solo ${rx} (${tx} con autorrobo). Para ${F(f)} tu mano queda ${st(d)}.`,
    'w.alt': (r, ar, A, f, d) => `Descartarla también deja tu mano lista, pero solo ${fi(r)} ${r === 1 ? 'gana' : 'ganan'} con descarte por 8 o más (${ar} con ${or(A)}). Para ${F(f)}: ${st(d)}.`,
    'w.qdfast': c => `Jugando a cuatro combinaciones y una pareja, sería la que sale; pero ${K.lc(c)}`,
    'w.fast1': (s, c) => `Es el descarte rápido (${st(s)}), pero ${K.lc(c)}`,
    'w.fast2': (n, c) => `Descartarla deja más fichas útiles (${n}), pero ${K.lc(c)}`,
    'w.keep1': (s, c) => `Descartándola, tu mano sigue ${st(s)}, pero ${K.lc(c)}`,
    'w.keep2': (s, f, d) => `La mano sigue ${st(s)}, pero para ${F(f)} tu mano queda ${st(d)}.`,
    'w.chowMid': (J, g, f, d) => `${t(J)} es el centro del chow ${tl(g)}; sin ella el chow se parte y para ${F(f)} tu mano queda ${st(d)}.`,
    'w.chowEnd': (J, g, r, f, d) => `Si descartas ${t(J)}, el chow ${tl(g)} se reduce a ${tl(r)} y para ${F(f)} tu mano queda ${st(d)}.`,
    'w.reqMid': (J, g, f, d) => `${t(J)} es el centro de ${tl(g)}, un chow de ${F(f)}; sin ella se parte en dos y tu mano queda ${st(d)}.`,
    'w.reqEnd': (J, g, r, f, d) => `Si descartas ${t(J)}, tu chow ${tl(g)} se reduce a ${tl(r)} y para ${F(f)} tu mano queda ${st(d)}.`,
    'w.reqEnd2': (J, g, r, f, d) => `Sin ${t(J)}, tu chow ${tl(g)} se queda en ${tl(r)} y para ${F(f)} tu mano queda ${st(d)}.`,
    'w.def': (J, c) => `${t(J)}: ${c}`,
    'u.qd3': x => `la tercera ${t(x)} sobra`,
    'u.qd1': x => `la ${t(x)} suelta no forma pareja`,
    'u.pph1': x => `la ${t(x)} suelta no forma pung`,
    'u.wmq': (x, k, g, p) => `${t(x)} sobra: ${p ? 'una pareja' : 'una combinación'} ${tl(g)} ya cubre los ${KIND[k]}`,
    'u.used': (x, n, f) => `una de tus ${n} ${t(x)} sobra para ${F(f)}`,
    'u.chows': x => `${t(x)} no encaja en ningún chow ni combinación`,
    'u.suits': (x, f) => `${t(x)} sirve para ${F(f)}, pero no se une a ninguna combinación`,
    'u.none': (x, f) => `${t(x)} no sirve para ${F(f)}`,
    'u.pph2': A => `las sueltas ${and(A)} no forman pung`,
    'u.pphRy': A => `rompe la espera abierta ${tl(A)} y quédate con las parejas: ninguna de las dos forma pung`,
    'u.qd2': (A, t3) => t3 ? `las terceras ${and(A)} sobran las dos` : `las sueltas ${and(A)} no forman pareja`,
    'f.tie': (T, d, f, p, a0, tp) => `Descartando ${t(T)} también tu mano sigue ${st(d)} para ${F(f)}, pero solo ${fi(tp)} lo hacen avanzar (${p} sin ${t(a0)}). `,
    'f.altA': (T, all, rx, tx) => `Descartar ${t(T)} deja una mano lista de cuatro combinaciones y una pareja (${P(all, 'ficha de espera', 'fichas de espera')}), pero vale solo ${rx} con descarte (${tx} con autorrobo). `,
    'f.quad': T => `Tus cuatro ${t(T)} cuentan como dos parejas, así que no hace falta descartar la cuarta. `,
    'f.qdS': (T, raw, n2, a0, w, all) => `Descartar ${t(T)} deja una espera única en ${ts(raw)} con ${n2} ${n2 === 1 ? 'restante' : 'restantes'}; descartar ${t(a0)} deja ${ts(w)} con ${all}. `,
    'f.qdPr': pr => pr ? 'Jugando a cuatro combinaciones y una pareja, romperías una pareja. Pero ' : 'Jugando a cuatro combinaciones y una pareja, descartarías otra cosa. Pero ',
    'f.qdG': (G, v) => `Jugando a cuatro combinaciones y una pareja, saldría ${t(G)}. Pero `,
    'f.own': G => `Descartar ${t(G)} parece dejar tu mano lista, pero todas las esperas están en tu propia mano. `,
    'f.cheap': (G, ws, rx, tx, v) => `Con ${t(G)} tu mano quedaría lista, pero ${ts(ws)} con descarte vale solo ${rx} (${tx} con autorrobo). `,
    'f.alt': (G, r) => `Con ${t(G)} también tu mano queda lista, pero solo ${fi(r)} ${r === 1 ? 'gana' : 'ganan'} con descarte por 8 o más. `,
    'f.faster': (G, s) => `Con ${t(G)} irías más rápido (${st(s)}), pero `,
    'f.more': (G, n, m) => `Con ${t(G)} quedan más fichas útiles (${n} contra ${m}), pero `,
    'e.qd2': r => `Descartes la que descartes, tu mano queda lista esperando la que conservas (${r === 1 ? 'queda' : 'quedan'} ${r}).`,
    'e.bad': (w, g, f) => `Esperas: ${ts(w)}; solo ${ts(g)} gana con ${F(f)} por 8 o más.`,
    'e.r': (v, f, w, r, mx) => [`Tu mano está lista para ${F(f)}: ${ts(w)}, con ${fi(r)} que ${r === 1 ? 'gana' : 'ganan'} con descarte por 8 o más.`, `Lista para ${F(f)} con ${ts(w)}: hasta ${mx} puntos.`, `Esperas ${ts(w)}: una victoria con ${F(f)}.`][v],
    'e.ish': (v, f, d) => `Para ${F(f)} tu mano está ${st(d)} (${d}-shanten).`,
    'e.plusR': (w, mx) => `Y tu mano ya está lista con ${ts(w)}, hasta ${mx} con descarte.`,
    'e.plusR0': (w, rx, tx) => `La mano está lista en forma, pero ${ts(w)} vale solo ${rx} con descarte (${tx} con autorrobo).`,
    'b.wmq': 'Una combinación o la pareja por clase. Busca una clase con más fichas de las que necesita.',
    'b.qd': 'Busca una ficha suelta o la tercera de tres, y conserva la espera con más fichas restantes.',
    'b.pph': 'Conserva las parejas y los pungs; encuentra la ficha que nunca será pung.',
    'b.blkX': f => `Fija los chows de ${F(f)} y luego busca la ficha repetida que no necesitarás.`,
    'b.blk': f => `Fija los chows de ${F(f)} y luego busca la ficha que no encaja en ningún sitio.`,
    'b.extra': f => `Divide la mano para ${F(f)} y encuentra la ficha que sobra.`,
    'b.loose': f => `Algunas fichas sirven para ${F(f)} y aun así no se unen a nada: encuentra una.`,
    'b.unfit': f => `Encuentra la ficha que no encaja en ${F(f)}.`,
    'y.first': (f, p) => `Ve a por ${F(f)} (${p} pts). Descarta la ficha que no necesitas.`,
    'y.hys': f => `Inclinándote por un palo para ${F(f)}, ¿qué sale?`, 'y.qys': () => 'Juntando un solo palo, ¿qué ficha sale?', 'y.pph': () => 'Cuatro pungs: ¿qué ficha no hace falta?',
    'y.wmq': () => 'Conservando las cinco clases, ¿qué ficha sale?', 'y.qd': () => 'Siete parejas: ¿qué ficha sale?', 'y.dyw': () => 'Solo del 6 al 9: ¿qué ficha sale?',
    'y.chows': f => `¿Qué chows forman ${F(f)}? Descarta una ficha.`,
    'y.s1': f => `Esta mano también puede ir a por ${F(f)}. ¿Qué ficha sale?`, 'y.s2': f => `¿Qué descarte te acerca más a ${F(f)}?`, 'y.s3': f => `Divide la mano según ${F(f)}. ¿Qué ficha sobra?`, 'y.s4': f => `¿Qué ficha no necesita ${F(f)}?`,
    'z.s0': '¿Qué ficha necesitas menos? Descártala.', 'z.s1': 'Descarta la ficha que hace avanzar tu mano más rápido.', 'z.s2': '¿Qué sale de esta mano?', 'z.s3': '¿Qué descarte deja tu mano más cerca de estar lista?', 'z.s4': '¿Qué descartas aquí?',
    'v.a': (sd, d, k) => `${isS(sd)}; descartarla ${brk(sd)} y tu mano queda ${st(d)} (${keep(k)}).`,
    'v.b': (sd, d) => `${isS(sd)}, así que soltarla ${brk(sd)}: tu mano queda ${st(d)}.`,
    'v.c': (sd, d) => `Descartar ${t(sd.J)} ${brk(sd)} y aleja tu mano de estar lista (${st(d)}).`,
    'v.lone': (J, d, k) => `${t(J)} parece suelta, pero descartarla deja tu mano ${st(d)} (${keep(k)}).`,
    'v.s0': (J, k, n, u) => `Con ${t(J)} tu mano sigue ${st(k.d)}, pero con solo ${uk(n, k.r)} (${u} si descartas ${or(k.A)}).`,
    'v.s1': (sd, J, k, n, df) => `${sd ? isS(sd) + '. ' : `${t(J)}: `}Descartándola, tu mano sigue ${st(k.d)}, pero ${or(k.A)} deja ${df} más.`,
    'm.same': (J, n, u, r) => `${t(J)} está cerca, pero deja ${uk(n, r)} frente a ${u}.`,
    'm.worse': (J, d) => `Descartar ${t(J)} deja tu mano ${st(d)}.`,
    'h.vw': (i, Kp, C, kn, f2) => { const KN = { d: 'un dragón', r: 'el viento de la ronda', s: 'tu viento de asiento' }[kn];
      return [`${t(Kp)} y ${t(C)} son honores sueltos, pero ${t(Kp)} es ${KN}: como pung da ${F(f2)} (2). ${t(C)} es un viento ajeno, que como pung vale solo 1, así que sale primero.`,
        `Las mismas fichas útiles, distinto valor: ${KN} ${t(Kp)} da ${F(f2)} (2) como pung; el viento ajeno ${t(C)}, solo 1. Quédate con ${t(Kp)}.`][i]; },
    'h.vwWhy': (Kp, kn, f2) => `${t(Kp)} está igual de suelta, pero es ${{ d: 'un dragón', r: 'el viento de la ronda', s: 'tu viento de asiento' }[kn]}: un pung sumaría ${F(f2)} (2), así que consérvala.`,
    'h.e1two': (A, v) => [`${and(A)} son honores sueltos: puede salir cualquiera.`, `Dos honores sueltos: ${and(A)} necesitan dos más cada uno, así que puede salir cualquiera.`][v],
    'h.e1one': (T, v) => [`${t(T)} es un honor suelto: necesita dos iguales para formar una combinación.`, `Los honores no forman chows, así que la ${t(T)} suelta es la ficha menos útil.`, `${t(T)} no conecta con nada. Suéltala en vez de esperar a que se repita.`, `Una ficha numérica tiene vecinas; el honor ${t(T)} solo hace pareja consigo mismo.`][v],
    'h.e2mid': (J, pen, a0) => `Hasta el extremo ${t(J)} cuenta cuando forma la espera de borde ${tl(pen)}; aporta más que la ${t(a0)} suelta, así que esta vez sale la del centro.`,
    'm.e2': (J, n, a0, u, r) => `Descartar ${t(J)} deja ${uk(n, r)} (${u} si descartas ${t(a0)}).`,
    'h.e2pen': (a0, pen, need, J, nn, rs, v) => [`${t(a0)} es el extremo de una espera de borde que acepta una sola clase; la ${t(J)} suelta aún cabe en ${nn} chows (${rs.join(', ')}), así que el borde sale primero.`, `Una espera de borde es estrecha aunque esté conectada: descarta ${t(a0)} y quédate con ${t(J)}, que cabe en ${nn} chows.`][v],
    'h.e2lone': (a0, J, an, edge, tn, rs, nn, v) => [`${t(a0)} y ${t(J)} están sueltas, pero el ${an} solo entra en ${edge}, mientras que el ${tn} entra en ${rs.join(', ')}.`, `El extremo ${t(a0)} solo forma ${edge}; ${t(J)} puede formar ${rs.join(', ')}.`, `Entre dos sueltas, sale primero el extremo: ${t(a0)} solo cabe en ${edge}, ${t(J)} cabe en ${rs.join(', ')}.`][v],
    'h.e3': (b, r, J, v) => [`Rompiste ${grp(b)} y conservaste ${grp(r)}. Descartar ${t(J)} rompería esa espera abierta.`, `${cap(grp(b))} acepta una sola clase; descartar ${t(J)} rompería ${grp(r)}, que acepta dos.`, `La espera abierta ${tl(r.ts)} acepta dos clases, así que ${t(J)} se queda y sale ${grp(b)}.`][v],
    'm.e3a': (a0, u, J, n, r) => `Descartar ${t(a0)} deja ${uk(u, r)}; descartar ${t(J)}, ${n}.`,
    'm.e3b': (a0, u, s0, n0, J, n, r) => `Descartar ${t(a0)} deja ${uk(u, r)}; la siguiente mejor, ${t(s0)}, deja ${n0}, y ${t(J)} (que rompe la espera abierta), ${n}.`,
    'h.e4r': (a0, sd, v) => [`No hay fichas sueltas, pero contando una por una, ${t(a0)} deja tu mano lista.`, `${sd ? isS(sd) : `${t(a0)} está dentro de una forma`}, y aun así descartarla deja tu mano lista.`][v],
    'h.e4o': (a0, d, f, sd, v) => [`Aquí no hay sueltas, así que cuenta el shanten: descartando ${t(a0)} tu mano sigue ${st(d)}.`, `${sd ? isS(sd) : `${t(a0)} está dentro de una forma`}, y aun así descartándola, tu mano sigue ${st(d)}; cualquier otro descarte te atrasa.`, `Cuenta ficha por ficha: solo ${t(a0)} mantiene tu mano ${st(d)}.`][v],
    'h.e4n': (a0, d, f, sd, v) => [`Aquí no hay sueltas, así que cuenta el shanten: descartando ${t(a0)} tu mano sigue ${st(d)}.`, `${sd ? isS(sd) : `${t(a0)} está dentro de una forma`}, y aun así descartándola, tu mano sigue ${st(d)}.`, `Cuenta ficha por ficha: con ${t(a0)} tu mano sigue ${st(d)} y con más fichas útiles.`][v],
    'h.e5s': (sd, J, lost, more, a0, v) => { const m = lost.length > 1 || more, Ls = ts(lost) + (more ? ' y otras' : '');
      return [`${isS(sd)}, así que si descartas ${t(J)}, ${Ls} ya no ${m ? 'ayudan' : 'ayuda'}. Descartar ${t(a0)} mantiene la mano más amplia.`, `Mira las formas: ${isS(sd)}, esperando ${Ls}. Consérvala y descarta ${t(a0)}.`][v]; },
    'h.e5n': (a0, J, r, d, lost, more, nk, nkB, sd, v) => { const m = lost.length > 1 || more, Ls = ts(lost) + (more ? ' y otras' : '');
      return [`Con ${t(a0)} y con ${t(J)} tu mano sigue ${st(d)}, pero sin ${t(J)}, ${Ls} ya no ${m ? 'ayudan' : 'ayuda'}.`, `Misma distancia, así que compara las fichas útiles: descartar ${t(a0)} deja ${nk} clases útiles; descartar ${t(J)}, solo ${nkB}.`, `${sd ? isS(sd) + ', y es la ficha' : `${t(J)} es la ficha`} que hace útiles ${Ls}. Mismo shanten, pero descartar ${t(a0)} mantiene la mano más amplia.`][v]; },
    'm.e5': (a0, u, J, n, v) => [`Fichas útiles: ${u} descartando ${t(a0)}, ${n} descartando ${t(J)}.`, `${P(u, 'ficha útil', 'fichas útiles')} frente a ${n}: ${u - n} más.`][v],
    'n.low': (w, low) => `Esperas: ${ts(w)}. Pero ${ts(low)} con descarte no llega a 8: espera un autorrobo o una forma mejor.`,
    'n.wait': (w, u) => `Tu mano está lista, esperando ${ts(w)}: ${fi(u)}.`,
    'n.i': (A, d, f, u, v) => [`Descartando ${or(A)} tu mano sigue ${st(d)}, con ${uk(u, false)}.`, `Tras descartar ${or(A)}, ${fi(u)} ${u === 1 ? 'ayuda' : 'ayudan'}.`, `Descarta ${or(A)}: tu mano está ${st(d)} y ${fi(u)} te hacen avanzar.`][v],
    'n.e4': (a0, u, v) => [`Tras descartar ${t(a0)}, ${fi(u)} ${u === 1 ? 'ayuda' : 'ayudan'}.`, `Descarta ${t(a0)} y ${fi(u)} te hacen avanzar.`][v],
    'n.short': d => `Tu mano está ${st(d)}.`,
    'p1.title': 'A por Half Flush', 'p1.point': 'Un palo más honores: 6 puntos',
    'p1.i0': 'Half Flush usa un solo palo más honores. Vale 6 puntos: suma un Dragon Pung (2), Concealed Hand (2, con descarte) o Fully Concealed Hand (4, con autorrobo) para llegar a 8.',
    'p1.i1': 'Los otros palos no sirven. Elige el palo del que más tienes y descarta primero los demás.',
    'p2.title': 'A por Full Flush', 'p2.point': 'Un solo palo: 24 puntos',
    'p2.i0': 'Full Flush usa un solo palo, sin honores, y vale unos grandes 24 puntos.', 'p2.i1': 'Descarta los otros palos y los honores, y junta un solo palo.',
    'p3.title': 'A por All Pungs', 'p3.point': 'Cuatro pungs: 6 puntos',
    'p3.i0': 'All Pungs: cuatro pungs y una pareja, sin chows. 6 puntos; búscalo cuando tengas muchas parejas.', 'p3.i1': 'Conserva las parejas y descarta las sueltas.',
    'p4.title': 'A por All Types', 'p4.point': 'Caracteres, Círculos, Bambúes, un viento y un dragón: 6 puntos',
    'p4.i0': 'All Types usa las cinco clases: Caracteres, Círculos, Bambúes, un viento y un dragón; una combinación o la pareja en cada una. Vale 6, así que necesitas 2 más (un Dragon Pung, Concealed Hand…).',
    'p4.i1': 'Si una clase tiene una sola ficha, consérvala. Descarta de una clase que tenga más de las que necesita.',
    'p5.title': 'A por Mixed Triple Chow', 'p5.point': 'El mismo chow en los tres palos: 8 puntos',
    'p5.i0': 'Mixed Triple Chow: el mismo chow en los tres palos, como [1m 2m 3m 1p 2p 3p 1s 2s 3s]. ¡Solo eso ya vale 8 puntos!', 'p5.i1': 'Mira qué número está más cerca y descarta lo que no encaja.',
    'p6.title': 'A por Mixed Straight', 'p6.point': '123, 456 y 789 en tres palos distintos: 8 puntos',
    'p6.i0': 'Mixed Straight: 123, 456 y 789, uno en cada palo. ¡8 puntos!', 'p6.i1': 'Decide qué palo lleva cada chow y descarta las fichas que no usarás.',
    'p7.title': 'A por Pure Straight', 'p7.point': '123, 456 y 789 en un palo: 16 puntos',
    'p7.i0': 'Pure Straight: 123, 456 y 789, todos en un mismo palo. Unos grandes 16 puntos.', 'p7.i1': 'Junta uno de cada del 1 al 9 en ese palo. Con fichas repetidas, mira si la última combinación o la pareja las necesita antes de descartar una.',
    'p8.title': 'A por Seven Pairs', 'p8.point': 'Siete parejas: 24 puntos',
    'p8.i0': 'Seven Pairs: siete parejas, ¡24 puntos! No hacen falta combinaciones, así que búscalo cuando tengas muchas parejas.', 'p8.i1': 'En las reglas oficiales chinas, cuatro iguales cuentan como dos parejas (a diferencia del riichi). Las sueltas sobran, y también la tercera de tres.',
    'p9.title': 'A por Mixed Shifted Chows', 'p9.point': 'Chows en tres palos, cada uno un paso más alto: 6 puntos',
    'p9.i0': 'Mixed Shifted Chows: un chow en cada palo, cada uno un paso más alto, como [2m 3m 4m 3p 4p 5p 4s 5s 6s]. Vale 6: suma Concealed Hand (2) o All Chows (2) para llegar a 8.',
    'p9.i1': 'A diferencia de Mixed Triple Chow, los números suben de uno en uno. Busca los tres chows más cercanos y descarta lo que no encaja.',
    'p10.title': 'A por Pure Shifted Chows', 'p10.point': 'Tres chows escalonados en un palo: 16 puntos',
    'p10.i0': 'Pure Shifted Chows: tres chows en un palo, cada uno un paso (o dos) más alto, como [1m 2m 3m 2m 3m 4m 3m 4m 5m]. ¡Unos grandes 16 puntos!',
    'p10.i1': 'Las fichas repetidas suelen pertenecer a los chows superpuestos. Consérvalas y descarta lo que no encaja.',
    'p11.title': 'A por Upper Four', 'p11.point': 'Solo del 6 al 9: 12 puntos',
    'p11.i0': 'Upper Four usa solo las fichas numéricas 6, 7, 8 y 9: sin honores ni nada del 5 para abajo. Vale 12.', 'p11.i1': 'Cualquier palo vale. Descarta las fichas del 5 para abajo y los honores.',
    'e1.title': 'Primero los honores sueltos', 'e1.point': 'Un honor suelto es difícil de usar', 'e1.bad': 'Busca un honor del que tengas solo una ficha.', 'e1.say': '¿Algún honor suelto? Descarta la ficha menos útil.',
    'e1.i0': 'Antes de decidir un fan, simplemente haz avanzar la mano. Los honores no forman chows, así que un honor suelto es la ficha menos útil.',
    'e1.i1': 'A una ficha de tener la mano lista se le llama "1-shanten"; a dos, "2-shanten". Aquí contamos para cuatro combinaciones y una pareja.',
    'e2.title': 'Los extremos antes que el centro', 'e2.point': 'Un 1 o un 9 entra en un solo chow', 'e2.bad': 'Compara las fichas numéricas sueltas y encuentra el 1 o el 9.', 'e2.say': 'Dos fichas numéricas sueltas. ¿Cuál sale primero?',
    'e2.i0': 'Un 1 o un 9 cabe en un solo chow (123 o 789). Con dos fichas sueltas, suelta la del extremo antes que la del centro.',
    'e3.title': 'Conserva las esperas abiertas', 'e3.point': 'Una espera abierta acepta 8 fichas; una cerrada, 4', 'e3.bad': 'Busca una forma cerrada o de borde y rompe la que acepta menos fichas.', 'e3.say': 'Una espera abierta o una cerrada: ¿cuál rompes?',
    'e3.i0': '[4p 5p], una espera abierta, forma chow con cualquier 3p o 6p: 8 fichas. [4p 6p] o [1p 2p] aceptan una sola clase: 4 fichas. Conserva las formas más amplias.',
    'e4.title': 'Lo más cerca de estar lista', 'e4.point': 'Cuenta el shanten', 'e4.bad': 'Para cada ficha, cuenta el shanten después de descartarla.', 'e4.say': 'Aquí no hay fichas sueltas. Cuenta el shanten y descarta una.',
    'e4.i0': 'Cuando ninguna ficha está suelta, todas están en alguna forma. Cuenta el shanten (fichas que le faltan a la mano para estar lista) tras cada descarte y elige la que lo deja más bajo.',
    'e5.title': 'En empate, mandan las fichas útiles', 'e5.point': 'Compara cuántas fichas ayudan', 'e5.bad': 'Compara cuántas clases y fichas te hacen avanzar tras cada descarte.', 'e5.say': 'Cualquier descarte deja la misma distancia. ¿Cuál deja más fichas útiles?',
    'e5.i0': 'Si cualquier descarte deja el mismo shanten, compara cuántas fichas útiles te harían avanzar.',
  };
  return L;
};
