// Kleiner Startserver ohne zusätzliche Pakete: node server.mjs
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const ORDNER = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 5180;
const ARTEN = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

http.createServer(async (anfrage, antwort) => {
  try {
    let pfad = decodeURIComponent(new URL(anfrage.url, 'http://x').pathname);
    if (pfad.endsWith('/')) pfad += 'index.html';
    const datei = normalize(join(ORDNER, pfad));
    if (!datei.startsWith(ORDNER.endsWith(sep) ? ORDNER : ORDNER + sep)) throw new Error('ausserhalb');
    const inhalt = await readFile(datei);
    antwort.writeHead(200, { 'Content-Type': ARTEN[extname(datei)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    antwort.end(inhalt);
  } catch {
    antwort.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    antwort.end('Nicht gefunden');
  }
}).listen(PORT, () => {
  console.log(`Fadenlicht läuft: http://localhost:${PORT}`);
  for (const netz of Object.values(os.networkInterfaces()).flat()) {
    if (netz && netz.family === 'IPv4' && !netz.internal) console.log(`Am Handy im selben WLAN: http://${netz.address}:${PORT}`);
  }
});
