// Aarambh Names app: State, safe-output helpers, filter option lists and start-up.
// Classic script (shared global scope); loaded by index.html in this order:
// core.js, explore.js, url-state.js, tools.js, shortlist.js, name-modal.js

// Name dataset lives in assets/js/names-data.js (shared with the SEO page generator)

// Load custom added names from localStorage if available
let customSavedNames = JSON.parse(localStorage.getItem('aarambh_custom_names')) || [];
let indianBabyNames = [...defaultIndianBabyNames, ...customSavedNames];

// State Management
let favorites = JSON.parse(localStorage.getItem('aarambh_favs')) || [];
let mutualMatches = JSON.parse(localStorage.getItem('aarambh_matches')) || [];
let globalDadInit = localStorage.getItem('aarambh_dad_init') || "O";
let globalMiddleInit = (localStorage.getItem('aarambh_middle_init') || '').replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase();
// Monogram: father · first-name · middle-name initials; the middle one is optional and skipped when empty
const monogramParts = first => [globalDadInit, first, globalMiddleInit].filter(Boolean);
let currentAlphabet = 'all';
let swiperIndex = 0;
let activeTab = 'explore';
let currentVibe = 'all';
let currentModalName = null;

// Safe-output helpers: escape text for innerHTML, and quote strings passed into inline onclick handlers
function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function jsArg(str) {
    return escapeHtml(JSON.stringify(String(str ?? '')));
}

// Naming engine (Rashi, Nakshatra, Numerology, culture) lives in assets/js/naming-engine.js

// Option lists (with live counts) for the cultural filters and the compatibility picker
function populateCulturalFilters() {
    const tally = { rashi: {}, nak: {}, num: {}, rel: {}, reg: {} };
    const inc = (obj, k) => { if (k) obj[k] = (obj[k] || 0) + 1; };
    indianBabyNames.forEach(item => {
        const p = getProfile(item);
        inc(tally.rashi, p.rashi); inc(tally.nak, p.nakshatra); inc(tally.num, p.numerology);
        p.religions.forEach(r => inc(tally.rel, r)); p.regions.forEach(r => inc(tally.reg, r));
    });
    const fill = (id, anyLabel, opts) => {
        const sel = document.getElementById(id);
        if (!sel) return;
        const prev = sel.value || 'all';
        sel.innerHTML = `<option value="all">${escapeHtml(anyLabel)}</option>` +
            opts.map(([v, label]) => `<option value="${escapeHtml(v)}">${escapeHtml(label)}</option>`).join('');
        sel.value = prev;
        if (sel.value !== prev) sel.value = 'all';
    };
    fill('filter-rashi', 'Any rashi', RASHIS.map(r => [r.key, `${r.sym ? r.sym + ' ' : ''}${r.key} · ${r.en} (${tally.rashi[r.key] || 0})`]));
    fill('filter-nakshatra', 'Any nakshatra', NAKSHATRAS.map(([n]) => [n, `${n} (${tally.nak[n] || 0})`]));
    nakTally = tally.nak; nakOptionsFor = null; syncNakshatraOptions();
    fill('filter-numerology', 'Any number', Object.keys(NUMEROLOGY).map(n => [n, `${n} · ${NUMEROLOGY[n].planet} (${tally.num[n] || 0})`]));
    fill('filter-religion', 'All cultures', RELIGIONS.map(r => [r, `${r} (${tally.rel[r] || 0})`]));
    fill('filter-region', 'All regions', REGIONS.map(r => [r, `${r} (${tally.reg[r] || 0})`]));

    const compat = document.getElementById('compat-nakshatra');
    if (compat && !compat.options.length) {
        compat.innerHTML = `<option value="">Select birth nakshatra…</option>` +
            NAKSHATRAS.map(([n, padas]) => `<option value="${escapeHtml(n)}">${escapeHtml(n)} (${escapeHtml([...new Set(padas.map(p => p[1]))].join(' / '))})</option>`).join('');
        compat.value = localStorage.getItem('aarambh_birth_nakshatra') || '';
    }
}

// Initialize App on Load
window.addEventListener('DOMContentLoaded', () => {
    initAlphabetBar();
    initRashiStrip();
    initAiAstro();
    populateCulturalFilters();
    applyUrlState();   // applies ?gender=…&letter=… etc., then renders the grid
    updateFavBadge();
    initSwiperCard();
    selectIndianHeritage('Sanskrit / Vedic');
    openNameFromHash();
});
// Arrow wrapper: openNameFromHash lives in name-modal.js, which loads after this file
window.addEventListener('hashchange', () => openNameFromHash());
