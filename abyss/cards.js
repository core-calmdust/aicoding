/* 鉛筆迷宮 v3 α1 — カードの挿絵：面で塗り分けたフラットな絵（多面体の陰影）＋暗い色に強い光。
   線は使わず、形・明暗の面・色の光で描く。光は加算（screen）で重ねる。 */
(function () {
  let N = 0;
  const poly = (pts, c, op) => `<path d="${pts}" fill="${c}"${op != null ? ` opacity="${op}"` : ''}/>`;
  const glow = (x, y, r, c, op) => { const id = 'g2_' + (++N); return `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${op == null ? .9 : op}"/><stop offset=".35" stop-color="${c}" stop-opacity="${(op == null ? .9 : op) * .35}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})" style="mix-blend-mode:screen"/>`; };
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

  // ===== 7. 深淵の書記（ボス） =====
  function scribe() {
    let s = arch('#120c1a', '#1a1226', '#211730');
    // 背後の赤い魔法円
    s += glow(100, 62, 80, '#ff3a3a', .45);
    s += `<circle cx="100" cy="62" r="46" fill="none" stroke="#ff5a4a" stroke-width="2.2" opacity=".85"/><circle cx="100" cy="62" r="38" fill="none" stroke="#ff7a5a" stroke-width="1" opacity=".7" stroke-dasharray="3 2"/>`;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = 100 + Math.cos(a) * 42, y = 62 + Math.sin(a) * 42; s += poly(`M${(x - 1.6).toFixed(1)} ${(y - 2).toFixed(1)}L${(x + 1.6).toFixed(1)} ${(y - 2).toFixed(1)}L${x.toFixed(1)} ${(y + 2.4).toFixed(1)}Z`, '#ffb09a', .85); }
    s += poly('M0 120L200 116V150H0Z', '#0c0812') + poly('M0 120L200 116V120L0 124Z', '#3a1a2a', .8);
    s += `<ellipse cx="100" cy="130" rx="54" ry="7" fill="#000" opacity=".55"/>`;
    // 衣
    s += poly('M58 132L72 72L100 60L128 72L142 132Z', '#3a1a3c') + poly('M58 132L72 72L92 64L84 132Z', '#2a1030') + poly('M128 72L142 132H118L108 64Z', '#52284e');
    s += poly('M92 70L100 66L108 70L106 132H94Z', '#6a2a3a', .8);
    // フード
    s += poly('M78 50Q78 26 100 24Q122 26 122 50L116 72H84Z', '#4a2248') + poly('M78 50Q78 26 100 24L98 32Q86 34 84 52L84 72Z', '#2e1230') + poly('M122 50Q122 26 100 24L102 32Q114 34 116 52L116 72Z', '#5e2e5a');
    s += poly('M88 44L100 40L112 44L110 64L100 70L90 64Z', '#0a060e');
    s += `<circle cx="95" cy="52" r="1.8" fill="#ff6a4a"/><circle cx="105" cy="52" r="1.8" fill="#ff6a4a"/>` + glow(95, 52, 7, '#ff6a4a', .9) + glow(105, 52, 7, '#ff6a4a', .9);
    // 開いた本（光る）
    s += poly('M70 96L100 102L130 96L128 112L100 118L72 112Z', '#e8dcc0') + poly('M70 96L100 102V118L72 112Z', '#f6eedc') + poly('M100 102L130 96L128 112L100 118Z', '#cdbf9e');
    s += `<path d="M76 101L94 105M76 105L94 109M106 105L124 101M106 109L124 105" stroke="#8a2a2a" stroke-width=".8" opacity=".8"/>` + glow(100, 106, 26, '#ff8a5a', .5);
    // 手と大きな羽根ペン
    s += poly('M126 98L136 94L138 100L128 104Z', '#cfc4b4');
    s += poly('M134 98L170 20L176 22L140 100Z', '#efe8dc') + poly('M134 98L170 20L172 21L137 99Z', '#ffffff') + poly('M170 20Q186 8 182 30L176 22Z', '#d8cfc0') + poly('M133 99L131 106L136 101Z', '#1a0e14');
    s += `<path d="M131 106Q128 114 132 120" stroke="#1a0e14" stroke-width="2" fill="none"/>`;
    // インクのしずく
    s += dots(30, 30, 10, 140, 110, '#ff9a7a', 11);
    return s;
  }
  const ART = { warden, hoard, peddler, remains, rat, goblin, scribe };
  const art = id => `<svg viewBox="0 0 200 150" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display:block">${ART[id]()}<rect width="200" height="150" fill="url(#vig2)"/></svg>`;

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
  function card(o) {
    const W = o.w || 240, H = Math.round(W * 88 / 63), k = W / 240;
    const tc = TYPE[o.type];
    const rows = (o.rows || []).map((r, i) => `<div style="display:flex;align-items:center;gap:${6 * k}px;padding:${2.2 * k}px ${8 * k}px;min-height:${21 * k}px;${i % 2 ? '' : 'background:#00000008'}"><div style="width:${(o.c1 || 50) * k}px;flex:none;white-space:nowrap;font-size:${12.5 * k}px;font-weight:700;color:#2a1d14">${r[0]}</div><div style="flex:1;font-size:${12.5 * k}px;color:#2a1d14;white-space:nowrap">${r[1]}</div><div style="flex:none;font-family:'Zen Kaku Gothic New';font-weight:700;font-size:${12 * k}px;color:#4a3a28;text-align:right">${r[2] || ''}</div></div>`).join('');
    return `<div class="card2" style="width:${W}px;height:${H}px;position:relative;border-radius:${11 * k}px;overflow:hidden;background:#17121b;box-shadow:0 0 0 ${1.5 * k}px #0b080d inset;${o.style || ''}">
  <div style="position:absolute;left:${7 * k}px;right:${7 * k}px;top:${7 * k}px;height:${H * .46}px;border-radius:${6 * k}px ${6 * k}px 0 0;overflow:hidden">${art(o.art)}</div>
  <div style="position:absolute;left:${7 * k}px;right:${7 * k}px;top:${7 * k + H * .46 - 2}px;bottom:${7 * k}px;border-radius:0 0 ${6 * k}px ${6 * k}px;background:#efe4c8;background-image:radial-gradient(120% 90% at 50% 0,#f6eed8,#e4d6b2)">
    <div style="padding-top:${8 * k}px;font-family:'Zen Kaku Gothic New';font-weight:700;font-size:${10.5 * k}px;letter-spacing:.08em;color:#8a7454;display:flex;padding-left:${8 * k}px;padding-right:${8 * k}px"><span style="width:${(o.c1 || 50) * k}px">${o.h[0]}</span><span style="flex:1">${o.h[1]}</span><span>${o.h[2] || ''}</span></div>
    <div style="margin-top:${3 * k}px;border-top:${1 * k}px solid #c9b48a">${rows}</div>
    ${o.foot ? `<div style="position:absolute;left:${10 * k}px;right:${10 * k}px;bottom:${8 * k}px;font-family:'Shippori Mincho B1';font-size:${11 * k}px;color:#7a6446;text-align:center;font-style:italic">${o.foot}</div>` : ''}
  </div>
  <svg viewBox="0 0 240 40" width="${W}" height="${40 * k}" style="position:absolute;left:0;top:${12 * k}px;overflow:visible">
    <path d="M30 6H226L220 18L226 30H30Z" fill="#000" opacity=".35" transform="translate(1 2)"/>
    <path d="M30 6H226L220 18L226 30H30Z" fill="#f1e6c8"/><path d="M30 6H226L224 9H30Z" fill="#fffaf0" opacity=".7"/><path d="M30 27H224L226 30H30Z" fill="#c9b48a"/>
    <circle cx="27" cy="18" r="15" fill="#000" opacity=".35" transform="translate(1 2)"/>
    <circle cx="27" cy="18" r="15" fill="${tc}"/><circle cx="27" cy="18" r="15" fill="none" stroke="#f1e6c8" stroke-width="2.2"/><circle cx="27" cy="18" r="11.5" fill="none" stroke="#00000030" stroke-width="1"/>
    <g transform="translate(18 9) scale(.75)" style="color:#fff6e6">${TICON[o.type]}</g>
    ${o.badge ? `<rect x="196" y="9" width="22" height="18" rx="3" fill="#2a1d14"/><text x="207" y="22" text-anchor="middle" font-family="Zen Kaku Gothic New" font-weight="900" font-size="11" fill="#f1e6c8">${o.badge}</text>` : ''}
  </svg>
  <div style="position:absolute;left:${50 * k}px;top:${18 * k}px;height:${24 * k}px;right:${44 * k}px;display:flex;align-items:center;font-family:'Shippori Mincho B1';font-weight:800;font-size:${15.5 * k}px;letter-spacing:.06em;color:#2a1d14;white-space:nowrap">${o.name}</div>
</div>`;
  }
  const DEFS = `<radialGradient id="vig2" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>`;
  window.ScrawlCards = { DEFS, art, card, face, FACE, SYM, SCOL, ART };
})();
