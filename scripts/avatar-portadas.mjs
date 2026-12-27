// avatar-portadas.mjs — portada animada única por reel (1080×1920).
// 1) nano-banana-3/edit pone al avatar 3D (referencia) dramatizando el
//    dolor del tema del reel → imagen base en social/fuentes/
// 2) overlay por código (playwright recordVideo): Ken Burns sobre la
//    escena + marca aleru + TÍTULO del tema animado →
//    social/portadas/<slug>.mp4 (~2.4s — apertura del reel) + .png
// avatar-wrap.mjs la usa como primer segmento (portada en las redes).
// Requiere FAL_KEY en .env. Si AVATAR_URL expira, resubir
// social/avatar/avatar-3d-uniforme.png con fal prepare_upload.
// Uso: node avatar-portadas.mjs [--solo slug[,slug…]] [--forzar] [--solo-video]
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, renameSync, unlinkSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { FFMPEG } from './lib-social.mjs';

const OUT = './social';
const TEMP = `${OUT}/temp`;
const PORTADAS = `${OUT}/tiktok-meta/portadas`;
mkdirSync(PORTADAS, { recursive: true });
mkdirSync(TEMP, { recursive: true });

const env = Object.fromEntries(
	readFileSync('./.env', 'utf8').split('\n')
		.filter((l) => l.includes('=') && !l.startsWith('#'))
		.map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
);
const KEY = env.FAL_KEY;
if (!KEY) { console.error('Falta FAL_KEY en .env'); process.exit(1); }

const AVATAR_URL = 'https://v3b.fal.media/files/b/0ab82165/1sEqh0EI0FuFW4BhpBVi9_avatar-3d-uniforme.png';
const VIDEO_D = 2.4; // segundos de tarjeta de apertura

const args = process.argv.slice(2);
const soloArg = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;
const solo = soloArg ? soloArg.split(',') : null;
const forzar = args.includes('--forzar');
const soloVideo = args.includes('--solo-video'); // salta la gen IA, rehace el video con la base ya generada

// ---------- escenarios: el avatar dramatiza el DOLOR del tema ----------
const BASE = `Place this 3D avatar character — same face, same emerald sweater with the small "a" logo — into the scene described. Keep him stylized 3D render (Pixar-like, same look). Vertical 9:16 cover image, dramatic light, Venezuelan neighborhood business. `;
const ESCENARIOS = {
	'gancho': BASE + 'He sits exhausted at his shop counter late at night, head resting on one hand, calculator and a pile of handwritten paper receipts in front of him, a wall clock showing 8 pm, dim warm light.',
	'velocidad': BASE + 'He rushes at the cash register serving a long queue of impatient customers, groceries piled on the counter, energetic motion, daytime.',
	'fiscal': BASE + 'He looks worried holding a long thermal printed receipt and a stack of official stamped fiscal documents at his counter.',
	'offline': BASE + 'He holds up a dead wifi router and a phone with no signal, frustrated, while a customer waits at the counter.',
	'dueno': BASE + 'Overwhelmed owner juggling a phone, a notebook, a calculator and shop keys all at once inside his small store, comedic stress.',
	'fiados': BASE + 'Frustrated holding a worn messy notebook full of handwritten debt records, loose pages falling out, at his shop counter.',
	'tasa': BASE + 'Confused between two calculators on the counter, one labeled Bs and one labeled $, scratching his head over exchange rates.',
	'whatsapp': BASE + 'Skeptical looking at his smartphone with chat message bubbles floating around, selling through messages at his shop.',
	'precios-mente': BASE + 'Sweating doing mental math, floating numbers and a stressed expression at the register, customers waiting.',
	'senales': BASE + 'Worried inspecting his disorganized shop holding a clipboard checklist, boxes and papers out of place.',
	'restaurante': BASE + 'In a small restaurant kitchen buried in flying paper order tickets, overwhelmed among pots and pans.',
	'precio-abierto': BASE + 'Hesitant quoting a price on a calculator to a waiting delivery customer at the counter.',
	'compras': BASE + 'Counting cardboard boxes in a messy storage room with a clipboard, tired from taking inventory of purchases.',
	'planes': BASE + 'Thoughtful comparing two price tags floating over his hands at his shop, choosing between options.',
	'demo': BASE + 'Skeptical arms crossed looking at a large computer monitor, curious about trying software, at his desk.',
	'cedula': BASE + 'Typing an ID card number into a point-of-sale terminal while a customer waits, paperwork on the counter.',
	'igtf': BASE + 'Confused holding US dollar bills and a receipt with a big percent symbol, tax calculation stress at the counter.',
	'ticket': BASE + 'Holding an absurdly long printed thermal receipt that unrolls to the floor, surprised at his register.',
	'undia': BASE + 'Opening the metal shutter of his small shop at sunrise, determined start of a long day, warm morning light.',
	'mito': BASE + 'Skeptical arms crossed in front of a complicated expensive-looking server rack and tangled cables in his shop.',
	'vencimiento': BASE + 'Worried checking expiration date labels on products on his shop shelves, about to throw spoiled goods away.',
	'vuelta': BASE + 'Reopening his shop door after the holidays, cardboard boxes and new merchandise, hopeful January morning.',
	'cuesta-enero': BASE + 'At his desk buried in a pile of bills and invoices, stressed face, January expenses.',
	'propositos-negocio': BASE + 'Writing goals on a whiteboard list in his shop, determined expression, new year resolutions for his business.',
	'inventario-enero': BASE + 'Counting products on shop shelves with a clipboard doing the annual inventory, focused.',
	'saldo': BASE + 'Holding his smartphone like a wallet with golden coins floating out of it, relaxed smile, topping up credit like a phone recharge.',
	'prueba-gratis': BASE + 'Welcoming open-hand gesture pointing at a laptop on the counter showing a clean app screen, friendly inviting smile.'
};

// ---------- títulos de apertura (SIEMPRE el problema/dolor — el intro
// pregunta "¿tu negocio todavía enfrenta este problema?" y la solución
// la desarrolla el reel; nunca títulos de feature ni promesa) ----------
const TITULOS = {
	'gancho': 'Cuadrar caja\nte roba la noche',
	'velocidad': 'Las colas\nespantan clientes',
	'fiscal': 'El susto de la\nfactura fiscal',
	'offline': 'Se cae el internet\ny paras de vender',
	'dueno': 'Todo el negocio\nvive en tu cabeza',
	'fiados': 'El cuaderno de fiados\nnunca cuadra',
	'tasa': '¿A qué tasa\nvendiste hoy?',
	'whatsapp': 'Ventas por WhatsApp\nque no se cobran',
	'precios-mente': 'Los precios\n"de mente"',
	'senales': '5 señales de que\nnecesitas un sistema',
	'restaurante': 'Comandas que\nse pierden en cocina',
	'precio-abierto': '¿A cómo le\nvendes eso?',
	'compras': 'El stock\nno se adivina',
	'planes': '¿Cuánto cuesta\nponer orden?',
	'demo': '¿De verdad funciona\nen tu negocio?',
	'cedula': 'El cliente que\nno trae datos',
	'igtf': 'El 3% que\nnadie calcula bien',
	'ticket': 'El cliente pide\nticket y no hay',
	'undia': 'Un día sin saber\ncómo va el negocio',
	'mito': '¿Los sistemas son\ncaros y enredados?',
	'vencimiento': 'Se te vence\nla mercancía',
	'vuelta': 'Volver y no saber\npor dónde empezar',
	'cuesta-enero': 'La cuesta de enero',
	'propositos-negocio': 'Propósitos que\nquedan en papel',
	'inventario-enero': 'El conteo que\nnunca cuadra',
	'saldo': 'Otro pago fijo\nque se acumula',
	'prueba-gratis': 'Pagar por algo\nque no has visto'
};

// ---------- página animada (marca + título — el texto jamás lo genera IA) ----------
const logoSvg = readFileSync('./brand/logo-wordmark.svg', 'utf8')
	.replaceAll('#0C1F18', '#fff').replaceAll('#0c1f18', '#fff');
const logoB64 = Buffer.from(logoSvg).toString('base64');

const portadaHtml = (imgB64, titulo) => `<!doctype html><html><head><meta charset="utf-8"><style>
* { margin:0; box-sizing:border-box }
body { width:1080px; height:1920px; position:relative; overflow:hidden; background:#0C1F18;
	font-family:'Segoe UI',system-ui,sans-serif }
img.base { position:absolute; inset:0; width:1080px; height:1920px; object-fit:cover;
	transform-origin:center 62%; animation:ken ${VIDEO_D + 0.4}s ease-out forwards }
@keyframes ken { from { transform:scale(1.0) } to { transform:scale(1.09) } }
.velo-t { position:absolute; top:0; left:0; right:0; height:280px; z-index:1;
	background:linear-gradient(180deg, rgba(12,31,24,.68), rgba(12,31,24,0)) }
.velo-b { position:absolute; bottom:0; left:0; right:0; height:560px; z-index:1;
	background:linear-gradient(0deg, rgba(12,31,24,.82) 0%, rgba(12,31,24,.35) 60%, rgba(12,31,24,0)) }
.marca { position:absolute; top:56px; left:0; right:0; display:flex; justify-content:center; z-index:2;
	opacity:0; animation:aparece .6s ease-out .15s forwards }
.marca img { height:70px; filter:drop-shadow(0 4px 18px rgba(12,31,24,.75)) }
.tit { position:absolute; bottom:190px; left:70px; right:70px; z-index:2; text-align:center }
.tit .lin { display:block; color:#fff; font-size:84px; font-weight:800; line-height:1.14;
	text-shadow:0 4px 22px rgba(12,31,24,.85); opacity:0; transform:translateY(46px);
	animation:surge .7s cubic-bezier(.2,.9,.25,1.15) forwards }
.tit .lin:nth-child(2) { animation-delay:.28s }
.tit .lin:nth-child(3) { animation-delay:.5s }
.regla { width:0; height:8px; background:#0E9F6E; border-radius:4px; margin:30px auto 0;
	animation:regla .55s ease-out .9s forwards }
@keyframes aparece { to { opacity:1 } }
@keyframes surge { to { opacity:1; transform:translateY(0) } }
@keyframes regla { to { width:210px } }
</style></head><body>
<img class="base" src="data:image/png;base64,${imgB64}">
<div class="velo-t"></div><div class="velo-b"></div>
<div class="marca"><img src="data:image/svg+xml;base64,${logoB64}"></div>
<div class="tit">${titulo.split('\n').map((l) => `<span class="lin">${l}</span>`).join('')}<div class="regla"></div></div>
</body></html>`;

const fal = async (prompt) => {
	const res = await fetch('https://fal.run/google/nano-banana-3/edit', {
		method: 'POST',
		headers: { 'Authorization': `Key ${KEY}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({ prompt, image_urls: [AVATAR_URL], aspect_ratio: '9:16', num_images: 1, output_format: 'png' })
	});
	if (!res.ok) throw new Error(`fal ${res.status}: ${(await res.text()).slice(0, 200)}`);
	const j = await res.json();
	return j.images[0].url;
};

const browser = await chromium.launch({ headless: true });

let hechos = 0;
for (const [slug, prompt] of Object.entries(ESCENARIOS)) {
	if (solo && !solo.includes(slug)) continue;
	const nombre = slug.replace(/^ads-/, '');
	const destV = `${PORTADAS}/${nombre}.mp4`;
	const destP = `${PORTADAS}/${nombre}.png`;
	const basePng = `${OUT}/fuentes/portada-base-${slug}.png`;
	if (existsSync(destV) && !forzar) { console.log(`· ${slug} — ya existe`); continue; }
	try {
		if (!existsSync(basePng)) {
			if (soloVideo) { console.log(`· ${slug} — falta base, salto`); continue; }
			const url = await fal(prompt);
			writeFileSync(basePng, Buffer.from(await (await fetch(url)).arrayBuffer()));
		}
		const imgB64 = readFileSync(basePng).toString('base64');
		const ctx = await browser.newContext({
			viewport: { width: 1080, height: 1920 },
			recordVideo: { dir: TEMP, size: { width: 1080, height: 1920 } }
		});
		const p = await ctx.newPage();
		const antes = new Set(readdirSync(TEMP));
		await p.setContent(portadaHtml(imgB64, TITULOS[slug] || slug), { waitUntil: 'load' });
		await p.evaluate(() => document.fonts.ready);
		await p.waitForTimeout(1900);
		await p.screenshot({ path: destP }); // PNG = frame con título ya completo
		await p.waitForTimeout((VIDEO_D - 1.9) * 1000 + 400);
		await ctx.close();
		const webm = readdirSync(TEMP).filter((x) => x.endsWith('.webm') && !antes.has(x)).pop();
		if (webm) {
			renameSync(`${TEMP}/${webm}`, `${TEMP}/.pv-${slug}.webm`);
			execFileSync(FFMPEG, ['-y', '-v', 'error', '-i', `${TEMP}/.pv-${slug}.webm`,
				'-t', String(VIDEO_D), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
				'-movflags', '+faststart', destV], { stdio: 'pipe' });
			unlinkSync(`${TEMP}/.pv-${slug}.webm`);
		}
		console.log(`✓ ${slug} → ${destV} + .png`);
		hechos++;
	} catch (e) {
		console.error(`✗ ${slug}: ${String(e.message ?? e).slice(0, 200)}`);
	}
}
await browser.close();
console.log(`\n${hechos} portadas → social/tiktok-meta/portadas/`);
