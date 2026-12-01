#!/usr/bin/env node
/**
 * Copies only the public website into dist/ (what Vercel serves). Project files such as data/, scripts/,
 * package.json and the Tailwind config stay private. Run after npm run build (vercel.json does both).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
const PUBLIC = ['index.html', '404.html', 'robots.txt', 'sitemap.xml', 'assets', 'name', 'baby-names', 'about', 'contact', 'privacy-policy', 'disclaimer'];
const SKIP = new Set(['tailwind.src.css']); // build inputs that visitors never need

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
let files = 0;
const copy = (src, dst) => {
    const st = fs.statSync(src);
    if (st.isDirectory()) { fs.mkdirSync(dst, { recursive: true }); for (const e of fs.readdirSync(src)) if (!SKIP.has(e)) copy(path.join(src, e), path.join(dst, e)); }
    else { fs.copyFileSync(src, dst); files++; }
};
for (const p of PUBLIC) {
    const src = path.join(ROOT, p);
    if (!fs.existsSync(src)) { console.error(`make-dist: missing ${p} (run npm run build first)`); process.exit(1); }
    copy(src, path.join(OUT, p));
}
console.log(`dist/: ${files} files ready to deploy`);
