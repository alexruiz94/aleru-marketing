// Estáticos de pauta — 1080×1350 premium: escena fotorrealista de fondo,
// titular grande, screenshot real de la app flotando con chips de vidrio
// y barra de marca. Uno por anuncio de pautas/*/ads-*.txt — se re-suben
// al ad set correspondiente en Ads Manager.
// Uso: node pauta.mjs [--solo nombre]
// Salida: social/pauta/ads-<nombre>.jpg
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
import { iniciarMedia, paso, MARCA, TEMA } from './lib-social.mjs';

const OUT = './social/pauta';
mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;

const wordmarkSvg = readFileSync('./brand/logo-wordmark.svg', 'utf8');
const marcaSvg = readFileSync('./brand/marca-a.svg', 'utf8');
const CHECK = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#8BE3BF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;

const ADS = {
	'ads-fiados':       { escena: 'fiados',          shot: 'web/suite-cxc.png',            badge: 'FIADOS',         titulo: 'El cuaderno de fiados te cuesta plata', acento: 'cuesta plata', sub: 'Cada fiado queda registrado al vender', chips: ['Saldo vivo por cliente', 'Límite de crédito'], cta: 'Conócelo en aleruapp.com' },
	'ads-gancho':       { escena: 'errores-cuadre',  shot: 'web/suite-cuadre-detalle.png', badge: 'CIERRE DE CAJA',  titulo: '¿Sigues cuadrando caja a las 8 pm?', acento: '8 pm', sub: 'El cuadre se hace solo — también sin internet', chips: ['Bs · $ · € en una caja', 'Cierre sin calculadora'], cta: 'aleruapp.com' },
	'ads-senales':      { escena: 'senales-sistema', shot: 'web/suite-dashboard.png',      badge: 'SISTEMA',        titulo: 'Cuaderno no es sistema', acento: 'no es sistema', sub: 'Ventas, stock y caja — todo en vivo', chips: ['Ventas en vivo', 'Stock real al instante'], cta: 'aleruapp.com' },
	'ads-dueno':        { escena: 'hub-bolsillo',    shot: 'web/hub-home.png',             badge: 'PARA EL DUEÑO',  titulo: 'Tu negocio entero en el bolsillo', acento: 'en el bolsillo', sub: 'Ventas, cobros y caja desde tu teléfono', chips: ['Sin instalar nada', 'Todo en vivo'], cta: 'aleruapp.com' },
	'ads-cuesta-enero': { escena: 'cuesta-enero',    shot: 'web/suite-ventas.png',         badge: 'ENERO',          titulo: 'La cuesta de enero se sube con números', acento: 'con números', sub: 'Lo que te deben y lo que vendió diciembre', chips: ['Diciembre en números', 'Cobros pendientes'], cta: 'aleruapp.com' },
	'ads-vuelta':       { escena: 'vuelta-trabajo',  shot: 'web/tpv-venta.png',            badge: 'VUELTA AL TRABAJO', titulo: 'El 5 de enero todos vuelven', acento: 'todos vuelven', sub: 'Enero arranca limpio — desde la primera venta', chips: ['Sin papeles sueltos', 'Caja lista día 1'], cta: 'aleruapp.com' },
	'ads-whatsapp':     { escena: 'link-cobro',      shot: 'web/tpv-link.png',             badge: 'COBROS',         titulo: 'Cobra por WhatsApp sin perder el hilo', acento: 'por WhatsApp', sub: 'El cliente paga y reporta — tú confirmas', chips: ['Link de cobro', 'Confirmación en caja'], cta: 'aleruapp.com' },
	'ads-igtf':         { escena: 'dato-igtf',       shot: 'web/suite-venta-fiscal.png',   badge: 'FISCAL',         titulo: 'El 3% de IGTF calculado solo', acento: 'calculado solo', sub: 'A la tasa del día, directo en la factura', chips: ['IGTF automático', 'Factura fiscal lista'], cta: 'aleruapp.com' },
	'ads-planes':       { escena: 'comparativa-planes', shot: 'web/suite-finanzas.png',    badge: 'GRATIS 7 DÍAS',  titulo: 'Pruébalo gratis — después desde $29 al mes', acento: 'gratis', sub: 'Suscripción o saldo por días — sin tarjeta', chips: ['7 días gratis', 'Sin tarjeta'], cta: 'Empezar la prueba' },
	'ads-demo':         { escena: 'dashboard',       shot: 'web/tpv-venta.png',            badge: 'DEMO GRATIS',    titulo: 'Pruébalo por dentro, gratis', acento: 'gratis', sub: 'Vende y cuadra caja con datos reales', chips: ['Sin registro', 'Sin tarjeta'], cta: 'Abrir la demo' },
};

const css = `
	* { margin:0; padding:0; box-sizing:border-box }
	@font-face { font-family:'Outfit'; src:url('/media/scripts/fixtures/Outfit-Bold.ttf'); font-weight:700 }
	body { overflow:hidden; font-family:'Outfit',sans-serif }
	.word svg { width:100%; height:100%; display:block }`;

const adHTML = (d) => `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="width:1080px;height:1350px;background:${MARCA.ink};position:relative">
	<div style="position:absolute;inset:0;background:url('/media/social/escenas/${d.escena}.jpg') center/cover no-repeat"></div>
	<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,18,13,.85) 0%,rgba(6,18,13,.55) 26%,rgba(6,18,13,.18) 52%,rgba(6,18,13,.34) 74%,rgba(6,18,13,.88) 100%)"></div>

	<div style="position:relative;height:100%;display:flex;flex-direction:column;padding:64px 72px 56px">
		<div style="display:inline-flex;align-self:flex-start;align-items:center;gap:10px;background:rgba(255,255,255,.13);border:1.5px solid rgba(255,255,255,.30);backdrop-filter:blur(12px);border-radius:999px;padding:10px 22px">
			<span style="width:11px;height:11px;border-radius:50%;background:#7BE0B6"></span>
			<span style="font-size:21px;font-weight:700;letter-spacing:4px;color:#fff">${d.badge}</span>
		</div>
		<div style="margin-top:30px;font-size:62px;line-height:1.08;font-weight:700;color:#fff;text-shadow:0 4px 26px rgba(0,0,0,.55);max-width:900px">${d.titulo.replace(d.acento, `<em style="font-style:normal;color:#7BE0B6">${d.acento}</em>`)}</div>
		<div style="margin-top:18px;font-size:29px;color:rgba(255,255,255,.88);text-shadow:0 2px 14px rgba(0,0,0,.5)">${d.sub}</div>

		<div style="flex:1;display:flex;align-items:center;justify-content:center;min-height:0">
			<div style="position:relative;width:840px;transform:rotate(-3deg)">
				<div style="position:relative;z-index:2;border-radius:16px;overflow:hidden;box-shadow:0 44px 90px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.15);background:#fff">
					<div style="display:flex;align-items:center;gap:7px;padding:13px 18px;background:#F4F7F5;border-bottom:1px solid #E0E9E3">
						<i style="width:10px;height:10px;border-radius:50%;background:#D3DDD6"></i><i style="width:10px;height:10px;border-radius:50%;background:#D3DDD6"></i><i style="width:10px;height:10px;border-radius:50%;background:#D3DDD6"></i>
						<div style="width:17px;height:17px;margin-left:10px">${marcaSvg.replaceAll('#0C1F18', MARCA.esmeralda)}</div>
						<span style="font-size:16px;color:${TEMA.sub};margin-left:5px">demo.aleruapp.com</span>
					</div>
					<img src="/media/${d.shot}" style="display:block;width:100%" alt="">
				</div>
				<div style="position:absolute;z-index:3;top:-30px;right:-14px;display:flex;align-items:center;gap:10px;background:rgba(12,31,24,.55);backdrop-filter:blur(14px);border:1.5px solid rgba(255,255,255,.28);border-radius:14px;padding:12px 18px;font-size:22px;font-weight:700;color:#fff;box-shadow:0 12px 30px rgba(0,0,0,.35)">${CHECK}${d.chips[0]}</div>
				<div style="position:absolute;z-index:3;bottom:-30px;left:-18px;display:flex;align-items:center;gap:10px;background:rgba(12,31,24,.55);backdrop-filter:blur(14px);border:1.5px solid rgba(255,255,255,.28);border-radius:14px;padding:12px 18px;font-size:22px;font-weight:700;color:#fff;box-shadow:0 12px 30px rgba(0,0,0,.35)">${CHECK}${d.chips[1]}</div>
			</div>
		</div>

		<div style="display:flex;align-items:center;justify-content:space-between">
			<div class="word" style="width:172px;height:49px;filter:brightness(0) invert(1)">${wordmarkSvg}</div>
			<div style="display:flex;align-items:center;gap:12px;background:${MARCA.esmeralda};border-radius:999px;padding:16px 30px;font-size:25px;font-weight:700;color:#fff;box-shadow:0 12px 32px rgba(14,159,110,.45)">${d.cta}<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>
		</div>
	</div>
	<style>${css}</style>
</body></html>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const docs = new Map();
for (const [nombre, d] of Object.entries(ADS)) docs.set(`/p/${nombre}`, adHTML(d));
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
		await p.screenshot({ path: `${OUT}/${nombre}.jpg`, type: 'jpeg', quality: 92 });
		await ctx.close();
		console.log('ok');
	} catch (e) {
		console.log(`ERROR: ${e.message.split('\n').slice(0, 4).join(' | ')}`);
	}
}

await browser.close();
srv.close();
console.log('listo → social/pauta/');
