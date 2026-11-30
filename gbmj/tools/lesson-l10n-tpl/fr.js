// Français : termes de i18n/fr.js (chow・pung・kong, paire, Caractères・Cercles・Bambous, honneurs, prêt, attentes, sur défausse・pioche, points). Vouvoiement (comme le cours des règles), ton amical.
module.exports = K => {
  const { F, t, tl, ts, list, cap } = K;
  const P = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const tu = n => P(n, 'tuile', 'tuiles');
  const NW = ['', 'une tuile', 'deux tuiles', 'trois tuiles', 'quatre tuiles'];   // (nombres en lettres comme en anglais)
  const st = d => d <= 0 ? 'prêt' : `à ${NW[d]} d'être prêt`;
  const or = xs => list(xs.map(t), ' ou '), and = xs => list(xs.map(t), ' et ');
  const KIND = ['Caractères', 'Cercles', 'Bambous', 'vents', 'dragons'];
  const grp = g => ({ pung: 'le pung', chow: 'le chow', pair: 'la paire', pp: 'la paire', ta: g.ry ? "l'attente ouverte" : "l'attente au bord", ka: "l'attente fermée" })[g.g] + ' ' + tl(g.ts);
  const rest = r => r && r.length ? ` (${tl(r)} le complète)` : '';
  const isS = sd => ({ pung: () => `${t(sd.J)} est dans un pung`, pair: () => `${t(sd.J)} fait partie d'une paire`, mid: () => `${t(sd.J)} est le milieu du chow ${tl(sd.ts)}`, end: () => `${t(sd.J)} est un bout du chow ${tl(sd.ts)}`,
    ry: () => `${t(sd.J)} est dans l'attente ouverte ${tl(sd.ts)}`, pe: () => `${t(sd.J)} est dans l'attente au bord ${tl(sd.ts)}`, ka: () => `${t(sd.J)} est dans l'attente fermée ${tl(sd.ts)}` })[sd.k]();
  const brk = sd => ({ pung: () => 'casse un pung', pair: () => 'casse une paire', mid: () => 'coupe le chow en deux', end: () => `ne laisse que ${tl(sd.rest || [])}`, ry: () => 'casse une attente ouverte', pe: () => 'perd une attente au bord', ka: () => 'perd une attente fermée' })[sd.k]();
  const uk = (n, r) => r ? P(n, 'tuile gagnante', 'tuiles gagnantes') : P(n, 'tuile utile', 'tuiles utiles');
  const keep = k => k.r ? `avec ${or(k.A)}, vous restez prêt` : `avec ${or(k.A)}, vous restez ${st(k.d)}`;
  const OP = ['Bravo !', 'Exactement !', 'Pile ça !', 'Bien joué !', 'Bon choix !', 'Joli coup !'];
  const L = {
    cat: (...a) => a.filter(Boolean).join(' '),
    seat: (seat, round) => `Tour ${['de l’Est', 'du Sud', 'de l’Ouest', 'du Nord'][round]}, vous êtes ${['Est', 'Sud', 'Ouest', 'Nord'][seat]}${seat === 0 ? ' (donneur)' : ''}.`,
    op: k => OP[k],
    open: k => ['f.qdPr', 'f.qdG', 'f.faster', 'f.more'].includes(k),
    planGood: (op, pl, fast, open, use, ends) => `${op} ${pl}${fast}${open ? use : cap(use)}. ${ends.join(' ')}`,
    pl: (f, reqs) => `Construisez ${F(f)} avec ${reqs.map(tl).join(' ')}. `,
    'u.join': xs => xs.join(' ; '),
    'r.qd4': J => `Vos quatre ${t(J)} comptent ici pour deux paires.`,
    'r.qdp': (J, q) => [`${t(J)} est une paire : l'une de vos sept.`, `${t(J)} est déjà une paire complète.`, `Vos deux ${t(J)} forment déjà l'une des sept paires.`][q],
    'r.pung': J => `${t(J)} est déjà un pung complet.`,
    'r.pp': J => `Encore une ${t(J)} et cette paire devient un pung.`,
    'r.kind': (J, k) => `${t(J)} est votre seule tuile de ${KIND[k]}.`,
    'r.kpair': (J, k, g, r) => `${t(J)} est dans votre paire de ${KIND[k]} ${tl(g)}${rest(r)}.`,
    'r.kset': (J, k, g, r) => `${t(J)} est dans votre combinaison de ${KIND[k]} ${tl(g)}${rest(r)}.`,
    'r.req': (J, f, g, r) => `${t(J)} appartient à ${tl(g)}, l'un des chows de ${F(f)}${rest(r)}.`,
    'r.grp': (J, g) => `${t(J)} est dans ${grp(g)}.`,
    'r.hon': (J, f) => `${t(J)} est un honneur, que ${F(f)} peut utiliser.`,
    'r.suit': (J, s) => `${t(J)} fait partie des ${KIND[s]} que vous collectionnez.`,
    'r.dyw': J => `${t(J)} est une tuile de 6 à 9.`,
    c: (k, d, f, kind) => { const D = st(d), N = F(f);
      switch (k) {
        case 'req': return `Cela casse l'un des chows : pour ${N}, vous retombez ${D}.`;
        case 'set': return `Cela casse une combinaison : pour ${N}, vous retombez ${D}.`;
        case 'pair': return `Vous perdriez votre paire : pour ${N}, vous retombez ${D}.`;
        case 'pp2': return `Ça casse une paire : pour ${N}, vous retombez ${D}.`;
        case 'ta': return `Vous perdriez une presque-combinaison : pour ${N}, vous retombez ${D}.`;
        case 'pung': return `Casser le pung vous fait retomber ${D} pour ${N}.`;
        case 'pp': return `Vous perdriez un futur pung : pour ${N}, vous retombez ${D}.`;
        case 'qdp': return `En jeter une perd une paire : pour ${N}, vous retombez ${D}.`;
        case 'qd4': return `Les casser perd une paire : pour ${N}, vous retombez ${D}.`;
        case 'kind': return `Cette famille disparaîtrait : pour ${N}, vous retombez ${D}.`;
        case 'kset': return `Ça casse votre groupe de ${KIND[kind]} : pour ${N}, vous retombez ${D}.`;
      }
      return `Vous retombez alors ${D} pour ${N}.`; },
    'w.tie0': (J, f, d, p, ap, A) => `En jetant ${t(J)}, vous restez ${st(d)} pour ${F(f)}, mais seulement ${tu(p)} le font avancer (${ap} en jetant ${or(A)}).`,
    'w.tie1': (d, p, f, ap, A) => `Vous restez ${st(d)}, mais seulement ${tu(p)} vous rapprochent de ${F(f)} (${ap} si vous jetez ${or(A)}).`,
    'w.qdr': (J, w, n, m, A) => `Jeter ${t(J)} laisse une attente unique sur ${ts(w)} avec seulement ${n} ${n === 1 ? 'restante' : 'restantes'} (${m} si vous jetez ${or(A)}).`,
    'w.qd0': (J, d, n, m, A) => `En jetant ${t(J)}, vous restez ${st(d)}, mais seulement ${tu(n)} font une paire (${m} avec ${or(A)}).`,
    'w.qd1': (J, d, n) => `La ${t(J)} isolée fait paire avec n'importe laquelle de 3 tuiles. En la jetant, vous restez ${st(d)}, mais il n'en reste que ${n}.`,
    'w.qd2': (J, n, d) => `Jeter ${t(J)} perd ses 3 tuiles de paire : il en reste ${n}, et vous êtes toujours ${st(d)}.`,
    'w.own': (raw, f, d) => `La jeter donne une forme prête, mais les quatre ${ts(raw)} sont dans votre propre main : pas de victoire. ${F(f)} : ${st(d)}.`,
    'w.cheap': (ws, rx, tx, f, d) => `La jeter vous rend prêt, mais ${ts(ws)} sur défausse ne rapporte que ${rx} (${tx} en pioche). Pour ${F(f)}, vous retombez ${st(d)}.`,
    'w.alt': (r, ar, A, f, d) => `La jeter vous rend aussi prêt, mais seulement ${tu(r)} ${r === 1 ? 'gagne' : 'gagnent'} sur défausse avec 8 ou plus (${ar} avec ${or(A)}). Pour ${F(f)} : ${st(d)}.`,
    'w.qdfast': c => `En jouant quatre combinaisons et une paire, c'est elle qu'on jetterait — mais ${K.lc(c)}`,
    'w.fast1': (s, c) => `C'est la défausse rapide (${st(s)}), mais ${K.lc(c)}`,
    'w.fast2': (n, c) => `La jeter garde le plus de tuiles utiles (${n}), mais ${K.lc(c)}`,
    'w.keep1': (s, c) => `En la jetant, vous restez ${st(s)}, mais ${K.lc(c)}`,
    'w.keep2': (s, f, d) => `La main reste ${st(s)}, mais pour ${F(f)} vous retombez ${st(d)}.`,
    'w.chowMid': (J, g, f, d) => `${t(J)} est le milieu du chow ${tl(g)} ; sans elle, le chow se coupe et pour ${F(f)} vous retombez ${st(d)}.`,
    'w.chowEnd': (J, g, r, f, d) => `Jetez ${t(J)} et le chow ${tl(g)} se réduit à ${tl(r)} : pour ${F(f)}, vous retombez ${st(d)}.`,
    'w.reqMid': (J, g, f, d) => `${t(J)} est le milieu de ${tl(g)}, un chow de ${F(f)} ; sans elle, il se coupe en deux et vous retombez ${st(d)}.`,
    'w.reqEnd': (J, g, r, f, d) => `Jetez ${t(J)} et votre chow ${tl(g)} se réduit à ${tl(r)} : pour ${F(f)}, vous retombez ${st(d)}.`,
    'w.reqEnd2': (J, g, r, f, d) => `Sans ${t(J)}, votre chow ${tl(g)} se réduit à ${tl(r)}, et pour ${F(f)} vous retombez ${st(d)}.`,
    'w.def': (J, c) => `${t(J)} : ${c}`,
    'u.qd3': x => `la troisième ${t(x)} est en trop`,
    'u.qd1': x => `la ${t(x)} isolée ne fait pas de paire`,
    'u.pph1': x => `la ${t(x)} isolée ne fait pas de pung`,
    'u.wmq': (x, k, g, p) => `${t(x)} est en trop : ${p ? 'une paire' : 'une combinaison'} ${tl(g)} suffit pour les ${KIND[k]}`,
    'u.used': (x, n, f) => `une de vos ${n} ${t(x)} est en trop pour ${F(f)}`,
    'u.chows': x => `${t(x)} n'entre dans aucun chow ni aucune combinaison`,
    'u.suits': (x, f) => `${t(x)} convient à ${F(f)} mais ne rejoint aucune combinaison`,
    'u.none': (x, f) => `${t(x)} ne sert à rien pour ${F(f)}`,
    'u.pph2': A => `les isolées ${and(A)} ne font pas de pung`,
    'u.pphRy': A => `cassez l'attente ouverte ${tl(A)} et gardez les paires : aucune des deux ne fait de pung`,
    'u.qd2': (A, t3) => t3 ? `les troisièmes ${and(A)} sont toutes deux en trop` : `les isolées ${and(A)} ne font pas de paire`,
    'f.tie': (T, d, f, p, a0, tp) => `En jetant ${t(T)}, vous restez aussi ${st(d)} pour ${F(f)}, mais seulement ${tu(tp)} le font avancer (${p} sans ${t(a0)}). `,
    'f.altA': (T, all, rx, tx) => `Jeter ${t(T)} donne une main prête à quatre combinaisons et une paire (${P(all, "tuile d'attente", "tuiles d'attente")}), mais elle ne rapporte que ${rx} sur défausse (${tx} en pioche). `,
    'f.quad': T => `Vos quatre ${t(T)} comptent pour deux paires : inutile de jeter la quatrième. `,
    'f.qdS': (T, raw, n2, a0, w, all) => `Jeter ${t(T)} laisse une attente unique sur ${ts(raw)} avec ${n2} ${n2 === 1 ? 'restante' : 'restantes'} ; jeter ${t(a0)} laisse ${ts(w)} avec ${all}. `,
    'f.qdPr': pr => pr ? 'En jouant quatre combinaisons et une paire, vous casseriez une paire. Mais ' : 'En jouant quatre combinaisons et une paire, vous jetteriez autre chose. Mais ',
    'f.qdG': (G, v) => `En jouant quatre combinaisons et une paire, ${t(G)} partirait. Mais `,
    'f.own': G => `Jeter ${t(G)} semble vous rendre prêt, mais toutes les attentes sont dans votre propre main. `,
    'f.cheap': (G, ws, rx, tx, v) => `Avec ${t(G)}, vous seriez prêt, mais ${ts(ws)} sur défausse ne rapporte que ${rx} (${tx} en pioche). `,
    'f.alt': (G, r) => `Avec ${t(G)}, vous êtes aussi prêt, mais seulement ${tu(r)} ${r === 1 ? 'gagne' : 'gagnent'} sur défausse avec 8 ou plus. `,
    'f.faster': (G, s) => `Avec ${t(G)}, vous iriez plus vite (${st(s)}), mais `,
    'f.more': (G, n, m) => `Avec ${t(G)}, il reste plus de tuiles utiles (${n} contre ${m}), mais `,
    'e.qd2': r => `Dans les deux cas, vous êtes prêt, en attente sur celle que vous gardez (${r} ${r === 1 ? 'restante' : 'restantes'}).`,
    'e.bad': (w, g, f) => `Attentes : ${ts(w)} ; seule ${ts(g)} gagne avec ${F(f)} pour 8 ou plus.`,
    'e.r': (v, f, w, r, mx) => [`Vous êtes prêt pour ${F(f)} : ${ts(w)}, avec ${tu(r)} qui ${r === 1 ? 'gagne' : 'gagnent'} sur défausse pour 8 ou plus.`, `Prêt pour ${F(f)} sur ${ts(w)} : jusqu'à ${mx} points.`, `En attente sur ${ts(w)} : une victoire avec ${F(f)}.`][v],
    'e.ish': (v, f, d) => `Pour ${F(f)}, vous êtes ${st(d)} (${d}-shanten).`,
    'e.plusR': (w, mx) => `Et vous êtes déjà prêt sur ${ts(w)}, jusqu'à ${mx} sur défausse.`,
    'e.plusR0': (w, rx, tx) => `La main a une forme prête, mais ${ts(w)} ne rapporte que ${rx} sur défausse (${tx} en pioche).`,
    'b.wmq': 'Une combinaison ou la paire par famille. Cherchez une famille qui a plus de tuiles qu\'il n\'en faut.',
    'b.qd': 'Cherchez une tuile isolée ou la troisième de trois, et gardez l\'attente qui a le plus de tuiles restantes.',
    'b.pph': 'Gardez les paires et les pungs ; trouvez la tuile qui ne fera jamais un pung.',
    'b.blkX': f => `Fixez les chows de ${F(f)}, puis trouvez la tuile en double dont vous n'auras pas besoin.`,
    'b.blk': f => `Fixez les chows de ${F(f)}, puis trouvez la tuile qui n'entre nulle part.`,
    'b.extra': f => `Découpez la main pour ${F(f)} et trouvez la tuile en trop.`,
    'b.loose': f => `Certaines tuiles conviennent à ${F(f)} mais ne rejoignent rien : trouvez-en une.`,
    'b.unfit': f => `Trouvez la tuile qui ne va pas dans ${F(f)}.`,
    'y.first': (f, p) => `Visez ${F(f)} (${p} pts). Jetez la tuile dont vous n'as pas besoin.`,
    'y.hys': f => `Vous penchez vers une famille pour ${F(f)} : qu'est-ce qui part ?`, 'y.qys': () => 'Vous rassemblez une seule famille : quelle tuile part ?', 'y.pph': () => 'Quatre pungs : quelle tuile est inutile ?',
    'y.wmq': () => 'Vous gardez les cinq familles : quelle tuile part ?', 'y.qd': () => 'Sept paires : quelle tuile part ?', 'y.dyw': () => 'Seulement de 6 à 9 : quelle tuile part ?',
    'y.chows': f => `Quels chows forment ${F(f)} ? Jetez une tuile.`,
    'y.s1': f => `Cette main peut aussi viser ${F(f)}. Quelle tuile part ?`, 'y.s2': f => `Quelle défausse vous rapproche le plus de ${F(f)} ?`, 'y.s3': f => `Découpez la main selon ${F(f)}. Quelle tuile est en trop ?`, 'y.s4': f => `De quelle tuile ${F(f)} n'a-t-il pas besoin ?`,
    'z.s0': 'De quelle tuile avez-vous le moins besoin ? Jetez-la.', 'z.s1': 'Jetez la tuile qui fait avancer votre main le plus vite.', 'z.s2': "Qu'est-ce qui part de cette main ?", 'z.s3': 'Quelle défausse vous garde au plus près d\'être prêt ?', 'z.s4': 'Que jetez-vous ici ?',
    'v.a': (sd, d, k) => `${isS(sd)} ; la jeter ${brk(sd)} et vous fait retomber ${st(d)} (${keep(k)}).`,
    'v.b': (sd, d) => `${isS(sd)}, donc la lâcher ${brk(sd)} : ${st(d)}.`,
    'v.c': (sd, d) => `Jeter ${t(sd.J)} ${brk(sd)} et vous éloigne de prêt (${st(d)}).`,
    'v.lone': (J, d, k) => `${t(J)} semble isolée, mais la jeter vous fait retomber ${st(d)} (${keep(k)}).`,
    'v.s0': (J, k, n, u) => `Avec ${t(J)}, vous restez ${st(k.d)}, mais avec seulement ${uk(n, k.r)} (${u} en jetant ${or(k.A)}).`,
    'v.s1': (sd, J, k, n, df) => `${sd ? isS(sd) + '. ' : `${t(J)} : `}En la jetant, vous restez ${st(k.d)}, mais ${or(k.A)} en laisse ${df} de plus.`,
    'm.same': (J, n, u, r) => `${t(J)} est tentante, mais elle laisse ${uk(n, r)} contre ${u}.`,
    'm.worse': (J, d) => `Jeter ${t(J)} vous fait retomber ${st(d)}.`,
    'h.vw': (i, Kp, C, kn, f2) => { const KN = { d: 'un dragon', r: 'le vent du tour', s: 'votre vent de place' }[kn];
      return [`${t(Kp)} et ${t(C)} sont deux honneurs isolés, mais ${t(Kp)} est ${KN} : en pung, il rapporte ${F(f2)} (2). ${t(C)} est un vent invité, qui ne vaut que 1 en pung : il part en premier.`,
        `Autant de tuiles utiles, valeur différente : ${KN} ${t(Kp)} donne ${F(f2)} (2) en pung, le vent invité ${t(C)} seulement 1. Gardez ${t(Kp)}.`][i]; },
    'h.vwWhy': (Kp, kn, f2) => `${t(Kp)} est tout aussi isolé, mais c'est ${{ d: 'un dragon', r: 'le vent du tour', s: 'votre vent de place' }[kn]} : un pung ajouterait ${F(f2)} (2), alors gardez-le.`,
    'h.e1two': (A, v) => [`${and(A)} sont deux honneurs isolés : l'un ou l'autre peut partir.`, `Deux honneurs isolés : ${and(A)} ont chacun besoin de deux autres, donc l'un ou l'autre peut partir.`][v],
    'h.e1one': (T, v) => [`${t(T)} est un honneur isolé : il lui faut deux tuiles identiques pour faire une combinaison.`, `Les honneurs ne font pas de chows, donc le ${t(T)} isolé est la tuile la moins utile.`, `${t(T)} ne se relie à rien. Lâchez-le plutôt que d'attendre un double.`, `Une tuile numérotée a des voisines ; l'honneur ${t(T)} ne s'associe qu'avec lui-même.`][v],
    'h.e2mid': (J, pen, a0) => `Même la tuile du bord ${t(J)} compte quand elle forme l'attente au bord ${tl(pen)} ; elle apporte plus que la ${t(a0)} isolée, donc cette fois c'est la tuile du milieu qui part.`,
    'm.e2': (J, n, a0, u, r) => `Jeter ${t(J)} laisse ${uk(n, r)} (${u} en jetant ${t(a0)}).`,
    'h.e2pen': (a0, pen, need, J, nn, rs, v) => [`${t(a0)} est le bout d'une attente au bord qui n'accepte qu'une sorte de tuile ; la ${t(J)} isolée entre encore dans ${nn} chows (${rs.join(', ')}), donc le bord part en premier.`, `Une attente au bord est étroite, même reliée : jetez ${t(a0)} et gardez ${t(J)}, qui entre dans ${nn} chows.`][v],
    'h.e2lone': (a0, J, an, edge, tn, rs, nn, v) => [`${t(a0)} et ${t(J)} sont isolées, mais le ${an} n'entre que dans ${edge}, alors que le ${tn} entre dans ${rs.join(', ')}.`, `La tuile du bord ${t(a0)} ne fait que ${edge} ; ${t(J)} peut faire ${rs.join(', ')}.`, `Entre deux isolées, le bord part d'abord : ${t(a0)} n'entre que dans ${edge}, ${t(J)} entre dans ${rs.join(', ')}.`][v],
    'h.e3': (b, r, J, v) => [`Vous avez cassé ${grp(b)} et gardé ${grp(r)}. Jeter ${t(J)} casserait cette attente ouverte.`, `${cap(grp(b))} n'accepte qu'une sorte ; jeter ${t(J)} casserait ${grp(r)}, qui en accepte deux.`, `L'attente ouverte ${tl(r.ts)} accepte deux sortes, donc ${t(J)} reste et ${grp(b)} part.`][v],
    'm.e3a': (a0, u, J, n, r) => `Jeter ${t(a0)} laisse ${uk(u, r)} ; jeter ${t(J)}, ${n}.`,
    'm.e3b': (a0, u, s0, n0, J, n, r) => `Jeter ${t(a0)} laisse ${uk(u, r)} ; la suivante, ${t(s0)}, en laisse ${n0}, et ${t(J)} (qui casse l'attente ouverte), ${n}.`,
    'h.e4r': (a0, sd, v) => [`Aucune tuile isolée, mais en comptant une par une, ${t(a0)} vous rend prêt.`, `${sd ? isS(sd) : `${t(a0)} est dans une forme`}, et pourtant la jeter vous rend prêt.`][v],
    'h.e4o': (a0, d, f, sd, v) => [`Pas de tuile isolée ici, alors comptez le shanten : en jetant ${t(a0)}, vous restez ${st(d)}.`, `${sd ? isS(sd) : `${t(a0)} est dans une forme`}, et pourtant en la jetant vous restez ${st(d)} ; toute autre défausse vous fait reculer.`, `Comptez tuile par tuile : seule ${t(a0)} vous garde ${st(d)}.`][v],
    'h.e4n': (a0, d, f, sd, v) => [`Pas de tuile isolée ici, alors comptez le shanten : en jetant ${t(a0)}, vous restez ${st(d)}.`, `${sd ? isS(sd) : `${t(a0)} est dans une forme`}, et pourtant en la jetant vous restez ${st(d)}.`, `Comptez tuile par tuile : avec ${t(a0)}, vous restez ${st(d)} avec le plus de tuiles utiles.`][v],
    'h.e5s': (sd, J, lost, more, a0, v) => { const m = lost.length > 1 || more, Ls = ts(lost) + (more ? ' et d\'autres' : '');
      return [`${isS(sd)}, donc si vous jetez ${t(J)}, ${Ls} ne ${m ? 'servent' : 'sert'} plus. Jeter ${t(a0)} garde la main plus large.`, `Regardez les formes : ${isS(sd)}, en attente de ${Ls}. Gardez-la et jetez ${t(a0)}.`][v]; },
    'h.e5n': (a0, J, r, d, lost, more, nk, nkB, sd, v) => { const m = lost.length > 1 || more, Ls = ts(lost) + (more ? ' et d\'autres' : '');
      return [`Avec ${t(a0)} comme avec ${t(J)}, vous restez ${st(d)}, mais sans ${t(J)}, ${Ls} ne ${m ? 'servent' : 'sert'} plus.`, `Même distance, alors comparez les tuiles utiles : jeter ${t(a0)} laisse ${nk} sortes utiles, jeter ${t(J)} seulement ${nkB}.`, `${sd ? isS(sd) + ', et c\'est la tuile' : `${t(J)} est la tuile`} qui rend ${Ls} ${m ? 'utiles' : 'utile'}. Même shanten, mais jeter ${t(a0)} garde la main plus large.`][v]; },
    'm.e5': (a0, u, J, n, v) => [`Tuiles utiles : ${u} en jetant ${t(a0)}, ${n} en jetant ${t(J)}.`, `${P(u, 'tuile utile', 'tuiles utiles')} contre ${n} : ${u - n} de plus.`][v],
    'n.low': (w, low) => `Attentes : ${ts(w)}. Mais ${ts(low)} sur défausse reste sous 8 : attendez une pioche ou une meilleure forme.`,
    'n.wait': (w, u) => `Vous êtes prêt, en attente sur ${ts(w)} : ${tu(u)}.`,
    'n.i': (A, d, f, u, v) => [`En jetant ${or(A)}, vous restez ${st(d)}, avec ${uk(u, false)}.`, `Après avoir jeté ${or(A)}, ${tu(u)} ${u === 1 ? 'aide' : 'aident'}.`, `Jetez ${or(A)} : vous êtes ${st(d)}, et ${tu(u)} vous font avancer.`][v],
    'n.e4': (a0, u, v) => [`Après avoir jeté ${t(a0)}, ${tu(u)} ${u === 1 ? 'aide' : 'aident'}.`, `Jetez ${t(a0)} et ${tu(u)} vous font avancer.`][v],
    'n.short': d => `Vous êtes ${st(d)}.`,
    'p1.title': 'Viser Half Flush', 'p1.point': 'Une famille plus les honneurs : 6 points',
    'p1.i0': 'Half Flush n\'utilise qu\'une famille plus les honneurs. Elle vaut 6 points : ajoutez un Dragon Pung (2), Concealed Hand (2, sur défausse) ou Fully Concealed Hand (4, en pioche) pour atteindre 8.',
    'p1.i1': 'Les autres familles ne servent à rien. Choisissez celle dont vous avez le plus et jetez les autres d\'abord.',
    'p2.title': 'Viser Full Flush', 'p2.point': 'Une seule famille : 24 points',
    'p2.i0': 'Full Flush n\'utilise qu\'une famille, sans honneurs, et vaut un gros 24 points.', 'p2.i1': 'Jetez les autres familles et les honneurs, et rassemblez une seule famille.',
    'p3.title': 'Viser All Pungs', 'p3.point': 'Quatre pungs : 6 points',
    'p3.i0': 'All Pungs : quatre pungs et une paire, sans chows. 6 points — visez-le quand vous avez beaucoup de paires.', 'p3.i1': 'Gardez les paires et jetez les tuiles isolées.',
    'p4.title': 'Viser All Types', 'p4.point': 'Caractères, Cercles, Bambous, un vent et un dragon : 6 points',
    'p4.i0': 'All Types utilise les cinq familles : Caractères, Cercles, Bambous, un vent et un dragon — une combinaison ou la paire dans chacune. Ça vaut 6, il vous faut donc 2 de plus (un Dragon Pung, Concealed Hand…).',
    'p4.i1': 'Si une famille n\'a qu\'une tuile, gardez-la. Jetez dans une famille qui en a plus qu\'il n\'en faut.',
    'p5.title': 'Viser Mixed Triple Chow', 'p5.point': 'Le même chow dans les trois familles : 8 points',
    'p5.i0': 'Mixed Triple Chow : le même chow dans les trois familles, comme [1m 2m 3m 1p 2p 3p 1s 2s 3s]. Ça seul vaut 8 points !', 'p5.i1': 'Vois quel chiffre est le plus proche et jetez ce qui n\'y entre pas.',
    'p6.title': 'Viser Mixed Straight', 'p6.point': '123, 456, 789 dans trois familles différentes : 8 points',
    'p6.i0': 'Mixed Straight : 123, 456 et 789, un dans chaque famille. 8 points !', 'p6.i1': 'Décidez quelle famille reçoit quelle suite, et jetez les tuiles que vous n\'utiliserez pas.',
    'p7.title': 'Viser Pure Straight', 'p7.point': '123, 456, 789 dans une famille : 16 points',
    'p7.i0': 'Pure Straight : 123, 456 et 789, tous dans la même famille. Un gros 16 points.', 'p7.i1': 'Rassemblez un exemplaire de 1 à 9 dans cette famille. Avec des doubles, vérifiez si la dernière combinaison ou la paire en a besoin avant d\'en jeter un.',
    'p8.title': 'Viser Seven Pairs', 'p8.point': 'Sept paires : 24 points',
    'p8.i0': 'Seven Pairs : sept paires, qui valent 24 ! Pas besoin de combinaisons, alors visez-le quand vous avez beaucoup de paires.', 'p8.i1': 'Dans les règles officielles chinoises, quatre tuiles identiques comptent pour deux paires (contrairement au riichi). Les isolées sont en trop, tout comme la troisième de trois.',
    'p9.title': 'Viser Mixed Shifted Chows', 'p9.point': 'Des chows dans trois familles, chacun un cran plus haut : 6 points',
    'p9.i0': 'Mixed Shifted Chows : un chow dans chaque famille, chacun un cran plus haut, comme [2m 3m 4m 3p 4p 5p 4s 5s 6s]. Ça vaut 6 : ajoutez Concealed Hand (2) ou All Chows (2) pour atteindre 8.',
    'p9.i1': 'Contrairement à Mixed Triple Chow, les chiffres montent d\'un cran. Trouvez les trois chows les plus proches et jetez ce qui n\'y entre pas.',
    'p10.title': 'Viser Pure Shifted Chows', 'p10.point': 'Trois chows décalés dans une famille : 16 points',
    'p10.i0': 'Pure Shifted Chows : trois chows dans une famille, chacun un cran (ou deux) plus haut, comme [1m 2m 3m 2m 3m 4m 3m 4m 5m]. Un gros 16 points !',
    'p10.i1': 'Les doubles appartiennent souvent aux chows qui se chevauchent. Gardez-les, et jetez ce qui ne va pas.',
    'p11.title': 'Viser Upper Four', 'p11.point': 'Seulement de 6 à 9 : 12 points',
    'p11.i0': 'Upper Four n\'utilise que les tuiles numérotées 6, 7, 8 et 9 — pas d\'honneurs, rien à 5 ou moins. Ça vaut 12.', 'p11.i1': 'Toutes les familles conviennent. Jetez les tuiles de 5 ou moins, et les honneurs.',
    'e1.title': 'Les honneurs isolés d\'abord', 'e1.point': 'Un honneur isolé est difficile à utiliser', 'e1.bad': 'Cherchez un honneur que vous n\'avez qu\'en un seul exemplaire.', 'e1.say': 'Des honneurs isolés ? Jetez la tuile la moins utile.',
    'e1.i0': 'Avant de choisir un fan, fais simplement avancer la main. Les honneurs ne font pas de chows, donc un honneur isolé est la tuile la moins utile.',
    'e1.i1': 'À une tuile d\'être prêt, on dit « 1-shanten » ; à deux, « 2-shanten ». Ici, on compte pour quatre combinaisons et une paire.',
    'e2.title': 'Les bords avant le milieu', 'e2.point': 'Un 1 ou un 9 n\'entre que dans un chow', 'e2.bad': 'Compare les tuiles numérotées isolées et trouvez le 1 ou le 9.', 'e2.say': 'Deux tuiles numérotées isolées. Laquelle part d\'abord ?',
    'e2.i0': 'Un 1 ou un 9 n\'entre que dans un seul chow (123 ou 789). Avec deux tuiles isolées, lâchez celle du bord avant celle du milieu.',
    'e3.title': 'Garder les attentes ouvertes', 'e3.point': 'Une attente ouverte prend 8 tuiles, une fermée 4', 'e3.bad': 'Trouvez une forme fermée ou au bord et cassez celle qui accepte le moins de tuiles.', 'e3.say': 'Une attente ouverte ou une fermée : laquelle cassez-vous ?',
    'e3.i0': '[4p 5p] — une attente ouverte — devient un chow avec n\'importe quel 3p ou 6p : 8 tuiles. [4p 6p] ou [1p 2p] n\'acceptent qu\'une sorte : 4 tuiles. Gardez les formes les plus larges.',
    'e4.title': 'Au plus près de prêt', 'e4.point': 'Compter le shanten', 'e4.bad': 'Pour chaque tuile, comptez le shanten après l\'avoir jetée.', 'e4.say': 'Pas de tuile isolée ici. Comptez le shanten et jetez-en une.',
    'e4.i0': 'Quand aucune tuile n\'est isolée, chaque tuile est dans une forme. Comptez le shanten (tuiles qui manquent pour être prêt) après chaque défausse, et choisissez celle qui le garde le plus bas.',
    'e5.title': 'À égalité, comptez les tuiles utiles', 'e5.point': 'Comparer combien de tuiles aident', 'e5.bad': 'Compare combien de sortes et de tuiles vous font avancer après chaque défausse.', 'e5.say': 'Chaque défausse garde la même distance. Laquelle laisse le plus de tuiles utiles ?',
    'e5.i0': 'Si chaque défausse laisse le même shanten, comparez combien de tuiles utiles vous feraient avancer.',
  };
  // typographie : espace insécable avant ! ? : ; » et après «
  const nb = v => typeof v === 'string' ? v.replace(/[ \u00A0]([!?:;»])/g, '\u202F$1').replace(/« /g, '«\u00A0') : v;
  for (const k in L) { const f = L[k]; L[k] = typeof f === 'function' ? (...a) => nb(f(...a)) : nb(f); }
  return L;
};
