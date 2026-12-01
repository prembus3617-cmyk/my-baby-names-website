#!/usr/bin/env node
/**
 * Fast checks with no extra installs (run on every deploy and with npm test):
 *   1. name data is valid and assets/js/names-data.js matches data/names.json
 *   2. every name has a page, every page has a title, description and canonical link
 *   3. every internal link and asset on every page exists; the sitemap lists every page
 *   4. every ?v= version tag matches the current file (no stale cached files after a deploy)
 *   5. every CSS class used by the app is defined (catches "added a Tailwind class but forgot npm run build:css")
 *   6. every app script parses
 * Exit code 1 if anything fails.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readNames, validateNames } from './names-data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = process.env.SITE_DIR ? path.resolve(process.env.SITE_DIR) : ROOT;
const rel = (p) => path.relative(ROOT, p);
const failures = [];
const pass = (label, detail = '') => console.log(`  ✓ ${label}${detail ? ` (${detail})` : ''}`);
const fail = (label, items) => { failures.push(label); console.log(`  ✗ ${label}`); items.slice(0, 15).forEach((i) => console.log(`      - ${i}`)); if (items.length > 15) console.log(`      … and ${items.length - 15} more`); };
const check = (label, problems, detail) => (problems.length ? fail(label, problems) : pass(label, detail));
const slugOf = (name) => String(name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

console.log(`Site checks (${rel(SITE) || '.'})`);

// 1. data
const names = readNames();
const { errors } = validateNames(names);
check('name data is valid', errors, `${names.length} names`);
const generated = fs.readFileSync(path.join(ROOT, 'assets/js/names-data.js'), 'utf8');
const genNames = JSON.parse('[' + generated.slice(generated.indexOf('[') + 1, generated.lastIndexOf(']')) + ']');
check('assets/js/names-data.js is up to date with data/names.json', JSON.stringify(genNames) === JSON.stringify(names) ? [] : ['run npm run build']);

// collect pages
const htmlFiles = [];
(function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (['.git', 'node_modules', 'scripts', '.claude', 'data', 'tests', ...(SITE === ROOT ? ['dist'] : [])].includes(e.name)) continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) htmlFiles.push(p);
    }
})(SITE);
const pages = new Map(htmlFiles.map((f) => [f, fs.readFileSync(f, 'utf8')]));

// 2. name pages and page basics
const pageProblems = [];
for (const n of names) {
    const f = path.join(SITE, 'name', slugOf(n.name), 'index.html');
    const h = pages.get(f);
    if (!h) { pageProblems.push(`${n.name}: no page at /name/${slugOf(n.name)}/`); continue; }
    if (!(h.match(/<title>([^<]*)/) || [])[1]?.includes(n.name)) pageProblems.push(`${n.name}: title doesn't mention the name`);
}
for (const [f, h] of pages) {
    const isError = f.endsWith('404.html');
    if (!/<title>[^<]{5,}<\/title>/.test(h)) pageProblems.push(`${rel(f)}: missing <title>`);
    if (!/<meta (?=[^>]*name="description")(?=[^>]*content="[^"]{20,}")[^>]*>/.test(h)) pageProblems.push(`${rel(f)}: missing/short meta description`);
    if (!isError && !/<link (?=[^>]*rel="canonical")(?=[^>]*href="https:\/\/www\.namesforindianbaby\.com\/[^"]*")[^>]*>/.test(h)) pageProblems.push(`${rel(f)}: missing canonical link`);
}
check('every name has a page; every page has a title, description and canonical link', pageProblems, `${pages.size} pages`);

// 3. links and sitemap
const linkProblems = [];
let linkCount = 0;
for (const [f, h] of pages) {
    for (const m of h.matchAll(/(?:href|src)="([^"#]*)"/g)) {
        let u = m[1];
        if (!u || /^(https?:|mailto:|tel:|data:|javascript:|\$\{)/.test(u)) continue;
        u = u.split('?')[0];
        const target = u.startsWith('/') ? path.join(SITE, u) : path.join(path.dirname(f), u);
        const file = u.endsWith('/') ? path.join(target, 'index.html') : target;
        linkCount++;
        if (!fs.existsSync(file)) linkProblems.push(`${rel(f)} → ${m[1]}`);
    }
}
const sitemap = fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>https:\/\/www\.namesforindianbaby\.com(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
for (const u of sitemapUrls) if (!fs.existsSync(path.join(SITE, u, u.endsWith('/') ? 'index.html' : ''))) linkProblems.push(`sitemap lists ${u} but there's no page`);
for (const n of names) if (!sitemapUrls.includes(`/name/${slugOf(n.name)}/`)) linkProblems.push(`sitemap is missing /name/${slugOf(n.name)}/`);
check('no broken internal links; sitemap matches the pages', linkProblems, `${linkCount} links, ${sitemapUrls.length} sitemap URLs`);

// 4. version tags
const stampProblems = [];
const hashOf = new Map();
for (const [f, h] of pages) {
    for (const m of h.matchAll(/(?:src|href)="\/?(assets\/(?:js|css)\/[\w./-]+\.(?:js|css))(?:\?v=(\w+))?"/g)) {
        const file = path.join(SITE, m[1]);
        if (!fs.existsSync(file)) continue; // reported by the link check
        if (!hashOf.has(file)) hashOf.set(file, crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 10));
        if (m[2] !== hashOf.get(file)) stampProblems.push(`${rel(f)}: ${m[1]} has ${m[2] ? `?v=${m[2]}` : 'no ?v='}, expected ?v=${hashOf.get(file)} (run npm run build)`);
    }
}
check('every script/style link carries the current version tag', [...new Set(stampProblems)].slice(0, 50), `${hashOf.size} files`);

// 5. CSS classes used by the app exist
const css = ['assets/css/app.css', 'assets/css/babies.css'].map((p) => fs.readFileSync(path.join(ROOT, p), 'utf8')).join('\n')
    + (pages.get(path.join(SITE, 'index.html')).match(/<style>([\s\S]*?)<\/style>/g) || []).join('\n');
const unescapeCss = (s) => s.replace(/\\([0-9a-f]{1,6})\s?/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16))).replace(/\\(.)/g, '$1');
const defined = new Set([...css.matchAll(/\.((?:\\[0-9a-fA-F]{1,6}\s?|\\.|[\w-])+)/g)].map((m) => unescapeCss(m[1])));
const appSources = [pages.get(path.join(SITE, 'index.html')), ...fs.readdirSync(path.join(ROOT, 'assets/js/app')).map((f) => fs.readFileSync(path.join(ROOT, 'assets/js/app', f), 'utf8'))].join('\n');
// Classes that are only JavaScript hooks (selected by scripts, intentionally without styles)
const HOOKS = new Set(['vibe-chip', 'syl-chip', 'name-card-hook', 'ad-slot--leaderboard', 'ad-slot--rectangle', 'to-left', 'hide-sm', 'crawler', 'fa-solid', 'fa-brands', 'fa-regular']);
const used = new Set();
// drop ${...} template expressions inside class="..." before reading class names
const stripExpr = (s) => {
    let out = '', depth = 0;
    for (let i = 0; i < s.length; i++) {
        if (s[i] === '$' && s[i + 1] === '{') { depth++; i++; continue; }
        if (depth && s[i] === '{') depth++;
        else if (depth && s[i] === '}') { depth--; continue; }
        if (!depth) out += s[i];
    }
    return out;
};
for (const m of appSources.matchAll(/class="([^"]*)"/g)) for (const t of stripExpr(m[1]).split(/\s+/)) if (t && /^[!-]?[a-z0-9][\w:\/\[\]().,%#+-]*$/i.test(t) && !t.startsWith('fa-')) used.add(t);
const missing = [...used].filter((c) => !defined.has(c) && !defined.has(c.replace(/^!/, '')) && !HOOKS.has(c));
check('every CSS class used by the app is defined (else run npm run build:css)', missing, `${used.size} classes`);

// 6. scripts parse
const syntax = [];
for (const dir of ['assets/js', 'assets/js/app']) for (const f of fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.js'))) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, dir, f)], { stdio: 'pipe' }); }
    catch (e) { syntax.push(`${dir}/${f}: ${String(e.stderr).split('\n').find((l) => /Error/.test(l))}`); }
}
check('every script parses', syntax);

// Rashi index: hub page plus a page for each of the 12 rashis
const rashiProblems = [];
const hub = path.join(SITE, 'baby-names/rashi/index.html');
if (!fs.existsSync(hub)) rashiProblems.push('missing /baby-names/rashi/');
else if ((fs.readFileSync(hub, 'utf8').match(/<tr><th scope="row">/g) || []).length !== 12) rashiProblems.push('hub does not list 12 rashis');
for (const slug of ['mesh', 'vrishabh', 'mithun', 'kark', 'simha', 'kanya', 'tula', 'vrishchik', 'dhanu', 'makar', 'kumbh', 'meen'])
    if (!fs.existsSync(path.join(SITE, `baby-names/${slug}-rashi/index.html`))) rashiProblems.push(`missing /baby-names/${slug}-rashi/`);
check('rashi index and all 12 rashi pages exist', rashiProblems, '13 pages');

console.log(failures.length ? `\n${failures.length} check(s) failed.` : '\nAll site checks passed.');
process.exitCode = failures.length ? 1 : 0;
