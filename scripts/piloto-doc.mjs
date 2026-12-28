import { chromium } from 'playwright-core';
import { iniciarMedia, documentoHTML, paso } from './lib-social.mjs';

const docs = new Map();
const { srv, url: base } = await iniciarMedia(docs);
const browser = await chromium.launch({ channel: 'chrome', headless: true });

const piezas = [
	{
		nombre: 'doc-multimoneda',
		opts: {
			serie: 'Multi-moneda', num: 'N° 01',
			titulo: 'Una venta, tres monedas, cero cuentas',
			acento: 'tres monedas',
			sub: 'Así cierra un cobro mixto real — cada pago en su moneda, todo en un solo documento.',
			filas: [
				'Efectivo recibido|$ 20.00',
				'Pago móvil (tasa 301,80)|Bs 4.527,00',
				'Zelle|$ 15.00',
				'IGTF 3% pago en divisas|$ 1.05',
				'**Total documentado|$ 36.05 · Bs 10.886,49'
			],
			cta: 'aleruapp.com'
		}
	},
	{
		nombre: 'doc-fiscal',
		opts: {
			serie: 'Fiscal · SENIAT', num: 'N° 02',
			titulo: 'Factura fiscal legal desde tu propio punto de venta',
			acento: 'legal',
			sub: 'Número de control, imprenta digital autorizada y libros de ventas — sin software extra.',
			items: [
				'Número de control automático|Cada documento sale correlativo y válido ante el SENIAT',
				'Libros de ventas incluidos|El libro fiscal se genera solo, listo para declarar',
				'Sin costo adicional|La facturación fiscal viene en todos los planes'
			],
			cta: 'aleruapp.com'
		}
	}
];

for (const pz of piezas) {
	docs.set(`/p/${pz.nombre}`, documentoHTML({ ...pz.opts, w: 1080, h: 1350 }));
	const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 } });
	const p = await ctx.newPage();
	await p.goto(`${base}/p/${pz.nombre}`, { waitUntil: 'networkidle' });
	await p.evaluate(() => document.fonts.ready);
	await paso(p, 400);
	await p.screenshot({ path: `social/temp/doc-${pz.nombre}.jpg`, type: 'jpeg', quality: 92 });
	await ctx.close();
	console.log(pz.nombre, 'ok');
}
await browser.close();
srv.close();
