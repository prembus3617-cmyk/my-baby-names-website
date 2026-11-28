// Aarambh Names: shared SEO helpers (URL scheme, titles, descriptions).
// Used by index.html (dynamic titles, canonical) and scripts/build-seo.mjs (static pages).

const SITE_URL = 'https://www.namesforindianbaby.com'; // must match the live host (the bare domain 308-redirects to www)
const SITE_NAME = 'Aarambh Names';
const SEO_MIN_NAMES = 3; // never publish a category page with fewer names (avoids thin content)

const STYLE_SLUGS = {
    'Modern & Sleek': { slug: 'modern', label: 'Modern' },
    'Traditional & Classic': { slug: 'traditional', label: 'Traditional' },
    'Vedic & Spiritual': { slug: 'spiritual', label: 'Spiritual' },
    'Royal & Classic': { slug: 'royal', label: 'Royal' },
    'Nature & Elements': { slug: 'nature', label: 'Nature-Inspired' },
    'Melodic & Short': { slug: 'short', label: 'Short' }
};
const GENDER_SLUGS = { Boy: 'boy', Girl: 'girl', Unisex: 'unisex' };

function seoSlug(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function namePath(item) {
    return `/name/${seoSlug(item.name)}/`;
}

// Filter object: { gender, letter, religion, region, vibe, rashi, nakshatra } (null = not set).
// Returns the static page path for supported combinations, or null.
function categoryPath(f) {
    if (f.nakshatra) {
        if (f.gender || f.letter || f.religion || f.region || f.vibe || f.rashi) return null;
        return `/baby-names/${seoSlug(f.nakshatra)}-nakshatra/`;
    }
    const g = GENDER_SLUGS[f.gender];
    if (!g) return null;
    if (f.rashi) {
        if (f.letter || f.religion || f.region || f.vibe) return null;
        return `/baby-names/${seoSlug(f.rashi)}-rashi-${g}/`;
    }
    if (f.region && (f.religion || f.vibe)) return null;
    const parts = [];
    if (f.vibe) {
        const st = STYLE_SLUGS[f.vibe];
        if (!st) return null;
        parts.push(st.slug);
    }
    if (f.religion) {
        if (f.religion === 'Pan-Indian') return null;
        parts.push(seoSlug(f.religion));
    }
    if (f.region) {
        if (f.region === 'Pan-Indian') return null;
        parts.push(seoSlug(f.region));
    }
    const base = parts.length ? `${parts.join('-')}-${g}` : g;
    return `/baby-names/${base}/${f.letter ? f.letter.toLowerCase() + '/' : ''}`;
}

// Human titles for a filter combination, e.g. "Modern Hindu Baby Boy Names Starting with A"
function describeFilters(f, count, sampleNames) {
    const style = f.vibe && STYLE_SLUGS[f.vibe] ? STYLE_SLUGS[f.vibe].label : '';
    const who = f.gender === 'Boy' ? 'Baby Boy Names'
        : f.gender === 'Girl' ? 'Baby Girl Names'
        : f.gender === 'Unisex' ? 'Unisex Baby Names' : 'Baby Names';
    const community = [
        f.religion && f.religion !== 'Pan-Indian' ? f.religion : '',
        f.region && f.region !== 'Pan-Indian' ? f.region : '',
        f.rashi ? `${f.rashi} Rashi` : '',
        f.nakshatra ? `${f.nakshatra} Nakshatra` : ''
    ].filter(Boolean).join(' ');
    const indian = community ? '' : 'Indian';
    let h1 = [style, community, indian, who].filter(Boolean).join(' ');
    if (f.letter) h1 += ` Starting with ${f.letter.toUpperCase()}`;
    const title = `${h1}${f.letter ? '' : ' with Meaning'} | ${SITE_NAME}`;
    const sample = (sampleNames || []).slice(0, 3).join(', ');
    let description = `Explore ${count} ${h1} with meanings, pronunciation, rashi, nakshatra and numerology${sample ? `, like ${sample}` : ''}. Shortlist favourites and share on WhatsApp.`;
    if (description.length > 160) description = description.slice(0, 157).replace(/[\s,]+\S*$/, '') + '…';
    return { h1, title, description };
}
