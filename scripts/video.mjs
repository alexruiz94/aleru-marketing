// Videos de demostración — graba flujos reales de las apps (recordVideo).
// Uso: node video.mjs [--solo venta-tpv,comanda]
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdirSync, readdirSync, renameSync, copyFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FIXTURES, STATE, resetState, USUARIO_DEMO, USUARIO_OPERADOR, USUARIO_CAJERO } from './fixtures.mjs';

const SUITE = 'http://localhost:38410';
const TPV = 'http://localhost:38411';
const HUB = 'http://localhost:38413';
const ESTACIONES = 'http://localhost:38414';
const OUT = './web/video';
const WEB_VIDEOS = fileURLToPath(new URL('../../aleru-hq/frontend/web/static/videos/', import.meta.url));
mkdirSync(OUT, { recursive: true });
mkdirSync(WEB_VIDEOS, { recursive: true });

// ffmpeg bundeado con playwright (npx playwright install ffmpeg)
function ffmpegPath() {
	const base = process.env.PLAYWRIGHT_BROWSERS_PATH || `${process.env.USERPROFILE}/AppData/Local/ms-playwright`;
	const dir = readdirSync(base).find((d) => d.startsWith('ffmpeg'));
	return `${base}/${dir}/ffmpeg-win64.exe`;
}
const FFMPEG = ffmpegPath();

const authInit = (usuario, extra = '') => `
	localStorage.setItem('aleru_token', 'capturas');
	localStorage.setItem('aleru_usuario', ${JSON.stringify(JSON.stringify(usuario))});
	sessionStorage.setItem('aleru_bienvenida', '1');
	${extra}
`;

const API_HOST = 'localhost:38400';
async function interceptar(context) {
	await context.route((url) => url.host === API_HOST, async (route) => {
		const req = route.request();
		const url = new URL(req.url());
		const path = url.pathname;
		if (path.includes('/hub') || path.includes('negotiate')) return route.abort();
		const hit = FIXTURES[path];
		let body;
		if (typeof hit === 'function') body = hit(url, req.method(), req);
		else if (hit !== undefined) body = hit;
		else { console.log(`  [sin fixture] ${req.method()} ${path}${url.search}`); body = req.method() === 'GET' ? [] : {}; }
		return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
	});
}

// pausa con ritmo humano — los videos deben poder seguirse
const paso = (p, ms = 700) => p.waitForTimeout(ms);

async function agregarProductos(p, nombres) {
	for (const n of nombres) {
		await p.locator(`text=${n}`).first().click();
		await paso(p, 500);
	}
}

const FLOWS = [
	{
		nombre: 'venta-tpv',
		app: TPV, usuario: USUARIO_CAJERO,
		poster: 4,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1400);
			await agregarProductos(p, ['Refresco 355ml', 'Café molido 250g', 'Pasta spaghetti 500g']);
			// producto de comanda con nota para el área
			await p.locator('text=Empanada de queso').first().click();
			await paso(p, 600);
			await p.locator('textarea').first().fill('Sin cebolla, bien tostada');
			await paso(p, 400);
			await p.getByRole('button', { name: /guardar/i }).last().click();
			await paso(p, 800);
			// cliente (comanda exige cliente)
			await p.locator('text=Cliente general').first().click();
			await paso(p, 600);
			await p.getByPlaceholder(/c.dula|c.digo/i).fill('María');
			await paso(p, 800);
			await p.locator('text=María Pérez').first().click();
			await paso(p, 600);
			// cobrar con efectivo USD
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await paso(p, 1000);
			await p.locator('text=Efectivo USD').first().click();
			await paso(p, 800);
			// efectivo: recibe vacío = exacto — confirmar directo
			await p.getByRole('button', { name: /agregar pago/i }).click();
			await paso(p, 800);
			await p.getByRole('button', { name: /emitir/i }).first().click();
			await paso(p, 4200);
		}
	},
	{
		// link de cobro de punta a punta: el cajero genera el link y el cliente
		// paga y reporta desde el checkout público — un solo video, dos mundos
		nombre: 'link-cobro',
		app: TPV, usuario: USUARIO_CAJERO,
		poster: 15,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1400);
			// el cajero: panel del turno → tickets guardados → genera el link
			await p.locator('button[title="Panel del turno"]').click();
			await paso(p, 1000);
			await p.locator('text=Tickets guardados').first().click();
			await paso(p, 1000);
			await p.getByRole('button', { name: 'Link' }).first().click();
			await paso(p, 1600);
			await p.getByRole('button', { name: /copiar link/i }).click();
			await paso(p, 1400);
			// el cliente abre el checkout público y paga por pago móvil
			await p.goto(`${HUB}/pagar/demo-link-cobro`, { waitUntil: 'networkidle' });
			await paso(p, 1600);
			await p.locator('text=Pago móvil').first().click();
			await paso(p, 1400);
			await p.getByRole('button', { name: /reportar pago/i }).click();
			await paso(p, 1000);
			const dlg = p.locator('div[role="dialog"]');
			await dlg.locator('input').nth(1).fill('0099881122');
			await paso(p, 900);
			await dlg.getByRole('button', { name: /reportar pago/i }).click();
			await paso(p, 2600);
			// de vuelta al TPV — el cajero carga la guardada, verifica el
			// reporte, lo agrega al cobro y emite la venta
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1400);
			await p.locator('button[title="Panel del turno"]').click();
			await paso(p, 1000);
			await p.locator('text=Tickets guardados').first().click();
			await paso(p, 1000);
			await p.getByRole('button', { name: 'Cargar' }).first().click();
			await paso(p, 1400);
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await paso(p, 1600);
			// el reporte llegó como tile en "Otros" — abrir, confirmar, agregar
			await p.locator('text=Reporte · Pago móvil').first().click();
			await paso(p, 1200);
			await p.getByRole('button', { name: /confirmar pago/i }).click();
			await paso(p, 1300);
			await p.getByRole('button', { name: /agregar a cobros/i }).click();
			await paso(p, 1200);
			await p.getByRole('button', { name: /^emitir$/i }).first().click();
			await paso(p, 3000);
		}
	},
	{
		nombre: 'comanda-estaciones',
		app: ESTACIONES, usuario: USUARIO_OPERADOR,
		poster: 4,
		pasos: async (p) => {
			await p.goto(`${ESTACIONES}/`, { waitUntil: 'networkidle' });
			await p.addStyleTag({ content: '.animate-pulse { display: none !important; }' });
			await paso(p, 1400);
			// tomar la comanda pendiente más vieja — el ticket ES el botón
			await p.locator('text=COM-000001').first().click();
			await paso(p, 1200);
			// marcar un ítem, luego "Marcar todo"
			await p.locator('ul li button').first().click();
			await paso(p, 800);
			await p.getByRole('button', { name: /marcar todo/i }).click();
			await paso(p, 900);
			await p.getByRole('button', { name: /marcar lista/i }).click();
			await paso(p, 1200);
			await p.getByRole('button', { name: /^entregar$/i }).click();
			await paso(p, 1600);
		}
	},
	{
		nombre: 'tour-fiscal',
		app: SUITE, usuario: USUARIO_DEMO,
		poster: 5,
		pasos: async (p) => {
			// navega como un usuario: chevron del dock abre el menú del grupo → ítem
			await p.goto(`${SUITE}/fiscal`, { waitUntil: 'networkidle' });
			await paso(p, 1800);
			await p.locator('button[aria-label^="Fiscal ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/fiscal/emisiones"]').last().click();
			await paso(p, 2200);
			await p.locator('button[aria-label^="Fiscal ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/fiscal/documentos"]').first().click();
			await paso(p, 2200);
			await p.locator('button[aria-label^="Libros fiscales ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/libros/declaracion"]').first().click();
			await paso(p, 2600);
		}
	},
	{
		nombre: 'tour-suite',
		app: SUITE, usuario: USUARIO_DEMO,
		poster: 5,
		pasos: async (p) => {
			await p.goto(`${SUITE}/`, { waitUntil: 'networkidle' });
			await paso(p, 1800);
			await p.locator('button[aria-label^="Ventas ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/ventas/ventas"]').first().click();
			await paso(p, 2000);
			await p.locator('button[aria-label^="Compras ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/compras/ordenes"]').first().click();
			await paso(p, 2000);
			await p.locator('button[aria-label^="Conciliación ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/cuadres-jornada/listado"]').first().click();
			await paso(p, 2200);
		}
	},
	// ---------- operaciones TPV ----------
	{
		nombre: 'apertura-turno',
		app: TPV, usuario: USUARIO_CAJERO,
		poster: 6,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		antes: () => { STATE.jornadaAbierta = false; STATE.turnoAbierto = false; },
		pasos: async (p) => {
			await p.goto(`${TPV}/apertura`, { waitUntil: 'networkidle' });
			await paso(p, 1600);
			// paso 1: abrir la jornada (Z)
			await p.getByRole('button', { name: /abrir jornada/i }).click();
			await paso(p, 1600);
			// paso 2: fondo de caja por moneda + abrir turno
			await p.locator('label:has-text("Usd") input').fill('50');
			await paso(p, 600);
			await p.locator('label:has-text("Bs") input').fill('1500');
			await paso(p, 700);
			await p.getByRole('button', { name: /abrir turno/i }).click();
			await paso(p, 3200); // aterriza en /vender
		}
	},
	{
		nombre: 'venta-fiado',
		app: TPV, usuario: USUARIO_CAJERO,
		poster: 5,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1400);
			await agregarProductos(p, ['Refresco 355ml', 'Café molido 250g']);
			// cliente — el fiado lo exige
			await p.locator('text=Cliente general').first().click();
			await paso(p, 600);
			await p.getByPlaceholder(/c.dula|c.digo/i).fill('María');
			await paso(p, 800);
			await p.locator('text=María Pérez').first().click();
			await paso(p, 700);
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await paso(p, 1100);
			// método CxC (fiado) → queda como cuenta por cobrar
			await p.locator('text=CxC').first().click();
			await paso(p, 800);
			await p.getByRole('button', { name: /agregar pago/i }).click();
			await paso(p, 800);
			await p.getByRole('button', { name: /emitir/i }).first().click();
			// el fiado exige autorización de supervisor para cajeros
			await paso(p, 1400);
			const supBtn = p.locator('text=Supervisor Demo').first();
			if (await supBtn.count()) await supBtn.click();
			else await p.locator('div.z-\\[80\\] input').fill('supervisor');
			await paso(p, 500);
			for (const d of ['1', '2', '3', '4']) {
				await p.getByRole('button', { name: d, exact: true }).last().click();
				await paso(p, 250);
			}
			await paso(p, 400);
			await p.getByRole('button', { name: /autorizar/i }).click();
			await paso(p, 4200);
		}
	},
	{
		nombre: 'panel-turno',
		app: TPV, usuario: USUARIO_CAJERO,
		poster: 4,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1400);
			await p.locator('button[title="Panel del turno"]').click();
			await paso(p, 1200);
			// ver cuadre — pasa por PIN de supervisor primero
			await p.locator('text=Ver cuadre').first().click();
			await paso(p, 1200);
			await p.locator('text=Supervisor Demo').first().click();
			await paso(p, 500);
			for (const d of ['1', '2', '3', '4']) {
				await p.getByRole('button', { name: d, exact: true }).last().click();
				await paso(p, 250);
			}
			await paso(p, 400);
			await p.getByRole('button', { name: /autorizar/i }).click();
			await paso(p, 2600);
			// el backdrop cierra el modal — el click va a una esquina porque
			// el centro del backdrop queda bajo el diálogo mismo
			await p.locator('button[aria-label="Cerrar"]').last().click({ position: { x: 12, y: 12 } });
			await paso(p, 900);
			// ventas del turno
			await p.locator('text=Ventas del turno').first().click();
			await paso(p, 1800);
			await p.locator('button[aria-label="Cerrar"]').last().click({ position: { x: 12, y: 12 } });
			await paso(p, 1000);
		}
	},
	// ---------- operaciones suite ----------
	{
		nombre: 'cuadre-jornada',
		app: SUITE, usuario: USUARIO_DEMO,
		poster: 6,
		pasos: async (p) => {
			await p.goto(`${SUITE}/cuadres-jornada/listado`, { waitUntil: 'networkidle' });
			await paso(p, 1600);
			// abrir el cuadre conciliado con hallazgo — el chip de estado es el que navega
			// (exact: el tab de filtro dice "Conciliados")
			await p.getByRole('button', { name: 'Conciliado', exact: true }).click();
			await paso(p, 2200);
			// bajar por el detalle — dimensiones, hallazgos, turnos
			await p.mouse.wheel(0, 600);
			await paso(p, 1400);
			await p.mouse.wheel(0, 600);
			await paso(p, 1800);
		}
	},
	// ---------- recorridos por módulo ----------
	{
		nombre: 'tour-inventario',
		app: SUITE, usuario: USUARIO_DEMO,
		poster: 5,
		pasos: async (p) => {
			await p.goto(`${SUITE}/productos`, { waitUntil: 'networkidle' });
			await paso(p, 1800);
			await p.locator('button[aria-label^="Inventario ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/movimientos"]').first().click();
			await paso(p, 2000);
			await p.locator('button[aria-label^="Inventario ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/almacenes"]').first().click();
			await paso(p, 2000);
			await p.locator('button[aria-label^="Inventario ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/cuadres"]').first().click();
			await paso(p, 2200);
		}
	},
	{
		nombre: 'tour-finanzas',
		app: SUITE, usuario: USUARIO_DEMO,
		poster: 5,
		pasos: async (p) => {
			await p.goto(`${SUITE}/finanzas`, { waitUntil: 'networkidle' });
			await paso(p, 1800);
			await p.locator('button[aria-label^="Finanzas ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/finanzas/bancos"]').first().click();
			await paso(p, 2000);
			await p.locator('button[aria-label^="Finanzas ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/finanzas/movimientos"]').first().click();
			await paso(p, 2000);
			await p.locator('button[aria-label^="Finanzas ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/finanzas/cuentas-por-cobrar"]').first().click();
			await paso(p, 2200);
		}
	},
	{
		nombre: 'tour-compras',
		app: SUITE, usuario: USUARIO_DEMO,
		poster: 6,
		pasos: async (p) => {
			await p.goto(`${SUITE}/compras/ordenes`, { waitUntil: 'networkidle' });
			await paso(p, 1600);
			// abrir la OC con recepción parcial
			await p.locator('text=OC-000001').first().click();
			await paso(p, 2200);
			await p.locator('button[aria-label^="Compras ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/compras/proveedores"]').first().click();
			await paso(p, 2000);
			await p.locator('button[aria-label^="Inventario ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/compras/recepciones"]').first().click();
			await paso(p, 2200);
		}
	},
	{
		nombre: 'tour-reportes',
		app: SUITE, usuario: USUARIO_DEMO,
		poster: 5,
		pasos: async (p) => {
			await p.goto(`${SUITE}/reportes`, { waitUntil: 'networkidle' });
			await paso(p, 2000);
			// expandir el reporte de ventas — las tarjetas son accordions
			await p.locator('text=Ventas por período').first().click();
			await paso(p, 2600);
		}
	},
	{
		nombre: 'tour-admin',
		app: SUITE, usuario: USUARIO_DEMO,
		poster: 6,
		pasos: async (p) => {
			await p.goto(`${SUITE}/usuarios`, { waitUntil: 'networkidle' });
			await paso(p, 1600);
			// detalle del cajero
			await p.locator('text=Cajero Demo').first().click();
			await paso(p, 2200);
			await p.locator('button[aria-label^="Administración ·"]').click();
			await paso(p, 700);
			await p.locator('a[href="/administracion/jobs"]').first().click();
			await paso(p, 2200);
		}
	}
];

const solo = process.argv.includes('--solo')
	? process.argv[process.argv.indexOf('--solo') + 1].split(',')
	: null;

const browser = await chromium.launch({ channel: 'chrome', headless: true });

for (const f of FLOWS) {
	if (solo && !solo.includes(f.nombre)) continue;
	process.stdout.write(`${f.nombre} … `);
	try {
		resetState();
		if (f.antes) f.antes();
		const antes = new Set(readdirSync(OUT));
		const ctx = await browser.newContext({
			viewport: { width: 1600, height: 900 },
			recordVideo: { dir: OUT, size: { width: 1600, height: 900 } }
		});
		await interceptar(ctx);
		const p = await ctx.newPage();
		p.on('pageerror', (e) => console.log(`\n  [pageerror] ${String(e).slice(0, 200)}`));
		await p.addInitScript(authInit(f.usuario, f.extra ?? ''));
		await f.pasos(p);
		await ctx.close(); // cierra y guarda el .webm
		// playwright nombra el video con un hash — el archivo nuevo es el del flujo
		const nuevos = readdirSync(OUT).filter((x) => x.endsWith('.webm') && !antes.has(x));
		for (const n of nuevos) renameSync(`${OUT}/${n}`, `${OUT}/${f.nombre}.webm`);
		// copia a la web pública: video + poster webp (frame en f.poster segundos)
		const webm = `${OUT}/${f.nombre}.webm`;
		copyFileSync(webm, `${WEB_VIDEOS}/${f.nombre}.webm`);
		const frame = `${OUT}/.poster-${f.nombre}.png`;
		execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', String(f.poster ?? 4), '-i', webm, '-frames:v', '1', frame]);
		await sharp(frame).webp({ quality: 78 }).toFile(`${WEB_VIDEOS}/${f.nombre}.webp`);
		unlinkSync(frame);
		console.log('ok');
	} catch (e) {
		console.log(`ERROR: ${e.message.split('\n').slice(0, 8).join(' | ')}`);
	}
}
await browser.close();
