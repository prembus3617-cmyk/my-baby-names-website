#!/usr/bin/env node
/**
 * Add names from a spreadsheet (CSV) to data/names.json.
 *
 *   npm run import:names -- new-names.csv          check and add
 *   npm run import:names -- new-names.csv --dry    check only, change nothing
 *
 * Save your Excel / Google Sheet as CSV with a header row. Columns (only the first four are required):
 *   name, gender, origin, meaning, pronunciation, theme, similar, symbol, religions, regions, rashi, nakshatra
 * - gender: Boy, Girl or Unisex
 * - theme: Vedic & Spiritual, Modern & Sleek, Traditional & Classic, Royal & Classic, Nature & Elements, Melodic & Short
 * - similar / religions / regions: several values separated by ; (e.g. "Rudra; Advait")
 * - symbol, rashi, nakshatra: leave empty to have them chosen automatically from the name and its meaning
 *
 * New names get the next free ids and are ranked after the existing names. Rows whose name already exists are
 * skipped (reported), never overwritten. Nothing is written if any row has an error. Then run: npm run build
 */
import fs from 'node:fs';
import path from 'node:path';
import { readNames, validateNames, writeNamesJson } from './names-data.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const dry = args.includes('--dry');
if (!file) { console.error('Usage: npm run import:names -- your-file.csv [--dry]'); process.exit(1); }

// RFC 4180 CSV: quoted fields may contain commas, quotes ("") and line breaks
function parseCsv(text) {
    const rows = []; let row = [], field = '', q = false;
    text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (q) {
            if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c;
        } else if (c === '"') q = true;
        else if (c === ',') { row.push(field); field = ''; }
        else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field); rows.push(row); row = []; field = ''; }
        else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

const HEADER_ALIASES = { vibe: 'theme', meanings: 'meaning', pronounciation: 'pronunciation', 'similar names': 'similar', religion: 'religions', region: 'regions' };
const list = (v) => v.split(/[;|]/).map((s) => s.trim()).filter(Boolean);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

const rows = parseCsv(fs.readFileSync(path.resolve(file), 'utf8'));
if (rows.length < 2) { console.error('The CSV needs a header row and at least one name.'); process.exit(1); }
const header = rows[0].map((h) => { const k = h.trim().toLowerCase(); return HEADER_ALIASES[k] || k; });
for (const need of ['name', 'gender', 'origin', 'meaning']) if (!header.includes(need)) { console.error(`Missing column "${need}". Columns found: ${header.join(', ')}`); process.exit(1); }

const names = readNames();
const existing = new Set(names.map((n) => n.name.toLowerCase()));
let nextId = Math.max(0, ...names.map((n) => n.id)) + 1;
let nextRank = Math.max(0, ...names.map((n) => n.rank || 0)) + 1;
const added = [], skipped = [];

for (const r of rows.slice(1)) {
    const v = Object.fromEntries(header.map((h, i) => [h, (r[i] ?? '').trim()]));
    if (!v.name) continue;
    const name = cap(v.name);
    if (existing.has(name.toLowerCase())) { skipped.push(name); continue; }
    existing.add(name.toLowerCase());
    const rec = { id: nextId++, name, gender: cap(v.gender), origin: v.origin, meaning: v.meaning };
    if (v.theme) rec.vibe = v.theme;
    rec.rank = nextRank++;
    if (v.pronunciation) rec.pronunciation = v.pronunciation.startsWith('/') ? v.pronunciation.toLowerCase() : `/${v.pronunciation.toLowerCase()}/`;
    if (v.similar) rec.similar = list(v.similar).map(cap);
    rec.newlyAdded = false;
    if (v.regions) rec.regions = list(v.regions);
    if (v.religions) rec.religions = list(v.religions);
    if (v.nakshatra) rec.nakshatra = v.nakshatra;
    if (v.rashi) rec.rashi = v.rashi;
    if (v.symbol) rec.symbol = v.symbol;
    added.push(rec);
}

const merged = [...names, ...added];
const { errors, warnings } = validateNames(merged);
const newErrors = errors.filter((e) => added.some((a) => e.includes(` ${a.name}:`) || e.includes(`"${a.name}"`)));
console.log(`CSV rows: ${rows.length - 1} | new names: ${added.length} | already on the site (skipped): ${skipped.length}${skipped.length ? ' → ' + skipped.join(', ') : ''}`);
if (warnings.length) console.log(`Warnings: ${warnings.filter((w) => added.some((a) => w.includes(` ${a.name}:`))).length} for new names (e.g. similar names without a page yet)`);
if (errors.length) {
    console.error(`\n${errors.length} error(s), nothing was added:`);
    (newErrors.length ? newErrors : errors).forEach((e) => console.error('  ✗ ' + e));
    process.exit(1);
}
if (dry) { console.log('\nDry run: everything checks out, nothing was changed.'); process.exit(0); }
writeNamesJson(merged);
console.log(`\nAdded ${added.length} name(s) to data/names.json. Now run: npm run build`);
