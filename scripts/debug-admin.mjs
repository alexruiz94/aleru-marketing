import { chromium } from 'playwright-core';
import { FIXTURES, USUARIO_DEMO, resetState } from './fixtures.mjs';

resetState();
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.route((u) => u.host === 'localhost:38400', async (r) => {
	const req = r.request(); const url = new URL(req.url());
	const hit = FIXTURES[url.pathname];
	let body;
	if (typeof hit === 'function') body = hit(url, req.method(), req);
	else if (hit !== undefined) body = hit;
	else { console.log('MISS', req.method(), url.pathname + url.search); body = req.method() === 'GET' ? [] : {}; }
	return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
const p = await ctx.newPage();
p.on('pageerror', (e) => console.log('[pageerror]', String(e).split('\n')[0].slice(0, 300)));
p.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text().slice(0, 200)); });
await p.addInitScript(`
	localStorage.setItem('aleru_token', 'x');
	localStorage.setItem('aleru_usuario', ${JSON.stringify(JSON.stringify(USUARIO_DEMO))});
	sessionStorage.setItem('aleru_bienvenida', '1');
`);
await p.goto('http://localhost:38410/usuarios', { waitUntil: 'networkidle' });
await p.waitForTimeout(1600);
console.log('url:', p.url());
await p.locator('text=Cajero Demo').first().click();
await p.waitForTimeout(2200);
console.log('url tras click:', p.url(), '| 500?', await p.locator('text=/^500$/').count());
await p.screenshot({ path: 'web/debug-admin-1.png' });
await p.locator('button[aria-label^="Administración ·"]').click();
await p.waitForTimeout(700);
await p.locator('a[href="/administracion/jobs"]').first().click();
await p.waitForTimeout(2200);
console.log('url tras jobs:', p.url(), '| 500?', await p.locator('text=/^500$/').count());
await p.screenshot({ path: 'web/debug-admin-2.png' });
await b.close();
