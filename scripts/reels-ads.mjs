// Reels de publicidad — multi-escena ad-grade, NO flyer animado.
// Cada reel = timeline de escenas (hook de texto → escenas "sim":
// mini-operaciones simbólicas animadas sobre tarjetas flotantes
// → beats cinéticos → end-card). Las capturas reales del producto
// viven en la web — aquí la operación se representa estilizada.
// La página misma ejecuta el timeline con animation-delays absolutos;
// se graba con el chromium bundled (channel:'chrome' congela video/anims).
// Uso: node reels-ads.mjs [--solo ads-gancho] [--audio pista.mp3]
// Salida: social/fuentes/{nombre}-reel.mp4 (1080×1920 H.264 + música)
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, readdirSync, renameSync, existsSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { iniciarMedia, paso, MARCA, TEMA, FFMPEG, duracion } from './lib-social.mjs';

const OUT = './social';
const TEMP = `${OUT}/temp`;
mkdirSync(`${OUT}/reels`, { recursive: true });
mkdirSync(TEMP, { recursive: true });

const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;
const audioArg = args.includes('--audio') ? `social/audio/${args[args.indexOf('--audio') + 1]}` : null;

// ---------- insumos ----------
const marcaSvg = readFileSync('./brand/marca-a.svg', 'utf8');
const marca = (color) => marcaSvg.replaceAll('#0C1F18', color);
const wordmarkSvg = readFileSync('./brand/logo-wordmark.svg', 'utf8');

// ---------- guiones ----------
// tipos de escena:
//   hook  → titular gigante sobre fondo ink (golpe de atención 0-2.5s)
//   sim   → mini-operación simbólica animada (cobro/fiscal/cuadre/comanda) + caption pill
//   beats → 3 beneficios que entran en ráfaga (ritmo)
//   end   → wordmark + CTA (cierre)
const REELS = {
	'ads-gancho': {
		audio: 'what-about-action.mp3',
		escenas: [
			{ t: 'hook', d: 2.6, titulo: '¿Sigues cuadrando caja\na las 8 pm?', acento: '8 pm', sub: 'hay otra forma' },
			{ t: 'sim', d: 3.4, sim: 'cobro', caption: 'Cobra en Bs, $ y € — un solo toque' },
			{ t: 'sim', d: 3.0, sim: 'comanda', caption: 'La comanda llega sola a cocina' },
			{ t: 'sim', d: 3.2, sim: 'fiscal', caption: 'Documento fiscal al vender — SENIAT' },
			{ t: 'beats', d: 2.8, items: ['Sin internet también', 'Cuadre automático', 'Multi-moneda real'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-velocidad': {
		audio: 'pop-track-03.mp3',
		escenas: [
			{ t: 'hook', d: 2.4, titulo: '20 segundos', acento: '20', sub: 'una venta completa, con factura' },
			{ t: 'sim', d: 4.0, sim: 'cobro', caption: 'Catálogo → cobro → documento' },
			{ t: 'sim', d: 2.8, sim: 'cuadre', caption: 'Y al cierre: cuadra solo' },
			{ t: 'beats', d: 2.6, items: ['Menos cola en caja', 'Cero papelito', 'Todo cuadrado al 31'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-fiscal': {
		audio: 'digital-clouds.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'Factura fiscal legal\nsin máquina fiscal', acento: 'sin máquina', sub: 'imprenta digital autorizada SENIAT' },
			{ t: 'sim', d: 3.6, sim: 'fiscal', caption: 'Número de control al vender' },
			{ t: 'sim', d: 2.8, sim: 'cuadre', caption: 'Libros listos para declarar' },
			{ t: 'beats', d: 2.8, items: ['IGTF calculado solo', 'Retenciones de IVA', 'TFHKA · CG · UniDigital'] },
			{ t: 'end', d: 3.4 }
		]
	},
	'ads-offline': {
		audio: 'close-up-tech.mp3',
		escenas: [
			{ t: 'hook', d: 3.0, titulo: 'Se fue el internet.\n¿Cierras?', acento: '¿Cierras?', sub: 'con aleru: no' },
			{ t: 'sim', d: 4.0, sim: 'offline', caption: 'Vende, cobra y factura — sin red' },
			{ t: 'stat', d: 3.0, num: '0', lbl: 'ventas perdidas por culpa de la señal' },
			{ t: 'flash', d: 3.0, items: ['Sin *Excel.*', 'Sin *pánico.*', 'Sincroniza *solo.*'] },
			{ t: 'beats', d: 2.8, items: ['Cola offline en el equipo', 'Sube solo al volver la red', 'Idempotente — cero duplicados'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-dueno': {
		audio: 'motivating-mornings.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'Tu negocio completo\nen el bolsillo', acento: 'bolsillo', sub: 'dueño en control' },
			{ t: 'sim', d: 3.4, sim: 'hub', caption: 'TPV · Suite · Estaciones · Hub' },
			{ t: 'sim', d: 3.8, sim: 'dashboard', caption: 'Las ventas de hoy, en vivo' },
			{ t: 'flash', d: 3.0, items: ['Desde el *teléfono.*', 'Desde la *tablet.*', 'Desde *donde sea.*'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-fiados': {
		audio: 'curiosity.mp3',
		escenas: [
			{ t: 'hook', d: 3.0, titulo: 'El cuaderno de fiados\nte cuesta plata', acento: 'plata', sub: 'y un día se pierde' },
			{ t: 'split', d: 4.2, titAntes: 'Cuaderno', pieAntes: 'se tacha, se moja, no cuadra', titAhora: 'Fiados digitales', antes: [72, 88, 64, 80], ahora: ['Saldo vivo por cliente', 'Abonos parciales', 'Límite de crédito'], caption: 'El fiado se anota solo al vender' },
			{ t: 'sim', d: 3.4, sim: 'fiado', caption: 'Saldo, abonos y límite — sin papel' },
			{ t: 'flash', d: 2.6, items: ['Sin *tachones.*', 'Sin *olvidos.*'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-tasa': {
		audio: 'what-about-action.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: '¿A qué tasa\nvendiste hoy?', acento: 'tasa', sub: 'la respuesta importa' },
			{ t: 'sim', d: 3.8, sim: 'tasa', caption: 'La tasa del día — los precios se recalculan solos' },
			{ t: 'flash', d: 2.6, items: ['*Bs.*', '*$.*', '*€.*'] },
			{ t: 'sim', d: 3.4, sim: 'cobro', caption: 'Mezcla monedas en la misma venta' },
			{ t: 'end', d: 3.4 }
		]
	},
	'ads-whatsapp': {
		audio: 'pop-track-03.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: '¿Vendes por WhatsApp?\n¿Y el cobro?', acento: '¿Y el cobro?', sub: 'hay link para eso' },
			{ t: 'sim', d: 4.0, sim: 'linkcobro', caption: 'El cliente paga con link — y queda registrado' },
			{ t: 'flash', d: 2.6, items: ['Sin perseguir *pagos.*', 'Sin capturas *borrosas.*'] },
			{ t: 'beats', d: 2.8, items: ['Link con monto cerrado', 'Pago registrado solo', 'Perfecto para delivery'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-precios-mente': {
		audio: 'curiosity.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'Los precios "de mente"\ncuestan caro', acento: 'caro', sub: 'y nadie los nota' },
			{ t: 'stat', d: 3.6, nums: ['$0', '$25', '$50', '$75'], paso: 0.55, lbl: 'perdidos al mes por errores de cálculo' },
			{ t: 'split', d: 4.0, titAntes: 'De memoria', pieAntes: 'un error de $0,50 cada día', titAhora: 'Catálogo exacto', antes: [68, 84, 76], ahora: ['Precio a tasa del día', 'Cero cálculo mental', 'Cambio en un toque'], caption: 'Cada errorcito de hoy es plata del mes' },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-senales': {
		audio: 'close-up-tech.mp3',
		escenas: [
			{ t: 'hook', d: 2.6, titulo: '¿Tu negocio necesita\nun sistema?', acento: 'sistema', sub: '5 señales' },
			{ t: 'checklist', d: 4.8, titulo: '5 SEÑALES', items: ['Cierras y no cuadra', 'Dos monedas, dos calculadoras', 'El stock vive en tu memoria', 'Fiados y deudas en papeles', 'Preguntan cada precio'], caption: '¿Cuántas marcaste?' },
			{ t: 'stat', d: 3.0, num: '2', pre: 'si marcaste', lbl: 'ya te cuesta más que el plan' },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-restaurante': {
		audio: 'motivating-mornings.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: '¿Cómo llega el pedido\na tu cocina?', acento: 'cocina', sub: '¿grito? ¿papelito?' },
			{ t: 'split', d: 4.0, titAntes: 'Papelito', pieAntes: 'se moja, se pierde, se confunde', titAhora: 'Comanda digital', antes: [76, 64, 82], ahora: ['Llega a cada estación', 'Estados en vivo', 'Cero tickets de papel'], caption: 'Del cobro directo a cocina' },
			{ t: 'sim', d: 3.2, sim: 'mesa', caption: 'Cuentas abiertas por mesa' },
			{ t: 'flash', d: 2.4, items: ['Sin *gritos.*', 'Sin *papelitos.*'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-precio-abierto': {
		audio: 'digital-clouds.mp3',
		escenas: [
			{ t: 'hook', d: 2.6, titulo: '¿Vendes servicios?\n¿Montos al momento?', acento: 'momento', sub: 'sin SKU, sin problema' },
			{ t: 'sim', d: 3.6, sim: 'servicio', caption: 'Precio abierto — tecleas y factura' },
			{ t: 'flash', d: 2.8, items: ['*Delivery.*', '*Mano de obra.*', '*Consultas.*'] },
			{ t: 'beats', d: 2.6, items: ['Sin dar altas', 'Sin tocar el catálogo', 'Con factura fiscal'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-compras': {
		audio: 'what-about-action.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'El stock no se adivina.\nSe recibe.', acento: 'Se recibe', sub: 'compras con cabeza' },
			{ t: 'sim', d: 3.8, sim: 'pedido', caption: 'Orden → recepción → stock — un solo flujo' },
			{ t: 'beats', d: 2.8, items: ['Proveedores con crédito', 'Recepción por lotes', 'Alertas de quiebre'] },
			{ t: 'flash', d: 2.4, items: ['Ni *sobra.*', 'Ni *falta.*'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-planes': {
		audio: 'motivating-mornings.mp3',
		escenas: [
			{ t: 'hook', d: 2.6, titulo: 'Un sistema completo.\nDesde $29/mes.', acento: '$29', sub: 'y la demo es gratis' },
			{ t: 'sim', d: 4.0, sim: 'planes', caption: 'Elige tu tamaño — crece después' },
			{ t: 'stat', d: 3.0, num: '2', pre: 'meses de regalo', lbl: 'pagando el año completo' },
			{ t: 'end', d: 3.4 }
		]
	},
	'ads-demo': {
		audio: 'pop-track-03.mp3',
		escenas: [
			{ t: 'hook', d: 2.6, titulo: 'No me creas a mí.\nCréale a la demo.', acento: 'demo', sub: '60 segundos, gratis' },
			{ t: 'sim', d: 3.2, sim: 'cobro', caption: 'Esto es lo que vas a probar' },
			{ t: 'flash', d: 2.8, items: ['Sin *registro.*', 'Sin *tarjeta.*', 'Sin *excusas.*'] },
			{ t: 'end', d: 3.4 }
		]
	},
	'ads-cedula': {
		audio: 'close-up-tech.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: '¿Cédula?\nYa sé quién eres.', acento: 'quién eres', sub: 'registro en 3 segundos' },
			{ t: 'sim', d: 3.8, sim: 'cedula', caption: 'Teclea la cédula — el cliente se completa solo' },
			{ t: 'flash', d: 2.6, items: ['Sin *formularios.*', 'Sin *esperas.*'] },
			{ t: 'beats', d: 2.8, items: ['Cliente creado al instante', 'Fiado desde el día uno', 'Factura con sus datos'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-igtf': {
		audio: 'digital-clouds.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: '¿Cobras en dólares?\nEl IGTF se hace solo', acento: 'IGTF', sub: 'el 3% que nadie quiere calcular' },
			{ t: 'sim', d: 3.6, sim: 'igtf', caption: 'El 3% del IGTF — calculado y en la factura' },
			{ t: 'beats', d: 2.8, items: ['Punto y billetera', 'Efectivo $ y €', 'Aparece en el documento'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-ticket': {
		audio: 'pop-track-03.mp3',
		escenas: [
			{ t: 'hook', d: 2.6, titulo: 'La factura sale\nantes del cambio', acento: 'antes', sub: 'ticket al instante' },
			{ t: 'sim', d: 3.6, sim: 'ticket', caption: 'Ticket de 58mm — con tu logo' },
			{ t: 'flash', d: 2.8, items: ['*58mm.*', '*80mm.*', '*Tu marca.*'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-undia': {
		audio: 'motivating-mornings.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'Un día en tu negocio\ncon aleru', acento: 'con aleru', sub: 'así se siente' },
			{ t: 'jornada', d: 5.4, items: [['8:00', 'Abre la caja', 'fondo listo'], ['10:15', 'Primera venta', '$12,40'], ['13:00', 'Comanda a cocina', 'llegó sola'], ['16:40', 'Venta sin internet', 'se guardó'], ['18:05', 'Cuadre del día', 'todo cuadró']], caption: 'Y así, todos los días' },
			{ t: 'stat', d: 3.0, num: '2 min', lbl: 'toma el cierre del día' },
			{ t: 'end', d: 3.4 }
		]
	},
	'ads-mito': {
		audio: 'curiosity.mp3',
		escenas: [
			{ t: 'hook', d: 2.4, titulo: '¿Los sistemas son\ncaros y enredados?', acento: 'enredados', sub: 'vamos por partes' },
			{ t: 'flash', d: 3.6, items: ['¿Caros? *$29/mes.*', '¿Difíciles? *demo en 60s.*', '¿Atado? *sin contrato.*'] },
			{ t: 'beats', d: 2.8, items: ['Sin contratos raros', 'Soporte en español', 'Hecho para Venezuela'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-ano-nuevo': {
		audio: 'a-rockin-holiday.mp3', anoNuevo: true,
		escenas: [
			{ t: 'hook', d: 3.0, titulo: 'Empieza el 2027\ncon el negocio en orden', acento: '2027', sub: 'la mejor resolución' },
			{ t: 'sim', d: 3.4, sim: 'dashboard', caption: 'Ventas, stock y caja — en vivo desde el día uno' },
			{ t: 'flash', d: 2.8, items: ['Adiós *cuaderno.*', 'Adiós *Excel.*', 'Hola *aleru.*'] },
			{ t: 'end', d: 3.4 }
		]
	},
	'ads-navidad-cierre': {
		audio: 'lets-all-dance-this-christmas.mp3', navidad: true,
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'Diciembre vende más.\nQue no se pierda en el cuaderno.', acento: 'vende más', sub: 'tu mejor mes del año' },
			{ t: 'sim', d: 3.2, sim: 'cobro', caption: 'Más ventas, más pagos mixtos — sin enredos' },
			{ t: 'stat', d: 3.0, num: '31', pre: 'el', lbl: 'sabrás exactamente cuánto ganaste' },
			{ t: 'end', d: 3.4 }
		]
	},
	'ano-nuevo-saludo': {
		audio: 'a-rockin-holiday.mp3', anoNuevo: true,
		escenas: [
			{ t: 'hook', d: 3.0, titulo: 'Que el 2027\ntrabaje por ti', acento: '2027', sub: 'feliz año nuevo — equipo aleru' },
			{ t: 'stat', d: 3.2, num: '2027', pre: 'que el', lbl: 'te encuentre con números claros y la caja cuadrada' },
			{ t: 'flash', d: 2.6, items: ['Brinda *tranquilo.*', 'El negocio *cuadra solo.*'] },
			{ t: 'end', d: 3.4 }
		]
	},
	'ads-vencimiento': {
		audio: 'close-up-tech.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: '¿Tienes productos\npor vencer?', acento: 'por vencer', sub: 'el FEFO los saca primero' },
			{ t: 'sim', d: 3.6, sim: 'lote', caption: 'Lotes por vencer — despachados primero' },
			{ t: 'beats', d: 2.8, items: ['Alertas automáticas', 'FEFO en cada venta', 'Cero merma por olvido'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-vuelta': {
		audio: 'motivating-mornings.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'El 5 de enero\ntodos vuelven', acento: 'vuelven', sub: 'que te encuentren listo' },
			{ t: 'stat', d: 3.0, num: '5', pre: 'enero', lbl: 'el primer día del año laboral — abre con la caja cuadrada' },
			{ t: 'sim', d: 3.4, sim: 'cobro', caption: 'La primera venta del año — sin papeles sueltos' },
			{ t: 'flash', d: 2.6, items: ['Diciembre *registrado.*', 'Enero *arranca limpio.*'] },
			{ t: 'end', d: 3.2 }
		]
	},
	'ads-cuesta-enero': {
		audio: 'what-about-action.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'La cuesta de enero\nse sube con números', acento: 'números', sub: 'no con suerte' },
			{ t: 'sim', d: 3.4, sim: 'fiado', caption: 'Lo que te deben — claro y por cliente' },
			{ t: 'sim', d: 3.4, sim: 'cuadre', caption: 'Cada día cierra sin sorpresas' },
			{ t: 'beats', d: 2.8, items: ['Diciembre quedó registrado', 'Cobros pendientes a la vista', 'Caja cuadrada cada noche'] },
			{ t: 'end', d: 3.4 }
		]
	},
	'propositos-negocio': {
		audio: 'curiosity.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'Propósitos 2027\nque sí se cumplen', acento: 'se cumplen', sub: 'para tu negocio' },
			{ t: 'checklist', d: 5.0, titulo: 'PROPÓSITOS 2027', items: ['Cuadrar caja sin pelear', 'Dejar el cuaderno de fiados', 'Vender en Bs, $ y €', 'Facturar legal', 'Saber qué vendí ayer'], caption: '¿Cuántos tachas este año?' },
			{ t: 'end', d: 3.4 }
		]
	},
	'inventario-enero': {
		audio: 'close-up-tech.mp3',
		escenas: [
			{ t: 'hook', d: 2.8, titulo: 'Enero =\nel conteo general', acento: 'conteo', sub: 'empieza el año con stock real' },
			{ t: 'sim', d: 3.6, sim: 'conteo', caption: 'Cada producto contado — diferencias a la vista' },
			{ t: 'split', d: 4.2, titAntes: 'La libreta', pieAntes: 'conteos que nadie vuelve a leer', titAhora: 'Inventario digital', antes: [72, 86, 64], ahora: ['Conteo por lotes', 'Diferencias automáticas', 'Averías registradas'], caption: 'El stock de enero empieza real' },
			{ t: 'end', d: 3.2 }
		]
	},
	// formato wrapper avatar: SIN escena 'end' — el cierre lo hace
	// social/avatar/cierre-full.mp4 y la intro la hace intro-full.mp4
	'saldo': {
		audio: 'close-up-tech.mp3',
		escenas: [
			{ t: 'stat', d: 3.6, nums: ['$5', '$10', '$20'], paso: 0.9, lbl: 'recarga el saldo que quieras' },
			{ t: 'flash', d: 3.0, items: ['*Pago móvil.*', '*Débito inmediato.*'] },
			{ t: 'beats', d: 3.4, items: ['Se descuenta día a día', 'Sin mensualidad amarrada', 'Recargas y sigues — sin amarres'] },
			{ t: 'sim', d: 3.6, sim: 'planes', caption: 'Suscripción o saldo — tú eliges' }
		]
	},
	'prueba-gratis': {
		audio: 'pop-track-03.mp3',
		escenas: [
			{ t: 'flash', d: 3.0, items: ['Entra con *Google.*', 'Nombre del *negocio.*', 'Listo — *2 clics.*'] },
			{ t: 'sim', d: 3.8, sim: 'cobro', caption: 'Esto es lo que vas a probar — el TPV cobrando' },
			{ t: 'beats', d: 3.2, items: ['7 días gratis completos', 'Sin tarjeta ni compromiso', 'Tu tienda lista de madrugada'] },
			{ t: 'stat', d: 3.0, num: '7', pre: 'tienes', lbl: 'días para verlo funcionar en TU negocio' }
		]
	}
};

// ---------- escenas HTML ----------
// timeline por delays absolutos — cada escena entra (escIn) y sale (escOut)
const esc = (h) => h / 1920;
const css = `
	* { margin:0; padding:0; box-sizing:border-box }
	@font-face { font-family:'Outfit'; src:url('/media/scripts/fixtures/Outfit-Bold.ttf'); font-weight:700 }
	body { width:1080px; height:1920px; overflow:hidden; font-family:'Outfit',sans-serif; background:${TEMA.bg}; color:${TEMA.texto} }
	.escena { position:absolute; inset:0; opacity:0; display:flex; flex-direction:column; align-items:center; justify-content:center }
	@keyframes escIn { from { opacity:0; transform:translateY(7%) scale(.97) } to { opacity:1; transform:none } }
	@keyframes escOut { to { opacity:0; transform:translateY(-4%) scale(.98) } }
	.marca svg, .word svg { width:100%; height:100%; display:block }

	/* hook — fondo ink, texto blanco que aterriza con golpe */
	.hook { background:radial-gradient(60% 42% at 82% 18%, rgba(14,159,110,.35), transparent 62%), linear-gradient(165deg, #10291E 0%, #0C1F18 100%); color:#fff }
	.hook .linea { font-size:118px; line-height:1.02; letter-spacing:-2px; text-align:center; padding:0 90px }
	.hook em { font-style:normal; color:#3FDC9B; text-shadow:0 0 60px rgba(14,159,110,.5) }
	.hook .sub { margin-top:44px; font-size:44px; color:rgba(255,255,255,.55); letter-spacing:1px }
	@keyframes slam { 0% { opacity:0; transform:scale(2.4) } 60% { opacity:1 } 100% { opacity:1; transform:scale(1) } }
	@keyframes subeB { from { opacity:0; transform:translateY(30px) } to { opacity:1; transform:none } }

	/* sim — operación simbólica: tarjeta flotante sobre fondo ink */
	.sim { background:radial-gradient(55% 38% at 18% 12%, rgba(14,159,110,.28), transparent 60%), linear-gradient(165deg, #10291E 0%, #0C1F18 100%) }
	.panel { position:relative; width:820px; background:#fff; border-radius:36px; padding:52px 56px; box-shadow:0 50px 120px rgba(0,0,0,.45) }
	.ptit { display:flex; justify-content:space-between; align-items:center; font-size:32px; letter-spacing:4px; color:#8AA296; font-weight:700; margin-bottom:26px }
	.ptit .tag { letter-spacing:0; font-size:30px; color:#C6D4CC }
	.prow { display:flex; justify-content:space-between; align-items:baseline; gap:20px; padding:22px 0; border-bottom:2px solid #EDF3EF; font-size:44px; color:${MARCA.ink} }
	.prow .pr { font-weight:700; white-space:nowrap }
	.prow .cnt { font-size:30px; color:#8AA296 }
	.tot { display:flex; justify-content:space-between; align-items:baseline; font-size:56px; font-weight:700; padding-top:26px; color:${MARCA.ink} }
	.tot b { color:${MARCA.esmeraldaDark} }
	.pills { display:flex; gap:18px; margin-top:34px }
	.pill { flex:1; text-align:center; font-size:40px; font-weight:700; padding:22px 0; border-radius:18px; border:3px solid #E0E9E3; color:${MARCA.ink} }
	.pill.sel { background:${MARCA.esmeralda}; border-color:${MARCA.esmeralda}; color:#fff; box-shadow:0 16px 40px rgba(14,159,110,.4) }
	.stamp { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%) rotate(-8deg); border:6px solid ${MARCA.esmeralda}; color:${MARCA.esmeraldaDark}; border-radius:18px; padding:16px 38px; font-size:50px; font-weight:700; letter-spacing:2px; background:rgba(255,255,255,.94); box-shadow:0 20px 50px rgba(12,31,24,.25); white-space:nowrap }
	@keyframes filaIn { from { opacity:0; transform:translateX(70px) } to { opacity:1; transform:none } }
	@keyframes pillPop { 0% { opacity:0; transform:scale(.5) } 70% { transform:scale(1.08) } 100% { opacity:1; transform:scale(1) } }
	@keyframes stampIn { 0% { opacity:0; transform:translate(-50%,-50%) rotate(-8deg) scale(2.6) } 55% { opacity:1 } 78% { transform:translate(-50%,-50%) rotate(-8deg) scale(.93) } 100% { opacity:1; transform:translate(-50%,-50%) rotate(-8deg) scale(1) } }
	@keyframes panelIn { from { opacity:0; transform:translateY(90px) scale(.94) } to { opacity:1; transform:none } }

	/* doc fiscal — papel con líneas skeleton + sello */
	.doc { position:relative; width:700px; background:#fff; border-radius:24px; padding:46px 50px 56px; box-shadow:0 50px 120px rgba(0,0,0,.45) }
	.doc .dh { display:flex; justify-content:space-between; align-items:baseline; font-size:38px; font-weight:700; color:${MARCA.ink}; padding-bottom:24px; border-bottom:3px solid ${MARCA.ink} }
	.doc .dh span { font-size:30px; color:#8AA296; font-weight:700 }
	.doc .dsub { font-size:30px; color:#8AA296; margin-top:24px }
	.bar { height:24px; border-radius:8px; background:#E4EDE8; margin-top:26px }
	.bar.total { background:linear-gradient(90deg, rgba(14,159,110,.25), rgba(14,159,110,.12)); height:34px }
	.doc .stamp { top:58% }

	/* comanda — chip que vuela de caja a cocina */
	.vuelo { position:relative; width:880px; height:560px }
	.estacion { position:absolute; top:60px; width:300px; height:400px; background:#fff; border-radius:30px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:26px; box-shadow:0 40px 100px rgba(0,0,0,.4); font-size:36px; font-weight:700; letter-spacing:2px; color:${MARCA.ink} }
	.estacion .ic { width:120px; height:120px; border-radius:28px; background:${MARCA.ink}; display:flex; align-items:center; justify-content:center }
	.estacion .ic svg { width:62px; height:62px; stroke:#fff }
	.estacion.izq { left:0 } .estacion.der { right:0 }
	.estacion .estado { font-size:28px; letter-spacing:0; color:#8AA296; font-weight:700 }
	.estacion .estado.ok { color:${MARCA.esmeraldaDark} }
	.rail { position:absolute; left:300px; right:300px; top:50%; border-top:4px dashed rgba(255,255,255,.28) }
	.fly { position:absolute; left:270px; top:50%; transform:translate(-50%,-50%); background:#fff; border-radius:20px; padding:22px 34px; font-size:34px; font-weight:700; color:${MARCA.ink}; box-shadow:0 24px 60px rgba(0,0,0,.45); white-space:nowrap }
	.fly em { font-style:normal; color:${MARCA.esmeraldaDark} }
	@keyframes vuela { 0% { left:270px; opacity:0 } 12% { opacity:1 } 88% { opacity:1 } 100% { left:560px; opacity:0 } }

	/* cuadre — filas de métodos que se apilan + sello ok */
	.okring { position:absolute; right:-34px; top:-34px; width:150px; height:150px; border-radius:50%; background:${MARCA.esmeralda}; display:flex; align-items:center; justify-content:center; box-shadow:0 20px 50px rgba(14,159,110,.5) }
	.okring svg { width:80px; height:80px; stroke:#fff; stroke-width:3.4 }
	@keyframes ringIn { 0% { opacity:0; transform:scale(.3) } 65% { transform:scale(1.12) } 100% { opacity:1; transform:scale(1) } }

	/* stat — número gigante que cuenta + etiqueta */
	.stat { background:radial-gradient(55% 40% at 80% 80%, rgba(14,159,110,.3), transparent 62%), linear-gradient(165deg, #10291E 0%, #0C1F18 100%); color:#fff }
	.stat .pre { font-size:46px; color:rgba(255,255,255,.6); letter-spacing:2px; margin-bottom:20px }
	.numwrap { position:relative; width:100%; height:300px; display:flex; align-items:center; justify-content:center }
	.numwrap.sm { height:150px }
	.fnum, .num { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:240px; font-weight:700; letter-spacing:-6px; color:#3FDC9B; text-shadow:0 0 80px rgba(14,159,110,.5); white-space:nowrap }
	.numwrap.sm .fnum { font-size:120px; letter-spacing:-3px; color:${MARCA.esmeraldaDark}; text-shadow:none }
	.stat .lbl { margin-top:26px; font-size:52px; color:rgba(255,255,255,.8); text-align:center; line-height:1.2; padding:0 80px }
	@keyframes numFlash { 0% { opacity:0; transform:translateY(16px) } 18% { opacity:1; transform:none } 80% { opacity:1 } 100% { opacity:0 } }
	@keyframes fadeOut { to { opacity:0 } }

	/* flash — una palabra gigante a la vez (tipografía cinética) */
	.flash { background:radial-gradient(50% 36% at 50% 12%, rgba(14,159,110,.3), transparent 60%), linear-gradient(165deg, #10291E 0%, #0C1F18 100%) }
	.fword { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:104px; font-weight:700; color:#fff; text-align:center; padding:0 70px; opacity:0; line-height:1.08 }
	.fword em { font-style:normal; color:#3FDC9B; text-shadow:0 0 60px rgba(14,159,110,.5) }
	@keyframes flashIn { 0% { opacity:0; transform:scale(1.45) } 16% { opacity:1; transform:scale(1) } 82% { opacity:1 } 100% { opacity:0; transform:scale(.92) } }

	/* split — antes/después en dos tarjetas */
	.split { background:radial-gradient(55% 38% at 18% 12%, rgba(14,159,110,.28), transparent 60%), linear-gradient(165deg, #10291E 0%, #0C1F18 100%) }
	.cards { display:flex; align-items:center; gap:30px }
	.vs { position:relative; width:430px; min-height:540px; border-radius:30px; padding:42px 38px; box-shadow:0 44px 100px rgba(0,0,0,.4) }
	.vs.antes { background:#F5EDD6; transform:rotate(-2.5deg) }
	.vs.ahora { background:#fff }
	.vs-badge { font-size:28px; letter-spacing:3px; font-weight:700; color:#A08D5F }
	.vs.ahora .vs-badge { color:${MARCA.esmeraldaDark} }
	.vs-tit { font-size:44px; font-weight:700; color:${MARCA.ink}; margin:14px 0 6px }
	.scr { position:relative; height:22px; border-radius:7px; background:#DBCB9E; margin-top:30px }
	.scr .tx { position:absolute; left:-6%; right:-6%; top:9px; height:5px; background:#8A7440; transform:rotate(-3deg); border-radius:3px }
	.vs-pie { margin-top:36px; font-size:30px; font-weight:700; color:#A08D5F; font-style:italic }
	.vsrow { display:flex; align-items:center; gap:18px; margin-top:30px; font-size:32px; font-weight:700; color:${MARCA.ink} }
	.mini-ic { flex:none; width:52px; height:52px; border-radius:14px; background:${MARCA.esmeralda}; display:flex; align-items:center; justify-content:center }
	.mini-ic svg { width:30px; height:30px; stroke:#fff }
	.vs-arrow { width:90px; height:90px; color:#3FDC9B }
	.vs-arrow svg { width:100%; height:100% }

	/* sims extra */
	.estslot { position:relative; height:92px; margin:32px 0 8px }
	.estchip { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; gap:16px; border-radius:20px; background:#F1F4F2; color:#75887E; font-size:34px; font-weight:700; letter-spacing:2px }
	.estchip .ic svg { width:42px; height:42px; stroke:currentColor }
	.estchip.ok { background:#D7F1E4; color:${MARCA.esmeraldaDark} }
	.cola { margin-top:26px; text-align:center; font-size:32px; font-weight:700; color:#B0432A }
	.nota { margin-top:30px; text-align:center; font-size:32px; font-weight:700; color:#8AA296 }
	.nota.ok { color:${MARCA.esmeraldaDark} }
	.eqwrap { position:relative; display:inline-block }
	.eqwrap .eq-new { position:absolute; right:0; top:0; color:${MARCA.esmeraldaDark} }
	.hub { display:grid; grid-template-columns:1fr 1fr; gap:28px; width:760px }
	.mod { background:#fff; border-radius:28px; padding:42px 16px; text-align:center; font-size:33px; font-weight:700; color:${MARCA.ink}; box-shadow:0 40px 90px rgba(0,0,0,.4) }
	.mod .ic { width:104px; height:104px; border-radius:26px; background:${MARCA.esmeralda}; margin:0 auto 22px; display:flex; align-items:center; justify-content:center }
	.mod .ic svg { width:56px; height:56px; stroke:#fff }
	.bars { display:flex; align-items:flex-end; gap:18px; height:210px; margin-top:38px }
	.bars i { flex:1; border-radius:10px 10px 4px 4px; background:linear-gradient(180deg, #3FDC9B, ${MARCA.esmeralda}); transform-origin:bottom }
	@keyframes growY { from { transform:scaleY(0) } to { transform:scaleY(1) } }

	/* chat — link de cobro estilo WhatsApp */
	.bub { max-width:80%; padding:20px 28px; border-radius:24px; font-size:36px; line-height:1.25; margin-top:22px }
	.bub.izq { margin-right:auto; background:#EEF3EF; color:${MARCA.ink}; border-bottom-left-radius:8px }
	.bub.der { margin-left:auto; background:rgba(14,159,110,.14); color:${MARCA.ink}; border-bottom-right-radius:8px }
	.bub .lk { font-weight:700; color:${MARCA.esmeraldaDark} }
	.bub .lksub { font-size:26px; color:#8AA296; margin-top:4px }
	.notif { position:absolute; left:50%; top:-28px; transform:translateX(-50%); display:flex; align-items:center; gap:14px; background:${MARCA.ink}; color:#fff; font-size:32px; font-weight:700; padding:18px 34px; border-radius:999px; white-space:nowrap; box-shadow:0 24px 60px rgba(0,0,0,.45) }
	.notif svg { width:34px; height:34px; stroke:#3FDC9B }
	@keyframes dropIn { from { opacity:0; transform:translate(-50%,-80px) } to { opacity:1; transform:translate(-50%,0) } }

	/* precio abierto — monto que se teclea (--tw = ancho final en ch) */
	.type { display:inline-block; overflow:hidden; white-space:nowrap; vertical-align:bottom; border-right:5px solid ${MARCA.esmeralda} }
	@keyframes typing { from { width:0 } to { width:var(--tw, 6.5ch) } }

	/* ticket térmico — sale "impreso" de arriba abajo */
	.slot { width:460px; height:34px; border-radius:12px; background:#08130E; box-shadow:inset 0 6px 14px rgba(0,0,0,.8), 0 20px 50px rgba(0,0,0,.4) }
	.ticketwrap { width:460px; margin-top:8px }
	.ticket { background:#fff; padding:40px 44px 46px; font-size:30px; color:${MARCA.ink}; clip-path:polygon(0 0,100% 0,100% calc(100% - 16px),93.75% 100%,87.5% calc(100% - 16px),81.25% 100%,75% calc(100% - 16px),68.75% 100%,62.5% calc(100% - 16px),56.25% 100%,50% calc(100% - 16px),43.75% 100%,37.5% calc(100% - 16px),31.25% 100%,25% calc(100% - 16px),18.75% 100%,12.5% calc(100% - 16px),6.25% 100%,0 calc(100% - 16px)) }
	.ticket .tk-logo { width:180px; height:52px; margin:0 auto 18px }
	.ticket .tk-logo svg { width:100%; height:100% }
	.ticket .tk-tit { text-align:center; font-size:34px; font-weight:700; letter-spacing:3px }
	.ticket .tk-sub { text-align:center; font-size:24px; color:#8AA296; margin:6px 0 22px }
	.ticket .tk-sep { border-top:3px dashed #D8E2DC; margin:22px 0 }
	.ticket .tkrow { display:flex; justify-content:space-between; font-size:28px; padding:9px 0 }
	.ticket .tkrow b { font-weight:700 }
	.ticket .tk-tot { display:flex; justify-content:space-between; font-size:36px; font-weight:700 }
	.ticket .tk-pie { text-align:center; font-size:25px; color:#8AA296; margin-top:24px; letter-spacing:2px }
	@keyframes tprint { from { clip-path:inset(0 0 100% 0) } to { clip-path:inset(0 0 -30px 0) } }

	/* jornada — timeline vertical de un día */
	.jline { position:relative; width:820px }
	.jline::before { content:''; position:absolute; left:112px; top:14px; bottom:14px; width:5px; background:rgba(255,255,255,.18); border-radius:3px }
	.jrow { display:flex; align-items:center; gap:24px; padding:20px 0 }
	.jt { flex:none; width:92px; text-align:right; font-size:32px; font-weight:700; color:rgba(255,255,255,.5) }
	.jdot { flex:none; width:24px; height:24px; border-radius:50%; background:#3FDC9B; box-shadow:0 0 26px rgba(14,159,110,.55); position:relative; z-index:1 }
	.jcard { flex:1; background:#fff; border-radius:20px; padding:22px 32px; font-size:35px; font-weight:700; color:${MARCA.ink}; display:flex; justify-content:space-between; align-items:center; gap:14px }
	.jcard .sub2 { font-size:26px; color:#8AA296; font-weight:700 }
	.jcard.fin { background:${MARCA.esmeralda}; color:#fff }
	.jcard.fin .sub2 { color:rgba(255,255,255,.85) }

	/* chips de estado en warning */
	.estchip.warn { background:#FBE9C8; color:#9A5B12 }

	/* planes — 3 tarjetas, la elegida se eleva */
	.plans { display:flex; gap:26px; align-items:center }
	.plan { position:relative; width:280px; background:#fff; border-radius:26px; padding:38px 24px; text-align:center; box-shadow:0 40px 90px rgba(0,0,0,.4) }
	.plan .pname { font-size:28px; letter-spacing:3px; color:#8AA296; font-weight:700 }
	.plan .pprice { font-size:76px; font-weight:700; color:${MARCA.ink}; margin:16px 0 10px; letter-spacing:-2px }
	.plan .pprice small { font-size:28px; color:#8AA296; letter-spacing:0 }
	.plan .pfe { font-size:27px; color:#8AA296; line-height:1.4 }
	.plan.sel { border:4px solid ${MARCA.esmeralda}; z-index:2 }
	.plan.sel .pprice { color:${MARCA.esmeraldaDark} }
	.plan .ribbon { position:absolute; top:-24px; left:50%; transform:translateX(-50%); background:${MARCA.esmeralda}; color:#fff; font-size:24px; font-weight:700; letter-spacing:2px; padding:10px 24px; border-radius:999px; white-space:nowrap }
	@keyframes liftSel { to { transform:scale(1.14) translateY(-16px) } }

	/* checklist — ítems que se marcan uno a uno */
	.chk { width:840px; background:#fff; border-radius:30px; padding:44px 50px; box-shadow:0 50px 120px rgba(0,0,0,.45) }
	.chk .ptit { margin-bottom:14px }
	.chkrow { display:flex; align-items:center; gap:22px; padding:20px 0; font-size:37px; font-weight:700; color:${MARCA.ink}; border-bottom:2px solid #EDF3EF }
	.chkrow:last-child { border-bottom:none }
	.chkbox { flex:none; width:58px; height:58px; border-radius:15px; background:${MARCA.esmeralda}; display:flex; align-items:center; justify-content:center }
	.chkbox svg { width:34px; height:34px; stroke:#fff }

	/* pedido — badges de stock recibido */
	.stockup { display:flex; gap:18px; margin-top:30px }
	.stockup .up { flex:1; text-align:center; background:rgba(14,159,110,.12); color:${MARCA.esmeraldaDark}; border-radius:16px; padding:20px 0; font-size:34px; font-weight:700 }

	/* caption pill compartida */
	.cap { position:absolute; left:50%; transform:translateX(-50%); bottom:210px; max-width:86%; background:#fff; border-radius:18px; padding:22px 34px; font-size:40px; font-weight:700; color:${MARCA.ink}; box-shadow:0 24px 60px rgba(0,0,0,.35); text-align:center; line-height:1.2; white-space:nowrap }
	.cap em { font-style:normal; color:${MARCA.esmeraldaDark} }
	@keyframes capIn { from { opacity:0; transform:translate(-50%,70px) scale(.9) } to { opacity:1; transform:translate(-50%,0) scale(1) } }

	/* beats — ráfaga de beneficios */
	.beats { gap:34px; padding:0 80px }
	.beat { width:100%; display:flex; align-items:center; gap:26px; background:#fff; border:2px solid #E0E9E3; border-radius:26px; padding:34px 40px; box-shadow:0 18px 44px rgba(12,31,24,.10) }
	.beat .ic { flex:none; width:84px; height:84px; border-radius:22px; background:${MARCA.esmeralda}; display:flex; align-items:center; justify-content:center }
	.beat .ic svg { width:46px; height:46px; stroke:#fff }
	.beat b { font-size:46px; color:${MARCA.ink}; line-height:1.15 }
	@keyframes beatIn { from { opacity:0; transform:translateX(-80px) scale(.92) } to { opacity:1; transform:none } }

	/* end — wordmark + cta */
	.end { background:${TEMA.bg} }
	.end .word { width:430px; height:118px }
	.end .cta { margin-top:64px; background:${MARCA.esmeralda}; color:#fff; font-size:46px; font-weight:700; padding:26px 54px; border-radius:999px; letter-spacing:1px; box-shadow:0 24px 60px rgba(14,159,110,.35); display:flex; align-items:center; gap:18px }
	.end .cta svg { width:40px; height:40px }
	.end .mini { margin-top:34px; font-size:32px; color:${TEMA.sub} }
	@keyframes popIn { from { opacity:0; transform:scale(.55) } 70% { transform:scale(1.06) } to { opacity:1; transform:scale(1) } }
`;

const CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;
const ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`;
const CAJA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/></svg>`;
const COCINA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`;

// ---------- mini-operaciones simbólicas ----------
// cada sim devuelve el contenido interno de la escena con sus delays propios
function simCobro(t0, A) {
	const filas = [
		['Cerveza 355ml', '×2', '$2,40'], ['Arroz premium 1kg', '×1', '$1,60'], ['Café molido 250g', '×1', '$4,50']
	].map(([n, c, p], i) =>
		`<div class="prow" style="${A('filaIn', t0 + 0.15 + i * 0.28, 0.45)}"><span>${n} <span class="cnt">${c}</span></span><span class="pr">${p}</span></div>`).join('');
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">VENTA <span class="tag">FAC-00138</span></div>
		${filas}
		<div class="tot" style="${A('pillPop', t0 + 1.05, 0.4)}"><span>Total</span><b>$8,50</b></div>
		<div class="pills">
			<div class="pill" style="${A('pillPop', t0 + 1.45, 0.35)}">Bs</div>
			<div class="pill sel" style="${A('pillPop', t0 + 1.65, 0.35)}">$</div>
			<div class="pill" style="${A('pillPop', t0 + 1.85, 0.35)}">€</div>
		</div>
		<div class="stamp" style="${A('stampIn', t0 + 2.3, 0.5)}">PAGADO</div>
	</div>`;
}

function simFiscal(t0, A) {
	const barras = [86, 62, 74, 48].map((w, i) =>
		`<div class="bar" style="width:${w}%;${A('filaIn', t0 + 0.35 + i * 0.22, 0.4)}"></div>`).join('');
	return `<div class="doc" style="${A('panelIn', t0, 0.5)}">
		<div class="dh">FACTURA <span>FAC-00138</span></div>
		<div class="dsub" style="${A('filaIn', t0 + 0.25, 0.4)}">María Pérez · V-12345678</div>
		${barras}
		<div class="bar total" style="width:58%;${A('filaIn', t0 + 1.35, 0.4)}"></div>
		<div class="stamp" style="${A('stampIn', t0 + 1.8, 0.5)}">N° CONTROL<br>00-0001234</div>
	</div>`;
}

function simCuadre(t0, A) {
	const filas = [
		['Efectivo', '$420,00'], ['Pago móvil', 'Bs 18.540,00'], ['Zelle', '$215,00']
	].map(([n, p], i) =>
		`<div class="prow" style="${A('filaIn', t0 + 0.15 + i * 0.28, 0.45)}"><span>${n}</span><span class="pr">${p}</span></div>`).join('');
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">CUADRE DE JORNADA <span class="tag">HOY</span></div>
		${filas}
		<div class="tot" style="${A('pillPop', t0 + 1.15, 0.4)}"><span>Total</span><b>$635,00</b></div>
		<div class="okring" style="${A('ringIn', t0 + 1.7, 0.45)}">${CHECK}</div>
	</div>`;
}

function simConteo(t0, A) {
	const filas = [
		['Café molido 250g', '24 und'], ['Arroz 1kg', '112 und'], ['Harina PAN 1kg', '67 und']
	].map(([n, p], i) =>
		`<div class="prow" style="${A('filaIn', t0 + 0.15 + i * 0.28, 0.45)}"><span>${n}</span><span class="pr">${p}</span></div>`).join('');
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">CONTEO DE INVENTARIO <span class="tag">ENERO</span></div>
		${filas}
		<div class="tot" style="${A('pillPop', t0 + 1.15, 0.4)}"><span>Diferencias</span><b>0</b></div>
		<div class="okring" style="${A('ringIn', t0 + 1.7, 0.45)}">${CHECK}</div>
	</div>`;
}

function simComanda(t0, A) {
	return `<div class="vuelo" style="${A('panelIn', t0, 0.5)}">
		<div class="estacion izq"><div class="ic">${CAJA}</div>CAJA</div>
		<div class="estacion der"><div class="ic">${COCINA}</div>COCINA
			<div class="estado ok" style="${A('subeB', t0 + 2.0, 0.4)}">RECIBIDA</div>
		</div>
		<div class="rail"></div>
		<div class="fly" style="${A('vuela', t0 + 0.5, 1.7)}">Comanda <em>#042</em></div>
	</div>`;
}

const WIFI = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/></svg>`;
const WIFI_OFF = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="2" x2="22" y2="22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="M16.85 11.25a10 10 0 0 1 2.22 1.68"/><path d="M5 13a10 10 0 0 1 5.24-2.76"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>`;
const CART = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`;
const CHART = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`;
const HOME = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`;

// números que "cuentan": valores apilados, los intermedios parpadean
// y el último queda fijo — efecto contador sin JS
function flickNums(t0, A, valores, paso = 0.4) {
	return valores.map((v, i) => {
		const fin = i === valores.length - 1;
		const a = fin ? A('popIn', t0 + i * paso, 0.35) : A('numFlash', t0 + i * paso, paso + 0.06);
		return `<span class="fnum" style="${a}">${v}</span>`;
	}).join('');
}

function simOffline(t0, A) {
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">TPV <span class="tag">CAJA 1</span></div>
		<div class="estslot">
			<div class="estchip" style="${A('pillPop', t0 + 0.25, 0.4)}"><span class="ic">${WIFI_OFF}</span>SIN INTERNET</div>
			<div class="estchip ok" style="${A('pillPop', t0 + 2.5, 0.4)}"><span class="ic">${WIFI}</span>SINCRONIZADO</div>
		</div>
		<div class="prow" style="${A('filaIn', t0 + 0.9, 0.4)}"><span>FAC-000139</span><span class="pr">$12,40</span></div>
		<div class="prow" style="${A('filaIn', t0 + 1.2, 0.4)}"><span>FAC-000140</span><span class="pr">$8,90</span></div>
		<div class="cola" style="${A('beatIn', t0 + 1.7, 0.4)}">+3 ventas guardadas en el equipo</div>
	</div>`;
}

function simTasa(t0, A) {
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">TASA BCV <span class="tag">HOY</span></div>
		<div class="numwrap sm">${flickNums(t0 + 0.2, A, ['Bs 36,50', 'Bs 37,80', 'Bs 38,20'], 0.45)}</div>
		<div class="prow" style="${A('filaIn', t0 + 1.6, 0.4)}"><span>Café molido 250g</span><span class="pr">$4,50</span></div>
		<div class="prow" style="${A('filaIn', t0 + 1.9, 0.4)}"><span>= en bolívares</span>
			<span class="pr eqwrap"><span class="eq-old" style="${A('fadeOut', t0 + 2.2, 0.25)}">Bs 154,35</span><span class="eq-new" style="${A('popIn', t0 + 2.3, 0.4)}">Bs 171,90</span></span></div>
		<div class="nota ok" style="${A('subeB', t0 + 2.7, 0.4)}">todos los precios recalculados solos</div>
	</div>`;
}

function simFiado(t0, A) {
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">FIADO <span class="tag">María Pérez</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.25, 0.4)}"><span>Saldo anterior</span><span class="pr">$45,00</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.95, 0.4)}"><span>Abono recibido</span><span class="pr">−$20,00</span></div>
		<div class="tot" style="${A('pillPop', t0 + 1.5, 0.4)}"><span>Queda</span><b>$25,00</b></div>
		<div class="okring" style="${A('ringIn', t0 + 2.0, 0.45)}">${CHECK}</div>
		<div class="nota" style="${A('subeB', t0 + 2.4, 0.4)}">límite $100 · cliente al día</div>
	</div>`;
}

function simHub(t0, A) {
	const mods = [[CART, 'TPV'], [CHART, 'Suite'], [COCINA, 'Estaciones'], [HOME, 'Hub']]
		.map(([ic, n], i) => `<div class="mod" style="${A('popIn', t0 + 0.15 + i * 0.35, 0.5)}"><div class="ic">${ic}</div>${n}</div>`).join('');
	return `<div class="hub" style="${A('panelIn', t0, 0.4)}">${mods}</div>`;
}

function simDashboard(t0, A) {
	const barras = [28, 44, 62, 82, 100].map((h, i) =>
		`<i style="height:${h}%;${A('growY', t0 + 1.7 + i * 0.18, 0.5)}"></i>`).join('');
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">VENTAS HOY <span class="tag">EN VIVO</span></div>
		<div class="numwrap sm">${flickNums(t0 + 0.2, A, ['$0', '$412', '$890', '$1.248'], 0.42)}</div>
		<div class="bars">${barras}</div>
		<div class="nota ok" style="${A('subeB', t0 + 2.7, 0.4)}">+18% vs ayer</div>
	</div>`;
}

function simLinkcobro(t0, A) {
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="notif" style="${A('dropIn', t0 + 2.1, 0.45)}">${CHECK} PAGO RECIBIDO</div>
		<div class="ptit">LINK DE COBRO <span class="tag">hoy</span></div>
		<div class="bub izq" style="${A('beatIn', t0 + 0.3, 0.4)}">¿Me pasas el link para pagarte?</div>
		<div class="bub der" style="${A('beatIn', t0 + 0.95, 0.4)}">
			<div class="lk">aleru.link/pago/x9K2</div>
			<div class="lksub">Monto cerrado · $25,00</div>
		</div>
		<div class="bub izq" style="${A('beatIn', t0 + 1.6, 0.4)}">Listo, ya pagué</div>
	</div>`;
}

function simMesa(t0, A) {
	const platos = [
		['Pabellón criollo', '×1', '$9,50'], ['Refresco', '×2', '$3,00'], ['Café negro', '×2', '$2,00']
	].map(([n, c, p], i) =>
		`<div class="prow" style="${A('filaIn', t0 + 0.2 + i * 0.3, 0.45)}"><span>${n} <span class="cnt">${c}</span></span><span class="pr">${p}</span></div>`).join('');
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">MESA 4 <span class="tag">CUENTA ABIERTA</span></div>
		${platos}
		<div class="tot" style="${A('pillPop', t0 + 1.3, 0.4)}"><span>Va en</span><b>$14,50</b></div>
		<div class="nota" style="${A('subeB', t0 + 1.8, 0.4)}">se cierra cuando el cliente pida la cuenta</div>
	</div>`;
}

function simServicio(t0, A) {
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">NUEVA LÍNEA <span class="tag">precio abierto</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.25, 0.4)}"><span>Delivery a domicilio</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.55, 0.4)}"><span>Monto</span>
			<span class="pr"><span class="type" style="${A('typing', t0 + 0.9, 0.9)}">$15,00</span></span></div>
		<div class="estslot">
			<div class="estchip ok" style="${A('pillPop', t0 + 1.9, 0.4)}"><span class="ic">${CHECK}</span>DIRECTO A LA FACTURA</div>
		</div>
		<div class="nota" style="${A('subeB', t0 + 2.4, 0.4)}">sin dar altas · sin tocar el catálogo</div>
	</div>`;
}

function simPedido(t0, A) {
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">ORDEN DE COMPRA <span class="tag">OC-00042</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.2, 0.4)}"><span>Cerveza 355ml</span><span class="pr">×60 un</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.5, 0.4)}"><span>Arroz premium 1kg</span><span class="pr">×40 un</span></div>
		<div class="estslot">
			<div class="estchip" style="${A('pillPop', t0 + 0.9, 0.4)}">EN CAMINO</div>
			<div class="estchip ok" style="${A('pillPop', t0 + 1.9, 0.4)}"><span class="ic">${CHECK}</span>RECIBIDA</div>
		</div>
		<div class="stockup">
			<div class="up" style="${A('pillPop', t0 + 2.3, 0.35)}">+60 un</div>
			<div class="up" style="${A('pillPop', t0 + 2.5, 0.35)}">+40 un</div>
		</div>
	</div>`;
}

function simPlanes(t0, A) {
	return `<div class="plans">
		<div class="plan" style="${A('popIn', t0 + 0.15, 0.5)}"><div class="pname">BÁSICO</div><div class="pprice">$29<small>/mes</small></div><div class="pfe">1 caja · 1 estación<br>3 usuarios</div></div>
		<div class="plan sel" style="animation:popIn .5s ${(t0 + 0.4).toFixed(2)}s both, liftSel .45s ${(t0 + 1.4).toFixed(2)}s both">
			<div class="ribbon">EL MÁS ELEGIDO</div>
			<div class="pname">COMERCIO</div><div class="pprice">$55<small>/mes</small></div><div class="pfe">2 cajas · 3 estaciones<br>fiscal incluido</div>
		</div>
		<div class="plan" style="${A('popIn', t0 + 0.65, 0.5)}"><div class="pname">NEGOCIO</div><div class="pprice">$95<small>/mes</small></div><div class="pfe">3 cajas · 6 estaciones<br>todo incluido</div></div>
	</div>`;
}

function simCedula(t0, A) {
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">NUEVO CLIENTE <span class="tag">registro</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.25, 0.4)}"><span>Cédula</span>
			<span class="pr"><span class="type" style="--tw:10.5ch;${A('typing', t0 + 0.5, 1.1)}">V-12345678</span></span></div>
		<div class="estslot">
			<div class="estchip" style="${A('pillPop', t0 + 1.7, 0.35)}">CONSULTANDO…</div>
			<div class="estchip ok" style="${A('pillPop', t0 + 2.4, 0.4)}"><span class="ic">${CHECK}</span>MARÍA PÉREZ</div>
		</div>
		<div class="nota" style="${A('subeB', t0 + 2.9, 0.4)}">nombre y RIF completos — listo para facturar</div>
	</div>`;
}

function simIgtf(t0, A) {
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">VENTA <span class="tag">pago en $</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.2, 0.4)}"><span>Subtotal</span><span class="pr">$50,00</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.9, 0.4)}"><span>IGTF 3%</span><span class="pr">+$1,50</span></div>
		<div class="tot" style="${A('pillPop', t0 + 1.5, 0.4)}"><span>A cobrar</span><b>$51,50</b></div>
		<div class="okring" style="${A('ringIn', t0 + 2.0, 0.45)}">${CHECK}</div>
		<div class="nota ok" style="${A('subeB', t0 + 2.4, 0.4)}">calculado y en la factura — sin calculadora</div>
	</div>`;
}

function simTicket(t0, A) {
	const rows = [['Cerveza 355ml ×2', '$2,40'], ['Arroz 1kg ×1', '$1,60'], ['Café 250g ×1', '$4,50']]
		.map(([n, p]) => `<div class="tkrow"><span>${n}</span><b>${p}</b></div>`).join('');
	return `<div>
		<div class="slot"></div>
		<div class="ticketwrap" style="${A('tprint', t0 + 0.4, 1.5)}">
			<div class="ticket">
				<div class="tk-logo">${wordmarkSvg}</div>
				<div class="tk-tit">FACTURA</div>
				<div class="tk-sub">FAC-00138 · Bodega La Esquina</div>
				${rows}
				<div class="tk-sep"></div>
				<div class="tk-tot"><span>TOTAL</span><b>$8,50</b></div>
				<div class="tk-pie">GRACIAS POR SU COMPRA</div>
			</div>
		</div>
	</div>`;
}

function simLote(t0, A) {
	return `<div class="panel" style="${A('panelIn', t0, 0.5)}">
		<div class="ptit">LOTE L-0042 <span class="tag">Arroz 1kg</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.25, 0.4)}"><span>Vencimiento</span><span class="pr">en 5 días</span></div>
		<div class="prow" style="${A('filaIn', t0 + 0.6, 0.4)}"><span>Existencia</span><span class="pr">18 un</span></div>
		<div class="estslot">
			<div class="estchip warn" style="${A('pillPop', t0 + 1.0, 0.4)}">POR VENCER — FEFO primero</div>
			<div class="estchip ok" style="${A('pillPop', t0 + 2.2, 0.4)}"><span class="ic">${CHECK}</span>VENDIDO A TIEMPO</div>
		</div>
		<div class="nota" style="${A('subeB', t0 + 2.7, 0.4)}">el sistema despacha el lote más viejo primero</div>
	</div>`;
}

const SIMS = { cobro: simCobro, fiscal: simFiscal, cuadre: simCuadre, comanda: simComanda, offline: simOffline, tasa: simTasa, fiado: simFiado, hub: simHub, dashboard: simDashboard, linkcobro: simLinkcobro, mesa: simMesa, servicio: simServicio, pedido: simPedido, planes: simPlanes, cedula: simCedula, igtf: simIgtf, ticket: simTicket, lote: simLote, conteo: simConteo };

function escenaHtml(e, t0, tf) {
	// una sola declaración `animation` con la lista separada por comas —
	// dos `animation:` seguidas en inline-style se pisan entre sí
	const anim = (...lista) => `animation:${lista.map(([n, t, d]) => `${n} ${d}s ${t.toFixed(2)}s both`).join(',')}`;
	const A = (n, t, d) => anim([n, t, d]);
	if (e.t === 'hook') {
		const titulo = e.acento ? e.titulo.replace(e.acento, `<em>${e.acento}</em>`) : e.titulo;
		return `<div class="escena hook" style="${anim(['escIn', t0, 0.38], ['escOut', tf - 0.3, 0.3])}">
			<div class="linea" style="${A('slam', t0 + 0.05, 0.55)}">${titulo.replaceAll('\n', '<br>')}</div>
			<div class="sub" style="${A('subeB', t0 + 0.7, 0.55)}">${e.sub}</div>
		</div>`;
	}
	if (e.t === 'sim') {
		const cap = e.caption.replace('SENIAT', '<em>SENIAT</em>');
		return `<div class="escena sim" style="${anim(['escIn', t0, 0.3], ['escOut', tf - 0.26, 0.26])}">
			${SIMS[e.sim](t0, A)}
			<div class="cap" style="${A('capIn', t0 + 0.6, 0.5)}">${cap}</div>
		</div>`;
	}
	if (e.t === 'stat') {
		const centro = e.nums
			? `<div class="numwrap">${flickNums(t0 + 0.35, A, e.nums, e.paso ?? 0.4)}</div>`
			: `<div class="numwrap"><span class="num" style="${A('slam', t0 + 0.15, 0.6)}">${e.num}</span></div>`;
		return `<div class="escena stat" style="${anim(['escIn', t0, 0.3], ['escOut', tf - 0.28, 0.28])}">
			${e.pre ? `<div class="pre" style="${A('subeB', t0 + 0.05, 0.5)}">${e.pre}</div>` : ''}
			${centro}
			<div class="lbl" style="${A('subeB', t0 + 1.5, 0.5)}">${e.lbl}</div>
		</div>`;
	}
	if (e.t === 'flash') {
		const pasoW = (e.d - 0.4) / e.items.length;
		const ws = e.items.map((w, i) =>
			`<div class="fword" style="${A('flashIn', t0 + 0.15 + i * pasoW, pasoW + 0.12)}">${w.replace(/\*(.+?)\*/, '<em>$1</em>')}</div>`).join('');
		return `<div class="escena flash" style="${anim(['escIn', t0, 0.3], ['escOut', tf - 0.26, 0.26])}">${ws}</div>`;
	}
	if (e.t === 'split') {
		const scrs = e.antes.map((w, i) =>
			`<div class="scr" style="width:${w}%;${A('filaIn', t0 + 0.4 + i * 0.25, 0.4)}"><div class="tx"></div></div>`).join('');
		const filas = e.ahora.map((s, i) =>
			`<div class="vsrow" style="${A('beatIn', t0 + 1.1 + i * 0.3, 0.4)}"><div class="mini-ic">${CHECK}</div>${s}</div>`).join('');
		return `<div class="escena split" style="${anim(['escIn', t0, 0.3], ['escOut', tf - 0.26, 0.26])}">
			<div class="cards">
				<div class="vs antes" style="${A('panelIn', t0 + 0.05, 0.5)}">
					<div class="vs-badge">ANTES</div>
					<div class="vs-tit">${e.titAntes}</div>
					${scrs}
					<div class="vs-pie" style="${A('subeB', t0 + 1.8, 0.4)}">${e.pieAntes}</div>
				</div>
				<div class="vs-arrow" style="${A('popIn', t0 + 1.0, 0.45)}">${ARROW}</div>
				<div class="vs ahora" style="${A('panelIn', t0 + 0.65, 0.5)}">
					<div class="vs-badge">CON ALERU</div>
					<div class="vs-tit">${e.titAhora}</div>
					${filas}
				</div>
			</div>
			${e.caption ? `<div class="cap" style="${A('capIn', t0 + 2.2, 0.5)}">${e.caption}</div>` : ''}
		</div>`;
	}
	if (e.t === 'jornada') {
		const pasoJ = 0.7;
		const rows = e.items.map(([hora, txt, sub], i) => {
			const fin = i === e.items.length - 1;
			return `<div class="jrow" style="${A('filaIn', t0 + 0.2 + i * pasoJ, 0.45)}">
				<div class="jt">${hora}</div><div class="jdot"></div>
				<div class="jcard${fin ? ' fin' : ''}">${txt}${sub ? `<span class="sub2">${sub}</span>` : ''}</div>
			</div>`;
		}).join('');
		return `<div class="escena sim" style="${anim(['escIn', t0, 0.3], ['escOut', tf - 0.26, 0.26])}">
			<div class="jline">${rows}</div>
			${e.caption ? `<div class="cap" style="${A('capIn', t0 + e.items.length * pasoJ + 0.3, 0.5)}">${e.caption}</div>` : ''}
		</div>`;
	}
	if (e.t === 'checklist') {
		const pasoC = 0.6;
		const rows = e.items.map((s, i) =>
			`<div class="chkrow" style="${A('filaIn', t0 + 0.2 + i * pasoC, 0.4)}"><div class="chkbox" style="${A('ringIn', t0 + 0.5 + i * pasoC, 0.35)}">${CHECK}</div>${s}</div>`).join('');
		return `<div class="escena sim" style="${anim(['escIn', t0, 0.3], ['escOut', tf - 0.26, 0.26])}">
			<div class="chk" style="${A('panelIn', t0, 0.5)}">${e.titulo ? `<div class="ptit">${e.titulo}</div>` : ''}${rows}</div>
			${e.caption ? `<div class="cap" style="${A('capIn', t0 + e.items.length * pasoC + 0.4, 0.5)}">${e.caption}</div>` : ''}
		</div>`;
	}
	if (e.t === 'beats') {
		const pasos = e.items.map((it, i) =>
			`<div class="beat" style="${A('beatIn', t0 + 0.15 + i * 0.55, 0.45)}"><div class="ic">${CHECK}</div><b>${it}</b></div>`).join('');
		return `<div class="escena beats" style="${anim(['escIn', t0, 0.3], ['escOut', tf - 0.28, 0.28])}">${pasos}</div>`;
	}
	if (e.t === 'end') {
		return `<div class="escena end" style="${A('escIn', t0, 0.4)}">
			<div class="word" style="${A('popIn', t0 + 0.15, 0.55)}">${wordmarkSvg}</div>
			<div class="cta" style="${A('popIn', t0 + 0.55, 0.5)}">aleruapp.com ${ARROW}</div>
			<div class="mini" style="${A('subeB', t0 + 0.95, 0.5)}">Demo abierta — pruébalo sin registro</div>
		</div>`;
	}
	return '';
}

// navidad — capa fija sobre todas las escenas: esferas colgantes
// arriba-derecha + copos sueltos en zonas libres (opacidad baja).
const esferaReel = (color, w, mt = 0) =>
	`<svg viewBox="0 0 44 78" fill="none" style="width:${w}px;display:block;margin-top:${mt}px"><line x1="22" y1="0" x2="22" y2="15" stroke="#8FA89B" stroke-width="1.5"/><rect x="15" y="14" width="14" height="7" rx="2.5" fill="#C9A44A"/><circle cx="22" cy="47" r="22" fill="${color}"/><ellipse cx="14" cy="39" rx="5.5" ry="4" fill="#fff" opacity=".4"/></svg>`;
const copoReel = (w, top, izq, op) =>
	`<svg viewBox="-12 -12 24 24" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" style="position:absolute;top:${top};left:${izq};width:${w}px;opacity:${op};display:block"><path d="M0 -11V11M-9.5 -5.5L9.5 5.5M9.5 -5.5L-9.5 5.5"/><path d="M0 -11L-2.6 -8M0 -11L2.6 -8M0 11L-2.6 8M0 11L2.6 8M-9.5 -5.5L-6.4 -6.2M-9.5 -5.5L-8.6 -8.7M9.5 5.5L6.4 6.2M9.5 5.5L8.6 8.7M-9.5 5.5L6.4 6.2M-9.5 5.5L-8.6 8.7M9.5 -5.5L6.4 6.2M9.5 -5.5L8.6 -8.7M-9.5 -5.5L6.4 6.2M-9.5 -5.5L-8.6 8.7"/></svg>`;
const NAVIDAD_REEL = `<div style="position:absolute;inset:0;pointer-events:none;z-index:9">
	<div style="position:absolute;top:0;right:46px;display:flex;align-items:flex-start;gap:38px">
		${esferaReel('#D64550', 62)}${esferaReel('#D9A83C', 46, 58)}${esferaReel('#0E9F6E', 34, 20)}
	</div>
	${copoReel(74, '30%', '5%', .13)}
	${copoReel(50, '10%', '4%', .12)}
	${copoReel(64, '84%', '8%', .11)}
	${copoReel(44, '70%', '90%', .11)}
	${copoReel(34, '55%', '2%', .09)}
	${copoReel(52, '12%', '88%', .10)}
</div>`;

// año nuevo — fuegos artificiales sobre fondo ink: explosiones de
// líneas radiales doradas/esmeralda/rojas + chispas sueltas.
const fuegoReel = (color, size, top, izq, op = 1) =>
	`<svg viewBox="-52 -52 104 104" fill="none" style="position:absolute;top:${top};left:${izq};width:${size}px;display:block;overflow:visible;opacity:${op}">
		<circle r="7" fill="${color}"/>
		${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="-17" x2="0" y2="-46" stroke="${color}" stroke-width="4.5" stroke-linecap="round" transform="rotate(${i * 30})"/>`).join('')}
	</svg>`;
const chispaReel = (color, size, top, izq, op) =>
	`<div style="position:absolute;top:${top};left:${izq};width:${size}px;height:${size}px;border-radius:50%;background:${color};opacity:${op}"></div>`;
const ANONUEVO_REEL = `<div style="position:absolute;inset:0;pointer-events:none;z-index:9">
	${fuegoReel('#D9A83C', 190, '4%', '72%')}
	${fuegoReel('#0E9F6E', 140, '9%', '5%', .9)}
	${fuegoReel('#D64550', 90, '26%', '90%', .8)}
	${fuegoReel('#D9A83C', 80, '82%', '4%', .7)}
	${fuegoReel('#3FDC9B', 60, '68%', '88%', .65)}
	${chispaReel('#D9A83C', 15, '18%', '85%', .8)}${chispaReel('#3FDC9B', 12, '22%', '92%', .7)}
	${chispaReel('#D64550', 11, '36%', '8%', .7)}${chispaReel('#D9A83C', 9, '48%', '3%', .6)}
	${chispaReel('#fff', 10, '88%', '14%', .6)}${chispaReel('#D9A83C', 12, '78%', '92%', .7)}
	${chispaReel('#3FDC9B', 9, '58%', '95%', .55)}${chispaReel('#fff', 8, '12%', '50%', .5)}
</div>`;

function reelHtml(reel) {
	let t = 0;
	// la escena 'end' (wordmark+CTA) ya no se renderiza — formato avatar:
	// el cierre lo pone avatar-wrap.mjs con avatar/cierre-full.mp4
	const partes = reel.escenas.filter((e) => e.t !== 'end').map((e) => {
		const html = escenaHtml(e, t, t + e.d);
		t += e.d;
		return html;
	});
	return { html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${partes.join('')}${reel.navidad ? NAVIDAD_REEL : ''}${reel.anoNuevo ? ANONUEVO_REEL : ''}</body></html>`, dur: t };
}

// ---------- producción ----------
const browserEscena = await chromium.launch({ headless: true });
const docs = new Map();
const { srv, url: base } = await iniciarMedia(docs);

for (const [nombre, reel] of Object.entries(REELS)) {
	if (solo && nombre !== solo) continue;
	process.stdout.write(`${nombre} … `);
	try {
		const { html, dur } = reelHtml(reel);
		docs.set(`/r/${nombre}`, html);
		const antes = new Set(readdirSync(TEMP));
		const ctx = await browserEscena.newContext({
			viewport: { width: 1080, height: 1920 },
			recordVideo: { dir: TEMP, size: { width: 1080, height: 1920 } }
		});
		const p = await ctx.newPage();
		await p.goto(`${base}/r/${nombre}`, { waitUntil: 'networkidle' });
		await p.evaluate(() => document.fonts.ready);
		await p.evaluate(() => Promise.allSettled([...document.querySelectorAll('video')].map((v) => v.play())));
		await p.waitForTimeout(dur * 1000 + 3800);
		await ctx.close();
		const nuevos = readdirSync(TEMP).filter((x) => x.endsWith('.webm') && !antes.has(x));
		const escena = `${TEMP}/.ads-${nombre}.webm`;
		for (const n of nuevos) renameSync(`${TEMP}/${n}`, escena);

		const reelMp4 = `${OUT}/fuentes/${nombre}-reel.mp4`;
		const durSalida = (dur + 3.8).toFixed(2);
		const pista = audioArg ?? `social/audio/${reel.audio}`;
		const conAudio = pista && existsSync(pista);
		const ffArgs = ['-y', '-loglevel', 'error', '-i', escena];
		if (conAudio) {
			ffArgs.push('-stream_loop', '-1', '-t', durSalida, '-i', pista);
			ffArgs.push('-filter_complex', `[1:a]atrim=duration=${durSalida},volume=0.25,afade=t=out:st=${(dur + 2.4).toFixed(2)}:d=1.2[a]`, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k');
		} else {
			ffArgs.push('-an');
		}
		ffArgs.push('-c:v', 'libx264', '-preset', 'fast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', durSalida, reelMp4);
		execFileSync(FFMPEG, ffArgs);
		unlinkSync(escena);
		console.log(`ok (${durSalida}s)`);
	} catch (e) {
		console.log(`ERROR: ${String(e.message ?? e).split('\n').slice(0, 6).join(' | ')}`);
	}
}
await browserEscena.close();
srv.close();
console.log('listo → social/fuentes/');
