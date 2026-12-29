# Pitch deck source

The deck is authored here as HTML and rendered to **two** PDFs the site serves:

| File | Theme | Served at |
| --- | --- | --- |
| `public/documents/sivoro-pitch-deck.pdf` | dark | `/documents/sivoro-pitch-deck.pdf` |
| `public/documents/sivoro-pitch-deck-light.pdf` | light | `/documents/sivoro-pitch-deck-light.pdf` |

Never edit the PDFs directly. Change `index.html` / `deck.css`, re-render **both**, and commit all of it together.
The Investors page offers whichever matches the visitor's theme as the main download, and the other as a smaller link.

- `index.html` — 14 slides, 1440×810 (16:9). Includes a light/dark toggle for the browser viewer; it never prints into a PDF.
- `deck.css` — slide styles. Theme tokens live in `:root` (dark) and `html[data-theme="light"]`.
- `render.mjs` — Playwright renderer for one theme at a time.

## Re-rendering

Requires `playwright` (`npm i -D playwright && npx playwright install chromium`) and, for the contrast audit, `axe-core` (`npm i -D axe-core`).

    node deck-src/render.mjs deck-src public/documents/sivoro-pitch-deck.pdf dark
    node deck-src/render.mjs deck-src public/documents/sivoro-pitch-deck-light.pdf light

Add a fourth argument (a folder) to also write per-slide PNGs for review. The renderer exits non-zero, and you must not commit, if it reports:

- a slide that **overflows**, or content running into the footer margin (collides with the slide number and wordmark; content past a slide edge is silently cropped in the PDF);
- a **contrast** failure (WCAG AA text contrast is audited on every slide, in both themes).

## Rules that keep both themes passing

- Never dim text with `opacity`. Use a colour token (`--micro`, `--footer-ink`, `--text-soft`).
- Text colours come from tokens (`--white`, `--slate`, `--cyan`, `--amber`, `--blue`), which are re-pointed in light mode. A hard-coded hex in an inline `style` or an SVG attribute needs a matching override at the bottom of `deck.css`, or it will keep its dark-mode colour in the light deck.
- Bright cyan/amber are for fills and diagram marks; light mode darkens them (`--cyan-mark`, `--amber-mark`) so they clear 3:1 on white.

## Figures that must stay in step with the site

The deck repeats figures the site also states. If one changes, change both:

**Do not reintroduce** the superseded screen figures (10,440 pairs, 145-gene pool, 16 chip-eligible strains,
COS/CPS/RBS, RBS ≥ 0.868, ~87% reagent uptake blocked, ~18–19% WT xylose growth) or any *Aspergillus*
cross-species claim. See the correction block in `../../sivoro-site-rewrite.md`. The lead chassis design and
its growth figures stay out of public copy until the manuscript clears peer review.
241,860 gene pairs screened exhaustively · 43,729 distinct blocked-reaction sets · design space complete to three genes · per-domain pLDDT 91/88 with ipTM 0.18 · US provisional 64/087,071 filed June 10, 2026 · seed $1.5M at $6M pre, Q1 2027 · Series A $5M, Q4 2027.

Gates G1/G2 precede all chassis and chip work. Margins and market sizing are modeled, pre-validation, and are labelled as such.
