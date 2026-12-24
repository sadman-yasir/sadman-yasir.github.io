/* lattice.js
   The whole page sits on a crystal. Seen from above, every faceted shape is one iron atom
   held by six oxygens (an FeO6 octahedron), and the spheres between them are lanthanum,
   with one in five swapped for erbium (pink), as in the paper's best sample.

   The pointer drives a real two-dimensional wave equation across the lattice. In a crystal,
   that travelling ripple of atoms is called a phonon.
*/
window.Lattice = (() => {
  const canvas = document.getElementById('lattice');
  const root = document.documentElement;
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  const api = { sample: () => 0, slope: () => 0, pulse() {}, setMotion() {}, step() {}, ok: false };
  if (!gl) { root.classList.add('no-webgl'); return api; }

  // ---------- colours for each kind of section, made from the site colours (r, g, b, strength) ----------
  const C = Colours, mix = C.mix;
  const palettes = () => ({
    main:  { shade: [...mix(C.field, C.deep, .85), .42], light: [...mix(C.field, C.quiet, .80), .20], glint: [...mix(C.quiet, C.white, .38), .95], la: [...mix(C.field, C.quiet, .70), .58], er: [...C.accent, 1], line: [...mix(C.quiet, C.white, .25), .16] },
    deep:  { shade: [...mix(C.deep, C.black, .7), .34], light: [...mix(C.deep, C.quiet, .55), .12], glint: [...C.quiet, .85], la: [...mix(C.deep, C.quiet, .45), .32], er: [...C.accent, .46], line: [...C.quiet, .09] },
    light: { shade: [...mix(C.light, C.ink, .5), .075], light: [...C.white, .75], glint: [...C.white, .9], la: [...mix(C.light, C.ink, .16), .36], er: [...mix(C.accent, C.light, .1), .50], line: [...C.ink, .06] },
  });
  const NAMES = Object.keys(palettes()), MAX = 8;

  const HEAD = `#version 300 es
  precision highp float;
  uniform float uEdge[${MAX}]; uniform int uPal[${MAX}]; uniform int uCount;
  uniform vec4 uShade[3], uLight[3], uGlint[3], uLa[3], uEr[3], uLine[3];
  uniform vec4 uQuiet[8]; uniform vec2 uRes; uniform float uDpr;
  int section(float y){ int p=uPal[0]; for(int i=0;i<uCount;i++){ if(y>=uEdge[i]) p=uPal[i]; } return p; }
  float quiet(vec2 p){ float q=1.; for(int i=0;i<8;i++){ vec4 r=uQuiet[i]; if(r.z<=0.) continue;
    vec2 d=max(abs(p-r.xy)-r.zw,0.); q=min(q,mix(.16,1.,smoothstep(0.,80.,length(d)))); } return q; }`;

  const facets = program(`#version 300 es
  layout(location=0) in vec2 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec3 aBary; layout(location=3) in float aU;
  uniform vec2 uRes; out vec3 vN; out vec3 vB; out float vU; out vec2 vP;
  void main(){ vN=aNormal; vB=aBary; vU=aU; vP=aPos; gl_Position=vec4(aPos/uRes*2.-1.,0,1); gl_Position.y*=-1.; }`,
  HEAD + `
  in vec3 vN; in vec3 vB; in float vU; in vec2 vP; out vec4 o;
  void main(){
    int s=section(vP.y); float q=quiet(vP);
    vec3 n=normalize(vN); vec3 l=normalize(vec3(-.52,-.62,.60));
    float d=dot(n,l)-.60;                                  // brighter or darker than a flat surface
    vec3 h=normalize(l+vec3(0,0,1)); float spec=pow(max(dot(n,h),0.),26.);
    float e=clamp(abs(vU),0.,1.4);
    vec4 c=vec4(0);
    float boost=1.+e*(d>0.?3.2:1.1); float a=d>0.?uLight[s].a*d*1.5*boost:uShade[s].a*-d*1.25*boost; a=min(a,.9); vec3 rgb=d>0.?uLight[s].rgb:uShade[s].rgb;
    c=vec4(rgb*a,a);
    float g=uGlint[s].a*(spec*(.05+e*1.7)+max(vU,0.)*.42); g=clamp(g,0.,.92);
    c=c*(1.-g)+vec4(uGlint[s].rgb*g,g);
    vec3 w=fwidth(vB); vec3 f=smoothstep(vec3(0),w*1.25,vB); float line=1.-min(min(f.x,f.y),f.z);
    float la=line*uLine[s].a*(1.+e*4.5); la=clamp(la,0.,1.); c=c*(1.-la)+vec4(uLine[s].rgb*la,la);
    o=c*q;
  }`);

  const balls = program(`#version 300 es
  layout(location=0) in vec2 aQuad; layout(location=1) in vec4 aBall; layout(location=2) in float aKind;
  uniform vec2 uRes; out vec2 vQ; out float vU; out float vK; out vec2 vP; out float vR;
  void main(){ vQ=aQuad*2.8; vU=aBall.w; vK=aKind; vR=aBall.z; vec2 p=aBall.xy+vQ*aBall.z; vP=p;
    gl_Position=vec4(p/uRes*2.-1.,0,1); gl_Position.y*=-1.; }`,
  HEAD + `
  in vec2 vQ; in float vU; in float vK; in vec2 vP; in float vR; out vec4 o;
  void main(){
    int s=section(vP.y); float q=quiet(vP); float r=length(vQ); float aa=1.3/vR; float e=clamp(abs(vU)*1.7,0.,1.);
    vec4 base=vK>1.5?uLine[s]:(vK>.5?uEr[s]:uLa[s]);
    float body=1.-smoothstep(1.-aa,1.+aa*.2,r);
    vec3 n=vec3(vQ,sqrt(max(1.-r*r,0.))); vec3 l=normalize(vec3(-.52,-.62,.60));
    float d=max(dot(n,l),0.); vec3 col=base.rgb*(.50+.62*d); col+=pow(d,30.)*.55; col=mix(col,vec3(1),e*(vK>.5&&vK<1.5?.18:.62));
    float a=body*(vK>1.5?min(base.a*2.2+e,1.):min(base.a*(.92+e*1.2),1.));
    vec4 c=vec4(col*a,a);
    if(vK>.5&&vK<1.5){ float g=exp(-max(r-1.,0.)*2.3)*(1.-smoothstep(1.9,2.8,r))*(.10+e*.75)*uEr[s].a; c+=vec4(uEr[s].rgb*g,g*.35)*(1.-a); }
    o=c*q;
  }`);

  const vaoF = gl.createVertexArray(), bufF = gl.createBuffer();
  gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, bufF);
  [[0, 2, 0], [1, 3, 8], [2, 3, 20], [3, 1, 32]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, off); });
  const vaoB = gl.createVertexArray(), bufQ = gl.createBuffer(), bufB = gl.createBuffer();
  gl.bindVertexArray(vaoB);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufB);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(2, 1);

  // ---------- lattice and wave grid ----------
  let W, H, dpr, a, h, nx, ny, gx, gy, u, v, kinds, faceData, ballData;
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.75);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    a = Math.max(58, Math.min(104, W / 15.5));       // distance between neighbouring iron atoms, in pixels
    h = a / 4;                                       // the wave is computed on a finer grid
    nx = Math.ceil(W / a) + 2; ny = Math.ceil(H / a) + 2;
    gx = nx * 4 + 1; gy = ny * 4 + 1;
    u = new Float32Array(gx * gy); v = new Float32Array(gx * gy);
    // choose which lanthanum atoms are erbium: exactly one in five, spread out, always the same ones
    kinds = new Uint8Array(nx * ny);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let block = 0; block < nx * ny; block += 5) kinds[Math.min(block + Math.floor(rnd() * 5), nx * ny - 1)] = 1;
    faceData = new Float32Array(nx * ny * 12 * 9); ballData = new Float32Array(nx * ny * 3 * 5);
    dirty = true;
  }
  const at = (i, j) => { const x = u[Math.max(0, Math.min(gy - 1, j)) * gx + Math.max(0, Math.min(gx - 1, i))]; return x / Math.sqrt(1 + x * x * .9); };   // gentle limit, so fast strokes never fold the shapes over
  const toGrid = (x) => x / h + 2;                   // half a cell of margin on the left and top
  const fromGrid = (i) => (i - 2) * h;

  function poke(x, y, strength, radius = 2.1) {
    const cx = toGrid(x), cy = toGrid(y), r = Math.ceil(radius * 2.6);
    for (let j = Math.max(1, Math.floor(cy) - r); j <= Math.min(gy - 2, cy + r); j++)
      for (let i = Math.max(1, Math.floor(cx) - r); i <= Math.min(gx - 2, cx + r); i++) {
        const d2 = ((i - cx) ** 2 + (j - cy) ** 2) / (radius * radius);
        v[j * gx + i] += strength * Math.exp(-d2);
      }
    awake = 1;
  }

  const DT = 1 / 120, SPEED = 500, DAMP = 1.05, SPRING = 5;
  function advance() {
    const k = (SPEED / h) ** 2 * DT;
    for (let j = 1; j < gy - 1; j++) for (let i = 1, p = j * gx + 1; i < gx - 1; i++, p++)
      v[p] += k * (u[p - 1] + u[p + 1] + u[p - gx] + u[p + gx] - 4 * u[p]) - DT * (DAMP * v[p] + SPRING * u[p]);
    for (let p = 0; p < u.length; p++) u[p] += DT * v[p];
    for (let j = 0; j < gy; j++) { edge(j * gx, j * gx + 1); edge(j * gx + gx - 1, j * gx + gx - 2); }
    for (let i = 0; i < gx; i++) { edge(i, i + gx); edge((gy - 1) * gx + i, (gy - 2) * gx + i); }
  }
  function edge(p, q) { u[p] = u[q] * .82; v[p] = 0; }   // let waves leave the page instead of bouncing back

  // ---------- turn the wave into geometry ----------
  const TILT = .21;                                       // resting tilt of the octahedra, about 12 degrees
  let nFace = 0, nBall = 0;
  function build() {
    let f = 0, b = 0; const F = faceData, B = ballData, half = a / 2;
    const px = (i, j) => fromGrid(i) - (at(i + 1, j) - at(i - 1, j)) * a * .13;
    const py = (i, j) => fromGrid(j) - (at(i, j + 1) - at(i, j - 1)) * a * .13;
    for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
      const gi = c * 4, gj = r * 4, s = (c + r) % 2 ? -1 : 1;
      const uc = at(gi, gj), sx = at(gi + 1, gj) - at(gi - 1, gj), sy = at(gi, gj + 1) - at(gi, gj - 1);
      const X = px(gi, gj), Y = py(gi, gj);
      const t = (i, j) => Math.tan(TILT + at(i, j) * .40) * half * s;
      const P = [
        [px(gi + 2, gj), py(gi + 2, gj) + t(gi + 2, gj)],
        [px(gi, gj + 2) - t(gi, gj + 2), py(gi, gj + 2)],
        [px(gi - 2, gj), py(gi - 2, gj) - t(gi - 2, gj)],
        [px(gi, gj - 2) + t(gi, gj - 2), py(gi, gj - 2)],
      ];
      const ax = X - sx * a * .55, ay = Y - sy * a * .55, z = half * .78;      // the top oxygen, nearest the reader
      for (let k = 0; k < 4; k++) {
        const p = P[k], q = P[(k + 1) % 4];
        const e1x = p[0] - ax, e1y = p[1] - ay, e2x = q[0] - ax, e2y = q[1] - ay;
        const nxn = e1y * -z - -z * e2y, nyn = -z * e2x - e1x * -z, nzn = e1x * e2y - e1y * e2x;
        const L = Math.hypot(nxn, nyn, nzn) || 1, N0 = nxn / L - sx * 1.5, N1 = nyn / L - sy * 1.5, N2 = nzn / L;
        const V = [[ax, ay, 1, 0, 0], [p[0], p[1], 0, 1, 0], [q[0], q[1], 0, 0, 1]];
        for (const w of V) { F[f++] = w[0]; F[f++] = w[1]; F[f++] = N0; F[f++] = N1; F[f++] = N2; F[f++] = w[2]; F[f++] = w[3]; F[f++] = w[4]; F[f++] = uc; }
      }
      const ua = at(gi + 2, gj + 2), kind = kinds[r * nx + c];
      B[b++] = px(gi + 2, gj + 2); B[b++] = py(gi + 2, gj + 2); B[b++] = a * (kind ? .150 : .178) * (1 + ua * .30); B[b++] = ua; B[b++] = kind;
      for (const w of [P[0], P[1]]) { B[b++] = w[0]; B[b++] = w[1]; B[b++] = a * .030 * (1 + Math.abs(uc) * .6); B[b++] = uc; B[b++] = 2; }
    }
    nFace = f / 9; nBall = b / 5;
  }

  // ---------- which colour field is where on screen ----------
  let barRect = null, fields = [], quiets = [];           // positions on the page, refreshed only when the layout changes
  const place = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width / 2, h: r.height / 2, pal: NAMES.indexOf(el.dataset.tone) }; };
  function measure() {
    fields = [...document.querySelectorAll('[data-tone]')].map(place);
    quiets = [...document.querySelectorAll('[data-quiet]')].map(place);
    const nav = document.querySelector('.bar nav').getBoundingClientRect(); barRect = nav.width && nav.height < 90 ? [nav.left + nav.width / 2, nav.top + nav.height / 2, nav.width / 2, nav.height / 2] : null;
  }
  const edges = new Float32Array(MAX), pals = new Int32Array(MAX), quietData = new Float32Array(32);
  function layout() {
    const top = scrollY; let n = 0, m = 0;
    for (const f of fields) { const y = f.y - f.h - top; if (y + f.h * 2 < 0 || y > H || n >= MAX) continue; edges[n] = n ? y : -1e4; pals[n] = f.pal; n++; }
    quietData.fill(0);
    if (barRect && top < H) quietData.set(barRect, m++ * 4);
    for (const q of quiets) { const y = q.y - top; if (y + q.h > -80 && y - q.h < H + 80 && m < 8) quietData.set([q.x, y, q.w, q.h], m++ * 4); }
    return Math.max(n, 1);
  }

  let packed;
  function paint() {                                      // hand the colours to the graphics card
    const all = palettes(), flat = (key) => new Float32Array(NAMES.flatMap(n => all[n][key]));
    packed = { uShade: flat('shade'), uLight: flat('light'), uGlint: flat('glint'), uLa: flat('la'), uEr: flat('er'), uLine: flat('line') };
  }
  paint();
  function use(p, count) {
    gl.useProgram(p.id); gl.uniform2f(p.u('uRes'), W, H); gl.uniform1fv(p.u('uEdge[0]'), edges); gl.uniform1iv(p.u('uPal[0]'), pals);
    gl.uniform1i(p.u('uCount'), count); gl.uniform4fv(p.u('uQuiet[0]'), quietData);
    for (const k in packed) gl.uniform4fv(p.u(k + '[0]'), packed[k]);
  }
  function draw() {
    const count = layout(); build();
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    use(facets, count); gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, bufF); gl.bufferData(gl.ARRAY_BUFFER, faceData, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, nFace);
    use(balls, count); gl.bindVertexArray(vaoB); gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferData(gl.ARRAY_BUFFER, ballData, gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nBall);
  }

  // ---------- pointer, touch and idle pulses ----------
  let moving = true, awake = 1, dirty = true, last = 0, acc = 0, lx = null, ly = null, idle = 0, scrollY0 = -1;
  addEventListener('pointermove', (e) => {
    if (!moving) return;
    if (lx !== null) {
      const dx = e.clientX - lx, dy = e.clientY - ly, d = Math.hypot(dx, dy), n = Math.min(12, Math.ceil(d / (h * 1.2)));
      for (let k = 1; k <= n; k++) poke(lx + dx * k / n, ly + dy * k / n, Math.min(d, 60) / n * .30);
    }
    lx = e.clientX; ly = e.clientY; idle = 0;
  }, { passive: true });
  addEventListener('pointerdown', (e) => { if (moving) { poke(e.clientX, e.clientY, 30, 2.6); lx = e.clientX; ly = e.clientY; idle = 0; } }, { passive: true });
  document.addEventListener('pointerleave', () => { lx = null; });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') lx = null; });
  addEventListener('resize', () => { resize(); measure(); });
  new ResizeObserver(() => { measure(); dirty = true; }).observe(document.body);

  function frame(now) {
    if (api.manual) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (moving && !document.hidden) {
      idle += dt;
      if (idle > 3.2 && scrollY < H * .7) { idle = 0; poke(W * (.35 + Math.random() * .6), H * (.12 + Math.random() * .7), 22, 2.6); }   // a slow heartbeat on the first screen
      if (awake > .0004) {
        acc += dt; let n = 0; while (acc >= DT && n++ < 7) { advance(); acc -= DT; } if (n >= 7) acc = 0;
        let m = 0; for (let p = 0; p < u.length; p += 7) { const x = Math.abs(u[p]) + Math.abs(v[p]) * .05; if (x > m) m = x; } awake = m; dirty = true;
      }
    }
    if (scrollY !== scrollY0) { scrollY0 = scrollY; dirty = true; }
    if (dirty) { draw(); dirty = false; api.onframe && api.onframe(); }
    requestAnimationFrame(frame);
  }

  function program(vs, fs) {
    const id = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(id, s);
    }
    gl.linkProgram(id); if (!gl.getProgramParameter(id, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(id));
    const cache = {}; return { id, u: (n) => n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(id, n)) };
  }

  Object.assign(api, {
    ok: true,
    sample: (x, y) => at(Math.round(toGrid(x)), Math.round(toGrid(y))),                                   // height of the wave under a point
    slope: (x, y) => { const i = Math.round(toGrid(x)), j = Math.round(toGrid(y)); return at(i + 1, j) - at(i - 1, j); },
    pulse: (x, y, s = 28) => { if (moving) poke(x, y, s, 2.6); },
    setMotion: (on) => { moving = on; if (!on) { u.fill(0); v.fill(0); } dirty = true; },
    refresh: () => { measure(); dirty = true; },
    recolour: () => { paint(); dirty = true; },
    step: (seconds) => { for (let t = 0; t < seconds; t += DT) advance(); measure(); draw(); api.onframe && api.onframe(); },     // used for testing still frames
  });
  resize(); measure(); requestAnimationFrame(frame);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('no-webgl'); });
  return api;
})();
