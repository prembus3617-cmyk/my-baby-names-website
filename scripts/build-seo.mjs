#!/usr/bin/env node
// Aarambh Names: static SEO page generator.
//
//   node scripts/build-seo.mjs                (uses SITE_URL from assets/js/seo-shared.js)
//   SITE_URL=https://staging.example.com node scripts/build-seo.mjs
//
// Reads the same data + engine the app uses (assets/js/*.js) and writes:
//   /name/<slug>/index.html              one page per name (meaning, rashi, nakshatra, numerology, FAQ)
//   /baby-names/index.html               hub of all collections
//   /baby-names/<collection>/index.html  boy/girl/unisex, culture, region, style, rashi, nakshatra, A–Z
//   /sitemap.xml, /robots.txt, /assets/js/seo-pages.js
//   and refreshes the A–Z directory block in /index.html (between the SEO-DIRECTORY markers).
//
// The /name and /baby-names folders are fully regenerated on every run, so never edit them by hand.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJs = f => fs.readFileSync(path.join(ROOT, 'assets', 'js', f), 'utf8');

// ---------------------------------------------------------------- load shared code
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext([
    readJs('names-data.js'), readJs('naming-engine.js'), readJs('seo-shared.js'),
    `globalThis.__api = { names: defaultIndianBabyNames, getProfile, rashiSyllables, buildEtymology, nakshatraInfo,
        NAKSHATRAS, RASHIS, RASHI_EN, NUMEROLOGY, RELIGIONS, REGIONS, STYLE_SLUGS, GENDER_SLUGS,
        seoSlug, namePath, categoryPath, describeFilters, SITE_URL, SITE_NAME, SEO_MIN_NAMES, RASHI_FULL, RASHI_INDEX_PATH, rashiLabel };`
].join('\n;\n'), sandbox, { filename: 'shared-assets.js' });
const A = sandbox.__api;

const SITE = (process.env.SITE_URL || A.SITE_URL).replace(/\/+$/, '');
const BRAND = A.SITE_NAME;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const GENDERS = ['Boy', 'Girl', 'Unisex'];
const dataMtime = fs.statSync(path.join(ROOT, 'data', 'names.json')).mtime;
const LASTMOD = dataMtime.toISOString().slice(0, 10);
const YEAR = new Date().getFullYear();
// Shown on the Contact, Privacy and Disclaimer pages. Set your real inbox here (or CONTACT_EMAIL=... when building).
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'hello@namesforindianbaby.com';

const names = [...A.names].sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9) || a.name.localeCompare(b.name));
const profile = new Map(names.map(n => [n.id, A.getProfile(n)]));
const P = n => profile.get(n.id);

// Slug collisions would silently overwrite pages, so stop loudly instead.
const slugSeen = new Map();
for (const n of names) {
    const s = A.seoSlug(n.name);
    if (!s) throw new Error(`Name "${n.name}" (id ${n.id}) has no usable URL slug`);
    if (slugSeen.has(s)) throw new Error(`Duplicate URL slug "${s}" for "${n.name}" and "${slugSeen.get(s)}"`);
    slugSeen.set(s, n.name);
}

// ---------------------------------------------------------------- helpers
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jsonLd = obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
const abs = p => SITE + p;
const emptyF = () => ({ gender: null, letter: null, religion: null, region: null, vibe: null, rashi: null, nakshatra: null });
const dims = f => Object.values(f).filter(Boolean).length;

function matches(item, f) {
    const p = P(item);
    if (f.gender && item.gender !== f.gender) return false;
    if (f.letter && !item.name.toUpperCase().startsWith(f.letter)) return false;
    if (f.religion && !p.religions.includes(f.religion)) return false;
    if (f.region && !p.regions.includes(f.region)) return false;
    if (f.vibe && item.vibe !== f.vibe) return false;
    if (f.rashi && p.rashi !== f.rashi) return false;
    if (f.nakshatra && p.nakshatra !== f.nakshatra) return false;
    return true;
}

function appLinkFor(f) {
    const q = new URLSearchParams();
    if (f.gender) q.set('gender', f.gender.toLowerCase());
    if (f.letter) q.set('letter', f.letter.toLowerCase());
    if (f.religion) q.set('culture', A.seoSlug(f.religion));
    if (f.region) q.set('region', A.seoSlug(f.region));
    if (f.vibe) q.set('theme', A.STYLE_SLUGS[f.vibe].slug);
    if (f.rashi) q.set('rashi', A.seoSlug(f.rashi));
    if (f.nakshatra) q.set('nakshatra', A.seoSlug(f.nakshatra));
    const s = q.toString();
    return '/' + (s ? '?' + s : '');
}

function originLabel(origin) { return String(origin || '').split('/')[0].trim() || 'Indian'; }
function genderTag(g) { return `<span class="tag tag-${g.toLowerCase()}">${esc(g)}</span>`; }
function genderWord(g) { return g === 'Unisex' ? 'unisex' : `${g.toLowerCase()}'s`; }

// ---------------------------------------------------------------- collections
const combos = [];
const push = o => combos.push({ ...emptyF(), ...o });
const religions = A.RELIGIONS.filter(r => r !== 'Pan-Indian');
const regions = A.REGIONS.filter(r => r !== 'Pan-Indian');
const styles = Object.keys(A.STYLE_SLUGS);

GENDERS.forEach(g => push({ gender: g }));
A.NAKSHATRAS.forEach(([n]) => push({ nakshatra: n }));
A.RASHIS.forEach(r => push({ rashi: r.key }));
GENDERS.forEach(g => {
    LETTERS.forEach(l => push({ gender: g, letter: l }));
    religions.forEach(r => push({ gender: g, religion: r }));
    regions.forEach(r => push({ gender: g, region: r }));
    styles.forEach(v => push({ gender: g, vibe: v }));
    A.RASHIS.forEach(r => push({ gender: g, rashi: r.key }));
});
GENDERS.forEach(g => {
    LETTERS.forEach(l => {
        religions.forEach(r => push({ gender: g, religion: r, letter: l }));
        regions.forEach(r => push({ gender: g, region: r, letter: l }));
        styles.forEach(v => push({ gender: g, vibe: v, letter: l }));
    });
    styles.forEach(v => religions.forEach(r => push({ gender: g, vibe: v, religion: r })));
});
GENDERS.forEach(g => LETTERS.forEach(l => styles.forEach(v => religions.forEach(r => push({ gender: g, vibe: v, religion: r, letter: l })))));

combos.sort((a, b) => dims(a) - dims(b));
const pages = [];
const byPath = new Map();
const seenSets = new Set();
for (const f of combos) {
    const list = names.filter(n => matches(n, f));
    if (list.length < A.SEO_MIN_NAMES) continue;           // thin content: skip
    const p = A.categoryPath(f);
    if (!p || byPath.has(p)) continue;
    const signature = list.map(n => n.id).join(',');
    // identical to a simpler page: skip duplicate (except rashi/nakshatra pages, which answer their own searches)
    if (dims(f) > 1 && !f.rashi && !f.nakshatra && seenSets.has(signature)) continue;
    seenSets.add(signature);
    const d = A.describeFilters(f, list.length, list.slice(0, 3).map(n => n.name));
    const page = { f, path: p, list, ...d };
    pages.push(page);
    byPath.set(p, page);
}
const pagePath = f => { const p = A.categoryPath({ ...emptyF(), ...f }); return p && byPath.has(p) ? p : null; };

// ---------------------------------------------------------------- shared page chrome
function head({ title, description, canonical, ld = [], robots = 'index, follow, max-image-preview:large' }) {
    return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="${robots}">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<meta name="theme-color" content="#C2501F">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND)}">
<meta property="og:title" content="${esc(title.replace(/ \| .*$/, ''))}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:locale" content="en_IN">
<meta property="og:image" content="${SITE}/assets/img/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Aarambh Names: Indian baby names with meaning, rashi and nakshatra">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap">
<link rel="stylesheet" href="/assets/css/seo.css">
<link rel="stylesheet" href="/assets/css/babies.css">
<script src="/assets/js/ads.js"></script>
${ld.map(jsonLd).join('\n')}
</head>
<body>
<div class="baby-crawl-layer" aria-hidden="true">
  <span class="crawler" style="top:16%;--size:78px;--dur:64s;--delay:-8s;--alpha:.13;--rest:3%"><img src="/assets/img/crawling-baby.svg" alt="" width="78" height="51" decoding="async"></span>
  <span class="crawler to-left hide-sm" style="top:38%;--size:62px;--dur:72s;--delay:-40s;--alpha:.11;--rest:88%"><img src="/assets/img/crawling-baby.svg" alt="" width="62" height="41" decoding="async"></span>
  <span class="crawler" style="top:58%;--size:90px;--dur:80s;--delay:-55s;--alpha:.12;--rest:8%"><img src="/assets/img/crawling-baby.svg" alt="" width="90" height="59" decoding="async"></span>
  <span class="crawler to-left" style="top:78%;--size:70px;--dur:58s;--delay:-20s;--alpha:.13;--rest:84%"><img src="/assets/img/crawling-baby.svg" alt="" width="70" height="46" decoding="async"></span>
  <span class="crawler hide-sm" style="top:92%;--size:56px;--dur:50s;--delay:-30s;--alpha:.10;--rest:45%"><img src="/assets/img/crawling-baby.svg" alt="" width="56" height="37" decoding="async"></span>
</div>
<header class="site-header"><div class="wrap">
  <a class="brand" href="/" aria-label="${esc(BRAND)} home"><span class="brand-mark" aria-hidden="true">ॐ</span><span><span class="brand-name">Aarambh <span>Names</span></span><span class="brand-domain">namesforindianbaby.com</span></span></a>
  <nav class="top-nav" aria-label="Main">
    <a class="hide-sm" href="/baby-names/boy/">Boy names</a>
    <a class="hide-sm" href="/baby-names/girl/">Girl names</a>
    <a class="hide-sm" href="/baby-names/rashi/">By rashi</a>
    <a class="hide-sm" href="/baby-names/">All lists</a>
    <a class="btn-app" href="/">Open app</a>
  </nav>
</div></header>
<main class="wrap">`;
}

function breadcrumbs(items) {
    const html = `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map((it, i) =>
        `<li>${i < items.length - 1 ? `<a href="${esc(it.path)}">${esc(it.name)}</a>` : `<span aria-current="page">${esc(it.name)}</span>`}</li>`).join('')}</ol></nav>`;
    const ld = {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) }))
    };
    return { html, ld };
}

function faqBlock(qas) {
    const html = `<section class="section faq" aria-labelledby="faq-h"><h2 id="faq-h" class="section-title">Frequently asked questions</h2>
${qas.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}</section>`;
    const ld = {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: qas.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
    };
    return { html, ld };
}

const adSlot = (slot, size, format) => `<div class="ad-slot ad-slot--${size}" data-slot="${slot}" data-format="${format}" aria-label="Advertisement"></div>`;

// A–Z directory + collections (static, crawlable links)
function directoryGroups(style) {
    const isApp = style === 'app';
    const az = g => LETTERS.map(l => {
        const p = pagePath({ gender: g, letter: l });
        if (isApp) return p
            ? `<a href="${p}" class="grid place-items-center min-h-[40px] rounded-[.7rem] border border-stone-200 bg-white text-sm font-bold text-stone-800 hover:bg-orange-600 hover:border-orange-600 hover:text-white transition-colors">${l}</a>`
            : `<span class="grid place-items-center min-h-[40px] rounded-[.7rem] border border-stone-100 bg-stone-50 text-sm font-bold text-stone-300" aria-hidden="true">${l}</span>`;
        return p ? `<a href="${p}">${l}</a>` : `<span aria-hidden="true">${l}</span>`;
    }).join('');
    const link = (p, label) => isApp
        ? `<a href="${p}" class="text-sm text-stone-800 px-3 py-1.5 rounded-full bg-stone-50 border border-stone-200 hover:border-orange-500 hover:text-orange-700 transition-colors">${esc(label)}</a>`
        : `<a href="${p}">${esc(label)}</a>`;
    const collect = list => list.map(([f, label]) => { const p = pagePath(f); return p ? link(p, label) : ''; }).filter(Boolean).join('');

    const popular = collect([
        ...GENDERS.map(g => [{ gender: g }, `${g === 'Unisex' ? 'Unisex' : g} names`]),
        ...religions.flatMap(r => [['Boy', 'boy'], ['Girl', 'girl']].map(([g, w]) => [{ gender: g, religion: r }, `${r} ${w} names`])),
        ...styles.flatMap(v => [['Boy', 'boy'], ['Girl', 'girl']].map(([g, w]) => [{ gender: g, vibe: v }, `${A.STYLE_SLUGS[v].label} ${w} names`]))
    ]);
    const regional = collect(regions.flatMap(r => [['Boy', 'boy'], ['Girl', 'girl']].map(([g, w]) => [{ gender: g, region: r }, `${r} ${w} names`])));
    const rashi = link(A.RASHI_INDEX_PATH, 'All 12 rashis: starting letters') + collect(A.RASHIS.map(r => [{ rashi: r.key }, `${A.rashiLabel(r.key)} rashi`]));
    const nak = collect(A.NAKSHATRAS.map(([n]) => [{ nakshatra: n }, `${n}`]));
    return { az, popular, regional, rashi, nak };
}

function directoryStatic() {
    const d = directoryGroups('static');
    return `<section class="directory" aria-labelledby="dir-h"><div class="wrap">
<h2 id="dir-h">Browse Indian baby names A–Z</h2>
<div class="dir-group"><h3>Boy names A–Z</h3><nav class="az" aria-label="Boy names by first letter">${d.az('Boy')}</nav></div>
<div class="dir-group"><h3>Girl names A–Z</h3><nav class="az" aria-label="Girl names by first letter">${d.az('Girl')}</nav></div>
<div class="dir-group"><h3>Popular collections</h3><div class="dir-links">${d.popular}</div></div>
<div class="dir-group"><h3>By region &amp; language</h3><div class="dir-links">${d.regional}</div></div>
<div class="dir-group"><h3>By rashi</h3><div class="dir-links">${d.rashi}</div></div>
<div class="dir-group"><h3>By nakshatra</h3><div class="dir-links">${d.nak}</div></div>
</div></section>`;
}

function directoryApp() {
    const d = directoryGroups('app');
    const grp = (title, body, az) => `
                <div class="mt-6">
                    <h3 class="section-label mb-2">${title}</h3>
                    ${az ? `<nav class="grid grid-cols-7 sm:grid-cols-[repeat(13,minmax(0,1fr))] gap-1.5 max-w-2xl" aria-label="${title}">${body}</nav>` : `<div class="flex flex-wrap gap-2">${body}</div>`}
                </div>`;
    return `<section class="bg-white border-t border-stone-200 mt-16" aria-labelledby="directory-heading">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <h2 id="directory-heading" class="text-2xl sm:text-3xl font-bold font-heading text-stone-900">Browse Indian baby names A–Z</h2>
            <p class="text-sm text-stone-600 mt-1">Every list shows meanings, pronunciation, rashi, nakshatra and numerology.</p>${grp('Boy names A–Z', d.az('Boy'), true)}${grp('Girl names A–Z', d.az('Girl'), true)}${grp('Popular collections', d.popular)}${grp('By region &amp; language', d.regional)}${grp('By rashi', d.rashi)}${grp('By nakshatra', d.nak)}
            <p class="mt-6 text-sm"><a href="/baby-names/" class="font-semibold text-orange-700 hover:text-orange-800">See all baby name lists →</a></p>
        </div>
    </section>`;
}

function foot(extraScript = '') {
    return `</main>
${directoryStatic()}
<footer class="site-footer"><div class="bar"></div><div class="wrap">
<p><strong style="color:#fff;font-family:var(--serif);font-size:1.1rem">Aarambh Names</strong>: meaningful Indian baby names from every corner of India.</p>
<p><a href="/">Open the name finder</a> · <a href="/baby-names/">All baby name lists</a> · <a href="/sitemap.xml">Sitemap</a></p>
<p><a href="/about/">About</a> · <a href="/contact/">Contact</a> · <a href="/privacy-policy/">Privacy Policy</a> · <a href="/disclaimer/">Disclaimer</a></p>
<p style="color:#8F7E66">&copy; ${YEAR} Aarambh Names. Rashi and nakshatra follow the traditional first-syllable naming chart; numerology uses the Chaldean system.</p>
</div></footer>
${extraScript}
</body>
</html>
`;
}

function nameCard(n, headingTag = 'h2') {
    const p = P(n);
    return `<article class="card">
<div class="tags">${genderTag(n.gender)}<span class="tag tag-origin">${esc(originLabel(n.origin))}</span></div>
<${headingTag}><a href="${A.namePath(n)}">${esc(n.name)}</a></${headingTag}>
<p class="pron">${esc(n.pronunciation || '')}</p>
<p class="meaning">${esc(n.meaning)}</p>
<div class="meta">${p.rashi ? `<span><strong>${esc(p.rashi)}</strong> rashi</span><span>${esc(p.nakshatra)}</span>` : ''}<span>Numerology ${esc(p.numerology)}</span></div>
</article>`;
}

const chipLink = (n) => `<a class="chip" href="${A.namePath(n)}">${esc(n.name)} <small>${esc(n.gender)}</small></a>`;

// ---------------------------------------------------------------- category page
function categoryPage(pg) {
    const { f, list, h1, title, description } = pg;
    const crumbs = [{ name: 'Home', path: '/' }, { name: 'Baby Names', path: '/baby-names/' }];
    const genderPage = f.gender ? pagePath({ gender: f.gender }) : null;
    if (genderPage && genderPage !== pg.path) crumbs.push({ name: `${f.gender} Names`, path: genderPage });
    if (f.letter) {
        const base = pagePath({ ...f, letter: null });
        if (base && base !== genderPage) crumbs.push({ name: byPath.get(base).h1, path: base });
    }
    if (f.rashi) crumbs.push({ name: 'By Rashi', path: A.RASHI_INDEX_PATH });
    crumbs.push({ name: dims(f) === 1 && f.gender ? `${f.gender} Names` : h1, path: pg.path });
    const bc = breadcrumbs(crumbs);

    const intro = [`Browse ${list.length} ${h1.replace(/^Indian /, 'Indian ')} chosen for meaning and heritage. Every name lists its meaning, origin, pronunciation, rashi, nakshatra and numerology, so you can shortlist with confidence.`];
    if (f.rashi) intro.push(`In the traditional naming chart, ${A.rashiLabel(f.rashi)} rashi (${A.RASHI_EN[f.rashi]}) names begin with: ${A.rashiSyllables(f.rashi).join(', ')}.`);
    if (f.nakshatra) {
        const row = A.nakshatraInfo(f.nakshatra);
        const rashis = [...new Set(row[1].map(x => x[1]))].join(' / ');
        intro.push(`Babies born in ${f.nakshatra} nakshatra (${rashis} rashi) traditionally receive names starting with ${row[1].map(x => x[0]).join(', ')}.`);
    }
    if (f.region) intro.push(`These names are popular in ${f.region}-speaking families.`);

    const cards = list.map((n, i) => nameCard(n) + (i === 5 && list.length > 9 ? '\n' + adSlot('page-inlist', 'infeed', 'fluid') : '')).join('\n');

    // Related links
    const letterLinks = f.gender ? LETTERS.map(l => {
        const p = pagePath({ ...f, letter: l });
        if (!p) return '';
        return `<a class="chip${f.letter === l ? ' current' : ''}" href="${p}"${f.letter === l ? ' aria-current="page"' : ''}>${l}</a>`;
    }).filter(Boolean).join('') : '';
    const otherGender = f.gender && f.gender !== 'Unisex' ? pagePath({ ...f, gender: f.gender === 'Boy' ? 'Girl' : 'Boy' }) : null;
    const siblings = [];
    if (f.gender && !f.letter) {
        religions.forEach(r => { const p = pagePath({ gender: f.gender, religion: r }); if (p && p !== pg.path) siblings.push([p, `${r} ${f.gender.toLowerCase()} names`]); });
        regions.forEach(r => { const p = pagePath({ gender: f.gender, region: r }); if (p && p !== pg.path) siblings.push([p, `${r} ${f.gender.toLowerCase()} names`]); });
    }

    const top = list.slice(0, 5);
    const ex = list.find(n => P(n).rashi) || list[0];
    const exP = P(ex);
    const qas = [[`What are some popular ${h1.toLowerCase().replace(/\b(hindu|sikh|muslim|christian|jain|tamil|telugu|kannada|malayalam|hindi|marathi|gujarati|bengali|punjabi|indian)\b/g, w => w[0].toUpperCase() + w.slice(1))}?`,
        `Popular choices include ${top.map(n => `${n.name} (${n.meaning})`).join('; ')}.`]];
    if (f.rashi) qas.push([`Which starting letters are lucky for ${f.rashi} rashi?`, `Traditionally, ${f.rashi} rashi names begin with ${A.rashiSyllables(f.rashi).join(', ')}. For example, ${ex.name} starts with “${exP.akshara}”.`]);
    else if (f.nakshatra) { const row = A.nakshatraInfo(f.nakshatra); qas.push([`Which syllables are used for ${f.nakshatra} nakshatra names?`, `The four padas of ${f.nakshatra} use the syllables ${row[1].map(x => x[0]).join(', ')}. For example, ${ex.name} starts with “${exP.akshara}”.`]); }
    else qas.push(['How do I find the rashi of these names?', `Each name's rashi comes from its first syllable in the traditional naming chart. For example, ${ex.name} starts with “${exP.akshara}”, which falls in ${exP.nakshatra} nakshatra and ${exP.rashi} rashi. Open any name to see its full details.`]);
    qas.push(['Can I shortlist and share these names with family?', 'Yes. Open the list in the Aarambh Names app, tap the heart on the names you like, then share a ready-made WhatsApp card or a printable PDF of your shortlist.']);
    const faq = faqBlock(qas);

    const itemList = {
        '@context': 'https://schema.org', '@type': 'ItemList', name: h1, numberOfItems: list.length,
        itemListElement: list.slice(0, 100).map((n, i) => ({ '@type': 'ListItem', position: i + 1, name: n.name, url: abs(A.namePath(n)) }))
    };
    const collection = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: h1, description, url: abs(pg.path), isPartOf: { '@id': `${SITE}/#website` } };

    return head({ title, description, canonical: abs(pg.path), ld: [collection, bc.ld, itemList, faq.ld] }) + `
${bc.html}
<section class="hero">
  <span class="eyebrow">${list.length} names · meanings · rashi · nakshatra</span>
  <h1>${esc(h1)}</h1>
  ${intro.map(t => `<p class="lede">${esc(t)}</p>`).join('\n  ')}
  <div class="hero-actions">
    <a class="btn btn-primary" href="${esc(appLinkFor(f))}">Filter &amp; shortlist in the app</a>
    ${otherGender ? `<a class="btn btn-ghost" href="${otherGender}">${f.gender === 'Boy' ? 'Girl' : 'Boy'} names instead</a>` : ''}
  </div>
</section>
${adSlot('page-top', 'leaderboard', 'horizontal')}
${f.rashi && !f.letter ? rashiBlock(f.rashi, pg.path) : ''}
${letterLinks ? `<nav class="section" aria-label="Filter by first letter"><p class="label">Starting letter</p><div class="chips" style="margin-top:.5rem">${letterLinks}</div></nav>` : ''}
<section class="section" aria-label="${esc(h1)}"><div class="grid">
${cards}
</div></section>
${siblings.length ? `<nav class="section" aria-labelledby="rel-h"><h2 id="rel-h" class="section-title">Related collections</h2><div class="chips">${siblings.map(([p, l]) => `<a class="chip" href="${p}">${esc(l)}</a>`).join('')}</div></nav>` : ''}
${faq.html}
${adSlot('page-bottom', 'rectangle', 'rectangle')}
` + foot();
}

// ---------------------------------------------------------------- name page
function namePage(n) {
    const p = P(n);
    const num = A.NUMEROLOGY[p.numerology];
    const url = A.namePath(n);
    const crumbs = [{ name: 'Home', path: '/' }, { name: 'Baby Names', path: '/baby-names/' }];
    const gPage = pagePath({ gender: n.gender });
    if (gPage) crumbs.push({ name: `${n.gender} Names`, path: gPage });
    const letter = n.name.charAt(0).toUpperCase();
    const lPage = pagePath({ gender: n.gender, letter });
    if (lPage) crumbs.push({ name: `Starting with ${letter}`, path: lPage });
    crumbs.push({ name: n.name, path: url });
    const bc = breadcrumbs(crumbs);

    const title = `${n.name}: Name Meaning, Rashi, Nakshatra & Numerology | ${BRAND}`;
    const description = `${n.name} means “${n.meaning}”. ${n.gender === 'Unisex' ? 'Unisex' : n.gender} name of ${n.origin} origin${p.rashi ? `, ${p.rashi} rashi, ${p.nakshatra} nakshatra, numerology ${p.numerology}` : ''}.`.slice(0, 160);
    const etym = A.buildEtymology(n, p);
    const lucky = p.rashi ? A.rashiSyllables(p.rashi) : [];

    const similar = (n.similar || []).map(s => names.find(x => x.name.toLowerCase() === String(s).toLowerCase())).filter(Boolean);
    const sameStar = names.filter(x => x.id !== n.id && P(x).nakshatra && P(x).nakshatra === p.nakshatra).slice(0, 8);
    const other = n.gender === 'Boy' ? ['Girl', 'Unisex'] : n.gender === 'Girl' ? ['Boy', 'Unisex'] : ['Boy', 'Girl'];
    const sibs = names.filter(x => x.id !== n.id && other.includes(x.gender) && x.vibe === n.vibe).slice(0, 6);

    const more = [
        lPage && [lPage, `More ${n.gender.toLowerCase()} names starting with ${letter}`],
        pagePath({ gender: n.gender, rashi: p.rashi }) && [pagePath({ gender: n.gender, rashi: p.rashi }), `${A.rashiLabel(p.rashi)} rashi ${n.gender.toLowerCase()} names`],
        pagePath({ rashi: p.rashi }) && [pagePath({ rashi: p.rashi }), `All ${A.rashiLabel(p.rashi)} rashi names`],
        pagePath({ nakshatra: p.nakshatra }) && [pagePath({ nakshatra: p.nakshatra }), `${p.nakshatra} nakshatra names`],
        ...p.regions.filter(r => r !== 'Pan-Indian').map(r => pagePath({ gender: n.gender, region: r }) && [pagePath({ gender: n.gender, region: r }), `${r} ${n.gender.toLowerCase()} names`]),
        ...p.religions.filter(r => r !== 'Pan-Indian').map(r => pagePath({ gender: n.gender, religion: r }) && [pagePath({ gender: n.gender, religion: r }), `${r} ${n.gender.toLowerCase()} names`])
    ].filter(Boolean);

    const qas = [[`What is the meaning of ${n.name}?`, `${n.name} means “${n.meaning}”. It is a ${n.gender === 'Unisex' ? 'unisex' : n.gender.toLowerCase()} name of ${n.origin} origin.`]];
    if (p.rashi) qas.push([`What is the rashi and nakshatra of ${n.name}?`, `Traditionally, ${n.name} (starting with “${p.akshara}”) belongs to ${p.rashi} rashi (${p.rashiEn}) and ${p.nakshatra} nakshatra${p.pada ? `, pada ${p.pada}` : ''}.`]);
    if (num) qas.push([`What is the numerology number of ${n.name}?`, `In Chaldean numerology, ${n.name} adds up to ${p.numerology}, ruled by ${num.planet}: ${num.trait.toLowerCase()}.`]);
    if (n.pronunciation) qas.push([`How do you pronounce ${n.name}?`, `${n.name} is pronounced ${n.pronunciation}.`]);
    const faq = faqBlock(qas);

    const waText = `👶 ${n.name}: “${n.meaning}”\n${p.rashi ? `${p.rashi} rashi · ${p.nakshatra} nakshatra\n` : ''}${abs(url)}`;
    const speak = `<script>function aarambhSpeak(t){if('speechSynthesis' in window){speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t);u.lang='en-IN';u.rate=.85;speechSynthesis.speak(u);}}</script>`;

    return head({ title, description, canonical: abs(url), ld: [bc.ld, faq.ld] }) + `
${bc.html}
<article>
<section class="hero">
  <div class="tags">${genderTag(n.gender)}<span class="tag tag-origin">${esc(n.origin)}</span>${p.religions.filter(r => r !== 'Pan-Indian').map(r => `<span class="tag">${esc(r)}</span>`).join('')}${p.regions.filter(r => r !== 'Pan-Indian').map(r => `<span class="tag">${esc(r)}</span>`).join('')}</div>
  <h1 style="margin-top:.8rem;font-size:clamp(2.4rem,7vw,3.8rem)">${esc(n.name)}</h1>
  <p class="lede" style="font-family:var(--serif);font-size:1.35rem;color:var(--ink)">${esc(n.meaning)}</p>
  <p class="lede">${esc(n.pronunciation || '')}</p>
  <div class="facts">
    <div class="fact"><div class="label">Rashi</div><div class="v">${esc(p.rashi ? `${p.rashi} · ${p.rashiEn}` : '–')}</div></div>
    <div class="fact"><div class="label">Nakshatra</div><div class="v">${esc(p.nakshatra || '–')}</div></div>
    <div class="fact"><div class="label">Numerology</div><div class="v">${esc(p.numerology || '–')}</div></div>
    <div class="fact"><div class="label">Popularity</div><div class="v">${n.rank ? `#${esc(n.rank)} trending` : 'Not ranked yet'}</div></div>
  </div>
  <div class="hero-actions">
    <button class="btn btn-ghost" type="button" onclick="aarambhSpeak(${esc(JSON.stringify(n.name))})">🔊 Listen</button>
    <a class="btn btn-primary" href="/#add=${encodeURIComponent(n.name)}" rel="nofollow">♥ Add to shortlist</a>
    <a class="btn btn-wa" href="https://wa.me/?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener">Share on WhatsApp</a>
  </div>
</section>
${adSlot('page-top', 'leaderboard', 'horizontal')}
<section class="section"><h2 class="section-title">Meaning &amp; etymology of ${esc(n.name)}</h2><p class="prose">${esc(etym)}</p><p class="prose"><strong>Theme:</strong> ${esc(n.vibe || '')}</p></section>
<div class="two-col section">
  <section class="panel panel-royal"><h2 class="section-title" style="font-size:1.25rem">Rashi &amp; nakshatra</h2>
    ${p.rashi ? `<p><strong>First syllable (akshara):</strong> ${esc(p.akshara)}</p>
    <p><strong>Nakshatra:</strong> ${esc(p.nakshatra)}${p.pada ? ` · pada ${p.pada} (“${esc(p.chartSyllable)}”)` : ''}</p>
    <p><strong>Rashi:</strong> ${esc(p.rashi)} (${esc(p.rashiEn)})</p>
    <p class="prose" style="font-size:.88rem"><strong>Lucky syllables for ${esc(p.rashi)}:</strong> ${esc(lucky.join(', '))}</p>` : '<p>No starting syllable could be read for this name.</p>'}
  </section>
  <section class="panel panel-gold"><h2 class="section-title" style="font-size:1.25rem">Numerology</h2>
    ${num ? `<div style="display:flex;gap:.9rem;align-items:center"><span class="big-num">${esc(p.numerology)}</span><div><p style="margin:0;font-weight:700">Ruled by ${esc(num.planet)}</p><p style="margin:0;color:var(--muted);font-size:.9rem">${esc(num.trait)}</p></div></div>
    <p class="prose" style="font-size:.8rem;margin-top:.8rem">Chaldean system, the method most used in India.</p>` : '<p>–</p>'}
  </section>
</div>
${similar.length ? `<section class="section"><h2 class="section-title">Names similar to ${esc(n.name)}</h2><div class="chips">${similar.map(chipLink).join('')}</div></section>` : ''}
${sibs.length ? `<section class="section"><h2 class="section-title">Sibling name ideas</h2><div class="chips">${sibs.map(chipLink).join('')}</div></section>` : ''}
${sameStar.length ? `<section class="section"><h2 class="section-title">More ${esc(p.nakshatra)} nakshatra names</h2><div class="chips">${sameStar.map(chipLink).join('')}</div></section>` : ''}
${more.length ? `<nav class="section" aria-labelledby="more-h"><h2 id="more-h" class="section-title">Explore more</h2><div class="chips">${more.map(([pp, l]) => `<a class="chip" href="${pp}">${esc(l)}</a>`).join('')}</div></nav>` : ''}
${faq.html}
${adSlot('page-bottom', 'rectangle', 'rectangle')}
</article>
` + foot(speak);
}

// ---------------------------------------------------------------- hub page
function hubPage() {
    const title = `Indian Baby Names: Browse by Letter, Rashi, Nakshatra, Religion & Region | ${BRAND}`;
    const description = `Browse ${names.length} Indian baby names by first letter, rashi, nakshatra, religion, region and style, each with meaning, pronunciation and numerology.`;
    const bc = breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Baby Names', path: '/baby-names/' }]);
    const groups = [
        ['Boy, girl & unisex', pages.filter(pg => dims(pg.f) === 1 && pg.f.gender)],
        ['By religion & culture', pages.filter(pg => dims(pg.f) === 2 && pg.f.religion)],
        ['By region & language', pages.filter(pg => dims(pg.f) === 2 && pg.f.region)],
        ['By style', pages.filter(pg => dims(pg.f) === 2 && pg.f.vibe)],
        ['By rashi', pages.filter(pg => pg.f.rashi)],
        ['By nakshatra', pages.filter(pg => pg.f.nakshatra)],
        ['Style & culture', pages.filter(pg => dims(pg.f) === 3 && pg.f.vibe && pg.f.religion)]
    ];
    return head({ title, description, canonical: abs('/baby-names/'), ld: [bc.ld, { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Indian Baby Names', url: abs('/baby-names/'), description }] }) + `
${bc.html}
<section class="hero"><span class="eyebrow">${pages.length} collections · ${names.length} names</span><h1>Indian baby names, every way you search</h1>
<p class="lede">${esc(description)}</p>
<div class="hero-actions"><a class="btn btn-primary" href="/">Open the name finder</a></div></section>
${adSlot('page-top', 'leaderboard', 'horizontal')}
<section class="section panel panel-royal"><h2 class="section-title">Choosing by rashi?</h2><p class="prose">See all 12 rashis with their lucky starting syllables and nakshatras.</p><p><a class="btn btn-primary" href="${A.RASHI_INDEX_PATH}">Baby names by rashi</a></p></section>
${groups.filter(([, l]) => l.length).map(([t, l]) => `<section class="section"><h2 class="section-title">${esc(t)}</h2><div class="chips">${l.map(pg => `<a class="chip" href="${pg.path}">${esc(pg.h1)} <small>${pg.list.length}</small></a>`).join('')}</div></section>`).join('\n')}
` + foot();
}

// ---------------------------------------------------------------- rashi index (/baby-names/rashi/)
const RASHI_LORD = { Mesh: 'Mars (Mangal)', Vrishabh: 'Venus (Shukra)', Mithun: 'Mercury (Budh)', Kark: 'Moon (Chandra)', Simha: 'Sun (Surya)',
    Kanya: 'Mercury (Budh)', Tula: 'Venus (Shukra)', Vrishchik: 'Mars (Mangal)', Dhanu: 'Jupiter (Guru)', Makar: 'Saturn (Shani)',
    Kumbh: 'Saturn (Shani)', Meen: 'Jupiter (Guru)' };
const nakshatrasOfRashi = key => A.NAKSHATRAS.filter(([, padas]) => padas.some(p => p[1] === key)).map(([n]) => n);
const plainSyllables = key => A.rashiSyllables(key); // includes retroflex sounds (Ḍa, Ṭa…) as in the traditional chart

function rashiBlock(key, currentPath) {
    const full = A.rashiLabel(key);
    const variants = [[{ rashi: key }, 'All names'], [{ gender: 'Boy', rashi: key }, 'Boy names'], [{ gender: 'Girl', rashi: key }, 'Girl names']]
        .map(([f, l]) => { const p = pagePath(f); return p ? `<a class="chip${p === currentPath ? ' current' : ''}" href="${p}"${p === currentPath ? ' aria-current="page"' : ''}>${l} <small>${byPath.get(p).list.length}</small></a>` : ''; }).join('');
    const naks = nakshatrasOfRashi(key).map(n => { const p = pagePath({ nakshatra: n }); return p ? `<a class="chip" href="${p}">${esc(n)}</a>` : `<span class="chip">${esc(n)}</span>`; }).join('');
    return `<section class="section panel panel-royal" aria-labelledby="rashi-h">
<h2 id="rashi-h" class="section-title">${esc(full)} rashi at a glance</h2>
<p class="prose"><strong>Zodiac sign:</strong> ${esc(A.RASHI_EN[key])} · <strong>Ruling planet:</strong> ${esc(RASHI_LORD[key])}</p>
<p class="label">Traditional starting syllables</p><div class="chips" style="margin:.4rem 0 1rem">${plainSyllables(key).map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>
<p class="label">Nakshatras in ${esc(A.RASHI_FULL[key] || key)}</p><div class="chips" style="margin:.4rem 0 1rem">${naks}</div>
<div class="chips">${variants}<a class="chip" href="${A.RASHI_INDEX_PATH}">All 12 rashis →</a></div>
</section>`;
}

function rashiHubPage() {
    const path = A.RASHI_INDEX_PATH;
    const title = `Baby Names by Rashi: All 12 Zodiac Signs with Starting Letters | ${BRAND}`;
    const description = `Indian baby names for all 12 rashis, from Mesha (Aries) to Meena (Pisces), with each rashi's lucky starting syllables, nakshatras and ${names.length} names with meanings.`;
    const bc = breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Baby Names', path: '/baby-names/' }, { name: 'By Rashi', path }]);
    const count = f => { const p = pagePath(f); return p ? byPath.get(p).list.length : 0; };
    const cards = A.RASHIS.map(r => {
        const all = pagePath({ rashi: r.key });
        const links = [[{ rashi: r.key }, 'All'], [{ gender: 'Boy', rashi: r.key }, 'Boy'], [{ gender: 'Girl', rashi: r.key }, 'Girl']]
            .map(([f, l]) => { const p = pagePath(f); return p ? `<a class="chip" href="${p}">${l} <small>${count(f)}</small></a>` : ''; }).join('');
        return `<article class="card" id="${A.seoSlug(r.key)}">
<div class="tags"><span class="tag tag-origin" aria-hidden="true">${r.sym || ''}</span><span class="tag">${esc(r.en)}</span></div>
<h2>${all ? `<a href="${all}">${esc(A.rashiLabel(r.key))} rashi</a>` : esc(A.rashiLabel(r.key)) + ' rashi'}</h2>
<p class="pron">Ruled by ${esc(RASHI_LORD[r.key])}</p>
<p class="meaning"><strong>Starts with:</strong> ${esc(plainSyllables(r.key).join(', '))}</p>
<div class="meta"><span>${esc(nakshatrasOfRashi(r.key).join(' · '))}</span></div>
<div class="chips" style="margin-top:.7rem">${links}</div>
</article>`;
    }).join('\n');
    const table = `<table class="rashi-table"><thead><tr><th scope="col">Rashi</th><th scope="col">Sign</th><th scope="col">Names start with</th><th scope="col">Nakshatras</th></tr></thead><tbody>
${A.RASHIS.map(r => { const p = pagePath({ rashi: r.key }); return `<tr><th scope="row">${p ? `<a href="${p}">${esc(A.rashiLabel(r.key))}</a>` : esc(A.rashiLabel(r.key))}</th><td>${esc(r.en)}</td><td>${esc(plainSyllables(r.key).join(', '))}</td><td>${esc(nakshatrasOfRashi(r.key).join(', '))}</td></tr>`; }).join('\n')}
</tbody></table>`;
    const qas = [
        ['How do I find my baby\'s rashi?', 'A baby\'s rashi (moon sign) is the zodiac sign the Moon was in at the time of birth. It comes from the birth date, time and place, so ask your family priest or astrologer, or check the birth chart (kundli). The birth nakshatra tells you the rashi too: each nakshatra quarter (pada) belongs to one rashi.'],
        ['How are rashi names chosen?', 'Each of the 27 nakshatras has four padas, and each pada has a starting syllable. The rashi of the birth nakshatra pada gives the lucky starting sounds for the name, for example Chu, Che, Cho, La, Li, Lu, Le, Lo and A for Mesha rashi.'],
        ...['Mesh', 'Vrishabh', 'Simha', 'Kanya'].map(k => [`Which letters are lucky for ${A.RASHI_FULL[k]} rashi?`, `${A.rashiLabel(k)} rashi (${A.RASHI_EN[k]}) names traditionally start with ${plainSyllables(k).join(', ')}.`]),
        ['Is the rashi of a name the same as my baby\'s rashi?', 'Not always. The rashi shown for a name comes from its first syllable. For a naming ceremony, families usually pick a name whose first syllable matches the baby\'s birth nakshatra pada. This is cultural guidance, not an astrological consultation.']
    ];
    const faq = faqBlock(qas);
    const itemList = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Baby names by rashi', numberOfItems: 12,
        itemListElement: A.RASHIS.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: `${A.rashiLabel(r.key)} rashi baby names`, url: abs(pagePath({ rashi: r.key }) || path) })) };
    return head({ title, description, canonical: abs(path), ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Baby names by rashi', url: abs(path), description }, bc.ld, itemList, faq.ld] }) + `
${bc.html}
<section class="hero">
  <span class="eyebrow">12 rashis · 27 nakshatras · ${names.length} names</span>
  <h1>Baby names by rashi (moon sign)</h1>
  <p class="lede">Many Indian families choose a name whose first syllable matches the baby's rashi and birth nakshatra. Pick your baby's rashi below to see its lucky starting syllables, its nakshatras and names with meanings for boys and girls.</p>
  <div class="hero-actions"><a class="btn btn-primary" href="/?rashi=mesh">Filter by rashi in the app</a><a class="btn btn-ghost" href="#rashi-table">Starting letters chart</a></div>
</section>
${adSlot('page-top', 'leaderboard', 'horizontal')}
<section class="section" aria-label="The 12 rashis"><div class="grid">
${cards}
</div></section>
<section class="section" id="rashi-table" aria-labelledby="rt-h"><h2 id="rt-h" class="section-title">Rashi starting letters chart</h2>
<p class="prose" style="font-size:.9rem">Syllables with a dot (Ḍa, Ṭa, Ṇa) are retroflex sounds, rarely spelled differently in English.</p>
<div style="overflow-x:auto">${table}</div></section>
${faq.html}
${adSlot('page-bottom', 'rectangle', 'rectangle')}
` + foot();
}

// ---------------------------------------------------------------- trust & legal pages
// About, Contact, Privacy Policy and Disclaimer: needed for user trust and for Google AdSense approval.
// Review the wording before going live; it describes how the site works today (no accounts, shortlist kept in the browser).
// Change this by hand whenever you edit the Privacy Policy or Disclaimer text (it used to change on every build).
const UPDATED = '29 November 2026';
const mail = `<a href="mailto:${esc(CONTACT_EMAIL)}">${esc(CONTACT_EMAIL)}</a>`;

const INFO_PAGES = [
    {
        path: '/about/', h1: `About ${BRAND}`,
        title: `About Us | ${BRAND}`,
        description: `${BRAND} helps Indian parents find meaningful baby names with meaning, origin, pronunciation, rashi, nakshatra and numerology.`,
        body: `
<p class="prose">${BRAND} (namesforindianbaby.com) is a free baby name finder for Indian families. We bring together ${names.length} carefully chosen names from across India's languages, regions and faiths, each with its meaning, origin, pronunciation, rashi, nakshatra and numerology.</p>
<h2 class="section-title">What you can do here</h2>
<ul class="prose">
<li>Search and filter names by gender, first letter, rashi, nakshatra, starting syllable, numerology, religion and region.</li>
<li>Hear how a name is pronounced and read where it comes from.</li>
<li>Save favourites to a shortlist and share it with family on WhatsApp.</li>
<li>Use tools like BabyName Match and the Parent Name Blender to decide together.</li>
</ul>
<h2 class="section-title">How we prepare our name information</h2>
<p class="prose">Meanings and origins are compiled from traditional and published sources and reviewed before they are added. Rashi and nakshatra are worked out from a name's first syllable using the traditional naming chart, and numerology uses the Chaldean system. Names can carry different meanings in different families and regions, so if you spot something that looks wrong, please <a href="/contact/">tell us</a>.</p>
<h2 class="section-title">Free to use</h2>
<p class="prose">${BRAND} is free and needs no account. Your shortlist stays on your own device. Read our <a href="/privacy-policy/">Privacy Policy</a> and <a href="/disclaimer/">Disclaimer</a> for details.</p>`
    },
    {
        path: '/contact/', h1: 'Contact us',
        title: `Contact Us | ${BRAND}`,
        description: `Get in touch with ${BRAND}: suggest a name, report a wrong meaning, or ask a question.`,
        body: `
<p class="prose">We'd love to hear from you. Email us at ${mail} and we'll reply as soon as we can, usually within a few working days.</p>
<h2 class="section-title">Good reasons to write</h2>
<ul class="prose">
<li><strong>Suggest a name</strong> you'd like to see on the site, with its meaning and origin if you know them.</li>
<li><strong>Report a correction:</strong> a meaning, pronunciation, rashi or spelling that looks wrong. Please include the page link.</li>
<li><strong>Privacy requests</strong> or questions about how the site works.</li>
<li><strong>Partnerships and advertising</strong> enquiries.</li>
</ul>
<p><a class="btn btn-primary" href="mailto:${esc(CONTACT_EMAIL)}?subject=${encodeURIComponent(`Message for ${BRAND}`)}">Email us</a></p>`
    },
    {
        path: '/privacy-policy/', h1: 'Privacy Policy',
        title: `Privacy Policy | ${BRAND}`,
        description: `How ${BRAND} handles your information: no accounts, your shortlist stays on your device, and how third-party services and ads work.`,
        body: `
<p class="prose"><em>Last updated: ${esc(UPDATED)}</em></p>
<p class="prose">This policy explains what information ${BRAND} (namesforindianbaby.com, "we") handles when you use the site, and the choices you have.</p>
<h2 class="section-title">Information we do not collect</h2>
<p class="prose">You don't need an account to use ${BRAND}. We don't ask for your name, email address, phone number or your baby's birth details, and we don't sell personal information.</p>
<h2 class="section-title">Information stored on your device</h2>
<p class="prose">To remember your choices, the site saves a few items in your browser's local storage: your shortlist, names you add yourself, BabyName Match results, the initials you enter for the family monogram and any birth nakshatra you select. This information stays on your device. It is not sent to us, and you can remove it at any time by clearing your browser's site data.</p>
<h2 class="section-title">Sharing</h2>
<p class="prose">When you share a name or shortlist, the site creates a link or message and hands it to the app you choose, such as WhatsApp. What happens next is covered by that app's own privacy policy.</p>
<h2 class="section-title">Third-party services</h2>
<p class="prose">To load quickly and look right, pages use fonts and icons from outside providers (Google Fonts and cdnjs). The site is hosted on Vercel. Like any website, these services receive standard technical information such as your IP address and browser type when your browser requests files from them. Pronunciation uses your browser's built-in speech feature.</p>
<h2 class="section-title">Advertising and cookies</h2>
<p class="prose">We may show ads to keep the site free. Ads are provided by third-party vendors, including Google. Google and its partners use cookies to serve ads based on your visits to this and other websites. You can opt out of personalised advertising at <a href="https://www.google.com/settings/ads" rel="nofollow noopener" target="_blank">Google Ads Settings</a>, and learn more at <a href="https://policies.google.com/technologies/ads" rel="nofollow noopener" target="_blank">How Google uses information from sites that use its services</a>. You can also block or delete cookies in your browser settings.</p>
<h2 class="section-title">Children</h2>
<p class="prose">${BRAND} is made for parents and families. It is not directed at children, and we do not knowingly collect information from children.</p>
<h2 class="section-title">Changes to this policy</h2>
<p class="prose">If we change how the site handles information, we'll update this page and the date at the top.</p>
<h2 class="section-title">Contact</h2>
<p class="prose">Questions about privacy? Email ${mail}.</p>`
    },
    {
        path: '/disclaimer/', h1: 'Disclaimer',
        title: `Disclaimer | ${BRAND}`,
        description: `Important information about the name meanings, rashi, nakshatra, numerology and tools on ${BRAND}.`,
        body: `
<p class="prose"><em>Last updated: ${esc(UPDATED)}</em></p>
<p class="prose">The information on ${BRAND} is provided for general and cultural information only. We work hard to keep it accurate, but we make no guarantees about its completeness or accuracy, and you use it at your own discretion.</p>
<h2 class="section-title">Name meanings and origins</h2>
<p class="prose">Meanings and origins are compiled from traditional and published sources. A name can have different meanings, spellings and pronunciations in different languages, regions and families.</p>
<h2 class="section-title">Rashi, nakshatra and numerology</h2>
<p class="prose">Rashi and nakshatra are worked out from the first syllable of a name using the traditional naming chart, and numerology uses the Chaldean system. This is not a personal horoscope or astrological consultation. For naming ceremonies and religious guidance, please consult your family priest or a qualified astrologer.</p>
<h2 class="section-title">Tools</h2>
<p class="prose">Results from the AI Contextual Generator, Parent Name Blender and BabyName Match are suggestions for inspiration. The Domain &amp; Social Handle Ideas tool does not check availability itself: it links to each registrar or platform so you can confirm there before relying on it.</p>
<h2 class="section-title">External links and ads</h2>
<p class="prose">The site may link to other websites and show ads from third parties. We are not responsible for the content, products or policies of those sites.</p>
<h2 class="section-title">Corrections</h2>
<p class="prose">If you find an error, email ${mail} and we'll review it.</p>`
    }
];

function infoPage(pg) {
    const bc = breadcrumbs([{ name: 'Home', path: '/' }, { name: pg.h1, path: pg.path }]);
    return head({ title: pg.title, description: pg.description, canonical: abs(pg.path),
        ld: [bc.ld, { '@context': 'https://schema.org', '@type': pg.path === '/about/' ? 'AboutPage' : pg.path === '/contact/' ? 'ContactPage' : 'WebPage', name: pg.h1, url: abs(pg.path), description: pg.description }] }) + `
${bc.html}
<article class="section info-page">
<h1>${esc(pg.h1)}</h1>
${pg.body}
</article>
` + foot();
}

// 404 page: Vercel serves /404.html automatically for unknown URLs. Kept out of search results with noindex.
function notFoundPage() {
    return head({ title: `Page not found | ${BRAND}`, description: 'This page could not be found.', canonical: abs('/404.html'), robots: 'noindex, follow' }) + `
<section class="hero" style="text-align:center">
<span class="eyebrow">Error 404</span>
<h1>We couldn't find that page</h1>
<p class="lede" style="margin-left:auto;margin-right:auto">The link may be old or mistyped. Try the name finder, or browse our name lists below.</p>
<div class="hero-actions" style="justify-content:center"><a class="btn btn-primary" href="/">Open the name finder</a><a class="btn btn-ghost" href="/baby-names/">All baby name lists</a></div>
</section>
` + foot();
}

// ---------------------------------------------------------------- write everything
function safeRemove(rel) {
    const target = path.resolve(ROOT, rel);
    if (!target.startsWith(ROOT + path.sep)) throw new Error(`Refusing to delete outside project: ${target}`);
    fs.rmSync(target, { recursive: true, force: true });
}
function write(rel, content) {
    const target = path.join(ROOT, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
}

safeRemove('baby-names');
safeRemove('name');

names.forEach(n => write(path.join(A.namePath(n), 'index.html'), namePage(n)));
pages.forEach(pg => write(path.join(pg.path, 'index.html'), categoryPage(pg)));
write('baby-names/index.html', hubPage());
write('baby-names/rashi/index.html', rashiHubPage());
INFO_PAGES.forEach(pg => write(path.join(pg.path, 'index.html'), infoPage(pg)));
write('404.html', notFoundPage());

const urls = ['/', '/baby-names/', A.RASHI_INDEX_PATH, ...pages.map(p => p.path), ...names.map(n => A.namePath(n)), ...INFO_PAGES.map(p => p.path)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${esc(abs(u))}</loc><lastmod>${LASTMOD}</lastmod></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *
Allow: /
Disallow: /scripts/
Disallow: /.claude/

Sitemap: ${SITE}/sitemap.xml
`);
write('assets/js/seo-pages.js', `// Generated by scripts/build-seo.mjs: category pages that exist as static HTML (used for canonical links).\nconst SEO_PAGES = ${JSON.stringify(pages.map(p => p.path))};\n`);

// Refresh the A–Z directory inside index.html
const indexPath = path.join(ROOT, 'index.html');
const indexHtml = fs.readFileSync(indexPath, 'utf8');
const re = /(<!-- SEO-DIRECTORY:START[^>]*-->)[\s\S]*?(<!-- SEO-DIRECTORY:END -->)/;
if (!re.test(indexHtml)) throw new Error('SEO-DIRECTORY markers not found in index.html');
fs.writeFileSync(indexPath, indexHtml.replace(re, (_, a, b) => `${a}\n    ${directoryApp()}\n    ${b}`), 'utf8');

// Cache-busting: add ?v=<content hash> to every assets/*.js|css reference, so browsers never pair a new page
// with an old cached script (vercel.json caches /assets for up to a day). Runs last, after all files are written.
{
    const crypto = await import('node:crypto');
    const hashOf = new Map();
    const versionFor = (rel) => {
        if (!hashOf.has(rel)) {
            const file = path.join(ROOT, rel);
            hashOf.set(rel, fs.existsSync(file) ? crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 10) : null);
        }
        return hashOf.get(rel);
    };
    const htmlFiles = [];
    (function walk(dir) {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            if (['.git', 'node_modules', 'scripts', '.claude', 'dist', 'data', 'tests'].includes(e.name)) continue;
            const p = path.join(dir, e.name);
            if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) htmlFiles.push(p);
        }
    })(ROOT);
    let stamped = 0;
    for (const file of htmlFiles) {
        const before = fs.readFileSync(file, 'utf8');
        const after = before.replace(/((?:src|href)=")(\/?)(assets\/(?:js|css)\/[\w./-]+\.(?:js|css))(?:\?v=[\w]+)?"/g, (m, attr, slash, rel) => {
            const v = versionFor(rel);
            return v ? `${attr}${slash}${rel}?v=${v}"` : m;
        });
        if (after !== before) { fs.writeFileSync(file, after, 'utf8'); stamped++; }
    }
    console.log(`Asset versions:    ${hashOf.size} files stamped into ${stamped} changed pages`);
}

const count = f => pages.filter(f).length;
console.log(`Site: ${SITE}`);
console.log(`Name pages:        ${names.length}`);
console.log(`Collection pages:  ${pages.length} (gender ${count(p => dims(p.f) === 1 && p.f.gender)}, letter ${count(p => p.f.letter)}, culture ${count(p => p.f.religion && !p.f.letter)}, region ${count(p => p.f.region && !p.f.letter)}, style ${count(p => p.f.vibe && !p.f.letter)}, rashi ${count(p => p.f.rashi)}, nakshatra ${count(p => p.f.nakshatra)})`);
console.log(`Info pages:        ${INFO_PAGES.length} + 404.html (contact email: ${CONTACT_EMAIL})`);
console.log(`Sitemap URLs:      ${urls.length}`);
