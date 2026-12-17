# Tony Rodríguez, compulsive builder

![A detective cat in a forest at night, next to the name Tony Rodríguez](public/share.jpg)

My portfolio: what I build, where I come from and how to contact me. It is in English and Spanish.

## What is inside

- A 3D cat that looks at your pointer and walks through my ten years of work as you scroll.
- Six drawing styles: base color, cartoon, Spider-Verse, anime, campfire and 3D.
- A character select with models made in Puppeter, my own animation studio.
- My GitHub activity, live, with a saved copy in case the request fails.
- My CV as a PDF, in [English](public/Antonio-Rodriguez-CV-EN.pdf) and [Spanish](public/Antonio-Rodriguez-CV-ES.pdf).

| Character select | The path |
|---|---|
| ![Character select with Bloki, the first model](docs/characters.jpg) | ![The cat walks next to the work timeline](docs/path.jpg) |

## Made with

Vite, JavaScript and Three.js, with no framework. One WebGL renderer draws every character, and a shader turns the 3D into a drawing.

## Run it

```bash
npm install
npm run dev
```

`npm run build` creates the site in `dist`. On Vercel it works with no extra settings. On another host, add your domain so the share image works:

```bash
SITE_URL=https://my-domain.com npm run build
```

To change the CV, edit `cv/cv.cjs` and run `node cv/cv.cjs`. Then open the two HTML files in Chrome and save them as PDF in `public/`.

## Credits

Pixel art in the footer by @brunopixels. Font: Familjen Grotesk.

## Contact

[LinkedIn](https://www.linkedin.com/in/antoniora-me/) · [YouTube](https://www.youtube.com/@expediente-gato)
