# Sadman Yasir: personal website

Plain HTML, CSS and JavaScript. There is no build step: edit a file, commit it, and GitHub Pages updates the site in a minute or two.

## What each file does

| File | What it holds |
|---|---|
| `index.html` | All the text: introduction, paper, about, projects, education, contact |
| `style.css` | Colours, type and layout. Change the first six colours at the top and the whole site follows |
| `colours.js` | Passes those six colours to the background and the 3D model |
| `main.js` | The paper's numbers, the erbium slider, figure captions, copy buttons, menu |
| `techniques.js` | The lab skills list and its drawings |
| `lattice.js` | The background crystal and the wave that follows the cursor |
| `crystal.js` | The 3D crystal, built from Table 5 of the paper |

## Common changes

- **Change text:** open `index.html`, click the pencil icon, edit, then commit.
- **Change your photo:** upload a new picture named `portrait.webp`, about 800 pixels wide.
- **Add a project:** in `index.html`, copy one `<article class="proj ...">` block and change its words, picture and link.
- **Change a logo:** the files are `logo-buet.webp`, `logo-bnmpc.webp` and `logo-gph.webp`, each 300 x 300 pixels on white.
- **Add a lab skill:** in `techniques.js`, copy one entry and change its name and sentence.
- **Change the web address:** if your GitHub username or domain changes, replace `sadman-yasir.github.io` in `index.html`.

Browsers keep `.css` and `.js` files for about ten minutes. To give everyone a change at once, raise the `?v=4` numbers in `index.html`.

## Credits

Paper figures are from T. Saha, A. Roy, S. Yasir, S. B. Anik, Md. F. Islam, A. N. Ahmed and T. Fakhrul, *RSC Adv.*, 2026, **16**, 44939–44956, [doi.org/10.1039/d6ra04225b](https://doi.org/10.1039/d6ra04225b), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They were resized for the web.

The BUET, BNMPC and GPH Ispat logos belong to those organisations and are shown only to identify them.

Typefaces: Anybody and Hanken Grotesk, both under the SIL Open Font License.
