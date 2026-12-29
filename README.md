# Sivoro Microfluidics: website

Source for [sivoro.bio](https://sivoro.bio), the site of Sivoro Microfluidics: a self-assembling microfluidic platform built from engineered *Neurospora crassa*, with septal-pore valves switched by light.

Built with [Astro](https://astro.build) and deployed on Cloudflare Pages. The pitch deck is generated from `deck-src/` (HTML → PDF) so the site and the deck share one set of figures.

## Develop

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

## Layout

| Path | Contents |
|---|---|
| `src/pages/` | Site pages (technology, science, services, team, investors, legal) |
| `src/components/`, `src/layouts/` | Shared UI |
| `deck-src/` | Pitch-deck source and renderer; see its README for figures that must match the site |
| `public/` | Static assets, the published deck PDFs, `llms.txt`, headers and redirects |
