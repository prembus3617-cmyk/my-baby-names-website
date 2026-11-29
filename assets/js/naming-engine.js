// Aarambh Names: naming engine (pure functions, no DOM).
// Shared by index.html and scripts/build-seo.mjs.

// =====================================================================
// INDIAN NAMING ENGINE: Rashi, Nakshatra, Akshara, Numerology, Culture
// Every value can be supplied on a record (rashi, nakshatra, numerology,
// religions, regions, etymology). Missing values are calculated here, so
// existing records and saved custom names never break.
// =====================================================================
// sym: zodiac glyph + U+FE0E so phones show it as text, not an emoji
const RASHIS = [
    { key: 'Mesh', en: 'Aries', sym: '\u2648\uFE0E' }, { key: 'Vrishabh', en: 'Taurus', sym: '\u2649\uFE0E' }, { key: 'Mithun', en: 'Gemini', sym: '\u264A\uFE0E' },
    { key: 'Kark', en: 'Cancer', sym: '\u264B\uFE0E' }, { key: 'Simha', en: 'Leo', sym: '\u264C\uFE0E' }, { key: 'Kanya', en: 'Virgo', sym: '\u264D\uFE0E' },
    { key: 'Tula', en: 'Libra', sym: '\u264E\uFE0E' }, { key: 'Vrishchik', en: 'Scorpio', sym: '\u264F\uFE0E' }, { key: 'Dhanu', en: 'Sagittarius', sym: '\u2650\uFE0E' },
    { key: 'Makar', en: 'Capricorn', sym: '\u2651\uFE0E' }, { key: 'Kumbh', en: 'Aquarius', sym: '\u2652\uFE0E' }, { key: 'Meen', en: 'Pisces', sym: '\u2653\uFE0E' }
];
const RASHI_EN = Object.fromEntries(RASHIS.map(r => [r.key, r.en]));
const RASHI_SYM = Object.fromEntries(RASHIS.map(r => [r.key, r.sym]));

// Traditional naming chart (Avakahada chakra): 27 nakshatras × 4 padas.
// Each pada: [display syllable, rashi, romanised lookup keys]. Retroflex-only
// syllables (ट, ड, ण …) have no romanised key, because English spellings such as
// "Ta" or "Di" almost always mean the dental sound (त, द) in Indian names.
const NAKSHATRAS = [
    ['Ashwini', [['Chu', 'Mesh', ['chu']], ['Che', 'Mesh', ['che']], ['Cho', 'Mesh', ['cho']], ['La', 'Mesh', ['la']]]],
    ['Bharani', [['Li', 'Mesh', ['li']], ['Lu', 'Mesh', ['lu']], ['Le', 'Mesh', ['le']], ['Lo', 'Mesh', ['lo']]]],
    ['Krittika', [['A', 'Mesh', ['a']], ['I', 'Vrishabh', ['i']], ['U', 'Vrishabh', ['u']], ['E', 'Vrishabh', ['e']]]],
    ['Rohini', [['O', 'Vrishabh', ['o']], ['Va', 'Vrishabh', ['va']], ['Vi', 'Vrishabh', ['vi']], ['Vu', 'Vrishabh', ['vu']]]],
    ['Mrigashira', [['Ve', 'Vrishabh', ['ve']], ['Vo', 'Vrishabh', ['vo']], ['Ka', 'Mithun', ['ka']], ['Ki', 'Mithun', ['ki']]]],
    ['Ardra', [['Ku', 'Mithun', ['ku']], ['Gha', 'Mithun', ['gha']], ['Nga', 'Mithun', ['ng']], ['Chha', 'Mithun', ['chha']]]],
    ['Punarvasu', [['Ke', 'Mithun', ['ke']], ['Ko', 'Mithun', ['ko']], ['Ha', 'Mithun', ['ha']], ['Hi', 'Kark', ['hi']]]],
    ['Pushya', [['Hu', 'Kark', ['hu']], ['He', 'Kark', ['he']], ['Ho', 'Kark', ['ho']], ['Ḍa', 'Kark', []]]],
    ['Ashlesha', [['Ḍi', 'Kark', []], ['Ḍu', 'Kark', []], ['Ḍe', 'Kark', []], ['Ḍo', 'Kark', []]]],
    ['Magha', [['Ma', 'Simha', ['ma']], ['Mi', 'Simha', ['mi']], ['Mu', 'Simha', ['mu']], ['Me', 'Simha', ['me']]]],
    ['Purva Phalguni', [['Mo', 'Simha', ['mo']], ['Ṭa', 'Simha', []], ['Ṭi', 'Simha', []], ['Ṭu', 'Simha', []]]],
    ['Uttara Phalguni', [['Ṭe', 'Simha', []], ['Ṭo', 'Kanya', []], ['Pa', 'Kanya', ['pa']], ['Pi', 'Kanya', ['pi']]]],
    ['Hasta', [['Pu', 'Kanya', ['pu']], ['Sha', 'Kanya', ['sha']], ['Ṇa', 'Kanya', []], ['Ṭha', 'Kanya', []]]],
    ['Chitra', [['Pe', 'Kanya', ['pe']], ['Po', 'Kanya', ['po']], ['Ra', 'Tula', ['ra']], ['Ri', 'Tula', ['ri']]]],
    ['Swati', [['Ru', 'Tula', ['ru']], ['Re', 'Tula', ['re']], ['Ro', 'Tula', ['ro']], ['Ta', 'Tula', ['ta']]]],
    ['Vishakha', [['Ti', 'Tula', ['ti']], ['Tu', 'Tula', ['tu']], ['Te', 'Tula', ['te']], ['To', 'Vrishchik', ['to']]]],
    ['Anuradha', [['Na', 'Vrishchik', ['na']], ['Ni', 'Vrishchik', ['ni']], ['Nu', 'Vrishchik', ['nu']], ['Ne', 'Vrishchik', ['ne']]]],
    ['Jyeshtha', [['No', 'Vrishchik', ['no']], ['Ya', 'Vrishchik', ['ya']], ['Yi', 'Vrishchik', ['yi']], ['Yu', 'Vrishchik', ['yu']]]],
    ['Moola', [['Ye', 'Dhanu', ['ye']], ['Yo', 'Dhanu', ['yo']], ['Bha', 'Dhanu', ['bha']], ['Bhi', 'Dhanu', ['bhi']]]],
    ['Purva Ashadha', [['Bhu', 'Dhanu', ['bhu']], ['Dha', 'Dhanu', ['dha']], ['Pha', 'Dhanu', ['pha']], ['Ḍha', 'Dhanu', []]]],
    ['Uttara Ashadha', [['Bhe', 'Dhanu', ['bhe']], ['Bho', 'Makar', ['bho']], ['Ja', 'Makar', ['ja']], ['Ji', 'Makar', ['ji']]]],
    ['Shravana', [['Ju / Khi', 'Makar', ['ju', 'khi']], ['Je / Khu', 'Makar', ['je', 'khu']], ['Jo / Khe', 'Makar', ['jo', 'khe']], ['Kha / Kho', 'Makar', ['kha', 'kho']]]],
    ['Dhanishta', [['Ga', 'Makar', ['ga']], ['Gi', 'Makar', ['gi']], ['Gu', 'Kumbh', ['gu']], ['Ge', 'Kumbh', ['ge']]]],
    ['Shatabhisha', [['Go', 'Kumbh', ['go']], ['Sa', 'Kumbh', ['sa']], ['Si', 'Kumbh', ['si']], ['Su', 'Kumbh', ['su']]]],
    ['Purva Bhadrapada', [['Se', 'Kumbh', ['se']], ['So', 'Kumbh', ['so']], ['Da', 'Kumbh', ['da']], ['Di', 'Meen', ['di']]]],
    ['Uttara Bhadrapada', [['Du', 'Meen', ['du']], ['Tha', 'Meen', ['tha']], ['Jha', 'Meen', ['jha']], ['Ña', 'Meen', []]]],
    ['Revati', [['De', 'Meen', ['de']], ['Do', 'Meen', ['do']], ['Cha', 'Meen', ['cha']], ['Chi', 'Meen', ['chi']]]]
];

// Lookup tables built from the chart
const SYLLABLE_CHART = {};   // 'ki' -> { nakshatra, pada, rashi, syllable }
const UNIT_FALLBACK = {};    // 'th' -> first chart entry for that consonant
NAKSHATRAS.forEach(([nak, padas]) => padas.forEach(([display, rashi, keys], i) => keys.forEach(k => {
    const entry = { nakshatra: nak, pada: i + 1, rashi, syllable: display };
    SYLLABLE_CHART[k] = entry;
    const unit = k.replace(/[aeiou]+$/, '');
    if (unit && !UNIT_FALLBACK[unit]) UNIT_FALLBACK[unit] = entry;
})));

const NUMEROLOGY = {
    1: { planet: 'Surya (Sun)', trait: 'Leadership, independence and confidence' },
    2: { planet: 'Chandra (Moon)', trait: 'Sensitivity, harmony and imagination' },
    3: { planet: 'Guru (Jupiter)', trait: 'Wisdom, optimism and learning' },
    4: { planet: 'Rahu', trait: 'Discipline and original thinking' },
    5: { planet: 'Budh (Mercury)', trait: 'Communication, wit and versatility' },
    6: { planet: 'Shukra (Venus)', trait: 'Love, beauty and devotion to family' },
    7: { planet: 'Ketu', trait: 'Intuition, depth and spirituality' },
    8: { planet: 'Shani (Saturn)', trait: 'Perseverance, patience and responsibility' },
    9: { planet: 'Mangal (Mars)', trait: 'Courage, energy and compassion' }
};
const CHALDEAN = { a:1, b:2, c:3, d:4, e:5, f:8, g:3, h:5, i:1, j:1, k:2, l:3, m:4, n:5, o:7, p:8, q:1, r:2, s:3, t:4, u:6, v:6, w:6, x:5, y:1, z:7 };

const RELIGIONS = ['Hindu', 'Sikh', 'Muslim', 'Christian', 'Jain', 'Pan-Indian'];
const REGIONS = ['Pan-Indian', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Hindi', 'Marathi', 'Gujarati', 'Bengali', 'Punjabi'];

// Culture/region tags for the original records (new records carry these fields directly)
const CULTURE_OVERRIDES = {
    Aman: ['Pan-Indian', 'Hindu', 'Muslim', 'Sikh'], Samar: ['Pan-Indian', 'Hindu', 'Muslim'], Naira: ['Pan-Indian', 'Hindu', 'Muslim'],
    Suhana: ['Pan-Indian', 'Hindu', 'Muslim'], Chirag: ['Pan-Indian', 'Hindu', 'Muslim'], Mannat: ['Sikh', 'Pan-Indian', 'Hindu', 'Muslim'],
    Inaya: ['Muslim', 'Pan-Indian'], Ayra: ['Muslim', 'Pan-Indian'], Aayat: ['Muslim'],
    Miransh: ['Hindu'], Kimaya: ['Hindu', 'Pan-Indian'], Mishka: ['Pan-Indian', 'Hindu'], Diva: ['Pan-Indian'],
    Veer: ['Hindu', 'Sikh', 'Jain'], Arjun: ['Hindu', 'Sikh'], Gautam: ['Hindu', 'Jain'],
    Simran: ['Sikh', 'Hindu'], Navneet: ['Sikh', 'Hindu'], Harleen: ['Sikh'], Gurpreet: ['Sikh'], Jaspreet: ['Sikh'], Fateh: ['Sikh']
};
const REGION_OVERRIDES = {
    Bhavesh: ['Gujarati'], Jayesh: ['Gujarati'], Bhavin: ['Gujarati'], Hardik: ['Gujarati', 'Hindi'], Manan: ['Gujarati'],
    Chirag: ['Gujarati', 'Hindi'], Mihir: ['Gujarati', 'Marathi'], Harsh: ['Hindi', 'Gujarati'],
    Atharv: ['Marathi'], Ojas: ['Marathi'], Chinmay: ['Marathi'], Tushar: ['Hindi', 'Marathi'],
    Gaurav: ['Hindi'], Hriday: ['Hindi'], Jatin: ['Hindi', 'Punjabi'], Yuvraj: ['Hindi', 'Punjabi'], Karan: ['Hindi', 'Punjabi'],
    Aman: ['Hindi', 'Punjabi'], Nisha: ['Hindi'], Sunaina: ['Hindi'], Kartik: ['Hindi', 'Tamil'],
    Keya: ['Bengali'], Ishita: ['Bengali', 'Hindi'], Lasya: ['Telugu', 'Kannada'], Hamsika: ['Telugu'], Charvi: ['Telugu', 'Kannada'],
    Bhuvan: ['Kannada', 'Telugu']
};

// First syllable (akshara) of a romanised name, normalised to a chart key
function parseLeadingSyllable(name) {
    const s = String(name || '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
    if (!s) return null;
    const digraphs = ['chh', 'ksh', 'ch', 'bh', 'dh', 'gh', 'jh', 'kh', 'ph', 'sh', 'th'];
    let unit = digraphs.find(d => s.startsWith(d)) || ('aeiou'.includes(s[0]) ? '' : s[0]);
    let rest = s.slice(unit.length);
    let cluster = unit;
    while (rest && !'aeiou'.includes(rest[0])) { cluster += rest[0]; rest = rest.slice(1); } // e.g. Pr-, Shr-, Vy-
    let vowelRaw = (rest.match(/^(aa|ai|au|ee|oo|ou|ei|a|e|i|o|u)/) || [''])[0];
    const vowel = { aa: 'a', ai: 'e', ei: 'e', au: 'o', ou: 'o', ee: 'i', oo: 'u' }[vowelRaw] || vowelRaw || 'a';
    unit = { b: 'v', w: 'v', f: 'ph', q: 'k', x: 'k', ksh: 'k', z: 'jh', c: 'k' }[unit] ?? unit;
    if (unit === 'sh' && vowel !== 'a') unit = 's';             // Shi/Shu/She/Sho follow the Sa row
    const typed = s.slice(0, cluster.length + vowelRaw.length) || s[0];
    return { key: unit + vowel, unit, display: typed.charAt(0).toUpperCase() + typed.slice(1) };
}

function chaldeanNumber(name) {
    let sum = String(name || '').toLowerCase().split('').reduce((t, ch) => t + (CHALDEAN[ch] || 0), 0);
    while (sum > 9) sum = String(sum).split('').reduce((t, d) => t + Number(d), 0);
    return sum || null;
}

function nakshatraInfo(nak) {
    return NAKSHATRAS.find(([n]) => n === nak) || null;
}

function deriveReligions(item) {
    if (Array.isArray(item.religions) && item.religions.length) return item.religions;
    if (CULTURE_OVERRIDES[item.name]) return CULTURE_OVERRIDES[item.name];
    const o = String(item.origin || '').toLowerCase();
    if (/sikh|punjabi/.test(o)) return ['Sikh', 'Pan-Indian'];
    if (/arabic|urdu|quranic|persian/.test(o) && !/sanskrit/.test(o)) return ['Muslim', 'Pan-Indian'];
    if (/hebrew|biblical/.test(o)) return ['Christian'];
    if (/jain/.test(o)) return ['Jain'];
    if (/latin|russian|english/.test(o)) return ['Pan-Indian'];
    return ['Hindu'];
}

function deriveRegions(item) {
    if (Array.isArray(item.regions) && item.regions.length) return item.regions;
    const o = String(item.origin || '').toLowerCase();
    const set = new Set(REGION_OVERRIDES[item.name] || []);
    [['tamil', 'Tamil'], ['telugu', 'Telugu'], ['kannada', 'Kannada'], ['malayalam', 'Malayalam'], ['marathi', 'Marathi'],
     ['gujarati', 'Gujarati'], ['bengali', 'Bengali'], ['punjabi', 'Punjabi'], ['sikh', 'Punjabi'], ['hindi', 'Hindi'], ['urdu', 'Hindi']]
        .forEach(([needle, region]) => { if (o.includes(needle)) set.add(region); });
    if (o.includes('sanskrit') || set.size === 0) set.add('Pan-Indian');
    return [...set];
}

// Full cultural profile for a name record (cached; record fields always win)
const profileCache = new Map();
function getProfile(item) {
    const cacheKey = `${item.id}|${item.name}`;
    if (profileCache.has(cacheKey)) return profileCache.get(cacheKey);
    const syl = parseLeadingSyllable(item.name);
    const chart = syl ? (SYLLABLE_CHART[syl.key] || UNIT_FALLBACK[syl.unit] || null) : null;
    const nakshatra = item.nakshatra || (chart && chart.nakshatra) || null;
    const sameAsChart = chart && nakshatra === chart.nakshatra;
    const nakRow = nakshatraInfo(nakshatra);
    const rashi = item.rashi || (sameAsChart ? chart.rashi : (nakRow ? nakRow[1][0][1] : null));
    const numerology = Number.isInteger(item.numerology) ? item.numerology : chaldeanNumber(item.name);
    const profile = {
        akshara: syl ? syl.display : '',
        chartSyllable: sameAsChart ? chart.syllable : null,
        pada: sameAsChart ? chart.pada : null,
        nakshatra, rashi,
        rashiEn: RASHI_EN[rashi] || '',
        numerology,
        religions: safeDerive(deriveReligions, item),
        regions: safeDerive(deriveRegions, item),
        calculated: { rashi: !item.rashi, nakshatra: !item.nakshatra, numerology: !Number.isInteger(item.numerology) }
    };
    profileCache.set(cacheKey, profile);
    return profile;
}
function safeDerive(fn, item) {
    try { return fn(item); } catch (e) { return ['Pan-Indian']; }
}

// Starting syllables as { display, key } (key is null for retroflex sounds with no common English spelling)
function padaSyllables(filterFn) {
    const out = [];
    NAKSHATRAS.forEach(([nak, padas]) => padas.forEach(([display, r, keys]) => { if (filterFn(nak, r)) out.push({ display, key: keys[0] || null }); }));
    return out;
}
// Nakshatras with at least one pada in the rashi (2 or 3 per rashi)
function nakshatrasInRashi(rashi) {
    return NAKSHATRAS.filter(([, padas]) => padas.some(([, r]) => r === rashi)).map(([n]) => n);
}

function rashiSyllables(rashi) {
    const out = [];
    NAKSHATRAS.forEach(([, padas]) => padas.forEach(([display, r]) => { if (r === rashi) out.push(display); }));
    return out;
}

function buildEtymology(item, p) {
    if (item.etymology) return item.etymology;
    const roots = String(item.origin || '').split('/').map(s => s.trim()).filter(Boolean).join(' and ');
    let text = `${item.name} has ${roots} roots and is understood as “${item.meaning}”.`;
    if (p.nakshatra && p.rashi) {
        text += ` Its opening sound “${p.akshara}” matches the ${p.chartSyllable ? `“${p.chartSyllable}” syllable of ` : ''}${p.nakshatra} nakshatra${p.pada ? ` (pada ${p.pada})` : ''}, which belongs to ${p.rashi} rashi in the traditional naming chart.`;
    }
    return text;
}
