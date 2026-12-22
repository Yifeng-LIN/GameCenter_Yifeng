// node tools/monde/jouets.mjs : fabrique game/assets/monde/jouets.webp + jouets.json (il faut playwright)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), DIR = path.dirname(new URL(import.meta.url).pathname), GAME = path.join(DIR, '../../game');
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/jouets.html' ? path.join(DIR, 'jouets.html') : path.join(GAME, path.normalize(u)); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await b.newPage(); pg.on('pageerror', (e) => console.log(e.message)); pg.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await pg.goto(`http://localhost:${srv.address().port}/jouets.html`); await pg.waitForFunction(() => document.title === 'ok', null, { timeout: 180000, polling: 500 });
const u = await pg.evaluate(() => C.toDataURL('image/webp', 0.86)), out = path.join(GAME, 'assets/monde/'); fs.writeFileSync(out + 'jouets.webp', Buffer.from(u.split(',')[1], 'base64')); fs.writeFileSync(out + 'jouets.json', JSON.stringify(await pg.evaluate(() => J)));
console.log('jouets.webp', fs.statSync(out + 'jouets.webp').size); await b.close(); srv.close();
