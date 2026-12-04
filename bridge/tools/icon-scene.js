    bridge() {   // コントラクトブリッジ (bridge/, 2026-12-04): a plum-purple felt (the game's table colour) with a gold border and the four
      // compass seats N / E / S / W printed at the edges; the four aces fanned out (♣ ♦ ♥ ♠ — the four suits of the auction), and a gold
      // contract token printed 4♠ (the commonest game contract) on the felt.
      const g0 = new T.Group();
      const feltTex = X.canvasTex('ic-brf', 512, 512, (c, W) => {
        const r = 40; c.beginPath(); c.moveTo(r, 0); c.arcTo(W, 0, W, W, r); c.arcTo(W, W, 0, W, r); c.arcTo(0, W, 0, 0, r); c.arcTo(0, 0, W, 0, r); c.closePath();
        const gr = c.createRadialGradient(W * .5, W * .4, 20, W * .5, W * .5, W * .75); gr.addColorStop(0, '#7a52b4'); gr.addColorStop(1, '#2a1550'); c.fillStyle = gr; c.fill();
        c.strokeStyle = '#e3bf6a'; c.lineWidth = 6; c.save(); c.translate(16, 16); c.scale((W - 32) / W, (W - 32) / W); c.stroke(); c.restore();
        c.fillStyle = 'rgba(243,226,180,.55)'; c.font = 'bold 40px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        [['N', W / 2, 46], ['S', W / 2, W - 46], ['W', 46, W / 2], ['E', W - 46, W / 2]].forEach(([s, x, y]) => c.fillText(s, x, y));
      });
      const top = mesh(new T.PlaneGeometry(3.86, 3.86), M({ map: feltTex, transparent: true, roughness: .85 })); top.rotation.x = -Math.PI / 2; top.position.y = .006; top.receiveShadow = true; g0.add(top);
      const faceTex = (k, su) => X.canvasTex('ic-br' + k, 256, 352, (c, W, H) => {
        c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, W, H); const red = su === 1 || su === 2; c.fillStyle = red ? '#c0232e' : '#1f1f26';
        c.font = 'bold 104px Georgia, serif'; c.textBaseline = 'top'; c.textAlign = 'center'; c.fillText('A', 50, 10);
        c.font = '78px serif'; c.fillText('♠♥♦♣'[su], 50, 116);   // the corner index stays visible in the fan
        c.font = '200px serif'; c.textBaseline = 'middle'; c.fillText('♠♥♦♣'[su], W / 2 + 30, H * .64);
      });
      const edge = C(0xf3ead6, { roughness: .4 });
      const card = (mt) => { const b = rbox(1.4, .12, 1.96, .12, edge); const f = mesh(new T.PlaneGeometry(1.26, 1.82), mt); f.rotation.x = -Math.PI / 2; f.position.y = .125; return grp(b, f); };
      // the four aces fanned out, each a little higher: clubs, diamonds, hearts, spades (the order of the suits in the auction)
      [[3, 'c'], [2, 'd'], [1, 'h'], [0, 's']].forEach(([su, k], i) => g0.add(at(card(M({ map: faceTex(k, su), roughness: .35 })), -1.0 + i * .5, i * .125, .35 - i * .12, 0, .3 - i * .2, 0)));
      // the contract token: a gold puck printed 4♠
      const coin = puck(.66, .2, C(0xd9a441, { roughness: .28, metalness: .55 }), .3); g0.add(at(coin, 1.25, 0, 1.3));
      const ctTex = X.canvasTex('ic-brct', 256, 256, (c, W) => { c.fillStyle = '#3a2008'; c.font = 'bold 120px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('4♠', W / 2, W / 2 + 6); });
      const cf = mesh(new T.CircleGeometry(.6, 40), M({ map: ctTex, transparent: true, roughness: .35 })); g0.add(at(cf, 1.25, .205, 1.3, -Math.PI / 2, 0, -Math.PI / 4));
      return g0;
    },
