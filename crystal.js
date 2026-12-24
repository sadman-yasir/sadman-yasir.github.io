/* crystal.js
   The 3D model in the paper section. It is not a drawing: every atom is placed from the refined
   coordinates in Table 5 and the cell sizes in Table 1 of the paper, for each of the four
   compositions. Moving the slider swaps the right share of lanthanum for erbium (4, 8 or 12 of
   the 40 sites shown) and moves every atom to its new measured position.
*/
window.Crystal = (() => {
  // ---------- data from the paper (space group Pnma) ----------
  const DATA = [
    { cell: [5.57, 7.84, 5.55], A: [.47294, .25, .00893], O1: [.21657, .01593, .30457], O2: [.49494, .25, .57484] },   // x = 0
    { cell: [5.57, 7.84, 5.55], A: [.46927, .25, .00424], O1: [.18492, .02411, .27611], O2: [.51124, .25, .58] },      // x = 0.1
    { cell: [5.58, 7.84, 5.52], A: [.46620, .25, .002585], O1: [.17872, .04871, .23063], O2: [.52467, .25, .58012] },  // x = 0.2
    { cell: [5.57, 7.84, 5.50], A: [.46301, .25, .007], O1: [.174628, .01434, .28063], O2: [.408359, .25, .55952] },   // x = 0.3
  ];
  const IDEAL = { cell: [5.57, 7.84, 5.57], A: [.5, .25, 0], O1: [.25, 0, .25], O2: [.5, .25, .5], Fe: [0, 0, 0] };
  const OPS = [
    ([x, y, z]) => [x, y, z], ([x, y, z]) => [.5 - x, -y, z + .5], ([x, y, z]) => [-x, y + .5, -z], ([x, y, z]) => [x + .5, .5 - y, .5 - z],
    ([x, y, z]) => [-x, -y, -z], ([x, y, z]) => [x + .5, y, .5 - z], ([x, y, z]) => [x, .5 - y, z], ([x, y, z]) => [.5 - x, y + .5, z + .5],
  ];
  const NA = 3, NB = 2, NC = 3;                       // octahedra along each pseudo-cubic direction
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // place one kind of atom for every composition, remembering which symmetry copy it came from
  function copies(site) {
    const out = [], seen = new Set();
    for (let o = 0; o < 8; o++) for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) for (let k = -4; k <= 4; k++) {
      const place = (d) => { const p = OPS[o](d[site] || IDEAL.Fe); return [(p[0] + i) * d.cell[0], (p[1] + j) * d.cell[1], (p[2] + k) * d.cell[2]]; };
      const ideal = place(IDEAL), key = ideal.map(n => Math.round(n * 20)).join();
      if (seen.has(key)) continue; seen.add(key);
      out.push({ ideal, at: DATA.map(place) });
    }
    return out;
  }
  // pseudo-cubic axes: two diagonals of the a-c plane, and half of b
  const toBlock = (p) => [(p[0] / 5.57 + p[2] / 5.57), p[1] / 3.92, (p[0] / 5.57 - p[2] / 5.57)];
  const inside = (q, lo, hi) => q.every((n, i) => n > lo[i] - .1 && n < hi[i] + .1);
  const Fe = copies('Fe').filter(p => inside(toBlock(p.ideal), [0, 0, 0], [NA - 1, NB - 1, NC - 1]));
  const oxygens = [...copies('O1'), ...copies('O2')];
  const O = [], oIndex = new Map(), octa = Fe.map(f => oxygens.filter(o => dist(o.ideal, f.ideal) < 2.3).map(o => { if (!oIndex.has(o)) { oIndex.set(o, O.length); O.push(o); } return oIndex.get(o); }));
  const A = copies('A').filter(p => { const q = toBlock(p.ideal); if (!inside(q, [-.5, -.5, -.5], [NA - .5, NB - .5, NC - .5])) return false;
    const corner = [NA, NB, NC].every((n, i) => q[i] < 0 || q[i] > n - 1); return !corner; });
  // the order in which lanthanum is replaced: spread through the block, front faces first so the change is visible
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let order, rank = [];
  const mean = [0, 1, 2].map(k => Fe.reduce((s, f) => s + f.ideal[k], 0) / Fe.length);
  // turn the block so its pseudo-cubic edges line up with x, y and z
  const c45 = Math.SQRT1_2, straighten = (p) => { const x = p[0] - mean[0], y = p[1] - mean[1], z = p[2] - mean[2]; return [(x + z) * c45, y, (x - z) * c45]; };
  for (const list of [Fe, O, A]) for (const s of list) s.at = s.at.map(straighten);

  const facing = (p) => p[0] * -.45 + p[1] * .28 + p[2] * .85;      // how near the front an atom is in the opening view
  order = A.map((s, i) => [rnd() * 5.4 - facing(s.at[0]) * .62, i]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  order.forEach((i, n) => { rank[i] = n; });

  // the second compound (LaErO2) that separates out at 30%: a small, disordered clump on the side of the block
  const clump = []; { let tries = 0; while (clump.length < 34 && tries++ < 6000) { const p = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]; if (Math.hypot(...p) > 1) continue;
    const q = [p[0] * 2.7 + 6.9, p[1] * 2.5 - 3.1, p[2] * 2.7 + 3.4]; if (clump.every(c => dist(c.p, q) > 1.42)) clump.push({ p: q, kind: clump.length % 3 === 0 ? 1 : clump.length % 3 === 1 ? 0 : 3 }); } }

  const api = { ok: false, sites: A.length, set() {}, step() {}, labels: [] };
  const canvas = document.getElementById('crystal'); if (!canvas) return api;
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return api;

  const ball = program(`#version 300 es
  layout(location=0) in vec2 aQ; layout(location=1) in vec4 aBall; layout(location=2) in vec4 aCol; layout(location=3) in float aGlow;
  uniform mat4 uP; uniform mat4 uV; out vec2 q; out vec3 c; out float r; out vec4 col; out float glow;
  void main(){ q=aQ*2.2; vec4 v=uV*vec4(aBall.xyz,1.); c=v.xyz; r=aBall.w; col=aCol; glow=aGlow; v.xy+=q*r; gl_Position=uP*v; }`,
  `#version 300 es
  precision highp float; in vec2 q; in vec3 c; in float r; in vec4 col; in float glow; uniform mat4 uP; uniform float uPass; uniform vec2 uFog; uniform vec3 uShadow; uniform vec3 uRim; uniform vec3 uFar; out vec4 o;
  uniform vec3 uBox; float edge(){ vec2 m=min(gl_FragCoord.xy,uBox.xy-gl_FragCoord.xy); return smoothstep(0.,uBox.z,min(m.x,m.y)); }
  void main(){ float d=length(q); float aa=fwidth(d);
    float fog=smoothstep(uFog.x,uFog.y,-c.z);
    if(uPass>.5){ if(glow<=.001) discard; float g=exp(-max(d-1.,0.)*2.2)*(1.-smoothstep(1.5,2.2,d))*glow*(1.-fog*.7); g*=mix(1.,.25,1.-smoothstep(1.-aa*1.2,1.,d)); vec4 e=uP*vec4(c+vec3(q,.4)*r,1.); o=vec4(col.rgb*g,g*.2)*edge(); gl_FragDepth=e.z/e.w*.5+.5; return; }
    float a=1.-smoothstep(1.-aa*1.2,1.,d); if(a<.02) discard;
    float z=sqrt(max(1.-d*d,0.)); vec3 n=vec3(q,z); vec3 l=normalize(vec3(-.5,.75,.62)); vec3 l2=normalize(vec3(.8,-.3,.35));
    float k=max(dot(n,l),0.); vec3 h=normalize(l+vec3(0,0,1)); float s=pow(max(dot(n,h),0.),70.); float rim=pow(1.-z,2.6);
    vec3 rgb=mix(col.rgb*uShadow,col.rgb,smoothstep(0.,1.,k))+col.rgb*.10*max(dot(n,l2),0.)+uRim*rim*.50+s*.42; rgb=mix(rgb,col.rgb*1.25+.12,glow*.45);
    rgb=mix(rgb,uFar,fog*.80);
    vec4 p=uP*vec4(c+n*r,1.); gl_FragDepth=p.z/p.w*.5+.5; o=vec4(rgb*a*col.a,a*col.a)*edge(); }`);
  const face = program(`#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aB; layout(location=3) in float aG;
  uniform mat4 uP; uniform mat4 uV; out vec3 n; out vec3 b; out vec3 v; out float g;
  void main(){ vec4 p=uV*vec4(aP,1.); v=p.xyz; n=mat3(uV)*aN; b=aB; g=aG; gl_Position=uP*p; }`,
  `#version 300 es
  precision highp float; in vec3 n; in vec3 b; in vec3 v; in float g; uniform vec2 uFog; uniform vec3 uLo; uniform vec3 uHi; uniform vec3 uEdge; out vec4 o;
  uniform vec3 uBox; float edge(){ vec2 m=min(gl_FragCoord.xy,uBox.xy-gl_FragCoord.xy); return smoothstep(0.,uBox.z,min(m.x,m.y)); }
  void main(){ vec3 N=normalize(n); vec3 E=normalize(-v); if(dot(N,E)<0.) N=-N; vec3 l=normalize(vec3(-.5,.75,.62)); vec3 h=normalize(l+E);
    float k=max(dot(N,l),0.), s=pow(max(dot(N,h),0.),34.), f=pow(1.-max(dot(N,E),0.),2.); float fog=smoothstep(uFog.x,uFog.y,-v.z);
    vec3 w=fwidth(b); vec3 e=smoothstep(w*.35,w*1.5,b); float line=1.-min(min(e.x,e.y),e.z);
    vec3 rgb=mix(uLo,uHi,k); float a=.16+.17*k+.12*f;
    vec4 c=vec4(rgb*a,a); float sp=clamp(s*.75+g*.5,0.,.85); c=c*(1.-sp*.6)+vec4(mix(uEdge,vec3(1.),.6)*sp,sp*.6);
    float la=line*.60; c=c*(1.-la)+vec4(uEdge*la,la); o=c*(1.-fog*.78)*edge(); }`);

  const q = gl.createBuffer(), bb = gl.createBuffer(), fb = gl.createBuffer(), va = gl.createVertexArray(), vf = gl.createVertexArray();
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bb);
  [[1, 4, 0], [2, 4, 16], [3, 1, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); gl.vertexAttribDivisor(i, 1); });
  gl.bindVertexArray(vf); gl.bindBuffer(gl.ARRAY_BUFFER, fb);
  [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); });

  // ---------- state ----------
  const C = Colours, tint = C.mix;
  const vivid = (c, k) => { const g = (c[0] + c[1] + c[2]) / 3; return c.map(v => Math.max(0, Math.min(1, g + (v - g) * k))); };   // same colour, a little richer
  let COL, TINT;
  function paint() {
    COL = { la: [...tint(C.quiet, C.white, .55), 1], er: [...vivid(C.accent, 1.45), 1], fe: [...vivid(tint(C.field, C.quiet, .34), 1.7), 1], o: [...tint(C.quiet, C.white, .80), 1] };
    TINT = { shadow: tint(C.field, C.white, .06), rim: tint(C.field, C.quiet, .55), far: tint(C.deep, C.field, .30), lo: vivid(tint(C.field, C.quiet, .12), 1.35), hi: vivid(tint(C.quiet, C.white, .06), 1.5), edge: tint(C.quiet, C.white, .35) };
  }
  paint();
  const LEVELS = [0, 4, 8, 12];
  let from = 0, to = 0, mix = 1, spin = -.52, tilt = .30, vs = 0, vt = 0, time = 0, W = 1, H = 1, inner = 1, dpr = 1, pulse = 9, pulseAt = [0, 0, 0], drag = null, clumpAmt = 0, moving = true, visible = false, dirty = true;
  const er = A.map(() => 0), flash = A.map(() => 0);
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const P = new Float32Array(16), V = new Float32Array(16);
  let eye = 33;
  const LIFT = .11;                                   // the model sits a little above the middle, so the name tags have room below it

  function resize() {
    const r = canvas.getBoundingClientRect(), s = getComputedStyle(canvas); W = Math.max(1, r.width); H = Math.max(1, r.height);
    inner = Math.max(1, W + parseFloat(s.marginLeft) + parseFloat(s.marginRight));   // the canvas is wider than its column, so a glow is never cut off at the side
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); dirty = true; anchor();
  }
  function matrices() {
    const asp = W / H, fov = .50, f = 1 / Math.tan(fov / 2); eye = 37 * Math.max(1, 1.003 * H / inner);
    P.fill(0); P[0] = f / asp; P[5] = f; P[9] = -LIFT; P[10] = -(120 + 5) / (120 - 5); P[11] = -1; P[14] = -2 * 120 * 5 / (120 - 5);
    const sway = moving ? Math.sin(time * .32) * .30 : 0, y = spin + sway, x = tilt, cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x);
    V.set([cy, sx * sy, -cx * sy, 0, 0, cx, sx, 0, sy, -sx * cy, cx * cy, 0, 0, 0, -eye, 1]);
  }
  const view = (p) => [V[0] * p[0] + V[4] * p[1] + V[8] * p[2], V[1] * p[0] + V[5] * p[1] + V[9] * p[2], V[2] * p[0] + V[6] * p[1] + V[10] * p[2] - eye];
  const screen = (p) => { const v = view(p); return [(P[0] * v[0] / -v[2] * .5 + .5) * W, (.5 - (P[5] * v[1] / -v[2] + LIFT) * .5) * H, v[2] + eye]; };
  function pos(s) {                                   // where an atom is now: between two compositions, plus the passing wave
    const a = s.at[from], b = s.at[to], m = ease(mix), p = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m];
    if (pulse < 2.4) { const dx = p[0] - pulseAt[0], dy = p[1] - pulseAt[1], dz = p[2] - pulseAt[2], d = Math.hypot(dx, dy, dz) || 1, w = Math.exp(-((d - pulse * 9) ** 2) / 5) * .62 * Math.exp(-pulse * .9); p[0] += dx / d * w; p[1] += dy / d * w; p[2] += dz / d * w; p.w = w; } else p.w = 0;
    return p;
  }
  function draw() {
    matrices(); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const balls = [], add = (p, r, c, g) => balls.push(p[0], p[1], p[2], r, c[0], c[1], c[2], c[3], g || 0);
    const pf = Fe.map(pos), po = O.map(pos), pa = A.map(pos);
    pf.forEach(p => add(p, .46, COL.fe, p.w * .8)); po.forEach(p => add(p, .24, COL.o, p.w));
    pa.forEach((p, i) => { const e = er[i], c = COL.la.map((v, k) => v + (COL.er[k] - v) * e); add(p, .74 - .12 * e + flash[i] * .20, c, e * .26 + flash[i] * .8 + p.w * .8); });
    const g = ease(clumpAmt); if (g > .01) clump.forEach((c, i) => { const k = Math.max(0, Math.min(1, g * 1.7 - i / clump.length * .7)); if (k > 0) add(c.p, [.74, .62, .62, .30][c.kind] * k, c.kind === 1 ? [...tint(COL.er.slice(0, 3), C.black, .22), 1] : c.kind === 3 ? [...tint(C.quiet, C.field, .35), 1] : [...tint(C.quiet, C.field, .22), 1], 0); });
    const tri = [];
    octa.forEach((ids, n) => { const c = pf[n], v = ids.map(i => po[i]);
      for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let d = b + 1; d < 6; d++) {
        const ia = O[ids[a]].ideal, ib = O[ids[b]].ideal, id = O[ids[d]].ideal; if (dist(ia, ib) > 3.3 || dist(ib, id) > 3.3 || dist(ia, id) > 3.3) continue;   // only real faces, not cuts through the middle
        const A0 = v[a], B0 = v[b], D0 = v[d], e1 = [B0[0] - A0[0], B0[1] - A0[1], B0[2] - A0[2]], e2 = [D0[0] - A0[0], D0[1] - A0[1], D0[2] - A0[2]];
        const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], L = Math.hypot(...nn) || 1;
        [[A0, 1, 0, 0], [B0, 0, 1, 0], [D0, 0, 0, 1]].forEach(([p, x, y, z]) => tri.push(p[0], p[1], p[2], nn[0] / L, nn[1] / L, nn[2] / L, x, y, z, c.w || 0));
      } });
    const fog = [eye - 3, eye + 13];
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
    const n = balls.length / 9; gl.useProgram(ball.id); gl.uniformMatrix4fv(ball.u('uP'), false, P); gl.uniformMatrix4fv(ball.u('uV'), false, V); gl.uniform2f(ball.u('uFog'), ...fog); gl.uniform3f(ball.u('uBox'), canvas.width, canvas.height, 22 * dpr); gl.uniform3f(ball.u('uShadow'), ...TINT.shadow); gl.uniform3f(ball.u('uRim'), ...TINT.rim); gl.uniform3f(ball.u('uFar'), ...TINT.far);
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(balls), gl.DYNAMIC_DRAW);
    gl.depthMask(true); gl.uniform1f(ball.u('uPass'), 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.depthMask(false); gl.useProgram(face.id); gl.uniformMatrix4fv(face.u('uP'), false, P); gl.uniformMatrix4fv(face.u('uV'), false, V); gl.uniform2f(face.u('uFog'), ...fog); gl.uniform3f(face.u('uBox'), canvas.width, canvas.height, 22 * dpr); gl.uniform3f(face.u('uLo'), ...TINT.lo); gl.uniform3f(face.u('uHi'), ...TINT.hi); gl.uniform3f(face.u('uEdge'), ...TINT.edge);
    gl.bindVertexArray(vf); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tri), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, tri.length / 10);
    gl.useProgram(ball.id); gl.bindVertexArray(va); gl.uniform1f(ball.u('uPass'), 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.depthMask(true);
    label(pa, pf, po, g);
  }

  // ---------- name tags: the words stay put, a line follows one real atom ----------
  const tags = {}, leads = document.querySelector('.leads'), NS = 'http://www.w3.org/2000/svg'; let anchors = {};
  document.querySelectorAll('[data-atom]').forEach(el => { const line = document.createElementNS(NS, 'line'), dot = document.createElementNS(NS, 'circle'); leads.append(line, dot); tags[el.dataset.atom] = { el, line, dot }; });
  function anchor() { const m = canvas.getBoundingClientRect(); for (const k in tags) { const r = tags[k].el.getBoundingClientRect(); anchors[k] = [r.left - m.left, r.top - m.top, r.width, r.height]; } }
  const pick = {};                                    // keep pointing at the same atom until it turns away
  function label(pa, pf, po, g) {
    const all = pa.map((p, i) => [p, i]);
    const groups = { la: all.filter(([, i]) => er[i] < .5), er: all.filter(([, i]) => er[i] > .5), fe: pf.map((p, i) => [p, i]), o: po.map((p, i) => [p, i]), second: g > .6 ? clump.map((c, i) => [c.p, i]) : [] };
    const size = { la: .74, er: .62, fe: .46, o: .24, second: .7 }, zoomed = P[5] * H / 2;
    for (const k in tags) {
      const { el, line, dot } = tags[k], A0 = anchors[k]; if (!A0) continue; let best = null, score = 1e9;
      const cx = Math.max(A0[0], Math.min(A0[0] + A0[2], W / 2)), cy = A0[1] + A0[3] / 2;
      for (const [p, i] of groups[k]) { const s = screen(p), d = Math.hypot(s[0] - cx, s[1] - cy) / inner * 22 - s[2] * .8 - (pick[k] === i ? 1.6 : 0); if (d < score) { score = d; best = [s, i]; } }
      const on = best && !(k === 'o' && inner < 560 && g > .6) ? 1 : 0; el.style.opacity = line.style.opacity = dot.style.opacity = on; if (!on) continue;
      pick[k] = best[1]; const [x, y, z] = best[0], r = size[k] * zoomed / (eye - z) + 3;
      const top = cy < y, sx = Math.max(A0[0] + 8, Math.min(A0[0] + A0[2] - 8, x)), sy = top ? A0[1] + A0[3] : A0[1], L = Math.hypot(x - sx, y - sy) || 1;
      line.setAttribute('x1', sx); line.setAttribute('y1', sy); line.setAttribute('x2', x - (x - sx) / L * r); line.setAttribute('y2', y - (y - sy) / L * r);
      dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', Math.max(3, r));
    }
  }

  // ---------- controls ----------
  function set(level, instant) {
    if (level === to && mix >= 1) return;
    from = mix < .5 ? from : to; to = level; mix = instant ? 1 : 0; dirty = true;
    if (!instant && moving) { const i = order[Math.max(0, LEVELS[level] - 1)]; pulse = 0; pulseAt = A[i].at[level].slice(); }
    if (instant) { A.forEach((_, i) => { er[i] = rank[i] < LEVELS[to] ? 1 : 0; }); clumpAmt = to === 3 ? 1 : 0; }
  }
  function advance(dt) {
    time += dt; mix = Math.min(1, mix + dt / .95); pulse += dt; clumpAmt += ((to === 3 ? 1 : 0) - clumpAmt) * Math.min(1, dt * 3.2);
    A.forEach((_, i) => { const goal = rank[i] < LEVELS[to] ? 1 : 0; if (goal !== er[i]) { const wait = rank[i] % 4 * .07; if (mix > wait) { if (Math.abs(goal - er[i]) > .98) flash[i] = 1; er[i] += (goal - er[i]) * Math.min(1, dt * 7); if (Math.abs(goal - er[i]) < .01) er[i] = goal; } } flash[i] *= Math.exp(-dt * 2.4); });
    if (!drag) { spin += vs; tilt += vt; vs *= .94; vt *= .94; } tilt = Math.max(-.9, Math.min(1.1, tilt));
  }
  let last = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!api.manual && visible && !document.hidden && (moving || mix < 1 || drag || Math.abs(vs) + Math.abs(vt) > 1e-4 || dirty)) { advance(dt); draw(); dirty = false; }
    requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY, 0]; canvas.setPointerCapture(e.pointerId); canvas.classList.add('held'); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; vs = dx * .0075; vt = e.pointerType === 'touch' ? 0 : dy * .006; spin += vs; tilt += vt; drag = [e.clientX, e.clientY, drag[2] + Math.abs(dx) + Math.abs(dy)]; dirty = true; });
  const drop = () => { if (drag && drag[2] < 4 && moving) { pulse = 0; pulseAt = [0, 0, 0]; } drag = null; canvas.classList.remove('held'); };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-.18, 0], ArrowRight: [.18, 0], ArrowUp: [0, -.14], ArrowDown: [0, .14] }[e.key]; if (k) { spin += k[0]; tilt += k[1]; dirty = true; e.preventDefault(); } });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; }, { rootMargin: '80px' }).observe(canvas);

  function program(vs, fs) {
    const id = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(id, s); }
    gl.linkProgram(id); if (!gl.getProgramParameter(id, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(id));
    const c = {}; return { id, u: (n) => n in c ? c[n] : (c[n] = gl.getUniformLocation(id, n)) };
  }
  resize(); requestAnimationFrame(frame);
  return Object.assign(api, { ok: true, set, recolour: () => { paint(); dirty = true; }, count: { Fe: Fe.length, O: O.length, A: A.length, perOcta: octa.map(o => o.length) }, setMotion: (on) => { moving = on; dirty = true; }, step: (s) => { resize(); for (let t = 0; t < s; t += 1 / 60) advance(1 / 60); draw(); } });
})();
