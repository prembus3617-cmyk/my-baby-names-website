#!/usr/bin/env node
/**
 * Name data: data/names.json is the single source of truth.
 *
 *   node scripts/names-data.mjs          check data/names.json, then generate assets/js/names-data.js
 *   node scripts/names-data.mjs --check  check only (exit code 1 on any error)
 *
 * Errors stop the build, so a bad record can never reach the live site. Warnings are printed but don't stop it.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_FILE = path.join(ROOT, 'data', 'names.json');
const OUT_FILE = path.join(ROOT, 'assets', 'js', 'names-data.js');

export const FIELDS = ['id', 'name', 'gender', 'origin', 'meaning', 'vibe', 'rank', 'pronunciation', 'similar', 'newlyAdded',
    'regions', 'religions', 'nakshatra', 'rashi', 'numerology', 'etymology', 'symbol'];
export const REQUIRED = ['id', 'name', 'gender', 'origin', 'meaning'];
export const GENDERS = ['Boy', 'Girl', 'Unisex'];
export const THEMES = ['Vedic & Spiritual', 'Modern & Sleek', 'Traditional & Classic', 'Royal & Classic', 'Nature & Elements', 'Melodic & Short'];
export const RELIGIONS = ['Hindu', 'Sikh', 'Muslim', 'Christian', 'Jain', 'Pan-Indian'];
export const REGIONS = ['Pan-Indian', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Hindi', 'Marathi', 'Gujarati', 'Bengali', 'Punjabi'];

const slugOf = (name) => String(name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Rashi / nakshatra names and the symbol list come from the site's own code, so the checks never drift from it
function siteVocabulary() {
    const ctx = {};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets', 'js', 'naming-engine.js'), 'utf8') + ';this.R=RASHIS;this.N=NAKSHATRAS;', ctx);
    const explore = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'app', 'explore.js'), 'utf8');
    const block = explore.slice(explore.indexOf('const SYMBOL_COLORS = {'), explore.indexOf('};', explore.indexOf('const SYMBOL_COLORS = {')) + 2);
    const symbols = new Set([...block.matchAll(/(?:'([a-z-]+)'|([a-z]+))\s*:/g)].map((m) => m[1] || m[2]));
    return { rashis: new Set(ctx.R.map((r) => r.key)), nakshatras: new Set(ctx.N.map((n) => n[0])), symbols };
}

/** Returns { errors: string[], warnings: string[] } for a list of records. */
export function validateNames(names) {
    const errors = [], warnings = [];
    if (!Array.isArray(names)) return { errors: ['data/names.json must be a JSON array'], warnings };
    const vocab = siteVocabulary();
    const seen = { id: new Map(), name: new Map(), slug: new Map(), rank: new Map() };
    const byName = new Map(names.map((n) => [String(n?.name || '').toLowerCase(), n]));
    names.forEach((n, i) => {
        const at = `#${i + 1} ${n?.name || '(no name)'}`;
        const err = (m) => errors.push(`${at}: ${m}`), warn = (m) => warnings.push(`${at}: ${m}`);
        if (!n || typeof n !== 'object' || Array.isArray(n)) return err('record is not an object');
        for (const k of Object.keys(n)) if (!FIELDS.includes(k)) err(`unknown field "${k}" (typo?)`);
        for (const k of REQUIRED) if (n[k] === undefined || n[k] === '' || n[k] === null) err(`missing "${k}"`);
        if (n.id !== undefined && !Number.isInteger(n.id)) err('id must be a whole number');
        if (typeof n.name === 'string' && !/^[A-Z][A-Za-z'-]*$/.test(n.name)) err(`name "${n.name}" must be one word starting with a capital letter`);
        if (n.gender !== undefined && !GENDERS.includes(n.gender)) err(`gender must be ${GENDERS.join(' / ')}`);
        for (const k of ['origin', 'meaning', 'pronunciation', 'etymology']) {
            if (n[k] !== undefined && typeof n[k] !== 'string') err(`${k} must be text`);
            else if (typeof n[k] === 'string' && n[k] !== n[k].trim()) err(`${k} has spaces at the start or end`);
        }
        if (typeof n.meaning === 'string' && n.meaning.length > 200) err('meaning is longer than 200 characters');
        if (n.vibe !== undefined && !THEMES.includes(n.vibe)) err(`theme "${n.vibe}" must be one of: ${THEMES.join(', ')}`);
        if (n.pronunciation !== undefined && !/^\/[a-z]+(?:-[a-z]+)*\/$/.test(n.pronunciation)) err(`pronunciation "${n.pronunciation}" should look like /ee-shaan/`);
        if (n.rank !== undefined && (!Number.isInteger(n.rank) || n.rank < 1)) err('rank must be a whole number from 1');
        if (n.newlyAdded !== undefined && typeof n.newlyAdded !== 'boolean') err('newlyAdded must be true or false');
        if (n.numerology !== undefined && !(Number.isInteger(n.numerology) && n.numerology >= 1 && n.numerology <= 9)) err('numerology must be 1–9');
        if (n.rashi !== undefined && !vocab.rashis.has(n.rashi)) err(`rashi "${n.rashi}" must be one of: ${[...vocab.rashis].join(', ')}`);
        if (n.nakshatra !== undefined && !vocab.nakshatras.has(n.nakshatra)) err(`unknown nakshatra "${n.nakshatra}"`);
        if (n.symbol !== undefined && !vocab.symbols.has(n.symbol)) err(`symbol "${n.symbol}" is not one of the site's icons`);
        for (const [k, allowed] of [['religions', RELIGIONS], ['regions', REGIONS]]) {
            if (n[k] === undefined) continue;
            if (!Array.isArray(n[k]) || !n[k].length) err(`${k} must be a non-empty list`);
            else n[k].filter((v) => !allowed.includes(v)).forEach((v) => err(`${k}: "${v}" must be one of ${allowed.join(', ')}`));
        }
        if (n.similar !== undefined) {
            if (!Array.isArray(n.similar) || n.similar.some((s) => typeof s !== 'string')) err('similar must be a list of names');
            else for (const s of n.similar) {
                const t = byName.get(s.toLowerCase());
                if (s.toLowerCase() === String(n.name).toLowerCase()) err('lists itself as a similar name');
                else if (!t) warn(`similar name "${s}" has no page on the site yet`);
                else if (n.gender !== 'Unisex' && t.gender !== 'Unisex' && t.gender !== n.gender) err(`similar name "${s}" is a ${t.gender.toLowerCase()} name`);
            }
        }
        for (const k of ['pronunciation', 'vibe', 'rank', 'similar', 'symbol']) if (n[k] === undefined) warn(`no ${k}`);
        for (const [k, v] of [['id', n.id], ['name', String(n.name || '').toLowerCase()], ['slug', slugOf(n.name || '')], ['rank', n.rank]]) {
            if (v === undefined || v === '') continue;
            if (seen[k].has(v)) err(`same ${k} as ${seen[k].get(v)}`);
            else seen[k].set(v, at);
        }
    });
    return { errors, warnings };
}

export function readNames() {
    try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
    catch (e) { throw new Error(`data/names.json is not valid JSON: ${e.message}`); }
}

export function writeNamesJson(names) {
    fs.writeFileSync(DATA_FILE, '[\n' + names.map((r) => '  ' + JSON.stringify(r)).join(',\n') + '\n]\n');
}

function generate(names) {
    const line = (n) => '    ' + JSON.stringify(n);
    fs.writeFileSync(OUT_FILE, `// GENERATED from data/names.json by scripts/names-data.mjs. Do not edit by hand:
// edit data/names.json (or use npm run import:names) and run npm run build.
// Loaded by index.html and by scripts/build-seo.mjs.
const defaultIndianBabyNames = [
${names.map(line).join(',\n')}
];
`);
}

function report({ errors, warnings }, total) {
    if (warnings.length) {
        console.log(`Name data: ${warnings.length} warning(s)`);
        const counts = {};
        warnings.forEach((w) => { const k = w.replace(/^#\d+ \S+: /, '').replace(/"[^"]*"/, '"…"'); counts[k] = (counts[k] || 0) + 1; });
        Object.entries(counts).forEach(([k, c]) => console.log(`  ${c} × ${k}`));
    }
    if (errors.length) {
        console.error(`\nName data: ${errors.length} error(s), nothing was built:`);
        errors.forEach((e) => console.error('  ✗ ' + e));
    } else console.log(`Name data: ${total} names OK`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    let names;
    try { names = readNames(); } catch (e) { console.error(e.message); process.exit(1); }
    const result = validateNames(names);
    report(result, names.length);
    if (result.errors.length) process.exit(1);
    if (!process.argv.includes('--check')) { generate(names); console.log('Generated assets/js/names-data.js'); }
}
