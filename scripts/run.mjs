// Capturas de la web pública — corre las apps reales en dev y responde
// /api/** con fixtures enlatados vía interceptación de Playwright.
// Uso: node run.mjs [--solo tpv-venta,suite-dashboard] [--png]
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FIXTURES, USUARIO_DEMO, USUARIO_OPERADOR, USUARIO_CAJERO } from './fixtures.mjs';

const SUITE = 'http://localhost:38410';
const TPV = 'http://localhost:38411';
const HUB = 'http://localhost:38413';
const ESTACIONES = 'http://localhost:38414';
const OUT_PNG = './web';
const OUT_WEBP = fileURLToPath(new URL('../../aleru-hq/frontend/web/static/capturas/', import.meta.url));

// auth por app — la sesión sale de localStorage (el token no se valida)
const authInit = (usuario, extra = {}) => `
	localStorage.setItem('aleru_token', 'capturas');
	localStorage.setItem('aleru_usuario', ${JSON.stringify(JSON.stringify(usuario))});
	sessionStorage.setItem('aleru_bienvenida', '1');
	${extra}
`;

// intercepta SOLO el host del api — fixtures por path, fallback vacío.
// (un regex por path también atrapaba módulos /@fs/…/api/*.ts de vite)
const API_HOST = 'localhost:38400';
const faltantes = new Set();
async function interceptar(context) {
	await context.route((url) => url.host === API_HOST, async (route) => {
		const req = route.request();
		const url = new URL(req.url());
		const path = url.pathname;
		// SignalR negotiate/posts → fallar rápido (la página sigue con REST)
		if (path.includes('/hub') || path.includes('negotiate')) return route.abort();
		const hit = FIXTURES[path];
		let body;
		if (typeof hit === 'function') body = hit(url, req.method(), req);
		else if (hit !== undefined) body = hit;
		else {
			faltantes.add(`${req.method()} ${path}${url.search}`);
			body = Array.isArray(hit) ? hit : req.method() === 'GET' ? [] : {};
		}
		// fixture binario ({ __archivo }) — el PDF real de la imprenta
		if (body && typeof body === 'object' && body.__archivo) {
			const buf = readFileSync(fileURLToPath(new URL(`./${body.__archivo}`, import.meta.url)));
			return route.fulfill({
				status: 200, contentType: body.__tipo ?? 'application/pdf', body: buf,
				headers: {
					'content-disposition': `inline; filename="${body.__nombre ?? body.__archivo.split('/').pop()}"`,
					'access-control-expose-headers': 'content-disposition'
				}
			});
		}
		return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
	});
}

// ---- objetivos ----
// accion(page): interacción previa al screenshot (abrir modal, clicar ítem…)
const TARGETS = [
	{ nombre: 'suite-dashboard', app: SUITE, ruta: '/', usuario: USUARIO_DEMO },
	{ nombre: 'suite-productos', app: SUITE, ruta: '/productos', usuario: USUARIO_DEMO },
	{ nombre: 'suite-ventas', app: SUITE, ruta: '/ventas/ventas', usuario: USUARIO_DEMO },
	{ nombre: 'suite-finanzas', app: SUITE, ruta: '/finanzas', usuario: USUARIO_DEMO },
	{ nombre: 'suite-bancos', app: SUITE, ruta: '/finanzas/bancos', usuario: USUARIO_DEMO },
	{ nombre: 'suite-conciliacion', app: SUITE, ruta: '/cuadres-jornada', usuario: USUARIO_DEMO },
	{ nombre: 'suite-cuadres', app: SUITE, ruta: '/cuadres', usuario: USUARIO_DEMO },
	{ nombre: 'suite-compras', app: SUITE, ruta: '/compras/ordenes', usuario: USUARIO_DEMO },
	{ nombre: 'suite-orden', app: SUITE, ruta: '/compras/ordenes/1', usuario: USUARIO_DEMO },
	{ nombre: 'suite-reportes', app: SUITE, ruta: '/reportes', usuario: USUARIO_DEMO },
	{ nombre: 'suite-comandas', app: SUITE, ruta: '/comandas/tablero', usuario: USUARIO_DEMO },
	{ nombre: 'suite-cuadre-inventario', app: SUITE, ruta: '/cuadres/1', usuario: USUARIO_DEMO },
	{ nombre: 'suite-fiscal', app: SUITE, ruta: '/fiscal', usuario: USUARIO_DEMO },
	{ nombre: 'suite-fiscal-config', app: SUITE, ruta: '/fiscal/configuracion', usuario: USUARIO_DEMO },
	{ nombre: 'suite-fiscal-emisiones', app: SUITE, ruta: '/fiscal/emisiones', usuario: USUARIO_DEMO },
	{ nombre: 'suite-fiscal-documentos', app: SUITE, ruta: '/fiscal/documentos', usuario: USUARIO_DEMO },
	{ nombre: 'suite-fiscal-notas', app: SUITE, ruta: '/fiscal/notas', usuario: USUARIO_DEMO },
	// el documento fiscal real — PDF emitido por la imprenta (HKA)
	{ nombre: 'suite-fiscal-documento', app: SUITE, ruta: '/fiscal/documentos', usuario: USUARIO_DEMO,
		accion: async (p) => {
			await p.locator('[aria-label="acciones"]').first().click();
			await p.waitForTimeout(400);
			await p.getByText('Ver documento').first().click();
			await p.waitForTimeout(3500);
		} },
	{ nombre: 'suite-declaracion', app: SUITE, ruta: '/libros/declaracion', usuario: USUARIO_DEMO },
	{ nombre: 'suite-cuadre-detalle', app: SUITE, ruta: '/cuadres-jornada/5', usuario: USUARIO_DEMO },
	{ nombre: 'suite-cxc', app: SUITE, ruta: '/finanzas/cuentas-por-cobrar', usuario: USUARIO_DEMO },
	{ nombre: 'suite-usuarios', app: SUITE, ruta: '/usuarios', usuario: USUARIO_DEMO },
	{ nombre: 'tpv-venta', app: TPV, ruta: '/vender', usuario: USUARIO_CAJERO, extra: `localStorage.setItem('tpv_caja_id','1');` },
	{ nombre: 'tpv-carrito', app: TPV, ruta: '/vender', usuario: USUARIO_CAJERO, extra: `localStorage.setItem('tpv_caja_id','1');`,
		accion: async (p) => { await agregarAlCarrito(p, 3); } },
	{ nombre: 'tpv-cobro', app: TPV, ruta: '/vender', usuario: USUARIO_CAJERO, extra: `localStorage.setItem('tpv_caja_id','1');`,
		accion: async (p) => {
			await agregarAlCarrito(p, 3);
			// comanda en el carrito → el cobro exige cliente: abrir picker y elegir
			await p.locator('text=Cliente general').first().click();
			await p.waitForTimeout(400);
			const input = p.getByPlaceholder(/cédula|cédula|código/i);
			await input.fill('María');
			await p.waitForTimeout(700);
			await p.locator('text=María Pérez').first().click();
			await p.waitForTimeout(400);
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await p.waitForTimeout(1200);
			// método de pago para mostrar el desglose recibido/vuelto
			await p.locator('text=Efectivo USD').first().click();
			await p.waitForTimeout(800);
		} },
	{ nombre: 'tpv-panel', app: TPV, ruta: '/vender', usuario: USUARIO_CAJERO, extra: `localStorage.setItem('tpv_caja_id','1');`,
		accion: async (p) => {
			await p.locator('button[title="Panel del turno"]').click();
			await p.waitForTimeout(900);
		} },
	// link de cobro — guardadas con su botón Link, la modal del link y el
	// reporte del cliente llegando al cobro como tile en "Otros"
	{ nombre: 'tpv-guardadas', app: TPV, ruta: '/vender', usuario: USUARIO_CAJERO, extra: `localStorage.setItem('tpv_caja_id','1');`,
		accion: async (p) => {
			await p.locator('button[title="Panel del turno"]').click();
			await p.waitForTimeout(900);
			await p.locator('text=Tickets guardados').first().click();
			await p.waitForTimeout(900);
		} },
	{ nombre: 'tpv-link', app: TPV, ruta: '/vender', usuario: USUARIO_CAJERO, extra: `localStorage.setItem('tpv_caja_id','1');`,
		accion: async (p) => {
			await p.locator('button[title="Panel del turno"]').click();
			await p.waitForTimeout(900);
			await p.locator('text=Tickets guardados').first().click();
			await p.waitForTimeout(900);
			await p.getByRole('button', { name: 'Link' }).first().click();
			await p.waitForTimeout(1200);
		} },
	{ nombre: 'tpv-reporte', app: TPV, ruta: '/vender', usuario: USUARIO_CAJERO, extra: `localStorage.setItem('tpv_caja_id','1');`,
		accion: async (p) => {
			await p.locator('button[title="Panel del turno"]').click();
			await p.waitForTimeout(900);
			await p.locator('text=Tickets guardados').first().click();
			await p.waitForTimeout(900);
			await p.getByRole('button', { name: 'Cargar' }).first().click();
			await p.waitForTimeout(1200);
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await p.waitForTimeout(1500);
		} },
	// venta devuelta con ciclo fiscal completo: factura emitida + NC
	{ nombre: 'suite-venta-fiscal', app: SUITE, ruta: '/ventas/ventas', usuario: USUARIO_DEMO,
		accion: async (p) => {
			await p.locator('[aria-label="acciones"]').first().click();
			await p.waitForTimeout(400);
			await p.getByText('Ver', { exact: true }).first().click();
			await p.waitForTimeout(1800);
		} },
	// hub — checkout público del link de cobro (sin auth: lo ve el cliente);
	// el splash tarda ~2-3s en cerrarse — espera extra antes de capturar
	{ nombre: 'hub-pagar', app: HUB, ruta: '/pagar/demo-link-cobro',
		accion: async (p) => { await p.waitForTimeout(3000); } },
	{ nombre: 'hub-pagar-partes', app: HUB, ruta: '/pagar/demo-link-partes',
		accion: async (p) => { await p.waitForTimeout(3000); } },
	{ nombre: 'hub-home', app: HUB, ruta: '/',
		accion: async (p) => { await p.waitForTimeout(3500); } },
	{ nombre: 'estaciones-cola', app: ESTACIONES, ruta: '/', usuario: USUARIO_OPERADOR,
		css: '.animate-pulse { display: none !important; }' },
	{ nombre: 'estaciones-comanda', app: ESTACIONES, ruta: '/', usuario: USUARIO_OPERADOR,
		css: '.animate-pulse { display: none !important; }',
		accion: async (p) => {
			// abrir el detalle de la primera comanda pendiente
			const card = p.locator('text=COM-000001').first();
			if (await card.count()) await card.click();
			await p.waitForTimeout(800);
		} }
];

// agrega productos al carrito del TPV — los de comanda van al final porque
// abren el panel de "nota para la preparación" (overlay que bloquea el grid)
async function agregarAlCarrito(page, n) {
	const normales = ['Refresco 355ml', 'Café molido 250g', 'Arroz premium 1kg', 'Papas fritas 150g'];
	for (const nombre of normales.slice(0, n - 1)) {
		await page.locator(`text=${nombre}`).first().click();
		await page.waitForTimeout(250);
	}
	// último: uno con comanda — escribe nota y guarda
	await page.locator('text=Empanada de queso').first().click();
	await page.waitForTimeout(400);
	const nota = page.locator('textarea').first();
	if (await nota.count()) {
		await nota.fill('Sin cebolla, bien tostada');
		// hay 2 "Guardar": el del ticket queda bajo el overlay — el del panel es el último
		await page.getByRole('button', { name: /guardar/i }).last().click();
		await page.waitForTimeout(400);
	}
}

const solo = process.argv.includes('--solo')
	? process.argv[process.argv.indexOf('--solo') + 1].split(',')
	: null;
const soloPng = process.argv.includes('--png');

mkdirSync(OUT_PNG, { recursive: true });
mkdirSync(OUT_WEBP, { recursive: true });

const browser = await chromium.launch({
	channel: 'chrome',
	headless: true,
	args: ['--force-device-scale-factor=1']
});
const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
await interceptar(context);
const page = await context.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.log(`  [console] ${m.text().slice(0, 140)}`); });

for (const t of TARGETS) {
	if (solo && !solo.includes(t.nombre)) continue;
	process.stdout.write(`${t.nombre} … `);
	try {
		const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
		await interceptar(ctx);
		const p = await ctx.newPage();
		p.on('pageerror', (e) => console.log(`\n  [pageerror] ${String(e).slice(0, 220)}`));
		p.on('console', (m) => { if (m.type() === 'error') console.log(`\n  [console.error] ${m.text().slice(0, 220)}`); });
		if (t.usuario) await p.addInitScript(authInit(t.usuario, t.extra ?? ''));
		await p.goto(`${t.app}${t.ruta}`, { waitUntil: 'networkidle', timeout: 30000 });
		await p.waitForTimeout(1500);
		if (t.css) await p.addStyleTag({ content: t.css });
		if (t.accion) await t.accion(p);
		const hayError = await p.locator('text=/Internal Error|Something went wrong/').count();
		const png = `${OUT_PNG}/${t.nombre}.png`;
		await p.screenshot({ path: png });
		if (!soloPng) await sharp(png).webp({ quality: 88 }).toFile(`${OUT_WEBP}/${t.nombre}.webp`);
		console.log(hayError ? 'ok (⚠ ERROR 500 en página)' : 'ok');
		await ctx.close();
	} catch (e) {
		console.log(`ERROR: ${e.message.split('\n')[0]}`);
	}
}

if (faltantes.size) {
	console.log('\n— requests sin fixture —');
	[...faltantes].sort().forEach((f) => console.log(' ', f));
	writeFileSync(`${OUT_PNG}/faltantes.txt`, [...faltantes].sort().join('\n'));
}
await browser.close();
