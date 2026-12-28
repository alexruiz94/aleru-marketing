import { chromium } from 'playwright-core';
import { iniciarMedia, documentoHTML, paso } from './lib-social.mjs';

const docs = new Map();
const { srv, url: base } = await iniciarMedia(docs);
const browser = await chromium.launch({ channel: 'chrome', headless: true });

// mismo flyer multimoneda pero con la escena de cobro detrás
docs.set('/p/mm', documentoHTML({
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
	fondo: 'social/escenas/cobro-mixto.jpg',
	w: 1080, h: 1350
}));
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 } });
const p = await ctx.newPage();
await p.goto(`${base}/p/mm`, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await paso(p, 400);
await p.screenshot({ path: 'social/temp/doc-fondo-mm.jpg', type: 'jpeg', quality: 92 });
await ctx.close();
await browser.close();
srv.close();
console.log('ok');
