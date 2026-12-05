/* 鉛筆迷宮 v3 α1 — カードの挿絵：面で塗り分けたフラットな絵（多面体の陰影）＋暗い色に強い光。
   線は使わず、形・明暗の面・色の光で描く。光は加算（screen）で重ねる。 */
(function () {
  let N = 0;
  // 面の塗り＋手描きの輪郭（筆圧の強弱とかすれ）。輪郭は大きな面だけ、art.js の筆の線で
  const SA = typeof window !== 'undefined' && window.ScrawlArt;
  const poly = (pts, c, op) => { let s = `<path d="${pts}" fill="${c}"${op != null ? ` opacity="${op}"` : ''}/>`;
    if (SA && op == null && pts.length > 24 && c !== 'none' && !/^#f/i.test(c)) s += SA.stroke(pts, { w: 1.05, amp: .6, c: '#24160c', op: .82 });
    return s; };
  const glow = (x, y, r, c, op) => { const id = 'g2_' + (++N); return `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${op == null ? .9 : op}"/><stop offset=".35" stop-color="${c}" stop-opacity="${(op == null ? .9 : op) * .35}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})" filter="url(#mdry)" style="mix-blend-mode:screen"/>`; };
  const lin = (c1, c2, x1, y1, x2, y2) => { const id = 'l2_' + (++N); return [id, `<linearGradient id="${id}" x1="${x1 || 0}" y1="${y1 || 0}" x2="${x2 || 0}" y2="${y2 == null ? 1 : y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`]; };
  const dots = (n, x0, y0, w, h, c, seed) => { let s = ''; for (let i = 0; i < n; i++) { const a = ((i + 1) * 7919 * (seed || 1)) % 997 / 997, b = ((i + 3) * 104729 * (seed || 1)) % 991 / 991; s += `<circle cx="${(x0 + a * w).toFixed(1)}" cy="${(y0 + b * h).toFixed(1)}" r="${(.35 + (i % 3) * .3).toFixed(2)}" fill="${c}" opacity="${(.3 + (i % 4) * .17).toFixed(2)}"/>`; } return s; };

  // 石のアーチと壁（暗い面＋明るい縁）
  function arch(c1, c2, c3) {
    let s = '';
    s += poly('M0 0H200V150H0Z', c1);
    // 石積み（面の塗り分け）
    for (let r = 0; r < 7; r++) for (let k = 0; k < 7; k++) {
      const x = k * 32 - (r % 2) * 16, y = r * 16;
      s += poly(`M${x + 1} ${y + 1}H${x + 31}V${y + 15}H${x + 1}Z`, (r + k) % 3 ? c2 : c3, .55);
      s += poly(`M${x + 1} ${y + 1}H${x + 31}L${x + 29} ${y + 3}H${x + 3}Z`, '#ffffff', .05);
    }
    return s;
  }

  // ===== 1. 墓守の骸骨騎士（遭遇） =====
  function warden() {
    let s = '';
    s += arch('#141c1c', '#1d2a29', '#223230');
    // 奥のアーチの闇
    s += poly('M58 150V64Q58 22 100 22Q142 22 142 64V150Z', '#0a0f10');
    s += poly('M58 64Q58 22 100 22Q142 22 142 64L134 64Q134 30 100 30Q66 30 66 64Z', '#2c3d3a');
    s += poly('M66 64Q66 30 100 30L100 34Q70 34 70 64Z', '#3b5450', .8);
    // 緑の松明（左右）
    [[36, 52], [164, 52]].forEach(([x, y]) => {
      s += poly(`M${x - 3} ${y}H${x + 3}L${x + 2} ${y + 16}H${x - 2}Z`, '#3a2a1e') + poly(`M${x - 5} ${y - 1}H${x + 5}V${y + 2}H${x - 5}Z`, '#5a4430');
      s += glow(x, y - 6, 46, '#3dff9a', .55);
      s += poly(`M${x} ${y - 18}L${x + 5} ${y - 6}L${x + 2} ${y}H${x - 2}L${x - 5} ${y - 6}Z`, '#3dffa0') + poly(`M${x} ${y - 12}L${x + 2.4} ${y - 5}L${x} ${y - 1}L${x - 2.4} ${y - 5}Z`, '#e6fff0');
    });
    // 床
    s += poly('M0 124L200 124V150H0Z', '#101615') + poly('M0 124L200 124L200 128L0 128Z', '#24403a', .7);
    // 影
    s += `<ellipse cx="100" cy="132" rx="46" ry="6" fill="#000" opacity=".55"/>`;
    // マント（多面）
    s += poly('M62 132L78 70L100 62L122 70L138 132Z', '#1d3a3a');
    s += poly('M62 132L78 70L94 66L86 132Z', '#13292a');
    s += poly('M122 70L138 132L116 132L108 68Z', '#2b5250');
    s += poly('M100 62L108 68L116 132H100Z', '#244746');
    // 鎧の胴
    s += poly('M84 74L100 70L116 74L112 104L100 108L88 104Z', '#5d6b70');
    s += poly('M84 74L100 70L100 108L88 104Z', '#7d8c90');
    s += poly('M100 70L116 74L112 104L100 108Z', '#46525a');
    s += poly('M92 80L100 78L108 80L106 90L100 92L94 90Z', '#2f3a40');
    // 肩当て
    s += poly('M70 74L84 68L92 74L86 84L72 84Z', '#8a989c') + poly('M70 74L84 68L84 84H72Z', '#a9b6b9');
    s += poly('M130 74L116 68L108 74L114 84L128 84Z', '#5a666b') + poly('M116 68L108 74L114 84L116 84Z', '#47535a');
    // フード
    s += poly('M80 52Q80 30 100 28Q120 30 120 52L116 70H84Z', '#16302f');
    s += poly('M80 52Q80 30 100 28L100 34Q88 36 86 54L84 70Z', '#0e2120');
    s += poly('M120 52Q120 30 100 28L100 34Q112 36 114 54L116 70Z', '#25494a');
    // 頭蓋（面）
    s += poly('M88 46L100 40L112 46L110 60L104 66H96L90 60Z', '#d9d2bd');
    s += poly('M88 46L100 40L100 66H96L90 60Z', '#f0ead8');
    s += poly('M100 40L112 46L110 60L104 66H100Z', '#b4ad98');
    s += poly('M91 49L97 48L97 54L92 54Z', '#0a1212') + poly('M103 48L109 49L108 54L103 54Z', '#0a1212');
    s += glow(94.5, 51, 7, '#5dffb0', 1) + glow(105.5, 51, 7, '#5dffb0', 1);
    s += `<circle cx="94.5" cy="51.2" r="1" fill="#eafff4"/><circle cx="105.5" cy="51.2" r="1" fill="#eafff4"/>`;
    s += poly('M99 56L101 56L100 59Z', '#3a3a30');
    s += poly('M94 61H106L104 66H96Z', '#c9c1aa') + poly('M96 61V66M98 61V66M100 61V66M102 61V66M104 61V66', 'none');
    s += `<path d="M96.5 61V65.5M99 61V66M101.5 61V65.5M104 61V65" stroke="#4a463a" stroke-width=".6"/>`;
    // 剣（体の前に縦）
    s += `<g transform="rotate(14 126 100)">` + poly('M124 28L128 28L129 98L126 104L123 98Z', '#cfd8dc') + poly('M126 28L128 28L129 98L126 104Z', '#8c979c') + poly('M115 98H137L135 102H117Z', '#6a5530') + poly('M124 102H128V114H124Z', '#3a2a1e') + glow(126, 34, 10, '#c8fff0', .5) + `</g>`;
    // 手（籠手）
    s += poly('M116 104L124 102L125 112L118 113Z', '#7d8c90');
    // 床の霧と緑の反射
    s += glow(100, 128, 70, '#2aff90', .18);
    s += poly('M0 136Q40 126 80 134Q130 142 200 130V150H0Z', '#9cffd0', .07);
    s += dots(26, 10, 20, 180, 110, '#9dffcf', 3);
    return s;
  }

  // ===== 2. 宝箱（宝） =====
  function hoard() {
    let s = '';
    s += arch('#1d1512', '#2a1e18', '#33251c');
    s += glow(100, 84, 110, '#ffb43a', .45);
    // 段
    s += poly('M20 124H180L186 150H14Z', '#2a1d14') + poly('M20 124H180L178 128H22Z', '#6b4a2a');
    s += poly('M40 108H160L164 124H36Z', '#3a281a') + poly('M40 108H160L158 112H42Z', '#8a6234');
    // 光の筋
    s += poly('M70 0L84 0L104 108L80 108Z', '#ffe7a0', .08) + poly('M120 0L130 0L120 108L104 108Z', '#ffe7a0', .06);
    // 宝箱
    s += poly('M58 74H142L140 108H60Z', '#7a4a1e') + poly('M58 74H100V108H60Z', '#9a5f26') + poly('M100 74H142L140 108H100Z', '#5e3814');
    s += poly('M60 74L66 44H134L140 74Z', '#2a1408');
    s += poly('M66 44Q70 30 100 28Q130 30 134 44Z', '#a8682a') + poly('M66 44Q70 30 100 28V44Z', '#c7813a');
    s += poly('M74 44H82L80 108H72Z', '#c9a040', .9) + poly('M118 44H126L128 108H120Z', '#8a6a24', .9);
    s += poly('M95 70H105V84H95Z', '#ffd65a') + poly('M98.5 75H101.5V80H98.5Z', '#3a2008');
    // あふれる金貨（面）
    const coin = (x, y, r, k) => poly(`M${x - r} ${y}L${x - r * .6} ${y - r * .5}H${x + r * .6}L${x + r} ${y}L${x + r * .6} ${y + r * .5}H${x - r * .6}Z`, k ? '#ffd65a' : '#e0a83a') + poly(`M${x - r} ${y}L${x - r * .6} ${y - r * .5}H${x}V${y}Z`, '#fff0a8', .7);
    s += poly('M64 58Q100 40 136 58L132 74H68Z', '#e0a83a') + poly('M64 58Q100 40 100 46V74H68Z', '#ffd65a');
    [[76, 56, 5, 1], [90, 50, 5, 0], [108, 50, 5, 1], [124, 56, 5, 0], [100, 58, 6, 1], [84, 64, 5, 0], [116, 64, 5, 1]].forEach(a => s += coin(...a));
    [[50, 116, 6, 1], [62, 120, 5, 0], [140, 118, 6, 0], [152, 114, 5, 1], [128, 120, 4, 1], [72, 114, 4, 1]].forEach(a => s += coin(...a));
    // 宝石
    s += poly('M108 40L113 46L108 52L103 46Z', '#3ad6ff') + poly('M108 40L113 46L108 46Z', '#bff4ff');
    s += poly('M88 42L92 47L88 52L84 47Z', '#ff4a6a') + poly('M88 42L92 47L88 47Z', '#ffc0cc');
    // ろうそく
    [[30, 96], [170, 98]].forEach(([x, y]) => { s += poly(`M${x - 3} ${y}H${x + 3}V${y + 12}H${x - 3}Z`, '#efe2c4') + poly(`M${x} ${y}V${y + 12}H${x + 3}V${y}Z`, '#c9b894') + glow(x, y - 4, 22, '#ffb03a', .7) + poly(`M${x} ${y - 9}L${x + 2.2} ${y - 3}L${x} ${y}L${x - 2.2} ${y - 3}Z`, '#ffe2a0'); });
    s += glow(100, 54, 40, '#fff0b0', .5);
    s += dots(40, 30, 10, 140, 110, '#ffe7a0', 5);
    return s;
  }

  // ===== 3. 行商人（店） =====
  function peddler() {
    let s = '';
    s += arch('#1b1426', '#251c34', '#2d2240');
    s += glow(136, 44, 80, '#ff9a3a', .5);
    // 吊りランタン
    s += `<path d="M136 0V30" stroke="#3a2a1e" stroke-width="1.2"/>` + poly('M130 30H142L144 34L140 50H132L128 34Z', '#3a2a1e') + poly('M132 34H140L138 48H134Z', '#ffcf6a') + glow(136, 41, 30, '#ffcf6a', .9);
    // 屋台の布
    s += poly('M10 22H190L184 40H16Z', '#7a2a3a') + poly('M10 22H190L188 26H12Z', '#a33a50');
    for (let i = 0; i < 9; i++) s += poly(`M${16 + i * 19.5} 40L${25.75 + i * 19.5} 48L${35.5 + i * 19.5} 40Z`, i % 2 ? '#7a2a3a' : '#c9a24a');
    // 行商人（フード・大きな荷）
    s += poly('M40 120L52 70L78 60L104 70L116 120Z', '#3a2a50') + poly('M40 120L52 70L72 64L66 120Z', '#2a1e3c') + poly('M104 70L116 120H94L86 66Z', '#4c3868');
    s += poly('M56 56Q56 34 78 32Q100 34 100 56L96 72H60Z', '#4a3666') + poly('M56 56Q56 34 78 32L76 40Q64 42 62 58L60 72Z', '#33254a');
    s += poly('M66 50L78 46L90 50L88 66H68Z', '#140e1e');
    s += `<circle cx="73" cy="56" r="1.3" fill="#ffd27a"/><circle cx="83" cy="56" r="1.3" fill="#ffd27a"/>`;
    s += poly('M70 64Q78 72 86 64L84 74Q78 78 72 74Z', '#b8b0a0') + poly('M70 64Q74 70 78 70V76Q72 76 72 74Z', '#d8d0c0');
    // 背負った荷
    s += poly('M22 54L44 48L50 96L28 100Z', '#6a4a2a') + poly('M22 54L44 48L40 52L24 58Z', '#8a643a') + poly('M26 66H46V70H26Z', '#3a2a1e');
    // 机と薬瓶
    s += poly('M30 104H190L194 150H26Z', '#3a2618') + poly('M30 104H190L188 109H32Z', '#7a5230');
    const bottle = (x, y, c, c2, h) => poly(`M${x - 1.6} ${y - h - 6}H${x + 1.6}V${y - h}L${x + 6} ${y - h + 6}V${y}H${x - 6}V${y - h + 6}L${x - 1.6} ${y - h}Z`, c) + poly(`M${x} ${y - h - 6}H${x + 1.6}V${y - h}L${x + 6} ${y - h + 6}V${y}H${x}Z`, c2) + poly(`M${x - 4} ${y - h + 8}H${x - 2.6}V${y - 3}H${x - 4}Z`, '#ffffff', .55) + poly(`M${x - 2.2} ${y - h - 9}H${x + 2.2}V${y - h - 6}H${x - 2.2}Z`, '#a37a4a');
    s += bottle(118, 104, '#e2483a', '#a82a22', 12) + bottle(136, 104, '#3a9ae2', '#22609a', 16) + bottle(154, 104, '#4ad27a', '#2a8a4a', 10) + bottle(172, 104, '#e2c23a', '#a2861a', 13);
    s += glow(136, 92, 30, '#ffcf6a', .35);
    // 値札
    s += poly('M114 114H128V124H114Z', '#efe2c4') + poly('M132 114H146V124H132Z', '#efe2c4') + poly('M150 114H164V124H150Z', '#efe2c4');
    s += `<g font-family="Zen Kaku Gothic New" font-weight="900" font-size="6.5" fill="#3a2a1e" text-anchor="middle"><text x="121" y="121.5">8</text><text x="139" y="121.5">?</text><text x="157" y="121.5">3</text></g>`;
    s += dots(22, 20, 50, 170, 60, '#ffd9a0', 7);
    return s;
  }

  // ===== 4. 亡骸（前の冒険者） =====
  function remains() {
    let s = '';
    s += arch('#10161f', '#18212e', '#1d2838');
    s += glow(118, 62, 70, '#6ab8ff', .45);
    s += poly('M0 116L200 112V150H0Z', '#0c1118') + poly('M0 116L200 112V116L0 120Z', '#26384c', .8);
    // 壁にもたれた亡骸
    s += `<ellipse cx="92" cy="122" rx="52" ry="6" fill="#000" opacity=".5"/>`;
    s += poly('M56 120L64 84L96 76L110 92L104 120Z', '#3a3248') + poly('M56 120L64 84L80 80L76 120Z', '#2a2436') + poly('M96 76L110 92L104 120H92Z', '#4a4060');
    // 外套のひだ
    s += poly('M64 84L74 82L70 120H62Z', '#332c40', .8);
    // 頭蓋（うつむき）
    s += poly('M70 64L82 58L94 62L94 76L86 82L76 80L70 74Z', '#cfc8b4') + poly('M70 64L82 58L82 81L76 80L70 74Z', '#e8e2d0') + poly('M82 58L94 62L94 76L86 82L82 81Z', '#a8a290');
    s += poly('M74 68L80 67L80 72L75 72Z', '#0c1018') + poly('M85 68L91 69L90 73L85 72Z', '#0c1018');
    // 兜
    s += poly('M66 62L82 50L98 58L96 64L82 56L70 66Z', '#6a7680') + poly('M66 62L82 50L82 56L70 66Z', '#8a969e');
    // 腕と骨の手
    s += poly('M98 92L120 98L118 102L96 98Z', '#4a4060') + poly('M118 98L126 100L124 104L118 102Z', '#d8d0bc');
    // 落ちた剣
    s += poly('M114 116L178 108L179 111L115 119Z', '#b8c4ca') + poly('M114 116L178 108L178 109.5L114 117.5Z', '#e8f0f4') + poly('M108 112L112 124L115 123L111 111Z', '#7a6030');
    // 背負い袋（拾える）
    s += poly('M30 92L52 88L56 118L32 120Z', '#7a5a34') + poly('M30 92L52 88L50 92L32 96Z', '#9a7a48') + poly('M34 102H52V106H34Z', '#4a3420');
    s += glow(42, 104, 22, '#ffd27a', .55);
    // 青い魂の火（ゲームっぽさ：前の冒険者の名残）
    s += glow(132, 58, 34, '#7ac8ff', .9);
    s += poly('M132 38L139 52L136 62L132 66L128 62L125 52Z', '#8fd2ff') + poly('M132 46L135 54L132 62L129 54Z', '#e8f6ff');
    s += poly('M128 64Q122 72 126 80Q128 74 132 70Z', '#5aa8ff', .5);
    // 紙切れ（メモ）
    s += poly('M150 92L166 88L170 100L154 104Z', '#e8dcc0') + poly('M153 93L165 90M154 96L166 93M155 99L163 97', 'none');
    s += `<path d="M153 93.5L164 90.8M154 96.5L165 93.8M155 99.5L162 97.7" stroke="#6a5a40" stroke-width=".6"/>`;
    s += dots(30, 90, 20, 90, 90, '#bfe4ff', 9);
    return s;
  }


  // ===== 5. 大ネズミ（遭遇） =====
  function rat() {
    let s = arch('#17130f', '#221b15', '#2a2119');
    s += glow(40, 40, 60, '#ffb14a', .35);
    s += poly('M0 112L200 108V150H0Z', '#120e0a') + poly('M0 112L200 108V112L0 116Z', '#3a2c1e', .8);
    // 下水の格子
    s += poly('M120 60H176V112H120Z', '#0a0806'); for (let i = 0; i < 5; i++) s += poly(`M${124 + i * 11} 60H${127 + i * 11}V112H${124 + i * 11}Z`, '#3a3a40');
    s += glow(148, 92, 30, '#7aff8a', .25);
    s += `<ellipse cx="88" cy="122" rx="54" ry="6" fill="#000" opacity=".5"/>`;
    // 体
    s += poly('M40 118Q36 86 70 76Q104 70 126 92L134 112L120 120Z', '#5a4a40') + poly('M40 118Q36 86 70 76L80 120Z', '#4a3c34') + poly('M70 76Q104 70 126 92L104 96Z', '#7a6656');
    // 頭
    s += poly('M118 84L150 96L156 104L132 112L116 104Z', '#6a5a4e') + poly('M118 84L150 96L132 100Z', '#8a7666');
    s += poly('M156 104L160 102L159 106Z', '#d88a8a');
    s += poly('M114 76L124 66L128 82Z', '#7a6656') + poly('M118 76L124 70L126 80Z', '#c88a86');
    s += `<circle cx="138" cy="96" r="2.4" fill="#ffd25a"/><circle cx="138.4" cy="96" r="1" fill="#1a0a05"/>` + glow(138, 96, 8, '#ffd25a', .8);
    s += `<path d="M152 104L172 100M152 106L172 108M150 102L168 94" stroke="#c8b8a8" stroke-width=".6"/>`;
    s += poly('M140 108L144 108L143 113Z', '#f0e8d0') + poly('M145 107L148 107L147 112Z', '#f0e8d0');
    // しっぽ・足
    s += `<path d="M42 112Q16 116 12 100Q10 90 20 86" stroke="#b8908a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    s += poly('M60 116L56 122H68L66 116Z', '#4a3c34') + poly('M104 112L102 120H112L110 112Z', '#5a4a40');
    s += dots(16, 10, 20, 180, 80, '#ffd9a0', 4);
    return s;
  }
  // ===== 6. ゴブリン（遭遇） =====
  function goblin() {
    let s = arch('#121a12', '#1a2618', '#20301d');
    s += glow(150, 50, 70, '#ff8a3a', .5);
    s += poly('M150 30L156 48H144Z', '#ffcf6a') + poly('M147 48H153V70H147Z', '#4a3020');
    s += poly('M0 120L200 116V150H0Z', '#0e140c') + poly('M0 120L200 116V120L0 124Z', '#2c3a22', .8);
    s += `<ellipse cx="96" cy="128" rx="44" ry="6" fill="#000" opacity=".5"/>`;
    // 体
    s += poly('M66 128L72 84L96 76L120 84L126 128Z', '#5a4a2a') + poly('M66 128L72 84L90 80L84 128Z', '#463a20') + poly('M120 84L126 128H108L104 80Z', '#6e5a34');
    s += poly('M80 96H112L110 104H82Z', '#8a5a2a');
    // 頭
    s += poly('M74 52Q74 34 96 32Q118 34 118 52L112 72L96 78L80 72Z', '#7a9a3e') + poly('M74 52Q74 34 96 32L96 78L80 72Z', '#8eb04a') + poly('M118 52L112 72L96 78L96 32Q118 34 118 52Z', '#5e7a2e');
    s += poly('M74 48L50 38L70 58Z', '#8eb04a') + poly('M118 48L142 38L122 58Z', '#5e7a2e');
    s += poly('M82 50L92 52L90 56L82 55Z', '#1a1a0a') + poly('M100 52L110 50L110 55L102 56Z', '#1a1a0a');
    s += `<circle cx="87" cy="53.5" r="1.6" fill="#ffe24a"/><circle cx="105" cy="53.5" r="1.6" fill="#ffe24a"/>` + glow(87, 53, 6, '#ffe24a', .7) + glow(105, 53, 6, '#ffe24a', .7);
    s += poly('M86 64Q96 70 106 64L104 68Q96 72 88 68Z', '#2a1a0a') + poly('M89 65L91 68L93 66Z', '#f0e8d0') + poly('M99 66L101 68L103 65Z', '#f0e8d0');
    // 短剣と盾
    s += poly('M128 100L156 70L159 73L131 103Z', '#c8d0d4') + poly('M128 100L156 70L157 71L129 101Z', '#f0f4f6') + poly('M124 98L132 106L129 109L121 101Z', '#5a3a1e');
    s += poly('M50 92Q50 80 62 78Q74 80 74 92Q74 108 62 114Q50 108 50 92Z', '#6a4a24') + poly('M50 92Q50 80 62 78L62 114Q50 108 50 92Z', '#7e5a2e') + `<circle cx="62" cy="94" r="3" fill="#9aa4a8"/>`;
    s += dots(18, 20, 20, 170, 90, '#ffcf9a', 6);
    return s;
  }

  // ===== 7. 深淵の書記（ボス）：宙に浮く巨大な本、目とインクの触手、羽根ペン =====
  function scribe() {
    let s = arch('#100a16', '#181022', '#1f142c');
    s += glow(100, 66, 92, '#ff3a3a', .42);
    s += `<circle cx="100" cy="66" r="52" fill="none" stroke="#ff5a4a" stroke-width="2" opacity=".75"/><circle cx="100" cy="66" r="44" fill="none" stroke="#ff8a6a" stroke-width="1" opacity=".55" stroke-dasharray="3 2"/>`;
    s += poly('M0 124L200 120V150H0Z', '#0b0710') + poly('M0 124L200 120V124L0 128Z', '#3a1a2a', .8);
    // インクの触手（床から）
    [[40, 140, 62, 96], [70, 146, 80, 104], [130, 146, 120, 104], [162, 140, 140, 96]].forEach(([x0, y0, x1, y1], k) => {
      s += `<path d="M${x0 - 6} ${y0}Q${x0 - 14} ${(y0 + y1) / 2} ${x1} ${y1}Q${x0 + 8} ${(y0 + y1) / 2 + 6} ${x0 + 6} ${y0}Z" fill="#140a14"/>`;
      s += `<path d="M${x0 - 2} ${y0 - 6}Q${x0 - 8} ${(y0 + y1) / 2} ${x1 + 1} ${y1 + 2}" stroke="#4a1a3a" stroke-width="1.4" fill="none"/>`;
    });
    // 影
    s += `<ellipse cx="100" cy="132" rx="58" ry="7" fill="#000" opacity=".55"/>`;
    // 開いた巨大な本（左右のページ）
    s += poly('M38 70L100 82L100 122L42 110Z', '#e9ddc2') + poly('M100 82L162 70L158 110L100 122Z', '#d2c4a4');
    s += poly('M38 70L100 82L100 86L40 74Z', '#fff6e2', .7);
    s += poly('M34 74L38 70L42 110L36 114Z', '#5a1a2a') + poly('M166 74L162 70L158 110L164 114Z', '#3a1020');
    s += poly('M36 114L100 126L164 114L158 110L100 122L42 110Z', '#4a1424');
    // ページの文字（赤い筆記）
    for (let k = 0; k < 5; k++) { s += `<path d="M${48} ${84 + k * 6}L${92} ${92 + k * 6}M${108} ${92 + k * 6}L${150} ${84 + k * 6}" stroke="#8a2a2a" stroke-width=".9" opacity=".7"/>`; }
    // ページの中央の目
    s += poly('M74 96Q100 78 126 96Q100 114 74 96Z', '#f6eedc') + poly('M74 96Q100 78 126 96Q100 88 74 96Z', '#d8ccb0');
    s += `<circle cx="100" cy="96" r="9" fill="#b0201a"/><circle cx="100" cy="96" r="4" fill="#120808"/><circle cx="97" cy="93" r="1.6" fill="#fff"/>`;
    s += glow(100, 96, 22, '#ff6a4a', .6);
    // 浮かぶ羽根ペン
    s += poly('M140 64L178 14L183 17L146 67Z', '#efe8dc') + poly('M140 64L178 14L180 15L143 66Z', '#ffffff') + poly('M178 14Q194 4 188 26L183 17Z', '#d8cfc0') + poly('M139 65L136 72L142 67Z', '#1a0e14');
    s += `<path d="M137 72Q134 82 140 90" stroke="#1a0e14" stroke-width="2.2" fill="none"/>`;
    // 宙に浮くインクのしずく
    [[56, 54, 3], [146, 44, 2.4], [68, 34, 2], [128, 30, 2.6], [36, 48, 1.8]].forEach(([x, y, r]) => s += `<path d="M${x} ${y - r * 1.8}Q${x + r} ${y} ${x} ${y + r}Q${x - r} ${y} ${x} ${y - r * 1.8}Z" fill="#1a0814"/>` + glow(x, y, r * 3, '#ff6a4a', .25));
    s += dots(26, 20, 10, 160, 100, '#ff9a7a', 11);
    return s;
  }
  // ===== 8. 起き上がった骸骨（ドクロの目に呼ばれて）：骨の山から半身を起こす =====
  function bones() {
    let s = arch('#121614', '#1a201d', '#202824');
    s += glow(100, 70, 70, '#8affd0', .3);
    s += poly('M0 118L200 114V150H0Z', '#0e120f') + poly('M0 118L200 114V118L0 122Z', '#2a3a32', .8);
    s += `<ellipse cx="100" cy="128" rx="62" ry="7" fill="#000" opacity=".5"/>`;
    // 骨の山
    const pile = 'M36 132Q48 110 70 114Q100 104 130 114Q152 110 164 132Z';
    s += poly(pile, '#cdc3a8') + poly('M36 132Q48 110 70 114Q90 108 100 110L96 132Z', '#e2d9c0') + poly('M100 110Q130 106 164 132H104Z', '#b3a98e');
    [[50, 124, 72, 118], [82, 128, 108, 116], [116, 126, 144, 120], [60, 116, 66, 128]].forEach(([a, b, c2, d]) => s += poly(`M${a} ${b - 2}L${c2} ${d - 2}L${c2} ${d + 2}L${a} ${b + 2}Z`, '#efe6cf') + `<circle cx="${a}" cy="${b}" r="3" fill="#efe6cf"/><circle cx="${c2}" cy="${d}" r="3" fill="#efe6cf"/>`);
    // 半身の骸骨（片腕を山について起き上がる）
    s += poly('M98 112L104 112L104 72L98 72Z', '#e8dfc6');
    for (let k = 0; k < 4; k++) { const y = 78 + k * 8, w = 15 - k * 2; s += poly(`M101 ${y}Q${101 - w} ${y - 3} ${101 - w + 2} ${y + 5}L${101 - w + 4} ${y + 4}Q${101 - w + 2} ${y} 101 ${y + 2}Z`, '#e8dfc6') + poly(`M101 ${y}Q${101 + w} ${y - 3} ${101 + w - 2} ${y + 5}L${101 + w - 4} ${y + 4}Q${101 + w - 2} ${y} 101 ${y + 2}Z`, '#cfc5ab'); }
    // 頭蓋（傾いている）
    s += `<g transform="rotate(-12 101 56)">` + poly('M89 52L101 44L113 52L111 66L105 72H97L91 66Z', '#ece4cc') + poly('M101 44L113 52L111 66L105 72H101Z', '#c9bfa4') + poly('M92 55L98 54L98 60L93 60Z', '#0a1210') + poly('M104 54L110 55L109 60L104 60Z', '#0a1210') + `<circle cx="95.5" cy="57.3" r="1.3" fill="#9dffd0"/><circle cx="106.5" cy="57.3" r="1.3" fill="#9dffd0"/>` + poly('M95 66H107L105 71H97Z', '#d8cfb4') + `</g>`;
    s += glow(101, 57, 16, '#8affd0', .7);
    // 腕：左は山につく、右は錆びた剣
    s += poly('M90 80L72 98L76 112L80 111L77 99L93 84Z', '#e2d9c0');
    s += poly('M112 80L128 70L132 72L116 84Z', '#e2d9c0') + poly('M128 70L150 38L154 40L132 72Z', '#8a7a62') + poly('M128 70L150 38L151 39L130 71Z', '#b8a88a') + poly('M124 68L134 76L132 78L122 70Z', '#5a3a1e');
    // 立ちのぼる霊気
    s += `<path d="M84 104Q76 84 86 66M118 104Q128 84 116 62" stroke="#8affd0" stroke-width="1.2" fill="none" opacity=".45"/>`;
    s += dots(24, 30, 20, 140, 90, '#bfffe4', 8);
    return s;
  }
  // ===== 9. 古き墓守：冠をいただく大柄な骸骨騎士、紫の炎と両手剣 =====
  function elder() {
    let s = arch('#130f1a', '#1c1626', '#231c30');
    [[30, 58], [170, 58]].forEach(([x, y]) => { s += poly(`M${x - 3} ${y}H${x + 3}L${x + 2} ${y + 18}H${x - 2}Z`, '#2a2030') + glow(x, y - 6, 44, '#b07aff', .55) + poly(`M${x} ${y - 20}L${x + 6} ${y - 6}L${x + 2} ${y}H${x - 2}L${x - 6} ${y - 6}Z`, '#c49aff') + poly(`M${x} ${y - 13}L${x + 2.6} ${y - 5}L${x} ${y - 1}L${x - 2.6} ${y - 5}Z`, '#f4eaff'); });
    s += poly('M0 124L200 122V150H0Z', '#0c0910') + poly('M0 124L200 122V126L0 128Z', '#2c2240', .8);
    s += `<ellipse cx="100" cy="132" rx="56" ry="7" fill="#000" opacity=".55"/>`;
    // 外套（幅広）
    s += poly('M50 132L66 70L100 58L134 70L150 132Z', '#2a1e3c') + poly('M50 132L66 70L88 62L80 132Z', '#1c1430') + poly('M134 70L150 132H122L112 62Z', '#3c2c56');
    // 鎧の胴（金の縁）
    s += poly('M78 72L100 66L122 72L118 108L100 114L82 108Z', '#6a6f78') + poly('M78 72L100 66L100 114L82 108Z', '#8a909a') + `<path d="M78 72L100 66L122 72L118 108L100 114L82 108Z" fill="none" stroke="#c9a24a" stroke-width="1.6"/>`;
    s += poly('M92 80L100 78L108 80L106 92L100 95L94 92Z', '#3a2e48');
    // 大きな肩当て
    s += poly('M58 74L78 64L88 72L80 88L60 86Z', '#9aa0aa') + poly('M58 74L78 64L78 88L60 86Z', '#b6bcc4');
    s += poly('M142 74L122 64L112 72L120 88L140 86Z', '#6a7078');
    // 頭蓋と冠
    s += poly('M86 42L100 34L114 42L112 58L105 64H95L88 58Z', '#ddd5bd') + poly('M86 42L100 34L100 64H95L88 58Z', '#f2ecda') + poly('M100 34L114 42L112 58L105 64H100Z', '#b8b09a');
    s += poly('M90 45L97 44L97 51L91 51Z', '#0e0a14') + poly('M103 44L110 45L109 51L103 51Z', '#0e0a14') + `<circle cx="94" cy="47.6" r="1.4" fill="#e0c4ff"/><circle cx="106" cy="47.6" r="1.4" fill="#e0c4ff"/>` + glow(94, 47, 7, '#c49aff', .9) + glow(106, 47, 7, '#c49aff', .9);
    s += poly('M86 36L88 24L93 32L100 20L107 32L112 24L114 36Z', '#d8a83a') + poly('M86 36H114V40H86Z', '#b8862a') + `<circle cx="100" cy="30" r="2.2" fill="#c43a5a"/>`;
    // 両手剣（体の前に、柄を両手で）
    s += poly('M97 18L103 18L104 106L100 114L96 106Z', '#d4dce0') + poly('M100 18L103 18L104 106L100 114Z', '#9aa4aa') + poly('M84 104H116L113 109H87Z', '#c9a24a') + poly('M97 109H103V126H97Z', '#3a2a1e') + glow(100, 24, 12, '#e8d8ff', .5);
    s += poly('M90 104L98 102L98 112L91 112Z', '#8a909a') + poly('M102 102L110 104L109 112L102 112Z', '#6a7078');
    s += dots(26, 14, 16, 172, 110, '#dcc4ff', 5);
    return s;
  }
  // ===== 10. 青い影：前の冒険者の名残。揺らめく青い人影 =====
  function shade() {
    let s = arch('#0c1220', '#121a2c', '#162034');
    s += glow(100, 70, 86, '#4aa0ff', .45);
    s += poly('M0 120L200 116V150H0Z', '#080c16') + poly('M0 120L200 116V120L0 124Z', '#1e3050', .8);
    // 床に落ちた兜と剣（前の冒険者の物）
    s += poly('M40 122L74 118L75 121L41 125Z', '#8a96a0') + poly('M150 118Q150 108 160 108Q170 108 170 118Z', '#6a7680') + poly('M150 118H170V121H150Z', '#4a5660');
    // 顔のない黒い人影（頭・肩・腕のある人の形、裾は煙のようにほどける）。縁だけ青く光る
    const fig = 'M100 32Q110 32 110 44Q110 53 104 57L104 62Q119 64 124 76Q128 90 127 106Q126 116 123 126Q118 117 113 126Q108 115 102 126Q96 116 91 126Q85 117 79 126Q74 116 73 106Q72 90 76 76Q81 64 96 62L96 57Q90 53 90 44Q90 32 100 32Z';
    s += `<path d="${fig}" fill="none" stroke="#7ac4ff" stroke-width="4" opacity=".55" filter="url(#mdry)"/><path d="M78 80Q68 98 63 116M122 80Q132 98 139 114" stroke="#7ac4ff" stroke-width="11" fill="none" stroke-linecap="round" opacity=".3" filter="url(#mdry)"/>`;
    s += `<path d="${fig}" fill="#05070c"/>` + (SA ? SA.stroke(fig, { w: .9, amp: .5, c: '#1a2a44', op: .9 }) : '');
    // 下げた腕と、ほどけて流れる影
    s += `<path d="M78 80Q68 98 63 116" stroke="#05070c" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M122 80Q132 98 139 114" stroke="#05070c" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M80 124Q66 128 50 124M120 124Q136 129 152 125" stroke="#05070c" stroke-width="3" fill="none" opacity=".7"/>`;
    // 立ちのぼる青い火の粉
    s += dots(40, 50, 14, 100, 110, '#cfeaff', 13);
    return s;
  }
  const ART = { warden, hoard, peddler, remains, rat, goblin, scribe, bones, elder, shade };
  // マットな質感：形の縁をわずかに揺らし、彩度を少し落とし、紙の繊維・粒・ハッチングを重ねる。光は粒でかすれさせ、白飛びはなし
  const MATTE = `<filter id="mshape" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="d" type="saturate" values=".82"/></filter>
<filter id="mdry" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.75" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
<filter id="mgrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .32  0 0 0 0 .26  0 0 0 0 .2  0 0 0 -1.3 .95"/></filter>
<filter id="mfiber" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .55" numOctaves="2" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .96  0 0 0 0 .92  0 0 0 0 .84  0 0 0 -1.6 1.05"/></filter>
<pattern id="mhatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 1.6H3.2" stroke="#1c120c" stroke-width=".45"/></pattern>
<pattern id="mhatch2" width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><path d="M0 2.3H4.6" stroke="#1c120c" stroke-width=".35"/></pattern>
<filter id="medge" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="d" type="luminanceToAlpha" result="l"/><feConvolveMatrix in="l" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" kernelUnitLength=".5" preserveAlpha="false" result="e"/><feComponentTransfer in="e" result="e2"><feFuncA type="linear" slope="7" intercept="-.1"/></feComponentTransfer><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="9" result="w"/><feDisplacementMap in="e2" in2="w" scale=".9" xChannelSelector="R" yChannelSelector="G" result="e3"/><feFlood flood-color="#22150c"/><feComposite in2="e3" operator="in"/></filter>
<filter id="mlum1" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="d" type="matrix" values=".3 .59 .11 0 0  .3 .59 .11 0 0  .3 .59 .11 0 0  0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="0 0 .35 1 1 .7 .2 0"/><feFuncG type="table" tableValues="0 0 .35 1 1 .7 .2 0"/><feFuncB type="table" tableValues="0 0 .35 1 1 .7 .2 0"/></feComponentTransfer></filter>
<filter id="mlum2" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="d" type="matrix" values=".3 .59 .11 0 0  .3 .59 .11 0 0  .3 .59 .11 0 0  0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="0 0 .2 .9 .5 0 0 0"/><feFuncG type="table" tableValues="0 0 .2 .9 .5 0 0 0"/><feFuncB type="table" tableValues="0 0 .2 .9 .5 0 0 0"/></feComponentTransfer></filter>
<pattern id="phatch" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(42)"><path d="M0 1.1H2.2" stroke="#24180f" stroke-width=".5" stroke-linecap="round"/></pattern>
<pattern id="phatch2" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 1.3H2.6" stroke="#2e2219" stroke-width=".36"/></pattern>
<filter id="mpencil" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4 .25" numOctaves="2" seed="21" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale=".7" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2 1.6" result="gm"/><feComposite in="d" in2="gm" operator="in"/></filter>
<linearGradient id="lgsh" x1="0" y1="0" x2="1" y2="1"><stop offset=".25" stop-color="#000"/><stop offset=".75" stop-color="#fff"/></linearGradient><mask id="mgr"><rect width="200" height="150" fill="url(#lgsh)"/></mask>
<radialGradient id="vig2" cx=".5" cy=".45" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>`;
  const noWhite = s => s.replace(/#ffffff|#fff(?![0-9a-f])/gi, '#efe5cf').replace(/#fff[0-9a-f]{3}/gi, m => m.slice(0, 1) + 'f0e6d0');
  function svgOf(id) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150" width="800" height="600" preserveAspectRatio="xMidYMid slice"><defs>${MATTE}</defs>`
      // 構図：題名の帯に頭がかからないよう、絵を少し縮めて下げる（周りはぼかした同じ絵で埋める）
      + (() => { const a = noWhite(ART[id]()), T = 'translate(9 13) scale(.91)';
        return `<mask id="md1"><g transform="${T}" filter="url(#mlum1)">${a}</g></mask><mask id="md2"><g transform="${T}" filter="url(#mlum2)">${a}</g></mask>`
          + `<rect width="200" height="150" fill="#0d0a10"/>`
          + `<g transform="${T}"><g filter="url(#mshape)">${a}</g></g>`
          // 鉛筆のハッチング：暗いところほど濃く、いちばん暗いところは交差させる
          + `<g filter="url(#mpencil)" style="mix-blend-mode:multiply"><g mask="url(#mgr)"><rect width="200" height="150" fill="url(#phatch)" mask="url(#md1)" opacity=".75"/><rect width="200" height="150" fill="url(#phatch2)" mask="url(#md2)" opacity=".6"/></g></g>`
          // ペンの輪郭：形の縁にインクの線（地図と同じ揺らぐ線）
          + `<g transform="${T}" filter="url(#medge)" opacity=".9">${a}</g>`; })()
      + `<rect width="200" height="150" filter="url(#mfiber)" opacity=".22" style="mix-blend-mode:soft-light"/><rect width="200" height="150" filter="url(#mgrain)" opacity=".55" style="mix-blend-mode:multiply"/>`
      + `<rect width="200" height="150" fill="url(#vig2)"/></svg>`;
  }
  // 絵は tools/bakeart.js で前もって webp に焼いて art/ に置いてある（開くたびにフィルターを計算しない）。絵を変えたら焼き直して ART_V を上げる
  const ART_V = 3;
  const ART_DIR = (() => { try { const c = document.currentScript; return c && c.src ? new URL('art/', c.src).href : 'art/'; } catch (e) { return 'art/'; } })();
  const artURL = id => `${ART_DIR}${id}.webp?v=${ART_V}`;
  function art(id) {
    if (typeof document === 'undefined') return svgOf(id).replace('<svg ', '<svg style="display:block;width:100%;height:100%" ');
    return `<img class="cart" src="${artURL(id)}" alt="" draggable="false" decoding="async" style="display:block;width:100%;height:100%;object-fit:cover">`;
  }

  // 統合ダイスの小さな面（数字＋紋章）
  const FACE = { 1: 'skull', 2: 'loot', 3: 'sword', 4: 'torch', 5: 'shield', 6: 'moon' };
  const SYM = {
    sword: '<path d="M4 20L16 8L19 5L18 9L7 21Z" fill="currentColor"/><path d="M4 17L8 21" stroke="currentColor" stroke-width="2"/>',
    shield: '<path d="M12 3L20 6Q20 16 12 21Q4 16 4 6Z" fill="currentColor"/>',
    loot: '<path d="M4 11Q4 6 12 6Q20 6 20 11Z M4 11H20V19H4Z" fill="currentColor"/>',
    torch: '<path d="M10 12H14L13 21H11Z" fill="currentColor"/><path d="M12 2Q7 7 9 11Q12 13 15 11Q17 7 12 2Z" fill="currentColor"/>',
    skull: '<path d="M12 3Q19 3 19 10Q19 14 16 15V19H8V15Q5 14 5 10Q5 3 12 3Z" fill="currentColor"/><circle cx="9.5" cy="10" r="2" fill="#fff"/><circle cx="14.5" cy="10" r="2" fill="#fff"/>',
    moon: '<path d="M15 3Q7 5 7 12Q7 19 15 21Q5 22 3.5 13Q3 4 15 3Z" fill="currentColor"/>'
  };
  const SCOL = { sword: '#b0382a', shield: '#3a6a9a', loot: '#b8861a', torch: '#d0661a', skull: '#2a2a2a', moon: '#6a4a9a' };
  function face(n, sz) {
    sz = sz || 15; const f = FACE[n];
    return `<span style="display:inline-flex;align-items:center;gap:0;height:${sz}px;padding:0 2px 0 3px;margin-right:2px;border-radius:4px;background:#fffaf0;border:1px solid #6a5a44;font-family:'Zen Kaku Gothic New';font-weight:900;font-size:${sz * .62}px;color:#2a1d14;vertical-align:middle">${n}<svg viewBox="0 0 24 24" width="${sz * .7}" height="${sz * .7}" style="color:${SCOL[f]}">${SYM[f]}</svg></span>`;
  }

  // ---- カード ----
  const TYPE = { foe: '#a8322a', loot: '#c9962a', shop: '#7a4aa8', remains: '#3a7ab8', trap: '#7a7a7a', event: '#3a8a5a' };
  const TICON = {
    foe: SYM.skull, loot: SYM.loot, event: SYM.moon, trap: '<path d="M3 20L6 8L9 20M10 20L13 5L16 20M17 20L19 10L21 20" fill="currentColor"/>',
    shop: '<path d="M4 9H20L19 20H5Z M8 9Q8 4 12 4Q16 4 16 9" fill="currentColor" stroke="currentColor" stroke-width="1.4"/>',
    remains: '<path d="M12 3Q18 3 18 9Q18 13 15 14V20H9V14Q6 13 6 9Q6 3 12 3Z" fill="currentColor"/><path d="M4 21Q12 16 20 21" stroke="currentColor" stroke-width="1.6" fill="none"/>'
  };
  // 題名の文字：1行に収まる大きさ。12px 未満になる長い名前は2行に折って12px以上を保つ
  function nameFont(name, k) {
    const n = [...String(name)].length * (/[\u3000-\u9fff\uac00-\ud7af]/.test(name) ? 1.6 : 1), fs = 15.5 * k * Math.min(1, 12 / Math.max(12, n));
    if (fs >= 12) return `font-size:${fs}px;letter-spacing:.06em;white-space:nowrap`;
    return `font-size:${Math.max(12, Math.min(11.2 * k, fs * 2))}px;letter-spacing:0;white-space:normal;line-height:1.02`;
  }
  function card(o) {
    const W = o.w || 240, H = Math.round(W * 88 / 63), k = W / 240;
    const tc = TYPE[o.type];
    const rows = (o.rows || []).map((r, i) => r.length === 1 ? `<div style="flex:1 1 auto;display:flex;align-items:center;padding:${3 * k}px ${8 * k}px;font-size:${((n => n > 70 ? 10 : n > 34 ? 11 : 12)(String(r[0]).replace(/<[^>]+>/g, '').length)) * k}px;font-weight:700;color:#2a1d14;line-height:1.3;${i % 2 ? '' : 'background:#00000008'}">${r[0]}</div>` : `<div style="flex:1 1 auto;display:flex;align-items:center;gap:${6 * k}px;padding:${2.2 * k}px ${8 * k}px;min-height:${21 * k}px;${i % 2 ? '' : 'background:#00000008'}"><div style="width:${(o.c1 || 50) * k}px;flex:none;white-space:nowrap;font-size:${12.5 * k}px;font-weight:700;color:#2a1d14">${r[0]}</div><div style="flex:1;min-width:0;font-size:${12.5 * k}px;color:#2a1d14;line-height:1.2">${r[1]}</div><div style="flex:none;font-family:'Zen Kaku Gothic New';font-weight:700;font-size:${12 * k}px;color:#4a3a28;text-align:right">${r[2] || ''}</div></div>`).join('');
    return `<div class="card2" style="width:${W}px;height:${H}px;position:relative;border-radius:${11 * k}px;overflow:hidden;background:#17121b;box-shadow:0 0 0 ${1.5 * k}px #0b080d inset;${o.style || ''}">
  <div style="position:absolute;left:${7 * k}px;right:${7 * k}px;top:${7 * k}px;height:${H * .46}px;border-radius:${6 * k}px ${6 * k}px 0 0;overflow:hidden">${art(o.art)}</div>
  <div style="position:absolute;left:${7 * k}px;right:${7 * k}px;top:${7 * k + H * .46 - 2}px;bottom:${7 * k}px;border-radius:0 0 ${6 * k}px ${6 * k}px;background:#efe4c8;background-image:radial-gradient(120% 90% at 50% 0,#f6eed8,#e4d6b2);display:flex;flex-direction:column;overflow:hidden">
    <div style="padding-top:${8 * k}px;font-family:'Zen Kaku Gothic New';font-weight:700;font-size:${10.5 * k}px;letter-spacing:.08em;color:#8a7454;display:flex;padding-left:${8 * k}px;padding-right:${8 * k}px"><span style="width:${(o.c1 || 50) * k}px">${o.h[0]}</span><span style="flex:1">${o.h[1]}</span><span>${o.h[2] || ''}</span></div>
    <div style="margin-top:${3 * k}px;border-top:${1 * k}px solid #c9b48a;flex:1 1 auto;display:flex;flex-direction:column;max-height:${(o.rows || []).length * 34 * k}px">${rows}</div>
    ${o.foot && (o.rows || []).length < 5 && (o.rows || []).filter(r => r.length === 1).reduce((a, r) => a + String(r[0]).replace(/<[^>]+>/g, '').length, 0) < 80 ? `<div class="cfoot" style="margin-top:auto;padding:${4 * k}px ${10 * k}px ${8 * k}px;font-family:'Shippori Mincho B1';font-size:${11 * k}px;color:#7a6446;text-align:center;font-style:italic">${o.foot}</div>` : ''}
  </div>
  <svg viewBox="0 0 240 40" width="${W}" height="${40 * k}" style="position:absolute;left:0;top:${12 * k}px;overflow:visible">
    <path d="M30 6H226L220 18L226 30H30Z" fill="#000" opacity=".35" transform="translate(1 2)"/>
    <path d="M30 6H226L220 18L226 30H30Z" fill="#f1e6c8"/><path d="M30 6H226L224 9H30Z" fill="#fffaf0" opacity=".7"/><path d="M30 27H224L226 30H30Z" fill="#c9b48a"/>
    <circle cx="27" cy="18" r="15" fill="#000" opacity=".35" transform="translate(1 2)"/>
    <circle cx="27" cy="18" r="15" fill="${tc}"/><circle cx="27" cy="18" r="15" fill="none" stroke="#f1e6c8" stroke-width="2.2"/><circle cx="27" cy="18" r="11.5" fill="none" stroke="#00000030" stroke-width="1"/>
    <g transform="translate(18 9) scale(.75)" style="color:#fff6e6">${TICON[o.type]}</g>
    ${o.badge ? `<rect x="${226 - 8 - 7 * String(o.badge).length}" y="9" width="${7 * String(o.badge).length + 8}" height="18" rx="3" fill="#2a1d14"/><text x="${222 - 3.5 * String(o.badge).length}" y="22" text-anchor="middle" font-family="Zen Kaku Gothic New" font-weight="900" font-size="12" fill="#f1e6c8">${o.badge}</text>` : ''}
  </svg>
  <div style="position:absolute;left:${50 * k}px;top:${18 * k}px;height:${24 * k}px;right:${(o.badge ? 22 + 7 * String(o.badge).length : 14) * k}px;display:flex;align-items:center;direction:ltr;overflow:hidden;font-family:'Shippori Mincho B1';font-weight:800;${nameFont(o.name, k)};color:#2a1d14">${o.name}</div>
</div>`;
  }
  const DEFS = `<radialGradient id="vig2" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>`;
  // 先に読み込んでデコードしておく（入口で出る敵・宝箱から順に）。参照を持ち続けてデコード済みのまま保つ
  const HELD = {};
  function warm(ids) {
    if (typeof Image === 'undefined' || typeof document === 'undefined') return; const q = (ids || Object.keys(ART)).slice(), t0 = performance.now();
    let run = 2; const next = () => { const id = q.shift(); if (!id) { if (!--run) window.__baked = Math.round(performance.now() - t0) || 1; return; } if (HELD[id]) return next();
      const im = new Image(); HELD[id] = im; im.src = artURL(id); (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(next); };
    next(); next();
  }
  function paint() {}
  const WARM = {};
  window.ScrawlCards = { DEFS, art, card, face, FACE, SYM, SCOL, ART, svgOf, warm, paint };
})();
