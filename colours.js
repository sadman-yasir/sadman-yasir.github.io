/* colours.js: reads the six site colours from style.css, so the background crystal
   and the 3D model always match the page. Change colours in style.css, not here. */
window.Colours = (() => {
  const css = getComputedStyle(document.documentElement);
  const read = (name) => { const h = css.getPropertyValue('--' + name).trim().slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  const c = { white: [1, 1, 1], black: [0, 0, 0], mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t) };
  c.refresh = () => { for (const n of ['field', 'deep', 'light', 'ink', 'accent', 'quiet']) c[n] = read(n); };
  c.refresh();
  return c;
})();
