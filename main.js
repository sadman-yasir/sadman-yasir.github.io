/* main.js: the words, numbers and controls on the page.
   All results below are copied from the paper: Tables 4, 6, 7 and 8, and Fig. 3. */

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const html = document.documentElement;

/* ---------- 1. the erbium slider ---------- */
const MIXES = [
  { share: '0%', cap: 219.07, story: 'Pure LaFeO<sub>3</sub>, the starting point. Its particles are fairly large, about 74 nm across, which leaves less surface for charge to gather on.' },
  { share: '10%', cap: 258.08, story: 'Erbium ions are smaller than lanthanum ions, so the crystal tightens. Its particles shrink to about 53 nm and it holds more charge.' },
  { share: '20%', cap: 288.22, story: 'The best mix. Particles are at their smallest, about 46 nm, and extra defects in the crystal help ions move in and out.' },
  { share: '30%', cap: 156.43, story: 'Too much. The crystal cannot take in any more erbium, so a second compound, LaErO<sub>2</sub>, forms and gets in the way of the ions.' },
];
const dose = $('#dose'), chart = $('.chart'), ticks = $$('.ticks button');
chart.innerHTML = MIXES.map(m => { const n = Math.round(m.cap); return `<div class="col"><i class="part" style="--n:${n % 10}"></i><i class="full" style="--rows:${Math.floor(n / 10)}"></i></div>`; }).join('');
const cols = $$('.col', chart); let shown = 288, counting = 0;
function choose(i, instant) {
  dose.value = i; dose.setAttribute('aria-valuetext', parseInt(MIXES[i].share) + ' percent');
  $('#story').innerHTML = MIXES[i].story;
  [cols, ticks].forEach(list => list.forEach((el, k) => el.classList.toggle('on', k === i)));
  Crystal.set(i, instant || still);
  const from = shown, goal = Math.round(MIXES[i].cap), t0 = performance.now(), id = ++counting;
  if (instant || still) { shown = goal; $('#cap').textContent = goal; return; }
  (function count(now) { if (id !== counting) return; const t = Math.min(1, Math.max(0, now - t0) / 700); shown = Math.round(from + (goal - from) * (1 - (1 - t) ** 3)); $('#cap').textContent = shown; if (t < 1) requestAnimationFrame(count); })(t0);
}

/* ---------- 2. motion on or off ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let still = calm.matches;
function motion(on) {
  still = !on; Lattice.setMotion(on); Crystal.setMotion(on); html.classList.toggle('still', !on);
  $$('.motion').forEach(b => { b.textContent = on ? 'Pause motion' : 'Turn motion on'; b.setAttribute('aria-pressed', String(!on)); });
  if (!on) letters.forEach(l => { l.el.style.fontStretch = ''; });
}
$$('.motion').forEach(b => b.addEventListener('click', () => motion(still)));
calm.addEventListener('change', () => motion(!calm.matches));

/* ---------- 3. the name: letters stretch and squeeze as the wave passes under them ---------- */
const lines = $$('.name .line'); let letters = [], rest = 126;
function measureName() {
  rest = +getComputedStyle($('.name')).getPropertyValue('--rest') || 126;
  letters = lines.flatMap((line, n) => $$('b', line).map(el => { el.style.fontStretch = ''; const r = el.getBoundingClientRect(); return { el, n, x: r.left + r.width / 2, y: r.top + scrollY + r.height * .55, now: rest }; }));
}
Lattice.onframe = () => {
  if (still || scrollY > innerHeight) return;
  for (let n = 0; n < lines.length; n++) {
    const row = letters.filter(l => l.n === n), push = row.map(l => Lattice.sample(l.x, l.y - scrollY)), mean = push.reduce((a, b) => a + b, 0) / (row.length || 1);
    row.forEach((l, i) => { const goal = Math.max(rest * .66, Math.min(150, rest * (1 + (push[i] - mean) * .38))); if (Math.abs(goal - l.now) > .4) { l.now = goal; l.el.style.fontStretch = goal.toFixed(1) + '%'; } });
  }
};

/* ---------- 4. pure against 20% erbium ---------- */
const PAIRS = [
  ['Charge held, slow test (5 mV/s)', 219.07, 288.22, 'F/g', 0],
  ['Charge held, fast test (2 A/g)', 114.5, 201.4, 'F/g', 1],
  ['Energy held per kilogram (at 2 A/g)', 3.98, 6.99, 'Wh/kg', 2],
  ['Resistance to charge crossing the surface', 23.99, 6.71, 'Ω cm²', 2],
  ['Average particle size', 74, 46, 'nm', 0],
];
$('.pairs').innerHTML = PAIRS.map(([name, a, b, unit, dp]) => {
  const top = Math.max(a, b), change = Math.round((b - a) / a * 100);
  return `<div class="pair"><h4>${name}</h4><div class="bars"><span><i style="--w:${a / top}"></i>Pure ${a.toFixed(dp)}</span><span class="er"><i style="--w:${b / top}"></i>${b.toFixed(dp)} ${unit}</span></div><p class="chg">${Math.abs(change)}%<small>${change > 0 ? 'more' : dp ? 'lower' : 'smaller'}</small></p></div>`;
}).join('');

/* ---------- 5. how the particles are made (Section 2 of the paper) ---------- */
$('.steps').innerHTML = [
  ['Dissolve', 85, '80–85', '30 minutes. Metal nitrates and citric acid are stirred in water.'],
  ['Gel', 85, '80–85', '4 hours. Ethylene glycol turns the mix into a dark brown gel.'],
  ['Dry', 120, '120', '24 hours. The dried gel is then ground to a powder by hand.'],
  ['Anneal', 500, '500', '5 hours. The powder becomes crystalline nanoparticles.'],
  ['Coat', 55, '55', 'A few hours. The particles are dip-coated on graphite rods and dried, ready to test.'],
].map(([name, t, label, text]) => `<li><div class="rise" style="--t:${t}"><b>${label}<small>°C</small></b></div><p><strong>${name}</strong>${text}</p></li>`).join('');

/* ---------- 6. figures ---------- */
const FIGS = [
  ['fig-sem.webp', 'The four powders under an electron microscope. Each white bar is 100 nanometres, roughly a thousandth of a hair’s width.', 'Fig. 3. FE-SEM micrographs of pristine and Er-doped LaFeO₃, with particle size distributions.'],
  ['fig-tem.webp', 'Closer still. Rows of atoms are visible, and the rings are the pattern electrons make as they pass through the crystal.', 'Fig. 4. HRTEM images with lattice fringes, and SAED patterns, for pure (a, b) and 20% erbium (c, d) samples.'],
  ['fig-structure.webp', 'The crystal in the 3D model above, and the paths oxygen can take along its edges.', 'Fig. 9. (a) Perovskite structure of LaFeO₃. (b) FeO₆ octahedron and the oxygen diffusion pathways.'],
  ['fig-storage.webp', 'Where the charge goes. Ions gather on the surface (a, b) and also slip inside the crystal (c).', 'Fig. 8. Charge storage mechanisms: adsorption (a, b) and anion intercalation (c).'],
  ['fig-ragone.webp', 'All four electrodes land in the supercapacitor zone, between ordinary capacitors and batteries.', 'Fig. 12. Energy and power densities of the electrodes in a Ragone plot, and comparison with reported work.'],
  ['fig-cycles.webp', 'After 2,000 charge cycles the best electrode held 171% of its starting value. The paper advises caution above 100%, since part of the rise may come from the electrode settling in.', 'Fig. 13. Cyclic stability of the 20% erbium electrode over 2,000 cycles.'],
];
$('.strip').innerHTML = FIGS.map(([src, text, alt], i) => `<div class="fig"><button type="button" data-fig="${i}" aria-label="Enlarge ${alt.split('.').slice(0, 2).join('.')}"><img src="${src}" alt="${alt}" loading="lazy"></button><p>${text}</p></div>`).join('');
const zoom = $('.zoom');
$('.strip').addEventListener('click', (e) => { const b = e.target.closest('[data-fig]'); if (!b) return; const [src, , alt] = FIGS[b.dataset.fig]; $('img', zoom).src = src; $('img', zoom).alt = alt; $('p', zoom).textContent = alt + ' Saha et al., RSC Adv., 2026, 16, 44939, CC BY 4.0.'; zoom.showModal(); });
zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });

/* ---------- 7. rice husk project: the five steps, drawn ---------- */
$('.flow').innerHTML = (() => {
  const I = 'var(--ink)', B = 'var(--field)', P = 'var(--accent)', st = (c = I, w = 2.6, f = 'none') => `fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const cup = `<path d="M26 34V98Q26 106 34 106H86Q94 106 94 98V34" ${st()}/>`, bits = (n, x, y, w, h, c) => Array.from({ length: n }, (_, i) => `<circle cx="${(x + (i * .618 % 1) * w).toFixed(1)}" cy="${(y + (i + .5) / n * h).toFixed(1)}" r="2.6" fill="${c}"/>`).join('');
  let heap = ''; [6, 5, 4, 2, 1].forEach((n, j) => { for (let i = 0; i < n; i++) heap += `<ellipse cx="${60 + (i - (n - 1) / 2) * 16}" cy="${100 - j * 13}" rx="8.6" ry="4.6" transform="rotate(${(i * 47 + j * 31) % 60 - 30} ${60 + (i - (n - 1) / 2) * 16} ${100 - j * 13})" ${st(I, 2.2, 'var(--light)')}/>`; });
  return [
    ['Rice husk ash', heap],
    ['Leached with alkali', cup + `<path d="M27 54H93V98Q93 105 86 105H34Q27 105 27 98Z" fill="${B}" opacity=".16"/>` + bits(15, 34, 60, 52, 38, I)],
    ['Filtered and neutralized', `<path d="M22 14H98L68 52V72H52V52Z" ${st(I, 2.6, 'var(--light)')}/><path d="M36 14L60 44L84 14" ${st(B)}/><path d="M60 78V84M60 90V94" ${st(B, 3)}/><path d="M36 98H84M42 106H78" ${st(B)}/>`],
    ['Silica settles out', cup + `<path d="M27 84Q44 78 60 84T93 84V98Q93 105 86 105H34Q27 105 27 98Z" fill="${P}"/>` + bits(8, 36, 50, 48, 22, P)],
    ['Mixed with binder, coated on metal', `<path d="M24 22H50V104H24Z" ${st(I, 2.6, 'var(--quiet)')}/><path d="M70 22H96V104H70Z" ${st(I, 2.6, '#fff')}/><path d="M17 16H31V110H17ZM63 16H77V110H63Z" fill="${P}"/>`],
  ].map(([t, d]) => `<li><svg viewBox="0 0 120 120" aria-hidden="true">${d}</svg>${t}</li>`).join('');
})();

/* ---------- 8. lab skills ---------- */
const lists = $('.lists'), viewer = $('.viewer');
lists.innerHTML = TECHNIQUES.map((g, i) => `<div><h3>${g.group}</h3><ul>${g.items.map((t, k) => `<li><button type="button" data-t="${i}.${k}" aria-pressed="false">${t.name}</button></li>`).join('')}</ul></div>`).join('');
function show(id) {
  const [i, k] = id.split('.'), t = TECHNIQUES[i].items[k];
  $$('button', lists).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === id)));
  $('svg', viewer).innerHTML = t.draw(); $('h3', viewer).textContent = t.short || t.name; $('.say', viewer).textContent = t.say;
  if (!still) $$('.ink', viewer).forEach((p, n) => p.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 900, delay: n * 70, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' }));
}
lists.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) show(b.dataset.t); });
lists.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-t]'); if (b && e.pointerType === 'mouse' && b.getAttribute('aria-pressed') !== 'true') show(b.dataset.t); });
show('1.0');

/* ---------- 9. copy buttons ---------- */
const COPY = {
  cite: ['Citation copied', 'T. Saha, A. Roy, S. Yasir, S. B. Anik, Md. F. Islam, A. N. Ahmed and T. Fakhrul, Erbium-substituted LaFeO3 perovskite nanoparticles for pseudocapacitive energy storage applications, RSC Adv., 2026, 16, 44939–44956, https://doi.org/10.1039/d6ra04225b'],
  bib: ['BibTeX copied', `@article{saha2026erbium,
  author  = {Saha, Tomal and Roy, Ananya and Yasir, Sadman and Anik, Shahid Bin and Islam, Md. Fakhrul and Ahmed, Aninda Nafis and Fakhrul, Takian},
  title   = {Erbium-substituted {LaFeO3} perovskite nanoparticles for pseudocapacitive energy storage applications},
  journal = {RSC Advances},
  year    = {2026},
  volume  = {16},
  pages   = {44939--44956},
  doi     = {10.1039/d6ra04225b}
}`],
  mail: ['Email address copied', 'sadmanyasiredu@gmail.com'],
};
const toast = $('.toast'); let toastTimer;
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return; const [done, text] = COPY[b.dataset.copy]; let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
  toast.textContent = ok ? done : 'Copying is blocked in this browser'; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
});

/* ---------- 10. top bar ---------- */
const bar = $('.bar'), menu = $('.menu'), sections = $$('[data-tone]'), links = $$('.bar nav a');
function toggleMenu(open) { bar.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open)); menu.textContent = open ? 'Close' : 'Menu'; html.style.overflow = open ? 'hidden' : ''; }
menu.addEventListener('click', () => toggleMenu(!bar.classList.contains('open')));
links.forEach(a => a.addEventListener('click', () => toggleMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { toggleMenu(false); menu.focus(); } });
function onScroll() {
  html.classList.toggle('scrolled', scrollY > innerHeight * .45);
  const here = sections.filter(s => s.getBoundingClientRect().top <= 40).pop() || sections[0]; bar.dataset.on = here.dataset.tone;
  const end = scrollY + innerHeight > html.scrollHeight - 12;                     // the last section is short, so count the page bottom as reaching it
  const now = end ? sections.at(-1) : sections.filter(s => s.getBoundingClientRect().top <= innerHeight * .4).pop(); links.forEach(a => { const on = now && a.hash === '#' + now.id; a.classList.toggle('here', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
}
addEventListener('scroll', onScroll, { passive: true });

/* ---------- start ---------- */
dose.addEventListener('input', () => { touched = true; choose(+dose.value); });
ticks.forEach((b, i) => b.addEventListener('click', () => { touched = true; choose(i); }));
cols.forEach((c, i) => c.addEventListener('click', () => { touched = true; choose(i); }));
let touched = false;
choose(2, true); motion(!still); onScroll();
if (!Crystal.ok) $('.view').remove();
document.fonts.ready.then(() => { measureName(); Lattice.refresh && Lattice.refresh(); if (!still) setTimeout(() => Lattice.pulse(innerWidth * .08, innerHeight * .34, 34), 500); });
addEventListener('resize', () => { measureName(); onScroll(); });

// the first time the crystal comes into view, play the experiment once: 0%, 10%, 20%
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return; io.disconnect(); if (still || touched) return;
  choose(0, true); [1, 2].forEach(i => setTimeout(() => { if (!touched) choose(i); }, i * 1500));
}, { threshold: .55 }).observe($('.panel'));
