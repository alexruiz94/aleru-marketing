// Historias exclusivas IG/FB — piezas propias 1080×1920 (9:16), distintas
// del feed: encuestas (pegar el sticker nativo encima), preguntas, datos y
// tips. No requieren las apps dev — todo es HTML de marca puro.
// Uso: node historias.mjs [--solo nombre[,nombre…]]
// Salida: social/historias/story-{nombre}.jpg
import { chromium } from 'playwright-core';
import { mkdirSync, existsSync } from 'node:fs';
import { iniciarMedia, paso, flyerHTML } from './lib-social.mjs';

const OUT = './social/ig-fb/historias';
mkdirSync(OUT, { recursive: true });

const W = 1080, H = 1920;

// ---------- piezas ----------
// encuesta: 'opciones' se imprimen como tarjetas — el usuario pega el
// sticker de encuesta de IG encima con los mismos textos.
// pregunta: 'placeholder' simula la caja — el sticker de pregunta la cubre.
const HISTORIAS = [
	{
		nombre: 'encuesta-fiados', estilo: 'encuesta',
		badge: 'Encuesta',
		titulo: '¿Cuántas páginas lleva tu cuaderno de fiados?',
		opciones: ['Más de 10', 'Ya ni las cuento']
	},
	{
		nombre: 'encuesta-cierre', estilo: 'encuesta',
		badge: 'Encuesta',
		titulo: '¿Cuánto tardas en cuadrar la caja cada noche?',
		opciones: ['Menos de 30 min', 'Más de 1 hora']
	},
	{
		nombre: 'encuesta-moneda', estilo: 'encuesta',
		badge: 'Encuesta',
		titulo: '¿En qué moneda te pagan más tus clientes?',
		opciones: ['Bolívares', 'Dólares']
	},
	{
		nombre: 'encuesta-internet', estilo: 'encuesta',
		badge: 'Encuesta',
		titulo: '¿Se te ha ido el internet en plena hora de venta?',
		opciones: ['Sí, caos total', 'A veces']
	},
	{
		nombre: 'encuesta-stock', estilo: 'encuesta',
		badge: 'Encuesta',
		titulo: '¿Sabes qué se vendió hoy en tu negocio?',
		opciones: ['Sí, al día', 'Me entero al cuadrar']
	},
	{
		nombre: 'encuesta-mano', estilo: 'encuesta',
		badge: 'Encuesta',
		titulo: '¿Sigues anotando las ventas a mano?',
		opciones: ['Sí, en cuaderno', 'Ya no, sistematicé']
	},
	{
		nombre: 'pregunta-dolor', estilo: 'pregunta',
		badge: 'Cuéntanos',
		titulo: '¿Qué te roba más tiempo en tu negocio?',
		placeholder: 'Cuadres, fiados, inventario…'
	},
	{
		nombre: 'pregunta-fiado', estilo: 'pregunta',
		badge: 'Confiesa',
		titulo: '¿Cuál es el fiado más viejo que te deben?',
		placeholder: '¿Semanas? ¿Meses? ¿Años?'
	},
	{
		nombre: 'dato-8pm', estilo: 'dato',
		badge: 'El cierre del día',
		titulo: 'El cuadre no debería ser un misterio nocturno',
		stat: '8 PM',
		statPie: 'la hora en que empiezas a contar a mano — y descubres que no cuadra.'
	},
	{
		nombre: 'dato-cuaderno', estilo: 'dato',
		badge: 'Cartera de fiados',
		titulo: '¿Toda tu cartera cabe en un cuaderno?',
		stat: '1',
		statPie: 'cuaderno con todos tus fiados — si se pierde, se pierde todo.'
	},
	{
		nombre: 'demo-ahora', estilo: 'dato',
		badge: 'Demo pública',
		titulo: 'Pruébalo ahora, sin registrarte',
		stat: '0',
		statPie: 'registros necesarios para entrar a la demo — ábrela y úsala ya.'
	},
	{
		nombre: 'tip-tasa', estilo: 'lista',
		badge: 'Tip del día',
		titulo: 'Publica tu tasa del día cada mañana',
		items: [
			'El cliente confía cuando ve la tasa|Menos regateo en la caja',
			'Tu cajero cobra sin preguntar|Una decisión menos por venta',
			'aleru la calcula sola|Oficial y preferencial, siempre al día'
		],
		sub: 'Pequeños hábitos, cierres felices.'
	},
	{
		nombre: 'tip-cierre', estilo: 'lista',
		badge: 'Tip del día',
		titulo: 'Cierra el día con el número, no con la memoria',
		items: [
			'El efectivo esperado lo calcula el sistema|No lo cuentas tú',
			'La diferencia se marca sola|El descuadre tiene nombre',
			'El cierre es un botón|No una noche entera'
		],
		sub: 'El cierre debería durar minutos, no horas.'
	},
	{
		nombre: 'navidad-noche', estilo: 'dato', navidad: true,
		badge: 'Nochebuena',
		titulo: 'Que la última venta del año cierre cuadrada',
		stat: 'HOY',
		statPie: 'Cerraste el año vendiendo — feliz Nochebuena de parte de aleru.'
	},
	{
		nombre: 'ano-nuevo', estilo: 'dato', anioNuevo: true,
		badge: 'Nochevieja · 31 dic',
		titulo: 'Año nuevo, sistema nuevo',
		stat: '2027',
		statPie: 'Que te encuentre con la caja cuadrada y el cuaderno jubilado. ¡Feliz Año Nuevo!'
	}
];

// ---------- producción ----------
const argv = process.argv.slice(2);
const flag = (n) => argv.indexOf(n);
const solo = flag('--solo') >= 0 ? argv[flag('--solo') + 1].split(',') : null;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const docs = new Map();
const { srv, url: base } = await iniciarMedia(docs);

for (const h of HISTORIAS) {
	if (solo && !solo.includes(h.nombre)) continue;
	const nombre = `story-${h.nombre}.jpg`;
	process.stdout.write(`${nombre} … `);
	try {
		const escena = `social/escenas/story-${h.nombre}.jpg`;
		docs.set(`/p/${h.nombre}`, flyerHTML({ ...h, fondo: existsSync(escena) ? escena : null, w: W, h: H }));
		const ctx = await browser.newContext({ viewport: { width: W, height: H } });
		const p = await ctx.newPage();
		await p.goto(`${base}/p/${h.nombre}`, { waitUntil: 'networkidle' });
		await p.evaluate(() => document.fonts.ready);
		await paso(p, 300);
		await p.screenshot({ path: `${OUT}/${nombre}`, type: 'jpeg', quality: 92 });
		await ctx.close();
		console.log('ok');
	} catch (e) {
		console.log(`ERROR: ${e.message.split('\n').slice(0, 4).join(' | ')}`);
	}
}

await browser.close();
srv.close();
console.log('listo → social/ig-fb/historias/');
