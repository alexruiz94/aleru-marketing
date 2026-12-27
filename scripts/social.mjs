// Reels para redes — cada pieza es una escena flyer (badge, titular, mockup)
// con el video real del flujo reproduciéndose dentro del dispositivo.
// Uso: node social.mjs [--solo venta-rapida] [--audio pista.mp3] [--sin-clips]
//      [--duracion 15]   (segundos de escena por pieza, máx = duración del clip)
// Requiere las apps dev corriendo (tpv :38411, suite :38410, estaciones :38414, hub :38413)
// Salida: social/fuentes/{nombre}-reel.mp4 (1080×1920 H.264)
import { chromium } from 'playwright-core';
import { mkdirSync, readdirSync, renameSync, existsSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { APPS, iniciarMedia, interceptar, authInit, paso, flyerHTML, FFMPEG, duracion } from './lib-social.mjs';
import { FLYERS, presentarLinkPublico } from './flyers.mjs';
import { resetState, USUARIO_DEMO, USUARIO_OPERADOR, USUARIO_CAJERO } from './fixtures.mjs';

const { SUITE, TPV, HUB, ESTACIONES, WEB } = APPS;
const OUT = './social';
const TEMP = `${OUT}/temp`;
const CLIPS = `${TEMP}/clips`;
mkdirSync(`${OUT}/reels`, { recursive: true });
mkdirSync(CLIPS, { recursive: true });

const DESKTOP = { width: 1600, height: 900, dsf: 1 };
const MOVIL = { width: 540, height: 960, dsf: 2 };

async function agregarProductos(p, nombres) {
	for (const n of nombres) {
		await p.locator(`text=${n}`).first().click();
		await paso(p, 450);
	}
}

// "recibe" del PanelCobro = primer MontoInput (inputmode decimal) — el foco
// habilita "Agregar pago"; teclea directo en el input aunque haya numpad
async function teclearRecibe(p, texto) {
	const inp = p.locator('input[inputmode="decimal"]').first();
	await inp.click();
	await paso(p, 300);
	await inp.pressSequentially(texto);
	await paso(p, 300);
}

// clips que se reproducen dentro del mockup — cortos, ritmo de redes
const CLIP_DEFS = {
	'venta-rapida': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: DESKTOP,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1200);
			await agregarProductos(p, ['Refresco 355ml', 'Café molido 250g', 'Pasta spaghetti 500g']);
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await paso(p, 900);
			await p.locator('text=Efectivo USD').first().click();
			await paso(p, 600);
			// recibe con vuelto — cubre IGTF
			await teclearRecibe(p, '10');
			await paso(p, 500);
			await p.getByRole('button', { name: /agregar pago/i }).click();
			await paso(p, 700);
			await p.getByRole('button', { name: /emitir/i }).first().click();
			await paso(p, 3000);
		}
	},
	'factura-fiscal': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: DESKTOP,
		pasos: async (p) => {
			await p.goto(`${SUITE}/fiscal/emisiones`, { waitUntil: 'networkidle' });
			await paso(p, 2000);
			await p.locator('button[aria-label^="Fiscal ·"]').click();
			await paso(p, 600);
			await p.locator('a[href="/fiscal/documentos"]').first().click();
			await paso(p, 2200);
			await p.locator('button[aria-label^="Libros fiscales ·"]').click();
			await paso(p, 600);
			await p.locator('a[href="/libros/declaracion"]').first().click();
			await paso(p, 2600);
		}
	},
	'cobro-mixto': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: DESKTOP,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1200);
			await agregarProductos(p, ['Refresco 355ml', 'Café molido 250g', 'Pasta spaghetti 500g']);
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await paso(p, 1000);
			// mitad en efectivo USD — el input "recibe" toma foco con clic
			await p.locator('text=Efectivo USD').first().click();
			await paso(p, 600);
			await teclearRecibe(p, '3');
			await paso(p, 500);
			await p.getByRole('button', { name: /agregar pago/i }).click();
			await paso(p, 800);
			// el resto por pago móvil — "monto completo" llena el restante
			await p.locator('text=Pago móvil').first().click();
			await paso(p, 700);
			const completo = p.getByRole('button', { name: /monto completo/i }).first();
			if (await completo.count()) { await completo.click(); await paso(p, 500); }
			await p.getByRole('button', { name: /agregar pago/i }).click();
			await paso(p, 800);
			await p.getByRole('button', { name: /emitir/i }).first().click();
			await paso(p, 3000);
		}
	},
	'precio-abierto': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: DESKTOP,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1200);
			await p.locator('text=Delivery a domicilio').first().click();
			await paso(p, 1000);
			await p.keyboard.type('350');
			await paso(p, 800);
			await p.keyboard.press('Enter');
			await paso(p, 1000);
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await paso(p, 900);
			await p.locator('text=Efectivo Bs').first().click();
			await paso(p, 600);
			await p.getByRole('button', { name: /agregar pago/i }).click();
			await paso(p, 700);
			await p.getByRole('button', { name: /emitir/i }).first().click();
			await paso(p, 3000);
		}
	},
	'venta-offline': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: DESKTOP,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1200);
			await p.context().setOffline(true);
			await paso(p, 1000);
			await agregarProductos(p, ['Refresco 355ml', 'Café molido 250g']);
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await paso(p, 900);
			await p.locator('text=Efectivo USD').first().click();
			await paso(p, 600);
			await teclearRecibe(p, '10');
			await paso(p, 500);
			await p.getByRole('button', { name: /agregar pago/i }).click();
			await paso(p, 700);
			await p.getByRole('button', { name: /emitir/i }).first().click();
			await paso(p, 2600);
			await p.context().setOffline(false);
			await paso(p, 3200);
		}
	},
	'comanda-cocina': {
		app: ESTACIONES, usuario: USUARIO_OPERADOR, viewport: MOVIL,
		pasos: async (p) => {
			await p.goto(`${ESTACIONES}/`, { waitUntil: 'domcontentloaded' });
			// el operador primero elige su área de preparación
			const area = p.locator('main button').first();
			if (await area.isVisible({ timeout: 8000 }).catch(() => false)) { await area.click(); await paso(p, 1200); }
			await p.waitForSelector('text=COM-000001', { timeout: 15000 });
			await p.addStyleTag({ content: '.animate-pulse { display: none !important; }' });
			await paso(p, 900);
			await p.locator('text=COM-000001').first().click();
			await paso(p, 1000);
			await p.locator('ul li button').first().click();
			await paso(p, 600);
			await p.getByRole('button', { name: /marcar todo/i }).click();
			await paso(p, 700);
			await p.getByRole('button', { name: /marcar lista/i }).click();
			await paso(p, 1000);
			await p.getByRole('button', { name: /^entregar$/i }).click();
			await paso(p, 1500);
		}
	},
	'fiados': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: DESKTOP,
		pasos: async (p) => {
			await p.goto(`${SUITE}/finanzas/cuentas-por-cobrar`, { waitUntil: 'networkidle' });
			await paso(p, 2400);
			const cxc = p.locator('text=CXC-000021').first();
			if (await cxc.count()) { await cxc.click(); await paso(p, 2200); }
		}
	},
	'link-cobro': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: DESKTOP,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1400);
			await p.locator('button[title="Panel del turno"]').click();
			await paso(p, 900);
			await p.getByText('Tickets guardados').first().click();
			await paso(p, 1500);
			// el link de la guardada 142 (María Pérez) — la primera de la lista
			await p.getByRole('button', { name: /^link$/i }).first().click();
			await paso(p, 1400);
			await presentarLinkPublico(p);
			await paso(p, 2200);
		}
	},
	'cuentas-abiertas': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: DESKTOP,
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1200);
			await agregarProductos(p, ['Refresco 355ml', 'Café molido 250g', 'Pasta spaghetti 500g']);
			await p.getByRole('button', { name: /^guardar$/i }).first().click();
			await paso(p, 1400);
			await p.locator('button[title="Panel del turno"]').click();
			await paso(p, 900);
			await p.getByText('Tickets guardados').first().click();
			await paso(p, 2000);
		}
	},
	'tasa-bcv': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: DESKTOP,
		pasos: async (p) => {
			await p.goto(`${SUITE}/finanzas/tasas`, { waitUntil: 'networkidle' });
			await paso(p, 2600);
			await p.mouse.wheel(0, 300);
			await paso(p, 1600);
		}
	},
	'proveedores': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: DESKTOP,
		pasos: async (p) => {
			await p.goto(`${SUITE}/compras/ordenes`, { waitUntil: 'networkidle' });
			await paso(p, 2200);
			await p.goto(`${SUITE}/finanzas/cuentas-por-pagar`, { waitUntil: 'networkidle' });
			await paso(p, 2400);
		}
	},
	'dashboard': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: DESKTOP,
		pasos: async (p) => {
			await p.goto(`${SUITE}/`, { waitUntil: 'networkidle' });
			await paso(p, 2800);
			await p.mouse.wheel(0, 350);
			await paso(p, 1800);
		}
	}
	// retirados de producción (pendiente reemplazo): cuadre-caja, hub-bolsillo, planes
};

// pista Mixkit por reel — 6 tracks repartidos por vibe; --audio la sobreescribe
const AUDIOS = {
	'venta-rapida': 'pop-track-03.mp3',
	'fiados': 'motivating-mornings.mp3',
	'factura-fiscal': 'close-up-tech.mp3',
	'cobro-mixto': 'digital-clouds.mp3',
	'comanda-cocina': 'what-about-action.mp3',
	'link-cobro': 'curiosity.mp3',
	'cuentas-abiertas': 'motivating-mornings.mp3',
	'precio-abierto': 'curiosity.mp3',
	'proveedores': 'close-up-tech.mp3',
	'venta-offline': 'digital-clouds.mp3',
	'tasa-bcv': 'pop-track-03.mp3',
	'dashboard': 'what-about-action.mp3'
};

// ---------- args ----------
const argv = process.argv.slice(2);
const flag = (n) => argv.indexOf(n);
const solo = flag('--solo') >= 0 ? argv[flag('--solo') + 1].split(',') : null;
const sinClips = argv.includes('--sin-clips');
const audioArg = flag('--audio') >= 0 ? argv[flag('--audio') + 1] : null;
const durMax = flag('--duracion') >= 0 ? Number(argv[flag('--duracion') + 1]) : 16;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
// la escena se graba con el chromium bundled de playwright — con channel:'chrome'
// el screencast no recibe las actualizaciones del compositor (video/anims congelados)
const browserEscena = await chromium.launch({ headless: true });
const docs = new Map();
const { srv, url: base } = await iniciarMedia(docs);

for (const f of FLYERS) {
	if (solo && !solo.includes(f.nombre)) continue;
	const clipDef = CLIP_DEFS[f.nombre];
	if (!clipDef) { console.log(`${f.nombre} … SALTADO (sin clip definido)`); continue; }
	process.stdout.write(`${f.nombre} … `);
	try {
		// 1) clip del flujo real
		const clip = `${CLIPS}/${f.nombre}.webm`;
		if (!sinClips || !existsSync(clip)) {
			resetState();
			const antes = new Set(readdirSync(CLIPS));
			const vp = clipDef.viewport;
			const ctx = await browser.newContext({
				viewport: { width: vp.width, height: vp.height },
				deviceScaleFactor: vp.dsf,
				// recordVideo captura en px CSS — el tamaño es el viewport, no ×dsf
				recordVideo: { dir: CLIPS, size: { width: vp.width, height: vp.height } }
			});
			if (!clipDef.sinInterceptar) await interceptar(ctx);
			const p = await ctx.newPage();
			p.on('pageerror', (e) => console.log(`\n  [pageerror] ${String(e).slice(0, 150)}`));
			if (clipDef.usuario) await p.addInitScript(authInit(clipDef.usuario, clipDef.extra ?? ''));
			await clipDef.pasos(p);
			await ctx.close();
			const nuevos = readdirSync(CLIPS).filter((x) => x.endsWith('.webm') && !antes.has(x));
			for (const n of nuevos) {
				for (let i = 0; i < 10; i++) {
					try {
						if (existsSync(clip)) unlinkSync(clip);
						renameSync(`${CLIPS}/${n}`, clip);
						break;
					} catch { await new Promise((r) => setTimeout(r, 300)); }
				}
			}
		}

		// 2) escena — flyer con el clip en vivo dentro del mockup
		const d = Math.min(duracion(clip) || durMax, durMax);
		docs.set(`/escena/${f.nombre}`, flyerHTML({
			...f, shot: clip.slice(2), video: true, anim: true, dur: d, w: 1080, h: 1920
		}));
		const antes2 = new Set(readdirSync(TEMP));
		const ctx2 = await browserEscena.newContext({
			viewport: { width: 1080, height: 1920 },
			recordVideo: { dir: TEMP, size: { width: 1080, height: 1920 } }
		});
		const p2 = await ctx2.newPage();
		await p2.goto(`${base}/escena/${f.nombre}`, { waitUntil: 'networkidle' });
		await p2.evaluate(() => document.fonts.ready);
		await p2.evaluate(() => document.querySelector('video')?.play().catch(() => {}));
		// el screencast encola frames con ~3s de lag — grabar extra para que
		// la end-card (empieza en d-2.3s) quede dentro del clip
		await p2.waitForTimeout(d * 1000 + 4500);
		await ctx2.close();
		const nuevos2 = readdirSync(TEMP).filter((x) => x.endsWith('.webm') && !antes2.has(x));
		const escena = `${TEMP}/.escena-${f.nombre}.webm`;
		for (const n of nuevos2) renameSync(`${TEMP}/${n}`, escena);

		// 3) mux — h.264 + audio opcional (escena = d + 4.5s con la end-card al final)
		const reel = `${OUT}/fuentes/${f.nombre}-reel.mp4`;
		const durSalida = (d + 4.5).toFixed(2);
		const pista = audioArg ?? (AUDIOS[f.nombre] ? `social/audio/${AUDIOS[f.nombre]}` : null);
		const conAudio = pista && existsSync(pista);
		const args = ['-y', '-loglevel', 'error', '-i', escena];
		if (conAudio) {
			args.push('-stream_loop', '-1', '-t', durSalida, '-i', pista);
			args.push('-filter_complex', `[1:a]atrim=duration=${durSalida},volume=0.25,afade=t=out:st=${(d + 3.2).toFixed(2)}:d=1.2[a]`, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k');
		} else {
			args.push('-an');
		}
		args.push('-c:v', 'libx264', '-preset', 'fast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', durSalida, reel);
		execFileSync(FFMPEG, args);
		unlinkSync(escena);
		console.log(`ok (${durSalida}s)`);
	} catch (e) {
		console.log(`ERROR: ${String(e.message ?? e).split('\n').slice(0, 6).join(' | ')}`);
	}
}
await browser.close();
await browserEscena.close();
srv.close();
