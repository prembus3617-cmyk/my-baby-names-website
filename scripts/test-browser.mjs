#!/usr/bin/env node
/**
 * Browser tests (Playwright): the real app in Chrome, desktop and phone sizes.
 *
 *   npm run test:browser                  (first time: npm install && npx playwright install chromium)
 *   SITE_DIR=dist npm run test:browser    test the deploy output instead of the project folder
 *   CHROME_PATH=/path/to/chrome ...       use an installed Chrome instead of Playwright's
 *
 * Covers: start-up without script errors, paging (48 + Load more), every name's popup, every way of adding and
 * removing filters (all names must come back), tabs and tools, shared/deep links, the 404 page, name pages,
 * and the phone layout (no sideways scrolling, filter drawer).
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { console.log('Browser tests skipped: Playwright is not installed (run: npm install && npx playwright install chromium).'); process.exit(0); }

const PORT = 5600 + Math.floor(Math.random() * 300);
const BASE = `http://localhost:${PORT}`;
const server = spawn(process.execPath, [path.join(ROOT, 'scripts/preview.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));

const results = [];
const test = async (name, fn) => {
    try { const detail = await fn(); results.push([true, name]); console.log(`  ✓ ${name}${detail ? ` (${detail})` : ''}`); }
    catch (e) { results.push([false, name]); console.log(`  ✗ ${name}\n      ${String(e.message).split('\n')[0]}`); }
};
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
// Fonts and icons come from outside providers; tests don't depend on them
const OFFSITE = /fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|googlesyndication|google-analytics/;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
async function openApp(viewport = { width: 1366, height: 900 }, url = '/') {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text()); });
    await page.route(OFFSITE, (r) => r.abort());
    await page.goto(BASE + url, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelectorAll('#names-grid article').length > 0, null, { timeout: 15000 });
    return { page, ctx, errors };
}

console.log(`Browser tests (${process.env.SITE_DIR || 'project folder'})`);
try {
    const { page, ctx, errors } = await openApp();
    const total = await page.evaluate(() => indianBabyNames.length);

    await test('app starts without script errors', async () => { expect(!errors.length, errors.join(' | ')); return `${total} names`; });

    await test('shows the first 48 names, Load more adds the rest', async () => {
        const first = await page.locator('#names-grid article').count();
        expect(first === Math.min(48, total), `expected 48 cards at first, got ${first}`);
        expect((await page.locator('#results-count').innerText()).includes(String(total)), 'results count should show the total');
        let guard = 0;
        while (await page.locator('#load-more-btn').isVisible() && guard++ < 500) await page.locator('#load-more-btn').click();
        const all = await page.locator('#names-grid article').count();
        expect(all === total, `after Load more: ${all} of ${total}`);
        expect(!(await page.locator('#load-more-wrap').isVisible()), 'Load more should hide when everything is shown');
        return `${guard} clicks`;
    });

    await test('every name opens its popup with all details', () => page.evaluate(() => {
        history.replaceState = () => {}; history.pushState = () => {}; // Chrome limits address updates to 100 per 10 s
        const $ = (id) => document.getElementById(id); const bad = [];
        for (const n of indianBabyNames) {
            openModal(n.id);
            const v = { name: $('modal-name').innerText.trim(), meaning: $('modal-meaning').innerText.trim(), rashi: $('modal-fact-rashi').innerText.trim(), nak: $('modal-fact-nakshatra').innerText.trim(), first: $('mono-2').value };
            if (v.name !== n.name || !v.meaning || v.rashi === '—' || v.nak === '—' || v.first !== n.name[0].toUpperCase()) bad.push(n.name);
            closeModal();
        }
        if (bad.length) throw new Error('problems: ' + bad.slice(0, 10).join(', '));
        return `${indianBabyNames.length} names`;
    }));

    await test('removing any filter brings back all names', () => page.evaluate(() => {
        const $ = (id) => document.getElementById(id); const T = indianBabyNames.length; const bad = []; let n = 0;
        const count = () => Number(($('results-count').innerText.match(/\d+/) || [0])[0]);
        const sel = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); };
        const inp = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input')); };
        const click = (s) => document.querySelector(s).click();
        const t = (label, fn) => { resetFilters(); fn(); n++; if (count() !== T) bad.push(`${label}: ${count()} of ${T}`); };
        for (const id of ['filter-gender', 'filter-origin', 'filter-rashi', 'filter-nakshatra', 'filter-numerology', 'filter-religion', 'filter-region'])
            for (const o of [...$(id).options].filter((o) => o.value !== 'all')) t(`${id}=${o.value}`, () => { sel(id, o.value); sel(id, 'all'); });
        t('search', () => { inp('search-input', 'aar'); inp('search-input', ''); });
        t('typed syllable', () => { inp('filter-syllable', 'Ka'); inp('filter-syllable', ''); });
        for (const m of ['min', 'max', 'exact']) t(`length ${m} 5 cleared`, () => { sel('filter-length-mode', m); inp('filter-length', '5'); inp('filter-length', ''); });
        t('length via its clear button', () => { inp('filter-length', '4'); setNameLength(''); });
        for (const g of ['Boy', 'Girl', 'Unisex']) { t(`gender ${g}/All`, () => { click('#qg-' + g); click('#qg-all'); }); t(`gender ${g} twice`, () => { click('#qg-' + g); click('#qg-' + g); }); }
        for (const b of [...document.querySelectorAll('.vibe-chip')].filter((b) => b.id !== 'vibe-all')) { const s = `[id="${b.id}"]`; t(`${b.id}/All`, () => { click(s); click('#vibe-all'); }); t(`${b.id} twice`, () => { click(s); click(s); }); }
        for (const b of document.querySelectorAll('#alphabet-bar .alpha-btn:not(:disabled):not(#alpha-all)')) { t(`${b.id}/All`, () => { click('#' + b.id); click('#alpha-all'); }); t(`${b.id} twice`, () => { click('#' + b.id); click('#' + b.id); }); }
        for (const c of document.querySelectorAll('.syl-chip:not(.hidden)')) { const s = `.syl-chip[data-syl="${c.dataset.syl}"]`; t(`chip ${c.dataset.syl} twice`, () => { click(s); click(s); }); }
        for (const r of [...$('filter-rashi').options].filter((o) => o.value !== 'all').map((o) => o.value))
            t(`rashi ${r} + strip syllable`, () => { sel('filter-rashi', r); document.querySelector('#astro-hint button.astro-syl')?.click(); sel('filter-rashi', 'all'); });
        t('everything then Reset', () => { sel('filter-rashi', 'Mesh'); click('#qg-Girl'); click('#alpha-A'); inp('search-input', 'a'); resetFilters(); });
        t('empty-state Reset', () => { inp('search-input', 'zzqx'); document.querySelector('#empty-state button').click(); });
        if (bad.length) throw new Error(bad.slice(0, 8).join(' | '));
        return `${n} paths`;
    }));

    await test('name length filter: at least / at most / exactly, trimmed, blank names safe', () => page.evaluate(() => {
        const $ = (id) => document.getElementById(id); const bad = [];
        const len = (n) => n.name.trim().length;
        const want = { min: (l, n) => l >= n, max: (l, n) => l <= n, exact: (l, n) => l === n };
        for (const m of ['min', 'max', 'exact']) for (const n of [1, 3, 5, 7, 9, 30]) {
            resetFilters(); setNameLength(String(n), m);
            const expected = indianBabyNames.filter((x) => want[m](len(x), n)).length;
            if (pagedList.length !== expected) bad.push(`${m} ${n}: ${pagedList.length} shown, expected ${expected}`);
            if (pagedList.some((x) => !want[m](len(x), n))) bad.push(`${m} ${n}: wrong length shown`);
        }
        resetFilters(); setNameLength('5', 'exact');
        if ($('filter-count').innerText !== '1') bad.push('filter badge shows ' + $('filter-count').innerText);
        for (const junk of ['0', '-2', '2.5', '99', 'abc']) { $('filter-length').value = junk; handleSearch(); if (pagedList.length !== indianBabyNames.length) bad.push(`"${junk}" should be ignored`); }
        // trimming and blank / missing names
        if (!matchesNameLength({ name: '  Aarav  ' }, { mode: 'exact', n: 5 })) bad.push('spaces around a name are counted');
        for (const x of [{ name: '   ' }, { name: '' }, {}, null, { name: 42 }]) if (matchesNameLength(x, { mode: 'max', n: 30 })) bad.push('blank/missing name matched: ' + JSON.stringify(x));
        if (!matchesNameLength({}, null)) bad.push('no length rule should let every name through');
        resetFilters();
        if (bad.length) throw new Error(bad.slice(0, 6).join(' | '));
        return '18 rules';
    }));

    await test('name length is kept in shareable links (?len= / ?minlen= / ?maxlen=)', async () => {
        // fresh page: Chrome limits how often one page may update its address, and the tests above update it hundreds of times
        await page.goto(BASE + '/?minlen=7&gender=girl');
        await page.waitForFunction(() => document.querySelectorAll('#names-grid article').length > 0);
        const r = await page.evaluate(() => {
            const out = { mode: document.getElementById('filter-length-mode').value, value: document.getElementById('filter-length').value,
                ok: pagedList.every((n) => n.name.trim().length >= 7 && n.gender === 'Girl'), shown: pagedList.length };
            setNameLength('4', 'max'); out.max = location.search;
            setNameLength('5', 'exact'); out.exact = location.search;
            resetFilters(); out.cleared = location.search;
            return out;
        });
        expect(r.mode === 'min' && r.value === '7' && r.ok && r.shown > 0, 'link ?minlen=7 not applied: ' + JSON.stringify(r));
        expect(/maxlen=4/.test(r.max) && /(^|[?&])len=5/.test(r.exact) && !/len/.test(r.cleared), 'links: ' + [r.max, r.exact, r.cleared].join(' '));
        return `${r.shown} girl names with 7+ letters`;
    });

    await test('every tab and tool works', () => page.evaluate(() => {
        const $ = (id) => document.getElementById(id); const bad = [];
        for (const id of ['match', 'ai-gen', 'availability', 'combiner', 'heritage', 'favorites', 'explore']) { switchTab(id); if ($('tab-' + id).classList.contains('hidden')) bad.push('tab ' + id); }
        switchTab('availability'); $('check-name-input').value = 'Aarna'; checkIndianDigitalAvailability(); if ($('domain-list').children.length < 4) bad.push('domain ideas');
        switchTab('combiner'); $('parent1-name').value = 'Rajesh'; $('parent2-name').value = 'Priya'; blendIndianNames(); if (!$('combined-list').children.length) bad.push('name blender');
        switchTab('explore');
        if (bad.length) throw new Error(bad.join(', '));
    }));

    await test('Browse by rashi: 12 buttons filter the names and tap again to clear', () => page.evaluate(() => {
        const btns = [...document.querySelectorAll('#rashi-strip .rashi-btn')];
        if (btns.length !== 12) throw new Error(`${btns.length} rashi buttons`);
        const all = document.querySelectorAll('#names-grid > *').length;
        const bad = [];
        for (const b of btns) {
            const key = b.dataset.rashi, want = +(b.textContent.match(/(\d+) names/) || [])[1];
            tapRashi(key);
            const shown = pagedList.length;
            if (document.getElementById('filter-rashi').value !== key) bad.push(key + ' not selected');
            if (b.getAttribute('aria-pressed') !== 'true') bad.push(key + ' not highlighted');
            if (shown !== want) bad.push(`${key}: ${shown} shown, button says ${want}`);
            if (pagedList.some(n => getProfile(n).rashi !== key)) bad.push(key + ' shows other rashis');
            tapRashi(key);
            if (document.getElementById('filter-rashi').value !== 'all') bad.push(key + ' did not clear');
        }
        if (document.querySelectorAll('#names-grid > *').length !== all) bad.push('grid not restored');
        if (bad.length) throw new Error(bad.slice(0, 6).join(' | '));
        return '12 rashis';
    }));

    await test('AI tool: rashi and nakshatra dropdowns return real matching names', async () => {
        await page.evaluate(() => { switchTab('ai-gen'); const r = document.getElementById('ai-rashi'); r.value = 'Simha'; syncAiNakshatra(); generateAiIndianNames(); });
        await page.waitForTimeout(1100);
        const r = await page.evaluate(() => ({
            naks: [...document.getElementById('ai-nakshatra').options].map(o => o.value).filter(Boolean),
            cards: [...document.querySelectorAll('#ai-results-grid h4')].map(h => h.textContent.trim()),
            note: document.getElementById('ai-astro-note').textContent,
        }));
        const wrong = await page.evaluate((names) => names.filter(nm => { const n = indianBabyNames.find(x => x.name === nm); return !n || getProfile(n).rashi !== 'Simha'; }), r.cards);
        await page.evaluate(() => { showAiMatchesInExplore(); });
        const explore = await page.evaluate(() => ({ rashi: document.getElementById('filter-rashi').value, visible: !document.getElementById('tab-explore').classList.contains('hidden') }));
        await page.evaluate(() => { resetFilters(); handleSearch(); document.getElementById('ai-rashi').value = ''; syncAiNakshatra(); });
        expect(r.naks.join() === 'Magha,Purva Phalguni,Uttara Phalguni', 'nakshatras for Simha: ' + r.naks.join());
        expect(r.cards.length === 4 && !wrong.length, 'cards: ' + r.cards.join(', '));
        expect(/match Simha rashi/.test(r.note), 'note: ' + r.note);
        expect(explore.rashi === 'Simha' && explore.visible, 'See all did not open Explore filtered');
        return r.cards.join(', ');
    });

    await test('Add-to-shortlist link from a name page adds the name', async () => {
        await page.evaluate(() => localStorage.removeItem('aarambh_favs'));
        await page.goto(BASE + '/#add=Aarna'); await page.reload();
        await page.locator('#name-modal').waitFor({ state: 'visible', timeout: 8000 });
        const favs = await page.evaluate(() => JSON.parse(localStorage.getItem('aarambh_favs') || '[]').map((f) => f.name));
        await page.evaluate(() => localStorage.removeItem('aarambh_favs'));
        expect(favs.includes('Aarna'), 'Aarna not in the shortlist');
    });
    await test('no script errors during the tests', async () => { expect(!errors.length, errors.slice(0, 3).join(' | ')); });
    await ctx.close();

    await test('missing pages show the friendly 404 page', async () => {
        const p = await browser.newPage(); const res = await p.goto(BASE + '/no-such-page-' + Date.now() + '/');
        const text = await p.locator('body').innerText(); await p.close();
        expect(res.status() === 404 && /couldn.t find/i.test(text), `status ${res.status()}`);
    });
    await test('name pages load with their details', async () => {
        const p = await browser.newPage(); await p.route(OFFSITE, (r) => r.abort());
        const res = await p.goto(BASE + '/name/aarav/'); const h1 = (await p.locator('h1').innerText()).trim(); await p.close();
        expect(res.status() === 200 && h1 === 'Aarav', `status ${res.status()}, h1 "${h1}"`);
    });

    const mobile = await openApp({ width: 390, height: 844 });
    await test('phone: no sideways scrolling, filter drawer opens and applies', async () => {
        const overflow = await mobile.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow <= 1, `page is ${overflow}px wider than the screen`);
        await mobile.page.locator('button[onclick^="openFilters"]:visible').first().click();
        expect(await mobile.page.evaluate(() => document.getElementById('filter-panel').classList.contains('open')), 'drawer did not open');
        await mobile.page.locator('#drawer-apply').click();
        expect(!(await mobile.page.evaluate(() => document.getElementById('filter-panel').classList.contains('open'))), 'drawer did not close');
        expect(!mobile.errors.length, mobile.errors.join(' | '));
    });
    await mobile.ctx.close();
} finally {
    await browser.close();
    server.kill();
}
const failed = results.filter(([ok]) => !ok).length;
console.log(failed ? `\n${failed} browser test(s) failed.` : `\nAll ${results.length} browser tests passed.`);
process.exitCode = failed ? 1 : 0;
