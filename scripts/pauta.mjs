// Estáticos de pauta — 1080×1350 con escena fotorrealista + claim en
// tarjeta de vidrio (formato dato). Uno por anuncio de las campañas en
// pautas/*/ads-*.txt — se re-suben al ad set correspondiente en Ads Manager.
// Uso: node pauta.mjs [--solo nombre]
// Salida: social/pauta/ads-<nombre>.png
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { iniciarMedia, paso, flyerHTML } from './lib-social.mjs';

const OUT = './social/pauta';
mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;

// claim grande (stat) + línea de soporte (statPie) + escena por tema
const ADS = {
	'ads-fiados':       { escena: 'fiados',           badge: 'aleru', titulo: 'El cuaderno de fiados\nte cuesta plata', acento: 'cuesta plata', stat: 'Fiado\nvivo', statPie: 'saldo vivo · abonos · límite por cliente', cta: 'aleruapp.com' },
	'ads-gancho':       { escena: 'errores-cuadre',   badge: 'aleru', titulo: '¿Sigues cuadrando caja\na las 8 pm?', acento: '8 pm', stat: 'Cuadre\nsolo', statPie: 'Bs, $ y € — también sin internet', cta: 'aleruapp.com' },
	'ads-senales':      { escena: 'senales-sistema',  badge: 'aleru', titulo: 'Cuaderno no es sistema', acento: 'no es sistema', stat: 'Todo\nen vivo', statPie: 'ventas · stock · caja — un solo lugar', cta: 'aleruapp.com' },
	'ads-dueno':        { escena: 'hub-bolsillo',     badge: 'aleru', titulo: 'Tu negocio entero\nen el bolsillo', acento: 'en el bolsillo', stat: 'Desde tu\nteléfono', statPie: 'ventas, cobros y caja — en vivo', cta: 'aleruapp.com' },
	'ads-cuesta-enero': { escena: 'cuesta-enero',     badge: 'aleru', titulo: 'La cuesta de enero\nse sube con números', acento: 'con números', stat: 'Enero\nen orden', statPie: 'lo que te deben y lo que vendió diciembre', cta: 'aleruapp.com' },
	'ads-vuelta':       { escena: 'vuelta-trabajo',   badge: 'aleru', titulo: 'El 5 de enero\ntodos vuelven', acento: 'todos vuelven', stat: 'Enero\nlimpio', statPie: 'sin papeles sueltos — desde la primera venta', cta: 'aleruapp.com' },
	'ads-whatsapp':     { escena: 'link-cobro',       badge: 'aleru', titulo: 'Cobra por WhatsApp\nsin perder el hilo', acento: 'por WhatsApp', stat: 'Link de\ncobro', statPie: 'el cliente paga y reporta — tú confirmas', cta: 'aleruapp.com' },
	'ads-igtf':         { escena: 'dato-igtf',        badge: 'aleru', titulo: 'El 3% de IGTF\ncalculado solo', acento: 'calculado solo', stat: 'IGTF\nauto', statPie: 'a la tasa del día, directo en la factura', cta: 'aleruapp.com' },
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const docs = new Map();
for (const [nombre, d] of Object.entries(ADS)) {
	docs.set(`/p/${nombre}`, flyerHTML({
		...d, estilo: 'dato', fondo: `social/escenas/${d.escena}.jpg`,
		w: 1080, h: 1350
	}));
}
const { srv, url: baseUrl } = await iniciarMedia(docs);

for (const nombre of Object.keys(ADS)) {
	if (solo && nombre !== solo) continue;
	process.stdout.write(`${nombre} … `);
	try {
		const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 } });
		const p = await ctx.newPage();
		await p.goto(`${baseUrl}/p/${nombre}`, { waitUntil: 'networkidle' });
		await p.evaluate(() => document.fonts.ready);
		await paso(p, 250);
		await p.screenshot({ path: `${OUT}/${nombre}.png` });
		await ctx.close();
		console.log('ok');
	} catch (e) {
		console.log(`ERROR: ${e.message.split('\n').slice(0, 4).join(' | ')}`);
	}
}

await browser.close();
srv.close();
console.log('listo → social/pauta/');
