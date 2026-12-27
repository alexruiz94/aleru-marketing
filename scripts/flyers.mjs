// Flyers publicitarios — captura pantallas limpias de las apps y las monta
// en diseños HTML→PNG listos para redes.
// Uso: node flyers.mjs [--solo venta-rapida] [--sin-shots]
// Salida: social/flyers/flyer-{nombre}.jpg · shots en social/fuentes/shots/
import { chromium } from 'playwright-core';
import { mkdirSync, existsSync } from 'node:fs';
import { APPS, iniciarMedia, interceptar, authInit, paso, flyerHTML } from './lib-social.mjs';
import { resetState, USUARIO_DEMO, USUARIO_OPERADOR, USUARIO_CAJERO } from './fixtures.mjs';

const { SUITE, TPV, HUB, ESTACIONES, WEB } = APPS;

// el link de cobro muestra VITE_HUB_URL (localhost en dev) — en piezas
// públicas presentamos el dominio real de la demo
export async function presentarLinkPublico(p) {
	await p.evaluate(() => {
		const destino = 'https://demo.aleruapp.com';
		for (const el of document.querySelectorAll('input'))
			if (el.value && el.value.includes('localhost')) el.value = el.value.replace(/^https?:\/\/[^/]+/, destino);
		const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		let n;
		while ((n = walk.nextNode()))
			if (n.nodeValue.includes('localhost')) n.nodeValue = n.nodeValue.replace(/https?:\/\/[^/\s]+/g, destino);
	});
}
const OUT = './social';
const TEMP = `${OUT}/temp`;
const SHOTS = `${OUT}/fuentes/shots`;
mkdirSync(`${OUT}/ig-fb/flyers`, { recursive: true });
mkdirSync(SHOTS, { recursive: true });

// ---------- pantallas que alimentan los mockups ----------
const SHOT_DEFS = {
	'tpv-vender': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: { width: 1200, height: 900 },
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1600);
			for (const n of ['Refresco 355ml', 'Café molido 250g', 'Pasta spaghetti 500g']) {
				await p.locator(`text=${n}`).first().click();
				await paso(p, 500);
			}
			await paso(p, 800);
		}
	},
	'tpv-cobro': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: { width: 1200, height: 900 },
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1500);
			for (const n of ['Refresco 355ml', 'Café molido 250g']) {
				await p.locator(`text=${n}`).first().click();
				await paso(p, 500);
			}
			await p.getByRole('button', { name: /cobrar/i }).first().click();
			await paso(p, 1400);
		}
	},
	'tpv-precio-abierto': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: { width: 1200, height: 900 },
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1500);
			await p.locator('text=Delivery a domicilio').first().click();
			await paso(p, 900);
			await p.keyboard.type('350');
			await paso(p, 600);
		}
	},
	'estaciones-tablero': {
		app: ESTACIONES, usuario: USUARIO_OPERADOR, viewport: { width: 540, height: 960 },
		pasos: async (p) => {
			await p.goto(`${ESTACIONES}/`, { waitUntil: 'domcontentloaded' });
			await p.waitForSelector('text=COM-000001', { timeout: 15000 });
			await paso(p, 1000);
		}
	},
	'hub-apps': {
		app: HUB, usuario: USUARIO_DEMO, viewport: { width: 540, height: 960 },
		pasos: async (p) => {
			await p.goto(`${HUB}/`, { waitUntil: 'domcontentloaded' });
			await paso(p, 2200);
		}
	},
	'suite-fiscal': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: { width: 1600, height: 900 },
		pasos: async (p) => {
			await p.goto(`${SUITE}/fiscal/documentos`, { waitUntil: 'networkidle' });
			await paso(p, 2400);
		}
	},
	'suite-cuadres': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: { width: 1600, height: 900 },
		pasos: async (p) => {
			await p.goto(`${SUITE}/cuadres-jornada/listado`, { waitUntil: 'networkidle' });
			await paso(p, 2400);
		}
	},
	'suite-dashboard': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: { width: 1600, height: 900 },
		pasos: async (p) => {
			await p.goto(`${SUITE}/`, { waitUntil: 'networkidle' });
			await paso(p, 2400);
		}
	},
	'suite-cxc': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: { width: 1600, height: 900 },
		pasos: async (p) => {
			await p.goto(`${SUITE}/finanzas/cuentas-por-cobrar`, { waitUntil: 'networkidle' });
			await paso(p, 2400);
		}
	},
	'suite-cxp': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: { width: 1600, height: 900 },
		pasos: async (p) => {
			await p.goto(`${SUITE}/finanzas/cuentas-por-pagar`, { waitUntil: 'networkidle' });
			await paso(p, 2400);
		}
	},
	'suite-tasas': {
		app: SUITE, usuario: USUARIO_DEMO, viewport: { width: 1600, height: 900 },
		pasos: async (p) => {
			await p.goto(`${SUITE}/finanzas/tasas`, { waitUntil: 'networkidle' });
			await paso(p, 2400);
		}
	},
	'tpv-guardadas': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: { width: 1200, height: 900 },
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1400);
			await p.locator('button[title="Panel del turno"]').click();
			await paso(p, 900);
			await p.getByText('Tickets guardados').first().click();
			await paso(p, 1600);
		}
	},
	'tpv-link': {
		app: TPV, usuario: USUARIO_CAJERO, viewport: { width: 1200, height: 900 },
		extra: `localStorage.setItem('tpv_caja_id','1');`,
		pasos: async (p) => {
			await p.goto(`${TPV}/vender`, { waitUntil: 'networkidle' });
			await paso(p, 1400);
			await p.locator('button[title="Panel del turno"]').click();
			await paso(p, 900);
			await p.getByText('Tickets guardados').first().click();
			await paso(p, 1400);
			await p.getByRole('button', { name: /^link$/i }).first().click();
			await paso(p, 1200);
			await presentarLinkPublico(p);
			await paso(p, 1600);
		}
	},
	'web-planes': {
		app: WEB, usuario: null, viewport: { width: 1600, height: 900 }, sinInterceptar: true,
		pasos: async (p) => {
			await p.goto(WEB, { waitUntil: 'domcontentloaded' });
			await paso(p, 2000);
			const planes = p.locator('#planes, [id*="plan" i]').first();
			if (await planes.count()) { await planes.scrollIntoViewIfNeeded(); await paso(p, 1200); }
		}
	}
};

// ---------- flyers ----------
// shotTipo: phone | browser · un solo formato de salida: 1080×1350 (IG+FB)
export const FLYERS = [
	{
		nombre: 'venta-rapida', shot: 'tpv-vender', shotTipo: 'browser',
		badge: 'Punto de venta',
		titulo: 'Una venta completa en 20 segundos',
		acento: '20 segundos',
		sub: 'Del catálogo al cobro sin fricción — el cajero no espera, el cliente tampoco.',
		bullets: ['Catálogo al toque', 'Cobro en $ y Bs', 'Factura al instante']
	},
	{
		nombre: 'factura-fiscal', shot: 'suite-fiscal', shotTipo: 'browser',
		badge: 'Fiscal · SENIAT',
		titulo: 'Facturación fiscal legal, sin software extra',
		acento: 'legal',
		sub: 'Documentos con número de control y libros fiscales, directo desde tu negocio.',
		bullets: ['Nro. de control automático', 'Libros fiscales incluidos', 'Sin costo adicional']
	},
	{
		nombre: 'cobro-mixto', shot: 'tpv-cobro', shotTipo: 'browser',
		badge: 'Multi-moneda',
		titulo: 'Mitad en $, mitad en Bs — en la misma venta',
		acento: 'misma venta',
		sub: 'Pagos mixtos con conversión automática e IGTF calculado solo.',
		bullets: ['$ + Bs + € juntos', 'Conversión a tasa del día', 'Un solo cierre de caja']
	},
	{
		nombre: 'precio-abierto', shot: 'tpv-precio-abierto', shotTipo: 'browser',
		badge: 'Servicios',
		titulo: '¿Servicios sin precio fijo? El cajero indica el monto',
		acento: 'el monto',
		sub: 'Delivery, mano de obra, consultas — cobras lo acordado, sin tocar el catálogo.',
		bullets: ['Sin altas de precios', 'Numpad al toque', 'Directo a la factura']
	},
	{
		nombre: 'venta-offline', shot: 'tpv-vender', shotTipo: 'browser',
		badge: 'Modo offline',
		titulo: 'Sin internet no paras de vender',
		acento: 'no paras',
		sub: 'La venta queda en cola en el equipo y se sincroniza cuando vuelve la red.',
		bullets: ['Sigue cobrando offline', 'Sincronización automática', 'Cero ventas perdidas']
	},
	{
		nombre: 'comanda-cocina', shot: 'estaciones-tablero', shotTipo: 'phone',
		badge: 'Comandas',
		titulo: 'De la caja a cocina, sin gritar la orden',
		acento: 'sin gritar',
		sub: 'La comanda llega sola a la estación — preparan, marcan y entregan.',
		bullets: ['Tiempo real', 'Por área de preparación', 'Sin tickets de papel']
	},
	{
		nombre: 'cuadre-caja', shot: 'suite-cuadres', shotTipo: 'browser',
		badge: 'Cierre de día',
		titulo: 'El cuadre del día en un vistazo',
		acento: 'en un vistazo',
		sub: 'Jornadas, turnos y descuadres conciliados — sin hojas de cálculo.',
		bullets: ['Hallazgos marcados', 'Por caja y cajero', 'Historial completo']
	},
	{
		nombre: 'hub-bolsillo', shot: 'hub-apps', shotTipo: 'phone',
		badge: 'Todo en uno',
		titulo: 'Todo tu negocio en una pantalla',
		acento: 'una pantalla',
		sub: 'Suite, TPV y estaciones — entras a cada módulo con un toque.',
		bullets: ['Acceso directo', 'Multi-dispositivo', 'Un solo usuario']
	},
	{
		nombre: 'planes', shot: 'web-planes', shotTipo: 'browser',
		badge: 'aleru',
		titulo: 'Un plan para cada negocio',
		acento: 'cada negocio',
		sub: 'Desde la bodega de la esquina hasta la cadena — crece contigo.',
		bullets: ['Sin contratos raros', 'Empiezas hoy', 'aleruapp.com']
	},

	{
		nombre: 'fiados', shot: 'suite-cxc', shotTipo: 'browser',
		badge: 'Fiados',
		titulo: 'El cuaderno de fiados, pero digital',
		acento: 'digital',
		sub: 'Quién te debe, cuánto abonó y hasta dónde fiar — sin anotar a mano.',
		bullets: ['Saldo vivo por cliente', 'Abonos parciales', 'Límite de crédito']
	},
	{
		nombre: 'link-cobro', shot: 'tpv-link', shotTipo: 'browser',
		badge: 'Link de cobro',
		titulo: 'Cobra a distancia con un solo link',
		acento: 'un solo link',
		sub: 'El cliente abre el enlace, paga y reporta — tú solo confirmas.',
		bullets: ['Se comparte por WhatsApp', 'El pago se reporta solo', 'Confirmas en un toque']
	},
	{
		nombre: 'cuentas-abiertas', shot: 'tpv-guardadas', shotTipo: 'browser',
		badge: 'Cuentas abiertas',
		titulo: '"Sácale la cuenta a fulanito" — sin gritar',
		acento: 'sin gritar',
		sub: 'Cada cliente con su ticket en espera — el cajero cobra todo junto al final.',
		bullets: ['Tickets en espera', 'Por cliente', 'Se retoman en un toque']
	},
	{
		nombre: 'tasa-bcv', shot: 'suite-tasas', shotTipo: 'browser',
		badge: 'Multi-moneda',
		titulo: 'La tasa del día, siempre al día',
		acento: 'al día',
		sub: 'Bs, $ y € con tasa oficial y preferencial — los precios se convierten solos.',
		bullets: ['Tasa BCV oficial', 'Tasa preferencial', 'Conversión automática']
	},
	{
		nombre: 'proveedores', shot: 'suite-cxp', shotTipo: 'browser',
		badge: 'Proveedores',
		titulo: 'Lo que le debes a cada proveedor',
		acento: 'cada proveedor',
		sub: 'Facturas de compra registradas y cuentas por pagar — adiós cuaderno.',
		bullets: ['Facturas del camión', 'CXP con vencimiento', 'Historial de pagos']
	},
	{
		nombre: 'dashboard', shot: 'suite-dashboard', shotTipo: 'browser',
		badge: 'Tu negocio',
		titulo: 'Todo tu negocio en números reales',
		acento: 'números reales',
		sub: 'Ventas del día, cobros por moneda, stock — el pulso en una pantalla.',
		bullets: ['KPIs en vivo', 'Por moneda', 'Desde cualquier equipo']
	},

	// ---------- contenido (sin captura — educan y venden el problema) ----------
	{
		nombre: 'errores-cuadre', estilo: 'lista',
		badge: 'Tu caja no cuadra',
		titulo: '5 errores que te descuadran la caja',
		acento: 'descuadran',
		items: [
			'Cobrar en dos monedas sin anotar la tasa|El cierre nunca coincide con lo real',
			'Anotar ventas en cuadernos|Los huecos aparecen a fin de mes',
			'No registrar los gastos del día|El efectivo "desaparece" sin explicación',
			'Un solo cuadre semanal|El error de hoy ya no se puede rastrear',
			'Fiados sin registro|El cliente olvida y tú también'
		],
		sub: 'Y el sexto: seguir haciéndolo a mano.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'checklist-pos', estilo: 'lista',
		badge: 'Checklist',
		titulo: 'Lo que tu punto de venta debería hacer solo',
		acento: 'solo',
		items: [
			'Convertir $, Bs y € a la tasa del día|Sin calculadora ni doble anotación',
			'Emitir el documento fiscal al cobrar|Número de control incluido',
			'Descontar inventario en cada venta|El stock real, no el que recuerdas',
			'Seguir vendiendo sin internet|La venta espera y se sincroniza sola'
		],
		sub: 'Si haces algo de esto a mano, hay software trabajando de más.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'tres-monedas', estilo: 'dato',
		badge: 'Multi-moneda real',
		titulo: 'En una misma venta',
		stat: '$ Bs €',
		statPie: 'Tres monedas, pagos mixtos e IGTF — calculado solo a la tasa del día.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'dueño-tiempo', estilo: 'dato',
		badge: 'Para el dueño',
		titulo: 'Lo que cuesta cerrar el día a mano',
		stat: '3h',
		statPie: 'promedio por día entre cuadres, planillas y reconteo — son 90 horas al mes que el sistema te devuelve.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'comandas-papel', estilo: 'lista',
		badge: 'Restaurantes',
		titulo: 'El ticket de papel se pierde, la comanda digital no',
		acento: 'digital',
		items: [
			'El pedido llega directo a cocina|Sin gritar ni correr con papeles',
			'Cada estación ve solo lo suyo|Cocina, barra y repostería ordenadas',
			'Se marca al preparar y al entregar|Sabes qué va retrasado en vivo'
		],
		sub: 'De la caja a la mesa sin que nada se extravíe.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'sin-internet', estilo: 'dato',
		badge: 'Modo offline',
		titulo: 'Se fue el internet. ¿Cierras la caja?',
		stat: '0',
		statPie: 'ventas perdidas con aleru — sigues cobrando y todo se sincroniza cuando vuelve la red.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'imprenta-duda', estilo: 'lista',
		badge: 'Fiscal · Venezuela',
		titulo: '¿Imprenta digital o máquina fiscal?',
		acento: 'máquina fiscal',
		items: [
			'Máquina fiscal|Hardware obligatorio, costoso y solo factura',
			'Imprenta digital autorizada|Emite documentos fiscales con tu software',
			'aleru + imprenta digital|Facturas legales sin equipo extra'
		],
		sub: 'La diferencia que pocos negocios conocen.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'factura-digital', estilo: 'lista',
		badge: 'Facturación electrónica',
		titulo: 'La factura digital ya llegó a Venezuela',
		acento: 'ya llegó',
		items: [
			'El SENIAT autorizó las imprentas digitales|TFHKA, CG Imprenta Digital y Unidigital ya operan',
			'Tu software emite el documento fiscal directo|Sin máquina fiscal ni equipo extra',
			'Número de control y libros incluidos|Todo lo que la ley exige, en un mismo sistema'
		],
		sub: 'Quien se adelanta hoy, no corre detrás del calendario.',
		cta: 'aleruapp.com/facturacion-fiscal'
	},
	{
		nombre: 'seniat-2026', estilo: 'dato',
		badge: 'Fiscal · Prepárate',
		titulo: 'La facturación electrónica deja de ser opcional',
		stat: '2026',
		statPie: 'el año en que el SENIAT aprieta el paso a la factura digital — tu negocio puede estar listo desde hoy, sin comprar equipos.',
		cta: 'aleruapp.com/facturacion-fiscal'
	},
	{
		nombre: 'emprende-legal', estilo: 'lista',
		badge: 'Emprendimientos',
		titulo: 'Emprender en Venezuela también es facturar legal',
		acento: 'facturar legal',
		items: [
			'Un delivery no es informal si emite documento|El RIF del negocio alcanza para operar legal',
			'Cobra en $, Bs o Zelle sin confusiones|La tasa del día y el IGTF se calculan solos',
			'Tu inventario real desde el día uno|Nada de "después lo organizo"'
		],
		sub: 'Lo que separa un emprendimiento de un negocio.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'bienvenida', estilo: 'lista',
		badge: 'Bienvenidos',
		titulo: 'Tu negocio entero, en un solo sistema',
		acento: 'un solo sistema',
		items: [
			'Punto de venta|Cobra en Bs, $ y € — hasta sin internet',
			'Inventario real|Stock y compras que descuentan solos',
			'Comandas digitales|Del pedido a la cocina sin papel',
			'Finanzas y cuadres|Cada bolívar y dólar cuadrado al cierre',
			'Facturación fiscal|Documentos SENIAT desde tu caja'
		],
		sub: 'Hola, somos aleru — hecho para negocios en Venezuela.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'navidad-orden', estilo: 'lista', navidad: true,
		badge: 'Diciembre',
		titulo: 'Tu mejor mes del año merece orden',
		acento: 'mejor mes',
		items: [
			'Más ventas = más errores a mano|Cada venta mal anotada es plata perdida',
			'Pagos mixtos en hora pico|Bs + $ + pago móvil en la misma venta',
			'La cola no espera|Cobra en segundos, no en calculadora',
			'El 31 quieres saber cuánto ganaste|No "más o menos" — el número exacto'
		],
		sub: 'Regala orden a tu negocio esta Navidad.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'navidad-saludo', estilo: 'dato', navidad: true,
		badge: 'Nochebuena 2026',
		titulo: 'Que tu negocio cierre el año con números claros',
		stat: '¡Feliz Navidad!',
		statPie: 'De parte de todo el equipo de aleru — gracias por acompañarnos desde el primer día.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'ano-nuevo-saludo', estilo: 'dato', anioNuevo: true,
		badge: 'Nochevieja · 31 dic',
		titulo: 'Que el próximo año tu negocio trabaje solo',
		stat: '2027',
		statPie: 'Números claros, caja cuadrada y tiempo para ti. De parte de todo el equipo de aleru — ¡Feliz Año Nuevo!',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'vuelta-trabajo', estilo: 'dato',
		badge: 'Enero 2027',
		titulo: 'El 5 todos vuelven a trabajar',
		stat: '5 ENE',
		statPie: 'Que te encuentren con la caja lista: diciembre registrado y el año nuevo arrancando cuadrado desde la primera venta.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'cuesta-enero', estilo: 'dato',
		badge: 'La cuesta de enero',
		titulo: 'Enero pega duro — que no te agarre sin números',
		stat: '0',
		statPie: 'excusas: sabes qué vendió diciembre, qué debes y qué te deben. La cuesta se sube con la caja clara.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'propositos-negocio', estilo: 'lista',
		badge: 'Propósitos 2027',
		titulo: 'Propósitos de año nuevo que sí se cumplen',
		acento: 'se cumplen',
		items: [
			'Cuadrar caja sin pelear|El cierre se hace solo cada noche',
			'Dejar el cuaderno de fiados|Saldos y abonos por cliente',
			'Vender en Bs, $ y €|Multi-moneda real a tasa del día',
			'Facturar legal|Documento fiscal al vender — SENIAT',
			'Saber qué vendí ayer|El dashboard lo dice en vivo'
		],
		sub: 'Tachar propósitos es gratis — cumplirlos también si tienes el sistema.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'inventario-enero', estilo: 'lista',
		badge: 'Conteo de enero',
		titulo: 'Enero empieza con el conteo general',
		acento: 'conteo general',
		items: [
			'Diciembre movió todo el stock|El año nuevo arranca contando',
			'Conteo por lotes y FEFO|Lo que vence primero sale primero',
			'Diferencias a la vista|Ajuste y avería registrados, no adivinados',
			'El stock real desde el día uno|Compras de enero con cabeza'
		],
		sub: 'El inventario que se cuenta en enero es el que rinde todo el año.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'cuaderno-fiados', estilo: 'lista',
		badge: 'El cuaderno',
		titulo: 'El cuaderno de fiados te cuesta plata',
		acento: 'plata',
		items: [
			'"Me anotas" sin nombre ni fecha|El fiado que nadie recuerda',
			'Abonos tachados a mano|Nunca sabes el saldo real',
			'Sin límite por cliente|El que más debe es el que más fía',
			'Y el día que se pierde el cuaderno…|Se fue tu cartera completa'
		],
		sub: 'aleru lo anota solo al vender — saldo, abonos y límite por cliente.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'senales-sistema', estilo: 'lista',
		badge: 'Checklist',
		titulo: '5 señales de que ya necesitas un sistema',
		acento: 'necesitas un sistema',
		items: [
			'Cierras el día y no cuadra|"Más o menos" no es un número',
			'Dos monedas, dos calculadoras|La tasa te come el margen',
			'El stock vive en tu memoria|No sabes qué se vendió hoy',
			'Fiados y deudas en papeles|Cuaderno que se pierde = plata perdida',
			'El empleado pregunta cada precio|Tu memoria no escala'
		],
		sub: 'Si marcaste dos, ya te cuesta más que el plan.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'providencia-93', estilo: 'lista',
		badge: 'Fiscal · SENIAT',
		titulo: 'Providencia SNAT/2026/00093 — qué cambia',
		acento: 'qué cambia',
		items: [
			'Facturas por imprenta digital autorizada|El SENIAT ya habilitó el esquema',
			'Tu software emite el documento fiscal|Con número de control, como la máquina',
			'Sin hardware fiscal obligatorio|Todo desde tu sistema de ventas'
		],
		sub: 'La migración que conviene adelantar.',
		cta: 'aleruapp.com/facturacion-fiscal'
	},
	{
		nombre: 'precios-mente', estilo: 'dato',
		badge: 'Haz la cuenta',
		titulo: 'Los precios "de mente" cuestan',
		stat: '$75',
		statPie: 'al mes en errores de cálculo — $0.50 de error en solo 5 ventas al día. Más del doble del plan Básico.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'comparativa-planes', estilo: 'lista',
		badge: 'Planes',
		titulo: 'Elige el plan de tu negocio',
		acento: 'tu negocio',
		items: [
			'Básico — $29/mes|1 caja · 1 estación · 3 usuarios · 300 productos',
			'Comercio — $55/mes|2 cajas · 3 estaciones · 6 usuarios · ilimitado + fiscal',
			'Negocio — $95/mes|3 cajas · 6 estaciones · 15 usuarios · todo incluido',
			'Pago anual|2 meses de regalo en cualquier plan'
		],
		sub: 'Precios vigentes siempre en la web.',
		cta: 'aleruapp.com/planes'
	},
	// ---------- pilar autoridad/dato (ene-2027) — stat gigante + resolución ----------
	{
		nombre: 'dato-fiado', estilo: 'dato',
		badge: 'El dato',
		titulo: 'El fiado que no se anota',
		stat: '0%',
		statPie: 'se cobra. De los fiados en cuaderno, buena parte muere ahí. aleru lleva saldo vivo por cliente, abonos y límite de crédito.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'dato-cuadre', estilo: 'dato',
		badge: 'El dato',
		titulo: 'Excels abiertos a las 8pm para cuadrar',
		stat: '0',
		statPie: 'con aleru: jornadas y turnos se concilian solos — hallazgos marcados por cajero, sin hojas ni calculadora.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'dato-igtf', estilo: 'dato',
		badge: 'El dato',
		titulo: 'El IGTF de cada cobro en divisas',
		stat: '3%',
		statPie: 'se calcula solo en aleru, a la tasa del día — ni suma a mano ni error en la factura.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'dato-vencidos', estilo: 'dato',
		badge: 'El dato',
		titulo: 'Días de aviso antes de que venza un lote',
		stat: '5',
		statPie: 'aleru te alerta con tiempo y el FEFO saca el lote más viejo primero en cada venta — cero merma por olvido.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'dato-margen', estilo: 'dato',
		badge: 'El dato',
		titulo: 'Ventas a precio adivinado',
		stat: '0',
		statPie: 'en aleru cada precio sale de costo + margen, y cada venta muestra la ganancia real — no la que parece.',
		cta: 'aleruapp.com'
	},
	{
		nombre: 'dato-precio', estilo: 'dato',
		badge: 'El dato',
		titulo: 'Precios que el sistema cobra por ti',
		stat: '2',
		statPie: 'listas en un mismo producto — detall y mayoreo con conversión a la tasa del día. El cajero cobra, no calcula.',
		cta: 'aleruapp.com'
	}
];

// escena propia por pieza — convención: social/escenas/<nombre>.jpg
// (se generan con escenas.mjs; si no existe, el flyer sale sin foto)
const fondoDe = (nombre) => {
	const p = `social/escenas/${nombre}.jpg`;
	return existsSync(p) ? p : null;
};

// un solo formato — 1080×1350 (4:5) sirve IG, FB y LinkedIn
const FMT = { w: 1080, h: 1350 };

const ES_MAIN = process.argv[1] && process.argv[1].endsWith('flyers.mjs');
const argv = process.argv.slice(2);
const flag = (n) => argv.indexOf(n);
const solo = flag('--solo') >= 0 ? argv[flag('--solo') + 1].split(',') : null;
const sinShots = argv.includes('--sin-shots');
const browser = ES_MAIN ? await chromium.launch({ channel: 'chrome', headless: true }) : null;
const docs = new Map();
const { srv, url: base } = await iniciarMedia(docs);

// 1) shots limpios
const shotsNecesarios = [...new Set(FLYERS.filter((f) => (!solo || solo.includes(f.nombre)) && f.shot).map((f) => f.shot))];
for (const nombre of ES_MAIN ? shotsNecesarios : []) {
	const png = `${SHOTS}/${nombre}.png`;
	if (sinShots && existsSync(png)) { console.log(`shot ${nombre} … (reusando)`); continue; }
	const s = SHOT_DEFS[nombre];
	process.stdout.write(`shot ${nombre} … `);
	try {
		resetState();
		const ctx = await browser.newContext({ viewport: s.viewport, deviceScaleFactor: 1.5 });
		if (!s.sinInterceptar) await interceptar(ctx);
		const p = await ctx.newPage();
		p.on('pageerror', (e) => console.log(`\n  [pageerror] ${String(e).slice(0, 150)}`));
		if (s.usuario) await p.addInitScript(authInit(s.usuario, s.extra ?? ''));
		await s.pasos(p);
		await p.screenshot({ path: png });
		await ctx.close();
		console.log('ok');
	} catch (e) {
		console.log(`ERROR: ${e.message.split('\n').slice(0, 4).join(' | ')}`);
	}
}

// 2) flyers — un PNG 1080×1350 por pieza (sirve IG, FB y LinkedIn)
for (const f of ES_MAIN ? FLYERS : []) {
	if (solo && !solo.includes(f.nombre)) continue;
	const conShot = (f.estilo ?? 'mockup') === 'mockup';
	const shotPath = `social/fuentes/shots/${f.shot}.png`;
	if (conShot && !existsSync(shotPath)) { console.log(`${f.nombre} … SALTADO (falta shot ${f.shot})`); continue; }
	const nombre = `flyer-${f.nombre}.jpg`;
	process.stdout.write(`${nombre} … `);
	try {
		docs.set(`/p/${f.nombre}`, flyerHTML({ ...f, shot: conShot ? shotPath : null, fondo: fondoDe(f.nombre), w: FMT.w, h: FMT.h }));
		const ctx = await browser.newContext({ viewport: { width: FMT.w, height: FMT.h } });
		const p = await ctx.newPage();
		await p.goto(`${base}/p/${f.nombre}`, { waitUntil: 'networkidle' });
		await p.evaluate(() => document.fonts.ready);
		await paso(p, 350);
		await p.screenshot({ path: `${OUT}/ig-fb/flyers/${nombre}`, type: 'jpeg', quality: 92 });
		await ctx.close();
		console.log('ok');
	} catch (e) {
		console.log(`ERROR: ${e.message.split('\n').slice(0, 4).join(' | ')}`);
	}
}

if (ES_MAIN) {
	await browser.close();
	srv.close();
}
