// documentos.mjs — genera las piezas IG/FB en estilo "documento oscuro":
//   social/ig-fb/flyers/flyer-<slug>.jpg     1080×1350 · estático
//   social/ig-fb/historias/story-<slug>.mp4  1080×1920 · ~6s animada · solo música
//   social/ig-fb/reels/<slug>.mp4            1080×1920 · animación sincronizada
//                                            con la narración edge-tts + música
//
// Uso (desde marketing/):
//   node scripts/documentos.mjs --solo multimoneda   → las 3 piezas de ese slug
//   node scripts/documentos.mjs --solo fiscal --solo-flyer
//   node scripts/documentos.mjs                      → toda la tabla PIEZAS
//   --solo-flyer / --solo-historia / --solo-reel     → solo ese formato
//   --forzar                                         → regenera aunque exista
//
// La tabla PIEZAS define serie/folio/título/filas|items|stat/fondo, más
// `guion` + `anclas` (palabra del guion → elemento del documento) para el
// reel sincronizado. Historias llevan música sin voz; reels voz+música.
import { chromium } from 'playwright-core';
import { mkdirSync, readdirSync, renameSync, unlinkSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { iniciarMedia, documentoHTML, paso, FFMPEG, duracion } from './lib-social.mjs';

const TEMP = './social/temp';
const OUT_FLYER = './social/ig-fb/flyers';
const OUT_HIST = './social/ig-fb/historias';
const OUT_REEL = './social/ig-fb/reels';
for (const d of [TEMP, OUT_FLYER, OUT_HIST, OUT_REEL]) mkdirSync(d, { recursive: true });

const VOZ = 'es-VE-SebastianNeural';
const RATE = '-8%';
const MUSICA = 'social/audio/close-up-tech.mp3';
const CIERRE = 'aleru, tu negocio en orden.';
const DUR_HISTORIA = 6;

// ---------------------------------------------------------------------------
// Tabla de piezas — cada entrada define el documento + el guion/anclas del reel
// filas: 'Concepto|valor' (`**` al inicio = fila total esmeralda)
// items: 'Título|detalle' (expediente numerado 01/02/03)
// anclas: palabra del guion → elemento que entra (f0..fN filas, x0..xN items,
//         pie = píldora aleruapp.com, stat = dato gigante)
// ---------------------------------------------------------------------------
const PIEZAS = [
	{
		slug: 'multimoneda',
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
		guion: 'En tu negocio cobras en dólares, bolívares y hasta euros — a veces en la misma venta. aleru documenta cada pago en su moneda, a la tasa del día, con el I G T F calculado solo. Un solo cierre de caja. Cero cuentas a mano.',
		anclas: { f0: 'dólares', f1: 'bolívares', f2: 'euros', f3: 'I G T F', f4: 'cierre', pie: 'cuentas' }
	},
	{
		slug: 'fiscal',
		serie: 'Fiscal · SENIAT', num: 'N° 02',
		titulo: 'Factura fiscal legal desde tu propio punto de venta',
		acento: 'legal',
		sub: 'Número de control, imprenta digital autorizada y libros de ventas — sin software extra.',
		items: [
			'Número de control automático|Cada documento sale correlativo y válido ante el SENIAT',
			'Libros de ventas incluidos|El libro fiscal se genera solo, listo para declarar',
			'Sin costo adicional|La facturación fiscal viene en todos los planes'
		],
		fondo: 'social/escenas/factura-fiscal.jpg',
		guion: 'Tu punto de venta también emite factura fiscal legal. Número de control automático, imprenta digital autorizada por el SENIAT, y libros de ventas incluidos. Sin software extra. Sin costo adicional.',
		anclas: { x0: 'control', x1: 'libros', x2: 'extra', pie: 'adicional' }
	},
	{
		slug: 'fiados',
		serie: 'Cuentas por cobrar', num: 'N° 03',
		titulo: 'El cuaderno de fiados nunca cuadra',
		acento: 'nunca cuadra',
		sub: 'Fiado anotado a mano se cobra a medias — o no se cobra. aleru lo lleva por cliente, con saldo al día.',
		filas: [
			'Cliente: Rosa M.|Debe $ 12.40',
			'Cliente: El Negro|Debe Bs 1.860,00',
			'Cliente: Bodega Lily|Debe $ 45.00',
			'**Fiado total pendiente|$ 57.40 · Bs 1.860,00'
		],
		fondo: 'social/escenas/cuaderno-fiados.jpg',
		guion: 'El cuaderno de fiados nunca cuadra. Con aleru cada fiado queda por cliente, con su saldo al día y su historial. Cobras completo, en dólares o en bolívares, y el cuaderno se jubila.',
		anclas: { f0: 'cuaderno', f1: 'cliente', f2: 'saldo', f3: 'historial', pie: 'jubila' }
	},
	{
		slug: 'cuadre-caja',
		serie: 'Cuadre de caja', num: 'N° 04',
		titulo: 'El cuadre de las 8pm en un minuto',
		acento: 'un minuto',
		sub: 'Caja por moneda, diferencias visibles al instante — sin calculadora, sin Excel, sin quedarse hasta tarde.',
		filas: [
			'Ventas en divisas|$ 412.00',
			'Ventas en bolívares|Bs 124.350,00',
			'Gastos del día|− Bs 18.200,00',
			'**Cierre del día|$ 412.00 · Bs 106.150,00'
		],
		fondo: 'social/escenas/cuadre-caja.jpg',
		guion: 'Son las ocho de la noche y en vez de cerrar la caja con calculadora, aleru ya la cuadró. Cada moneda en su columna, las diferencias a la vista. Un minuto y te vas a tu casa.',
		anclas: { f0: 'ocho', f1: 'moneda', f2: 'diferencias', f3: 'minuto', pie: 'casa' }
	},
	{
		slug: 'dato-igtf',
		serie: 'Dato fiscal', num: 'N° 05',
		titulo: 'El IGTF se calcula solo — o lo pagas dos veces',
		acento: 'se calcula solo',
		sub: '3% sobre cada pago en divisas. Cobrarlo mal es perder margen o pelear con el cliente.',
		stat: '3%',
		statPie: 'IGTF por pago en divisas — aleru lo discrimina en el ticket, en la tasa del día y en el libro de ventas.',
		fondo: 'social/escenas/dato-igtf.jpg',
		guion: 'Cada pago en divisas lleva su tres por ciento de I G T F. Si lo calculas a mano, o pierdes margen o peleas con el cliente. aleru lo discrimina solo, en el ticket y en el libro fiscal.',
		anclas: { stat: 'por ciento', pie: 'fiscal' }
	},
	{
		slug: 'sin-internet',
		serie: 'Modo offline', num: 'N° 06',
		titulo: 'Sin internet también se vende',
		acento: 'también se vende',
		sub: 'Cuando se va la conexión, aleru guarda todo local y sincroniza cuando vuelve. Cero ventas perdidas.',
		items: [
			'Venta normal sin conexión|El TPV sigue facturando y descontando inventario',
			'Cola de sincronización|Cada movimiento se encola y sube cuando vuelve la señal',
			'Cero pérdida|Ni un ticket, ni un cobro, ni un fiado se pierde'
		],
		fondo: 'social/escenas/sin-internet.jpg',
		guion: 'Se fue el internet justo en la hora pico. Con aleru sigues vendiendo igual — el punto de venta guarda todo local y cuando vuelve la señal sincroniza solo. Ni un ticket se pierde.',
		anclas: { x0: 'vendiendo', x1: 'sincroniza', x2: 'pierde', pie: 'señal' }
	},
	{
		slug: 'comanda-cocina',
		serie: 'Restaurantes', num: 'N° 07',
		titulo: 'Las comandas de papel se pierden',
		acento: 'se pierden',
		sub: 'Del pedido a la cocina sin gritos ni papelitos — la comanda cae en pantalla al instante.',
		filas: [
			'Mesa 4 · 18:32|2 parrillas, 1 pasta',
			'Mesa 7 · 18:35|3 hamburguesas, sin cebolla',
			'Barra · 18:36|1 club house, 2 jugos',
			'**En cocina ahora|6 platos en preparación'
		],
		fondo: 'social/escenas/comandas-papel.jpg',
		guion: 'Las comandas de papel se pierden, se mojan y nadie las entiende. Con aleru el pedido cae directo en la pantalla de cocina, con su hora y sus notas. Sin gritos, sin papelitos.',
		anclas: { f0: 'papel', f1: 'pantalla', f2: 'hora', f3: 'notas', pie: 'papelitos' }
	},
	{
		slug: 'tasa-bcv',
		serie: 'Multi-moneda', num: 'N° 08',
		titulo: 'La tasa del día ya no se calcula a mano',
		acento: 'no se calcula a mano',
		sub: 'BCV automático, margen protegido: el precio en bolívares se actualiza solo con la tasa del día.',
		filas: [
			'Precio lista|$ 5.00',
			'Tasa BCV hoy|301,80',
			'Precio en bolívares|Bs 1.509,00',
			'**Tu margen|intacto, cualquier día'
		],
		fondo: 'social/escenas/tasa-bcv.jpg',
		guion: 'Cada mañana la misma cuenta: precio por la tasa del día. aleru toma la tasa B C V sola y actualiza tus precios en bolívares. Tu margen queda intacto, todos los días.',
		anclas: { f0: 'cuenta', f1: 'tasa', f2: 'bolívares', f3: 'margen', pie: 'días' }
	},
	{
		slug: 'seniat-2026',
		serie: 'Fiscal · SENIAT', num: 'N° 09',
		titulo: 'Lo que cambia con el SENIAT desde enero',
		acento: 'desde enero',
		sub: 'Factura con número de control, imprenta digital autorizada y libro de ventas — todo ya viene en aleru.',
		items: [
			'Factura fiscal obligatoria|Cada venta emite documento con número de control válido',
			'Imprenta digital autorizada|aleru está habilitado — no necesitas proveedor extra',
			'Libro de ventas automático|Se genera solo, listo para la declaración mensual'
		],
		fondo: 'social/escenas/seniat-2026.jpg'
	},
	{
		slug: 'factura-digital',
		serie: 'Fiscal · SENIAT', num: 'N° 10',
		titulo: 'La factura ya no sale de una máquina fiscal',
		acento: 'ya no',
		sub: 'Imprenta digital autorizada por el SENIAT: tu TPV emite el documento legal directo, sin hardware extra.',
		filas: [
			'Factura con control N°|válida ante el SENIAT',
			'Ticket de cortesía|para el cliente, al instante',
			'Libro de ventas|generado solo cada mes',
			'**Hardware extra|$ 0'
		],
		fondo: 'social/escenas/factura-digital.jpg'
	},
	{
		slug: 'emprende-legal',
		serie: 'Emprender en Venezuela', num: 'N° 11',
		titulo: 'Legalizar el negocio no tiene que frenarlo',
		acento: 'no tiene que frenarlo',
		sub: 'RIF, registro y facturación fiscal — el orden fiscal arranca con el sistema correcto desde el día uno.',
		items: [
			'RIF del negocio en cada documento|Tus facturas salen con tus datos fiscales reales',
			'Imprenta digital sin trámites extra|Ya autorizada — vendes legal desde el primer ticket',
			'Libros y declaraciones listas|El SENIAT deja de ser el monstruo de fin de mes'
		],
		fondo: 'social/escenas/emprende-legal.jpg'
	},
	{
		slug: 'checklist-pos',
		serie: 'Guía del comerciante', num: 'N° 12',
		titulo: 'Lo que un punto de venta debe resolver en 2027',
		acento: 'debe resolver',
		sub: 'La lista corta antes de elegir sistema — si falta una, el problema lo cargas tú.',
		items: [
			'Multi-moneda real|Bs, $ y € en la misma venta, a la tasa del día',
			'Funciona sin internet|Vender no puede depender de la señal',
			'Factura fiscal incluida|Sin máquinas ni software adicional',
			'Cuadre de caja solo|Cerrar el día en un minuto, no en una hora'
		],
		fondo: 'social/escenas/checklist-pos.jpg'
	},
	{
		slug: 'dueño-tiempo',
		serie: 'Dato del oficio', num: 'N° 13',
		titulo: 'El dueño que cierra caja a mano regala una hora diaria',
		acento: 'una hora diaria',
		sub: 'Entre cuaderno, calculadora y cuadre, el cierre se come la tarde. aleru lo devuelve en minutos.',
		stat: '1h',
		statPie: 'al día perdida cuadrando a mano — son 30 horas al mes que aleru devuelve.',
		fondo: 'social/escenas/dueño-tiempo.jpg'
	},
	{
		slug: 'vuelta-trabajo',
		serie: 'Vuelta al trabajo', num: 'N° 14',
		titulo: 'El negocio no arranca el año con cuadernos',
		acento: 'no arranca con cuadernos',
		sub: 'Enero es para vender, no para ponerse al día con el papel. El sistema ordena desde el día uno.',
		fondo: 'social/escenas/vuelta-trabajo.jpg'
	},
	{
		slug: 'propositos-negocio',
		serie: 'Propósitos 2027', num: 'N° 15',
		titulo: 'Este año el cuaderno no entra en los propósitos',
		acento: 'el cuaderno no entra',
		sub: 'Tres propósitos de negocio que sí se cumplen cuando el sistema los hace solos.',
		items: [
			'Saber cuánto vendí hoy|Sin contar billetes — el cuadre ya está',
			'Cobrar todos los fiados|Saldo por cliente, al día, sin papel',
			'Cerrar a las 8 y salir|La caja se cuadra sola en un minuto'
		],
		fondo: 'social/escenas/propositos-negocio.jpg',
		guion: 'Tres propósitos que este año sí se cumplen: saber cuánto vendiste sin contar billetes, cobrar cada fiado con su saldo al día, y cerrar a las ocho sin quedarte cuadrando.',
		anclas: { x0: 'vendiste', x1: 'fiado', x2: 'ocho', pie: 'cuadrando' }
	},
	{
		slug: 'cuesta-enero',
		serie: 'Cuesta enero', num: 'N° 16',
		titulo: 'Enero cuesta — el sistema no tiene que costar más',
		acento: 'enero cuesta',
		sub: 'Sin licencias eternas ni sorpresas: un plan claro al mes, con todo el sistema incluido.',
		filas: [
			'Sistema completo|TPV + inventario + fiscal + fiados',
			'Sin hardware especial|corre en lo que ya tienes',
			'Soporte real|del equipo que lo construyó',
			'**Costo sorpresa|$ 0'
		],
		fondo: 'social/escenas/cuesta-enero.jpg'
	},
	{
		slug: 'inventario-enero',
		serie: 'Inventario', num: 'N° 17',
		titulo: 'El inventario de enero se hace vendiendo',
		acento: 'se hace vendiendo',
		sub: 'Cada venta descuenta stock sola — el conteo de fin de año deja de cerrar la tienda un día.',
		filas: [
			'Stock al día|baja solo con cada venta',
			'Alertas de mínimo|te avisa antes de quedarte sin',
			'Conteo sin cerrar|se verifica por partes, vendiendo',
			'**Día perdido por conteo|0'
		],
		fondo: 'social/escenas/inventario-enero.jpg',
		guion: 'El inventario de enero ya no cierra la tienda. Cada venta descuenta el stock sola, las alertas avisan antes del quiebre y el conteo se hace por partes, vendiendo. Así arranca el año.',
		anclas: { f0: 'venta', f1: 'alertas', f2: 'conteo', f3: 'vendiendo', pie: 'año' }
	},
	{
		slug: 'hub-bolsillo',
		serie: 'Hub del negocio', num: 'N° 18',
		titulo: 'Tu negocio entero cabe en el bolsillo',
		acento: 'en el bolsillo',
		sub: 'Ventas del día, fiados pendientes y caja — desde el teléfono, estés donde estés.',
		fondo: 'social/escenas/hub-bolsillo.jpg'
	},
	{
		slug: 'precio-abierto',
		serie: 'Multi-moneda', num: 'N° 19',
		titulo: 'El precio abierto no es improvisación',
		acento: 'no es improvisación',
		sub: 'Montos que cambian por cliente o por día — se cobran igual de claro y quedan documentados.',
		filas: [
			'Venta a precio libre|se cobra sin fricción',
			'Siempre documentada|cada monto queda en el ticket',
			'En cualquier moneda|Bs, $ o €, a la tasa del día',
			'**En el cuadre|todo cuadra'
		],
		fondo: 'social/escenas/precio-abierto.jpg',
		guion: 'El precio abierto no es improvisación: cobras el monto del momento, queda en el ticket, en cualquier moneda — y en el cuadre todo cuadra.',
		anclas: { f0: 'precio', f1: 'ticket', f2: 'moneda', f3: 'cuadre', pie: 'cuadra' }
	},
	{
		slug: 'dashboard',
		serie: 'El negocio en datos', num: 'N° 20',
		titulo: 'Tu negocio en un vistazo, no en un cuaderno',
		acento: 'en un vistazo',
		sub: 'Ventas, fiados, caja e inventario — el tablero responde antes de que preguntes.',
		filas: [
			'Ventas del día|al instante',
			'Fiados pendientes|por cliente',
			'**Todo el negocio|en un vistazo'
		],
		fondo: 'social/escenas/dashboard.jpg',
		guion: 'Tu negocio en un vistazo: las ventas del día al instante, los fiados pendientes por cliente, la caja y el stock. Todo desde el teléfono, estés donde estés.',
		anclas: { f0: 'ventas', f1: 'fiados', f2: 'teléfono', pie: 'estés' }
	},
	{
		slug: 'proveedores',
		serie: 'Compras', num: 'N° 21',
		titulo: 'Comprar a ciegas sale más caro',
		acento: 'sale más caro',
		sub: 'Qué se vende, qué se acumula y qué falta — compras con datos, no con memoria.',
		items: [
			'Lo que más se vende|el reporte lo dice, no la memoria',
			'Lo que se quedó quieto|deja de comprar lo que no rota',
			'Lo que ya falta|alertas de mínimo antes del quiebre'
		],
		fondo: 'social/escenas/proveedores.jpg',
		guion: 'Comprar a ciegas sale caro. aleru te dice qué se vende más, qué mercancía se quedó quieta y qué ya hace falta — compras con datos, no con memoria.',
		anclas: { x0: 'vende', x1: 'quieta', x2: 'falta', pie: 'memoria' }
	},
	{
		slug: 'venta-offline',
		serie: 'Modo offline', num: 'N° 22',
		titulo: 'Se fue la luz y la venta no se detuvo',
		acento: 'no se detuvo',
		sub: 'aleru vende sin internet y sincroniza cuando vuelve — la hora pico no perdona y el sistema tampoco.',
		filas: [
			'Venta sin señal|se guarda en el equipo',
			'Vuelve el internet|sincroniza sola',
			'**Tickets perdidos|0'
		],
		fondo: 'social/escenas/venta-offline.jpg',
		guion: 'Se fue el internet a mitad de la tarde. Con aleru la venta siguió igual — cada ticket se guardó en el equipo y cuando volvió la señal todo se sincronizó solo. Cero ventas perdidas.',
		anclas: { f0: 'tarde', f1: 'ticket', f2: 'sincronizó', pie: 'perdidas' }
	},
	{
		slug: 'precios-mente',
		serie: 'Precios', num: 'N° 23',
		titulo: 'Calcular precios de memoria sale caro',
		acento: 'sale caro',
		sub: 'Entre la tasa, el costo y el margen, la cuenta mental siempre pierde. El precio sale del sistema.',
		filas: [
			'Costo real|con la tasa del día',
			'Margen definido|tú pones la regla una vez',
			'Precio en Bs y $|actualizado solo',
			'**Ganancia por venta|protegida'
		],
		fondo: 'social/escenas/precios-mente.jpg'
	},
	{
		slug: 'dato-fiado',
		serie: 'El dato', num: 'N° 24',
		titulo: 'Del fiado anotado a mano se cobra a medias',
		acento: 'a medias',
		sub: 'Sin saldo claro por cliente, el fiado se convierte en regalo. Con registro, se cobra completo.',
		stat: '40%',
		statPie: 'de los fiados a cuaderno nunca se cobra completo — con saldo al día por cliente, sí.',
		fondo: 'social/escenas/dato-fiado.jpg'
	},
	{
		slug: 'dato-cuadre',
		serie: 'El dato', num: 'N° 25',
		titulo: 'A las 8pm el cuaderno sigue contando',
		acento: 'sigue contando',
		sub: 'El cierre de caja manual es la última hora del día — con aleru es el primer minuto de la salida.',
		stat: '8pm',
		statPie: 'la hora en que el comercio venezolano cuadra — con aleru ya está cuadrado.',
		fondo: 'social/escenas/dato-cuadre.jpg'
	},
	{
		slug: 'dato-vencidos',
		serie: 'El dato', num: 'N° 26',
		titulo: 'Lo vencido que no ves es plata botada',
		acento: 'plata botada',
		sub: 'Vencimientos sin control = pérdida silenciosa. El inventario avisa antes, no después.',
		stat: '5–10%',
		statPie: 'del inventario se pierde por vencimiento sin alertas — con aviso a tiempo, se vende.',
		fondo: 'social/escenas/dato-vencidos.jpg'
	},
	{
		slug: 'dato-margen',
		serie: 'El dato', num: 'N° 27',
		titulo: 'El margen no se siente — se calcula',
		acento: 'se calcula',
		sub: 'Con la tasa moviéndose, el margen a ojo se evapora. aleru lo muestra por producto, cada día.',
		stat: '23%',
		statPie: 'margen típico del comercio VE — aleru lo protege actualizando precios con la tasa BCV.',
		fondo: 'social/escenas/dato-margen.jpg'
	},
	{
		slug: 'dato-precio',
		serie: 'El dato', num: 'N° 28',
		titulo: 'El precio que no se actualiza regala margen',
		acento: 'regala margen',
		sub: 'Cada día con precio viejo a tasa nueva es plata que sale de la caja. Se actualiza solo.',
		stat: '301,80',
		statPie: 'Bs por dólar hoy — si tu precio en Bs no se movió, la diferencia la pagas tú.',
		fondo: 'social/escenas/dato-precio.jpg'
	},
	{
		slug: 'ano-nuevo-saludo',
		serie: 'Año Nuevo', num: 'N° 29',
		titulo: 'Que el 2027 te encuentre vendiendo',
		acento: 'vendiendo',
		sub: 'Feliz Año Nuevo — este año la caja cuadra sola, el inventario se actualiza solo y la factura sale sola.',
		fondo: 'social/escenas/ano-nuevo-saludo.jpg',
		guion: 'Feliz año nuevo. Que el dos mil veintisiete te encuentre vendiendo: con la caja cuadrada, el inventario al día y la factura lista. aleru, tu negocio en orden.',
		anclas: { pie: 'orden' }
	},
	{
		slug: 'venta-rapida',
		serie: 'Velocidad de venta', num: 'N° 30',
		titulo: 'De catálogo a factura en veinte segundos',
		acento: 'veinte segundos',
		sub: 'Buscar, cobrar en dos monedas, emitir — sin pantallas extra ni cuentas aparte.',
		filas: [
			'Buscar producto|2 s',
			'Cobro mixto|Bs + $ en la misma venta',
			'Factura emitida|al instante',
			'**Venta completa|~20 s'
		],
		fondo: 'social/escenas/venta-rapida.jpg',
		guion: '¿Cuánto tarda una venta en tu negocio? En aleru: buscar el producto, cobrar en dos monedas y emitir la factura — veinte segundos de catálogo a ticket.',
		anclas: { f0: 'producto', f1: 'monedas', f2: 'factura', f3: 'veinte', pie: 'ticket' }
	},
	{
		slug: 'prueba-gratis',
		serie: 'Empieza hoy', num: 'N° 31',
		titulo: 'Siete días para probarlo con tu negocio',
		acento: 'siete días',
		sub: 'Sin tarjeta, sin contrato — montas el catálogo en la mañana y vendes en la tarde.',
		fondo: 'social/escenas/bienvenida.jpg',
		guion: 'Pruébalo siete días gratis. Sin tarjeta y sin contrato: montas tu catálogo en la mañana y en la tarde ya estás vendiendo con factura.',
		anclas: { pie: 'vendiendo' }
	},
	{
		slug: 'cuentas-abiertas',
		serie: 'Cuentas abiertas', num: 'N° 32',
		titulo: 'Cada cliente con su ticket en espera',
		acento: 'su ticket en espera',
		sub: 'Lo que piden en cada pasada se suma solo a su cuenta — el cajero cobra todo junto al final.',
		filas: [
			'Mesa 3 — Rosa|café + cachito',
			'Barra — Pedro|2 empanadas',
			'Mostrador — El Negro|refresco + harina',
			'**Cuenta abierta|se suma y se cobra junta'
		],
		fondo: 'social/escenas/cuentas-abiertas.jpg',
		guion: 'Cada cliente con su ticket abierto: lo que pide en cada pasada se suma solo a su cuenta, y al final el cajero cobra todo junto. Sin papeles, sin olvidos.',
		anclas: { f0: 'cliente', f1: 'pide', f2: 'suma', f3: 'cobra', pie: 'olvidos' }
	},
	{
		slug: 'factura-fiscal',
		serie: 'Fiscal · SENIAT', num: 'N° 33',
		titulo: 'Factura fiscal sin máquina fiscal',
		acento: 'sin máquina fiscal',
		sub: 'Imprenta digital autorizada por el SENIAT — número de control y libros de ventas incluidos.',
		filas: [
			'Número de control|correlativo automático',
			'Imprenta digital|autorizada por el SENIAT',
			'**Software extra|no hace falta'
		],
		fondo: 'social/escenas/factura-fiscal.jpg',
		guion: 'Facturar legal ya no necesita máquina fiscal: aleru emite documentos con número de control a través de una imprenta digital autorizada por el SENIAT. Los libros de ventas salen solos.',
		anclas: { f0: 'control', f1: 'imprenta', f2: 'SENIAT', pie: 'solos' }
	},
	{
		slug: 'saldo',
		serie: 'Planes', num: 'N° 34',
		titulo: 'Tu sistema se paga por días',
		acento: 'por días',
		sub: 'Recarga saldo y el plan se descuenta día a día — pago móvil o débito, sin compromiso.',
		filas: [
			'Recarga|desde pago móvil',
			'Descuento|solo por día de uso',
			'Sin contrato|paras cuando quieras',
			'**Primeros 7 días|gratis'
		],
		fondo: 'social/escenas/comparativa-planes.jpg',
		guion: 'Tu sistema de gestión por días: recargas saldo con pago móvil o débito y el plan se descuenta día a día. Sin contrato, sin sorpresas — y los primeros siete días son gratis.',
		anclas: { f0: 'saldo', f1: 'descuenta', f2: 'contrato', f3: 'gratis', pie: 'sorpresas' }
	},
	{
		slug: 'link-cobro',
		serie: 'Link de cobro', num: 'N° 35',
		titulo: 'El link de cobro cierra la venta por WhatsApp',
		acento: 'por WhatsApp',
		sub: 'Mandas el monto, el cliente paga y reporta — tú solo confirmas.',
		filas: [
			'Cliente pide por WhatsApp|le mandas el link',
			'Paga y reporta|monto cerrado',
			'Tú confirmas|pago registrado solo',
			'**Para delivery y encargos|sin fricción'
		],
		fondo: 'social/escenas/link-cobro.jpg',
		guion: '¿Vendes por WhatsApp? No pierdas el pago en el chat: le mandas el link de cobro con el monto cerrado, el cliente paga y reporta, y tú solo confirmas. Ideal para delivery y encargos.',
		anclas: { f0: 'WhatsApp', f1: 'link', f2: 'reporta', f3: 'confirmas', pie: 'encargos' }
	}
];


// ---------------------------------------------------------------------------
// sync palabra→tiempo (SRT por frases de edge-tts, interpolado por palabra)
// ---------------------------------------------------------------------------
const srtATiempo = (s) => {
	const [h, m, sec] = s.split(':');
	const [ss, ms] = sec.split(',');
	return +h * 3600 + +m * 60 + +ss + +ms / 1000;
};
const parseSrt = (f) => readFileSync(f, 'utf8').trim().split(/\n\s*\n/).map((b) => {
	const l = b.split('\n');
	const [a, z] = l[1].split(' --> ');
	return { ini: srtATiempo(a), fin: srtATiempo(z), texto: l.slice(2).join(' ') };
});
const tiempoPalabra = (cues, palabra) => {
	for (const c of cues) {
		const idx = c.texto.indexOf(palabra);
		if (idx < 0) continue;
		const antes = c.texto.slice(0, idx).trim().split(/\s+/).filter(Boolean).length;
		const total = c.texto.trim().split(/\s+/).filter(Boolean).length;
		return c.ini + (antes / Math.max(total, 1)) * (c.fin - c.ini);
	}
	return null;
};

// ---------------------------------------------------------------------------
// flags
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;
const flag = (f) => args.includes(f);
const soloFlyer = flag('--solo-flyer'), soloHist = flag('--solo-historia'), soloReel = flag('--solo-reel');
const forzar = flag('--forzar');
const alguno = soloFlyer || soloHist || soloReel;
const quiero = (p) => (!solo || p.slug === solo);
const hacerFlyer = (pz) => (!alguno || soloFlyer) && (forzar || !existsSync(`${OUT_FLYER}/flyer-${pz.slug}.jpg`));
const hacerHist = (pz) => (!alguno || soloHist) && (forzar || !existsSync(`${OUT_HIST}/story-${pz.slug}.mp4`));
const hacerReel = (pz) => pz.guion && (!alguno || soloReel) && (forzar || !existsSync(`${OUT_REEL}/${pz.slug}.mp4`));

const piezas = PIEZAS.filter(quiero);
if (!piezas.length) { console.log('Sin piezas para ese filtro. Slugs:', PIEZAS.map((p) => p.slug).join(', ')); process.exit(1); }

// ---------------------------------------------------------------------------
// 1) TTS + SRT por pieza con reel — la voz define duración y sync
// ---------------------------------------------------------------------------
for (const pz of piezas) {
	if (!hacerReel(pz)) continue;
	const vozMp3 = `${TEMP}/.doc-${pz.slug}-voz.mp3`;
	const vozSrt = `${TEMP}/.doc-${pz.slug}-voz.srt`;
	const cierreMp3 = `${TEMP}/.doc-${pz.slug}-cierre.mp3`;
	execFileSync('edge-tts', ['--voice', VOZ, '--rate', RATE, '--text', pz.guion,
		'--write-media', vozMp3, '--write-subtitles', vozSrt], { stdio: 'pipe' });
	execFileSync('edge-tts', ['--voice', VOZ, '--rate', RATE, '--text', CIERRE, '--write-media', cierreMp3], { stdio: 'pipe' });
	const iniVoz = 1.0, dVoz = duracion(vozMp3), dCierre = duracion(cierreMp3);
	pz.vozMp3 = vozMp3; pz.cierreMp3 = cierreMp3;
	pz.iniVoz = iniVoz;
	pz.iniCierre = iniVoz + dVoz + 0.7;
	pz.durReel = Math.ceil((pz.iniCierre + dCierre + 1.6) * 2) / 2;
	const cues = parseSrt(vozSrt);
	pz.sync = { mast: 0.05, kicker: 0.25, titulo: 0.45, sub: 0.7, caja: iniVoz + 0.4, zoom: pz.durReel };
	for (const [el, palabra] of Object.entries(pz.anclas ?? {})) {
		const t = tiempoPalabra(cues, palabra);
		if (t != null) pz.sync[el] = +(iniVoz + t - 0.25).toFixed(2);
	}
	console.log(`${pz.slug}: voz ${dVoz.toFixed(1)}s → reel ${pz.durReel}s · sync`, JSON.stringify(pz.sync));
}

// ---------------------------------------------------------------------------
// 2) render — flyers por screenshot, historias y reels por recordVideo
// ---------------------------------------------------------------------------
const docs = new Map();
const { srv, url: base } = await iniciarMedia(docs);
const browser = await chromium.launch({ channel: 'chrome', headless: true });

const graba = async (nombre, alto, dur) => {
	const ctx = await browser.newContext({
		viewport: { width: 1080, height: alto },
		recordVideo: { dir: TEMP, size: { width: 1080, height: alto } }
	});
	const p = await ctx.newPage();
	const antes = new Set(readdirSync(TEMP));
	await p.goto(`${base}/g/${nombre}`, { waitUntil: 'networkidle' });
	await p.evaluate(() => document.fonts.ready);
	await p.waitForTimeout((dur + 1) * 1000);
	await ctx.close();
	const webm = readdirSync(TEMP).filter((x) => x.endsWith('.webm') && !antes.has(x)).pop();
	if (!webm) { console.log(`${nombre}: sin webm`); return null; }
	const src = `${TEMP}/.pv-${nombre}.webm`;
	renameSync(`${TEMP}/${webm}`, src);
	return src;
};

const mezcla = (src, dest, dur, vozMp3 = null, iniVoz = 0, cierreMp3 = null, iniCierre = 0) => {
	const filtros = [`[1:a]atrim=duration=${dur},volume=0.20,afade=t=out:st=${(dur - 1.4).toFixed(1)}:d=1.4[mus]`];
	const inputs = ['-i', src, '-i', MUSICA];
	if (vozMp3) {
		inputs.push('-i', vozMp3, '-i', cierreMp3);
		filtros.push(`[2:a]adelay=${iniVoz * 1000}|${iniVoz * 1000}[voz]`,
			`[3:a]adelay=${Math.round(iniCierre * 1000)}|${Math.round(iniCierre * 1000)}[cie]`,
			'[mus][voz][cie]amix=inputs=3:duration=first:dropout_transition=2[a]');
	} else {
		filtros.push('[mus]anull[a]');
	}
	execFileSync(FFMPEG, ['-y', '-v', 'error', '-ss', '1.0', ...inputs,
		'-filter_complex', filtros.join(';'),
		'-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
		'-c:a', 'aac', '-b:a', '128k', '-t', String(dur), '-movflags', '+faststart', dest], { stdio: 'pipe' });
};

for (const pz of piezas) {
	// flyer 4:5
	if (hacerFlyer(pz)) {
		docs.set(`/f/${pz.slug}`, documentoHTML({ ...pz, w: 1080, h: 1350 }));
		const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 } });
		const p = await ctx.newPage();
		await p.goto(`${base}/f/${pz.slug}`, { waitUntil: 'networkidle' });
		await p.evaluate(() => document.fonts.ready);
		await paso(p, 400);
		await p.screenshot({ path: `${OUT_FLYER}/flyer-${pz.slug}.jpg`, type: 'jpeg', quality: 92 });
		await ctx.close();
		console.log(`flyer-${pz.slug}.jpg ok`);
	}
	// historia 9:16 animada (música, sin voz)
	if (hacerHist(pz)) {
		docs.set(`/g/h-${pz.slug}`, documentoHTML({ ...pz, w: 1080, h: 1920, anim: true }));
		const src = await graba(`h-${pz.slug}`, 1920, DUR_HISTORIA);
		if (src) {
			mezcla(src, `${OUT_HIST}/story-${pz.slug}.mp4`, DUR_HISTORIA);
			unlinkSync(src);
			console.log(`story-${pz.slug}.mp4 ok`);
		}
	}
	// reel 9:16 sincronizado (voz + música)
	if (hacerReel(pz)) {
		docs.set(`/g/r-${pz.slug}`, documentoHTML({ ...pz, w: 1080, h: 1920, anim: true, sync: pz.sync }));
		const src = await graba(`r-${pz.slug}`, 1920, pz.durReel);
		if (src) {
			mezcla(src, `${OUT_REEL}/${pz.slug}.mp4`, pz.durReel, pz.vozMp3, pz.iniVoz, pz.cierreMp3, pz.iniCierre);
			unlinkSync(src);
			console.log(`${pz.slug}.mp4 (reel) ok — ${pz.durReel}s`);
		}
	}
}
await browser.close();
srv.close();
console.log('listo');
