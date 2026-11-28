A curated collection of Indian baby names with meanings, origins, and filters to help parents find the ideal name for their newborn.

## Project layout

| Path | What it is |
|---|---|
| `index.html` | The app (all tools: Explore, Match, AI generator, Domain check, Heritage, Blender, Shortlist). |
| `assets/js/names-data.js` | **The name dataset.** Edit names here. |
| `assets/js/naming-engine.js` | Rashi / Nakshatra / Akshara / Numerology / culture engine (no DOM). |
| `assets/js/seo-shared.js` | URL scheme, page titles and descriptions (shared by app and generator). |
| `assets/js/ads.js` | Ad configuration. Off by default. |
| `assets/css/seo.css` | Styles for the generated static pages. |
| `scripts/build-seo.mjs` | Generates the static SEO pages, sitemap and robots.txt. |
| `name/`, `baby-names/`, `sitemap.xml`, `robots.txt`, `assets/js/seo-pages.js` | **Generated.** Never edit by hand. |

## After changing names: rebuild the SEO pages

Requires Node 18+.

```
npm run build:seo
```

This regenerates one page per name (`/name/<slug>/`), the collection pages (`/baby-names/...`), `sitemap.xml`,
`robots.txt`, and the A–Z directory block in `index.html`. Commit and deploy the whole folder as a static site.
Collections with fewer than 3 names are skipped on purpose (thin pages hurt rankings).

To build for another domain (e.g. staging): `SITE_URL=https://staging.example.com node scripts/build-seo.mjs`.

## Turning ads on

Edit `assets/js/ads.js`: set `enabled: true`, add your AdSense `client` id, and paste an ad-unit id for each slot.
Slots reserve their height in CSS, so pages don't jump when ads load. On localhost (or with `?ads=preview`)
dashed placeholders show where ads will appear.
