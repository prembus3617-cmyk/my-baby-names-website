#!/usr/bin/env node
// Local preview server for Aarambh Names: serves the folder exactly like Vercel does
// (folder URLs like /name/shivansh/ load their index.html).
//
//   npm run preview            then open http://localhost:5517
//   PORT=8080 npm run preview  to use another port
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SITE_DIR=dist serves the deploy output instead of the project folder
const ROOT = process.env.SITE_DIR ? path.resolve(process.env.SITE_DIR) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 5517;
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
    '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon'
};

http.createServer((req, res) => {
    let urlPath;
    try { urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400); return res.end('Bad request'); }
    // Same behaviour as vercel.json "trailingSlash": true
    const ext = path.extname(urlPath);
    if (!ext && !urlPath.endsWith('/')) {
        const q = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
        res.writeHead(308, { Location: urlPath + '/' + q }); return res.end();
    }
    const file = path.join(ROOT, urlPath.endsWith('/') ? urlPath + 'index.html' : urlPath);
    if (!file.startsWith(ROOT + path.sep) || file.includes(`${path.sep}.claude${path.sep}`)) { res.writeHead(403); return res.end('Forbidden'); }
    fs.readFile(file, (err, data) => {
        if (err) {
            // Like Vercel: unknown URLs get the custom 404 page with a 404 status
            return fs.readFile(path.join(ROOT, '404.html'), (e2, page) => {
                res.writeHead(404, { 'Content-Type': e2 ? 'text/plain; charset=utf-8' : 'text/html; charset=utf-8' });
                res.end(e2 ? '404: not found' : page);
            });
        }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
    });
}).listen(PORT, () => {
    console.log(`Aarambh Names preview: http://localhost:${PORT}`);
    console.log('Press Ctrl+C to stop.');
});
