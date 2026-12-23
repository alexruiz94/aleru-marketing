// escenas.mjs — fondos fotorrealistas con fal.ai Flux Schnell (~$0.003/MP).
// Genera escenas del comercio VE que flyers.mjs usa como `fondo` (foto bajo
// el texto de marca) — rompe la monotonía del plano esmeralda.
// Requiere FAL_KEY en marketing/.env (gitignored).
// Uso: node escenas.mjs [--solo bodega-noche] [--forzar]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const OUT = './social/escenas';
mkdirSync(OUT, { recursive: true });

const env = Object.fromEntries(
	readFileSync('./.env', 'utf8').split('\n')
		.filter((l) => l.includes('=') && !l.startsWith('#'))
		.map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
);
const KEY = env.FAL_KEY;
if (!KEY) { console.error('Falta FAL_KEY en .env'); process.exit(1); }

// ---------- escenas ----------
// prompts en inglés rinden mejor; siempre "fotografía real" + luz + VE.
// Pensadas para ir BAJO el texto: composición con espacio negativo arriba.
const ESCENAS = {
	'bodega-noche': {
		prompt: 'Photorealistic small Venezuelan corner store (bodega) counter at night, warm tungsten light, shelves with groceries slightly out of focus, a handwritten paper notebook open on the counter next to a smartphone, moody, cinematic, vertical composition with empty dark space in the upper third',
		size: 'portrait_16_9',
	},
	'mostrador-dia': {
		prompt: 'Photorealistic small shop counter in Latin America during the day, soft daylight, barcode-scanned products on counter, hands of a shopkeeper handing a receipt, shallow depth of field, vertical composition with bright negative space at top',
		size: 'portrait_16_9',
	},
	'cuaderno-fiados': {
		prompt: 'Photorealistic close-up of an old worn paper ledger notebook with handwritten debt lists in Spanish, pen on top, on a wooden shop counter, dramatic side light, vertical composition, upper half darker for text overlay',
		size: 'portrait_16_9',
	},
	'almacen-cajas': {
		prompt: 'Photorealistic small stockroom of a Latin American minimarket, cardboard boxes and product shelves, a person counting inventory with a phone, warm fluorescent light, vertical composition with negative space at top',
		size: 'portrait_16_9',
	},
	'cocina-comanda': {
		prompt: 'Photorealistic small restaurant kitchen in Latin America, cook checking orders on a wall-mounted tablet screen, steam and pans in background, warm light, vertical composition with negative space at top',
		size: 'portrait_16_9',
	},
	'dueno-telefono': {
		prompt: 'Photorealistic Latin American small business owner in his 40s standing at his shop entrance at dusk looking at his smartphone, satisfied expression, street bokeh lights behind, vertical composition with space at top for text',
		size: 'portrait_16_9',
	},
	'cierre-caja': {
		prompt: 'Photorealistic shop cash drawer being counted at closing time, bolivares and dollar bills, calculator and receipt paper, moody evening light, vertical composition with dark negative space at top',
		size: 'portrait_16_9',
	},
};

const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;
const forzar = args.includes('--forzar');

async function generar(nombre, cfg) {
	const dest = `${OUT}/${nombre}.jpg`;
	if (existsSync(dest) && !forzar) { console.log(`· ${nombre} — ya existe`); return; }
	const res = await fetch('https://fal.run/fal-ai/flux/schnell', {
		method: 'POST',
		headers: { Authorization: `Key ${KEY}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({ prompt: cfg.prompt, image_size: cfg.size ?? 'portrait_16_9', num_images: 1 }),
	});
	if (!res.ok) { console.error(`✗ ${nombre}: HTTP ${res.status} — ${(await res.text()).slice(0, 200)}`); return; }
	const data = await res.json();
	const url = data.images?.[0]?.url;
	if (!url) { console.error(`✗ ${nombre}: sin imagen en respuesta`); return; }
	const img = await fetch(url);
	writeFileSync(dest, Buffer.from(await img.arrayBuffer()));
	console.log(`✓ ${nombre} → ${dest} (${Math.round((await import('node:fs')).statSync(dest).size / 1024)}KB)`);
}

const lista = solo ? [[solo, ESCENAS[solo]]] : Object.entries(ESCENAS);
for (const [n, cfg] of lista) {
	if (!cfg) { console.error(`escena desconocida: ${n}`); continue; }
	await generar(n, cfg);
}
