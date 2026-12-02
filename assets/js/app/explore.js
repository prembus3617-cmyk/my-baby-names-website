// Aarambh Names app: Explore: audio, A-Z bar, filters, nakshatra/syllable strip, cards, symbols, tabs, paging and search.
// Classic script (shared global scope); loaded by index.html in this order:
// core.js, explore.js, url-state.js, tools.js, shortlist.js, name-modal.js

// Audio Speech Synthesis Functionality
function playAudioPronunciation(nameText) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(nameText);
        utterance.lang = 'en-IN';
        utterance.rate = 0.85;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
        showToast(`🔊 Playing pronunciation for "${nameText}"`);
    } else {
        showToast("Audio speech synthesis is not supported on your browser.");
    }
}

// Build A-Z Alphabet Bar dynamically
function initAlphabetBar() {
    const bar = document.getElementById('alphabet-bar');
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    bar.innerHTML = `<button type="button" onclick="tapLetter('all')" id="alpha-all" class="alpha-btn alpha-all is-active" aria-pressed="true">All</button>` +
        alphabet.map(letter => `<button type="button" onclick="tapLetter('${letter}')" id="alpha-${letter}" class="alpha-btn" aria-pressed="false">${letter}</button>`).join('');
}

// Disable A–Z letters and syllable chips that would show zero names (re-checked on every search,
// so they switch on automatically when names are added).
function refreshStartOptions() {
    const starts = indianBabyNames.map(n => n.name.toLowerCase());
    document.querySelectorAll('.alpha-btn:not(.alpha-all)').forEach(btn => {
        const l = btn.id.replace('alpha-', '').toLowerCase();
        const empty = !starts.some(s => s.startsWith(l));
        btn.disabled = empty;
        btn.title = empty ? 'No names start with this letter yet' : '';
    });
    document.querySelectorAll('.syl-chip').forEach(chip => {
        const empty = !starts.some(s => s.startsWith(chip.dataset.syl.toLowerCase()));
        chip.disabled = empty;
        chip.classList.toggle('hidden', empty);
    });
}

// Fallbacks so the page still works if a browser serves an older cached naming-engine.js
const symFor = r => (typeof RASHI_SYM !== 'undefined' && RASHI_SYM[r]) || '';
const nakInRashi = r => typeof nakshatrasInRashi === 'function' ? nakshatrasInRashi(r) : NAKSHATRAS.map(([n]) => n);
const sylFor = fn => typeof padaSyllables === 'function' ? padaSyllables(fn) : [];

// Nakshatra dropdown only lists the stars of the chosen rashi; a star outside it is cleared
let nakTally = {}, nakOptionsFor = null;
function syncNakshatraOptions() {
    const rashiSel = document.getElementById('filter-rashi'), sel = document.getElementById('filter-nakshatra');
    if (!rashiSel || !sel) return;
    const rashi = rashiSel.value || 'all';
    if (rashi === nakOptionsFor) return;
    nakOptionsFor = rashi;
    const list = rashi === 'all' ? NAKSHATRAS.map(([n]) => n) : nakInRashi(rashi);
    const prev = sel.value || 'all';
    sel.innerHTML = `<option value="all">${rashi === 'all' ? 'Any nakshatra' : 'Any in ' + escapeHtml(rashi)}</option>` +
        list.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)} (${nakTally[n] || 0})</option>`).join('');
    sel.value = list.includes(prev) ? prev : 'all';
}

// "Names traditionally start with …" strip for the chosen rashi / nakshatra
function renderAstroHint(rashiF, nakF, syl) {
    const box = document.getElementById('astro-hint');
    if (!box) return;
    if (rashiF === 'all' && nakF === 'all') { box.classList.add('hidden'); box.innerHTML = ''; return; }
    const sylls = nakF !== 'all' ? sylFor(n => n === nakF) : sylFor((n, r) => r === rashiF);
    const label = nakF !== 'all'
        ? `<i class="fa-solid fa-star text-amber-500 text-xs"></i> <strong>${escapeHtml(nakF)}</strong> nakshatra`
        : `<span class="text-base leading-none">${symFor(rashiF)}</span> <strong>${escapeHtml(rashiF)}</strong> rashi · ${escapeHtml(RASHI_EN[rashiF] || '')}`;
    box.innerHTML = `<p class="text-sm text-royal-900 mb-2">${label}: names traditionally start with</p><div class="flex flex-wrap gap-1.5">` +
        sylls.map(s => s.key
            ? `<button type="button" onclick="setSyllable('${s.key.charAt(0).toUpperCase() + s.key.slice(1)}', true)" class="astro-syl${syl === s.key ? ' is-active' : ''}" aria-pressed="${syl === s.key}">${escapeHtml(s.display)}</button>`
            : `<span class="astro-syl is-static" title="Retroflex sound, rarely spelled differently in English">${escapeHtml(s.display)}</span>`).join('') +
        `</div><p class="mt-2 text-[11px] text-stone-500">Tap a syllable to see names that start with it.</p>`;
    box.classList.remove('hidden');
}

// "Browse by rashi" row: 12 buttons that set the Rashi filter (tap the active one again to clear it)
const rashiFull = key => (typeof RASHI_FULL !== 'undefined' && RASHI_FULL[key]) || key;
function initRashiStrip() {
    const strip = document.getElementById('rashi-strip');
    if (!strip) return;
    const counts = {};
    indianBabyNames.forEach(n => { const r = getProfile(n).rashi; if (r) counts[r] = (counts[r] || 0) + 1; });
    strip.innerHTML = RASHIS.map(r => `<button type="button" class="rashi-btn" data-rashi="${escapeHtml(r.key)}" aria-pressed="false" onclick="tapRashi(${jsArg(r.key)})"
        title="${escapeHtml(rashiFull(r.key))} rashi (${escapeHtml(r.en)}): names starting with ${escapeHtml(rashiSyllables(r.key).join(', '))}">
        <span class="rb-name"><span aria-hidden="true">${symFor(r.key)}</span> ${escapeHtml(rashiFull(r.key))}</span>
        <span class="rb-sub">${escapeHtml(r.en)} · ${counts[r.key] || 0} names</span></button>`).join('');
}
function tapRashi(key) {
    const sel = document.getElementById('filter-rashi');
    sel.value = sel.value === key ? 'all' : key;
    handleSearch();
}
function syncRashiStrip(rashi) {
    document.querySelectorAll('#rashi-strip .rashi-btn').forEach(b => {
        const on = b.dataset.rashi === rashi;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on);
    });
}

function filterByAlphabet(letter) {
    currentAlphabet = letter;
    document.querySelectorAll('.alpha-btn').forEach(btn => {
        const on = btn.id === `alpha-${letter}`;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on);
    });
    handleSearch();
}

// Gender segmented control (All / Boy / Girl / Unisex); keeps the hidden #filter-gender select in sync
function quickFilterGender(genderVal) {
    document.getElementById('filter-gender').value = genderVal;
    ['all', 'Boy', 'Girl', 'Unisex'].forEach(g => {
        const btn = document.getElementById(`qg-${g}`);
        if (!btn) return;
        btn.classList.toggle('is-active', g === genderVal);
        btn.setAttribute('aria-pressed', g === genderVal);
    });
    handleSearch();
}

// Mobile filter drawer
function openFilters() {
    document.getElementById('filter-panel').classList.add('open');
    document.getElementById('filter-backdrop').classList.add('open');
    document.body.classList.add('scroll-locked');
}
function closeFilters() {
    document.getElementById('filter-panel').classList.remove('open');
    document.getElementById('filter-backdrop').classList.remove('open');
    document.body.classList.remove('scroll-locked');
}

// Desktop "Interactive Tools" dropdown
function toggleToolsMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('tools-menu');
    const willOpen = menu.classList.contains('hidden');
    if (willOpen) {
        menu.classList.remove('hidden');
        menu.classList.remove('dropdown-enter'); void menu.offsetWidth; menu.classList.add('dropdown-enter');
    } else {
        menu.classList.add('hidden');
    }
    document.getElementById('nav-tools').setAttribute('aria-expanded', willOpen);
    document.getElementById('tools-chevron').style.transform = willOpen ? 'rotate(180deg)' : '';
}
function closeToolsMenu() {
    const menu = document.getElementById('tools-menu');
    if (!menu || menu.classList.contains('hidden')) return;
    menu.classList.add('hidden');
    document.getElementById('nav-tools').setAttribute('aria-expanded', 'false');
    document.getElementById('tools-chevron').style.transform = '';
}
document.addEventListener('click', (e) => {
    const wrap = document.getElementById('tools-menu-wrap');
    if (wrap && !wrap.contains(e.target)) closeToolsMenu();
});
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!document.getElementById('name-modal').classList.contains('hidden')) { closeModal(); return; }
    if (!document.getElementById('share-sheet').classList.contains('hidden')) { closeShareSheet(); return; }
    closeToolsMenu();
    closeFilters();
    if (!document.getElementById('mobile-menu').classList.contains('hidden')) toggleMobileMenu();
});

// Badge styling helpers for name cards
function genderMeta(gender) {
    if (gender === 'Boy') return { cls: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200', icon: 'fa-mars' };
    if (gender === 'Girl') return { cls: 'bg-rose-50 text-rose-800 ring-1 ring-rose-200', icon: 'fa-venus' };
    return { cls: 'bg-royal-50 text-royal-700 ring-1 ring-royal-200', icon: 'fa-venus-mars' };
}
function originMeta(origin) {
    const label = String(origin || '').split('/')[0].trim() || 'Indian';
    const palette = {
        'Sanskrit': 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
        'Tamil': 'bg-orange-50 text-orange-800 ring-1 ring-orange-200',
        'Hindi': 'bg-royal-50 text-royal-700 ring-1 ring-royal-200',
        'Punjabi': 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
        'Bengali': 'bg-rose-50 text-rose-800 ring-1 ring-rose-200',
        'Arabic': 'bg-teal-50 text-teal-800 ring-1 ring-teal-200',
        'Urdu': 'bg-teal-50 text-teal-800 ring-1 ring-teal-200',
        'Persian': 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
    };
    return { label, cls: palette[label] || 'bg-stone-100 text-stone-700 ring-1 ring-stone-200' };
}

// Shared name card used by Explore and Shortlist
function nameCardHtml(item) {
    const isFav = favorites.some(f => f.id === item.id);
    const g = genderMeta(item.gender);
    const o = originMeta(item.origin);
    const p = getProfile(item);
    const name = escapeHtml(item.name);
    const firstLetter = escapeHtml(item.name.charAt(0).toUpperCase());
    const pron = escapeHtml(item.pronunciation || '/' + item.name.toLowerCase() + '/');
    return `
        <article class="name-card ${item.newlyAdded ? 'is-trending' : ''}" tabindex="0" role="button" aria-label="View details for ${name}"
            onclick="openModal(${item.id})" onkeydown="if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();openModal(${item.id});}">
            <div class="flex items-start justify-between gap-3">
                <div class="flex flex-wrap items-center gap-1.5 min-w-0 pt-1">
                    <span class="tag ${g.cls}"><i class="fa-solid ${g.icon} text-[10px]"></i>${escapeHtml(item.gender)}</span>
                    <span class="tag ${o.cls}">${escapeHtml(o.label)}</span>
                    ${item.newlyAdded ? '<span class="tag bg-gradient-to-r from-orange-600 to-amber-500 text-white"><i class="fa-solid fa-arrow-trend-up text-[10px]"></i>Trending</span>' : ''}
                </div>
                <button type="button" class="heart-btn ${isFav ? 'is-fav' : ''}" onclick="event.stopPropagation(); toggleFavorite(${item.id})"
                    aria-pressed="${isFav}" aria-label="${isFav ? 'Remove' : 'Add'} ${name} ${isFav ? 'from' : 'to'} shortlist" title="${isFav ? 'Remove from' : 'Add to'} shortlist">
                    <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                </button>
            </div>
            <h3 class="mt-2 text-[1.75rem] leading-tight font-bold font-heading text-stone-900 break-words">${name}</h3>
            <div class="mt-2 flex items-center gap-2 min-w-0">
                <button type="button" class="audio-btn" onclick="event.stopPropagation(); playAudioPronunciation(${jsArg(item.name)})" aria-label="Play pronunciation of ${name}" title="Listen">
                    <i class="fa-solid fa-volume-high"></i>
                </button>
                <span class="text-sm text-stone-500 font-medium truncate">${pron}</span>
            </div>
            <p class="mt-3 text-[0.9375rem] text-stone-700 leading-relaxed line-clamp-2">${escapeHtml(item.meaning)}</p>
            ${p.rashi ? `<p class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
                <span class="inline-flex items-center gap-1"><span class="text-royal-500" aria-hidden="true">${symFor(p.rashi)}</span><span class="font-semibold text-stone-800">${escapeHtml(p.rashi)}</span> rashi</span>
                <span class="inline-flex items-center gap-1"><i class="fa-solid fa-star text-amber-500 text-[10px]"></i>${escapeHtml(p.nakshatra)}</span>
                <span class="inline-flex items-center gap-1"><i class="fa-solid fa-hashtag text-orange-500 text-[10px]"></i>${escapeHtml(p.numerology)}</span>
            </p>` : ''}
            <div class="mt-auto pt-4">
                <div class="pt-3.5 border-t border-stone-100 flex items-center justify-between gap-3 text-xs">
                    <span class="flex items-center gap-2 min-w-0">
                        <span class="monogram" title="Family monogram: father · first name${globalMiddleInit ? ' · middle name' : ''}">${monogramParts(firstLetter).map(escapeHtml).join('<span class="text-amber-500">·</span>')}</span>
                        <span class="text-stone-500 font-medium truncate">${escapeHtml(item.vibe || 'Modern & Sleek')}</span>
                    </span>
                    ${item.rank ? `<span class="text-stone-500 font-semibold shrink-0" title="Popularity rank">#${item.rank}</span>` : ''}
                </div>
            </div>
        </article>`;
}

// Helper: Generate Meaning-Based Logo HTML.
// Uses the hand-picked `symbol` from names-data.js; for names added by users it picks one from the meaning.
const SYMBOL_COLORS = {
    sun: 'text-amber-500', 'cloud-sun': 'text-amber-500', lightbulb: 'text-amber-500', bolt: 'text-amber-500', fire: 'text-orange-600',
    moon: 'text-indigo-500', star: 'text-amber-400', meteor: 'text-indigo-500',
    water: 'text-sky-600', droplet: 'text-sky-500', fish: 'text-sky-600', 'cloud-rain': 'text-sky-600', cloud: 'text-sky-500', wind: 'text-sky-500', snowflake: 'text-cyan-500',
    spa: 'text-pink-500', leaf: 'text-emerald-600', seedling: 'text-emerald-600', tree: 'text-emerald-700', mountain: 'text-stone-600', 'earth-asia': 'text-teal-600',
    paw: 'text-orange-600', cow: 'text-amber-700', dove: 'text-sky-500',
    crown: 'text-amber-600', gem: 'text-fuchsia-600', coins: 'text-amber-600', 'shield-halved': 'text-rose-600', trophy: 'text-amber-500', medal: 'text-amber-600', award: 'text-amber-600',
    om: 'text-orange-600', 'hands-praying': 'text-orange-600', khanda: 'text-orange-600', hand: 'text-orange-600', dharmachakra: 'text-amber-600', 'book-quran': 'text-emerald-700',
    'book-open': 'text-royal-600', 'pen-nib': 'text-royal-600', 'feather-pointed': 'text-royal-600', brain: 'text-royal-600', 'magnifying-glass': 'text-royal-600', compass: 'text-teal-600', eye: 'text-teal-600',
    heart: 'text-rose-500', handshake: 'text-rose-500', gift: 'text-rose-500', 'face-smile': 'text-amber-500', baby: 'text-pink-500', person: 'text-stone-600',
    music: 'text-violet-600', bell: 'text-amber-600', 'wand-magic-sparkles': 'text-violet-600', infinity: 'text-royal-600', 'shoe-prints': 'text-orange-600', feather: 'text-emerald-600'
};
// Checked in order; first match wins. Whole words only, so "complete" no longer matches "om".
const SYMBOL_RULES = [
    ['moon', /\b(moon|moonlight|chandra|night)\b/], ['star', /\b(star|stars|constellation|celestial|nakshatra)\b/],
    ['sun', /\b(sun|sunrise|sunbeam|dawn|morning|rays?)\b/], ['fire', /\b(fire|flame|agni)\b/],
    ['lightbulb', /\b(lamp|light|bright|brilliant|radiant|radiance|shining|luminous|sparkling)\b/],
    ['spa', /\b(lotus|lily|flower|flowers|blossom|rose|jasmine|fragrance|fragrant)\b/],
    ['water', /\b(ocean|sea|river|water|wave|waves|ganga)\b/], ['droplet', /\b(dew|drop|rain)\b/],
    ['cloud', /\b(sky|cloud|clouds|heaven|heavenly)\b/], ['wind', /\b(wind|air|breeze)\b/], ['snowflake', /\b(snow|frost|winter|ice)\b/],
    ['earth-asia', /\b(earth|world|universe|universal)\b/], ['mountain', /\b(mountain|hill|rock)\b/],
    ['leaf', /\b(leaf|leaves|grass|basil|tulsi)\b/], ['tree', /\b(tree|forest)\b/], ['seedling', /\b(life|alive|living|new|fresh|sprout)\b/],
    ['paw', /\b(tiger|lion|lioness|leopard)\b/], ['dove', /\b(peace|peaceful|calm|serene|tranquil|swan|bird|liberation|free)\b/],
    ['crown', /\b(king|queen|prince|princess|royal|ruler|noble|emperor)\b/], ['gem', /\b(gem|jewel|pearl|diamond|beauty|beautiful|graceful|grace)\b/],
    ['coins', /\b(gold|golden|wealth|prosperity|prosperous)\b/], ['shield-halved', /\b(warrior|brave|courage|courageous|hero|battle|strong|strength)\b/],
    ['trophy', /\b(victory|victorious|winner|conqueror)\b/],
    ['book-open', /\b(knowledge|wisdom|wise|learned|scholar|veda|vedas|literature)\b/], ['feather-pointed', /\b(poem|poetry|poet|poetic)\b/],
    ['music', /\b(music|musical|melody|song|dance|singer)\b/],
    ['heart', /\b(love|loving|beloved|heart|affection|affectionate|kind)\b/], ['face-smile', /\b(joy|joyful|happy|happiness|delight|cheerful|smile)\b/],
    ['gift', /\b(gift|blessing|blessed)\b/]
];
const DIVINE = /\b(god|goddess|lord|divine|deity|sacred|holy|guru|prayer|devotee|devotion|spiritual)\b/;
function pickSymbol(item) {
    if (item.symbol && SYMBOL_COLORS[item.symbol]) return item.symbol;
    const m = String(item.meaning || '').toLowerCase();
    for (const [icon, re] of SYMBOL_RULES) if (re.test(m)) return icon;
    if (DIVINE.test(m)) {
        const faith = `${item.origin || ''} ${(item.religions || []).join(' ')}`.toLowerCase();
        if (/sikh|punjabi/.test(faith)) return 'khanda';
        if (/jain/.test(faith)) return 'hand';
        if (/arabic|quran|urdu|muslim|hebrew|biblical|christian|english/.test(faith)) return 'hands-praying';
        return 'om';
    }
    return 'feather';
}
function getNameLogo(item) {
    const icon = pickSymbol(item);
    return `<i class="fa-solid fa-${icon} ${SYMBOL_COLORS[icon]}"></i>`;
}

// Tab Switching
function switchTab(tabId) {
    activeTab = tabId;
    ['explore', 'match', 'ai-gen', 'availability', 'heritage', 'combiner', 'favorites'].forEach(id => {
        const el = document.getElementById(`tab-${id}`);
        const navBtn = document.getElementById(`nav-${id}`);
        if (id === tabId) {
            if (el) {
                el.classList.remove('hidden');
                el.classList.remove('tab-enter'); void el.offsetWidth; el.classList.add('tab-enter');
            }
        } else if (el) {
            el.classList.add('hidden');
        }
        if (navBtn) navBtn.classList.toggle('is-active', id === tabId);
    });
    const navTools = document.getElementById('nav-tools');
    if (navTools) navTools.classList.toggle('is-active', ['match', 'combiner', 'ai-gen', 'availability'].includes(tabId));
    document.querySelectorAll('[data-mobile-tab]').forEach(b => b.classList.toggle('is-active', b.dataset.mobileTab === tabId));
    closeToolsMenu();
    closeFilters();

    if (tabId === 'favorites') renderFavorites();
    if (tabId === 'match') renderMutualMatches();
    syncUrlFromState();
    updateSeoState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    const open = menu.classList.toggle('hidden') === false;
    const btn = document.getElementById('mobile-menu-btn');
    if (btn) {
        btn.setAttribute('aria-expanded', open);
        btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    const icon = document.getElementById('mobile-menu-icon');
    if (icon) icon.className = `fa-solid ${open ? 'fa-xmark' : 'fa-bars'} text-lg`;
}

// Render Name Cards
// Results are drawn in pages so filtering stays fast with thousands of names
const NAMES_PAGE_SIZE = 48;
let pagedList = [], pagedShown = 0, pagedKey = '';

const cardsHtml = items => items.map(item => {
    try { return nameCardHtml(item); }
    catch (e) { console.error('Card failed for', item && item.name, e); return ''; }
}).join('');

function updateLoadMore() {
    const wrap = document.getElementById('load-more-wrap');
    if (!wrap) return;
    const left = pagedList.length - pagedShown;
    wrap.classList.toggle('hidden', left <= 0);
    document.getElementById('load-more-btn').innerText = `Show ${Math.min(NAMES_PAGE_SIZE, left)} more ${Math.min(NAMES_PAGE_SIZE, left) === 1 ? 'name' : 'names'}`;
    document.getElementById('load-more-status').innerText = `Showing ${pagedShown} of ${pagedList.length}`;
}

function renderNames(list) {
    const grid = document.getElementById('names-grid');
    const emptyState = document.getElementById('empty-state');
    const countEl = document.getElementById('results-count');

    countEl.innerText = `Showing ${list.length} Indian ${list.length === 1 ? 'name' : 'names'}`;
    const applyBtn = document.getElementById('drawer-apply');
    if (applyBtn) applyBtn.innerText = list.length ? `Show ${list.length} ${list.length === 1 ? 'name' : 'names'}` : 'No matches';

    // Same results in the same order (e.g. a monogram edit redraws the cards): keep what was already loaded
    const key = list.map(n => n.id).join(',');
    const keepShown = key === pagedKey ? pagedShown : 0;
    pagedList = list; pagedKey = key;
    pagedShown = Math.min(list.length, Math.max(NAMES_PAGE_SIZE, keepShown));

    if (list.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        updateLoadMore();
        return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = cardsHtml(list.slice(0, pagedShown));
    if (list.length && !grid.children.length) {
        grid.innerHTML = '<div class="col-span-full rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Names couldn\'t be shown. Please refresh the page (Ctrl+Shift+R or Cmd+Shift+R).</div>';
    }
    updateLoadMore();
}

// Adds the next page of cards without redrawing the ones already shown
function loadMoreNames() {
    const grid = document.getElementById('names-grid');
    const from = pagedShown;
    pagedShown = Math.min(pagedList.length, pagedShown + NAMES_PAGE_SIZE);
    grid.insertAdjacentHTML('beforeend', cardsHtml(pagedList.slice(from, pagedShown)));
    updateLoadMore();
    const firstNew = grid.children[from];
    if (firstNew) firstNew.focus({ preventScroll: true }); // keyboard and screen-reader users continue from the new cards
}

// Number of active filters shown on the mobile "Filters" button
// Name length filter: counts the letters of the trimmed name; a missing or blank name never matches a length rule
const NAME_LENGTH_MAX = 30;
function nameLength(item) {
    return (item && typeof item.name === 'string') ? Array.from(item.name.trim()).length : 0;
}
function getLengthFilter() {
    const mode = document.getElementById('filter-length-mode')?.value || 'min';
    const raw = (document.getElementById('filter-length')?.value || '').trim();
    const n = Number(raw);
    if (!raw || !Number.isInteger(n) || n < 1 || n > NAME_LENGTH_MAX) return null;
    return { mode: ['min', 'max', 'exact'].includes(mode) ? mode : 'min', n };
}
function matchesNameLength(item, lenF) {
    if (!lenF) return true;
    const len = nameLength(item);
    if (!len) return false;
    if (lenF.mode === 'min') return len >= lenF.n;
    if (lenF.mode === 'max') return len <= lenF.n;
    return len === lenF.n;
}
function setNameLength(n, mode) {
    if (mode) document.getElementById('filter-length-mode').value = mode;
    document.getElementById('filter-length').value = n;
    handleSearch();
}

function updateFilterCount() {
    const el = document.getElementById('filter-count');
    if (!el) return;
    const notAll = id => { const f = document.getElementById(id); return !!f && f.value !== 'all'; };
    const n = [notAll('filter-gender'), notAll('filter-origin'),
               notAll('filter-rashi'), notAll('filter-nakshatra'), notAll('filter-numerology'),
               notAll('filter-religion'), notAll('filter-region'),
               !!(document.getElementById('filter-syllable')?.value || '').trim(),
               !!getLengthFilter(),
               currentVibe !== 'all',
               currentAlphabet !== 'all'].filter(Boolean).length;
    el.innerText = n;
    el.classList.toggle('hidden', n === 0);
}

// Search & Filter Logic
function handleSearch() {
    const query = document.getElementById('search-input').value.trim().replace(/\s+/g, ' ').toLowerCase();
    const gender = document.getElementById('filter-gender').value;
    const origin = document.getElementById('filter-origin').value;
    const sortBy = document.getElementById('sort-by').value;
    const fv = id => { const el = document.getElementById(id); return el ? el.value : 'all'; };
    const rashiF = fv('filter-rashi'), nakF = fv('filter-nakshatra'), numF = fv('filter-numerology');
    const relF = fv('filter-religion'), regF = fv('filter-region');
    const lenF = getLengthFilter();
    if (sylFromHint && rashiF === 'all' && nakF === 'all') {
        const sylInput = document.getElementById('filter-syllable');
        if (sylInput) sylInput.value = '';
        sylFromHint = false;
    }
    const syl = (document.getElementById('filter-syllable')?.value || '').trim().toLowerCase();
    document.querySelectorAll('.syl-chip').forEach(c => c.classList.toggle('is-active', c.dataset.syl.toLowerCase() === syl));

    refreshStartOptions();
    syncNakshatraOptions();
    const nakNow = fv('filter-nakshatra');
    renderAstroHint(rashiF, nakNow, syl);
    syncRashiStrip(rashiF);
    let filtered = indianBabyNames.filter(item => {
        if (!matchesNameLength(item, lenF)) return false;
        if (sharedNames && !sharedNames.has(seoSlug(item.name))) return false;
        const p = getProfile(item);
        if (rashiF !== 'all' && p.rashi !== rashiF) return false;
        if (nakNow !== 'all' && p.nakshatra !== nakNow) return false;
        if (numF !== 'all' && String(p.numerology) !== numF) return false;
        if (relF !== 'all' && !p.religions.includes(relF)) return false;
        if (regF !== 'all' && !p.regions.includes(regF)) return false;
        if (syl && !item.name.toLowerCase().startsWith(syl)) return false;

        const matchQuery = item.name.toLowerCase().includes(query) ||
                           item.meaning.toLowerCase().includes(query) ||
                           item.origin.toLowerCase().includes(query) ||
                           (query.length > 2 && ((p.rashi || '').toLowerCase().includes(query) || (p.nakshatra || '').toLowerCase().includes(query)));
        const matchGender = gender === 'all' || item.gender === gender;
        const matchOrigin = origin === 'all' || item.origin.includes(origin.split('/')[0].trim());
        
        let matchVibe = true;
        if (currentVibe === 'Newly Added') {
            matchVibe = item.newlyAdded === true;
        } else if (currentVibe !== 'all') {
            matchVibe = item.vibe && item.vibe === currentVibe;
        }

        const matchAlphabet = currentAlphabet === 'all' || item.name.toUpperCase().startsWith(currentAlphabet.toUpperCase());
        return matchQuery && matchGender && matchOrigin && matchVibe && matchAlphabet;
    });

    if (sortBy === 'popularity') filtered.sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9));
    else if (sortBy === 'alphabetical') filtered.sort((a, b) => a.name.localeCompare(b.name));

    renderNames(filtered);
    updateFilterCount();
    lastResults = filtered;
    syncUrlFromState();
    updateSeoState();
}
