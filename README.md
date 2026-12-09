# srabon-ui

The shared **Monsoon** look for every Studio Srabon site: studiosrabon.com, gallery., store., lab. and admin.

| Path | What |
|---|---|
| `styles/fonts.css` | Fraunces (display), JetBrains Mono (labels), Tiro Bangla (only for the few Bangla words left on the pages). Bundled, so it works offline |
| `styles/base.css` | Tokens, reset, type classes (`.display`, `.label`, `.hot`, `.idx` = index numbers), pills, word-reveal masks, reduced motion. **Numbers are always English digits** (chapter marks, steps, counters, 404), set in `.idx` (Fraunces italic) |
| `components/Header.astro` | Family header with a menu sheet (`current`, `links`, slot `actions`) |
| `components/Footer.astro` | Family footer (`current`, `email`, `socials`, `links`) |
| `components/Wordmark.astro` | The paper boat + Studio *Srabon* (English only; the boat rocks on hover) |
| `components/Boat.astro` | The paper boat alone: `cut` = small / boat / full. Paper = text colour, hull ends = `--boat-shade` |
| `brand/` | **Synced, don't edit here:** `whoami/brand/logo/make_logo.py` writes the marks, favicons and `boat-motion.js` (`BoatMotion.play(svg, "drop")` = the site loader, `"loop"` = the loading loop). Copy `favicon.svg`, `favicon.ico` and `apple-touch-icon.png` into each site's `public/` |
| `components/Grain.astro` | Film grain |
| `components/Rain.astro` + `js/rain.js` | Canvas rain; `window.srabonRain.set(0…1)` |
| `js/motion.js` | Lenis + GSAP ScrollTrigger, `revealWords`, `revealAll`, `magnetic` |

**Palette:**

| Name | Hex | Role |
|---|---|---|
| Monsoon night | `#0E1626` | Ground |
| Storm blue | `#1B2A44` | Ground 2 |
| Mist cream | `#EDE6D8` | Ink |
| Marigold | `#FF7A1F` | Accent, ≈5% of pixels |
| Rain-light | `#7FA6C9` | Meta labels |

**House ease:** `cubic-bezier(0.16, 1, 0.3, 1)`

**Installing:**
- **On the PC:** sites use `"srabon-ui": "file:../srabon-ui"`.
- **In GitHub Actions:** each site's workflow checks this repo out next to it, so the `file:` path still works.
