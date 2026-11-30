// Português: termos de i18n/pt.js (chow・pung・kong, par, Caracteres・Círculos・Bambus, honras, pronto, esperas, com descarte・compra própria, pontos, peças). Trata por «você», tom amigável.
module.exports = K => {
  const { F, t, tl, ts, list, cap } = K;
  const P = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const pc = n => P(n, 'peça', 'peças');
  const NW = ['', 'uma', 'duas', 'três', 'quatro'];
  const st = d => d <= 0 ? 'pronto' : `a ${NW[d]} ${d === 1 ? 'peça' : 'peças'} de ficar pronto`;
  const or = xs => list(xs.map(t), ' ou '), and = xs => list(xs.map(t), ' e ');
  const KIND = ['Caracteres', 'Círculos', 'Bambus', 'ventos', 'dragões'];
  const grp = g => ({ pung: 'o pung', chow: 'o chow', pair: 'o par', pp: 'o par', ta: g.ry ? 'a espera aberta' : 'a espera de ponta', ka: 'a espera fechada' })[g.g] + ' ' + tl(g.ts);
  const em = g => grp(g).replace(/^o /, 'no ').replace(/^a /, 'na ');
  const rest = r => r && r.length ? ` (${tl(r)} completa)` : '';
  const isS = sd => ({ pung: () => `${t(sd.J)} está num pung`, pair: () => `${t(sd.J)} faz parte de um par`, mid: () => `${t(sd.J)} é o meio do chow ${tl(sd.ts)}`, end: () => `${t(sd.J)} é uma ponta do chow ${tl(sd.ts)}`,
    ry: () => `${t(sd.J)} está na espera aberta ${tl(sd.ts)}`, pe: () => `${t(sd.J)} está na espera de ponta ${tl(sd.ts)}`, ka: () => `${t(sd.J)} está na espera fechada ${tl(sd.ts)}` })[sd.k]();
  const brk = sd => ({ pung: () => 'desfaz um pung', pair: () => 'desfaz um par', mid: () => 'parte o chow', end: () => `deixa só ${tl(sd.rest || [])}`, ry: () => 'desfaz uma espera aberta', pe: () => 'perde uma espera de ponta', ka: () => 'perde uma espera fechada' })[sd.k]();
  const uk = (n, r) => r ? P(n, 'peça vencedora', 'peças vencedoras') : P(n, 'peça útil', 'peças úteis');
  const keep = k => k.r ? `com ${or(k.A)} você fica pronto` : `com ${or(k.A)} você continua ${st(k.d)}`;
  const OP = ['Certo!', 'Exato!', 'Na mosca!', 'Muito bem!', 'Boa escolha!', 'Bem jogado!'];
  const W = ['Leste', 'Sul', 'Oeste', 'Norte'];
  const L = {
    cat: (...a) => a.filter(Boolean).join(' '),
    seat: (seat, round) => `Rodada ${W[round]}: você é ${W[seat]}${seat === 0 ? ' (dealer)' : ''}.`,
    op: k => OP[k],
    open: k => ['f.qdPr', 'f.qdG', 'f.faster', 'f.more'].includes(k),
    planGood: (op, pl, fast, open, use, ends) => `${op} ${pl}${fast}${open ? use : cap(use)}. ${ends.join(' ')}`,
    pl: (f, reqs) => `Monte ${F(f)} com ${reqs.map(tl).join(' ')}. `,
    'u.join': xs => xs.join('; '),
    'r.qd4': J => `Suas quatro ${t(J)} contam aqui como dois pares.`,
    'r.qdp': (J, q) => [`${t(J)} é um par: um dos seus sete.`, `${t(J)} já é um par completo.`, `Suas duas ${t(J)} já formam um dos sete pares.`][q],
    'r.pung': J => `${t(J)} já é um pung completo.`,
    'r.pp': J => `Mais uma ${t(J)} e este par vira pung.`,
    'r.kind': (J, k) => `${t(J)} é sua única peça de ${KIND[k]}.`,
    'r.kpair': (J, k, g, r) => `${t(J)} está no seu par de ${KIND[k]} ${tl(g)}${rest(r)}.`,
    'r.kset': (J, k, g, r) => `${t(J)} está na sua combinação de ${KIND[k]} ${tl(g)}${rest(r)}.`,
    'r.req': (J, f, g, r) => `${t(J)} pertence a ${tl(g)}, um dos chows de ${F(f)}${rest(r)}.`,
    'r.grp': (J, g) => `${t(J)} está ${em(g)}.`,
    'r.hon': (J, f) => `${t(J)} é uma honra, e ${F(f)} pode usá-la.`,
    'r.suit': (J, s) => `${t(J)} é dos ${KIND[s]} que você está juntando.`,
    'r.dyw': J => `${t(J)} é uma peça de 6 a 9.`,
    c: (k, d, f, kind) => { const D = st(d), N = F(f);
      switch (k) {
        case 'req': return `Isso quebra um dos chows: para ${N}, você fica ${D}.`;
        case 'set': return `Isso quebra uma combinação: para ${N}, você fica ${D}.`;
        case 'pair': return `Você perderia seu par: para ${N}, você fica ${D}.`;
        case 'pp2': return `Isso desfaz um par: para ${N}, você fica ${D}.`;
        case 'ta': return `Você perderia uma quase-combinação: para ${N}, você fica ${D}.`;
        case 'pung': return `Desfazer o pung deixa você ${D} para ${N}.`;
        case 'pp': return `Você perderia um futuro pung: para ${N}, você fica ${D}.`;
        case 'qdp': return `Descartar uma perde um par: para ${N}, você fica ${D}.`;
        case 'qd4': return `Desfazê-las perde um par: para ${N}, você fica ${D}.`;
        case 'kind': return `Esse tipo sumiria: para ${N}, você fica ${D}.`;
        case 'kset': return `Isso desfaz seu grupo de ${KIND[kind]}: para ${N}, você fica ${D}.`;
      }
      return `Assim você fica ${D} para ${N}.`; },
    'w.tie0': (J, f, d, p, ap, A) => `Descartando ${t(J)}, você continua ${st(d)} para ${F(f)}, mas só ${pc(p)} o fazem avançar (${ap} descartando ${or(A)}).`,
    'w.tie1': (d, p, f, ap, A) => `Você continua ${st(d)}, mas só ${pc(p)} te aproximam de ${F(f)} (${ap} se descartar ${or(A)}).`,
    'w.qdr': (J, w, n, m, A) => `Descartar ${t(J)} deixa uma espera única em ${ts(w)} com só ${n} ${n === 1 ? 'restante' : 'restantes'} (${m} se descartar ${or(A)}).`,
    'w.qd0': (J, d, n, m, A) => `Descartando ${t(J)}, você continua ${st(d)}, mas só ${pc(n)} formam par (${m} com ${or(A)}).`,
    'w.qd1': (J, d, n) => `A ${t(J)} solta forma par com qualquer uma de 3 peças. Descartando-a você continua ${st(d)}, mas ${n === 1 ? 'resta' : 'restam'} ${n}.`,
    'w.qd2': (J, n, d) => `Descartar ${t(J)} perde suas 3 peças de par: ${n === 1 ? 'resta' : 'restam'} ${n}, e você continua ${st(d)}.`,
    'w.own': (raw, f, d) => `Descartá-la dá forma de pronto, mas as quatro ${ts(raw)} estão na sua própria mão: não há vitória. ${F(f)}: ${st(d)}.`,
    'w.cheap': (ws, rx, tx, f, d) => `Descartá-la deixa você pronto, mas ${ts(ws)} com descarte vale só ${rx} (${tx} com compra própria). Para ${F(f)}, você fica ${st(d)}.`,
    'w.alt': (r, ar, A, f, d) => `Descartá-la também deixa você pronto, mas só ${pc(r)} ${r === 1 ? 'vence' : 'vencem'} com descarte por 8 ou mais (${ar} com ${or(A)}). Para ${F(f)}: ${st(d)}.`,
    'w.qdfast': c => `Jogando por quatro combinações e um par, seria ela a sair — mas ${K.lc(c)}`,
    'w.fast1': (s, c) => `É o descarte rápido (${st(s)}), mas ${K.lc(c)}`,
    'w.fast2': (n, c) => `Descartá-la deixa mais peças úteis (${n}), mas ${K.lc(c)}`,
    'w.keep1': (s, c) => `Descartando-a você continua ${st(s)}, mas ${K.lc(c)}`,
    'w.keep2': (s, f, d) => `A mão continua ${st(s)}, mas para ${F(f)} você fica ${st(d)}.`,
    'w.chowMid': (J, g, f, d) => `${t(J)} é o meio do chow ${tl(g)}; sem ela o chow se parte e, para ${F(f)}, você fica ${st(d)}.`,
    'w.chowEnd': (J, g, r, f, d) => `Descarte ${t(J)} e o chow ${tl(g)} encolhe para ${tl(r)}: para ${F(f)}, você fica ${st(d)}.`,
    'w.reqMid': (J, g, f, d) => `${t(J)} é o meio de ${tl(g)}, um chow de ${F(f)}; sem ela, ele se parte em dois e você fica ${st(d)}.`,
    'w.reqEnd': (J, g, r, f, d) => `Descarte ${t(J)} e seu chow ${tl(g)} encolhe para ${tl(r)}: para ${F(f)}, você fica ${st(d)}.`,
    'w.reqEnd2': (J, g, r, f, d) => `Sem ${t(J)}, seu chow ${tl(g)} encolhe para ${tl(r)} e, para ${F(f)}, você fica ${st(d)}.`,
    'w.def': (J, c) => `${t(J)}: ${c}`,
    'u.qd3': x => `a terceira ${t(x)} sobra`,
    'u.qd1': x => `a ${t(x)} solta não forma par`,
    'u.pph1': x => `a ${t(x)} solta não forma pung`,
    'u.wmq': (x, k, g, p) => `${t(x)} sobra: ${p ? 'um par' : 'uma combinação'} ${tl(g)} já cobre os ${KIND[k]}`,
    'u.used': (x, n, f) => `uma das suas ${n} ${t(x)} sobra para ${F(f)}`,
    'u.chows': x => `${t(x)} não cabe em nenhum chow nem combinação`,
    'u.suits': (x, f) => `${t(x)} serve para ${F(f)}, mas não se junta a nenhuma combinação`,
    'u.none': (x, f) => `${t(x)} não serve para ${F(f)}`,
    'u.pph2': A => `as soltas ${and(A)} não formam pung`,
    'u.pphRy': A => `desfaça a espera aberta ${tl(A)} e fique com os pares: nenhuma das duas forma pung`,
    'u.qd2': (A, t3) => t3 ? `as terceiras ${and(A)} sobram as duas` : `as soltas ${and(A)} não formam par`,
    'f.tie': (T, d, f, p, a0, tp) => `Descartando ${t(T)}, você também continua ${st(d)} para ${F(f)}, mas só ${pc(tp)} o fazem avançar (${p} sem ${t(a0)}). `,
    'f.altA': (T, all, rx, tx) => `Descartar ${t(T)} deixa uma mão pronta de quatro combinações e um par (${P(all, 'peça de espera', 'peças de espera')}), mas ela vale só ${rx} com descarte (${tx} com compra própria). `,
    'f.quad': T => `Suas quatro ${t(T)} contam como dois pares, então não precisa descartar a quarta. `,
    'f.qdS': (T, raw, n2, a0, w, all) => `Descartar ${t(T)} deixa uma espera única em ${ts(raw)} com ${n2} ${n2 === 1 ? 'restante' : 'restantes'}; descartar ${t(a0)} deixa ${ts(w)} com ${all}. `,
    'f.qdPr': pr => pr ? 'Jogando por quatro combinações e um par, você desfaria um par. Mas ' : 'Jogando por quatro combinações e um par, você descartaria outra coisa. Mas ',
    'f.qdG': (G, v) => `Jogando por quatro combinações e um par, ${t(G)} sairia. Mas `,
    'f.own': G => `Descartar ${t(G)} parece deixar você pronto, mas todas as esperas estão na sua própria mão. `,
    'f.cheap': (G, ws, rx, tx, v) => `Com ${t(G)} você ficaria pronto, mas ${ts(ws)} com descarte vale só ${rx} (${tx} com compra própria). `,
    'f.alt': (G, r) => `Com ${t(G)} você também fica pronto, mas só ${pc(r)} ${r === 1 ? 'vence' : 'vencem'} com descarte por 8 ou mais. `,
    'f.faster': (G, s) => `Com ${t(G)} seria mais rápido (${st(s)}), mas `,
    'f.more': (G, n, m) => `Com ${t(G)} sobram mais peças úteis (${n} contra ${m}), mas `,
    'e.qd2': r => `Qualquer uma que você descarte, fica pronto esperando a que guardar (${r === 1 ? 'resta' : 'restam'} ${r}).`,
    'e.bad': (w, g, f) => `Esperas: ${ts(w)}; só ${ts(g)} vence com ${F(f)} por 8 ou mais.`,
    'e.r': (v, f, w, r, mx) => [`Você está pronto para ${F(f)}: ${ts(w)}, com ${pc(r)} que ${r === 1 ? 'vence' : 'vencem'} com descarte por 8 ou mais.`, `Pronto para ${F(f)} em ${ts(w)}: até ${mx} pontos.`, `Esperando ${ts(w)}: uma vitória com ${F(f)}.`][v],
    'e.ish': (v, f, d) => `Para ${F(f)}, você está ${st(d)} (${d}-shanten).`,
    'e.plusR': (w, mx) => `E você já está pronto em ${ts(w)}, até ${mx} com descarte.`,
    'e.plusR0': (w, rx, tx) => `A mão está pronta na forma, mas ${ts(w)} vale só ${rx} com descarte (${tx} com compra própria).`,
    'b.wmq': 'Uma combinação ou o par por tipo. Procure um tipo com mais peças do que precisa.',
    'b.qd': 'Procure uma peça solta ou a terceira de três — e guarde a espera com mais peças restantes.',
    'b.pph': 'Guarde os pares e os pungs; encontre a peça que nunca vai virar pung.',
    'b.blkX': f => `Defina os chows de ${F(f)} e depois encontre a peça repetida de que você não vai precisar.`,
    'b.blk': f => `Defina os chows de ${F(f)} e depois encontre a peça que não cabe em lugar nenhum.`,
    'b.extra': f => `Divida a mão para ${F(f)} e encontre a peça que sobra.`,
    'b.loose': f => `Algumas peças servem para ${F(f)} e mesmo assim não se juntam a nada — encontre uma.`,
    'b.unfit': f => `Encontre a peça que não cabe em ${F(f)}.`,
    'y.first': (f, p) => `Vá de ${F(f)} (${p} pts). Descarte a peça de que você não precisa.`,
    'y.hys': f => `Puxando para um naipe para ${F(f)}, o que sai?`, 'y.qys': () => 'Juntando um só naipe, qual peça sai?', 'y.pph': () => 'Quatro pungs: qual peça não é necessária?',
    'y.wmq': () => 'Mantendo os cinco tipos, qual peça sai?', 'y.qd': () => 'Sete pares: qual peça sai?', 'y.dyw': () => 'Só de 6 a 9: qual peça sai?',
    'y.chows': f => `Quais chows formam ${F(f)}? Descarte uma peça.`,
    'y.s1': f => `Esta mão também pode ir de ${F(f)}. Qual peça sai?`, 'y.s2': f => `Qual descarte deixa ${F(f)} mais perto?`, 'y.s3': f => `Divida a mão no formato de ${F(f)}. Qual peça sobra?`, 'y.s4': f => `De qual peça ${F(f)} não precisa?`,
    'z.s0': 'De qual peça você menos precisa? Descarte-a.', 'z.s1': 'Descarte a peça que faz sua mão avançar mais rápido.', 'z.s2': 'O que sai desta mão?', 'z.s3': 'Qual descarte deixa você mais perto de ficar pronto?', 'z.s4': 'O que você descarta aqui?',
    'v.a': (sd, d, k) => `${isS(sd)}; descartá-la ${brk(sd)} e deixa você ${st(d)} (${keep(k)}).`,
    'v.b': (sd, d) => `${isS(sd)}, então soltá-la ${brk(sd)}: ${st(d)}.`,
    'v.c': (sd, d) => `Descartar ${t(sd.J)} ${brk(sd)} e afasta você de ficar pronto (${st(d)}).`,
    'v.lone': (J, d, k) => `${t(J)} parece solta, mas descartá-la deixa você ${st(d)} (${keep(k)}).`,
    'v.s0': (J, k, n, u) => `Com ${t(J)} você continua ${st(k.d)}, mas com só ${uk(n, k.r)} (${u} descartando ${or(k.A)}).`,
    'v.s1': (sd, J, k, n, df) => `${sd ? isS(sd) + '. ' : `${t(J)}: `}Descartando-a você continua ${st(k.d)}, mas ${or(k.A)} deixa ${df} a mais.`,
    'm.same': (J, n, u, r) => `${t(J)} chega perto, mas deixa ${uk(n, r)} contra ${u}.`,
    'm.worse': (J, d) => `Descartar ${t(J)} deixa você ${st(d)}.`,
    'h.vw': (i, Kp, C, kn, f2) => { const KN = { d: 'um dragão', r: 'o vento da rodada', s: 'seu vento de assento' }[kn];
      return [`${t(Kp)} e ${t(C)} são honras soltas, mas ${t(Kp)} é ${KN}: como pung, vale ${F(f2)} (2). ${t(C)} é um vento convidado, que como pung vale só 1, então sai primeiro.`,
        `Mesmas peças úteis, valor diferente: ${KN} ${t(Kp)} dá ${F(f2)} (2) como pung; o vento convidado ${t(C)}, só 1. Fique com ${t(Kp)}.`][i]; },
    'h.vwWhy': (Kp, kn, f2) => `${t(Kp)} está igualmente solta, mas é ${{ d: 'um dragão', r: 'o vento da rodada', s: 'seu vento de assento' }[kn]}: um pung somaria ${F(f2)} (2), então guarde-a.`,
    'h.e1two': (A, v) => [`${and(A)} são honras soltas: qualquer uma pode sair.`, `Duas honras soltas: ${and(A)} precisam de mais duas cada, então qualquer uma pode sair.`][v],
    'h.e1one': (T, v) => [`${t(T)} é uma honra solta: precisa de mais duas iguais para formar uma combinação.`, `Honras não formam chows, então a ${t(T)} solta é a peça menos útil.`, `${t(T)} não se liga a nada. Solte-a em vez de esperar que se repita.`, `Uma peça numérica tem vizinhas; a honra ${t(T)} só faz par consigo mesma.`][v],
    'h.e2mid': (J, pen, a0) => `Até a peça da ponta ${t(J)} conta quando forma a espera de ponta ${tl(pen)}; ela rende mais que a ${t(a0)} solta, então desta vez sai a do meio.`,
    'm.e2': (J, n, a0, u, r) => `Descartar ${t(J)} deixa ${uk(n, r)} (${u} descartando ${t(a0)}).`,
    'h.e2pen': (a0, pen, need, J, nn, rs, v) => [`${t(a0)} é a ponta de uma espera de ponta que aceita um só tipo; a ${t(J)} solta ainda cabe em ${nn} chows (${rs.join(', ')}), então a ponta sai primeiro.`, `Uma espera de ponta é estreita mesmo ligada: descarte ${t(a0)} e fique com ${t(J)}, que cabe em ${nn} chows.`][v],
    'h.e2lone': (a0, J, an, edge, tn, rs, nn, v) => [`${t(a0)} e ${t(J)} estão soltas, mas o ${an} só entra em ${edge}, enquanto o ${tn} entra em ${rs.join(', ')}.`, `A ponta ${t(a0)} só forma ${edge}; ${t(J)} pode formar ${rs.join(', ')}.`, `Entre duas soltas, a ponta sai primeiro: ${t(a0)} só cabe em ${edge}, ${t(J)} cabe em ${rs.join(', ')}.`][v],
    'h.e3': (b, r, J, v) => [`Você desfez ${grp(b)} e guardou ${grp(r)}. Descartar ${t(J)} desfaria essa espera aberta.`, `${cap(grp(b))} aceita um só tipo; descartar ${t(J)} desfaria ${grp(r)}, que aceita dois.`, `A espera aberta ${tl(r.ts)} aceita dois tipos, então ${t(J)} fica e sai ${grp(b)}.`][v],
    'm.e3a': (a0, u, J, n, r) => `Descartar ${t(a0)} deixa ${uk(u, r)}; descartar ${t(J)}, ${n}.`,
    'm.e3b': (a0, u, s0, n0, J, n, r) => `Descartar ${t(a0)} deixa ${uk(u, r)}; a segunda melhor, ${t(s0)}, deixa ${n0}, e ${t(J)} (que desfaz a espera aberta), ${n}.`,
    'h.e4r': (a0, sd, v) => [`Não há peças soltas, mas contando uma a uma, ${t(a0)} deixa você pronto.`, `${sd ? isS(sd) : `${t(a0)} está dentro de uma forma`}, e mesmo assim descartá-la deixa você pronto.`][v],
    'h.e4o': (a0, d, f, sd, v) => [`Aqui não há peças soltas, então conte o shanten: descartando ${t(a0)}, você continua ${st(d)}.`, `${sd ? isS(sd) : `${t(a0)} está dentro de uma forma`}, e mesmo assim descartando-a você continua ${st(d)}; qualquer outro descarte atrasa você.`, `Conte peça por peça: só ${t(a0)} mantém você ${st(d)}.`][v],
    'h.e4n': (a0, d, f, sd, v) => [`Aqui não há peças soltas, então conte o shanten: descartando ${t(a0)}, você continua ${st(d)}.`, `${sd ? isS(sd) : `${t(a0)} está dentro de uma forma`}, e mesmo assim descartando-a você continua ${st(d)}.`, `Conte peça por peça: com ${t(a0)} você continua ${st(d)} e com mais peças úteis.`][v],
    'h.e5s': (sd, J, lost, more, a0, v) => { const m = lost.length > 1 || more, Ls = ts(lost) + (more ? ' e outras' : '');
      return [`${isS(sd)}, então, se você descartar ${t(J)}, ${Ls} não ${m ? 'ajudam' : 'ajuda'} mais. Descartar ${t(a0)} mantém a mão mais ampla.`, `Olhe as formas: ${isS(sd)}, esperando ${Ls}. Guarde-a e descarte ${t(a0)}.`][v]; },
    'h.e5n': (a0, J, r, d, lost, more, nk, nkB, sd, v) => { const m = lost.length > 1 || more, Ls = ts(lost) + (more ? ' e outras' : '');
      return [`Com ${t(a0)} e com ${t(J)} você continua ${st(d)}, mas sem ${t(J)}, ${Ls} não ${m ? 'ajudam' : 'ajuda'} mais.`, `Mesma distância, então compare as peças úteis: descartar ${t(a0)} deixa ${nk} tipos úteis; descartar ${t(J)}, só ${nkB}.`, `${sd ? isS(sd) + ', e é a peça' : `${t(J)} é a peça`} que torna ${Ls} ${m ? 'úteis' : 'útil'}. Mesmo shanten, mas descartar ${t(a0)} mantém a mão mais ampla.`][v]; },
    'm.e5': (a0, u, J, n, v) => [`Peças úteis: ${u} descartando ${t(a0)}, ${n} descartando ${t(J)}.`, `${P(u, 'peça útil', 'peças úteis')} contra ${n}: ${u - n} a mais.`][v],
    'n.low': (w, low) => `Esperas: ${ts(w)}. Mas ${ts(low)} com descarte fica abaixo de 8: espere uma compra própria ou uma forma melhor.`,
    'n.wait': (w, u) => `Você está pronto, esperando ${ts(w)}: ${pc(u)}.`,
    'n.i': (A, d, f, u, v) => [`Descartando ${or(A)}, você continua ${st(d)}, com ${uk(u, false)}.`, `Depois de descartar ${or(A)}, ${pc(u)} ${u === 1 ? 'ajuda' : 'ajudam'}.`, `Descarte ${or(A)}: você está ${st(d)}, e ${pc(u)} fazem você avançar.`][v],
    'n.e4': (a0, u, v) => [`Depois de descartar ${t(a0)}, ${pc(u)} ${u === 1 ? 'ajuda' : 'ajudam'}.`, `Descarte ${t(a0)} e ${pc(u)} fazem você avançar.`][v],
    'n.short': d => `Você está ${st(d)}.`,
    'p1.title': 'Rumo a Half Flush', 'p1.point': 'Um naipe mais honras: 6 pontos',
    'p1.i0': 'Half Flush usa um só naipe mais honras. Vale 6 pontos: some um Dragon Pung (2), Concealed Hand (2, com descarte) ou Fully Concealed Hand (4, com compra própria) para chegar a 8.',
    'p1.i1': 'Os outros naipes não servem. Escolha o naipe que você mais tem e descarte os outros primeiro.',
    'p2.title': 'Rumo a Full Flush', 'p2.point': 'Um só naipe: 24 pontos',
    'p2.i0': 'Full Flush usa um só naipe — sem honras — e vale gordos 24 pontos.', 'p2.i1': 'Descarte os outros naipes e as honras, e junte um só naipe.',
    'p3.title': 'Rumo a All Pungs', 'p3.point': 'Quatro pungs: 6 pontos',
    'p3.i0': 'All Pungs: quatro pungs e um par, sem chows. 6 pontos — tente quando tiver muitos pares.', 'p3.i1': 'Guarde os pares e descarte as soltas.',
    'p4.title': 'Rumo a All Types', 'p4.point': 'Caracteres, Círculos, Bambus, um vento e um dragão: 6 pontos',
    'p4.i0': 'All Types usa os cinco tipos: Caracteres, Círculos, Bambus, um vento e um dragão — uma combinação ou o par em cada um. Vale 6, então você precisa de mais 2 (um Dragon Pung, Concealed Hand…).',
    'p4.i1': 'Se um tipo tem uma só peça, guarde-a. Descarte de um tipo que tenha mais do que precisa.',
    'p5.title': 'Rumo a Mixed Triple Chow', 'p5.point': 'O mesmo chow nos três naipes: 8 pontos',
    'p5.i0': 'Mixed Triple Chow: o mesmo chow nos três naipes, como [1m 2m 3m 1p 2p 3p 1s 2s 3s]. Só isso já vale 8 pontos!', 'p5.i1': 'Veja qual número está mais perto e descarte o que não se encaixa.',
    'p6.title': 'Rumo a Mixed Straight', 'p6.point': '123, 456, 789 em três naipes diferentes: 8 pontos',
    'p6.i0': 'Mixed Straight: 123, 456 e 789, um em cada naipe. 8 pontos!', 'p6.i1': 'Decida qual naipe fica com cada sequência e descarte as peças que você não vai usar.',
    'p7.title': 'Rumo a Pure Straight', 'p7.point': '123, 456, 789 em um naipe: 16 pontos',
    'p7.i0': 'Pure Straight: 123, 456 e 789, todos em um só naipe. Gordos 16 pontos.', 'p7.i1': 'Junte uma de cada, de 1 a 9, nesse naipe. Com peças repetidas, veja se a última combinação ou o par precisa delas antes de descartar uma.',
    'p8.title': 'Rumo a Seven Pairs', 'p8.point': 'Sete pares: 24 pontos',
    'p8.i0': 'Seven Pairs: sete pares, valendo 24! Não precisa de combinações, então tente quando tiver muitos pares.', 'p8.i1': 'Nas regras oficiais chinesas, quatro iguais contam como dois pares (ao contrário do riichi). As soltas sobram, e a terceira de três também.',
    'p9.title': 'Rumo a Mixed Shifted Chows', 'p9.point': 'Chows em três naipes, cada um um passo acima: 6 pontos',
    'p9.i0': 'Mixed Shifted Chows: um chow em cada naipe, cada um um passo acima, como [2m 3m 4m 3p 4p 5p 4s 5s 6s]. Vale 6 — some Concealed Hand (2) ou All Chows (2) para chegar a 8.',
    'p9.i1': 'Ao contrário de Mixed Triple Chow, os números sobem um passo. Encontre os três chows mais próximos e descarte o que não se encaixa.',
    'p10.title': 'Rumo a Pure Shifted Chows', 'p10.point': 'Três chows escalonados em um naipe: 16 pontos',
    'p10.i0': 'Pure Shifted Chows: três chows em um naipe, cada um um (ou dois) passos acima, como [1m 2m 3m 2m 3m 4m 3m 4m 5m]. Gordos 16 pontos!',
    'p10.i1': 'Peças repetidas costumam pertencer aos chows sobrepostos. Guarde-as e descarte o que não se encaixa.',
    'p11.title': 'Rumo a Upper Four', 'p11.point': 'Só de 6 a 9: 12 pontos',
    'p11.i0': 'Upper Four usa só as peças numéricas 6, 7, 8 e 9 — sem honras, nada de 5 para baixo. Vale 12.', 'p11.i1': 'Qualquer naipe serve. Descarte as peças de 5 para baixo e as honras.',
    'e1.title': 'Primeiro as honras soltas', 'e1.point': 'Uma honra solta é difícil de usar', 'e1.bad': 'Procure uma honra da qual você tem só uma.', 'e1.say': 'Alguma honra solta? Descarte a peça menos útil.',
    'e1.i0': 'Antes de decidir um fan, apenas faça a mão avançar. Honras não formam chows, então uma honra solta é a peça menos útil.',
    'e1.i1': 'A uma peça de ficar pronto se diz "1-shanten"; a duas, "2-shanten". Aqui contamos para quatro combinações e um par.',
    'e2.title': 'Pontas antes do meio', 'e2.point': 'Um 1 ou um 9 entra em um só chow', 'e2.bad': 'Compare as peças numéricas soltas e encontre o 1 ou o 9.', 'e2.say': 'Duas peças numéricas soltas. Qual sai primeiro?',
    'e2.i0': 'Um 1 ou um 9 cabe em um só chow (123 ou 789). Com duas peças soltas, solte a da ponta antes da do meio.',
    'e3.title': 'Guarde as esperas abertas', 'e3.point': 'Uma espera aberta aceita 8 peças; uma fechada, 4', 'e3.bad': 'Encontre uma forma fechada ou de ponta e desfaça a que aceita menos peças.', 'e3.say': 'Uma espera aberta ou uma fechada: qual você desfaz?',
    'e3.i0': '[4p 5p] — uma espera aberta — vira chow com qualquer 3p ou 6p: 8 peças. [4p 6p] ou [1p 2p] aceitam um só tipo: 4 peças. Guarde as formas mais amplas.',
    'e4.title': 'O mais perto de ficar pronto', 'e4.point': 'Conte o shanten', 'e4.bad': 'Para cada peça, conte o shanten depois de descartá-la.', 'e4.say': 'Aqui não há peças soltas. Conte o shanten e descarte uma.',
    'e4.i0': 'Quando nenhuma peça está solta, todas estão em alguma forma. Conte o shanten (peças que faltam para ficar pronto) após cada descarte e escolha a que o mantém mais baixo.',
    'e5.title': 'Empate? Contam as peças úteis', 'e5.point': 'Compare quantas peças ajudam', 'e5.bad': 'Compare quantos tipos e peças fazem você avançar após cada descarte.', 'e5.say': 'Todo descarte mantém a mesma distância. Qual deixa mais peças úteis?',
    'e5.i0': 'Se todo descarte deixa o mesmo shanten, compare quantas peças úteis fariam você avançar.',
  };
  return L;
};
