// Aarambh Names app: Tools: BabyName Match, Add name, AI ideas, domain ideas, Heritage hub, Name blender.
// Classic script (shared global scope); loaded by index.html in this order:
// core.js, explore.js, url-state.js, tools.js, shortlist.js, name-modal.js

// TINDER-STYLE PARTNER MATCHING APP ("BabyName Match")
function initSwiperCard() {
    const container = document.getElementById('swiper-container');
    if (swiperIndex >= indianBabyNames.length) swiperIndex = 0;
    const item = indianBabyNames[swiperIndex];
    const nameLogo = getNameLogo(item);

    container.innerHTML = `
        <div class="absolute top-4 right-4 bg-orange-50 text-orange-700 px-3 py-1 rounded-full text-xs font-bold flex items-center space-x-2">
            <span>Card ${swiperIndex + 1} of ${indianBabyNames.length}</span>
            <button onclick="playAudioPronunciation(${jsArg(item.name)})" class="w-6 h-6 rounded-full bg-orange-600 text-white flex items-center justify-center text-[10px]" title="Play Audio">
                <i class="fa-solid fa-volume-high"></i>
            </button>
        </div>
        <div class="space-y-4 my-auto text-center px-4">
            <div class="w-12 h-12 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-xl">
                ${nameLogo}
            </div>
            <div class="inline-flex items-center space-x-2 bg-stone-100 px-3.5 py-1 rounded-full text-xs font-bold text-stone-600">
                <span>${escapeHtml(item.gender)}</span> • <span>${escapeHtml(item.origin)}</span> • <span>✨ ${escapeHtml(item.vibe || 'Modern')}</span>
            </div>
            <h3 class="text-4xl sm:text-5xl font-extrabold font-heading text-stone-900">${escapeHtml(item.name)}</h3>
            <p class="text-sm text-stone-400 font-medium">${escapeHtml(item.pronunciation || '')}</p>
            <p class="text-stone-600 text-base max-w-sm mx-auto font-medium">${escapeHtml(item.meaning)}</p>
        </div>
        <div class="text-center pt-4 border-t border-stone-100 text-xs text-stone-400">
            ${item.rank ? `Trending rank #${item.rank}` : ''}
        </div>
    `;
}

function swipeCard(direction) {
    const item = indianBabyNames[swiperIndex];
    if (direction === 'right' || direction === 'super') {
        const isMutualMatch = Math.random() > 0.35 || direction === 'super';
        if (isMutualMatch && !mutualMatches.some(m => m.id === item.id)) {
            mutualMatches.push(item);
            localStorage.setItem('aarambh_matches', JSON.stringify(mutualMatches));
            showToast(`🔥 MUTUAL MATCH! You and your partner both love "${item.name}"!`);
        } else {
            showToast(`Liked "${item.name}"! Waiting for partner...`);
        }
    } else {
        showToast(`Passed on "${item.name}"`);
    }
    swiperIndex++;
    initSwiperCard();
    renderMutualMatches();
}

function resetSwiper() {
    swiperIndex = 0;
    initSwiperCard();
    showToast("Swiper session restarted!");
}

function renderMutualMatches() {
    const listEl = document.getElementById('mutual-matches-list');
    document.getElementById('match-count').innerText = mutualMatches.length;

    if (mutualMatches.length === 0) {
        listEl.innerHTML = `<p class="text-stone-400 text-xs col-span-2 text-center py-4">No mutual matches yet. Keep swiping right on your favorite Indian names!</p>`;
        return;
    }

    listEl.innerHTML = mutualMatches.map(item => `
        <div class="p-3.5 rounded-2xl bg-orange-50/60 border border-orange-200 flex items-center justify-between">
            <div>
                <h4 class="font-extrabold font-heading text-stone-900 text-base">${escapeHtml(item.name)}</h4>
                <p class="text-[11px] text-stone-500">${escapeHtml(item.meaning)}</p>
            </div>
            <div class="flex items-center space-x-2">
                <button onclick="playAudioPronunciation(${jsArg(item.name)})" class="w-7 h-7 rounded-full bg-white text-orange-600 border border-orange-200 flex items-center justify-center text-xs" title="Listen Audio">
                    <i class="fa-solid fa-volume-high"></i>
                </button>
                <span class="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center text-xs shadow-sm">
                    <i class="fa-solid fa-heart"></i>
                </span>
            </div>
        </div>
    `).join('');
}

function copyMatchRoomLink() {
    const roomUrl = window.location.href.split('#')[0] + "?room=aarambh_match_" + Math.floor(Math.random() * 90000 + 10000);
    if (navigator.clipboard) {
        navigator.clipboard.writeText(roomUrl).then(() => {
            showToast("Indian partner invite link copied to clipboard!");
        });
    } else {
        showToast("Room link generated: " + roomUrl);
    }
}

// ADD CUSTOM NAME MODAL LOGIC
function openAddNameModal() {
    document.getElementById('add-name-modal').classList.remove('hidden');
}

function closeAddNameModal() {
    document.getElementById('add-name-modal').classList.add('hidden');
    document.getElementById('add-name').value = '';
    document.getElementById('add-meaning').value = '';
    document.getElementById('add-pronunciation').value = '';
    ['add-religion', 'add-region'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
}

function saveCustomName() {
    const name = document.getElementById('add-name').value.trim();
    const gender = document.getElementById('add-gender').value;
    const origin = document.getElementById('add-origin').value;
    const meaning = document.getElementById('add-meaning').value.trim();
    const pronunciation = document.getElementById('add-pronunciation').value.trim() || `/${name.toLowerCase()}/`;
    const vibe = document.getElementById('add-vibe').value;

    if (!name || !meaning) {
        showToast("Please fill in at least the name and meaning!");
        return;
    }

    const newEntry = {
        id: Date.now(),
        name: capitalize(name),
        gender,
        origin,
        meaning,
        pronunciation,
        vibe,
        rank: Math.floor(Math.random() * 40 + 1),
        similar: ["Aarav", "Ananya"],
        newlyAdded: true
    };
    // Optional extended fields; Rashi, Nakshatra and Numerology are calculated automatically
    const religion = document.getElementById('add-religion')?.value;
    const region = document.getElementById('add-region')?.value;
    if (religion) newEntry.religions = [religion];
    if (region) newEntry.regions = [region];

    customSavedNames.push(newEntry);
    localStorage.setItem('aarambh_custom_names', JSON.stringify(customSavedNames));
    indianBabyNames.unshift(newEntry);

    closeAddNameModal();
    populateCulturalFilters();
    handleSearch();
    showToast(`Successfully added "${newEntry.name}" to the database! 🎉`);
}

// AI CONTEXTUAL INDIAN BABY NAME GENERATOR
// Rashi / Nakshatra dropdowns for the AI generator (nakshatras follow the chosen rashi)
function initAiAstro() {
    const r = document.getElementById('ai-rashi');
    if (!r) return;
    r.innerHTML = '<option value="">Any rashi</option>' + RASHIS.map(x => `<option value="${escapeHtml(x.key)}">${escapeHtml(rashiFull(x.key))} (${escapeHtml(x.en)})</option>`).join('');
    syncAiNakshatra();
}
function syncAiNakshatra() {
    const rashi = document.getElementById('ai-rashi').value;
    const sel = document.getElementById('ai-nakshatra');
    const prev = sel.value;
    const list = rashi ? nakshatrasInRashi(rashi) : NAKSHATRAS.map(([n]) => n);
    sel.innerHTML = '<option value="">Any nakshatra</option>' + list.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    sel.value = list.includes(prev) ? prev : '';
}

function generateAiIndianNames() {
    const epics = document.getElementById('ai-epics').value || "Mahabharata & Upanishads";
    const elements = document.getElementById('ai-elements').value || "Ganges & Himalayas";
    const rashi = document.getElementById('ai-rashi').value;
    const nakshatra = document.getElementById('ai-nakshatra').value;
    const vibe = document.getElementById('ai-vibe').value;

    const btn = document.getElementById('ai-btn');
    btn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i><span>Synthesizing Vedic & Contextual Names...</span>`;

    setTimeout(() => {
        btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i><span>Synthesize AI Indian Name Suggestions</span>`;
        let aiSuggestions, note = '';
        if (rashi || nakshatra) {
            // Real names from the site that match the chosen rashi / nakshatra, best theme match and most popular first
            const matches = indianBabyNames.filter(n => { const p = getProfile(n); return (!rashi || p.rashi === rashi) && (!nakshatra || p.nakshatra === nakshatra); })
                .sort((a, b) => (b.vibe === vibe) - (a.vibe === vibe) || (a.rank || 1e9) - (b.rank || 1e9));
            const boys = matches.filter(n => n.gender !== 'Girl'), girls = matches.filter(n => n.gender !== 'Boy');
            const pick = [];
            for (let i = 0; pick.length < 4 && (i < boys.length || i < girls.length); i++) {
                if (boys[i] && !pick.includes(boys[i])) pick.push(boys[i]);
                if (pick.length < 4 && girls[i] && !pick.includes(girls[i])) pick.push(girls[i]);
            }
            aiSuggestions = pick.map(n => { const p = getProfile(n); return { name: n.name, id: n.id, gender: n.gender, meaning: `${n.meaning} · ${rashiFull(p.rashi)} rashi, ${p.nakshatra}`, vibe: n.vibe || vibe, origin: n.origin }; });
            const label = [rashi && `${rashiFull(rashi)} rashi`, nakshatra && `${nakshatra} nakshatra`].filter(Boolean).join(', ');
            const syl = nakshatra ? (nakshatraInfo(nakshatra) || [, []])[1].map(x => x[0]) : rashiSyllables(rashi);
            note = matches.length
                ? `${matches.length} names on the site match ${label} (starting with ${syl.join(', ')}). <button type="button" class="font-bold text-orange-700 underline" onclick="showAiMatchesInExplore()">See all of them</button>`
                : `No names on the site match ${label} yet. Traditional starting syllables: ${syl.join(', ')}.`;
        } else {
            aiSuggestions = [
                { name: "Devansh", gender: "Boy", meaning: `Part of God, inspired by ${epics}`, vibe: vibe, origin: "Sanskrit" },
                { name: "Svarnali", gender: "Girl", meaning: `Golden radiance reflecting ${elements}`, vibe: vibe, origin: "Bengali / Sanskrit" },
                { name: "Siddhant", gender: "Boy", meaning: `Moral principle and ultimate truth rooted in ${epics}`, vibe: vibe, origin: "Sanskrit" },
                { name: "Vanya", gender: "Girl", meaning: `Gracious gift of God, serene as ${elements}`, vibe: vibe, origin: "Sanskrit" }
            ];
        }

        const resultsArea = document.getElementById('ai-results-area');
        const resultsGrid = document.getElementById('ai-results-grid');
        resultsArea.classList.remove('hidden');
        let noteEl = document.getElementById('ai-astro-note');
        if (!noteEl) { noteEl = document.createElement('p'); noteEl.id = 'ai-astro-note'; noteEl.className = 'text-sm text-royal-900 bg-royal-50 border border-royal-100 rounded-xl px-4 py-3'; resultsGrid.parentNode.insertBefore(noteEl, resultsGrid); }
        noteEl.innerHTML = note;
        noteEl.classList.toggle('hidden', !note);

        resultsGrid.innerHTML = aiSuggestions.map(item => `
            <div class="p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-2 hover:border-amber-500 transition-all">
                <div class="flex items-center justify-between">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">${escapeHtml(item.vibe)}</span>
                    <button onclick="playAudioPronunciation(${jsArg(item.name)})" class="w-7 h-7 rounded-full bg-white text-orange-600 border border-orange-200 flex items-center justify-center text-xs" aria-label="Hear ${escapeHtml(item.name)}">
                        <i class="fa-solid fa-volume-high"></i>
                    </button>
                </div>
                <h4 class="text-2xl font-bold font-heading text-stone-900">${item.id ? `<button type="button" class="hover:text-orange-700 text-left" onclick="openModal(${item.id})">${escapeHtml(item.name)}</button>` : escapeHtml(item.name)}</h4>
                <p class="text-xs text-stone-600">${escapeHtml(item.meaning)}</p>
            </div>
        `).join('');

        showToast(aiSuggestions.length ? "AI contextual Indian baby names generated successfully!" : "No matching names yet for that rashi and nakshatra.");
    }, 800);
}

// "See all of them": open Explore filtered by the AI tool's rashi / nakshatra
function showAiMatchesInExplore() {
    resetFilters();
    document.getElementById('filter-rashi').value = document.getElementById('ai-rashi').value || 'all';
    syncNakshatraOptions();
    document.getElementById('filter-nakshatra').value = document.getElementById('ai-nakshatra').value || 'all';
    switchTab('explore');
    handleSearch();
}

// DOMAIN & SOCIAL HANDLE IDEAS
// We can't see live registrations from the browser, so instead of guessing "Available"/"Taken"
// each idea links to the official lookup where the parent can confirm it.
function checkIndianDigitalAvailability() {
    const nameInput = document.getElementById('check-name-input').value.trim() || "Shivansh";
    const cleanName = nameInput.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!cleanName) { showToast('Please type the name in English letters (A–Z) to get domain and handle ideas.'); return; }

    document.getElementById('checked-target-title').innerText = `Domain & handle ideas for "${nameInput}"`;
    document.getElementById('availability-results').classList.remove('hidden');

    const domains = ['.in', '.co.in', '.com', '.org.in'].map(ext => ({
        label: cleanName + ext, url: `https://www.whois.com/whois/${cleanName}${ext}` }));
    const socials = [
        { platform: 'Instagram', handle: '@' + cleanName, url: `https://www.instagram.com/${cleanName}/` },
        { platform: 'YouTube', handle: '@' + cleanName + 'official', url: `https://www.youtube.com/@${cleanName}official` },
        { platform: 'X (Twitter)', handle: '@' + cleanName, url: `https://x.com/${cleanName}` }
    ];
    const checkLink = url => `<a href="${url}" target="_blank" rel="noopener nofollow" class="shrink-0 px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-700 hover:bg-sky-100">Check ↗</a>`;

    document.getElementById('domain-list').innerHTML = domains.map(d => `
        <li class="flex items-center justify-between gap-2 py-1 border-b border-stone-100">
            <span class="font-bold text-stone-800 break-all">${escapeHtml(d.label)}</span>${checkLink(d.url)}
        </li>`).join('');
    document.getElementById('social-list').innerHTML = socials.map(s => `
        <li class="flex items-center justify-between gap-2 py-1 border-b border-stone-100">
            <span class="break-all"><strong class="text-stone-800">${s.platform}:</strong> ${escapeHtml(s.handle)}</span>${checkLink(s.url)}
        </li>`).join('');

    showToast(`Domain & handle ideas ready for ${nameInput}. Tap "Check" to confirm each one.`);
}

// DEEP INDIAN HERITAGE & DIASPORA ROOTS HUB
const indianHeritageData = {
    "Sanskrit / Vedic": {
        title: "Sanskrit & Vedic Roots Hub",
        desc: "Sanskrit and Vedic nomenclature carry profound philosophical weight, connecting children to millennia of ancient scriptures, cosmic order (Rta), and spiritual awakening.",
        topNames: ["Aarav (Peaceful)", "Ananya (Matchless)", "Advait (Unique)", "Pranav (Sacred Om)", "Ishaan (Sun / Shiva)"],
        diasporaTrend: "Hugely popular worldwide among Indian diaspora families in London, New York, Dubai, and Singapore seeking phonetic clarity and timeless Vedic roots."
    },
    "Tamil / South Indian": {
        title: "Tamil & South Indian Roots Hub",
        desc: "Rooted in classical Sangam literature, ancient Chola/Pandya history, reverence for nature, and the melodic cadence of southern linguistic traditions.",
        topNames: ["Arvinth (Lotus)", "Anusha (Star)", "Karthik (Courageous star)", "Meenakshi (Goddess of Madurai)", "Varun (Lord of water)"],
        diasporaTrend: "Resurgence in honoring ancestral roots with classical Tamil names that bridge traditional heritage with contemporary global appeal."
    },
    "Punjabi & Sikh": {
        title: "Punjabi & Sikh Roots Hub",
        desc: "Inspired by Gurbani, spiritual devotion, valor, resilience, and the rich cultural tapestry of Punjab.",
        topNames: ["Gurpreet (Guru's love)", "Harpreet (God's love)", "Simran (Remembrance)", "Jaspreet (Praised)", "Veer (Brave brother)"],
        diasporaTrend: "Embraced globally for warm, devotional, and strong melodic resonance."
    },
    "Bengali": {
        title: "Bengali Heritage Hub",
        desc: "Steeped in Rabindrasangeet lyricism, artistic depth, and profound literary resonance from Bengal's rich cultural renaissance.",
        topNames: ["Svarnali (Golden)", "Sourav (Fragrance)", "Debanjan (Gift of Gods)", "Anirban (Eternal flame)", "Ishani (Goddess Durga)"],
        diasporaTrend: "Celebrated for poetic sweetness and deep artistic soul."
    },
    "Telugu & Kannada": {
        title: "Telugu & Kannada Roots Hub",
        desc: "Richly connected to classical Carnatic music, majestic Vijayanagara heritage, and melodious vowel endings.",
        topNames: ["Siddharth (Achieved)", "Kavya (Poetry)", "Nikhil (Complete)", "Likitha (Written)", "Aditya (Sun)"],
        diasporaTrend: "Trending for elegant phonetics and strong traditional significance."
    },
    "Marathi": {
        title: "Marathi Heritage Hub",
        desc: "Honoring Maratha valor, historic hill forts, sacred rivers (Godavari/Krishna), and proud Maharashtra legacy.",
        topNames: ["Tanmay (Meditative)", "Tejas (Brightness)", "Vedant (Philosophy)", "Rutuja (Season of spring)", "Atharva (Vedic priest)"],
        diasporaTrend: "Blending historical valor names with modern corporate and artistic lifestyle choices."
    }
};

function selectIndianHeritage(region) {
    const data = indianHeritageData[region];
    const box = document.getElementById('heritage-detail-box');
    box.innerHTML = `
        <div class="space-y-4">
            <span class="px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800">Featured Linguistic Heritage</span>
            <h3 class="text-3xl font-extrabold font-heading text-stone-900">${data.title}</h3>
            <p class="text-stone-600 text-base">${data.desc}</p>
            
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
                <div class="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-2">
                    <h4 class="font-bold text-sm text-stone-800"><i class="fa-solid fa-star text-amber-600 mr-2"></i>Signature Names & Meanings</h4>
                    <ul class="space-y-1 text-xs font-medium text-stone-600">
                        ${data.topNames.map(n => `
                            <li class="flex items-center justify-between py-0.5">
                                <span>• ${n}</span>
                                <button onclick="playAudioPronunciation('${n.split(' ')[0]}')" class="text-orange-600 hover:text-orange-700 text-xs px-2 py-0.5 rounded bg-orange-50" title="Listen">
                                    <i class="fa-solid fa-volume-high"></i>
                                </button>
                            </li>
                        `).join('')}
                    </ul>
                </div>
                <div class="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-2">
                    <h4 class="font-bold text-sm text-emerald-700 mr-2"><i class="fa-solid fa-chart-line text-emerald-700 mr-2"></i>Global Diaspora Trend</h4>
                    <p class="text-xs text-stone-600">${data.diasporaTrend}</p>
                </div>
            </div>
        </div>
    `;
}

// INDIAN PARENT NAME BLENDER
function blendIndianNames() {
    const p1 = document.getElementById('parent1-name').value.trim();
    const p2 = document.getElementById('parent2-name').value.trim();

    if (!p1 || !p2) {
        showToast("Please enter both parent names!");
        return;
    }

    const half1 = p1.substring(0, Math.ceil(p1.length / 2));
    const half2 = p2.substring(Math.floor(p2.length / 2));
    const alt1 = p1.substring(0, 3) + p2.substring(p2.length - 2);
    const alt2 = p2.substring(0, 2) + p1.substring(p1.length - 3);
    const portmanteau = half1 + half2;

    const combinedList = [
        { name: capitalize(portmanteau), meaning: `Harmonious fusion of ${p1} & ${p2}`, vibe: "Modern & Sleek" },
        { name: capitalize(alt1), meaning: `Sanskrit-inspired blend of ${p1} & ${p2}`, vibe: "Vedic & Spiritual" },
        { name: capitalize(alt2), meaning: `Melodic portmanteau of ${p1} & ${p2}`, vibe: "Royal & Classic" }
    ];

    const resultsArea = document.getElementById('combiner-results');
    const listEl = document.getElementById('combined-list');
    resultsArea.classList.remove('hidden');

    listEl.innerHTML = combinedList.map(item => `
        <div class="p-5 rounded-2xl bg-white border border-stone-200 text-center space-y-2 hover:shadow-md transition-all">
            <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full">${escapeHtml(item.vibe)}</span>
                <button onclick="playAudioPronunciation(${jsArg(item.name)})" class="w-7 h-7 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center text-xs" title="Listen Audio">
                    <i class="fa-solid fa-volume-high"></i>
                </button>
            </div>
            <h4 class="text-2xl font-extrabold font-heading text-stone-900">${escapeHtml(item.name)}</h4>
            <p class="text-xs text-stone-500">${escapeHtml(item.meaning)}</p>
        </div>
    `).join('');

    showToast("Successfully generated Indian blended names!");
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}
