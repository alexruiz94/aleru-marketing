// escenas.mjs — fondos fotorrealistas con fal.ai Flux Schnell (~$0.003/MP).
// Una escena por pieza: social/escenas/<pieza>.jpg para flyers y
// social/escenas/story-<pieza>.jpg para historias — flyers.mjs e
// historias.mjs la toman como `fondo` por convención de nombre.
// Prompts con contexto venezolano y espacio negativo arriba para el texto.
// Requiere FAL_KEY en marketing/.env (gitignored).
// Uso: node escenas.mjs [--solo nombre[,nombre…]] [--forzar]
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
// prompts en inglés rinden mejor; siempre fotografía real + luz + VE.
const VE = 'small Latin American neighborhood business in Venezuela';
const TOP = 'vertical composition with negative space at top for text overlay';
const ESCENAS = {
	// ——— flyers mockup (el mockup flota sobre la escena) ———
	'venta-rapida': `busy ${VE} counter at peak hour, cashier hands scanning groceries fast, blurred customer queue behind, energetic warm light, ${TOP}`,
	'factura-fiscal': `thermal printer printing a long fiscal receipt with control number at a ${VE} counter, official stamped documents beside it, serious documentary light, ${TOP}`,
	'cobro-mixto': `customer at a ${VE} counter paying with US dollar bills in one hand and a smartphone showing a mobile payment in the other, bolivares on the counter, warm daylight, ${TOP}`,
	'precio-abierto': `motorcycle delivery driver picking up a package at a ${VE}, helmet on, handwritten order note on the counter, street light through the door, ${TOP}`,
	'venta-offline': `${VE} lit by an emergency lamp and candles during a power outage at night, sale continuing at the counter, dramatic warm glow in the darkness, ${TOP}`,
	'comanda-cocina': `cook reading orders on a wall-mounted tablet in a small Venezuelan restaurant kitchen, steam and pans behind, warm light, ${TOP}`,
	'cuadre-caja': `cash drawer being counted at closing time in a ${VE}, bolivares and dollar bills sorted in piles, calculator and receipt paper, moody evening light, ${TOP}`,
	'hub-bolsillo': `${VE} owner standing at the shop entrance at dusk checking his smartphone, satisfied expression, street bokeh behind, ${TOP}`,
	'planes': `facade of a colorful ${VE} storefront with open door and warm light inside at dusk, welcoming, ${TOP}`,
	'fiados': `open worn paper ledger with handwritten debt lists in Spanish on a ${VE} counter, pen on top, dramatic side light, ${TOP}`,
	'link-cobro': `hand holding a smartphone showing a WhatsApp payment chat with a payment link, ${VE} counter softly blurred behind, ${TOP}`,
	'cuentas-abiertas': `small Venezuelan arepera bar counter with a few customers waiting for their bill, cups and plates on the counter, warm ambient light, ${TOP}`,
	'tasa-bcv': `handwritten chalkboard sign outside a ${VE} showing today's exchange rate in large numbers, morning street light, ${TOP}`,
	'proveedores': `delivery pickup truck unloading cardboard product boxes to a ${VE}, supplier handing a paper invoice to the shopkeeper, morning light, ${TOP}`,
	'dashboard': `${VE} owner at a small back-office desk looking at a laptop with sales charts, shelves with stock behind, evening light, ${TOP}`,
	// ——— flyers lista/dato ———
	'errores-cuadre': `messy ${VE} desk late at night: crumpled receipts, scattered bills in three currencies, calculator, a cold coffee, frustrated mood, dim lamp light, ${TOP}`,
	'checklist-pos': `modern tidy ${VE} counter with a barcode scanner, card terminal and organized receipt holder, clean daylight, ${TOP}`,
	'tres-monedas': `fan of US dollars, Venezuelan bolivares and euro bills arranged on a ${VE} counter next to a small calculator, warm shop light, ${TOP}`,
	'dueño-tiempo': `tired ${VE} owner leaning on his desk at night, wall clock showing late hour, paperwork stacks, single lamp glow, ${TOP}`,
	'comandas-papel': `rail of pinned handwritten paper order tickets in a Venezuelan restaurant kitchen, a hand reaching for one, steam behind, ${TOP}`,
	'sin-internet': `unplugged wifi router on a ${VE} counter, smartphone showing no signal, the shop dim in the background, tense mood, ${TOP}`,
	'imprenta-duda': `old bulky fiscal printer machine next to a modern compact thermal printer on a ${VE} counter, comparison composition, neutral light, ${TOP}`,
	'factura-digital': `thermal printer emitting a crisp invoice at a ${VE} counter beside a tablet showing the same document on screen, clean morning light, ${TOP}`,
	'seniat-2026': `official tax documents with stamps and a desk calendar open on the new year at a ${VE} back office, serious light, ${TOP}`,
	'emprende-legal': `young Venezuelan delivery entrepreneur with branded paper bags and a smartphone at a motorcycle, optimistic morning street light, ${TOP}`,
	'bienvenida': `vibrant ${VE} interior, colorful packed shelves, a smiling shopkeeper behind the counter, warm welcoming light, ${TOP}`,
	'navidad-orden': `${VE} counter decorated with Christmas garland and small lights, products neatly arranged, festive warm glow, ${TOP}`,
	'navidad-saludo': `festive ${VE} counter at night with holiday string lights, pan de jamon and a small gift, cozy Nochebuena atmosphere, ${TOP}`,
	'ano-nuevo-saludo': `${VE} counter with new year party favors, golden streamers and two toasting glasses, warm celebratory night light, ${TOP}`,
	'vuelta-trabajo': `shopkeeper lifting the rolling shutter of a ${VE} at dawn, first customers light entering, fresh January morning, ${TOP}`,
	'cuesta-enero': `half-empty product shelves of a ${VE} after the holiday season, a few items left, honest quiet morning light, ${TOP}`,
	'propositos-negocio': `fresh notebook open with a handwritten resolutions list in Spanish on a ${VE} counter, new pen, hopeful morning light, ${TOP}`,
	'inventario-enero': `person counting products on a shelf with a clipboard in a ${VE} stockroom, organized boxes, working light, ${TOP}`,
	'cuaderno-fiados': `extreme close-up of an old debt ledger page with crossed-out customer names and coffee stains on a ${VE} counter, dramatic side light, ${TOP}`,
	'senales-sistema': `overwhelmed ${VE} counter covered with multiple notebooks, loose receipts, two calculators and scattered bills, chaotic composition, ${TOP}`,
	'providencia-93': `official government document with seal and formal letterhead on a ${VE} desk, reading glasses on top, serious editorial light, ${TOP}`,
	'precios-mente': `handwritten cardboard price tags tied on colorful products in a ${VE}, a pen marking one, warm daylight, ${TOP}`,
	'comparativa-planes': `wide view of an organized ${VE} interior with clean stocked shelves and a tidy counter, growth feeling, bright daylight, ${TOP}`,
	'dato-fiado': `torn page from an old debt notebook on a ${VE} counter, names and amounts still visible, melancholic light, ${TOP}`,
	'dato-cuadre': `spreadsheet printouts, open laptop and calculator on a ${VE} desk at night, numbers everywhere, tired evening light, ${TOP}`,
	'dato-igtf': `US dollar bills and a receipt showing a percentage calculation on a ${VE} counter, magnifying glass over the numbers, ${TOP}`,
	'dato-vencidos': `hand checking an expiration date on a dairy product in the refrigerated shelf of a ${VE}, cool light, ${TOP}`,
	'dato-margen': `price tag and a calculator resting on a small weighing scale at a ${VE} counter, products behind, analytical light, ${TOP}`,
	'dato-precio': `two different price labels on the same product shelf in a ${VE}, retail and wholesale tags, clean daylight, ${TOP}`,
	// ——— historias (story-*) ———
	'story-encuesta-fiados': `open debt ledger with handwritten names on a ${VE} counter, a finger pointing at a page, questioning light, ${TOP}`,
	'story-encuesta-cierre': `clock on the wall of a ${VE} at night beside a half-counted cash drawer, late closing mood, ${TOP}`,
	'story-encuesta-moneda': `close-up of hands holding bolivares and dollar bills over a ${VE} counter, choosing between them, ${TOP}`,
	'story-encuesta-internet': `wifi router with all lights off on a ${VE} counter, dark shop behind, anxious mood, ${TOP}`,
	'story-encuesta-stock': `full product shelves of a ${VE} seen straight on, orderly rows of goods, clear daylight, ${TOP}`,
	'story-encuesta-mano': `hand writing a sale in a paper notebook on a ${VE} counter beside a silent smartphone, contrast between analog and digital, ${TOP}`,
	'story-pregunta-dolor': `tired ${VE} owner rubbing his forehead at the counter after closing, paperwork scattered, empathetic warm light, ${TOP}`,
	'story-pregunta-fiado': `old battered debt notebook with a rubber band around it on a ${VE} counter, years of use visible, nostalgic light, ${TOP}`,
	'story-dato-8pm': `wall clock marking eight in the evening above a ${VE} counter where the cash count just started, dramatic evening light, ${TOP}`,
	'story-dato-cuaderno': `single lonely notebook in the middle of an otherwise empty ${VE} counter, spotlight feeling, ${TOP}`,
	'story-demo-ahora': `hand holding a smartphone with a glowing screen showing a point-of-sale app, ${VE} counter softly blurred behind, inviting light, ${TOP}`,
	'story-tip-tasa': `chalkboard with the day's exchange rate being written in chalk outside a ${VE}, early morning routine, ${TOP}`,
	'story-tip-cierre': `final receipt curling out of a printer beside a closed cash drawer at a ${VE}, end of day relief, warm light, ${TOP}`,
	'story-navidad-noche': `${VE} storefront at night with Christmas lights glowing in the window, quiet festive street, ${TOP}`,
	'story-ano-nuevo': `${VE} counter with new year decorations, gold tinsel and a small clock near midnight, celebratory warm light, ${TOP}`,
	// ——— perfil de marca (avatar/portadas/destacadas) ———
	'perfil-portada': `wide panoramic interior of a warm ${VE}, shelves stocked with colorful products receding into soft light, wooden counter in the foreground, inviting golden hour glow through the door, no people, horizontal composition`,
	'perfil-producto': `tablet and smartphone standing on a ${VE} counter showing a clean point-of-sale screen, products softly blurred behind, warm daylight, ${TOP}`,
	'perfil-precios': `neat rows of colorful price tags on products at a ${VE}, shallow depth of field on the tags, bright tidy light, ${TOP}`,
	'perfil-fiscal': `thermal printer and official stamped documents on a ${VE} counter, a long receipt curling out, serious clean light, ${TOP}`,
	'perfil-portal': `laptop open on a ${VE} back-office desk showing a clean admin dashboard, notebook and coffee beside, calm evening light, ${TOP}`,
	'perfil-atencion': `friendly Venezuelan shopkeeper talking on a smartphone with a warm smile behind a ${VE} counter, headset resting on his ear, welcoming daylight, ${TOP}`,
};

// escenas horizontales (portadas FB/LinkedIn) — el resto sale en portrait
const HORIZONTALES = new Set(['perfil-portada']);

const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1].split(',') : null;
const forzar = args.includes('--forzar');

async function generar(nombre, prompt) {
	const dest = `${OUT}/${nombre}.jpg`;
	if (existsSync(dest) && !forzar) { console.log(`· ${nombre} — ya existe`); return; }
	const res = await fetch('https://fal.run/fal-ai/flux/schnell', {
		method: 'POST',
		headers: { Authorization: `Key ${KEY}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({ prompt, image_size: HORIZONTALES.has(nombre) ? 'landscape_16_9' : 'portrait_16_9', num_images: 1 }),
	});
	if (!res.ok) { console.error(`✗ ${nombre}: HTTP ${res.status} — ${(await res.text()).slice(0, 200)}`); return; }
	const data = await res.json();
	const url = data.images?.[0]?.url;
	if (!url) { console.error(`✗ ${nombre}: sin imagen en respuesta`); return; }
	const img = await fetch(url);
	writeFileSync(dest, Buffer.from(await img.arrayBuffer()));
	console.log(`✓ ${nombre} (${Math.round((await import('node:fs')).statSync(dest).size / 1024)}KB)`);
}

const lista = solo ? solo.map((n) => [n, ESCENAS[n]]) : Object.entries(ESCENAS);
for (const [n, prompt] of lista) {
	if (!prompt) { console.error(`escena desconocida: ${n}`); continue; }
	await generar(n, prompt);
}
