import { chromium } from 'playwright-core';
import { FIXTURES, USUARIO_CAJERO, resetState } from './fixtures.mjs';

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
p.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));
p.on('response', (r) => { if (r.url().includes('supervisores')) console.log('SUP RESP:', r.status(), r.url()); });
await p.addInitScript(`
	localStorage.setItem('aleru_token', 'x');
	localStorage.setItem('aleru_usuario', ${JSON.stringify(JSON.stringify(USUARIO_CAJERO))});
	sessionStorage.setItem('aleru_bienvenida', '1');
	localStorage.setItem('tpv_caja_id', '1');
`);
await p.goto('http://localhost:38411/vender', { waitUntil: 'networkidle' });
await p.waitForTimeout(2500);

// chequeo directo del fetch dentro de la página
const sup = await p.evaluate(async () => {
	const r = await fetch('http://localhost:38400/api/usuarios/supervisores');
	return r.status + ' ' + JSON.stringify(await r.json());
});
console.log('supervisores directo:', sup);

for (const n of ['Refresco 355ml', 'Café molido 250g']) {
	await p.locator(`text=${n}`).first().click(); await p.waitForTimeout(300);
}
await p.locator('text=Cliente general').first().click(); await p.waitForTimeout(500);
await p.locator('input[placeholder*="identificaci"], input[placeholder*="Identificaci"], input[placeholder*="nombre"], input[placeholder*="Nombre"]').first().fill('María').catch(async () => {
	await p.locator('input[type="text"]').last().fill('María');
});
await p.waitForTimeout(800);
await p.locator('text=María Pérez').first().click(); await p.waitForTimeout(400);
await p.getByRole('button', { name: /cobrar/i }).first().click(); await p.waitForTimeout(1200);
await p.locator('text=CxC').first().click(); await p.waitForTimeout(700);
await p.getByRole('button', { name: /agregar pago/i }).click(); await p.waitForTimeout(700);
await p.getByRole('button', { name: /emitir/i }).first().click(); await p.waitForTimeout(2500);
console.log('pin modal html:', (await p.locator('div.z-\\[80\\]').innerHTML().catch(() => 'NO MODAL')).slice(0, 600));
await p.screenshot({ path: 'web/debug-fiado.png' });
await b.close();
