A curated collection of Indian baby names with meanings, origins, and filters to help parents find the ideal name for their newborn.
Live at https://www.namesforindianbaby.com (Aarambh Names).

## Project layout

| Path | What it is |
|---|---|
| `data/names.json` | **The name list. Edit names here** (or import a spreadsheet, see below). |
| `index.html` | The app page (markup). |
| `assets/js/app/*.js` | The app code, split by feature: `core`, `explore`, `url-state`, `tools`, `shortlist`, `name-modal`. Loaded in that order; they share one global scope. |
| `assets/js/naming-engine.js` | Rashi / Nakshatra / Akshara / Numerology / culture engine (no DOM). |
| `assets/js/seo-shared.js` | URL scheme, page titles and descriptions (shared by app and generator). |
| `assets/js/ads.js` | Ad configuration. Off by default. |
| `assets/css/app.css` | Compiled Tailwind CSS v3.4.17 for the app (from `tailwind.config.js`). |
| `assets/css/seo.css`, `assets/css/babies.css` | Styles for the generated pages and the crawling-babies background. |
| `scripts/` | Build, import, preview and test scripts (see below). |
| `assets/js/names-data.js`, `name/`, `baby-names/`, `sitemap.xml`, `robots.txt`, `assets/js/seo-pages.js` | **Generated.** Never edit by hand. |

## Everyday commands (Node 18+)

| Command | What it does |
|---|---|
| `npm run build` | Checks `data/names.json`, then regenerates `names-data.js`, every name and list page, the sitemap and the version tags. |
| `npm run import:names -- new.csv` | Adds names from a spreadsheet saved as CSV (`--dry` to only check). Columns: `name, gender, origin, meaning` (required), `pronunciation, theme, similar, symbol, religions, regions, rashi, nakshatra` (optional; separate several values with `;`). |
| `npm run check:data` | Only checks the name list. |
| `npm run build:css` | Rebuilds `assets/css/app.css` after adding Tailwind classes or changing `tailwind.config.js`. |
| `npm run preview` | Local preview at http://localhost:5517 (behaves like Vercel, including the 404 page). |
| `npm test` | Build + site checks + browser tests. First time: `npm install && npx playwright install chromium`. |

### Adding names
1. Edit `data/names.json` (one name per line) or run `npm run import:names -- new-names.csv`.
2. Run `npm run build`. Any mistake (wrong gender spelling, unknown theme, duplicate name, a boy name listed as similar
   to a girl name, …) is reported in plain words and nothing is built until it's fixed.
3. Commit and push. Vercel builds and checks again before going live.

Collections with fewer than 3 names are skipped on purpose (thin pages hurt rankings).
To build for another domain (e.g. staging): `SITE_URL=https://staging.example.com npm run build`.

## How deploys work
Every push to `main` makes Vercel run `npm run build:deploy` (see `vercel.json`): build, then the site checks
(`scripts/test-site.mjs`: valid data, every page present, no broken links, current version tags, every CSS class
defined), then `scripts/make-dist.mjs` copies only the public site into `dist/`. **If any check fails, the deploy
stops and the live site stays as it was.** Pushes to other branches get their own Vercel preview address.
GitHub Actions (`.github/workflows/test.yml`) also runs the full test suite, including the browser tests.

Scripts and styles are linked with `?v=<content hash>` so visitors never mix a new page with an old cached file.

## Turning ads on

Edit `assets/js/ads.js`: set `enabled: true`, add your AdSense `client` id, and paste an ad-unit id for each slot.
Slots reserve their height in CSS, so pages don't jump when ads load. On localhost (or with `?ads=preview`)
dashed placeholders show where ads will appear.
