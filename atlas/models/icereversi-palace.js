/* =====================================================================
   カーリングリバーシ：専用背景「氷の宮殿」 (2026-12-10 ユーザー「盤を選ぶ画面で専用背景を選べるようにする（レート戦は専用背景固定）、
   ON/OFF可。氷と雪の世界の…城の中のような背景」) — an original hall of ice and snow that takes the room's place round the board.
   · the board stands on a low two-step dais of clear ice in the middle of a round hall
   · a polished ice floor: it mirrors the hall (the tall windows, the columns — traced in its shader), frost feathers radiate
     from the dais between two rings of light set in the ice, powder snow lies along the walls
   · twelve columns of clear crystal (hexagonal shafts, crowned and footed with clusters) carry pointed arches
   · the wall: courses of ice blocks, tall pointed windows of frosted ice glowing between the columns; behind the board's far
     side a broad stair climbs to an open portal onto a winter dusk (mountains in haze); a ribbed dome with a bright oculus
   · an ice chandelier hangs high in the middle; drifts of snow and crystal clusters round the columns' feet, glints on them
   · light powder snow falling round the board (snow(): it rides with the board, so it moves while the hall is kept as a picture)
   Table3D.icereversi.palace = { build() → Group (floor at its y 0, the table's top at DAIS), snow() → Points, env(renderer), BG, DAIS }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X || !X.icereversi || !X.icereversi.fx) return;
  const T = () => window.THREE;
  const IR = X.icereversi, F = IR.fx, FLOW_T = F.FLOW_T;
  const LO = () => !!(X.coarse || X.lite);
  const CHY = 25, HR = 34, HW = 30, PR = 14, NP = 8, PH = 26.5, DAIS = 4.4;   // the hall's radius, its wall's height, the columns' ring, count, height; the table's top (the board stands on it)
  const PA0 = -1.963495, PS = .785398, PLAT = 11.2, TB = 7.6;   // the first column's angle and the step (the back pair flanks the stair); the round platform; the table top's half side
  const ST = { z0: -17.5, z1: -26.5, n: 9, hw: 4.6, top: 6.2 };   // the stair: its foot, its head, steps, half width, the landing's height
  const PA = k => PA0 + k * PS;   // the columns' angles (atan(z, x))
  let built = null, snowG = null, envT = null;

  /* ---------- GLSL shared by the walls and the floor's mirror ---------- */
  const NOISE = `
    float h1( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
    float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
      return mix( mix( h1( i ), h1( i + vec2( 1., 0. ) ), f.x ), mix( h1( i + vec2( 0., 1. ) ), h1( i + vec2( 1., 1. ) ), f.x ), f.y ); }
    float fbm( vec2 p ) { float v = 0., a = .5; for ( int i = 0; i < 5; i++ ) { v += a * vn( p ); p = mat2( 1.6, 1.2, -1.2, 1.6 ) * p + vec2( 3.1, 1.7 ); a *= .5; } return v; }
    vec3 vor( vec2 p ) {   // cellular: the nearest two feature distances and the nearest cell's own random value
      vec2 i = floor( p ), f = fract( p ); float d1 = 8., d2 = 8., id = 0.;
      for ( int y = -1; y <= 1; y++ ) for ( int x = -1; x <= 1; x++ ) { vec2 g = vec2( float( x ), float( y ) ), o = vec2( h1( i + g ), h1( i + g + 17.3 ) ), r = g + o - f; float d = dot( r, r );
        if ( d < d1 ) { d2 = d1; d1 = d; id = h1( i + g + 3.7 ); } else if ( d < d2 ) d2 = d; }
      return vec3( sqrt( d1 ), sqrt( d2 ), id ); }
    float fbm3( vec2 p ) { float v = 0., a = .5; for ( int i = 0; i < 3; i++ ) { v += a * vn( p ); p = mat2( 1.6, 1.2, -1.2, 1.6 ) * p + vec2( 3.1, 1.7 ); a *= .5; } return v; }`;
  // the wall at angle th (atan(z, x)) and height y over the floor: blocks of ice, the windows (win = how much of it is window)
  const HALL = `
    const float HR = ${HR.toFixed(1)}, HW = ${HW.toFixed(1)};
    vec3 dusk( float du, float y ) {   // through the open portal: a winter dusk over mountains in haze
      float hz = 9.2 + 1.9 * fbm3( vec2( du * .22, 1.3 ) ) + 1.2 * fbm3( vec2( du * .7 + 4., 2. ) ) - 1.;
      vec3 sky = mix( vec3( 1., .86, .86 ), vec3( .62, .8, 1. ), smoothstep( 8., 20., y ) );
      sky = mix( sky, vec3( .97, .96, 1. ), exp( -pow( ( y - 9. ) / 1.6, 2. ) ) * .6 );
      float far = 8.2 + 1.2 * fbm3( vec2( du * .12 + 9., .5 ) );
      vec3 c = mix( sky, vec3( .66, .74, .92 ), smoothstep( far + .25, far - .25, y ) * .75 );
      float m = smoothstep( hz + .12, hz - .12, y );
      vec3 mt = mix( vec3( .42, .52, .78 ), vec3( .93, .96, 1. ), smoothstep( hz - 1.6, hz - .2, y ) * fbm3( vec2( du * 1.4, y * 1.8 ) ) * 1.4 );
      return mix( c, mt, m );
    }
    vec3 hall( float th, float y, out float win ) {
      float u = th / .5235988 + 3., k = floor( u + .5 ), du = ( u - k ) * .5235988 * HR, s = th * HR;
      float portal = 1. - step( .5, abs( k ) );
      float w = mix( 2.45, 3.55, portal ), y1 = mix( 4.3, ${ST.top.toFixed(2)} + .05, portal ), y0 = mix( 12.5, 15., portal );
      float dy = max( y - y0, 0. ), hw = sqrt( max( 4. * w * w - dy * dy, 0. ) ) - w;
      float edge = max( abs( du ) - hw, y1 - y );
      win = smoothstep( .22, -.22, edge );
      // the wall: great facets of clear ice (tall cells), each its own depth of blue, their ridges catching the light
      vec3 cv = vor( vec2( s * .28, y * .16 ) ), cf = vor( vec2( s * .9, y * .55 ) + 4. );
      float ridge = ( 1. - smoothstep( .0, .2, cv.y - cv.x ) ) * smoothstep( .35, .75, fbm3( vec2( s * .2, y * .15 ) + 7. ) ), fine = ( 1. - smoothstep( .0, .1, cf.y - cf.x ) ) * smoothstep( .45, .8, vn( vec2( s, y ) * .5 ) );
      vec3 wall = mix( vec3( .1, .21, .4 ), vec3( .33, .52, .76 ), .3 + .45 * cv.z + .2 * smoothstep( 22., 2., y ) );
      wall = mix( wall, wall * vec3( .95, .92, 1.08 ), smoothstep( 8., 28., y ) );   // a breath of lilac high up
      wall += vec3( .55, .72, .92 ) * pow( fbm( vec2( s * .35, y * .3 ) ), 2.2 ) * .5;   // clouded ice deep in it
      wall += vec3( .6, .8, 1. ) * smoothstep( .55, .9, fbm3( vec2( s * 1.8, y * .07 ) ) ) * .14;   // long streaks
      wall += vec3( .7, .86, 1. ) * ( ridge * .22 + fine * .06 );
      float bleed = exp( -max( edge, 0. ) * mix( .55, .4, portal ) ) * ( 1. - win );
      wall += vec3( .55, .82, 1. ) * bleed * .55 + vec3( .4, .6, .85 ) * exp( -y * .5 ) * .25;
      // the cornice under the dome: a band of frosted ice
      wall = mix( wall, vec3( .62, .8, .95 ) * ( .7 + .3 * fbm3( vec2( s * .8, y ) ) ), smoothstep( HW - 1.4, HW - .6, y ) * .7 );
      // the windows: frosted ice lit from outside — brighter up high, frost ferns grown over it, soft mullions of thicker ice
      float wy = clamp( ( y - y1 ) / ( y0 + 1.73 * w - y1 ), 0., 1. );
      vec3 gl = mix( vec3( .62, .84, 1. ), vec3( .93, .98, 1. ), wy );
      float fern = pow( 1. - abs( fbm( vec2( du * 1.1, y * .9 ) ) * 2. - 1. ), 5. );
      gl = mix( gl, vec3( 1. ), fern * .45 ) * ( .9 + .15 * fbm3( vec2( du * 3., y * 3. ) ) );
      float mull = max( exp( -pow( du / .16, 2. ) ), exp( -pow( ( abs( du ) - w * .5 ) / .12, 2. ) ) * step( y, y0 ) );
      mull = max( mull, exp( -pow( ( y - ( y1 + y0 ) * .5 ) / .14, 2. ) ) );
      gl = mix( gl, vec3( .38, .6, .86 ), mull * .55 * ( 1. - portal ) );
      gl = mix( gl, dusk( du, y ), portal );
      return mix( wall, gl, win );
    }
    vec3 dome( vec3 d, float th );
    vec3 mirror( vec3 p, vec3 Rf ) {   // what a level ice surface at p mirrors along Rf: the wall, the dome, the columns
      Rf.y = max( Rf.y, .02 );
      vec2 d = normalize( Rf.xz ); float dl = max( length( Rf.xz ), 1e-3 );
      float b = dot( p.xz, d ), cc = dot( p.xz, p.xz ) - HR * HR, tw = -b + sqrt( max( b * b - cc, 0. ) );
      float yh = p.y + Rf.y * tw / dl, win; vec2 hp = p.xz + d * tw; float th = atan( hp.y, hp.x );
      vec3 rc = yh < HW ? hall( th, yh, win ) : dome( normalize( vec3( hp.x, yh - HW, hp.y ) ), th );
      for ( int i = 0; i < ${NP}; i++ ) {
        float ca = ${PA0} + float( i ) * ${PS}; vec2 oc = p.xz - vec2( cos( ca ), sin( ca ) ) * ${PR.toFixed(1)};
        float bb = dot( oc, d ), c2 = dot( oc, oc ) - 1.35, D = bb * bb - c2;
        if ( D > 0. ) { float t = -bb - sqrt( D ); float yy = p.y + Rf.y * t / dl;
          if ( t > 0. && t < tw && yy < ${PH.toFixed(1)} ) { tw = t; rc = mix( vec3( .3, .55, .82 ), vec3( .86, .95, 1. ), yy / ${PH.toFixed(1)} ) * ( .75 + .35 * fbm3( vec2( float( i ) * 7. + dot( oc, vec2( -d.y, d.x ) ) * 3., yy * .6 ) ) ); } } }
      return rc;
    }
    float sdBox( vec2 p, float h, float r ) { vec2 q = abs( p ) - vec2( h - r ); return length( max( q, 0. ) ) + min( max( q.x, q.y ), 0. ) - r; }
    vec3 dome( vec3 d, float th ) {   // d: the direction from the dome's centre (unit); ribs over the columns, the oculus at the top
      float e = asin( clamp( d.y, 0., 1. ) ) / 1.5707963;
      float pu = ( th + 1.308997 ) / .5235988, pd = abs( pu - floor( pu + .5 ) ) * .5235988 * HR * cos( e * 1.5708 );
      float rib = exp( -pow( pd / .85, 2. ) );
      vec3 c = mix( vec3( .1, .22, .42 ), vec3( .05, .11, .24 ), e ) + vec3( .5, .7, .9 ) * pow( fbm( vec2( th * 6., e * 9. ) ), 2. ) * .3;
      c = mix( c, vec3( .55, .76, .95 ), rib * ( .55 + .2 * fbm3( vec2( th * 20., e * 30. ) ) ) * smoothstep( .97, .6, e ) );
      float ring = exp( -pow( ( e - .82 ) / .02, 2. ) ) + exp( -pow( ( e - .3 ) / .03, 2. ) ) * .5;
      c += vec3( .45, .7, 1. ) * ring * .5;
      c = mix( c, vec3( .95, .98, 1. ), smoothstep( .88, .95, e ) );
      return c;
    }`;

  /* ---------- materials ---------- */
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const OR = { value: null };   // the hall's origin in the world (the group's own position: set by build)
  function shellMat() {
    return mat('palShell', () => new (T().ShaderMaterial)({ uniforms: { uO: OR }, side: T().BackSide, depthWrite: true,
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uO; varying vec3 vW; ${NOISE} ${HALL}
        void main() { vec3 p = vW - uO; float th = atan( p.z, p.x ), win; vec3 c;
          if ( p.y < HW ) c = hall( th, p.y, win ); else c = dome( normalize( p - vec3( 0., HW, 0. ) ), th );
          gl_FragColor = vec4( c, 1. ); }` }));
  }
  function floorMat() {
    return mat('palFloor', () => new (T().ShaderMaterial)({ uniforms: { uO: OR }, depthWrite: true,
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uO; varying vec3 vW; ${NOISE} ${HALL}
        void main() {
          vec3 p = vW - uO; float r = length( p.xz ), a = atan( p.z, p.x );
          vec3 V = normalize( vW - cameraPosition );
          // the ice's surface: faint waves in the polish blur what it mirrors (no crisp mirror, no flat sheen)
          float n1 = fbm( p.xz * .18 ), n2 = fbm( p.xz * .18 + vec2( 5.2, 1.3 ) );
          vec3 N = normalize( vec3( ( n1 - .5 ) * .022, 1., ( n2 - .5 ) * .022 ) );
          vec3 rc = mirror( p, reflect( V, N ) );
          float cosv = clamp( -V.y, 0., 1. ), fr = .22 + .6 * pow( 1. - cosv, 2.5 );
          // the ice itself: deep blue, lighter toward the middle; bubbles and fine cracks in it
          vec3 base = mix( vec3( .05, .13, .27 ), vec3( .16, .36, .58 ), smoothstep( 33., 6., r ) );
          vec3 fc = vor( p.xz * .32 + 2. );   // slabs of ice laid in the floor: each a little its own blue, soft seams
          base *= .9 + .16 * fc.z; base = mix( base, base * .8, ( 1. - smoothstep( .0, .05, fc.y - fc.x ) ) * .3 * vn( p.xz * .4 ) );
          base += vec3( .7, .85, 1. ) * smoothstep( .78, .95, vn( p.xz * 3.1 ) ) * smoothstep( .6, .8, vn( p.xz * .7 + 9. ) ) * .12;   // bubbles
          // frost feathers between the rings and the columns, along the twelve rays to the columns
          float pu = ( a - ${PA0} ) / ${PS / 2}, ad = abs( pu - floor( pu + .5 ) ) * ${PS / 2} * r;
          float pc = ( a - ${PA0} ) / ${PS}, adc = abs( pc - floor( pc + .5 ) ) * ${PS} * r;
          float ray = exp( -pow( ad / ( .45 + .05 * r ), 2. ) ) * smoothstep( ${PLAT + .9}, ${PLAT + 2.4}, r ) * smoothstep( 25., 19., r ) * ( 1. - smoothstep( 3.5, 1.5, length( vec2( r - ${PR.toFixed(1)}, adc ) ) ) );
          float fea = pow( 1. - abs( fract( r * 1.3 - ad * 1.1 + fbm3( p.xz * .8 ) * .6 ) * 2. - 1. ), 3. );
          float frost = ray * ( .45 + .55 * fea ) * smoothstep( .25, .75, fbm( p.xz * .9 + 4. ) ) * .75;
          // a rosette of soft frost round the dais, and powder snow drifted along the walls
          float sd = r - ${PLAT};
          frost += smoothstep( 3.2, .2, sd ) * smoothstep( .55, .8, fbm( p.xz * .9 + 3. ) ) * .8;
          float cd = length( vec2( r - ${PR.toFixed(1)}, adc ) );
          frost += smoothstep( 6.5, 1.6, cd ) * smoothstep( .25, .65, fbm( p.xz * .8 + 1.7 ) );   // hoarfrost round the columns' feet
          float dust = smoothstep( 26., 33., r ) * smoothstep( .35, .7, fbm( p.xz * .25 + vec2( a * 2., 0. ) ) );
          frost = clamp( frost + dust, 0., 1. );
          vec3 c = base + rc * fr * ( 1. - frost * .85 );
          c = mix( c, vec3( .82, .9, 1. ) * ( .85 + .15 * fbm3( p.xz * 6. ) ), frost * .75 );
          // two rings of light set in the ice round the dais, a softer one further out
          float rg = sd + 1.65;
          float ring = exp( -pow( ( rg - 2.2 ) / .07, 2. ) ) * .8 + exp( -pow( ( rg - 2.75 ) / .05, 2. ) ) * .5 * smoothstep( .25, .7, fbm3( p.xz * .9 ) );
          c += vec3( .5, .8, 1. ) * ring * .32 + vec3( .35, .6, .95 ) * exp( -pow( ( rg - 2.2 ) / 1.1, 2. ) ) * .12;   // (a thread of light under the ice, broken by frost)
          // the dais and the columns stand on it: a soft shade at their feet
          float ao = smoothstep( 0., 1.1, sd ) * smoothstep( .9, 2.6, cd ) * ( 1. - .35 * exp( -r * r / 60. ) );   // (the table's shade below it)
          c *= .55 + .45 * ao;
          gl_FragColor = vec4( c, 1. ); }` }));
  }
  // the crystals (columns, arches, clusters, the chandelier): the cave's clear faceted look (gemMat), in the hall's cold light
  // ch: the chandelier, which fades away as the camera comes up near it (the top view looks down from inside it: 2026-12-10
  // ユーザー「上から見ると光って見える」)
  const CHN = 5, CHF = 9;
  function gemMat(back, ch) {
    return mat('palGem' + (back ? 'B' : 'F') + (ch ? 'C' : ''), () => new (T().ShaderMaterial)({ uniforms: { irT: FLOW_T }, transparent: true, depthWrite: !back && !ch, side: back ? T().BackSide : T().FrontSide, vertexColors: true,
      vertexShader: `attribute vec2 gh; varying vec3 vN, vW, vC; varying vec2 vH; varying float vF;
        void main() { vC = color; vH = gh; vN = normalize( mat3( modelMatrix ) * normal ); vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz;
          vF = ${ch ? `smoothstep( ${CHN}., ${CHF}., distance( cameraPosition, ( modelMatrix * vec4( 0., ${CHY}., 0., 1. ) ).xyz ) )` : '1.'};
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float irT; varying vec3 vN, vW, vC; varying vec2 vH; varying float vF; ${NOISE}
        vec3 sky( vec3 d ) { float a = atan( d.z, d.x ), y = d.y;
          vec3 c = mix( vec3( .32, .58, .9 ), vec3( .7, .86, 1. ), .5 + .5 * sin( a * 6. + 1. ) );
          c = mix( c, vec3( .78, .74, 1. ), ( .5 + .5 * sin( a * 2. - 2. + y * 3. ) ) * .25 );
          return mix( c * .5, vec3( 1. ), smoothstep( .15, .95, y ) * .7 ); }
        void main() { vec3 N = normalize( vN ), V = normalize( cameraPosition - vW ); ${back ? 'N = -N;' : ''}
          float h = vH.x, fr = pow( 1. - abs( dot( N, V ) ), 2.2 );
          vec3 rf = refract( -V, N, .66 ), rl = reflect( -V, N );
          vec3 ir = .5 + .5 * cos( 6.283 * ( vec3( 0., .33, .67 ) + dot( N, V ) * 1.6 + h * .5 ) );
          vec3 c = vC * ( .3 + .2 * h ) + sky( rf ) * mix( vC, vec3( 1. ), .45 ) * .6 + sky( rl ) * fr + ir * fr * .18;
          c = mix( c, vec3( 1. ), pow( h, 2.5 ) * .45 );
          float st = fbm3( vec2( ( vW.x + vW.z ) * 1.1, vW.y * .09 ) ), fz = smoothstep( .5, .85, st ) * ( .3 + .7 * vn( vW.xz * 2. + vW.y * .3 ) );
          c = mix( c, vec3( .9, .96, 1. ), fz * .42 );   // frost and veils of bubbles frozen inside
          float t = irT * .3 + vH.y * 6.283;
          vec3 L = normalize( vec3( cos( t ), .9 + .3 * sin( t * .7 ), sin( t ) ) );
          float g = pow( max( dot( rl, L ), 0. ), 60. ) * 1.4 + pow( max( dot( rl, normalize( vec3( -.4, 1., .5 ) ) ), 0. ), 24. ) * .3;
          c += vec3( 1. ) * g;
          if ( vF < .01 ) discard;
          ${back ? 'gl_FragColor = vec4( c * .55, .4 * vF ); return;' : ''}
          gl_FragColor = vec4( c, clamp( .38 + fr * .55 + h * .1 + g + fz * .25, 0., 1. ) * vF ); }` }));
  }
  // ice you stand on (the dais, the stair, the landing): its treads polished like the floor (they mirror the hall), frost toward
  // their edges, the board's shade where it stands; its faces clear ice seen into, deeper below, veiled with frost
  function stepMat() {
    return mat('palStep', () => new (T().ShaderMaterial)({ uniforms: { uO: OR },
      vertexShader: 'varying vec3 vW, vN; void main() { vN = normalize( mat3( modelMatrix ) * normal ); vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uO; varying vec3 vW, vN; ${NOISE} ${HALL}
        void main() {
          vec3 p = vW - uO, N = normalize( vN ), V = normalize( vW - cameraPosition ); vec3 c;
          bool stair = p.z < ${(ST.z0 + .05).toFixed(2)};
          if ( N.y > .5 ) {
            vec3 Np = normalize( vec3( ( fbm3( p.xz * .5 ) - .5 ) * .03, 1., ( fbm3( p.xz * .5 + 3. ) - .5 ) * .03 ) );
            vec3 rc = mirror( p, reflect( V, Np ) );
            float cosv = clamp( -V.y, 0., 1. ), fr = .2 + .6 * pow( 1. - cosv, 2.5 );
            vec3 base = mix( vec3( .14, .32, .55 ), vec3( .26, .5, .74 ), fbm( p.xz * .35 ) );
            float e = stair ? min( ${ST.hw.toFixed(1)} - abs( p.x ), fract( ( p.z - ${ST.z0.toFixed(1)} ) / ${((ST.z1 - ST.z0) / ST.n).toFixed(3)} ) * ${(-(ST.z1 - ST.z0) / ST.n).toFixed(3)} + .5 )
              : p.y < .5 ? ${PLAT} - length( p.xz ) : -sdBox( p.xz, ${TB + .3}, 1.6 );
            float frost = smoothstep( 1.1, .05, e ) * ( .5 + .5 * smoothstep( .3, .7, fbm( p.xz * 1.4 ) ) ) + smoothstep( .62, .9, fbm( p.xz * .45 + 5. ) ) * .35;
            frost += pow( 1. - abs( fbm( p.xz * .9 + 11. ) * 2. - 1. ), 24. ) * .3 * smoothstep( .45, .7, vn( p.xz * .3 ) );   // a few fine cracks
            frost = clamp( frost, 0., 1. );
            c = base + rc * fr * ( 1. - frost * .8 );
            c = mix( c, vec3( .84, .92, 1. ) * ( .9 + .1 * vn( p.xz * 9. ) ), frost * .72 );
            if ( !stair && p.y > ${DAIS - .3} ) { float bs = sdBox( p.xz, 6.45, .9 ); c *= .45 + .55 * smoothstep( -.15, 1.4, bs ); }   // the board's shade on the table
          } else {
            vec2 q = vec2( dot( p.xz, vec2( -N.z, N.x ) ), p.y );
            float fr = pow( 1. - abs( dot( N, -V ) ), 2. );
            c = mix( vec3( .1, .25, .48 ), vec3( .36, .6, .85 ), .35 + .45 * fbm( q * vec2( .6, 2.2 ) ) );
            c += vec3( .7, .86, 1. ) * smoothstep( .55, .85, fbm3( q * vec2( 1.5, 5. ) + 2. ) ) * .3;   // frost veils in it
            c += vec3( .55, .78, 1. ) * fr * .45;
          }
          gl_FragColor = vec4( c, 1. ); }` }));
  }
  // snow lying in drifts: lit softly (light wraps round it), cold blue in its hollows and underside, a paler rim where it turns
  // from you, and the glitter of its crystals — specks that light up only where they face the light
  function snowMat() {
    return mat('palSnow', () => new (T().ShaderMaterial)({ uniforms: { uO: OR }, transparent: true,
      vertexShader: 'varying vec3 vW, vN; varying float vC; attribute vec3 color; void main() { vC = color.r; vN = normalize( mat3( modelMatrix ) * normal ); vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uO; varying vec3 vW, vN; varying float vC; ${NOISE}
        void main() {
          vec3 p = vW - uO, N = normalize( vN ), V = normalize( cameraPosition - vW );
          N = normalize( N + vec3( vn( p.xz * 4. ) - .5, 0., vn( p.zx * 4. + 3. ) - .5 ) * .25 );
          vec3 L = normalize( vec3( -.35, .9, .3 ) );
          float w = clamp( ( dot( N, L ) + .45 ) / 1.45, 0., 1. ), fr = pow( 1. - max( dot( N, V ), 0. ), 3. );
          vec3 c = mix( vec3( .42, .56, .8 ), vec3( .9, .94, 1. ), w ) * ( .86 + .14 * smoothstep( .95, .6, vC ) );   // (a little shade where it meets the column)
          c = mix( c, vec3( .7, .8, .95 ), smoothstep( .35, 0., vC ) * .5 );   // the thin edge: the ice shows through
          c += vec3( .55, .75, 1. ) * fr * .35;
          c *= .92 + .1 * fbm3( p.xz * 2.5 + p.y );
          vec3 gc = floor( vW * 26. ); float gl = step( .988, h1( gc.xz + gc.y * vec2( 7.13, 3.71 ) ) ) * pow( max( dot( reflect( -V, N ), L ), 0. ), 4. );
          c += vec3( 1. ) * gl * 1.4;
          float a = smoothstep( 0., .38, vC + ( vn( p.xz * 3. ) - .5 ) * .18 );   // a feathered, uneven edge melting into the frost
          gl_FragColor = vec4( c, a ); }` }));
  }


  /* ---------- geometry ---------- */
  function rr(h, r) {   // a rounded square (half side h, corner r) as a Shape
    const TT = T(), s = new TT.Shape(), a = h - r;
    s.moveTo(-a, -h); s.lineTo(a, -h); s.absarc(a, -a, r, -Math.PI / 2, 0, false); s.lineTo(h, a); s.absarc(a, a, r, 0, Math.PI / 2, false);
    s.lineTo(-a, h); s.absarc(-a, a, r, Math.PI / 2, Math.PI, false); s.lineTo(-h, -a); s.absarc(-a, -a, r, Math.PI, Math.PI * 1.5, false); return s;
  }
  function build() {
    if (built) return built;
    const TT = T(), g = new TT.Group(), lo = LO(); g.name = 'irPalace';
    let sd = 4242; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const q = new TT.Quaternion(), e = new TT.Euler(), V3 = (x, y, z) => new TT.Vector3(x, y, z);
    const mtx = (x, y, z, sx, sy, sz, rx, ry, rz) => new TT.Matrix4().compose(V3(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), V3(sx, sy, sz));
    OR.value = g.position;
    // the shell: the wall and the dome (one shader), the floor
    const shell = new TT.Mesh(new TT.CylinderGeometry(HR, HR, HW, lo ? 72 : 128, 1, true), shellMat()); shell.position.y = HW / 2;
    const dome = new TT.Mesh(new TT.SphereGeometry(HR, lo ? 48 : 72, lo ? 8 : 12, 0, Math.PI * 2, 0, Math.PI / 2), shellMat()); dome.position.y = HW;
    const floor = new TT.Mesh(new TT.CircleGeometry(HR, lo ? 72 : 128), floorMat()); floor.rotation.x = -Math.PI / 2;
    [shell, dome, floor].forEach(m => { m.frustumCulled = false; m.renderOrder = -2; g.add(m); });
    // a round platform of polished ice under the table
    const plat = new TT.CylinderGeometry(PLAT, PLAT + .06, .3, lo ? 48 : 80, 1, true);   // (its top: platTop)
    const platTop = new TT.CircleGeometry(PLAT, lo ? 48 : 80); platTop.rotateX(-Math.PI / 2); platTop.translate(0, .3, 0); plat.translate(0, .15, 0);
    // the stair to the portal, and its landing
    const box = new TT.BoxGeometry(1, 1, 1), ice = [], snow = [], drifts = [];
    const dz = (ST.z1 - ST.z0) / ST.n, rise = ST.top / ST.n, cT = F.hx('#d8edfb'), cR = F.hx('#7aaedc');
    for (let i = 0; i < ST.n; i++) {
      const z = ST.z0 + dz * (i + .5), top = rise * (i + 1);
      ice.push([box, mtx(0, top / 2, z, ST.hw * 2, top, -dz), (x, y, z2, ny) => ny > .5 ? cT : F.mix3(cR, cT, y / ST.top * .6)]);
      [-1, 1].forEach(sx => { for (let j = 0; j < 3; j++) snow.push([0, mtx(sx * (ST.hw - .35 - j * .32 * rnd()), top + .02, z + dz * (.3 + .3 * rnd()), .55 + .3 * rnd(), .14 + .08 * rnd(), .4 + .2 * rnd(), 0, rnd() * 3, 0)]); });
    }
    ice.push([box, mtx(0, ST.top / 2, (ST.z1 - HR - 1) / 2, ST.hw * 2 + 2.4, ST.top, HR + 1 + ST.z1), (x, y, z2, ny) => ny > .5 ? cT : F.mix3(cR, cT, y / ST.top * .6)]);
    const stair = new TT.Mesh(F.bake(ice), stepMat()); stair.receiveShadow = true; g.add(stair);
    // the table (2026-12-10 ユーザー「テーブルがもっと高級感がある方が良い」): a thick top of polished blue ice with a rounded edge,
    // a silver moulding under it and another round the apron's foot, the apron of frosted ice set with cut jewels, four turned legs
    // of cut crystal with silver collars, on the platform
    const topH = .26, topB = .14;
    const topG = new TT.ExtrudeGeometry(rr(TB, 1.3), { depth: topH, bevelEnabled: true, bevelThickness: topB, bevelSize: .3, bevelSegments: lo ? 2 : 4, curveSegments: lo ? 8 : 12 });
    topG.rotateX(-Math.PI / 2); topG.translate(0, DAIS - topH - topB, 0);
    const apS = rr(TB - .25, 1.1); apS.holes.push(rr(TB - .58, .85));
    const apG = new TT.ExtrudeGeometry(apS, { depth: .78, bevelEnabled: false, curveSegments: lo ? 6 : 10 }); apG.rotateX(-Math.PI / 2); apG.translate(0, DAIS - topH - 2 * topB - .78, 0);
    const icy = (x, y, z, ny) => ny > .5 ? F.hx('#d6ecfb') : F.hx('#8fbfe6');
    const tableM = new TT.Mesh(F.bake([[plat, new TT.Matrix4(), icy], [platTop, new TT.Matrix4(), icy], [topG, new TT.Matrix4(), icy], [apG, new TT.Matrix4(), icy]]), stepMat()); g.add(tableM);
    const silver = new TT.MeshStandardMaterial({ color: 0xe9eff7, metalness: 1, roughness: .18, envMapIntensity: 1.5 });
    const ringPath = (h, r, y) => new TT.CatmullRomCurve3(rr(h, r).getPoints(lo ? 12 : 24).map(v => V3(v.x, y, -v.y)), true, 'centripetal');
    const aY0 = DAIS - topH - 2 * topB - .78, LH = aY0 - .3;
    const silverG = [
      new TT.TubeGeometry(ringPath(TB + .02, 1.35, DAIS - topH - 2 * topB - .02), lo ? 80 : 120, .14, 5, true),
      new TT.TubeGeometry(ringPath(TB - .25, 1.1, aY0 + .02), lo ? 80 : 120, .1, 4, true),
      new TT.TubeGeometry(ringPath(PLAT - .12, PLAT - .12, .31), lo ? 60 : 96, .06, 4, true)];
    // the legs: turned balusters of cut crystal (faceted: gemBake's flat facets), silver collars and feet
    const prof = [[0, 0], [.66, 0], [.66, .1], [.5, .2], [.34, .4], [.48, .78], [.56, 1.02], [.44, 1.3], [.26, 1.72], [.24, 1.98], [.4, 2.16], [.48, 2.36], [.52, 1]].map(([r, y], i, A) => new TT.Vector2(r, i === A.length - 1 ? LH : y * LH / 2.5));
    prof.push(new TT.Vector2(0, LH));
    const leg = new TT.LatheGeometry(prof, lo ? 8 : 10);
    const legX = TB - 1.15, jewels = [];
    for (let sd2 = 0; sd2 < 4; sd2++) for (let i = -3; i <= 3; i++) {
      const big = i === 0, u = i * 1.75, ang = sd2 * Math.PI / 2, ox = TB - .23, x = Math.cos(ang) * ox - Math.sin(ang) * u, z = Math.sin(ang) * ox + Math.cos(ang) * u;
      jewels.push([x, DAIS - topH - 2 * topB - .4, z, ang, big]);
    }
    // (gems: filled below, with the columns)
    const legParts = [];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      legParts.push([leg, mtx(sx * legX, .3, sz * legX, 1, 1, 1, 0, sx * sz, 0)]);
      [[.3 + .16 * LH / 2.5, .5], [.3 + 2.0 * LH / 2.5, .34], [.3 + .02, .7]].forEach(([y, r]) => { const t = new TT.TorusGeometry(r, .055, 4, lo ? 12 : 16); t.rotateX(Math.PI / 2); t.translate(sx * legX, y, sz * legX); silverG.push(t); });
    });
    const sv = new TT.Mesh(F.bake(silverG.map(ge => [ge, new TT.Matrix4(), () => [1, 1, 1]])), silver); g.add(sv);

    // crystals: the columns (a hexagonal shaft crowned and footed with clusters), the arches, the clusters round the hall
    const bead = new TT.OctahedronGeometry(1, 0);
    const prism = new TT.CylinderGeometry(.82, 1, 1, 6, 1, true), tipG = new TT.ConeGeometry(.82, 1, 6, 1, true), gems = [], tips = [];
    const W = F.hx('#f2fbff'), C1 = F.hx('#9fd4f6'), C2 = F.hx('#b9c4ff'), C3 = F.hx('#7fd8ee');
    const crystal = (c0, up, h, r, tint, ph) => {   // one crystal: a shaft and its six-faced point, along up from c0
      const qq = new TT.Quaternion().setFromUnitVectors(V3(0, 1, 0), up).multiply(new TT.Quaternion().setFromAxisAngle(V3(0, 1, 0), ph * 6)), tl = r * (2.1 + ph * .6);
      gems.push([prism, new TT.Matrix4().compose(c0.clone().addScaledVector(up, h / 2), qq, V3(r, h, r)), tint, 0, h / (h + tl), ph],
        [tipG, new TT.Matrix4().compose(c0.clone().addScaledVector(up, h + tl / 2), qq, V3(r * .82, tl, r * .82)), tint, h / (h + tl), 1, ph]);
      const tp = c0.clone().addScaledVector(up, h + tl * .8); tips.push([tp.x, tp.y, tp.z, ph]);
    };
    const cluster = (bx, by, bz, lean, S, n, tint, down) => {
      const out = V3(lean[0], 0, lean[1]);
      for (let k = 0; k < n; k++) {
        const main = k === 0, h = (main ? .34 + .3 * rnd() : .12 + .24 * rnd() ** 1.2) * S, r = (main ? .062 : .034 + .026 * rnd()) * S * (.8 + h / S * .5);
        const az = rnd() * 6.283, spread = main ? .05 + .08 * rnd() : .18 + .34 * rnd();
        const up = V3(Math.cos(az) * Math.sin(spread), Math.cos(spread) * (down ? -1 : 1), Math.sin(az) * Math.sin(spread)).addScaledVector(out, main ? .12 : .22).normalize();
        const off = main ? 0 : (.3 + .5 * rnd()) * r * 2.4;
        crystal(V3(bx + Math.cos(az) * off, by - (down ? -.01 : .01), bz + Math.sin(az) * off), up, h, r, F.mix3(W, tint, .35 + .4 * rnd()), rnd());
      }
    };
    for (let k = 0; k < NP; k++) {
      const a = PA(k), cx = Math.cos(a) * PR, cz = Math.sin(a) * PR, tint = k % 3 === 1 ? C2 : k % 3 === 2 ? C3 : C1;
      gems.push([prism, mtx(cx, PH / 2, cz, 1.12, PH, 1.12, 0, a + k, 0), F.mix3(W, tint, .55), 0, .92, rnd()]);
      if (k === 0) {
        legParts.forEach(([lg, m], j) => gems.push([lg, m, F.mix3(W, C1, .35), .5, .5, j * .27]));   // (the table's legs: cut crystal)
        jewels.forEach(([x, y, z, ang, big], j) => { const r0 = big ? .3 : .15; gems.push([bead, mtx(x, y, z, r0 * .55, r0 * 1.3, r0, 0, -ang, Math.PI / 2), big ? F.hx('#b7c6ff') : F.mix3(W, C3, .5), .85, 1, j * .13]); });
      }
      // the capital: crystals fanning out under the arches' springing; the foot: a cluster growing up its sides
      cluster(cx, PH - 2.2, cz, [-Math.cos(a) * .3, -Math.sin(a) * .3], 7.5, lo ? 6 : 9, tint);
      cluster(cx, .25, cz, [Math.cos(a) * .2, Math.sin(a) * .2], 6, lo ? 4 : 6, tint);
      for (let j = 0; j < (lo ? 1 : 2); j++) { const aa = a + (rnd() - .5) * .5, rr0 = PR + 2.5 + rnd() * 3; cluster(Math.cos(aa) * rr0, 0, Math.sin(aa) * rr0, [Math.cos(aa) * .3, Math.sin(aa) * .3], 3 + 3 * rnd(), 5, tint); }
      drifts.push([cx, cz, k]);   // (the snow drifted round its foot: below)
    }
    for (let k = 0; k < 12; k++) {   // along the wall, between the windows: big clusters (not before the stair)
      const am = -1.308997 + k * .5235988, tint = k % 3 === 1 ? C2 : k % 3 === 2 ? C3 : C1; if (Math.abs(am + Math.PI / 2) < .3) continue;
      const rr0 = HR - 2.4 - rnd(); cluster(Math.cos(am) * rr0, 0, Math.sin(am) * rr0, [-Math.cos(am) * .35, -Math.sin(am) * .35], 6 + 4 * rnd(), lo ? 6 : 9, tint);
    }
    // the pointed arches from column to column, and a taller one framing the portal
    const arch = (A, B, y0, rise, r, n) => {
      const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, f = Math.pow(1 - Math.abs(2 * t - 1), .62); pts.push(V3(A.x + (B.x - A.x) * t, y0 + rise * f, A.z + (B.z - A.z) * t)); }
      const tube = new TT.TubeGeometry(new TT.CatmullRomCurve3(pts), Math.round(n * 1.5), r, 6, false);
      gems.push([tube, new TT.Matrix4(), F.mix3(W, C1, .45), .7, .7, rnd()]);   // (gemBake's height runs along the geometry's own y: the arch's is the world's — one value)
      for (let i = 1; i < n; i += 2) { const p = pts[i]; if (rnd() < .7) crystal(p.clone().add(V3(0, -r * .6, 0)), V3((rnd() - .5) * .2, -1, (rnd() - .5) * .2).normalize(), .4 + rnd() * 1.1, .09 + rnd() * .06, W, rnd()); }   // icicles under them
    };
    for (let k = 0; k < NP; k++) { const a = PA(k), b = PA(k + 1); arch(V3(Math.cos(a) * PR, 0, Math.sin(a) * PR), V3(Math.cos(b) * PR, 0, Math.sin(b) * PR), PH - .6, 4.6, .42, 16); }
    // the portal's frame: two crystal piers on the landing and their arch
    const pz = -Math.sqrt(HR * HR - 4.6 * 4.6) + .9;
    [-1, 1].forEach(sx => { gems.push([prism, mtx(sx * 4.3, ST.top + 7.5, pz, .7, 15, .7, 0, sx, 0), F.mix3(W, C1, .5), 0, .9, rnd()]); cluster(sx * 4.3, ST.top, pz, [sx * .3, .2], 5, 6, C3); });
    arch(V3(-4.3, 0, pz), V3(4.3, 0, pz), ST.top + 14.6, 4.8, .34, 14);
    // the balustrades up the stair: small crystals on the steps' ends
    for (let i = 0; i < ST.n; i++) { const z = ST.z0 + dz * (i + .5), top = rise * (i + 1); [-1, 1].forEach(sx => crystal(V3(sx * (ST.hw - .25), top, z), V3(sx * .08, 1, 0).normalize(), .5 + .25 * rnd(), .12, F.mix3(W, C1, .4), rnd())); }
    // the chandelier: three rings of crystals hanging point-down, a long one in the middle, strands of beads up to the dome
    const CY = CHY, ch0 = gems.length;
    [[1.1, CY, 10, 1.8], [2.2, CY - .6, 16, 1.4], [3.2, CY - .2, 20, 1.0]].forEach(([rr0, y, n, L]) => {
      for (let i = 0; i < n; i++) { const t = i / n * 6.283 + rr0, x = Math.cos(t) * rr0, z = Math.sin(t) * rr0; crystal(V3(x, y, z), V3(x * .06, -1, z * .06).normalize(), L * (.6 + .6 * rnd()), .1 + .06 * rnd(), F.mix3(W, i % 2 ? C2 : C1, .3), rnd()); }
    });
    crystal(V3(0, CY + .5, 0), V3(0, -1, 0), 3.4, .32, W, .3);
    cluster(0, CY + .3, 0, [0, 0], 6, lo ? 8 : 12, C1, false);
    for (let i = 0; i < (lo ? 5 : 8); i++) { const t = i / (lo ? 5 : 8) * 6.283, rr0 = 3.4 + (i % 2) * .6;
      for (let y = CY + .6; y < HW + 18; y += 1.3) { const k = (y - CY) / 18, rx = Math.cos(t) * rr0 * (1 - k * .55), rz = Math.sin(t) * rr0 * (1 - k * .55);
        gems.push([bead, mtx(rx, y, rz, .1, .17, .1, 0, y, 0), W, .8, 1, rnd()]); } }
    const chand = gems.splice(ch0);
    // the big pieces (shafts, legs, arches) seen through to their far side (a back pass); the many small crystals front only
    const isBig = q => q[0] === prism && q[1].elements[5] > 6 || q[0] === leg || q[0].type === 'TubeGeometry';
    const gBig = F.gemBake(gems.filter(isBig)), gSm = F.gemBake(gems.filter(q => !isBig(q)));
    const gb = new TT.Mesh(gBig, gemMat(true)), gf = new TT.Mesh(gBig, gemMat(false)), gs = new TT.Mesh(gSm, gemMat(false));
    const gc = new TT.Mesh(F.gemBake(chand), gemMat(false, true));
    gb.renderOrder = 2; gf.renderOrder = 3; gs.renderOrder = 3; gc.renderOrder = 3; [gb, gf, gs, gc].forEach(m => { m.frustumCulled = false; g.add(m); });
    // the chandelier's light: a soft glow round it
    const glowTex = X.canvasTex('palGlow', 128, 128, (c, Wd) => { const m = Wd / 2, gr = c.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, 'rgba(235,248,255,.9)'); gr.addColorStop(.25, 'rgba(160,215,255,.35)'); gr.addColorStop(1, 'rgba(120,180,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, Wd, Wd); });
    const glowM = new TT.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: TT.CustomBlending, blendSrc: TT.OneFactor, blendDst: TT.OneFactor, blendSrcAlpha: TT.ZeroFactor, blendDstAlpha: TT.OneFactor });
    const glow = new TT.Sprite(glowM); glow.position.set(0, CY - .4, 0); glow.scale.setScalar(13); glow.renderOrder = 4; g.add(glow);
    const gw = new TT.Vector3();   // (its blend adds rgb without alpha: dim it by its colour)
    glow.onBeforeRender = (r, sc, cam) => { glow.getWorldPosition(gw); const d = cam.position.distanceTo(gw), t = Math.min(1, Math.max(0, (d - CHN) / (CHF - CHN))); glowM.color.setScalar(t * t * (3 - 2 * t)); };
    // the snow (2026-12-10 ユーザー「柱の麓の雪の積もり方をもっとリアルな感じで」「ポリゴン数多すぎ」): each drift is one smooth
    // sheet laid round what it leans on — a polar strip whose height falls from a rounded crest against the column (or the wall)
    // to nothing at a ragged edge on the floor. The air comes in through the portal behind the stair, so the snow lies longest on
    // the columns' lee (toward the front) and a little scoured away on their windward side. ~10k triangles in all.
    const SP = [], SC = [], SI = [];
    const field = (cx, cz, rIn, dir, a0, a1, NA, NR, lenF, hF, scour) => {
      const base = SP.length / 3;
      for (let i = 0; i <= NA; i++) { const a = a0 + (a1 - a0) * i / NA, L = lenF(a), H = hF(a), sc = scour ? scour(a) : 0;
        for (let j = 0; j <= NR; j++) { const t = j / NR, r = rIn + dir * L * t, sm = t * t * (3 - 2 * t);
          const wx = cx + Math.cos(a) * r, wz = cz + Math.sin(a) * r;
          let h = H * Math.pow(1 - t, 1.6) * (1 + .7 * t) * (1 - sc * Math.pow(1 - t, 5)) * (1 + .22 * Math.sin(wx * 1.9 + wz * .7) * Math.cos(wz * 1.4 - wx * .5)) + .03 * Math.sin(wx * 4.3 + wz * 3.1) * Math.sin(Math.PI * t);
          h = j === NR ? -.03 : Math.max(.005, h);
          SP.push(cx + Math.cos(a) * r, h, cz + Math.sin(a) * r); SC.push(1 - t);
          if (j > 0 && j < NR - 1 && rnd() < .05) tips.push([cx + Math.cos(a) * r, h + .03, cz + Math.sin(a) * r, rnd()]); } }
      for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) { const o = base + i * (NR + 1) + j, o2 = o + NR + 1;
        if (dir > 0) SI.push(o, o2, o + 1, o + 1, o2, o2 + 1); else SI.push(o, o + 1, o2, o + 1, o2 + 1, o2); }   // (faces up)
    };
    const wv = (a, sd0, k) => Math.sin(a * 3 + sd0) * .5 + Math.sin(a * 7 + sd0 * 2.3) * .3 * k + Math.sin(a * 13 + sd0 * 5.1) * .2 * k;   // (a ragged edge)
    const LEE = Math.PI / 2;   // (the lee: toward +z, away from the portal)
    drifts.forEach(([cx, cz, k]) => {
      const sd0 = k * 1.7 + .4, lee = a => Math.max(0, Math.cos(a - LEE)), wnd = a => Math.max(0, -Math.cos(a - LEE));
      field(cx, cz, .98, 1, 0, Math.PI * 2, lo ? 24 : 36, lo ? 4 : 6,
        a => 1.3 + 3.4 * lee(a) ** 1.4 + .55 * wv(a, sd0, 1), a => .38 + .42 * lee(a) ** 1.2 + .1 * wv(a, sd0 + 2, .6), a => .6 * wnd(a));
    });
    // banked along the foot of the wall (not before the stair and its landing)
    field(0, 0, HR - .02, -1, -Math.PI / 2 + .3, Math.PI * 1.5 - .3, lo ? 90 : 140, lo ? 4 : 5,
      a => 1.8 + 2.4 * (.5 + .5 * wv(a * 4, 3, 1)), a => Math.max(0, .1 + .75 * wv(a * 3, 1.3, .8) + .25 * wv(a * 9, 4, .5)));   // (in drifts and hollows: bare in places)
    const sgG = new TT.BufferGeometry(); sgG.setAttribute('position', new TT.Float32BufferAttribute(SP, 3)); sgG.setAttribute('color', new TT.Float32BufferAttribute(SC.flatMap(c => [c, c, c]), 3)); sgG.setIndex(SI); sgG.computeVertexNormals();
    const sg = new TT.Mesh(sgG, snowMat()); sg.renderOrder = 1; g.add(sg);
    // a little snow on the stair's ends
    const rim = new TT.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2);
    g.add(new TT.Mesh(F.bake(snow.map(([kind, m]) => [rim, m, () => [1, 1, 1]])), snowMat()));
    const sp = new TT.BufferGeometry(); sp.setAttribute('position', new TT.Float32BufferAttribute(tips.flatMap(t => t.slice(0, 3)), 3)); sp.setAttribute('ph', new TT.Float32BufferAttribute(tips.map(t => t[3]), 1));
    const spm = F.sparkMat().clone(); spm.uniforms = { irT: FLOW_T, map: F.sparkMat().uniforms.map, sz: { value: 320 } };
    const sk = new TT.Points(sp, spm); sk.frustumCulled = false; sk.renderOrder = 5; g.add(sk);
    // the hall's own light: a cold sky above, the pale floor's bounce below
    g.add(new TT.HemisphereLight(0xd8ecff, 0x6f98cc, .85));
    g.traverse(o => { o.userData.keep = true; o.userData.noFrame = true; });
    built = g; return g;
  }

  /* ---------- the powder snow falling round the board (a child of the board: it moves while the hall is held still) ---------- */
  function snow() {
    if (snowG) return snowG;
    const TT = T(), n = LO() ? 220 : 480, P = [], A = [];
    let sd = 777; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      let x, z; do { const a = rnd() * 6.283, r = 9 + 13 * Math.sqrt(rnd()); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (Math.abs(x) < 8.8 && Math.abs(z) < 8.8);
      P.push(x, rnd() * 18, z); A.push(.35 + .7 * rnd(), rnd(), .4 + 1.2 * rnd() ** 2, .45 + .55 * rnd());   // speed, phase, size, brightness
    }
    const ge = new TT.BufferGeometry(); ge.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); ge.setAttribute('fl', new TT.Float32BufferAttribute(A, 4));
    const tex = X.canvasTex('palFlake', 64, 64, (g, W) => { const c = W / 2, gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); });
    const m = new TT.ShaderMaterial({ uniforms: { irT: FLOW_T, map: { value: tex }, dy: { value: -DAIS } }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 fl; uniform float irT, dy; varying float vA;
        void main() { vec3 p = position; float H = 18.;
          float fy = p.z < ${ST.z0.toFixed(1)} && abs( p.x ) < ${ST.hw.toFixed(1)} ? min( ( ${ST.z0.toFixed(1)} - p.z ) / ${(ST.z0 - ST.z1).toFixed(1)}, 1. ) * ${ST.top.toFixed(1)} : 0.;
          float y = mod( p.y - irT * fl.x, H - fy );
          p.y = dy + fy + y; p.x += sin( irT * .5 + fl.y * 30. ) * .5 + sin( irT * .23 + fl.y * 9. ) * .4; p.z += cos( irT * .41 + fl.y * 21. ) * .45;
          vec4 mv = modelViewMatrix * vec4( p, 1. );
          vA = fl.w * smoothstep( 0., 1.2, y ) * smoothstep( H - fy, H - fy - 3., y );
          gl_PointSize = 70. * fl.z / - mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'uniform sampler2D map; varying float vA; void main() { float a = texture2D( map, gl_PointCoord ).a * vA; gl_FragColor = vec4( vec3( .95, .98, 1. ), a * .85 ); }' });
    const pts = new TT.Points(ge, m); pts.frustumCulled = false; pts.renderOrder = 6; pts.name = 'irPalaceSnow';
    pts.userData.keep = pts.userData.noFrame = true;
    snowG = pts; return pts;
  }

  // the hall's reflections for the board's own materials: cold, a bright crown above (the oculus, the windows' band)
  function env(R) {
    if (envT || !R) return envT;
    try {
      const TT = T(), sc = new TT.Scene();
      sc.add(new TT.Mesh(new TT.SphereGeometry(30, 24, 12), new TT.MeshBasicMaterial({ color: new TT.Color('#1c3a66').convertSRGBToLinear(), side: TT.BackSide })));
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, p = new TT.Mesh(new TT.PlaneGeometry(4, 12), new TT.MeshBasicMaterial({ color: new TT.Color('#bfe2ff').convertSRGBToLinear().multiplyScalar(.9), side: TT.DoubleSide })); p.position.set(Math.cos(a) * 24, 4, Math.sin(a) * 24); p.lookAt(0, 0, 0); sc.add(p); }
      const top = new TT.Mesh(new TT.CircleGeometry(9, 24), new TT.MeshBasicMaterial({ color: new TT.Color('#eaf6ff').convertSRGBToLinear().multiplyScalar(1.6), side: TT.DoubleSide })); top.position.y = 22; top.rotation.x = Math.PI / 2; sc.add(top);
      const fl = new TT.Mesh(new TT.CircleGeometry(28, 24), new TT.MeshBasicMaterial({ color: new TT.Color('#5f8fc4').convertSRGBToLinear(), side: TT.DoubleSide })); fl.position.y = -6; fl.rotation.x = -Math.PI / 2; sc.add(fl);
      const pm = new TT.PMREMGenerator(R); envT = pm.fromScene(sc, .03).texture; pm.dispose();
    } catch (e) { envT = null; }
    return envT;
  }

  IR.palace = { build, snow, env, ready: () => !!built, BG: '#0a1830', DAIS };
})();
