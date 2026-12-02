// Aarambh Names app: Name details popup: profile, compatibility, deep links, sharing, monogram, toasts.
// Classic script (shared global scope); loaded by index.html in this order:
// core.js, explore.js, url-state.js, tools.js, shortlist.js, name-modal.js

// Detailed View Modal with Monogram Builder
let modalSeq = 0;
function openModal(id) {
    const item = indianBabyNames.find(n => n.id === id);
    if (!item) return;
    currentModalName = item;
    modalSeq++;

    const g = genderMeta(item.gender), o = originMeta(item.origin);
    const genderBadge = document.getElementById('modal-gender-badge');
    genderBadge.className = `tag ${g.cls}`;
    genderBadge.innerText = item.gender;
    const originBadge = document.getElementById('modal-origin-badge');
    originBadge.className = `tag ${o.cls}`;
    originBadge.innerText = item.origin;
    document.getElementById('modal-name').innerText = item.name;
    document.getElementById('modal-pronunciation').querySelector('span').innerText = item.pronunciation || '/' + item.name.toLowerCase() + '/';
    document.getElementById('modal-meaning').innerText = item.meaning;
    document.getElementById('modal-rank').innerText = item.rank ? `#${item.rank} trending` : 'Not ranked yet';
    document.getElementById('modal-vibe').innerText = `✨ ${item.vibe || 'Modern & Sleek'}`;
    document.getElementById('modal-name-logo').innerHTML = getNameLogo(item);

    document.getElementById('mono-1').value = globalDadInit;
    document.getElementById('mono-2').value = item.name.charAt(0).toUpperCase();
    document.getElementById('mono-3').value = globalMiddleInit;
    updateMonogram();

    const similarContainer = document.getElementById('modal-similar');
    similarContainer.innerHTML = (item.similar || ["Aarav", "Ananya"]).map(sim => {
        const foundSim = indianBabyNames.find(n => n.name.toLowerCase() === String(sim).toLowerCase());
        if (foundSim) return nameChipHtml(foundSim);
        // Not in the database yet: show it as a plain chip with a pronunciation button instead of a dead link
        return `<span class="chip !border-dashed !text-stone-500" title="Not in the name list yet">${escapeHtml(sim)}<button type="button" onclick="playAudioPronunciation(${jsArg(sim)})" class="text-orange-600 hover:text-orange-700" aria-label="Listen to ${escapeHtml(sim)}"><i class="fa-solid fa-volume-high"></i></button></span>`;
    }).join('');

    renderModalProfile(item);
    updateModalFavButton();

    const modal = document.getElementById('name-modal');
    const content = document.getElementById('modal-content');
    const scroller = content.querySelector('.overflow-y-auto');
    if (scroller) scroller.scrollTop = 0;
    modal.classList.remove('hidden');
    document.body.classList.add('scroll-locked');
    setNameHash(item.name);
    setNameSeo(item);
    setTimeout(() => {
        content.classList.remove('scale-95', 'opacity-0');
        content.classList.add('scale-100', 'opacity-100');
    }, 10);
}

// Small clickable chip for another name in the database
function nameChipHtml(n) {
    const p = getProfile(n);
    return `<button type="button" onclick="openModal(${n.id})" class="chip" title="${escapeHtml(n.meaning)}">
        <span>${escapeHtml(n.name)}</span><span class="text-[11px] font-medium text-stone-500">${escapeHtml(n.gender)}${p.rashi ? ' · ' + escapeHtml(p.rashi) : ''}</span></button>`;
}

// Rashi / Nakshatra / Numerology / culture / suggestions inside the detail view
function renderModalProfile(item) {
    const p = getProfile(item);
    const num = NUMEROLOGY[p.numerology];

    const rashiTile = document.getElementById('modal-fact-rashi');
    rashiTile.innerText = p.rashi ? `${symFor(p.rashi)} ${p.rashi} · ${p.rashiEn}`.trim() : '—';
    rashiTile.title = rashiTile.innerText;
    const nakTile = document.getElementById('modal-fact-nakshatra');
    nakTile.innerText = p.nakshatra ? `${p.nakshatra}${p.pada ? ' · Pada ' + p.pada : ''}` : '—';
    nakTile.title = nakTile.innerText;
    document.getElementById('modal-fact-number').innerText = p.numerology ? `${p.numerology} · ${num.planet.split(' ')[0]}` : '—';
    document.getElementById('modal-etymology').innerText = buildEtymology(item, p);

    document.getElementById('modal-culture-badges').innerHTML =
        p.religions.filter(r => r !== 'Pan-Indian').map(r => `<span class="tag bg-white text-stone-700 ring-1 ring-stone-200">${escapeHtml(r)}</span>`).join('') +
        p.regions.filter(r => r !== 'Pan-Indian').map(r => `<span class="tag bg-white text-royal-700 ring-1 ring-royal-200"><i class="fa-solid fa-location-dot text-[9px]"></i>${escapeHtml(r)}</span>`).join('') +
        (p.religions.includes('Pan-Indian') || p.regions.includes('Pan-Indian') ? '<span class="tag bg-white text-emerald-800 ring-1 ring-emerald-200">Pan-Indian</span>' : '');

    const allCalculated = p.calculated.rashi && p.calculated.nakshatra;
    document.getElementById('modal-jyotish-source').innerText = allCalculated ? 'Calculated from first syllable' : 'From our records';
    const lucky = p.rashi ? rashiSyllables(p.rashi) : [];
    document.getElementById('modal-jyotish').innerHTML = p.rashi ? `
        <p><span class="font-semibold text-stone-900">Akshara (first syllable):</span> ${escapeHtml(p.akshara)}</p>
        <p><span class="font-semibold text-stone-900">Nakshatra:</span> ${escapeHtml(p.nakshatra)}${p.pada ? ` · pada ${p.pada} (“${escapeHtml(p.chartSyllable)}”)` : ''}</p>
        <p><span class="font-semibold text-stone-900">Rashi:</span> ${escapeHtml(p.rashi)} (${escapeHtml(p.rashiEn)})</p>
        <p class="text-xs text-stone-600"><span class="font-semibold">Lucky syllables for ${escapeHtml(p.rashi)}:</span> ${escapeHtml(lucky.join(', '))}</p>`
        : '<p class="text-stone-600">We could not read a starting syllable for this name.</p>';

    document.getElementById('modal-num-big').innerText = p.numerology || '–';
    document.getElementById('modal-num-planet').innerText = num ? `Ruled by ${num.planet}` : '';
    document.getElementById('modal-num-trait').innerText = num ? num.trait : '';

    updateCompatibility();

    // Sibling ideas: opposite gender, same theme or same linguistic root, most popular first
    const root = String(item.origin).split('/')[0].trim();
    const otherGender = item.gender === 'Boy' ? ['Girl', 'Unisex'] : item.gender === 'Girl' ? ['Boy', 'Unisex'] : ['Boy', 'Girl'];
    const siblings = indianBabyNames
        .filter(n => n.id !== item.id && otherGender.includes(n.gender) && (n.vibe === item.vibe || String(n.origin).startsWith(root)))
        .sort((a, b) => ((b.vibe === item.vibe) - (a.vibe === item.vibe)) || ((a.rank || 1e9) - (b.rank || 1e9)))
        .slice(0, 5);
    document.getElementById('modal-siblings').innerHTML = siblings.length ? siblings.map(nameChipHtml).join('') : '<p class="text-xs text-stone-500">No sibling ideas yet.</p>';

    const sameStar = p.nakshatra ? indianBabyNames
        .filter(n => n.id !== item.id && getProfile(n).nakshatra === p.nakshatra)
        .sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9)).slice(0, 6) : [];
    document.getElementById('modal-same-star').innerHTML = sameStar.length ? sameStar.map(nameChipHtml).join('') : '<p class="text-xs text-stone-500">No other names in this nakshatra yet.</p>';
}

// Compare the name's nakshatra/rashi with the baby's birth nakshatra
function updateCompatibility() {
    const select = document.getElementById('compat-nakshatra');
    const out = document.getElementById('compat-result');
    if (!select || !out) return;
    const birth = select.value;
    localStorage.setItem('aarambh_birth_nakshatra', birth);
    if (!birth || !currentModalName) { out.innerHTML = ''; return; }
    const p = getProfile(currentModalName);
    const row = nakshatraInfo(birth);
    const ideal = row[1].map(([s]) => s).join(', ');
    const birthRashis = [...new Set(row[1].map(pd => pd[1]))];
    let html;
    if (p.nakshatra === birth) {
        html = `<p class="rounded-xl bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 px-3 py-2"><i class="fa-solid fa-circle-check mr-1.5"></i><strong>Ideal match.</strong> “${escapeHtml(p.akshara)}” is a traditional starting sound for ${escapeHtml(birth)}.</p>`;
    } else if (birthRashis.includes(p.rashi)) {
        html = `<p class="rounded-xl bg-amber-50 text-amber-900 ring-1 ring-amber-200 px-3 py-2"><i class="fa-solid fa-circle-half-stroke mr-1.5"></i><strong>Good match.</strong> Same rashi (${escapeHtml(p.rashi)}). Ideal sounds for ${escapeHtml(birth)}: ${escapeHtml(ideal)}.</p>`;
    } else {
        html = `<p class="rounded-xl bg-stone-50 text-stone-700 ring-1 ring-stone-200 px-3 py-2"><i class="fa-solid fa-circle-info mr-1.5"></i>Not a traditional match. For ${escapeHtml(birth)}, names usually start with: <strong>${escapeHtml(ideal)}</strong>.</p>`;
    }
    out.innerHTML = html;
}

// Deep links: #name=Shivansh opens that name's detail view
function setNameHash(name) {
    try { history.replaceState(null, '', `#name=${encodeURIComponent(name)}`); } catch (e) {}
}
function clearNameHash() {
    if (!/^#(name|add)=/.test(location.hash)) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
}
function openNameFromHash() {
    const m = location.hash.match(/^#(name|add)=(.+)$/);
    if (!m) return;
    let wanted;
    try { wanted = decodeURIComponent(m[2]).trim(); }
    catch (e) { clearNameHash(); showToast('That link looks broken. Try searching for the name instead.'); return; }
    const item = indianBabyNames.find(n => n.name.toLowerCase() === wanted.toLowerCase());
    if (!item) {
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        showToast(`We couldn't find "${wanted.slice(0, 40)}" in our name list yet.`);
        return;
    }
    // "Add to shortlist" on the static name pages links here as #add=<name>
    if (m[1] === 'add' && !favorites.some(f => f.id === item.id)) toggleFavorite(item.id);
    if (!currentModalName || currentModalName.id !== item.id) openModal(item.id);
}
function shareUrlFor(name) {
    const base = /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)
        ? location.origin + location.pathname
        : 'https://www.namesforindianbaby.com/';
    return `${base}#name=${encodeURIComponent(name)}`;
}

function shareOnWhatsApp() {
    if (!currentModalName) return;
    const item = currentModalName, p = getProfile(item);
    const lines = [
        `👶 *${item.name}* (${item.gender})`,
        `“${item.meaning}”`,
        '',
        `Origin: ${item.origin}`,
        p.rashi ? `Rashi: ${p.rashi} (${p.rashiEn}) · Nakshatra: ${p.nakshatra}` : '',
        p.numerology ? `Numerology: ${p.numerology}` : '',
        '',
        'What does the family think? 💛',
        shareUrlFor(item.name)
    ].filter((l, i, arr) => l !== '' || arr[i - 1] !== '');
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
}

function checkDigitalFromModal() {
    if (!currentModalName) return;
    const name = currentModalName.name;
    closeModal();
    switchTab('availability');
    document.getElementById('check-name-input').value = name;
    checkIndianDigitalAvailability();
}

function updateMonogram() {
    const m1 = (document.getElementById('mono-1').value || 'O').toUpperCase();
    const m2 = currentModalName ? currentModalName.name.charAt(0).toUpperCase() : 'A';
    const midInput = document.getElementById('mono-3');
    const m3 = (midInput.value || '').replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase(); // optional: letters only
    if (midInput.value !== m3) midInput.value = m3;

    globalDadInit = m1;
    globalMiddleInit = m3;

    localStorage.setItem('aarambh_dad_init', globalDadInit);
    localStorage.setItem('aarambh_middle_init', globalMiddleInit);

    document.getElementById('mono-2').value = m2;
    document.getElementById('monogram-preview-badge').innerText = monogramParts(m2).join('·');

    handleSearch(); // re-render with the current filters so the monogram chips update in place
    if (activeTab === 'favorites') renderFavorites();
}

function closeModal() {
    const modal = document.getElementById('name-modal');
    const content = document.getElementById('modal-content');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    document.body.classList.remove('scroll-locked');
    clearNameHash();
    const seq = modalSeq;
    setTimeout(() => {
        if (seq !== modalSeq) return; // another name was opened meanwhile
        modal.classList.add('hidden');
        currentModalName = null;
        updateSeoState();
    }, 200);
}

function updateModalFavButton() {
    if (!currentModalName) return;
    const isFav = favorites.some(f => f.id === currentModalName.id);
    const btn = document.getElementById('modal-fav-btn');
    const txt = document.getElementById('modal-fav-text');
    if (isFav) {
        btn.className = "min-h-[48px] px-5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 font-bold text-sm transition-all flex items-center gap-2";
        btn.querySelector('i').className = "fa-solid fa-heart";
        txt.innerText = "In your shortlist";
    } else {
        btn.className = "min-h-[48px] px-5 rounded-xl border border-stone-200 bg-stone-50 text-stone-800 font-bold text-sm hover:bg-stone-100 transition-all flex items-center gap-2";
        btn.querySelector('i').className = "fa-regular fa-heart";
        txt.innerText = "Add to shortlist";
    }
}

function toggleModalFavorite() {
    if (currentModalName) toggleFavorite(currentModalName.id);
}

// Toast Notification Helper
function showToast(msg) {
    const toast = document.getElementById('toast');
    document.getElementById('toast-msg').innerText = msg;
    toast.classList.remove('translate-y-20', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');
    setTimeout(() => {
        toast.classList.remove('translate-y-0', 'opacity-100');
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 3000);
}
