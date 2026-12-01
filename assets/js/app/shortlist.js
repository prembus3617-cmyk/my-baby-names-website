// Aarambh Names app: Shortlist: favourites, share card, WhatsApp, PDF.
// Classic script (shared global scope); loaded by index.html in this order:
// core.js, explore.js, url-state.js, tools.js, shortlist.js, name-modal.js

// Favorites / Shortlist Management
function toggleFavorite(id) {
    const item = indianBabyNames.find(n => n.id === id);
    const index = favorites.findIndex(f => f.id === id);
    if (index > -1) {
        favorites.splice(index, 1);
        showToast(`Removed "${item.name}" from your shortlist`);
    } else {
        favorites.push(item);
        showToast(`Saved "${item.name}" to your Indian shortlist! ❤`);
    }
    localStorage.setItem('aarambh_favs', JSON.stringify(favorites));
    updateFavBadge();
    if (activeTab === 'explore') handleSearch();
    if (activeTab === 'favorites') renderFavorites();
    if (currentModalName && currentModalName.id === id) updateModalFavButton();
}

function updateFavBadge() {
    document.getElementById('fav-badge').innerText = favorites.length;
    document.getElementById('fav-badge-mob').innerText = favorites.length;
}

function renderFavorites() {
    const grid = document.getElementById('favorites-grid');
    const emptyState = document.getElementById('empty-favorites');
    const exportBtn = document.getElementById('export-btn');

    const actions = document.getElementById('shortlist-actions');
    if (favorites.length === 0) {
        if(grid) grid.innerHTML = '';
        if(emptyState) emptyState.classList.remove('hidden');
        if(exportBtn) exportBtn.classList.add('hidden');
        if(actions) { actions.classList.add('hidden'); actions.classList.remove('flex'); }
        return;
    }

    if(emptyState) emptyState.classList.add('hidden');
    if(exportBtn) exportBtn.classList.remove('hidden');
    if(actions) { actions.classList.remove('hidden'); actions.classList.add('flex'); }
    if(grid) {
        grid.innerHTML = favorites.map(nameCardHtml).join('');
    }
}

function exportFavorites() {
    const textContent = "AARAMBH INDIAN BABY NAMES SHORTLIST\n===================================\n\n" + 
        favorites.map(f => {
            const p = getProfile(f);
            const jyotish = p.rashi ? `\nRashi: ${p.rashi} (${p.rashiEn}) | Nakshatra: ${p.nakshatra} | Numerology: ${p.numerology}` : '';
            return `${f.name} (${f.gender}, ${f.origin})\nMeaning: ${f.meaning}\nPronunciation: ${f.pronunciation || 'N/A'}${jyotish}\n-----------------------------------`;
        }).join('\n');
    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Aarambh_Indian_Baby_Names_Shortlist.txt';
    a.click();
    showToast("Shortlist exported successfully as TXT!");
}

// ---------------- Shortlist share card (1080×1350 PNG for WhatsApp / Instagram) ----------------
let shareCardBlob = null;

function fitText(ctx, text, maxWidth) {
    text = String(text || '');
    if (ctx.measureText(text).width <= maxWidth) return text;
    while (text.length > 1 && ctx.measureText(text + '…').width > maxWidth) text = text.slice(0, -1);
    return text.trimEnd() + '…';
}

async function drawShortlistCard() {
    try {
        await Promise.all([
            document.fonts.load('700 60px "Playfair Display"'),
            document.fonts.load('600 28px "Plus Jakarta Sans"'),
            document.fonts.load('400 26px "Plus Jakarta Sans"')
        ]);
    } catch (e) { /* fall back to system fonts */ }
    const W = 1080, H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const serif = '"Playfair Display", Georgia, serif', sans = '"Plus Jakarta Sans", system-ui, sans-serif';

    // Background + dot pattern
    ctx.fillStyle = '#FBF7F0'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(192,140,34,0.18)';
    for (let x = 560; x < W; x += 26) for (let y = 250; y < 520; y += 26) { ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill(); }

    // Header band
    const grad = ctx.createLinearGradient(0, 0, W, 220);
    grad.addColorStop(0, '#C2501F'); grad.addColorStop(1, '#362C72');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 210);
    ctx.fillStyle = '#F5EBC9'; ctx.font = `700 56px ${serif}`; ctx.textBaseline = 'alphabetic';
    ctx.fillText('Aarambh Names', 72, 112);
    ctx.font = `600 26px ${sans}`; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('NAMESFORINDIANBABY.COM', 74, 160);

    // Title
    ctx.fillStyle = '#1F1A16'; ctx.font = `700 64px ${serif}`;
    ctx.fillText('Our baby name shortlist', 72, 318);
    ctx.font = `400 28px ${sans}`; ctx.fillStyle = '#5E5244';
    ctx.fillText(`${favorites.length} name${favorites.length === 1 ? '' : 's'} we love. Which is your favourite?`, 74, 368);

    // Name rows
    const rows = favorites.slice(0, 7);
    let y = 420;
    rows.forEach((item, i) => {
        const p = getProfile(item);
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E7DCCB'; ctx.lineWidth = 2;
        const rx = 60, rw = W - 120, rh = 98, r = 22;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(rx, y, rw, rh, r) : ctx.rect(rx, y, rw, rh); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#C2501F'; ctx.font = `700 26px ${sans}`;
        ctx.fillText(String(i + 1), rx + 28, y + 59);
        ctx.fillStyle = '#1F1A16'; ctx.font = `700 44px ${serif}`;
        ctx.fillText(fitText(ctx, item.name, 360), rx + 72, y + 55);
        ctx.font = `400 24px ${sans}`; ctx.fillStyle = '#5E5244';
        ctx.fillText(fitText(ctx, item.meaning, 520), rx + 440, y + 43);
        ctx.font = `600 21px ${sans}`; ctx.fillStyle = '#43378C';
        const meta = [item.gender, p.rashi ? `${p.rashi} rashi` : '', p.nakshatra || ''].filter(Boolean).join('  ·  ');
        ctx.fillText(fitText(ctx, meta, 520), rx + 440, y + 75);
        y += rh + 12;
    });
    if (favorites.length > rows.length) {
        ctx.font = `600 26px ${sans}`; ctx.fillStyle = '#76685A';
        ctx.fillText(`+ ${favorites.length - rows.length} more on our full list`, 74, y + 30);
    }

    // Footer
    ctx.fillStyle = '#1F1A16'; ctx.fillRect(0, H - 96, W, 96);
    ctx.fillStyle = '#E0BC5C'; ctx.font = `600 26px ${sans}`;
    ctx.fillText('Find meaningful Indian names at namesforindianbaby.com', 72, H - 38);

    return new Promise(resolve => canvas.toBlob(b => resolve({ blob: b, url: canvas.toDataURL('image/png') }), 'image/png'));
}

function shortlistShareText() {
    return ['Our baby name shortlist 👶', '',
        ...favorites.slice(0, 20).map((f, i) => `${i + 1}. ${f.name}: ${f.meaning}`),
        '', 'Vote for your favourite 💛', shortlistShareUrl()].join('\n');
}

async function openShareSheet() {
    if (!favorites.length) { showToast('Add a few names to your shortlist first'); return; }
    const sheet = document.getElementById('share-sheet');
    sheet.classList.remove('hidden');
    document.body.classList.add('scroll-locked');
    const img = document.getElementById('share-card-preview');
    img.removeAttribute('src');
    const { blob, url } = await drawShortlistCard();
    shareCardBlob = blob;
    img.src = url;
}
function closeShareSheet() {
    document.getElementById('share-sheet').classList.add('hidden');
    document.body.classList.remove('scroll-locked');
}

function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function downloadShortlistCard() {
    if (!shareCardBlob) shareCardBlob = (await drawShortlistCard()).blob;
    downloadBlob(shareCardBlob, 'aarambh-baby-name-shortlist.png');
    showToast('Shortlist card saved');
}
async function shareCardToWhatsApp() {
    if (!shareCardBlob) shareCardBlob = (await drawShortlistCard()).blob;
    const file = new File([shareCardBlob], 'aarambh-baby-name-shortlist.png', { type: 'image/png' });
    const text = shortlistShareText();
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], text, title: 'Our baby name shortlist' }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
    }
    downloadBlob(shareCardBlob, 'aarambh-baby-name-shortlist.png');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    showToast('Card saved: attach it in the WhatsApp chat');
}
function copyShortlistLink() {
    const link = shortlistShareUrl();
    if (navigator.clipboard) navigator.clipboard.writeText(link).then(() => showToast('Shortlist link copied'), () => showToast(link));
    else showToast(link);
}

// ---------------- Printable shortlist → "Save as PDF" ----------------
function downloadShortlistPdf() {
    if (!favorites.length) { showToast('Add a few names to your shortlist first'); return; }
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const sheet = document.getElementById('print-sheet');
    sheet.innerHTML = `
        <div style="font-family:'Plus Jakarta Sans',sans-serif">
            <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #C2501F;padding-bottom:10px;margin-bottom:18px">
                <div>
                    <div style="font-family:'Playfair Display',serif;font-size:26px;font-weight:700;color:#1F1A16">Aarambh <span style="color:#C2501F">Names</span></div>
                    <div style="font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#76685A">namesforindianbaby.com</div>
                </div>
                <div style="text-align:right;font-size:11px;color:#5E5244">${escapeHtml(today)}<br>Family monogram: <strong style="font-family:'Playfair Display',serif">${monogramParts('?').map(escapeHtml).join(' · ')}</strong></div>
            </div>
            <h1 style="font-family:'Playfair Display',serif;font-size:30px;margin:0 0 4px">Our baby name shortlist</h1>
            <p style="font-size:12px;color:#5E5244;margin:0 0 16px">${favorites.length} name${favorites.length === 1 ? '' : 's'} with meanings, rashi, nakshatra and numerology.</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
                ${favorites.map(item => {
                    const p = getProfile(item);
                    return `<div class="print-card" style="border:1px solid #E7DCCB;border-radius:12px;padding:12px 14px;background:#FFFDF9">
                        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
                            <span style="font-family:'Playfair Display',serif;font-size:22px;font-weight:700">${escapeHtml(item.name)}</span>
                            <span style="font-family:'Playfair Display',serif;font-size:12px;font-weight:700;color:#6C471A;background:#F5EBC9;border-radius:6px;padding:2px 6px">${monogramParts(item.name.charAt(0).toUpperCase()).map(escapeHtml).join('·')}</span>
                        </div>
                        <div style="font-size:11px;color:#76685A;margin-top:2px">${escapeHtml(item.pronunciation || '')} · ${escapeHtml(item.gender)} · ${escapeHtml(item.origin)}</div>
                        <div style="font-size:13px;margin-top:6px">${escapeHtml(item.meaning)}</div>
                        ${p.rashi ? `<div style="font-size:11px;color:#43378C;margin-top:6px;font-weight:600">${escapeHtml(p.rashi)} rashi · ${escapeHtml(p.nakshatra)} · Numerology ${escapeHtml(p.numerology)}</div>` : ''}
                    </div>`;
                }).join('')}
            </div>
            <p style="font-size:10px;color:#8F7E66;margin-top:18px;text-align:center">Rashi and nakshatra come from each name's first syllable in the traditional naming chart. Numerology uses the Chaldean system. Shared from ${escapeHtml(SITE_URL.replace('https://', ''))}</p>
        </div>`;
    closeShareSheet();
    setTimeout(() => window.print(), 50);
}
