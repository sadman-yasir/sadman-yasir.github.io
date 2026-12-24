/* techniques.js: the lab skills list. Each entry has a name, one plain sentence and a small line drawing
   of what the method shows. To add one, copy an entry and change its words; draw() returns SVG shapes
   on a 400 x 240 canvas. */
const TECHNIQUES = (() => {
  const W = 'var(--white)', S = 'var(--quiet)', E = 'var(--accent)';
  // drawing helpers: "ink" lines are the ones that draw themselves
  const f = (n) => n.toFixed(1);
  const curve = (pts, c = W, w = 2.6) => path('M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L'), c, w);
  const path = (d, c = W, w = 2.6, fill = 'none') => `<path class="ink" pathLength="1" d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const dash = (d, c = S) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="4 5"/>`;
  const dot = (x, y, r = 4, c = W) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"/>`;
  const ring = (x, y, r, c = S, w = 1.6) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const box = (x, y, w, h, c) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}"/>`;
  const say = (x, y, t, a = 'middle', c = 'var(--pale)') => `<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" font-size="14.5" font-weight="550">${t}</text>`;
  const axes = (x, y) => `<path d="M40 16V204H388" fill="none" stroke="${S}" stroke-width="1.6"/>` + say(214, 228, x) + `<text transform="translate(24 110) rotate(-90)" text-anchor="middle" fill="var(--pale)" font-size="14.5" font-weight="550">${y}</text>`;
  const plot = (fn, x0 = 40, x1 = 388, c, w) => { const p = []; for (let x = x0; x <= x1; x += 1.5) p.push([x, fn(x)]); return curve(p, c, w); };
  const bump = (x, m, s, h) => h * Math.exp(-((x - m) ** 2) / (2 * s * s)), sharp = (x, m, s, h) => h / (1 + ((x - m) / s) ** 2);
  const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // irregular grains: each cell is the area closest to its own centre point
  function grains(x0, y0, w, h, n, m, seed) {
    const r = random(seed), pts = []; for (let j = -1; j <= m; j++) for (let i = -1; i <= n; i++) pts.push([x0 + (i + .5 + (j % 2 ? .25 : -.25) + (r() - .5) * .75) * w / n, y0 + (j + .5 + (r() - .5) * .7) * h / m]);
    return pts.map(([px, py]) => {
      let poly = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]];
      for (const [qx, qy] of pts) { if (qx === px && qy === py) continue; const mx = (px + qx) / 2, my = (py + qy) / 2, dx = qx - px, dy = qy - py, side = (p) => (p[0] - mx) * dx + (p[1] - my) * dy, out = [];
        poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b); if (sa <= 0) out.push(a); if (sa * sb < 0) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); poly = out; if (!poly.length) break; }
      return poly; }).filter(p => p.length > 2);
  }
  const drawGrains = (list, c = W, w = 1.8, tint = 0) => list.map((p, i) => path('M' + p.map(q => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z', c, w, tint && i % 3 === 0 ? 'var(--wash)' : 'none')).join('');

  // LaFeO3 pattern with copper X-rays: peak angle, height, plane
  const PEAKS = [[22.6, 24], [32.2, 100, '(121)'], [39.7, 22], [46.2, 46], [52, 9], [57.4, 40], [67.3, 24], [76.6, 13]];
  const xrd = (x) => { const a = 15 + (x - 40) / 348 * 70; return PEAKS.reduce((s, p) => s + sharp(a, p[0], .42, p[1]), 0); };

  return [
    { group: 'Synthesis and processing', items: [
      { name: 'Sol-gel auto-combustion synthesis', say: 'Metal salts are dissolved, thickened into a gel, then heated until they turn into a fine oxide powder.', draw() {
        const r = random(5), beaker = (x) => path(`M${x} 62V172Q${x} 184 ${x + 12} 184H${x + 76}Q${x + 88} 184 ${x + 88} 172V62`, S, 2.2); let o = beaker(28) + beaker(156);
        for (let i = 0; i < 26; i++) o += dot(38 + r() * 68, 104 + r() * 70, 2.6, i % 5 ? W : E);
        const n = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) n.push([166 + i * 17 + r() * 8, 106 + j * 21 + r() * 8]);
        n.forEach((p, i) => { [1, 5, 6].forEach(k => { const q = n[i + k]; if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 30 && r() > .22) o += path(`M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`, W, 1.5); }); o += dot(p[0], p[1], 2.8, i % 5 ? W : E); });
        for (let j = 0; j < 7; j++) for (let i = 0; i < 13 - j * 2; i++) o += dot(290 + j * 7.2 + i * 7.2, 180 - j * 8.4, 3.7, (i * 3 + j * 7) % 5 ? W : E);
        return o + say(72, 214, 'solution') + say(200, 214, 'gel') + say(333, 214, 'powder') + path('M124 124H146M139 117L146 124L139 131', S, 2) + path('M254 124H276M269 117L276 124L269 131', S, 2); } },
      { name: 'Nanoparticle synthesis and powder processing', say: 'Drying, grinding and heating decide the final size of the particles, which a size chart like this checks.', draw() {
        const h = [18, 44, 96, 148, 128, 82, 40, 16]; return axes('particle size', 'count') + h.map((v, i) => box(66 + i * 38, 204 - v, 33, v, 'var(--wash)')).join('') + plot(x => 204 - bump(x, 214, 62, 156), 48, 386, E, 3); } },
      { name: 'Electrode preparation and coating by dip-coating', say: 'A graphite rod is dipped in a slurry of the powder and dried, leaving a thin layer that can be tested.', draw() {
        return path('M186 14V150M214 14V150', S, 2.2) + path('M182 104V160Q182 172 200 172Q218 172 218 160V104', E, 7) + path('M96 138V188Q96 204 112 204H288Q304 204 304 188V138', W, 2.6) + path('M97 154H178M222 154H303', S, 2) + path('M262 96V30M254 40L262 30L270 40M254 86L262 96L270 86', W, 2.2) + say(170, 40, 'graphite rod', 'end') + say(170, 122, 'coating', 'end', 'var(--accent-soft)') + say(200, 228, 'slurry'); } },
      { name: 'Corrosion-resistant coating development', say: 'A barrier layer that keeps air, water, acid or alkali away from the metal underneath.', draw() {
        let o = box(40, 158, 320, 52, 'var(--wash)') + box(40, 138, 320, 20, E); for (let i = 0; i < 7; i++) { const x = 66 + i * 45; o += path(`M${x} 44L${x + 14} 126L${x + 32} 58`, W, 2) + dot(x, 44, 6, i % 2 ? S : W); }
        return o + say(200, 190, 'metal') + say(200, 26, 'air, water, acid, alkali'); } },
      { name: 'Metallographic sample preparation, grinding, polishing, and etching', short: 'Metallographic sample preparation', say: 'Grind, polish, then etch. The scratches go, and the grains of the metal appear.', draw() {
        const r = random(9); let o = ''; [[24, 13, 3], [148, 26, 1.1]].forEach(([x, n, w]) => { o += path(`M${x} 50H${x + 104}V170H${x}Z`, S, 1.8); for (let i = 0; i < n; i++) { const y = 56 + r() * 108; o += path(`M${x + 3} ${f(y)}L${x + 101} ${f(Math.max(53, Math.min(167, y + (r() - .5) * 14)))}`, W, w); } });
        return o + path('M272 50H376V170H272Z', S, 1.8) + drawGrains(grains(272, 50, 104, 120, 4, 4, 21), E, 1.9) + say(76, 200, 'grind') + say(200, 200, 'polish') + say(324, 200, 'etch'); } },
    ] },
    { group: 'Materials characterization', items: [
      { name: 'X-ray diffraction (XRD) and phase analysis', short: 'X-ray diffraction (XRD)', say: 'X-rays scatter off planes of atoms. Where the peaks fall shows which crystal you have.', draw: () => axes('angle', 'intensity') + plot(x => 198 - xrd(x) * 1.62, 41, 388) + say(134, 38, '(121)', 'start', 'var(--accent-soft)') + dot(125.4, 35, 4, E) },
      { name: 'Rietveld refinement and crystallite size analysis', short: 'Rietveld refinement', say: 'A full model of the crystal is fitted to the whole pattern, which gives the position of every atom.', draw() {
        const r = random(3); let o = axes('angle', 'intensity'); for (let x = 42; x < 388; x += 4) o += dot(x, 156 - xrd(x) * 1.22 + (r() - .5) * 5, 2.3, S); o += plot(x => 156 - xrd(x) * 1.22, 41, 388, W, 2);
        PEAKS.forEach(p => { const x = 40 + (p[0] - 15) / 70 * 348; o += path(`M${f(x)} 166V174`, E, 2.4); }); return o + plot(() => 189 + (r() - .5) * 5, 41, 388, E, 1.6) + say(386, 40, 'dots: measured, line: model', 'end'); } },
      { name: 'Scanning electron microscopy (SEM/FESEM)', short: 'Scanning electron microscopy', say: 'A fine beam of electrons sweeps the surface and shows particles far too small to see with light.', draw() {
        const r = random(17), b = []; let tries = 0; while (b.length < 46 && tries++ < 4000) { const R = 11 + r() * 13, x = 40 + r() * 320, y = 122 + r() * 84; if (b.every(q => Math.hypot(q[0] - x, q[1] - y) > (q[2] + R) * .78)) b.push([x, y, R]); } b.sort((p, q) => p[1] - q[1]);
        return b.map(([x, y, R]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R)}" fill="var(--panel)" stroke="var(--pale)" stroke-width="1.6"/><path d="M${f(x - R * .55)} ${f(y - R * .2)}A${f(R * .62)} ${f(R * .62)} 0 0 1 ${f(x + R * .1)} ${f(y - R * .62)}" fill="none" stroke="var(--white)" stroke-width="2.4" stroke-linecap="round"/>`).join('') + path('M200 6L188 104M200 6L212 104', E, 2.4) + path('M70 104H330', E, 1.6) + say(224, 40, 'electron beam', 'start'); } },
      { name: 'Energy-dispersive X-ray spectroscopy (EDS)', short: 'Energy-dispersive X-ray spectroscopy', say: 'Each element gives off X-rays of its own energy, so the peaks list what is in the sample.', draw() {
        const k = [[.525, 120, 'O'], [.83, 96, 'La'], [1.41, 34, 'Er'], [4.65, 78, 'La'], [5.04, 40], [6.4, 88, 'Fe'], [6.95, 26, 'Er']], X = (e) => 40 + e / 8 * 340;
        return axes('X-ray energy', 'count') + plot(x => 200 - k.reduce((s, p) => s + bump(x, X(p[0]), 4.4, p[1]), 0) - 9 * Math.exp(-(x - 60) / 160), 44, 388) + k.filter(p => p[2]).map(([e, h, t], i) => say(X(e) + (i === 1 ? 12 : i === 6 ? 7 : 0), 188 - h - (i === 0 ? 2 : 0), t, 'middle', t === 'Er' ? 'var(--accent-soft)' : W)).join(''); } },
      { name: 'Transmission electron microscopy (TEM)', short: 'Transmission electron microscopy', say: 'Electrons pass right through a thin sample. These rings are the fingerprint of its atomic planes.', draw() {
        const r = random(8); let o = `<circle cx="200" cy="120" r="9" fill="var(--white)"/>`; [30, 43, 52, 61, 74, 86, 104].forEach((R, i) => { o += ring(200, 120, R, i === 1 ? E : S, i === 1 ? 2.4 : 1.2); const n = 10 + i * 4; for (let k = 0; k < n; k++) { const t = r() * 6.283; o += dot(200 + Math.cos(t) * R, 120 + Math.sin(t) * R, 1.2 + r() * 2, i === 1 ? 'var(--accent-soft)' : W); } });
        return o + path('M200 120L82 168', 'var(--deep)', 13) + say(318, 74, '(121)', 'start', 'var(--accent-soft)') + `<path d="M242 111L312 72" stroke="${E}" stroke-width="1.6"/>`; } },
      { name: 'X-ray photoelectron spectroscopy (XPS)', short: 'X-ray photoelectron spectroscopy', say: 'X-rays knock electrons off the surface. Their energy shows how each atom is charged, such as Fe²⁺ or Fe³⁺.', draw() {
        const c = [[286, 13, 118], [270, 14, 70], [252, 16, 40], [142, 17, 66], [118, 18, 30]], base = (x) => 194 - 24 * (1 - (x - 40) / 348); return axes('binding energy', 'intensity') + c.map((p, i) => plot(x => base(x) - bump(x, ...p), Math.max(41, p[0] - 60), Math.min(388, p[0] + 60), i === 1 ? E : S, 1.8)).join('') + plot(x => base(x) - c.reduce((s, p) => s + bump(x, ...p), 0), 41, 388) + say(300, 36, 'iron', 'start'); } },
      { name: 'Optical microscopy and microstructural analysis', short: 'Optical microscopy', say: 'Polished, etched metal under light. Each cell is one crystal grain, and their size affects strength.', draw: () => `<clipPath id="lens"><circle cx="200" cy="120" r="106"/></clipPath><g clip-path="url(#lens)">${drawGrains(grains(90, 10, 220, 220, 7, 7, 33), W, 2, 1)}</g>` + ring(200, 120, 106, E, 3) },
    ] },
    { group: 'Electrochemical characterization', items: [
      { name: 'Cyclic voltammetry (CV)', say: 'Sweep the voltage up and down and record the current. A bigger loop means more charge stored.', draw() {
        const loop = (k, c, w) => { const p = []; for (let t = 0; t <= 1; t += .02) p.push([70 + t * 290, 124 - k * (-26 + 78 * (1 - Math.exp(-t * 7)) + 34 * t * t)]); for (let t = 1; t >= 0; t -= .02) p.push([70 + t * 290, 124 - k * (86 - 92 * (1 - Math.exp(-(1 - t) * 7)) - 20 * (1 - t))]); return path('M' + p.map(q => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z', c, w); };
        return axes('voltage', 'current') + loop(.42, S, 2) + loop(.7, S, 2) + loop(1, E, 3); } },
      { name: 'Galvanostatic charge-discharge (GCD)', say: 'Charge at a steady current, then discharge. A longer discharge means more energy came back out.', draw() {
        const g = (a, b, c, w) => { const p = []; for (let t = 0; t <= 1; t += .02) p.push([44 + t * a, 196 - 160 * (1 - (1 - t) ** 2.3)]); for (let t = 0; t <= 1; t += .02) p.push([44 + a + t * b, 46 + 150 * (.22 * t ** .4 + .78 * t ** 2.2)]); return curve(p, c, w); };
        return axes('time', 'voltage') + g(46, 40, S, 2) + g(88, 76, S, 2) + g(176, 156, E, 3); } },
      { name: 'Electrochemical impedance spectroscopy (EIS)', say: 'A tiny alternating signal at many frequencies separates the different resistances inside an electrode.', draw() {
        const p = []; for (let t = 0; t <= 1; t += .04) p.push([132 - 52 * Math.cos(t * 2.62), 200 - 52 * Math.sin(t * 2.62) * .92]); const s = p[p.length - 1]; for (let t = .06; t <= 1; t += .06) p.push([s[0] + t * 196, s[1] - t * 138]);
        return axes('real part', 'imaginary part') + curve(p, W, 2.4) + p.filter((_, i) => i % 2 === 0).map(q => dot(q[0], q[1], 4, E)).join('') + say(132, 132, 'charge transfer') + say(268, 74, 'ions diffusing', 'end'); } },
      { name: 'Specific capacitance, energy density, and power density analysis', short: 'Capacitance, energy and power', say: 'These numbers place an electrode on the map between ordinary capacitors and batteries.', draw() {
        const zone = (x, y, rx, ry, t, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(28 ${x} ${y})" fill="${c}"/>` + say(x, y + 5, t, 'middle', W); return axes('energy', 'power') + zone(96, 62, 46, 26, 'capacitor', 'var(--wash)') + zone(206, 112, 78, 38, 'supercapacitor', 'var(--accent-wash)') + zone(326, 166, 50, 26, 'battery', 'var(--wash)') + dot(178, 78, 5) + dot(196, 84, 5) + dot(216, 90, 5, E); } },
      { name: 'Nyquist plot and equivalent circuit interpretation', short: 'Equivalent circuits', say: 'The measurement is matched to an electrical circuit, so each part of the electrode gets a number.', draw() {
        const zig = (x, y) => `M${x} ${y}l6 -10l12 20l12 -20l12 20l12 -20l12 20l6 -10`; return path('M16 120H52' + zig(52, 120) + 'H160', W) + path('M160 120V70H232M246 70H352V120', S) + path('M232 52V88M246 52V88', E, 3.4) + path('M160 120V170H176' + zig(176, 170) + 'H278', W) + path('M278 170h10l8 -16l10 32l10 -32l8 16H352V120H388', W) + say(88, 98, 'solution') + say(239, 40, 'surface charge', 'middle', 'var(--accent-soft)') + say(212, 202, 'charge transfer') + say(318, 202, 'diffusion'); } },
    ] },
    { group: 'Mechanical and metallurgical testing', items: [
      { name: 'Tensile testing', say: 'Pull the sample until it breaks. The curve gives its stiffness, strength and stretch.', draw() {
        const p = []; for (let t = 0; t <= 1; t += .02) p.push([44 + t * 52, 200 - t * 108]); p.push([102, 98], [110, 96], [124, 97]); for (let t = .02; t <= 1; t += .02) p.push([124 + t * 226, 97 - 56 * Math.sin(Math.min(1, t * 1.02) * 2.12) ]); const e = p[p.length - 1], m = p.reduce((a, b) => b[1] < a[1] ? b : a); return axes('stretch', 'pull') + curve(p) + dot(m[0], m[1], 6, E) + say(m[0] - 14, m[1] - 8, 'strongest point', 'end', 'var(--accent-soft)') + path(`M${f(e[0] - 7)} ${f(e[1] - 7)}l14 14m0 -14l-14 14`, E, 3) + say(e[0] + 4, e[1] + 30, 'breaks', 'middle', 'var(--accent-soft)'); } },
      { name: 'Hardness testing', say: 'Press a hard tip into the surface under a set load. A shallower dent means a harder metal.', draw: () => box(40, 138, 320, 72, 'var(--wash)') + path('M40 138H158C168 138 172 132 178 134L200 166L222 134C228 132 232 138 242 138H360', W) + path('M150 20H250V74L200 158L150 74Z', E, 3) + path('M200 30V62M191 52L200 62L209 52', W, 2.4) + dash('M200 166H300M300 138V166') + say(308, 158, 'depth', 'start') },
      { name: 'Impact testing', say: 'A swinging hammer breaks a notched bar. The height it loses is the energy the bar soaked up.', draw() {
        const c = [200, 24], at = (a, R = 146) => [c[0] + Math.sin(a) * R, c[1] + Math.cos(a) * R], arm = (a, col, w) => { const [x, y] = at(a); return path(`M${c}L${f(x)} ${f(y)}`, col, w) + dot(x, y, 15, col); }; const arc = []; for (let t = -1.25; t <= .82; t += .03) arc.push(at(t)); return dash('M' + arc.map(p => f(p[0]) + ' ' + f(p[1])).join('L')) + arm(-1.25, W, 3) + arm(.82, E, 3) + box(186, 186, 28, 22, S) + path('M206 190L198 197L206 204', 'var(--deep)', 3) + dash(`M36 78H60M320 ${f(at(.82)[1])}H384`) + say(44, 112, 'start') + say(350, 158, 'end', 'middle', 'var(--accent-soft)'); } },
      { name: 'Bend and re-bend testing', say: 'Bend the bar around a pin, bend it back, then look for cracks on the outside.', draw: () => ring(200, 92, 32, S, 2.4) + path('M150 20V92A50 50 0 0 0 250 92V20', W, 15) + dash('M40 150H360') + path('M106 40C70 78 72 128 104 152M92 148L104 152L105 139', E, 2.8) + path('M294 40C330 78 328 128 296 152M308 148L296 152L295 139', E, 2.8) + say(200, 97, 'pin') + say(200, 196, 'check here for cracks', 'middle', 'var(--accent-soft)') + path('M200 178V158M193 165L200 157L207 165', E, 2.4) },
      { name: 'Welded joint characterization', say: 'Cut across the weld and compare the untouched metal, the heat-affected zone and the metal that melted.', draw: () => path('M22 116H142C158 62 242 62 258 116H378V178H22Z', W, 2.6) + path('M142 116C160 160 240 160 258 116', E, 3, 'var(--accent-wash)') + dash('M116 116C142 186 258 186 284 116', W) + say(200, 112, 'melted') + say(68, 154, 'base metal') + say(200, 208, 'heat-affected zone') + `<path d="M200 192V172" stroke="${S}" stroke-width="1.6"/>` },
      { name: 'Failure and microstructure–property analysis', short: 'Failure analysis', say: 'Follow the crack through the grains to work out why a part broke, and how to stop it happening again.', draw: () => drawGrains(grains(30, 20, 340, 196, 8, 5, 41), S, 1.6) + path('M30 104L66 98L92 122L128 112L150 134L188 118L214 130L244 104L282 112L306 92L338 100L370 82', E, 4.2) },
    ] },
  ];
})();
