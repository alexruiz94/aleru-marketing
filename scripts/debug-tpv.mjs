import { chromium } from 'playwright-core';
import { FIXTURES, USUARIO_CAJERO } from './fixtures.mjs';

const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.route((u) => u.host === 'localhost:38400', async (r) => {
	const req = r.request(); const url = new URL(req.url());
	const hit = FIXTURES[url.pathname];
	let body;
	if (typeof hit === 'function') body = hit(url);
	else if (hit !== undefined) body = hit;
	else { console.log('MISS', req.method(), url.pathname + url.search); body = req.method() === 'GET' ? [] : {}; }
	return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
const p = await ctx.newPage();
p.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 200)));
await p.addInitScript(`
	localStorage.setItem('aleru_token', 'x');
	localStorage.setItem('aleru_usuario', ${JSON.stringify(JSON.stringify(USUARIO_CAJERO))});
	sessionStorage.setItem('aleru_bienvenida', '1');
	localStorage.setItem('tpv_caja_id', '1');
`);
await p.goto('http://localhost:38411/vender', { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);

const cards = p.locator('text=Empanada de queso');
console.log('matches:', await cards.count());
for (const el of await cards.all()) {
	const vis = await el.isVisible();
	const box = await el.boundingBox();
	const tag = await el.evaluate((e) => `${e.tagName} ${e.className?.toString().slice(0, 50) ?? ''}`);
	console.log(' -', tag, '| visible:', vis, '| box:', JSON.stringify(box));
}
// qué elemento recibe el click en el centro de la tarjeta
const box = await cards.first().boundingBox();
if (box) {
	const intercepta = await p.evaluate(({ x, y }) => {
		const el = document.elementFromPoint(x, y);
		return el ? `${el.tagName}.${el.className?.toString().slice(0, 80)}` : 'null';
	}, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
	console.log('elementFromPoint:', intercepta);
}
// replicar agregarAlCarrito paso a paso
async function tryClick(loc, label, timeout = 5000) {
	try { await loc.click({ timeout }); console.log('ok:', label); return true; }
	catch (e) { console.log('FAIL:', label, '—', e.message.split('\n').slice(2, 5).join(' | ')); return false; }
}
for (const nombre of ['Refresco 355ml', 'Café molido 250g']) {
	if (!(await tryClick(p.locator(`text=${nombre}`).first(), nombre))) break;
	await p.waitForTimeout(300);
}
if (await tryClick(p.locator('text=Empanada de queso').first(), 'Empanada')) {
	await p.waitForTimeout(400);
	const nota = p.locator('textarea').first();
	if (await nota.count()) {
		await nota.fill('Sin cebolla, bien tostada');
		await tryClick(p.getByRole('button', { name: /guardar/i }).last(), 'Guardar nota');
	}
}
await p.waitForTimeout(600);
console.log('cliente-general matches:', await p.locator('text=Cliente general').count());
if (await tryClick(p.locator('text=Cliente general').first(), 'Cliente general')) {
	await p.waitForTimeout(500);
	console.log('inputs:', await p.locator('input').count());
	const input = p.locator('input[placeholder]').first();
	await input.fill('María');
	await p.waitForTimeout(800);
	console.log('maría matches:', await p.locator('text=María Pérez').count());
	await tryClick(p.locator('text=María Pérez').first(), 'María Pérez');
	await p.waitForTimeout(400);
}
console.log('cobrar matches:', await p.getByRole('button', { name: /cobrar/i }).count());
await tryClick(p.getByRole('button', { name: /cobrar/i }).first(), 'COBRAR');
await p.waitForTimeout(1200);
await p.screenshot({ path: 'web/debug-tpv-final.png' });
await b.close();
