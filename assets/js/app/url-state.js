// Aarambh Names app: Address-bar state, page titles, themes, syllables, shared lists and Reset.
// Classic script (shared global scope); loaded by index.html in this order:
// core.js, explore.js, url-state.js, tools.js, shortlist.js, name-modal.js

// ---------------- SEO: URL <-> filter state, dynamic titles ----------------
let lastResults = [];
let urlStateReady = false;   // don't rewrite the URL until the incoming URL has been applied
const DEFAULT_SEO = {
    title: document.title,
    description: document.getElementById('meta-description').content
};
const TAB_TITLES = {
    match: 'BabyName Match: Swipe Baby Names with Your Partner',
    'ai-gen': 'AI Indian Baby Name Generator: Epics, Nature & Nakshatra',
    availability: 'Baby Name Domain & Instagram Handle Ideas',
    heritage: 'Indian Naming Traditions: Heritage & Roots Hub',
    combiner: 'Parent Name Blender: Combine Mother & Father Names',
    favorites: 'Your Baby Name Shortlist'
};
const selVal = id => { const el = document.getElementById(id); return el && el.value !== 'all' ? el.value : null; };

function currentCategoryFilters() {
    return {
        gender: selVal('filter-gender'),
        letter: currentAlphabet === 'all' ? null : currentAlphabet,
        religion: selVal('filter-religion'),
        region: selVal('filter-region'),
        vibe: (currentVibe === 'all' || currentVibe === 'Newly Added') ? null : currentVibe,
        rashi: selVal('filter-rashi'),
        nakshatra: selVal('filter-nakshatra')
    };
}
function hasNonCategoryFilters() {
    return !!(selVal('filter-origin') || selVal('filter-numerology') || currentVibe === 'Newly Added' ||
        (document.getElementById('filter-syllable')?.value || '').trim() || getLengthFilter() ||
        document.getElementById('search-input').value.trim());
}

function setHeadMeta({ title, description, canonical }) {
    document.title = title;
    document.getElementById('meta-description').setAttribute('content', description);
    document.getElementById('og-title').setAttribute('content', title.replace(/ \| Aarambh Names$/, ''));
    document.getElementById('og-description').setAttribute('content', description);
    document.getElementById('og-url').setAttribute('content', canonical);
    document.getElementById('canonical-link').setAttribute('href', canonical);
}

function updateSeoState() {
    if (currentModalName) return; // the open name keeps its own title
    const home = `${SITE_URL}/`;
    if (activeTab !== 'explore') {
        setHeadMeta({ title: `${TAB_TITLES[activeTab] || 'Indian Baby Names'} | ${SITE_NAME}`, description: DEFAULT_SEO.description, canonical: home });
        return;
    }
    const f = currentCategoryFilters();
    const anyCategory = Object.values(f).some(Boolean);
    const query = document.getElementById('search-input').value.trim();
    let meta = { title: DEFAULT_SEO.title, description: DEFAULT_SEO.description, canonical: home };
    if (anyCategory && !hasNonCategoryFilters()) {
        const d = describeFilters(f, lastResults.length, lastResults.slice(0, 3).map(n => n.name));
        const path = categoryPath(f);
        const published = path && typeof SEO_PAGES !== 'undefined' && SEO_PAGES.includes(path);
        meta = { title: d.title, description: d.description, canonical: published ? SITE_URL + path : home };
    } else if (query) {
        meta.title = `“${query}”: Indian Baby Names Search | ${SITE_NAME}`;
    } else if (anyCategory || hasNonCategoryFilters()) {
        meta.title = `${lastResults.length} Indian Baby Names: Filtered Results | ${SITE_NAME}`;
    }
    setHeadMeta(meta);
}

function setNameSeo(item) {
    const p = getProfile(item);
    setHeadMeta({
        title: `${item.name}: Name Meaning, Rashi, Nakshatra & Numerology | ${SITE_NAME}`,
        description: `${item.name} means “${item.meaning}”. ${item.gender} name of ${item.origin} origin${p.rashi ? `, ${p.rashi} rashi, ${p.nakshatra} nakshatra, numerology ${p.numerology}` : ''}.`.slice(0, 160),
        canonical: SITE_URL + namePath(item)
    });
}

// Filter state -> clean query string (?gender=boy&letter=a&culture=hindu …)
function syncUrlFromState() {
    if (!urlStateReady) return;
    const p = new URLSearchParams();
    const q = document.getElementById('search-input').value.trim();
    if (q) p.set('q', q);
    const g = selVal('filter-gender'); if (g) p.set('gender', g.toLowerCase());
    if (currentAlphabet !== 'all') p.set('letter', currentAlphabet.toLowerCase());
    [['filter-religion', 'culture'], ['filter-region', 'region'], ['filter-rashi', 'rashi'], ['filter-nakshatra', 'nakshatra'], ['filter-origin', 'origin']]
        .forEach(([id, key]) => { const v = selVal(id); if (v) p.set(key, seoSlug(v)); });
    const num = selVal('filter-numerology'); if (num) p.set('number', num);
    if (currentVibe === 'Newly Added') p.set('theme', 'trending');
    else if (currentVibe !== 'all' && STYLE_SLUGS[currentVibe]) p.set('theme', STYLE_SLUGS[currentVibe].slug);
    const syl = (document.getElementById('filter-syllable')?.value || '').trim(); if (syl) p.set('akshara', syl.toLowerCase());
    const lenF = getLengthFilter(); if (lenF) p.set({ min: 'minlen', max: 'maxlen', exact: 'len' }[lenF.mode], lenF.n);
    if (document.getElementById('sort-by').value === 'alphabetical') p.set('sort', 'az');
    if (sharedNames) p.set('names', [...sharedNames].join(','));
    if (activeTab !== 'explore') p.set('tab', activeTab);
    const qs = p.toString();
    const url = location.pathname + (qs ? '?' + qs : '') + location.hash;
    if (url !== location.pathname + location.search + location.hash) {
        try { history.replaceState(null, '', url); } catch (e) {}
    }
}

// Query string -> filter state (applied once on load, then a single search)
function applyUrlState() {
    const p = new URLSearchParams(location.search);
    const matchOption = (id, slug) => {
        const el = document.getElementById(id);
        if (!el || !slug) return;
        const opt = [...el.options].find(o => o.value !== 'all' && seoSlug(o.value) === slug.toLowerCase());
        if (opt) el.value = opt.value;
    };
    if (p.get('q')) document.getElementById('search-input').value = p.get('q');
    const g = { boy: 'Boy', girl: 'Girl', unisex: 'Unisex' }[(p.get('gender') || '').toLowerCase()];
    if (g) {
        document.getElementById('filter-gender').value = g;
        ['all', 'Boy', 'Girl', 'Unisex'].forEach(x => document.getElementById(`qg-${x}`)?.classList.toggle('is-active', x === g));
    }
    const letter = (p.get('letter') || '').toUpperCase();
    if (/^[A-Z]$/.test(letter)) {
        currentAlphabet = letter;
        document.querySelectorAll('.alpha-btn').forEach(b => b.classList.toggle('is-active', b.id === `alpha-${letter}`));
    }
    matchOption('filter-religion', p.get('culture'));
    matchOption('filter-region', p.get('region'));
    matchOption('filter-rashi', p.get('rashi'));
    matchOption('filter-nakshatra', p.get('nakshatra'));
    matchOption('filter-origin', p.get('origin'));
    matchOption('filter-numerology', p.get('number'));
    const theme = (p.get('theme') || '').toLowerCase();
    const vibe = theme === 'trending' ? 'Newly Added' : Object.keys(STYLE_SLUGS).find(k => STYLE_SLUGS[k].slug === theme);
    if (vibe) {
        currentVibe = vibe;
        document.querySelectorAll('.vibe-chip').forEach(b => b.classList.toggle('is-active', b.id === `vibe-${vibe}`));
    }
    if (p.get('akshara')) document.getElementById('filter-syllable').value = p.get('akshara').slice(0, 6);
    const lenKey = ['len', 'minlen', 'maxlen'].find(k => /^\d{1,2}$/.test(p.get(k) || ''));
    if (lenKey) {
        document.getElementById('filter-length-mode').value = { len: 'exact', minlen: 'min', maxlen: 'max' }[lenKey];
        document.getElementById('filter-length').value = p.get(lenKey);
    }
    if (p.get('sort') === 'az') document.getElementById('sort-by').value = 'alphabetical';
    if (p.get('names')) {
        const wanted = p.get('names').split(',').map(s => seoSlug(s)).filter(Boolean).slice(0, 50);
        const known = wanted.filter(w => indianBabyNames.some(n => seoSlug(n.name) === w));
        if (known.length) setSharedNames(known);
    }

    urlStateReady = true;
    const hasFilters = [...p.keys()].some(k => k !== 'tab');
    if (hasFilters) handleSearch(); else { renderNames(indianBabyNames); lastResults = indianBabyNames; }
    const tab = p.get('tab');
    if (tab && document.getElementById(`tab-${tab}`) && tab !== 'explore') switchTab(tab);
}

function filterByVibe(vibe) {
    currentVibe = vibe;
    document.querySelectorAll('.vibe-chip').forEach(btn => {
        const on = btn.id === `vibe-${vibe}`;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on);
    });
    handleSearch();
}

// Tapping an active theme, letter or gender button again removes that filter
function tapVibe(v) { filterByVibe(v !== 'all' && currentVibe === v ? 'all' : v); }
function tapLetter(l) { filterByAlphabet(l !== 'all' && currentAlphabet === l ? 'all' : l); }
function tapGender(g) { quickFilterGender(g !== 'all' && document.getElementById('filter-gender').value === g ? 'all' : g); }

// Starting-syllable chips: tap to set, tap again to clear.
// A syllable picked from the rashi/nakshatra strip is cleared again when that rashi/nakshatra is removed.
let sylFromHint = false;
function setSyllable(syl, fromHint) {
    const input = document.getElementById('filter-syllable');
    input.value = (input.value.trim().toLowerCase() === syl.toLowerCase()) ? '' : syl;
    sylFromHint = !!fromHint && input.value !== '';
    handleSearch();
}

// ---------------- Shared shortlist links (?names=shivansh,aadhya) ----------------
let sharedNames = null;
function setSharedNames(list) {
    sharedNames = list && list.length ? new Set(list) : null;
    const banner = document.getElementById('shared-banner');
    banner.classList.toggle('hidden', !sharedNames);
    banner.classList.toggle('flex', !!sharedNames);
    if (sharedNames) document.getElementById('shared-banner-count').innerText = `${sharedNames.size} name${sharedNames.size === 1 ? '' : 's'} shown below.`;
}
function clearSharedNames() {
    setSharedNames(null);
    handleSearch();
}
function saveSharedToShortlist() {
    if (!sharedNames) return;
    let added = 0;
    indianBabyNames.forEach(n => {
        if (sharedNames.has(seoSlug(n.name)) && !favorites.some(f => f.id === n.id)) { favorites.push(n); added++; }
    });
    localStorage.setItem('aarambh_favs', JSON.stringify(favorites));
    updateFavBadge();
    handleSearch();
    showToast(added ? `Saved ${added} name${added === 1 ? '' : 's'} to your shortlist ❤` : 'These names are already in your shortlist');
}
function shortlistShareUrl() {
    const names = favorites.map(f => seoSlug(f.name)).filter(Boolean).slice(0, 50).join(',');
    return `${SITE_URL}/?names=${names}`;
}

function resetFilters() {
    if (sharedNames) setSharedNames(null);
    ['filter-rashi', 'filter-nakshatra', 'filter-numerology', 'filter-religion', 'filter-region'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = 'all';
    });
    const sylInput = document.getElementById('filter-syllable'); if (sylInput) sylInput.value = '';
    sylFromHint = false;
    const lenInput = document.getElementById('filter-length'); if (lenInput) lenInput.value = '';
    const lenMode = document.getElementById('filter-length-mode'); if (lenMode) lenMode.value = 'min';
    document.getElementById('search-input').value = '';
    document.getElementById('filter-gender').value = 'all';
    quickFilterGender('all');
    document.getElementById('filter-origin').value = 'all';
    filterByAlphabet('all');
    filterByVibe('all');
}
