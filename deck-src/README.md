# Pitch deck source

The deck is authored here as HTML and rendered to the PDF the site serves at
`/documents/sivoro-pitch-deck.pdf`. Editing the PDF directly is not supported —
change `index.html`, re-render, and commit both.

- `index.html` — 14 slides, 1440×810 (16:9). Uses the same design tokens as the site.
- `deck.css` — slide styles.
- `render.mjs` — Playwright renderer: checks every slide for overflow, writes
  per-slide PNGs, then prints the PDF.

## Re-rendering

Requires `playwright` (`npm i -D playwright && npx playwright install chromium`):

    node deck-src/render.mjs deck-src public/documents/sivoro-pitch-deck.pdf <screenshot-dir>

The renderer prints `LAYOUT OK` when no slide overflows its box. Fix any slide it
names before committing, because content past the slide edge is silently cropped
in the PDF.

## Figures that must stay in step with the site

The deck repeats figures the site also states. If one changes, change both:
10,440 KO pairs from a 145-gene pool · ~87% reagent uptake blocked · ~18–19% WT
xylose growth · per-domain pLDDT 91/88 with ipTM 0.18 · US provisional
64/087,071 filed June 10, 2026 · seed $1.5M at $6M pre, Q1 2027 · Series A $5M,
Q4 2027.

Gates G1/G2 precede all chassis and chip work. Margins and market sizing are
modeled, pre-validation, and are labelled as such.
