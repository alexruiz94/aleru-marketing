import { chromium } from 'playwright-core';
import { FIXTURES, USUARIO_CAJERO, resetState } from './fixtures.mjs';

resetState();
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.route((u) => u.host === 'localhost:38400', async (r) => {
	const req = r.request(); const url = new URL(req.url());
	const hit = FIXTURES[url.pathname];
	let body;
	if (typeof hit === 'function') body = hit(url, req.method(), req.postDataJSON?.() ?? null);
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
await p.waitForTimeout(2500);

async function tryClick(loc, label, opts = {}) {
	try { await loc.click({ timeout: 6000, ...opts }); console.log('ok:', label); return true; }
	catch (e) { console.log('FAIL:', label, '—', e.message.split('\n').slice(2, 8).join(' | ')); return false; }
}
const dumpCerrar = async (label) => {
	const all = p.locator('button[aria-label="Cerrar"]');
	const n = await all.count();
	console.log(`[${label}] aria-label=Cerrar count: ${n}`);
	for (let i = 0; i < n; i++) {
		const el = all.nth(i);
		console.log(`  #${i}`, await el.evaluate((e) => `${e.className.slice(0, 60)} | z:${getComputedStyle(e).zIndex}`));
	}
};

await tryClick(p.locator('button[title="Panel del turno"]'), 'Panel');
await p.waitForTimeout(1500);
await dumpCerrar('panel abierto');
await tryClick(p.locator('text=Ver cuadre').first(), 'Ver cuadre');
await p.waitForTimeout(1200);
await dumpCerrar('tras ver cuadre');
// pin supervisor
const sup = p.locator('text=Supervisor Demo').first();
console.log('sup count:', await sup.count());
if (await sup.count()) {
	await tryClick(sup, 'supervisor');
	for (const d of ['1', '2', '3', '4'])
		await p.getByRole('button', { name: d, exact: true }).last().click().catch((e) => console.log('digito', d, 'fail', e.message.slice(0, 80)));
	await p.waitForTimeout(500);
	await tryClick(p.getByRole('button', { name: /autorizar/i }), 'Autorizar');
}
await p.waitForTimeout(1500);
await dumpCerrar('tras pin/cuadre');
await p.screenshot({ path: 'web/debug-cuadre.png' });
await tryClick(p.locator('button[aria-label="Cerrar"]').last(), 'cerrar cuadre', { force: true });
await p.waitForTimeout(1200);
await dumpCerrar('tras cerrar cuadre');
// qué hay encima de Ventas del turno
const vt = p.locator('text=Ventas del turno').first();
const box = await vt.boundingBox();
console.log('VT box:', JSON.stringify(box));
if (box) {
	console.log('elementFromPoint:', await p.evaluate(({ x, y }) => {
		const el = document.elementFromPoint(x, y);
		return el ? `${el.tagName}.${el.className?.toString().slice(0, 90)}` : 'null';
	}, { x: box.x + box.width / 2, y: box.y + box.height / 2 }));
}
await p.screenshot({ path: 'web/debug-panel-2.png' });
await b.close();
