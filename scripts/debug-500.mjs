import { chromium } from 'playwright-core';
import { FIXTURES, USUARIO_DEMO, resetState } from './fixtures.mjs';

const PAGES = (process.argv[2]?.split(',') ?? [
	'compras/proveedores', 'usuarios/3', 'administracion/jobs'
]).map((s) => (s.startsWith('/') ? s : `/${s}`));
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
let errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 500)));
await p.addInitScript(`
	localStorage.setItem('aleru_token', 'x');
	localStorage.setItem('aleru_usuario', ${JSON.stringify(JSON.stringify(USUARIO_DEMO))});
	sessionStorage.setItem('aleru_bienvenida', '1');
`);
for (const pg of PAGES) {
	errs = [];
	await p.goto(`http://localhost:38410${pg}`, { waitUntil: 'networkidle' }).catch(() => {});
	await p.waitForTimeout(2000);
	const is500 = await p.locator('text=/^500$/').count();
	console.log(`\n=== ${pg} → ${is500 ? '500 ERROR' : 'ok'}`);
	for (const e of errs) console.log('  [pageerror]', e.split('\n')[0]);
}
await b.close();
